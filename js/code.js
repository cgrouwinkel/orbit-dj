/* ORBIT — Create → Live code. Runs the Live code deck (code/, a Strudel instrument) in a frame of the same site.
 * It keeps its own sound engine, so only one of the two ever plays: ORBIT's rests while this screen is open,
 * and the deck stops and rests when you leave. The frame (about 2 MB of engine) starts loading when Create or Learn opens,
 * so it is there by the time Live code is tapped, and it stays laid out while hidden: an iPhone puts frames that are not on
 * screen to sleep, and one that wakes late shows an empty terminal until something is tapped.
 * code/ comes from tools/sync_deck.py; do not edit it by hand.
 */
(function () {
  'use strict';
  const O = window.ORBIT, E = O.engine, $ = O.$;
  const frame = $('#code-frame'), wait = $('#code-wait'), waitText = $('#code-wait-text'), retry = $('#code-retry'), html = document.documentElement;
  let deck = null, loading = false, slow = 0, queue = [];

  const win = () => { try { return frame.contentWindow; } catch (e) { return null; } };
  const doc = () => { try { return frame.contentDocument; } catch (e) { return null; } };
  const drawn = () => { const d = doc(); return !!(d && d.getElementById('app')); };

  function load() {
    if (deck || loading) return;
    loading = true; retry.hidden = true; wait.hidden = false; waitText.textContent = 'Getting the code deck ready.';
    frame.src = 'code/index.html';
    clearTimeout(slow); slow = setTimeout(() => { if (!deck) failed(); }, 25000);
  }
  function failed() {
    if (drawn()) { wait.hidden = true; return; } // the deck is on screen and explains itself
    loading = false; wait.hidden = false; retry.hidden = false;
    waitText.textContent = window.ORBIT_STANDALONE ? 'Live code needs the full website version of ORBIT.' : 'The code deck did not load. Check your connection.';
  }
  frame.addEventListener('load', () => { if (!frame.getAttribute('src')) return; if (drawn()) look(); else { clearTimeout(slow); failed(); } });
  // Make the browser lay the frame out and paint it now: a one-pixel change of size, and the terminal measured by hand.
  let nudges = [];
  function nudge() {
    if (O.ui.view !== 'code') return;
    frame.style.height = 'calc(100% - 1px)'; void frame.offsetHeight; if (deck) deck.draw();
    setTimeout(() => { frame.style.height = ''; void frame.offsetHeight; if (deck) deck.draw(); }, 40);
  }
  function wakeFrame() { nudges.forEach(clearTimeout); nudges = [0, 150, 500, 1200, 2500].map(ms => setTimeout(nudge, ms)); }
  retry.addEventListener('click', load);

  // the deck speaks up when it is ready and when lesson progress is saved
  window.addEventListener('message', e => {
    if (e.source !== win() || !e.data || !e.data.orbitDeck) return;
    if (e.data.orbitDeck === 'ready') {
      deck = win().deck; loading = false; clearTimeout(slow); wait.hidden = true;
      if (O.ui.view === 'code') { deck.enter(); wakeFrame(); } else deck.leave();
      queue.splice(0).forEach(fn => fn(deck));
    }
    if (e.data.orbitDeck === 'progress') O.emit('code-progress');
  });

  // same theme and motion setting as the rest of ORBIT
  function look() {
    const d = doc(); if (!d) return;
    const h = d.documentElement; h.classList.toggle('theme-aero', html.classList.contains('theme-aero')); h.classList.toggle('theme-grunge', !html.classList.contains('theme-aero'));
    h.classList.toggle('reduce-motion', O.reducedMotion());
  }
  O.on('theme', look);

  // The on-screen keyboard: a frame is not told about it, so shrink the frame to what is left and hide ORBIT's bar.
  // The deck sees its window get shorter and switches to its typing layout by itself.
  const vv = window.visualViewport;
  function fit() {
    const inside = document.activeElement === frame, hidden = vv ? window.innerHeight - vv.height : 0;
    const on = O.ui.view === 'code' && inside && hidden > 120 && vv.scale < 1.02;
    html.classList.toggle('code-typing', on);
    if (on) { html.style.setProperty('--kb-h', Math.round(vv.height) + 'px'); html.style.setProperty('--kb-top', Math.round(vv.offsetTop) + 'px'); }
    else if (O.ui.view === 'code' && (window.scrollY || (vv && vv.offsetTop > 0 && vv.scale < 1.02))) window.scrollTo(0, 0);
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }

  O.on('progress-reset', () => { // Setup → Reset clears these lesson ticks too
    O.store.set('deck-progress', { kind: 'progress', done: [], step: 0, at: Date.now() });
    if (deck) { deck.state.done = []; deck.state.step = 0; }
  });

  O.code = {
    get deck() { return deck; },
    get ready() { return !!deck; },
    warm: load, // called when Create or Learn opens
    enter() { E.rest(); look(); load(); fit(); if (deck) { deck.unlock(); deck.enter(); } wakeFrame(); },
    leave() { html.classList.remove('code-typing'); queue = []; nudges.forEach(clearTimeout); if (deck) deck.leave(); },
    // run something on the deck as soon as it is there
    use(fn) { if (deck) fn(deck); else { queue = [fn]; load(); } },
    openStep(i) { O.ui.showView('code'); O.code.use(d => d.openStep(i)); },
    openTab(id) { O.ui.showView('code'); O.code.use(d => d.openTab(id)); }
  };
})();
