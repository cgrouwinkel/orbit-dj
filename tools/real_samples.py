#!/usr/bin/env python3
"""ORBIT DJ recorded-sample loader (v4.6).

The owner asked for real recorded sounds in place of the code-synthesized drums and keys. Every recording used here
comes from a free library whose licence lets anyone copy, change and ship it with no conditions (CC0 1.0 or public
domain). Nothing here is from a commercial pack, a record or an artist. tools/make_sounds.py calls these helpers; the
processed results are committed under sounds/, so the app never downloads anything at run time.

Each file is fetched once from GitHub at a pinned commit (so a rebuild gets the same audio) into tools/.sample-cache
(not committed), decoded with ffmpeg to 44.1 kHz mono, trimmed to its onset and, for pitched instruments, tuned to the
exact root note the manifest declares. sounds/CREDITS.md lists every recording that ended up in the app.
"""
import hashlib, json, os, subprocess, urllib.parse
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', '.sample-cache')
SR = 44100

SOURCES = {
    'spi': {'repo': 'sonic-pi-net/sonic-pi', 'ref': 'd4f4868f3320679d16b9c7d3cb73e063f340c592', 'base': 'etc/samples/',
            'name': 'Sonic Pi sample library', 'license': 'CC0 1.0',
            'note': 'Recordings from freesound.org placed in the public domain (CC0); each file\'s original link is in the Sonic Pi samples README.'},
    'vcsl': {'repo': 'sgossner/VCSL', 'ref': 'c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e', 'base': '',
             'name': 'Versilian Community Sample Library (VCSL)', 'license': 'CC0 1.0', 'note': 'Versilian Studios.'},
    'vsco': {'repo': 'sgossner/VSCO-2-CE', 'ref': '440300901dfe9275fd84e0b7763af1f8443ae62e', 'base': '',
             'name': 'Versilian Studios Chamber Orchestra 2, Community Edition', 'license': 'CC0 1.0', 'note': 'Versilian Studios.'},
    'dbass': {'repo': 'sfzinstruments/dsmolken.double-bass', 'ref': 'c2985eb647109d2a8f30a70071e3e163339d7396', 'base': '',
              'name': 'D. Smolken double bass (1958 Otto Rubner)', 'license': 'CC0 1.0', 'note': 'Played and mapped by D. Smolken; sfzinstruments.'},
    'gbass': {'repo': 'sfzinstruments/karoryfer.growlybass', 'ref': '4f483268fc66b5a6d5781d421c0d11b8d08d3fc6', 'base': '',
              'name': 'Growlybass (Squier Jazz Bass), Karoryfer Samples', 'license': 'CC0 1.0', 'note': 'Karoryfer Samples; sfzinstruments.'},
}
USED = {}  # (src, path) -> list of ORBIT files that use it, for sounds/CREDITS.md


def url(src, path):
    s = SOURCES[src]
    return f'https://raw.githubusercontent.com/{s["repo"]}/{s["ref"]}/' + urllib.parse.quote(s['base'] + path)


def fetch(src, path):
    os.makedirs(CACHE, exist_ok=True)
    key = hashlib.sha1(f'{src}:{SOURCES[src]["ref"]}:{path}'.encode()).hexdigest()[:16]
    raw = os.path.join(CACHE, key + os.path.splitext(path)[1].lower())
    if not os.path.exists(raw) or os.path.getsize(raw) < 64:
        tmp = raw + '.part'
        subprocess.run(['curl', '-sfL', '--retry', '3', '-m', '120', '-o', tmp, url(src, path)], check=True)
        os.replace(tmp, raw)
    return raw


_decoded = {}
def load(src, path, user=None):
    """Recording as float64 mono at 44.1 kHz, starting 1 ms before its onset."""
    if user: USED.setdefault((src, path), []).append(user)
    k = (src, path)
    if k not in _decoded:
        raw = fetch(src, path)
        pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', raw, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
        x = np.frombuffer(pcm, dtype=np.float32).astype(np.float64)
        a = np.abs(x); on = int(np.argmax(a > a.max() * 0.03)); on = max(0, on - int(0.001 * SR))
        _decoded[k] = x[on:].copy()
    return _decoded[k].copy()


def shape(x, dur=None, fade_ms=30, hp=None, lp=None):
    """Cut to dur seconds with a fade, so long room tails do not smear the beat."""
    from scipy.signal import butter, sosfilt
    if hp: x = sosfilt(butter(2, hp, 'high', fs=SR, output='sos'), x)
    if lp: x = sosfilt(butter(2, lp, 'low', fs=SR, output='sos'), x)
    if dur and len(x) > int(dur * SR): x = x[:int(dur * SR)]
    n = min(len(x), int(fade_ms / 1000 * SR))
    if n > 1: x[-n:] *= np.linspace(1, 0, n) ** 2
    return x


def air(x, gain_db, f0=3500.0):
    """High-shelf EQ (RBJ cookbook, slope 1): lifts everything above f0 by gain_db. Real drums and acoustic instruments
    are much darker than the synthesized sounds they replace; on records they are EQ'd brighter, and so are they here."""
    from scipy.signal import lfilter
    if not gain_db: return x
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; cw = np.cos(w); al = np.sin(w) / 2 * np.sqrt(2); sA = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) + (A - 1) * cw + sA), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sA)]
    a = [(A + 1) - (A - 1) * cw + sA, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sA]
    return lfilter(b, a, x)


def excite(x, amount, f0=600.0, drive=4.0):
    """Harmonic exciter: saturate the part of the sound above f0 and mix the new overtones back in. Recorded pianos,
    basses and mallets are close to pure tones next to a synth; this gives them the upper-mid harmonics (1-6 kHz) that
    read as thickness and warmth, without the sizzle of a treble boost (owner, v4.6.0: "ringy", no warmth or thickness)."""
    from scipy.signal import butter, sosfilt
    if not amount: return x
    h = sosfilt(butter(2, f0, 'high', fs=SR, output='sos'), x); m = np.abs(h).max() + 1e-12
    sat = np.tanh(drive * h / m) * m / np.tanh(drive)
    new = sosfilt(butter(2, f0 * 1.5, 'high', fs=SR, output='sos'), sat - h)       # only what saturation added
    new = sosfilt(butter(2, 9000, 'low', fs=SR, output='sos'), new)                # no fizz
    return x + amount * new


def layer(*parts):
    """[(array, gain, delay_ms), ...] summed: stacked claps, snare plus clap, and so on."""
    n = max(len(p[0]) + int(p[2] / 1000 * SR) for p in parts); out = np.zeros(n)
    for x, g, d in parts:
        i = int(d / 1000 * SR); out[i:i + len(x)] += g * x
    return out


# ---------------------------------------------------------------- pitch
def refine_pitch(x, expect):
    """Measured pitch (MIDI, fractional) of a tonal recording, searched within 0.7 semitone of the expected note,
    so a strong overtone can never be mistaken for the fundamental."""
    seg = x[int(0.06 * SR): int(0.06 * SR) + 16384]
    if len(seg) < 4096: seg = x[:16384]
    seg = seg - seg.mean(); n = len(seg)
    f_hi, f_lo = 440 * 2 ** ((expect + 0.7 - 69) / 12), 440 * 2 ** ((expect - 0.7 - 69) / 12)
    t0, t1 = max(2, int(SR / f_hi)), min(n // 2, int(SR / f_lo) + 1)
    fx = np.fft.rfft(seg, 2 * n); acf = np.fft.irfft(fx * np.conj(fx))[:t1 + 2]
    e = np.cumsum(seg[::-1] ** 2)[::-1]; norm = np.sqrt(e[0] * e[:t1 + 2]) + 1e-12; r = acf / norm
    k = t0 + int(np.argmax(r[t0:t1 + 1]))
    if 1 <= k < len(r) - 1:  # parabolic interpolation
        a, b, c = r[k - 1], r[k], r[k + 1]; d = 0.5 * (a - c) / (a - 2 * b + c + 1e-12); k = k + float(np.clip(d, -1, 1))
    return 69 + 12 * np.log2(SR / k / 440)


def spectral_pitch(x, expect):
    """Pitch from the strongest spectral peak within 0.7 semitone of the expected note. Better than the autocorrelation
    above for mallet instruments (vibraphone, glockenspiel), whose overtones are not whole multiples of the note."""
    seg = x[int(0.02 * SR): int(0.02 * SR) + 32768]; seg = seg * np.hanning(len(seg))
    F = np.abs(np.fft.rfft(seg, 8 * len(seg))); fr = np.fft.rfftfreq(8 * len(seg), 1 / SR)
    lo, hi = 440 * 2 ** ((expect - 0.7 - 69) / 12), 440 * 2 ** ((expect + 0.7 - 69) / 12)
    m = (fr >= lo) & (fr <= hi); f = fr[m][np.argmax(F[m])]
    return 69 + 12 * np.log2(f / 440)


def retune(x, cents):
    """Shift pitch by resampling (cents > 0 = higher). Used only for the few cents of tuning error in a recording."""
    if abs(cents) < 0.5: return x
    ratio = 2 ** (cents / 1200); n = int(len(x) / ratio)
    return np.interp(np.arange(n) * ratio, np.arange(len(x)), x)


def note(src, path, expect, root, dur, fade_ms=120, user=None, mallet=False, **kw):
    """A pitched recording of note `expect` (MIDI), tuned to exactly `root`, cut to `dur` seconds."""
    x = load(src, path, user)
    meas = spectral_pitch(x, expect) if mallet else refine_pitch(x, expect)
    x = retune(x, (root - meas) * 100)
    return shape(x, dur, fade_ms, **kw), meas


def credits_md(path):
    by_src = {}
    for (src, p), users in sorted(USED.items()):
        by_src.setdefault(src, []).append((p, sorted(set(users))))
    lines = ['# Recorded sounds in ORBIT DJ', '',
             'Generated by tools/make_sounds.py. Every recording below is free to copy, change and ship with no conditions',
             '(CC0 1.0 public-domain dedication). They were trimmed, tuned, levelled and in places layered or processed for ORBIT.',
             'Sounds not listed here (synth basses, supersaws, plucks, pads, risers, crowd) are synthesized by tools/make_sounds.py.', '']
    for src, items in by_src.items():
        s = SOURCES[src]
        lines += [f'## {s["name"]}', '', f'- Licence: {s["license"]}. {s["note"]}',
                  f'- Source: https://github.com/{s["repo"]} at commit `{s["ref"][:10]}`', '', '| Recording | Used for |', '|---|---|']
        for p, users in items:
            lines.append(f'| `{s["base"]}{p}` | {", ".join(users)} |')
        lines.append('')
    with open(path, 'w') as f: f.write('\n'.join(lines))
