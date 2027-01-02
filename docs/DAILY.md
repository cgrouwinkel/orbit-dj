# ORBIT DJ — daily small improvements

The owner asked (2026-12-24) for ORBIT to get slightly better every day, on usage that costs her nothing extra. One small,
finished, tested change a day. This file is the queue and the log.

## Rules for a daily run
1. `git fetch` first and start from the newest `main`. Other chats push here too. If someone else pushed in the last few hours, pick something that does not touch the same files.
2. **One** change: the first open queue item that still makes sense, or a bug found on the way if it is worse. If it will not fit in about 80 changed lines of app code, ship the first useful slice and write the rest back into the queue.
3. Works in both themes (she opens in Cyber Aero) and upright on an iPhone (395 x 702) first, then sideways (737 x 287). Look at screenshots of both.
4. Keep every existing function. Humour welcome. Nothing in a teaching flow starts without a tap. Original art and wording only.
4a. Since v5 the pads play each song's own drums (`js/keys.js`, `js/hits.js`, `tracks/drums/`). Changing a song's `sections` is fine. Changing a song's audio, tempo or start needs `tools/song-drums/` rerun for it (needs demucs: not a nightly job; put it in the queue instead). The Live code deck lives in `code/`: change it only through `tools/sync_deck.py`.
5. Costs nothing: no ElevenLabs or other paid generation, no sign-ups, no new services. No new songs, no removed songs, no regenerated DJs or venue pictures.
6. All nine suites must pass, one at a time: `qa-show`, `qa-fit`, `phone-layout`, `qa-midi`, `qa`, `qa-v4`, `qa-mix`, `qa-keys`, `qa-one`. Add a check for the new thing. The 1.5 s start-up timing check in `qa.js` fails now and then on a cold machine: rerun once. Anything else red: fix it or do not push.
7. Release: next patch number in `js/util.js` and `sw.js` together, one entry each in `docs/CHANGELOG.md` and `docs/QA-REPORT.md`, move the queue item to the log below, one commit, push to `main`. Never force-push. To undo a day: `git revert` that commit and bump the version.
8. Say what was not tested. Nobody on Claude's side can listen, and there is no real iPhone.

## Queue (top first)
1. **Song section labels, the rest.** Six songs are fixed (v4.16.1, v4.16.2, v5.0.1). Since v5 the notes follow the song's real drums, so a break label only shows in the Mix tab; a `drop` label still places Quick Play's crash. What is left is hard and gains little, so take item 2 first. Method: change `sections` in `tools/ai-songs/<id>.json`, run `python3 tools/build_songs_ai.py`, add the id to a label check in `tests/qa-mix.js`. Keep to 4-bar lines, and the mix-out on an 8-bar line. Bars counted from 1:
   - Sweat Equity: the real drop is bar 31, not on a 4-bar line, label 33. Needs a decision about the grid first, so leave it for last.
   - Midnight Terrace: quiet from bar 33 to 42, full again on bar 43, also off the 4-bar line. Leave with Sweat Equity.
   - Glitter Riot, After Dark, Laser Heart: the level is nearly flat, so level alone will not find the drop.
   - Not a nightly job: Smoke and Sax gets its kick and bass back on bar 53, its one real drop, but Quick Play stops at bar 48. Playing on needs a longer drums track (`tools/song-drums/`).
2. **Venue twist, one venue per day:** something only that venue does in a set (House Party: a friend shouts a request; Club: lights drop for the break; Main Stage: a call and response bar).
3. **Bigger step buttons** on the upright beat pad (known gap; she wants to learn the beat pad herself).
4. **Practise the lane that cost you:** a button beside the lane tip that opens the matching drill.
5. **Standalone build** (`tools/build.py`): `JS_ORDER` leaves out `scene.js` and `midi.js`. Add them in page order and check that the single file opens.
6. **Colour-blind lanes:** a shape per lane as well as a colour, as a Setup switch.
7. **Club Night's card, the rest of v5.1.6:** the same single fix with its cost, over the three mixes (`transition` in `js/night.js` already has the numbers per mix; `SC.gigFixes` in `js/school.js` has the wording).
8. **The crowd in Club Night, the rest of v5.1.8:** the same shouts over its three mixes (`gigRoom` in `js/school.js`, called from `O.night.tick`; `gig-shout` already draws the bubble). After that, the next step towards the live-show scene for two decks.

Needs the owner first, so not for a daily run: produced songs in the other three venues (House Party has one since v4.16.0; waiting for her verdict); adding the new ElevenLabs takes (she has to download and attach them); anything about how a song sounds; which license to use.

## Log
- 2026-12-24 · v4.15.1 · Results card says the one thing to fix, with a tap test button when taps run late; each venue's crowd has its own lines; shouts stay clear of the HYPE dial.
- 2026-12-24 · v4.15.2 · Career drops open on an FX crash the player hits, with THE DROP! and a crowd shout; the empty bar in builds and breakdowns keeps time on the hat. (The snare rolls this item asked for were already in the career charts.)
- 2026-12-25 · v4.16.0 · House Party plays Sunday Crates, with crossfader moves, scratches and a drop on the song's own (asked for in chat, not a nightly item).
- 2026-12-25 · v4.16.1 · Quick Play drops land on the song's own in Sunday Crates (bar 9) and Last Bus Home (bar 17); loud bars no longer charted as breakdowns; Mix tab names match.
- 2026-12-26 · v4.17.0 · The four Live code deck songs ORBIT did not have: First Light, Cloud Hopper, Paper Hearts, Slow Haze (asked for in chat, not a nightly item).
- 2026-12-27 · v4.18.0 · New song: Him and Her, 129 BPM (asked for in chat, not a nightly item).
- 2026-12-26 · v4.16.2 · Quick Play drops land on the song's own in Hands Up High (bar 29) and Old Photos (bar 33, with a real breakdown before it); the Mix waveform names sections that start between two phrase lines.
- 2026-12-27 · v4.18.1 · On ROOKIE the second half of every 8-bar drop has its own shape (hat on beat 3, or a kick on beat 4 in half-time songs) and ends on a snare fill. House Party's drop is only 4 bars long, so it has no second half and did not change. (Queue item 1 was skipped this once: another chat had changed the song files two hours before.)
- 2026-12-27 · v4.19.0 · The four Live code deck songs ORBIT still lacked: Back On Top 132, Him and Her 1.25x, 1.5x and all three speeds (asked for in chat, not a nightly item).
- 2026-12-28 · v4.19.1 · Back On Top's snare is on beats 2 and 4 in Quick Play, where it claps, through a `backbeat` mark on the song (style `garage` would also have changed its tap sounds, room and Club Night family). The other 25 finished songs were already charted on 2 and 4.
- 2026-12-30 · v5.1.5 · QC pass over 5.1.2 (asked for in chat, not a nightly item): Quick Play grade, iPad upright layouts, clipped numbers on iPhone, Stoop Cypher's opening. Left over: on the smallest iPhone (375 x 553) the Mix tab and the beat pad's edit buttons still need a scroll.
- 2026-12-29 · v5.0.1 · Mix tab: BREAK sits where the kick and bass really leave in Bucharest Nights (bar 29, was 33) and Smoke and Sax (bar 45, was 41). Quick Play's notes did not change: since v5 they follow the real drums.
- 2026-12-30 · v5.1.3 · Sideways phone: the crowd's shout and the streak callout no longer print over each other, and the whole results card, NEXT VENUE included, fits on one screen. Also fixed on the way: on the shortest sideways screen callouts landed in the top bar. (Queue item 1 says to take this one first.)
- 2026-12-30 · v5.1.4 · The old drawn crowd and DJ no longer flash up before a venue picture has loaded (asked for in chat, not a nightly item).
- 2026-12-31 · v5.1.6 · The Mix gig result card says the one thing to fix, what it cost in points, and the runner-up under it. (Queue item 1 says to take this one first. Club Night's card is still to do: item 7.)
- 2027-01-01 · v5.1.7 · A goal before each set: the last result of the same venue or song, at the same level, as a number to beat on the idle Play screen and in the count-in; the results card says GOAL MET. (Queue item 1 says to take this one first.)
- 2027-01-02 · v5.1.8 · The crowd shouts during Mix gigs: a cheer after four bars in time, a heckle for a trainwreck, a verdict when Deck A is gone, in the words of the gig's venue. (Queue item 1 says to take this one first. Club Night is still to do: item 8.)
