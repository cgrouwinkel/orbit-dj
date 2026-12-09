#!/usr/bin/env python3
"""Add a finished song (one audio file, e.g. an AI-generated track) to ORBIT's deck library.

  python3 tools/add_song.py SRC.mp3 --id neon2 --title "Night Bus" --style house --sub "Tech house" --bpm 124 [--bass 3]

It measures what the decks need and cannot guess: the exact tempo (searched within 4 % of --bpm), where beat 1 of bar 1
falls, how many bars there are, and a rough section map (8-bar phrases labelled by loudness: mix-in, verse, build, drop,
breakdown, mix-out). It levels the song to the same loudness as the others (-13 dB RMS, peaks under -1 dB), optionally
lifts the bass (--bass dB, low shelf at 110 Hz), writes tracks/<id>.mp3 and prints the manifest entry as JSON.
tools/build_tracks_manifest.py (or the caller) merges entries into js/tracks-manifest.js.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def decode(path):
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).astype(np.float64).reshape(-1, 2)


def onset_env(mono, hop=256):
    """Spectral-flux onset strength at SR/hop frames per second, plus a low-band (kick) version."""
    n = 1024; win = np.hanning(n); frames = 1 + (len(mono) - n) // hop
    idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
    S = np.abs(np.fft.rfft(mono[idx] * win, axis=1)); L = np.log1p(30 * S)
    d = np.maximum(0, np.diff(L, axis=0, prepend=L[:1]))
    fr = np.fft.rfftfreq(n, 1 / SR)
    return d.sum(1), d[:, fr < 150].sum(1), SR / hop, d[:, (fr >= 90) & (fr < 200)].sum(1)  # frame i covers samples [i*hop, i*hop + n): an onset shows up about one hop early


def tempo_and_phase(env, low, fps, bpm0, span=0.04, mono=None, body=None):
    """Best tempo near bpm0 and the time of the first beat: a comb of beat-spaced pulses slid over the onset envelope."""
    e = env - np.mean(env); e[e < 0] = 0; t_total = len(e) / fps
    best = (-1, bpm0, 0.0)
    for bpm in np.arange(bpm0 * (1 - span), bpm0 * (1 + span) + 1e-9, 0.02):
        beat = 60 / bpm; nb = int(t_total / beat) - 2
        if nb < 16: continue
        for ph in np.arange(0, beat, 0.004):
            pos = ((ph + beat * np.arange(nb)) * fps).astype(int); pos = pos[pos < len(e)]
            sc = e[pos].mean()
            if sc > best[0]: best = (sc, bpm, ph)
    _, bpm, ph = best
    # refine both on a finer grid around the winner
    for bpm2 in np.arange(bpm - 0.03, bpm + 0.0301, 0.002):
        beat = 60 / bpm2; nb = int(t_total / beat) - 2
        for ph2 in np.arange(ph - 0.006, ph + 0.0061, 0.001):
            pos = np.round((ph2 + beat * np.arange(nb)) * fps).astype(int); pos = pos[(pos >= 0) & (pos < len(e))]
            sc = e[pos].mean()
            if sc > best[0]: best = (sc, bpm2, ph2)
    _, bpm, ph = best; beat = 60 / bpm
    # Phase from the kick, not from everything: in house and garage the off-beat hats and claps are the strongest broadband
    # onsets, and off-beat bass notes are the strongest sub onsets, so a grid locked to either sits half a beat late.
    # Tempo comes from all onsets; where the beat falls comes from the kick's body (90-200 Hz), which was the one band
    # that peaked on the beat in every song checked by hand.
    kb = (body if body is not None else low); kb = kb - np.mean(kb); kb[kb < 0] = 0; nb = int(t_total / beat) - 2
    phs = np.arange(0, beat, 0.001); scs = []
    for ph2 in phs:
        pos = np.round((ph2 + beat * np.arange(nb)) * fps).astype(int); pos = pos[pos < len(kb)]
        scs.append(kb[pos].mean())
    scs = np.array(scs); ph = float(phs[int(np.argmax(scs))])
    # Prior: a song starts on a beat. If putting a beat on the first sound scores nearly as well, take that.
    if mono is not None:
        loud = np.where(np.abs(mono) > 0.03)[0]
        if len(loud):
            pc = (loud[0] / SR - 0.013) % beat; dist = np.minimum(np.abs(phs - pc), beat - np.abs(phs - pc)); near = dist <= 0.008
            if scs[near].max() >= 0.85 * scs.max(): ph = float(phs[near][int(np.argmax(scs[near]))])
    if beat - ph < 0.03: ph -= beat  # a beat that lands right at the start of the file
    # which of the four beats is beat 1: the one where the low band (kick, bass note changes) hits hardest on bar starts
    l = low - np.mean(low); l[l < 0] = 0; nb = int(t_total / beat) - 2; sc = []
    for k in range(4):
        pos = np.round((ph + beat * (k + 4 * np.arange(nb // 4))) * fps).astype(int); pos = pos[pos < len(l)]
        sc.append(l[pos].mean() + 0.5 * e[pos].mean() / (e.mean() + 1e-9) * l.mean())
    k_low = int(np.argmax(sc)); margin = sc[k_low] / (sorted(sc)[-2] + 1e-12)
    # Prior: a song starts on beat 1. The first beat with sound on it is taken as the downbeat unless the low band points
    # clearly (by 25 % or more) at another beat, which happens when a track opens with a pickup.
    thr = 0.15 * np.percentile(e, 99); k_start = 0
    for k in range(16):
        i = max(0, int(round((ph + beat * k) * fps))); t = ph + beat * k
        # the flux cannot see an onset on the very first frame, so at the start of the file go by loudness instead
        heard = e[max(0, i - 2): i + 3].max() > thr or (mono is not None and t < 0.08 and np.abs(mono[max(0, int((t - 0.02) * SR)): int((t + 0.07) * SR)]).max() > 0.1)
        if heard: k_start = k % 4; start_beat = k; break
    else: start_beat = 0
    if margin >= 1.5 and k_low != k_start: first = ph + beat * k_low; how = f'low band (x{margin:.2f})'
    else: first = ph + beat * start_beat; how = f'song start (low band x{margin:.2f} for beat {k_low - k_start})'
    while first - 4 * beat >= -0.02 and how.startswith('low'): first -= 4 * beat
    first += 0.013  # the flux frame that shows an onset starts about 13 ms before it (measured on songs with a known beat 1)
    return float(bpm), float(max(0.0, first)), float(best[0] / (e.mean() + 1e-9)), how


def sections(mono, bpm, first, bars):
    bar = 240 / bpm; nblk = max(1, bars // 8); en = []
    for b in range(nblk):
        seg = mono[int((first + b * 8 * bar) * SR): int((first + (b + 1) * 8 * bar) * SR)]
        en.append(10 * np.log10(np.mean(seg ** 2) + 1e-12) if len(seg) else -99)
    en = np.array(en); labels = ['verse'] * nblk
    if nblk >= 4:
        inner = list(range(1, nblk - 1)); order = sorted(inner, key=lambda i: -en[i])
        drops = sorted(order[:max(1, len(inner) // 3)])
        for n, i in enumerate(drops): labels[i] = 'drop' if n == 0 else 'drop2'
        for i in drops:
            if i - 1 >= 1 and labels[i - 1] == 'verse': labels[i - 1] = 'break' if i - 2 in drops else 'build'
        rest = [i for i in inner if labels[i] == 'verse' and i > drops[0]]
        if rest: labels[min(rest, key=lambda i: en[i])] = 'break'
        if 'verse' not in labels[1:drops[0]] and drops[0] >= 2 and labels[1] != 'build': labels[1] = 'intro'
    labels[0] = 'mixin'
    if nblk >= 2: labels[-1] = 'mixout'
    if nblk >= 3 and labels[1] == 'verse' and 'verse' in labels[2:]: labels[1] = 'intro'
    out = [{'sec': s, 'bar': i * 8, 'bars': 8} for i, s in enumerate(labels)]
    if bars % 8 and out: out[-1]['bars'] += bars % 8
    return out, [round(float(v), 1) for v in en]


def low_shelf(x, gain_db, f0=110.0):
    if not gain_db: return x
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; cw = np.cos(w); al = np.sin(w) / 2 * np.sqrt(2); sA = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) - (A - 1) * cw + sA), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sA)]
    a = [(A + 1) + (A - 1) * cw + sA, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sA]
    return lfilter(b, a, x, axis=0)


def level(x, rms_db=-13.0, peak_db=-1.0):
    """Gain to the target RMS; peaks above the ceiling are soft-limited (tanh knee), as tools/render_tracks.js does."""
    g = 10 ** (rms_db / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-12); y = x * g; ceil = 10 ** (peak_db / 20); knee = ceil * 0.7
    over = np.abs(y) > knee
    y[over] = np.sign(y[over]) * (knee + (ceil - knee) * np.tanh((np.abs(y[over]) - knee) / (ceil - knee)))
    return y, float(np.mean(over) * 100)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('--id', required=True); ap.add_argument('--title', required=True)
    ap.add_argument('--style', required=True); ap.add_argument('--sub', default=''); ap.add_argument('--bpm', type=float, required=True)
    ap.add_argument('--key', default=''); ap.add_argument('--bass', type=float, default=0.0); ap.add_argument('--swing', type=float, default=0.0)
    ap.add_argument('--dry', action='store_true', help='analyse only, write nothing')
    a = ap.parse_args()
    x = decode(a.src)
    # trim leading / trailing silence (keep 50 ms of lead-in, like the rendered songs)
    amp = np.abs(x).max(1); loud = np.where(amp > 10 ** (-50 / 20))[0]; s0 = max(0, loud[0] - int(0.05 * SR)); x = x[s0: loud[-1] + int(0.2 * SR)]
    x = low_shelf(x, a.bass); x, shaped = level(x)
    mono = x.mean(1); env, low, fps, body = onset_env(mono)
    bpm, first, conf, how = tempo_and_phase(env, low, fps, a.bpm, mono=mono, body=body)
    bar = 240 / bpm; bars = int((len(mono) / SR - first) / bar)
    secs, en = sections(mono, bpm, first, bars)
    loudi = np.where(np.abs(x).max(1) > 0.03)[0]; lead = first - (loudi[0] / SR if len(loudi) else 0.0)  # the browser finds the first loud sample itself (MP3 decoders pad differently) and adds this
    entry = {'lead': round(float(lead), 3), 'id': a.id, 'title': a.title, 'style': a.style, 'bpm': round(bpm, 2), 'key': a.key, 'file': f'tracks/{a.id}.mp3', 'first': round(first, 3), 'bars': bars,
             'duration': round(len(mono) / SR, 3), 'swing': a.swing, 'sections': secs,
             'rmsDb': round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)))), 1), 'peakDb': round(float(20 * np.log10(np.abs(x).max())), 1), 'shapedPct': round(shaped, 2), 'made': 'ai'}
    if a.sub: entry['sub'] = a.sub
    if not a.dry:
        out = os.path.join(ROOT, 'tracks', a.id + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', out], input=x.astype(np.float32).tobytes(), check=True)
        entry['kb'] = os.path.getsize(out) // 1024
    print(json.dumps(entry)); print(f'# {a.id}: beat confidence {conf:.1f}, downbeat from {how}, 8-bar loudness {en}', file=sys.stderr)


if __name__ == '__main__':
    main()
