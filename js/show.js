/* ORBIT — Show me how. A finger does the move on the real controls, with the real sound, then everything goes back and it is your turn.
 *   O.show.lesson()      the step you are on, in a mixing or beat pad lesson
 *   O.show.code()        the live code step you are on, typed out letter by letter
 *   O.show.tour(screen)  a walkthrough of a whole screen (play, mix, career, pads, songs, code), one tap per step
 * Nothing starts without a tap, a tap on STOP ends it at once, and nothing it does is saved: no scores, no ticks, no patterns.
 */
(function () {
  'use strict';
  const O = window.ORBIT, E = O.engine, D = O.decks, BP = O.beatpad, G = O.game, SC = O.school, $ = O.$, ui = O.ui;
  const [A, B] = D.decks, STOP = { stop: true };
  let run = null; // the walkthrough on screen: { undo, next }

  // ---------- what you see: a finger, a ring around the control, and a card with the words ----------
  const mk = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; if (parent) parent.append(e); return e; };
  const layer = mk('div', 'showme'); layer.id = 'show'; layer.hidden = true;
  const ring = mk('div', 'show-ring', layer), hand = mk('div', 'show-hand', layer), card = mk('div', 'show-card', layer);
  card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite');
  const step = mk('b', 'show-step', card), text = mk('p', 'show-text', card), btns = mk('div', 'show-btns', card), stopB = mk('button', 'btn btn-small', btns), nextB = mk('button', 'btn btn-small is-on', btns);
  stopB.id = 'show-stop'; nextB.id = 'show-next'; stopB.textContent = 'STOP'; nextB.textContent = 'NEXT';
  document.body.append(layer);

  const deckDoc = () => { const f = $('#code-frame'); try { return f.contentDocument; } catch (e) { return null; } };
  // A place on screen. 'code:#play' is inside the Live code frame.
  function find(sel) { if (typeof sel !== 'string') return sel; if (sel.startsWith('code:')) { const d = deckDoc(); return d && d.querySelector(sel.slice(5)); } return [...document.querySelectorAll(sel)].find(e => e.getClientRects().length) || null; }
  function box(sel) {
    const e = find(sel); if (!e || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect(); let x = r.left, y = r.top;
    if (e.ownerDocument !== document) { const f = $('#code-frame').getBoundingClientRect(); x += f.left; y += f.top; }
    return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
  }
  // The card goes where it hides least: the end of the screen furthest from the finger.
  function place(b) {
    const h = card.offsetHeight || 60, H = window.innerHeight; let y = !b || b.cy < H / 2 ? H - h - 8 : 8;
    if (b && b.y < y + h && b.y + b.h > y) y = b.cy < H / 2 ? Math.min(H - h - 4, b.y + b.h + 8) : Math.max(4, b.y - h - 8);
    card.style.top = Math.max(4, Math.min(H - h - 4, y)) + 'px';
  }
  function aim(b, pad) { ring.hidden = !b; if (!b) return; const p = pad === undefined ? 5 : pad; ring.style.cssText = 'left:' + (b.x - p) + 'px;top:' + (b.y - p) + 'px;width:' + (b.w + 2 * p) + 'px;height:' + (b.h + 2 * p) + 'px'; }
  const point = (x, y) => { hand.style.transform = 'translate(' + x + 'px,' + y + 'px)'; hand.at = [x, y]; };

  // ---------- the finger ----------
  const calm = () => O.reducedMotion();
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
  function hands(r) {
    const live = () => { if (run !== r) throw STOP; };
    const wait = ms => new Promise((ok, no) => { const t0 = performance.now(); (function f() { if (run !== r) return no(STOP); if (performance.now() - t0 >= ms) return ok(); setTimeout(f, Math.min(50, ms)); })(); });
    const over = async (ms, fn) => { const t0 = performance.now(); for (;;) { live(); const t = Math.min(1, (performance.now() - t0) / ms); fn(ease(t)); if (t >= 1) return; await new Promise(ok => (document.hidden ? setTimeout(ok, 30) : requestAnimationFrame(ok))); } };
    const until = async (test, max) => { const t0 = performance.now(); while (!test()) { if (performance.now() - t0 > (max || 8000)) return false; await wait(25); } live(); return true; };
    const go = async (sel, at) => { // glide to a control. at: [0-1, 0-1] inside it
      live(); const e = find(sel); if (e && e.scrollIntoView && e.ownerDocument === document) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const b = box(sel); if (!b) return null; aim(b); place(b); hand.hidden = false;
      const x = b.x + b.w * (at ? at[0] : 0.5), y = b.y + b.h * (at ? at[1] : 0.5), [x0, y0] = hand.at || [window.innerWidth / 2, window.innerHeight * 0.6];
      if (calm() || Math.hypot(x - x0, y - y0) < 4) { point(x, y); await wait(120); } else await over(Math.min(620, 260 + Math.hypot(x - x0, y - y0)), t => point(x0 + (x - x0) * t, y0 + (y - y0) * t));
      return b;
    };
    const press = async (ms, down, up) => { hand.classList.add('is-down'); live(); try { if (down) await down(); await wait(ms); } finally { hand.classList.remove('is-down'); if (up) up(); } };
    return {
      wait, over, until, go, live,
      tap: async (sel, act, at) => { const b = await go(sel, at); await press(130, act === undefined ? () => { const e = find(sel); if (e) e.click(); } : act || null); await wait(260); return b; },
      hold: async (sel, ms, down, up, at) => { await go(sel, at); await press(ms, down, up); await wait(300); },
      // turn a knob or push a fader: get() and set(v) work on 0-1. kind: 'k' knob (the finger moves up and down beside it), 'v' fader (1 = top), 'h' (1 = right)
      slide: async (sel, kind, get, set, to, ms) => {
        const b = box(sel); if (!b) { set(to); return; } const from = get(), pos = v => (kind === 'h' ? [0.05 + 0.9 * v, 0.5] : kind === 'v' ? [0.5, 0.94 - 0.88 * v] : [0.5, 0.5]);
        await go(sel, pos(from)); const [x0, y0] = hand.at; hand.classList.add('is-down');
        try { await over(ms || 900, t => { const v = from + (to - from) * t; set(v); if (kind === 'k') point(x0, y0 - (v - from) * 46); else { const p = pos(v); point(b.x + b.w * p[0], b.y + b.h * p[1]); } }); } finally { hand.classList.remove('is-down'); }
        set(to); await wait(320);
      }
    };
  }

  // ---------- controls by name ----------
  const dk = (i, sel) => '#dk-' + i + ' ' + sel, ch = (i, k) => '.mx-col[data-ch="' + i + '"] [data-knob="' + k + '"]';
  const mix = f => ({
    knob: (i, k, to, ms) => f.slide(ch(i, k), 'k', () => D.decks[i].ch[k], v => D.set(i, k, v), to, ms),
    fader: (i, to, ms) => f.slide('.mx-fader[data-ch="' + i + '"] .vs', 'v', () => D.decks[i].ch.fader, v => D.set(i, 'fader', v), to, ms),
    xf: (to, ms) => f.slide('#mx-xfader', 'h', () => D.mixer.xf, D.setXf, to, ms),
    tempo: (d, to, ms) => f.slide(dk(d.i, '.dk-tempo .vs'), 'v', () => 0.5 - d.tempo / 2, v => D.setTempo(d, (0.5 - v) * 2), 0.5 - to / 2, ms),
    play: async d => { if (!d.playing) await f.tap(dk(d.i, '.tb-play'), () => D.play(d)); },
    pause: async d => { if (d.playing) await f.tap(dk(d.i, '.tb-play'), () => D.pause(d)); },
    pad: (d, n, ms) => f.hold(dk(d.i, '.dj-pad:nth-child(' + (n + 1) + ')'), ms || 120, () => D.padDown(d, n), () => D.padUp(d)),
    mode: (d, m) => f.tap(dk(d.i, '.pm[data-mode="' + m + '"]'), () => D.setPadMode(d, m)),
    beats: (d, n) => f.wait(n * 60000 / D.bpm(d)),
    // wait for the top of an 8-bar block, jumping close to it first so nobody waits a quarter of a minute
    phrase: async (a, then) => { const at = () => { const b = D.beatOf(a); return ((b % 32) + 32) % 32; }; const left = 32 - at(); if (left > 7) D.seek(a, D.posOf(a) + (left - 6) * a.track.beat, true); let last = at(); await f.until(() => { const n = at(), hit = n < last; last = n; return hit; }, 9000); then(); }
  });

  // ---------- one demo per lesson step. m: the mixer helpers, f: the finger ----------
  const DECK = {
    transport: [(m) => m.play(A), (m, f) => f.tap(dk(0, '.tb-cue'), () => { D.cueDown(A); D.cueUp(A); }), (m, f) => f.hold(dk(0, '.tb-cue'), 1700, () => D.cueDown(A), () => D.cueUp(A)), (m) => m.play(A)],
    levels: [m => m.fader(0, 0), m => m.fader(0, 1), m => m.knob(0, 'gain', 0.95), m => m.knob(0, 'gain', 0.5)],
    xf: [m => m.xf(1), m => m.xf(0), m => m.xf(0.5)],
    tempo: [m => m.tempo(B, Math.max(-1, Math.min(1, (D.bpm(A) / B.track.bpm - 1) / D.RANGE)), 2200)],
    jog: [async (m, f) => { const b = await f.go(dk(1, '.jog')); if (!b) return; hand.classList.add('is-down'); let a = -1.57; const r = Math.min(b.w, b.h) * 0.3; try { await f.until(() => { a += 0.05; point(b.cx + Math.cos(a) * r, b.cy + Math.sin(a) * r); B.bendHeld = true; D.bendTo(B, 0.05); const p = D.phaseMs(); return p !== null && Math.abs(p) < 9; }, 9000); } finally { hand.classList.remove('is-down'); B.bendHeld = false; D.bendTo(B, 0); } await f.wait(2200); },
      async (m, f) => { await m.pause(B); const b = await f.go(dk(1, '.jog')); if (!b) return; const r = Math.min(b.w, b.h) * 0.3; D.jogStart(B); hand.classList.add('is-down'); try { let was = 0, tw = performance.now(); await f.over(1600, t => { const turn = Math.sin(t * Math.PI * 2) * 0.5, now = performance.now(); if (now - tw < 24 && t < 1) return; D.jog(B, turn - was, (now - tw) / 1000); was = turn; tw = now; const a = -1.57 + turn * 6.28; point(b.cx + Math.cos(a) * r, b.cy + Math.sin(a) * r); }); } finally { hand.classList.remove('is-down'); D.jogEnd(B); } }],
    sync: [async (m, f) => { await f.tap(dk(1, '.tb-sync'), () => D.toggleSync(B)); await f.wait(1600); }, (m, f) => f.tap(dk(1, '.tb-sync'), () => D.toggleSync(B))],
    eq: [async (m, f) => { await m.knob(0, 'low', 0); await f.wait(900); }, (m, f) => f.tap(ch(0, 'low'), async () => { await f.wait(90); D.set(0, 'low', 0.5); }), async (m, f) => { await m.knob(0, 'hi', 0); await f.wait(700); await m.knob(0, 'hi', 0.5, 500); }, async (m, f) => { await m.knob(0, 'mid', 0); await f.wait(700); await m.knob(0, 'mid', 0.5, 500); }, async (m, f) => { await m.knob(0, 'low', 0); await m.knob(1, 'low', 0.5); await f.wait(900); }],
    filter: [async (m, f) => { await m.knob(0, 'filter', 0.06, 1500); await f.wait(700); }, async (m, f) => { await m.knob(0, 'filter', 0.93, 1700); await f.wait(700); }, m => m.knob(0, 'filter', 0.5)],
    loop: [async (m, f) => { await f.tap(dk(0, '.tb-loop'), () => D.loopOn(A, 4)); await m.beats(A, 4); }, async (m, f) => { for (let i = 0; i < 2; i++) { await f.tap(dk(0, '[data-a="half"]'), () => D.loopScale(A, 0.5)); await m.beats(A, 2); } }, async (m, f) => { for (let i = 0; i < 2; i++) await f.tap(dk(0, '[data-a="double"]'), () => D.loopScale(A, 2)); await m.beats(A, 2); }, (m, f) => f.tap(dk(0, '.tb-loop'), () => D.loopOff(A))],
    hotcue: [m => m.pad(A, 0), async m => { await m.beats(A, 4); await m.pad(A, 0); await m.beats(A, 2); }, async m => { await m.beats(A, 3); await m.pad(A, 1); await m.beats(A, 2); for (const n of [0, 1, 0]) { await m.pad(A, n); await m.beats(A, 1); } }],
    roll: [async (m, f) => { await m.pad(A, 2, 900); await f.wait(500); await m.pad(A, 1, 900); }, async (m, f) => { await m.mode(A, 'jump'); await m.pad(A, 3); await f.wait(600); }, async (m, f) => { await m.mode(A, 'sampler'); for (const n of [0, 1, 2]) { await m.pad(A, n); await f.wait(450); } }],
    fx: [async (m, f) => { await f.tap('#fx-0', () => D.set(0, 'fx', true)); await f.slide('#fx-amt', 'k', () => D.mixer.fx.amount, v => D.setFx({ amount: v }), 0.75); await f.wait(700); }, async (m, f) => { await m.fader(0, 0, 350); await f.wait(2200); }, async (m, f) => { await m.fader(0, 1); await f.tap('#fx-0', () => D.set(0, 'fx', false)); }],
    release: [async (m, f) => { await m.beats(A, 1); await m.pad(A, 4, 60000 / D.bpm(A) * 2); await f.wait(700); }, async (m, f) => { await m.pad(A, 3); await f.wait(2400); }, async (m, f) => { await m.play(A); await m.beats(A, 4); await m.pad(A, 2); await f.wait(1400); }, async (m, f) => { await m.play(A); await m.beats(A, 4); await m.pad(A, 0); await f.wait(1600); }],
    cue: [async (m, f) => { await f.tap('#hp-split'); await f.tap('#hp-1'); await f.wait(1500); }, m => m.fader(1, 1), (m, f) => f.tap('#hp-split')],
    mix: [async (m, f) => { await f.tap(dk(1, '.tb-sync'), () => D.toggleSync(B)); await m.knob(1, 'low', 0); }, async (m, f) => { await f.go(dk(1, '.tb-play')); await m.phrase(A, () => D.play(B)); hand.classList.add('is-down'); await f.wait(150); hand.classList.remove('is-down'); await f.wait(1600); }, m => m.xf(0.5, 1800), async (m, f) => { await m.knob(0, 'low', 0, 600); await m.knob(1, 'low', 0.5, 600); await f.wait(900); }, async m => { await m.xf(1, 1600); await m.pause(A); }]
  };
  // beat pad helpers
  const pads = f => ({
    pad: (n, ms) => { const id = 'show' + n; return f.hold('.mpc-pad[data-pad="' + n + '"]', ms || 110, () => { BP.padDown(n, performance.now(), 0.9, id); }, () => BP.padUp(id, n)); },
    steps: async (n, list) => { if (BP.sel !== n) await f.tap('.mpc-pad[data-pad="' + n + '"]', () => { BP.padDown(n, performance.now(), 0.8, 'showsel'); BP.padUp('showsel', n); }); await tab(f, 'steps'); for (const s of list) if (!BP.pattern().events.some(e => e.pad === n && Math.round(e.step) === s)) { await f.tap('.step[data-step="' + s + '"]', () => BP.toggleStep(s)); } },
    play: async () => { if (!BP.playing) await f.tap('#bp-play', () => BP.play(false)); },
    // hit pads on the beat: hits = [[beat, pad], ...] counted from the next bar
    along: async hits => { const beat = 60 / BP.bpm, t0 = E.ctx.currentTime, from = Math.ceil((t0 + 0.7 - BP.origin) / (4 * beat)) * 4; for (const [b, n] of hits) { const at = BP.origin + (from + b) * beat, bx = box('.mpc-pad[data-pad="' + n + '"]'); if (bx) { aim(bx); point(bx.cx, bx.cy); } await f.until(() => E.ctx.currentTime >= at - 0.012, 6000); BP.padDown(n, performance.now(), 0.9, 'showal'); hand.classList.add('is-down'); await f.wait(90); hand.classList.remove('is-down'); BP.padUp('showal', n); } }
  });
  async function tab(f, name) { const t = document.querySelector('[data-bptab="' + name + '"]'); if (t && t.getAttribute('aria-selected') !== 'true') await f.tap('[data-bptab="' + name + '"]'); }
  const BEAT = {
    four: [p => p.pad(0), p => p.steps(0, [0, 4, 8, 12]), async (p, f) => { await p.play(); await f.wait(2600); }],
    backbeat: [p => p.steps(1, [4, 12]), p => p.steps(2, [0, 2, 4, 6, 8, 10, 12, 14]), async (p, f) => { await p.play(); await f.wait(2600); }],
    finger: [async (p, f) => { await p.play(); await f.wait(1500); }, async (p) => { if (!BP.playing) await BP.play(false); await p.along([0, 1, 2, 3, 4, 5, 6, 7].map(b => [b, b % 2])); }],
    record: [async (p, f) => { await f.tap('#bp-rec', () => BP.toggleRec()); await f.until(() => BP.playing, 5000); await f.wait(900); }, async (p, f) => { if (!BP.rec) await BP.toggleRec(); await f.until(() => BP.playing, 6000); await p.along([[0.5, 5], [1.5, 6], [2.5, 5], [3.5, 6]]); await f.wait(1800); }, async (p, f) => { if (!BP.rec) { await BP.toggleRec(); await f.until(() => BP.rec, 5000); } await f.tap('#bp-rec', () => BP.toggleRec()); }],
    repeat: [async (p, f) => { for (let i = 0; i < 6 && BP.noteRepeat !== 16; i++) await f.tap('#bp-nr'); }, async (p, f) => { if (!BP.noteRepeat) BP.setNoteRepeat(16); await p.pad(2, 1600); await f.wait(200); }, async (p, f) => { for (let i = 0; i < 6 && BP.noteRepeat; i++) await f.tap('#bp-nr'); await tab(f, 'modes'); await f.slide('#bp-swing', 'h', () => (BP.swing - 50) / 25, v => BP.setSwing(50 + v * 25), 0.48); await f.wait(900); }],
    levels16: [p => p.pad(12), async (p, f) => { await tab(f, 'modes'); await f.tap('#bp-16'); }, async (p, f) => { if (!BP.levels16) BP.setLevels16(true); for (const n of [0, 3, 5, 7, 5, 3]) { await p.pad(n, 160); await f.wait(60); } }, async (p, f) => { await tab(f, 'modes'); if (BP.levels16) await f.tap('#bp-16'); }],
    arrange: [async (p, f) => { await tab(f, 'steps'); await f.tap('#bp-copy'); await f.wait(700); }, async (p, f) => { const n = 'ABCD'[('ABCD'.indexOf(BP.cur) + 1) % 4]; await f.tap('[data-slot="' + n + '"]'); await f.wait(700); }, async (p, f) => { await tab(f, 'steps'); for (const s of [7, 10]) await f.tap('.step[data-step="' + s + '"]', () => BP.toggleStep(s)); await f.wait(500); }]
  };

  // ---------- putting everything back ----------
  const copy = x => JSON.parse(JSON.stringify(x));
  function keepDecks() {
    const now = E.ctx ? E.ctx.currentTime : 0, was = D.decks.map(d => ({ id: d.track && d.track.id, playing: d.playing, pos: d.buf ? D.posOf(d, now) : 0, loop: d.loop && !d.loop.roll ? Object.assign({}, d.loop) : null, loopBeats: d.loopBeats, hot: d.hot.slice(), cue: d.cue, padMode: d.padMode, sync: d.sync, tempo: d.tempo, ch: Object.assign({}, d.ch), stats: Object.assign({}, d.stats) })), xf = D.mixer.xf, fx = Object.assign({}, D.mixer.fx), split = D.mixer.split, active = SC.active && { mem: copy(SC.active.mem) };
    return async () => {
      D.decks.forEach(d => { d.bendHeld = false; if (d.slip) D.rollEnd(d); D.pause(d); d.sync = false; });
      for (const [i, w] of was.entries()) if (w.id && (!D.decks[i].track || D.decks[i].track.id !== w.id)) await D.load(i, w.id);
      if (D.mixer.split !== split) { const b = $('#hp-split'); if (b) b.click(); }
      D.setFx(fx); D.setXf(xf);
      was.forEach((w, i) => { const d = D.decks[i]; for (const k of Object.keys(w.ch)) D.set(i, k, w.ch[k]); if (!d.buf || !w.id) return; D.setTempo(d, w.tempo, true); d.cue = w.cue; d.hot = w.hot; d.loopBeats = w.loopBeats; d.loop = w.loop; d.pos = w.pos; D.setPadMode(d, w.padMode); });
      was.forEach((w, i) => { if (w.playing && w.id) D.play(D.decks[i]); });
      was.forEach((w, i) => { const d = D.decks[i]; d.sync = w.sync; d.stats = w.stats; });
      if (SC.active && active) { SC.active.mem = active.mem; SC.active.held = 0; SC.active.last = performance.now(); }
      D.decks.forEach(d => O.emit('deck', { deck: d.i, type: 'sync' }));
    };
  }
  function keepPads() {
    const w = { patterns: copy(Object.keys(BP.patterns).reduce((o, s) => { o[s] = { bars: BP.patterns[s].bars, events: BP.patterns[s].events.map(e => ({ pad: e.pad, step: e.step, velocity: e.velocity, tune: e.tune || 0 })) }; return o; }, {})), cur: BP.cur, sel: BP.sel, swing: BP.swing, bpm: BP.bpm, nr: BP.noteRepeat, l16: BP.levels16, playing: BP.playing, undo: BP.undoStack.slice(), rec: BP.rec, a: SC.beatActive && { mem: copy(SC.beatActive.mem), keep: copy(SC.beatActive.keep) }, tab: (document.querySelector('[data-bptab][aria-selected="true"]') || { dataset: {} }).dataset.bptab };
    return () => {
      BP.held.clear(); if (BP.rec || BP.playing !== w.playing) BP.stop(); BP.rec = false; BP.queued = null; BP.cur = w.cur;
      for (const s of Object.keys(w.patterns)) { BP.patterns[s].bars = w.patterns[s].bars; BP.patterns[s].events = w.patterns[s].events; }
      BP.undoStack.length = 0; BP.undoStack.push(...w.undo); BP.setLevels16(w.l16); BP.setNoteRepeat(w.nr); BP.setBpm(w.bpm); BP.setSwing(w.swing); BP.sel = w.sel; O.emit('bp-select', w.sel);
      if (SC.beatActive && w.a) { SC.beatActive.mem = w.a.mem; SC.beatActive.keep = w.a.keep; }
      const t = w.tab && document.querySelector('[data-bptab="' + w.tab + '"]'); if (t) t.click();
      if (w.rec) BP.toggleRec(); else if (w.playing && !BP.playing) BP.play(false); // still recording, as you left it
    };
  }

  // ---------- running one ----------
  let turnT = 0;
  function say(head, words, next) { step.textContent = head; text.textContent = String(words).replace(/`/g, ''); nextB.hidden = !next; if (next) nextB.textContent = next; place(run && run.box); }
  async function finish(r, done) {
    if (run !== r) return; run = null; hand.classList.remove('is-down'); hand.hidden = true; ring.hidden = true; layer.classList.add('is-turn');
    try { await r.undo(done); } catch (e) {} SC.paused = false; const d = O.code && O.code.deck; if (d) d.showing = false;
    clearTimeout(turnT); if (!done || !r.turn) { layer.hidden = true; } else { step.textContent = 'YOUR TURN'; text.textContent = r.turn; btns.hidden = true; turnT = setTimeout(() => { if (!run) layer.hidden = true; }, 2600); }
    O.emit('show', null);
  }
  const stop = () => { const r = run; if (r) return finish(r, false); clearTimeout(turnT); layer.hidden = true; };
  stopB.addEventListener('click', stop); nextB.addEventListener('click', () => { if (run && run.next) run.next(); });
  async function begin(undo, turn) {
    if (run) await finish(run, false);
    E.unlock(); if (!(await E.ensureRunning())) { O.emit('needs-audio', ui.view); return null; }
    clearTimeout(turnT); SC.paused = true; run = { undo: undo(), turn, next: null, box: null }; hand.at = null; hand.hidden = true; ring.hidden = true; btns.hidden = false; layer.classList.remove('is-turn'); layer.hidden = false; O.emit('show', run); return run;
  }

  // the step you are on in a mixing or beat pad lesson
  const SHOW = (O.show = { get on() { return !!run; }, stop });
  SHOW.can = () => { const a = ui.view === 'mix' ? SC.active : ui.view === 'pads' ? SC.beatActive : null; if (!a || a.done || a.loading) return false; const T = ui.view === 'mix' ? (a.kind === 'lesson' ? DECK : {}) : BEAT; return !!(T[a.def.id] && T[a.def.id][a.step]); };
  SHOW.lesson = async function (real) { // real: test hook, does the step for good instead of undoing it
    if (!SHOW.can()) return false;
    const deck = ui.view === 'mix', a = deck ? SC.active : SC.beatActive, st = a.def.steps[a.step], act = (deck ? DECK : BEAT)[a.def.id][a.step];
    const r = await begin(real === true ? () => () => {} : deck ? keepDecks : keepPads, st.t); if (!r) return false; if (real === true) SC.paused = false;
    const f = hands(r); say('WATCH · ' + (a.step + 1) + ' OF ' + a.def.steps.length, st.t);
    try { await f.wait(350); await act(deck ? mix(f) : pads(f), f); await f.wait(500); } catch (e) { if (e !== STOP) { console.warn(e); await finish(r, false); } return false; }
    await finish(r, true); return true;
  };

  // the live code step you are on, typed out
  const codeEl = sel => 'code:' + sel;
  async function typeTo(d, f, end, ms) {
    const view = d.mirror.editor, from = d.code(); let a = 0; while (a < from.length && a < end.length && from[a] === end[a]) a++;
    let z = 0; while (z < from.length - a && z < end.length - a && from[from.length - 1 - z] === end[end.length - 1 - z]) z++;
    let cut = from.length - z; const add = end.slice(a, end.length - z), per = Math.max(14, Math.min(95, (ms || 4200) / (add.length + cut - a + 1)));
    const set = (x, y, s) => view.dispatch({ changes: { from: x, to: y, insert: s }, selection: { anchor: x + s.length }, scrollIntoView: true });
    const cursor = () => { const c = view.coordsAtPos(view.state.selection.main.head), fr = $('#code-frame').getBoundingClientRect(); if (c) { hand.hidden = false; point(c.left + fr.left + 8, c.top + fr.top + 12); } };
    view.dispatch({ selection: { anchor: a, head: cut }, scrollIntoView: true }); await f.wait(60); cursor(); r0(); await f.wait(650);
    while (cut > a) { const n = Math.max(1, Math.ceil((cut - a) / 24)); set(cut - n, cut, ''); cut -= n; cursor(); await f.wait(per); }
    for (let i = 0; i < add.length;) { const n = Math.max(1, Math.ceil(add.length / 140)); set(a + i, a + i, add.slice(i, i + n)); i += n; cursor(); await f.wait(per); }
    function r0() { const b = box(codeEl('#ed')); aim(b, 0); if (run) { run.box = b; place(b); } }
  }
  SHOW.code = async function (i) {
    const d = O.code.deck; if (!d) return false; if (i === undefined) i = d.state.step; const s = d.STEPS[i]; if (!s || !s.end) return false;
    if (d.state.set || d.state.step !== i) d.openStep(i);
    const r = await begin(() => () => { d.halt(); d.openStep(i); d.openTab('learn'); }, s.todo); if (!r) return false; d.showing = true; d.unlock();
    const f = hands(r);
    try {
      d.setCode(s.start, 'show'); say('WATCH · ' + s.title.toUpperCase(), 'First, how it sounds now.'); await f.wait(300);
      await f.tap(codeEl('#play'), () => d.go()); await f.until(() => d.playing(), 9000); await f.wait(2600);
      say('WATCH · ' + s.title.toUpperCase(), s.todo); await typeTo(d, f, s.end);
      await f.tap(codeEl('#play'), () => d.go()); say('WATCH · ' + s.title.toUpperCase(), 'Update, and that is the sound.'); await f.wait(4200);
    } catch (e) { if (e !== STOP) { console.warn(e); await finish(r, false); } return false; }
    await finish(r, true); return true;
  };

  // ---------- walkthroughs of whole screens: one tap per step ----------
  let bot = 0, tapping = null;
  function playAlong() { // taps every note, with the finger on the pads
    clearInterval(bot); bot = setInterval(() => { if (G.state !== 'running') return; const now = G.songTime(); for (const n of G.notes) { if (n.t > now + 0.004) break; if (n.done || n.t < now - 0.1) continue; G.tap(n.lane); if (n.dur) setTimeout(() => G.release(n.lane), n.dur * 1000 - 20); if (tapping) tapping(n.lane); } }, 4);
  }
  const keepGame = () => { const w = { c: G.custom, d: G.difficulty, nf: G.noFail }; return () => { clearInterval(bot); tapping = null; G.stop(); G.noFail = w.nf; G.setCustom(w.c); G.setDifficulty(w.d); }; };
  const keepCode = () => { const d = O.code.deck, was = d ? { code: d.code(), tab: d.state.tab, set: d.state.set } : null; return () => { if (!d) return; d.halt(); d.setCode(was.code, 'show'); d.state.set = was.set; d.openTab(was.tab || ''); }; };
  const L0 = D.LESSON_TRACKS[0], L1 = D.LESSON_TRACKS[1];
  const TOURS = {
    play: { name: 'PLAY A SONG', blurb: 'Tap the song’s own drums', keep: keepGame, turn: 'Pick a song and press START SET.', steps: [
      { say: 'Pick a song here. All 33 are in the list, from ORBIT and from Live code.', at: '#quick-open' },
      { say: 'ROOKIE is about one tap a beat. CLUB and HEADLINER hand you more of the song’s real drums.', at: '.seg-diff' },
      { say: 'START SET counts you in.', at: '#btn-start', act: async (f) => { const c = O.songs.produced().find(x => x.trackId === 'lowceiling') || O.songs.produced()[0]; G.setDifficulty('easy'); G.noFail = true; G.setCustom(c); playAlong(); await f.tap('#btn-start', () => { G.start(); }); await f.until(() => G.state === 'running', 20000); } },
      { say: 'When a note lands on the line, tap its pad. That tap plays the song’s own kick or snare. Miss it and it is missing.', at: '#lane-pads', act: async (f) => { tapping = l => { const b = box('.lane-pad:nth-child(' + (l + 1) + ')'); if (b) { aim(b, 2); point(b.cx, b.cy); hand.classList.add('is-down'); setTimeout(() => hand.classList.remove('is-down'), 110); } }; await f.until(() => G.songTime() > G.leadIn + 7.5, 20000); tapping = null; } },
      { say: 'The mixer works while you play. Close the FILTER, hear it go under water, then open it for the drop.', at: '#filter', act: async (f) => { const e = $('#filter'), set = v => { e.value = Math.round(v * 1000); e.dispatchEvent(new Event('input', { bubbles: true })); }; await f.slide('#filter', 'h', () => Number(e.value) / 1000, set, 0.3, 1500); await f.wait(700); await f.slide('#filter', 'h', () => Number(e.value) / 1000, set, 1, 700); } },
      { say: 'Glowing notes fill HYPE. When it is full, tap it for double points.', at: '#btn-hype' }] },
    mix: { name: 'MIX TWO SONGS', blurb: 'A whole transition, start to finish', keep: () => { const back = keepDecks(); return async () => { D.reset(); await back(); }; }, turn: 'Load two songs and try it. LESSONS take each control one at a time.', steps: [
      { say: 'Tap a deck’s title to load a song. Here are two that sit well together.', at: dk(0, '.dk-load'), act: async (f) => { D.stopAll(); D.reset(); await f.tap(dk(0, '.dk-load'), async () => { await D.load(0, L0); }); await f.tap(dk(1, '.dk-load'), async () => { await D.load(1, L1); }); D.setXf(0); const s = A.track.sections.find(x => /^drop/.test(x.sec)); if (s) D.seek(A, A.track.first + s.bar * 4 * A.track.beat); } },
      { say: 'PLAY starts Deck A. The crossfader is on A’s side, so that is what the room hears.', at: dk(0, '.tb-play'), act: async (f, m) => { await m.play(A); await f.wait(1500); } },
      { say: 'SYNC gives Deck B the same tempo as A.', at: dk(1, '.tb-sync'), act: (f) => f.tap(dk(1, '.tb-sync'), () => { if (!B.sync) D.toggleSync(B); }) },
      { say: 'Two basslines at once sound muddy, so turn B’s LOW all the way down first.', at: ch(1, 'low'), act: (f, m) => m.knob(1, 'low', 0) },
      { say: 'Start B at the top of an 8-bar block, right as A’s counter rolls over to bar 1.', at: dk(1, '.tb-play'), act: async (f, m) => { await f.go(dk(1, '.tb-play')); await m.phrase(A, () => D.play(B)); hand.classList.add('is-down'); await f.wait(150); hand.classList.remove('is-down'); await f.wait(900); } },
      { say: 'Bring the crossfader to the middle. Both songs are in.', at: '#mx-xfader', act: async (f, m) => { await m.xf(0.5, 2200); await f.wait(900); } },
      { say: 'Swap the bass: A’s LOW down, B’s LOW up. This is the moment the room feels it.', at: ch(0, 'low'), act: async (f, m) => { await m.knob(0, 'low', 0, 500); await m.knob(1, 'low', 0.5, 500); await f.wait(1500); } },
      { say: 'Slide over to B and stop A. That is a mix.', at: '#mx-xfader', act: async (f, m) => { await m.xf(1, 1800); await m.pause(A); await f.wait(1200); } }] },
    career: { name: 'YOUR CAREER', blurb: 'From the bedroom to the main stage', keep: () => () => {}, turn: 'Your first venue is waiting.', steps: [
      { say: 'Four venues, from a bedroom to the main stage. Each one adds a control to your mixer.', at: '.venue-card' },
      { say: 'PLAY takes you to that venue’s set. Stars open the next one.', at: '.venue-card .btn-start' },
      { say: 'Battles, beat challenges and mix gigs are extra ways to earn stars here.', at: '.venue-card .node' }] },
    pads: { name: 'MAKE A BEAT', blurb: 'Kick, snare, hats, in 16 steps', keep: keepPads, turn: 'Tap a pad, then light its steps.', steps: [
      { say: 'Sixteen pads, sixteen sounds. Hit them like drums.', at: '#mpc-pads', act: async (f) => { const p = pads(f); BP.stop(); for (const n of [0, 1, 2, 1]) await p.pad(n); } },
      { say: 'The strip is one bar cut into 16. Light 1, 5, 9 and 13 for a kick on every beat.', at: '#step-strip', act: async (f) => { BP.pattern().events = []; O.emit('bp-change', 'pattern'); await pads(f).steps(0, [0, 4, 8, 12]); } },
      { say: 'Snare on 5 and 13. That is the backbeat.', at: '.mpc-pad[data-pad="1"]', act: (f) => pads(f).steps(1, [4, 12]) },
      { say: 'Hats on 3, 7, 11 and 15, in the gaps between the kicks. Then press PLAY.', at: '.mpc-pad[data-pad="2"]', act: async (f) => { const p = pads(f); await p.steps(2, [2, 6, 10, 14]); await p.play(); await f.wait(2600); } },
      { say: 'REC catches whatever you play by hand and snaps it to the beat.', at: '#bp-rec' },
      { say: 'A to D hold four patterns. COPY makes a second version you can change for the drop.', at: '#bp-slots' }] },
    songs: { name: 'BUILD A SONG', blurb: 'Stack parts into an arrangement', keep: () => () => {}, turn: 'Pick a style to start from.', steps: [
      { say: 'Your songs live here. NEW SONG starts one.', at: '#sg-new' },
      { say: 'Or start from a style: you get drums, bass and a melody that already work together.', at: '#sg-starters' }] },
    code: { name: 'LIVE CODE', blurb: 'Type it, hear it, change it', keep: keepCode, turn: 'Press Play, then change a number.', steps: [
      { say: 'Every line is a part of the song. Press Play.', at: codeEl('#play'), act: async (f) => { const d = O.code.deck; d.showing = true; d.unlock(); d.openTab(''); const s = d.STEPS[2]; d.setCode(s.end, 'show'); await f.tap(codeEl('#play'), () => d.go()); await f.until(() => d.playing(), 9000); await f.wait(2200); } },
      { say: 'These buttons take a part out and bring it back.', at: codeEl('#tracks'), act: async (f) => { for (let i = 0; i < 2; i++) { await f.tap(codeEl('#tracks button')); await f.wait(1700); } } },
      { say: 'Change the code while it plays, then press Update. Here the hats go twice as fast.', at: codeEl('#ed'), act: async (f) => { const d = O.code.deck; await typeTo(d, f, d.code().replace('hh]*4', 'hh]*8'), 1600); await f.tap(codeEl('#play'), () => d.go()); await f.wait(2600); } },
      { say: 'The Filter works on everything at once. Slide it left, then let it go.', at: codeEl('#filter'), act: async (f) => { const e = find(codeEl('#filter')), lo = Number(e.min || 0), hi = Number(e.max || 1), mid = Number(e.value), set = v => { e.value = lo + v * (hi - lo); e.dispatchEvent(new Event('input', { bubbles: true })); }, n = (mid - lo) / (hi - lo); await f.slide(codeEl('#filter'), 'h', () => (Number(e.value) - lo) / (hi - lo), set, 0.12, 1200); await f.wait(500); await f.slide(codeEl('#filter'), 'h', () => (Number(e.value) - lo) / (hi - lo), set, n, 600); } },
      { say: 'Sets opens all your songs as code, ready to pull apart. Learn builds a track from one kick.', at: codeEl('nav button[data-tab="sets"]') }] }
  };
  SHOW.TOURS = TOURS; SHOW.LESSON_DEMOS = { DECK, BEAT };
  SHOW.tour = async function (id) {
    const T = TOURS[id]; if (!T) return false; if (run) await finish(run, false); if (ui.view !== id) ui.showView(id);
    document.querySelectorAll('.overlay:not([hidden])').forEach(o => ui.closeOverlay(o.id));
    if (id === 'mix' && SC.active) SC.stop(); if (id === 'pads') { if (SC.beatActive) SC.stopBeat(); const t = document.querySelector('[data-bptab="steps"]'); if (t) t.click(); }
    if (id === 'code' && !O.code.deck) { O.code.warm(); for (let i = 0; i < 200 && !O.code.deck; i++) await new Promise(ok => setTimeout(ok, 100)); if (!O.code.deck) return false; }
    const r = await begin(T.keep, T.turn); if (!r) return false; const f = hands(r), m = mix(f);
    try {
      for (let i = 0; i < T.steps.length; i++) {
        const s = T.steps[i], last = i === T.steps.length - 1; let ok, pressed = false; const tapped = new Promise(res => { ok = res; }); r.next = () => { pressed = true; ok(); };
        r.box = box(s.at); say(T.name + ' · ' + (i + 1) + ' OF ' + T.steps.length, s.say, last ? 'DONE' : 'NEXT'); nextB.disabled = !!s.act; aim(r.box);
        if (s.act) { await f.wait(700); await s.act(f, m); f.live(); } else { await f.go(s.at); await f.wait(200); }
        nextB.disabled = false; if (!pressed) await Promise.race([tapped, (async () => { while (run === r) await new Promise(q => setTimeout(q, 200)); throw STOP; })()]);
        f.live();
      }
    } catch (e) { if (e !== STOP) { console.warn(e); await finish(r, false); } return false; }
    await finish(r, true); return true;
  };

  // ---------- where you find it ----------
  // "?" beside the screen names: a walkthrough of the screen you are on
  const help = mk('button', 'show-help', $('#subtabs')); help.id = 'show-help'; help.type = 'button'; help.textContent = '?'; help.setAttribute('aria-label', 'Show me how this screen works');
  help.addEventListener('click', () => SHOW.tour(TOURS[ui.view] ? ui.view : 'play'));
  // SHOW ME in the lesson strips
  const mixB = mk('button', 'btn btn-small is-on'); mixB.id = 'mc-show'; mixB.textContent = 'SHOW ME'; mixB.hidden = true; $('.mc-btns').prepend(mixB);
  const padB = mk('button', 'btn btn-small is-on'); padB.id = 'bpc-show'; padB.textContent = 'SHOW ME'; padB.hidden = true; $('#bp-coach').append(padB);
  [mixB, padB].forEach(b => b.addEventListener('click', () => SHOW.lesson()));
  const fresh = () => { mixB.hidden = !(ui.view === 'mix' && SHOW.can()); padB.hidden = !(SC.beatActive && !SC.beatActive.done && BEAT[SC.beatActive.def.id] && BEAT[SC.beatActive.def.id][SC.beatActive.step]); };
  ['school', 'beat-school', 'show'].forEach(ev => O.on(ev, () => setTimeout(fresh, 0)));
  O.on('view', () => { if (run) stop(); fresh(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) stop(); });
  window.addEventListener('resize', () => { if (run) { aim(null); place(run.box); } });
  window.addEventListener('keydown', e => { if (run && e.key === 'Escape') { e.stopPropagation(); stop(); } }, true);
})();
