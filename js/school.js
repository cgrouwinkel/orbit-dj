/* ORBIT DJ — DJ school: controller lessons, scored mix gigs (Mix tab) and beat-making lessons (Beats tab).
 * Lessons are lists of steps; each step has an instruction and a check that reads the real deck,
 * mixer or beat pad state, so a step only passes when the player has actually done the move.
 */
(function () {
  'use strict';
  const O = window.ORBIT, E = O.engine, D = O.decks, BP = O.beatpad, S = O.store;
  const KEY = 'orbitV3School';
  const near = (v, x, e) => Math.abs(v - x) <= (e === undefined ? 0.05 : e);
  const [A, B] = D.decks;
  const saved = S.get(KEY, {}) || {};
  const SC = (O.school = { progress: { mix: saved.mix || {}, gigs: saved.gigs || {}, beat: saved.beat || {}, night: saved.night || null, challenges: saved.challenges || {} }, active: null, beatActive: null });
  const persist = () => S.set(KEY, SC.progress);
  // kill a control and bring it back: used for "turn it all the way down, then reset" steps
  const downUp = (get, lo) => (a, b, m) => { if (get(a, b) < (lo || 0.08)) m.down = true; return !!m.down && near(get(a, b), 0.5, 0.06); };

  // ================= controller lessons =================
  // Setup keys: a, b (track ids) · playA / playB · at (section to start from) · synced (B matched to A)
  // · offset (B late by this many beats) · xf · init(A, B)
  // v4.7: lessons and gigs play the produced songs (with the code-made ones as a fallback if a file is missing)
  const [L0, L1] = D.LESSON_TRACKS, pick = (n, o) => (D.TRACKS.some(t => t.id === n) ? n : o);
  const T_GARAGE = pick('lastbus', 'tonic'), T_GRIME = pick('backontop', 'final'), T_TRAP = pick('night', 'night'), T_BOOM = pick('stoopcypher', 'groove'), T_SOUL = pick('sundaycrates', 'bounce');
  const LESSONS = [
    { id: 'transport', name: 'PLAY + CUE', a: L0, at: 'mixin', steps: [
      { t: 'Press PLAY on Deck A.', ok: a => a.playing && !a.cueHeld },
      { t: 'Press CUE. The deck jumps back to its cue point (beat 1 of the track) and stops.', ok: a => a.stats.cueReturn >= 1 },
      { t: 'Now hold CUE: it plays from the cue point while you hold, and snaps back when you let go. DJs use this to check a starting point.', ok: a => a.stats.cuePreview >= 1 },
      { t: 'Press PLAY to let it run.', ok: a => a.playing && !a.cueHeld }] },
    { id: 'levels', name: 'GAIN + CHANNEL FADER', a: L0, playA: true, steps: [
      { t: 'Pull Deck A’s channel fader all the way down. The deck keeps running, silently.', ok: a => a.ch.fader < 0.05 },
      { t: 'Push the fader back to the top.', ok: a => a.ch.fader > 0.95 },
      { t: 'GAIN sets how hot a track comes into the mixer. Turn A’s GAIN up and watch its meter go red.', ok: a => a.ch.gain > 0.8 },
      { t: 'Red means distortion. Bring GAIN back to the middle (double-tap any knob to reset it).', ok: a => near(a.ch.gain, 0.5) }] },
    { id: 'xf', name: 'CROSSFADER', a: L0, b: L1, playA: true, playB: true, synced: true, steps: [
      { t: 'Both decks are playing in time. Slide the crossfader all the way to B.', ok: () => D.mixer.xf > 0.95 },
      { t: 'Now all the way to A.', ok: () => D.mixer.xf < 0.05 },
      { t: 'Rest it in the middle: both decks are in the mix.', ok: () => near(D.mixer.xf, 0.5, 0.06) }] },
    { id: 'tempo', name: 'TEMPO FADER', a: L0, b: L1, playA: true, steps: [
      { t: 'The two decks are at different tempos: compare the BPM readouts. Slide Deck B’s TEMPO fader until B reads the same as A.', hold: 0.7, ok: (a, b) => !b.sync && Math.abs(D.bpm(b) - D.bpm(a)) < 0.12 }] },
    { id: 'jog', name: 'JOG WHEEL + NUDGE', a: L0, b: L1, playA: true, playB: true, synced: true, offset: 0.3, steps: [
      { t: 'Same tempo, but B’s beats land late: you can hear a double kick. Drag B’s jog wheel forward (or hold +) to speed it up for a moment until the beat marks on the two waveforms line up.', hold: 1.5, ok: () => { const p = D.phaseMs(); return p !== null && Math.abs(p) < 28; } },
      { t: 'Locked in. Now pause Deck B and drag its jog wheel: on a stopped deck the platter scrubs through the track.', ok: (a, b, m) => { if (!b.playing && m.s0 === undefined) m.s0 = b.stats.scrubs; return !b.playing && b.stats.scrubs > m.s0; } }] },
    { id: 'sync', name: 'SYNC', a: L0, b: L1, playA: true, playB: true, offset: 0.4, steps: [
      { t: 'Deck B is at its own tempo and out of time. Press SYNC on B: it copies A’s tempo and lines up the beats.', ok: (a, b) => { const p = D.phaseMs(); return b.sync && p !== null && Math.abs(p) < 20; } },
      { t: 'SYNC is a tool, but learn to match by hand too. Press SYNC again to switch it off.', ok: (a, b) => !b.sync }] },
    { id: 'eq', name: '3-BAND EQ + BASS SWAP', a: L0, b: L1, playA: true, playB: true, synced: true, init: (a, b) => { D.set(1, 'low', 0); }, steps: [
      { t: 'Turn Deck A’s LOW all the way down. The kick and bassline vanish.', ok: a => a.ch.low < 0.08 },
      { t: 'Double-tap LOW to snap it back to the middle.', ok: a => near(a.ch.low, 0.5) },
      { t: 'HI is hats and sparkle. Turn A’s HI all the way down, then reset it.', ok: downUp(a => a.ch.hi) },
      { t: 'MID is chords and melody. Kill A’s MID, then reset it.', ok: downUp(a => a.ch.mid) },
      { t: 'Bass swap: two basslines together sound muddy, so B’s LOW starts off. Turn A’s LOW down and B’s LOW up to the middle.', ok: (a, b) => a.ch.low < 0.1 && near(b.ch.low, 0.5, 0.08) }] },
    { id: 'filter', name: 'FILTER', a: L0, playA: true, steps: [
      { t: 'Turn A’s FILTER left: a low-pass filter strips the highs, like hearing the club from outside.', ok: a => a.ch.filter < 0.15 },
      { t: 'Now turn it right, past the middle: a high-pass filter strips the bass and thins the track out.', ok: a => a.ch.filter > 0.85 },
      { t: 'Centre it to switch the filter off (double-tap).', ok: a => near(a.ch.filter, 0.5, 0.03) }] },
    { id: 'loop', name: 'LOOPS', a: L0, playA: true, steps: [
      { t: 'Press LOOP on Deck A. It repeats the next 4 beats.', ok: a => !!a.loop && !a.loop.roll },
      { t: 'Press ½ twice to shrink the loop to 1 beat. DJs do this to build tension.', ok: a => !!a.loop && a.loop.beats <= 1 },
      { t: 'Press ×2 twice to grow it back to 4 beats.', ok: a => !!a.loop && a.loop.beats >= 4 },
      { t: 'Press LOOP again to exit. The track carries on.', ok: a => !a.loop }] },
    { id: 'hotcue', name: 'PADS: HOT CUES', a: L0, playA: true, pads: 'hotcue', steps: [
      { t: 'Deck A’s pads are open in HOT CUE mode. While it plays, tap pad 1 to drop a marker right there.', ok: a => a.hot[0] !== null },
      { t: 'Wait a few beats, then tap pad 1 again. The deck jumps straight back to the marker.', ok: a => a.stats.hotJumps >= 1 },
      { t: 'Store a second marker on pad 2, then jump between pads 1 and 2 a couple of times.', ok: a => a.hot[1] !== null && a.stats.hotJumps >= 3 }] },
    { id: 'roll', name: 'PADS: ROLL, JUMP, SAMPLER', a: L0, playA: true, pads: 'roll', steps: [
      { t: 'ROLL mode: hold a pad and the beat stutters. Let go and the track is where it would have been. Do it twice.', ok: a => a.stats.rolls >= 2 && !a.slip },
      { t: 'Switch the pads to JUMP and tap +4: the deck skips ahead four beats and stays in time.', ok: a => a.stats.jumps >= 1 },
      { t: 'Switch to SAMPLER and fire three different one-shots over the track.', ok: a => [0, 1, 2, 3, 4, 5, 6, 7].filter(n => a.stats['s' + n]).length >= 3 }] },
    { id: 'fx', name: 'FX: ECHO OUT', a: L0, playA: true, init: () => D.setFx({ type: 'echo', beats: 1, amount: 0.3 }), steps: [
      { t: 'Press FX A to send Deck A into the echo, and turn the FX knob up past halfway.', ok: a => a.ch.fx && D.mixer.fx.amount > 0.55 },
      { t: 'Echo out: pull A’s channel fader to zero. The track is gone but its echoes trail away.', ok: a => a.ch.fx && a.ch.fader < 0.05 },
      { t: 'Bring the fader back up, then switch FX A off.', ok: a => a.ch.fader > 0.9 && !a.ch.fx }] },
    { id: 'release', name: 'PAD FX: KILL, ECHO OUT, RELOAD', a: T_GARAGE, playA: true, pads: 'padfx', steps: [
      { t: 'The pads are in PAD FX mode. Hold LOW KILL for a beat, then let go: the bass drops out and slams back in.', ok: a => a.stats.kills >= 1 && !a.hold.low },
      { t: 'Tap ECHO OUT. One beat is caught in an echo and the track stops under it. It is the cleanest exit from a rap or garage tune.', ok: a => a.stats.echoOuts >= 1 && !a.playing },
      { t: 'Press PLAY, let it run a bar, then tap RELOAD: a backspin, and the deck lands back on its cue point. That is the wheel-up.', ok: a => a.stats.reloads >= 1 },
      { t: 'Press PLAY to drop it from the top again, then tap BRAKE for a turntable stop.', ok: a => a.stats.brakes >= 1 && !a.playing }] },
    { id: 'cue', name: 'HEADPHONE CUE', a: L0, b: L1, playA: true, playB: true, synced: true, init: () => D.set(1, 'fader', 0), steps: [
      { t: 'Deck B is playing with its fader down, so the room can’t hear it. Put headphones in, turn SPLIT on, then press the headphone button for B.', ok: (a, b) => D.mixer.split && b.ch.cue },
      { t: 'Left ear: Deck B alone. Right ear: what the room hears. This is how DJs line up the next track in private. Now raise B’s fader to bring it in.', ok: (a, b) => b.ch.fader > 0.9 },
      { t: 'Turn SPLIT off to return to normal stereo.', ok: () => !D.mixer.split }] },
    { id: 'mix', name: 'YOUR FIRST TRANSITION', a: L0, b: L1, playA: true, at: 'drop', xf: 0, steps: [
      { t: 'Deck A is live. Prepare B: press SYNC on Deck B and turn B’s LOW all the way down.', ok: (a, b) => b.sync && b.ch.low < 0.1 },
      { t: 'Phrasing: music moves in 8-bar blocks, so start B at the top of one. Watch A’s bar counter and press PLAY on B just as it rolls over to bar 1.', ok: (a, b, m) => {
        if (!b.playing) { m.judged = false; return false; }
        if (!m.judged) { m.judged = true; m.dist = SC.phraseDist(a, b); if (m.dist > 0.6) { SC.say('That was ' + m.dist.toFixed(0) + ' beat' + (m.dist >= 1.5 ? 's' : '') + ' off the phrase. Press CUE on B and try again on bar 1.'); } }
        return m.dist <= 0.6; } },
      { t: 'On the beat and on the phrase. Slide the crossfader to the middle to blend B in.', ok: () => near(D.mixer.xf, 0.5, 0.1) },
      { t: 'Bass swap: turn A’s LOW down and bring B’s LOW up to the middle.', ok: (a, b) => a.ch.low < 0.1 && near(b.ch.low, 0.5, 0.08) },
      { t: 'Finish the mix: crossfader all the way to B, then stop Deck A.', ok: a => D.mixer.xf > 0.95 && !a.playing }] }
  ];
  SC.LESSONS = LESSONS;

  // How far (in beats) B's first beat landed from the nearest 8-bar boundary of A.
  SC.phraseDist = function (a, b) {
    const st = b.stats.startAt; if (!st || !a.track || !b.track) return 99;
    const beatsA = D.beatOf(a, D.posOf(a, st.at)), beatsB = D.beatOf(b, st.pos); // where each deck was when B started
    const x = (((beatsA - beatsB) % 32) + 32) % 32;
    return Math.min(x, 32 - x);
  };

  const secStart = (d, sec) => { const s = d.track.sections.find(x => x.sec === sec) || d.track.sections[0]; return d.track.first + s.bar * 4 * d.track.beat; };
  async function prepare(def) {
    const mine = SC.active; // left while its songs were loading? Then the decks are no longer this lesson's to set (v5.1)
    D.stopAll(); D.reset(); D.syncLocked = false; D.vinyl = false;
    const okA = await D.load(0, def.a), okB = def.b && SC.active === mine ? await D.load(1, def.b) : true;
    if (SC.active !== mine || !okA || !okB) return false;
    D.setXf(def.xf === undefined ? (def.b ? 0.5 : 0) : def.xf);
    A.padMode = B.padMode = 'hotcue';
    if (def.pads) A.padMode = def.pads;
    if (def.playA) { D.seek(A, secStart(A, def.at || 'verse')); D.play(A); }
    if (def.b && def.synced) { D.toggleSync(B); B.sync = false; }
    if (def.playB) { D.seek(B, secStart(B, def.at || 'verse') + (def.offset || 0) * B.track.beat); D.play(B); if (def.synced) D.seek(B, D.posOf(B) + phaseFix(def.offset || 0)); }
    if (def.init) def.init(A, B);
    return true;
  }
  // seconds to move B so that it sits exactly `offset` beats behind A's beat
  function phaseFix(offset) { const w = x => { x -= Math.floor(x); return x > 0.5 ? x - 1 : x; }; return w(D.beatOf(A) - offset - D.beatOf(B)) * B.track.beat; }

  SC.say = msg => { if (SC.active) { SC.active.note = msg; O.emit('school', SC.active); } };
  SC.startLesson = async function (id) {
    const def = LESSONS.find(l => l.id === id); if (!def) return false;
    SC.stop(true);
    const mine = SC.active = { kind: 'lesson', def, step: 0, mem: {}, held: 0, note: '', loading: true, done: false, last: performance.now() };
    O.emit('school', SC.active);
    const ok = await prepare(def);
    if (SC.active !== mine) return false;
    if (!ok) { SC.stop(); return false; }
    SC.active.loading = false; O.emit('school', SC.active);
    return true;
  };
  SC.stop = function (silent) {
    const a = SC.active; SC.active = null; D.syncLocked = false;
    if (a && !a.done) D.stopAll();
    if (!silent) O.emit('school', null);
  };
  SC.nextLesson = id => { const i = LESSONS.findIndex(l => l.id === id); return i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1].id : null; };

  // ================= gigs: scored transitions =================
  const GIGS = [
    { id: 'warmup', venue: 'club', name: 'WARM-UP SLOT', a: L1, b: L0, sync: true, blurb: 'Bass house into tech house, 126 to 124 BPM. SYNC allowed.' },
    { id: 'backroom', venue: 'party', name: 'BACK ROOM', a: T_BOOM, b: T_SOUL, sync: true, blurb: 'NY boom bap into soul boom bap, both around 90 BPM. Swung beats, SYNC allowed.' },
    { id: 'peak', venue: 'club', name: 'PEAK TIME', a: L0, b: T_GARAGE, sync: false, blurb: 'Tech house into UK garage, 124 to 132 BPM. No SYNC: tempo fader and jog only.' },
    { id: 'closing', venue: 'stage', name: 'CLOSING SET', a: T_GARAGE, b: T_GRIME, sync: false, blurb: 'UK garage into grime, 132 to 140 BPM. No SYNC, a big tempo jump.' },
    { id: 'afterhours', venue: 'stage', name: 'AFTER HOURS', a: T_GRIME, b: T_TRAP, sync: true, blurb: 'Grime into trap, both at 140 BPM. The tempo is easy; the phrasing is the test.' }
  ];

  SC.GIGS = GIGS;
  SC.startGig = async function (id) {
    const def = GIGS.find(g => g.id === id); if (!def) return false;
    SC.stop(true);
    const mine = SC.active = { kind: 'gig', def, loading: true, done: false, last: performance.now(), note: '', room: { good: 0, bad: 0, cheered: false },
      m: { total: 0, overlap: 0, inTime: 0, off: 0, clash: 0, hot: 0, start: null, plays: 0, soloB: 0 } };
    O.emit('school', SC.active);
    const ok = await prepare({ a: def.a, b: def.b, playA: true, at: 'drop', xf: 0 });
    if (SC.active !== mine) return false;
    if (!ok) { SC.stop(); return false; }
    D.syncLocked = !def.sync;
    SC.active.loading = false; O.emit('school', SC.active);
    return true;
  };
  // The room reacts while you mix, in the words of the venue the gig is at on the career map: a cheer after four bars in time,
  // a heckle after 2.5 s of two drummers arguing, and a verdict when Deck A is gone. In between it says nothing.
  const gigShout = (a, kind) => { if (O.scene) O.emit('gig-shout', { kind, text: O.scene.quip(a.def.venue, kind) }); };
  function gigRoom(a, dt, both, landed) {
    const r = a.room, m = a.m, need = 16 * 60 / D.bpm(A), p = both ? D.phaseMs() : null, split = !(A.ch.low > 0.35 && B.ch.low > 0.35);
    if (landed) {
      const t = m.inTime / m.overlap;
      if (t < 0.4) gigShout(a, 'wreck'); else if (t >= 0.7 && m.overlap >= need * 0.75 && m.clash < m.overlap * 0.6) gigShout(a, 'hype');
    } else if (p !== null) { // a tempo that does not match slides through "in time" now and then, so both counts leak instead of starting over
      r.good = Math.abs(p) <= 35 && split ? r.good + dt : Math.max(0, r.good - 2 * dt);
      r.bad = Math.abs(p) > 60 ? r.bad + dt : Math.max(Math.min(0, r.bad), r.bad - dt);
      if (r.bad > 2.5) { r.bad = -6; r.good = 0; gigShout(a, 'wreck'); } // the next heckle is at least 8.5 s away
      else if (r.good > need && !r.cheered) { r.cheered = true; gigShout(a, 'streak'); }
    }
  }
  function gigTick(a, dt) {
    const m = a.m, both = D.audible(A) && D.audible(B);
    m.total += dt;
    if (B.stats.plays !== m.plays) { m.plays = B.stats.plays; if (B.playing && A.playing) m.start = SC.phraseDist(A, B); }
    if (both) {
      m.overlap += dt;
      const p = D.phaseMs(); if (p !== null && Math.abs(p) <= 35) m.inTime += dt; else if (p !== null) m.off += p > 0 ? dt : -dt; // which way B was off: behind counts up, ahead counts down
      if (A.ch.low > 0.35 && B.ch.low > 0.35) m.clash += dt;
    }
    if (D.level(2) > 1.35) m.hot += dt;
    const aGone = !D.audible(A), bOn = D.audible(B), solo = aGone && bOn && m.overlap > 1.5;
    gigRoom(a, dt, both, solo && !m.soloB);
    m.soloB = solo ? m.soloB + dt : 0;
    const ended = !A.playing && D.posOf(A) >= A.buf.duration - 0.3;
    if (m.soloB > 1.6 || (ended && m.total > 2)) SC.finishGig();
  }
  SC.gigHint = function () {
    const a = SC.active; if (!a || a.kind !== 'gig') return '';
    const m = a.m, both = D.audible(A) && D.audible(B), p = D.phaseMs();
    if (!B.playing && m.overlap === 0) return 'Deck A is live. Get B ready' + (a.def.sync ? ' (SYNC is allowed)' : ' (match the tempo by hand)') + ', then start it on bar 1 of a phrase.';
    if (B.playing && !both && m.overlap === 0) return (p !== null && Math.abs(p) > 35 ? 'B is ' + Math.round(Math.abs(p)) + ' ms ' + (p > 0 ? 'late: nudge it forward.' : 'early: nudge it back.') : 'B is in time.') + ' Bring it in with the crossfader.';
    if (both) return (p !== null && Math.abs(p) > 35 ? 'Beats are drifting (' + Math.round(Math.abs(p)) + ' ms). Nudge B. ' : '') + (A.ch.low > 0.35 && B.ch.low > 0.35 ? 'Two basslines are clashing: swap the LOWs.' : 'Blend, then take Deck A out.');
    return 'Finish on Deck B alone, with its EQ and filter back to normal.';
  };
  // What each mistake cost in points, dearest first. Costs and score add up to 100, so the first one is the one thing to fix.
  SC.gigFixes = function (def, m, s) {
    if (!m.overlap) return [{ id: 'none', cost: 100 - s.total, text: 'Deck B never got into the mix. Start it while A is still playing, then slide the crossfader to the middle.' }];
    const sec = x => (x > 0 && x < 1 ? 'under 1' : Math.round(x)) + ' s', e = s.end, n = Math.round(m.start), lean = m.off / Math.max(0.01, m.overlap - m.inTime), out = [];
    const add = (id, cost, text) => { if (cost >= 3) out.push({ id, cost: Math.round(cost), text }); };
    add('short', (0.35 * s.inTime + 0.2 * s.split) * (1 - s.enough), 'A and B only shared the floor for ' + sec(m.overlap) + '. Give them ' + Math.ceil(s.need) + ' s (4 bars) before you take A out.');
    add('beat', 0.35 * (100 - s.inTime), def.sync ? 'In time for ' + sec(m.inTime) + ' of ' + sec(m.overlap) + '. SYNC is allowed here: press it on Deck B before you start it. No shame, it’s what the button is for.'
      : lean > 0.7 ? 'Deck B sat behind the beat. Nudge it forward until the beat marks line up.' : lean < -0.7 ? 'Deck B ran ahead of the beat. Nudge it back until the beat marks line up.'
      : 'The beats drifted apart: shoes in a tumble dryer. Match the two BPM readouts first, then nudge.');
    add('phrase', 0.2 * (100 - s.phrase), m.start === null ? 'Start Deck B while A is still playing, before you bring it in.' : (n <= 16 ? 'Deck B came in ' + n + ' beat' + (n > 1 ? 's' : '') + ' off the phrase. ' : '') + 'Watch A’s bar counter roll over from 8 to 1 and press PLAY right there.');
    add('bass', 0.2 * (100 - s.split), 'Two basslines fought for ' + sec(m.clash) + ' of ' + sec(m.overlap) + '. Bring B in with its LOW down, then swap: A’s LOW down, B’s LOW up.');
    add('finish', 0.15 * (100 - s.finish), !e.b ? 'The mix ended without Deck B. Leave it playing, with the crossfader on its side.' : e.a ? 'Deck A was still in at the end. Slide the crossfader all the way to B.'
      : 'Deck B finished with its LOW ' + (e.low < 0.5 ? 'down. Bring the bass back' : 'boosted. Put it back in the middle') + ' before A is gone.');
    add('levels', 0.1 * (100 - s.levels), 'The master was in the red for ' + sec(m.hot) + '. Keep GAIN in the middle and go easy on EQ boosts.');
    const next = GIGS[GIGS.indexOf(def) + 1];
    return out.length ? out.sort((x, y) => y.cost - x.cost) : [{ id: 'clean', cost: 0, text: 'Nothing to fix. ' + (next ? 'Next: ' + next.name + (next.sync ? '.' : ', no SYNC.') : 'You’re allowed to be smug. Next: CLUB NIGHT.') }];
  };
  SC.finishGig = function () {
    const a = SC.active; if (!a || a.kind !== 'gig' || a.done) return null;
    a.done = true;
    const m = a.m, need = 16 * 60 / D.bpm(A), enough = Math.min(1, m.overlap / need); // a blend should last at least 16 beats
    const inTime = m.overlap > 0 ? m.inTime / m.overlap * 100 : 0, split = m.overlap > 0 ? (1 - m.clash / m.overlap) * 100 : 0;
    const beat = inTime * enough, bass = split * enough;
    const phrase = m.start === null ? 0 : O.clamp(100 - Math.max(0, m.start - 0.5) * 35, 0, 100);
    const levels = 100 - Math.min(100, m.hot / Math.max(1, m.total) * 500);
    const end = { a: D.audible(A), b: D.audible(B), low: B.ch.low, filter: B.ch.filter };
    const finish = (end.b ? 40 : 0) + (near(end.low, 0.5, 0.1) ? 20 : 0) + (near(end.filter, 0.5, 0.04) ? 15 : 0) + (!end.a ? 25 : 0);
    const total = Math.round(0.35 * beat + 0.2 * phrase + 0.2 * bass + 0.1 * levels + 0.15 * finish);
    const grade = total >= 90 ? 'S' : total >= 80 ? 'A' : total >= 65 ? 'B' : total >= 50 ? 'C' : 'PRACTICE';
    const fixes = SC.gigFixes(a.def, m, { need, enough, inTime, split, phrase, levels, finish, end, total }), tip = fixes[0], tips = fixes.filter(f => f.cost).map(f => f.text);
    const old = SC.progress.gigs[a.def.id], best = !old || total > old.score;
    if (best) { SC.progress.gigs[a.def.id] = { score: total, grade }; persist(); }
    a.result = { id: a.def.id, name: a.def.name, total, grade, best, parts: { beat: Math.round(beat), phrase: Math.round(phrase), bass: Math.round(bass), levels: Math.round(levels), finish: Math.round(finish) }, overlap: m.overlap, tip, tips };
    D.syncLocked = false;
    O.emit('gig-result', a.result); O.emit('school', a);
    return a.result;
  };

  // ================= beat-making lessons (Beats tab) =================
  const has = (pad, steps) => { const ev = BP.pattern().events; return steps.every(s => ev.some(e => e.pad === pad && Math.round(e.step) % 16 === s)); };
  const sig = p => p.events.map(e => e.pad + ':' + Math.round(e.step)).sort().join(',');
  const BEAT_LESSONS = [
    { id: 'four', name: 'FOUR ON THE FLOOR', clear: true, steps: [
      { t: 'Tap pad 1 (KICK, bottom left) to select it.', ok: () => BP.sel === 0 },
      { t: 'In STEPS, switch on steps 1, 5, 9 and 13. That is a kick on every beat.', ok: () => has(0, [0, 4, 8, 12]) },
      { t: 'Press PLAY and listen to your kick pattern loop.', ok: () => BP.playing }] },
    { id: 'backbeat', name: 'BACKBEAT + HATS', steps: [
      { t: 'Tap pad 2 (SNARE) to select it, then switch on steps 5 and 13: the backbeat, on beats 2 and 4.', ok: () => has(1, [4, 12]) },
      { t: 'Tap pad 3 (HAT) and switch on every odd step: 1, 3, 5, 7, 9, 11, 13, 15.', ok: () => has(2, [0, 2, 4, 6, 8, 10, 12, 14]) },
      { t: 'That is a full drum beat. Press PLAY if it is not already running.', ok: () => BP.playing }] },
    { id: 'finger', name: 'FINGER DRUMMING', steps: [
      { t: 'Press PLAY so the pattern and metronome run.', ok: () => BP.playing },
      { t: 'Play along by hand: KICK (pad 1) on beats 1 and 3, SNARE (pad 2) on beats 2 and 4. Land 8 hits on the beat.', count: m => (m.good || 0) + ' / 8 on the beat', ok: (m) => (m.good || 0) >= 8 }] },
    { id: 'record', name: 'RECORD A TAKE', steps: [
      { t: 'Press REC. You get a one-bar count-in if the sequencer is stopped.', ok: () => BP.rec },
      { t: 'Play any pads. Each hit is recorded and snapped to the grid. Record at least 4 hits.', count: m => Math.max(0, BP.pattern().events.length - m.n0) + ' / 4 recorded', enter: m => { m.n0 = BP.pattern().events.length; }, ok: m => BP.pattern().events.length - m.n0 >= 4 },
      { t: 'Press REC again to stop recording. Your take keeps looping.', ok: () => !BP.rec }] },
    { id: 'repeat', name: 'NOTE REPEAT + SWING', steps: [
      { t: 'Tap NOTE RPT until it reads 1/16.', ok: () => BP.noteRepeat === 16 },
      { t: 'Hold the HAT pad (pad 3): it rolls for as long as you hold. Get 8 repeats.', count: m => Math.min(8, m.rolls || 0) + ' / 8 repeats', ok: m => (m.rolls || 0) >= 8 },
      { t: 'Turn NOTE RPT off, then open MODES and raise SWING to 60% or more. Swing delays every other 16th for a lazier feel.', ok: () => !BP.noteRepeat && BP.swing >= 60 }] },
    { id: 'levels16', name: '16 LEVELS BASSLINE', steps: [
      { t: 'Tap pad 13 (bottom-left of the top row) to select the bass sound.', ok: () => BP.sel === 12 },
      { t: 'Open MODES and switch on 16 LEVELS. Now all 16 pads play that one sound at different pitches.', ok: () => BP.levels16 },
      { t: 'Play a bassline: hit 4 different pads.', count: m => Object.keys(m.pads || {}).length + ' / 4 notes', ok: m => Object.keys(m.pads || {}).length >= 4 },
      { t: 'Switch 16 LEVELS off again.', ok: () => !BP.levels16 }] },
    { id: 'arrange', name: 'PATTERNS A–D', steps: [
      { t: 'In STEPS, press COPY to copy this pattern into the next slot.', enter: (m, k) => { k.cur = BP.cur; }, ok: (m, k) => { const next = 'ABCD'[('ABCD'.indexOf(k.cur) + 1) % 4]; return BP.pattern().events.length > 0 && sig(BP.patterns[next]) === sig(BP.patterns[k.cur]); } },
      { t: 'Tap the next pattern letter to switch to the copy. While playing, the switch waits for the bar line.', ok: (m, k) => BP.cur !== k.cur },
      { t: 'Change the copy: add or remove any step. Now you have a verse and a variation.', enter: m => { m.sig = sig(BP.pattern()); }, ok: m => sig(BP.pattern()) !== m.sig }] }
  ];
  SC.BEAT_LESSONS = BEAT_LESSONS;
  SC.startBeat = function (id) {
    const def = BEAT_LESSONS.find(l => l.id === id); if (!def) return false;
    if (['dusty', 'club', 'midnight'].indexOf(BP.kit) < 0) BP.setKit('dusty');
    if (def.clear && BP.pattern().events.length) BP.clear();
    if (BP.levels16) BP.setLevels16(false);
    SC.beatActive = { def, step: 0, mem: {}, keep: {}, done: false }; // mem resets every step, keep lasts the lesson
    const st = def.steps[0]; if (st.enter) st.enter(SC.beatActive.mem, SC.beatActive.keep);
    O.emit('beat-school', SC.beatActive);
    return true;
  };
  SC.stopBeat = function () { SC.beatActive = null; O.emit('beat-school', null); };
  // Live pad hits: timing against the sequencer grid (finger drumming) and which pads were played.
  const padDown = BP.padDown;
  BP.padDown = function (i, perfMs) {
    const a = SC.beatActive;
    if (a && !a.done && !SC.paused && E.isRunning()) {
      const m = a.mem;
      (m.pads = m.pads || {})[i] = 1;
      if (BP.playing && (i === 0 || i === 1)) {
        const t = E.heard(perfMs), beat = 60 / BP.bpm, x = (t - BP.origin) / beat, n = Math.round(x), err = Math.abs(x - n) * beat;
        const want = ((n % 2) + 2) % 2; // even beats (1, 3) = kick, odd beats (2, 4) = snare
        if (err < 0.075 && want === i) m.good = (m.good || 0) + 1;
      }
    }
    return padDown.apply(this, arguments);
  };
  O.on('bp-hit', h => { const a = SC.beatActive; if (a && !a.done && !SC.paused && BP.noteRepeat && BP.held && BP.held.size && h.pad === 2) a.mem.rolls = (a.mem.rolls || 0) + 1; });

  // ================= beat challenges: recreate a beat by ear =================
  const CH = (kit, bpm, swing, target) => ({ kit, bpm, swing, target });
  const BEAT_CHALLENGES = [
    Object.assign({ id: 'boombap', name: 'BOOM BAP BREAK', hint: 'Kick, snare and eighth-note hats, with a lazy swing.' }, CH('dusty', 88, 58, { 0: [0, 3, 10, 11], 1: [4, 12], 2: [0, 2, 4, 6, 8, 10, 12, 14] })),
    Object.assign({ id: 'soul', name: 'SOUL CLAP', hint: 'Snare and clap land together. Tambourine on the eighths.' }, CH('dusty', 96, 54, { 0: [0, 6, 8, 10], 1: [4, 12], 6: [4, 12], 10: [0, 2, 4, 6, 8, 10, 12, 14] })),
    Object.assign({ id: 'house', name: 'FOUR TO THE FLOOR', hint: 'Kick on every beat, clap on 2 and 4, open hat on every offbeat.' }, CH('club', 126, 50, { 0: [0, 4, 8, 12], 1: [4, 12], 3: [2, 6, 10, 14], 7: [1, 3, 5, 7, 9, 11, 13, 15] })),
    Object.assign({ id: 'trap', name: 'HALF-TIME TRAP', hint: 'One snare, on beat 3. The hats roll at the end of the bar.' }, CH('midnight', 140, 50, { 4: [0, 7, 10], 1: [8], 5: [8], 2: [0, 2, 4, 6, 8, 10, 12, 13, 14, 15] }))
  ];
  SC.BEAT_CHALLENGES = BEAT_CHALLENGES; SC.challenge = null;
  const tgtSet = def => { const out = new Set(); for (const pad of Object.keys(def.target)) for (const st of def.target[pad]) out.add(pad + ':' + st); return out; };
  // How close the player's pattern is to the target, 0-100 (shared hits over all hits in either).
  SC.challengeMatch = function () {
    const c = SC.challenge; if (!c) return 0;
    const want = tgtSet(c.def), have = new Set(BP.pattern().events.map(e => e.pad + ':' + (Math.round(e.step) % 16)));
    let both = 0; for (const k of have) if (want.has(k)) both++;
    const all = new Set([...want, ...have]).size;
    return all ? Math.round(100 * both / all) : 0;
  };
  SC.startChallenge = async function (id) {
    const def = BEAT_CHALLENGES.find(x => x.id === id); if (!def) return false;
    if (SC.challenge) SC.stopChallenge(true);
    if (SC.beatActive) SC.stopBeat();
    if (BP.playing) BP.stop();
    SC.challenge = { def, backup: { kit: BP.kit, bpm: BP.bpm, swing: BP.swing, slot: BP.cur, pattern: JSON.parse(JSON.stringify(BP.pattern())) }, plays: 0, result: null };
    BP.setKit(def.kit); BP.setBpm(def.bpm); BP.setSwing(def.swing);
    BP.patterns[BP.cur] = { bars: 1, events: [] }; BP.setSwing(def.swing); // (setSwing saves and redraws)
    await BP.loadKit();
    O.emit('beat-school', null);
    return true;
  };
  SC.listenChallenge = async function () {
    const c = SC.challenge; if (!c) return false;
    if (!(await E.ensureRunning())) { O.emit('needs-audio', 'beats'); return false; }
    if (BP.playing) BP.stop();
    await BP.loadKit();
    const unit = 60 / c.def.bpm / 4, sw = (c.def.swing / 100 - 0.5) * 2 * unit, t0 = E.ctx.currentTime + 0.12;
    for (let rep = 0; rep < 2; rep++) for (const pad of Object.keys(c.def.target)) for (const st of c.def.target[pad]) O.synth.kit(E.ctx, E.nodes.sampler, c.def.kit, Number(pad), t0 + (rep * 16 + st) * unit + (st % 2 ? sw : 0), { vel: 0.9 });
    c.plays++; c.until = performance.now() + (32 * unit + 0.2) * 1000;
    O.emit('beat-school', null);
    return true;
  };
  SC.checkChallenge = function () {
    const c = SC.challenge; if (!c) return null;
    const score = SC.challengeMatch(), stars = score >= 100 ? 3 : score >= 85 ? 2 : score >= 65 ? 1 : 0, old = SC.progress.challenges[c.def.id];
    if (!old || score > old.score) { SC.progress.challenges[c.def.id] = { score, stars }; persist(); }
    const want = tgtSet(c.def), have = new Set(BP.pattern().events.map(e => e.pad + ':' + (Math.round(e.step) % 16)));
    let missing = 0, extra = 0; for (const k of want) if (!have.has(k)) missing++; for (const k of have) if (!want.has(k)) extra++;
    c.result = { id: c.def.id, score, stars, missing, extra };
    O.emit('challenge-result', c.result); O.emit('beat-school', null);
    return c.result;
  };
  // restore: put the player's own pattern, kit, tempo and swing back
  SC.stopChallenge = function (restore) {
    const c = SC.challenge; if (!c) return; SC.challenge = null;
    if (BP.playing) BP.stop();
    if (restore !== false) { const b = c.backup; BP.patterns[b.slot] = b.pattern; BP.setKit(b.kit); BP.setBpm(b.bpm); BP.setSwing(b.swing); }
    O.emit('beat-school', null);
  };

  // ================= step runner =================
  SC.tick = function () {
    if (SC.paused) { if (SC.active) SC.active.last = performance.now(); return; } // "Show me how" is doing the move: it does not count (js/show.js)
    const now = performance.now();
    const a = SC.active;
    if (a && !a.loading && !a.done) {
      const dt = Math.min(0.25, (now - a.last) / 1000); a.last = now;
      if (a.kind === 'gig') gigTick(a, dt);
      else if (a.kind === 'night') O.night.tick(a, dt);
      else {
        // keep the lesson's music going: loop back before the drums-only outro
        for (const d of D.decks) if (d.playing && d.track && a.def.id !== 'mix') { const w = D.where(d); if (w && w.sec === 'mixout') D.seek(d, secStart(d, 'verse')); }
        const st = a.def.steps[a.step];
        if (st.ok(A, B, a.mem)) { a.held += dt; } else a.held = 0;
        if (a.held > (st.hold || 0) && (st.hold || st.ok(A, B, a.mem))) {
          a.step++; a.mem = {}; a.held = 0; a.note = '';
          if (a.step >= a.def.steps.length) { a.done = true; SC.progress.mix[a.def.id] = 1; persist(); }
          O.emit('school', a);
        }
      }
    }
    const b = SC.beatActive;
    if (b && !b.done) {
      const st = b.def.steps[b.step];
      if (st.ok(b.mem, b.keep)) {
        b.step++; b.mem = {};
        if (b.step >= b.def.steps.length) { b.done = true; SC.progress.beat[b.def.id] = 1; persist(); }
        else if (b.def.steps[b.step].enter) b.def.steps[b.step].enter(b.mem, b.keep);
        O.emit('beat-school', b);
      }
    }
  };
  SC.resetProgress = function () { SC.progress = { mix: {}, gigs: {}, beat: {}, night: null, challenges: {} }; persist(); };
})();
