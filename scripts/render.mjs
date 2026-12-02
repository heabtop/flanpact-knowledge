import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { posix } from "node:path";

const plain = (html) =>
  sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
const textOf = (html) =>
  plain(html)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
const slug = (text) =>
  text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s+/g, "-") || "section";
const validId = (id) => typeof id === "string" && /^[\w-]+$/.test(id);

export function compileSnapshot(snapshot) {
  if (
    snapshot.version !== 1 ||
    !Array.isArray(snapshot.folders) ||
    !Array.isArray(snapshot.documents)
  ) {
    throw new Error("Неизвестный формат снимка Google Drive.");
  }
  const ids = new Set();
  for (const item of [
    ...snapshot.folders,
    ...snapshot.documents,
    ...(snapshot.assets || []),
  ]) {
    if (!validId(item.id) || ids.has(item.id))
      throw new Error("Некорректный или повторяющийся ID в данных.");
    ids.add(item.id);
  }
  const folders = snapshot.folders.map((f) => ({
    id: f.id,
    parentId: f.parentId,
    name: String(f.name),
  }));
  const byId = new Map(folders.map((f) => [f.id, f]));
  const root = byId.get(snapshot.rootId);
  if (!root || root.parentId !== null)
    throw new Error("Корневая папка отсутствует или некорректна.");
  const folderPath = (id) => {
    const result = [];
    const visited = new Set();
    while (id !== root.id) {
      if (visited.has(id) || !byId.has(id))
        throw new Error("Повреждена иерархия папок.");
      visited.add(id);
      const folder = byId.get(id);
      result.unshift(folder.name);
      id = folder.parentId;
    }
    return result.join("/");
  };
  for (const folder of folders) folder.path = folderPath(folder.id);
  const documentsByPath = new Map();
  const assetsByPath = new Map();
  const assetsById = new Map();
  for (const d of snapshot.documents) {
    if (!byId.has(d.folderId) || typeof d.markdown !== "string")
      throw new Error("Статья не привязана к папке или не содержит Markdown.");
    const key = posix.join(
      folderPath(d.folderId),
      d.sourceName || `${d.title}.md`,
    );
    // Duplicate Drive names are legal. Ambiguous relative links stay external/unresolved.
    documentsByPath.set(key, documentsByPath.has(key) ? null : d.id);
  }
  for (const a of snapshot.assets || []) {
    if (
      !byId.has(a.folderId) ||
      !/^data:image\/(png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/.test(
        a.data,
      )
    ) {
      throw new Error("Некорректное изображение в снимке.");
    }
    const key = posix.join(folderPath(a.folderId), a.name);
    assetsByPath.set(key, assetsByPath.has(key) ? null : a.data);
    assetsById.set(a.id, a.data);
  }
  const documentIds = new Set(snapshot.documents.map((d) => d.id));
  const resolveSource = (raw, folderId) => {
    let source;
    try {
      source = decodeURI(raw);
    } catch {
      source = raw;
    }
    const driveId = source.match(
      /^https:\/\/(?:docs\.google\.com\/document\/d\/|drive\.google\.com\/file\/d\/)([\w-]+)/,
    )?.[1];
    if (driveId)
      return {
        document: documentIds.has(driveId) ? driveId : null,
        image: assetsById.get(driveId),
      };
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(source)) return {};
    const pathname = source.split("#")[0].split("?")[0];
    const key = source.startsWith("/")
      ? posix.normalize(pathname).slice(1)
      : posix.join(folderPath(folderId), pathname);
    return { document: documentsByPath.get(key), image: assetsByPath.get(key) };
  };
  const docs = snapshot.documents.map((d) => {
    const tokens = marked.lexer(d.markdown, { gfm: true });
    let title = String(d.title || d.sourceName || "Без названия");
    if (tokens[0]?.type === "heading" && tokens[0].depth === 1) {
      title = textOf(marked.parseInline(tokens.shift().text));
    }
    const toc = [];
    const used = new Map();
    const renderer = new marked.Renderer();
    renderer.heading = function ({ tokens, depth }) {
      const inner = this.parser.parseInline(tokens);
      const label = textOf(inner);
      const base = slug(label);
      const number = (used.get(base) || 0) + 1;
      used.set(base, number);
      const id = "s-" + base + (number > 1 ? "-" + number : "");
      const level = Math.max(2, depth);
      toc.push({ id, title: label, level });
      return `<h${level} id="${id}">${inner}</h${level}>\n`;
    };
    const html = sanitizeHtml(marked.parser(tokens, { renderer, gfm: true }), {
      allowedTags: [
        "p",
        "br",
        "hr",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "strong",
        "em",
        "del",
        "s",
        "a",
        "img",
        "ul",
        "ol",
        "li",
        "blockquote",
        "pre",
        "code",
        "table",
        "thead",
        "tbody",
        "tr",
        "th",
        "td",
        "input",
        "sup",
        "sub",
        "details",
        "summary",
        "div",
        "span",
      ],
      allowedAttributes: {
        a: ["href", "title", "target", "rel"],
        img: ["src", "alt", "title", "loading", "decoding"],
        h2: ["id"],
        h3: ["id"],
        h4: ["id"],
        h5: ["id"],
        h6: ["id"],
        ol: ["start"],
        code: ["class"],
        input: ["type", "disabled", "checked"],
        th: ["align"],
        td: ["align"],
      },
      allowedClasses: { code: [/^language-[\w-]+$/] },
      allowedSchemes: ["http", "https", "mailto"],
      allowedSchemesByTag: { img: ["https", "http", "data"] },
      allowProtocolRelative: false,
      transformTags: {
        a(tagName, attribs) {
          const href = attribs.href || "";
          const target = resolveSource(href, d.folderId);
          if (target.document)
            return {
              tagName,
              attribs: {
                href: "#article/" + target.document,
                title: attribs.title || "",
              },
            };
          if (href.startsWith("#")) {
            let anchor;
            try {
              anchor = decodeURIComponent(href.slice(1));
            } catch {
              anchor = href.slice(1);
            }
            const section = toc.find(
              (s) => s.id === anchor || s.id === "s-" + anchor,
            );
            return {
              tagName,
              attribs: section ? { href: "#" + section.id } : {},
            };
          }
          return {
            tagName,
            attribs: {
              href,
              title: attribs.title || "",
              target: "_blank",
              rel: "noopener noreferrer",
            },
          };
        },
        img(tagName, attribs) {
          let src =
            resolveSource(attribs.src || "", d.folderId).image ||
            attribs.src ||
            "";
          if (
            src.startsWith("data:") &&
            !/^data:image\/(png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/.test(
              src,
            )
          )
            src = "";
          if (!/^(https?:\/\/|data:)/i.test(src)) src = "";
          return {
            tagName,
            attribs: {
              src,
              alt: attribs.alt || "",
              title: attribs.title || "",
              loading: "lazy",
              decoding: "async",
            },
          };
        },
        input(tagName, attribs) {
          return {
            tagName,
            attribs: {
              type: "checkbox",
              disabled: "",
              ...(attribs.checked !== undefined ? { checked: "" } : {}),
            },
          };
        },
      },
    });
    const parts = html
      .split(/<\/(?:p|h[2-6]|li|pre|tr|blockquote)>/i)
      .map(textOf)
      .map((s) => s.trim())
      .filter(Boolean);
    const searchText = parts.join(" ");
    const words =
      searchText.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu) || [];
    return {
      id: d.id,
      title,
      folderId: d.folderId,
      modifiedTime: d.modifiedTime || null,
      html,
      toc,
      minutes: Math.max(1, Math.ceil(words.length / 200)),
      parts,
      searchText,
    };
  });
  return {
    version: 1,
    rootId: root.id,
    syncedAt: snapshot.syncedAt || null,
    folders,
    docs,
  };
}
