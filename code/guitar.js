// Guitar to code, part 2: turns what the model heard into notes, chords, rhythm and one line of Strudel. Plain maths, no sound in here.
const HOP = 256 / 22050, LOW = 38, HIGH = 88; // drop D up to the 24th fret
const at = (p, f, m) => p[f * 88 + m - 21];
const SHARP = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'], FLAT = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
export const BARS = 8;

/** Every note that starts: when, which, for how long. pre = seconds of sound kept before bar 1. */
export function findNotes({ on, hold, frames }, pre = 0) {
  const out = [];
  for (let m = LOW; m <= HIGH; m++) {
    let last = null;
    for (let f = 1; f < frames - 1; f++) {
      const v = at(on, f, m); if (v < 0.45 || v < at(on, f - 1, m) || v <= at(on, f + 1, m)) continue;
      let e = f + 1, gap = 0, sum = 0, n = 0; while (e < frames && gap < 8) { const h = at(hold, e, m); if (n < 20) { sum += h; n++; } gap = h < 0.3 ? gap + 1 : 0; e++; } e -= gap;
      if (e - f < 4 || (last && f - last.f < 5)) continue;
      let was = 0; for (let i = Math.max(0, f - 6); i < f - 2; i++) was += at(hold, i, m) / 4; // was it ringing already
      if (last && last.e > f) last.e = f;
      out.push((last = { f, e, t: f * HOP - pre, midi: m, v, body: sum / n, was: f > 6 ? was : 0 }));
    }
  }
  out.sort((a, b) => a.t - b.t || a.midi - b.midi);
  const kept = out.filter((n) => !out.some((b) => b !== n && Math.abs(b.t - n.t) < 0.06 && [12, 19, 24, 28, 31].includes(n.midi - b.midi) && n.body < b.body * 0.8 && n.body < 0.5)); // overtones of a lower string, not notes
  return kept.map((n) => ({ ...n, end: n.e * HOP - pre }));
}
/** Notes that start together: one pluck or one strum. */
export function plucks(notes) {
  const out = []; for (const n of notes) { const g = out.at(-1); if (g && n.t - g.t < 0.07) g.notes.push(n); else out.push({ t: n.t, notes: [n] }); }
  for (const g of out) { g.v = Math.max(...g.notes.map((n) => n.v)); g.t = g.notes.reduce((s, n) => s + n.t * n.v, 0) / g.notes.reduce((s, n) => s + n.v, 0); }
  return out;
}
/** Seconds the playing sits behind the grid: speaker, microphone and hands together. */
export function lateness(hits, bpm) {
  const beat = 60 / bpm, wave = (x, len) => Math.cos((2 * Math.PI * x) / len); let best = 0, top = -Infinity;
  for (let d = -0.12; d <= 0.22; d += 0.004) {
    let s = 0; for (const h of hits) s += h.v * (0.6 * wave(h.t - d, beat / 2) + 0.6 * wave(h.t - d, beat / 4) + 0.35 * wave(h.t - d, beat));
    s = s / Math.max(1, hits.length) - ((d - 0.03) / 0.16) ** 2 * 0.8; if (s > top) { top = s; best = d; }
  }
  return best;
}
/* ---- chords ---- */
const KINDS = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['5', [0, 7]], ['7', [0, 4, 7, 10]], ['m7', [0, 3, 7, 10]], ['maj7', [0, 4, 7, 11]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]], ['dim', [0, 3, 6]]];
const COST = { '': 0, m: 0, 5: 0.06, 7: 0.035, m7: 0.035, maj7: 0.035, sus2: 0.05, sus4: 0.05, dim: 0.07 };
function chroma(p, notes, a, b, pre) { // how much of each of the 12 notes sounds between two moments
  const c = new Float64Array(12), low = new Float64Array(12), f0 = Math.max(0, Math.round((a + pre) / HOP)), f1 = Math.min(p.frames, Math.round((b + pre) / HOP));
  for (const n of notes) { const s = Math.max(f0, n.f), e = Math.min(f1, n.e); if (e <= s) continue; let w = 0; for (let f = s; f < e; f++) w += at(p.hold, f, n.midi); w /= Math.max(1, f1 - f0); c[n.midi % 12] += Math.sqrt(w); if (n.midi < 57) low[n.midi % 12] = Math.max(low[n.midi % 12], w * (1 + (57 - n.midi) / 12)); }
  return { c, low };
}
function nameChord({ c, low }) {
  const tot = Math.hypot(...c); if (tot < 0.25) return null; const lowTop = Math.max(...low, 1e-9); let best = null;
  for (let r = 0; r < 12; r++) for (const [k, iv] of KINDS) {
    let dot = 0; for (const i of iv) dot += c[(r + i) % 12]; const s = dot / (tot * Math.sqrt(iv.length)) - COST[k] + 0.12 * (low[r] / lowTop) + 0.02 * (c[r] / tot);
    if (!best || s > best.s) best = { s, root: r, kind: k, iv };
  }
  return best;
}
const add = (l) => l.reduce((s, x) => ({ c: s.c.map((v, i) => v + x.c[i]), low: s.low.map((v, i) => v + x.low[i]) }));
const third = (c) => c.iv.includes(3) || c.iv.includes(4);
const alike = (a, b) => (!a && !b) || (!!a && !!b && a.root === b.root && (a.iv.includes(3) === b.iv.includes(3) || !third(a) || !third(b)));
/** One or two chords for each bar. A progression that comes round again is read from all its repeats together, so one sloppy strum does not change the name. */
export function findChords(p, notes, bpm, late, pre) {
  const beat = 60 / bpm, half = Array.from({ length: BARS * 2 }, (_, i) => chroma(p, notes, i * 2 * beat + late + 0.04, (i + 1) * 2 * beat + late - 0.03, pre));
  const bar = (list) => { // the same bar, heard once or several times
    const a = add(list.map((b) => half[b * 2])), z = add(list.map((b) => half[b * 2 + 1])), whole = nameChord(add([a, z])), x = nameChord(a), y = nameChord(z);
    return x && y && x.root !== y.root && x.s > 0.86 && y.s > 0.86 && (x.s + y.s) / 2 > (whole?.s ?? 0) + 0.04 ? [x, y] : [whole];
  };
  const once = Array.from({ length: BARS }, (_, b) => bar([b]));
  for (const n of [1, 2, 4]) if (once.every((b, i) => b.length === once[i % n].length && b.every((c, j) => alike(c, once[i % n][j])))) { const loop = Array.from({ length: n }, (_, i) => bar(once.map((_, b) => b).filter((b) => b % n === i))); return once.map((_, i) => loop[i % n]); }
  return once;
}
/* ---- key, for spelling notes the way a player would ---- */
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
export function spelling(notes) {
  const c = new Float64Array(12); for (const n of notes) c[n.midi % 12] += Math.min(1, n.end - n.t) * n.body; const mean = c.reduce((a, b) => a + b, 0) / 12; let best = [-Infinity, 0, 0];
  for (const [mode, prof] of [[0, MAJ], [1, MIN]]) for (let k = 0; k < 12; k++) { let s = 0; for (let i = 0; i < 12; i++) s += (c[(i + k) % 12] - mean) * (prof[i] - 3.5); if (s > best[0]) best = [s, k, mode]; }
  return (best[2] ? [0, 2, 3, 5, 7, 8, 10] : [1, 3, 5, 6, 8, 10]).includes(best[1]) ? FLAT : SHARP;
}
const spell = (m, names) => names[m % 12] + (Math.floor(m / 12) - 1);
const title = (c, names) => (c ? names[c.root][0].toUpperCase() + names[c.root].slice(1) + c.kind : 'rest');
function voicing(c, names) { let r = 48 + c.root; if (r > 57) r -= 12; const v = c.iv.map((i) => spell(r + i, names)); return `[${v.join(',')}]`; } // close together, root at the bottom, between a#2 and a3
/** The rhythm of the strumming as one bar of x and ~, taken from what most bars do. */
export function strum(hits, bpm, late, per = 16) {
  const len = 240 / bpm / per, seen = Array.from({ length: per }, () => new Set()); let used = 0;
  for (const h of hits) { const s = Math.round((h.t - late) / len); if (s < 0 || s >= BARS * per || h.notes.length < 2) continue; seen[s % per].add(Math.floor(s / per)); }
  const bars = new Set(seen.flatMap((s) => [...s])).size || 1, x = seen.map((s) => s.size / bars > 0.5); used = x.filter(Boolean).length; if (!used) x[0] = true;
  return halve(x.map((v) => (v ? 'x' : '~'))).join(' ');
}
const halve = (steps) => { while (steps.length > 1 && steps.length % 2 === 0 && steps.every((s, i) => i % 2 === 0 || s === '~')) steps = steps.filter((_, i) => i % 2 === 0); return steps; };
const shortest = (bars) => { for (const n of [1, 2, 4]) if (bars.every((b, i) => b === bars[i % n])) return bars.slice(0, n); return bars; };

/** Single notes and picked patterns: one line of steps for each bar. */
export function findRiff(notes, bpm, late, names) {
  const loud = notes.filter((n) => { const mates = notes.filter((b) => Math.abs(b.t - n.t) < 0.07), top = Math.max(...mates.map((b) => b.v)), body = Math.max(...mates.map((b) => b.body)); return !((n.was > 0.3 && n.v < top - 0.05 && mates.length > 1) || (n.was > 0.45 && n.v < 0.7) || (n.body < body * 0.55 && n.v < top) || (mates.some((b) => [12, 19, 24, 28].includes(n.midi - b.midi) && n.body < b.body * 0.85))); });
  const hits = plucks(loud), beat = 60 / bpm, off = (per) => { const len = (4 * beat) / per; return Math.sqrt(hits.reduce((s, h) => { const x = (h.t - late) / len; return s + ((x - Math.round(x)) * len) ** 2; }, 0) / Math.max(1, hits.length)); };
  const per = off(12) < off(16) * 0.6 && off(12) < off(8) * 0.6 ? 12 : off(8) < 0.028 + beat * 0.02 ? 8 : 16, len = (4 * beat) / per, total = BARS * per, steps = Array(total).fill(null);
  for (const h of hits) { const s = Math.round((h.t - late) / len); if (s < 0 || s >= total) continue; const g = (steps[s] ??= { m: new Set(), end: 0, t: s * len + late }); for (const n of h.notes) { g.m.add(n.midi); g.end = Math.max(g.end, n.end); } }
  for (const n of [1, 2, 4]) { // a riff played round and round: keep what most of the rounds agree on
    const at = (b, s) => steps[b * per + s], fits = (a, b) => { let both = 0, any = 0; for (let s = 0; s < per; s++) { const x = at(a, s), y = at(b, s); if (x || y) any++; if (x && y && [...x.m].some((m) => y.m.has(m))) both++; } return any === 0 || both / any >= 0.7; };
    if (!Array.from({ length: BARS }, (_, b) => fits(b, b % n)).every(Boolean)) continue;
    const loop = Array(n * per).fill(null), rounds = BARS / n;
    for (let i = 0; i < n * per; i++) { const list = Array.from({ length: rounds }, (_, r) => steps[r * n * per + i]).filter(Boolean); if (list.length * 2 < rounds) continue; const m = new Set(list.flatMap((g) => [...g.m]).filter((x) => list.filter((g) => g.m.has(x)).length * 2 > list.length)); if (!m.size) for (const x of list[0].m) m.add(x); loop[i] = { m, len: list.map((g) => g.end - g.t).sort((x, y) => x - y)[list.length >> 1] }; }
    for (let i = 0; i < total; i++) { const g = loop[i % (n * per)]; steps[i] = g && { m: g.m, end: i * len + late + g.len }; } break;
  }
  const bars = [];
  for (let b = 0; b < BARS; b++) {
    const ev = []; let s = 0;
    while (s < per) { const g = steps[b * per + s]; let n = 1; while (s + n < per && !steps[b * per + s + n]) n++; if (!g) { ev.push(['~', n]); s += n; continue; } const ring = Math.max(1, Math.round((g.end - late) / len - (b * per + s))), hold = n - ring >= Math.max(2, per / 8) ? ring : n, m = [...g.m].sort((x, y) => x - y).map((x) => spell(x, names)); ev.push([m.length > 1 ? `[${m.join(',')}]` : m[0], hold]); if (hold < n) ev.push(['~', n - hold]); s += n; }
    let d = per; for (const [, n] of ev) { let a = d, c = n; while (c) [a, c] = [c, a % c]; d = a; }
    bars.push(ev.length === 1 ? ev[0][0] : `[${ev.map(([x, n]) => (n / d > 1 ? `${x}@${n / d}` : x)).join(' ')}]`);
  }
  return { bars, per, hits, steps };
}
/** Everything worked out once. After this, changing the way it is written costs nothing. */
export function understand(p, bpm, pre, nudge = 0) {
  const all = findNotes(p, pre), room = all.filter((n) => n.t > -0.2 && n.t < (BARS * 240) / bpm + 0.05), hits = plucks(room);
  if (hits.length < 2) return null;
  const late = lateness(hits, bpm) - nudge, names = spelling(room), deep = hits.reduce((s, h) => s + new Set(h.notes.map((n) => n.midi % 12)).size * h.v, 0) / hits.reduce((s, h) => s + h.v, 0), kind = deep > 1.95 ? 'chords' : 'notes';
  return { bpm, late, names, kind, deep, hits, chords: findChords(p, room, bpm, late, pre), rhythm: strum(hits, bpm, late), riff: findRiff(room, bpm, late, names) };
}
export const chordNames = (u) => shortest(u.chords.map((b) => b.map((c) => title(c, u.names)).join('/')));
/** The line of code. how: 'chords' or 'notes'; held: one long chord a bar instead of the strumming. */
export function write(u, { how = u.kind, held = false, name = 'GTR', orbit = 5 } = {}) {
  if (how === 'chords') {
    const bars = shortest(u.chords.map((b) => { const v = b.map((c) => (c ? voicing(c, u.names) : '~')); return v.length > 1 ? `[${v.join(' ')}]` : v[0]; })), rhythm = !held && u.rhythm !== 'x' ? `\n  .struct("${u.rhythm}")` : '';
    return `// guitar: ${chordNames(u).join('  ')}\n${name}: note("${bars.length > 1 ? `<${bars.join(' ')}>` : bars[0]}")${rhythm}\n  .s("[supersaw,gm_pad_halo]")\n  .lpf(3000).release(${held ? 0.4 : 0.2}).room(0.4)\n  .postgain(0.32).orbit(${orbit})\n`;
  }
  const bars = shortest(u.riff.bars);
  return `// guitar, note by note\n${name}: note(\`${bars.length > 1 ? `<\n  ${bars.join('\n  ')}\n>` : bars[0]}\`)\n  .s("supersaw")\n  .lpf(2500).release(0.2).room(0.3)\n  .postgain(0.4).orbit(${orbit})\n`;
}
/** The tempo of a recording made without the click: the speed whose beats and half-beats the plucks land on best. near = the speed to prefer when two fit. */
export function guessTempo(hits, near) {
  let best = near, top = -Infinity; const h = hits.slice(0, 80), w = h.reduce((s, x) => s + x.v, 0);
  for (let bpm = 60; bpm <= 180; bpm += 0.5) {
    const beat = 60 / bpm; let s = 0;
    for (const [len, weight] of [[beat, 0.8], [beat / 2, 0.7], [beat / 4, 0.3]]) { let a = 0, b = 0; for (const x of h) { const q = (2 * Math.PI * x.t) / len; a += x.v * Math.cos(q); b += x.v * Math.sin(q); } s += (weight * Math.hypot(a, b)) / w; }
    s -= 0.25 * Math.log2(bpm / near) ** 2; if (s > top) { top = s; best = bpm; }
  }
  return Math.round(best);
}
