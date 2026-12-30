/* ORBIT — Learn: every lesson in one place, with your progress and what to do next.
 * It owns no lessons. Mixing and beat pad lessons live in js/school.js, live code lessons in code/lessons.js;
 * this page lists them, counts the ticks and opens the right screen on the right lesson.
 */
(function () {
  'use strict';
  const O = window.ORBIT, E = O.engine, SC = O.school, S = O.store, $ = O.$, ui = O.ui;
  const root = $('#view-learn'), TRACK = 'orbitV5Track';
  let codeSteps = null; // titles and ids, read from the deck's own lesson file
  const codeDone = () => ((S.get('deck-progress', {}) || {}).done || []);

  function trainer() { ui.showView('pads'); const t = document.querySelector('[data-bptab="train"]'); if (t) t.click(); }
  // The lesson starts before the screen opens, so the first-visit question on Mix does not cover it.
  const startMix = id => { E.unlock(); SC.startLesson(id); ui.showView('mix'); };
  const startGig = id => { E.unlock(); SC.startGig(id); ui.showView('mix'); };

  function tracks() {
    const P = SC.progress, stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
    return [
      { id: 'mix', ico: 'i-decks', name: 'MIXING', blurb: 'One lesson for every control on a two-deck controller, then your first blend.',
        items: SC.LESSONS.map(l => ({ name: l.name, done: !!P.mix[l.id], go: () => startMix(l.id) })),
        extraName: 'GIGS: MIXES THAT GET A SCORE',
        extra: SC.GIGS.map(g => ({ name: g.name, note: P.gigs[g.id] ? P.gigs[g.id].grade + ' · ' + P.gigs[g.id].score : 'NOT PLAYED', done: !!P.gigs[g.id], go: () => startGig(g.id) }))
          .concat({ name: 'CLUB NIGHT', note: P.night ? stars(P.night.stars) : 'NOT PLAYED', done: !!P.night, go: () => { ui.showView('mix'); E.unlock(); O.night.start(); } }) },
      { id: 'beat', ico: 'i-pads', name: 'BEAT PAD', blurb: 'Program a beat, drum it by hand, record it and arrange it.',
        items: SC.BEAT_LESSONS.map(l => ({ name: l.name, done: !!P.beat[l.id], go: () => { E.unlock(); trainer(); SC.startBeat(l.id); } })),
        extraName: 'CHALLENGES: COPY A BEAT BY EAR',
        extra: SC.BEAT_CHALLENGES.map(c => { const r = P.challenges[c.id]; return { name: c.name, note: r ? stars(r.stars) : 'NOT PLAYED', done: !!(r && r.stars), go: () => { E.unlock(); trainer(); SC.startChallenge(c.id).then(() => SC.listenChallenge()); } }; }) },
      { id: 'code', ico: 'i-code', name: 'LIVE CODE', blurb: 'Build a track by typing it, one line at a time. You start with a single kick.',
        items: (codeSteps || []).map((s, i) => ({ name: s.title.toUpperCase(), done: codeDone().includes(s.id), go: () => O.code.openStep(i) })),
        extraName: 'THEN PLAY WITH IT',
        extra: [
          { name: 'TAKE A SONG APART', note: 'SETS', go: () => O.code.openTab('sets') },
          { name: 'VOICE TO CODE', note: 'MICROPHONE', go: () => O.code.openTab('voice') },
          { name: 'GUITAR TO CODE', note: 'MICROPHONE', go: () => O.code.openTab('guitar') }] }
    ];
  }

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#' + id); s.append(u); return s; };
  const button = (cls, text, go) => { const b = el('button', cls, text); b.addEventListener('click', go); return b; };
  const open = {}; // which lists are unfolded, kept while the app is open

  function next(t) { const i = t.items.findIndex(x => !x.done); return i < 0 ? null : { i, item: t.items[i] }; }
  const start = (t, go) => () => { S.set(TRACK, t.id); go(); };

  function card(t) {
    const c = el('article', 'learn-card'), done = t.items.filter(x => x.done).length, n = next(t);
    c.dataset.track = t.id;
    const head = el('div', 'learn-head'); const ico = el('span', 'tour-ico'); ico.append(icon(t.ico)); head.append(ico, el('h2', '', t.name), el('b', 'learn-count', t.items.length ? done + '/' + t.items.length : ''));
    const meter = el('div', 'meter'), fill = el('i'); fill.style.width = (t.items.length ? done / t.items.length * 100 : 0) + '%'; meter.append(fill);
    c.append(head, el('p', 'learn-blurb', t.blurb), meter);
    if (t.items.length) {
      const go = n ? n.item : t.items[0];
      const b = button('btn learn-go is-on', '', start(t, go.go)); b.append(el('span', '', n ? (done ? 'NEXT' : 'START') : 'DO IT AGAIN'), el('b', '', go.name)); c.append(b);
      const d = el('details', 'learn-all'); d.open = t.id in open ? open[t.id] : window.innerWidth >= 900 && window.innerHeight >= 600; d.addEventListener('toggle', () => { open[t.id] = d.open; });
      d.append(el('summary', '', 'All ' + t.items.length + ' lessons'));
      const list = el('div', 'lesson-list');
      t.items.forEach((x, k) => { const r = button('lesson-row' + (x.done ? ' is-done' : '') + (n && n.i === k ? ' is-on' : ''), '', start(t, x.go)); r.append(el('i', '', x.done ? '✓' : k + 1), el('span', '', x.name)); r.setAttribute('aria-label', x.name + (x.done ? ', done' : '')); list.append(r); });
      d.append(list, el('div', 'eyebrow learn-sub', t.extraName));
      const more = el('div', 'learn-extra');
      t.extra.forEach(x => { const r = button('learn-row' + (x.done ? ' is-done' : ''), '', start(t, x.go)); r.append(el('b', '', x.name), el('em', '', x.note)); more.append(r); });
      d.append(more); c.append(d);
    } else c.append(el('p', 'note', window.ORBIT_STANDALONE ? 'Live code lessons are in the full website version of ORBIT.' : 'These lessons did not load. Check your connection.'));
    return c;
  }

  function render() {
    const T = tracks(), all = T.flatMap(t => t.items), done = all.filter(x => x.done).length;
    const keep = root.scrollTop;
    const head = el('div', 'learn-top'), title = el('div');
    title.append(el('div', 'eyebrow', 'MIXING · BEATS · LIVE CODE'), el('h1', 'display', 'LEARN'));
    const tot = el('div', 'totals'), cell = el('div'); cell.append(el('b', '', done + '/' + all.length), el('small', '', 'LESSONS DONE')); tot.append(cell); head.append(title, tot);
    // one clear next step: carry on where you were, or start at the beginning
    const mine = T.find(t => t.id === S.get(TRACK, '')) || T[0], n = next(mine) || T.map(next).find(Boolean), owner = next(mine) ? mine : T.find(next) || mine;
    const up = el('div', 'learn-next');
    if (!done) {
      const txt = el('div'); txt.append(el('b', '', 'New here?'), el('p', '', 'The tour shows what each part of ORBIT is for. Nothing plays until you tap.')); const row = el('div', 'learn-btns');
      row.append(button('btn is-on', 'TAKE THE TOUR', ui.tourOpen), button('btn', 'LEARN THE GAME', () => { ui.showView('play'); ui.openOverlay('ov-intro'); })); up.append(txt, row);
    } else {
      const txt = el('div'); txt.append(el('b', '', n ? 'Up next: ' + n.item.name : 'Every lesson done'), el('p', '', n ? owner.name + ' · lesson ' + (n.i + 1) + ' of ' + owner.items.length : 'Gigs and challenges are where it gets fun.')); up.append(txt);
      if (n) { const row = el('div', 'learn-btns'); row.append(button('btn is-on', 'KEEP GOING', start(owner, n.item.go))); up.append(row); }
    }
    const grid = el('div', 'learn-grid'); grid.append(...T.map(card));
    const guides = el('div', 'learn-guides'); guides.append(el('div', 'eyebrow', 'GUIDES'));
    const g = el('div', 'learn-btns');
    [['CONTROLLER MAP', ui.openMap], ['THE GEAR BEHIND THE SOUND', () => $('#set-rigs').click()], ['PLUG IN A REAL CONTROLLER', () => $('#set-midi').click()], ['APP TOUR', ui.tourOpen], ['GAME TUTORIAL', () => { ui.showView('play'); ui.openOverlay('ov-intro'); }]].forEach(([t, go]) => g.append(button('btn btn-small', t, go)));
    guides.append(g);
    const show = el('div', 'learn-guides learn-show'); show.append(el('div', 'eyebrow', 'SHOW ME HOW · WATCH IT DONE, THEN DO IT'));
    const sg = el('div', 'show-list'); Object.keys(O.show ? O.show.TOURS : {}).forEach(id => { if (id === 'code' && window.ORBIT_STANDALONE) return; const x = O.show.TOURS[id], b = button('learn-row show-row', '', () => O.show.tour(id)); b.dataset.tour = id; b.append(el('b', '', x.name), el('em', '', x.blurb)); sg.append(b); });
    show.append(sg);
    root.replaceChildren(head, up, show, grid, guides); root.scrollTop = keep;
  }

  const again = () => { if (ui.view === 'learn') render(); };
  ['code-progress', 'progress-reset', 'gig-result', 'challenge-result'].forEach(ev => O.on(ev, again));
  O.learn = { render, tracks, get codeSteps() { return codeSteps; } };
  if (!window.ORBIT_STANDALONE) import(new URL('code/lessons.js', document.baseURI).href).then(m => { codeSteps = m.STEPS.map(s => ({ id: s.id, title: s.title })); again(); }).catch(() => {});
})();
