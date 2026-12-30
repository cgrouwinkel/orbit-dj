/* ORBIT v5: the pads play the song's own drums (js/keys.js, js/hits.js, tracks/drums).
   Run: node tests/qa-keys.js http://127.0.0.1:8710   Headless Chrome only: it measures the sound, nobody listens to it. */
const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs'), path = require('path');
const BASE = (process.argv[2] || 'http://127.0.0.1:8710').replace(/\/$/, ''), ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 395, height: 702 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { if (window.top !== window || localStorage.getItem('seeded')) return; for (const k of ['seeded', 'orbitV47Tour', 'orbitV2Intro', 'orbitV22Tutorial']) localStorage.setItem(k, k === 'seeded' ? '1' : 'true'); });
  const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(500);

  // ---------- the song list ----------
  const list = await page.evaluate(() => { const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), S = ORBIT.songs, all = [...S.produced(), ...S.liveCoded(), ...S.beats()]; return { ids: all.map(c => c.trackId), slugs: all.map(c => slug(c.name)).sort() }; });
  const deck = fs.readdirSync(path.join(ROOT, 'code/previews')).filter(f => f.endsWith('.mp3')).map(f => f.replace('.mp3', '')).sort();
  check('The game lists every song in the Live code deck, and every one in ORBIT (one, with the owner’s own voice, is only in ORBIT)', list.slugs.filter(x => x !== 'back-on-top-132-my-voice').join() === deck.join() && list.ids.length === 34 && new Set(list.ids).size === 34, { game: list.slugs.length, deck: deck.length, missing: deck.filter(x => !list.slugs.includes(x)) });
  const files = list.ids.filter(id => !fs.existsSync(path.join(ROOT, 'tracks/drums', id + '.mp3')));
  check('Every song ships its drums and its list of hits', files.length === 0 && await page.evaluate(ids => ids.every(id => ORBIT.keys.has(id)), list.ids), files);

  // ---------- the notes ----------
  const ch = await page.evaluate(() => {
    const O = ORBIT, KY = O.keys, bad = [], nps = {};
    for (const T of O.decks.TRACKS) { const D = KY.map(T.id), unit = 60 / T.bpm / 4, P = O.imports.produced(T);
      for (const d of ['easy', 'normal', 'expert']) {
        const n = KY.chart({ id: T.id, bpm: T.bpm, sections: T.sections }, 3, P.bars, d), tag = T.id + ' ' + d, step = x => Math.round((x.key.at) / unit - 0.0001);
        nps[tag] = +(n.length / (P.bars * 240 / T.bpm)).toFixed(1);
        for (const x of n) { if (x.finale || !x.key || x.key.fx || x.drop) continue; const i = [-1, 0, 1].map(k => step(x) + k).find(i => i >= 0 && Math.abs(i * unit + D.off[i] - x.key.at) < 1e-4); if (i === undefined || !(D.K[i] || D.S[i] || D.H[i]) || (x.lane === 0 && !D.K[i]) || (x.lane === 1 && !D.S[i]) || (x.lane === 2 && !D.H[i])) { bad.push(tag + ': a note with no such drum under it, bar ' + x.bar); break; } }
        if (n.some(x => x.key && !(x.key.len > 0.03 && x.key.len <= 16.01 * unit))) bad.push(tag + ': a hit with a bad length');
        const byLane = [0, 1, 2, 3].map(l => n.filter(x => x.lane === l)); if (byLane.some(a => a.some((x, i) => i && x.t - a[i - 1].t < 0.09))) bad.push(tag + ': two notes on top of each other');
        if (d === 'easy') { const ts = n.filter(x => !x.finale); if (ts.some((x, i) => i && x.t - ts[i - 1].t < 0.2)) bad.push(tag + ': too fast for Rookie'); }
        let run = 0; for (let b = 0; b < P.bars; b++) { run = n.some(x => x.bar === b) ? 0 : run + 1; if (run > 2) { bad.push(tag + ': nothing to play around bar ' + b); break; } }
        if (new Set(n.filter(x => x.hype !== undefined).map(x => x.hype)).size < 4 || !n[n.length - 1].finale || n.length < 50) bad.push(tag + ': too little to play (' + n.length + ')');
        if (nps[tag] > { easy: 2.6, normal: 4, expert: 6 }[d]) bad.push(tag + ': ' + nps[tag] + ' notes a second');
      } }
    return { bad, nps };
  });
  check('Every note in all 34 songs, at 3 levels, is a drum that is really there, playable and never stacked', ch.bad.length === 0, ch.bad.length ? ch.bad.slice(0, 12) : undefined);

  const dr = await page.evaluate(() => { const O = ORBIT, KY = O.keys, bad = [], goal = { kick: 4, snare: 4, beat: 10, hold: 1, hype: 0 }, lanes = { kick: '0', snare: '1', hold: '3' };
    for (const T of O.decks.TRACKS) { const m = { id: T.id, bpm: T.bpm }, P = O.imports.produced(T), from = KY.groove(m, 8, P.bars);
      for (const k of O.game.DRILL_ORDER) { const s = KY.drillSet(m, 3, from, P.bars, k), l = [...new Set(s.notes.map(n => n.lane))].sort().join(''), runs = new Set(s.notes.filter(n => n.hype !== undefined).map(n => n.hype)).size, end = 3 + s.bars * 240 / T.bpm;
        if (s.notes.length < goal[k] + 3 || from + s.bars > P.bars || (lanes[k] && l !== lanes[k]) || (k === 'beat' && !/^01/.test(l)) || (k === 'hype' && runs < 3) || s.notes.some(n => n.t < 2.9 || n.t > end) || s.notes.some((n, i) => i && n.t - s.notes[i - 1].t < 0.16)) bad.push(T.id + ' ' + k + ': ' + s.notes.length + ' notes, lanes ' + l + ', ' + s.bars + ' bars from ' + from); } }
    return bad; });
  check('All five tutorial drills can be finished on every one of the 34 songs', dr.length === 0, dr.slice(0, 12));

  // ---------- the sound: render 24 s of each song three ways and compare with the original ----------
  await page.evaluate(async () => { ORBIT.engine.unlock(); await ORBIT.engine.ensureRunning(); });
  const rows = []; for (const id of list.ids) rows.push(await page.evaluate(async id => {
    const O = ORBIT, KY = O.keys, T = O.decks.track(id), P = O.imports.produced(T); await P.prepare(); if (!P.stem) return { id, noStem: true };
    const raw = P.audio.buffer, SR = raw.sampleRate, L = Math.round(24 * SR), from = Math.min(KY.groove({ id, bpm: T.bpm }, 8, P.bars), P.bars - 12) * 240 / T.bpm;
    const run = async how => {
      const c = new OfflineAudioContext(2, L, SR), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = -3.01; g.connect(lp); lp.connect(c.destination);
      const s = c.createBufferSource(); s.buffer = raw; s.connect(g); s.start(0, P.audio.first + from); if (how === 'song') return (await c.startRendering()).getChannelData(0);
      const notes = P.chart('easy', 0).filter(n => n.key && !n.key.fx && n.key.at > from + 0.1 && n.key.at < from + 23), K = KY.open(c, { id, bpm: T.bpm, stem: P.stem, first: P.audio.first, origin: -from, start: 0, offset: P.audio.first + from, input: g, lp, notes, guide: 0, slow: 0 });
      const at = new Map(); for (let t = 0; t < 23.9; t += 0.256) at.set(Math.round(t * SR / 128), []); if (how === 'hit') for (const n of notes) { const k = Math.max(0, Math.round((n.key.at - from - 0.02) * SR / 128)); at.set(k, (at.get(k) || []).concat(n)); }
      if (how === 'miss') notes.forEach((n, i) => { const k = Math.max(0, Math.round((n.key.at - from + (i % 2 ? 0.16 : -0.02)) * SR / 128)); at.set(k, (at.get(k) || []).concat(n)); n.gone = i % 2 === 1; }); // someone playing who misses every other note
      for (const [k, ns] of at) c.suspend(k * 128 / SR).then(() => { K.pump(); for (const n of ns) if (n.gone) K.miss(n); else { n.hit = true; K.hit(n); } c.resume(); });
      const o = (await c.startRendering()).getChannelData(0); o.notes = notes; return o;
    };
    const song = await run('song'), miss = await run('miss'), hit = await run('hit'), listen = await run('listen'), rms = (a, i, j, b) => { let v = 0; for (let k = i; k < j; k++) { const x = a[k] - (b ? b[k] : 0); v += x * x; } return 10 * Math.log10(v / (j - i) + 1e-12); };
    const med = (f, all) => { const v = miss.notes.filter((n, i) => (all ? i > 0 : i % 2 === 1 && n.key.cut)).map(n => { const i = Math.round((n.key.at - from) * SR), j = i + Math.round(Math.min(0.1, n.key.len) * SR); return f(i, j); }).sort((a, b) => a - b); return v[v.length >> 1]; };
    // how far the notes sit from the loudest jump in the mix itself
    return { id, listen: Math.round(rms(listen, 0, L - 1, song) - rms(song, 0, L - 1)), n: miss.notes.length, drop: +(med((i, j) => rms(song, i, j)) - med((i, j) => rms(miss, i, j))).toFixed(1), whenHit: +(med((i, j) => rms(hit, i, j, song), true) - med((i, j) => rms(song, i, j), true)).toFixed(1) };
  }, id));
  check('Hit the note and you hear the song exactly as it was made (error at least 12 dB under it; the first hit is only an accent), in all 33', rows.every(r => !r.noStem && r.whenHit < -12), rows.filter(r => r.noStem || r.whenHit >= -12));
  check('Miss it and that drum is gone from the song (median 6 dB quieter there)', rows.map(r => r.drop).sort((a, b) => a - b)[16] >= 6 && rows.every(r => r.drop > 0.9), rows.map(r => r.id + ' ' + r.drop).join(', '));

  check('Only listening, or not tapping: every one of the 34 songs plays exactly as it was made', rows.every(r => r.listen < -60), rows.filter(r => !(r.listen < -60)));

  // ---------- playing ----------
  const play = await page.evaluate(async () => {
    const O = ORBIT, G = O.game, M = O.music, E = O.engine, wait = ms => new Promise(r => setTimeout(r, ms)), o = {}, lat = E.latency; O.ui.showView('play'); G.noFail = true; E.latency = () => 0.012; // an iPhone's own speaker
    const kit = O.synth.kit, shot = O.synth.oneShot; let kits = 0, shots = []; O.synth.kit = function (c, d, k, p) { if (G.state === 'running' && G.songTime() > G.leadIn) kits++; return kit.apply(this, arguments); }; O.synth.oneShot = function (c, d, p) { shots.push(p); return shot.apply(this, arguments); };
    G.setDifficulty('normal'); G.setCustom(O.songs.produced().find(c => c.trackId === 'backontop')); o.ok = await G.start(); o.live = G.keys() && G.keys().live; shots = [];
    const auto = setInterval(() => { if (G.state !== 'running') return; const now = G.songTime(); for (const n of G.notes) { if (n.t > now + 0.004) break; if (!n.done && n.t > now - 0.1) G.tap(n.lane); } }, 4);
    while (G.songTime() < G.leadIn + 22) await wait(50); clearInterval(auto); const K = G.keys(), late = K.played.map(x => (x.when - (M.origin + x.at - 0.006)) * 1000).sort((a, b) => a - b);
    o.hits = G.hits; o.played = K.played.length; o.lateMs = Math.round(late[late.length >> 1]); o.kits = kits; o.shots = shots.length; o.cuts = K.cuts;
    const m0 = G.misses; o.onBefore = K.on; await wait(3500); o.missed = G.misses - m0; o.onAfter = K.on; o.missShots = shots.length; // stop tapping: no buzzer, only missing drums
    G.pause(); await wait(200); await G.resume(); await wait(600); o.resumed = !!G.keys() && G.keys().live; G.stop(); o.gone = !G.keys();
    // Bluetooth: the song plays its own hits, and a miss silences the next ones
    E.latency = () => 0.18; await G.start(); const S = G.keys(); o.slow = S && !S.live; await wait((G.leadIn + 1) * 1000); const before = S.cuts; while (G.misses < 2) await wait(20); await wait(1500); o.slowCuts = [before, S.cuts > before]; G.stop();
    E.latency = () => 0.012; G.setPadSound('chops'); await G.start(); o.chops = !G.keys(); G.stop(); G.setPadSound('drums');
    // the drums file will not load: the old notes and the kit fill in
    const f = window.fetch; window.fetch = (u, x) => String(u).includes('tracks/drums') ? Promise.reject(new Error('offline')) : f(u, x); G.setCustom(O.songs.produced().find(c => c.trackId === 'lowceiling')); o.fallback = [await G.start(), !G.keys(), G.notes.length > 60, !!M.audio]; G.stop(); window.fetch = f;
    O.synth.kit = kit; O.synth.oneShot = shot; E.latency = lat; G.setCustom(null); G.select(0); G.setDifficulty('easy'); return o;
  });
  check('Every tap plays the song’s own drum, right on it (iPhone-like speaker delay), and no kit sound or buzzer is laid on top', play.ok && play.live && play.hits > 35 && play.played >= play.hits - 6 && play.lateMs <= 25 && play.kits === 0 && play.shots === 0 && play.missShots === 0, play);
  check('Stop tapping and the song takes its drums back after two misses; pause and resume keep them under the pads; stopping lets go of them', play.onBefore && play.missed > 2 && !play.onAfter && play.resumed && play.gone, [play.onBefore, play.missed, play.onAfter]);

  // ---------- picking songs quickly, on a slow connection ----------
  const quick = await page.evaluate(async () => { const O = ORBIT, G = O.game, E = O.engine, D = O.decks, wait = ms => new Promise(r => setTimeout(r, ms)), o = {}, song = id => O.songs.produced().find(c => c.trackId === id), real = D.decode, label = () => document.getElementById('start-label').textContent; O.ui.showView('play'); G.noFail = true;
    D.decode = async id => { await wait(700); return real(id); };
    G.setCustom(song('smokeandsax')); let p = G.start(); await wait(250); o.label = label(); o.msg = document.getElementById('stage-msg').textContent; G.setCustom(song('loudmouth')); o.after = label(); o.first = await p; await wait(300); o.idle = G.state; // another song while the first loads
    E.setControl('filterHz', 300); E.setControl('lowEq', 10); p = G.start(); o.second = await p; await wait(100); o.right = G.state === 'running' && O.music.audio && O.music.audio.buffer === G.custom.audio.buffer && G.custom.trackId === 'loudmouth'; o.controls = [E.controls.filterHz, E.controls.lowEq, document.getElementById('filter').value]; o.running = label(); G.stop();
    p = G.start(); await wait(200); G.stop(); o.stopped = [await p, G.state, label()]; p = G.start(); await wait(200); O.ui.showView('mix'); o.left = [await p, G.state]; O.ui.showView('play'); D.decode = real; G.setCustom(null); return o; });
  check('A song says it is loading, and picking another one, STOP or leaving calls it off without a crash', quick.label === 'LOADING…' && /LOADING/.test(quick.msg) && quick.after === 'START SET' && quick.first === false && quick.idle === 'idle' && quick.stopped.join() === 'false,idle,START SET' && quick.left.join() === 'false,idle', quick);
  check('The next song plays, with the filter open and the low end up', quick.second && quick.right && quick.controls.join() === '20000,100,1000' && quick.running === 'PAUSE', quick.controls);
  check('Over Bluetooth the song keeps its hits until you miss one', play.slow && play.slowCuts[0] === 0 && play.slowCuts[1], play.slowCuts);
  check('Chop pads still play chops; a song whose drums cannot load still plays', play.chops && play.fallback.join() === 'true,true,true,true', play.fallback);

  // ---------- v5.1.3: the grade, the quiet opening, a download that hangs ----------
  const fair = await page.evaluate(async () => { const O = ORBIT, G = O.game, E = O.engine, D = O.decks, wait = ms => new Promise(r => setTimeout(r, ms)), o = {}, song = id => O.songs.produced().concat(O.songs.liveCoded()).find(c => c.trackId === id); O.ui.showView('play'); G.noFail = true; G.setDifficulty('expert');
    const run = async (id, every) => { G.setCustom(song(id)); await G.start(); const n = G.notes.filter(x => !x.finale); G.notes.length = 0; G.hits = n.filter((x, i) => i % every === 0).length; G.misses = n.length - G.hits; G.counts.perfect = G.hits; G._finishForTest(); await wait(600); const r = G.lastResult, row = document.getElementById('res-equip').parentElement, x = [r.grade, r.combined, row.hidden, document.getElementById('res-rhythm').textContent]; O.ui.closeOverlay('ov-results'); return x; };
    o.perfect = await run('backontop132', 1); o.half = await run('backontop132', 2);
    // Stoop Cypher's first bar against the recording itself, then the same comparison after the opening, and on the decks' own copy
    const S = song('stoopcypher'); await S.prepare(); o.open = S.audio.open; o.others = O.decks.TRACKS.filter(t => t.open).map(t => t.id);
    G.setCustom(S); await G.start(); const c = E.ctx, an = c.createAnalyser(); an.fftSize = 32768; E.nodes.music.connect(an); const buf = S.audio.buffer.getChannelData(0), f = new Float32Array(32768), org = G.startAt + G.leadIn, at = async s => { while (c.currentTime < org + s) await wait(10); const end = c.currentTime - org; an.getFloatTimeDomainData(f); let a = 0, b = 0, j0 = Math.round((end + S.audio.first) * buf.length / S.audio.buffer.duration) - f.length; for (let i = 0; i < f.length; i++) { a += f[i] * f[i]; const v = buf[Math.max(0, j0 + i)]; b += v * v; } return 10 * Math.log10(a / b); };
    const early = await at(2.2), late = await at(10.5); o.lift = +(early - late).toFixed(1); G.stop();
    const real = window.fetch; let asked = 0; window.fetch = (u, x) => (String(u).includes('velvetrope') ? (asked++, asked === 1 ? new Promise(() => {}) : real(u, x)) : real(u, x)); D.forget('velvetrope'); D.fetchTrack('velvetrope'); D.forget('velvetrope'); o.again = !!(await Promise.race([D.fetchTrack('velvetrope'), wait(8000)])); o.asked = asked; window.fetch = real; G.setCustom(null); G.setDifficulty('easy'); return o; });
  check('Quick Play is graded on timing: a flawless set is an S out of 1000 with no EQUIPMENT row, half the notes is still a C', fair.perfect.join('|') === 'S|1000|true|1000 / 1000 · 100%' && fair.half[0] === 'C', [fair.perfect, fair.half]);
  check('Only Stoop Cypher opens louder than its recording, and it is back to normal once the beat is in', fair.others.join() === 'stoopcypher' && fair.lift > 5 && fair.lift < 12 /* 8 dB, and the bus compressor squeezes the loud part a little */, [fair.lift, fair.open, fair.others]);
  check('A download that hung is asked for again', fair.again && fair.asked === 2, fair.asked);

  // ---------- the hi-hat ----------
  const hat = await page.evaluate(async () => {
    const O = ORBIT, out = {}; await O.assets.ensure(O.music.assetsFor('boombap').concat(O.music.assetsFor('house')), 8000);
    const look = async opt => { const c = new OfflineAudioContext(1, 22050, 44100); O.synth.kit(c, c.destination, 'dusty', opt.pad, 0.01, opt); const d = (await c.startRendering()).getChannelData(0), N = 8192; let hi = 0, all = 0, pk = 0, end = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; } for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > pk * 0.1) end = i;
      for (let k = 40; k < N / 2; k += 7) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const a = 2 * Math.PI * k * i / N; re += d[i + 400] * Math.cos(a); im -= d[i + 400] * Math.sin(a); } const p = re * re + im * im; all += p; if (k * 44100 / N > 9000) hi += p; } return { peak: +pk.toFixed(2), ms: Math.round((end - 441) / 44.1), hiss: Math.round(hi / all * 100) }; };
    out.old = await look({ pad: 3, vel: 1 }); out.now = await look(O.music.laneSound('boombap', 2)); return out;
  });
  check('The hi-hat pad: short, soft, and with most of the hiss gone', hat.now.ms < hat.old.ms * 0.6 && hat.now.peak < hat.old.peak && hat.now.hiss < hat.old.hiss - 15, hat);
  check('No errors on the page', errors.filter(e => !/offline/.test(e)).length === 0, errors.slice(0, 4));
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
