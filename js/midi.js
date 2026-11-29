/* ORBIT DJ — real DJ controllers over Web MIDI.
 * Two ways in: a built-in preset for the Pioneer DDJ-FLX4 / DDJ-400 (recognised by name, lights included), or
 * MIDI learn for anything else: the player moves each control once and ORBIT stores which message it sends.
 * Deck, mixer and pad moves call the same deck-engine functions as the screen, so lessons, gigs and Club Night
 * count them. On the Play tab, pads 1–4 of either deck play the four lanes.
 * Web MIDI exists in Chrome, Edge and Firefox on computers; Safari and every iPhone browser have none.
 */
(function () {
  'use strict';
  const O = window.ORBIT, D = O.decks, E = O.engine, $ = O.$, $$ = O.$$, clamp = O.clamp;
  const KEY = 'orbitV44Midi';
  const DECK = ['A', 'B'], SIDE = ['LEFT', 'RIGHT'];
  const MODES = [['hotcue', 'HOT CUE'], ['loop', 'BEAT LOOP'], ['roll', 'ROLL'], ['jump', 'BEAT JUMP'], ['sampler', 'SAMPLER'], ['padfx', 'PAD FX']];

  // ---------- what can be mapped ----------
  // kind: btn (press / release), abs (a knob or fader, 0–1), jog (relative wheel), touch (jog top, held)
  // fn names what a button does; controls without `ask` are not in the learn wizard but can be learned one by one.
  const CONTROLS = [];
  for (let i = 0; i < 2; i++) {
    const s = SIDE[i] + ' deck', g = 'DECK ' + DECK[i];
    CONTROLS.push(
      { id: 'play' + i, deck: i, group: g, kind: 'btn', fn: 'play', name: 'PLAY / PAUSE', ask: 'Press PLAY on the ' + s + '.' },
      { id: 'cue' + i, deck: i, group: g, kind: 'btn', fn: 'cue', name: 'CUE', ask: 'Press CUE on the ' + s + '.' },
      { id: 'sync' + i, deck: i, group: g, kind: 'btn', fn: 'sync', name: 'SYNC', ask: 'Press SYNC on the ' + s + '. No SYNC button? Tap SKIP.' },
      { id: 'loop' + i, deck: i, group: g, kind: 'btn', fn: 'loop', name: 'LOOP ON / OFF', ask: 'Press the loop button (4 BEAT, LOOP or IN) on the ' + s + '. None? SKIP.' },
      { id: 'jog' + i, deck: i, group: g, kind: 'jog', name: 'JOG WHEEL', ask: 'Spin the ' + s + '’s jog wheel slowly clockwise: first by its side, then on top. Stop when the bar fills.' },
      { id: 'touch' + i, deck: i, group: g, kind: 'touch', name: 'JOG TOUCH (scratch)', ask: 'Rest your hand on top of the ' + s + '’s jog wheel, then lift it. Wheel has no touch sensor? SKIP.' },
      { id: 'tempo' + i, deck: i, group: g, kind: 'abs', tempo: true, name: 'TEMPO FADER', ask: 'Move the ' + s + '’s tempo fader to its FASTER (+) end and leave it there.' }
    );
    for (let n = 0; n < 8; n++) CONTROLS.push({ id: 'pad' + i + '_' + n, deck: i, group: g, kind: 'btn', pad: n, name: 'PAD ' + (n + 1), ask: n ? '' : 'Press PAD 1 (top left) on the ' + s + '. Pads 2 to 8 are filled in from it.' });
  }
  for (let i = 0; i < 2; i++) {
    const s = SIDE[i].toLowerCase() + ' channel (' + DECK[i] + ')', g = 'MIXER ' + DECK[i];
    CONTROLS.push(
      { id: 'gain' + i, deck: i, group: g, kind: 'abs', ch: 'gain', name: 'TRIM / GAIN', ask: 'Turn TRIM (gain) on the ' + s + ' all the way, then back. None? SKIP.' },
      { id: 'hi' + i, deck: i, group: g, kind: 'abs', ch: 'hi', name: 'EQ HI', ask: 'Turn HI on the ' + s + '.' },
      { id: 'mid' + i, deck: i, group: g, kind: 'abs', ch: 'mid', name: 'EQ MID', ask: 'Turn MID on the ' + s + '.' },
      { id: 'low' + i, deck: i, group: g, kind: 'abs', ch: 'low', name: 'EQ LOW', ask: 'Turn LOW on the ' + s + '.' },
      { id: 'filter' + i, deck: i, group: g, kind: 'abs', ch: 'filter', name: 'FILTER / CFX', ask: 'Turn the FILTER (or CFX) knob on the ' + s + '.' },
      { id: 'fader' + i, deck: i, group: g, kind: 'abs', ch: 'fader', name: 'CHANNEL FADER', ask: 'Move the ' + s + ' fader all the way down and back up.' },
      { id: 'hp' + i, deck: i, group: g, kind: 'btn', fn: 'hp', name: 'HEADPHONE CUE', ask: 'Press the headphone CUE button on the ' + s + '.' }
    );
  }
  CONTROLS.push({ id: 'xf', group: 'MIXER', kind: 'abs', name: 'CROSSFADER', ask: 'Slide the CROSSFADER from one end to the other.' });
  for (let i = 0; i < 2; i++) { // extras: in presets, and learnable one at a time
    const g = 'MORE · DECK ' + DECK[i];
    CONTROLS.push(
      { id: 'load' + i, deck: i, group: g, kind: 'btn', fn: 'load', name: 'LOAD (next track)' },
      { id: 'loopOut' + i, deck: i, group: g, kind: 'btn', fn: 'loopOut', name: 'LOOP OUT' },
      { id: 'reloop' + i, deck: i, group: g, kind: 'btn', fn: 'reloop', name: 'RELOOP / EXIT' },
      { id: 'loopHalf' + i, deck: i, group: g, kind: 'btn', fn: 'loopHalf', name: 'LOOP ½' },
      { id: 'loopDouble' + i, deck: i, group: g, kind: 'btn', fn: 'loopDouble', name: 'LOOP ×2' }
    );
    for (const [m, label] of MODES) CONTROLS.push({ id: 'pm' + i + '_' + m, deck: i, group: g, kind: 'btn', fn: 'mode', mode: m, name: 'PAD MODE: ' + label });
  }
  CONTROLS.push(
    { id: 'fxOn0', deck: 0, group: 'FX', kind: 'btn', fn: 'fxOn', name: 'FX ON (A)' },
    { id: 'fxOn1', deck: 1, group: 'FX', kind: 'btn', fn: 'fxOn', name: 'FX ON (B)' },
    { id: 'fxAmt', group: 'FX', kind: 'abs', fx: true, name: 'FX LEVEL / DEPTH' },
    { id: 'fxNext', group: 'FX', kind: 'btn', fn: 'fxNext', name: 'FX SELECT' }
  );
  const BY = Object.fromEntries(CONTROLS.map(c => [c.id, c]));
  const WIZARD = CONTROLS.filter(c => c.ask);
  const JOG_SPEED = { slow: 2, normal: 1, fast: 0.5 }; // × messages per full turn of the wheel

  // ---------- presets ----------
  // Pioneer DDJ-FLX4, and the DDJ-400 it replaced, which sends the same messages for every control used here.
  // Message numbers are from the Mixxx project's DDJ-FLX4 and DDJ-400 mappings (res/controllers in mixxxdj/mixxx);
  // docs/CONTROLLERS.md says what is confirmed and what is not.
  const n = (ch, x) => 'n:' + ch + ':' + x, cc = (ch, x) => 'c:' + ch + ':' + x;
  const PRESETS = {
    'pioneer-flx4': {
      name: 'Pioneer DDJ-FLX4 / DDJ-400', match: /DDJ[\s-]?(FLX4|400)\b/i,
      build() {
        const m = {};
        for (let i = 0; i < 2; i++) {
          Object.assign(m, {
            ['play' + i]: { keys: [n(i, 0x0B)] }, ['cue' + i]: { keys: [n(i, 0x0C)] }, ['sync' + i]: { keys: [n(i, 0x58)] },
            ['loop' + i]: { keys: [n(i, 0x10)] }, ['loopOut' + i]: { keys: [n(i, 0x11)] }, ['reloop' + i]: { keys: [n(i, 0x4D)] },
            ['loopHalf' + i]: { keys: [n(i, 0x51)] }, ['loopDouble' + i]: { keys: [n(i, 0x53)] },
            ['jog' + i]: { keys: [cc(i, 0x21), cc(i, 0x22), cc(i, 0x23)], enc: 'offset', res: 720 }, // side, top (vinyl on), top (vinyl off)
            ['touch' + i]: { keys: [n(i, 0x36), n(i, 0x67)] }, // touch, and touch with SHIFT held
            ['tempo' + i]: { keys: [cc(i, 0x00)], lsb: cc(i, 0x20) },
            ['gain' + i]: { keys: [cc(i, 0x04)], lsb: cc(i, 0x24) }, ['hi' + i]: { keys: [cc(i, 0x07)], lsb: cc(i, 0x27) },
            ['mid' + i]: { keys: [cc(i, 0x0B)], lsb: cc(i, 0x2B) }, ['low' + i]: { keys: [cc(i, 0x0F)], lsb: cc(i, 0x2F) },
            ['filter' + i]: { keys: [cc(6, 0x17 + i)], lsb: cc(6, 0x37 + i) }, ['fader' + i]: { keys: [cc(i, 0x13)], lsb: cc(i, 0x33) },
            ['hp' + i]: { keys: [n(i, 0x54)] }, ['load' + i]: { keys: [n(6, 0x46 + i)] },
            ['pm' + i + '_hotcue']: { keys: [n(i, 0x1B)] }, ['pm' + i + '_padfx']: { keys: [n(i, 0x1E)] }, ['pm' + i + '_jump']: { keys: [n(i, 0x20)] },
            ['pm' + i + '_sampler']: { keys: [n(i, 0x22)] }, ['pm' + i + '_loop']: { keys: [n(i, 0x6D)] }, ['pm' + i + '_roll']: { keys: [n(i, 0x6B)] },
            ['fxOn' + i]: { keys: [n(4 + i, 0x47)] } // BEAT FX ON sends on channel 5 or 6, following the CH SELECT switch
          });
          for (let k = 0; k < 8; k++) m['pad' + i + '_' + k] = { keys: [n(7 + 2 * i, k)] }; // the hot cue block; `pads` below handles every block
        }
        m.xf = { keys: [cc(6, 0x1F)], lsb: cc(6, 0x3F) };
        m.fxAmt = { keys: [cc(4, 0x02)] };
        m.fxNext = { keys: [n(4, 0x63)] };
        return m;
      },
      // Performance pads send on channels 8 / 10 (9 / 11 with SHIFT); the note's high nibble says which pad mode is on.
      // Confirmed blocks switch ORBIT to the matching mode. Any other block plays ORBIT's current mode.
      pads: { ch: { 7: [0, false], 8: [0, true], 9: [1, false], 10: [1, true] }, blocks: { 0: 'hotcue', 2: 'jump', 3: 'sampler', 6: 'loop' } },
      lights: {
        deck: { play: 0x0B, cue: 0x0C, sync: 0x58, hp: 0x54, loopIn: [0x10, 0x4C], loopOut: [0x11, 0x4E], reloop: [0x4D, 0x50] },
        modes: { hotcue: 0x1B, padfx: 0x1E, jump: 0x20, sampler: 0x22, loop: 0x6D, roll: 0x6B },
        padBase: { hotcue: 0x00, jump: 0x20, sampler: 0x30, loop: 0x60 },
        vu: 0x02, loaded: 0x9F, fx: [[0x94, 0x47], [0x95, 0x47]]
      }
    }
  };
  const presetFor = name => Object.entries(PRESETS).find(([, p]) => p.match.test(name || '')) || null;

  // ---------- stored mapping ----------
  const blank = () => ({ v: 1, map: {}, jog: 'normal', preset: null });
  let cfg = blank();
  try { const s = O.store.get(KEY, null); if (s && s.v === 1 && s.map) cfg = Object.assign(blank(), s); } catch (e) {}
  const save = () => O.store.set(KEY, cfg);
  let index = new Map(), lsbIndex = new Map(); // message key -> control id
  function reindex() {
    index = new Map(); lsbIndex = new Map();
    for (const [id, b] of Object.entries(cfg.map)) { for (const k of b.keys) index.set(k, id); if (b.lsb) lsbIndex.set(b.lsb, id); }
  }
  reindex();
  function bind(id, b) { // one message key belongs to one control: taking it here frees it elsewhere
    for (const [oid, ob] of Object.entries(cfg.map)) { if (oid === id) continue; ob.keys = ob.keys.filter(k => !b.keys.includes(k)); if (!ob.keys.length) delete cfg.map[oid]; }
    cfg.map[id] = b; reindex(); save(); render();
  }
  function unbind(id) { delete cfg.map[id]; reindex(); save(); render(); }
  const keyText = k => { const [t, ch, x] = k.split(':'); return (t === 'n' ? 'Note ' + x : t === 'c' ? 'CC ' + x : 'Pitch bend') + ' · ch ' + (Number(ch) + 1); };
  const preset = () => (cfg.preset && PRESETS[cfg.preset]) || null;

  // ---------- reading messages ----------
  // -> { key, press (btn), v (0–1), raw } or null for clock, sensing and other system messages
  function parse(data) {
    const st = data[0], type = st & 0xf0, ch = st & 0x0f;
    if (st >= 0xf0 || data.length < 2) return null;
    if (type === 0x90 || type === 0x80) return { key: 'n:' + ch + ':' + data[1], ch, note: data[1], press: type === 0x90 && data[2] > 0, v: (type === 0x90 ? data[2] : 0) / 127, raw: data[2] || 0 };
    if (type === 0xb0) return { key: 'c:' + ch + ':' + data[1], press: data[2] >= 64, v: data[2] / 127, raw: data[2] };
    if (type === 0xe0) { const r = (data[2] << 7) | data[1]; return { key: 'p:' + ch + ':0', press: r >= 8192, v: r / 16383, raw: r, bend: true }; }
    return null;
  }

  const M = (O.midi = { supported: typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function', access: null, inputs: [], out: null, last: null, CONTROLS, PRESETS, cfg: () => cfg, bind, unbind, parse });
  const msb = {}, lsbSeen = {}; // 14-bit controls: the coarse half arrives first, the fine half completes it
  function onMessage(e) {
    const m = parse(e.data); if (!m) return;
    M.last = m; activity();
    if (learn.on) { learnFeed(m); return; }
    const p = preset();
    if (p && p.pads && m.note !== undefined && p.pads.ch[m.ch]) { padMessage(p, m, e.timeStamp); return; }
    const lid = lsbIndex.get(m.key);
    if (lid) { // fine half of a 14-bit control
      lsbSeen[lid] = true;
      if (msb[lid] === undefined) return;
      const full = (msb[lid] << 7) | m.raw;
      act(BY[lid], cfg.map[lid], { key: m.key, hi: true, v: full === 8192 ? 0.5 : full / 16383 }, e.timeStamp);
      return;
    }
    const id = index.get(m.key); if (!id) return;
    const b = cfg.map[id];
    if (b.lsb) { msb[id] = m.raw; if (lsbSeen[id]) return; } // once the fine half is known to come, wait for it
    act(BY[id], b, m, e.timeStamp);
  }
  function attach() {
    if (!M.access) return;
    M.inputs = Array.from(M.access.inputs.values());
    M.inputs.forEach(inp => { inp.onmidimessage = onMessage; });
    // a recognised controller loads its preset, unless the player has learned their own mapping
    const hit = M.inputs.map(i => presetFor(i.name)).find(Boolean);
    if (hit && cfg.preset !== hit[0] && (cfg.preset || !Object.keys(cfg.map).length)) { usePreset(hit[0]); O.toast('Recognised ' + hit[1].name + '. Preset loaded: no setup needed.'); }
    M.hint = hit && cfg.preset !== hit[0] ? hit[0] : null; // recognised, but the player's own mapping is in use
    const ins = M.inputs.map(i => i.name), outs = Array.from(M.access.outputs ? M.access.outputs.values() : []);
    const out = preset() ? outs.find(o => ins.includes(o.name)) || outs.find(o => preset().match.test(o.name)) || null : null;
    if (out !== M.out) { lightsOff(); M.out = out; }
    render();
  }
  M.connect = async function (quiet) {
    if (!M.supported) { render(); return false; }
    E.unlock(); // the tap on CONNECT is the gesture that lets sound start
    try {
      M.access = await navigator.requestMIDIAccess({ sysex: false });
      M.access.onstatechange = ev => { const before = M.inputs.length; attach(); if (ev && ev.port && ev.port.type === 'input' && ev.port.state === 'connected' && M.inputs.length > before) O.toast('Controller connected: ' + ev.port.name); };
      attach(); cfg.auto = true; save();
      if (!quiet) O.toast(M.inputs.length ? 'Listening to ' + M.inputs.map(i => i.name).join(', ') + '.' : 'MIDI is on, but no controller is plugged in yet. Plug it in by USB.');
      return true;
    } catch (err) { if (!quiet) O.toast('MIDI access was refused. Allow MIDI devices for this site in the browser, then tap CONNECT again.'); render(); return false; }
  };
  // Reconnect on load only where the browser has already granted MIDI, so no prompt appears unasked.
  if (M.supported && cfg.auto && navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'midi' }).then(p => { if (p.state === 'granted') M.connect(true); }).catch(() => {});
  }
  function usePreset(id) {
    lightsOff();
    cfg.map = PRESETS[id].build(); cfg.preset = id; cfg.jog = 'normal'; reindex(); save();
    for (const k of Object.keys(msb)) delete msb[k];
    for (const k of Object.keys(lsbSeen)) delete lsbSeen[k];
  }
  M.applyPreset = function (id) {
    if (!PRESETS[id]) return;
    usePreset(id); if (M.access) attach();
    O.toast(PRESETS[id].name + ' preset loaded.'); render();
  };

  // ---------- doing things ----------
  const DEFAULT_TRACK = ['neon', 'glass'];
  const picked = {}; // soft takeover: an absolute control acts only once the hardware meets the value on screen
  let playHint = false;
  function audio() { if (E.isRunning()) return true; E.unlock(); E.ensureRunning().then(ok => { if (!ok) O.emit('needs-audio', 'midi'); }); return E.isRunning(); }
  function needTrack(d) {
    if (d.buf || d.loading) return !!d.buf;
    const id = D.track(DEFAULT_TRACK[d.i]) ? DEFAULT_TRACK[d.i] : (D.library ? D.library()[d.i] || {} : {}).id;
    if (id) { D.load(d.i, id); O.toast('Loading ' + (D.track(id) || {}).title + ' on deck ' + DECK[d.i] + '. Press PLAY again when it is ready.'); }
    return false;
  }
  function loadNext(d) { // the LOAD button: the next track in the library that is not on the other deck
    const lib = D.library ? D.library() : []; if (!lib.length || d.loading) return;
    const other = D.other(d).track, cur = d.track ? lib.findIndex(t => t.id === d.track.id) : -1;
    for (let k = 1; k <= lib.length; k++) {
      const t = lib[(cur + k + lib.length) % lib.length];
      if (other && t.id === other.id && lib.length > 1) continue;
      if (d.playing) D.pause(d);
      D.load(d.i, t.id); O.toast('Deck ' + DECK[d.i] + ': ' + t.title + ' (' + t.bpm + ' BPM)');
      return;
    }
  }
  function swVal(c) { // where the screen has this control, 0–1, in hardware terms
    if (c.id === 'xf') return D.mixer.xf;
    if (c.fx) return D.mixer.fx.amount;
    const d = D.decks[c.deck];
    if (c.tempo) { const x = 0.5 + d.tempo / 2; return cfg.map[c.id] && cfg.map[c.id].inv ? 1 - x : x; }
    return d.ch[c.ch];
  }
  function absVal(m) { return m.hi ? m.v : m.bend ? (m.raw - 8192) / 8191 / 2 + 0.5 : m.raw === 64 ? 0.5 : m.v; } // exact centre for detented knobs
  function act(c, b, m, ts) {
    const view = O.ui && O.ui.view, d = c.deck !== undefined ? D.decks[c.deck] : null;
    if (view === 'play') { // the rhythm game: pads 1–4 play the lanes; the rest of the controller rests
      if (c.pad !== undefined && c.pad < 4) { if (m.press) audio(); O.ui.lanePress(c.pad, m.press, ts); }
      else if (!playHint && (m.press || c.kind === 'abs')) { playHint = true; O.toast('On the Play tab your controller’s pads 1 to 4 play the lanes. Open the Mix tab for the decks.'); }
      return;
    }
    if (c.kind === 'abs') {
      const v = absVal(m), sw = swVal(c);
      let q = picked[c.id];
      if (q && q.ok && Math.abs(sw - q.sent) > 0.02) q = null; // the screen (or SYNC) moved it since: pick it up again
      if (!q) q = picked[c.id] = { ok: false };
      if (!q.ok) { if (Math.abs(v - sw) <= 0.07 || (q.prev !== undefined && (q.prev - sw) * (v - sw) <= 0)) q.ok = true; else { q.prev = v; return; } }
      q.sent = v;
      if (c.id === 'xf') D.setXf(v);
      else if (c.fx) D.setFx({ amount: v });
      else if (c.tempo) { const x = b.inv ? 1 - v : v; D.setTempo(d, (x - 0.5) * 2); }
      else D.set(c.deck, c.ch, v);
      return;
    }
    if (c.kind === 'jog') {
      if (!d.buf) return;
      const r = m.raw, delta = b.enc === 'twos' ? (r < 64 ? r : r - 128) : r - 64, now = performance.now();
      const dt = clamp((now - (d.midiJogAt || now - 16)) / 1000, 0.004, 0.1); d.midiJogAt = now;
      if (audio()) D.jog(d, delta / ((b.res || 450) * JOG_SPEED[cfg.jog || 'normal']), dt);
      return;
    }
    if (c.kind === 'touch') { if (!d.buf) return; if (m.press) { if (!audio()) return; d.jogHeld = true; D.jogStart(d); } else { d.jogHeld = false; D.jogEnd(d); } return; }
    if (c.pad !== undefined) { if (m.press) { if (!audio() || !needTrack(d)) return; D.padDown(d, c.pad, m.shift); } else D.padUp(d); return; }
    if (c.fn === 'cue') { if (m.press) { if (audio() && needTrack(d)) D.cueDown(d); } else if (d.buf) D.cueUp(d); return; }
    if (!m.press) return;
    switch (c.fn) {
      case 'play': if (audio() && needTrack(d)) D.toggle(d); break;
      case 'sync': if (d.buf) D.toggleSync(d); break;
      case 'loop': if (d.buf) D.loopToggle(d); break;
      case 'loopOut': if (d.loop) D.loopOff(d); break;
      case 'reloop': if (d.buf) D.loopToggle(d); break;
      case 'loopHalf': if (d.buf) D.loopScale(d, 0.5); break;
      case 'loopDouble': if (d.buf) D.loopScale(d, 2); break;
      case 'hp': D.set(c.deck, 'cue', !d.ch.cue); break;
      case 'load': audio(); loadNext(d); break;
      case 'mode': if (d.padMode !== c.mode) D.setPadMode(d, c.mode); break;
      case 'fxOn': D.set(c.deck, 'fx', !d.ch.fx); break;
      case 'fxNext': if (O.mixui && O.mixui.nextFx) O.toast('FX: ' + O.mixui.nextFx()); break;
    }
  }
  // A performance pad on a preset controller: switch ORBIT's pad mode to the controller's, then press the pad.
  const padBlock = [null, null]; // the last note block seen per deck, for lighting pads in modes without a confirmed block
  function padMessage(p, m, ts) {
    const [di, shift] = p.pads.ch[m.ch], pad = m.note & 0x0f, block = m.note >> 4, d = D.decks[di];
    if (pad > 7) return;
    if (m.press && O.ui && O.ui.view !== 'play') {
      const mode = p.pads.blocks[block];
      if (mode && d.padMode !== mode) D.setPadMode(d, mode);
      padBlock[di] = block;
    }
    act(BY['pad' + di + '_' + pad], null, { press: m.press, shift }, ts);
  }

  // ---------- controller lights (MIDI out), for presets that list them ----------
  const sent = new Map();
  function send(s, d1, v, force) {
    if (!M.out) return; const k = s * 256 + d1;
    if (!force && sent.get(k) === v) return;
    sent.set(k, v); try { M.out.send([s, d1, v]); } catch (e) {}
  }
  function lightsOff() { if (M.out) for (const [k, v] of sent) if (v) { try { M.out.send([k >> 8, k & 255, 0]); } catch (e) {} } sent.clear(); }
  const vu = p => { const db = 20 * Math.log10(Math.max(p, 1e-5)); return Math.round(clamp((db + 40) / 40, 0, 1) * 63) * 2; }; // −40 dB to 0 dB, in steps of 2
  function lightsTick() {
    const p = preset(), L = p && p.lights; if (!L || !M.out) return;
    const blink = performance.now() % 600 < 300 ? 127 : 0;
    for (let i = 0; i < 2; i++) {
      const d = D.decks[i], st = 0x90 + i, loaded = !!d.buf, atCue = loaded && !d.playing && Math.abs(d.pos - d.cue) < 0.03;
      send(st, L.deck.play, d.playing ? 127 : loaded ? blink : 0);
      send(st, L.deck.cue, d.cueHeld || atCue ? 127 : loaded && !d.playing ? blink : 0);
      send(st, L.deck.sync, d.sync ? 127 : 0);
      send(st, L.deck.hp, d.ch.cue ? 127 : 0);
      const looping = !!(d.loop && !d.loop.roll);
      L.deck.loopIn.concat(L.deck.loopOut).forEach(x => send(st, x, !loaded ? 0 : looping ? blink : 127));
      L.deck.reloop.forEach(x => send(st, x, looping ? 127 : 0));
      for (const [mode, x] of Object.entries(L.modes)) send(st, x, d.padMode === mode ? 127 : 0);
      const base = L.padBase[d.padMode] !== undefined ? L.padBase[d.padMode] : padBlock[i] !== null ? padBlock[i] << 4 : null;
      if (base !== null) for (let k = 0; k < 8; k++) {
        const on = d.padMode === 'sampler' || (d.padMode === 'jump' && loaded) || D.padLit(d, k) ? 127 : 0;
        send(0x97 + 2 * i, base + k, on); send(0x98 + 2 * i, base + k, on);
      }
      send(0xb0 + i, L.vu, d.playing ? vu(D.level(i)) : 0);
    }
    L.fx.forEach(([s, x], i) => send(s, x, D.decks[i].ch.fx ? 127 : 0));
  }
  setInterval(lightsTick, 60);
  O.on('deck', e => { const L = preset() && preset().lights; if (L && M.out && e && e.type === 'loaded' && D.decks[e.deck].buf) send(L.loaded, e.deck, 127, true); }); // jog ring "track loaded" animation
  window.addEventListener('pagehide', lightsOff);
  M.lightsOff = lightsOff;

  // ---------- MIDI learn ----------
  // Buttons are taken on their first press. Knobs, faders and wheels are collected until the hardware goes quiet,
  // so the most-moved message wins and the tempo fader's last value says which end is faster.
  const learn = { on: false, id: null, wizard: false, step: 0, seen: null, timer: 0, started: 0 };
  function learnStart(id, wizard) {
    Object.assign(learn, { on: true, id, wizard: !!wizard, seen: new Map(), started: 0 });
    clearTimeout(learn.timer); render();
  }
  function learnStop() { Object.assign(learn, { on: false, id: null, wizard: false }); clearTimeout(learn.timer); render(); }
  function learnFeed(m) {
    const c = BY[learn.id]; if (!c) return;
    if (learn.wizard) { const owner = index.get(m.key); if (owner && owner !== c.id) return; } // a hand still on the last control
    if (c.kind === 'btn' || c.kind === 'touch') { if (m.press) learnDone(c, { keys: [m.key] }); return; }
    if (m.key.startsWith('n:')) return; // a knob, fader or wheel sends controller changes, not notes
    const s = learn.seen.get(m.key) || { n: 0, vals: [] }; s.n++; s.vals.push(m.raw); s.last = m; learn.seen.set(m.key, s);
    if (!learn.started) learn.started = performance.now();
    clearTimeout(learn.timer);
    const total = Array.from(learn.seen.values()).reduce((a, x) => a + x.n, 0);
    if (c.kind === 'jog' && total >= 60) { learnFinish(); return; }
    learn.timer = setTimeout(learnFinish, c.kind === 'jog' ? 900 : 700);
    render();
  }
  function learnFinish() {
    const c = BY[learn.id]; if (!c || !learn.seen.size) return;
    let ent = Array.from(learn.seen.entries()).sort((a, b) => b[1].n - a[1].n);
    // 14-bit pairs send CC n and CC n+32 together: keep the coarse one
    const nums = new Set(ent.map(([k]) => k));
    ent = ent.filter(([k]) => { const [t, ch, x] = k.split(':'); return !(t === 'c' && Number(x) >= 32 && Number(x) < 64 && nums.has('c:' + ch + ':' + (Number(x) - 32))); });
    if (c.kind === 'jog') {
      const keys = ent.filter(([, s]) => s.n >= 3).map(([k]) => k).slice(0, 3);
      const vals = ent.flatMap(([, s]) => s.vals), nearMid = vals.filter(v => Math.abs(v - 64) <= 24).length;
      learnDone(c, { keys: keys.length ? keys : [ent[0][0]], enc: nearMid >= vals.length / 2 ? 'offset' : 'twos' });
    } else {
      const [k, s] = ent[0], b = { keys: [k] };
      if (c.tempo) b.inv = absVal(s.last) < 0.5;
      learnDone(c, b);
    }
  }
  function learnDone(c, b) {
    clearTimeout(learn.timer);
    bind(c.id, b);
    if (c.pad === 0) { // pads usually send consecutive notes: fill 2–8 where they are free
      const [t, ch, x] = b.keys[0].split(':');
      for (let k = 1; k < 8; k++) { const key = t + ':' + ch + ':' + (Number(x) + k), id = 'pad' + c.deck + '_' + k; if (!index.has(key) && !cfg.map[id] && Number(x) + k < 128) cfg.map[id] = { keys: [key], auto: true }; }
      reindex(); save();
    }
    flash('Got it: ' + c.name + ' = ' + keyText(b.keys[0]) + (b.inv ? ' (reversed)' : '') + (b.enc ? ' (' + (b.enc === 'offset' ? 'centre 64' : 'signed') + ')' : ''));
    if (learn.wizard) { learn.seen = new Map(); learn.started = 0; setTimeout(() => wizardGo(learn.step + 1), 450); }
    else learnStop();
  }
  function wizardGo(i) {
    if (!learn.on) return;
    if (i >= WIZARD.length) { learnStop(); O.toast('Controller mapped: ' + Object.keys(cfg.map).length + ' controls. Open the Mix tab and play.'); return; }
    learn.step = clamp(i, 0, WIZARD.length - 1); learn.id = WIZARD[learn.step].id; learn.seen = new Map(); learn.started = 0; clearTimeout(learn.timer); render();
  }
  M.learnStart = learnStart; M.learnStop = learnStop; M.wizard = () => { learnStart(WIZARD[0].id, true); learn.step = 0; render(); }; M.learn = learn;

  // ---------- the sheet ----------
  const el = (t, c, h) => { const x = document.createElement(t); if (c) x.className = c; if (h !== undefined) x.innerHTML = h; return x; };
  let flashMsg = '', flashAt = 0;
  function flash(t) { flashMsg = t; flashAt = performance.now(); render(); }
  function activity() { const dot = $('#midi-dot'); if (dot) { dot.classList.add('is-on'); clearTimeout(dot._t); dot._t = setTimeout(() => dot.classList.remove('is-on'), 120); } const l = $('#midi-last'); if (l && M.last) l.textContent = keyText(M.last.key) + ' = ' + M.last.raw; }
  function render() {
    const sheet = $('#ov-midi'); if (!sheet || sheet.hidden) return;
    $('#midi-unsupported').hidden = M.supported; $('#midi-main').hidden = !M.supported;
    if (!M.supported) return;
    const on = !!M.access, p = preset(), mapped = Object.keys(cfg.map).length;
    $('#midi-connect').textContent = on ? 'RECONNECT' : 'CONNECT';
    $('#midi-status').textContent = !on ? 'Not connected. Plug the controller in by USB, then tap CONNECT.' : M.inputs.length ? 'Listening to ' + M.inputs.map(i => i.name).join(', ') + '.' : 'Connected, but no controller is plugged in.';
    $('#midi-preset').textContent = p ? 'Mapping: ' + p.name + ' preset' + (M.out ? ', with its lights.' : '.') : mapped ? 'Mapping: learned on this computer.' + (M.hint ? ' This controller has a preset: tap below to use it instead.' : '') : 'No mapping yet.';
    $('#midi-presets').replaceChildren(...Object.entries(PRESETS).map(([id, x]) => {
      const b = el('button', 'btn btn-small' + (M.hint === id ? ' is-on' : ''), (cfg.preset === id ? 'RELOAD ' : 'USE ') + x.name.toUpperCase() + ' PRESET');
      b.addEventListener('click', () => M.applyPreset(id)); return b;
    }));
    $$('#midi-jog [data-jog]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.jog === (cfg.jog || 'normal'))));
    const w = $('#midi-wizard'); w.hidden = !learn.on;
    if (learn.on) {
      const c = BY[learn.id], seen = learn.seen ? Array.from(learn.seen.values()).reduce((a, x) => a + x.n, 0) : 0;
      $('#midi-step').textContent = learn.wizard ? 'STEP ' + (learn.step + 1) + ' OF ' + WIZARD.length + ' · ' + c.group : 'LEARN · ' + c.group;
      $('#midi-ask').textContent = c.ask || 'Press or move ' + c.name + (c.deck !== undefined ? ' on the ' + SIDE[c.deck].toLowerCase() + ' side' : '') + '.';
      $('#midi-wait').textContent = !seen ? 'Waiting for your controller…' : c.kind === 'jog' ? 'Keep spinning…' : 'Got movement. Let go when you are done.';
      $('#midi-bar').style.width = (c.kind === 'jog' ? Math.min(100, seen / 60 * 100) : seen ? 100 : 0) + '%';
      $('#midi-skip').hidden = !learn.wizard; $('#midi-back').hidden = !learn.wizard || !learn.step;
    }
    const f = $('#midi-flash'); f.textContent = flashMsg; f.hidden = !flashMsg || performance.now() - flashAt > 2500;
    $('#midi-count').textContent = mapped + ' of ' + CONTROLS.length + ' controls mapped';
    const list = $('#midi-list'); list.replaceChildren();
    let group = '';
    for (const c of CONTROLS) {
      if (c.group !== group) { group = c.group; list.append(el('h3', 'midi-group', group)); }
      const b = cfg.map[c.id], row = el('div', 'midi-row' + (learn.on && learn.id === c.id ? ' is-learning' : ''));
      row.append(el('b', '', c.name), el('span', 'midi-key', b ? keyText(b.keys[0]) + (b.keys.length > 1 ? ' +' + (b.keys.length - 1) : '') + (b.lsb ? ' · 14-bit' : '') + (b.inv ? ' · reversed' : '') + (b.auto ? ' · from pad 1' : '') : '—'));
      const lb = el('button', 'btn btn-small', learn.on && learn.id === c.id ? 'LISTENING' : 'LEARN'); lb.addEventListener('click', () => learnStart(c.id, false));
      const xb = el('button', 'btn btn-small midi-x', '×'); xb.setAttribute('aria-label', 'Clear ' + c.name); xb.disabled = !b; xb.addEventListener('click', () => unbind(c.id));
      row.append(lb, xb); list.append(row);
    }
  }
  function open() { O.ui.openOverlay('ov-midi'); render(); activity(); }
  M.open = open; M.render = render;
  $('#set-midi').addEventListener('click', open);
  $('#midi-connect').addEventListener('click', () => M.connect(false));
  $('#midi-learn-all').addEventListener('click', () => { if (!M.access) { O.toast('Tap CONNECT first.'); return; } M.wizard(); });
  $('#midi-skip').addEventListener('click', () => wizardGo(learn.step + 1));
  $('#midi-back').addEventListener('click', () => wizardGo(learn.step - 1));
  $('#midi-stop').addEventListener('click', learnStop);
  $('#midi-jog').addEventListener('click', e => { const b = e.target.closest('[data-jog]'); if (b) { cfg.jog = b.dataset.jog; save(); render(); } });
  $('#midi-clear').addEventListener('click', () => { const sure = $('#midi-clear'); if (sure.dataset.armed) { lightsOff(); cfg.map = {}; cfg.preset = null; reindex(); save(); delete sure.dataset.armed; sure.textContent = 'CLEAR ALL'; render(); } else { sure.dataset.armed = '1'; sure.textContent = 'TAP AGAIN TO CLEAR'; setTimeout(() => { delete sure.dataset.armed; sure.textContent = 'CLEAR ALL'; }, 3000); } });
  $('#midi-copy').addEventListener('click', () => { const t = JSON.stringify({ v: 1, map: cfg.map, jog: cfg.jog, preset: cfg.preset }); $('#midi-json').value = t; try { navigator.clipboard.writeText(t).then(() => O.toast('Mapping copied.'), () => O.toast('Select the text below to copy it.')); } catch (e) { O.toast('Select the text below to copy it.'); } });
  $('#midi-apply').addEventListener('click', () => {
    try {
      const s = JSON.parse($('#midi-json').value); if (!s || s.v !== 1 || typeof s.map !== 'object') throw 0;
      lightsOff(); cfg.map = s.map; cfg.jog = JOG_SPEED[s.jog] ? s.jog : 'normal'; cfg.preset = PRESETS[s.preset] ? s.preset : null; reindex(); save(); if (M.access) attach(); render();
      O.toast('Mapping loaded: ' + Object.keys(cfg.map).length + ' controls.');
    } catch (e) { O.toast('That is not an ORBIT mapping. Paste the text from COPY MAPPING.'); }
  });
  setInterval(() => { const f = $('#midi-flash'); if (f && !f.hidden && performance.now() - flashAt > 2500) f.hidden = true; }, 500);
  O.on('overlay-closed', id => { if (id === 'ov-midi' && learn.on) learnStop(); });
})();
