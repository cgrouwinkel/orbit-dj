# ORBIT DJ — QA report (v5.1.8)

## v5.1.8 — 2027-01-02 (the room has opinions about your mix)

Headless Chrome, one suite at a time, all nine on the first run: `qa.js` 114 / 114, `qa-mix.js` 101 / 101 (4 new), `qa-v4.js` 69 / 69, `qa-fit.js` 84 / 84 (6 new), `qa-show.js` 46 / 46, `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `qa-keys.js` 18 / 18, `phone-layout.js` OK. The new checks listen to the room during a synced mix, a mix matched by hand, a train wreck and a gig where Deck B never comes in; compare each gig's venue with the career map; and put every line of every venue on the waveforms in six phone sizes. Looked at a heckle and a cheer in both themes at 395 x 702 and 737 x 287. The first screenshots showed the bubble on Deck A's buttons instead of the waveforms; fixed before the suites ran.

Not tested: a real iPhone, by ear, a gig mixed by a person. The 2.5 seconds before a heckle is a guess at what feels fair.

## v5.1.7 — 2027-01-01 (a goal before each set)

Headless Chrome, one suite at a time, all nine on the first run: `qa.js` 114 / 114, `qa-mix.js` 97 / 97, `qa-v4.js` 69 / 69 (3 new), `qa-fit.js` 78 / 78 (6 new), `qa-show.js` 46 / 46, `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `qa-keys.js` 18 / 18, `phone-layout.js` OK. The new checks play House Party without touching the snare, read the goal on the idle screen, change level and venue and back, then play it again with the snare and read the count-in and the card; do the same with a clean Quick Play set and one nobody played; and put each of the seven kinds of goal in all four venues at six phone sizes. Looked at the idle screen and the count-in in both themes at 395 x 702, 737 x 287, 667 x 280 and 375 x 553, and the sideways results card with GOAL MET in Cyber Aero.

Not tested: a real iPhone, by ear, a person playing for a goal (half the misses is a guess at what feels fair).

## v5.1.6 — 2026-12-31 (one thing to fix on the Mix gig card)

Headless Chrome, one suite at a time, all nine on the first run: `qa.js` 114 / 114, `qa-mix.js` 97 / 97 (4 new), `qa-v4.js` 66 / 66, `qa-fit.js` 72 / 72 (6 new), `qa-show.js` 46 / 46, `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `qa-keys.js` 18 / 18, `phone-layout.js` OK. The new checks play a clean mix, a train wreck and a gig where Deck B never comes in, and read the card; make each mistake on its own and read its line; and put every fix with every runner-up on the card in six phone sizes, with RETRY on screen each time. Looked at the bad, clean and Club Night cards in both themes at 395 x 702, 737 x 287, 667 x 280 and 375 x 553.

Not tested: a real iPhone, by ear, a gig mixed by a person.

## v5.1.5 — 2026-12-30 (her own voice, and a QC pass over 5.1.2)

Headless Chrome, one suite at a time: `qa.js` 114 / 114, `qa-mix.js` 93 / 93, `qa-v4.js` 62 / 62, `qa-fit.js` 54 / 54 (8 new: numbers and titles on an iPhone, the iPad upright in three sizes), `qa-show.js` 46 / 46, `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `qa-keys.js` 18 / 18 (3 new: the Quick Play grade, Stoop Cypher's opening, a hung download), `phone-layout.js` OK.

By hand on 5.1.2, before the fixes: every song in Quick Play picked and started by tapping, then left alone. All 33 started within about 1.1 s and played; eight finished ones compared with their recordings came out at the same level (8 dB down for headroom). Every screen opened by tapping at six sizes in both themes in Chrome and in Safari's engine: no errors, no missing files, nothing covered. The game draws about 29 frames a second at iPad size without a graphics chip, and removing blur, shadows and animation gains about one of them.

`qa-one.js` failed one check on 5.1.2 by a pixel: it measured during the 40 ms repaint nudge. The check waits for it now; the app was right.

**After merging v5.1.3 and v5.1.4 in (this is the code that ships):** all nine suites passed again: `qa.js` 114 / 114, `qa-mix.js` 93 / 93, `qa-v4.js` 66 / 66, `qa-fit.js` 66 / 66, `qa-show.js` 46 / 46, `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `qa-keys.js` 18 / 18, `phone-layout.js` OK. The results card, which both sides changed, was looked at sideways (737 x 287) and on an upright iPad.

With Back On Top 132 - My Voice in, before that merge: all nine suites were run too. The upload was matched to the mix she picked by its tone (0.34 dB away from that master, 0.77 dB from the sharper one). It is used untouched apart from 0.2 dB of level, so two rules for songs arranged here do not apply to it: it has one drop, 4.9 dB over the bar before, and its break keeps the chops at full level.

Not tested: a real iPad or iPhone, by ear, Bluetooth. Versions 5.0.2 to 5.1.2 are described in the changelog only. On the smallest iPhone (375 x 553) the Mix tab and the beat pad's edit buttons still need a scroll.

## v5.1.4 — 2026-12-30 (old figures before the venue picture)

Headless Chrome, one suite at a time, all on the first run: `qa-show.js` 46 / 46, `qa-fit.js` 58 / 58, `phone-layout.js` 10 / 10, `qa-midi.js` 34 / 34, `qa.js` 114 / 114, `qa-v4.js` 66 / 66 (4 new), `qa-mix.js` 93 / 93, `qa-keys.js` 15 / 15, `qa-one.js` 38 / 38. The glitch was reproduced first by holding the pictures back in the tutorial's first drill. The new checks count the curves the old scene draws: over 1,300 in half a second on v5.1.3, none now. Looked at the drill before and after the picture arrives, in both themes at 395 x 702 and 737 x 287.

Not tested: a real iPhone or iPad, a real slow connection.

## v5.1.3 — 2026-12-30 (sideways phone: shout, callout, results card)

Headless Chrome, one suite at a time: `qa-show.js` 46 / 46, `qa-fit.js` 58 / 58 (12 new), `phone-layout.js` 10 / 10, `qa-midi.js` 34 / 34, `qa.js` 114 / 114, `qa-v4.js` 62 / 62, `qa-mix.js` 93 / 93, `qa-keys.js` 15 / 15, `qa-one.js` 38 / 38. The new checks read where the shout is really drawn on the canvas, and fill the results card with the longest tip, its tap test button, DJ moves and a six-figure score. Looked at a set with a shout and a callout at once, and both results cards, in both themes at 395 x 702 and 737 x 287; also 667 x 280, 737 x 267, 852 x 372 and 395 x 640.

`qa.js` failed twice before it passed, on "Sequencer steps land on the grid" (7 hits instead of 8, none of them late). Cause, measured: a page stall of about 0.27 s after the suite's own whole-song renders, and the sequencer skips a step it is late for. The unchanged v5.1.2 did the same in 2 runs out of 2. The check now starts once the page has been quiet for 1.5 s; what it asks for did not change. A stall that long on a real phone would drop a beat-pad step too.

Not tested: a real iPhone, by ear.

## v5.0.1 — 2026-12-29 (two breaks named where they happen)

Headless Chrome: `qa.js` 114 / 114, `qa-v4.js` 62 / 62, `qa-mix.js` 92 / 92 (1 new), `qa-keys.js` 12 / 12, `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The new check measures the bass (below 120 Hz) of every bar up to the mix-out in Bucharest Nights and Smoke and Sax: the bars labelled BREAK (29 to 40, and 45 to 48) are exactly the ones more than 3 dB under the drop. The same check fails on the v5.0.0 labels. Quick Play's notes compared before and after, both songs at three levels: identical. Looked at the Mix tab in both themes at 395 x 702 and 737 x 287, with each deck parked on its break. Not tested: a real iPhone, by ear, mixing either song by hand.

## v5.0.0 — 2026-12-29

Headless Chrome: `qa.js` 114 / 114, `qa-v4.js` 62 / 62, `qa-mix.js` 91 / 91, `qa-keys.js` 12 / 12 (new: every note, drill and drum in all 33 songs; a hit gives the song back at least 14 dB under its own level, a miss removes the drum), `qa-one.js` 38 / 38, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Safari's engine (Playwright WebKit, iPhone size): Live code shows its terminal at once on both routes; the drum engine gave the same result on decoded audio (that browser build cannot decode audio files itself).

Not tested: a real iPhone, by ear, Bluetooth for real, a real controller. The Live code freeze the owner saw was never reproduced off her phone.

## v4.19.1 automated results (Back On Top's snare is on the clap)

Headless Chrome on 2026-12-28: `qa.js` 114 / 114, `qa-v4.js` 62 / 62, `qa-mix.js` 91 / 91 (1 new), `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The new check measures the audio the browser decodes (1.5 to 5 kHz, median over the song's groove bars): claps on beats 1 to 4 at 54 / 99 / 54 / 100% of the loudest, so 2 and 4, and every groove bar has its snare notes there at all three levels. The same check fails on v4.19.0. Quick Play: 1.8 / 2.7 / 3.7 notes a second on ROOKIE / CLUB / HEADLINER. Scripted sets played from the start into the first drop, looked at in both themes at 395 x 702 and 737 x 287. Not tested: how it feels to a person, a real iPhone.

## v4.19.0 automated results (every song on the Live code deck is now in ORBIT)

Headless Chrome on 2026-12-27: `qa.js` 114 / 114, `qa-v4.js` 62 / 62, `qa-mix.js` 90 / 90 (1 new), `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Song list read from the deck's own site (33 songs, build 20261227-032311) and compared by title: none missing now. The live-coded song check failed on the first render (the breakdowns of the 1.25x and all-speeds versions were too close to their drops, carried by the high voice), so the voices are quieter there. Drops start 6.4 to 9 dB louder than the bar before. ROOKIE: 1.5 to 2.4 notes a second. New check: the four Him and Her versions differ in the first letters of the deck title. Compared each first drop with the deck's own preview clip: the same notes (0.97 to 0.99 similarity over the 12 pitch classes) and a similar tone balance. Played all four to the end in Quick Play with scripted taps, one per theme and orientation (100%, 3 stars); the breakdown voices were turned down after that. Not tested: how the songs sound to a person (nobody on Claude's side can listen), a real iPhone, mixing the new songs by hand.

## v4.18.1 automated results (ROOKIE drops change halfway)

Headless Chrome on 2026-12-27: `qa.js` 114 / 114, `qa-v4.js` 62 / 62 (1 new), `qa-mix.js` 89 / 89, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The new check goes through the four in-code career songs on ROOKIE: bars 5 to 8 of every drop have the new shape, all on the beat; with the guide drums on, the backing plays every one of those notes, and with them off it plays none; CLUB is unchanged. It also charts a made-up finished song in a normal and a half-time style. The same check fails on v4.18.0. Scripted ROOKIE sets played from the start into the second half of the drop, looked at in both themes: Bedroom DJ (Cyber Aero 395 x 702, Grunge 737 x 287; no misses) and Main Stage (Grunge 395 x 702, Cyber Aero 737 x 287; the 3 misses are mixer moves the script does not make). Paper Hearts, the fastest song, has 2.1 notes a second on ROOKIE. Not tested: a real iPhone, how the new notes feel or sound to a person (nobody on Claude's side can listen), and a finished song played by hand into the second half of its drop.

## v4.18.0 automated results (Him and Her)

Headless Chrome on 2026-12-27: `qa.js` 114 / 114, `qa-v4.js` 61 / 61, `qa-mix.js` 89 / 89, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The live-coded song check failed on the first render (the breakdown was nearly as loud as the drop, and the second drop rose only 4.6 dB), so the breakdown was made quieter: the drops now start 7.8 and 6.3 dB louder than the bar before. Quick Play: 2.0 / 2.8 / 4.8 notes a second on ROOKIE / CLUB / EXPERT. Not tested: how it sounds to a person, a real iPhone.

## v4.17.0 automated results (the four Live code deck songs)

Headless Chrome on 2026-12-26: `qa.js` 114 / 114, `qa-v4.js` 61 / 61, `qa-mix.js` 89 / 89 (1 new), `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The new check measures the audio the browser decodes: both drops in each new song start 5.7 to 6.4 dB louder than the bar before, the breakdown is quieter than the drop, Quick Play's crash is on the drop and no bar is empty at all three levels, and ROOKIE stays at 1.2 to 2.4 notes a second. Tone balance compared with the 24 older tracks in seven bands: inside their range. Played Paper Hearts (ROOKIE) and Cloud Hopper (CLUB) to the first drop with scripted taps, no misses, and looked at Paper Hearts' drop in Cyber Aero upright and at the Quick Play list in both themes. Not tested: how the songs sound (nobody on Claude's side can listen), a real iPhone, mixing the new songs by hand.

## v4.16.2 automated results (two more songs drop when they drop)

Headless Chrome on 2026-12-26: `qa.js` 114 / 114, `qa-v4.js` 61 / 61, `qa-mix.js` 88 / 88 (1 new), `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The label check now covers Hands Up High and Old Photos, and measures the bass (below 120 Hz) as well as the level, because these two come back mostly in the bass: +14.7 dB of bass and +2.6 dB of level at the drop in Hands Up High, +10.2 and +2.2 in Old Photos. The same check fails on the v4.16.1 labels for exactly these two songs. New check: the Mix waveform prints the section name on a phrase line and between two. Scripted ROOKIE sets played from the start to the drop, one per song in each theme: one crash each, at 52.5 s and 55.65 s, with THE DROP! on screen. Looked at that moment and at the Mix tab in both themes at 395 x 702 and 737 x 287. Not tested: a real iPhone, listening to it, and the rest of either song after the drop.

## v4.16.1 automated results (two songs drop when they drop)

Headless Chrome on 2026-12-25: `qa.js` 114 / 114, `qa-v4.js` 61 / 61, `qa-mix.js` 87 / 87 (1 new), `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The new check measures the audio the browser decodes: the four bars from the labelled drop are 6.3 dB louder than the four before in Sunday Crates and 8.2 dB in Last Bus Home; no bar labelled break is as loud as the drop; Quick Play's crash is on the drop at all three levels and no bar is empty. Looked at the drop in Quick Play and at the Mix tab in both themes at 395 x 702 and 737 x 287 (Last Bus Home in Cyber Aero, Sunday Crates in Grunge). Not tested: a real iPhone, listening to it, a full play-through of either song by hand, and the other songs' labels.

## v4.16.0 automated results (House Party plays a produced song)

Headless Chrome on 2026-12-25: `qa.js` 114 / 114, `qa-v4.js` 61 / 61 (3 new), `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Scripted sets played start to finish on ROOKIE (Cyber Aero, upright) and CLUB (Grunge, sideways): 100% accuracy, every mixer move counted, 3 stars saved to the career. That was before the first crossfader cut moved from bar 3 to bar 15; the final form was checked by the suite, not played through. Music level with the crossfader at center / MELODY / BASS in the quiet opening: -27 / -30 / -24 dB. Not tested: a real iPhone, load time on a phone connection, how the crossfader split and the snare roll over the stop sound to a person.

## v4.15.2 automated results (career drops you can play)

Headless Chrome on 2026-12-24: `qa.js` 114 / 114, `qa-v4.js` 58 / 58 (2 new), `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. The new checks go through all four venues at three levels: every drop opens on one FX crash, no bar is empty, no notes on top of each other. Printed every ROOKIE and CLUB career chart bar by bar. Played scripted sets to the first drop and looked at it: House Party in Cyber Aero upright and in Grunge sideways, Main Stage in Grunge upright. Not tested: a real iPhone, how the drop feels to a person, and whether the player's crash is too loud on top of the song's own (nobody on Claude's side can listen).

## v4.15.1 automated results (results say what to fix; per-venue crowd lines)

Headless Chrome on 2026-12-24: `qa.js` 114 / 114, `qa-v4.js` 56 / 56 (4 new), `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. One new check plays a set with every tap 120 ms late: the card reports about 125 ms late and its button opens the tap test. Looked at the results card and the crowd shouts in both themes at 395 x 702 and 737 x 287, House Party only. Sideways, the streak callout still prints over a shout, and NEXT VENUE needs a scroll. Not tested: a real iPhone, a real Bluetooth speaker, whether the 45 ms threshold is right for a human player.

## v4.15.0 automated results (Quick Play charts follow the song's shape)

Headless Chrome on 2026-12-10: `qa.js` 114 / 114 (a first run failed only the 1.5 s start-up timing check at 2.3 s; the rerun passed), `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Printed full charts for two songs and note density for all 17 at three difficulties. Not tested: playing a hold note in Quick Play by hand, whether the section boundaries match what is heard (they were measured from loudness when each song was added), a real iPhone, the live site.

## v4.14.0 automated results (tap-along charts, longer lanes on a phone, Cold Slide removed)

Headless Chrome on 2026-12-10: `qa.js` 114 / 114, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10 (the upright Play screen is now allowed to scroll). Printed the new charts for six songs at all three difficulties and looked at three songs in Quick Play and both themes' venues at 395 x 702. Not tested: whether the notes line up with what is heard (nobody on Claude's side can listen; the chart sits on the beat grid measured in v4.7), a real iPhone, scrolling the mixer with a thumb during a song, sideways play at this version, the live site.

## v4.13.1 automated results (per-venue highways, Cyber Aero lane colours)

Headless Chrome on 2026-12-09: `qa.js` 114 / 114, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Looked at all four venues in both themes while playing at 395 x 702. Not tested: a real iPhone, frame rate on a phone, the live site, sideways play at this version, the new Aero lane colours on the Mix and Studio tabs.

## v4.12.2 automated results (warehouse party picture at full size)

Headless Chrome on 2026-12-09: `qa.js` 114 / 114, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Looked at the warehouse venue while playing at 395 x 702 and 737 x 287 (sideways: the tip of the mohawk is cut off at the top). All four venue pictures are 1280 x 720. Not tested: a real iPhone, frame rate on a phone, the live site, the fallback when a picture fails to load on a slow connection.

## v4.11.0 automated results (venue artwork in Grunge Arcade)

Headless Chrome on 2026-12-09: `qa.js` 114 / 114, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Looked at all four venues while playing at 395 x 702. Not tested: a real iPhone, sideways play, the fallback when a picture fails to load on a slow connection. Artwork is at preview size (512 x 288).

## v4.10.0 automated results (DJ and venues in Grunge Arcade)

Headless Chrome on 2026-12-09: `qa.js` 114 / 114, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Looked at all four venues while playing at 395 x 702. Not tested: a real iPhone, frame rate on a phone, sideways play, Quick Play songs in each venue.

## v4.9.0 automated results (theme restyle)

Headless Chrome on 2026-12-09: `qa.js` 114 / 114, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Looked at Play (idle and playing), Mix, Studio and Career in both themes at 395 x 702. Not tested: a real iPhone, frame rate on a phone, sideways play in the new look.

## v4.7.0 automated results (produced songs)

Headless Chrome on 2026-12-09, each suite run to completion: `qa.js` 112 / 112, `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10. Tests changed for 25 deck tracks: produced songs must decode, have beat 1 within 0.2 s of the start, and have the sharpest level rise near each of the first 8 downbeats within 20 ms of the grid on average (measured: -17 to +1 ms); Quick Play must list 29 built-in rows and play a produced song with its own audio and chart.

Not tested: any real iPhone, iPad or speaker; how the songs sound in the app (the owner approved them by ear on ElevenLabs, not in ORBIT); the live site after this push; whether beat 1 is the true bar start in every song (checked by kick energy and song start, not by ear).

## v4.6.1 automated results (warmth and thickness)

`tests/qa.js` 112 / 112 · `tests/qa-v4.js` 51 / 51 · `tests/qa-mix.js` 84 / 84 · `tests/qa-midi.js` 34 / 34 · `tests/phone-layout.js` 10 / 10 · build OK. Headless Chrome, 2026-12-08. No test changed.

Brightness check after the change: lowest 3.25 % above 4 kHz / 1.69 % above 8 kHz (bass house). Peaks before the limiter: highest −2.6 dBFS (soul). Still measurements only: the owner's ears on the clip are the test; v4.6.0 passed every check and she heard it as ringy and thin.

## v4.6.0 automated results (recorded sounds, builds and drops)

| Suite | Result |
|---|---|
| `tests/qa.js` | 112 / 112 (two checks updated, see CHANGELOG "Tests changed") |
| `tests/qa-v4.js` | 51 / 51 |
| `tests/qa-mix.js` | 84 / 84 |
| `tests/qa-midi.js` | 34 / 34 |
| `tests/phone-layout.js` | 10 / 10 screens |
| `tests/music-levels.js` | no missing assets, no errors |
| `tools/build.py` | builds; 143 sound files |

**Date:** 2026-12-08 · **Tested:** headless Chrome via Playwright, repo served locally. **Not tested:** a real iPhone in Safari, and nobody has listened to the result on this side: every judgement below is a measurement, not a listening test. Before/after clips (Neon Pressure's build into the drop, The First Groove's build into the hook) were sent to the owner to listen to.

Existing checks the new sounds had to pass, and where they landed:
- "Not dull" (at least 3 % of energy above 4 kHz and 1.5 % above 8 kHz, every genre): lowest 3.22 % / 1.54 % (soul). The first version of the library failed this badly (soul 1.68 % / 0.32 %): real snares, pianos and strings are far darker than the synthesized ones. Fixed with measured high-shelf EQ on the darker recordings, brighter snare and clap layers, and a per-genre "air" shelf in the session.
- Peaks under −2 dBFS before the limiter: highest −2.4 dBFS (boom bap). Hi-hat zero-crossing rate under 9 kHz in every kit (owner: hats pitched lower): 8.9 / 7.9 / 8.6 kHz. Melody within 7 dB of the bass: worst −6.2 dB (dubstep).
- Energy above 6 kHz compared with v4.5.1, same 8-bar loops: boom bap −1.3 dB, soul −0.9, trap +0.4, tech house −0.9, bass house −2.3, garage +2.1, dubstep −1.8. The top end is not louder than before except garage by 2 dB.
- Imported-audio analysis still finds beat 1 on the house test track within 10 ms (it failed at 228 ms, half a beat, until the club kick got a heavier low end).

Build-to-drop measurements on the rendered songs (RMS of the last beat before the drop): Neon Pressure −18.3 dB (v4.5: −11.1), Two-Step Tonic −18.0 (−9.2), Final Frequency −18.2 (−10.5), Night Shift −18.0 (−12.5): the beat of near-silence before the drop is 6–9 dB deep. Every recorded note was measured and tuned to its root (largest correction 33 cents, the bass guitar's low E).

## v4.5.1 automated results (close buttons at the top)

| Suite | Result |
|---|---|
| `tests/qa.js` | 112 / 112 (run on its own; a run with three suites in parallel on this machine timed out on 4 timing checks, then passed alone) |
| `tests/qa-v4.js` | 51 / 51 |
| `tests/qa-mix.js` | 84 / 84 |
| `tests/qa-midi.js` | 34 / 34 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-12-08 · **Tested:** headless Chrome via Playwright. A separate script opened all 10 dialogs at 395×702 (upright iPhone) and 737×287 (sideways) in both themes and checked that the top X exists, sits in the top-right corner before and after scrolling the dialog to the bottom, is the element under a tap at its centre, and closes the dialog. Screenshots were reviewed for the X against titles and the Play panel row. Not tested: a real iPhone in Safari.

## v4.5.0 automated results (DDJ-FLX4 / DDJ-400 preset)

| Suite | Result |
|---|---|
| `tests/qa-midi.js` (simulated controllers; new group: DDJ-FLX4 preset, 12 checks) | 34 / 34 |
| `tests/qa-mix.js` | 84 / 84 |
| `tests/qa-v4.js` | 51 / 51 |
| `tests/qa.js` | 112 / 112 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-11-29 · **Tested:** the repo root served locally, headless Chrome via Playwright. The preset checks connect a fake MIDI port named `DDJ-FLX4` (and one named `DDJ-400`) that sends the message numbers listed in `docs/CONTROLLERS.md` and records every message ORBIT sends back.

What the new checks cover: recognition by name with all 71 controls mapped and lights found; a learned mapping is kept and the preset offered instead; PLAY auto-load, jog ring animation, PLAY / loop / level-meter lights; 14-bit tempo (centre pick-up, steps finer than 7 bits, direction); one platter turn = 1.8 s; pad mode buttons and per-mode pads switching ORBIT's pad mode; loop pads, ½, RELOOP / EXIT and their lights; hot cue set and SHIFT-clear with the pad light; PAD FX1 pads playing the current mode; 14-bit EQ, fader, crossfader, filter; headphone cue light; Beat FX on / level / select; LOAD to the other deck; all lights off on page close; Play-tab pads in any mode.

**Not tested:** a real DDJ-FLX4 or DDJ-400. Message numbers come from the Mixxx project's mappings, not from Pioneer's own list; PAD FX1 / PAD FX2 pad notes are unknown, and the tempo direction and level-meter curve are inferred (see `docs/CONTROLLERS.md`).


## v4.4.0 automated results (real controller prototype)

| Suite | Result |
|---|---|
| `tests/qa-midi.js` (new: simulated USB controller) | 22 / 22 |
| `tests/qa-mix.js` | 84 / 84 |
| `tests/qa-v4.js` | 51 / 51 |
| `tests/qa.js` | 112 / 112 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-11-20 · **Tested:** the repo root served locally, headless Chrome via Playwright. `tests/qa-midi.js` replaces the browser's MIDI access with a fake input and sends the messages of a made-up controller laid out like common Pioneer models (notes for buttons, CCs for knobs with 14-bit pairs, a centre-64 jog with separate side and top messages, pads on their own channel, a tempo fader whose + end sends 0).

**Not tested:** any real controller. Real hardware can differ in jog resolution, shift layers, pad-mode channels and button messages; the learn flow is meant to absorb most of that, but only a real device will show it. Also untested: Firefox, Edge, and the browser's real MIDI permission prompt.

What the checks cover: the unsupported-browser message; connect and device name; the 31-step learn wizard (buttons, auto-filled pads, 14-bit knobs, tempo direction, jog encoding, skipping); playing the decks (auto-load on PLAY, soft takeover and re-pickup on the tempo fader, faders, EQ centre, crossfader, headphone cue, jog bend and scrub, CUE set and preview, hot cues, SYNC, LOOP); a lesson step completed from the controller; Play-tab pads on the lanes; re-learning a used message; copy / clear / load; reconnect after reload.


## v4.3.1 automated results (live-show scene in Cyber Aero)

| Suite | Result |
|---|---|
| `tests/qa-v4.js` (Live-show scene group: 2 new Aero checks, 6 in all) | 51 / 51 |
| `tests/qa.js` | 112 / 112 |
| `tests/qa-mix.js` | 84 / 84 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-11-20 · **Tested:** the repo root served locally, headless Chrome via Playwright with touch emulation. **Not tested:** Safari/WebKit and any physical phone, including how smoothly either scene draws on an iPhone or iPad.

What the new checks cover: switching to Cyber Aero mid-set draws the Aero room above the highway (sampled pixel is sky blue, not the highway background); a fresh set in Cyber Aero gets the OHHHH bubble and the "THAT'S A BEAT" callout.

Measured in headless Chrome on this machine (software rendering, no GPU): at 395 × 702 every Aero room ran at 16.7 to 16.9 ms per frame (60 fps). At 1024 × 720 on the main stage, frame time with the scene on was 19.4 ms in Aero and 17.6 ms in Grunge at 2× pixel density, and 22.6 ms in Aero and 19.3 ms in Grunge at 3×; with the scene switched off both themes were about 17 ms. The scene's own drawing code took under 0.5 ms per frame; the rest is painting. None of this says how an iPad or iPhone performs.

Reviewed by eye from screenshots at 395 × 702, 737 × 287 (phone sideways) and 1024 × 720: the Aero crib with a low crowd, the Aero OHHHH moment (phone raised to film), the party, the club, the main stage; Grunge unchanged.

## v4.3.0 automated results (live-show scene)

| Suite | Result |
|---|---|
| `tests/qa-v4.js` (new group: Live-show scene, 4 checks) | 49 / 49 |
| `tests/qa.js` | 112 / 112 |
| `tests/qa-mix.js` | 84 / 84 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-11-20 · **Tested:** the repo root served locally, headless Chrome via Playwright with touch emulation. **Not tested:** Safari/WebKit and any physical phone, including how smoothly the scene draws on an iPhone.

What the new checks cover: each venue maps to its room; the strip above the highway is drawn during a set; the first ×2 of a set produces the OHHHH bubble, the "THAT'S A BEAT" callout and then the call to action; it happens once per set; switching theme mid-set keeps the set running.

Measured in headless Chrome on this machine: about 16.3 to 16.5 ms per frame during a set at 395 × 702 with the scene on (60 fps), up to 19.5 ms at 1024 × 720 on the main stage room. This says nothing about an iPhone.

Reviewed by eye from screenshots at 395 × 702 and 1024 × 720: the crib with a low crowd meter, the OHHHH moment, the club, the main stage, and Cyber Aero unchanged.

The scene shortens the highway by a fifth in the Grunge theme. Timing windows are unchanged; only the distance notes travel on screen is shorter.


## v4.2.0 automated results (rigs, SIMPLE / PRO, pad FX)

| Suite | Result |
|---|---|
| `tests/qa-mix.js` (two-deck engine, lessons, gigs, layout, new v4.2 group) | 84 / 84 (new group: 11 checks; 15 lessons each completed by a scripted player) |
| `tests/qa.js` | 112 / 112 |
| `tests/qa-v4.js` | 45 / 45 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-11-20 · **Tested:** the repo root served locally, headless Chrome via Playwright with touch emulation. **Not tested:** Safari/WebKit, any physical phone, and how any of the new effects sound to a person.

What the new checks cover:
- LOW KILL and MUTE apply only while held and leave the knob and fader values alone; STUTTER rolls and returns in time.
- ECHO OUT feeds its echo for a beat, stops the deck, and the echo keeps ringing; RELOAD lands on the cue point; SPIN stops in place; BRAKE slows to a stop.
- 124 and 140 BPM sync at ±16 but not at ±10; changing the range keeps the playing tempo; `D.reset()` returns to ±10.
- SYNC locks at half time when that fits better.
- SIMPLE hides the right controls with everything still on screen; a lesson shows every control and SIMPLE returns after; the choice is saved.
- Four rigs; the lo-fi rig and the club rig load the stated setups.

Measured, not judged by ear: with the same hits, peak level through VINYL, LO-FI and no effect is within about 0.4 dB.

Reviewed by eye from screenshots at 395 × 702 and 737 × 287: the level chooser, SIMPLE and PRO Mix layouts, PAD FX pads, the rigs sheet. Known cosmetic limit: with the phone sideways the six pad-mode buttons are tight (SAMPLER fills its button).


## v4.1.0 automated results (self-paced tutorial)

| Suite | Result |
|---|---|
| `tests/qa.js` (rhythm game, audio, beat pad, tutorial) | 112 / 112 (tutorial group: 18 checks) |
| `tests/qa-v4.js` | 45 / 45 |
| `tests/qa-mix.js` | 72 / 72 |
| `tests/phone-layout.js` | 10 / 10 screens |

**Date:** 2026-11-19 · **Tested:** the repo root served locally, headless Chrome via Playwright with touch emulation. **Not tested:** Safari/WebKit, any physical phone, and whether a person finds the new pacing right.

What the tutorial checks cover:
- START TUTORIAL opens the song list with nothing playing; the continue button is disabled until a song is chosen; tapping a song previews it.
- The controller map shows nine controls, each with where / what / why / in ORBIT; tapping the diagram selects a control.
- Every drill opens on a card and nothing starts for at least 3 s without a tap; after each pass the next card is up with no drill and no music.
- Drills play over the chosen song; a 140 BPM song runs half-time.
- The finish button plays the chosen song on Rookie; skip, back and Setup → Controller map behave.

Also walked through by script at 395 × 702 and 737 × 287 (the owner's real iPhone page sizes) with a slow and a fast song: every sheet keeps its buttons on screen, and long sheets scroll inside themselves. Song list, map, first card and first drill were reviewed by eye from screenshots.

Not verified: the controller descriptions were written from general knowledge of common two-deck controllers and were not checked against a specific manual.


## v4.0.1 automated results (phone layouts)

| Suite | Result |
|---|---|
| `tests/phone-layout.js` (Mix lesson, Mix pads, Play, beat pad, song builder at 737 × 287 and 395 × 702) | 10 / 10 screens: no overlapping or off-screen controls, no page scrolling |
| `tests/qa-mix.js` | 72 / 72 |
| `tests/qa-v4.js` | 45 / 45 |
| `tests/qa.js` | 105 / 105 |

**Date:** 2026-11-19 · **Tested:** the repo root served locally, headless Chrome via Playwright with touch emulation. The two phone sizes are the page sizes measured from the owner's iPhone screenshots of v4.0.0 in Safari. **Not tested:** Safari/WebKit or any physical phone for this release; the owner has not yet seen v4.0.1.

Notes:
- The owner's v4.0.0 screenshots showed the Mix tab overlapping with the phone sideways, and the lesson strip hidden behind the waveform. Both reproduced here only at the real page sizes, not at 844 × 390.
- The upright song builder scrolls as a page (371 pt of scroll at 395 × 702). That is intended.
- Listed, not failed: the beat pad's step buttons are 20 × 30 pt upright. Sideways on the Mix tab the narrowest control is 24 pt wide and the shortest is 20 pt tall.
- Screens reviewed by eye from screenshots: Mix lesson upright and sideways, song builder upright and sideways.


## v4.0.0 automated results

| Suite | Result |
|---|---|
| `tests/qa-v4.js` (song builder, Quick Play, DJ moves, echo battle, sound rules, beat challenges, Club Night, import, career map) | 45 / 45 |
| `tests/qa.js` (rhythm game, audio, beat pad, tutorial) | 104 / 105 in the full run; the one failure was fixed and re-measured (see notes) |
| `tests/qa-mix.js` (decks, mixer, lessons, gigs, beat trainer) | 72 / 72 |

**Date:** 2026-11-19 · **Tested:** the repo root served locally, headless Chrome via Playwright with touch emulation. **Not tested:** Safari/WebKit, any physical phone, and any listening by a person. Scripts played the levels by calling the same functions the controls call.

`tests/qa-v4.js`:

**Song builder**

- ✅ Studio tab has a BEAT PAD / SONG BUILDER switch and starts with genre starters
- ✅ Edits are saved on the device (key, kit, bass sound, muted vocals, extra section)
- ✅ The engine plays the swapped bass, drops the muted vocals and transposes every note by the chosen key
- ✅ USE MY BEAT puts the beat-pad pattern into the song (played on its own kit) and the chart follows it
- ✅ PREVIEW plays the song
- ✅ PREVIEW again stops it
- ✅ Song builder fits an iPhone landscape screen without page scrolling
- ✅ A built song renders in the browser and loads on a deck with a drums-only mix-in and mix-out
- ✅ The rendered song is mastered to about −13 dBFS RMS like the built-in tracks

**Quick Play**

- ✅ Quick Play lists the 7 ORBIT songs, 4 echo battles and the player’s own songs
- ✅ Picking a song switches the set to it (trap at 140 BPM on any venue)
- ✅ Quick Play saves its own best score and leaves the career untouched
- ✅ The ✕ button returns to the venue song

**DJ moves**

- ✅ Each venue adds a move: scratches everywhere, crossfader cuts from House Party, bass kills from Underground Club, filter sweeps at Main Stage
- ✅ Setup → DJ moves OFF removes moves and scratch notes (taps only)
- ✅ A scripted player that performs every move completes them all and gets 3 stars
- ✅ Leaving the mixer alone misses every move
- ✅ Scratch notes: a touch arms the note, the wrong swipe direction is rejected, the right one hits

**Echo battle**

- ✅ Eight rounds: the rival’s phrase, then the same phrase for the player; the song’s drums are muted
- ✅ Playing every phrase back beats the rival and earns stars
- ✅ Not playing loses the battle with no stars; a battle never fails early
- ✅ On Headliner the player’s copy of the phrase is hidden (play it by ear)

**Intros**

- ✅ No synthesized voices, choir or brass anywhere in the seven songs (owner: “cartoon horns”)
- ✅ A song-builder song can still opt in to a voice for its hook
- ✅ Hi-hats are pitched lower: zero-crossing rate under 9 kHz in every kit (v3.1: about 13–15 kHz)
- ✅ Intros are instrumental: no vocal chops and no horns in the opening bars of any song
- ✅ Intro drums are just kick and one hat (no shakers, tambourine or busy tops)

**Beat challenges**

- ✅ Starting a challenge sets the kit and tempo, clears the grid and plays the target beat
- ✅ CHECK scores the copy: kick and clap only is a partial match, the full beat is 100% and 3 stars, an extra hit lowers it
- ✅ Quitting a challenge puts the player’s own pattern, kit and tempo back, and the best score is kept

**Club night**

- ✅ Club Night opens the track list with style and energy tags, then starts the opener and posts a crowd request
- ✅ After a mix the live track eases back to its own tempo (so the next track is always in range)
- ✅ Three clean, on-request mixes finish the night with a high score and stars
- ✅ The result sheet opens and the best night is saved
- ✅ A rushed, unmatched mix costs crowd energy

**Import audio**

- ✅ An imported file is analysed: tempo within 0.3 BPM of the true 126 and beat 1 within 25 ms
- ✅ It is saved on the device and appears in the deck library and Quick Play
- ✅ It loads and plays on a deck with a beat grid
- ✅ Quick Play charts it from its own drum hits (kick, snare and hat lanes, all on the grid) and plays the file
- ✅ Grid fixes (half / double tempo) and delete work

**Career map**

- ✅ Career shows every venue as a chapter of level types (3, 4, 5 and 6 levels) with a rank
- ✅ Later venues are locked until 4 stars are earned at the one before; earning them opens the next venue
- ✅ A level node launches its mode (echo battle from the career card)
- ✅ Highway skins unlock with career stars (VINYL at 5)
- ✅ No console errors

**Notes**
- `tests/qa.js` failed one check in its full run: "melody within 7 dB of the bass" measured −7.2 dB on the dubstep song after the voices were replaced with quieter instruments. The melody was raised 1.5 dB and the check re-measured at −6.4 dB; the full suite was not run again after that one-line change.
- Bugs these runs caught before release: free play had lost its drums; no track would load onto a deck; Club Night could run out of tracks in tempo range. All fixed (see the changelog).
- One Mix-suite check ("crossfader centre plays the deck in full") compares peaks a few seconds apart in the music; its tolerance was widened from 20% to 40% because the new songs vary more from bar to bar.
- The older suites run with DJ moves off and all venues unlocked, so they keep testing what they tested before.

---

# ORBIT DJ — QA report (v3.1.0)

## v3.1.0 automated results: 105 / 105 (`tests/qa.js`) and 72 / 72 (`tests/qa-mix.js`)

**Date:** 2026-11-19 · **Tested:** the repo root served locally, headless Chrome via Playwright. **Not tested:** Safari/WebKit, any physical device, and any listening by a person.

New in v3.1 (`tests/qa.js`, "Music + charts"):
- ✅ Not dull: every song has at least 3% of its energy above 4 kHz and 1.5% above 8 kHz. Measured: boom bap 6.6 / 2.6, chipmunk soul 6.6 / 2.3, trap 7.7 / 4.4, tech house 5.8 / 3.2, bass house 5.8 / 3.3, UK garage 4.5 / 2.2, dubstep 8.9 / 5.2 (% above 4 kHz / 8 kHz). The v3.0 house track measured 1.0 / 0.3.
- ✅ Not boomy: under half of each song's energy below 60 Hz (highest: tech house 41.5%, trap 40.5%).
- ✅ All 7 songs level-matched within 3 dB; peaks below −2 dBFS before the limiter; melody within 7 dB of the bass (dubstep closest at −6.4 dB, since its drop is mostly bass by design).
- ✅ Seven deck tracks decode, and downbeats sit on the detected beat grid in every one.

`tools/analyze_audio.py` reproduces these measurements on any rendered file.

---

# ORBIT DJ — QA report (v3.0.0 on top of the v2.2.0 and v2.1.0 reports)

## v3.0.0 automated results: 72 / 72 (Mix tab, school, trainer) and 103 / 103 (everything else)

**Date:** 2026-11-18 · **Tested:** the repo root served locally (the same files GitHub Pages serves), headless Chrome via Playwright with touch emulation at iPhone landscape sizes.
**Not tested:** Safari/WebKit and any physical iPhone, iPad or Android device. No person has listened to the new songs or used the controller by hand; the lessons and gigs were played by scripts calling the same functions the buttons call, plus a handful of real touch events.

`tests/qa-mix.js` (new):

**Tracks**

- ✅ Six tracks load and decode
- ✅ Beat 1 is found after the MP3 padding (0.04–0.12 s in)
- ✅ Downbeats in the drums-only mix-in sit on the detected beat grid (within 12 ms on average)
- ✅ Every track has a drums-only mix-in and mix-out and 8-bar phrasing

**Decks**

- ✅ Deck plays at 1.00× on the audio clock and makes sound
- ✅ Tempo fader: +10% plays 10% faster and reads 136.4 BPM
- ✅ CUE returns to the cue point and stops; holding CUE previews and snaps back
- ✅ SYNC matches tempo and lines the beats up within 5 ms, and stays locked
- ✅ A synced deck follows the other deck’s tempo fader
- ✅ Nudge (+) moves the beat earlier by about 30 ms per half second
- ✅ 4-beat loop is 4 beats long, holds the playhead, halves to 1 beat and exits
- ✅ Loop roll slips: on release the deck is where it would have been (within 30 ms)
- ✅ Hot cue jumps back to its marker; beat jump +4 moves exactly 4 beats
- ✅ Jog on a stopped deck scrubs (a quarter turn forward, a tenth back = 0.27 s)

**Mixer**

- ✅ LOW kill removes at least 18 dB below 150 Hz; HI kill at least 18 dB of the top end
- ✅ FILTER: left is a low-pass (highs drop), right is a high-pass (bass drops)
- ✅ Channel fader down silences the deck; crossfader to B removes deck A; centre plays it in full
- ✅ High GAIN pushes the channel meter into the red (above 1.05)
- ✅ Echo out: with the fader down the echo tail is still audible, then dies away
- ✅ Split cue, reverb, flanger and sampler pads run without errors

**Lessons**

- ✅ 14 controller lessons, each with a scripted player for every step
- ✅ Lesson "transport": every step passes when the move is made, and completion is saved
- ✅ Lesson "levels": every step passes when the move is made, and completion is saved
- ✅ Lesson "xf": every step passes when the move is made, and completion is saved
- ✅ Lesson "tempo": every step passes when the move is made, and completion is saved
- ✅ Lesson "jog": every step passes when the move is made, and completion is saved
- ✅ Lesson "sync": every step passes when the move is made, and completion is saved
- ✅ Lesson "eq": every step passes when the move is made, and completion is saved
- ✅ Lesson "filter": every step passes when the move is made, and completion is saved
- ✅ Lesson "loop": every step passes when the move is made, and completion is saved
- ✅ Lesson "hotcue": every step passes when the move is made, and completion is saved
- ✅ Lesson "roll": every step passes when the move is made, and completion is saved
- ✅ Lesson "fx": every step passes when the move is made, and completion is saved
- ✅ Lesson "cue": every step passes when the move is made, and completion is saved
- ✅ Lesson "mix": every step passes when the move is made, and completion is saved
- ✅ Lesson steps do not pass by themselves
- ✅ Transition lesson: a start on bar 1 lands within half a beat of the phrase
- ✅ Transition lesson: starting B mid-phrase is caught with a retry message
- ✅ Coach strip shows the lesson step

**Gigs**

- ✅ Clean synced transition scores an A or S
- ✅ Results sheet opens with the grade
- ✅ Results sheet with tips fits on an iPhone landscape screen, buttons included
- ✅ No-SYNC gig refuses the SYNC button
- ✅ Unmatched, mid-phrase, double-bass mix scores under 50 with tips
- ✅ Manual beatmatch (tempo fader + nudge, no SYNC) scores an A or S
- ✅ Best gig scores are saved

**Touch controls**

- ✅ PLAY button starts the deck
- ✅ Dragging the LOW knob down turns it down
- ✅ Dragging the crossfader right moves it to B
- ✅ Dragging the tempo fader down speeds the deck up
- ✅ LOOP button sets a loop
- ✅ Pad 1 stores a hot cue and lights up
- ✅ Leaving the Mix tab stops the decks

**Layout**

- ✅ iPhone landscape 844×390: whole controller on screen, no scrolling
- ✅ iPhone landscape 844×390: transport buttons at least 34 pt, knobs at least 26 pt, jog at least 90 pt
- ✅ iPhone SE landscape 667×375: whole controller on screen, no scrolling
- ✅ iPhone SE landscape 667×375: transport buttons at least 34 pt, knobs at least 26 pt, jog at least 90 pt
- ✅ iPhone Pro Max landscape 932×430: whole controller on screen, no scrolling
- ✅ iPhone Pro Max landscape 932×430: transport buttons at least 34 pt, knobs at least 26 pt, jog at least 90 pt
- ✅ Theme switch keeps the Mix tab working
- ✅ Mix: no console errors

**Beat trainer**

- ✅ 7 beat-making lessons, each with a scripted player for every step
- ✅ Beat lesson "four" completes when the moves are made, and is saved
- ✅ Beat lesson "backbeat" completes when the moves are made, and is saved
- ✅ Beat lesson "finger" completes when the moves are made, and is saved
- ✅ Beat lesson "record" completes when the moves are made, and is saved
- ✅ Beat lesson "repeat" completes when the moves are made, and is saved
- ✅ Beat lesson "levels16" completes when the moves are made, and is saved
- ✅ Beat lesson "arrange" completes when the moves are made, and is saved
- ✅ Finger drumming ignores hits that are off the beat
- ✅ Beat coach shows on the LCD
- ✅ Beat trainer: no console errors

**Notes**
- Three checks in `tests/qa.js` changed for the arranged songs: the sound-file count (137), the "notes are real drum hits" check now ignores hold notes, and loudness consistency is measured over whole songs rendered offline (the old check sampled the first seconds, which are now a quiet intro).
- Gig scoring was exercised with three scripted mixes: a clean synced transition (100), a deliberate train wreck (31) and a manual beatmatch with tempo fader and nudge (100).
- Beat grid: after MP3 decoding, downbeats sit within 3 ms of the detected grid on average in Chrome. Safari's MP3 decoder pads differently, which is why the app detects beat 1 from the audio instead of trusting a fixed offset; that path is untested on Safari.

---

# v2.2.0 report

## 0. v2.2.0 automated results: 103 / 103 passed

**Date:** 2026-11-18 · **Tested:** the repo root served locally (the same files GitHub Pages serves), headless Chrome via Playwright, with touch emulation at 844×390 for the tutorial.
**Not tested:** Safari/WebKit and any physical iPhone. Long-press hold notes, the HYPE button and the tutorial have only been exercised by automation and screenshots.

The 80 v2.1 checks below still pass on v2.2.0 (sound-file count updated from 124 to 126). 23 checks are new:

**Band mechanics**

- ✅ Sets run about a minute (50–70 s of music) at every venue tempo
- ✅ Every chart has hold notes, HYPE phrases and ends on a finale hit
- ✅ Hold notes never overlap another note in their own lane (and nothing at all on Rookie)
- ✅ Holding a note to the end of its tail completes it and pays a hold bonus
- ✅ Letting go early drops the hold without breaking the streak
- ✅ HYPE charges 25% per glowing phrase and unlocks at 50%
- ✅ Firing HYPE doubles points, then drains and switches off
- ✅ Club: missing everything empties the crowd meter and fails the set early, nothing saved
- ✅ Failed-set results explain what happened and offer TRY AGAIN
- ✅ Misses play the scratch sound (rate-limited)
- ✅ Rookie never fails: 30 misses in, the set is still running
- ✅ Band mechanics: no console errors

**Tutorial**

- ✅ First open: tutorial welcome is on screen immediately
- ✅ One tap starts drill 1 (kick only) over a metronome, coach visible, no page scroll
- ✅ An unfinished drill repeats instead of failing
- ✅ HYPE drill: button turns ready and the coach says to tap it
- ✅ Drills run in order: snare, full beat, hold, HYPE, then the finish card
- ✅ Tutorial completion is remembered and writes no career progress
- ✅ PLAY YOUR FIRST SET starts Bedroom DJ on Rookie as a real set
- ✅ Second open: no tutorial prompt
- ✅ Setup → Replay tutorial reopens it
- ✅ SKIP ends the tutorial cleanly (music stopped, coach gone)
- ✅ Tutorial: no console errors

**Notes**
- The legacy tests run with the crowd-fail rule switched off (`G.noFail`, a test hook), because several of them start a set and deliberately do not tap. Crowd failure is tested on its own page.
- One flaky check: "On-time taps judged on the audio clock (p95 under 35 ms)" failed once in four full runs (p95 37 ms, one 77 ms stall that also cost a single missed note). The automated player now plays 438 notes over a minute instead of about 150, so one long frame under headless load is enough. Passing runs measured p95 29 ms. Treat a real-phone timing check as still open.
- Screens reviewed by eye from screenshots: welcome, each drill, HYPE ready, finish card, and a set with HYPE active and a held note, in landscape (Grunge Arcade) and portrait (Cyber Aero).

---

# v2.1.0 report (unchanged below)

**Date:** 2026-11-18 · **Build tested:** `dist/site` (the exact contents of `ORBIT-DJ-v2.1.0-netlify.zip`)
**Automation:** Playwright 1.63 driving Google Chrome for Testing 153 (headless, Linux), with touch and mobile emulation for phone viewports. The standalone HTML was also opened from a local file: all 124 embedded sounds decoded and sets and the beat pad ran with no errors.
**Not tested:** Safari/WebKit (the WebKit test engine can't be downloaded in this environment), any physical iPhone, iPad or Android device, real Bluetooth headphones, real calls or Siri. Everything below is browser automation, not device certification.

## 1. Baseline: v1 Arcade prototype (before changes)

Measured in headless Chrome unless marked *(code)*.

| Area | Finding |
|---|---|
| Mobile layout | iPhone landscape (844×390): page 2,900 px tall; pads at y=558–619 (below the fold); **Start** at y=1,573 (4 screens down); sampler at y=2,441. Portrait (390×844): 4,260 px tall. |
| Sampler | Unusable before a set: "Press Start Set first to enable audio." |
| Style change mid-set | 5 notes fired in one burst, up to **1.70 s late**. |
| Pause / resume | Music resumed about **50 ms off** the note grid (single measurement; cause confirmed in code). |
| Guide drums | 8/8 beats played in desktop Chrome; relied on a 35 ms polling window, which is fragile under mobile timer throttling *(code)*. |
| Gain staging | No master bus or limiter; every source wired straight to the speakers. Sampler path ≈ 0.16× gain on samples already at −19 dB RMS, so very quiet *(code)*. |
| iOS audio | No handling for the silent switch, interruptions, backgrounding or a stuck context *(code)*. |
| Lessons | "CUE + PLAY/PAUSE" lesson defined but never displayed (venue→lesson map skipped index 1) *(code)*. |
| Count-in | Fixed 0.35 s clicks regardless of tempo *(code)*. |
| Rendering | Every note DOM node removed and recreated every animation frame *(code)*. |
| Console | 404 for a missing favicon. |

## 2. v2.1 automated results: 80 / 80 passed

**Boot**

- ✅ No audio context before a gesture
- ✅ Beat pad kit bytes prefetched before audio unlock
- ✅ Start Set unlocks audio and runs — `{"state":"running","game":"running","music":true,"mode":"set"}`
- ✅ Backing music runs in set mode with guide drums — `{"state":"running","game":"running","music":true,"mode":"set"}`
- ✅ Count-in lead-in is at least 4 beats
- ✅ Every sound file loads and decodes (kits, instruments, fx, v1 chops) — `{"total":124,"decoded":124}`

**Music + charts**

- ✅ Rookie: every note is a drum hit the song actually plays (guide drums on) — `{"notes":9,"backingPlaysThem":9}`
- ✅ Headliner: the backing drops your notes, so only your taps fill them — `{"notes":23,"backingPlaysThem":0}`
- ✅ All 6 backing styles level-matched within 3 dB (pre-limiter RMS) — `{"boombap":{"rms":-19.8,"peak":-7.1,"melodyVsBass":-3.3},"jazzhop":{"rms":-20.7,"peak":-7.8,"melodyVsBass":-0.9},"hou…`
- ✅ Backing leaves headroom (pre-limiter peaks below −6 dBFS) — `{"boombap":-7.1,"jazzhop":-7.8,"house":-8.2,"garage":-8.1,"melodic":-8.8,"dark":-9.1}`
- ✅ Melody audible: within 7 dB of the bass in every style — `{"boombap":-3.3,"jazzhop":-0.9,"house":-2.7,"garage":-3.2,"melodic":-2.9,"dark":-4.8}`

**Rhythm scoring**

- ✅ On-time taps judged on the audio clock (95th percentile error under 35 ms) — `{"notes":157,"p95ms":13,"maxMs":18}`
- ✅ Full Main Stage / Headliner set: no misses, 3 stars — `{"acc":1,"stars":3,"counts":{"perfect":157,"great":0,"good":0,"miss":0,"off":0}}`
- ✅ Score uses v1 formula (combo multiplier up to x4) — `87450`
- ✅ Result saved to v1 progress key
- ✅ Combined grade saved to v1 key
- ✅ Results screen shows grade — `B`
- ✅ Rookie accepts a 150 ms late hit (window 190 ms) — `{"easy+150":"good","normal+80":"great","expert+150":"off"}`
- ✅ Club grades an 80 ms late hit as GREAT — `{"easy+150":"good","normal+80":"great","expert+150":"off"}`
- ✅ Headliner rejects a 150 ms late hit (window 85 ms) — `{"easy+150":"good","normal+80":"great","expert+150":"off"}`

**Equipment challenges**

- ✅ House Party cue + three-position blend = 300/300 — `{"venue2":300,"venue3":300,"venue4":300,"idleMoves":0}`
- ✅ Underground Club bass swap with one-beat hold = 300/300 — `{"venue2":300,"venue3":300,"venue4":300,"idleMoves":0}`
- ✅ Main Stage filter sweep with hold = 300/300 — `{"venue2":300,"venue3":300,"venue4":300,"idleMoves":0}`
- ✅ Moving controls outside a set earns nothing — `{"venue2":300,"venue3":300,"venue4":300,"idleMoves":0}`
- ✅ Bedroom DJ equipment points require real note hits — `0`

**Audio scheduling**

- ✅ After pause/resume the music stays on the note grid (0 ms error) — `{"gridErrMaxMs":0,"originOk":true,"locked":true,"burstSteps":0,"past":0,"minGapMs":163,"unitMs":163}`
- ✅ Backing change during a set waits for the next set (notes stay matched to the music) — `{"gridErrMaxMs":0,"originOk":true,"locked":true,"burstSteps":0,"past":0,"minGapMs":163,"unitMs":163}`
- ✅ Changing style while jamming causes no burst of late notes — `{"gridErrMaxMs":0,"originOk":true,"locked":true,"burstSteps":0,"past":0,"minGapMs":163,"unitMs":163}`

**Interruptions**

- ✅ System audio interruption pauses the set and asks for a tap — `{"state":"paused","reason":"audio","overlay":true}`
- ✅ Tap to resume restores audio and the set — `{"ctx":"running","game":"running"}`
- ✅ Leaving the app pauses the set and stops audio — `{"state":"paused","reason":"background","music":false}`

**Themes**

- ✅ Theme change mid-set keeps audio and score — `{"state":"running","music":true,"ctx":"running","cls":"theme-aero","score":150,"hits":1}`
- ✅ Theme saved under v1 key — `grunge`

**Gain staging**

- ✅ Master never clips with music + 4 pads + sampler spam (peak < 0 dBFS) — `{"venue1":{"masterPeakDb":-0.6,"musicRmsDb":-20.5},"venue3":{"masterPeakDb":-0.6,"musicRmsDb":-20},"venue4":{"masterP…`
- ✅ Backing loudness consistent across venues (within 4 dB) — `[-20.5,-20,-19.5]`

**Beat pad**

- ✅ Pads play the kit’s WAV samples (not synth fallback) — `2`
- ✅ Sequencer steps land on the grid with swing (max error under 0.5 ms) — `{"hits":8,"maxErrMs":0}`
- ✅ One bar at 100 BPM = 2400 ms between kicks — `2400`
- ✅ Swing 66% delays the off-16th by the right amount — `{"got":48,"expect":48}`
- ✅ Muted pad is silent in the sequence — `0`
- ✅ Live recording snaps early hits to steps 4 and 12 — `[4,12]`
- ✅ Recorded hits are not double-triggered, then loop next bar — `{"bar2":2,"bar3":2}`
- ✅ Undo restores the pattern — `0`
- ✅ Note repeat 1/16 retriggers every 150 ms at 100 BPM — `{"hits":6,"gapMs":150}`
- ✅ Pattern change waits for the next bar — `True`
- ✅ Backing track locks to the beat pad clock and stops with it — `{"playing":true,"mode":"jam","sameOrigin":true,"sameBpm":true}`
- ✅ Bounce renders 4 bars to a valid 16-bit WAV — `{"seconds":11.2,"expect":11.2,"peak":0.663,"wavBytes":1975724,"expectBytes":1975724}`
- ✅ Export writes pattern JSON (v2, readable by import) — `{"bank":"dusty","bars":1,"events":14}`
- ✅ Imports a v1 sampler pattern and switches to its bank — `{"n":2,"kit":"dark","status":"Dark Pulse loaded."}`
- ✅ Rejects an invalid pattern and keeps the current one — `{"n":2,"status":"Invalid pattern."}`
- ✅ All 6 kits load (3 drum kits + 3 v1 chop banks) — `{"dusty":true,"club":true,"midnight":true,"soul":true,"garage":true,"dark":true}`

**Timing calibration**

- ✅ Tap test measures the delay of the taps it receives (within 3 ms) and sets the offset — `{"offset":116,"sentMs":116,"msg":"You tapped 116 ms after the clicks on average. Offset set to +116 ms."}`

**Equipment briefing**

- ✅ First visit to Underground Club opens the LOW EQ briefing — `{"open":true,"name":"LOW EQ / BASS SWAP","mistakes":3}`
- ✅ “Hear it” plays a before/after demo — `{"playing":true,"mode":"demo"}`
- ✅ Closing the briefing stops the demo and restores the EQ — `{"playing":false,"eqDb":0}`
- ✅ No console errors in the main session

**Saved progress**

- ✅ v1 stars and best score appear in Career — `{"stars":"3/12","best":"4,200","cls":"theme-aero"}`
- ✅ v1 theme choice restored before first paint — `theme-aero`

**Mobile layout**

- ✅ iPhone 14 landscape: no scrolling, every Main Stage control visible — `{"scroll":false,"allVisible":true,"minPad":70,"highwayH":250}`
- ✅ iPhone 14 landscape: pads at least 44 pt — `70`
- ✅ iPhone 14 landscape: beat pad shows all 16 pads + PLAY without page scroll, pads ≥ 44 pt — `{"scroll":false,"minPad":76,"allOn":true,"play":true}`
- ✅ iPhone 14 landscape: results sheet fits on screen
- ✅ iPhone 14 landscape: no console errors
- ✅ iPhone SE landscape: no scrolling, every Main Stage control visible — `{"scroll":false,"allVisible":true,"minPad":59,"highwayH":197}`
- ✅ iPhone SE landscape: pads at least 44 pt — `59`
- ✅ iPhone SE landscape: beat pad shows all 16 pads + PLAY without page scroll, pads ≥ 44 pt — `{"scroll":false,"minPad":60,"allOn":true,"play":true}`
- ✅ iPhone SE landscape: results sheet fits on screen
- ✅ iPhone SE landscape: no console errors
- ✅ iPhone 14 portrait (Safari bars): no scrolling, every Main Stage control visible — `{"scroll":false,"allVisible":true,"minPad":66,"highwayH":179}`
- ✅ iPhone 14 portrait (Safari bars): pads at least 44 pt — `66`
- ✅ iPhone 14 portrait (Safari bars): beat pad shows all 16 pads + PLAY without page scroll, pads ≥ 44 pt — `{"scroll":false,"minPad":60,"allOn":true,"play":true}`
- ✅ iPhone 14 portrait (Safari bars): results sheet fits on screen
- ✅ iPhone 14 portrait (Safari bars): no console errors
- ✅ iPad landscape: no scrolling, every Main Stage control visible — `{"scroll":false,"allVisible":true,"minPad":104,"highwayH":620}`
- ✅ iPad landscape: pads at least 44 pt — `104`
- ✅ iPad landscape: beat pad shows all 16 pads + PLAY without page scroll, pads ≥ 44 pt — `{"scroll":false,"minPad":167,"allOn":true,"play":true}`
- ✅ iPad landscape: results sheet fits on screen
- ✅ iPad landscape: no console errors

**PWA**

- ✅ Service worker installs
- ✅ App reloads offline from the versioned cache

## 3. Audio measurements

**Backing styles** (8-bar render, pre-limiter, dBFS):

| Style (venue) | RMS | Peak | Melody vs bass |
|---|---|---|---|
| Dusty boom bap (Bedroom DJ, 88) | −19.8 | −7.1 | −3.3 dB |
| Lo-fi jazz hop (House Party, 104) | −20.7 | −7.8 | −0.9 dB |
| Deep house (Underground Club, 128) | −19.6 | −8.2 | −2.7 dB |
| UK garage (backing menu, 130) | −20.1 | −8.1 | −3.2 dB |
| Melodic electronic (backing menu, 122) | −19.9 | −8.8 | −2.9 dB |
| Dark bass (Main Stage, 140) | −19.4 | −9.1 | −4.8 dB |

**Master output** with music plus 4 lane pads plus 2 beat pads hammered every 45 ms: peak −0.6 to −0.7 dBFS, no clipping.

**Listening previews** (rendered by the app's own engine, 0 clipped samples): `ORBIT-v2.1-music-preview.mp3` (all six songs, 1:50) and `ORBIT-v2.1-beatpad-preview.mp3` (Dusty, Club and Midnight kits, each with backing, 0:31).

These numbers show balance, headroom and timing. They don't show whether the music is good; that needs your ears, so please listen to the previews.

## 4. Physical-device checklist (owner, iPhone)

- [ ] Sound plays with the silent switch ON
- [ ] First tap on "Play your first groove" produces sound
- [ ] Each venue's song sounds musical; tell me which ones you like or don't
- [ ] Notes feel like the song's drums: kick on the kick, snare on the snare
- [ ] Headliner: missed notes leave a gap in the beat (intended)
- [ ] Beats tab: all 16 pads respond to four fingers at once; tapping higher on a pad plays louder
- [ ] PLAY, REC and tapping pads: hits loop on the next bar in time
- [ ] Note repeat: holding a pad rolls in time
- [ ] Bounce WAV opens the share sheet → Save to Files → the file plays in Files
- [ ] Export pattern → Import it back
- [ ] Swipe home mid-set or mid-beat, return → paused/stopped cleanly, no stuck audio
- [ ] Landscape Home Screen app: no page scrolling in Play or Beats
- [ ] Airplane Mode after one full visit: app opens and music plays (sounds come from the offline cache)
- [ ] First load time on cellular (5.5 MB of sounds) feels acceptable

## 5. Re-running the tests
```
python3 tools/build.py
cd dist/site && python3 -m http.server 8710 &
PW=<path to playwright> node tests/qa.js http://127.0.0.1:8710
node tests/music-levels.js http://127.0.0.1:8710      # per-style levels
node tools/render_previews.js http://127.0.0.1:8710 previews   # listening previews (WAV)
python3 tools/make_sounds.py                        # regenerate the sound library
```
