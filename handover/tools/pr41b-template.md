The shared part of the overhaul and eight game areas rebuilt from the inside. Maths, the account service and the fixes of a second independent pass over every game follow in their own pull requests.

## What changes for a girl and her parents

- **Faster first screen.** The site is now published as a bundled release with hashed, permanently cached files. On a throttled phone the home screen opens in about 1.2 s instead of 2.4 s; the JavaScript before first paint dropped from 789 KB to 176 KB and the requests from 104 to 64. The narration list loads after the first paint.
- **No blank waits.** A chosen game shows its own loading screen at once, likely next games are warmed up ahead, and a tab that was open during a release recovers by itself when an old file is gone.
- **Installable.** Manifest and icons, so the academy can sit on a phone's home screen.
- **Today's trail.** The home map opens on three stops chosen from her real saved progress (something to continue, something to strengthen, something new), with a level she can change. No streaks and no pressure. A tab left open overnight starts a new day by itself.
- **A page for parents** (`#parents`), built only from saved progress: what she practised, what is solid, what to ask her about. Private story choices are never shown.
- **"מה זה משחוק?"** on the entry gate, for a parent who meets the sign-in screen first.
- **Search that understands her.** Plurals, prefixes, one-letter slips, subjects and crew names. Before, about half of 120 natural searches (חיבור, גיאומטריה, אחוזים, מוח, מאדים…) found nothing. An empty result now offers ideas.
- **Journal and passport.** Each result is said once, cards are spread evenly, button names start with the words on them (0 automated accessibility violations on the shared screens, desktop and phone).
- **Shared links** show a real preview card.

## Inside the games

Each area was played on desktop, phone and sideways phone before anything was changed, then rebuilt where it was weak. Nothing here adds a saved field or changes what counts as mastery: a hinted or revealed answer stays practice.

{{AREAS}}
### Narrated content that was wrong

- Lines that said a wrong thing are corrected on screen and in the list of recordings together: the fungus riddle, the scholars' chronology question, the glacier, Hull House, the refraction tank, a feelings case, the lantern parade (a flower that does not bloom in that season), "which of the options" in the English games, and unit sentences that said "1 ... הם".
- 26 recordings follow their lines to new ids, unchanged in content. 6 recordings that said a wrong thing are withdrawn; for those lines the listen button offers the device voice.
- `node scripts/pending-recordings.mjs` prints the 38 lines and 6 English words that wait for a recording session. No recording was produced and no money was spent.

## For maintainers

- `npm run test:release` builds the release and opens 56 screens from the built folder. CI runs it.
- CI is split into parallel jobs (rules + account service + built release, and one job per screen suite) behind one `verify` gate. Deploy jobs are unchanged in what they publish, and after a release the workflow confirms the public address serves the new build.
- New scheduled workflow `.github/workflows/live-check.yml`: three times a day it checks that the academy, the account service and a recording answer. It writes nothing. The repository is public, so it costs nothing.
- New saved document `station` (today's trail) with a server field list and merge rules, covered by API and merge tests.
- The body model's geometry moved from a 1.7 MB script to two binary files (`assets/body-model-organs.bin`, `assets/body-model-bones.bin`) built by `scripts/body_model_pack.py`; `tests/body-model-atlas.test.mjs` holds them to the same points and triangles.
- The unused animation library (`assets/vendor/anime`) and `vocabulary-city.js` are gone; the city is split into smaller modules that load when needed.
- Browsers without container queries (Safari 15) load a small file per area that applies the same size rules by measuring.
- One documented exception to the image rule: `assets/app/apple-touch-icon.png` stays PNG because iOS requires it.
- Docs updated: README, LEARNING_DESIGN, SCIENCE_DESIGN, BODY_MODEL_SOURCES, BRAND_BOOK (and the generated `brand.html`), AGENTS.md. The brand book now states the rule for a question with options: after a wrong answer she stays on the question, the chosen option is marked, and a note says what to check.

## How it was checked

- Unit suite (817 tests), the built release (both published copies, 56 screens), every window size, both phone profiles and the account journeys on the assembled branch. Locally the phone profiles ran in Chromium; WebKit runs in CI.
- Each area's builder played its games and looked at its screens at 1440x900, 1280x650, 390x844, 320x568 and 844x390, and added tests for what it fixed.
- Rendered screens of the shared part were looked at: home, trail, parents' page, search at six sizes, journal, stars, passport, share card.
- `scripts/check-live.mjs` passes against today's public site.

## Found by review and by the first check run, fixed here

- **The home map did not open** for a girl who had solved a case in the units workshop: today's trail read her saved proofs as a list. Proofs are counted as saved now, and a saved document this version cannot read counts as untouched instead of closing the home map, the game directory or the parents' page.
- **The Pages copy no longer fitted a published site.** It holds the narration and was already 3 MB short of GitHub's 1 GB limit; the bundled release added 10 MB, so its build would have stopped after the merge. Both hosts now publish only the release, without the sources it was built from, and the Pages copy leaves out word recordings that only a game on the account host plays. Room left: 75 MB on Pages, 20 MB of the 240 MB budget on the account host. `npm run test:release` builds and opens both copies before a merge and prints the room each has left. A tab left open across a release asks for a file that is gone and offers to reload, instead of mixing old modules with new ones.
- **A word index would have been cached for a year.** The first cache rule that matches decides, and the rule for hashed files came before the rules for assets, which change in place. The asset rules come first now, and data and code inside assets are always revalidated. The built-site check asserts the order.
- **The parents' page claimed more than the record proves.** Work done after a hint or a second try stood under "alone" for number puzzles, body tours and discoveries; a marked stage was called "used a hint" also after a plain mistake; comic pages were "read and listened to" although only opening is saved; visited subjects were listed as not visited; "ב2 נושאים" and one misspelt word. The row "alone" now holds only what was done without a hint and without a second try, and a round with no unaided answer no longer prints a zero.
- **Her name and her record could leave the computer.** The listen button on the parents' page handed the page's text to the device voice, which can be a network voice. It reads a fixed description now, and a browser check holds that.
- **Pressing listen on a first visit said "no recording for this screen"** when the list of recordings was still on its way. The button now waits for the list, and asks for it again if it did not arrive.
- **On iPhones before 16.4 the device voice said nothing** for any text that lists answer options: its sentence splitter used a look-behind, which those phones reject. The split no longer needs one, and a rule test keeps look-behinds out of every screen's script.
- The subject chooser needed a third row on a short sideways phone; it has two rows of six and five now.
- Two browser checks could aim at a page that was still settling (the parents' cards and the moon-phase slider). They wait for a page at rest now.

## Known, and being fixed in the next pull request

An independent review of the new trail and search found flaws that do not lose anything she did, and that are being fixed now with tests:

- **Today's trail counts some stops too strictly.** A stop can stay open after she did what it asked, when the work was not first-time work: a typing station she had practised before, extra orders in the market, a replayed body tour, the first round in the algebra workshop. After a first physics experiment or a first discovery the trail tends to open with that same game on the following days, and it can say "עצרת כאן באמצע" about finished work.
- **Two devices and the trail.** A tab of the previous version that is still open can reset the day's trail and its level, and two devices whose clocks disagree about the date can keep replacing each other's trail. The server will keep the stored trail when a write does not carry one.
- **Search.** Filler words such as "משחקי" or "לכיתה" still weaken a search, a loose match is not yet labelled as a guess, and a few words rank the wrong game first (כוכבים, חשבון, סיפורים).

## Not seen

- WebKit: not available where this was built. It runs in CI on these changes.
- The deploy jobs of the new workflow run only after the merge. They are watched then, together with the live site.
- No physical phone: home-screen icon on a real iPhone, a link preview inside a real chat app, the Hebrew keyboard, touch steering in the arcade.
- No recording was listened to. Tests hold that the right file plays and that its text matches the screen.
- The arcade's daily time service was exercised against the repository's local stand-in, not the live one.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01HKXLQ7q8jJsK5amQFsGb4G
