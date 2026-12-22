# Maths area: handover (take-over stopped early, nothing committed)

## Verified of the builder's work (all on the working tree, before my edits unless said)
- `node --test tests/math-*.test.mjs tests/times-*.test.mjs tests/voice-catalog.test.mjs tests/station-narration.test.mjs`: 102 tests, 102 pass.
- `node --test tests/*.test.mjs`: 876 tests, 875 pass, 1 fail = tests/game-search.test.mjs:11 ("המרת יחידות" gives 'five', expected 'class-measure'). Not the maths area (game-search.js / game-directory.js); not touched.
- Builder's six browser scenarios (`mathb/run.mjs` math, mathTouch, mathSmall, times, timesTouch, timesSmall): all PASS.
- `mathb/wrongs.mjs`, four size groups: each "measured 540 problems 0". `mathb/lab.mjs` (lab screens, states mid and new, d n p s l): no scroll, nothing cut.
- Old generator (live math.html) against new math-puzzles.js: 72,000 puzzles, same seeds give the same puzzles, answers and options; only an explanation spacing fix and one drawing caption differ.
- Played math.html myself at 1440x900, 390x844, 844x390 (scripts and screenshots in /tmp/claude-0/s/332371888917/scratchpad/math2/, girl-right.mjs, girl-wrong.mjs, girl-refresh.mjs, folder play/): landing, classic and field missions on the four planets, daily, exam, summary, notebook, badges, journal. No page error, no page scroll. A hinted or retried answer never counted as independent, also across a refresh; each flight counted once; saved keys are only awards, completed, dailyDate, drafts, exams, lastMission, missions, sound, xp.
- Coordinator's note on tools/shot.mjs seeding: none of my conclusions used a seeded shot.mjs screenshot (saved states came from playing, or from lab.mjs, which seeds through AstroAccounts.save after sign-in).

## What I changed (7 files, all parse)
- math-field.js: level-2 hint for working backwards (see below). tests/math-field.test.mjs: new test for it. tests/math-narration.test.mjs: 135 becomes 136 scripts.
- voice-lines.js: one line added after math-flight-hint-vkdgsr, no src. scripts/pending-recordings.mjs: the id with {} under a one-line comment.
- math-panels.css: the pressed band ("שלבים 4–6") and the pressed example switch turned white on near-white under the pointer and after a tap (hover rule beat the pressed rule; the live site has the same fault). Hover now applies to unpressed buttons only.
- tests/math-play.mjs: a contrast check for that. Against the earlier rule it fails (contrast 1.02); on the fixed source the whole maths scenario passes with a mouse (PASS math 17173ms) and with touch (PASS mathTouch 11150ms). mathSmall and the three times scenarios were not rerun.
- After these edits only `node --test tests/math-field.test.mjs tests/math-narration.test.mjs tests/voice-catalog.test.mjs` was run: 41 tests, 41 pass.

## Level-2 hint fix: IN
- id `math-flight-hint-1ha565n` (computed with mathVoice.hint, matches the audit), speaker kepler, text: "התחילי מהתוצאה ועברי לאחור. בטלי כל כפל בחילוק וכל חיסור בחיבור."
- Levels 0 and 1 keep the old sentence and its recording (math-flight-hint-vkdgsr). Until a clip exists, asking to listen with this hint open plays the recorded guide of the question and offers the device voice for the hint (read from academy-voice.js, not heard).

## Not done or not verified
- Step 4 (build-cloud and opening the built maths pages): not done.
- A record saved by the OLD page fed to the new one in the browser: not done (shape compared in code only).
- #times played by me as three girls with screenshots: not done (only the builder's times scenarios and lab.mjs).
- Full unit commands and the six scenarios after my edits; the JSON report wf/builder-build-math.json: not done.
- WebKit/Safari, real audio, a physical phone keyboard, a second device.

## Found and not fixed
- 844x390: the status lines of the doors are hidden (math-page.css, max-height 400px), so the daily door never says "פתרת היום" or "עצרת בחידה N" there (the three FAIL lines of play-refresh-l.log).
- After finishing today's challenge, opening its door again and leaving at once saves a new draft: the map then says "עצרת באמצע, האתגר היומי, חידה 1 מתוך 5" and the door loses "פתרת היום" (the old page kept its done mark).
- Small targets: "דרך הפתרון" 83x26px; lab link "התאמת הקלדה" 32px high at 320x568; row facts 41px at 844x390. Wording: "נשארו 1 מחוץ למשלוח" (math-field.js).
- 390px wide: the flight header drops its second part, so daily and exam flights do not name the planet.
- Recordings: math-pause is no longer played; times-relay-result says "בלוח השליפה" (screen: "הלוח שלי"); math-correct invites to open a solution that is already open. No narrated text changed except the new hint.
- Shared files: academy-header.js:204 calls the exam "סימולציה" (area: "טיסת מבחן"); tests/viewport.mjs and tests/mobile-compat.mjs do not call checkMathFlights.

## Builder's changes per game (as seen)
- Planets: math.html is an 8 KB shell with modules; the hero names the next or unfinished mission with one yellow action; planet windows with two routes and readable stages; a flight shows her number in the gap, a specific note after a mistake, a result strip (לבד / בניסיון נוסף / עם רמז) and a notebook. A draft left on a solved puzzle reopens on the next one; the "לחזור לבסיס?" prompt is gone.
- Daily challenge: a door on the map with its state (new, stopped at N, done today); same five puzzles for the day.
- Exam: door and rules panel, "המשיכי מחידה N", no hints, marks only at the end, the recap names planets to reread.
- Times-table lab: the hub shows three lanes (לחזק, לבדוק שוב, חדשים) with a reason per fact; the board is "הלוח שלי".

## Next steps
1. Rerun the unit commands and the scenarios mathSmall, times, timesTouch, timesSmall. 2. Build to a new folder and open math.html (modes) and #times. 3. Old-record check and #times play. 4. Decide on the two map findings. 5. Write the JSON report.
