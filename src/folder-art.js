Object.assign(paths, {
  file: '<path d="M6.5 2.8h7.8l4.7 4.7v12.7a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Z"/><path d="M14 3v5h5M8.8 12.5h6.6M8.8 16h4.8"/>',
  folder:
    '<path d="M3 7V5.8a1.8 1.8 0 0 1 1.8-1.8h4.1c1.4 0 1.9 2.4 3.3 2.4h6.9A1.9 1.9 0 0 1 21 8.3v9.9a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 18.2Z"/>',
  folderOpen:
    '<path d="M3.3 18.3V6.2A1.7 1.7 0 0 1 5 4.5h4c1.3 0 1.8 2.4 3.2 2.4H18a1.7 1.7 0 0 1 1.7 1.7v1.1"/><path d="M3.4 18.6 6 10.9a1.4 1.4 0 0 1 1.3-1h13.1a1.2 1.2 0 0 1 1.2 1.6l-2.4 7.3a1.7 1.7 0 0 1-1.6 1.1H4.5a1.2 1.2 0 0 1-1.1-1.3Z"/>',
  library:
    '<ellipse cx="12" cy="5.6" rx="8.1" ry="3.1"/><path d="M3.9 5.6v12.7c0 1.7 3.6 3.2 8.1 3.2s8.1-1.5 8.1-3.2V5.6M3.9 12c0 1.8 3.6 3.2 8.1 3.2s8.1-1.4 8.1-3.2"/>',
});
const booklets = {
  management: {
    angle: -6,
    tilt: 7,
    ink: '<path d="M14 11h20m-10 0v7m-12 0h24m-24 0v4m24-4v4"/><rect x="7" y="23" width="10" height="5" rx="1"/><rect x="31" y="23" width="10" height="5" rx="1"/>',
  },
  sales: {
    angle: 3,
    tilt: -7,
    ink: '<path d="M10 28V12m0 16h34m-29-6 7-5 5 2L38 8m-6 0h6v6"/>',
  },
  marketing: {
    angle: -9,
    tilt: 5,
    ink: '<circle cx="27" cy="18" r="13"/><circle cx="27" cy="18" r="9"/><circle cx="27" cy="18" r="5"/><path d="M10 32 41 6"/>',
  },
  psychology: {
    angle: 5,
    tilt: -4,
    ink: '<path d="M8 22c8 0 6-14 15-14s8 18 18 18M8 16c9 0 10 12 17 10s11-14 17-14"/><circle cx="22" cy="8" r="2"/>',
  },
  research: {
    angle: -3,
    tilt: 8,
    ink: '<circle cx="24" cy="15" r="9"/><circle cx="24" cy="15" r="5.8"/><path d="m31 22 9 9M9 10h4m-5 6h4m24-8h8"/>',
  },
  tools: {
    angle: -8,
    tilt: -4,
    ink: '<path d="m10 22 23-16 6 9-23 16ZM16 19l3 4m3-8 3 4m3-8 3 4"/>',
  },
};
function folderArt(c) {
  const b = booklets[c.id] || booklets[c.visual] || booklets.tools,
    id = `art-${c.id}`;
  const url = (name) => `url(#${id}-${name})`;
  const panel =
    "M30.32 73.88C30.32 67.16 35.36 61.84 42.64 61.84H77.92C87.16 61.84 94.44 57.08 99.48 50.36L108.16 37.76C113.48 30.48 120.76 26 128.88 26H161.36C168.08 26 173.68 31.6 173.68 38.32V119.52C173.68 126.52 168.08 131.84 161.36 131.84H42.64C35.92 131.84 30.32 126.24 30.32 119.52Z";
  return `<svg class="folder-art" viewBox="0 0 204 148" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}-back" x2=".95" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#484848"/><stop offset=".55" stop-color="#303030"/><stop offset="1" stop-color="#202020"/></linearGradient>
      <linearGradient id="${id}-face" x1="0" y1="0" x2=".88" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#515151"/><stop offset=".31" stop-color="#414141"/><stop offset=".8" stop-color="#303030"/><stop offset="1" stop-color="#2a2a2a"/></linearGradient>
      <linearGradient id="${id}-paper" x2=".15" y2="1"><stop stop-color="#eeeeec"/><stop offset=".55" stop-color="#cdcdcc"/><stop offset="1" stop-color="#999"/></linearGradient>
      <linearGradient id="${id}-rim" x2=".6" y2="1"><stop stop-color="#6c6c6c"/><stop offset=".58" stop-color="#454545"/><stop offset="1" stop-color="#353535"/></linearGradient>
      <pattern id="${id}-grain" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5h1m1 2h.6" stroke="#fff" stroke-opacity=".065" stroke-width=".55"/></pattern>
      <filter id="${id}-shadow" x="-14%" y="-25%" width="128%" height="155%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <path d="${panel}" transform="translate(0 3)" fill="#000" opacity=".32" filter="${url("shadow")}"/>
    <path d="M31.16 48.12C31.16 41.12 36.48 35.52 43.48 35.52H160.52C167.52 35.52 173.12 41.12 173.12 48.12V119.24C173.12 126.24 167.52 131.84 160.52 131.84H43.48C36.48 131.84 31.16 126.24 31.16 119.24Z" fill="${url("back")}" stroke="#454545"/>
    <g class="sheets">
      <g transform="translate(39 21) rotate(${b.angle} 30 24)">
        <rect x="1" y="1" width="77" height="57" rx="5" fill="#222" opacity=".35"/>
        <rect width="77" height="57" rx="5" fill="${url("paper")}"/>
        <g transform="translate(6 6)" stroke="#858585" stroke-width="1.15"><path d="M0 1h16m3 0h5M0 6h38m-38 4h31" opacity=".75"/></g>
      </g>
      <g transform="translate(98 14) rotate(${b.tilt} 28 24)">
        <rect x="1" y="1" width="62" height="55" rx="4" fill="#222" opacity=".4"/>
        <rect width="62" height="55" rx="4" fill="${url("paper")}"/>
        <g stroke="#858585" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" transform="translate(9 1)">${b.ink}</g>
      </g>
    </g>
    <path d="${panel}" transform="translate(0 2.8)" fill="#191919"/>
    <path d="${panel}" fill="${url("face")}" stroke="${url("rim")}" stroke-width="1.15"/>
    <path d="${panel}" fill="${url("grain")}"/>
    <path d="M33.68 73.32C33.96 67.72 37.6 63.8 42.92 63.8H77.92C88 63.8 96.12 58.48 101.16 51.48L109.84 39.16C114.88 32.16 121.6 27.96 128.88 27.96H161.36" stroke="#fff" stroke-opacity=".095"/>
    <circle cx="53" cy="112" r="11.5" fill="#262626" stroke="#555" stroke-width="1"/>
    <g transform="translate(46 105) scale(.585)" stroke="#d3d3d3" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[c.icon]}</g>
  </svg>`;
}
