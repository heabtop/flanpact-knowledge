function applyPrefs() {
  document.documentElement.dataset.theme =
    theme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;
  document.documentElement.dataset.fpTheme=document.documentElement.dataset.theme;document.documentElement.style.setProperty("--font", font + "px");
  $("app").classList.toggle("side-hidden", !sidebarOpen);
  $("app").classList.toggle("hide-right", !tocOpen);
  $("app").classList.toggle("focus", focus);
}
function empty(ico, title, desc) {
  return `<div class="empty">${I(ico, 32)}<strong>${title}</strong>${desc}<p><button class="primary" data-nav="catalog">Открыть каталог</button></p></div>`;
}
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2100);
}
function openModal(id) {
  FPProductSwitch.close();
  previousFocus = document.activeElement;
  $(id).classList.add("open");
  $("app").inert = true;
}
function closeModal(id, restore = true) {
  if (!$(id).classList.contains("open")) return;
  $(id).classList.remove("open");
  if (!document.querySelector(".modal-backdrop.open")) $("app").inert = false;
  if (restore) {
    const trigger = previousFocus?.isConnected
      ? previousFocus
      : $("topbar").querySelector(
          id === "settingsModal"
            ? '[data-action="settings"]'
            : '[data-action="search"]',
        );
    trigger?.focus({ preventScroll: true });
  }
}
function openSearch() {
  openModal("searchModal");
  $("searchBar").innerHTML =
    `${I("search", 22)}<input id="searchInput" autocomplete="off" placeholder="Найти материал..." aria-label="Поисковый запрос"><button class="iconbtn" data-action="search-close" aria-label="Закрыть поиск">${I("x", 19)}</button>`;
  $("searchInput").addEventListener("input", () => {
    selection = 0;
    search();
  });
  selection = 0;
  search();
  $("searchInput").focus();
}
function highlight(t, q) {
  if (!q.trim()) return esc(t);
  const terms = q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return esc(t);
  const re = new RegExp("(" + terms.join("|") + ")", "gi");
  return t
    .split(re)
    .map((s, i) => (i % 2 ? `<mark>${esc(s)}</mark>` : esc(s)))
    .join("");
}
function updateSelection() {
  document.querySelectorAll(".result").forEach((el, i) => {
    el.classList.toggle("selected", i === selection);
    el.setAttribute("aria-selected", i === selection);
  });
  document
    .querySelectorAll(".result")
    [selection]?.scrollIntoView({ block: "nearest" });
}
function renderSettings() {
  $("settingsPanel").innerHTML =
    `<div class="settings-head">Настройки отображения${ib("x", "settings-close", "Закрыть")}</div><div class="setting"><span>Источник<small>${esc(sourceName())}</small></span><button class="seg" data-data="source">Сменить папку</button></div><div class="setting"><span>Тема<small>Оформление интерфейса</small></span><div class="seg">${["dark", "light", "system"].map((t, i) => `<button class="${theme === t ? "active" : ""}" data-theme-value="${t}" aria-pressed="${theme === t}">${["Тёмная", "Светлая", "Авто"][i]}</button>`).join("")}</div></div><div class="setting"><span>Размер текста<small>В режиме чтения</small></span><div class="seg"><button data-action="font-down" aria-label="Уменьшить размер текста" ${font <= 14 ? "disabled" : ""}>−</button><button disabled style="opacity:1;cursor:default">${font} px</button><button data-action="font-up" aria-label="Увеличить размер текста" ${font >= 22 ? "disabled" : ""}>+</button></div></div><div class="setting"><span>Оглавление<small>Правая панель на широком экране</small></span><button class="seg" data-action="toc-setting" aria-pressed="${tocOpen}">${tocOpen ? "Включено" : "Выключено"}</button></div><div style="padding:15px 19px;color:var(--muted);font-size:12px">Настройки сохраняются в этом браузере.</div>`;
}
async function copyLink() {
  const text = location.href;
  try {
    await navigator.clipboard.writeText(text);
    toast("Ссылка скопирована");
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    toast(ok ? "Ссылка скопирована" : "Скопируй адрес из строки браузера");
  }
}
