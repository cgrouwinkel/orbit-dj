// Live code deck. The music engine is Strudel (engine.js, AGPL-3.0-or-later, https://codeberg.org/uzu/strudel).
import { core, mini, tonal, draw, webaudio, codemirror, transpilerModule, cmState, cmView, cmCommands, cmLanguage, tags as t } from './engine.js';
import { STEPS, SETS as KIT_SETS, SOUNDS, BANKS, CHEATS } from './lessons.js';
import { ORBIT, PARTS } from './orbit.js';
import { HIM_HER, DUET } from './himher.js';
import { clean, pitch, tune, wav } from './tune.js';
import * as G from './guitar.js';
import * as V from './voice.js';
import * as M from './mic.js';

const SETS = [...KIT_SETS, ...ORBIT, ...HIM_HER]; // Last Bus Home stays first: the app opens on it
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const touch = matchMedia('(pointer:coarse)').matches;
const wide = matchMedia('(min-width:740px) and (min-height:560px)'); // tablets and computers; anything smaller is laid out as a phone
const local = { get(k, d) { try { return JSON.parse(localStorage.getItem('deck-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('deck-' + k, JSON.stringify(v)); } catch { /* private mode: nothing to keep */ } } };
const inClaude = !!window.claude, framed = window.parent !== window && !document.documentElement.classList.contains('in-orbit'); // the same code runs as a Claude artifact and as a website
const later = (fn, ms) => { let id; return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); }; };

/* ---------- ORBIT ---------- */
const tellOrbit = (what) => { if (window.parent !== window) window.parent.postMessage({ orbitDeck: what }, location.origin === 'null' ? '*' : location.origin); };

/* ---------- state ---------- */
const state = { step: 0, done: [], tab: '', tips: false, heard: null, sets: [], recent: local.get('recent', []), view: 'songs', mine: [], synced: null, loaded: '', touched: false, set: '' }; // set: the name of the loaded set, empty while following the lessons
let demo = null; // the song being previewed, by its place in SETS
let mirror, ready = false, lastRun = '', fxIn, lowpass, highpass, volume, limit, swept = null, sweptOk = false, muteFrom = null, dropped = false;

/* ---------- audio ---------- */
// The page may not load audio processors from data: links, so hand them over as blobs instead.
const addModule = AudioWorklet.prototype.addModule;
AudioWorklet.prototype.addModule = function (url, opts) {
  if (String(url).startsWith('data:')) {
    const [head, body] = [url.slice(0, url.indexOf(',')), url.slice(url.indexOf(',') + 1)];
    const bytes = head.includes('base64') ? Uint8Array.from(atob(body), (c) => c.charCodeAt(0)) : decodeURIComponent(body);
    url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
  }
  return addModule.call(this, url, opts);
};
// Sounds people load themselves live in memory under mem: names.
let memCount = 0; const mem = new Map(), realFetch = window.fetch.bind(window);
window.fetch = (u, o) => (typeof u === 'string' && u.startsWith('mem:') ? Promise.resolve(new Response(mem.get(u).slice(0))) : realFetch(u, o));

const ac = new AudioContext({ latencyHint: touch ? 'balanced' : 'interactive' });
// Always stereo. Safari can report 0 output channels before sound is unlocked, which would stop the engine from starting.
Object.defineProperties(AudioDestinationNode.prototype, { maxChannelCount: { get: () => 2, configurable: true }, channelCount: { get: () => 2, set() {}, configurable: true } });
webaudio.setAudioContext(ac); M.engine(ac);
// Song parts are stored as 4-bit ADPCM (WAV format 17): a quarter of the size, and it loops without a gap, which mp3 does not.
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
function ima(v, at, bytes, ch, align, n) {
  const out = Array.from({ length: ch }, () => new Float32Array(n)), per = ((align - 4 * ch) * 2) / ch + 1;
  for (let b = 0; b * align < bytes; b++) for (let c = 0; c < ch; c++) {
    const head = at + b * align, o = out[c]; let x = v.getInt16(head + c * 4, true), k = v.getUint8(head + c * 4 + 2), w = b * per;
    if (w < n) o[w] = x / 32768; w++;
    for (let g = head + 4 * ch + c * 4; g < head + align; g += 4 * ch) for (let j = 0; j < 8; j++) {
      const q = (v.getUint8(g + (j >> 1)) >> (j & 1 ? 4 : 0)) & 15, d = ((2 * (q & 7) + 1) * STEP[k]) >> 3;
      x = Math.max(-32768, Math.min(32767, q & 8 ? x - d : x + d)); k = Math.max(0, Math.min(88, k + [-1, -1, -1, -1, 2, 4, 6, 8][q & 7])); if (w < n) o[w] = x / 32768; w++;
    }
  }
  return out;
}
// Plain 16-bit WAV files (all the built-in sounds) are read here, so drums never wait on the browser's decoder. Anything else goes to it.
const nativeDecode = ac.decodeAudioData.bind(ac);
ac.decodeAudioData = async (raw) => {
  const v = new DataView(raw), tag = (i) => String.fromCharCode(...new Uint8Array(raw, i, 4));
  if (raw.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return nativeDecode(raw);
  let i = 12, ch = 0, rate = 0, bits = 0, format = 0, align = 0, count = 0;
  while (i + 8 <= raw.byteLength && tag(i) !== 'data') { if (tag(i) === 'fmt ') { format = v.getUint16(i + 8, true); ch = v.getUint16(i + 10, true); rate = v.getUint32(i + 12, true); bits = v.getUint16(i + 22, true); align = v.getUint16(i + 20, true); } else if (tag(i) === 'fact') count = v.getUint32(i + 8, true); i += 8 + v.getUint32(i + 4, true) + (v.getUint32(i + 4, true) & 1); }
  if (format === 17 && count) { const buf = ac.createBuffer(ch, count, rate); ima(v, i + 8, Math.min(v.getUint32(i + 4, true), raw.byteLength - i - 8), ch, align, count).forEach((d, c) => buf.copyToChannel(d, c)); return buf; }
  if (format !== 1 || bits !== 16 || !ch || i + 8 > raw.byteLength) return nativeDecode(raw);
  const n = Math.floor(Math.min(v.getUint32(i + 4, true), raw.byteLength - i - 8) / 2 / ch), step = rate / ac.sampleRate, len = Math.max(1, Math.floor(n / step)), buf = ac.createBuffer(ch, len, ac.sampleRate);
  for (let c = 0; c < ch; c++) {
    const at = (k) => (k < 0 || k >= n ? 0 : v.getInt16(i + 8 + (k * ch + c) * 2, true) / 32768), out = buf.getChannelData(c);
    for (let j = 0; j < len; j++) {
      const x = j * step, k = Math.floor(x), f = x - k, b = at(k); if (!f) { out[j] = b; continue; }
      const p = at(k - 1), q = at(k + 1), r = at(k + 2); // smooth curve through four neighbours when the device runs at another rate
      out[j] = b + 0.5 * f * (q - p + f * (2 * p - 5 * b + 4 * q - r + f * (3 * (b - q) + r - p)));
    }
  }
  return buf;
};
// The audio processors load while the page opens and the first tap only wakes the sound: doing both at once can freeze Safari.
let waking = null;
function unlock() { // must run inside a tap or key press
  if (!ready || (ac.state === 'running' && !M.stuck())) return waking;
  if (ac.state === 'running') ac.suspend().catch(() => {});
  if (!M.using()) M.session('playback'); // while the microphone is open this would shut it
  return (waking = Promise.race([ac.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]));
}
for (const e of ['touchend', 'click', 'keydown']) document.addEventListener(e, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && mirror?.repl.scheduler.started && ac.state !== 'running') ac.resume().catch(() => {}); });

function master() {
  const out = webaudio.getSuperdoughAudioController().output;
  if (fxIn === out.destinationGain) return;
  fxIn = out.destinationGain;
  lowpass = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 20000, Q: 1 });
  highpass = new BiquadFilterNode(ac, { type: 'highpass', frequency: 10, Q: 1 });
  volume = new GainNode(ac, { gain: 0.8 });
  const glue = new DynamicsCompressorNode(ac, { threshold: -10, knee: 8, ratio: 8, attack: 0.003, release: 0.12 });
  const curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1) * 2, a = Math.abs(x); return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); }); // rounds off peaks so nothing clips
  limit = new WaveShaperNode(ac, { curve });
  fxIn.disconnect();
  fxIn.connect(lowpass).connect(highpass).connect(volume).connect(glue).connect(new GainNode(ac, { gain: 0.36 })).connect(limit).connect(ac.destination);
  faders();
}
function faders() {
  const x = Math.abs(+$('filter').value) < 0.06 ? 0 : +$('filter').value, v = +$('vol').value;
  $('fout').textContent = `${(0.5 + x / 2).toFixed(2)} ${x === 0 ? 'off' : x < 0 ? 'low' : 'high'}`;
  $('vout').textContent = v.toFixed(2);
  if (!lowpass) return;
  lowpass.frequency.setTargetAtTime(x < 0 ? 20000 * Math.pow(140 / 20000, -x) : 20000, ac.currentTime, 0.02);
  highpass.frequency.setTargetAtTime(x > 0 ? 20 * Math.pow(5000 / 20, x) : 10, ac.currentTime, 0.02);
  volume.gain.setTargetAtTime(v * v * 1.25, ac.currentTime, 0.02);
}
$('filter').oninput = $('vol').oninput = faders;
$('filter').onchange = () => { if (Math.abs(+$('filter').value) < 0.06) { $('filter').value = 0; faders(); } };
$('filter').ondblclick = () => { $('filter').value = 0; faders(); };

const PITCHED = { singer: { c4: 'singer_c4.wav', 'd#4': 'singer_ds4.wav', f4: 'singer_f4.wav', g4: 'singer_g4.wav' }, gm_pad_halo: { g3: 'halo_g3.wav', d4: 'halo_d4.wav', a4: 'halo_a4.wav', e5: 'halo_e5.wav' }, gm_synth_bass_2: { e1: 'sbass_e1.wav', b1: 'sbass_b1.wav', 'f#2': 'sbass_fs2.wav' } };
const SONG = ['bus_keys', 'bus_vox', 'bus_beat', 'bus_hook'], one = (l) => Object.fromEntries(l.map((n) => [n, [n + '.wav']]));
const files = { ...PITCHED, ...one([...SONG, 'breaks165', 'vox', 'ahh', 'heart']), me: ['bus_vox.wav'], me_hook: ['bus_hook.wav'] }; // me is the original singer until a take is recorded on this device
const SONG_PARTS = Object.entries(PARTS).map(([id, parts]) => parts.map((p) => `${id}_${p}`)), songParts = new Set(SONG_PARTS.flat());
for (const n of songParts) files[n] = [`../songs/${n}.wav`];
for (const [n, f] of Object.entries(DUET)) { songParts.add(n); files[n] = [`../songs/${f}.wav`]; } // loaded with the song, like the other songs' parts
const BUILT_IN = ['supersaw', 'sawtooth', 'square', 'triangle', 'sine', 'white', 'pink']; // made by the engine, no file
for (const [, list] of SOUNDS) for (const [n, count] of list) if (!files[n] && !BUILT_IN.includes(n)) files[n] = Array.from({ length: count }, (_, i) => `${n}_${i}.wav`);
for (const [bank, file, list] of BANKS) for (const n of list) files[`${bank}_${n}`] = files[`${file}_${n}`] = [`${file}_${n}.wav`];

async function prebake() {
  await core.evalScope(core, draw, mini, tonal, webaudio, codemirror);
  webaudio.registerSynthSounds();
  webaudio.registerZZFXSounds();
  await webaudio.samples(files, 'kit/');
}
const ORBIT_OPEN = {}; ORBIT_OPEN.yes = new Promise((go) => { ORBIT_OPEN.go = go; }); if (window.parent === window) ORBIT_OPEN.go();
const warm = (names) => Promise.all(names.flatMap((n) => Object.values(files[n] || []).map((f) => webaudio.loadBuffer('kit/' + f, ac, n).catch(() => {}))));
async function warmSlowly(names) { await ORBIT_OPEN.yes; for (const n of names) { await warm([n]); await new Promise((r) => setTimeout(r, 12)); } }

const kinds = new Map(); // how many recordings each of your own sounds holds
async function addSound(name, buf, keep = true) { // buf: one recording, or a list of chops
  const urls = [buf].flat().map((b) => { const url = `mem:${name}:${++memCount}`; mem.set(url, b); return url; }); // a new address each time, or a second take would play the first one
  await Promise.all(urls.map((url) => webaudio.loadBuffer(url, ac, name)));
  await webaudio.samples({ [name]: urls }, ''); kinds.set(name, urls.length);
  state.mine = [...new Set([...state.mine, name])];
  if (keep) store('readwrite', (s) => s.put(buf, name)).catch(() => {});
}
const store = (mode, fn) => new Promise((ok, no) => {
  const o = indexedDB.open('deck-sounds', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('s'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const r = fn(o.result.transaction('s', mode).objectStore('s')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); };
});
async function restoreSounds() { try { for (const k of await store('readonly', (s) => s.getAllKeys())) if (k[0] !== '_') await addSound(k, await store('readonly', (s) => s.get(k)), false); } catch { /* none saved */ } }

/* ---------- editor ---------- */
// Solid black, light grey text and the Tango colours that Linux terminals and editors have used for years.
const TTY = { bg: '#0c0e0d', fg: '#e9ece6', dim: '#949c97', green: '#8ae234', yellow: '#fce94f', blue: '#8cc4ff', cyan: '#5ff0ea', pink: '#ff9ddc', line: '#1b201e', pick: '#35506e' };
codemirror.settings.club = { background: TTY.bg, lineBackground: TTY.bg, foreground: TTY.green, muted: TTY.dim, caret: TTY.green, selection: TTY.pick, selectionMatch: '#2a3b4d', gutterBackground: TTY.bg, gutterForeground: TTY.dim, lineHighlight: TTY.line };
codemirror.themes.club = [
  cmView.EditorView.theme({ '&': { color: TTY.fg, background: TTY.bg }, '.cm-content': { caretColor: TTY.green }, '.cm-cursor': { borderLeft: '.5em solid ' + TTY.green, opacity: '.6' }, '&.cm-focused .cm-selectionBackground, .cm-content ::selection, .cm-selectionLayer .cm-selectionBackground': { background: TTY.pick + ' !important' }, '.cm-activeLine, .cm-activeLineGutter': { background: TTY.line } }, { dark: true }),
  cmLanguage.syntaxHighlighting(cmLanguage.HighlightStyle.define([
    { tag: [t.labelName], color: TTY.green, fontWeight: '700' }, { tag: [t.comment], color: TTY.dim }, { tag: [t.string, t.special(t.string)], color: TTY.yellow },
    { tag: [t.number, t.bool, t.keyword], color: TTY.pink }, { tag: [t.variableName, t.propertyName], color: TTY.blue }, { tag: [t.punctuation, t.bracket, t.operator], color: TTY.fg }])),
];
const typing = new cmState.Compartment();
const inputMode = (on) => cmView.EditorView.contentAttributes.of({ inputmode: on ? 'text' : 'none', autocapitalize: 'off', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Code' });
const straighten = cmState.EditorState.transactionFilter.of((tr) => { // phones turn " into curly quotes, which breaks code
  if (!tr.docChanged || !tr.isUserEvent('input')) return tr;
  const changes = []; let fix = false;
  tr.changes.iterChanges((from, to, _a, _b, text) => { const a = text.toString(), b = a.replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--').replace(/…/g, '...').replace(/\u00a0/g, ' '); fix ||= a !== b; changes.push({ from, to, insert: b }); });
  return fix ? [{ changes, selection: tr.selection, effects: tr.effects, userEvent: 'input' }] : tr;
});

const size = () => (wide.matches ? 19 : 16);
function build(code) {
  $('ed').innerHTML = '<div id="tty" aria-hidden="true"><b></b><span></span><i></i></div><canvas id="roll" aria-hidden="true"></canvas>'; title();
  const hidden = document.createElement('canvas').getContext('2d');
  mirror = new codemirror.StrudelMirror({
    root: $('ed'), initialCode: code, pattern: core.silence, transpiler: transpilerModule.transpiler, onSchedule: (hap, at, cps) => { grid = { at, bar: +hap.whole.begin, cps }; return webaudio.webaudioOutput(hap, at, cps); },
    getTime: () => ac.currentTime, drawTime: [-2, 2], drawContext: hidden, bgFill: false, prebake,
    beforeEval: async () => { await unlock(); }, editPattern: (p) => (ear ? p.early(8 - COUNT_IN) : p), // while recording, the song starts early so the count-in ends on bar 1
    afterEval: ran, onEvalError: failed, onToggle: toggled,
  });
  mirror.updateSettings({ keybindings: 'codemirror', isBracketMatchingEnabled: true, isBracketClosingEnabled: true, isLineNumbersDisplayed: wide.matches, isActiveLineHighlighted: true, isAutoCompletionEnabled: false, isPatternHighlightingEnabled: true, isFlashEnabled: true, isTooltipEnabled: false, isLineWrappingEnabled: true, isTabIndentationEnabled: false, isMultiCursorEnabled: false, theme: 'club', fontFamily: 'var(--code)', fontSize: size() });
  const { EditorView, keymap } = cmView;
  mirror.editor.dispatch({ effects: cmState.StateEffect.appendConfig.of([
    typing.of(inputMode(!touch)), straighten,
    cmState.Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (go(), true) }, { key: 'Mod-.', run: () => (halt(), true) }])),
    EditorView.updateListener.of((u) => { if (u.docChanged) edited(); if (u.docChanged || u.selectionSet) context(); }),
    EditorView.domEventHandlers({ focus: () => { if (state.tab === 'learn') shut(true); editing(true); fit(); }, blur: () => setTimeout(fit, 50) }),
  ]) });
  wide.addEventListener('change', () => { mirror.setLineNumbersDisplayed(wide.matches); mirror.setFontSize(size()); shut(); panel(); });
}
/* The page itself never scrolls. When the on-screen keyboard opens, the app shrinks to the space above it. */
const vv = window.visualViewport, root = document.documentElement;
let tallest = 0, lastWide = 0;
function fit() {
  if (innerWidth !== lastWide) { lastWide = innerWidth; tallest = 0; } tallest = Math.max(tallest, innerHeight);
  const on = touch && kb && !!mirror?.editor.hasFocus, level = !vv || vv.scale < 1.02, seen = vv && level ? innerHeight - vv.height : 0;
  let h = '100%', top = 0, typed = false;
  if (on && seen > 120) { typed = true; h = Math.round(vv.height) + 'px'; top = Math.round(vv.offsetTop); }
  else if (on && tallest - innerHeight > 120) typed = true; // the frame itself shrank
  else if (on && framed) { typed = true; const upright = innerHeight > innerWidth; h = (wide.matches ? (upright ? 62 : 42) : upright ? 52 : 42) + '%'; } // inside Claude the page is not told how tall the keyboard is
  document.body.classList.toggle('typing', typed); root.style.setProperty('--vh', h); root.style.setProperty('--vt', top + 'px');
  if (!typed && (window.scrollY || (vv?.offsetTop > 0 && level))) window.scrollTo(0, 0);
}
window.addEventListener('resize', fit); vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); window.addEventListener('scroll', fit);
document.body.classList.toggle('touch', touch);
// Netlify's free plan puts a badge in the bottom right corner. Leave room for it, so it never sits on a control.
const badge = () => document.body.classList.toggle('badge', !!document.getElementById('nl-badge-frame'));
new MutationObserver(badge).observe(root, { childList: true }); new MutationObserver(badge).observe(document.body, { childList: true }); badge();
function editing(on) { // the key row shows while you work on the code
  if (document.body.classList.contains('editing') === on) return; document.body.classList.toggle('editing', on);
  if (on) requestAnimationFrame(() => mirror.editor.dispatch({ effects: cmView.EditorView.scrollIntoView(mirror.editor.state.selection.main.head, { y: 'nearest', yMargin: 30 }) }));
}
const code = () => mirror.code;
const cues = () => (!state.tips ? null : state.set ? SETS.find((x) => x.name === state.set)?.cues : STEPS[state.step].cues); // guidance only shows once you ask for it: a lesson opened, or a guide followed
function title() { // the file name in the terminal's title bar
  const s = STEPS[state.step], file = state.set ? 'sets/' + state.set.toLowerCase().replace(/[^a-z0-9]+/g, '-') : `lessons/${String(state.step + 1).padStart(2, '0')}-${s.id}`;
  if ($('tty')) $('tty').children[1].textContent = `dj@deck: ~/${file}.js`;
  strip();
}
const shelve = (old, why) => { state.recent = [{ code: old, at: Date.now(), why }, ...state.recent.filter((x) => x.code !== old)].slice(0, 5); local.set('recent', state.recent); };
function setCode(next, why) {
  if (code() === next) return;
  if (state.touched && code().trim() && code() !== state.loaded) shelve(code(), why);
  mirror.setCode(next); state.loaded = next; state.touched = false;
}

/* ---------- play, stop, results ---------- */
const playing = () => !!mirror?.repl.scheduler.started;
let told = false, settled = false; // settled: true once the newest code is the code you hear
async function go() {
  if (!ready) return; hush(); if (gear) stopGuitar(); if (mouth) leaveVoice(); settled = false;
  unlock();
  const used = Object.keys(files).filter((n) => new RegExp(`\\b${n.replace(/^(Roland)?(TR|tr)\d+_/, '')}\\b`).test(code()));
  const song = used.some((n) => songParts.has(n)); let slow; if (song) slow = setTimeout(() => say('Loading the song.'), 400);
  if (!playing()) await Promise.race([warm(used), new Promise((r) => setTimeout(r, song ? 25000 : 2500))]); clearTimeout(slow);
  await mirror.evaluate();
}
function halt() { mirror?.stop(); }
const goSoon = later(() => playing() && go(), 140);
$('play').onclick = () => { shut(true); return go(); };
$('stop').onclick = halt;
function toggled(on) { if (!on) grid = null; $('stop').disabled = !on; muteFrom = null; if (!on) { counter(0, false); clearRoll(); say('Stopped.'); } button(); }
function button() { const b = $('play'); b.disabled = !ready; b.textContent = !ready ? 'Loading' : playing() ? 'Update' : 'Play'; b.classList.toggle('same', playing() && code() === lastRun); }
let fade;
function say(text, kind = '') { // on a phone this floats over the code, so ordinary notes step aside
  const m = $('msg'); m.className = kind + ' hold'; m.innerHTML = rich(text); clearTimeout(fade);
  if (kind !== 'bad') fade = setTimeout(() => m.classList.remove('hold'), kind ? 6000 : 4000);
}

function query() {
  const pat = mirror.repl.state.pattern; const cache = {};
  const haps = (bars) => (cache[bars] ??= pat.queryArc(0, bars, { _cps: mirror.repl.scheduler.cps }).filter((h) => h.hasOnset()).map((h) => {
    const v = typeof h.value === 'object' ? h.value : { value: h.value }; let midi = NaN;
    try { midi = typeof v.note === 'number' ? v.note : v.note ? core.noteToMidi(v.note) : NaN; } catch { /* not a note */ }
    return { t: h.whole.begin.valueOf(), v, midi };
  }));
  return { haps, on: (s, bars = 1) => haps(bars).filter((h) => h.v.s === s).map((h) => h.t), swept: sweptOk, dropped, bar: playing() ? Math.floor(mirror.repl.scheduler.now()) + 1 : 0 };
}
function ran() {
  settled = true; lastRun = code(); lanes = labels(); tracks(); button();
  const solo = labels().filter((l) => !l.muted && /^S./.test(l.name));
  if (solo.length && solo.length < labels().filter((l) => !l.muted).length) say(`Only \`${solo[0].name}\` is playing, because a name that starts with a capital S plays solo. Rename it to hear everything.`);
  else if (touch && told && playing()) $('msg').className = ''; // once is enough where the message covers code
  else if (!$('next')) { say(playing() ? 'Playing. Edit anything, then press Update.' : 'Ready.'); told = playing(); }
  const kick = /^KICK/m.test(code()), muted = /^(_KICK|KICK_)\s*:/m.test(code()), now = mirror.repl.scheduler.now();
  if (muted) muteFrom ??= now; else { if (kick && muteFrom != null && now - muteFrom >= 2) dropped = true; muteFrom = null; }
  setTimeout(check, 60);
}
function check() {
  const s = STEPS[state.step]; if (self.deck?.showing || state.set || !state.tips || !playing() || !settled || state.done.includes(s.id)) return;
  let ok = false; try { ok = s.check(query()); } catch { /* pattern not ready */ }
  if (!ok) return;
  state.done = [...state.done, s.id]; saveProgress(); strip(); if (state.tab === 'learn') panel();
  if (s.id === 'set') say('You just played a set.', 'good'); else if (!wide.matches) say('That\'s it.', 'good'); else { say('That\'s it.', 'good'); clearTimeout(fade); $('msg').insertAdjacentHTML('beforeend', '<button type="button" id="next">Next step</button>'); }
}
const words = () => Object.getOwnPropertyNames(core.Pattern.prototype).filter((w) => /^[a-z]\w+$/i.test(w));
const gap = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99); return d[a.length][b.length]; };
const closest = (w, list) => { const [best] = list.map((x) => [gap(w.toLowerCase(), x.toLowerCase()), x]).sort((a, b) => a[0] - b[0]); return best && best[0] <= Math.max(1, Math.ceil(w.length / 3)) ? best[1] : null; };
function explain(err) {
  const m = String(err?.message || err), lines = code().split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, ''));
  const quote = lines.findIndex((l) => (l.match(/"/g) || []).length % 2);
  if (quote >= 0) return `Line ${quote + 1} has a quote mark that never closes. They come in pairs: \`"bd*4"\`.`;
  let word;
  if ((word = m.match(/(\w+) is not a function/)?.[1])) { const c = closest(word, words()); return `There is no effect called \`${word}\`.${c ? ` Did you mean \`${c}\`?` : ' The cheat sheet lists the common ones.'}`; }
  if ((word = m.match(/(?:variable: |^)(\w+) is not defined/)?.[1] || m.match(/Can't find variable: (\w+)/)?.[1])) return `\`${word}\` is not something Strudel knows. Sounds and notes go inside quotes, like \`s("bd")\`.`;
  if (/mini|parse error|Expected .* but/i.test(m)) return 'A pattern inside the quotes has a typo. Check that every `[` has a `]` and every `<` has a `>`.';
  let depth = 0; const at = [];
  for (const [i, l] of lines.entries()) { if (/^\S+\s*:/.test(l) && depth > 0) return `Line ${at.at(-1) + 1} is missing a closing \`)\`.`; for (const c of l.replace(/"[^"]*"/g, '')) { if (c === '(') { depth++; at.push(i); } if (c === ')') { depth--; at.pop(); if (depth < 0) return `Line ${i + 1} has one \`)\` too many.`; } } }
  if (depth > 0) return `Line ${at.at(-1) + 1} is missing a closing \`)\`.`;
  const line = err?.loc?.line || +m.match(/\((\d+):\d+\)/)?.[1];
  return line ? `Line ${Math.min(line, lines.length)} is not quite valid. Look for a missing dot, comma or bracket.` : `Strudel could not read that: ${m}`;
}
function failed(err) { settled = true; say(explain(err) + (playing() ? ' Your last version is still playing.' : ''), 'bad'); button(); }
document.addEventListener('strudel.log', (e) => {
  const m = e.detail?.message || '', miss = m.match(/sound (\S+) not found/)?.[1];
  if (/^(voice|guitar)\d*$/.test(miss || '')) return say(`\`${miss}\` was recorded on another device, or has been cleared. Record it again here under Sets.`, 'bad');
  if (miss) { const c = closest(miss, [...Object.keys(files), ...state.mine, 'supersaw', 'sawtooth', 'square', 'triangle', 'sine']); say(`There is no sound called \`${miss}\` here.${c ? ` Did you mean \`${c}\`?` : ' Tap Sounds to hear what there is.'}`, 'bad'); }
});
addEventListener('message', (e) => { // the fader inside the code
  if (e.data?.type !== 'cm-slider') return;
  lastRun = code(); button();
  const v = e.data.value; swept = swept ? [Math.min(swept[0], v), Math.max(swept[1], v)] : [v, v];
  if (/lpf\(\s*slider\(/.test(code()) && swept[1] - swept[0] > 1500) { sweptOk = true; check(); }
});

/* ---------- tracks, tempo, counter ---------- */
const LABEL = /^(_?)(\$|[A-Za-z][A-Za-z0-9]*|\$?\w*[A-Za-z0-9])(_?)[ \t]*:/gm;
const labels = () => [...code().matchAll(LABEL)].map((m) => ({ at: m.index, pre: m[1], name: m[2], post: m[3], muted: !!(m[1] || m[3]), len: m[1].length + m[2].length + m[3].length }));
function tracks() {
  let n = 0; const list = labels(), html = list.map((l, i) => `<button type="button" data-i="${i}" aria-pressed="${!l.muted}">${esc(l.name === '$' ? 'Track ' + ++n : l.name)}</button>`).join('') || '<span class="fine">Name a line, such as KICK: and its mute button appears here.</span>';
  if ($('tracks').innerHTML !== html) $('tracks').innerHTML = html;
}
$('tracks').onclick = (e) => {
  const b = e.target.closest('button'), l = b && labels()[+b.dataset.i]; if (!l) return;
  mirror.editor.dispatch({ changes: { from: l.at, to: l.at + l.len, insert: l.muted ? l.name : '_' + l.name }, effects: cmView.EditorView.scrollIntoView(cmState.EditorSelection.range(l.at, (labels()[+b.dataset.i + 1]?.at ?? code().length) - 1), { y: 'nearest', yMargin: 12 }) }); // and show the whole track
  tracks(); if (playing()) go();
};
const TEMPO = /setcpm\(\s*(\d+(?:\.\d+)?)\s*(\/\s*4)?\s*(?:\*\s*(\d*\.?\d+)\s*)?\)/i; // also setcpm(129/4 * 1.25)
const bpm = () => { const m = code().match(TEMPO); return m ? Math.round(m[1] * (m[2] ? 1 : 4) * (m[3] || 1)) : Math.round((mirror?.repl.scheduler.cps || 0.5) * 240); };
function tempo(d) {
  const m = code().match(TEMPO), times = m?.[3], from = times ? Math.round(m[1] * (m[2] ? 1 : 4)) : bpm(), next = Math.max(50, Math.min(220, from + d)), text = `setcpm(${next}/4${times ? ` * ${times}` : ''})`;
  mirror.editor.dispatch({ changes: m ? { from: m.index, to: m.index + m[0].length, insert: text } : { from: 0, insert: text + '\n\n' } }); goSoon();
}
$('slower').onclick = () => ready && tempo(-1); $('faster').onclick = () => ready && tempo(1);
$('phrase').innerHTML = '<i><b></b><b></b><b></b><b></b></i>'.repeat(8);
const bars = [...$('phrase').children]; let shown = '';
function counter(now, on) {
  const bar = Math.floor(now), beat = Math.floor((now - bar) * 4 + 1e-6), inPhrase = bar % 8, key = on ? bar + ':' + beat : 'off';
  if (key === shown) return; shown = key;
  bars.forEach((b, i) => { b.classList.toggle('on', on && i <= inPhrase); [...b.children].forEach((x, j) => x.classList.toggle('now', on && i === inPhrase && j === beat)); });
  const list = cues(), n = on ? bar + 1 : 1; // a song with cues counts all the way through, everything else in eights
  $('where').innerHTML = `<strong>Bar ${list ? n : on ? inPhrase + 1 : 1}</strong> ${list ? (n < list.at(-1)[0] ? 'of ' + (list.at(-1)[0] - 1) : '') : 'of 8'}`;
  let cue = list ? list[0][1] : state.tips ? 'Change things when it rolls back to bar 1' : '';
  if (on && list) { const next = list.find(([b]) => b > n), cur = list.filter(([b]) => b <= n).at(-1); cue = next && next[0] - n <= 3 ? `In ${next[0] - n}: ${next[1]}` : cur[1]; }
  else if (on && state.tips) cue = inPhrase === 7 ? 'Next bar is the one' : `${8 - inPhrase} bars to the next change`;
  $('cue').innerHTML = rich(cue); if (ear && $('earmsg')) $('earmsg').textContent = bar < 2 ? `Sing in ${2 - bar} bar${bar ? '' : 's'}` : `Recording. Bar ${Math.min(8, bar - 1)} of 8`; if (beat === 0) follow(on && list ? list.filter(([b]) => b <= n).length - 1 : 0); if (on && beat === 0) check();
}
const follow = (i) => { const l = document.querySelectorAll('.cues li'); if (!l[i] || l[i].classList.contains('now')) return; l.forEach((x, j) => x.classList.toggle('now', i === j)); const p = $('panel'), top = l[i].getBoundingClientRect().top - p.getBoundingClientRect().top; if (!wide.matches || top < 0 || top > p.clientHeight - 80) p.scrollTop += top - (wide.matches ? p.clientHeight * 0.62 : 8); }; // marks the current line of the play-along guide
/* The pane under the code: one lane per track in its button's colour, two bars back and two ahead, sliding past a line at 'now'. */
const calm = matchMedia('(prefers-reduced-motion:reduce)'), LANE = ['#9dff5a', '#6ff3ff', '#ff7ad9', '#ffc23d', '#c9b0ff', '#7fe6c8'];
let blocks = [], blockKey = '', lastDraw = 0, lanes = [];
function gather(bar) {
  const key = bar + lastRun; if (key === blockKey) return; blockKey = key; blocks = [];
  let haps = []; try { haps = mirror.repl.state.pattern.queryArc(bar - 2, bar + 3, { _cps: mirror.repl.scheduler.cps }); } catch { return; }
  const seen = new Set(), n = Math.max(1, lanes.length);
  for (const h of haps) {
    if (!h.whole || !h.hasOnset()) continue; const v = h.value ?? {}, a = +h.whole.begin, b = +h.endClipped, at = Math.min(...(h.context?.locations || []).map((l) => l.start), 1e9);
    const lane = Math.max(0, lanes.findLastIndex((l) => l.at <= at)); let up = 0.5, tall = 0.7;
    if (v.note != null) { let m = NaN; try { m = typeof v.note === 'number' ? v.note : core.noteToMidi(v.note); } catch { continue; } up = 1 - Math.max(0, Math.min(1, (m - 28) / 64)); tall = 0.3; }
    else if (/^(vox|bus_hook|ahh|heart|him|her)$/.test(v.s) && Number.isFinite(v.begin)) { up = 1 - v.begin; tall = 0.4; }
    const id = a.toFixed(3) + lane + up.toFixed(2); if (seen.has(id)) continue; seen.add(id); blocks.push([a, Math.max(0.03, v.s === 'bd' ? 0.09 : b - a), (lane + up * (1 - tall)) / n, tall / n, LANE[lane % 6]]);
    if (blocks.length > 900) break;
  }
}
function roll(now) {
  const t0 = performance.now(); if (calm.matches || !wide.matches || t0 - lastDraw < (touch ? 30 : 15)) return; lastDraw = t0;
  const c = $('roll'); if (!c) return; const k = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k), g = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  g.clearRect(0, 0, w, h); gather(Math.floor(now)); const px = w / 4, pad = 6 * k, room = h - pad * 2;
  g.fillStyle = '#2a302d'; for (let b = Math.floor(now) - 2; b <= now + 2; b++) g.fillRect(Math.round((b - now + 2) * px), 0, k, h);
  for (const [a, d, y, tall, color] of blocks) { const x = (a - now + 2) * px, bw = Math.max(4 * k, d * px - 2 * k); if (x > w || x + bw < 0) continue; g.globalAlpha = now >= a && now < a + d ? 1 : 0.42; g.fillStyle = color; g.fillRect(x, pad + y * room, bw, Math.max(3 * k, tall * room)); }
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(w / 2 - k, 0, 2 * k, h);
}
const clearRoll = () => { const c = $('roll'); if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); };
(function tick() { if (playing()) { const n = mirror.repl.scheduler.now(); if (n >= 0) { counter(n, true); roll(n); } } requestAnimationFrame(tick); })();

/* ---------- key row: symbols, and tap-to-change ---------- */
let kb = !touch, spot = null;
const CYCLES = [['bd', 'sd', 'cp', 'rim', 'hh', 'oh', 'sh', 'rd', 'cr', 'cb', 'tb', 'lt', 'mt', 'ht', 'misc'], ['sine', 'triangle', 'square', 'sawtooth', 'supersaw', 'gm_pad_halo', 'gm_synth_bass_2', 'singer'], ['RolandTR808', 'RolandTR909'], ['breaks165', 'vox', 'ahh', 'heart'], SONG, ...SONG_PARTS];
const NOTES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const SYMS = ['~', '*', '"', '[]', '<>', '()', ',', '.', '!', ':', '_', '4', '8'];
$('keys').innerHTML = `<div id="nudge" hidden><button type="button" data-n="-1" aria-label="Previous or lower">−</button><span></span><button type="button" data-n="1" aria-label="Next or higher">+</button></div>${touch ? '<button type="button" class="word" id="kb" aria-pressed="false">Keyboard</button>' : ''}<button type="button" class="word" data-k="undo">Undo</button><button type="button" class="word" data-k="redo">Redo</button><button type="button" data-k="left" aria-label="Move left">←</button><button type="button" data-k="right" aria-label="Move right">→</button>${SYMS.map((s) => `<button type="button" data-s="${esc(s)}">${esc(s)}</button>`).join('')}<button type="button" class="word" data-s="&#10;">New line</button><button type="button" class="word" data-k="del">Delete</button>${touch ? '<button type="button" class="word end" id="keysdone">Done</button>' : ''}`;
$('keys').onpointerdown = (e) => { if (e.target.closest('button') && e.pointerType === 'mouse') e.preventDefault(); };
$('keys').onmousedown = (e) => e.preventDefault(); // keeps the cursor, and the phone keyboard, where it is
$('keys').onclick = (e) => {
  const b = e.target.closest('button'), v = mirror?.editor; if (!b || !v) return;
  if (b.id === 'kb') { kb = !kb; b.setAttribute('aria-pressed', kb); v.contentDOM.blur(); v.dispatch({ effects: typing.reconfigure(inputMode(kb)) }); v.focus(); return; }
  if (b.id === 'keysdone') { if (kb) $('kb').click(); v.contentDOM.blur(); editing(false); return; }
  if (b.dataset.n) return nudge(+b.dataset.n);
  const k = b.dataset.k;
  if (k === 'undo') cmCommands.undo(v); else if (k === 'redo') cmCommands.redo(v); else if (k === 'left') cmCommands.cursorCharLeft(v); else if (k === 'right') cmCommands.cursorCharRight(v); else if (k === 'del') cmCommands.deleteCharBackward(v);
  else insert(b.dataset.s);
  if (!touch || kb) v.focus();
};
function insert(s) {
  const v = mirror.editor, { from, to } = v.state.selection.main;
  if (['[]', '<>', '()', '"'].includes(s)) { const [a, z] = s === '"' ? ['"', '"'] : s, mid = v.state.sliceDoc(from, to); v.dispatch({ changes: { from, to, insert: a + mid + z }, selection: { anchor: from + 1 + mid.length }, scrollIntoView: true }); }
  else v.dispatch({ changes: { from, to, insert: s }, selection: { anchor: from + s.length }, scrollIntoView: true });
}
function context() {
  const v = mirror.editor, pos = v.state.selection.main.head, line = v.state.doc.lineAt(pos), col = pos - line.from; spot = null;
  const hit = (re) => [...line.text.matchAll(re)].find((m) => m.index <= col && col <= m.index + m[0].length);
  const put = (m, kind, extra) => { spot = { from: line.from + m.index, to: line.from + m.index + m[0].length, text: m[0], kind, ...extra }; };
  const word = hit(/[A-Za-z_]\w*/g), list = word && [...CYCLES, state.mine].find((c) => c.includes(word[0]));
  const inQuotes = (line.text.slice(0, col).match(/"/g) || []).length % 2 === 1 || line.text[col] === '"' || (v.state.sliceDoc(0, pos).match(/`/g) || []).length % 2 === 1;
  const note = hit(/(?<![A-Za-z0-9])[a-g][#b]?\d(?!\w)/g), num = hit(/(?<![A-Za-z0-9_.])\d+(?:\.\d+)?(?![A-Za-z_\d])/g);
  if (list && inQuotes) put(word, 'word', { list }); else if (note && inQuotes) put(note, 'note'); else if (num) put(num, 'num', { tempo: /setcpm/i.test(line.text) });
  $('nudge').hidden = !spot; if (spot) $('nudge').querySelector('span').textContent = spot.text;
}
function nudge(d) {
  if (!spot) return; let next;
  if (spot.kind === 'word') next = spot.list[(spot.list.indexOf(spot.text) + d + spot.list.length) % spot.list.length];
  else if (spot.kind === 'note') { const m = Math.max(12, Math.min(108, core.noteToMidi(spot.text) + d)); next = NOTES[m % 12] + (Math.floor(m / 12) - 1); }
  else { const v = +spot.text, dp = (spot.text.split('.')[1] || '').length, step = dp ? (dp > 1 ? 0.05 : 0.1) : v >= 1000 ? 100 : v >= 200 && !spot.tempo ? 50 : 1; next = Math.max(0, v + d * step).toFixed(dp).replace(/^(-?\d+)\.0+$/, dp ? '$&' : '$1'); }
  mirror.editor.dispatch({ changes: { from: spot.from, to: spot.to, insert: next }, selection: { anchor: spot.from + next.length } }); goSoon();
}
const keepDraft = later(() => saveDraft(), 500);
function edited() { state.touched = true;  $('bpm').innerHTML = bpm() + '<small>bpm</small>'; tracks(); button(); keepDraft(); }

/* ---------- panels ---------- */
const TABS = [['learn', 'Learn'], ['sounds', 'Sounds'], ['cheats', 'Cheats'], ['sets', 'Sets']];
const nav = document.querySelector('nav');
nav.innerHTML = [['', 'Code'], ...TABS].map(([id, n]) => `<button type="button" data-tab="${id}">${n}</button>`).join('');
nav.onclick = (e) => { const id = e.target.dataset.tab; if (id === undefined) return; state.tab = id === state.tab ? '' : id; if (id === 'sets') state.view = 'songs'; panel(true); };
function shut(redraw) { if (wide.matches || !state.tab) return; state.tab = ''; if (redraw) panel(); } // on a phone, back to the code
function guidance(on) { state.tips = on; strip(); shown = ''; if (!playing()) counter(0, false); if (state.tab) panel(); }
function strip() { // on a phone, the current lesson's task sits above the code
  const s = STEPS[state.step], got = state.done.includes(s.id), last = state.step === STEPS.length - 1; document.body.classList.toggle('lesson', state.tips && !state.set); document.body.classList.toggle('guided', !!cues());
  $('task').className = got ? 'done' : ''; $('task').innerHTML = `<span>${got ? 'Done. ' + (last ? 'That was the last step.' : 'On to the next one.') : rich(s.todo)}</span>${got && last ? '' : `<button type="button">${got ? 'Next step' : 'Help'}</button>`}<button type="button" class="x" aria-label="Hide the lesson">×</button>`;
}
$('task').onclick = (e) => { if (e.target.closest('.x')) return guidance(false); if (!e.target.closest('button')) return; if (state.done.includes(STEPS[state.step].id)) openStep(state.step + 1); else { state.tab = 'learn'; panel(true); } };
function panel(top) {
  const tab = ['sing', 'guitar', 'voice'].includes(state.tab) ? 'sets' : state.tab; M.drop(state.tab); if (gear && state.tab !== 'guitar') stopGuitar(); if ((mouth || loop || tap) && state.tab !== 'voice') leaveVoice(); for (const b of nav.children) b.setAttribute('aria-expanded', b.dataset.tab === tab);
  document.body.classList.toggle('solo', !state.tab); document.body.dataset.tab = state.tab; // just the code, tracks and faders
  if (state.tab !== 'sets' || state.view !== 'songs') hush();
  const p = $('panel'); p.hidden = !state.tab; if (state.tab) p.innerHTML = { learn, sounds, cheats, sets, sing, guitar, voice }[state.tab](); if (top) p.scrollTop = 0;
}
$('msg').onclick = (e) => { if (e.target.id === 'reload') return location.reload(); if (e.target.id === 'next') openStep(Math.min(state.step + 1, STEPS.length - 1)); };
function learn() {
  const i = state.step, s = STEPS[i], got = state.done.includes(s.id);
  return `<div class="steps">${STEPS.map((x, j) => `<button type="button" data-step="${j}" class="${state.done.includes(x.id) ? 'got' : ''}" ${j === i ? 'aria-current="step"' : ''} aria-label="Step ${j + 1}, ${esc(x.title)}${state.done.includes(x.id) ? ', done' : ''}"></button>`).join('')}</div>
<h2>${esc(s.title)}</h2><p class="say">${rich(s.say)}</p><p class="todo ${got ? 'done' : ''}">${got ? 'Done. ' : ''}${rich(s.todo)}</p>
<div class="row">${state.set ? `<button type="button" data-step="${i}" class="main">Open this step</button>` : got || (wide.matches && state.tips) ? '' : `<button type="button" data-do="try" class="main">${state.tips ? 'Try it' : 'Keep going'}</button>`}${i < STEPS.length - 1 ? `<button type="button" data-step="${i + 1}" class="${got ? 'main' : ''}">${got ? 'Next step' : 'Skip'}</button>` : ''}${s.end ? '<button type="button" data-do="show">Show me</button>' : ''}<button type="button" data-do="restart">Start over</button></div>`;
}
function sounds() {
  const chips = (list) => `<div class="pick">${list.map(([n, count, what]) => `<button type="button" data-hear="${esc(n)}" data-count="${count}"><code>${esc(n)}</code>${esc(what)}${count > 1 ? `, ${count} kinds` : ''}</button>`).join('')}</div>`;
  return `<h2>Tap to hear</h2><p>Tap again to step through the versions, then place it at your cursor.</p><div class="row"><button type="button" class="main" data-do="use" ${state.heard ? '' : 'disabled'}>${state.heard ? 'Put ' + esc(state.heard) + ' in the code' : 'Put it in the code'}</button></div>
${SOUNDS.map(([h, l]) => `<h3>${esc(h)}</h3>${chips(l)}`).join('')}${BANKS.map(([b, , l]) => `<h3>Drum machine: <code>.bank("${b}")</code></h3>${chips(l.map((n) => [b + '_' + n, 1, '']))}`).join('').replace(/<code>Roland\w+?_(\w+)<\/code>/g, '<code>$1</code>')}
<h3>Your own sounds</h3>${state.mine.length ? chips(state.mine.map((n) => [n, kinds.get(n) || 1, 'yours'])) : ''}<p class="fine">A voice memo, a vocal, any audio clip. It stays on this device. Then try <code>s("name").scrub("&lt;0 0.5&gt;*4")</code></p>
<div class="row"><label class="file">Load a sound<input class="vh" type="file" id="file" accept="audio/*,video/mp4,.m4a,.mp3,.wav"></label><button type="button" data-do="guitar">Guitar to code</button><button type="button" data-do="voice">Voice to code</button></div>`;
}
const cheats = () => `<h2>Cheat sheet</h2><p>Tap a line to place it at your cursor.</p>${CHEATS.map(([h, l]) => `<h3>${esc(h)}</h3><div class="sheet">${l.map(([c, w]) => `<button type="button" data-put="${esc(c)}"><code>${esc(c)}</code><span>${esc(w)}</span></button>`).join('')}</div>`).join('')}
<h3>On a computer keyboard</h3><p><code>Ctrl Enter</code> updates, <code>Ctrl .</code> stops. On a Mac, Command works too.</p>`;
/* Sets has three pages: every song with a preview, the guide for the loaded one, and your own saved sets. */
const VIEWS = [['songs', 'Songs'], ['guide', 'Guide'], ['mine', 'My sets']];
const AZ = (pick) => SETS.map((s, i) => [s, i]).filter(([s]) => pick(s)).sort(([a], [b]) => a.name.localeCompare(b.name));
const SHELF = [['Him and Her, your song', SETS.map((s, i) => [s, i]).filter(([s]) => s.group === 'duet')], ['ElevenLabs songs', AZ((s) => s === SETS[0] || s.group === 'eleven')], ["Orbit's built-in songs", AZ((s) => s.group === 'built')], ['Practice sets', AZ((s) => s !== SETS[0] && !s.group)]];
const loadedSet = () => SETS.find((x) => x.name === state.set);
const pickView = () => `<div class="row seg views" role="group" aria-label="Sets">${VIEWS.map(([id, n]) => `<button type="button" data-view="${id}" aria-pressed="${state.view === id}">${n}</button>`).join('')}</div>`;
const sets = () => pickView() + ({ songs, guide, mine }[state.view] || songs)();
function songs() {
  const on = loadedSet();
  return '<div class="row"><button type="button" class="main" data-do="blank">Start a new track</button><button type="button" data-do="guitar">Guitar to code</button><button type="button" data-do="voice">Voice to code</button></div>' + SHELF.map(([h, list]) => `<h3>${h}</h3>${list.map(([s, i]) => `<div class="song ${demo === i ? 'live' : ''}"><button type="button" class="demo" data-demo="${i}" aria-label="${demo === i ? 'Stop' : 'Preview'} ${esc(s.name)}"><i></i></button><div><strong>${esc(s.name)}</strong><small>${s === on ? '<b>On deck</b> ' : ''}${esc(s.about.replace(' Your ElevenLabs song, split into tracks you can play.', ''))}</small></div><button type="button" data-load="kit:${i}" aria-label="Load ${esc(s.name)}">Load</button></div>`).join('')}`).join('');
}
function guide() {
  const now = loadedSet(); if (!now?.cues) return `<p>${now ? 'This one has no bar-by-bar guide. Mute and unmute the tracks your own way.' : 'Load a song and its bar-by-bar guide appears here.'}</p><div class="row"><button type="button" class="main" data-view="songs">Pick a song</button></div>`;
  return `<h2>${esc(now.name)}</h2><p>${rich(now.how)}</p><div class="row"><button type="button" class="${state.tips ? '' : 'main'}" data-do="follow">${state.tips ? 'Hide the steps while I play' : 'Show me the steps while I play'}</button>${now === SETS[0] ? '<button type="button" data-do="sing">Sing it yourself</button>' : ''}</div><ol class="cues">${now.cues.map(([b, c], i) => `<li class="${i ? '' : 'now'}"><b>Bar ${b}</b><span>${rich(c)}</span></li>`).join('')}</ol>`;
}
function mine() {
  const row = (n, about, attr, del) => `<div class="set"><div><strong>${esc(n)}</strong><small>${esc(about)}</small></div><button type="button" ${attr}>Load</button>${del ? `<button type="button" ${del}>Delete</button>` : ''}</div>`;
  const when = (at) => new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return `<form id="save" class="row"><label class="vh" for="setname">Name</label><input type="text" id="setname" maxlength="60" placeholder="Name this set" autocomplete="off"><button class="main">Save</button></form>
<p class="fine">${!inClaude ? 'Saved in this browser, on this device. To move a set, tap Copy code below and paste it on the other one.' : state.synced ? 'Saved to your Claude account, so the same sets show on your phone, iPad and computer.' : state.synced === false ? 'Saved on this device only. Sign in to Claude to see them everywhere.' : 'Checking for sets from your other devices.'}</p>
${state.sets.map((s) => row(s.name, when(s.at), `data-load="mine:${esc(s.id)}"`, `data-del="${esc(s.id)}"`)).join('') || '<p>Nothing saved yet.</p>'}
${state.recent.length ? `<h3>Replaced code, in case you want it back</h3>${state.recent.map((s, i) => row(s.code.match(/^\w+:/gm)?.join(' ').replace(/:/g, '') || 'Untitled', when(s.at), `data-load="old:${i}"`)).join('')}` : ''}
<h3>Take it to the real thing</h3><p>This is real Strudel code. The full site is free and has far more sounds.</p><div class="row"><a id="strudel" target="_blank" rel="noopener" href="https://strudel.cc/#${core.code2hash ? core.code2hash(code()) : ''}">Open this code at strudel.cc</a><button type="button" data-do="copy">Copy code</button></div>
<p class="fine" style="margin-top:18px">Built on <a href="https://codeberg.org/uzu/strudel" target="_blank" rel="noopener">Strudel</a> 1.4 (AGPL-3.0), unmodified. Main drum kit: <a href="https://github.com/tidalcycles/uzu-drumkit" target="_blank" rel="noopener">uzu-drumkit</a>, public domain, with the claps, hats and cymbals softened, so expect them louder at strudel.cc. The 808 and 909 style kits, the break, the voice, the halo pad and the synth bass are synthesised imitations and will sound different there. The voices, the <code>bus_</code> loops and your Orbit songs exist only here. Guitar to code hears notes with Spotify's <a href="https://github.com/spotify/basic-pitch-ts" target="_blank" rel="noopener">Basic Pitch</a> and Google's TensorFlow.js, both <a href="ear/LICENSE.txt" target="_blank" rel="noopener">Apache-2.0</a>. Terminal font: Ubuntu Mono, under the <a href="font/UBUNTU-LICENCE.txt" target="_blank" rel="noopener">Ubuntu Font Licence</a>.</p>`;
}
/* Hear a song before you load it: 30 seconds of the recording, played on its own. The deck stops first so the two never clash. */
const tape = new Audio(); tape.preload = 'none';
function paintDemo() {
  document.querySelectorAll('[data-demo]').forEach((b) => { const on = +b.dataset.demo === demo; b.parentElement.classList.toggle('live', on); b.setAttribute('aria-label', `${on ? 'Stop' : 'Preview'} ${SETS[+b.dataset.demo].name}`); if (!on) b.style.removeProperty('--p'); });
}
let spin = null; // the backup player, for a viewer that will not play an audio file directly
function hush() { if (demo === null) return; demo = null; tape.pause(); if (spin) { spin.onended = null; try { spin.stop(); } catch { /* ended */ } spin = null; } paintDemo(); }
async function backup(i, url) {
  await unlock(); const buf = await Promise.race([realFetch(url).then((r) => r.arrayBuffer()).then(nativeDecode), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 12000))]); if (demo !== i) return;
  spin = new AudioBufferSourceNode(ac, { buffer: buf }); spin.connect(new GainNode(ac, { gain: +$('vol').value })).connect(ac.destination); spin.onended = hush; spin.start(); const me = spin, t0 = ac.currentTime;
  (function ring() { if (spin !== me) return; document.querySelector(`[data-demo="${i}"]`)?.style.setProperty('--p', ((ac.currentTime - t0) / buf.duration).toFixed(3)); requestAnimationFrame(ring); })();
}
function preview(i) {
  if (demo === i) return hush();
  hush(); if (playing()) halt(); $('msg').className = ''; hushAlone();
  const url = `previews/${SETS[i].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp3`;
  demo = i; tape.src = url; tape.volume = +$('vol').value; paintDemo();
  tape.play().catch((err) => { if (demo === i && err?.name !== 'AbortError') backup(i, url).catch(() => { if (demo !== i) return; hush(); say('That preview did not load. Check your connection and tap it again.', 'bad'); }); });
}
tape.onended = hush;
tape.ontimeupdate = () => { if (demo !== null && !spin) document.querySelector(`[data-demo="${demo}"]`)?.style.setProperty('--p', (tape.currentTime / (tape.duration || 30)).toFixed(3)); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
function aim() { // put the cursor on the first thing this step changes, and scroll to it
  const s = STEPS[state.step], a = s.start, b = s.end || a; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a === b) i = 0; i = Math.min(i, code().length);
  mirror.editor.dispatch({ selection: { anchor: i }, effects: cmView.EditorView.scrollIntoView(i, { y: 'center' }) });
}
function openStep(i) {
  state.step = i; state.set = ''; state.tips = true; title(); swept = null; sweptOk = false; dropped = false; muteFrom = null; shown = '';
  setCode(STEPS[i].start, 'step'); aim(); saveProgress(); saveDraft(); state.tab ||= 'learn'; panel(true); if (touch && state.tab !== 'learn') editing(true); requestAnimationFrame(() => mirror.editor.requestMeasure());
  if (STEPS[i].cues) { halt(); say('Press Play when you are ready. The cues appear under the bar counter.'); } else if (playing()) go(); else say('Press Play to hear it.');
  if (!playing()) counter(0, false);
}
let hearing = {};
$('panel').onclick = async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.demo) return preview(+d.demo);
  if (d.view) { state.view = d.view; return panel(true); }
  if (!ready && !/^(record|count)$/.test(d.vox || '') && !/^(voice|guitar|sing)$/.test(d.do || '') && !d.tabTo) { const was = b.innerHTML; if (b.dataset.wait) return; b.dataset.wait = 1; b.textContent = 'Still loading'; setTimeout(() => { if (b.isConnected) { b.innerHTML = was; delete b.dataset.wait; } }, 1500); return; }
  if (d.step) openStep(+d.step);
  if (d.do === 'try') { guidance(true); shut(true); }
  if (d.do === 'follow') { const on = !state.tips; guidance(on); if (on) shut(true); }
  if (d.do === 'blank') { halt(); setCode('setcpm(120/4)\n\nKICK: s("bd*4")\n', 'new'); state.set = 'New track'; guidance(false); title(); saveDraft(); mirror.editor.dispatch({ selection: { anchor: code().length } }); state.tab = ''; panel(); say('New track. Tap in the code to build on it.'); }
  if (d.do === 'show' && parent !== self && parent.ORBIT?.show) return void parent.ORBIT.show.code(state.step);
  if (d.do === 'show') { guidance(true); shut(true); setCode(STEPS[state.step].end, 'show'); aim(); if (playing()) go(); say('Here is one way to write it. Press ' + (playing() ? 'Update' : 'Play') + ', and look at what changed.'); }
  if (d.do === 'restart') openStep(state.step);
  if (d.hear) {
    const n = d.hear, i = (hearing[n] = ((hearing[n] ?? -1) + 1) % +d.count), full = n + (i ? ':' + i : ''), synth = CYCLES[1].includes(n);
    await unlock(); await warm([n]);
    webaudio.superdough({ s: n, n: i, gain: synth ? 0.5 : 0.9, ...(SONG.includes(n) ? { clip: 1 } : {}), ...(synth ? { note: n === 'gm_synth_bass_2' ? 'b1' : 'b3', release: 0.3 } : {}) }, ac.currentTime + 0.05, SONG.includes(n) ? 3.7 : 0.5).catch(() => {});
    state.heard = full; const u = $('panel').querySelector('[data-do=use]'); u.disabled = false; u.textContent = `Put ${full.replace(/^Roland\w+?_/, '')} in the code`;
  }
  if (d.do === 'use') { const bank = state.heard.match(/^(Roland\w+?)_(\w+)$/); place(bank ? bank[2] : state.heard, bank?.[1]); shut(true); }
  if (d.put) { d.put === '_' || d.put === 'S' ? lineStart(d.put) : insertAt(d.put); shut(true); }
  if (d.load) {
    hush(); const [k, id] = d.load.split(':'), from = k === 'mine' ? state.sets.find((s) => s.id === id) : k === 'kit' ? SETS[id] : state.recent[id];
    setCode(from.code, 'load'); warm([...songParts].filter((n) => from.code.includes(`"${n}"`) || (n in DUET && /"(him|her)"/.test(from.code)))); state.set = from.name || 'untitled'; title(); saveDraft(); shown = '';
    if (k === 'kit' || !playing()) { halt(); say('Loaded. Press Play.'); } else go();
    state.tips = false; strip(); shut(); panel(); if (!playing()) counter(0, false);
  }
  if (d.del) { if (b.textContent === 'Delete') { b.textContent = 'Sure?'; setTimeout(() => { b.textContent = 'Delete'; }, 3000); } else removeSet(d.del); }
  if (d.do === 'sing') { state.tab = 'sing'; panel(true); recall(); }
  if (d.do === 'guitar') { state.tab = 'guitar'; panel(true); micHere(); }
  if (d.do === 'voice') { state.tab = 'voice'; panel(true); recallVoice(); }
  if (d.vox) mic[d.vox](b);
  if (d.sing) singing[d.sing](b);
  if (d.gtr) strings[d.gtr](b);
  if (d.do === 'copy') navigator.clipboard.writeText(code()).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Select the code and copy it'; });
};
function place(text, bank) { // swaps the sound under the cursor, or adds it as a new track
  if (spot?.kind === 'word' && !bank) { const v = mirror.editor, end = v.state.sliceDoc(spot.to, spot.to + 3).match(/^:\d+/)?.[0].length || 0; v.dispatch({ changes: { from: spot.from, to: spot.to + end, insert: text }, selection: { anchor: spot.from + text.length } }); }
  else { const used = labels().map((l) => l.name); let i = 1; while (used.includes('NEW' + i)) i++; const synth = CYCLES[1].includes(text), end = code().length; const line = `${code().endsWith('\n') ? '' : '\n'}NEW${i}: ${synth ? `note("b3 ~ d4 ~").s("${text}")` : `s("${text} ~ ${text} ~")`}${bank ? `.bank("${bank}")` : ''}\n`; mirror.editor.dispatch({ changes: { from: end, insert: line }, selection: { anchor: end + line.length }, scrollIntoView: true }); }
  if (playing()) goSoon(); say('Added. ' + (playing() ? '' : 'Press Play to hear it.'));
}
const insertAt = (s) => { insert(s); mirror.editor.dispatch({ scrollIntoView: true }); };
function lineStart(s) { const v = mirror.editor, l = v.state.doc.lineAt(v.state.selection.main.head); v.dispatch({ changes: { from: l.from, insert: s } }); }
$('panel').addEventListener('submit', (e) => { e.preventDefault(); const f = $('setname'), name = f.value.trim() || 'Set ' + (state.sets.length + 1); f.value = ''; keepSet({ id: 'set-' + Date.now().toString(36), kind: 'set', name, code: code(), at: Date.now() }); say(`Saved ${name}.`, 'good'); });
$('panel').addEventListener('change', async (e) => {
  if (e.target.id === 'memo' && e.target.files[0]) return memo(e.target.files[0]);
  if (e.target.id === 'gtrfile' && e.target.files[0]) return guitarFile(e.target.files[0]);
  if (e.target.id === 'voxfile' && e.target.files[0]) return voiceFile(e.target.files[0]);
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const f = e.target.files[0]; let name = f.name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/^\d+/, '').slice(0, 14) || 'mysound'; if (files[name]) name = 'my' + name;
  try { await addSound(name, await f.arrayBuffer()); state.heard = name; panel(); say(`Loaded as \`${name}\`. Use it like \`s("${name}")\`.`, 'good'); } catch { say('This browser could not read that file. An mp3, wav or m4a works best.', 'bad'); }
});

/* ---------- your own voice: record or load a take, tune it, swap it in for the singer ---------- */
const C_MINOR = [0, 2, 3, 5, 7, 8, 10], COUNT_IN = 2;
let grid = null, ear = null, solo = null;
const take = { raw: null, sr: 0, cleaned: null, tuned: null, mode: local.get('take-mode', 'tuned'), move: local.get('take-move', 0), note: '', mic: !!navigator.mediaDevices?.getUserMedia };
const loopLength = (sr) => Math.round((8 * 240 / bpm()) * sr); // eight bars in samples
const cast = () => /s\("me"\)/.test(code());
function sing() {
  const pressed = (on) => `aria-pressed="${on}"`, mode = (m, n) => `<button type="button" data-sing="mode" data-m="${m}" ${pressed(take.mode === m)}>${n}</button>`;
  return `<h2>Sing it yourself</h2><p ${take.raw ? 'hidden' : ''}>Sing over the song. The app tunes you to its key, C minor, and you take the singer's place.</p>
<div class="row">${take.mic ? `<button type="button" class="${take.raw && !ear ? '' : 'main'}" data-sing="record" ${M.busy() ? 'disabled' : ''}>${ear ? 'Stop' : M.busy() ? 'Opening' : M.waiting('sing') ? 'Start' : take.raw ? 'Record again' : 'Record 8 bars'}</button>` : ''}<label class="file">Use a voice memo<input class="vh" type="file" id="memo" accept="audio/*,video/*,.m4a,.mp3,.wav,.mp4,.mov"></label></div>
<p class="todo" id="earmsg" role="status" ${ear || take.note ? '' : 'hidden'}>${esc(take.note)}</p>
${take.raw && !ear ? `<h3>How tuned</h3><div class="row seg">${mode('light', 'Light')}${mode('tuned', 'Tuned')}${mode('hard', 'Hard')}</div>
<h3>Timing</h3><div class="row seg"><button type="button" data-sing="move" data-ms="beat-">Beat earlier</button><button type="button" data-sing="move" data-ms="-20">Touch earlier</button><button type="button" data-sing="move" data-ms="20">Touch later</button><button type="button" data-sing="move" data-ms="beat+">Beat later</button></div>
<div class="row"><button type="button" class="main" data-sing="swap">${cast() ? 'Back to the original singer' : 'Put me in the song'}</button><button type="button" data-sing="alone">${solo ? 'Stop' : 'Hear me alone'}</button><button type="button" data-sing="forget">Delete my take</button></div>` : ''}
<p class="fine">${take.mic ? 'Wear headphones, so only your voice is recorded. You get two bars to count in.' : 'The microphone is not available here.'}${inClaude ? ' In the Claude app on iPhone or iPad, record' : ' You can also record'} in Voice Memos while the song plays in your headphones on another device, save it to Files, then choose it here. Your voice stays on this device.</p>
<div class="row"><button type="button" data-tab-to="sets">Back to the song</button></div>`;
}
const showSing = () => { if (state.tab === 'sing') panel(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) M.drop(); });
async function micHere() { // the Claude phone app has no microphone to give
  try { const p = await (await window.claude?.use?.('permissions'))?.state?.('microphone'); if (p === 'unavailable' && take.mic) { take.mic = false; if (state.tab === 'guitar' || state.tab === 'voice') panel(); } } catch { /* not offered here */ }
}
async function recall() { // the take from an earlier visit
  await micHere();
  if (!take.raw) try { const kept = await store('readonly', (s) => s.get('_raw')); if (kept) { take.raw = new Float32Array(kept.pcm); take.sr = kept.sr; } } catch { /* none */ }
  if (!ear) showSing();
}
async function finish(raw, sr, note) { // a new take: keep it, tune it, make it playable
  Object.assign(take, { raw, sr, cleaned: null, tuned: null, move: 0, note: 'Tuning your voice.' }); local.set('take-move', 0); showSing();
  await new Promise((r) => setTimeout(r, 40)); store('readwrite', (s) => s.put({ pcm: raw.buffer.slice(0), sr }, '_raw')).catch(() => {});
  await render(); take.note = note; showSing();
}
let tuner = null;
const job = (d) => new Promise((ok) => {
  const here = () => { const c = d.cleaned || clean(d.raw, d.sr); ok({ cleaned: c, tuned: tune(c, d.sr, d.scale, d.mode) }); };
  try { tuner?.terminate(); tuner = new Worker(new URL('tune.js', import.meta.url), { type: 'module' }); tuner.onmessage = (e) => ok(e.data); tuner.onerror = here; tuner.postMessage(d); } catch { here(); }
});
async function render() {
  if (!take.tuned) Object.assign(take, await job({ raw: take.raw, cleaned: take.cleaned, sr: take.sr, scale: C_MINOR, mode: take.mode }));
  const n = take.tuned.length, by = Math.round((take.move / 1000) * take.sr), out = Float32Array.from({ length: n }, (_, i) => take.tuned[(((i - by) % n) + n) % n]);
  await addSound('me', wav(out, take.sr)); await addSound('me_hook', wav(out.slice(0, Math.round(n / 4)), take.sr)); take.out = out;
}
async function memo(file) {
  try {
    const buf = await Promise.race([ac.decodeAudioData(await file.arrayBuffer()), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 20000))]), sr = buf.sampleRate, n = loopLength(sr), mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((v, i) => { mono[i] += v / buf.numberOfChannels; });
    const h = Math.round(sr / 100), lv = Array.from({ length: Math.floor(mono.length / h) }, (_, i) => { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += mono[j] ** 2; return Math.sqrt(s / h); }), loud = [...lv].sort((a, b) => a - b)[Math.floor(lv.length * 0.95)];
    if (!(loud > 0.0005)) throw new Error('silent');
    const first = Math.max(0, lv.findIndex((v, i) => v > loud * 0.18 && lv[i + 2] > loud * 0.18) * h - Math.round(sr * 0.03)), raw = new Float32Array(n), part = mono.subarray(first, first + n); raw.set(part);
    for (let i = 0, f = Math.min(part.length, Math.round(sr * 0.02)); i < f; i++) raw[part.length - 1 - i] *= i / f;
    await finish(raw, sr, `Done. Your first sound lands on bar 1.${mono.length - first > n * 1.05 ? ' Only the first 8 bars are used.' : ''} Use Timing if it feels early or late.`);
  } catch (err) { take.note = err?.message === 'silent' ? 'That file sounds silent. Try another take.' : 'This browser could not read that file. A voice memo, mp3 or wav works best.'; showSing(); }
}
const EAR = "registerProcessor('deck-ear',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0;this.t=0}process(i){const a=i[0][0];if(!this.n)this.t=currentTime;for(let k=0;k<128;k++)this.b[this.n++]=a?a[k]:0;if(this.n===2048){this.port.postMessage({t:this.t,b:this.b.slice()});this.n=0}return true}})";
const ears = async () => { if (!ears.ready) { await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([EAR], { type: 'text/javascript' }))); ears.ready = true; } };
const PAUSED = 'Your phone paused the sound part way. Tap Record to try again.';
async function record() {
  if (M.busy()) return; if (ear) return quiet();
  const tell = (n) => { take.note = n; showSing(); }; let stream;
  try { stream = await M.openAwake('sing', tell); if (!stream) return; if (state.tab !== 'sing') return M.close(stream); await ears(); } catch (err) { if (stream) M.close(stream); return tell(M.whyNot(err, inClaude).replaceAll('Use a recording', 'Use a voice memo')); }
  halt(); grid = null; hushAlone();
  const sr = ac.sampleRate, n = loopLength(sr), raw = new Float32Array(n), src = ac.createMediaStreamSource(stream), node = new AudioWorkletNode(ac, 'deck-ear', { numberOfOutputs: 1 }), dead = new GainNode(ac, { gain: 0 }), click = new GainNode(ac, { gain: 1 });
  const lag = (ac.outputLatency || ac.baseLatency || 0.02) + 0.015; // how late a sung note arrives after the beat it follows
  ear = { stream, src, node, dead, click, raw, heard: 0 }; take.note = 'Get ready'; showSing();
  src.connect(node).connect(dead).connect(ac.destination); click.connect(ac.destination);
  let clicks = false;
  node.port.onmessage = ({ data: { t, b } }) => {
    if (!ear || !grid) return;
    if (!clicks) { clicks = true; for (let k = 0; k < (COUNT_IN + 8) * 4; k++) { const at = grid.at + (k / 4 - grid.bar) / grid.cps; if (at < ac.currentTime) continue; const o = new OscillatorNode(ac, { frequency: k % 4 ? 900 : 1350 }), g = new GainNode(ac, { gain: 0 }); g.gain.setValueAtTime(k < COUNT_IN * 4 ? 0.22 : 0.07, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.05); o.connect(g).connect(click); o.start(at); o.stop(at + 0.06); } }
    const from = (grid.bar + (t - lag - grid.at) * grid.cps - COUNT_IN) * (n / 8); // place in the eight bars, in samples
    for (let i = 0; i < b.length; i++) { const p = Math.round(from) + i; if (p >= 0 && p < n) { raw[p] = b[i]; ear.heard = Math.max(ear.heard, Math.abs(b[i])); } }
    if (from >= n) quiet(true);
  };
  const mine = ear, fine = M.watch(), id = setInterval(() => { if (ear !== mine) return clearInterval(id); if (!fine()) { clearInterval(id); quiet(); tell(PAUSED); } }, 500);
  await go();
}
function quiet(done) { // close the microphone
  const e = ear; if (!e) return; ear = null; for (const x of [e.src, e.node, e.dead, e.click]) x.disconnect(); e.node.port.onmessage = null; M.close(e.stream); halt();
  if (!done) { take.note = 'Stopped before the end, so nothing was kept.'; return showSing(); }
  if (e.heard < 0.004) { take.note = 'The microphone heard nothing. Check it, then record again.'; return showSing(); }
  finish(e.raw, ac.sampleRate, 'Done. Listen, then put yourself in the song.');
}
const hushAlone = () => { try { solo?.stop(); } catch { /* ended */ } solo = null; };
const singing = {
  record,
  async mode(b) { take.mode = b.dataset.m; local.set('take-mode', take.mode); take.tuned = null; take.note = 'Tuning your voice.'; showSing(); await new Promise((r) => setTimeout(r, 40)); await render(); take.note = { light: 'Lightly tuned. Still sounds natural.', tuned: 'Tuned. Every note sits in key.', hard: 'Hard tuned. The robotic, obvious kind.' }[take.mode]; showSing(); },
  async move(b) { const beat = 60000 / bpm(), d = b.dataset.ms; take.move += d === 'beat-' ? -beat : d === 'beat+' ? beat : +d; local.set('take-move', take.move); await render(); take.note = Math.abs(take.move) < 1 ? 'Back where you sang it.' : `Moved ${Math.round(Math.abs(take.move))} ms ${take.move < 0 ? 'earlier' : 'later'}.`; showSing(); },
  async alone() { if (solo) { hushAlone(); return showSing(); } await unlock(); if (!take.out) await render(); const buf = ac.createBuffer(1, take.out.length, take.sr); buf.copyToChannel(take.out, 0); solo = new AudioBufferSourceNode(ac, { buffer: buf }); const me = solo; solo.connect(new GainNode(ac, { gain: 0.8 })).connect(ac.destination); solo.onended = () => { if (solo === me) { solo = null; showSing(); } }; solo.start(); showSing(); },
  async swap() {
    const back = cast(), pairs = back ? [['me', 'bus_vox'], ['me_hook', 'bus_hook']] : [['bus_vox', 'me'], ['bus_hook', 'me_hook']], changes = [];
    if (!back && !take.out) await render();
    for (const [a, z] of pairs) for (const m of code().matchAll(new RegExp(`s\\("${a}"\\)`, 'g'))) changes.push({ from: m.index + 3, to: m.index + 3 + a.length, insert: z });
    if (!changes.length) return say('Load Last Bus Home under Sets first.', 'bad');
    mirror.editor.dispatch({ changes, effects: cmView.EditorView.scrollIntoView(changes[0].from, { y: 'center' }) }); if (playing()) go();
    take.note = back ? 'The original singer is back.' : 'That is you on VOX and CHOP now.'; say(take.note + (playing() ? '' : ' Press Play.'), 'good'); showSing();
  },
  forget(b) {
    if (b.textContent !== 'Sure?') { b.textContent = 'Sure?'; setTimeout(() => { if (b.isConnected) b.textContent = 'Delete my take'; }, 3000); return; }
    hushAlone(); if (cast()) singing.swap(); for (const k of ['me', 'me_hook', '_raw']) store('readwrite', (s) => s.delete(k)).catch(() => {});
    Object.assign(take, { raw: null, cleaned: null, tuned: null, out: null, move: 0, note: 'Deleted.' }); state.mine = state.mine.filter((n) => n !== 'me' && n !== 'me_hook'); webaudio.samples({ me: ['bus_vox.wav'], me_hook: ['bus_hook.wav'] }, 'kit/'); showSing();
  },
};
$('panel').addEventListener('click', (e) => { const to = e.target.closest('[data-tab-to]')?.dataset; if (to) { state.tab = to.tabTo; state.view = to.viewTo || 'guide'; panel(true); } });

/* ---------- guitar to code: play eight bars to a click, get the notes or chords back as a line ---------- */
// The sums live in guitar.js, the listening model in ear/. Both run on this device; the recording never leaves it.
const gtr = { speed: 0, note: '', big: false, busy: false, p: null, u: null, raw: null, sr: 0, pre: 0.35, how: '', held: false, nudge: 0, file: false };
let gear = null; // the open microphone while you play
const FROM = 60, TO = 180;
const gtrName = () => { const used = labels().map((l) => l.name); if (!used.includes('GTR')) return 'GTR'; let i = 2; while (used.includes('GTR' + i)) i++; return 'GTR' + i; };
const gtrOrbit = () => { const used = new Set([...code().matchAll(/orbit\((\d+)\)/g)].map((m) => +m[1])); let i = 5; while (used.has(i)) i++; return i; }; // a channel of its own, so its reverb does not fight another track's
const gtrLine = (o = {}) => G.write(gtr.u, { how: gtr.how, held: gtr.held, name: gtrName(), orbit: gtrOrbit(), ...o });
function guitar() {
  gtr.speed ||= Math.max(FROM, Math.min(TO, bpm()));
  const seg = (attr, list) => `<div class="row seg">${list.map(([v, n, on]) => `<button type="button" data-gtr="${attr}" data-v="${v}" aria-pressed="${on}">${n}</button>`).join('')}</div>`, got = gtr.u && !gear && !gtr.busy;
  return `<h2>Guitar to code</h2>${got ? '' : '<p>Play eight bars to the click. The app hears the notes or chords and writes them as a track.</p>'}
<label class="speed" for="gtrspeed">Click speed<output id="gtrbpm">${gtr.speed} bpm</output><input id="gtrspeed" type="range" min="${FROM}" max="${TO}" step="1" value="${gtr.speed}" ${gear || gtr.busy ? 'disabled' : ''}></label>
<div class="row">${take.mic ? `<button type="button" class="${got ? '' : 'main'}" data-gtr="record" ${gtr.busy || M.busy() ? 'disabled' : ''}>${gear ? 'Stop' : M.busy() ? 'Opening' : M.waiting('guitar') ? 'Start' : gtr.u ? 'Record again' : 'Record 8 bars'}</button>` : ''}${gear || gtr.busy ? '' : '<label class="file">Use a recording<input class="vh" type="file" id="gtrfile" accept="audio/*,video/*,.m4a,.mp3,.wav,.mp4,.mov"></label>'}</div>
<p class="todo ${gtr.big ? 'big' : ''}" id="gtrmsg" role="status" ${gtr.note ? '' : 'hidden'}>${esc(gtr.note)}</p>
${got ? `<pre class="heard">${esc(gtrLine().trim())}</pre>
<div class="row"><button type="button" class="main" data-gtr="add">Add to my code</button><button type="button" data-gtr="fresh">New track</button><button type="button" data-gtr="save">Save</button></div>
<h3>Write it as</h3>${seg('how', [['chords', 'Chords', gtr.how === 'chords'], ['notes', 'Every note', gtr.how === 'notes']])}
${gtr.how === 'chords' ? `<h3>Rhythm</h3>${seg('held', [['', 'My strumming', !gtr.held], ['1', 'Held', gtr.held]])}` : ''}
<h3>Timing</h3><div class="row seg"><button type="button" data-gtr="move" data-v="-1">Half a beat earlier</button><button type="button" data-gtr="move" data-v="1">Half a beat later</button></div>
<h3>Your real guitar</h3><p>Adds the recording itself as a loop, with your own tone.</p><div class="row"><button type="button" data-gtr="loop">Add the recording</button></div>` : ''}
<p class="fine">${take.mic ? 'You get two bars to count in. Let the click play out loud or use wired headphones: Bluetooth runs late. Clean sound, no distortion, close to the microphone.' : 'The microphone is not available here. Record in Voice Memos, save it to Files, then tap Use a recording.'} It listens for one guitar on its own. The recording stays on this device.</p>
<div class="row"><button type="button" data-tab-to="sets" data-view-to="songs">Back to Sets</button></div>`;
}
const showGuitar = () => { if (state.tab === 'guitar') panel(); };
const tellGuitar = (note, big = false) => { gtr.note = note; const m = $('gtrmsg'); if (!m || big !== gtr.big) { gtr.big = big; return showGuitar(); } if (m.textContent !== note) m.textContent = note; m.hidden = !note; };
$('panel').addEventListener('input', (e) => { if (e.target.id !== 'gtrspeed') return; gtr.speed = +e.target.value; $('gtrbpm').textContent = gtr.speed + ' bpm'; });
$('panel').addEventListener('change', (e) => { if (e.target.id === 'gtrspeed' && gtr.file && gtr.p) { readGuitar(); showGuitar(); } }); // a recording made without the click: finding its speed rewrites the line
let listener = null;
function listen(raw, sr) { // the model works in the background, so the page stays awake
  const base = new URL('ear/', import.meta.url).href, step = (done) => tellGuitar(done < 0 ? 'Getting the listener ready. The first time takes a few seconds.' : `Listening back. ${Math.round(done * 100)}%`);
  const here = async () => { const m = await import('./ear/ear.js'); step(-1); await m.load(base); return m.hear(m.shrink(raw, sr), step); };
  return new Promise((ok, no) => {
    const fallback = () => { listener = null; here().then(ok, no); };
    try {
      listener ??= new Worker(base + 'ear.js', { type: 'module' });
      listener.onerror = (e) => { e.preventDefault?.(); fallback(); };
      listener.onmessage = ({ data }) => { if (data.step !== undefined) step(data.step); else if (data.failed) { listener.terminate(); fallback(); } else ok(data); };
      listener.postMessage({ raw, sr, base });
    } catch { fallback(); }
  });
}
function readGuitar() { gtr.u = G.understand(gtr.p, gtr.speed, gtr.pre, gtr.nudge); if (gtr.u) gtr.how ||= gtr.u.kind; return gtr.u; }
async function hearGuitar(raw, sr, pre, file) {
  Object.assign(gtr, { raw, sr, pre, file, busy: true, u: null, p: null, how: '', held: false, nudge: 0 }); tellGuitar('Listening back.'); showGuitar();
  try {
    gtr.p = await listen(raw, sr);
    if (file) gtr.speed = Math.max(FROM, Math.min(TO, G.guessTempo(G.plucks(G.findNotes(gtr.p, pre)), gtr.speed)));
    const u = readGuitar();
    gtr.note = !u ? 'No clear notes in that one. Move closer to the microphone and try again.' : `Heard ${u.kind === 'chords' ? G.chordNames(u).join(', ') : `${u.hits.length} notes`}.${file ? ` It sounds like ${gtr.speed} bpm. If the rhythm looks wrong, move Click speed.` : ''}`;
  } catch { gtr.note = 'The listener did not load. Check your connection, then record again.'; }
  gtr.busy = false; gtr.big = false; showGuitar(); if (gtr.u && $('gtrmsg')) $('panel').scrollTop += $('gtrmsg').getBoundingClientRect().top - $('panel').getBoundingClientRect().top - 12; // the line and its buttons come into view
}
async function guitarFile(file) {
  if (gear) stopGuitar();
  try {
    const buf = await Promise.race([ac.decodeAudioData(await file.arrayBuffer()), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 20000))]), sr = buf.sampleRate, mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((v, i) => { mono[i] += v / buf.numberOfChannels; });
    const h = Math.round(sr / 100), lv = Array.from({ length: Math.floor(mono.length / h) }, (_, i) => { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += mono[j] ** 2; return Math.sqrt(s / h); }), loud = [...lv].sort((a, b) => a - b)[Math.floor(lv.length * 0.95)];
    if (!(loud > 0.0005)) throw new Error('silent');
    const pre = 0.35, first = lv.findIndex((v, i) => v > loud * 0.25 && lv[i + 2] > loud * 0.25) * h - Math.round(sr * pre), len = Math.round(sr * (pre + (8 * 240) / FROM + 0.5)), raw = new Float32Array(Math.min(len, mono.length - first)); // eight bars at the slowest speed, starting just before the first sound
    for (let i = Math.max(0, -first); i < raw.length; i++) raw[i] = mono[first + i];
    await hearGuitar(raw, sr, pre, true);
  } catch (err) { gtr.busy = false; tellGuitar(err?.message === 'silent' ? 'That file sounds silent. Try another one.' : 'This browser could not read that file. A voice memo, mp3 or wav works best.'); showGuitar(); }
}
async function recordGuitar() {
  if (M.busy()) return; if (gear) return stopGuitar();
  const tell = (n) => { gtr.note = n; gtr.big = false; showGuitar(); }; let stream;
  try { stream = await M.openAwake('guitar', tell); if (!stream) return; if (state.tab !== 'guitar') return M.close(stream); await ears(); } catch (err) { if (stream) M.close(stream); return tell(M.whyNot(err, inClaude)); }
  if (playing()) halt(); $('msg').className = ''; hush(); hushAlone();
  const sr = ac.sampleRate, beat = 60 / gtr.speed, pre = 0.35, total = Math.round((pre + 32 * beat + 0.3) * sr), raw = new Float32Array(total);
  const src = ac.createMediaStreamSource(stream), node = new AudioWorkletNode(ac, 'deck-ear', { numberOfOutputs: 1 }), dead = new GainNode(ac, { gain: 0 }), click = new GainNode(ac, { gain: 1 });
  const out = ac.outputLatency || ac.baseLatency || 0.02, lag = out + 0.015, one = ac.currentTime + 0.5 + COUNT_IN * 4 * beat; // one: when bar 1 starts
  gear = { stream, src, node, dead, click, raw, heard: 0, end: false };
  src.connect(node).connect(dead).connect(ac.destination); click.connect(ac.destination);
  for (let k = -COUNT_IN * 4; k < 32; k++) { // a warm count-in, then a tick too high for a guitar, which the listener filters out
    const at = one + k * beat, high = k >= 0, o = new OscillatorNode(ac, { frequency: high ? 6200 : k % 4 ? 900 : 1350 }), g = new GainNode(ac, { gain: 0 });
    g.gain.setValueAtTime(high ? (k % 4 ? 0.16 : 0.3) : 0.25, at); g.gain.exponentialRampToValueAtTime(0.0005, at + (high ? 0.018 : 0.05)); o.connect(g).connect(click); o.start(at); o.stop(at + 0.06);
  }
  const mine = gear, fine = M.watch();
  node.port.onmessage = ({ data: { t, b } }) => {
    if (gear !== mine) return; const from = Math.round((t - lag - one + pre) * sr);
    for (let i = 0; i < b.length; i++) { const p = from + i; if (p >= 0 && p < total) { raw[p] = b[i]; mine.heard = Math.max(mine.heard, Math.abs(b[i])); } }
    if (from >= total) { stopGuitar(true); if (mine.heard < 0.003) return tellGuitar('The microphone heard nothing. Check it, then record again.'); hearGuitar(raw, sr, pre, false); }
  };
  (function count() {
    if (gear !== mine) return; if (!fine()) { stopGuitar(); return tell(PAUSED); } const now = (ac.currentTime - out - one) / beat, b = Math.floor(now), left = -b, bar = Math.floor(now / 4);
    tellGuitar(b < -4 ? 'Get ready' : b < 0 ? `Play in ${left}` : b < 32 ? `Recording. Bar ${bar + 1} of 8` : 'Got it', true);
    bars.forEach((x, i) => { x.classList.toggle('on', b >= 0 && i <= bar); [...x.children].forEach((y, j) => y.classList.toggle('now', b >= 0 && i === bar && j === b % 4)); });
    requestAnimationFrame(count);
  })();
}
function stopGuitar(done) { // close the microphone
  const e = gear; if (!e) return; gear = null; for (const x of [e.src, e.node, e.dead, e.click]) x.disconnect(); e.node.port.onmessage = null; M.close(e.stream); shown = ''; counter(0, false);
  if (!done) { gtr.big = false; gtr.note = 'Stopped before the end, so nothing was kept.'; showGuitar(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopGuitar(); });
const appendTrack = (line) => { const end = code().length, text = (code().endsWith('\n') || !end ? '' : '\n') + line; mirror.editor.dispatch({ changes: { from: end, insert: text }, selection: { anchor: end + text.length }, scrollIntoView: true }); };
const gtrTitle = () => (gtr.how === 'chords' ? G.chordNames(gtr.u).slice(0, 4).join(' ') : `riff, ${gtr.u.bpm} bpm`);
const strings = {
  record: recordGuitar,
  how(b) { gtr.how = b.dataset.v; showGuitar(); },
  held(b) { gtr.held = !!b.dataset.v; showGuitar(); },
  move(b) { gtr.nudge += (+b.dataset.v * 30) / gtr.u.bpm; readGuitar(); showGuitar(); },
  add() { const name = gtrName(); appendTrack(gtrLine()); shut(true); if (playing()) goSoon(); say(`Added as \`${name}\`.${playing() ? '' : ' Press Play to hear it.'}`, 'good'); },
  fresh() { halt(); setCode(`setcpm(${gtr.u.bpm}/4)\n\n` + gtrLine({ name: 'GTR', orbit: 5 }), 'new'); state.set = 'Guitar'; guidance(false); title(); saveDraft(); state.tab = ''; panel(); go(); },
  save(b) { keepSet({ id: 'set-' + Date.now().toString(36), kind: 'set', name: `Guitar: ${gtrTitle()}`, code: `setcpm(${gtr.u.bpm}/4)\n\n` + gtrLine({ name: 'GTR', orbit: 5 }), at: Date.now() }); b.textContent = 'Saved'; say('Saved under Sets, My sets.', 'good'); },
  async loop(b) { // the eight bars themselves, cut where the playing starts
    b.disabled = true; let i = 1; while (state.mine.includes('guitar' + i)) i++; const name = 'guitar' + i, n = Math.round((8 * 240 * gtr.sr) / gtr.u.bpm), from = Math.round((gtr.pre + gtr.u.late) * gtr.sr), y = new Float32Array(n); let top = 0;
    for (let k = 0; k < n; k++) { y[k] = gtr.raw[from + k] || 0; top = Math.max(top, Math.abs(y[k])); } const g = top ? 0.6 / top : 1, f = Math.round(gtr.sr * 0.006); for (let k = 0; k < n; k++) y[k] *= g * Math.min(1, k / f, (n - k) / f);
    try { await addSound(name, wav(y, gtr.sr)); } catch { b.disabled = false; return say('The recording could not be added. Try recording again.', 'bad'); }
    appendTrack(`${gtrName()}: s("${name}").loopAt(8).chop(8)\n  .gain(0.8)\n`); shut(true); if (playing()) goSoon(); say(`Added your recording as \`${name}\`. It stays on this device.`, 'good');
  },
};

/* ---------- voice to code: sing or talk into the device, get chops to tap like a beat pad and a track that plays them ---------- */
// The sums live in voice.js (where to cut, what to play) and tune.js (cleaning and tuning). The recording never leaves this device.
const vox = { raw: null, sr: 0, start: null, id: 0, cleaned: null, tuned: null, tunedFor: '', f: null, found: null, chops: [], slices: [], buffers: [], key: null, from: '', tone: '', size: local.get('vox-size', 'medium'), count: local.get('vox-count', false), style: 'chopped', seed: 1, taps: null, bars: [], saved: null, note: '', big: false, busy: false };
const MOST = 12, SING = 4; // seconds in a free take, bars in a counted one
let mouth = null, loop = null, own = null, tap = null, ringing = null; // the open microphone; the pattern being heard; a clock for when the deck is stopped; taps being written down; the chop sounding now
const wantRate = (bar, step) => (vox.style === 'choppier' && bar % 4 === 3 && step >= 8 ? 2 : 1); // the octave jump written as .speed(...)
const voxName = () => { const used = labels().map((l) => l.name); if (!used.includes('VOICE')) return 'VOICE'; let i = 2; while (used.includes('VOICE' + i)) i++; return 'VOICE' + i; };
const freeNumber = (re, from) => { const used = new Set([...code().matchAll(re)].map((m) => +m[1])); let i = from; while (used.has(i)) i++; return i; };
const nextSound = () => { let i = 1; while (state.mine.includes(i > 1 ? 'voice' + i : 'voice')) i++; return i > 1 ? 'voice' + i : 'voice'; };
const voxSig = () => [vox.id, vox.size, vox.tone, vox.tone === 'natural' ? '' : vox.key, vox.bend].join('|');
const voxLine = (o = {}) => V.write(vox.bars, { name: voxName(), sound: vox.saved?.sig === voxSig() ? vox.saved.name : nextSound(), orbit: freeNumber(/orbit\((\d+)\)/g, 5), group: freeNumber(/cut\((\d+)\)/g, 1), jump: vox.style === 'choppier', ...o });
/** The key of whatever is on the deck, so a voice can be tuned to it: known for the songs, otherwise read from the notes in the code. */
function deckKey() {
  const c = code(), song = /"(him|her)"/.test(c) ? 'duet' : /"(bus|me)(_|")/.test(c) ? 'bus' : Object.keys(PARTS).find((id) => c.includes(`"${id}_`)); if (song) {
    const key = V.SONG_KEYS[song]; if (!key) return [null, '']; if (song === 'duet') return [key, 'your song'];
    const m = SETS.find((x) => x.code.includes(`"${song}_`)).code.match(TEMPO), off = 12 * Math.log2(bpm() / (m[1] * (m[2] ? 1 : 4))), step = Math.round(off); // the recordings play slower or faster with the tempo, so their pitch, and the key, moves with it
    return [[(((key[0] + step) % 12) + 12) % 12, key[1]], step || Math.abs(off) > 0.03 ? 'your song at this speed' : 'your song', off - step];
  }
  const w = new Array(12).fill(0); let low = [999, -1];
  for (const m of c.matchAll(/\bnote\(\s*(["`])([\s\S]*?)\1/g)) for (const n of m[2].match(/(?<![a-z0-9])[a-g][#b]?-?\d/gi) || []) { const k = core.noteToMidi(n); w[k % 12]++; if (k < low[0]) low = [k, k % 12]; }
  const kinds = w.filter(Boolean).length; return kinds >= 3 ? [V.bestKey(w, low[1]), 'the notes in your code'] : [null, ''];
}
function voice() {
  const seg = (attr, list) => `<div class="row seg">${list.map(([v, n, on]) => `<button type="button" data-vox="${attr}" data-v="${v}" aria-pressed="${on}">${n}</button>`).join('')}</div>`, got = vox.chops.length && !mouth && !vox.busy;
  return `<h2>Voice to code</h2>${got ? '' : '<p>Sing, rap or just talk. The app cuts your voice into chops you can tap like a beat pad, and writes them as a track.</p>'}
<div class="row">${take.mic ? `<button type="button" class="${got ? '' : 'main'}" data-vox="record" ${vox.busy || M.busy() ? 'disabled' : ''}>${mouth ? 'Done' : M.busy() ? 'Opening' : got ? 'Record again' : 'Record'}</button>` : ''}${mouth || vox.busy ? '' : '<label class="file">Use a recording<input class="vh" type="file" id="voxfile" accept="audio/*,video/*,.m4a,.mp3,.wav,.mp4,.mov"></label>'}</div>
${take.mic && !mouth && !vox.busy ? seg('count', [['', 'Just record', !vox.count], ['1', 'Count me in', vox.count]]) : ''}
<p class="todo ${vox.big ? 'big' : ''}" id="voxmsg" role="status" ${vox.note ? '' : 'hidden'}><span>${esc(vox.note)}</span>${mouth ? '<i id="voxlevel" style="display:none"></i>' : ''}</p>
${got ? `<div class="pads" role="group" aria-label="Your chops. Tap to play.">${vox.chops.map((c, i) => `<button type="button" data-pad="${i}" style="--c:${LANE[i % LANE.length]}" aria-label="Chop ${i}"><b>${i}</b><svg viewBox="0 0 48 24" preserveAspectRatio="none" aria-hidden="true"><path d="${c.shape}"/></svg></button>`).join('')}</div>
<div class="row"><button type="button" data-vox="hear" id="voxhear">${loop ? 'Stop' : 'Hear the pattern'}</button><button type="button" data-vox="tap" id="voxtap">Write my taps</button></div>
<h3>Pattern</h3>${seg('style', [['chopped', 'Chopped', vox.style === 'chopped'], ['choppier', 'Choppier', vox.style === 'choppier'], ['sung', 'As I said it', vox.style === 'sung'], ...(vox.taps ? [['taps', 'My taps', vox.style === 'taps']] : [])]).replace('</div>', /chop/.test(vox.style) ? '<button type="button" data-vox="shuffle">Shuffle</button></div>' : '</div>')}
<pre class="heard">${esc(voxLine().trim())}</pre>
<div class="row"><button type="button" class="main" data-vox="add">Add to my code</button><button type="button" data-vox="fresh">New track</button><button type="button" data-vox="save">Save</button></div>
<h3>Chop size</h3>${seg('size', [['long', 'Long', vox.size === 'long'], ['medium', 'Medium', vox.size === 'medium'], ['short', 'Short', vox.size === 'short']])}
<h3>Tuning</h3>${seg('tone', [['natural', 'Natural', vox.tone === 'natural'], ['tuned', 'Tuned', vox.tone === 'tuned'], ['hard', 'Robotic', vox.tone === 'hard']])}${vox.tone !== 'natural' && vox.key ? `<p class="fine">In ${V.keyName(vox.key)}, from ${esc(vox.from)}.</p>` : ''}
<div class="row">${inClaude ? '' : '<button type="button" data-vox="copy">Save the recording to my files</button>'}<button type="button" data-vox="forget">Delete it</button></div>` : ''}
<p class="fine">${take.mic ? 'One line of 3 to 8 seconds works best, somewhere quiet, with your mouth about a hand away. No headphones needed: the music stops while you record. Set the speed first: changing it later moves the song\'s pitch but not your voice.' : 'The microphone is not available here. Record in Voice Memos, save it to Files, then tap Use a recording.'} Your voice stays on this device${inClaude ? '' : '. Browsers can clear old data, so save a copy of anything you love'}.</p>
<div class="row"><button type="button" data-tab-to="sets" data-view-to="songs">Back to Sets</button></div>`;
}
const showVoice = () => { if (state.tab === 'voice') panel(); };
const tellVoice = (note, big = false) => { vox.note = note; const m = $('voxmsg'); if (!m || big !== vox.big) { vox.big = big; return showVoice(); } if (m.firstChild.textContent !== note) m.firstChild.textContent = note; m.hidden = !note; };
const intoView = () => { if ($('voxmsg')) $('panel').scrollTop += $('voxmsg').getBoundingClientRect().top - $('panel').getBoundingClientRect().top - 12; };

/* recording */
async function recordVoice() {
  if (M.busy() || vox.busy) return; if (mouth) return doneVoice();
  const tell = (n) => { vox.note = n; vox.big = false; showVoice(); }; let stream;
  try { stream = await M.open(tell); } catch (err) { return tell(M.whyNot(err, inClaude)); }
  if (!stream) return; if (state.tab !== 'voice') return M.close(stream);
  const counted = vox.count, beat = 60 / bpm(), me = (mouth = { stream, tape: M.tape(stream), t0: M.now(), one: 0, end: 0, on: 0, late: 0, parts: [], blocks: [], got: 0, sr: ac.sampleRate, from: 0, t1: 0 });
  try {
    if (playing()) halt(); $('msg').className = ''; hush(); hushAlone(); stopLoop();
    stream.getAudioTracks()[0].addEventListener('ended', () => { if (mouth === me) doneVoice(); }); // a call or another app took the microphone: keep what there is
    const tick = () => { // the page's own clock, which keeps going whatever the sound engine does
      if (mouth !== me) return clearInterval(me.id); if (me.closing) return; const t = M.now();
      if (!counted) { const s = t - me.t0; if (s > MOST) return doneVoice(); return tellVoice(`\u25cf Recording 0:${String(Math.floor(s)).padStart(2, '0')}. Tap Done when you finish.`, true); }
      if (!me.one) return tellVoice('Get ready', true); if (t > me.end) return doneVoice();
      const b = Math.floor((t - me.late - me.one) / beat), bar = Math.floor(b / 4);
      tellVoice(b < -4 ? 'Get ready' : b < 0 ? `Go in ${-b}` : b < SING * 4 ? `Go. Bar ${bar + 1} of ${SING}` : 'Got it', true); $('voxmsg')?.classList.toggle('flash', b >= 0 && b % 2 === 0);
      bars.forEach((x, i) => { x.classList.toggle('on', b >= 0 && i <= bar); [...x.children].forEach((y, j) => y.classList.toggle('now', b >= 0 && i === bar && j === b % 4)); });
    };
    me.id = setInterval(tick, 40); tick();
    const up = await M.awake(700); if (mouth !== me || me.closing) return;
    if (up) try { // the engine is awake: take the plain sound as well, show the level, and click the count
      await ears(); if (mouth !== me || me.closing) return; let level = 0;
      const src = ac.createMediaStreamSource(stream), node = new AudioWorkletNode(ac, 'deck-ear', { numberOfOutputs: 1 }), dead = new GainNode(ac, { gain: 0 }); me.parts = [src, node, dead]; me.node = node; src.connect(node).connect(dead).connect(ac.destination);
      node.port.onmessage = ({ data: { t, b } }) => { if (mouth !== me || me.closing) return; if (!me.got) { me.from = t; me.t1 = M.now(); } me.blocks.push(b); me.got += b.length; let top = 0; for (const v of b) top = Math.max(top, Math.abs(v)); level = Math.max(top, level * 0.8); const bar = $('voxlevel')?.style; if (bar) { bar.display = ''; bar.setProperty('--v', Math.min(1, Math.sqrt(level) * 1.3).toFixed(2)); } };
    } catch { /* the tape still has it */ }
    if (!me.tape && !me.node) throw new DOMException('', 'AsleepError');
    if (!counted) return;
    const lead = 0.4 + 4 * beat; me.late = up ? ac.outputLatency || ac.baseLatency || 0.02 : 0;
    if (up) { const click = new GainNode(ac, { gain: 1 }); click.connect(ac.destination); me.parts.push(click); me.on = ac.currentTime + lead; for (let k = -4; k < 0; k++) { const at = me.on + k * beat, o = new OscillatorNode(ac, { frequency: k === -4 ? 1350 : 900 }), g = new GainNode(ac, { gain: 0 }); g.gain.setValueAtTime(0.25, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.05); o.connect(g).connect(click); o.start(at); o.stop(at + 0.06); } } // clicks before you sing, silence while you do, so nothing leaks into the take
    me.end = M.now() + lead + SING * 4 * beat + 0.35; me.one = M.now() + lead;
  } catch (err) { if (mouth === me) { closeMouth(); tell(M.whyNot(err, inClaude)); } }
}
function closeMouth() { const e = mouth; if (!e) return null; mouth = null; clearInterval(e.id); for (const x of e.parts) x.disconnect(); if (e.node) e.node.port.onmessage = null; M.close(e.stream); shown = ''; counter(0, false); return e; }
async function doneVoice() {
  const e = mouth; if (!e || e.closing) return; e.closing = true; const end = M.now(), long = end - e.t0; vox.busy = true; vox.big = false; vox.note = 'Got it. One moment.'; showVoice();
  const fail = (n) => { vox.busy = false; vox.big = false; vox.note = n; showVoice(); };
  try {
    const blob = await e.tape?.stop(); if (mouth !== e) return fail(vox.note); closeMouth();
    if (long < 0.4) return fail('That was too short. Tap Record, sing or say something, then tap Done.');
    const whole = e.got && e.t1 - e.t0 < (e.one ? 2 : 0.4) && Math.abs(e.got / e.sr - (end - e.t1)) < 0.2 + 0.03 * long, plain = () => { const raw = new Float32Array(e.got); let p = 0; for (const b of e.blocks) { raw.set(b, p); p += b.length; } return useVoice(raw, e.sr, e.on ? e.on + e.late + 0.015 - e.from : null); };
    if (whole) return await plain();
    if (blob) try { const { raw, sr } = await M.decode(blob); return await useVoice(raw, sr, e.one ? e.one + e.late + 0.015 - e.tape.t0 : null); } catch (err) { if (e.got < e.sr * 0.25) throw err; }
    if (e.got >= e.sr * 0.25) return await plain();
    fail('The recording came out empty. Tap Record to try again, or tap Use a recording.');
  } catch (err) { closeMouth(); fail(`The recording could not be read. Tap Record to try again, or tap Use a recording. (${err?.name || 'Error'})`); }
}
async function voiceFile(file) {
  if (mouth) closeMouth();
  try {
    const buf = await Promise.race([ac.decodeAudioData(await file.arrayBuffer()), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 20000))]), mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((v, i) => { mono[i] += v / buf.numberOfChannels; }); await useVoice(mono, buf.sampleRate, null);
  } catch { vox.busy = false; vox.big = false; tellVoice('This browser could not read that file. A voice memo, mp3 or wav works best.'); showVoice(); }
}
/** Trim the quiet ends, clean, tune, cut. start: where bar 1 falls in the recording, when it was made to the count. */
async function useVoice(raw, sr, start, keep = true) {
  const h = Math.round(sr / 100), lv = Array.from({ length: Math.floor(raw.length / h) }, (_, i) => { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += raw[j] ** 2; return Math.sqrt(s / h); }), loud = [...lv].sort((a, b) => a - b)[Math.floor(lv.length * 0.95)] || 0;
  if (loud < 0.0015) { vox.busy = false; vox.big = false; tellVoice('It heard almost nothing. Move closer and try again.'); return showVoice(); }
  const on = (v) => v > loud * 0.12, a = Math.max(0, lv.findIndex((v, i) => on(v) && on(lv[i + 2] || 0)) * h - Math.round(sr * 0.12)), z = Math.min(raw.length, (lv.length - [...lv].reverse().findIndex(on)) * h + Math.round(sr * 0.2)), part = raw.slice(a, Math.min(z, a + Math.round((start === null ? MOST : 40) * sr)));
  stopLoop(); Object.assign(vox, { raw: part, sr, start: start === null ? null : start - a / sr, id: Date.now(), cleaned: null, tuned: null, tunedFor: '', f: null, found: null, chops: [], tone: '', taps: null, saved: null, seed: 1, busy: true, style: start === null ? 'chopped' : 'sung' });
  tellVoice('Cutting it up.'); showVoice(); await new Promise((r) => setTimeout(r, 40));
  if (keep) store('readwrite', (s) => s.put({ pcm: part.buffer.slice(0), sr, start: vox.start }, '_vox')).catch(() => {});
  try { await shapeVoice(); vox.note = vox.chops.length ? `${vox.chops.length} chops. Tap them.` : 'No clear words in that one. Try again, a little louder.'; } catch { vox.note = 'Something went wrong cutting that one. Try again.'; }
  vox.busy = false; vox.big = false; showVoice(); if (vox.chops.length) intoView();
}
async function shapeVoice() { // everything after the recording; run again when the tuning or the size changes
  const [deck, why, bend = 0] = deckKey();
  if (!vox.cleaned) { vox.cleaned = await new Promise((r) => r(clean(vox.raw, vox.sr))); vox.f = pitch(vox.cleaned, vox.sr); vox.sung = V.sungKey(vox.f); vox.found = V.starts(vox.cleaned, vox.sr, vox.f); }
  vox.tone ||= vox.sung.sung ? 'tuned' : 'natural'; vox.key = deck || vox.sung.key || [0, 1]; vox.from = deck ? why : 'your own singing';
  const need = vox.tone === 'natural' ? '' : vox.tone + vox.key; if (need && vox.tunedFor !== need) { vox.tuned = (await job({ raw: vox.raw, cleaned: vox.cleaned, sr: vox.sr, scale: V.scaleOf(vox.key), mode: vox.tone })).tuned; vox.tunedFor = need; }
  const x = vox.tone === 'natural' ? vox.cleaned : vox.tuned; vox.chops = V.cut(vox.cleaned, vox.sr, vox.f, vox.size, vox.found); vox.bend = vox.tone === 'natural' || Math.abs(bend) < 0.03 ? 0 : bend; vox.slices = vox.chops.map((c) => V.bend(V.slice(x, vox.sr, c), vox.bend));
  vox.buffers = vox.slices.map((y) => { const b = ac.createBuffer(1, y.length, vox.sr); b.copyToChannel(y, 0); return b; });
  vox.chops.forEach((c, i) => { const y = vox.slices[i]; let d = ''; for (let k = 0; k < 16; k++) { let t = 0; const n = Math.floor(y.length / 16); for (let j = k * n; j < (k + 1) * n; j += 4) t = Math.max(t, Math.abs(y[j])); const v = Math.max(1, t * 13); d += `M${k * 3 + 1.5} ${(12 - v).toFixed(1)}v${(2 * v).toFixed(1)}`; } c.shape = d; });
  arrangeVoice();
}
function arrangeVoice() { vox.bars = vox.style === 'taps' && vox.taps ? vox.taps : vox.style === 'sung' ? V.asSung(vox.chops, bpm(), vox.start) : V.groove(vox.chops, vox.style === 'taps' ? (vox.style = 'chopped') : vox.style, vox.seed); }
async function recallVoice() { await micHere(); if (!vox.raw && !vox.busy) try { const k = await store('readonly', (s) => s.get('_vox')); if (k && !vox.raw && !mouth) { await useVoice(new Float32Array(k.pcm), k.sr, k.start, false); if (vox.chops.length) { vox.note = 'Your last recording. Tap the chops, or record again.'; showVoice(); } } } catch { /* none kept */ } }

/* playing the chops: pads, the pattern on repeat, and writing taps down */
function hit(i, at = ac.currentTime, rate = 1) {
  const buffer = vox.buffers[i % vox.buffers.length]; if (!buffer) return; if (ringing) { ringing.g.gain.setTargetAtTime(0, at, 0.004); try { ringing.s.stop(at + 0.04); } catch { /* ended */ } }
  const s = new AudioBufferSourceNode(ac, { buffer, playbackRate: rate }), g = new GainNode(ac, { gain: 0.8 }); s.connect(g).connect(fxIn || ac.destination); s.start(at); ringing = { s, g };
  setTimeout(() => { const b = document.querySelector(`[data-pad="${i}"]`); if (!b) return; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); }, Math.max(0, (at - ac.currentTime) * 1000));
}
const clock = () => (playing() && grid ? grid : (own ??= { at: ac.currentTime + 0.12, bar: 0, cps: bpm() / 240 })); // the deck's own beat when it plays
const barAt = (c, t) => c.bar + (t - c.at) * c.cps, timeAt = (c, b) => c.at + (b - c.bar) / c.cps;
function startLoop() {
  if (loop) return; if (!playing()) own = null; loop = { next: Math.ceil(barAt(clock(), ac.currentTime + 0.03) * 16 - 1e-6), id: 0 };
  const run = () => { const c = clock(), upto = barAt(c, ac.currentTime + 0.13) * 16; if (Math.abs(upto - loop.next) > 20) loop.next = Math.ceil(barAt(c, ac.currentTime + 0.03) * 16); while (loop.next <= upto) { const k = loop.next++, step = ((k % 16) + 16) % 16, bar = Math.floor(k / 16), i = vox.bars[((bar % vox.bars.length) + vox.bars.length) % vox.bars.length]?.[step]; if (i !== null && i !== undefined) hit(i, Math.max(ac.currentTime, timeAt(c, k / 16)), wantRate(((bar % 4) + 4) % 4, step)); } };
  loop.id = setInterval(run, 25); run(); if ($('voxhear')) $('voxhear').textContent = 'Stop';
}
function stopLoop() { if (tap) { tap.click.disconnect(); tap = null; if ($('voxtap')) $('voxtap').textContent = 'Write my taps'; } if (!loop) return; clearInterval(loop.id); loop = null; own = null; if (ringing) { ringing.g.gain.setTargetAtTime(0, ac.currentTime, 0.01); ringing = null; } if ($('voxhear')) $('voxhear').textContent = 'Hear the pattern'; }
async function writeTaps() { // two bars, to the deck if it is playing or to a click if not
  if (tap) { stopLoop(); return tellVoice('Stopped. Your pattern is unchanged.'); }
  stopLoop(); own = null; await unlock(); const deck = playing(), c = clock(), from = deck ? Math.ceil(barAt(c, ac.currentTime) + 0.5) : 1, click = new GainNode(ac, { gain: 1 }), me = (tap = { from, hits: [], click, c }); click.connect(ac.destination); $('voxtap').textContent = 'Stop';
  if (!deck) for (let k = 0; k < 12; k++) { const at = timeAt(c, k / 4), o = new OscillatorNode(ac, { frequency: k % 4 ? 900 : 1350 }), g = new GainNode(ac, { gain: 0 }); g.gain.setValueAtTime(0.14, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.05); o.connect(g).connect(click); o.start(at); o.stop(at + 0.06); }
  const late = ac.outputLatency || ac.baseLatency || 0.02;
  (function count() {
    if (tap !== me) return; const b = barAt(clock(), ac.currentTime - late) - from; if (b >= 2.02) return tapped();
    tellVoice(b < 0 ? `Tap in ${Math.max(1, Math.ceil(-b * 4))}` : `Tap your beat. Bar ${b < 1 ? 1 : 2} of 2`); requestAnimationFrame(count);
  })();
}
function tapped() {
  const hits = tap.hits; stopLoop(); if (!hits.length) return tellVoice('No taps that time. Tap the numbered pads after the count.');
  const flat = Array(32).fill(null); for (const [s, i] of hits) { let k = Math.max(0, s); if (k > 31) continue; if (flat[k] !== null && k < 31 && flat[k + 1] === null) k++; flat[k] = i; }
  vox.taps = [flat.slice(0, 16), flat.slice(16)]; vox.style = 'taps'; arrangeVoice(); vox.note = 'That is your beat, on the grid. Add it, or tap a new one.'; showVoice(); intoView(); startLoop();
}
$('panel').addEventListener('pointerdown', (e) => { // on the way down, not on release, so it feels like a pad
  const b = e.target.closest('[data-pad]'); if (!b) return; if (ac.state !== 'running') unlock(); const i = +b.dataset.pad; if (loop && !tap) stopLoop(); hit(i);
  if (tap) { const late = (ac.outputLatency || ac.baseLatency || 0.02) + 0.015, s = Math.round((barAt(clock(), ac.currentTime - late) - tap.from) * 16); if (s >= -1) tap.hits.push([s, i]); }
});
async function keepVoice() { const sig = voxSig(); if (vox.saved?.sig !== sig) { const name = nextSound(); await addSound(name, vox.slices.map((y) => wav(y, vox.sr))); vox.saved = { sig, name }; } return vox.saved.name; }
const voxFail = () => say('Your voice could not be added. Try recording again.', 'bad');
const newVoiceTrack = () => `setcpm(${bpm()}/4)\n\nKICK: s("bd*4")\n` + voxLine({ name: 'VOICE', orbit: 5, group: 1 });
const reshape = async () => { const on = !!loop; stopLoop(); vox.busy = true; tellVoice('One moment.'); showVoice(); await new Promise((r) => setTimeout(r, 30)); try { await shapeVoice(); vox.note = `${vox.chops.length} chops. Tap them.`; } catch { vox.note = 'That did not work. Try recording again.'; } vox.busy = false; const top = $('panel').scrollTop; showVoice(); $('panel').scrollTop = top; if (on) startLoop(); };
const redraw = () => { arrangeVoice(); const top = $('panel').scrollTop; showVoice(); $('panel').scrollTop = top; };
const mic = {
  record: recordVoice,
  count(b) { vox.count = !!b.dataset.v; local.set('vox-count', vox.count); showVoice(); },
  async hear() { if (loop) return stopLoop(); await unlock(); startLoop(); },
  tap: writeTaps,
  style(b) { vox.style = b.dataset.v; redraw(); },
  shuffle() { vox.seed++; redraw(); },
  size(b) { vox.size = b.dataset.v; local.set('vox-size', vox.size); vox.taps = null; if (vox.style === 'taps') vox.style = 'chopped'; return reshape(); },
  tone(b) { vox.tone = b.dataset.v; return reshape(); },
  async add() { stopLoop(); const name = voxName(); try { await keepVoice(); } catch { return voxFail(); } appendTrack(voxLine()); shut(true); if (wide.matches) panel(); if (playing()) goSoon(); say(`Added as \`${name}\`. Each number is one chop.${playing() ? '' : ' Press Play.'}`, 'good'); },
  async fresh() { stopLoop(); try { await keepVoice(); } catch { return voxFail(); } const next = newVoiceTrack(); halt(); setCode(next, 'new'); state.set = 'Voice'; guidance(false); title(); saveDraft(); state.tab = ''; panel(); go(); },
  async save(b) { try { await keepVoice(); } catch { return voxFail(); } keepSet({ id: 'set-' + Date.now().toString(36), kind: 'set', name: `Voice, ${new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`, code: newVoiceTrack(), at: Date.now() }); b.textContent = 'Saved'; say('Saved under Sets, My sets.', 'good'); },
  async copy() {
    const file = new File([wav(vox.raw, vox.sr)], 'my-voice.wav', { type: 'audio/wav' });
    try { if (touch && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] }); } catch (err) { if (err?.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
  forget(b) { if (b.textContent !== 'Sure?') { b.textContent = 'Sure?'; setTimeout(() => { if (b.isConnected) b.textContent = 'Delete it'; }, 3000); return; } stopLoop(); store('readwrite', (s) => s.delete('_vox')).catch(() => {}); Object.assign(vox, { raw: null, cleaned: null, tuned: null, chops: [], slices: [], buffers: [], taps: null, saved: null, note: 'Deleted. Tracks you already added keep their chops.' }); showVoice(); },
};
function leaveVoice() { if (mouth) { closeMouth(); vox.big = false; vox.note = 'Stopped before the end, so nothing was kept.'; } stopLoop(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) leaveVoice(); });

/* ---------- saving: this device first, then the account ---------- */
let mineCol = null, account = false; const queue = new Map(); let sending = false;
const sorted = (l) => l.sort((a, b) => b.at - a.at);
async function send() { if (sending || !mineCol) return; sending = true; while (queue.size) { const [id, body] = queue.entries().next().value; queue.delete(id); try { await (body ? mineCol.doc(id).set(body) : mineCol.doc(id).delete()); } catch (err) { if (err?.code === 'unavailable') { if (!queue.has(id)) queue.set(id, body); setTimeout(send, 5000); break; } state.synced = false; } } sending = false; }
const push = (id, body) => { queue.set(id, body); send(); };
const pushDraft = later((d) => push('draft', d), 4000);
function saveDraft() { const d = { kind: 'draft', v: 3, code: code(), step: state.step, set: state.set, at: Date.now() }; local.set('draft', d); if (account) pushDraft(d); }
function saveProgress() { const p = { kind: 'progress', done: state.done, step: state.step, at: Date.now() }; local.set('progress', p); tellOrbit('progress'); if (account) push('progress', p); }
function keepSet(s) { state.sets = sorted([s, ...state.sets]); local.set('sets', state.sets); if (account) push(s.id, s); if (state.tab === 'sets') panel(); }
function removeSet(id) { state.sets = state.sets.filter((s) => s.id !== id); local.set('sets', state.sets); if (account) push(id, null); panel(); }
async function connect() {
  const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]).catch(() => []); const id = await user?.id?.();
  if (!db || !id) { state.synced = false; if (state.tab === 'sets') panel(); return; }
  mineCol = db.collection('data/users/' + id); let first = true;
  mineCol.onSnapshot((snap) => {
    if (snap.metadata.fromCache) return;
    const docs = snap.docs.map((d) => climb({ ...d.data(), id: d.id })), sets = docs.filter((d) => d.kind === 'set'), p = docs.find((d) => d.kind === 'progress'), draft = docs.find((d) => d.kind === 'draft');
    if (first) { // sets made here before the account answered are added to it, not lost
      for (const s of state.sets) if (!sets.some((x) => x.id === s.id)) { sets.push(s); push(s.id, s); }
      if (p) { const all = [...new Set([...state.done, ...(p.done || [])])]; if (all.length > (p.done || []).length) setTimeout(saveProgress); state.done = all; }
      const mine = local.get('draft', null);
      if (fresh && draft?.code && !(draft.v >= 3)) { if (!STEPS.some((x) => x.start === draft.code)) shelve(draft.code, 'song'); setTimeout(saveDraft); } // the song opens once; whatever was there before is kept under Sets
      else if (draft?.code && draft.at > (mine?.at || 0) + 2000 && !state.touched && !playing()) { state.step = Math.min(draft.step ?? 0, STEPS.length - 1); state.set = draft.set || ''; mirror.setCode(draft.code); title(); state.loaded = draft.code; state.touched = false; say('Picked up where you left off on your other device.'); if (state.tab === 'sets') panel(); }
      if (state.tab === 'learn') panel();
    }
    first = false; account = true; state.synced = true; state.sets = sorted(sets.filter((s) => queue.get(s.id) !== null)); local.set('sets', state.sets); if (state.tab === 'sets' && document.activeElement?.id !== 'setname') panel();
  }, () => { account = false; state.synced = false; if (state.tab === 'sets') panel(); });
}

/* ---------- updates: a tab left open, or the Home Screen app, can be running an older version ---------- */
const BUILD = root.dataset.build;
async function newer() {
  if (document.hidden || playing() || demo !== null || !BUILD) return;
  try { const v = (await (await realFetch('version.txt', { cache: 'no-store' })).text()).trim(); if (!/^[\w.-]{4,30}$/.test(v) || v === BUILD || playing()) return; say('There is a newer version of the deck.'); clearTimeout(fade); $('msg').insertAdjacentHTML('beforeend', '<button type="button" id="reload">Refresh</button>'); } catch { /* offline */ }
}
document.addEventListener('visibilitychange', newer); setInterval(newer, 300000);

/* ---------- start ---------- */
// The first version of the song had a flat vocal. Copies saved then get the climb into the drop; anything else in them is left alone.
const climb = (d) => { if (d?.set === SETS[0].name) d.code = d.code?.replace('.chop(8)\n  .gain(0.45)\n', SETS[0].code.match(/\.chop\(8\)\n.*\n/)[0]); return d; };
let fresh = false; // true the first time this device opens the app with the song in it
async function boot(kept = {}) {
  const p = local.get('progress', {}); let d = climb(kept.code ? kept : local.get('draft', null));
  if (!kept.code && !(d?.v >= 3)) { fresh = true; if (d?.code && !STEPS.some((x) => x.start === d.code)) shelve(d.code, 'song'); d = { kind: 'draft', v: 3, code: SETS[0].code, step: d?.step, set: SETS[0].name, at: 1 }; local.set('draft', d); }
  state.set = d.set || ''; state.tab = ('tips' in kept && kept.tab) || ''; state.view = kept.view || 'songs'; state.tips = !!kept.tips; // always opens on the code; only a refresh mid-session brings a panel back
  state.done = p.done || []; state.step = Math.min(kept.step ?? d?.step ?? p.step ?? 0, STEPS.length - 1); state.sets = local.get('sets', []);
  if (!wide.matches) shut(); // phones open on the code
  build(d.code); state.loaded = state.set ? SETS.find((x) => x.name === state.set)?.code ?? '' : STEPS[state.step].start; state.touched = false;
  $('bpm').innerHTML = bpm() + '<small>bpm</small>'; tracks(); panel(); counter(0, false); if (state.tab === 'sing') recall(); if (state.tab === 'guitar') micHere(); if (state.tab === 'voice') recallVoice();
  self.deck = { mirror, ac, state, query, check, STEPS, SETS, out: () => limit, openStep, playing, code, setCode, go, halt, unlock,
    get sound() { return ready; },
    openTab(id) { state.tab = id; if (id === 'sets') state.view = 'songs'; panel(true); if (id === 'voice') recallVoice(); if (id === 'guitar') micHere(); },
    enter() { ORBIT_OPEN.go(); this.draw(); },
    draw() { fit(); mirror.editor.requestMeasure(); try { mirror.editor.measure(); } catch { /* the next frame does it */ } }, // draw now, without waiting for the browser's next frame
    leave() { halt(); hush(); hushAlone(); stopGuitar(); leaveVoice(); M.drop(); $('msg').className = ''; document.activeElement?.blur?.(); return ac.suspend().catch(() => {}); } };
  tellOrbit('ready');
  await mirror.prebaked; await webaudio.initAudio({ maxPolyphony: touch ? 56 : 128 }); master(); ready = true; button(); if (!local.get('met', false)) { local.set('met', true); say(touch ? 'Press Play. Tap a number, note or sound in the code to change it.' : 'Press Play, or Ctrl Enter. Click a number, note or sound to nudge it.'); } else if (touch) $('msg').className = ''; else say('Ready.');
  warmSlowly([...(state.set === SETS[0].name ? SONG : []), 'bd', 'hh', 'cp', 'gm_synth_bass_2', 'gm_pad_halo', 'breaks165', 'vox']).then(() => warmSlowly(Object.keys(files).filter((n) => !songParts.has(n)))); // Orbit songs load when opened
  restoreSounds().then(() => state.tab === 'sounds' && panel()); connect();
  tellOrbit('sound');
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ code: mirror?.code, step: state.step, set: state.set, tab: state.tab, view: state.view, tips: state.tips }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
