// Clio Styles: browse the style library, make a picture with the Krea 2 Turbo Store preset, compare two pictures.
// The gallery, lightbox and split slider follow Clio Style Library's own page (lumenastrum, MIT).
import { isInSimpliGen, simpligen } from '@simpligen/plugin-toolkit';
import type { Job, QueueInputs } from '@simpligen/plugin-toolkit';
import clio from './library.json';
import more from './more.json';
import { hideNotice, showError as showErrorIn } from './notice';
import { styledPrompt } from './prompt.mjs';

// Clio's own library first, then the styles added in 1.1.0. Both lists are in category order; the stable sort joins them.
const all = [...clio.styles, ...more.styles];
const categories = [...new Set(all.map((s) => s.tradition))];
const library = { seed: clio.seed, styles: [...all].sort((a, b) => categories.indexOf(a.tradition) - categories.indexOf(b.tradition)) };

type Style = (typeof library.styles)[number];
interface Settings { subject: string; ratio: string; seed: number; keepSeed: boolean; style: string | null }
/** A picture that can be opened and compared: a library preview, or one the user made. */
interface Picture { key: string; label: string; note: string; url: string; style: Style | null; prompt: string | null }
interface Run { jobId: string; settings: Settings; job: Job | null }

const SETTINGS_KEY = 'settings';
const SOURCE_URL = 'https://github.com/lumenastrum/clio-style-preview';
const MAX_SEED = 2147483647;

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const styleByName = new Map(library.styles.map((s) => [s.name, s]));
const previews = new Map<string, Picture>(library.styles.map((s) => [s.name, {
  key: `style:${s.name}`, label: s.name, note: `${s.tradition}, library preview`, url: s.thumb, style: s, prompt: null,
}]));

const settings: Settings = { subject: '', ratio: '1:1', seed: library.seed, keepSeed: true, style: null };
const runs: Run[] = [];
let pinned: Picture[] = [];
let shown: Picture[] = [];
let shownAt = 0;
let filtered: Style[] = [];
let sortAz = false;
let opener: HTMLElement | null = null;
// Nothing is saved until the saved settings have been read, or the defaults would replace them.
let loaded = false;

const subject = $<HTMLTextAreaElement>('subject');
const ratio = $<HTMLSelectElement>('ratio');
const seed = $<HTMLInputElement>('seed');
const keepSeed = $<HTMLInputElement>('keepSeed');
const runButton = $<HTMLElement & { inputs?: QueueInputs }>('run');
const search = $<HTMLInputElement>('search');
const tradFilter = $<HTMLSelectElement>('tradFilter');
const lightbox = $('lightbox');
const compare = $('compare');

// ---------- small helpers ----------
function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

let toastTimer = 0;
function toast(text: string): void {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => $('toast').classList.remove('show'), 1800);
}
const showError = (err: unknown): void => showErrorIn($('notice'), err);

/** Must run inside a click: SimpliGen copies the text, a page opened in a browser uses the browser's own clipboard. */
function copy(text: string): void {
  const done = isInSimpliGen() ? simpligen.app.copyText({ text }) : navigator.clipboard.writeText(text);
  done.then(() => toast('Prompt copied')).catch(showError);
}

// ---------- the picture to make ----------
const chosen = (): Style | null => (settings.style === null ? null : styleByName.get(settings.style) ?? null);

function drawMaker(): void {
  const style = chosen();
  if (style) {
    const img = el('img', 'chosen-pic') as HTMLImageElement;
    img.src = style.thumb;
    img.alt = '';
    $('chosenPic').replaceChildren(img);
  } else $('chosenPic').replaceChildren(el('div', 'chosen-pic none', 'Pick a style below'));
  $('chosenName').textContent = style ? style.name : 'No style';
  $('clearStyle').hidden = !style;
}

/** Passes the settings to the run button, and keeps them for the next visit. */
function apply(): void {
  const empty = settings.subject.trim() === '';
  runButton.hidden = empty || !isInSimpliGen();
  $('needSubject').hidden = !empty || !isInSimpliGen();
  runButton.inputs = {
    prompt: styledPrompt(chosen(), settings.subject),
    options: { aspectRatio: settings.ratio, seed: settings.seed },
  };
  if (loaded) simpligen.storage.set({ key: SETTINGS_KEY, value: settings }).catch(() => {});
}

function fillFields(): void {
  subject.value = settings.subject;
  ratio.value = settings.ratio;
  seed.value = String(settings.seed);
  keepSeed.checked = settings.keepSeed;
  drawMaker();
  apply();
}

function chooseStyle(style: Style | null): void {
  settings.style = style ? style.name : null;
  drawMaker();
  apply();
}

subject.addEventListener('input', () => { settings.subject = subject.value; apply(); });
ratio.addEventListener('change', () => { settings.ratio = ratio.value; apply(); });
keepSeed.addEventListener('change', () => { settings.keepSeed = keepSeed.checked; apply(); });
seed.addEventListener('input', () => {
  const value = seed.valueAsNumber;
  if (!Number.isInteger(value) || value < 0 || value > MAX_SEED) return;
  settings.seed = value;
  apply();
});
seed.addEventListener('blur', () => { seed.value = String(settings.seed); });
$('clearStyle').addEventListener('click', () => chooseStyle(null));

// ---------- running ----------
// The run button submits what it holds at the click, and answers later (a cloud run waits for the user's yes),
// so the settings are copied at the click. It allows one submit at a time.
let clicked: Settings = { ...settings };
runButton.addEventListener('click', (event) => {
  if ((event.target as HTMLElement).dataset['action'] !== 'run') return;
  hideNotice($('notice'));
  clicked = { ...settings };
}, true);

runButton.addEventListener('simpligen-submitted', (event) => {
  const { jobId } = (event as CustomEvent<{ jobId: string }>).detail;
  runs.unshift({ jobId, settings: clicked, job: null });
  drawResults();
  simpligen.queue.watch({ jobId }).then(update).catch(showError);
  if (!settings.keepSeed) {
    settings.seed = Math.floor(Math.random() * MAX_SEED);
    seed.value = String(settings.seed);
    apply();
  }
});
runButton.addEventListener('simpligen-declined', () => toast('Cloud run not approved. Nothing was charged.'));

function update(job: Job): void {
  const run = runs.find((r) => r.jobId === job.jobId);
  if (!run) return;
  run.job = job;
  drawResults();
}

function resultPicture(run: Run): Picture | null {
  const file = run.job?.results.find((r) => r.kind === 'image');
  if (!file) return null;
  const style = run.settings.style === null ? null : styleByName.get(run.settings.style) ?? null;
  return {
    key: `job:${run.jobId}`, label: style ? style.name : 'No style', note: `${run.settings.subject.trim()} · seed ${run.settings.seed}`,
    url: file.url, style, prompt: styledPrompt(style, run.settings.subject),
  };
}

function drawResults(): void {
  $('results').hidden = runs.length === 0;
  const pictures = runs.map(resultPicture);
  $('resultGrid').replaceChildren(...runs.map((run, i) => {
    const picture = pictures[i];
    if (picture) return tile(picture, (node) => open(pictures.filter((p): p is Picture => p !== null), picture, node));
    const node = el('div', 'tile waiting');
    const state = el('div', 'state');
    const job = run.job;
    const percent = job?.progress?.percent;
    const over = Boolean(job?.error || job?.completedAt);
    const text = job?.error ? job.error.message : over ? `Stopped (${job!.status})` : percent == null ? 'Waiting' : `${Math.round(percent)}%`;
    state.append(el('div', '', text));
    if (!over) {
      const cancel = el('button', 'link', 'Cancel');
      cancel.addEventListener('click', () => simpligen.queue.cancel({ jobId: run.jobId }).then(update).catch(showError));
      state.append(cancel);
    }
    node.append(state, el('div', 'caption', run.settings.style ?? 'No style'));
    return node;
  }));
}

// ---------- tiles ----------
const PIN_ICON = '<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 7 3 3v2H7v-2l3-3-1-7Z"/><path d="M12 16v5"/></svg>';
const pinOf = (p: Picture): number => pinned.findIndex((x) => x.key === p.key);

function tile(picture: Picture, onOpen: (node: HTMLElement) => void): HTMLElement {
  const node = el('div', 'tile');
  node.dataset['key'] = picture.key;
  node.tabIndex = 0;
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', picture.label);
  const img = el('img') as HTMLImageElement;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = '';
  img.src = picture.url;
  const pin = el('button', 'pin-btn');
  pin.title = 'Compare';
  pin.setAttribute('aria-label', `Compare ${picture.label}`);
  pin.innerHTML = PIN_ICON;
  pin.addEventListener('click', (e) => { e.stopPropagation(); togglePin(picture); });
  node.append(img, el('div', 'caption', picture.label), pin, el('div', 'pin-order'));
  node.addEventListener('click', () => onOpen(node));
  node.addEventListener('keydown', (e) => {
    if (e.target !== node || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onOpen(node);
  });
  markPin(node);
  return node;
}

function markPin(node: HTMLElement): void {
  const at = pinned.findIndex((p) => p.key === node.dataset['key']);
  node.classList.toggle('pinned', at !== -1);
  node.querySelector('.pin-order')!.textContent = at === -1 ? '' : String(at + 1);
}

// ---------- library ----------
function drawLibrary(): void {
  const q = search.value.trim().toLowerCase();
  filtered = library.styles.filter((s) => (!tradFilter.value || s.tradition === tradFilter.value) && s.name.toLowerCase().includes(q));
  if (sortAz) filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  const total = library.styles.length;
  $('resultCount').textContent = filtered.length === total ? `${total} styles` : `${filtered.length} of ${total} styles`;
  if (filtered.length === 0) {
    const empty = el('div', 'empty-state');
    empty.append(el('div', 'big', 'No style matches'), el('div', '', 'Try a shorter name, or choose All categories.'));
    $('main').replaceChildren(empty);
    return;
  }
  const grid = el('div', 'grid');
  const list = filtered.map((s) => previews.get(s.name)!);
  grid.append(...list.map((picture) => tile(picture, (node) => open(list, picture, node))));
  $('main').replaceChildren(grid);
}

for (const name of categories) {
  const option = el('option', '', `${name} (${all.filter((s) => s.tradition === name).length})`) as HTMLOptionElement;
  option.value = name;
  tradFilter.append(option);
}
tradFilter.addEventListener('change', () => {
  tradFilter.classList.toggle('filtering', tradFilter.value !== '');
  drawLibrary();
});
let searchTimer = 0;
search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = window.setTimeout(drawLibrary, 80);
});
function setSort(az: boolean): void {
  sortAz = az;
  for (const [id, on] of [['sortLib', !az], ['sortAz', az]] as const) {
    $(id).classList.toggle('active', on);
    $(id).setAttribute('aria-pressed', String(on));
  }
  drawLibrary();
}
$('sortLib').addEventListener('click', () => setSort(false));
$('sortAz').addEventListener('click', () => setSort(true));

// ---------- pins ----------
function togglePin(picture: Picture): void {
  pinned = pinOf(picture) !== -1 ? pinned.filter((p) => p.key !== picture.key) : [...pinned, picture].slice(-2);
  drawPins();
}

function drawPins(): void {
  document.querySelectorAll<HTMLElement>('.tile[data-key]').forEach(markPin);
  $('pinTray').classList.toggle('show', pinned.length > 0);
  [0, 1].forEach((i) => {
    const slot = $(`slot${i}`);
    const p = pinned[i];
    slot.className = p ? 'tray-slot filled' : 'tray-slot';
    if (!p) { slot.replaceChildren(el('span', 'name', 'Pin another')); return; }
    const img = el('img') as HTMLImageElement;
    img.src = p.url;
    img.alt = '';
    const x = el('button', 'x', '×');
    x.setAttribute('aria-label', `Unpin ${p.label}`);
    x.addEventListener('click', () => togglePin(p));
    slot.replaceChildren(img, el('span', 'name', p.label), x);
  });
  const ready = pinned.length === 2;
  $<HTMLButtonElement>('compareBtn').disabled = !ready;
  $('compareBtn').classList.toggle('ready', ready);
  drawLightboxPin();
}

// ---------- lightbox ----------
function open(list: Picture[], picture: Picture, from: HTMLElement): void {
  opener = from;
  shown = list;
  show(list.indexOf(picture));
  lightbox.classList.add('open');
  $('lbUse').focus();
}

function show(at: number): void {
  shownAt = (at + shown.length) % shown.length;
  const p = shown[shownAt]!;
  $<HTMLImageElement>('lbImg').src = p.url;
  $<HTMLImageElement>('lbImg').alt = p.label;
  $('lbName').textContent = p.label;
  $('lbSub').textContent = `${p.note} · ${shownAt + 1} of ${shown.length}`;
  $('lbUse').hidden = !p.style;
  drawLightboxPin();
}

function drawLightboxPin(): void {
  const p = shown[shownAt];
  if (!p) return;
  const on = pinOf(p) !== -1;
  $('lbPin').classList.toggle('active', on);
  $('lbPin').textContent = on ? 'Pinned to compare' : 'Compare';
}

$('lbPrev').addEventListener('click', () => show(shownAt - 1));
$('lbNext').addEventListener('click', () => show(shownAt + 1));
$('lbPin').addEventListener('click', () => togglePin(shown[shownAt]!));
$('lbCopy').addEventListener('click', () => {
  const p = shown[shownAt]!;
  copy(p.prompt ?? styledPrompt(p.style, settings.subject));
});
$('lbUse').addEventListener('click', () => {
  chooseStyle(shown[shownAt]!.style);
  lightbox.classList.remove('open');
  window.scrollTo({ top: 0 });
  subject.focus();
});

// ---------- compare ----------
$('compareBtn').addEventListener('click', () => {
  const [a, b] = pinned;
  if (!a || !b) return;
  opener = $('compareBtn');
  for (const [side, p] of [['A', a], ['B', b]] as const) {
    for (const id of [`splitImg${side}`, `sbsImg${side}`]) {
      $<HTMLImageElement>(id).src = p.url;
      $<HTMLImageElement>(id).alt = p.label;
    }
    $(`tag${side}`).textContent = p.label;
    $(`sbsName${side}`).textContent = p.label;
  }
  $('compareTitle').replaceChildren(a.label, el('span', 'vs', 'vs'), b.label);
  split(0.5);
  compare.classList.add('open');
  $('modeSplit').focus();
});

function setMode(mode: 'split' | 'side'): void {
  $('compareShell').className = `compare-shell mode-${mode}`;
  $('modeSplit').classList.toggle('active', mode === 'split');
  $('modeSide').classList.toggle('active', mode === 'side');
}
$('modeSplit').addEventListener('click', () => setMode('split'));
$('modeSide').addEventListener('click', () => setMode('side'));

let splitAt = 0.5;
function split(to: number): void {
  splitAt = Math.max(0.02, Math.min(0.98, to));
  $('splitTop').style.clipPath = `inset(0 ${100 - splitAt * 100}% 0 0)`;
  $('splitDivider').style.left = `${splitAt * 100}%`;
  $('splitHandle').style.left = `${splitAt * 100}%`;
}
const stage = $('splitStage');
let dragging = false;
const follow = (e: PointerEvent): void => {
  const box = stage.getBoundingClientRect();
  split((e.clientX - box.left) / box.width);
};
stage.addEventListener('pointerdown', (e) => { dragging = true; stage.setPointerCapture(e.pointerId); follow(e); });
stage.addEventListener('pointermove', (e) => { if (dragging) follow(e); });
for (const name of ['pointerup', 'pointercancel']) stage.addEventListener(name, () => { dragging = false; });
document.addEventListener('dragstart', (e) => { if ((e.target as HTMLElement).tagName === 'IMG') e.preventDefault(); });

// ---------- closing and keys ----------
function close(overlay: HTMLElement): void {
  overlay.classList.remove('open');
  opener?.focus();
}
for (const overlay of [lightbox, compare]) {
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(overlay); });
  overlay.querySelector('[data-close]')!.addEventListener('click', () => close(overlay));
  // Tab stays inside the open window.
  overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const stops = [...overlay.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent !== null);
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement !== edge) return;
    e.preventDefault();
    (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
  });
}
document.addEventListener('keydown', (e) => {
  const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (compare.classList.contains('open')) {
    if (e.key === 'Escape') close(compare);
    if (step) split(splitAt + step * 0.04);
  } else if (lightbox.classList.contains('open')) {
    if (e.key === 'Escape') close(lightbox);
    if (step) show(shownAt + step);
  }
});

// ---------- start ----------
$('credit').addEventListener('click', () => {
  if (isInSimpliGen()) simpligen.ui.openExternal({ url: SOURCE_URL }).catch(showError);
  else window.open(SOURCE_URL, '_blank', 'noopener');
});
$('outside').hidden = isInSimpliGen();
drawLibrary();
drawPins();
fillFields();

if (isInSimpliGen()) {
  simpligen.on('queue.progress', update);
  simpligen.storage.get<Partial<Settings>>({ key: SETTINGS_KEY }).then((saved) => {
    loaded = true;
    // Typing that began before the answer wins.
    if (!saved || settings.subject !== '') return;
    Object.assign(settings, saved);
    if (chosen() === null) settings.style = null;
    fillFields();
  }).catch(() => { loaded = true; });
  simpligen.app.ready().catch(() => {});
}
