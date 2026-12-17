// Simple 24×24 line icons, drawn for this app.
const s = (inner) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

export const ICONS = {
  plus: s('<path d="M12 5v14M5 12h14"/>'),
  x: s('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  check: s('<path d="M5 12.5l4.5 4.5L19 7"/>'),
  shuffle: s('<path d="M3 7h3.2c2.1 0 3.3 1 4.5 2.9l2.6 4.2c1.2 1.9 2.4 2.9 4.5 2.9H21"/><path d="M18 14l3 3-3 3"/><path d="M3 17h3.2c1.5 0 2.6-.5 3.5-1.5"/><path d="M14.3 8.5c.9-1 2-1.5 3.5-1.5H21"/><path d="M18 4l3 3-3 3"/>'),
  lock: s('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  unlock: s('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/>'),
  layers: s('<path d="M12 3 3 7.5 12 12l9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5 12 21l9-4.5"/>'),
  stack: s('<rect x="3" y="3" width="12" height="12" rx="2"/><rect x="9" y="9" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".18"/>'),
  spread: s('<rect x="2.5" y="5" width="5.5" height="14" rx="1.5"/><rect x="9.25" y="5" width="5.5" height="14" rx="1.5"/><rect x="16" y="5" width="5.5" height="14" rx="1.5"/>'),
  up: s('<path d="M6 15l6-6 6 6"/>'),
  down: s('<path d="M6 9l6 6 6-6"/>'),
  trash: s('<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>'),
  search: s('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  sliders: s('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  more: s('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>'),
  download: s('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  upload: s('<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>'),
  camera: s('<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>'),
  copy: s('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'),
  pencil: s('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
  shield: s('<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>'),
  phone: s('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
  info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/>'),
  open: s('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  newDoc: s('<path d="M12 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/><path d="M15.5 4.5l4 4L12 16H8v-4l7.5-7.5z"/>'),
  // tab bar
  figure: s('<circle cx="12" cy="4.6" r="2.2"/><path d="M8 8.6h8l-1.3 6.6H9.3L8 8.6z"/><path d="M10.4 15.2 10 21M13.6 15.2 14 21"/>'),
  hanger: s('<path d="M12 8.5V7.4c0-.7.4-1.1 1-1.5.7-.4 1.2-1 1.2-1.8a2.2 2.2 0 0 0-4.4 0"/><path d="M12 8.5 3.3 14.8c-.9.7-.4 2.2.7 2.2h16c1.1 0 1.6-1.5.7-2.2L12 8.5z"/>'),
  grid: s('<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>'),
  moreCircle: s('<circle cx="12" cy="12" r="9"/><circle cx="8" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="16" cy="12" r="1" fill="currentColor"/>'),
  // clothing categories
  hat: s('<path d="M7 14.2l1.2-6.5a1.5 1.5 0 0 1 1.5-1.2h4.6a1.5 1.5 0 0 1 1.5 1.2l1.2 6.5"/><path d="M2.5 15.6c2.6 1.6 5.7 2.4 9.5 2.4s6.9-.8 9.5-2.4c-2.4-1.2-5.6-1.6-9.5-1.6s-7.1.4-9.5 1.6z"/>'),
  glasses: s('<circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 13.4c1.3-.9 2.7-.9 4 0"/><path d="M3 13 4.6 8.6M21 13l-1.6-4.4"/>'),
  shirt: s('<path d="M8.5 3.5 4 6l-1.5 4 3 1.3L6 20.5h12l.5-9.2 3-1.3L20 6l-4.5-2.5c-.6 1.4-1.9 2.3-3.5 2.3s-2.9-.9-3.5-2.3z"/>'),
  jacket: s('<path d="M8.5 3.5 4.5 5.5 3 20h3.5l.8-8.5L7 20.5h10l-.3-9 .8 8.5H21L19.5 5.5l-4-2L12 7 8.5 3.5z"/><path d="M12 7v13.5"/>'),
  pants: s('<path d="M6.5 3.5h11l1.5 17h-5L12 10l-2 10.5H5l1.5-17z"/><path d="M6.3 6.5h11.4"/>'),
  socks: s('<path d="M8 3.5h6v9.2l3.8 3a2.5 2.5 0 0 1-3 4l-5.6-3.6A2.5 2.5 0 0 1 8 14V3.5z"/><path d="M8 6.5h6"/>'),
  shoe: s('<path d="M2.5 17.5V12l4.5-.8L9.5 7l3.5 3.3 4.2 1.4c2.6.8 4.3 2.3 4.3 4.3v1.5z"/><path d="M2.5 17.5V19a1 1 0 0 0 1 1h17a1 1 0 0 0 1-1v-1.5"/><path d="M11.5 11.5l1-1M13.5 12.5l1-1"/>'),
};
