# ORBIT DJ — daily small improvements

The owner asked (2026-12-24) for ORBIT to get slightly better every day, on usage that costs her nothing extra. One small,
finished, tested change a day. This file is the queue and the log.

## Rules for a daily run
1. `git fetch` first and start from the newest `main`. Other chats push here too. If someone else pushed in the last few hours, pick something that does not touch the same files.
2. **One** change: the first open queue item that still makes sense, or a bug found on the way if it is worse. If it will not fit in about 80 changed lines of app code, ship the first useful slice and write the rest back into the queue.
3. Works in both themes (she opens in Cyber Aero) and upright on an iPhone (395 x 702) first, then sideways (737 x 287). Look at screenshots of both.
4. Keep every existing function. Humour welcome. Nothing in a teaching flow starts without a tap. Original art and wording only.
5. Costs nothing: no ElevenLabs or other paid generation, no sign-ups, no new services. No new songs, no removed songs, no regenerated DJs or venue pictures.
6. All five suites must pass, one at a time: `phone-layout`, `qa-midi`, `qa`, `qa-v4`, `qa-mix`. Add a check for the new thing. The 1.5 s start-up timing check in `qa.js` fails now and then on a cold machine: rerun once. Anything else red: fix it or do not push.
7. Release: next patch number in `js/util.js` and `sw.js` together, one entry each in `docs/CHANGELOG.md` and `docs/QA-REPORT.md`, move the queue item to the log below, one commit, push to `main`. Never force-push. To undo a day: `git revert` that commit and bump the version.
8. Say what was not tested. Nobody on Claude's side can listen, and there is no real iPhone.

## Queue (top first)
1. **ROOKIE drops are eight identical bars** in every career song. Give the second half its own shape, where the lead melody comes in, without adding fast notes. Keep it easy to tap along to.
2. **Sideways phone:** the streak callout prints over the crowd's shout, and NEXT VENUE on the results card is below the fold.
3. **"One thing to fix" on the Mix gig result card**, from what the gig already scores (phrase, beatmatch, levels).
4. **A goal before each set:** one line on the idle Play screen from the last result ("Last time: snare cost you 9. Aim for 5.").
5. **The crowd in Mix gigs:** the same per-venue shouts when a blend lands or trainwrecks. First step towards giving two-deck mixing the live-show scene.
6. **Venue twist, one venue per day:** something only that venue does in a set (House Party: a friend shouts a request; Club: lights drop for the break; Main Stage: a call and response bar).
7. **Bigger step buttons** on the upright beat pad (known gap; she wants to learn the beat pad herself).
8. **Practise the lane that cost you:** a button beside the lane tip that opens the matching drill.
9. **Standalone build** (`tools/build.py`): `JS_ORDER` leaves out `scene.js` and `midi.js`. Add them in page order and check that the single file opens.
10. **Colour-blind lanes:** a shape per lane as well as a colour, as a Setup switch.

Needs the owner first, so not for a daily run: produced songs as venue songs; adding the new ElevenLabs takes (she has to download and attach them); anything about how a song sounds; which license to use.

## Log
- 2026-12-24 · v4.15.1 · Results card says the one thing to fix, with a tap test button when taps run late; each venue's crowd has its own lines; shouts stay clear of the HYPE dial.
- 2026-12-24 · v4.15.2 · Career drops open on an FX crash the player hits, with THE DROP! and a crowd shout; the empty bar in builds and breakdowns keeps time on the hat. (The snare rolls this item asked for were already in the career charts.)
