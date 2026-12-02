"use strict";
const paths = {
  logo: '<path d="M6 4h12v4H10v4h6v4h-6v4H6z" fill="currentColor" stroke="none"/><path d="M18 4h3v3h-3z" fill="currentColor" stroke="none"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  folder: '<path d="M3 6h7l2 2h9v12H3z"/>',
  folderOpen: '<path d="M3 19V5h7l2 3h8v3M3 19l4-8h15l-4 8z"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m12 5-7 7 7 7M5 12h14"/>',
  right: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  toc: '<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',
  moon: '<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  settings:
    '<path d="M19.76 10.06 L21.85 10.26 L21.85 13.74 L19.76 13.94 L18.86 16.12 L20.19 17.74 L17.74 20.19 L16.12 18.86 L13.94 19.76 L13.74 21.85 L10.26 21.85 L10.06 19.76 L7.88 18.86 L6.26 20.19 L3.81 17.74 L5.14 16.12 L4.24 13.94 L2.15 13.74 L2.15 10.26 L4.24 10.06 L5.14 7.88 L3.81 6.26 L6.26 3.81 L7.88 5.14 L10.06 4.24 L10.26 2.15 L13.74 2.15 L13.94 4.24 L16.12 5.14 L17.74 3.81 L20.19 6.26 L18.86 7.88 Z"/><circle cx="12" cy="12" r="3"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  collapse: '<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8m-6 0h6v6"/>',
  megaphone: '<path d="m3 9 4-1 12-5v16L7 14H3zm4 5 2 7h3l-2-6"/>',
  brain:
    '<path d="M12 5c-1-4-7-3-7 2-3 1-3 7 0 8-1 5 5 7 7 3m0-13c1-4 7-3 7 2 3 1 3 7 0 8 1 5-5 7-7 3M12 5v13M5 7l3 2m11-2-3 2"/>',
  book: '<path d="M12 5c-3-2-7-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1zm0 0v15"/>',
  tool: '<path d="M14 6a5 5 0 0 0-6 6L3 17l4 4 5-5a5 5 0 0 0 6-6l-4 4-4-4z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  external: '<path d="M13 4h7v7m0-7L10 14M20 14v6H4V4h6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  fold: '<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',
  arrow: '<path d="m7 17 10-10M7 7h10v10"/>',
  spark:
    '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
};
const I = (n, s = 17) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n] || paths.file}</svg>`;
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const brandLogo =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDMwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyOTkuNDQ5IiBoZWlnaHQ9IjI5OS40NDkiIHJ4PSI3OC40OTc2IiBmaWxsPSIjMjYyNjI2Ii8+CjxwYXRoIGQ9Ik0zMi4zNzI5IDkwLjgyNDJDMzIuMzcyOSA4My4wMDIyIDM4LjcxNCA3Ni42NjExIDQ2LjUzNjEgNzYuNjYxMUgxODguODQyVjI0Ny42MTZINDYuNTM2MUMzOC43MTQgMjQ3LjYxNiAzMi4zNzI5IDI0MS4yNzUgMzIuMzcyOSAyMzMuNDUzVjkwLjgyNDJaIiBmaWxsPSIjNUE1QTVBIi8+CjxwYXRoIGQ9Ik02NS44MjkxIDIxMy4wOEw4MC4wODA4IDExMS4yODJIMTQ0LjIxM0wxNDIuNDY4IDEyNC4yMjVIOTQuMTg3TDg5LjgyNDIgMTU1LjYzN0gxMjkuNjcxTDEyNy45MjYgMTY4LjQzNEg4Ny45MzM3TDgxLjgyNTkgMjEzLjA4SDY1LjgyOTFaIiBmaWxsPSIjMjYyNjI2Ii8+CjxwYXRoIGQ9Ik02MS4zMzI5IDIxMy4wOEw3NS41ODQ1IDExMS4yODJIMTM5LjcxN0wxMzcuOTcyIDEyNC4yMjVIODkuNjkwOEw4NS4zMjggMTU1LjYzN0gxMjUuMTc0TDEyMy40MjkgMTY4LjQzNEg4My40Mzc1TDc3LjMyOTYgMjEzLjA4SDYxLjMzMjlaIiBmaWxsPSIjMjYyNjI2Ii8+CjxwYXRoIGQ9Ik0xMzUuMjI0IDUxLjcwN0wxODguODQyIDc2LjU2MzFWMjQ3LjUxOEwxMTAuODMyIDIyMi42NjJMMTM1LjIyNCA1MS43MDdaIiBmaWxsPSIjNDE0MTQxIi8+CjxwYXRoIGQ9Ik0xMzQuODg3IDUxLjcwN0gyNTMuMTM4QzI2MC45NiA1MS43MDcgMjY3LjMwMSA1OC4wNDgxIDI2Ny4zMDEgNjUuODcwMlYyMDguNDk5QzI2Ny4zMDEgMjE2LjMyMSAyNjAuOTYgMjIyLjY2MiAyNTMuMTM4IDIyMi42NjJIMTEwLjgzMkwxMzQuODg3IDUxLjcwN1oiIGZpbGw9IiM5Njk2OTYiLz4KPHBhdGggZD0iTTE1OS4zOTEgMTg4LjEyNkwxNzMuNjQzIDg2LjMyODFIMjA5LjI3MkMyMTcuNDE2IDg2LjMyODEgMjIzLjkxMiA4Ny43MzM5IDIyOC43NTkgOTAuNTQ1NUMyMzMuNzA0IDkzLjI2MDEgMjM3LjE0NSA5Ni45NDQyIDIzOS4wODQgMTAxLjU5OEMyNDEuMDIzIDEwNi4yNTEgMjQxLjU1NyAxMTEuNTg0IDI0MC42ODQgMTE3LjU5NUMyMzkuOTA4IDEyMi45MjcgMjM3Ljk2OSAxMjcuODcxIDIzNC44NjcgMTMyLjQyOEMyMzEuNzY1IDEzNi45ODUgMjI3LjQ1IDE0MC42MiAyMjEuOTI0IDE0My4zMzVDMjE2LjM5OCAxNDYuMDQ5IDIwOS41MTUgMTQ3LjQwNyAyMDEuMjc0IDE0Ny40MDdIMTgxLjA2TDE3NS4zODggMTg4LjEyNkgxNTkuMzkxWk0xODIuODA1IDEzNC4zMThIMjAxLjg1NkMyMDkuMDMgMTM0LjMxOCAyMTQuNDExIDEzMi43MTkgMjE3Ljk5OCAxMjkuNTE5QzIyMS41ODUgMTI2LjIyMyAyMjMuODE1IDEyMS44MTIgMjI0LjY4NyAxMTYuMjg2QzIyNS40NjMgMTEwLjk1MyAyMjQuNTQyIDEwNi44MzMgMjIxLjkyNCAxMDMuOTI1QzIxOS4zMDcgMTAwLjkxOSAyMTQuNDU5IDk5LjQxNjQgMjA3LjM4MiA5OS40MTY0SDE4Ny44OTVMMTgyLjgwNSAxMzQuMzE4WiIgZmlsbD0iIzI2MjYyNiIvPgo8cGF0aCBkPSJNMTU0Ljg5NSAxODguMTI2TDE2OS4xNDcgODYuMzI4MUgyMDQuNzc2QzIxMi45MiA4Ni4zMjgxIDIxOS40MTYgODcuNzMzOSAyMjQuMjYzIDkwLjU0NTVDMjI5LjIwNyA5My4yNjAxIDIzMi42NDkgOTYuOTQ0MiAyMzQuNTg4IDEwMS41OThDMjM2LjUyNyAxMDYuMjUxIDIzNy4wNiAxMTEuNTg0IDIzNi4xODggMTE3LjU5NUMyMzUuNDEyIDEyMi45MjcgMjMzLjQ3MyAxMjcuODcxIDIzMC4zNzEgMTMyLjQyOEMyMjcuMjY4IDEzNi45ODUgMjIyLjk1NCAxNDAuNjIgMjE3LjQyOCAxNDMuMzM1QzIxMS45MDIgMTQ2LjA0OSAyMDUuMDE4IDE0Ny40MDcgMTk2Ljc3OCAxNDcuNDA3SDE3Ni41NjRMMTcwLjg5MiAxODguMTI2SDE1NC44OTVaTTE3OC4zMDkgMTM0LjMxOEgxOTcuMzU5QzIwNC41MzQgMTM0LjMxOCAyMDkuOTE0IDEzMi43MTkgMjEzLjUwMiAxMjkuNTE5QzIxNy4wODkgMTI2LjIyMyAyMTkuMzE5IDEyMS44MTIgMjIwLjE5MSAxMTYuMjg2QzIyMC45NjcgMTEwLjk1MyAyMjAuMDQ2IDEwNi44MzMgMjE3LjQyOCAxMDMuOTI1QzIxNC44MSAxMDAuOTE5IDIwOS45NjMgOTkuNDE2NCAyMDIuODg2IDk5LjQxNjRIMTgzLjM5OUwxNzguMzA5IDEzNC4zMThaIiBmaWxsPSIjMjYyNjI2Ii8+Cjwvc3ZnPgo=";
