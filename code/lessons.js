// The learning path, starter sets, sound list and cheat sheet. Plain data, no logic beyond each step's check.
// check(q): q.on(name, bars) gives hit times in bars; q.haps(bars) gives every event as {t, v, midi}.

const T = 'setcpm(140/4)\n\n';
const KICK = 'KICK: s("bd*4")\n';
const KICKD = 'KICK: s("bd*4").duck(2).duckattack(0.2)\n';
const HATS = 'HATS: s("[~ hh]*4").gain(0.6)\n';
const CLAP = 'CLAP: s("~ cp ~ cp").room(0.3).gain(0.8)\n';
// Original parts in D major. The ideas borrowed from her screen are the methods: stacked sounds, a rolling bass, gated chords, chopped voice and breaks.
const bass = (root, cut) => `BASS: note("${root}")\n  .struct("[~ x x x]*4")\n  .s("[sawtooth,gm_synth_bass_2]")\n  .lpf(${cut})\n  .decay(0.2).sustain(0.3).postgain(0.4)\n`;
const ROOTS = '<g1 a1 b1 f#1>';
const FADER = 'slider(900, 200, 6000)';
const BASS = bass(ROOTS, FADER);
const chord = (n) => `CHORD: note("${n}")\n  .struct("x ~ x x ~ x x ~")\n  .s("[supersaw,gm_pad_halo]")\n  .lpf(6000).release(0.2).room(0.4)\n  .postgain(0.32).orbit(2)\n`;
const CHORD = chord('<[g3,b3,d4] [a3,c#4,e4] [b3,d4,f#4] [a3,c#4,f#4]>');
const arp = (speed, echo) => `ARP: note("<d5 f#5 a5 e5 b4 c#5 f#5>*${speed}")\n  .s("[supersaw,triangle]")\n  .decay(0.12).sustain(0)\n  .lpf(7000).room(0.4)${echo}\n  .sometimes(trans(12))\n  .postgain(0.5).orbit(3)._punchcard()\n`;
const ARP = arp(16, '.delay(0.3)');
const brk = (x) => `BREAK: s("breaks165").loopAt(1)${x}.gain(0.5)\n`;
const BREAK = brk('.chop(16)\n  .sometimesBy(0.3, ply("2"))');
const chop = (at) => `CHOP: s("vox").scrub("${at}")\n  .clip(1)\n  .lpf(slider(6000, 400, 10000))\n  .room(0.4).delay(0.2)\n  .postgain(0.3).orbit(4)\n`;
const CHOP = chop('<0.02 0.5 0.26 0.02 0.76 0.5 0.26>*8');

const near = (a, b) => Math.abs(a - b) < 0.01;
const same = (got, want) => got.length === want.length && want.every((w) => got.some((g) => near(g, w)));
const distinct = (list) => new Set(list.map((n) => Math.round(n * 1000))).size;

export const STEPS = [
  {
    id: 'kick', title: 'Drop a kick',
    say: 'One line is one track. `KICK:` names it, `s("bd")` picks the bass drum, and `*2` plays it twice a bar. Press Play and listen.',
    todo: 'Make the kick hit four times a bar. Tap the 2 and raise it, then Update.',
    start: T + 'KICK: s("bd*2")\n', end: T + KICK,
    check: (q) => same(q.on('bd'), [0, .25, .5, .75]),
  },
  {
    id: 'hats', title: 'Put hats in the gaps',
    say: '`~` is a silence. `[ ]` squeezes several steps into the space of one, so `[~ hh]` means a gap, then a hat.',
    todo: 'The hats land on top of the kick. Change `hh*4` to `[~ hh]*4` so they answer it instead.',
    start: T + KICK + 'HATS: s("hh*4").gain(0.6)\n', end: T + KICK + HATS,
    check: (q) => { const h = q.on('hh'); return [.125, .375, .625, .875].every((w) => h.some((g) => near(g, w))) && !h.some((g) => near(g * 4 % 1, 0)); },
  },
  {
    id: 'clap', title: 'Clap on two and four',
    say: 'Steps separated by spaces share the bar equally. Four steps means one per beat, so you can read the beat straight off the code.',
    todo: 'Write a whole track yourself on a new line: `CLAP: s("~ cp ~ cp")`',
    start: T + KICK + HATS, end: T + KICK + HATS + CLAP,
    check: (q) => same(q.on('cp'), [.25, .75]),
  },
  {
    id: 'bass', title: 'Give it a bassline',
    say: '`note` sets the pitch and `struct` sets the rhythm, with `x` for each hit. `< >` plays one item per bar, then moves to the next.',
    todo: 'The bass is stuck on one note. Change `b1` to `<g1 a1 b1 f#1>` and hear it travel.',
    start: T + KICK + HATS + CLAP + bass('b1', '900'), end: T + KICK + HATS + CLAP + bass(ROOTS, '900'),
    check: (q) => { const roots = [0, 1, 2, 3].map((b) => q.haps(4).find((h) => h.v.s === 'sawtooth' && Math.floor(h.t) === b)?.midi); return roots.every(Number.isFinite) && distinct(roots) >= 3; },
  },
  {
    id: 'sweep', title: 'Sweep the filter',
    say: '`lpf` is a low-pass filter: a low number muffles the sound, a high one opens it up. `slider(now, low, high)` puts a live fader inside the code.',
    todo: 'Change `lpf(900)` to `lpf(slider(900, 200, 6000))`, Update, then drag the fader slowly from end to end.',
    start: T + KICK + HATS + CLAP + bass(ROOTS, '900'), end: T + KICK + HATS + CLAP + BASS,
    check: (q) => q.swept,
  },
  {
    id: 'chord', title: 'Stack a supersaw chord',
    say: 'A comma means at the same time. `[g3,b3,d4]` stacks three notes into a chord, and `[supersaw,gm_pad_halo]` stacks two sounds into one wide one. DJ_Dave layers like this all the time.',
    todo: 'Turn `d4` into `<[g3,b3,d4] [a3,c#4,e4] [b3,d4,f#4] [a3,c#4,f#4]>` so the chords follow the bass.',
    start: T + KICK + HATS + CLAP + BASS + chord('d4'), end: T + KICK + HATS + CLAP + BASS + CHORD,
    check: (q) => { const c = q.haps(4).filter((h) => h.v.s === 'supersaw'); return c.some((h) => distinct(c.filter((g) => near(g.t, h.t)).map((g) => g.midi)) >= 3); },
  },
  {
    id: 'pump', title: 'Make it pump',
    say: 'Sidechaining: each kick pushes the chord down for a moment, so the kick punches through. The chord already sits on channel 2, thanks to `orbit(2)`.',
    todo: 'Add `.duck(2).duckattack(0.2)` to the end of the KICK line.',
    start: T + KICK + HATS + CLAP + BASS + CHORD, end: T + KICKD + HATS + CLAP + BASS + CHORD,
    check: (q) => q.haps(1).some((h) => h.v.s === 'bd' && h.v.duckorbit != null) && q.haps(4).some((h) => h.v.s === 'supersaw' && String(h.v.orbit) === '2'),
  },
  {
    id: 'arp', title: 'Run an arp',
    say: '`<...>*4` steps through a list four times a bar. This list has seven notes, so it never lines up with the bar the same way twice. `_punchcard()` draws it.',
    todo: 'Speed it up to `*16`, then add `.delay(0.3)` for an echo.',
    start: T + KICKD + HATS + CLAP + BASS + CHORD + arp(4, ''), end: T + KICKD + HATS + CLAP + BASS + CHORD + ARP,
    check: (q) => { const a = q.haps(1).filter((h) => h.v.s === 'triangle'); return a.length >= 16 && a.some((h) => h.v.delay > 0); },
  },
  {
    id: 'break', title: 'Chop a breakbeat',
    say: '`loopAt(1)` stretches a drum loop to one bar at any tempo. `chop(16)` cuts it into 16 slices you can mess with. `ply("2")` makes a slice stutter.',
    todo: 'After `loopAt(1)` add `.chop(16).sometimesBy(0.3, ply("2"))`',
    start: T + KICKD + HATS + CLAP + BASS + brk(''), end: T + KICKD + HATS + CLAP + BASS + BREAK,
    check: (q) => q.haps(4).filter((h) => h.v.s === 'breaks165').length > 64,
  },
  {
    id: 'drop', title: 'Build and drop',
    say: 'A drop only works because something was missing. An underscore mutes a track: `_KICK:`. The track buttons under the code make that same edit for you.',
    todo: 'Mute KICK while it plays, wait at least two bars, and bring it back right as a new bar starts.',
    start: T + KICKD + HATS + CLAP + BASS + CHORD + BREAK, end: null,
    check: (q) => q.dropped,
  },
  {
    id: 'mask', title: 'Arrange ahead of time',
    say: '`mask` switches a track on and off by the bar. `<0!4 1!4>` is four bars off, four bars on. `!4` just means repeat four times.',
    todo: 'Add `.mask("<0!4 1!4>")` to the end of CHORD. It should vanish for four bars, then return.',
    start: T + KICKD + HATS + CLAP + BASS + CHORD, end: T + KICKD + HATS + CLAP + BASS + CHORD.trimEnd() + '\n  .mask("<0!4 1!4>")\n',
    check: (q) => { const b = new Set(q.haps(8).filter((h) => h.v.s === 'supersaw').map((h) => Math.floor(h.t))); return b.size > 0 && b.size <= 6; },
  },
  {
    id: 'vocal', title: 'Flip a vocal',
    say: '`scrub` jumps around inside a recording: 0 is the start, 1 is the end. `vox` is a singer holding four notes. Under Sounds you can load your own voice memo.',
    todo: 'Give `scrub` at least four different positions, such as `<0.02 0.5 0.26 0.02 0.76 0.5 0.26>*8`.',
    start: T + KICKD + HATS + BASS + CHORD + chop('<0.02 0.26>*4'),
    end: T + KICKD + HATS + BASS + CHORD + CHOP,
    check: (q) => distinct(q.haps(4).filter((h) => Number.isFinite(h.v.begin) && h.v.s !== 'breaks165').map((h) => h.v.begin)) >= 4,
  },
  {
    id: 'set', title: 'Play your first set',
    say: 'Everything is loaded and muted except the kick. Dance music moves in blocks of eight bars, so change things when the counter rolls back to bar 1.',
    todo: 'Press Play and follow the cues for 64 bars, just under two minutes. Use the track buttons, the fader in BASS and the Filter below.',
    start: T + KICKD + '_' + HATS + '_' + CLAP + '_' + BASS + '_' + CHORD + '_' + ARP + '_' + BREAK, end: null,
    cues: [
      [1, 'Kick alone. Let it breathe.'], [9, 'Bring in HATS.'], [17, 'Bring in CLAP and BASS.'],
      [25, 'Bring in CHORD and open the BASS fader slowly.'], [33, 'Mute KICK and CLAP. Slide the Filter toward High.'],
      [41, 'Drop. Set the Filter back to the middle, then KICK, CLAP and BREAK.'], [49, 'Bring in ARP. This is your peak.'],
      [57, 'Mute tracks one at a time until only the kick is left.'], [65, 'That was a full set. Save it, or run it again your way.'],
    ],
    check: (q) => q.bar >= 65,
  },
];

// Claire's own song, made in ElevenLabs. Its singer, keys and drums are the original recording, cut into loops; the kick and bass are code.
const LAST_BUS = `setcpm(132/4)

KEYS: s("bus_keys").loopAt(4).chop(4)
  .orbit(3)
_VOX: s("bus_vox").loopAt(8).chop(8)
  .gain("<0.45!32 0.03 0.05 0.08 0.11 0.16 0.23 0.32 0.45 0.45!24>")
_KICK: s("bd:5*4").gain(1.2)
  .duck("2:3").duckattack(0.16)
_BEAT: s("bus_beat").loopAt(4).chop(16)
_BASS: note("<c2 ab1 c2 f1>")
  .struct("[x ~ x ~] [~ ~ x ~] [~ x ~ ~] [x ~ ~ x]")
  .s("[sawtooth,gm_synth_bass_2]")
  .lpf(slider(300, 100, 3000))
  .sustain(0.6).postgain(0.34).orbit(2)
_CHOP: s("bus_hook")
  .scrub("<0.11 0.11 0.25 0.5 0.58 0.67>*8")
  .clip(1).ply("1").gain(0.4).room(0.3)
`;

export const SETS = [
  {
    name: 'Last Bus Home', about: '132 bpm UK garage. Your ElevenLabs song, split into tracks you can play.', code: LAST_BUS,
    how: 'Your song, split into tracks. Only the keys are on. Press Play, then follow the bars and tap the track buttons under the code.',
    cues: [
      [1, 'KEYS alone. Slide the Filter down to Low, then slowly back to the middle.'], [9, 'Bring in VOX.'], [17, 'Bring in KICK and BEAT.'],
      [25, 'Bring in BASS and open its fader slowly.'], [33, 'Mute KICK and BASS. Slide the Filter toward High. VOX starts faint and climbs every bar.'],
      [41, 'Drop. KICK and BASS back on, the Filter back to the middle.'], [49, 'Swap VOX for CHOP. Tap the 1 in `ply("1")` and press + to make it stutter.'],
      [57, 'Mute one track at a time until only KEYS is left.'], [65, 'That was the whole song. Press Stop, or go again your way.'],
    ],
  },
  { name: 'First light', about: '140 bpm trance. Everything from the lessons, finished.', code: T + KICKD + HATS + CLAP + BASS + CHORD + ARP + CHOP },
  { name: 'Cloud hopper', about: '150 bpm. Hard kick, rolling bass, one big lead to sweep.', code: `setcpm(150/4)

KICK: s("bd:2*4").duck("2:3")
  .duckattack(0.16)
BASS: note("<e1 e1 c1 d1>")
  .struct("[~ x x x]*4")
  .s("[sawtooth,gm_synth_bass_2]")
  .lpf(slider(800, 150, 5000))
  .decay(0.16).sustain(0.2).gain(0.55)
HATS: s("[~ hh:2]*4").gain(0.7)
LEAD: note("<[b4 e5 d5 g4]*4 [b4 e5 d5 a4]*4 [g4 c5 b4 e5]*4 [a4 d5 f#5 a4]*4>")
  .s("supersaw").decay(0.14)
  .sustain(0.2)
  .lpf(slider(5000, 400, 10000))
  .delay(0.25).room(0.4)
  .postgain(0.65).orbit(2)
  ._punchcard()
PAD: note("<[e3,g3,b3,d4]!2 [c3,e3,g3,b3] [d3,f#3,a3,c4]>")
  .s("gm_pad_halo").attack(0.1)
  .release(0.4).gain(0.24).orbit(3)
` },
  { name: 'Paper hearts', about: '165 bpm. Breakbeat, chopped voice, soft pads.', code: `setcpm(165/4)

KICK: s("bd:1 ~ ~ ~ ~ bd:1 ~ ~")
  .duck("2:3").duckattack(0.2)
BREAK: s("breaks165").loopAt(1).chop(16)
  .sometimesBy(0.25, ply("<2 4>"))
  .gain(0.5)
CHOP: s("vox")
  .scrub("<0.02 0.02 0.26 0.76 0.5>*8")
  .ply("<1 1 1 2>")
  .clip(1).lpf(slider(5000, 400, 10000))
  .room(0.5).delay(0.2).postgain(0.3)
  .orbit(3)._punchcard()
BASS: note("<b1 g1 d2 a1>")
  .struct("x ~ ~ x ~ ~ x ~")
  .s("[sawtooth,gm_synth_bass_2]")
  .lpf(1200)
  .release(0.1).gain(0.5)
PAD: note("<[b3,d4,f#4] [g3,b3,d4] [a3,d4,f#4] [a3,c#4,e4]>")
  .s("[supersaw,gm_pad_halo]")
  .attack(0.05).lpf(5000)
  .room(0.5).gain(0.24).orbit(2)
` },
  { name: 'Slow haze', about: '96 bpm. Gentle, good for practising sweeps.', code: `setcpm(96/4)

KICK: s("bd:5 ~ ~ bd:5 ~ ~ bd:5 ~")
  .duck(2).duckattack(0.3)
CLAP: s("~ cp ~ cp").room(0.6).gain(0.6)
HATS: s("hh*8").gain("[0.3 0.6]*4")
  .pan(sine.slow(4))
BASS: note("<g1 b1 a1 d2>")
  .struct("x ~ ~ x ~ ~ ~ x")
  .s("gm_synth_bass_2").release(0.15)
  .gain(0.5)
CHORD: note("<[g3,b3,d4,f#4] [b3,d4,f#4] [a3,c#4,e4] [a3,d4,f#4]>")
  .s("[supersaw,gm_pad_halo]")
  .attack(0.1).release(0.5)
  .lpf(slider(3000, 300, 8000))
  .room(0.7).gain(0.28).orbit(2)
BELL: note("<f#5 ~ d5 ~ a5 ~ ~ e5>*4")
  .s("[sine,triangle]")
  .decay(0.3).sustain(0).delay(0.4)
  .room(0.6).gain(0.4).orbit(3)
` },
];

// [name, how many versions, what it is]
export const SOUNDS = [
  ['Drums', [['bd', 8, 'kick'], ['sd', 5, 'snare'], ['cp', 2, 'clap'], ['rim', 2, 'rimshot'], ['hh', 5, 'closed hat'], ['oh', 4, 'open hat'], ['sh', 1, 'shaker'], ['rd', 1, 'ride'], ['cr', 2, 'crash'], ['cb', 1, 'cowbell'], ['tb', 1, 'tambourine'], ['lt', 1, 'low tom'], ['mt', 1, 'mid tom'], ['ht', 1, 'high tom'], ['misc', 5, 'odd bits']]],
  ['Synths, use with note()', [['supersaw', 1, 'huge and wide'], ['gm_pad_halo', 1, 'soft, breathy pad'], ['singer', 1, 'half voice, half synth, for melodic chops'], ['gm_synth_bass_2', 1, 'round, heavy bass'], ['sawtooth', 1, 'bright, buzzy'], ['square', 1, 'hollow, game-like'], ['triangle', 1, 'soft'], ['sine', 1, 'pure, for subs'], ['white', 1, 'noise'], ['pink', 1, 'softer noise']]],
  ['Loops and voices', [['breaks165', 1, 'one-bar drum break'], ['vox', 1, 'four sung notes'], ['ahh', 1, 'one long sung line'], ['heart', 1, 'a short sung hook']]],
  ['Last Bus Home, your song', [['bus_vox', 1, 'the singer, 8 bars'], ['bus_hook', 1, 'the hook, 2 bars'], ['bus_keys', 1, 'the keys, 4 bars'], ['bus_beat', 1, 'the drums, 4 bars']]],
  ['Him and Her, your song', [['1_him', 1, 'the deep voice at 129 bpm'], ['1_her', 1, 'the high voice at 129 bpm'], ['1.25_him', 1, 'the deep voice at 161'], ['1.25_her', 1, 'the high voice at 161'], ['1.5_him', 1, 'the deep voice at 194'], ['1.5_her', 1, 'the high voice at 194']]],
];
export const BANKS = [['RolandTR808', 'tr808', ['bd', 'sd', 'cp', 'rim', 'hh', 'oh', 'sh', 'cb', 'cr', 'lt', 'mt', 'ht']], ['RolandTR909', 'tr909', ['bd', 'sd', 'cp', 'rim', 'hh', 'oh', 'rd', 'cr', 'lt', 'mt', 'ht']]];

export const CHEATS = [
  ['Rhythm, inside the quotes', [
    ['bd hh sd hh', 'Four steps sharing one bar'], ['~', 'Silence for one step'], ['bd*4', 'Four times as fast'], ['bd!3', 'Repeat the step three times'],
    ['[bd hh]', 'Fit both in one step'], ['<bd sd>', 'One per bar, taking turns'], ['<a1 c2>*8', 'Step through the list eight times a bar'],
    ['[a3,c4,e4]', 'All at the same time'], ['bd(3,8)', 'Three hits spread over eight steps'], ['a2@3 c3', 'Hold the first one three times longer'], ['bd:3', 'Version 3 of that sound'], ['hh?', 'Plays about half the time'],
  ]],
  ['Shape the sound', [
    ['.gain(0.6)', 'Volume, 0 to about 1'], ['.postgain(0.4)', 'Volume again, set after the effects'], ['.lpf(800)', 'Low-pass: remove the brightness'], ['.hpf(300)', 'High-pass: remove the bass'], ['.lpf(slider(800, 200, 5000))', 'Put a fader on any number'],
    ['.decay(0.1).sustain(0)', 'Short and plucky'], ['.release(0.5)', 'Let it ring out'], ['.room(0.5)', 'Reverb'], ['.delay(0.4)', 'Echo'], ['.bank("RolandTR808")', 'Swap the drum machine'], ['.pan(sine)', 'Drift left and right'],
  ]],
  ['Layering, like in the reel', [
    ['.s("[supersaw,gm_pad_halo]")', 'Two sounds as one'], ['.trans("[0,12]")', 'Double it an octave up'], ['.trans("[0,-12,7]")', 'Add an octave down and a fifth up'],
    ['.detune(0.3).unison(7)', 'Make a supersaw wider'], ['.sometimes(trans(12))', 'Let notes jump up at random'], ['.ply("<1 1 2 4>")', 'Stutter more each bar'], ['._punchcard()', 'Draw the pattern under the line'],
  ]],
  ['Mess with the pattern', [
    ['.fast(2)', 'Double speed'], ['.slow(2)', 'Half speed'], ['.jux(rev)', 'Reverse it in the right ear only'], ['.ply("2")', 'Stutter every hit'], ['.sometimes(ply("2"))', 'Stutter now and then'],
    ['.every(4, rev)', 'Reverse every fourth bar'], ['.chop(16)', 'Slice a loop into 16'], ['.scrub("<0 0.5>*4")', 'Jump around in a recording'],
  ]],
  ['DJ moves', [
    ['_', 'In front of a track name: mute it'], ['S', 'Capital S in front of a name: play it solo'], ['.mask("<0!4 1!4>")', 'Four bars off, four bars on'], ['.duck(2)', 'On the kick: pump channel 2'], ['.orbit(2)', 'Put a track on channel 2'], ['setcpm(140/4)', '140 beats per minute'], ['//', 'Skip the rest of this line'],
  ]],
];
