/* ORBIT DJ — live-show scene behind the highway (both themes).
 * Grunge Arcade (v4.10) shows the DJ himself on stage, behind his decks, in a venue that improves with the career.
 * Cyber Aero: you are the DJ, and in front of you is the room you are playing to: your friends on the couch at the crib,
 * then a house party, a club and a festival crowd. They react to how the set is going (the crowd meter),
 * and the first time you lock into a streak everyone goes "OHHHH". All of it is drawn in code: original art,
 * no assets from any other game.
 * Grunge Arcade: dim, warm, hazy rooms. Cyber Aero (v4.3.1): the same rooms as glossy sky-blue spaces —
 * a window with clouds, a glass couch, orb lights, balloons, an LED wall, a grid floor and rising bubbles.
 * Since v4.11 (Grunge) and v4.13 (Aero) each venue is a generated picture with the DJ in it (see ART below);
 * the drawn rooms are the fallback when a picture is missing.
 */
(function () {
  'use strict';
  const O = window.ORBIT, clamp = O.clamp;
  const ROOMS = [
    { id: 'crib', wall: ['#1c1511', '#2b1d15'], wash: ['#ffb23a', '#46e0a0'], people: 3, couch: true },
    { id: 'party', wall: ['#1b1020', '#2c1632'], wash: ['#ff2d87', '#ffb23a'], people: 6, lights: true },
    { id: 'club', wall: ['#06121a', '#0b2a2e'], wash: ['#24e2ff', '#ff2d87'], people: 13, beams: true },
    { id: 'stage', wall: ['#120c1c', '#2a1b10'], wash: ['#ffd21a', '#24e2ff'], people: 18, beams: true, rows: 2 }
  ];
  // Cyber Aero colours for the same rooms
  const AERO = {
    crib: { wall: ['#0d5797', '#1b86c2'], wash: ['#7dffb8', '#5ff6ff'] },
    party: { wall: ['#0b3c80', '#2063ae'], wash: ['#ff6ad5', '#5ff6ff'] },
    club: { wall: ['#021d42', '#053a68'], wash: ['#5ff6ff', '#c4a2ff'] },
    stage: { wall: ['#03285a', '#0a5690'], wash: ['#fff27a', '#5ff6ff'] }
  };
  const HOODIES = ['#6b7a3a', '#7a4468', '#3f6676', '#8a5a2c', '#51508a', '#2f7a5c'];
  const HOODIES_AERO = ['#35c8f0', '#a98cf0', '#5fe0a4', '#4a8fe8', '#f07ccc', '#7fd8f0'];
  // What the room shouts, per venue. Lines have to work in both themes and stay under about 20 characters (one bubble on an upright phone).
  const QUIPS = {
    crib: { rough: ['bro. what is this', 'is it plugged in?', 'pass the aux', '…you good?'], hype: ['RUN IT BACK!', 'AYOOO'], streak: ['wait, you can DJ?', 'who taught you that'], fail: ['we’re getting food'], win: ['one more. ONE MORE.'], wreck: ['that’s TWO songs', 'pass the headphones'] },
    party: { rough: ['who invited the DJ', 'my cousin DJs too', 'is this the intro?', 'got any bangers?'], hype: ['WHO IS THIS?!', 'TURN IT UP!'], streak: ['drink DOWN. dancing.', 'neighbours can wait'], fail: ['anyone got a speaker?'], win: ['nobody’s going home'], wreck: ['is that two songs?', 'pick ONE song', 'the dog just left'] },
    club: { rough: ['I’ll be at the bar', 'checking coats…', 'still soundcheck?', 'BOOO'], hype: ['LET’S GO!', 'HANDS UP!'], streak: ['TUNE!', 'RELOAD!'], fail: ['*lights come on*'], win: ['ONE MORE TUNE!'], wreck: ['ONE AT A TIME!', 'was that on purpose?', 'my drink is shaking'] },
    stage: { rough: ['we queued for this?', 'which stage is this?', 'next DJ!', 'BOOO'], hype: ['OPEN IT UP!', 'AYOOO'], streak: ['I’M FILMING THIS', 'BEST SET ALL DAY'], fail: ['*finds other stage*'], win: ['ONE MORE TUNE!'], wreck: ['MIND THE GAP!', 'is that both stages?', 'blame the monitors'] }
  };
  const DIAL = 68; // px kept clear on the right for the HYPE dial over the venue pictures
  const SHORT = 70; // px. In a strip this low (a phone held sideways) a shout sits at the very top, so the streak callout has the room under it (ui.js, .short-band)
  const quips = () => QUIPS[roomFor(O.game).id];
  const quip = (room, kind) => pick(QUIPS[room][kind]); // one line for a Mix gig, where there is no set running (js/school.js)
  const S = { set: null, aha: false, ahaAt: -1e9, flashAt: -1e9, bubble: null, missRun: 0, quipAt: -1e9, n: 0 };
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')'; };
  const pick = arr => arr[(S.n++) % arr.length];
  const rrect = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else c.rect(x, y, w, h); };

  function roomFor(G) {
    if (G.drill) return ROOMS[0]; // the tutorial happens at the crib
    if (G.custom) { const st = O.music.resolve(G.custom.style || 'house'); return ROOMS[st === 'boombap' ? 0 : st === 'soul' ? 1 : st === 'dubstep' || st === 'trap' ? 3 : 2]; }
    return ROOMS[clamp(G.stage || 0, 0, 3)];
  }
  function say(text, ms) { S.bubble = { text, at: performance.now(), ms: ms || 2200, who: S.n % 3 }; S.quipAt = performance.now(); }
  // The "aha": the first ×2 of a set. Returns true the first time so the caller can show its call to action.
  function aha() {
    if (S.aha) return false;
    S.aha = true; S.ahaAt = performance.now(); say('OHHHH', 2600);
    return true;
  }

  O.on('judge', j => {
    const G = O.game; if (G.state !== 'running') return;
    if (j.kind === 'miss' || j.kind === 'off') { if (++S.missRun === 4 && performance.now() - S.quipAt > 5000) say(pick(quips().rough)); }
    else { S.missRun = 0; if (j.kind === 'perfect') S.flashAt = performance.now(); }
  });
  O.on('judge', j => { if (j.drop && O.game.state === 'running') { S.flashAt = performance.now(); say(pick(quips().hype)); } }); // landing the drop sets the room off
  O.on('hype', h => { if (h.type === 'on') { S.flashAt = performance.now(); say(pick(quips().hype)); } });
  O.on('streak', n => { if (n >= 50) say(pick(quips().streak)); });
  O.on('finish', r => { const q = quips(); if (r && r.failed) say(q.fail[0], 4000); else if (O.game.crowd > 0.7) say(q.win[0], 4000); });

  // o: { bob, slump, up, wow, cap, ember, phone, gloss, rim, t, skin }
  function person(c, x, y, r, col, o) {
    const hy = y - r * 2.1 - o.bob + o.slump, ink = o.gloss ? '#062447' : '#17131a';
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * 1.55, r * 1.5, 0, Math.PI, 0); c.fill(); // shoulders
    if (o.up) { // arms in the air
      c.strokeStyle = col; c.lineWidth = Math.max(2, r * 0.5); c.lineCap = 'round';
      for (const s of [-1, 1]) { const w = Math.sin(o.t * 6 + x) * r * 0.25; c.beginPath(); c.moveTo(x + s * r * 1.2, y - r * 0.9); c.lineTo(x + s * r * 1.7 + w, hy - r * 1.2); c.stroke(); }
    }
    c.fillStyle = o.skin; c.beginPath(); c.arc(x, hy, r, 0, Math.PI * 2); c.fill();
    if (o.cap === 1) { c.fillStyle = col; c.beginPath(); c.arc(x, hy - r * 0.15, r * 1.02, Math.PI, 0); c.fill(); } // beanie
    else if (o.cap === 2) { c.fillStyle = o.gloss ? '#0a1f3a' : '#17131a'; c.beginPath(); c.arc(x, hy - r * 0.2, r * 1.35, Math.PI * 0.95, Math.PI * 0.05); c.fill(); } // big hair
    if (o.rim) { c.strokeStyle = o.rim; c.lineWidth = 1.2; c.beginPath(); c.arc(x, hy, r, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } // backlit silhouette
    if (o.gloss) { c.fillStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.ellipse(x - r * 0.35, hy - r * 0.5, r * 0.38, r * 0.2, -0.5, 0, Math.PI * 2); c.fill(); } // glossy highlight
    if (r >= 5) { // face
      c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 1.2;
      for (const s of [-1, 1]) {
        if (o.wow) { c.beginPath(); c.arc(x + s * r * 0.38, hy - r * 0.05, r * 0.17, 0, Math.PI * 2); c.fill(); }
        else if (o.slump > 0.5) { c.beginPath(); c.moveTo(x + s * r * 0.38 - r * 0.18, hy); c.lineTo(x + s * r * 0.38 + r * 0.18, hy); c.stroke(); }
        else { c.beginPath(); c.arc(x + s * r * 0.38, hy - r * 0.05, r * 0.11, 0, Math.PI * 2); c.fill(); }
      }
      if (o.wow) { c.beginPath(); c.ellipse(x, hy + r * 0.48, r * 0.2, r * 0.26, 0, 0, Math.PI * 2); c.fill(); }
      else { c.beginPath(); c.arc(x, hy + r * 0.3, r * 0.32, o.slump > 0.5 ? Math.PI * 1.15 : 0.15 * Math.PI, o.slump > 0.5 ? Math.PI * 1.85 : 0.85 * Math.PI); c.stroke(); }
    }
    if (o.ember) { // one of them is holding a lit one; a thin wisp drifts up
      const ex = x + r * 1.5, ey = hy + r * 0.5, glow = 0.55 + 0.45 * Math.sin(o.t * 0.9);
      c.strokeStyle = '#e9e2d0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + r * 0.7, hy + r * 0.45); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = hexA('#ff7a1a', glow); c.beginPath(); c.arc(ex, ey, 1.8 + glow, 0, Math.PI * 2); c.fill();
      for (let k = 0; k < 4; k++) { const q = (o.t * 0.25 + k / 4) % 1; c.fillStyle = 'rgba(220,235,220,' + (0.16 * (1 - q)).toFixed(3) + ')'; c.beginPath(); c.arc(ex + Math.sin(q * 5 + k) * 4, ey - q * r * 4.5, 2 + q * 5, 0, Math.PI * 2); c.fill(); }
    }
    if (o.phone) { // Aero: one of them is on their phone… until the set gets good and it goes up to film you
      const up = o.phone === 2, sd = up ? -1 : 1, px = x + sd * r * (up ? 1.8 : 1.1), py = up ? hy - r * 1.7 : y - r * 1.15, pw = r * 0.62, ph = r * 1.05;
      c.strokeStyle = col; c.lineWidth = Math.max(2, r * 0.45); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + sd * r * 1.1, y - r * 0.8); c.lineTo(px, py + ph * 0.4); c.stroke();
      c.fillStyle = '#0a1f3a'; rrect(c, px - pw / 2, py - ph / 2, pw, ph, r * 0.15); c.fill();
      c.fillStyle = up ? '#e8ffff' : '#5ff6ff'; rrect(c, px - pw / 2 + 1, py - ph / 2 + 1, pw - 2, ph - 2, r * 0.1); c.fill();
      if (up) { c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(px, py - ph * 0.22, Math.max(1, r * 0.12), 0, Math.PI * 2); c.fill(); } // recording
      const gl = c.createRadialGradient(px, py, 0, px, py, r * 2.2); gl.addColorStop(0, 'rgba(160,250,255,.28)'); gl.addColorStop(1, 'rgba(160,250,255,0)');
      c.fillStyle = gl; c.fillRect(px - r * 2.2, py - r * 2.2, r * 4.4, r * 4.4);
    }
    return hy;
  }


  // ---------- Grunge Arcade (v4.10): the DJ on stage ----------
  // An original character, drawn in code: a stocky DJ behind two decks and a mixer. The room behind him is the venue,
  // and it gets better as the career moves on: a basement, a warehouse party, a club, the main stage. His kit and
  // his clothes move up with it.
  const OUTFIT = [
    { top: ['#3b4a2c', '#232d1a'], tee: '#d9d2c2', hat: 'beanie', hatCol: '#7a2f2a', shades: false, trim: null },
    { top: ['#7a2424', '#4a1414'], tee: '#111014', hat: 'cap', hatCol: '#17151a', shades: false, trim: null },
    { top: ['#26252c', '#131217'], tee: '#f4efe6', hat: 'cap', hatCol: '#c6ff1a', shades: true, trim: '#ff2d87' },
    { top: ['#1a1a22', '#0c0c10'], tee: '#111014', hat: 'cap', hatCol: '#f4efe6', shades: true, trim: '#ffd21a' }
  ];
  const SKIN = ['#c98f62', '#8f5d3c'], INK = '#0a0809';
  function speaker(c, x, y, w, h, tone) {
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, tone || '#2c2930'); g.addColorStop(1, '#0f0e12');
    rrect(c, x, y, w, h, Math.min(3, w * 0.08)); c.fillStyle = g; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
    const r1 = Math.min(w * 0.36, h * 0.3), r2 = r1 * 0.5;
    for (const [cy, r] of [[y + h * 0.62, r1], [y + h * 0.2, r2]]) {
      c.beginPath(); c.arc(x + w / 2, cy, r, 0, Math.PI * 2); c.fillStyle = '#060507'; c.fill(); c.lineWidth = Math.max(1, r * 0.22); c.strokeStyle = '#3d3a44'; c.stroke();
      c.beginPath(); c.arc(x + w / 2, cy, r * 0.34, 0, Math.PI * 2); c.fillStyle = '#2a2730'; c.fill();
    }
  }
  function truss(c, x0, x1, y, hgt) {
    c.strokeStyle = 'rgba(190,194,204,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.moveTo(x0, y + hgt); c.lineTo(x1, y + hgt);
    for (let x = x0, k = 0; x < x1; x += hgt * 1.4, k++) { c.moveTo(x, k % 2 ? y : y + hgt); c.lineTo(Math.min(x1, x + hgt * 1.4), k % 2 ? y + hgt : y); }
    c.stroke();
  }
  function planet(c, x, y, r, col, lw) { // ORBIT's own mark
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(x, y, r * 1.75, r * 0.5, -0.35, 0, Math.PI * 2); c.stroke();
  }
  function venueWall(c, W, g, lvl, o) {
    const band = g.horizon - g.top, u = band / 10, cx = W / 2, top = g.top, fy = g.horizon, [w0, w1] = o.wash;
    if (lvl === 0) { // basement: brick, a pipe, a bare bulb, spray paint, crates of records
      c.strokeStyle = 'rgba(0,0,0,.38)'; c.lineWidth = 1; c.beginPath();
      for (let r = 0, y = top + u * 0.9; y < fy; y += u * 0.9, r++) { c.moveTo(0, y); c.lineTo(W, y); for (let x = (r % 2) * u * 1.3; x < W; x += u * 2.6) { c.moveTo(x, y); c.lineTo(x, y + u * 0.9); } }
      c.stroke();
      let pg = c.createLinearGradient(0, top + u * 0.5, 0, top + u * 1.3); pg.addColorStop(0, '#6d6a70'); pg.addColorStop(1, '#232126'); c.fillStyle = pg; c.fillRect(0, top + u * 0.5, W, u * 0.8);
      c.fillStyle = '#18161a'; for (const x of [0.22, 0.61, 0.9]) c.fillRect(W * x, top + u * 0.35, u * 0.5, u * 1.1);
      const sx = W * 0.2, sy = top + band * 0.52; c.lineCap = 'round'; // spray paint: the mark, a scribble and drips
      planet(c, sx, sy, u * 1.3, hexA(w1, 0.55), u * 0.32);
      c.strokeStyle = hexA(w1, 0.45); c.lineWidth = u * 0.16; c.beginPath(); c.moveTo(sx - u * 0.6, sy + u * 1.2); c.lineTo(sx - u * 0.6, sy + u * 2.6); c.moveTo(sx + u * 0.9, sy + u * 1.0); c.lineTo(sx + u * 0.9, sy + u * 1.9); c.stroke();
      c.strokeStyle = hexA('#ff2d87', 0.5); c.lineWidth = u * 0.3; c.beginPath(); const zx = W * 0.74, zy = top + band * 0.42;
      c.moveTo(zx, zy + u); c.lineTo(zx + u * 0.9, zy - u * 0.6); c.lineTo(zx + u * 1.5, zy + u * 0.8); c.lineTo(zx + u * 2.4, zy - u * 0.8); c.lineTo(zx + u * 3, zy + u * 0.6); c.stroke(); c.lineCap = 'butt';
      const bx = cx - Math.min(W * 0.33, u * 9), by = top + u * 3.2 + Math.sin(o.t * 0.7) * u * 0.1; // the bulb
      c.strokeStyle = '#111'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, top + u * 1.3); c.lineTo(bx, by); c.stroke();
      const bg = c.createRadialGradient(bx, by, 0, bx, by, band * 0.9); bg.addColorStop(0, 'rgba(255,214,140,' + (0.42 + 0.2 * o.crowd) + ')'); bg.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = bg; c.fillRect(bx - band, top, band * 2, band);
      c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(bx, by + u * 0.3, u * 0.38, 0, Math.PI * 2); c.fill();
      for (const [x, n] of [[cx - Math.min(W * 0.44, u * 12.5), 2], [cx + Math.min(W * 0.3, u * 8.2), 1]]) for (let k = 0; k < n; k++) { // milk crates of records
        const cw = u * 3, chh = u * 2, y = fy - (k + 1) * chh; c.fillStyle = k ? '#31445c' : '#5c3a31'; c.fillRect(x, y, cw, chh); c.strokeStyle = INK; c.lineWidth = 1.2; c.strokeRect(x, y, cw, chh);
        const cols = ['#e2b08a', '#24e2ff', '#f4efe6', '#ff2d87', '#c6ff1a', '#8a8f9c']; for (let i = 0; i < 7; i++) { c.fillStyle = cols[(i + k * 2) % 6]; c.fillRect(x + u * 0.3 + i * u * 0.35, y + u * 0.25, u * 0.22, chh - u * 0.5); }
        c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, y + chh * 0.55, cw, u * 0.25);
      }
      speaker(c, cx + Math.min(W * 0.3, u * 8.2), fy - u * 5, u * 3, u * 3, '#4a3a2c');
    } else if (lvl === 1) { // warehouse party: tall windows, bunting, string lights, a PA on stands
      for (const x of [0.06, 0.24, 0.66, 0.84]) { const wx = W * x, ww = W * 0.1, wy = top + u * 1.4, wh = u * 4.6; const wg = c.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, '#2a2e52'); wg.addColorStop(1, '#4a2a4e'); c.fillStyle = wg; c.fillRect(wx, wy, ww, wh); c.strokeStyle = '#0d0b10'; c.lineWidth = 1.5; c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke(); }
      for (let i = 0, m = Math.floor(W / 20); i <= m; i++) { const x = i / m * W, y = top + u * 0.5 + Math.sin(i / m * Math.PI) * u * 1.1, on = 0.5 + 0.5 * Math.abs(Math.sin(o.t * 1.3 + i * 1.7)); c.fillStyle = hexA([w0, w1, '#ff2d87', '#c6ff1a'][i % 4], on * (0.55 + 0.45 * o.crowd)); c.beginPath(); c.arc(x, y, 2.1, 0, Math.PI * 2); c.fill(); }
      for (let i = 0; i < 9; i++) { const x = cx + (i - 4) * u * 2.1, y = top + u * 1.2 + Math.cos((i - 4) / 4 * 1.4) * -u * 0.5; c.fillStyle = ['#ff2d87', '#c6ff1a', '#24e2ff'][i % 3]; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x - u * 0.7, y); c.lineTo(x + u * 0.7, y); c.lineTo(x, y + u * 1.3); c.closePath(); c.fill(); c.globalAlpha = 1; }
      for (const sd of [-1, 1]) { const x = cx + sd * Math.min(W * 0.4, u * 11.5); c.strokeStyle = '#8b8f9a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, fy - u * 3.5); c.lineTo(x, fy); c.moveTo(x - u, fy); c.lineTo(x, fy - u * 1.2); c.lineTo(x + u, fy); c.stroke(); speaker(c, x - u * 1.5, fy - u * 7.2, u * 3, u * 4.2); }
    } else { // club and main stage: a truss with lamps, stacks, and an LED wall on the main stage
      if (lvl === 3) {
        const lw = Math.min(W * 0.8, u * 26), lh = u * 6.2, lx = cx - lw / 2, ly = top + u * 1.6, bars = 22, bw = lw / bars;
        c.fillStyle = '#07060b'; c.fillRect(lx, ly, lw, lh);
        const bg = c.createLinearGradient(0, ly + lh, 0, ly); bg.addColorStop(0, hexA(w1, 0.85)); bg.addColorStop(1, hexA(w0, 0.9)); c.fillStyle = bg; c.beginPath();
        for (let i = 0; i < bars; i++) { const v = clamp(0.12 + 0.5 * o.crowd * (0.5 + 0.5 * Math.abs(Math.sin(o.t * 2.1 + i * 0.83))) + 0.3 * o.pulse * o.crowd + 0.4 * o.ahaK, 0.06, 1) * (0.55 + 0.45 * Math.abs(i - bars / 2) / (bars / 2)); c.rect(lx + i * bw + bw * 0.2, ly + lh - (lh - 4) * v, bw * 0.6, (lh - 4) * v); }
        c.fill();
        c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 6; i++) { c.moveTo(lx + lw * i / 6, ly); c.lineTo(lx + lw * i / 6, ly + lh); } c.moveTo(lx, ly + lh / 2); c.lineTo(lx + lw, ly + lh / 2); c.stroke();
        c.lineWidth = 2; c.strokeStyle = '#2f2c36'; c.strokeRect(lx, ly, lw, lh);
        for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const x = cx + sd * (lw / 2 + u * 1.9) + sd * k * u * 0.14, y = top + u * 1.2 + k * u * 1.25; c.fillStyle = '#1b191f'; rrect(c, x - u * 1.3, y, u * 2.6, u * 1.1, 2); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); c.fillStyle = '#050506'; c.fillRect(x - u * 0.95, y + u * 0.28, u * 1.9, u * 0.5); } // hanging line arrays
      } else {
        for (let i = 0; i < 9; i++) { const x = W * (0.06 + i * 0.11); c.fillStyle = hexA(i % 2 ? w0 : w1, 0.1 + 0.25 * o.crowd * (0.5 + 0.5 * Math.sin(o.t * 2 + i))); c.fillRect(x, top + u * 1.6, u * 0.35, u * 6.4); } // LED strips up the wall
        for (const sd of [-1, 1]) { const x = cx + sd * Math.min(W * 0.41, u * 12); speaker(c, x - u * 1.7, fy - u * 4, u * 3.4, u * 4); speaker(c, x - u * 1.7, fy - u * 7.4, u * 3.4, u * 3.4); }
      }
      truss(c, W * 0.03, W * 0.97, top + u * 0.3, u * 0.9);
      for (let i = 0; i < 6; i++) { const x = W * (0.1 + i * 0.16), col = i % 2 ? w1 : w0; c.fillStyle = '#17151b'; rrect(c, x - u * 0.45, top + u * 1.2, u * 0.9, u * 0.9, 2); c.fill(); c.fillStyle = hexA(col, 0.6 + 0.4 * o.pulse); c.beginPath(); c.arc(x, top + u * 2.05, u * 0.34, 0, Math.PI * 2); c.fill(); }
    }
  }
  function djBooth(c, cx, fy, bwid, u, lvl, o) {
    const topY = fy - u * 2.5, [w0, w1] = o.wash, x0 = cx - bwid / 2;
    // front
    let g = c.createLinearGradient(0, topY + u * 0.9, 0, fy);
    if (lvl === 0) { g.addColorStop(0, '#7b6248'); g.addColorStop(1, '#3f3023'); } else if (lvl === 1) { g.addColorStop(0, '#3a3229'); g.addColorStop(1, '#1b1713'); } else { g.addColorStop(0, '#222027'); g.addColorStop(1, '#0b0a0d'); }
    c.fillStyle = g; c.fillRect(x0, topY + u * 0.9, bwid, fy - topY - u * 0.9); c.lineWidth = 1.5; c.strokeStyle = INK; c.strokeRect(x0, topY + u * 0.9, bwid, fy - topY - u * 0.9);
    if (lvl === 0) { c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 5; i++) { c.moveTo(x0 + bwid * i / 5, topY + u); c.lineTo(x0 + bwid * i / 5 - u * 0.3, fy); } c.stroke(); // plywood, stickers and tape
      c.fillStyle = '#f4efe6'; c.save(); c.translate(cx - bwid * 0.28, topY + u * 1.7); c.rotate(-0.12); c.fillRect(-u * 1.3, -u * 0.4, u * 2.6, u * 0.8); c.restore(); c.fillStyle = '#ff2d87'; c.beginPath(); c.arc(cx + bwid * 0.3, topY + u * 1.7, u * 0.5, 0, Math.PI * 2); c.fill(); }
    else if (lvl === 1) { c.fillStyle = 'rgba(214,218,226,.5)'; for (const [fx, fyy] of [[0.04, 0.2], [0.96, 0.2], [0.04, 0.85], [0.96, 0.85]]) { c.beginPath(); c.arc(x0 + bwid * fx, topY + u * 0.9 + (fy - topY - u * 0.9) * fyy, 1.6, 0, Math.PI * 2); c.fill(); } c.strokeStyle = 'rgba(214,218,226,.55)'; c.lineWidth = 2; c.strokeRect(x0 + 2, topY + u * 0.9 + 2, bwid - 4, fy - topY - u * 0.9 - 4); } // a flight case
    else { const lg = c.createLinearGradient(x0, 0, x0 + bwid, 0); lg.addColorStop(0, hexA(w0, 0.25 + 0.6 * o.pulse)); lg.addColorStop(1, hexA(w1, 0.25 + 0.6 * o.pulse)); c.fillStyle = lg; c.fillRect(x0 + 3, topY + u * 1.15, bwid - 6, u * 0.28); c.fillRect(x0 + 3, fy - u * 0.4, bwid - 6, u * 0.2); } // LED edges
    planet(c, cx, topY + u * 1.72, u * 0.5, lvl === 0 ? 'rgba(20,16,12,.8)' : hexA(lvl > 1 ? '#ffffff' : '#f4efe6', 0.85), Math.max(1.2, u * 0.16));
    // top with two decks and a mixer
    c.fillStyle = lvl > 1 ? '#17151b' : '#2a262c'; c.beginPath(); c.moveTo(x0 - u * 0.2, topY + u * 0.9); c.lineTo(x0 + u * 0.5, topY); c.lineTo(x0 + bwid - u * 0.5, topY); c.lineTo(x0 + bwid + u * 0.2, topY + u * 0.9); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
    for (const sd of [-1, 1]) { const px = cx + sd * bwid * 0.29, py = topY + u * 0.45, rx = Math.min(bwid * 0.15, u * 1.7), ry = u * 0.36;
      c.fillStyle = '#3b3840'; rrect(c, px - rx * 1.2, py - ry * 1.15, rx * 2.4, ry * 2.3, 2); c.fill();
      c.fillStyle = '#08070a'; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.beginPath(); c.ellipse(px, py, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2); c.stroke();
      const a = o.t * 3.4 * sd; c.fillStyle = sd < 0 ? w0 : w1; c.beginPath(); c.ellipse(px, py, rx * 0.3, ry * 0.3, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * rx * 0.95, py + Math.sin(a) * ry * 0.95); c.stroke(); }
    c.fillStyle = '#4a4650'; rrect(c, cx - bwid * 0.09, topY + u * 0.08, bwid * 0.18, u * 0.75, 2); c.fill(); c.fillStyle = hexA(w0, 0.9); for (let i = 0; i < 4; i++) c.fillRect(cx - bwid * 0.07 + i * bwid * 0.04, topY + u * 0.55 - (0.2 + 0.25 * Math.abs(Math.sin(o.t * 5 + i))) * u * o.crowd, bwid * 0.02, u * 0.22);
    return topY;
  }
  function limb(c, pts, w, col) { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [lw, cl] of [[w + 2.4, INK], [w, col]]) { c.strokeStyle = cl; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); } c.lineCap = 'butt'; c.lineJoin = 'miter'; }
  function djBody(c, cx, deckY, d, lvl, o) { // torso only: the booth is drawn over its lower half
    const k = OUTFIT[lvl], sway = Math.sin(o.beatPh * Math.PI * 2) * d * 0.12 * o.energy, x = cx + sway, shY = deckY - d * 2.35 - o.bob + o.slump;
    const g = c.createLinearGradient(x - d * 2, 0, x + d * 2, 0); g.addColorStop(0, k.top[0]); g.addColorStop(0.55, k.top[0]); g.addColorStop(1, k.top[1]);
    c.beginPath(); c.moveTo(x - d * 1.95, shY + d * 0.25); c.quadraticCurveTo(x - d * 1.6, shY - d * 0.3, x - d * 0.6, shY - d * 0.35); c.lineTo(x + d * 0.6, shY - d * 0.35); c.quadraticCurveTo(x + d * 1.6, shY - d * 0.3, x + d * 1.95, shY + d * 0.25); c.lineTo(x + d * 1.5, deckY + d); c.lineTo(x - d * 1.5, deckY + d); c.closePath();
    c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    c.fillStyle = k.tee; c.beginPath(); c.moveTo(x - d * 0.55, shY - d * 0.3); c.lineTo(x + d * 0.55, shY - d * 0.3); c.lineTo(x + d * 0.4, deckY + d); c.lineTo(x - d * 0.4, deckY + d); c.closePath(); c.fill(); // tee under the open jacket
    if (lvl === 3) { c.strokeStyle = '#ffd21a'; c.lineWidth = Math.max(1.2, d * 0.14); c.beginPath(); c.arc(x, shY - d * 0.2, d * 0.75, 0.2, Math.PI - 0.2); c.stroke(); } // a chain for the main stage
    if (k.trim) { c.strokeStyle = k.trim; c.lineWidth = Math.max(1.2, d * 0.13); c.beginPath(); c.moveTo(x - d * 0.62, shY - d * 0.3); c.lineTo(x - d * 0.46, deckY + d); c.moveTo(x + d * 0.62, shY - d * 0.3); c.lineTo(x + d * 0.46, deckY + d); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(x + d * 0.62, shY - d * 0.3); c.lineTo(x + d * 1.95, shY + d * 0.25); c.lineTo(x + d * 1.5, deckY + d); c.lineTo(x + d * 0.9, deckY + d); c.closePath(); c.fill(); // shade on the far side
    return { x, shY };
  }
  function djTop(c, cx, deckY, d, bwid, lvl, o, b) { // arms, hands and head, in front of the booth top
    const k = OUTFIT[lvl], x = b.x, shY = b.shY, [w0, w1] = o.wash, sk = SKIN[0], py = deckY + d * 0.32;
    const scr = o.scratch ? Math.sin(o.t * 15) * d * 0.4 : Math.sin(o.beatPh * Math.PI * 2) * d * 0.12;
    const lh = [cx - bwid * 0.29 + scr, py], rh = o.up ? [x + d * 2.5, shY - d * 2.9 - Math.abs(Math.sin(o.t * 7)) * d * 0.5] : [cx + bwid * 0.06 + Math.sin(o.t * 2.2) * d * 0.2, py - d * 0.1];
    for (const [sd, hand] of [[-1, lh], [1, rh]]) {
      const sh = [x + sd * d * 1.7, shY + d * 0.15], el = sd > 0 && o.up ? [x + d * 2.7, shY - d * 0.5] : [sh[0] + sd * d * 0.75, (sh[1] + hand[1]) / 2 + d * 0.5];
      limb(c, [sh, el], d * 0.82, k.top[sd < 0 ? 0 : 1]); limb(c, [el, hand], d * 0.62, sd < 0 ? sk : SKIN[1]);
      c.fillStyle = sd < 0 ? sk : SKIN[1]; c.beginPath(); c.arc(hand[0], hand[1], d * 0.46, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
      if (sd < 0 && lvl > 0) { c.strokeStyle = INK; c.lineWidth = Math.max(1, d * 0.12); c.beginPath(); c.moveTo((el[0] + hand[0]) / 2 - d * 0.25, (el[1] + hand[1]) / 2 - d * 0.2); c.lineTo((el[0] + hand[0]) / 2 + d * 0.25, (el[1] + hand[1]) / 2 + d * 0.2); c.stroke(); } // a band of ink on the forearm
    }
    // neck and head: a square jaw, cap or beanie, headphones, shades from the club on
    const hx = x + Math.sin(o.beatPh * Math.PI * 2) * d * 0.06, hy = shY - d * 1.35 - o.nod, hw = d * 0.92, hh = d * 1.1;
    c.fillStyle = SKIN[1]; c.fillRect(hx - d * 0.38, hy + hh * 0.6, d * 0.76, d * 0.8);
    const hg = c.createLinearGradient(hx - hw, 0, hx + hw, 0); hg.addColorStop(0, sk); hg.addColorStop(0.6, sk); hg.addColorStop(1, SKIN[1]);
    c.beginPath(); c.moveTo(hx - hw, hy - hh * 0.5); c.lineTo(hx + hw, hy - hh * 0.5); c.lineTo(hx + hw * 0.95, hy + hh * 0.45); c.quadraticCurveTo(hx + hw * 0.7, hy + hh, hx, hy + hh * 1.02); c.quadraticCurveTo(hx - hw * 0.7, hy + hh, hx - hw * 0.95, hy + hh * 0.45); c.closePath();
    c.fillStyle = hg; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
    c.fillStyle = 'rgba(40,24,16,.5)'; c.beginPath(); c.moveTo(hx - hw * 0.9, hy + hh * 0.42); c.quadraticCurveTo(hx - hw * 0.6, hy + hh * 0.95, hx, hy + hh); c.quadraticCurveTo(hx + hw * 0.6, hy + hh * 0.95, hx + hw * 0.9, hy + hh * 0.42); c.quadraticCurveTo(hx, hy + hh * 0.74, hx - hw * 0.9, hy + hh * 0.42); c.fill(); // stubble along the jaw
    c.strokeStyle = INK; c.lineWidth = Math.max(1.2, d * 0.13); c.beginPath(); // mouth: flat when it is going badly, a grin when the room is up, a shout on the big moments
    if (o.wow || o.up) { c.ellipse(hx, hy + hh * 0.62, hw * 0.26, hh * 0.17, 0, 0, Math.PI * 2); c.fillStyle = '#3a0f14'; c.fill(); } else if (o.slump > 0) { c.moveTo(hx - hw * 0.3, hy + hh * 0.66); c.lineTo(hx + hw * 0.3, hy + hh * 0.62); } else { c.moveTo(hx - hw * 0.32, hy + hh * 0.56); c.quadraticCurveTo(hx, hy + hh * (0.6 + 0.16 * o.energy), hx + hw * 0.34, hy + hh * 0.52); }
    c.stroke();
    if (k.shades) { c.fillStyle = '#060608'; rrect(c, hx - hw * 0.86, hy - hh * 0.08, hw * 1.72, hh * 0.36, d * 0.12); c.fill(); c.fillStyle = hexA(w0, 0.75); c.fillRect(hx - hw * 0.72, hy - hh * 0.02, hw * 0.5, hh * 0.09); c.fillStyle = hexA(w1, 0.75); c.fillRect(hx + hw * 0.16, hy - hh * 0.02, hw * 0.5, hh * 0.09); }
    else { c.fillStyle = INK; for (const sd of [-1, 1]) { c.fillRect(hx + sd * hw * 0.42 - hw * 0.16, hy + hh * 0.04, hw * 0.32, hh * 0.1); c.fillRect(hx + sd * hw * 0.42 - hw * 0.24, hy - hh * 0.12, hw * 0.48, hh * 0.07); } } // eyes under heavy brows
    c.fillStyle = k.hatCol; c.beginPath(); // hat
    if (k.hat === 'beanie') { c.moveTo(hx - hw * 1.04, hy - hh * 0.3); c.quadraticCurveTo(hx - hw, hy - hh * 1.5, hx, hy - hh * 1.5); c.quadraticCurveTo(hx + hw, hy - hh * 1.5, hx + hw * 1.04, hy - hh * 0.3); c.closePath(); c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(hx - hw * 1.04, hy - hh * 0.55, hw * 2.08, hh * 0.25); }
    else { c.moveTo(hx - hw * 1.02, hy - hh * 0.36); c.quadraticCurveTo(hx - hw, hy - hh * 1.3, hx, hy - hh * 1.3); c.quadraticCurveTo(hx + hw, hy - hh * 1.3, hx + hw * 1.02, hy - hh * 0.36); c.closePath(); c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(hx - hw * 1.1, hy - hh * 0.36); c.lineTo(hx + hw * 1.5, hy - hh * 0.3); c.lineTo(hx + hw * 1.45, hy - hh * 0.12); c.lineTo(hx - hw * 1.1, hy - hh * 0.2); c.closePath(); c.fillStyle = k.hatCol; c.fill(); c.stroke(); // the brim
      planet(c, hx, hy - hh * 0.82, hw * 0.2, lvl === 1 ? '#f4efe6' : INK, 1.2); }
    c.strokeStyle = '#1b191f'; c.lineWidth = d * 0.26; c.beginPath(); c.arc(hx, hy - hh * 0.25, hw * 1.2, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); // headphones
    for (const sd of [-1, 1]) { c.fillStyle = '#1b191f'; rrect(c, hx + sd * hw * 1.12 - d * 0.27, hy - hh * 0.3, d * 0.54, hh * 0.85, d * 0.2); c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke(); c.fillStyle = sd < 0 ? w0 : w1; c.fillRect(hx + sd * hw * 1.12 - d * 0.08, hy - hh * 0.05, d * 0.16, hh * 0.34); }
  }
  // Venue artwork (v4.11): one picture per venue, generated from the owner's prompts, with the DJ and his stage in the
  // top part and clear floor below for the highway. `floor` is how far down each picture the floor starts. If a
  // picture is still on its way the room is shown empty, wall and lights only (v5.1.4: the drawn stage used to flash up first).
  // The drawn stage above is used only when the picture cannot be had at all (offline, or the single-file build).
  // Cyber Aero (v4.13) has its own four pictures with the same layout: an original glossy DJ (silver-blue ponytail,
  // white and sky-blue vest, aqua headphones) at home, a rooftop pool party, an underwater club and a sky-island main stage.
  // `fade` is the colour below and beside a picture that does not fill the canvas: dark for Grunge, each Aero
  // picture's own floor colour (measured from its bottom rows) so the floor seems to carry on. The main stage uses its water
  // instead of its sand (v5.1): the shade over the floor turned the sand a flat grey beside the lanes on an upright phone.
  const ART = {
    grunge: { src: [0, 1, 2, 3].map(i => 'art/venue-' + i + '.jpg'), floor: [0.52, 0.54, 0.58, 0.58], fade: ['#060506', '#060506', '#060506', '#060506'], img: [] },
    aero: { src: [0, 1, 2, 3].map(i => 'art/aero-venue-' + i + '.jpg'), floor: [0.54, 0.54, 0.54, 0.6], fade: ['#a0c5e7', '#97e2e4', '#32529d', '#3fb0e2'], img: [] }
  };
  // A picture that fails is asked for once more, since a phone drops a request now and then, before it counts as missing.
  function artImg(lvl, aero) { const A = aero ? ART.aero : ART.grunge; let im = A.img[lvl]; if (!im) { im = A.img[lvl] = new Image(); im.decoding = 'async'; im.onload = () => O.emit('art', lvl); im.onerror = () => { if (!im.again) { im.again = true; setTimeout(() => { im.src = A.src[lvl]; }, 1500); return; } im.bad = true; O.emit('art', lvl); }; im.src = A.src[lvl]; } return im.complete && im.naturalWidth ? im : null; }
  const artState = (lvl, aero) => artImg(lvl, aero) ? 'ready' : (aero ? ART.aero : ART.grunge).img[lvl].bad ? 'missing' : 'loading';
  window.addEventListener('online', () => { for (const A of [ART.aero, ART.grunge]) A.img = A.img.map(im => im && im.bad ? null : im); }); // back online: ask again for the ones that failed
  const warm = aero => ROOMS.forEach((_, lvl) => artImg(lvl, aero)); // fetch a theme's four pictures before anyone walks into a venue
  function drawArt(c, W, H, top, band, lvl, aero) {
    const im = artImg(lvl, aero), A = aero ? ART.aero : ART.grunge, fl = A.floor[lvl], fade = A.fade[lvl]; if (band < 30 || (!im && A.img[lvl].bad)) return false;
    if (!im) { // on its way: the empty room, in the picture's own floor colour
      const wall = (aero ? AERO[ROOMS[lvl].id] : ROOMS[lvl]).wall, g = c.createLinearGradient(0, top, 0, top + band); g.addColorStop(0, wall[0]); g.addColorStop(1, wall[1]);
      c.fillStyle = g; c.fillRect(0, top, W, band); c.fillStyle = fade; c.fillRect(0, top + band, W, H - top - band); return true;
    }
    // scale so the picture's floor line sits on the highway's far edge; on a short, wide screen it may be a little narrower than the canvas (the edges fade out)
    const s = Math.max(band / (fl * im.naturalHeight), 0.84 * W / im.naturalWidth), w = im.naturalWidth * s, h = im.naturalHeight * s, x = W / 2 - w / 2;
    let y0 = top + band - h * fl; if (y0 < top) y0 = top + (y0 - top) * 0.3; // on a short screen keep the DJ's head in: the neck overlaps the booth instead
    c.fillStyle = fade; c.fillRect(0, top, W, H - top);
    c.save(); c.beginPath(); c.rect(0, top, W, H - top); c.clip(); c.drawImage(im, x, y0, w, h); c.restore();
    top = y0;
    if (top + h < H) { const g = c.createLinearGradient(0, top + h * 0.8, 0, top + h); g.addColorStop(0, hexA(fade, 0)); g.addColorStop(1, fade); c.fillStyle = g; c.fillRect(0, top + h * 0.8, W, h * 0.2 + 1); }
    if (x > 0) for (const sd of [0, 1]) { const g = c.createLinearGradient(sd ? x + w - w * 0.12 : x, 0, sd ? x + w : x + w * 0.12, 0); g.addColorStop(sd ? 0 : 1, hexA(fade, 0)); g.addColorStop(sd ? 1 : 0, fade); c.fillStyle = g; c.fillRect(sd ? x + w - w * 0.12 : x, top, w * 0.12, h); }
    return true;
  }
  // The whole grunge scene inside the band above the highway. Returns where a speech bubble from the crowd should sit.
  function grungeStage(c, W, g, room, o) {
    const band = g.horizon - g.top, u = band / 10, cx = W / 2, lvl = ROOMS.indexOf(room), fy = g.horizon, bwid = Math.max(u * 9.5, Math.min(W * 0.44, u * 17)), d = u * 1.36;
    venueWall(c, W, g, lvl, o);
    const body = djBody(c, cx, fy - u * 2.5, d, lvl, o);
    djBooth(c, cx, fy, bwid, u, lvl, o);
    djTop(c, cx, fy - u * 2.5, d, bwid, lvl, o, body);
    if (lvl === 3 && (o.hyped || o.flash > 0 || o.ahaK > 0)) { // flame jets either side of the booth on the main stage
      const pw = Math.max(o.flash, o.ahaK, o.hyped ? 0.55 + 0.25 * Math.sin(o.t * 21) : 0); c.save(); c.globalCompositeOperation = 'lighter';
      for (const sd of [-1, 1]) { const x = cx + sd * (bwid / 2 + u * 2.2), h = u * 7 * pw, fg = c.createLinearGradient(0, fy, 0, fy - h); fg.addColorStop(0, 'rgba(255,255,220,.9)'); fg.addColorStop(0.35, 'rgba(255,150,30,.8)'); fg.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = fg; c.beginPath(); c.moveTo(x - u * 0.8, fy); c.quadraticCurveTo(x - u * 1.1, fy - h * 0.5, x, fy - h); c.quadraticCurveTo(x + u * 1.1, fy - h * 0.5, x + u * 0.8, fy); c.closePath(); c.fill(); }
      c.restore();
    }
    return [W * 0.8, g.top + band * 0.72];
  }

  // Cyber Aero: bubbles rising through the room, more of them as it warms up, then a glass sheen across the top.
  function rise(c, W, g, band, t, crowd, ahaK, reduce) {
    const nb = reduce ? 6 : 4 + Math.round(9 * crowd + 4 * ahaK), rims = new Path2D(), glints = new Path2D();
    for (let i = 0; i < nb; i++) { // bubbles fade out near the ceiling (they shrink to nothing), batched into two paths
      const q = (t * (0.08 + (i % 4) * 0.025) + i * 0.137) % 1, x = W * (((i * 0.618) % 1) * 0.9 + 0.05) + Math.sin(t * 0.9 + i) * 5, y = g.horizon - q * band * 1.05, rad = (2 + (i % 3) * 1.6) * Math.min(1, (1 - q) * 2.2);
      if (rad < 0.6) continue;
      rims.moveTo(x + rad, y); rims.arc(x, y, rad, 0, Math.PI * 2);
      glints.moveTo(x - rad * 0.35 + rad * 0.28, y - rad * 0.35); glints.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.28, 0, Math.PI * 2);
    }
    c.fillStyle = 'rgba(200,250,255,.10)'; c.fill(rims); c.strokeStyle = 'rgba(220,255,255,.55)'; c.lineWidth = 1; c.stroke(rims);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(glints);
    const gr = c.createLinearGradient(0, g.top, 0, g.top + band * 0.45); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); // glass sheen
    c.fillStyle = gr; c.fillRect(0, g.top, W, band * 0.45);
  }
  // A shout from the room: a speech bubble whose tail points down at `at` ([x, y]). Clears the bubble once it has run out.
  function shout(c, W, g, band, at, nowMs, A, dial) {
    const b = S.bubble; if (!b) return;
    if (nowMs - b.at >= b.ms) { S.bubble = null; return; }
    if (!at) return;
    const fs = clamp(band * 0.2, 10, 15); c.font = '800 ' + fs + 'px ' + (A ? 'ui-rounded, "SF Pro Rounded", ' : '') + 'system-ui, -apple-system, sans-serif';
    const tw = c.measureText(b.text).width, bw = tw + (A ? 18 : 14), bh = fs + 9, by = band < SHORT ? g.top + 2 : Math.max(g.top + 2, at[1] - bh - 6), bx = Math.max(4, Math.min(at[0] - bw / 2, W - bw - (dial || 4))), k = clamp((nowMs - b.at) / 120, 0, 1) * clamp((b.at + b.ms - nowMs) / 200, 0, 1);
    c.globalAlpha = k;
    if (A) { const gr = c.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#bdf3ff'); c.fillStyle = gr; } else c.fillStyle = '#f4efe6';
    rrect(c, bx, by, bw, bh, A ? bh / 2 : 7); c.fill();
    if (A) { c.strokeStyle = 'rgba(95,246,255,.95)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#bdf3ff'; }
    c.beginPath(); c.moveTo(at[0] - 4, by + bh - 1); c.lineTo(at[0] + 4, by + bh - 1); c.lineTo(at[0], by + bh + 5); c.closePath(); c.fill();
    c.fillStyle = A ? '#03285a' : '#17131a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.text, bx + bw / 2, by + bh / 2 + 0.5); c.globalAlpha = 1; c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  }

  // g: { top, horizon, aero } = top of the scene, top edge of the highway, and which theme draws it.
  function draw(c, W, H, g, G, reduce) {
    const room = roomFor(G), A = !!g.aero, pal = A ? AERO[room.id] : room, nowMs = performance.now(), t = reduce ? 0 : nowMs / 1000, running = G.state === 'running';
    if (running && S.set !== G.notes) { S.set = G.notes; S.aha = false; S.missRun = 0; S.bubble = null; S.ahaAt = -1e9; }
    const crowd = running || G.state === 'finished' || G.state === 'paused' ? G.crowd : 0.5, hyped = running && G.hypeActive;
    const beat = 60 / G.bpm(), ph = running && !reduce ? ((((G.songTime() - G.leadIn) / beat) % 1) + 1) % 1 : 1, pulse = Math.max(0, 1 - ph * 2.4);
    const ahaK = clamp(1 - (nowMs - S.ahaAt) / 1600, 0, 1), flash = clamp(1 - (nowMs - S.flashAt) / 260, 0, 1);
    const band = g.horizon - g.top, [w0, w1] = pal.wash, cx = W / 2;
    // wall and floor
    let gr = c.createLinearGradient(0, g.top, 0, g.horizon + 4); gr.addColorStop(0, pal.wall[0]); gr.addColorStop(1, pal.wall[1]);
    c.fillStyle = gr; c.fillRect(0, 0, W, g.horizon + 4);
    gr = c.createLinearGradient(0, g.horizon, 0, H);
    if (A) { gr.addColorStop(0, '#0a4f86'); gr.addColorStop(0.35, '#04294f'); gr.addColorStop(1, '#021631'); } else { gr.addColorStop(0, '#120e0d'); gr.addColorStop(1, '#070607'); }
    c.fillStyle = gr; c.fillRect(0, g.horizon, W, H - g.horizon);
    if (A) { // a digital grid floor running out from under the room (it shows beside the highway)
      c.strokeStyle = 'rgba(140,240,255,.22)'; c.lineWidth = 1; c.beginPath(); // one path, one stroke
      for (let i = 1; i <= 7; i++) { const y = g.horizon + (H - g.horizon) * Math.pow(i / 7, 1.8); c.moveTo(0, y); c.lineTo(W, y); }
      for (let i = -6; i <= 6; i++) { c.moveTo(cx + i * W * 0.06, g.horizon); c.lineTo(cx + i * W * 0.42, H); }
      c.stroke();
    }
    // coloured light: two washes from the top corners, brighter as the room warms up
    const lit = (A ? 0.12 : 0.16) + 0.26 * crowd + 0.12 * pulse * crowd + (hyped ? 0.14 : 0) + 0.3 * ahaK;
    for (const [x, col] of [[W * 0.08, w0], [W * 0.92, w1]]) {
      gr = c.createRadialGradient(x, g.top, 4, x, g.top, Math.max(W, H) * 0.75); gr.addColorStop(0, hexA(col, Math.min(0.6, lit))); gr.addColorStop(1, hexA(col, 0));
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
    }
    if (room.beams) { // moving beams from the rig
      for (let i = 0; i < 4; i++) {
        const x0 = W * (0.14 + 0.24 * i), a = Math.sin(t * (0.5 + i * 0.13) + i * 1.9) * 0.55, x1 = x0 + Math.tan(a) * H * 0.9, wd = W * 0.07, col = i % 2 ? w1 : w0;
        gr = c.createLinearGradient(x0, g.top, x1, H * 0.9); gr.addColorStop(0, hexA(col, 0.07 + 0.2 * crowd + 0.1 * flash)); gr.addColorStop(1, hexA(col, 0));
        c.fillStyle = gr; c.beginPath(); c.moveTo(x0 - 2, g.top); c.lineTo(x0 + 2, g.top); c.lineTo(x1 + wd, H * 0.9); c.lineTo(x1 - wd, H * 0.9); c.closePath(); c.fill();
      }
    }
    if (!A && band >= 30) { // Grunge Arcade: the DJ, the booth and the venue (v4.10)
      const energy = clamp((crowd - 0.3) / 0.5, 0, 1), up = hyped || ahaK > 0.2, beatN = running ? Math.floor((G.songTime() - G.leadIn) / beat) : 0;
      const lvl = ROOMS.indexOf(room), painted = drawArt(c, W, H, g.top, band, lvl, false);
      if (painted) { // the picture is still: the lights do the moving
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const [x, col] of [[W * 0.1, w0], [W * 0.9, w1]]) { gr = c.createRadialGradient(x, g.top, 2, x, g.top, band * 1.6); gr.addColorStop(0, hexA(col, 0.05 + 0.16 * pulse * crowd + 0.2 * flash + 0.25 * ahaK + (hyped ? 0.1 : 0))); gr.addColorStop(1, hexA(col, 0)); c.fillStyle = gr; c.fillRect(0, g.top, W, band * 1.6); }
        c.restore();
        if (crowd < 0.3) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, g.top, W, band); } // the room goes dark when it is going badly
      }
      const bubbleAt = painted ? [W * 0.8, g.top + band * 0.44] : grungeStage(c, W, g, room, { t, pulse, beatPh: ph, crowd, hyped, ahaK, flash, wash: pal.wash, energy, up, wow: ahaK > 0.05, slump: crowd < 0.3 ? band * 0.03 : 0,
        bob: pulse * band * 0.022 * (0.4 + energy), nod: pulse * band * 0.03 * (0.3 + energy), scratch: running && !reduce && beatN % 16 >= 14 && crowd > 0.45 });
      for (let i = 0; i < 4; i++) { // haze
        const x = W * (0.12 + 0.25 * i) + Math.sin(t * 0.13 + i * 2.1) * W * 0.08, y = g.top + band * (0.3 + 0.4 * ((i * 0.37) % 1)), rad = band * (0.9 + (i % 3) * 0.4);
        gr = c.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(215,225,220,' + (room.couch ? 0.09 : 0.06) + ')'); gr.addColorStop(1, 'rgba(215,225,220,0)'); c.fillStyle = gr; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      const b = S.bubble;
      if (b && nowMs - b.at < b.ms) { // a shout from the crowd
        const fs = clamp(band * 0.14, 10, 14); c.font = '800 ' + fs + 'px system-ui, -apple-system, sans-serif';
        const tw = c.measureText(b.text).width, bw = tw + 14, bh = fs + 9, by = band < SHORT ? g.top + 2 : bubbleAt[1] - bh / 2, bx = Math.max(4, Math.min(bubbleAt[0] - bw / 2, W - bw - (painted ? DIAL : 4))), k = clamp((nowMs - b.at) / 120, 0, 1) * clamp((b.at + b.ms - nowMs) / 200, 0, 1);
        c.globalAlpha = k; c.fillStyle = '#f4efe6'; rrect(c, bx, by, bw, bh, 7); c.fill(); c.beginPath(); c.moveTo(bx + bw - 14, by + bh - 1); c.lineTo(bx + bw - 5, by + bh - 1); c.lineTo(bx + bw - 3, by + bh + 6); c.closePath(); c.fill();
        c.fillStyle = '#17131a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.text, bx + bw / 2, by + bh / 2 + 0.5); c.globalAlpha = 1; c.textAlign = 'start'; c.textBaseline = 'alphabetic';
      } else if (b) S.bubble = null;
    } else if (band >= 30 && drawArt(c, W, H, g.top, band, ROOMS.indexOf(room), true)) { // Cyber Aero venue picture (v4.13)
      c.save(); c.globalCompositeOperation = 'lighter'; // the picture is still: the light, the bubbles and the shouts move
      for (const [x, col] of [[W * 0.1, w0], [W * 0.9, w1]]) { gr = c.createRadialGradient(x, g.top, 2, x, g.top, band * 1.6); gr.addColorStop(0, hexA(col, 0.03 + 0.12 * pulse * crowd + 0.16 * flash + 0.2 * ahaK + (hyped ? 0.08 : 0))); gr.addColorStop(1, hexA(col, 0)); c.fillStyle = gr; c.fillRect(0, g.top, W, band * 1.6); }
      c.restore();
      if (crowd < 0.3) { c.fillStyle = 'rgba(2,22,60,.32)'; c.fillRect(0, g.top, W, band); } // the room goes dim when it is going badly
      rise(c, W, g, band, t, crowd, ahaK, reduce);
      shout(c, W, g, band, [W * 0.68, g.top + band * 0.62], nowMs, true, DIAL); // beside the DJ, clear of the HYPE button in the top-right corner
    } else if (band >= 30) {
      const r = clamp(band * 0.17, 4, 13), baseY = g.horizon - (room.couch ? r * 0.9 : 0), span = room.couch ? Math.min(W * 0.56, r * 12) : W * 0.9, n = room.people;
      if (A && room.beams) { // LED wall behind the crowd: an equaliser that moves with the beat and the crowd
        const lw = W * (room.rows ? 0.78 : 0.6), lh = band * 0.5, lx = cx - lw / 2, ly = g.top + band * 0.08, bars = room.rows ? 18 : 14, bw = lw / bars;
        c.fillStyle = 'rgba(2,16,40,.7)'; rrect(c, lx, ly, lw, lh, 5); c.fill();
        const bg = c.createLinearGradient(0, ly + lh - 3, 0, ly + 3); bg.addColorStop(0, hexA(w1, 0.9)); bg.addColorStop(1, hexA(w0, 0.95));
        c.fillStyle = bg; c.beginPath(); // all the bars in one path, one fill
        for (let i = 0; i < bars; i++) {
          const v = clamp(0.15 + 0.55 * crowd * (0.55 + 0.45 * Math.abs(Math.sin(t * 2.2 + i * 0.9))) + 0.3 * pulse * crowd + 0.4 * ahaK, 0.08, 1), h = (lh - 6) * v;
          c.rect(lx + i * bw + bw * 0.18, ly + lh - 3 - h, bw * 0.64, h);
        }
        c.fill();
        gr = c.createLinearGradient(0, ly, 0, ly + lh * 0.5); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gr; rrect(c, lx, ly, lw, lh * 0.5, 5); c.fill();
        c.strokeStyle = 'rgba(190,240,255,.45)'; c.lineWidth = 1; rrect(c, lx, ly, lw, lh, 5); c.stroke();
      }
      if (A && room.lights) { // balloons in the corners
        for (const [bx, col, k] of [[W * 0.2, '#ff6ad5', 0], [W * 0.35, '#5ff6ff', 1], [W * 0.65, '#fff27a', 2], [W * 0.8, '#c4a2ff', 3]]) {
          const by = g.top + band * (0.2 + 0.08 * (k % 2)) + Math.sin(t * 0.8 + k) * 2, br = r * 0.85;
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, by + br); c.lineTo(bx + Math.sin(t + k) * 2, g.horizon - r); c.stroke();
          c.fillStyle = hexA(col, 0.85); c.beginPath(); c.ellipse(bx, by, br * 0.85, br, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(bx - br * 0.3, by - br * 0.4, br * 0.22, br * 0.32, -0.4, 0, Math.PI * 2); c.fill();
        }
      }
      if (room.couch || room.lights) { // string lights along the ceiling (glossy orbs in Aero)
        for (let i = 0, m = Math.floor(W / 22); i <= m; i++) {
          const x = i / m * W, y = g.top + 5 + Math.sin(i / m * Math.PI) * band * 0.1, on = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
          const col = (A ? [w0, w1, '#ff6ad5', '#fff27a'] : [w0, w1, '#ff2d87', '#c6ff1a'])[i % 4];
          c.fillStyle = hexA(col, on * (0.5 + 0.5 * crowd)); c.beginPath(); c.arc(x, y, A ? 2.8 : 2, 0, Math.PI * 2); c.fill();
          if (A) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - 0.9, y - 0.9, 0.9, 0, Math.PI * 2); c.fill(); }
        }
      }
      if (room.couch) { // posters (a window with sky in Aero), a lava lamp and the couch
        const wx = cx - span * 0.78, wy = g.top + band * 0.2;
        if (A) {
          const ww = r * 3.2, wh = r * 2.6; gr = c.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#c9f6ff'); gr.addColorStop(1, '#46b8ea');
          c.fillStyle = gr; rrect(c, wx, wy, ww, wh, r * 0.4); c.fill();
          c.fillStyle = 'rgba(255,255,255,.9)'; const cl = wx + ww * 0.3 + Math.sin(t * 0.07) * ww * 0.2;
          for (const [dx, dy, rad] of [[0, 0, 0.42], [0.42, -0.18, 0.5], [0.85, 0, 0.38]]) { c.beginPath(); c.arc(cl + dx * r, wy + wh * 0.62 + dy * r, rad * r, 0, Math.PI * 2); c.fill(); }
          c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; rrect(c, wx, wy, ww, wh, r * 0.4); c.stroke();
          c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.12)'; rrect(c, cx + span * 0.62, g.top + band * 0.16, r * 2.6, r * 2, r * 0.4); c.fill();
          c.strokeStyle = hexA(w0, 0.6); c.lineWidth = 1.5; c.beginPath(); c.arc(cx + span * 0.62 + r * 1.3, g.top + band * 0.16 + r, r * 0.55, 0, Math.PI * 2); c.stroke();
        } else {
          c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(wx, wy, r * 2.2, r * 2.8); c.fillRect(cx + span * 0.62, g.top + band * 0.16, r * 2.6, r * 2);
          c.strokeStyle = hexA(w1, 0.5); c.lineWidth = 1.5; c.beginPath(); c.arc(wx + r * 1.1, wy + r * 1.4, r * 0.7, 0, Math.PI * 2); c.stroke();
        }
        const lx = cx + span * 0.56, ly = g.horizon - r * 3.4; c.fillStyle = hexA(w1, A ? 0.4 : 0.28); c.beginPath(); c.ellipse(lx, ly + r * 1.6, r * 0.6, r * 1.7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = hexA(A ? '#ffffff' : w1, 0.85); c.beginPath(); c.arc(lx, ly + r * 1.6 + Math.sin(t * 0.6) * r * 0.9, r * 0.36, 0, Math.PI * 2); c.fill();
        if (A) { // glass couch: translucent aqua with a bright rim
          c.fillStyle = 'rgba(150,235,255,.3)'; rrect(c, cx - span / 2, baseY - r * 2.2, span, r * 3.4, r * 0.9); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.5; c.stroke();
          gr = c.createLinearGradient(0, baseY - r * 2.2, 0, baseY - r * 0.8); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = gr; rrect(c, cx - span / 2 + 2, baseY - r * 2.2 + 2, span - 4, r * 1.3, r * 0.7); c.fill();
          for (const s of [-1, 1]) { c.fillStyle = 'rgba(120,220,255,.45)'; rrect(c, cx + s * span / 2 - r * 0.7, baseY - r * 1.5, r * 1.4, r * 2.7, r * 0.6); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.stroke(); }
        } else {
          c.fillStyle = '#3d2a25'; rrect(c, cx - span / 2, baseY - r * 2.2, span, r * 3.4, r * 0.8); c.fill();
          c.fillStyle = '#4a342d'; for (const s of [-1, 1]) { rrect(c, cx + s * span / 2 - r * 0.7, baseY - r * 1.5, r * 1.4, r * 2.7, r * 0.6); c.fill(); }
        }
      }
      const amp = r * 0.5 * clamp((crowd - 0.35) / 0.45, 0, 1), slump = crowd < 0.3 ? r * 0.7 : 0, jump = ahaK * r * 1.6 * Math.abs(Math.sin(ahaK * 9));
      const hoodies = A ? HOODIES_AERO : HOODIES, sk = A ? ['#f0c49e', '#a8714c', '#ffd9b8'] : ['#c98f62', '#8a5a3c', '#e2b08a'];
      let bubbleAt = null;
      for (let row = (room.rows || 1) - 1; row >= 0; row--) {
        const m = row ? Math.ceil(n / 2) : room.rows ? Math.floor(n / 2) : n, rr = r * (row ? 0.75 : 1);
        for (let i = 0; i < m; i++) {
          const x = cx + ((i + 0.5) / m - 0.5) * span * (room.couch ? 0.78 : 1) + (row ? rr : 0), sil = !room.couch && !room.lights;
          const silCol = A ? (row ? '#041a36' : '#072a52') : (row ? '#0c0a10' : '#15121a');
          const up = hyped || crowd > 0.85 || ahaK > 0.2;
          const hy = person(c, x, baseY - row * r * 1.3, rr, sil ? silCol : hoodies[i % hoodies.length], {
            bob: (i % 2 ? pulse : Math.max(0, 1 - ((ph + 0.5) % 1) * 2.4)) * amp + jump, slump, up: up && !(A && room.couch && i === 0) ? (sil ? i % 2 === 0 : true) : false,
            wow: ahaK > 0.05, cap: i % 3, ember: !A && room.couch && i === 0 && ahaK < 0.05, phone: A && room.couch && i === 0 ? (up || crowd > 0.7 ? 2 : 1) : 0,
            gloss: A && !sil, rim: A && sil ? hexA(i % 2 ? w0 : w1, 0.55) : null, t, skin: sil ? silCol : sk[i % 3] });
          if (!row && S.bubble && i === Math.min(m - 1, S.bubble.who + (room.couch ? 0 : 3))) bubbleAt = [x, hy - rr];
        }
      }
      if (A) rise(c, W, g, band, t, crowd, ahaK, reduce);
      else { // haze hanging in the room
        for (let i = 0; i < 5; i++) {
          const x = W * (0.1 + 0.2 * i) + Math.sin(t * 0.13 + i * 2.1) * W * 0.08, y = g.top + band * (0.25 + 0.5 * ((i * 0.37) % 1)) + Math.cos(t * 0.1 + i) * band * 0.15, rad = band * (1 + (i % 3) * 0.5);
          gr = c.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(210,235,215,' + (room.couch ? 0.11 : 0.06) + ')'); gr.addColorStop(1, 'rgba(210,235,215,0)');
          c.fillStyle = gr; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
      }
      shout(c, W, g, band, bubbleAt, nowMs, A);
    }
    if (ahaK > 0 || flash > 0) { // the room lights up
      const fc = A ? '220,255,255,' : '255,255,235,';
      gr = c.createRadialGradient(W / 2, g.horizon, 0, W / 2, g.horizon, W * 0.8); gr.addColorStop(0, 'rgba(' + fc + (0.35 * ahaK + 0.1 * flash).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + fc + '0)');
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
    }
    return S.bubble || ahaK > 0;
  }

  O.scene = { SHORT, draw, aha, say, quip, QUIPS, roomFor, level: G => ROOMS.indexOf(roomFor(G)), drawArt, artState, warm, state: S, ROOMS, AERO };
})();
