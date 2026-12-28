// Him and Her: Claire's own song, in G# minor. Four sets, one per speed and one with every speed at once, so each can be practised on its own.
// him and her are the same two bars of singing, cut for each speed: .bank(take) picks the one that fits, so take is the same number as on line 1.
export const DUET = Object.fromEntries([[1, 129], [1.25, 161], [1.5, 194]].flatMap(([times, bpm]) => ['him', 'her'].map((n) => [`${times}_${n}`, `${n}_${bpm}`])));

const write = ({ times, riffs, loud, struct = 'x@3 x@3 x@4 x@3 x@3', take, turn = '<0 1>', kick, clap = 2 }) => `setcpm(129/4 * ${times})

const lpf = slider(${loud ? 3400 : 3000}, 400, 4000)

const riff = note(\`<
  [g#3 g#4 ~ d#4 ~ g#4 b3 f#4]
  [g#3 g#4 ~ c#5 ~ b4 g#4 f#4]>\`)

bounce: stack(
  ${riffs.join(',\n  ')}
).sound("[square, supersaw]").lpf(lpf).o(3)
  .penv(12).pdecay(0.05).decay(0.18)
  .sustain(0.1).room(0.2).postgain(${riffs.length > 1 ? 1.8 : 2.6})
  ._punchcard()

_bassline: note(\`<[g#1 b1 c#2] [g#1 b1 f#1]
    [e1 g#1 b1] [f#1 c#2 b1]>\`)
  .add(note("[0, 7, 12]"))
  .struct("${struct}")
  .sound("[square, supersaw]")
  .lpf(lpf).o(2).postgain(1.2)
  ._punchcard()

const take = ${take}
const turn = "${turn}"

_chops: stack(
  s("him").bank(take).loopAt(2).chop(8)
    .mask(turn.inv()),
  s("her").bank(take).slice(16,
    "8 9 10 10 8 9 10 [11 11]")
    .mask(turn)
).clip(0.9).room(0.4).o(5).gain(1.45)
  ._punchcard()

_drums: stack(
  s("${kick}").bank("RolandTR909")
    .decay(0.24).sustain(0).gain(1.25)
    .duck("2:3:5").duckattack(0.14),
  s("~ cp").fast(${clap}).bank("RolandTR909")
    .lpf(9000).gain(1.2).room(0.15),
  s("~ hh").fast(4).bank("RolandTR808")
    .speed(0.7).gain(2.6),
  s("sh*16").bank("RolandTR808")
    .lpf(8500).gain(1.9)
)._punchcard()

all(x => x.velocity(0.6))
`;
const END = 'That was the whole thing. Press Stop, or go again your way.';

export const HIM_HER = [
  { name: 'Him and Her', about: '1x speed, 129 bpm. Bouncy UK garage. Start here.', group: 'duet', how: 'Only bounce is on. Press Play, then follow the bars and tap the track buttons.', code: write({ times: 1, riffs: ['riff.fast(1)'], take: 1, kick: 'bd*4' }),
    cues: [[1, 'bounce alone. Drag the fader on `lpf` down, then slowly back up.'], [5, 'Bring in bassline.'], [9, 'Bring in chops. He sings a bar, she answers.'], [17, 'Drop. Bring in drums right on the one.'], [25, 'Change `"<0 1>"` to `"[0|1]*4"` and press Update. Now they cut each other off.'], [33, 'Change it back to `"<0 1>"`. Drag the fader down, then up.'], [41, 'Now the speed trick. Mute drums, chops and bassline. Change `riff.fast(1)` to `riff.fast(1.25)`.'], [45, 'Line 1: change `* 1` to `* 1.25`. Put `riff.fast(1)` back and set `take` to 1.25. Press Update as bar 49 starts.'], [49, 'You are at 1.25x. Everything back on.'], [57, END]] },
  { name: 'Him and Her 1.25x', about: '1.25x speed, 161 bpm. Skippy, close to jungle.', group: 'duet', how: 'Only bounce is on. Press Play, then follow the bars and tap the track buttons.', code: write({ times: 1.25, riffs: ['riff.fast(1)'], loud: true, take: 1.25, kick: 'bd ~ ~ ~ ~ bd ~ ~' }),
    cues: [[1, 'bounce alone. It is the same riff, only faster.'], [5, 'Bring in bassline.'], [9, 'Drop. Bring in drums right on the one.'], [17, 'Bring in chops.'], [25, 'Change the kick to `"bd ~ ~ bd ~ ~ bd ~"` and press Update.'], [33, 'Change `"<0 1>"` to `"[0|1]*4"` so the voices trade faster.'], [41, 'Mute drums and bassline. Drag the fader down slowly.'], [49, END]] },
  { name: 'Him and Her 1.5x', about: '1.5x speed, 194 bpm. Slow sway first, then flat out.', group: 'duet', how: 'Only bounce is on. Press Play, then follow the bars and tap the track buttons.', code: write({ times: 1.5, riffs: ['riff.fast(1).trans(12)'], loud: true, struct: 'x@7 x@3 x@6', take: 1.5, turn: '<1 0>', kick: 'bd ~ ~ [~ bd]', clap: 1 }),
    cues: [[1, 'bounce alone, an octave up.'], [5, 'Bring in bassline.'], [9, 'Drop. Bring in drums. Nod at half speed, it sways.'], [17, 'Bring in chops.'], [25, 'Flat out. Change the kick to `"bd*4"` and the clap to `.fast(2)`, then press Update.'], [41, 'Mute drums and bassline. Just the synth and the voices.'], [49, END]] },
  { name: 'Him and Her all three speeds', about: 'Every speed in one bouncy synth, over 129 bpm.', group: 'duet', how: 'Only bounce is on, playing at all three speeds. Press Play, then follow the bars.', code: write({ times: 1, riffs: ['riff.fast(1)', 'riff.fast(1.25).pan(0.85)', 'riff.fast(1.5).trans(12).pan(0.15)'], loud: true, take: 1, kick: 'bd*4' }),
    cues: [[1, 'Three speeds at once. They drift apart and land together every four bars.'], [5, 'Bring in drums.'], [9, 'Bring in bassline.'], [13, 'Bring in chops.'], [21, 'Change `.penv(12)` to `.penv(24)` and press Update. Bigger bounce.'], [29, 'Mute chops and bassline. Drag the fader down, then up.'], [33, 'Bring both back.'], [41, 'Mute everything except bounce.'], [45, END]] },
];
