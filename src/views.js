function heading(title, count, level = 2) {
  return `<div class="section-heading"><h${level}>${esc(title)}</h${level}><span class="section-count">${count}</span></div>`;
}
function folderCard(folder) {
  return `<a class="folder-card" href="#category/${folder.id}" data-nav="category" data-id="${folder.id}">${folderArt(folder)}<span class="folder-name">${esc(folder.name)}</span><span class="folder-total">${tally(countByFolder.get(folder.id))}</span></a>`;
}
function fileTable(items, label) {
  return `<div class="file-list"><table class="files" aria-label="${esc(label)}"><colgroup><col class="name-col"><col class="cat-col"><col class="time-col"></colgroup>
    <thead><tr><th scope="col">Название</th><th scope="col" class="file-cat">Папка</th><th scope="col">Чтение</th></tr></thead>
    <tbody>${items
      .map(
        (
          d,
        ) => `<tr data-nav="article" data-id="${d.id}"><td><div class="file-title-cell"><span class="file-symbol">${I("file", 20)}</span><div class="file-info"><a href="#article/${d.id}" data-nav="article" data-id="${d.id}">${esc(d.title)}</a><small>${esc(d.group)}</small></div>${favorites.has(d.id) ? `<span class="saved-marker" aria-label="В избранном">${I("bookmark", 13)}</span>` : ""}</div></td>
    <td class="file-cat"><span class="file-category">${I("folder", 15)}${esc(catName(d.folderId))}</span></td><td><span class="file-duration">${I("clock", 13)}${d.minutes} мин</span></td></tr>`,
      )
      .join("")}</tbody></table></div>`;
}
function listRow(d) {
  return `<a class="list-row" href="#article/${d.id}" data-nav="article" data-id="${d.id}"><span class="file-icon">${I("file", 19)}</span><span class="list-info"><strong>${esc(d.title)}</strong><small>${esc(d.group)}</small></span><span class="list-end">${favorites.has(d.id) ? I("bookmark", 13) : ""}<span class="list-time">${d.minutes} мин</span>${I("chev", 14)}</span></a>`;
}
function catalogPage() {
  if (!docs.length && !categories.length)
    return `<div class="collection"><h1 class="collection-title">Все материалы</h1>${empty("folder", "Папка базы пока пуста", "Добавь Markdown-файлы в папку базы знаний.")}</div>`;
  return `<div class="collection">${categories.length ? `<section>${heading("Папки", categories.length, 1)}<div class="folder-grid">${categories.map(folderCard).join("")}</div></section>` : ""}
    <section>${heading("Материалы", docs.length, categories.length ? 2 : 1)}${docs.length ? fileTable(docs, "Все материалы") : empty("file", "Пока нет статей", "Статьи появятся после добавления документов и обновления сайта.")}</section></div>`;
}
function categoryPage(folder) {
  const children = childrenOf(folder.id),
    items = directDocs(folder.id);
  return `<div class="collection"><header class="collection-intro">${folderArt(folder)}<div><h1>${esc(folder.name)}</h1><p>${tally(countByFolder.get(folder.id))}</p></div></header>
    ${children.length ? `<section>${heading("Папки", children.length)}<div class="folder-grid">${children.map(folderCard).join("")}</div></section>` : ""}
    <section>${heading("Материалы", items.length)}${items.length ? fileTable(items, folder.name) : children.length ? "" : empty("file", "В этой папке пока нет статей", "Добавь Markdown-файлы в эту папку.")}</section></div>`;
}
function personalPage() {
  const fav = route.type === "favorites",
    items = (fav ? [...favorites] : recent).map(docBy).filter(Boolean);
  const title = fav ? "Избранное" : "Недавние материалы";
  return `<div class="collection">${heading(title, items.length, 1)}${items.length ? fileTable(items, title) : empty(fav ? "bookmark" : "clock", fav ? "Пока нет сохранённых материалов" : "Пока нет истории", fav ? "Нажми на закладку в открытой статье, чтобы сохранить её здесь." : "Здесь появятся статьи, которые ты открывал.")}</div>`;
}
function treeDocument(d) {
  const active = route.type === "article" && route.id === d.id;
  return `<li><a class="tree-row article${active ? " active" : ""}" ${active ? 'aria-current="page"' : ""} data-nav="article" data-id="${d.id}" href="#article/${d.id}" title="${esc(d.title)}">${I("file", 14)}<span class="label">${esc(d.title)}</span></a></li>`;
}
function treeFolder(folder) {
  const open = expanded.has(folder.id),
    active = route.type === "category" && route.id === folder.id;
  return `<li><div class="tree-row folder-row${active ? " active" : ""}"><button class="tree-disclosure" data-toggle="${folder.id}" aria-expanded="${open}" aria-label="${open ? "Свернуть" : "Раскрыть"} ${esc(folder.name)}">${I(open ? "down" : "chev", 12)}</button>
    <a class="folder-link" href="#category/${folder.id}" data-nav="category" data-id="${folder.id}" title="${esc(folder.name)}" ${active ? 'aria-current="page"' : ""}>${I(open ? "folderOpen" : "folder", 16)}<span class="label">${esc(folder.name)}</span><span class="folder-count">${countByFolder.get(folder.id)}</span></a></div>
    ${open ? `<ul class="branch">${childrenOf(folder.id).map(treeFolder).join("")}${directDocs(folder.id).map(treeDocument).join("")}</ul>` : ""}</li>`;
}
function renderSide() {
  FPProductSwitch.close();
  const old = $("treeScroll")?.scrollTop || 0;
  const nav = (type, ico, label, count) =>
    `<a href="#${type}" class="navrow ${route.type === type ? "active" : ""}" data-nav="${type}" ${route.type === type ? 'aria-current="page"' : ""}>${I(ico, 17)}<span>${label}</span>${count === undefined ? "" : `<span class="count">${count}</span>`}</a>`;
  $("sidebar").innerHTML =
    `<div class="brand"><a class="brand-link" data-nav="catalog" href="#catalog">${wordmark("DATA")}</a>${ib("panel", "sidebar", "Свернуть каталог")}</div>
    <button class="search-open" data-action="search" aria-label="Поиск по базе знаний">${I("search", 20)}<span class="search-label">Поиск</span><kbd>${shortcut}</kbd></button>
    <nav class="nav" aria-label="Основная навигация">${nav("catalog", "library", "Все материалы", docs.length)}${nav("favorites", "bookmark", "Избранное", favorites.size)}${nav("recent", "clock", "Недавние")}</nav>
    <div class="tree-scroll" id="treeScroll"><div class="group-label">Каталог ${ib("fold", "fold", expanded.size ? "Свернуть все папки" : "Раскрыть все папки")}</div><nav aria-label="Дерево материалов"><ul class="tree">${categories.map(treeFolder).join("")}${directDocs(rootFolder.id).map(treeDocument).join("")}</ul></nav></div>
    <footer class="sidebar-footer">${FPProductSwitch.trigger("data","assets/")}<button class="iconbtn" data-data="source" aria-label="Источник" title="Источник">${I("folder",21)}</button>${ib("settings","settings","Настройки")}</footer>`;
  $("treeScroll").scrollTop = old;
}
function renderTop() {
  const d = route.type === "article" ? docBy(route.id) : null;
  const current =
    d?.title ||
    {
      catalog: "Все материалы",
      recent: "Недавние",
      favorites: "Избранное",
      category: catName(route.id),
    }[route.type];
  const crumb = (id, title) =>
    `<button class="crumb-parent" data-nav="category" data-id="${id}">${esc(title)}</button>`;
  const sep = `<span class="crumb-sep">${I("chev", 12)}</span>`;
  const chain = folderAncestors(
    d?.folderId || (route.type === "category" ? route.id : rootFolder.id),
  );
  if (route.type === "category") chain.pop();
  const parent =
    route.type === "catalog"
      ? `<span class="crumb-parent">Каталог</span>`
      : `<button class="crumb-parent" data-nav="catalog">Все материалы</button>`;
  $("topbar").classList.toggle("article-view", !!d);
  $("topbar").innerHTML =
    `${ib("panel", "sidebar", "Показать или скрыть каталог", "sidebar-toggle")}
    <nav class="crumbs" aria-label="Путь к материалу"><span class="crumb-library-icon">${I("library", 16)}</span>${parent}${sep}${chain.map((f) => crumb(f.id, f.name) + sep).join("")}<span class="current" aria-current="page" title="${esc(current)}">${esc(current)}</span></nav>
    <div class="top-actions">${toolsBar()}${ib("search", "search", "Поиск · " + shortcut)}${d ? ib("bookmark", "favorite", favorites.has(d.id) ? "Удалить из избранного" : "В избранное", favorites.has(d.id) ? "active" : "") + ib("link", "copy", "Копировать ссылку") + ib(focus ? "collapse" : "expand", "focus", focus ? "Выйти из режима чтения" : "Режим чтения", focus ? "active" : "") + (sections.length ? ib("toc", "toc", "Показать или скрыть оглавление", "desktop-toc " + (tocOpen && !focus ? "active" : "")) : "") : ""}<span class="divider"></span>${ib("settings", "settings", "Настройки отображения")}</div>`;
  for (const [action, value] of [
    ["favorite", d && favorites.has(d.id)],
    ["focus", focus],
    ["toc", tocOpen],
  ])
    $("topbar")
      .querySelector(`[data-action="${action}"]`)
      ?.setAttribute("aria-pressed", String(!!value));
}
function tocButtons() {
  return sections
    .map(
      ([id, label, level]) =>
        `<button class="toc-link toc-level-${Math.min(level, 4)}" data-jump="${id}">${esc(label)}</button>`,
    )
    .join("");
}
function article(d) {
  const siblings = directDocs(d.folderId),
    index = siblings.indexOf(d),
    related = relatedDocs(d),
    date = displayDate(d.modifiedTime);
  return `<article class="document"><h1>${esc(d.title)}</h1><div class="meta">${I("clock", 13)}<span>${d.minutes} мин чтения</span>${date ? `<span>·</span><span>Обновлено ${esc(date)}</span>` : ""}</div>
    ${sections.length ? `<details class="mobile-toc"><summary>Оглавление</summary><div>${tocButtons()}</div></details>` : ""}<hr class="separator"><div class="prose">${d.html}</div>
    ${related.length ? `<section class="related"><h2>Связанные материалы</h2>${related.map(listRow).join("")}</section>` : ""}
    ${siblings.length > 1 ? `<div class="pager">${index > 0 ? `<button data-nav="article" data-id="${siblings[index - 1].id}"><small>Предыдущая</small>${esc(siblings[index - 1].title)}</button>` : "<span></span>"}${index < siblings.length - 1 ? `<button data-direction="next" data-nav="article" data-id="${siblings[index + 1].id}"><small>Следующая</small>${esc(siblings[index + 1].title)}</button>` : ""}</div>` : ""}</article>
    <aside class="right"><div class="right-inner">${sections.length ? `<div class="right-title">В этой статье</div>${tocButtons()}` : ""}${related.length ? `<div class="right-bottom"><div class="right-title">Связанные материалы</div>${related.map(listRow).join("")}</div>` : ""}</div></aside>`;
}
function render() {
  const d = route.type === "article" ? docBy(route.id) : null;
  sections = d ? d.toc.map((s) => [s.id, s.title, s.level]) : [];
  applyPrefs();
  renderSide();
  renderTop();
  const content = $("content");
  content.classList.toggle(
    "no-right",
    !d || (!sections.length && !relatedDocs(d).length),
  );
  if (d) content.innerHTML = article(d);
  else if (route.type === "category")
    content.innerHTML = categoryPage(catBy(route.id));
  else if (route.type === "favorites" || route.type === "recent")
    content.innerHTML = personalPage();
  else content.innerHTML = catalogPage();
}
