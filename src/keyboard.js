document.addEventListener("keydown", (e) => {
  if ($("panel").open) return;
  const searchOpen = $("searchModal").classList.contains("open"),
    settingsOpen = $("settingsModal").classList.contains("open");
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (settingsOpen) closeModal("settingsModal", false);
    if (searchOpen) closeModal("searchModal");
    else openSearch();
    return;
  }
  if (e.key === "Escape") {
    if (searchOpen) closeModal("searchModal");
    else if (settingsOpen) closeModal("settingsModal");
    else if ($("app").classList.contains("drawer-open")) setDrawer(false, true);
    else if (focus) {
      focus = false;
      applyPrefs();
      renderTop();
    }
    return;
  }
  if (
    searchOpen &&
    ["ArrowDown", "ArrowUp", "Enter"].includes(e.key) &&
    document.activeElement?.id === "searchInput"
  ) {
    e.preventDefault();
    if (e.key === "Enter") {
      if (searchMatches[selection])
        navigate("article", searchMatches[selection].id);
      return;
    }
    if (searchMatches.length) {
      selection =
        (selection + (e.key === "ArrowDown" ? 1 : -1) + searchMatches.length) %
        searchMatches.length;
      updateSelection();
    }
  }
  if (e.key === "Tab" && (searchOpen || settingsOpen)) {
    const dialog = searchOpen ? $("searchModal") : $("settingsModal"),
      els = [
        ...dialog.querySelectorAll(
          'button:not(:disabled),input,[tabindex="0"]',
        ),
      ];
    if (!els.length) return;
    if (e.shiftKey && document.activeElement === els[0]) {
      e.preventDefault();
      els.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === els.at(-1)) {
      e.preventDefault();
      els[0].focus();
    }
  }
});
