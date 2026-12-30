/* ORBIT DJ — play the song's own drums (v5).
 * Owner feedback: "I want the snare in the sound being played in the game to match and be played at the same time as
 * the user tapping it." So, for every finished song, the notes ARE the song's real drum hits and the player plays them:
 *   - js/hits.js lists every kick, snare / clap and hat in the song, to the millisecond (tools/song-drums finds them).
 *   - tracks/drums/<id>.mp3 is the song's drums alone. While a note is on the road, that one hit is taken out of the song
 *     (the drums track is played upside down against it, so the two cancel). Tapping the pad plays that exact hit back in.
 *   - Miss it and the hit is missing, as in any band game. Rookie keeps a trace of it as a guide.
 *   - Not tapping, or two misses in a row: the song takes its drums back until you hit a note again (v5.1.2). Before that, a song you only
 *     listened to lost 10 dB or more, and on an iPad's speaker that was close to nothing: "sound does not play for most of the songs".
 *   - FX notes sit where there are no drums: the song goes dark (a closed filter) and the pad opens it up again.
 * Over Bluetooth a tap would sound too late to be the beat, so there the song plays its own hits and a miss mutes the next ones.
 */
(function () {
  'use strict';
  const O = window.ORBIT, E = O.engine, HITS = window.ORBIT_HITS || {};
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', VAL = {}; [...B64].forEach((c, i) => { VAL[c] = i; });
  const KY = (O.keys = {});
  const PRE = 0.006, FADE = 0.003, DARK = 650, OPEN = 20000, SLOW = 0.055; // PRE: start this far ahead of the hit so its click is whole. SLOW: speaker delay past which taps cannot be the sound

  KY.has = id => !!HITS[id];
  KY.file = id => 'tracks/drums/' + id + '.mp3';

  // The hit map of a song: kick / snare / hat strength (0-3) on every 16th, where each hit really starts, and how strongly the music moves.
  const maps = new Map();
  KY.map = function (id) {
    if (maps.has(id)) return maps.get(id);
    const R = HITS[id]; if (!R) return null;
    const n = R.h.length, K = new Uint8Array(n), S = new Uint8Array(n), H = new Uint8Array(n), X = new Uint8Array(n), off = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = VAL[R.h[i]]; K[i] = v >> 4; S[i] = (v >> 2) & 3; H[i] = v & 3; off[i] = (VAL[R.o[i]] * 1.5 - 48) / 1000; X[i] = Number(R.m[i]); }
    const m = { n, bars: Math.floor(n / 16), K, S, H, X, off, any: i => i < n && (K[i] > 0 || S[i] > 0 || H[i] > 0) };
    maps.set(id, m); return m;
  };

  // The drums track, decoded. Only the last one is kept: it is a few minutes of raw sound.
  let kept = { key: '', p: null };
  KY.load = function (id) {
    const key = E.generation + '|' + id;
    if (kept.key !== key) {
      const url = KY.file(id), p = fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(ab => new Promise((res, rej) => E.ctx.decodeAudioData(ab, res, rej)));
      kept = { key, p }; p.catch(() => { if (kept.p === p) kept = { key: '', p: null }; });
    }
    return kept.p;
  };

  // ---------- notes ----------
  // m: { id, bpm, sections }. Every note is a hit you can hear in the song, at the moment you hear it. n.key says which piece of the
  // drums it plays: { at (seconds from beat 1), len, fx, part }.
  // Rookie: one note per beat, kick or snare. Club: the off-beats too, and hats every other bar. Headliner: everything, kick and snare together.
  KY.chart = function (m, leadIn, bars, diff, from) {
    const D = KY.map(m.id), unit = 60 / m.bpm / 4, easy = diff === 'easy', expert = diff === 'expert', notes = []; from = from || 0;
    const secs = m.sections || [], secAt = bar => { for (const x of secs) if (bar >= x.bar && bar < x.bar + x.bars) return x; return { sec: 'verse', bar: Math.floor(bar / 8) * 8, bars: 8 }; };
    const time = i => i * unit + D.off[i], len = i => { let j = i + 1; while (j < i + 6 && !D.any(j)) j++; return Math.min(1.2, (D.any(j) ? time(j) : j * unit) - time(i)); };
    const zero = from * 16 * unit;
    const put = (i, lane, extra) => { const o = Object.assign({ t: leadIn + time(i) - zero, lane, done: false, bar: Math.floor(i / 16) - from, key: { at: time(i), len: len(i) } }, extra); notes.push(o); return o; };
    const fx = (i, dur) => { const o = { t: leadIn + i * unit + D.off[i & ~3] - zero, lane: 3, done: false, bar: Math.floor(i / 16) - from, key: { at: i * unit + D.off[i & ~3], len: dur * unit, fx: true } }; if (dur > 4) o.dur = dur * unit; notes.push(o); return o; };
    // A hit is "steady" when half the bars of its 8-bar block have it (or nearly all do, softly): learn bar 1 and it still works in bar 8.
    const steady = {};
    for (const k of ['K', 'S', 'H']) { const f = (steady[k] = new Uint8Array(D.n)); for (let b0 = 0; b0 < D.bars; b0 += 8) { const nb = Math.min(8, D.bars - b0); let on = 0; const c = new Uint8Array(16), soft = new Uint8Array(16); for (let b = b0; b < b0 + nb; b++) { let hit = 0; for (let s = 0; s < 16; s++) { const v = D[k][b * 16 + s]; if (v) soft[s]++; if (v >= 2) { c[s]++; hit = 1; } } on += hit; } for (let b = b0; b < b0 + nb; b++) for (let s = 0; s < 16; s++) if (on && (c[s] >= on * 0.5 || (soft[s] >= on * 0.75 && c[s] >= on * 0.2))) f[b * 16 + s] = 1; } }
    const real = (k, i) => D[k][i] === 3 || (D[k][i] >= 1 && steady[k][i] === 1); // a softer hit counts where the pattern expects one
    let claps = 0; for (let i = 0; i < D.n; i += 4) claps += D.S[i] >= 2; const clap = claps > D.bars * 0.5;
    const drums = bar => { for (let i = bar * 16; i < bar * 16 + 16; i++) if (D.K[i] >= 2 || D.S[i] >= 2) return true; return false; };
    const end = Math.min(from + bars, D.bars); let quiet = 0;
    for (let bar = from; bar < end; bar++) {
      const s0 = bar * 16, X = secAt(bar), sec = X.sec.replace(/\d+$/, ''), pos = bar - X.bar, last = pos === X.bars - 1;
      if (!drums(bar)) { // no drums here: play the song itself on the FX pad, long notes and the places where the music moves
        const q = quiet++ % 4;
        if (q === 0) { fx(s0, 16); continue; }
        const at = (easy ? [0, 8] : [0, 4, 8, 12]).filter(s => D.X[s0 + s] >= 2 || s === 0);
        for (const s of at) fx(s0 + s, 4);
        if (!easy) for (const s of [2, 6, 10, 14]) if (real('H', s0 + s)) put(s0 + s, 2);
        continue;
      }
      quiet = 0;
      let snares = 0; for (let s = 0; s < 16; s++) if (D.S[s0 + s]) snares++;
      const used = new Set(), claim = s => { used.add(s); return s0 + s; };
      if (snares >= 6 && (sec === 'build' || last)) { // the song's own snare roll
        for (let s = 0; s < 16; s += easy ? 4 : expert && unit >= 0.1 ? 1 : 2) if (D.S[s0 + s]) put(claim(s), 1);
        if (used.size >= 3) continue; used.clear(); while (notes.length && notes[notes.length - 1].bar === bar - from) notes.pop();
      }
      if (sec === 'drop' && pos === 0 && (D.K[s0] || D.S[s0] || D.H[s0])) put(claim(0), 3, { drop: true }); // the drop: that first big hit is yours
      const hold = sec === 'build' && pos === 0 && X.bars >= 4; if (hold) { fx(s0, 16); if (easy) continue; } // hold the build open while the beat carries on
      const step = easy ? 4 : expert ? 1 : 2, gap = expert ? 0.1 : 0.19;
      for (let s = 0; s < 16; s += step) {
        if (used.has(s)) continue; const i = s0 + s, k = real('K', i), sn = real('S', i);
        if (s % 2 && (!(steady.K[i] || steady.S[i]) || (D.any(i - 1) && time(i) - time(i - 1) < 0.1))) continue;
        if (easy && k && !clap && s % 8 === 4 && pos % 8 >= 4 && real('H', i + 2)) { put(claim(s + 2), 2); continue; } // a song with no clap: trade two of the four kicks for the off-beat hat
        if (notes.some(x => x.lane !== 3 && x.key.at < time(i) - 1e-4 && time(i) - x.key.at < 0.085)) continue; // a flam is one tap
        if (sn && k && expert) { claim(s); put(i, 0, { double: true }).key.part = 'low'; put(i, 1).key.part = 'high'; } else if (sn) put(claim(s), 1); else if (k) put(claim(s), 0);
      }
      const hats = easy ? false : expert || sec === 'drop' ? !(sec === 'mixout' && bar % 2 === 0) : bar % 2 === 1;
      if (hats) for (let s = 0; s < 16; s += expert && m.bpm <= 100 ? 1 : 2) { const i = s0 + s; if (used.has(s) || !(D.H[i] && steady.H[i])) continue; const t = time(i); if (notes.some(x => x.lane !== 3 && Math.abs(x.key.at - t) < gap)) continue; put(claim(s), 2); }
      if (easy) { // Rookie in a slow or broken beat: hats that fall on the beat, then the off-beat kicks and snares, up to four taps a bar
        const far = i => !notes.some(x => Math.abs(x.key.at - time(i)) < 0.3);
        for (let s = 0; s < 16 && used.size < 4; s += 4) if (!used.has(s) && D.H[s0 + s] >= 2 && steady.H[s0 + s] && far(s0 + s)) put(claim(s), 2);
        if (m.bpm <= 100 || used.size < 2) for (let s = 2; s < 16 && used.size < 4; s += 4) { const i = s0 + s; if (used.has(s) || !(steady.K[i] || steady.S[i]) || !far(i)) continue; if (real('S', i)) put(claim(s), 1); else if (real('K', i)) put(claim(s), 0); }
      }
      if (easy && !used.size) for (let s = 0; s < 16; s += 2) if (real('S', s0 + s) || real('K', s0 + s)) { put(claim(s), real('S', s0 + s) ? 1 : 0); if (used.size >= 2) break; } // a bar with nothing on the beat still gets its main hit
    }
    notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
    const glow = b => b % 8 === 1 || b % 8 === 5; notes.forEach(x => { if (glow(x.bar) && !x.dur) x.hype = x.bar; });
    const fin = (from + bars) * 16, f = { t: leadIn + bars * 16 * unit, lane: 0, done: false, bar: bars, finale: true };
    if (fin < D.n && (D.K[fin] || D.S[fin])) { f.t = leadIn + time(fin) - zero; f.key = { at: time(fin), len: len(fin) }; }
    notes.push(f);
    return notes;
  };

  // ---------- tutorial drills on a real song ----------
  // The stretch of the song with the steadiest kick and snare, never the first bars. Returns the bar number.
  KY.groove = function (m, bars, max) {
    const D = KY.map(m.id), half = KY.half(m.id); let best = 0, bs = -1;
    for (let b = 0; b + bars <= Math.min(D.bars, max || D.bars) - 1; b += 4) { let v = 0; for (let k = b; k < b + bars; k++) { const i = k * 16; v += (D.K[i] >= 2) * 2 + (D.K[i + 8] >= 2) + (half ? (D.S[i + 8] >= 2) * 3 : (D.S[i + 4] >= 2) * 1.5 + (D.S[i + 12] >= 2) * 1.5) + (D.H[i + 2] >= 2) * 0.5 + (D.H[i + 10] >= 2) * 0.5; } if (v > bs + 0.01) { bs = v; best = b; } }
    return best;
  };
  // Half-time songs put the snare on beat 3 instead of 2 and 4.
  KY.half = function (id) { const D = KY.map(id); let a = 0, b = 0; for (let k = 0; k < D.bars; k++) { a += (D.S[k * 16 + 4] >= 2) + (D.S[k * 16 + 12] >= 2); b += D.S[k * 16 + 8] >= 2; } return b > a; };
  // Notes for one drill, from the real hits of those bars. kind: 'kick' | 'snare' | 'beat' | 'hold' (FX notes only) | 'hype'.
  // Enough notes to finish it with room for misses: a song with one kick a bar gets more bars.
  const NEED = { kick: 7, snare: 7, beat: 16, hold: 4, hype: 12 };
  KY.drillSet = function (m, leadIn, from, max, kind) {
    const base = KY.half(m.id) ? 8 : 4; let bars = base, notes = [];
    for (; ; bars += 4) { notes = KY.drill(m, leadIn, from, bars, kind); if (notes.length >= NEED[kind] || from + bars + 4 > max || bars >= 16) return { bars, notes }; }
  };
  KY.drill = function (m, leadIn, from, bars, kind) {
    const D = KY.map(m.id), unit = 60 / m.bpm / 4, zero = from * 16 * unit, half = KY.half(m.id), out = [];
    const near = (k, i, lane, extra) => { if (D[k][i] < 1) return; let j = i + 1; while (j < i + 6 && !D.any(j)) j++; const at = i * unit + D.off[i], end = D.any(j) ? j * unit + D.off[j] : j * unit; out.push(Object.assign({ t: leadIn + at - zero, lane, done: false, bar: Math.floor(i / 16) - from, key: { at, len: Math.min(1.2, end - at) } }, extra)); };
    const share = (k, s) => { let v = 0; for (let b = 0; b < bars; b++) v += D[k][(from + b) * 16 + s] >= 2; return v / bars; };
    const snare = half ? [8] : [4, 12], kick = [0], second = (half ? [10, 6, 12] : [8, 10, 6]).find(s => share('K', s) >= 0.7 && snare.every(q => Math.abs(q - s) * unit > 0.28)); // beat 1, and the song's next steadiest kick
    if (second !== undefined && (!half || kind !== 'kick' || m.bpm < 100)) kick.push(second);
    for (let b = 0; b < bars; b++) {
      const s0 = (from + b) * 16, glow = kind === 'hype' ? { hype: Math.floor(b / (bars / 4)) } : null; // four glowing runs
      if (kind === 'hold') { if (b % (half ? 2 : 1) === 0) { const at = s0 * unit + D.off[s0]; out.push({ t: leadIn + at - zero, lane: 3, done: false, bar: b, dur: 8 * unit, key: { at, len: 8 * unit, fx: true } }); } continue; }
      if (kind !== 'snare') for (const s of kick) near('K', s0 + s, 0, glow);
      if (kind !== 'kick') for (const s of snare) near(D.S[s0 + s] ? 'S' : D.K[s0 + s] ? 'K' : 'H', s0 + s, 1, glow); // a song with no clap has a kick or a hat there
      if (kind === 'beat' && b >= bars / 2) for (const s of [2, 6, 10]) if (!kick.includes(s) && (s !== 6 || !D.H[s0 + 2])) near('H', s0 + s, 2);
    }
    return out.sort((a, b) => a.t - b.t);
  };

  // ---------- the song's own kick, snare and hat, for taps with no note under them ----------
  KY.bank = function (id, first, bpm, stem) {
    const D = KY.map(id), unit = 60 / bpm / 4, end = Math.min(D.n, Math.floor((stem.duration - first - 1) / unit)), pick = (ok, score) => { let best = -1, bs = -1; for (let i = 0; i < end; i++) { if (!ok(i)) continue; let g = 1; while (g < 4 && !D.any(i + g)) g++; const v = g * 2 + score(i); if (v > bs) { bs = v; best = i; } } return best < 0 ? null : { at: best * unit + D.off[best], len: 0 }; };
    const cut = (p, max) => { if (p) { const i = Math.round(p.at / unit); let g = 1; while (g < 4 && !D.any(i + g)) g++; p.len = Math.min(max, g * unit); } return p; };
    const kick = cut(pick(i => D.K[i] === 3 && !D.S[i], i => 3 - D.H[i]), 0.45), snare = cut(pick(i => D.S[i] === 3 && !D.K[i], i => 0) || pick(i => D.S[i] >= 2, i => D.S[i] - D.K[i]), 0.45);
    const hat = cut(pick(i => D.H[i] === 2 && !D.K[i] && !D.S[i], i => 0) || pick(i => D.H[i] >= 2 && !D.K[i], i => 0), 0.2);
    return [kick, snare, hat || snare, snare];
  };

  // ---------- one play-through ----------
  // o: { id, bpm, stem, first, origin (audio-clock time of beat 1), start, offset (where the file starts playing), input (node the song goes into),
  //      lp (its filter), notes, guide (0-1), slow (speaker delay in seconds) }
  KY.open = function (c, o) {
    const live = o.slow <= SLOW, unit = 60 / o.bpm / 4, base = o.origin, cut = c.createGain(), src = c.createBufferSource(), depth = -(1 - o.guide), bank = KY.bank(o.id, o.first, o.bpm, o.stem);
    cut.gain.value = 0; src.buffer = o.stem; src.connect(cut); cut.connect(o.input); src.start(o.start, o.offset);
    const all = o.notes.filter(n => n.key && !n.done && base + n.key.at + n.key.len > c.currentTime + 0.02).sort((a, b) => a.key.at - b.key.at);
    const Q = all.filter((n, i) => !n.key.fx && !(i && all.slice(Math.max(0, i - 3), i).some(p => !p.key.fx && p.key.at === n.key.at))), F = all.filter(n => n.key.fx);
    let qi = 0, fi = 0, down = false, on = false, run = 0; const S = { live, src, cuts: 0, played: [], get on() { return on; } }; // on: the player is playing. run: misses in a row
    // take the coming hits out of the song
    function hits(now) {
      const ahead = now + (live ? 0.35 : 0.12);
      while (qi < Q.length && base + Q[qi].key.at - PRE < ahead) {
        const k = Q[qi++].key, next = Q[qi], b = base + k.at + k.len - PRE, joined = next && Math.abs(next.key.at - k.at - k.len) < 0.004;
        let a = base + k.at - PRE; k.cut = false; if (live ? !on : run !== 1) { if (down) { down = false; cut.gain.setValueAtTime(depth, a - FADE); cut.gain.linearRampToValueAtTime(0, a); } continue; } if (a < now + 0.002) { if (b < now + 0.03) continue; a = now + 0.002; }
        S.cuts++; k.cut = true; const g = cut.gain;
        if (!down) { g.setValueAtTime(0, a); g.linearRampToValueAtTime(depth, a + FADE); }
        if (joined && live) down = true; else { g.setValueAtTime(depth, b - FADE); g.linearRampToValueAtTime(0, b); down = false; }
      }
    }
    // give the drums back to the song at once
    function whole(now) {
      const g = cut.gain; down = false; for (const n of Q) if (base + n.key.at - PRE > now) n.key.cut = false;
      try { const v = g.value; g.cancelScheduledValues(now); g.setValueAtTime(v, now); g.linearRampToValueAtTime(0, now + 0.006); } catch (e) {}
    }
    const f = o.lp ? o.lp.frequency : null; let dark = null, darkAt = 0;
    function glide(to, t, tc) { if (!f) return; try { if (f.cancelAndHoldAtTime) f.cancelAndHoldAtTime(t); else { const v = f.value; f.cancelScheduledValues(t); f.setValueAtTime(v, t); } f.setTargetAtTime(to, t, tc); } catch (e) {} }
    function fx(now) {
      while (fi < F.length && base + F[fi].key.at < now + (live ? 0.04 : -0.2)) { const n = F[fi++]; if (n.hit || !on) continue; dark = n; darkAt = base + n.key.at; glide(DARK, Math.max(now, darkAt), 0.02); }
      if (dark && now > Math.min(base + dark.key.at + dark.key.len - 0.03, darkAt + 0.7)) { /* never dark for long */ dark = null; glide(OPEN, now, 0.03); }
    }
    S.pump = function () { const now = c.currentTime; hits(now); fx(now); };
    // play a piece of the drums track now, or on the beat if the tap came a little early
    function play(k, when, vol, to) {
      const s = c.createBufferSource(), g = c.createGain(), at = o.first + k.at - PRE, len = Math.max(0.05, k.len); let head = s;
      s.buffer = o.stem; const nodes = [g];
      if (k.part) for (let i = 0; i < 2; i++) { const q = c.createBiquadFilter(); q.type = k.part === 'low' ? 'lowpass' : 'highpass'; q.frequency.value = 180; q.Q.value = -3.01; head.connect(q); head = q; nodes.push(q); }
      head.connect(g); g.connect(to || o.input);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.002); g.gain.setValueAtTime(vol, when + len - 0.008); g.gain.linearRampToValueAtTime(0, when + len);
      s.start(when, Math.max(0, at), len + 0.01); s.onended = () => { try { s.disconnect(); nodes.forEach(x => x.disconnect()); } catch (e) {} };
    }
    S.hit = function (n) {
      const now = c.currentTime; on = true; run = 0;
      if (n.key.fx) { if (dark === n) { dark = null; glide(OPEN, now, 0.012); } return; }
      if (!live) return;
      const due = base + n.key.at - PRE, soon = now + 0.003, when = due > soon && due - soon < 0.09 ? due : soon;
      S.played.push({ lane: n.lane, at: n.key.at, when }); play(n.key, when, !n.key.cut ? 0.35 : n.key.part ? 1.05 : 1.12); // the song is already playing this one: just an accent
    };
    S.miss = function () { const now = c.currentTime; run++; if (dark) { dark = null; glide(OPEN, now, 0.03); } if (run >= 2 && on) { on = false; if (live) whole(now); } };
    S.drop = n => { const now = c.currentTime; if (n.key && n.key.fx && now < base + n.key.at + n.key.len - 0.08) { dark = n; darkAt = now; glide(DARK, now, 0.03); } }; // let go of a long note early
    S.tap = lane => { if (live && bank[lane]) play(bank[lane], c.currentTime + 0.003, 0.5); };
    S.stop = t => { try { src.stop(t); } catch (e) {} };
    S.unit = unit; S.pump();
    return S;
  };
})();
