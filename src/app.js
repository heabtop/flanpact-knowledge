const library = JSON.parse($("kb-data").textContent);
const folders = library.folders;
const docs = library.docs;
const folderIndex = new Map(folders.map((f) => [f.id, f]));
const documentIndex = new Map(docs.map((d) => [d.id, d]));
const rootFolder = folderIndex.get(library.rootId);
const categories = folders.filter((f) => f.parentId === rootFolder.id);
const childrenOf = (id) => folders.filter((f) => f.parentId === id);
const directDocs = (id) => docs.filter((d) => d.folderId === id);
const docBy = (id) => documentIndex.get(id);
const catBy = (id) => folderIndex.get(id);
const catName = (id) => folderIndex.get(id)?.name || "";
function folderAncestors(id) {
  const result = [];
  while (id && id !== rootFolder.id) {
    const folder = folderIndex.get(id);
    if (!folder) break;
    result.unshift(folder);
    id = folder.parentId;
  }
  return result;
}
const countByFolder = new Map(folders.map((f) => [f.id, 0]));
for (const d of docs) {
  countByFolder.set(rootFolder.id, countByFolder.get(rootFolder.id) + 1);
  for (const f of folderAncestors(d.folderId))
    countByFolder.set(f.id, countByFolder.get(f.id) + 1);
}
const folderVisuals = [
  [/менедж|управлен/i, "management", "layers"],
  [/продаж/i, "sales", "trend"],
  [/маркет/i, "marketing", "megaphone"],
  [/психолог/i, "psychology", "brain"],
  [/исслед|обзор/i, "research", "book"],
  [/инструмент|шаблон/i, "tools", "tool"],
];
for (const f of folders) {
  const match = folderVisuals.find(([pattern]) => pattern.test(f.name));
  f.visual = match?.[1] || "tools";
  f.icon = match?.[2] || "folder";
}
for (const d of docs) {
  d.cat = d.folderId;
  d.group = folderIndex.get(d.folderId)?.path || rootFolder.name;
}
function get(key, fallback) {
  try {
    const current = localStorage.getItem("flanpact-kb:" + key);
    const previous =
      current === null ? localStorage.getItem("flanpact-kb-v04:" + key) : null;
    return JSON.parse(current ?? previous) ?? fallback;
  } catch {
    return fallback;
  }
}
function put(key, value) {
  try {
    localStorage.setItem("flanpact-kb:" + key, JSON.stringify(value));
  } catch {}
}
const validDocumentIds = (value) =>
  Array.isArray(value) ? value.filter((id) => documentIndex.has(id)) : [];
const savedExpanded = get("expanded", []);
let theme = ["dark", "light", "system"].includes(get("theme", "dark"))
  ? get("theme", "dark")
  : "dark";
let font = Math.max(14, Math.min(22, Number(get("font", 17)) || 17));
let favorites = new Set(validDocumentIds(get("favorites", [])));
let recent = validDocumentIds(get("recent", []));
let positions = get("positions", {});
if (!positions || typeof positions !== "object" || Array.isArray(positions))
  positions = {};
let expanded = new Set(
  Array.isArray(savedExpanded)
    ? savedExpanded.filter((id) => folderIndex.has(id))
    : [],
);
let sidebarOpen = get("sidebar", true),
  tocOpen = get("toc", true),
  focus = false;
let route = { type: "catalog" },
  previousFocus = null,
  selection = 0,
  searchMatches = [];
let toastTimer, scrollTimer;
let sections = [];
const mac = /Mac|iPhone|iPad/.test(navigator.platform);
const shortcut = mac ? "⌘ K" : "Ctrl K";
const ib = (name, action, title, extra = "") =>
  `<button class="iconbtn ${extra}" data-action="${action}" title="${esc(title)}" aria-label="${esc(title)}">${I(name, 18)}</button>`;
const plural = (n, one, few, many) =>
  n % 10 === 1 && n % 100 !== 11
    ? one
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
      ? few
      : many;
const tally = (n) => `${n} ${plural(n, "статья", "статьи", "статей")}`;
const relatedDocs = (d) =>
  docs
    .filter((other) => other.folderId === d.folderId && other.id !== d.id)
    .slice(0, 3);
const dateFormatter = new Intl.DateTimeFormat("ru", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
function displayDate(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime())
    ? dateFormatter.format(date)
    : "";
}
