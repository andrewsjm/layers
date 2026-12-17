// Small UI toolkit: element builder, icons, sheets, dialogs, toasts, chip groups.
import { ICONS } from './icons.js';

/** Create an element: h('button', { class: 'btn', onclick }, 'Label'). */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

export function icon(name, cls = '') {
  const span = document.createElement('span');
  span.className = `icon ${cls}`.trim();
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = ICONS[name] || '';
  return span;
}

/** Fill <span data-icon="..."> placeholders in static HTML. */
export function hydrateIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) el.innerHTML = ICONS[el.dataset.icon] || '';
}

function topLayerHost() {
  const open = document.querySelectorAll('dialog[open]');
  return open.length ? open[open.length - 1] : document.body;
}

let toastEl;
let toastTimer;
export function toast(message, ms = 2200) {
  if (!toastEl) toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
  const host = topLayerHost();
  if (toastEl.parentNode !== host) host.append(toastEl);
  toastEl.textContent = message;
  requestAnimationFrame(() => toastEl.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

/** Bottom sheet (centered card on wide screens). Returns { dlg, body, foot, close, setTitle }. */
export function openSheet({ title = '', className = '', dismissible = true, onClose } = {}) {
  const titleEl = h('h2', { class: 'sheet-title', tabindex: '-1', autofocus: true }, title);
  const body = h('div', { class: 'sheet-body' });
  const foot = h('div', { class: 'sheet-foot' });
  const dlg = h('dialog', { class: `sheet ${className}`.trim() },
    h('div', { class: 'sheet-inner' },
      h('div', { class: 'sheet-head' },
        titleEl,
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: () => dlg.close() }, icon('x'))),
      body,
      foot));
  if (dismissible) dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); onClose?.(); });
  document.body.append(dlg);
  dlg.showModal();
  return { dlg, body, foot, close: () => dlg.close(), setTitle: (t) => { titleEl.textContent = t; } };
}

export function confirmDialog({ title, message = '', confirm = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let result = false;
    const dlg = h('dialog', { class: 'alert', role: 'alertdialog' },
      h('div', { class: 'alert-inner' },
        h('h3', {}, title),
        message ? h('p', {}, message) : null,
        h('div', { class: 'alert-actions' },
          h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, cancel),
          h('button', { type: 'button', class: `btn ${danger ? 'danger-fill' : 'primary'}`, autofocus: true,
            onclick: () => { result = true; dlg.close(); } }, confirm))));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

export function promptDialog({ title, message = '', value = '', placeholder = '', confirm = 'Save' }) {
  return new Promise((resolve) => {
    let result = null;
    const input = h('input', { class: 'input', type: 'text', value, placeholder, maxlength: '60', autofocus: true, enterkeyhint: 'done' });
    const form = h('form', { method: 'dialog' },
      h('h3', {}, title),
      message ? h('p', {}, message) : null,
      input,
      h('div', { class: 'alert-actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Cancel'),
        h('button', { type: 'submit', class: 'btn primary' }, confirm)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) { input.focus(); return; }
      result = v;
      dlg.close();
    });
    const dlg = h('dialog', { class: 'alert' }, h('div', { class: 'alert-inner' }, form));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
    document.body.append(dlg);
    dlg.showModal();
    const focusInput = () => { input.focus(); input.select(); };
    focusInput();
    // A sheet that just closed can hand focus back to its opener a moment later; take it back.
    requestAnimationFrame(() => { if (document.activeElement !== input && dlg.open) focusInput(); });
  });
}

/** List of choices in a sheet. Resolves with the chosen id, or null. */
export function actionSheet({ title, actions }) {
  return new Promise((resolve) => {
    let chosen = null;
    const sheet = openSheet({ title, className: 'action', onClose: () => resolve(chosen) });
    for (const a of actions) {
      sheet.body.append(h('button', {
        type: 'button', class: `row action-row${a.danger ? ' danger' : ''}`,
        onclick: () => { chosen = a.id; sheet.close(); },
      }, a.icon ? icon(a.icon) : null, h('span', { class: 'row-main' }, a.label)));
    }
  });
}

/**
 * Toggle chips. multi: value is an array; otherwise a single id or null.
 * Updates its own DOM so it never needs a re-render.
 */
export function chipGroup({ options, value, multi = false, allowNone = true, onChange, className = '' }) {
  let cur = multi ? [...(value || [])] : (value ?? null);
  const el = h('div', { class: `chips ${className}`.trim() });
  const isOn = (id) => (multi ? cur.includes(id) : cur === id);
  const sync = () => {
    for (const c of el.children) {
      const on = isOn(c._id);
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', String(on));
    }
  };
  for (const o of options) {
    const chip = h('button', {
      type: 'button', class: 'chip',
      onclick: () => {
        if (multi) cur = cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id];
        else if (cur === o.id) { if (!allowNone) return; cur = null; } else cur = o.id;
        sync();
        onChange?.(multi ? [...cur] : cur);
      },
    },
    o.swatch ? h('span', { class: 'swatch', style: `background:${o.swatch}` }) : null,
    o.icon ? icon(o.icon) : null,
    o.label,
    o.count != null ? h('span', { class: 'count' }, String(o.count)) : null);
    chip._id = o.id;
    el.append(chip);
  }
  sync();
  return el;
}

export function segmented(options, value, onChange) {
  const el = h('div', { class: 'seg', role: 'radiogroup' });
  for (const o of options) {
    const b = h('button', {
      type: 'button', role: 'radio', class: o.id === value ? 'on' : '', 'aria-checked': String(o.id === value),
      onclick: () => {
        if (o.id === value) return;
        value = o.id;
        for (const x of el.children) {
          const on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-checked', String(on));
        }
        onChange(o.id);
      },
    }, o.icon ? icon(o.icon) : null, o.label);
    el.append(b);
  }
  return el;
}

export function field(labelText, ...content) {
  return h('div', { class: 'field' }, h('span', { class: 'field-label' }, labelText), ...content);
}

export function searchBox({ value = '', placeholder = 'Search', onInput }) {
  return h('div', { class: 'search-wrap' },
    icon('search'),
    h('input', { class: 'input', type: 'search', value, placeholder, autocomplete: 'off', enterkeyhint: 'search',
      oninput: (e) => onInput(e.target.value) }));
}

/** Open the file picker. Must be called straight from a tap (iOS requires it). */
export function pickFiles(input) {
  return new Promise((resolve) => {
    input.value = '';
    input.onchange = () => resolve([...(input.files || [])]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}
