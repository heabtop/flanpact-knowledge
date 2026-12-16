const mobileViewport = matchMedia("(max-width:720px)");
function setDrawer(open, restore = false) {
  FPProductSwitch.close();
  const app = $("app");
  const wasOpen = app.classList.contains("drawer-open");
  app.classList.toggle("drawer-open", open);
  document.querySelector(".main").inert = open;
  if (open) $("sidebar").querySelector('[data-action="sidebar"]')?.focus();
  else if (wasOpen && restore)
    $("topbar").querySelector(".sidebar-toggle")?.focus();
}
mobileViewport.addEventListener("change", () => setDrawer(false));
function savePosition() {
  if (route.type === "article") {
    positions[route.id] = $("content").scrollTop;
    put("positions", positions);
  }
}
function navigate(type, id = "", opts = {}) {
  if (
    (type === "article" && !docBy(id)) ||
    (type === "category" && !catBy(id)) ||
    !["article", "category", "favorites", "recent", "catalog"].includes(type)
  ) {
    type = "catalog";
    id = "";
  }
  if (type !== "article" && type !== "category") id = "";
  const hash = `#${type}${id ? "/" + encodeURIComponent(id) : ""}`;
  if (location.hash !== hash && !opts.fromHash) {
    location.hash = hash;
    return;
  }
  if (opts.fromHash && location.hash !== hash)
    history.replaceState(null, "", hash);
  clearTimeout(scrollTimer);
  savePosition();
  route = { type, id };
  if (type !== "article") focus = false;
  if (type === "article") {
    const d = docBy(id);
    for (const folder of folderAncestors(d.folderId)) expanded.add(folder.id);
    put("expanded", [...expanded]);
    recent = [id, ...recent.filter((x) => x !== id)].slice(0, 30);
    put("recent", recent);
  } else if (type === "category" && !opts.initial) {
    for (const folder of folderAncestors(id)) expanded.add(folder.id);
    put("expanded", [...expanded]);
  }
  const movingFromDialog = $("searchModal").classList.contains("open");
  const movingFromDrawer = $("app").classList.contains("drawer-open");
  closeModal("searchModal", false);
  setDrawer(false);
  render();
  $("content").scrollTop = type === "article" ? positions[id] || 0 : 0;
  updateScroll();
  if (movingFromDialog || movingFromDrawer)
    $("content").focus({ preventScroll: true });
  document.title =
    ($("content").querySelector("h1")?.textContent === "Папки"
      ? "Все материалы"
      : $("content").querySelector("h1")?.textContent || "База знаний") +
    " — FlanPact DATA";
}
function fromHash(initial = false) {
  const [type, rawId = ""] = location.hash.slice(1).split("/");
  let id = "";
  try {
    id = decodeURIComponent(rawId);
  } catch {}
  navigate(type, id, { fromHash: true, initial: initial === true });
}
window.addEventListener("hashchange", () => fromHash());
const indexById = new Map(
  docs.map((d) => {
    const parts = d.parts;
    return [
      d.id,
      {
        parts,
        text: [d.title, catName(d.cat), d.group, ...parts]
          .join(" ")
          .toLowerCase(),
      },
    ];
  }),
);
function search() {
  const q = $("searchInput").value.trim(),
    terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (d) =>
    terms.reduce(
      (s, t) =>
        s +
        (d.title.toLowerCase().includes(t) ? 10 : 0) +
        (catName(d.cat).toLowerCase().includes(t) ? 3 : 0),
      0,
    );
  searchMatches = q
    ? docs
        .filter((d) => terms.every((t) => indexById.get(d.id).text.includes(t)))
        .sort((a, b) => score(b) - score(a))
    : [...new Set([...recent, ...docs.slice(0, 6).map((d) => d.id)])]
        .map(docBy)
        .filter(Boolean);
  if (selection >= searchMatches.length) selection = 0;
  $("searchResults").innerHTML =
    `<div class="search-heading">${q ? "Материалы" : "Недавние и рекомендуемые"}</div>` +
    (searchMatches.length
      ? searchMatches
          .map((d, i) => {
            const meta = catName(d.cat) + " / " + d.group;
            const known = (d.title + " " + meta).toLowerCase();
            const missing = terms.find((t) => !known.includes(t));
            const part =
              missing &&
              indexById
                .get(d.id)
                .parts.find((p) => p.toLowerCase().includes(missing));
            let snippet = "";
            if (part) {
              const start = Math.max(
                0,
                part.toLowerCase().indexOf(missing) - 32,
              );
              snippet = `<small>${start ? "…" : ""}${highlight(part.slice(start, start + 115), q)}${part.length > start + 115 ? "…" : ""}</small>`;
            }
            return `<button role="option" aria-selected="${selection === i}" class="result ${selection === i ? "selected" : ""}" data-nav="article" data-id="${d.id}">
      ${I("file", 19)}<span class="list-info"><strong>${highlight(d.title, q)}</strong><small>${highlight(meta, q)}</small>${snippet}</span><kbd class="return-key">↵</kbd></button>`;
          })
          .join("")
      : `<div class="empty" style="padding:28px">${I("search", 26)}<strong>Ничего не найдено</strong>Попробуй другой запрос.</div>`);
  const n = searchMatches.length;
  $("searchFooter").innerHTML =
    `<span class="num">${n} ${plural(n, "результат", "результата", "результатов")}</span>`;
}
function goToSection(id) {
  const el = $(id);
  if (!el) return;
  document.querySelector(".mobile-toc")?.removeAttribute("open");
  el.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
function settings() {
  openModal("settingsModal");
  renderSettings();
  $("settingsPanel").querySelector('[data-action="settings-close"]').focus();
}
function handleClick(e) {
  const el = e.target.closest(
    "[data-nav],[data-action],[data-toggle],[data-jump],[data-theme-value]",
  );
  if (!el) {
    if (e.target.classList.contains("modal-backdrop")) closeModal(e.target.id);
    return;
  }
  if (el.tagName === "A" && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey))
    return;
  e.preventDefault();
  activate(el);
  if (!el.isConnected && el.dataset.themeValue) {
    $("settingsPanel")
      .querySelector(`[data-theme-value="${el.dataset.themeValue}"]`)
      ?.focus();
  } else if (!el.isConnected && el.dataset.action) {
    const panel = $("settingsModal").classList.contains("open")
      ? $("settingsPanel")
      : ["fold", "sidebar"].includes(el.dataset.action)
        ? $("sidebar")
        : $("topbar");
    const target = panel.querySelector(
      `[data-action="${el.dataset.action}"]:not(:disabled)`,
    );
    (target || panel.querySelector("button:not(:disabled)"))?.focus({
      preventScroll: true,
    });
  }
}
document.addEventListener("click", (e) => {
  const link = e.target.closest('.prose a[href^="#"]');
  if (link && !link.hash.startsWith("#article/")) {
    e.preventDefault();
    let target;
    try {
      target = decodeURIComponent(link.hash.slice(1));
    } catch {
      return;
    }
    goToSection(target);
    return;
  }
  handleClick(e);
});
window.addEventListener("pagehide", savePosition);

function activate(el) {
  if (el.dataset.nav) {
    navigate(el.dataset.nav, el.dataset.id || "");
    return;
  }
  if (el.dataset.toggle) {
    const k = el.dataset.toggle;
    expanded.has(k) ? expanded.delete(k) : expanded.add(k);
    put("expanded", [...expanded]);
    renderSide();
    document.querySelector(`[data-toggle="${k}"]`)?.focus();
    return;
  }
  if (el.dataset.jump) {
    goToSection(el.dataset.jump);
    return;
  }
  if (el.dataset.themeValue) {
    theme = el.dataset.themeValue;
    put("theme", theme);
    applyPrefs();
    renderTop();
    renderSettings();
    return;
  }
  switch (el.dataset.action) {
    case "search":
      openSearch();
      break;
    case "search-close":
      closeModal("searchModal");
      break;
    case "settings":
      settings();
      break;
    case "settings-close":
      closeModal("settingsModal");
      break;
    case "sidebar":
      if (mobileViewport.matches)
        setDrawer(!$("app").classList.contains("drawer-open"), true);
      else if (focus) {
        focus = false;
        sidebarOpen = true;
        applyPrefs();
        renderTop();
      } else {
        sidebarOpen = !sidebarOpen;
        put("sidebar", sidebarOpen);
        applyPrefs();
        (sidebarOpen ? $("sidebar") : $("topbar"))
          .querySelector('[data-action="sidebar"]')
          ?.focus();
      }
      break;
    case "drawer-close":
      setDrawer(false, true);
      break;
    case "fold":
      if (expanded.size) expanded.clear();
      else
        folders
          .filter((f) => f.id !== rootFolder.id)
          .forEach((f) => expanded.add(f.id));
      put("expanded", [...expanded]);
      renderSide();
      break;
    case "favorite":
      if (route.type !== "article") break;
      if (favorites.has(route.id)) {
        favorites.delete(route.id);
        toast("Удалено из избранного");
      } else {
        favorites.add(route.id);
        toast("Добавлено в избранное");
      }
      put("favorites", [...favorites]);
      renderSide();
      renderTop();
      break;
    case "copy":
      copyLink();
      break;
    case "focus":
      focus = !focus;
      applyPrefs();
      renderTop();
      break;
    case "toc":
      tocOpen = !tocOpen;
      put("toc", tocOpen);
      applyPrefs();
      renderTop();
      break;
    case "toc-setting":
      tocOpen = !tocOpen;
      put("toc", tocOpen);
      applyPrefs();
      renderTop();
      renderSettings();
      break;
    case "font-down":
    case "font-up":
      font = Math.max(
        14,
        Math.min(22, font + (el.dataset.action === "font-up" ? 1 : -1)),
      );
      put("font", font);
      applyPrefs();
      renderSettings();
      break;
  }
}

function updateScroll() {
  const el = $("content"),
    max = el.scrollHeight - el.clientHeight;
  $("progress").style.width =
    route.type === "article" && max > 0
      ? Math.min(100, (el.scrollTop / max) * 100) + "%"
      : "0";
  if (route.type !== "article") return;
  let active = sections[0]?.[0];
  for (const [id] of sections) {
    const section = $(id);
    if (
      section &&
      section.getBoundingClientRect().top <=
        el.getBoundingClientRect().top + 100
    )
      active = id;
  }
  document
    .querySelectorAll(".toc-link")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.jump === active),
    );
  clearTimeout(scrollTimer);
  const id = route.id;
  scrollTimer = setTimeout(() => {
    if (route.type === "article" && route.id === id) savePosition();
  }, 180);
}
$("content").addEventListener("scroll", updateScroll, { passive: true });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (theme === "system") applyPrefs();
});
$("app").hidden = false;
applyPrefs();
fromHash(true);
