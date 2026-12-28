#!/usr/bin/env python3
"""Copy the Live code deck into ORBIT's code/ folder and apply the few changes it needs to live there.

Usage:  python3 tools/sync_deck.py DECK_DIR
DECK_DIR is a full copy of the deck's own files (index.html, app.js, engine.js, kit/, songs/ ...), as served by
https://live-code-deck.netlify.app. Everything in code/ is replaced except orbit-skin.css, which is ORBIT's own.

Each change below names the exact text it expects. If the deck has changed there, this stops and says which one,
so nothing is ever patched by guesswork.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'code')
CODE = ['app.js', 'engine.js', 'lessons.js', 'orbit.js', 'himher.js', 'tune.js', 'guitar.js', 'voice.js', 'mic.js', 'LICENSE.txt']
DIRS = ['kit', 'songs', 'previews', 'font', 'ear']


def swap(text, old, new, what):
    if text.count(old) != 1:
        sys.exit(f'The deck changed: "{what}" matched {text.count(old)} times. Update tools/sync_deck.py.')
    return text.replace(old, new)


def page(html):
    html = re.sub(r'<!-- This site is hosted on Netlify\..*?-->\n?', '', html, flags=re.S)
    html = re.sub(r'<script async src="/\.netlify/[^>]*></script>\s*', '', html)
    html = re.sub(r' data-build="[^"]*"', '', html, count=1)  # ORBIT's service worker handles updates, not the deck
    html = re.sub(r'<link rel="manifest"[^\n]*\n', '', html)
    html = re.sub(r'<link rel="preconnect"[^\n]*\n', '', html)
    html = re.sub(r'<link href="https://fonts\.googleapis\.com[^\n]*\n', '', html)  # ORBIT loads nothing from other sites
    html = re.sub(r'<meta name="(claude:search|mobile-web-app-capable|apple-mobile-web-app-[a-z-]+)"[^\n]*\n', '', html)
    html = swap(html, '<title>Live code deck</title>', '<title>Live code · ORBIT</title>', 'title')
    html = swap(html, '</head>', """<script>
  // Same look as the rest of ORBIT, set before the first paint. js/code.js in the parent page keeps it in step.
  (function (h) { var t = null, m = null; try { t = localStorage.getItem('orbitArcadeTheme'); m = localStorage.getItem('orbitV2Motion'); } catch (e) {} h.classList.add('in-orbit', t === 'aero' ? 'theme-aero' : 'theme-grunge'); if (m === '"reduce"') h.classList.add('reduce-motion'); })(document.documentElement);
</script>
</head>""", 'end of head')
    return swap(html, '<script type="module" src="app.js"></script>', '<link rel="stylesheet" href="orbit-skin.css">\n<script type="module" src="app.js"></script>', 'script tag')


def app(js):
    # The parent page shrinks the frame when the on-screen keyboard opens, so the deck must not guess its height as well.
    js = swap(js, 'framed = window.parent !== window;', "framed = window.parent !== window && !document.documentElement.classList.contains('in-orbit');", 'framed')
    # What js/code.js needs: stop everything on the way out, open a lesson or a tab, and hear about progress and playing.
    js = swap(js, 'self.deck = { mirror, ac, state, query, check, STEPS, SETS, out: () => limit };', """self.deck = { mirror, ac, state, query, check, STEPS, SETS, out: () => limit, openStep, playing, code, setCode, go, halt,
    openTab(id) { state.tab = id; if (id === 'sets') state.view = 'songs'; panel(true); if (id === 'voice') recallVoice(); if (id === 'guitar') micHere(); },
    leave() { halt(); hush(); hushAlone(); stopGuitar(); leaveVoice(); M.drop(); $('msg').className = ''; document.activeElement?.blur?.(); return ac.suspend().catch(() => {}); } };
  tellOrbit('ready');""", 'self.deck')
    js = swap(js, '/* ---------- state ---------- */\n', """/* ---------- ORBIT ---------- */
const tellOrbit = (what) => { if (window.parent !== window) window.parent.postMessage({ orbitDeck: what }, location.origin === 'null' ? '*' : location.origin); };

/* ---------- state ---------- */
""", 'state')
    js = swap(js, "const p = { kind: 'progress', done: state.done, step: state.step, at: Date.now() }; local.set('progress', p);", "const p = { kind: 'progress', done: state.done, step: state.step, at: Date.now() }; local.set('progress', p); tellOrbit('progress');", 'saveProgress')
    return js


def main():
    if len(sys.argv) != 2 or not os.path.isfile(os.path.join(sys.argv[1], 'app.js')):
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    skin = os.path.join(OUT, 'orbit-skin.css')
    keep = open(skin, encoding='utf-8').read() if os.path.isfile(skin) else ''
    for name in os.listdir(OUT):
        p = os.path.join(OUT, name)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    for f in CODE:
        shutil.copyfile(os.path.join(src, f), os.path.join(OUT, f))
    for d in DIRS:
        shutil.copytree(os.path.join(src, d), os.path.join(OUT, d))
    read = lambda p: open(os.path.join(src, p), encoding='utf-8').read()
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page(read('index.html')))
    open(os.path.join(OUT, 'app.js'), 'w', encoding='utf-8').write(app(read('app.js')))
    open(skin, 'w', encoding='utf-8').write(keep)
    build = re.search(r'data-build="([^"]*)"', read('index.html'))
    open(os.path.join(OUT, 'DECK-BUILD.txt'), 'w', encoding='utf-8').write((build.group(1) if build else 'unknown') + '\n')
    n = sum(len(f) for _, _, f in os.walk(OUT))
    print(f'code/ is deck build {build.group(1) if build else "unknown"}, {n} files')


if __name__ == '__main__':
    main()
