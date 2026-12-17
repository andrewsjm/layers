import { onChange, loadAll, loadSession, saveSession, sanitizeDraft } from './state.js';
import { h, hydrateIcons } from './ui.js';
import { renderBuild } from './builder.js';
import { renderCloset } from './closet.js';
import { renderOutfits } from './lookbook.js';
import { renderMore } from './more.js';

const main = document.getElementById('main');
const top = document.getElementById('topbar');
const VIEWS = { build: renderBuild, closet: renderCloset, outfits: renderOutfits, more: renderMore };
let lastView = null;

const currentView = () => {
  const v = location.hash.slice(1);
  return VIEWS[v] ? v : 'build';
};

function render() {
  const view = currentView();
  for (const tab of document.querySelectorAll('.tab')) {
    const on = tab.dataset.view === view;
    tab.classList.toggle('active', on);
    if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  }
  VIEWS[view](main, top);
  if (view !== lastView) {
    lastView = view;
    window.scrollTo(0, 0);
  }
}

async function start() {
  hydrateIcons();
  try {
    await loadAll();
  } catch (err) {
    console.error(err);
    main.replaceChildren(h('div', { class: 'empty' },
      h('h2', {}, "Couldn't open your closet"),
      h('p', {}, 'This browser blocked on-device storage. Private Browsing mode can cause this.')));
    return;
  }
  loadSession();
  sanitizeDraft();
  onChange(() => { saveSession(); render(); });
  window.addEventListener('hashchange', render);
  render();

  const secure = location.protocol === 'https:' || location.hostname === 'localhost';
  if ('serviceWorker' in navigator && secure) {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Offline mode unavailable', err));
  }
}

start();
