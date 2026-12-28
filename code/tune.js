// Auto-tune for one voice, written for this app: follow the pitch, pick the nearest note of the key, then re-space the voice's own cycles (PSOLA) so it lands there and still sounds like the singer.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const midi = (f) => 69 + 12 * Math.log2(f / 440);

function highpass(x, sr, fc) { // two gentle passes take out rumble and handling noise
  const y = Float32Array.from(x), a = Math.exp((-2 * Math.PI * fc) / sr);
  for (let p = 0; p < 2; p++) { let px = 0, py = 0; for (let i = 0; i < y.length; i++) { const v = y[i]; py = a * (py + v - px); px = v; y[i] = py; } }
  return y;
}
function levels(x, sr, step = 0.01) { const h = Math.round(sr * step), out = []; for (let i = 0; i < x.length; i += h) { let s = 0; const e = Math.min(x.length, i + h); for (let j = i; j < e; j++) s += x[j] * x[j]; out.push(Math.sqrt(s / (e - i))); } return out; }

/** Clean a raw take: rumble out, quiet gaps down, loud and soft words closer together, set level. */
export function clean(raw, sr) {
  const x = highpass(raw, sr, 90), step = 0.01, h = Math.round(sr * step), lv = levels(x, sr, step), sorted = [...lv].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.95)] || 1e-6, floor = sorted[Math.floor(sorted.length * 0.1)] || 0, gate = clamp(floor * 2.5, loud * 0.02, loud * 0.12);
  let g = 0; const gains = lv.map((_, i) => { const e = Math.max(...lv.slice(Math.max(0, i - 2), i + 6)); const want = e < gate ? 0.03 : Math.pow(loud / Math.max(e, loud * 0.12), 0.45); g += (want - g) * (want > g ? 0.5 : 0.12); return g; });
  for (let i = 0; i < x.length; i++) { const f = i / h, k = Math.floor(f); x[i] *= gains[k] + ((gains[k + 1] ?? gains[k]) - gains[k]) * (f - k); }
  let s = 0, n = 0; levels(x, sr, step).forEach((v) => { if (v > loud * 0.2) { s += v * v; n++; } });
  const lift = 0.2 / Math.sqrt(s / Math.max(1, n) || 1e-9); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * lift * 1.1) / 1.1;
  return x;
}

/** Pitch every 5 ms (YIN on a 11 kHz copy). 0 means no clear note: a breath, a consonant or silence. */
export function pitch(x, sr) {
  const d = Math.max(1, Math.round(sr / 11025)), r = sr / d, low = new Float32Array(Math.floor(x.length / d)); let a = 0, b = 0; const k = 1 - Math.exp((-2 * Math.PI * 2200) / sr);
  for (let i = 0; i < x.length; i++) { a += k * (x[i] - a); b += k * (a - b); if (i % d === 0 && i / d < low.length) low[i / d] = b; }
  const hop = 0.005 * r, W = Math.round(0.026 * r), hi = Math.floor(r / 85), lo = Math.floor(r / 1000), n = Math.floor((low.length - W - hi) / hop), f = new Float32Array(Math.max(0, n)), D = new Float32Array(hi + 2); let top = 0;
  for (const v of levels(low, r)) top = Math.max(top, v);
  for (let i = 0; i < n; i++) {
    const s = Math.round(i * hop); let e = 0; for (let j = 0; j < W; j++) e += low[s + j] ** 2; if (Math.sqrt(e / W) < top * 0.03) continue;
    let run = 0, best = -1; D[0] = 1;
    for (let t = 1; t <= hi + 1; t++) { let q = 0; for (let j = 0; j < W; j++) { const v = low[s + j] - low[s + j + t]; q += v * v; } run += q; D[t] = (q * t) / (run || 1); }
    for (let t = lo; t <= hi; t++) if (D[t] < 0.15 && D[t] <= D[t + 1]) { best = t; break; }
    if (best < 0) { let m = 0.3; for (let t = lo; t <= hi; t++) if (D[t] < m) { m = D[t]; best = t; } }
    if (best < 1) continue; const p = D[best - 1], q = D[best], u = D[best + 1], den = p - 2 * q + u; f[i] = r / (best + (den ? clamp((0.5 * (p - u)) / den, -0.5, 0.5) : 0));
  }
  for (let i = 1; i < n - 1; i++) { const ref = f[i - 1]; if (ref && f[i]) { const j = Math.round(Math.log2(f[i] / ref)); if (j && Math.abs(Math.log2(f[i] / ref) - j) < 0.06 && f[i + 1] && Math.abs(Math.log2(f[i + 1] / ref)) < 0.2) f[i] /= 2 ** j; } } // one-frame octave slips
  const med = f.map((v, i) => { if (!v) return 0; const w = []; for (let j = -2; j <= 2; j++) if (f[i + j]) w.push(f[i + j]); return w.sort((p, q) => p - q)[w.length >> 1]; });
  for (let i = 0; i < n; ) { if (!med[i]) { i++; continue; } let e = i; while (e < n && med[e]) e++; if (e - i < 8) med.fill(0, i, e); i = e; } // too short to be a sung note
  return med;
}

const MODES = { light: { pull: 0.6, flat: 0, glide: 0.06 }, tuned: { pull: 1, flat: 0.45, glide: 0.022 }, hard: { pull: 1, flat: 1, glide: 0.0001 } };
/** How far to move each frame, as a ratio. scale is a list of semitones from C. */
export function steer(f, scale, mode) {
  const { pull, flat, glide } = MODES[mode], n = f.length, out = new Float32Array(n).fill(1), near = (m) => { let best = 0, gap = 99; for (let o = Math.floor(m) - 2; o <= m + 2; o++) if (scale.includes(((o % 12) + 12) % 12) && Math.abs(o - m) < gap) { gap = Math.abs(o - m); best = o; } return best; };
  for (let i = 0; i < n; ) {
    if (!f[i]) { i++; continue; } let e = i; while (e < n && f[e]) e++;
    const m = Array.from(f.subarray(i, e), midi), centre = m.map((_, j) => { const w = m.slice(Math.max(0, j - 12), j + 13).sort((a, b) => a - b); return w[w.length >> 1]; });
    let note = near(centre[0]), hold = 0, bend = null; const notes = centre.map((c) => { const c2 = near(c); if (c2 !== note && Math.abs(c - note) - Math.abs(c - c2) > 0.3) { if (++hold > 5) { note = c2; hold = 0; } } else hold = 0; return note; });
    m.forEach((v, j) => { const want = v + pull * (notes[j] - centre[j]), goal = want + flat * (notes[j] - want), move = goal - v; bend = bend === null ? move : bend + (move - bend) * (1 - Math.exp(-0.005 / glide)); out[i + j] = 2 ** (clamp(bend, -7, 7) / 12); });
    i = e;
  }
  return out;
}

/** Move the pitch by the given ratios without changing timing or the character of the voice. */
export function shift(x, sr, f, ratio) {
  const N = x.length, hop = 0.005 * sr, at = (i, l) => l[clamp(Math.round(i / hop), 0, l.length - 1)] || 0, marks = [], still = Math.round(0.005 * sr);
  let lp = 0; const soft = Float32Array.from(x, (v) => (lp += 0.12 * (v - lp))); let i = 0, was = 0;
  while (i < N) {
    const p0 = at(i, f), P = p0 ? sr / p0 : still; let k = Math.round(i);
    if (p0) { const reach = was ? 0.18 * P : 0.5 * P; let best = -9; for (let j = Math.max(0, Math.round(i - reach)); j <= Math.min(N - 1, i + reach); j++) if (soft[j] > best) { best = soft[j]; k = j; } }
    if (marks.length && k <= marks.at(-1)) k = marks.at(-1) + Math.max(16, Math.round(P / 2)); if (k >= N) break;
    marks.push(k); was = p0; i = k + P;
  }
  const out = new Float32Array(N), sum = new Float32Array(N); let t = marks[0] ?? 0, a = 0;
  while (t < N && marks.length > 2) {
    while (a < marks.length - 1 && Math.abs(marks[a + 1] - t) <= Math.abs(marks[a] - t)) a++;
    const c = marks[a], L = c - (marks[a - 1] ?? c - still), R = (marks[a + 1] ?? c + still) - c, s = Math.max(0, Math.ceil(t - L)), e = Math.min(N - 1, Math.floor(t + R));
    for (let j = s; j <= e; j++) {
      const u = j - t, w = 0.5 + 0.5 * Math.cos((Math.PI * u) / (u < 0 ? L : R)), y = c + u, k = Math.floor(y), fr = y - k; if (k < 1 || k + 2 >= N) continue;
      const p = x[k - 1], q = x[k], r = x[k + 1], z = x[k + 2]; out[j] += w * (q + 0.5 * fr * (r - p + fr * (2 * p - 5 * q + 4 * r - z + fr * (3 * (q - r) + z - p)))); sum[j] += w;
    }
    const voiced = at(c, f); t += voiced ? sr / voiced / at(t, ratio) : Math.max(16, R);
  }
  for (let j = 0; j < N; j++) out[j] /= Math.max(0.35, sum[j]);
  return out;
}
export function tune(x, sr, scale, mode) { const f = pitch(x, sr); return shift(x, sr, f, steer(f, scale, mode)); }

// The same file is the background worker, so tuning a take never makes the music stumble.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data: { raw, cleaned, sr, scale, mode } }) => { const c = cleaned || clean(raw, sr); self.postMessage({ cleaned: c, tuned: tune(c, sr, scale, mode) }); };

/** 16-bit WAV bytes from mono samples. */
export function wav(x, sr) {
  const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, clamp(x[i], -1, 1) * 32767, true);
  return b;
}
