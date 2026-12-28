// Voice to code: finds where the words and notes start in a recording, cuts it into chops, and writes patterns that play them. Plain maths, no sound in here.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const midi = (f) => 69 + 12 * Math.log2(f / 440);
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

/* ---- keys: the seven notes a voice is tuned to ---- */
export const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'], NAMES_MIN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const keyName = ([root, minor]) => (minor ? NAMES_MIN : NAMES)[root] + (minor ? ' minor' : ' major');
export const scaleOf = ([root, minor]) => (minor ? MINOR : MAJOR).map((n) => (n + root) % 12);
// Keys of the songs in this app, measured from their own keys and bass. Songs that did not fit one key clearly are left out.
export const SONG_KEYS = { bus: [0, 1], bounce: [8, 0], bucharest: [9, 1], ceiling: [11, 1], dark: [9, 1], duet: [8, 1], final: [10, 0], glass: [5, 1], glitter: [0, 0], hands: [1, 0], laser: [7, 1], neon: [8, 0], night: [7, 1], ontop: [1, 1], photos: [9, 1], stoop: [9, 1], sweat: [9, 0], terrace: [8, 1], tonic: [1, 1], velvet: [5, 1] };
/** The key that fits a set of notes best. weights: how much of each of the 12 notes there is; low: the note the bass leans on, if known. */
export function bestKey(weights, low = -1) {
  const total = weights.reduce((a, b) => a + b, 0); if (!total) return null; let best = null;
  for (const minor of [1, 0]) for (let root = 0; root < 12; root++) { const s = scaleOf([root, minor]).reduce((n, k) => n + weights[k], 0) / total + 0.12 * (weights[root] / total) + 0.06 * (weights[(root + 7) % 12] / total) + (root === low ? 0.05 : 0); if (!best || s > best.s + 1e-9) best = { s, key: [root, minor] }; }
  return best.key;
}
/** The key someone sang in, from the pitch track, and whether it was singing at all: sung notes hold still, speech slides. */
export function sungKey(f) {
  const w = new Array(12).fill(0); let still = 0, all = 0;
  for (let i = 18; i < f.length - 18; i++) { if (!f[i]) continue; all++; const m = midi(f[i]); let held = true; for (let j = -18; j <= 18 && held; j += 3) held = !!f[i + j] && Math.abs(midi(f[i + j]) - m) < 0.6; if (held) { still++; w[((Math.round(m) % 12) + 12) % 12]++; } }
  return { key: bestKey(w), sung: all > 40 && still / all > 0.1, still: all ? still / all : 0 };
}

/* ---- cutting ---- */
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]; } } } }
/** Loudness and change, every 5 ms. */
export function outline(x, sr) {
  const hop = 0.005 * sr, N = sr > 30000 ? 1024 : 512, n = Math.floor((x.length - N) / hop), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const edges = Array.from({ length: 26 }, (_, i) => Math.round(((120 * Math.pow(8000 / 120, i / 25)) / sr) * N)), bands = [], loud = new Float32Array(Math.max(0, n)), re = new Float32Array(N), im = new Float32Array(N);
  for (let i = 0; i < n; i++) {
    const s = Math.round(i * hop); let e = 0; for (let j = 0; j < N; j++) { re[j] = x[s + j] * win[j]; im[j] = 0; e += re[j] * re[j]; } loud[i] = Math.sqrt(e / N); fft(re, im);
    const b = new Float32Array(25); for (let k = 0; k < 25; k++) { let v = 0; const z = Math.min(N / 2, Math.max(edges[k] + 1, edges[k + 1])); for (let j = edges[k]; j < z; j++) v += re[j] * re[j] + im[j] * im[j]; b[k] = Math.log10(1e-7 + v / (N * N) / (z - edges[k])); } bands.push(b);
  }
  const flux = new Float32Array(Math.max(0, n)); for (let i = 4; i < n; i++) { let s = 0; for (let k = 0; k < 25; k++) s += Math.max(0, bands[i][k] - bands[i - 4][k]); flux[i] = s / 25; }
  return { loud, flux, n, hop, at: (i) => Math.round(i * hop + N / 2) };
}
/** Every place a new sound starts, each with a strength. f is the pitch track (every 5 ms, 0 when there is no note). */
export function starts(x, sr, f, o = outline(x, sr)) {
  const { loud, flux, n } = o, top = [...loud].sort((a, b) => a - b)[Math.floor(n * 0.95)] || 1e-6, gate = top * 0.07, note = (a, b) => median(Array.from(f.subarray(Math.max(0, a), Math.max(0, b))).filter(Boolean).map(midi)), out = [];
  const half = Math.round(o.at(0) / o.hop); // the outline looks half a window ahead of the pitch track
  for (let i = 5; i < n - 6; i++) {
    let peak = true; for (let j = -5; j <= 5 && peak; j++) if (flux[i + j] > flux[i] || (j < 0 && flux[i + j] === flux[i])) peak = false; if (!peak || flux[i] < 0.12) continue;
    const after = Math.max(...loud.subarray(i, Math.min(n, i + 14))), before = Math.min(...loud.subarray(Math.max(0, i - 14), i + 1)); if (after < gate) continue;
    const jump = clamp(Math.log2((after + 1e-6) / (before + top * 0.01)), 0, 5) / 5;
    let s = i; for (let j = 1; j <= 12 && i - j >= 0; j++) { if (loud[i - j] < loud[s] * 0.98) s = i - j; else if (loud[i - j] > loud[s] * 1.5) break; } // back to the quiet spot just before it
    out.push({ i: s, v: flux[i] * 1.2 + jump });
  }
  for (let i = 24; i < Math.min(f.length, n) - 24; i++) { // a new note sung without a break
    if (!f[i - 20] || !f[i] || !f[i + 20]) continue; const step = Math.abs(note(i + 5, i + 24) - note(i - 24, i - 5)); if (step < 0.8) continue;
    let top2 = true; for (let j = -8; j <= 8 && top2; j++) if (Math.abs(note(i + j + 5, i + j + 24) - note(i + j - 24, i + j - 5)) > step + 1e-6) top2 = false; if (top2) out.push({ i: Math.max(0, i - half), v: 0.45 + Math.min(0.35, step * 0.06) });
  }
  out.sort((a, b) => b.v - a.v); const kept = []; for (const p of out) if (!kept.some((q) => Math.abs(q.i - p.i) < 16)) kept.push(p);
  return { marks: kept.sort((a, b) => a.i - b.i), gate, top, outline: o };
}
export const SIZES = { long: { each: 1.6, gap: 0.45, most: 8 }, medium: { each: 0.55, gap: 0.2, most: 12 }, short: { each: 0.25, gap: 0.09, most: 16 } }; // each: roughly how many seconds of sound one chop covers
/** The chops themselves. Long is about a phrase, medium about a word, short about a syllable. */
export function cut(x, sr, f, size = 'medium', found = starts(x, sr, f)) {
  const { marks, gate, outline: o } = found, { each, gap, most } = SIZES[size], wide = gap / 0.005, picked = []; let heard = 0; for (const v of o.loud) if (v > gate) heard += 0.005;
  const want = clamp(Math.round(heard / each), size === 'long' ? 2 : 4, most);
  const quietBefore = (i) => { let q = 0; while (q < 60 && i - q > 0 && o.loud[i - q] < gate * 1.6) q++; return q / 60; };
  const list = marks.map((m, k) => ({ ...m, v: m.v + quietBefore(m.i) + (k === 0 ? 99 : 0) }));
  while (picked.length < want) { // the clearest start each time, leaning towards the ones that break up a long stretch
    let best = null; for (const m of list) { let near = Infinity; for (const p of picked) near = Math.min(near, Math.abs(p.i - m.i)); if (near < wide) continue; const s = m.v + 0.35 * Math.min(3, Math.log2(near / wide)); if (!best || s > best.s) best = { m, s }; }
    if (!best) break; picked.push(best.m);
  }
  picked.sort((a, b) => a.i - b.i);
  const out = [];
  picked.forEach((m, k) => {
    let e = picked[k + 1]?.i ?? o.n - 1, i = m.i; while (e > i + 8 && o.loud[e] < gate) e--; e = Math.min(e + 6, picked[k + 1]?.i ?? o.n - 1);
    const a = Math.max(0, o.at(i) - Math.round(0.012 * sr)), b = Math.min(x.length, k < picked.length - 1 && e === picked[k + 1].i ? Math.max(0, o.at(e) - Math.round(0.012 * sr)) : o.at(e)); if ((b - a) / sr < 0.06) return;
    let sum = 0; for (let j = a; j < b; j++) sum += x[j] * x[j]; const rms = Math.sqrt(sum / (b - a)), fr = Array.from(f.subarray(Math.floor(a / sr / 0.005), Math.ceil(b / sr / 0.005))), sung = fr.filter(Boolean); if (rms < gate * 0.5) return;
    out.push({ a, b, t: a / sr, len: (b - a) / sr, rms, voiced: fr.length ? sung.length / fr.length : 0, note: sung.length > 6 ? median(sung.map(midi)) : 0 });
  });
  return out;
}
/** One chop as its own sound: soft edges so it never clicks, all at a similar level. */
export function slice(x, sr, c) {
  const y = x.slice(c.a, c.b), n = y.length, i0 = Math.round(0.003 * sr), o0 = Math.min(n >> 1, Math.round(0.018 * sr)); let top = 1e-6; for (const v of y) top = Math.max(top, Math.abs(v)); const g = clamp(0.8 / top, 0, 4);
  for (let i = 0; i < n; i++) y[i] *= g * Math.min(1, i / i0) * Math.min(1, (n - 1 - i) / o0); return y;
}

/** The last fraction of a semitone, for a song played at an in-between speed: play the chop that much faster or slower. */
export function bend(y, semis) {
  if (!semis) return y; const r = 2 ** (semis / 12), n = Math.floor((y.length - 1) / r), out = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * r, k = Math.floor(p); out[i] = y[k] + (y[k + 1] - y[k]) * (p - k); } return out;
}

/* ---- patterns: a list of bars, sixteen steps each, null or a chop number ---- */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const GROOVES = {
  chopped: ['A..A..B.A..A..B.', 'A..A....B..B..C.', '..A..A..B..A.B.C', 'A...B..A..B.C...', 'A..B..A...B.A.C.', 'A.A...B...C.A...', '..A.B...A..A..C.'],
  choppier: ['A.AA..B.A.AA.B.C', 'AAA.B.A.AAA.B.CC', 'A.A.BBB.A.A.C.CC', 'AA.AA.B.AA.A.BBC', 'A.AAA.B.C.AA.B.B'],
};
const ENDS = { chopped: ['A..A..B.B.B.C...', 'A..A..B.....C.C.', 'A...B...C...D...'], choppier: ['AAAABBBBA.A.CCCC', 'A.A.A.A.BBBBCCCC', 'AAA.AAA.B.B.CCC.'] };
/** Which chops deserve to be heard most: clear, sung, not too short. */
export const rank = (chops) => chops.map((c, i) => [i, c.voiced + Math.min(1, c.len / 0.3) + c.rms * 2]).sort((a, b) => b[1] - a[1]).map(([i]) => i);
export function groove(chops, kind, seed = 1) {
  const roll = dice(seed * 7919 + 13), pick = (l) => l[Math.floor(roll() * l.length)], best = rank(chops), pool = best.slice(0, Math.max(4, Math.ceil(best.length * 0.75)));
  const cast = []; for (let k = 0; k < 4; k++) { const left = pool.filter((i) => !cast.includes(i)); cast.push(left.length ? left[Math.floor(roll() * Math.min(left.length, 3))] : cast[k % Math.max(1, cast.length)] ?? 0); }
  const line = (s, swap) => [...s].map((c) => (c === '.' ? null : cast[('ABCD'.indexOf(c) + (swap && c !== 'A' ? 1 : 0)) % 4])), one = pick(GROOVES[kind]); let two = pick(GROOVES[kind]); if (two === one) two = GROOVES[kind][(GROOVES[kind].indexOf(one) + 1) % GROOVES[kind].length];
  return [line(one), line(two), line(one, true), line(pick(ENDS[kind]))];
}
/** The recording back in its own order and timing, pulled onto the grid. start = when bar 1 begins in the recording, in seconds. */
export function asSung(chops, bpm, start) {
  const step = 15 / bpm, first = start ?? chops[0]?.t ?? 0, at = new Map();
  chops.forEach((c, i) => { let s = Math.max(0, Math.round((c.t + 0.012 - first) / step)); while (at.has(s)) s++; at.set(s, i); });
  const last = Math.max(0, ...at.keys()), bars = [1, 2, 4, 8].find((n) => n * 16 > last) || 8; return Array.from({ length: bars }, (_, b) => Array.from({ length: 16 }, (_, s) => at.get(b * 16 + s) ?? null));
}
const halve = (s) => { while (s.length > 1 && s.length % 2 === 0 && s.every((v, i) => i % 2 === 0 || v === null)) s = s.filter((_, i) => i % 2 === 0); return s; };
const bar = (s) => { const h = halve(s); return h.length === 1 ? (h[0] === null ? '~' : String(h[0])) : `[${h.map((v) => (v === null ? '~' : v)).join(' ')}]`; };
/** The track. Each number is one chop, so changing a number changes the word. */
export function write(bars, { name = 'VOICE', sound = 'voice', orbit = 5, group = 1, jump = false } = {}) {
  let list = bars.map(bar); for (const n of [1, 2, 4]) if (list.length > n && list.every((b, i) => b === list[i % n])) { list = list.slice(0, n); break; }
  const body = list.length > 1 ? `\`<\n  ${list.join('\n  ')}\n>\`` : `"${list[0].replace(/^\[(.*)\]$/, '$1')}"`;
  return `${name}: n(${body})\n  .s("${sound}").cut(${group})${jump ? '\n  .speed("<1 1 1 [1 2]>")' : ''}\n  .gain(0.8).room(0.3).orbit(${orbit})\n`;
}
