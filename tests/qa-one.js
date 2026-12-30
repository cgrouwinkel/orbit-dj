/* ORBIT v5: one app with three modes (DJ, Create, Learn) and the Live code deck inside it.
   Run: node tests/qa-one.js http://127.0.0.1:8710 [screenshot-dir]   Headless Chrome only; nobody listens, and it is not an iPhone. */
const { chromium } = require(process.env.PW || 'playwright');
const BASE = (process.argv[2] || 'http://127.0.0.1:8710').replace(/\/$/, ''), OUT = process.argv[3] ? process.argv[3].replace(/\/?$/, '/') : null;
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const open = async (viewport, theme = 'aero', touch = true, seed = {}) => {
    const ctx = await b.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, serviceWorkers: 'block' });
    await ctx.addInitScript(([theme, seed]) => { if (window.top !== window || localStorage.getItem('seeded')) return; const L = localStorage; L.setItem('seeded', '1'); L.setItem('orbitArcadeTheme', theme); for (const k of ['orbitV47Tour', 'orbitV22Tutorial', 'orbitV2Intro', 'orbitV4RotateTip']) L.setItem(k, 'true'); for (const k in seed) L.setItem(k, seed[k]); }, [theme, seed]);
    const page = await ctx.newPage(); page._errors = []; page._reqs = [];
    page.on('pageerror', e => page._errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) page._errors.push(r.status() + ' ' + r.url()); }); page.on('request', r => page._reqs.push(r.url()));
    await page.goto(BASE + '/index.html'); await page.waitForTimeout(500); return { ctx, page };
  };
  const mode = (page, m) => page.tap('.tab[data-mode="' + m + '"]'), sub = (page, v) => page.tap('#subtabs [data-view="' + v + '"]');
  const lit = page => page.evaluate(() => ({ view: ORBIT.ui.view, active: [...document.querySelectorAll('.view.is-active')].map(v => v.id), mode: document.querySelector('.tab.is-active').dataset.mode, subs: [...document.querySelectorAll('#subtabs [data-view]')].filter(x => x.offsetParent).map(x => x.dataset.view + (x.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' ') }));
  const deckReady = page => page.waitForFunction(() => ORBIT.code.ready, null, { timeout: 40000 });

  // ---------------------------------------------------------------- modes
  let { ctx, page } = await open({ width: 395, height: 702 });
  let s = await lit(page); check('Opens on DJ, with Play, Mix and Career in the second row', s.mode === 'dj' && s.subs === 'play* mix career', s);
  check('Nothing of the code deck is downloaded until it is opened (only its lesson list)', page._reqs.filter(u => /\/code\//.test(u)).every(u => /code\/lessons\.js/.test(u)), page._reqs.filter(u => /\/code\//.test(u)).length);
  await sub(page, 'mix'); await page.waitForTimeout(150); if (await page.isVisible('#ov-level')) await page.tap('#ov-level [data-level="simple"]');
  await mode(page, 'create'); s = await lit(page); check('Create opens the beat pad, with Beat pad, Songs and Live code', s.mode === 'create' && s.view === 'pads' && s.subs === 'pads* songs code', s);
  await sub(page, 'songs'); await mode(page, 'dj'); s = await lit(page); check('Going back to DJ returns to the screen you left (Mix)', s.view === 'mix' && s.active.join() === 'view-mix', s);
  await mode(page, 'create'); s = await lit(page); check('Going back to Create returns to Songs', s.view === 'songs', s.view);
  await mode(page, 'learn'); s = await lit(page); check('Learn has no second row', s.view === 'learn' && s.subs === '', s);
  await mode(page, 'setup'); s = await lit(page); check('Setup opens', s.view === 'settings' && s.mode === 'setup', s);
  await page.tap('.brand'); s = await lit(page); check('The ORBIT logo opens Learn', s.view === 'learn', s.view);
  await page.reload(); await page.waitForTimeout(500); await mode(page, 'create'); s = await lit(page); check('The last screen in each mode is remembered after a reload', s.view === 'songs', s.view);

  // ---------------------------------------------------------------- score replaces the second row while a set runs
  await mode(page, 'dj'); await sub(page, 'play'); await page.waitForTimeout(100);
  const bar = () => page.evaluate(() => ({ subs: !!document.querySelector('#subtabs [data-view="mix"]').offsetParent, hud: !!document.querySelector('.hud').offsetParent, h: document.querySelector('.topbar').offsetHeight }));
  const idle = await bar(); await page.evaluate(async () => { await ORBIT.engine.ensureRunning(); ORBIT.game.noFail = true; await ORBIT.game.start(); }); await page.waitForTimeout(500);
  const run = await bar(); check('During a set the score takes the place of the screens, without moving the stage', idle.subs && !idle.hud && !run.subs && run.hud && Math.abs(run.h - idle.h) <= 2, { idle, run });
  await mode(page, 'create'); await page.waitForTimeout(100); check('Leaving during a set stops or pauses it', await page.evaluate(() => ORBIT.game.state !== 'running'));

  // ---------------------------------------------------------------- learn
  await mode(page, 'learn'); await page.waitForFunction(() => ORBIT.learn.codeSteps);
  let L = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.learn-card')].map(c => c.dataset.track + ' ' + c.querySelector('.learn-count').textContent), total: document.querySelector('.learn-top .totals b').textContent, wide: document.querySelector('#view-learn').scrollWidth <= innerWidth }));
  check('Learn lists mixing (15), beat pad (7) and live code (13): 35 lessons', L.cards.join() === 'mix 0/15,beat 0/7,code 0/13' && L.total === '0/35' && L.wide, L);
  await page.evaluate(() => { localStorage.removeItem('orbitV42MixLevel'); }); await page.reload(); await page.waitForTimeout(500); await mode(page, 'learn');
  await page.tap('[data-track="mix"] .learn-go'); await page.waitForTimeout(1500);
  check('START on Mixing opens lesson 1 on the decks, with nothing covering it', await page.evaluate(() => ORBIT.ui.view === 'mix' && ORBIT.school.active && ORBIT.school.active.def.id === 'transport' && !document.querySelector('.overlay:not([hidden])')));
  await page.evaluate(() => { ORBIT.school.progress.mix.transport = true; }); await mode(page, 'learn');
  check('A finished lesson is ticked and the next one is offered', await page.evaluate(() => document.querySelector('[data-track="mix"] .learn-count').textContent === '1/15' && /GAIN/.test(document.querySelector('.learn-next').textContent) && /GAIN/.test(document.querySelector('[data-track="mix"] .learn-go').textContent)));
  await page.tap('[data-track="mix"] summary'); await page.waitForTimeout(100); await page.tap('[data-track="mix"] .learn-row'); await page.waitForTimeout(1200);
  check('A gig starts from Learn', await page.evaluate(() => ORBIT.ui.view === 'mix' && ORBIT.school.active && ORBIT.school.active.kind === 'gig'));
  await mode(page, 'learn'); await page.tap('[data-track="beat"] .learn-go'); await page.waitForTimeout(400);
  check('START on Beat pad opens lesson 1 on the pads, with the steps on screen', await page.evaluate(() => { const r = document.getElementById('step-strip').getBoundingClientRect(); return ORBIT.ui.view === 'pads' && ORBIT.school.beatActive.def.id === 'four' && r.height > 20 && r.bottom <= innerHeight; }));

  // ---------------------------------------------------------------- live code
  await mode(page, 'learn'); await page.tap('[data-track="code"] .learn-go'); await deckReady(page); await page.waitForTimeout(500);
  const deck = f => page.evaluate('(' + f.toString() + ')(ORBIT.code.deck, document.getElementById("code-frame").contentDocument)');
  check('START on Live code opens the first step in the deck', await deck((d, doc) => ORBIT.ui.view === 'code' && d.state.step === 0 && d.state.tips && /KICK: s\("bd\*2"\)/.test(d.code()) && document.getElementById('code-wait').hidden));
  check('ORBIT’s own sound engine rests while Live code is open', await page.evaluate(() => ORBIT.engine.ctx.state === 'suspended'));
  await page.evaluate(() => { const d = ORBIT.code.deck; d.setCode('setcpm(140/4)\n\nKICK: s("bd*4")\n', 'step'); return d.go(); }); await page.waitForTimeout(1500);
  check('The deck plays, and the step passes when the code is right', await deck(d => d.playing() && d.ac.state === 'running' && d.state.done.includes('kick')));
  await mode(page, 'learn'); await page.waitForTimeout(300);
  check('Leaving stops the deck and its sound engine', await deck(d => !d.playing() && d.ac.state === 'suspended'));
  check('Learn shows the live code step as done', await page.evaluate(() => document.querySelector('[data-track="code"] .learn-count').textContent === '1/13' && document.querySelector('.learn-top .totals b').textContent === '2/35'));
  await mode(page, 'dj'); await page.waitForTimeout(300); check('Back in DJ, ORBIT’s sound engine wakes on the tap', await page.evaluate(() => ORBIT.engine.ctx.state === 'running')); if (await page.isVisible('#ov-level')) await page.tap('#ov-level [data-level="simple"]');
  await mode(page, 'create'); if ((await lit(page)).view !== 'code') await sub(page, 'code'); await page.waitForTimeout(200);
  check('The deck comes back as you left it', await deck((d, doc) => /bd\*4/.test(d.code()) && !!doc.querySelector('.cm-editor')));
  await page.evaluate(() => ORBIT.code.openTab('sets')); await page.waitForTimeout(200);
  check('Every song is in the deck: ' + 'Sets lists them with previews', await deck((d, doc) => doc.querySelectorAll('.song').length >= 30), await deck((d, doc) => doc.querySelectorAll('.song').length));
  const song = await page.evaluate(async () => { const f = document.getElementById('code-frame').contentDocument, b = f.querySelector('[aria-label="Load Him and Her"]'); b.click(); await new Promise(r => setTimeout(r, 300)); const d = ORBIT.code.deck; await d.go(); await new Promise(r => setTimeout(r, 1500)); const o = { set: d.state.set, playing: d.playing() }; d.halt(); return o; });
  check('Him and Her loads and plays inside ORBIT', song.set === 'Him and Her' && song.playing, song);
  const urls = page._reqs.filter(u => !u.startsWith(BASE) && !/^(blob|data):/.test(u)); check('Nothing is loaded from any other site', urls.length === 0, urls.slice(0, 3));
  // microphone inside the frame (a fake one here)
  const mic = await page.evaluate(async () => { const w = document.getElementById('code-frame').contentWindow; try { const m = await w.navigator.mediaDevices.getUserMedia({ audio: true }); m.getTracks().forEach(t => t.stop()); return 'ok'; } catch (e) { return e.name; } });
  check('The microphone is allowed inside the frame (fake microphone)', mic === 'ok', mic);
  // theme and reset
  await page.evaluate(() => ORBIT.ui.setTheme('grunge')); check('The deck follows ORBIT’s theme', await deck((d, doc) => doc.documentElement.classList.contains('theme-grunge') && !doc.documentElement.classList.contains('theme-aero')));
  check('Changing the theme keeps the right bar', (await lit(page)).subs === 'pads songs code*');
  await page.evaluate(() => { ORBIT.game.resetProgress(); ORBIT.school.resetProgress(); }); check('Reset career progress clears the live code ticks too', await page.evaluate(() => JSON.parse(localStorage.getItem('deck-progress')).done.length === 0 && ORBIT.code.deck.state.done.length === 0));
  // on-screen keyboard: the page is told the visible part got shorter
  await page.evaluate(() => { document.getElementById('code-frame').focus(); const v = window.visualViewport; Object.defineProperty(v, 'height', { get: () => 380, configurable: true }); v.dispatchEvent(new Event('resize')); }); await page.waitForTimeout(200); await page.waitForFunction(() => !document.getElementById('code-frame').style.height, null, { timeout: 2000 }).catch(() => {}); // the repaint nudge makes the frame one pixel shorter for 40 ms
  const kb = await page.evaluate(() => { const r = document.getElementById('code-frame').getBoundingClientRect(); return { h: r.height, top: r.top, bar: !!document.querySelector('.topbar').offsetParent }; });
  check('With the keyboard open the deck takes exactly the space above it', kb.h === 380 && kb.top === 0 && !kb.bar, kb);
  check('No errors on the page', page._errors.length === 0, page._errors.slice(0, 4)); await ctx.close();

  // ---------------------------------------------------------------- sizes
  for (const [name, vp, theme] of [['upright', { width: 395, height: 702 }, 'aero'], ['sideways', { width: 737, height: 287 }, 'aero'], ['small', { width: 320, height: 568 }, 'grunge'], ['ipad', { width: 820, height: 1080 }, 'grunge'], ['ipad-side', { width: 1080, height: 810 }, 'aero'], ['computer', { width: 1280, height: 800 }, 'grunge']]) {
    ({ ctx, page } = await open(vp, theme, name !== 'computer', { orbitV42MixLevel: '"simple"' })); const bad = [];
    for (const v of ['play', 'mix', 'career', 'pads', 'songs', 'code', 'learn', 'settings']) {
      await page.evaluate(v => ORBIT.ui.showView(v), v); if (v === 'code') await deckReady(page); await page.waitForTimeout(250);
      const r = await page.evaluate(v => { const out = [], inside = (e, W, H, n) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1 || r.bottom > H + 1)) out.push(n + ' ' + (e.textContent || e.id).trim().slice(0, 12) + ' ' + Math.round(r.right) + 'x' + Math.round(r.bottom)); };
        const bar = [...document.querySelectorAll('.topbar button')].filter(e => e.offsetParent); bar.forEach(e => inside(e, innerWidth, innerHeight, v)); bar.forEach((a, i) => bar.slice(i + 1).forEach(b => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(v + ' overlap ' + a.textContent.trim() + '/' + b.textContent.trim()); }));
        if (v === 'code') { const w = document.getElementById('code-frame').contentWindow, d = w.document; d.querySelectorAll('nav button, #play, #stop, .faders input').forEach(e => inside(e, w.innerWidth, w.innerHeight, 'deck')); const ed = d.getElementById('ed').getBoundingClientRect(); if (ed.height < 150) out.push('code only ' + Math.round(ed.height) + ' high'); }
        if (document.documentElement.scrollWidth > innerWidth + 1) out.push(v + ' page wider than the screen'); return out; }, v); bad.push(...r);
      if (OUT) await page.screenshot({ path: OUT + name + '-' + v + '.png' });
    }
    check('Layout, ' + name + ' ' + vp.width + 'x' + vp.height + ' ' + theme + ': bar and deck fit on every screen', bad.length === 0 && page._errors.length === 0, bad.concat(page._errors).slice(0, 5)); await ctx.close();
  }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
