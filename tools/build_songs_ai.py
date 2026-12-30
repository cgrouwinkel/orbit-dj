#!/usr/bin/env python3
"""Write js/songs-ai.js from tools/ai-songs/*.json, one entry per finished song: ElevenLabs ones printed by tools/add_song.py (made: ai),
Live code deck ones written by tools/deck-songs/master.py (made: code)."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = ['lowceiling', 'wobbletax', 'lastbus', 'afterdark', 'loudmouth', 'oldphotos', 'backontop', 'stoopcypher', 'sundaycrates', 'glitterriot', 'velvetrope', 'handsuphigh', 'bucharest', 'midnightterrace', 'smokeandsax', 'sweatequity', 'laserheart', 'firstlight', 'cloudhopper', 'paperhearts', 'slowhaze', 'himandher', 'backontop132', 'backontopme', 'himandher125', 'himandher15', 'himandherall']
d = os.path.join(ROOT, 'tools', 'ai-songs'); ids = [f[:-5] for f in sorted(os.listdir(d)) if f.endswith('.json')]
ids = [i for i in ORDER if i in ids] + [i for i in ids if i not in ORDER]
L = [json.load(open(os.path.join(d, i + '.json'))) for i in ids]
for e in L: assert os.path.exists(os.path.join(ROOT, e['file'])), e['file']
head = ("/* Produced songs (v4.7): finished audio generated with ElevenLabs Music from the owner's prompts, measured by tools/add_song.py,\n"
        "   and the Live code deck's songs (v4.17, made: 'code'), rendered from code by tools/deck-songs.\n"
        "   lead = seconds from the first audible sample to beat 1 of bar 1. They go first in the deck library. */\n")
open(os.path.join(ROOT, 'js', 'songs-ai.js'), 'w').write(head + 'window.ORBIT_TRACKS = ' + json.dumps(L, separators=(',', ':')) + '.concat(window.ORBIT_TRACKS || []);\n')
for e in L: print(e['id'], e['bpm'], 'first', e['first'], 'lead', e['lead'], 'bars', e['bars'], e.get('kb'), 'KB')
