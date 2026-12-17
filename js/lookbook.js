// Outfits tab: saved outfits as mini figures.
import { state, changed, outfitItemIds } from './state.js';
import { h, icon, actionSheet } from './ui.js';
import { renderFigure } from './builder.js';
import { okToReplaceDraft, loadOutfitIntoDraft, renameOutfit, duplicateOutfit, deleteOutfit } from './actions.js';

async function openOutfit(o) {
  if (state.draft.id !== o.id && !(await okToReplaceDraft('Open this outfit?'))) return;
  if (state.draft.id !== o.id) loadOutfitIntoDraft(o);
  changed();
  location.hash = '#build';
}

async function outfitMenu(o) {
  const choice = await actionSheet({
    title: o.name,
    actions: [
      { id: 'open', label: 'Open in builder', icon: 'open' },
      { id: 'rename', label: 'Rename', icon: 'pencil' },
      { id: 'duplicate', label: 'Duplicate', icon: 'copy' },
      { id: 'delete', label: 'Delete', icon: 'trash', danger: true },
    ],
  });
  if (choice === 'open') openOutfit(o);
  if (choice === 'rename') renameOutfit(o);
  if (choice === 'duplicate') duplicateOutfit(o);
  if (choice === 'delete') deleteOutfit(o);
}

export function renderOutfits(main, top) {
  top.replaceChildren(h('div', { class: 'title-wrap' }, h('h1', {}, 'Outfits')));
  if (!state.outfits.length) {
    main.replaceChildren(h('div', { class: 'empty' },
      icon('grid', 'big'),
      h('h2', {}, 'No saved outfits yet'),
      h('p', {}, 'Put an outfit together in Build, then tap Save. It will show up here.'),
      h('a', { class: 'btn accent', href: '#build' }, icon('figure'), 'Build an outfit')));
    return;
  }
  const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  main.replaceChildren(h('div', { class: 'outfit-grid' }, state.outfits.map((o) => {
    const n = outfitItemIds(o).length;
    return h('article', { class: `outfit-card${state.draft.id === o.id ? ' current' : ''}` },
      h('button', { type: 'button', class: 'outfit-open', 'aria-label': `Open ${o.name}`, onclick: () => openOutfit(o) },
        renderFigure(o)),
      h('div', { class: 'outfit-meta' },
        h('div', { class: 'text' },
          h('div', { class: 'outfit-name' }, o.name),
          h('div', { class: 'outfit-sub' }, `${n} piece${n === 1 ? '' : 's'} · ${fmt.format(o.updatedAt)}`)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Options for ${o.name}`, onclick: () => outfitMenu(o) }, icon('more'))));
  })));
}
