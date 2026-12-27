/* Songs from the Live code deck, arranged as full tracks. Every part is the deck's own code (same notes, sounds and tempo);
   what is added is the arrangement: when each part plays, the filter moves, a snare roll and a riser into each drop, and a crash on it. */
const R = (v, n) => `${v}!${n}`;
// form: [[section, bars], ...]; on('KEY', {section index: 1}) builds the bar-by-bar switch for a part
function song(id, bpm, form, build) {
  const starts = []; let bar = 0; for (const [, n] of form) { starts.push(bar); bar += n; }
  const bars = bar;
  const at = (f) => { const out = []; form.forEach(([sec, n], i) => { for (let p = 0; p < n; p++) out.push(f(sec, p, n, i)); }); return out; };
  const list = (f) => '"<' + at(f).join(' ') + '>"';
  return { id, bpm, bars, sections: form.map(([sec, n], i) => ({ sec, bar: starts[i], bars: n })), code: `setcpm(${bpm}/4)\n` + build({ at, list, bars }) };
}
const lerp = (a, b, x) => Math.round(a * Math.pow(b / a, x));
// shared transitions, soft on purpose: no bright hats, no ringing tops
const RISE = (list, g = 0.16) => `RISE: s("white").struct("x").legato(1).attack(0.02).release(0.02).hpf(${list((s, p, n) => s === 'build' ? lerp(300, 1500, p / n) : 300)}).lpf(${list((s, p, n) => s === 'build' ? lerp(900, 6000, (p + 1) / n) : 900)}).gain(${list((s, p, n) => s === 'build' ? (g * Math.pow((p + 1) / n, 1.5)).toFixed(3) : 0)}).orbit(6)\n`;
const ROLL = (list, g = 0.5) => `ROLL: s("sd").struct(${list((s, p, n) => s === 'build' && p === n - 1 ? '[x*8 x*16]' : s === 'build' && p === n - 2 ? 'x*8' : '~')}).gain("[0.35 0.45 0.55 0.7]").lpf(4500).room(0.2).postgain(${g}).orbit(6)\n`;
const CRASH = (list, g = 0.4) => `CRASH: s("cr:1").struct(${list((s, p) => /^drop/.test(s) && p === 0 ? 'x' : '~')}).lpf(7000).gain(${g}).orbit(7)\n`;

const FIRST_LIGHT = song('firstlight', 140, [['mixin', 8], ['verse', 4], ['build', 4], ['drop', 8], ['verse', 8], ['break', 4], ['build', 4], ['drop2', 8], ['verse', 8], ['mixout', 8]], ({ list }) => {
  const kick = list((s, p, n) => s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1);
  const bassOn = list((s, p) => s === 'break' || s === 'build' || (s === 'mixin' && p < 4) || (s === 'mixout' && p >= 4) ? 0 : 1);
  const cut = list((s, p, n) => s === 'mixin' ? 300 : s === 'verse' ? 1100 : s === 'build' ? lerp(700, 1800, p / n) : /^drop/.test(s) ? 1500 : 500);
  return `KICK: s("bd*4").duck(2).duckattack(0.2).mask(${kick})
HATS: s("[~ hh]*4").gain(0.6).mask(${list((s, p) => s === 'break' || (s === 'mixin' && p < 2) || (s === 'mixout' && p > 5) ? 0 : 1)})
CLAP: s("~ cp ~ cp").room(0.3).gain(0.8).mask(${list((s, p, n, i) => (s === 'mixin' && p < 4) || s === 'break' || (s === 'build' && p >= n - 1) || (s === 'mixout' && p > 3) ? 0 : 1)})
BASS: note("<g1 a1 b1 f#1>").struct("[~ x x x]*4").s("[sawtooth,gm_synth_bass_2]").lpf(${cut}).decay(0.2).sustain(0.3).postgain(0.4).mask(${bassOn})
CHORD: note("<[g3,b3,d4] [a3,c#4,e4] [b3,d4,f#4] [a3,c#4,f#4]>").struct("x ~ x x ~ x x ~").s("[supersaw,gm_pad_halo]").lpf(${list((s, p, n) => s === 'verse' ? 3500 : s === 'break' ? lerp(700, 1500, p / n) : s === 'build' ? lerp(1500, 5000, p / n) : 6000)}).release(0.2).room(0.4).postgain(0.44).orbit(2).mask(${list((s, p) => s === 'mixin' || (s === 'mixout' && p > 3) ? 0 : 1)})
ARP: note("<d5 f#5 a5 e5 b4 c#5 f#5>*16").s("[supersaw,triangle]").decay(0.12).sustain(0).lpf(${list((s, p, n) => s === 'break' ? 1800 : s === 'build' ? lerp(1500, 5000, p / n) : 5000)}).room(0.4).delay(0.3).sometimes(trans(12)).postgain(${list((s) => s === 'break' ? 0.36 : 0.52)}).orbit(3).mask(${list((s, p, n, i) => /^drop/.test(s) || s === 'break' || (s === 'build' && i > 4) || (s === 'verse' && i === 8) ? 1 : 0)})
CHOP: s("vox").scrub("<0.02 0.5 0.26 0.02 0.76 0.5 0.26>*8").clip(1).lpf(${list((s) => s === 'break' ? 2500 : 6000)}).room(0.4).delay(0.2).postgain(0.4).orbit(4).mask(${list((s, p, n, i) => (s === 'verse' && i === 4) || s === 'drop2' || s === 'break' ? 1 : 0)})
` + RISE(list) + ROLL(list) + CRASH(list);
});

const CLOUD_HOPPER = song('cloudhopper', 150, [['mixin', 8], ['verse', 4], ['build', 4], ['drop', 8], ['verse', 8], ['break', 4], ['build', 4], ['drop2', 8], ['verse', 8], ['mixout', 8]], ({ list }) => `KICK: s("bd:2*4").gain(0.8).duck("2:3").duckattack(0.16).mask(${list((s, p, n, i) => s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1)})
BASS: note("<e1 e1 c1 d1>").struct("[~ x x x]*4").s("[sawtooth,gm_synth_bass_2]").lpf(${list((s, p, n) => s === 'mixin' ? 300 : s === 'verse' ? 900 : s === 'build' ? lerp(600, 1800, p / n) : /^drop/.test(s) ? 1500 : 500)}).decay(0.16).sustain(0.2).gain(0.44).mask(${list((s, p, n, i) => s === 'break' || s === 'build' || (s === 'mixin' && p < 4) || (s === 'mixout' && p > 3) ? 0 : 1)})
HATS: s("[~ hh:2]*4").gain(0.7).mask(${list((s, p) => s === 'break' || (s === 'mixin' && p < 2) || (s === 'mixout' && p > 5) ? 0 : 1)})
CLAP: s("~ cp ~ cp").room(0.3).gain(0.75).mask(${list((s, p, n, i) => (s === 'mixin' && p < 4) || s === 'break' || (s === 'build' && p >= n - 1) || (s === 'mixout' && p > 3) ? 0 : 1)})
LEAD: note("<[b4 e5 d5 g4]*4 [b4 e5 d5 a4]*4 [g4 c5 b4 e5]*4 [a4 d5 f#5 a4]*4>").s("supersaw").decay(0.14).sustain(0.2).lpf(${list((s, p, n, i) => s === 'verse' ? (i === 1 ? 700 : 2600) : s === 'break' ? lerp(500, 1100, p / n) : s === 'build' ? lerp(900, 4500, p / n) : 5000)}).delay(0.25).room(0.4).postgain(1.05).orbit(2).mask(${list((s, p, n, i) => s === 'mixin' || (s === 'mixout' && p > 3) || (s === 'verse' && i === 4 && p < 4) ? 0 : 1)})
PAD: note("<[e3,g3,b3,d4]!2 [c3,e3,g3,b3] [d3,f#3,a3,c4]>").s("gm_pad_halo").attack(0.1).release(0.4).gain(${list((s) => s === 'break' || s === 'build' ? 0.44 : 0.36)}).orbit(3).mask(${list((s, p) => (s === 'mixin' && p < 4) || (s === 'mixout' && p > 3) ? 0 : 1)})
` + RISE(list) + ROLL(list) + CRASH(list));

const PAPER_HEARTS = song('paperhearts', 165, [['mixin', 8], ['verse', 8], ['build', 8], ['drop', 8], ['verse', 8], ['break', 4], ['build', 4], ['drop2', 8], ['verse', 8], ['mixout', 8]], ({ list }) => `KICK: s("bd:1 ~ ~ ~ ~ bd:1 ~ ~").duck("2:3").duckattack(0.2).mask(${list((s, p, n, i) => s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1)})
BREAK: s("breaks165").loopAt(1).chop(16).sometimesBy(0.25, ply("<2 4>")).gain(0.6).lpf(${list((s, p, n, i) => s === 'mixin' ? lerp(2500, 9000, p / n) : s === 'build' && i > 4 ? lerp(800, 5000, p / n) : 9000)}).mask(${list((s, p, n, i) => s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1)})
CHOP: s("vox").scrub("<0.02 0.02 0.26 0.76 0.5>*8").ply("<1 1 1 2>").clip(1).lpf(${list((s, p, n) => s === 'break' ? 2200 : s === 'build' ? lerp(1200, 5000, p / n) : 5000)}).room(0.5).delay(0.2).postgain(0.44).orbit(3).mask(${list((s, p, n, i) => /^drop/.test(s) || s === 'break' || s === 'build' || (s === 'verse' && i === 8) ? 1 : 0)})
BASS: note("<b1 g1 d2 a1>").struct("x ~ ~ x ~ ~ x ~").s("[sawtooth,gm_synth_bass_2]").lpf(${list((s) => s === 'mixin' ? 350 : s === 'build' ? 700 : 1200)}).release(0.1).gain(0.5).mask(${list((s, p, n, i) => (s === 'mixin' && p < 4) || s === 'break' || (s === 'build' && p >= n - 4) || (s === 'mixout' && p > 3) ? 0 : 1)})
PAD: note("<[b3,d4,f#4] [g3,b3,d4] [a3,d4,f#4] [a3,c#4,e4]>").s("[supersaw,gm_pad_halo]").attack(0.05).lpf(${list((s, p, n, i) => s === 'verse' ? (i === 1 ? 1200 : 3000) : s === 'break' ? lerp(900, 2000, p / n) : s === 'build' ? lerp(1500, 5000, p / n) : 5000)}).room(0.5).gain(0.34).orbit(2).mask(${list((s, p) => s === 'mixin' || (s === 'mixout' && p > 3) ? 0 : 1)})
` + RISE(list) + ROLL(list, 0.45) + CRASH(list));

const SLOW_HAZE = song('slowhaze', 96, [['mixin', 8], ['build', 4], ['drop', 8], ['verse', 4], ['break', 4], ['build', 4], ['drop2', 8], ['mixout', 8]], ({ list }) => `KICK: s("bd:5 ~ ~ bd:5 ~ ~ bd:5 ~").duck(2).duckattack(0.3).mask(${list((s, p, n, i) => s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1)})
CLAP: s("~ cp ~ cp").room(0.6).gain(0.6).mask(${list((s, p, n, i) => (s === 'mixin' && p < 2) || s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1)})
HATS: s("hh*8").gain("[0.3 0.6]*4").pan(sine.slow(4)).mask(${list((s, p) => s === 'break' || (s === 'mixin' && p < 4) || (s === 'mixout' && p > 5) ? 0 : 1)})
BASS: note("<g1 b1 a1 d2>").struct("x ~ ~ x ~ ~ ~ x").s("gm_synth_bass_2").release(0.15).gain(0.5).mask(${list((s, p, n) => (s === 'mixin' && p < 4) || s === 'break' || s === 'build' || (s === 'mixout' && p > 3) ? 0 : 1)})
CHORD: note("<[g3,b3,d4,f#4] [b3,d4,f#4] [a3,c#4,e4] [a3,d4,f#4]>").s("[supersaw,gm_pad_halo]").attack(0.1).release(0.5).lpf(${list((s, p, n) => s === 'mixin' ? 500 : s === 'build' ? lerp(700, 3000, p / n) : s === 'break' ? lerp(600, 900, p / n) : s === 'verse' ? 2000 : 3500)}).hpf(150).room(0.7).gain(0.28).orbit(2).mask(${list((s, p) => (s === 'mixin' && p < 4) || (s === 'mixout' && p > 3) ? 0 : 1)})
BELL: note("<f#5 ~ d5 ~ a5 ~ ~ e5>*4").s("[sine,triangle]").decay(0.3).sustain(0).delay(0.4).room(0.6).lpf(3500).gain(0.32).orbit(3).mask(${list((s) => /^drop/.test(s) || s === 'break' ? 1 : 0)})
` + RISE(list, 0.12) + ROLL(list, 0.35) + CRASH(list, 0.3));

// Him and Her: the owner's own song. A deep and a high voice (the Last Bus Home singer, cut and re-pitched) take turns and never sing together.
// The song in the deck changes speed; a deck track cannot, so this one stays at 129 and the three speeds live inside the synth: the riff at 1x, then 1.25x and 1.5x on top of it.
const HIM_AND_HER = song('himandher', 129, [['mixin', 8], ['verse', 8], ['build', 4], ['drop', 8], ['verse', 4], ['break', 4], ['build', 4], ['drop2', 16], ['mixout', 8]], ({ list }) => {
  const drums = (from) => list((s, p, n) => s === 'break' || (s === 'build' && p >= n - 1) || (s === 'mixin' && p < from) || (s === 'mixout' && p >= 8 - from) ? 0 : 1);
  const cut = list((s, p, n, i) => s === 'mixin' ? lerp(450, 900, p / n) : s === 'verse' ? (i === 1 ? 1800 : 2600) : s === 'build' ? lerp(900, 4000, p / n) : s === 'break' ? 1100 : /^drop/.test(s) ? 3600 : lerp(2400, 450, p / n));
  const RIFF = 'note("<[g#3 g#4 ~ d#4 ~ g#4 b3 f#4] [g#3 g#4 ~ c#5 ~ b4 g#4 f#4]>")', TAIL = `.s("[square, supersaw]").penv(${list((s, p) => s === 'drop2' && p > 7 ? 24 : 12)}).pdecay(0.05).decay(0.18).sustain(0.1).release(0.04).clip(0.8).lpf(${cut}).room(0.2).orbit(3)`;
  const voice = (f) => list((s, p, n, i) => f(s, p, i) ? 1 : 0), him = (s, p, i) => (s === 'verse' && i === 1 && p > 3) || (s === 'verse' && i === 4) || s === 'drop' || (s === 'drop2' && p > 3) ? p % 2 === 0 : s === 'break' && p < 2, her = (s, p, i) => (s === 'verse' && i === 1 && p > 3) || (s === 'verse' && i === 4) || s === 'drop' || (s === 'drop2' && p > 3) ? p % 2 === 1 : s === 'break' && p > 1;
  return `KICK: s("bd*4").bank("RolandTR909").decay(0.24).sustain(0).gain(1.25).duck("2:3:5").duckattack(0.14).mask(${list((s, p, n) => s === 'break' || (s === 'build' && p >= n - 1) ? 0 : 1)})
CLAP: s("~ cp ~ cp").bank("RolandTR909").lpf(9000).gain(1.2).room(0.15).mask(${drums(2)})
HATS: s("[~ hh]*4").bank("RolandTR808").speed(0.7).gain(2.6).mask(${drums(1)})
TICK: s("sh*16").bank("RolandTR808").lpf(8500).gain(1.9).mask(${drums(4)})
BASS: note("<[g#1 b1 c#2] [g#1 b1 f#1] [e1 g#1 b1] [f#1 c#2 b1]>").add(note("[0, 7, 12]")).struct("x@3 x@3 x@4 x@3 x@3").s("[square, supersaw]").lpf(${cut}).orbit(2).postgain(1.2).mask(${list((s, p) => s === 'mixin' || s === 'build' || s === 'break' || (s === 'mixout' && p > 3) ? 0 : 1)})
ONE: ${RIFF}${TAIL}.postgain(${list((s) => s === 'drop2' ? 1.9 : s === 'break' ? 1.2 : s === 'build' ? 2.2 : 2.6)}).mask(${list((s, p) => (s === 'mixin' && p < 4) || (s === 'mixout' && p > 5) ? 0 : 1)})
FAST: ${RIFF}.fast(1.25).pan(0.85)${TAIL}.postgain(${list((s) => s === 'build' ? 1.5 : 1.9)}).mask(${list((s, p) => (s === 'build' && p > 0) || s === 'drop2' ? 1 : 0)})
FASTER: ${RIFF}.fast(1.5).trans(12).pan(0.15)${TAIL}.postgain(${list((s) => s === 'build' ? 1.2 : 1.7)}).mask(${list((s, p, n, i) => (s === 'build' && i > 4 && p > 1) || s === 'drop2' ? 1 : 0)})
HIM: s("him").bank(1).loopAt(2).chop(8).clip(0.9).room(0.4).orbit(5).gain(${list((s) => s === 'break' ? 1.05 : 1.45)}).mask(${voice(him)})
HER: s("her").bank(1).slice(16, "8 9 10 10 8 9 10 [11 11]").clip(0.9).room(0.4).orbit(5).gain(${list((s) => s === 'break' ? 1.05 : 1.45)}).mask(${voice(her)})
` + RISE(list, 0.12) + ROLL(list, 0.6) + CRASH(list, 0.4);
});

module.exports = { SONGS: [FIRST_LIGHT, CLOUD_HOPPER, PAPER_HEARTS, SLOW_HAZE, HIM_AND_HER] };
