// More tab: install help, backup/restore, storage, erase.
import { state, changed } from './state.js';
import { APP_VERSION } from './constants.js';
import { h, icon, toast, openSheet, confirmDialog, actionSheet, pickFiles } from './ui.js';
import { buildBackupFile, deliverFile, readBackupFile, applyBackup, eraseEverything } from './backup.js';

const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(bytes > 100 * 1024 * 1024 ? 0 : 1)} MB`;

function row({ iconName, title, sub, onClick, danger = false }) {
  return h('button', { type: 'button', class: `row${danger ? ' danger' : ''}`, onclick: onClick },
    icon(iconName),
    h('div', { class: 'row-main' }, h('div', { class: 'row-title' }, title), sub ? h('div', { class: 'row-sub' }, sub) : null));
}

async function exportBackup() {
  if (!state.items.length && !state.outfits.length) { toast('Nothing to back up yet'); return; }
  toast('Preparing backup…', 10000);
  let file;
  try { file = await buildBackupFile(); } catch (err) { console.error(err); toast('Backup failed'); return; }
  toast(`Backup ready (${mb(file.size)})`, 1500);
  // A second tap is needed: iPhone only opens the share sheet straight from a tap.
  const sheet = openSheet({ title: 'Backup ready' });
  sheet.body.append(
    h('p', {}, `${state.items.length} items and ${state.outfits.length} outfits, ${mb(file.size)}.`),
    h('p', { class: 'hint' }, 'On iPhone choose “Save to Files” (or AirDrop it to your laptop). To move your closet to another device, open Layers there and use Import backup.'));
  sheet.foot.append(h('button', { type: 'button', class: 'btn primary block', onclick: async () => {
    const result = await deliverFile(file);
    if (result !== 'cancelled') sheet.close();
    if (result === 'downloaded') toast('Backup downloaded');
  } }, icon('download'), 'Save backup file'));
}

async function importBackup() {
  const [file] = await pickFiles(document.getElementById('backup-input'));
  if (!file) return;
  let data;
  try {
    toast('Reading backup…', 10000);
    data = await readBackupFile(file);
  } catch (err) {
    toast(err.message || "Couldn't read that file", 3500);
    return;
  }
  toast(`Found ${data.items.length} items and ${data.outfits.length} outfits`, 2000);
  const hasData = state.items.length || state.outfits.length;
  let mode = 'merge';
  if (hasData) {
    mode = await actionSheet({
      title: `Import ${data.items.length} items & ${data.outfits.length} outfits`,
      actions: [
        { id: 'merge', label: 'Merge with my closet', icon: 'plus' },
        { id: 'replace', label: 'Replace everything on this device', icon: 'trash', danger: true },
      ],
    });
    if (!mode) return;
    if (mode === 'replace') {
      const ok = await confirmDialog({
        title: 'Replace everything?',
        message: `Your current ${state.items.length} items and ${state.outfits.length} outfits on this device will be deleted and replaced by the backup.`,
        confirm: 'Replace', danger: true,
      });
      if (!ok) return;
    }
  }
  try {
    const result = await applyBackup(data, mode);
    changed();
    toast(`Imported ${result.items} items and ${result.outfits} outfits`, 3000);
  } catch (err) {
    console.error(err);
    toast('Import failed. Your device may be out of space.', 3500);
  }
}

async function erase() {
  const ok = await confirmDialog({
    title: 'Erase everything?',
    message: `This deletes all ${state.items.length} items and ${state.outfits.length} outfits from this device. Export a backup first if you want to keep them. This can't be undone.`,
    confirm: 'Erase', danger: true,
  });
  if (!ok) return;
  await eraseEverything();
  changed();
  toast('Everything erased');
}

async function storageInfo(el) {
  try {
    const [est, persisted] = await Promise.all([navigator.storage?.estimate?.(), navigator.storage?.persisted?.()]);
    const parts = [];
    if (est?.usage != null) parts.push(`Using ${mb(est.usage)}`);
    parts.push(persisted ? 'Protected from automatic cleanup' : 'Not yet protected from automatic cleanup');
    el.textContent = parts.join(' · ');
  } catch {
    el.textContent = 'Storage details unavailable';
  }
}

export function renderMore(main, top) {
  top.replaceChildren(h('div', { class: 'title-wrap' }, h('h1', {}, 'More')));
  const storageSub = h('span', {}, 'Checking…');
  storageInfo(storageSub);

  const install = !isStandalone()
    ? [h('div', { class: 'group-title' }, 'Install on iPhone'),
      h('div', { class: 'group' },
        h('div', { class: 'row', style: 'border:0' }, icon('phone'),
          h('div', { class: 'row-main' },
            h('div', { class: 'row-title' }, 'Add Layers to your Home Screen'),
            h('div', { class: 'row-sub' }, isIOS() ? 'It then opens full-screen and works offline.' : 'Open this page in Safari on your iPhone, then:'))),
        h('ol', { class: 'steps' },
          h('li', {}, 'Tap the Share button (in newer iOS versions it is in the ••• menu).'),
          h('li', {}, 'Choose “Add to Home Screen”, then tap Add.'),
          h('li', {}, 'Open Layers from its new icon. Your closet is stored inside the app on that phone.')))]
    : [];

  main.replaceChildren(
    ...install,
    h('div', { class: 'group-title' }, 'Backup'),
    h('div', { class: 'group' },
      row({ iconName: 'upload', title: 'Export backup', sub: `${state.items.length} items · ${state.outfits.length} outfits, photos included`, onClick: exportBackup }),
      row({ iconName: 'download', title: 'Import backup', sub: 'Load a backup file from this or another device', onClick: importBackup })),
    h('div', { class: 'group-title' }, 'Storage'),
    h('div', { class: 'group' },
      h('div', { class: 'row' }, icon('shield'),
        h('div', { class: 'row-main' },
          h('div', { class: 'row-title' }, 'Stored on this device only'),
          h('div', { class: 'row-sub' }, storageSub))),
      row({ iconName: 'trash', title: 'Erase everything', sub: 'Delete all items and outfits on this device', onClick: erase, danger: true })),
    h('p', { class: 'hint center', style: 'margin-top:28px' }, `Layers ${APP_VERSION} · proof of concept`));
}
