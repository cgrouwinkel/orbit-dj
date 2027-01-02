# ORBIT DJ — Changelog

## v5.1.8 — 2027-01-02 (the room has opinions about your mix)

- **The crowd shouts during Mix gigs**, in a speech bubble on the waveforms. Four bars in time with one bassline at a time gets a cheer ("TUNE!"). About 2.5 seconds of two beats fighting gets a heckle ("is that two songs?"), at most one every 8 seconds or so. When Deck A is gone the room gives its verdict, just before the result card opens. A so-so blend gets silence.
- Each gig has the crowd of its venue on the career map: BACK ROOM is House Party, WARM-UP SLOT and PEAK TIME are the Club, CLOSING SET and AFTER HOURS are the Main Stage. The cheers are the ones from the live sets; the trainwreck lines are new.
- The bubble covers only the part of the waveforms that has already played, never the playhead, the drift readout or a button, and taps go through it.
- Scores and grades are worked out exactly as before. Club Night keeps its own crowd meter and does not shout yet.

## v5.1.7 — 2027-01-01 (a goal before each set)

- **The Play screen remembers what went wrong last time and gives you a number to beat**, in a box under START SET's line: "Last time: 9 SNARE misses. Aim for 5 or fewer." It comes from the same one thing to fix as the results card, and it belongs to that venue or Quick Play song at that level, so Club never nags about Rookie.
- The count-in says the goal too, in place of "Count it in…", because RETRY skips the idle screen.
- Reach it and the results card opens its tip with **GOAL MET**. Then the next goal takes over. A clean set clears it.
- The goal is half the misses, half the extra taps, half the holds finished, under 45 ms off the beat, 100 more EQUIPMENT points, the next ten on your streak, or the crowd staying for longer if it walked out.
- A set nobody touched leaves the goal alone. Echo battles have none: beating the rival is the goal. Resetting career progress clears all goals.

## v5.1.6 — 2026-12-31 (Mix gigs say the one thing to fix)

- **The Mix gig result card has a box, ONE THING TO FIX, with what that mistake cost** ("COST YOU 27 POINTS"). Before, it listed up to two general tips in a fixed order, so a small slip could be named ahead of the one that sank the mix.
- It is worked out from what the gig already scores. The costs and the score add up to 100, and the dearest one goes in the box, with your own numbers: how many beats off the phrase Deck B came in, how long the two basslines ran together, whether B was ahead or behind and which way to nudge. Where SYNC is allowed, it says to press it.
- The runner-up is one line under it ("After that: …"). Nothing worth 3 points or more: THE VERDICT, and the next gig.
- Held sideways, the five bars sit in two rows and the runner-up beside the buttons, so RETRY stays on screen at 737 x 267.
- Scores and grades are worked out exactly as before. Club Night's card keeps its own two lines.

## v5.1.5 — 2026-12-30 (her own voice, and a QC pass over 5.1.2)

**New song: Back On Top 132 - My Voice.** Her live-coded song from another chat, with the chops sung by her. It is the mix she picked on Dec 30, untouched (52 bars, 1:36), in Quick Play under LIVE-CODED SONGS, on the decks and in Club Night, with its real drums under the pads. ORBIT has 34 songs now. It is not in the Live code deck: her voice notes would have to be public files there.

Owner: "Go thru and QC qa orbits latest update version 5.1.2". All 33 songs were started by tapping them in Quick Play and measured without touching a pad, every screen was opened by tapping at iPhone and iPad sizes in both themes, and a flawless set was played to the end. What that found, now fixed:

- **A flawless Quick Play set got a B.** 300 of the 1000 points were for mixer tasks that Quick Play does not ask for, while the card said "Nothing to fix". Quick Play is graded on timing now; mixer points can only add. The career is unchanged.
- **iPad upright:** the beat pad and the decks left the bottom third of the screen empty, and on the 12.9-inch iPad both decks were squeezed into two thirds of the width. They fill the screen now.
- **iPhone upright:** a tempo over 99 was cut off on the beat pad ("13"), its bar counter read "1.4…", and deck titles stopped after six letters ("BACK O…"). START SET and RETRY have air around them sideways in Safari.
- **Stoop Cypher opened almost silent** (19 dB under itself, for its first few seconds), which on an iPad speaker sounds like a song that does not play. Its first three bars are 8 dB louder in the game. Every other song opens within 13 dB of itself. The decks and the file are unchanged.
- **A song download that hung** was waited on again by the next START SET. It is asked for again.
- Career page: "All music is original and synthesized" had been untrue since v4.7.

## v5.1.4 — 2026-12-30 (no more old figures before the venue picture)

Owner: "In the tutorial there is a glitch where it shows the old stick figure graphics right before it shows the Guitar Hero styled ones when you load into the venue."

- A venue picture was only asked for when its room was first drawn. Until it arrived, the scene from before the pictures stood in: the drawn crowd on the couch, cartoon hills and fish (Cyber Aero), the drawn DJ (Grunge Arcade). It was not only the tutorial: every venue did it the first time.
- **The four pictures of your theme now load as soon as the app is open**, and again when you switch theme.
- **While a picture is still on its way the room is empty**: wall, lights and bubbles, no figures. The old scene is left only for a picture that cannot be had at all (offline before it was ever loaded, or the single-file build). A picture that fails is asked for once more first, and again when the phone is back online.
- `tests/qa-v4.js`: four new checks, both themes, with the pictures held back and with them missing. They fail on v5.1.3.

## v5.1.3 — 2026-12-30 (sideways: the crowd and the scoreboard stop talking over each other)

The nightly small change, queue item 2.

- **The crowd's shout and the streak callout each have their own line** when the venue strip is low (a phone held sideways, or upright inside another app's browser). The shout sits at the top, the callout under it. In Grunge Arcade the streak was printed straight over the speech bubble.
- On the shortest sideways screen (267 px, Safari with its tabs showing) there is no venue strip, and callouts landed up in the top bar, outside the stage. They now appear under the PERFECT / GREAT line.
- **The results card fits on one screen sideways**, NEXT VENUE included, with the longest tip and its tap test button. Before, the button started 14 px below the bottom of the screen at 737 x 287. The Mix gig card uses the same layout. Upright below 690 px high the big grade is smaller for the same reason; at 395 x 702 nothing changed.
- `tests/qa-fit.js`: two new checks in each of its six phone sizes.
- `tests/qa.js`: the sequencer timing check waits until the page is quiet. It failed on v5.1.2 as well when it ran straight after the song renders (see the QA report).

## v5.1.2 — 2026-12-29 (songs that did not sound)

Owner, on her iPad: "Gameplay is glitchy, sound does not play for most of the songs".

- **Not tapping no longer takes the drums away.** Since v5.0 every note was cut out of the song until it was tapped. Most songs open on drums, so listening, or missing, cost 10 to 13 dB, and an iPad's speaker hardly plays the bass that was left. Now a song plays whole until you hit a note; then the drums are yours; two misses in a row and the song takes them back. One miss still leaves a gap (Rookie keeps more of it: 0.35).
- **Picking another song while one is loading** crashed the start and played nothing. A start is called off by a new song, STOP, or leaving the screen.
- **The filter and low end are reset for every set.** One left closed made every later song dull, or silent on a small speaker.
- START SET says LOADING… while the song downloads, and the download starts when a song is picked. After 60 s it says the song could not load.
- FX notes darken the song for 0.7 s at most.
- `tests/qa-keys.js`: listening equals the original in all 33 songs, songs picked quickly, controls reset. Reproduced in Chrome and in WebKit's sound engine (which cannot decode files on the test machine, so it was given decoded sound). Not tried on a real iPad.

## v5.1.1 — 2026-12-29 (pop-up messages covered half the screen)

Owner, on her iPad: "these pop-up screens appeared at the wrong place".

- v5.1.0 gave the walkthrough layer the class `show`, which is also the state class of the message pop-up (`.toast.show`). Every message stretched to the full height of the screen, half off the left edge, in every size and theme. The layer's class is `showme` now.
- `tests/qa-fit.js` checks a real message in every size: small, inside the screen, near the bottom.

## v5.1.0 — 2026-12-29 (Show me how)

Owner: "Builds the show me how walks thrus and promo". From her handoff: "Add 'Show me how' walkthroughs for Orbit's features and for the live-coding lessons".

- **SHOW ME in every lesson** (15 mixing, 7 beat pad, 12 live code): a finger does the move on the real controls with the real sound, then everything goes back to where it was and it says YOUR TURN. A demo never ticks a step. In Live code the answer is typed out letter by letter and played.
- **Six walkthroughs of whole screens** (Play a song, Mix two songs, Your career, Make a beat, Build a song, Live code): one tap per step, STOP ends it at once. On the Learn page, and behind the **?** next to the screen names.
- Nothing is saved: your pattern, code, decks, difficulty and scores come back exactly.
- Main Stage in Cyber Aero: the floor beside the lanes was flat grey on an upright phone. It is the picture's water blue now.
- Fixed: leaving a mixing lesson or gig while its songs were loading still reset the decks and could start a song by itself once they arrived.
- js/show.js holds the player and every demo (`DECK`, `BEAT`, `TOURS`). A new lesson step needs a demo there; `tests/qa-show.js` fails if one is missing, if its move does not satisfy the lesson's own check, or if it leaves a trace.

## v5.0.2 — 2026-12-29 (every live control on one iPhone screen)

Owner, with screenshots from her iPhone held both ways: "some of the features aren't fully shown on the screen and you have to scroll to find them and that's really hard to do as you're live mixing".

- **Live code sideways:** the terminal was missing behind an open lesson, and the tabs and last tracks were cut off. Now: controls on the left, the lesson, sound list or cheat sheet in the middle, the terminal always on the right.
- **Beat pad sideways:** all 16 steps, patterns A to D and UNDO / COPY / CLEAR are on screen (they were below the fold). PAD and MODES fit both ways.
- **Mix:** the performance pads were slivers a few pixels tall; they are full buttons now, both ways up.
- **Play:** CUE, PLAY, crossfader, LOW EQ and FILTER all fit during a set. The "hold it upright" tip that landed on the pads is gone.
- **Live code lessons:** the task comes first, and the terminal no longer slides under the track buttons. All of a song's tracks show, seven included.
- New suite `tests/qa-fit.js` (40 checks): six iPhone sizes, both themes; nothing cut off, too small to hit, or covered.

## v5.0.1 — 2026-12-29 (two breaks named where they happen)

From the daily queue: the Mix tab named the breakdown in the wrong place in two songs.

- **Bucharest Nights:** the kick and bass leave on bar 29. BREAK now starts there (it said 33) and runs to the mix-out on bar 41.
- **Smoke and Sax:** bars 41 to 44 are still at full power, so BREAK starts on bar 45 (it said 41), where the sax is left alone.
- You see it on the Mix waveform (and, on a wide screen, in the deck's position readout). **Quick Play is unchanged**: since v5 its notes come from the song's real drums. Audio is unchanged.

## v5.0.0 — 2026-12-29 (one ORBIT, live)

The owner on the second preview: "This is the best version of the app so far", then "Yeah I love it build it". Released to `main` as it stood in the preview. What the second round changed:

Owner, after trying the preview on her iPhone: Live code opened frozen with no terminal; the game should offer every song from both sites; the hi-hat is "a horrible sound"; and "I want the snare in the sound being played in the game to match and be played at the same time as the user tapping it".

- **Taps play the song's own drums** (js/keys.js). Every finished song now ships its drums on a separate track and a map of its real hits. Each note is a real kick, snare or hat, placed where you hear it. While a note is on the road that one hit is taken out of the song; tap it and you play it back in, miss it and it is missing. Rookie keeps a faint trace of missed hits (GUIDE DRUMS: AUTO); ALWAYS keeps half, OFF none.
- **Notes sit on the drums, not on the grid.** The songs' drums land up to 20 ms before the beat grid used until now (Old Photos), so notes were that late. Now they match to about a millisecond.
- **Where a song has no drums, FX notes play the song itself:** it goes dark and the pad opens it up; long notes keep it open while held. The riser sample is gone from finished songs, and so is the buzzer on a miss.
- **Bluetooth:** past 55 ms of speaker delay a tap cannot sound on the beat, so there the song plays its own hits and a miss silences the next ones.
- **Hi-hat:** in finished songs it is the song's own hat. In the practice beats and career songs the HAT pad used the kit's open hat at full level (a quarter second, 75% of it above 9 kHz); it is now the closed hat, short, softer and rounded off.
- **The tutorial lists all 33 songs** (17 produced, 9 live-coded, 7 practice beats), previews the real song from its drop, and runs its drills over that song, with no metronome.
- **Live code on a phone:** the deck is ready as soon as its page is, not when all its sounds are; it loads ahead when you open Create or Learn; its page is never fully hidden (iPhones freeze hidden pages); and the lesson card sits above the terminal instead of on top of it.
- **Memory:** ORBIT kept every song it had decoded (about 45 MB each). It now keeps the last three.
- **For new songs:** `tools/song-drums/separate.py`, then `hits.py`, then `node tests/qa-keys.js`. A song without them still plays, the old way.
- Size: 46 MB of drum tracks in tracks/drums, loaded one at a time when a song is played.

### First round, 2026-12-27 (one ORBIT)

Owner: make ORBIT the one platform for DJing, production and live-coding music, with every lesson in the same place. Merge the Live code deck in. Built on its own branch; `main` and the live site are unchanged until she approves it.

- **Three modes in the bar: DJ, Create, Learn** (plus Setup). DJ holds Play, Mix and Career. Create holds the beat pad, the song builder and **Live code**. A second row shows the screens of the mode you are in, and each mode reopens on the screen you last used. During a set the score takes that row's place, so the stage does not move.
- **Live code is the whole Live code deck** (build 20261227-032311): every song and set, previews, Voice to code, Guitar to code, Sing it yourself. It lives in `code/` and loads the first time it is opened. It keeps its own sound engine; ORBIT's rests while it is open, and the deck stops when you leave.
- **The deck follows ORBIT's theme.** Cyber Aero is its own look; Grunge Arcade is new (`code/orbit-skin.css`).
- **Learn** lists every lesson: 15 mixing, 7 beat pad, 13 live code, then gigs, challenges and the guides. It counts what is done and offers the next one. Career's two lesson cards became one link to it. The logo opens Learn.
- The app tour now describes the new layout (Play, Mix, Make beats, Live code, Learn).
- On an upright phone the pads shrink a little during a beat pad lesson, so the steps it asks for are on screen.
- **Updating the deck part:** copy the live deck's files to a folder and run `python3 tools/sync_deck.py FOLDER`. It applies the few changes the deck needs here and stops if the deck changed in one of those places.
- **License:** the deck runs on Strudel, AGPL-3.0-or-later (`code/LICENSE.txt`). ORBIT itself still has no license file. Settle this before selling it.
- Tests changed: the old suites open screens through the modes, and the tour check names the new cards. New suite: `tests/qa-one.js`.
- Not in yet: "Show me how" walkthroughs.

## v4.19.1 — 2026-12-28 (Back On Top's snare is on the clap)

From the daily queue: Quick Play asked for one snare a bar on beat 3, but the song claps on beats 2 and 4.

- **Back On Top's snare notes are on beats 2 and 4** at all three levels, where you hear the claps. On ROOKIE the second half of each drop is now kick, snare, hat, snare, with a snare fill at the end.
- **Only the notes changed.** The song keeps its 808 tap sounds, the Main Stage room, and its BASS tag in Club Night, which a change of style would have taken away. Audio is unchanged.
- How: a song can carry `"backbeat": true` in `tools/ai-songs/<id>.json`, which overrules the half-time charting of its style (js/imports.js).

## v4.19.0 — 2026-12-27 (every song on the Live code deck is now in ORBIT)

Owner: include all songs on her Live code deck site that are not in ORBIT. The site lists 33; ORBIT had 29 of them.

- **Four new songs**, in Quick Play under LIVE-CODED, on both Mix decks and in Club Night. Library: 33 tracks (17 produced, 9 live-coded, 7 practice beats).
  - **Back On Top 132** (132 BPM, C minor): her song without the rap, slower, with the Last Bus Home singer chopped into a new melody.
  - **Him and Her 1.25x** (161 BPM): the skippy one. In the second drop the two voices swap every half bar.
  - **Him and Her 1.5x** (194 BPM on the deck): it sways at half speed, so ORBIT counts it at **97**. That keeps ROOKIE playable and lets it mix with the 88 to 100 BPM songs.
  - **Him and Her all three speeds** (129 BPM): 1x, 1.25x and 1.5x at once from the start. The Him and Her already here only does that in its second drop.
- **Full tracks, not loops:** the deck's own notes, sounds and code, arranged with a mix-in, build, drop, breakdown, second drop and mix-out, 108 to 120 seconds. Each drop is at least 6 dB louder than the bar before it.
- **Deck titles you can tell apart:** a phone's deck shows about six letters, so all of these read "HIM AN…". A track can now carry a `short` title for the decks (js/mixui.js).
- tools/deck-songs: `render.js` converts the deck's compressed song stems, and a song can run at double count (`cycles`). No paid generation.

## v4.18.1 — 2026-12-27 (ROOKIE drops change halfway)

From the daily queue: on ROOKIE a drop was the same bar eight times.

- **The second half of a drop has its own shape on ROOKIE.** Kick, snare, **hat**, snare for three bars, then a snare fill (kick, snare, snare, snare) to close it. In half-time songs, such as Main Stage: kick, hat, snare, **kick**, then a fill. In Bedroom DJ and House Party's old song it starts where the lead melody comes in.
- **Still one tap a beat.** Nothing falls between the beats; in Bedroom DJ the off-beat kick makes way for the hat in those bars.
- The guide drums play the new notes too, so ROOKIE still only asks for hits you can hear (js/music.js, `LIFT`, `liftAt`).
- Quick Play's finished songs get the same shape in drops of 8 bars or more (js/imports.js). House Party's own drop is 4 bars, so it is unchanged. CLUB and HEADLINER are unchanged.

## v4.18.0 — 2026-12-27 (Him and Her)

Owner: add her new song to ORBIT and to the Live code deck.

- **New song: Him and Her (129 BPM, G# minor).** Her own live-coded song: a bouncy synth, a deep voice and a high voice that take turns. In Quick Play under LIVE-CODED, on both Mix decks and in Club Night. Library: 29 tracks (17 produced, 5 live-coded, 7 practice beats).
- **One steady tempo here.** The version in her video changes speed (129, 161, 194 BPM), which a deck cannot beatmatch. In ORBIT it stays at 129 and the three speeds live inside the synth: the riff at 1x in the first drop, at 1x, 1.25x and 1.5x together in the second.
- Same parts, sounds and notes as the deck's code, arranged with a mix-in, build, drop, breakdown, second drop and mix-out in 64 bars (`tools/deck-songs/songs.js`). No paid generation.

## v4.17.0 — 2026-12-26 (the four Live code deck songs ORBIT did not have)

Owner: add any songs her live coding app (Live code deck) has that ORBIT does not. The deck has 28; ORBIT had 24 of them.

- **Four new songs: First Light (140 BPM trance), Cloud Hopper (150, hard trance), Paper Hearts (165, breakbeat) and Slow Haze (96, chill).** In Quick Play under LIVE-CODED, on both Mix decks and in Club Night. Library: 28 tracks (17 produced, 4 live-coded, 7 practice beats).
- **Full tracks, not loops.** In the deck each is a short loop you build up by hand. Here the same parts (same notes, sounds and tempo) are arranged with a mix-in, build, drop, breakdown, second drop and mix-out, 103 to 121 seconds. Builds take the bass away and end on a snare roll; each drop comes back about 6 dB louder than the bar before it.
- Compared with the deck: chords, lead and voice sit a little louder against the bass, and the top end is lifted toward the other songs. Cloud Hopper gained the deck's own clap on 2 and 4, so there is a backbeat to tap to.
- The Play screen names a finished song's own style ("Breakbeat · 165 BPM") instead of the nearest built-in one. Club Night reads a track's own energy when it has one.
- Made with `tools/deck-songs` (arrangements in `songs.js`, `render.js`, `master.py`). The Strudel engine is not copied into this repo. No paid generation.

## v4.16.2 — 2026-12-26 (two more songs drop when they drop)

- **Quick Play's crash lands on the real drop in Hands Up High (bar 29, was 33) and Old Photos (bar 33, was 9).** In both, that is where the bass comes back. The snare roll runs up to it.
- **Old Photos has its breakdown.** Bars 25 to 28 are charted as one (hats and a long FX hold), then a build into the drop. The old crash on bar 9, and another on bar 17, sat where nothing in the song changes, so they are gone.
- **The Mix tab's waveform names every section.** A section that starts between two 8-bar phrase lines had no name, so Hands Up High's drop would have been blank. Those names are white; phrase lines keep their color (js/mixui.js).
- Mix-outs did not move. Audio is unchanged.

## v4.16.1 — 2026-12-25 (two songs drop when they drop)

- **Quick Play's crash lands on the real drop in Sunday Crates (bar 9, was 17) and Last Bus Home (bar 17, was 25).** THE DROP! and the crowd's shout come with it. The snare roll now runs right up to it.
- **No more fake breakdowns.** Both songs had "breaks" that are as loud as the drop, so the chart went quiet while the music did not (one in Sunday Crates, two in Last Bus Home). Those bars get the normal beat now.
- The Mix tab's waveform names and the deck's section readout follow the same labels, on 4- and 8-bar lines. Mix-outs did not move.
- Labels only: `tools/ai-songs/*.json`, then `python3 tools/build_songs_ai.py`. Audio and app code are unchanged. Measured from the level and the bass of every bar; measurements for the other songs are in docs/DAILY.md.

## v4.16.0 — 2026-12-25 (House Party plays a produced song)

The owner said yes to trying one produced song as a venue song, in House Party first, to compare with the other venues.

- **House Party now plays Sunday Crates** (soul, 90 BPM, 24 bars, 64 s) in place of Basement Bounce. SONG → Soul still plays the old one, and it also fills in if the new song cannot load. The download starts when the venue is picked (2.4 MB, first time only).
- **Mixer moves work on a finished song.** They were switched off, and the BASS side of the crossfader was silent, because finished audio has no separate layers. It is now split at 600 Hz: highs on the MELODY side, lows on the BASS side, unchanged in the center (js/music.js, `M.start`). Quick Play and imported songs get the same crossfader.
- **The set follows the song's own shape.** Its form is set by hand in `G.VENUES` from the level of every beat: the song stops for two beats in bar 8 and comes back 7 dB louder on bar 9. The snare roll carries the stop and the FX crash lands with the song. Two crossfader cuts, three scratch runs, one FX hold.
- To give another venue a song: add `track: { id, form: [[section, bars], ...] }` to it in `G.VENUES` (js/game.js). `verse` rows of 4 bars or more get the crossfader cut and scratches; `build` gets the hold and the roll; `drop` gets the crash. LOW EQ and FILTER moves are not tried on a finished song yet (venues 3 and 4).
- **Found, not fixed:** the stored section labels put Sunday Crates' drop at bar 17, eight bars after the real one, so its Quick Play crash comes late. The other songs' labels were made the same way. In the queue.

## v4.15.2 — 2026-12-24 (career drops you can play)

Owner: career mode "could be refined to be more interesting and fun".

- **You play the drop.** Every career song hits a crash on its drop, but on ROOKIE and CLUB the note was hidden behind the kick, so a drop opened exactly like a verse. It is now an FX note on beat 1 in place of the kick (with the kick on HEADLINER). Songs from the builder with their own beats keep those.
- **Landing it sets the room off:** THE DROP! on screen, a flash and a shout from that venue's crowd. Quick Play's crash gets the same.
- **No more empty bar.** The bar after a build's long FX hold, and one bar in each breakdown, had nothing to tap. They now keep time on the hat lane: two taps on ROOKIE and CLUB, four on HEADLINER.
- **CLUB gets the pickup snare** at the end of a phrase in the first two venues. The song already played it.
- On ROOKIE at the Underground Club and the Main Stage the drop is still the mixer move (BASS BACK!, OPEN IT!) with no note under it, so your hands stay free.
- Notes per second barely move: ROOKIE 1.3 to 2.0, CLUB 2.5 to 3.7, HEADLINER 4.6 to 5.4.

## v4.15.1 — 2026-12-24 (results say what to fix; every venue has its own crowd)

First of the small daily improvements the owner asked for (`docs/DAILY.md`).

- **ONE THING TO FIX on the results card** (`G.tipFor` in js/game.js): one line picked from the set just played. In order: taps that run steadily late or early (median 45 ms or more), no taps near a note, more extra taps than misses, the lane that cost the most, dropped holds, mixer points left behind, or nothing to fix. A steady offset comes first because it makes every other number look bad. When that is the problem, a **Tap test** button sits next to it. Taps just outside the timing window count too, since a Bluetooth delay can push every tap out of the window on CLUB and HEADLINER.
- **Each venue's crowd has its own lines** (`QUIPS` in js/scene.js). The party, the club and the main stage used to share one set. The first venue's "wait he's actually DJing" is now "wait, you can DJ?", since the DJ in Cyber Aero is a woman.
- **Crowd shouts stay clear of the HYPE dial** over the venue pictures, and in Grunge Arcade they sit above the streak callout on an upright phone instead of behind it.

## v4.15.0 — 2026-12-10 (Quick Play charts follow the song's shape)

Owner: Quick Play is better and more consistent with the music, career mode more so, but both could be more interesting and fun.

- **Quick Play charts for produced songs now use each song's sections** (mix-in, build, drop, verse, break, mix-out; measured when the song was added). Mix-in and mix-out are the plain groove. A build opens with a 4-beat FX hold and ends with a snare roll. A drop opens with an FX crash and has off-beat hats every other bar on CLUB. The last bar of each 8 is a snare-and-hat fill (CLUB and EXPERT). Breakdowns keep time on the hat lane with a long FX hold every fourth bar. ROOKIE gets the holds, the crash, a quarter-note roll, and hats on beats 2 and 4 in half-time drops so there is a tap on every beat.
- Notes per second across the 17 songs: ROOKIE 0.9 to 2.2, CLUB 1.5 to 2.9, EXPERT 2.1 to 5.2.
- Career mode charts are unchanged.

## v4.14.0 — 2026-12-10 (songs you can tap along to; longer lanes on a phone; Cold Slide removed)

Owner: the visuals are great, but gameplay got worse; it is almost impossible to tap along to the songs; she hates Cold Slide.

- **Produced songs in Quick Play get a new chart (`IM.groove` in js/imports.js).** The old chart placed a note on nearly every eighth-note with the lane chosen by whichever frequency band was loudest, about 3.4 notes a second with no repeating pattern. The new one follows the beat: snare on the backbeat (2 and 4, or 3 for half-time trap), kicks from the pattern that repeats across each 8-bar block, one pattern per block. ROOKIE is two to four notes a bar, all on the beat (about 1.2 to 2.3 a second). CLUB adds the syncopated kicks, off-beat hats in the glowing bars and an FX hit when a new block opens. EXPERT adds hats throughout and kick-plus-clap chords in house styles. A block with no drums keeps time on the hat lane. Imported audio still uses the old chart.
- **Phone upright: the lanes keep more than half the screen.** With many mixer controls unlocked the highway had shrunk to about 200 px (156 px of lanes). The stage now takes at least 56% of the screen height (max 420 px) and the lower mixer controls are reached by scrolling. The venue strip gives way before the lanes do (lanes at least 235 px when the canvas allows). The idle Play screen at later venues now shows the venue too.
- **PERFECT / MISS and callouts** sit over the far end of the lanes at a smaller size instead of across the middle of them.
- **Cold Slide removed** (song, file, credits). The After Hours gig uses the in-code trap track for its second deck. 17 produced songs.

## v4.13.1 — 2026-12-09 (each venue's highway matches its stage; Cyber Aero lane colours)

Owner: the kick, snare, hat and FX and the stage designs should match each theme on every stage.

- **Highway per venue (`SURF` in js/ui.js):** Cyber Aero is tinted glass over that venue's floor (sky blue in the bedroom, aqua at the pool, indigo in the dome, lagoon blue at the festival) with that venue's light on its edges. Grunge Arcade is that venue's wood (worn brown, red-stained, black-purple lacquer, dark gold) with its stage lights on the edges.
- **Cyber Aero lanes:** kick lime, snare pink, hat aqua, FX gold. Snare was blue and hard to tell from the hat on a blue highway; FX read as tan on the pads. Pads are solid gel in the lane colour with dark labels. These colours also apply wherever Aero uses lane colours (Mix deck B, Studio pads). Grunge keeps green / red / yellow / blue.
- Two chats built the Cyber Aero pictures at the same time; v4.13.0 from the other chat is the base and this adds to it.

## v4.13.0 — 2026-12-09 (Cyber Aero: generated venue artwork)

Owner asked for Cyber Aero backgrounds made the same way as the Grunge ones, in the Frutiger Aero / cybercore look of her reference pictures.

- Four pictures (`art/aero-venue-0..3.jpg`, 1280 x 720 originals the owner attached): an original glossy 3D DJ (silver-blue ponytail, white and sky-blue vest with clear panels, aqua headphones, frosted-glass decks) at a bedroom party, a rooftop pool party at golden hour, a club in a glass dome on the sea floor, and a festival main stage on a floating island in the sky. Venues 2 to 4 were made from the first picture as a reference so she stays the same. Generated with the owner's ElevenLabs account (gpt-image-2.5-sunburst; 190 credits from text, 433 with a reference). Prompts name no game, artist, brand or character, and ask for no logos or devices.
- They work like the Grunge pictures: the floor line meets the far end of the highway and the picture's floor (glossy floor, pool, club floor, shallow water) carries on beside the lanes in place of the drawn sky and sea. Light pulses on the beat and flashes on PERFECT, HYPE and the OHHHH moment; bubbles rise and the glass sheen stays; the room dims when the crowd meter is low; crowd shouts appear as a glossy bubble beside the DJ, clear of the HYPE button. No fish over a bedroom or club floor.
- The scene now takes about a third of the play area in Cyber Aero as well (was a fifth), and the callouts and judgements sit where Grunge has them, below the picture.
- The drawn Aero rooms with the couch and crowd are the fallback when a picture is missing (single-file build).
- The service worker precaches the four new pictures (about 0.9 MB).
- Not changed: on an upright phone the idle Play screen at venues 2 to 4 is too short for any scene (the mixer panel grows with the level), in both themes; the pictures show there once a set starts.

## v4.12.2 — 2026-12-09 (warehouse party picture at full size)

The warehouse party picture is now the 1280 x 720 original the owner attached (saved as JPEG). All four Grunge Arcade venue pictures are full size.

## v4.12.1 — 2026-12-09 (three venue pictures at full size)

Basement, club and arena pictures are now the 1280 x 720 originals. The warehouse party picture is still the 512 x 288 preview: its full-size file was not among the ones the owner sent.

## v4.12.0 — 2026-12-09 (a grungier DJ, larger in the frame)

Owner: make him grungier and much closer to the rock rhythm games she grew up with.

- Four new venue pictures: an original punk DJ (mohawk, studded vest, tattoos, wristbands) drawn large from the waist up in a low-polygon, hand-painted 2006 console style; filthier basement, rougher warehouse, a club stage with stacks and truss, an arena with fire columns. Same generator and cost (190 credits each). Prompts name no game, artist or character.
- On a short play area the picture now keeps his head in frame and lets the neck overlap the booth, and may sit slightly narrower than the canvas with faded edges.
- **Shipped at preview size (512 x 288) until the owner attaches the full-size files.**

## v4.11.1 — 2026-12-09 (venue artwork at full size)

The four venue pictures are now the 1280 x 720 originals the owner downloaded and attached (saved as JPEG), replacing the 512 x 288 previews.

## v4.11.0 — 2026-12-09 (Grunge Arcade: generated venue artwork)

Owner asked for generated art in the style of her rock-stage references instead of the drawn DJ.

- Four pictures (`art/venue-0..3.jpg`): basement, warehouse party, club, main stage, each with an original DJ behind his decks and clear floor for the highway. Generated with the owner's ElevenLabs account (gpt-image-2.5-sunburst, 190 credits each) from prompts that describe the style and name no game, artist or character.
- The picture is scaled so its floor line meets the far end of the neck; its floor carries on beside the neck. Lights pulse on the beat and flash on PERFECT and HYPE; the room dims when the crowd meter is low. The picture itself does not move.
- If a picture is missing or not yet loaded (and in the single-file build) the drawn DJ and stage from v4.10 are used.
- **Shipped at preview size (512 x 288), which is soft on a phone.** Full size is 1280 x 720; the owner needs to download and attach the originals.
- Use of the pictures follows the ElevenLabs terms for the owner's plan (see `sounds/CREDITS.md`).

## v4.10.0 — 2026-12-09 (Grunge Arcade: a DJ on stage, venues that get better)

Owner: no stick-figure characters in the rock-stage theme; a DJ in the style of her reference screenshots, gritty DJ-set backgrounds, and nicer venues as the career moves on.

- **The DJ:** an original character drawn in code (shaded, outlined, stocky; cap or beanie, headphones, stubble) behind two decks and a mixer. He nods and sways on the beat, scratches at the end of a phrase, throws an arm up on HYPE and the first streak, and slumps when the crowd meter is low. The couch of round-headed friends is gone from this theme; crowd shouts still appear as a bubble.
- **Four venues:** a brick basement with a bare bulb, spray paint, a plywood table and crates of records; a warehouse party with windows, bunting, string lights and a PA on stands; a club with a lighting truss, LED strips, stacks and an LED-edged booth; the main stage with an LED wall, hanging line arrays and flame jets on HYPE. His clothes and booth upgrade with the venue. Speaker stacks and beams beside the neck now start at the party and double at the club.
- The stage takes about a third of the play area in this theme (was a fifth); callouts moved below it.
- Cyber Aero is unchanged. This is flat illustration, not the painted 3D look of the references; getting closer needs drawn or generated artwork.

## v4.9.0 — 2026-12-09 (both themes restyled from the owner's reference pictures)

Owner sent seven Frutiger Aero / cybercore pictures for Cyber Aero and two rock-stage rhythm game screenshots for Grunge Arcade. Everything is drawn in code as original shapes: no logos, characters or artwork from the references.

- **Cyber Aero:** bright sky-to-water page with bubbles, clouds and a green glow; white glass frame on the highway; beside the lanes a sunny sky with clouds and glossy green hills above a waterline, and clear water below with light rays, rising bubbles, three small fish and a wireframe ringed planet; notes get a bubble highlight and an iridescent disc sheen; lime / sky / aqua / orange lanes; green gel START button; brighter gel pads.
- **Grunge Arcade:** dark wooden neck with metal frets, pearl ringed-planet inlays and stage light on its edges, a string down each lane and chrome rails; chunky ringed targets that light when hit; raised gems; green / red / yellow / blue lanes and matching coloured pads with chrome edges; multiplier on an amp-style plate and the crowd meter as a needle gauge; speaker stacks and teal / purple beams beside the neck; stage-light page background. HYPE colour is now electric cyan so it does not clash with the yellow lane.
- Tests as in the QA report. Looked at Play (idle and playing) and Mix in both themes at 395 x 702. Not tested on a real iPhone; frame rate on a phone not measured.

## v4.8.0 — 2026-12-09 (app tour on first open)

Owner: a first-time user "should be shown these prompt screens before being immediately brought to the launch page ... they need an explanation of the app's features and how to use prior to jumping in."

- **App tour** opens before anything else on a first open: five cards (Play, Mix, Studio, Career, gear guides and real controllers), each with what it is, how it works and where to find it. BACK / NEXT, "Skip the tour", close from the X at the top right. Nothing plays.
- A new player goes from the last card (or from skipping) to the tutorial welcome. Existing players see the tour once, then never again (`orbitV47Tour`). **Setup → App tour** reopens it.
- Tests: `qa.js` 114 / 114 (two new first-open checks), `qa-v4.js` 52 / 52, `qa-mix.js` 86 / 86, `qa-midi.js` 34 / 34, `phone-layout.js` 10 / 10, headless Chrome. Looked at upright and sideways phone sizes in both themes. Not tested on a real iPhone.

## v4.7.0 — 2026-12-09 (18 produced songs)

Owner on v4.6.1: "Bass isn't heavy enough, tempos and riffs are too generic, overall sound still way too flat and 8-bit sounding." Three rounds of tuning the in-code music had not got there, so she chose finished songs made with her ElevenLabs Music account from prompts written in this chat, approved each by ear, and asked for all of them in the app.

- **18 produced songs** in `tracks/` (about 2.3 MB each, 41 MB together), listed first in the Mix tab's track library and in Quick Play. Each shows its own subtitle (for example "UK garage · sung hook").
- **Mix lessons and gigs use them:** lessons run on Low Ceiling (124) and Wobble Tax (126); the gigs pair NY boom bap with soul boom bap at 90, UK garage with grime (132 to 140), and grime with UK trap at 140. The seven rendered tracks stay in the library after the new ones.
- **Quick Play:** a produced song plays its finished audio through a clean path (no sweep, saturation or EQ from the song engine) with a chart built from its own onsets, and keeps its own best score. The in-code songs sit under "PRACTICE BEATS · MADE IN CODE".
- **`tools/add_song.py`** levels a song to -13 dB RMS, measures tempo, beat 1, bars and 8-bar sections, and writes the MP3 and manifest entry; `tools/build_songs_ai.py` writes `js/songs-ai.js`. Beat position comes from the kick's body band (90-200 Hz): broadband onsets lock to off-beat hats and sub onsets to off-beat bass, both half a beat late.
- Not changed: the Play tab's venue songs still use the in-code music.
- Known limits: beat 1 for Cold Slide is the least certain (kicks split between the beat and a third of a beat later). Section labels are by loudness, not by ear. Lyrics are AI-written and were not reviewed line by line. The first load of the Mix tab downloads more audio than before.

## v4.6.1 — 2026-12-08 (warmth and thickness; less ring)

Owner on the v4.6.0 clip: "still is way too ringy and doesn't have the same warmth or thickness in quality or sound."

What the measurements showed: against v4.5, the new songs had a hole at about 1–6 kHz (up to 10 dB less in the soul song) while the very top was as loud or louder. The recorded bass and piano are far purer tones than the old synths; the stand-in instruments (vibraphone, glockenspiel, FM electric piano) are bell-like; and v4.6.0 made up brightness with treble shelves. Thin middle plus sizzle plus bells.

- **Thickness:** a harmonic exciter adds upper-mid overtones to the recorded bass, bass guitar, pianos, vibraphone, strings, pizzicato and flute at build time (`REAL_EXCITE` in `tools/make_sounds.py`); their treble shelves come down.
- **Warmth:** every song's music, bass and drums each pass through a gentle tape-style saturator, then a low-mid body lift and an upper-mid presence lift set per genre (`tone` on each style in `js/music.js`).
- **Less ring:** bell-like stand-ins are out of the stock songs: tech house and bass house lines go to the upright piano and pizzicato strings, garage keeps the upright piano, trap's motif is piano with the glockenspiel gone, soul's chops go to flute and pizzicato. The real snare's shell ring is cut short. Build filter sweeps are no longer resonant.
- Result on the rendered songs (share of energy at 1–2.5 kHz, new vs v4.6.0 vs v4.5): The First Groove −11.2 / −14.0 / −9.6 dB; Basement Bounce −9.8 / −17.7 / −7.9; Two-Step Tonic −14.3 / −18.8 / −13.6; Night Shift −11.1 / −19.4 / −13.5. Peaks before the limiter dropped 1–3 dB.
- All seven deck songs re-rendered. All suites pass unchanged.

## v4.6.0 — 2026-12-08 (real recorded sounds, songs that build and drop)

Owner feedback: "music still sucks": it sounded cheap and fake, like a toy ringtone; nothing built or dropped in a special way; the genres sounded like toy music. She chose real recorded samples (free, open licence) over AI-made songs or her own imports.

### Recorded sounds
- **Drums and percussion are real recordings now:** acoustic kick, snares, hand claps (stacked like a studio clap), hi-hats, toms, congas, cowbell, tambourine, shaker, claves, cymbals, house and techno kicks, an 808-style boom, finger snap, vinyl scratch, rewind and surface noise.
- **Keys and instruments are real recordings:** upright piano, the FM electric piano and FM "house piano" of a Yamaha TX81Z, vibraphone, glockenspiel, flute, violin and cello sections, pizzicato violins, a double bass and a bass guitar. Each recorded note was measured and tuned to its exact pitch (largest correction 33 cents).
- **The toy sounds are out of the stock songs.** The synthesized voices were already swapped out; their lines and the synth plucks now go to a real instrument chosen per genre: FM electric piano in tech house, house piano in bass house and garage, pizzicato strings in garage, violins in dubstep, glockenspiel (an octave up, where a real one sounds), pizzicato and strings in trap, vibraphone in soul. Synth basses, supersaws and growls stay: on the records in these genres they are synthesizers too.
- Every recording is CC0 (public-domain dedication) from five free libraries: the Sonic Pi sample library (freesound.org recordings), the Versilian Community Sample Library, the Versilian Chamber Orchestra 2 Community Edition, D. Smolken's double bass and Karoryfer's Growlybass. No commercial packs, records or artists. `sounds/CREDITS.md` lists each recording and where it is used. `tools/make_sounds.py` fetches them from GitHub at pinned commits and processes them; the app ships the processed files and downloads nothing at run time.
- Real hits are peakier and darker than synthesized ones, so the build soft-clips the first spike of drum hits (as producers clip drums) to keep them as loud as before, lifts the highs of darker recordings with measured EQ, and adds harmonics to the basses so the bass line still comes through a phone speaker. Hi-hats stay at the same level as v4.5 (owner: no bright, loud hats). Each genre's music / bass / drums balance was re-set to within about 1–2 dB of v4.5.
- The club kit's kick is two real kicks layered (a house kick's click and body over a second kick's low end), so it lands like the old one and imported-audio analysis still finds beat 1 on it.
- Download: the sound library is 13.8 MB (v4.5: 11 MB); instruments are stored at 32 kHz where nothing above 16 kHz matters, so Start Set stays quick.
- New instruments in the song builder: Bass guitar, House piano (FM), Pizzicato strings. Beat pad: the dusty kit's VOX pad is now STRINGS, the club kit's is PIZZ, the midnight kit's is STRINGS (the deck sampler's VOX pad is now PIZZ).

### Builds and drops
- **Club genres (house, bass house, garage, dubstep, trap):** through the build the music thins out under a rising filter sweep, the drums thin with it over the last two bars, the snare roll climbs in pitch, a real cymbal swell rises underneath, the last beat before the drop goes silent, then the drop lands with an impact and everything back at full range. The same happens out of the breakdown into the second drop.
- **Boom bap and soul:** the band closes in as if behind a door during the build, a record rewind fills the last beat, then the hook comes in clear.
- The seven deck songs were re-rendered with the new sounds and transitions.

### Tests changed (and why)
- `tests/qa.js` "Start Set unlocks audio and runs": waits for the set to start (up to 2 s) and requires it within 1.5 s, instead of checking at a fixed 500 ms. The recorded instruments are bigger files; measured on the test machine, Start Set took 365–569 ms (v4.5: 365–421 ms).
- `tests/qa.js` "Every sound file loads and decodes": 191 files (v4.5: 160). `tools/build.py` now counts sound files from the manifest (143) instead of a fixed 112.

## v4.5.1 — 2026-12-08 (close buttons at the top of every dialog)

Owner request: "make the close buttons at the top instead of the bottom right so users can more easily access and close them" (screenshot: Quick Play in Cyber Aero, Close at the bottom right, below a long song list).

- **Every dialog closes from the top right.** Quick Play, Load a Track, DJ School, results, gig results, Rigs, Real Controller, briefings, Tap Test and the controller map all have a 44 px X pinned to the top right corner. It stays put while the dialog scrolls, so a long song list no longer hides the way out. The bottom Close / Cancel buttons that only closed are gone; action buttons (Import Audio, Build a Song, Free Mix, Got It, Start Set, Retry) stay where they were. Results and gig results had no close at all before; they now do.
- Titles keep clear of the X in both themes; the X has a solid background so it reads over the list behind it.
- Unchanged on purpose: the first-run intro, the audio unlock, the tutorial cards (they have Skip the tutorial) and the Reset confirmation (Cancel / Reset stay side by side).
- **Fix:** on an upright iPhone the SONG button (VENUE SONG) was drawn on top of the difficulty buttons (ROOKIE / CLUB / HEADLINER). They now sit side by side.

## v4.5.0 — 2026-11-29 (Pioneer DDJ-FLX4 / DDJ-400 preset, with lights)

Owner request: she does not own a controller, so build support for a typical model. Chosen: the Pioneer DDJ-FLX4, Pioneer's current entry-level two-deck controller, which sends the same messages as the DDJ-400 it replaced. Message numbers come from the Mixxx project's published mappings; sources and open points are in `docs/CONTROLLERS.md`.

### Real controller
- **Plug and play for a DDJ-FLX4 or DDJ-400.** CONNECT recognises it by name and loads the preset: all 71 ORBIT controls mapped, nothing to learn. A mapping the player learned is kept, and the sheet offers the preset with one tap.
- **More of the controller does something:** LOAD (next track), LOOP OUT, RELOOP / EXIT, loop ½ and ×2, the pad mode buttons, Beat FX ON (follows CH SELECT), LEVEL / DEPTH and SELECT. Pads in each of the controller's modes switch ORBIT to the same pad mode (hot cue, beat jump, sampler, beat loop); SHIFT + a hot-cue pad clears it.
- **14-bit faders and knobs** on the preset: tempo, trim, EQ, filter, channel faders and crossfader move in 16,384 steps instead of 128, so beatmatching by ear is as fine as on the hardware.
- **The jog matches the hardware:** one full turn of the FLX4 platter moves the same 1.8 s as one turn of the on-screen platter.
- **Lights (MIDI out):** PLAY and CUE (blinking when paused, as on club players), SYNC, headphone CUE, loop buttons (blinking in a loop), pad mode buttons, hot-cue and loop pads, Beat FX, the channel level meters, and the jog ring's track-loaded animation. All lights go off when the page closes.
- The extra controls can also be learned on any other controller (they are listed under MORE and FX, not in the 31-step wizard).

### Not done
- PAD FX1 / PAD FX2 pad notes are not published; those pads play ORBIT's current pad mode.
- No real controller has been connected yet; everything was tested with a simulated DDJ-FLX4.

## v4.4.0 — 2026-11-20 (prototype: a real DJ controller over USB)

Owner request: a prototype of real controller support, to demo on a borrowed laptop. Works in Chrome, Edge or Firefox on a computer (Web MIDI). Safari and every iPhone browser have no Web MIDI, so on the phone the sheet explains that instead.

### Setup → Real controller (beta)
- **CONNECT** asks the browser for MIDI access and lists the controllers it finds. Plugging one in later is picked up.
- **LEARN EVERYTHING** walks through 31 steps ("Press PLAY on the LEFT deck", "Spin the jog wheel…", "Move the tempo fader to its FASTER end") and stores what each control sends. SKIP for controls the hardware does not have, BACK, STOP. Any single control can be re-learned from the list.
- Works with any class-compliant controller, no preset needed. Pads 2 to 8 are filled in from pad 1 when they send consecutive notes. 14-bit knobs and faders are read by their coarse half. The tempo fader's direction is taken from where the player leaves it. The jog's encoding (centre-64 or signed) is detected while it spins, and its side and top both count.
- **Soft takeover:** a knob or fader does nothing until it meets the value on screen, so nothing jumps when the hardware and the screen disagree.
- Jog wheel speed (slow / normal / fast). Copy, load and clear a mapping as text. The mapping is saved in the browser, and the controller reconnects by itself where MIDI was already allowed.
- A last-message readout and activity light for checking a controller live.

### What the controller does
- **Mix tab:** PLAY / PAUSE, CUE (club-player behaviour: a press while paused sets the cue, holding previews), SYNC, LOOP, jog (bends while playing, scrubs with the top touched or while paused), tempo, 8 pads in the current pad mode, TRIM, HI / MID / LOW, FILTER, channel faders, headphone cue, crossfader. These call the same deck functions as the screen, so lessons, gigs and Club Night count them. PLAY on an empty deck loads a track.
- **Play tab:** pads 1 to 4 of either deck play the four lanes, with the same timing as touch. The rest of the controller rests there.

### Not done
- No lights on the controller (no MIDI out yet).
- No ready-made preset for any specific controller; every mapping comes from learning.
- Never tried with real hardware: all tests use a simulated controller.

## v4.3.1 — 2026-11-20 (Cyber Aero gets the live show too)

Owner feedback: the app opens in Cyber Aero, so the v4.3.0 room never showed up for her. The scene now draws in both themes, in each theme's own style.

### Play screen, Cyber Aero theme
- **The same four rooms, redrawn as glossy sky-blue spaces** above the highway (`js/scene.js`, `AERO` palettes):
  - The crib: a window with drifting clouds, a glass couch, glossy orb string lights and a bubble lamp. The friend on the left is on their phone; once the set gets good (crowd above 70 %, HYPE or the OHHHH moment) the phone goes up to film you, with a red recording dot.
  - House party: balloons floating between six people, orb lights.
  - Club and main stage: an LED wall with an equaliser that moves with the beat and the crowd, navy silhouettes with coloured rim light, aqua and lilac beams.
  - A cyan grid floor beside the highway, bubbles rising through the room (more as it warms up), a glass sheen across the top, and the speech bubbles as glossy pills.
- Crowd reactions, heckles and the OHHHH moment work exactly as in Grunge.
- Callouts and PERFECT / MISS sit lower in this theme too, so they clear the room.
- The Aero scene batches its grid lines, bubbles and equaliser bars into single draw calls.

### Unchanged
- Grunge Arcade looks as in v4.3.0.
- With reduced motion on, both rooms are drawn still. A very short highway (phone sideways) still gets no room strip.
- The scene shortens the highway by a fifth in both themes now. Timing windows are unchanged.

## v4.3.0 — 2026-11-20 (Grunge Arcade becomes a live show: the crib, the crowd, the OHHHH moment)

Owner request: make the Grunge theme's gameplay background, effects and colour feel like performing live in a band game, except the first gig is your friends on the couch at the crib, with humour, and an "aha" moment when you first find the beat.

### Play screen, Grunge Arcade theme
- **A room above the highway.** The top fifth of the highway shows who you are playing to, and coloured light spills down both sides. All of it is drawn in code (`js/scene.js`); nothing is taken from any other game.
  - Venue 1, the crib: three friends on a couch under string lights, posters, a lava lamp, haze in the air, one of them holding a lit one.
  - House party: six people standing. Underground club and main stage: crowd silhouettes with moving beams.
  - Tutorial drills and Quick Play pick a room from the song's style.
- **They react to the crowd meter.** Low: slumped, flat eyes. Middle: nodding on the beat. High or during HYPE: hands up. The lights get brighter as the room warms up and flash on PERFECT hits.
- **The OHHHH moment.** The first time a set reaches ×2 (eight hits in a row) the room jumps, a speech bubble says OHHHH, the lights flare, and the callout reads "OHHHH! THAT'S A BEAT", followed by the call to action "HOLD IT: 8 MORE FOR ×3". Once per set. The first time ever, a note explains the streak rule.
- **Heckles and cheers** in speech bubbles: four misses in a row ("is it plugged in?", "pass the aux"), HYPE ("RUN IT BACK!"), long streaks, the end of a set.
- Callouts and the PERFECT / MISS text sit a little lower in this theme so they clear the room.

### Unchanged
- Cyber Aero looks as before. It still gets the OHHHH callout and call to action, without the room.
- With reduced motion on, the room is drawn still.
- On a very short highway (phone sideways) there is no room strip, only the coloured light.

## v4.2.0 — 2026-11-20 (rigs: the gear behind garage, grime and rap, with SIMPLE and PRO layouts)

Owner request: research the controllers and devices used by Fred again.., Skepta and artists near them in sound, build those in, and keep it simple for a beginner but well equipped for someone with real mixing history in rap and EDM. Research notes and sources: `docs/RIGS-RESEARCH.md`.

### Mix tab
- **SIMPLE / PRO.** The first time the Mix tab opens it asks how much you have mixed. SIMPLE shows play, cue, sync, loop, hot cues, LOW, FILTER, the channel faders and the crossfader. PRO shows everything. The button sits above the decks and in Setup. Lessons, gigs and Club Night always show every control.
- **PAD FX** (new pad mode, PRO). Top row stops the track: BRAKE (turntable stop), SPIN (backspin), RELOAD (backspin and back to the cue point: the wheel-up of grime and UK garage sets), ECHO OUT (one beat into a half-beat echo, then the track stops). Bottom row works while held: LOW KILL, HI KILL, MUTE, STUTTER (1/8 roll).
- **Tempo range.** Tap ±10 beside a deck's tempo to switch both decks between ±6, ±10 and ±16 %. At ±16 a 124 BPM house track reaches 140. The decks keep the tempo they are playing at when the range changes.
- **SYNC at half or double time** when that is the closer fit (70 against 140), as on club players.
- New lesson: PAD FX: KILL, ECHO OUT, RELOAD (15 controller lessons).

### Studio
- **Pad effects on the beat pad** (MODES → PAD FX): VINYL (soft saturation, rolled-off top) and LO-FI (coarse bit depth, narrow band). Live only; the WAV bounce stays clean.

### Rigs
- **Setup → Rigs: the gear behind the sound.** Four rigs, each with the real gear, who is reported to play it, its signature moves, and where it lives in ORBIT: Club decks, Pad groovebox, Lo-fi sampler, Laptop step grid. Each has a button that opens the right screen and loads a matching setup. Loading a rig never changes your pattern.

### Not done
- No key lock: pitch still follows tempo.
- The pad effects are approximations built from a wave-shaper and filters, not models of any specific sampler.
- Nobody has heard or tried any of this on a phone yet.

## v4.1.0 — 2026-11-19 (self-paced tutorial with a controller map)

Owner feedback on the tutorial: it starts too fast; it should pause to let the player choose a song, then teach which buttons to use and why, by DJ controller standards.

### Tutorial
- **Nothing starts on its own.** START TUTORIAL no longer launches a drill. Every step waits for a tap.
- **1 of 3, pick your song.** All seven songs are listed, slowest first. Tapping one plays a short preview. The tutorial continues only after USE THIS SONG.
- **2 of 3, the controller.** A diagram of a standard two-deck controller with nine numbered controls: jog wheel, CUE + PLAY / PAUSE, tempo fader + SYNC, performance pads, TRIM + 3-band EQ, filter, headphone cue, channel faders, crossfader. Each one shows where it sits, what it does, why DJs use it, and where the same control is in ORBIT.
- **3 of 3, five drills.** Each drill opens on a card: what the control is on a real controller, why it matters, and what to do. The drill starts on TRY IT with a four-beat count. After a pass, the next card appears and waits. BACK goes to the previous card, the map, or the song list.
- Drills play over the chosen song (its bass and melody, with a click) instead of a bare metronome. Songs at 140 BPM run their drills half-time, so the notes are no faster than on a 70 BPM song.
- The pad used in a drill pulses.
- The finish card's button plays the chosen song as a Rookie Quick Play set.
- HYPE is described as ORBIT's own scoring button, not a controller feature.
- **Setup → Controller map** opens the map at any time.

### Fixes
- The sideways-phone tip no longer appears on top of an open sheet.

## v4.0.1 — 2026-11-19 (iPhone layouts, from the owner's first screenshots on a real iPhone)

The owner tested v4.0.0 on an iPhone and reported that everything is easier to reach with the phone held upright than sideways (iPad is fine both ways). Her screenshots also gave the real page sizes inside Safari: about 395 × 702 pt upright and 737 × 287 pt sideways. Earlier layout tests assumed 844 × 390, which Safari's bars never leave free.

### Fixes
- **Mix tab, phone sideways:** controls no longer overlap. Below 340 pt of height the top bar, lesson strip and waveform shrink, mixer knobs sit two across, and the deck's side buttons form a 2 × 2 block.
- **Mix tab, both ways:** the waveform has a fixed height. On iOS it could grow over the lesson strip and behind the decks.
- **Mix tab, upright:** the lesson instruction gets its own full-width line (up to three lines) under the title and buttons.
- **Song builder, upright:** the page is now one scrolling column. The arrangement used to overlap the settings panel.
- **Song builder, sideways:** the arrangement column scrolls as a whole, so the action buttons can be reached.

### Changes
- Upright is the recommended way to hold an iPhone. The welcome text and Setup say so, and a one-time tip appears the first time the phone is turned sideways.
- `tests/phone-layout.js` checks Mix, Play, the beat pad and the song builder at both real iPhone page sizes for overlapping, off-screen and undersized controls.

### Not done
- Step buttons on the beat pad's grid are still small upright (about 20 × 30 pt).
- None of this has been seen on an iPhone yet. The checks ran in headless Chrome at the measured sizes.

## v4.0.0 — 2026-11-19 (deeper gameplay, career map, Studio song builder, your own music)

### Gameplay
- **DJ moves on the highway.** Sets now ask for real mixer moves, timed to the song, shown as a band across the highway and a marker on the control:
  - Scratches (every venue): swipe up / down on the FX lane or its pad; arrows on the gem show the direction. Keyboard: arrow keys.
  - Crossfader cuts (from House Party), bass kill into the drop (from Underground Club), filter sweep through the build (Main Stage).
  - A "bring it back" move only counts if you made the move before it. Setup → DJ MOVES → OFF returns to taps only.
- **Echo battle.** A rival plays a one-bar phrase on the pads and you play it straight back, eight rounds, against the rival's score. On Headliner your copy is hidden: you play it by ear.
- **Club Night (Mix tab).** You choose the tracks. Three mixes in a row; the crowd makes a request before each one (harder, more bass, keep the groove, faster, switch it up) and its energy moves with your track choice and the quality of the mix.
- **Beat challenges (Studio → beat pad → TRAIN).** Hear a beat, rebuild it by ear on the step grid, CHECK scores the copy. Your own pattern comes back when you quit.
- **Career map.** Every venue is now a chapter of level types: set, echo battle, beat challenge, mix gigs and (Main Stage) Club Night; 18 levels, 54 stars. A venue opens with 4 stars from the one before. Stars also earn ranks and highway skins (Vinyl, Neon, Gold). Setup → CAREER LOCKS → EVERYTHING OPEN removes the gating.

### Music freedom
- **Studio → SONG BUILDER.** Start from any of the seven songs and change tempo, key, drum kit, bass / chords / lead / vocal sounds, mute parts, and build your own arrangement (section, length and drums per row). USE MY BEAT puts your beat-pad patterns in as the drums. Songs are saved on the device.
- **Your songs everywhere:** PLAY IT (rhythm set charted from your song, including your own beat), DECK A / DECK B (rendered in the browser with a mix-in and mix-out), EXPORT WAV.
- **Quick Play.** Any song at any difficulty from the Play tab: the seven ORBIT songs, your songs, your imported audio and the echo battles. Separate best scores; the career is untouched.
- **Import your own audio.** MP3, M4A or WAV from your phone (track list or Quick Play → IMPORT AUDIO). Files stay on the device. Tempo and beat 1 are detected so the track can be beatmatched on the decks, and its drum hits are charted for Quick Play. Half / double tempo, MOVE BEAT 1 and DELETE fix a wrong grid.

### Sound (owner feedback: "cartoon character style horns" and hi-hats that are too high)
- **No more cartoon horns.** The synthesized voices (vocal chops, chipmunk voices, choir) and the brass stabs are gone from all seven songs. Their lines are played on ordinary instruments instead: pluck synth, vibes, strings and piano. "Chipmunk soul" is now just "Soul". A song-builder song can still choose a voice for its hook on purpose (HOOK menu).
- **Tracks open clean.** Intros have no hook line and no stabs, and only a kick and one soft hat until the verse.
- **Hi-hats are lower and quieter.** Hats, shakers, tambourine and the metallic percussion were re-made at a lower pitch with the top rolled off (closed-hat centre of energy moved from about 15 kHz to about 8 kHz) and play about 6 dB quieter in every song.
- The electric piano is less honky; the count-in and tutorial metronome are a soft low tick instead of a hat.
- Deck tracks re-rendered with these changes.

### Fixes
- Free play, the beat-pad backing and the equipment demos had lost their drums (a side effect of the song-builder work, caught by the brightness check). Fixed.
- Loading any track onto a deck had stopped working (one line was accidentally commented out). Fixed.
- Club Night: after a mix the new live track now eases back to its own tempo. Before, a chain of synced mixes kept everything at the first track's tempo and could leave no track in range.
- Imported audio: a detected tempo within 0.12 BPM of a whole number snaps to it.
- The screen could end up drawing several times per frame after certain events mid-set (duplicate animation loops), which cost performance. Fixed.

### Not yet verified
- No iPhone or Safari testing of any of this. Most at risk on a real phone: scratch swipes on the FX lane, moving a slider with one hand while tapping with the other, rendering a song for the decks (about half a minute on a fast computer; expect longer on a phone), and the file picker / IndexedDB storage for imports.
- Tempo detection was tested on ORBIT's own music only. Real songs with loose or changing tempo will need the grid fixes, and some will not beatmatch well.
- Nobody has listened to the changed sounds yet. If the horn-like sound you meant is something else, tell me which song and roughly when it plays.

## v3.1.0 — 2026-11-19 (new sound library and seven rewritten songs)

### Why
Feedback on v3.0: the music sounded like muffled elevator music. Measurement agreed: the v2/v3.0 library was generated at 32 kHz with most instruments stored at 22 kHz behind low-pass filters, so mixes had about 1% of their energy above 4 kHz and 0.3% above 8 kHz (centroid around 330 Hz on the house track). The parts were also polite: jazz-style chords and soft pads in every genre.

### Sound library (all regenerated, all still synthesized in code, no samples from records)
- Generated at 44.1 kHz; bright instruments stored at 44.1 kHz.
- **Drums:** punchier kicks with beater knock and click, layered snares and claps with short rooms; the dusty kit goes through a 26 kHz / 12-bit early-sampler stage for crunch instead of being filtered dark.
- **Basses:** tech-house pluck bass, bouncy FM "donk", reese, distorted 808 with glides, four dubstep growls (vowel "yoi", wobble, screech, tearing comb) with multiband upward compression.
- **Keys and synths:** brighter additive piano, FM electric piano, vibes, supersaw, pluck, strings, brass section, bells, flute, choir.
- **Vocals:** formant-synthesized sung syllables ("ah", "oh", "ee", "yeah", "hey", "oo") for vocal chops, with formant tuning so high notes keep their body, plus "chipmunk" versions (formants raised, fast vibrato) for sped-up-soul chops. No real singers, no recordings.

### Songs (seven, each original, written in the production language of a genre)
- **Tech house** (Neon Pressure): rolling offbeat bass riff, tops, pitched vocal hook, vocal chops that speed up through the build.
- **Bass house** (Glass Horizon): bouncy donk bassline, chipmunk vocal chops, piano stabs.
- **UK garage** (Two-Step Tonic): 2-step drums, pumping piano chords, chopped vocal phrase, sub and reese.
- **Dubstep** (Final Frequency): melodic intro and build, then a half-time growl-bass call and response with a triplet run.
- **Trap** (Night Shift): gliding 808s, hi-hat rolls, dark bell motif with choir, flute and brass.
- **Dusty boom bap** (The First Groove): a jazzy "sample" of electric piano, vibes and flute chopped like a loop over swung, crunchy drums and upright bass.
- **Chipmunk soul** (Basement Bounce): pitched-up vocal chops, piano, strings and horns over hard drums.
- Mixing: tempo-synced echo bus for chops, high-passed reverb return, sidechain pumping on the four-on-the-floor styles, songs level-matched.

### Game changes
- Venues: Bedroom DJ = boom bap (88), House Party = chipmunk soul (100), Underground Club = tech house (126), Main Stage = dubstep (140). The style menu lists all seven.
- Mix tab: seven tracks (added Night Shift, trap at 140), mastered to about −13 dBFS RMS, 160 kbps. A fifth gig, **After Hours** (dubstep into trap). The deck sampler's ZAP pad is now GROWL. Only the two lesson tracks are fetched ahead of time.
- QA adds "not dull" (at least 3% of energy above 4 kHz and 1.5% above 8 kHz) and "not boomy" checks.

### Results (measured on the rendered deck tracks)
| | v3.0 | v3.1 |
|---|---|---|
| Energy above 8 kHz (house track) | 0.29% | 2.5% |
| Spectral centroid (house track) | 331 Hz | 660 Hz |
| Energy above 4 kHz (all seven tracks) | 1–6% | 4.7–9.4% |

### Not yet verified
- Nobody has listened to these songs yet. Measurements say they are no longer dull; whether they are good is the owner's call.
- Synthesized vocals are syllables, not words, and still sound synthetic up close.
- Still no iPhone or Safari testing.

## v3.0.0 — 2026-11-18 (two-deck controller, DJ school, beat trainer, rearranged songs)

### New: Mix tab — a full two-deck DJ controller
- **Two decks** playing six original tracks (about two minutes each), with scrolling waveforms, beat / bar / 8-bar phrase marks and a live "beats in time / B is 40 ms late" readout.
- **Per deck:** PLAY, CUE (CDJ behaviour: set, return, hold to preview), jog wheel (nudge while playing, scrub when stopped), nudge + / − buttons, tempo fader (±10%, no key lock, so pitch follows tempo like vinyl), SYNC (tempo and beat lock, quantized start), LOOP with ½ and ×2, BPM and bar-of-phrase readouts, time remaining.
- **Performance pads** (8 per deck, 5 modes): HOT CUE (set, jump, delete), LOOP (¼ to 32 beats), ROLL (loop roll with slip), JUMP (beat jump ±1 to ±16), SAMPLER (8 one-shots).
- **Mixer:** GAIN, 3-band EQ with full kills, bipolar FILTER (low-pass left, high-pass right), channel faders with meters, crossfader, master, FX unit (echo at ½ / 1 / 2 beats, reverb, flanger) with a send per deck, headphone cue buttons and **SPLIT** cue (cued deck in the left ear, mix in the right; needs headphones).
- Knobs and faders are custom touch controls: drag from anywhere on the control, double-tap to reset.

### New: DJ school (Mix tab → LESSONS + GIGS)
- **14 controller lessons**, one per control: play + cue, gain + channel fader, crossfader, tempo fader, jog + nudge, SYNC, EQ + bass swap, filter, loops, hot cues, roll / jump / sampler, FX echo out, headphone cue, and a guided first transition. Every step checks the real deck and mixer state, so it only passes when you make the move.
- **4 gigs** (scored transitions out of 100): beatmatch 35%, phrasing 20%, bass swap 20%, levels 10%, finish 15%. Two allow SYNC; two are tempo-fader-and-jog only. Results list what to fix.

### New: beat trainer (Beats tab → TRAIN)
- **7 beat-making lessons:** four on the floor, backbeat + hats, finger drumming (hits judged against the beat), recording a take, note repeat + swing, a 16 Levels bassline, and arranging with patterns A–D.

### Songs
- Every song now has an arrangement instead of an 8-bar loop: intro, verse, build with a snare roll and riser, drop, breakdown and a second drop with an extra lead.
- Four new sampled instruments (piano, nylon guitar, strings, synth lead) and new parts: guitar and piano intros, breakdown riffs, string lines, lead hooks on the last drop.
- Deck tracks add a drums-only mix-in and mix-out so two tracks can be blended, and keep 8-bar phrasing throughout.
- Rhythm sets follow the arrangement: hold notes sit in builds and breakdowns, the snare roll is charted.

### Other
- Career page links to the DJ school and beat trainer and shows progress. "Reset career" also clears lesson ticks and gig scores.
- Site size is now about 17 MB (11.6 MB of that is the six deck tracks, loaded only when you open the Mix tab).

### Not yet verified
- **No iPhone or Safari testing.** Things most likely to need work on a real phone: memory with two two-minute tracks decoded (roughly 50 MB each), jog-wheel feel, knob size on small screens, and split cue routing.
- The songs have been measured (levels, structure) but not listened to by a person. Whether they now sound good enough is the owner's call.
- Portrait works but scrolls; the Mix tab is designed for landscape.

## v2.2.0 — 2026-11-18 (first-run tutorial + band-game gameplay)

### New: hands-on tutorial on first open
- New players land on a welcome card straight away; one tap starts five short drills over a metronome: **kick**, **snare**, **full beat**, **hold notes**, **HYPE**.
- Each drill has a small goal (for example "4 kicks"). If you don't reach it, the drill simply repeats; nothing fails and nothing is saved to your career.
- A coach strip at the top of the highway shows the step, the instruction and your progress, with a **SKIP** button.
- Ends on a short recap (crowd meter, multiplier, HYPE) and **PLAY YOUR FIRST SET** (Bedroom DJ, Rookie).
- Replay any time from **Setup → Replay tutorial**. Existing players see it once after updating.
- The first tap is required: phones do not allow a web page to start sound without one.

### New: band-game mechanics
- **Hold notes.** Notes with a tail: tap and keep holding. They pay out while held and play a riser build-up. Letting go early stops the payout but never breaks your streak.
- **HYPE.** Runs of glowing notes charge the HYPE meter (25% per run). At 50% or more, tap the round HYPE button (or press H) for double points until the meter drains (a full meter lasts 8 bars).
- **Crowd meter.** Hits fill it, misses and off-beat taps drain it. On Club and Headliner an empty meter ends the set ("the crowd walked out") and nothing is saved. Rookie never fails.
- **Miss feedback.** A missed note plays a short record scratch and the melody and bass dip for a moment.
- **Full-length sets.** Songs now run about a minute (24 or 32 bars, 55–65 s) instead of 24 s, and end on a finale hit with an impact and a crowd cheer that is louder the better you played.
- **Streak and multiplier callouts**, a multiplier dial and the crowd meter drawn beside the lanes.
- Results add best streak, holds completed and HYPE uses.

### Highway restyle
- Round note gems with a raised cap, ring targets on the hit line, sustain tails, flame bursts on hits (a held note keeps burning), gold glow on HYPE notes and on the whole highway while HYPE is active.
- All artwork is drawn in code for ORBIT; nothing is taken from other games.

### Unchanged on purpose
- Points per note (150 / 100 / 65 × multiplier up to ×4), timing windows, star thresholds, the 1000-point combined grade and all saved-progress keys.
- Because sets are longer, new scores will be higher than v2.1 personal bests.

### Sounds
- Two new original fx: `miss.wav` (scratch) and `crowd.wav` (synthesized cheer). Library is now 78 files; existing files are byte-identical.

### Not yet verified
- No iPhone or Safari testing has been done on this version. Hold notes (long press on the lane or pad) and the HYPE button are the things to check first on a real phone.

## v2.1.0 — 2026-11-18 (real beat pad + new music engine)

### New: MPC-style beat pad (Beats tab, replaces the 16-pad sampler)
- 4×4 pads laid out like an MPC (pad 1 bottom-left), position velocity (tap higher = louder) or **Full Level**, multitouch, keyboard Z X C V / A S D F / Q W E R / 1 2 3 4.
- **Kits:** Dusty Kit (boom bap), Club Kit (house/garage) and Midnight 808 (dark/trap) are new, plus the three v1 chop banks. Each drum kit has 12 drums plus 4 melodic pads (bass, keys/organ/stab, vox, FX).
- **Step sequencer:** 1- or 2-bar patterns, tap steps to add, tap again to accent, again to clear; playhead on the step strip and on an LCD pattern overview.
- **Live recording:** REC with a one-bar count-in when stopped, overdub while playing, 1/16 snap (hits slightly early land on the beat), and no double-triggering of fresh hits.
- **Tempo** 60–180 BPM (hold +/− to scroll), **swing** 50–75 %, **metronome**.
- **Note repeat** 1/8, 1/16 and 1/32: hold a pad to roll (works stopped or playing, and records).
- **16 Levels:** the selected sound plays chromatically across all 16 pads (−7 to +8 semitones), which turns the 808 or keys into a playable instrument.
- **Mute, solo and erase** modes; per-pad level, tune (±12 st) and decay; closed hat chokes open hat.
- **Patterns A–D**, with switching that waits for the next bar line; copy to the next slot; undo (30 steps); clear.
- **Backing** toggle plays any of the 6 song styles locked to the beat pad's tempo and clock.
- **Bounce WAV:** renders 4 bars (optionally with the backing track) and opens the iOS share sheet (Save to Files) or downloads it.
- **Export/import pattern JSON:** v2 adds bars, swing and tune; v1 sampler patterns still import. Patterns save automatically.

### New: music across the whole app
- **Original sound library, 76 files:** 3 drum kits plus 11 sampled instruments (FM electric piano, sub bass, 808, upright bass, saw bass, synth pluck, drawbar organ, warm pad, FM bell, breathy flute, formant "ah" vox) and fx (vinyl bed, riser, impact). All synthesized from scratch by `tools/make_sounds.py`; no recordings, artist material or third-party samples.
- **Six songs** written as 8-bar forms (sparser A section, fuller B section with the hook, a drum fill): Dusty boom bap, Lo-fi jazz hop (walking upright bass), Deep house, UK garage, Melodic electronic and Dark bass (half-time 808).
- **Mix:** room reverb, bus glue compression, sidechain-style pumping on house, garage, melodic and dark, and per-style layer balance. All styles sit within 1.3 dB of each other with 7–9 dB of peak headroom. Melody is now 1–5 dB under the bass (v2.0: 3–6 dB; first v2 drafts: 13–22 dB).
- **Venues now have their own songs:** Bedroom DJ = boom bap, House Party = jazz hop, Underground Club = deep house, Main Stage = dark bass. The backing menu offers all six.

### Gameplay
- **Notes are charted from the song's real drum parts.** The KICK lane plays the song's kick, SNARE plays its snare or clap, HAT plays its hat, and FX plays crashes and accents. Rookie gets the main hits, Club adds off-beats and syncopation, Headliner gets everything, including two-finger hits.
- Your taps play the song's actual kit sound for that note.
- **Guide drums** (Setup): Auto plays your notes quietly on Rookie and Club and drops them on Headliner, so missed hits leave a gap. Always and Off are also available.
- Changing the backing during a set now applies to the next set, so notes always match the music.
- The CUE preview plays the song's first chord on its lead instrument.

### Unchanged
v1/v2.0 scoring, windows, stars, grades, equipment challenges, saved progress keys, both themes and all mobile-reliability behaviour. The v1 note charts are kept in code as `G.makeNotesV1` for reference.

## v2.0.0 — 2026-11-18 (Arcade, mobile reliability + redesign)

Rebuilt from `ORBIT-Arcade-Final-Prototype.zip` (v1.1 + 16-pad "final lab"). The v1 single file had five layers patched on top of each other (`tap`, `finish` and `updateHeader` each wrapped two or three times), so it was split into six modules and every v1 feature was ported and re-tested. Saved progress from v1 carries over (same localStorage keys).

### Mobile audio reliability
- One AudioContext, created and resumed inside a user gesture; re-unlocks on any later tap if iOS suspends it.
- iPhone silent switch: `navigator.audioSession.type = "playback"` on iOS 17+, silent media-element fallback on older iOS. Toggle in Setup.
- Interruptions (calls, Siri, alarms, app switching): the set auto-pauses and a "Tap to resume" sheet restores audio. If iOS leaves audio stuck, the next tap rebuilds the audio engine (Setup also has "Restart audio engine").
- Leaving the app pauses the set, stops loops and jam, and releases the screen wake lock.
- Lookahead scheduler on the audio clock for all music, guide drums, count-in and sampler loops. Late timers skip steps instead of bursting them.
- **Fixed:** changing backing style mid-set fired several notes up to 1.7 s late at once (measured in v1).
- **Fixed:** after pause/resume, music drifted ~50 ms off the note grid (measured in v1). Now 0 ms.
- Master bus with compressor plus a soft-clip ceiling. Worst-case peak under deliberate pad + sampler spam: −0.9 dBFS (v1 had no master stage).
- Sample loading: bytes prefetched at page load, decoded in parallel once audio unlocks, re-decoded automatically if the engine is rebuilt, and a built-in synth fallback if a WAV can't load.
- Screen wake lock during sets (where supported).

### Timing and scoring
- Judgement uses the audio clock mapped to input event timestamps, corrected for reported output latency plus a user offset.
- New **Tap test** (Setup) measures your personal delay (e.g. AirPods) and sets the offset. Automated test: a simulated 100 ms delay was measured as +119 ms (includes one display frame of test jitter).
- Hit feedback shows EARLY/LATE in milliseconds.
- Count-in now follows the venue tempo (v1 used fixed 0.35 s clicks). At 88 BPM the first note moves from 2.70 s to 2.98 s so a full 4-beat count fits.
- Unchanged from v1: timing windows (190/130/85 ms), PERFECT/GREAT/GOOD thresholds, combo multiplier, star thresholds, 700 + 300 combined grade, note charts.

### Music and gain staging
- Three original arrangements rewritten on a 16th-note grid: dusty boom bap (swing, Rhodes-style 9th chords, sub bass, flute-like hook, vinyl dust), house/garage (offbeat stabs, octave bass, arpeggio), dark electronic (detuned pads, filtered saw bass, bells). Same keys and tempos as v1.
- Melody vs bass rebalanced: hooks now sit 3–6 dB under the bassline (first measurements of the arrangement had them 13–22 dB under). Styles level-matched to within 2.4 dB RMS.
- Drum sounds use filtered noise for snare and hats (v1 used pure tones). Guide drums now pass through the EQ and filter, so the bass-swap lesson is audible on the kick too.
- Independent MUSIC, PADS and SAMPLER levels, saved per device.

### Interface (both themes redesigned)
- One-screen layouts with no page scrolling during play: landscape is a DJ-controller layout (transport | highway + pads | mixer); portrait stacks the same parts.
- Canvas note highway with perspective, scrolling beat and bar lines, lane targets and hit sparks (v1 rebuilt DOM nodes every frame).
- Tap anywhere in a lane, not just the pad. Multitouch on every pad and fader.
- Faders grab anywhere on the track; double-tap EQ or filter to reset.
- Sections: Play, Pads (16-pad sampler), Career, Setup.
- First-run welcome: one tap starts the first groove at Rookie.
- Equipment briefing sheet per control: what it does, before/after sound demo, pro move, common mistakes, challenge, plus live feedback in the mixer. (v1's CUE + PLAY lesson text was never shown; it now is.)
- Results screen: grade, stars, rhythm vs equipment breakdown, PERFECT/GREAT/GOOD/MISS counts, new-best badge.
- Grunge Arcade: noise and scratch textures, concert lighting, condensed italic type, hard offset shadows, screw-head panels. Cyber Aero: glass panels, chrome logo, jelly buttons, grid floor, bubbles. Theme switching never touches audio or progress.
- Reduce-motion setting (also follows the system setting), note-speed setting (visual only), and pads sized at 44 pt or larger.

### Sampler
- Works without starting a set; new **Jam** button plays the backing track for free play.
- Recording lands on the music's next bar line when Jam is playing; quantized hits snap to 16ths, including hits a little early on beat 1.
- Loops lock to the beat; a 16-step pattern strip shows hits and the playhead.
- Export uses the iOS share sheet (Save to Files) where available. Pattern JSON format unchanged from v1. Keys 1–8 still work on the Play screen; the Pads screen maps all 16 (1–4, Q–R, A–F, Z–V).
- Voice limit (24) prevents overload when hammering pads.

### App and deploy
- PWA: manifest, icons, Home Screen support, network-first service worker with a versioned cache (works offline after one visit; an in-app "New version ready" prompt appears for future updates).
- Standalone single-file HTML with samples embedded (works from Files or email; no offline cache).
- `tools/build.py` produces the Netlify ZIP, standalone HTML and source bundle; automated QA lives in `tests/qa.js`.

### Changed on purpose
- The v1 "PAUSE" button is now a contextual START / PAUSE / RESUME button, plus a separate **STOP**.
- The filter fader is logarithmic (200 Hz–20 kHz, fully open at the top); v1 was linear 200–8000 Hz. Challenge thresholds are the same (900 Hz / 7000 Hz).
- Switching to the Pads screen pauses a running set (use Jam for backing there).
