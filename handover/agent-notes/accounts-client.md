# Handover: account client (accounts.js, panel, discoveries) - stopped on the lead's order
All edited files are whole; nothing is half-edited. Nothing committed. api/ and accounts.css untouched.
## Finished (in /home/user/astromatika)
- accounts.js: points 1-7, 9, 10. Hidden page sends each waiting document in a keepalive request and reads the answer (carry/carried/soon); only 400/413 set a document aside; per-document waits (failed, paced) plus line-level quietUntil; landing promise so the load button answers when the games open; older copy merged for every document (refresh: lower revision, unconditional "whole" request, once-per-page look at small documents); unmergeable/not-taken documents and an unreadable import stay via `kept` at sign-out; attachLocal returns true/false or rejects `import_waiting`; 401 `account_deleted` on the session check clears the device with no 'reauth'. Last edit: `paced.clear()` before the flush pass in leave().
- account-panel.js: point 11 (new mode 'waiting', statusText, button 'ניסיון נוסף'); point 7 messages; parents' sentence ('מה הבת שלכם כבר עושה לבד'); banner stays away on a tight window (bannerAway + inline display in compact(); the :focus rule near accounts.css:296 is now redundant, file not mine).
- secret-progress.js: point 12. Each added id is announced through a shared lock named `astromatika.secrets.v1:<scope>:found:<id>` (held 5 s), read inside the exclusive lock, plus re-adding what this page added if the record comes back without it. Chromium, 2 tabs: before 13 of 180 lost (guest), now 0 of 750 (guest and signed in).
- Tests: tests/accounts.test.mjs (47), tests/secret-progress.test.mjs (4, new), tests/account-client-fixture.mjs, tests/account-mobile.mjs (568x320 tap loop), tests/account-offline.mjs (strict two-tab discoveries, 20 rounds; attach message check), tests/account-play.mjs (waiting-for-connection step on brand.html).
## Tests right now
- `node --test tests/accounts.test.mjs` 47/47 pass (after the last edit). Full required list + secret-progress: 85/85 at the last full run (before the one-line leave() edit).
- Through turn: account-offline PASS (after the last edit). account-play, account-mobile, entry-gate, account-navigation, account-games (WEBKIT_AS_CHROMIUM=1) all PASS, but run BEFORE the one-line leave() edit: run them once more.
- New checks shown to fail on the earlier code: unit tests 30-42, 45-47 against client2/before/accounts.js; secret-progress tests 1-3 against HEAD module; phone loop with the earlier panel (tap lost); panel probes b-waiting/b-attach (before: 'החיבור לחשבון פג' when only offline, 'צורפה' when nothing attached).
## Not done (exact stopping point)
- I was reviewing refresh() in accounts.js. Open idea, NOT applied: use `unnamed.has(d)` instead of `all` in the same-revision check (`all && record.rev === rev && !same(doc.base, ...)`) so the once-per-page look also catches same-revision/different-content. I was checking first that every earlier client stored `base` exactly as the service holds it (HEAD does: base = sent.local or the remote record).
- Reviewer's probes 1-7 (+p7, p9, p12) not re-run against the FINAL file. On the intermediate file they showed: p1 account [0,1,2]; p11 uploaded; p2 403/404 retried; p3 button 12703 ms vs loaded 12710; p4 [0,1,2,3,4]; p5 signed out; p6 import kept; p7 typing save after 1300 ms; p10 error shown; p12 nothing left.
- Long random-history check with the FINAL client not run. Intermediate client: 5 variants x 600 histories, 1 lost (seed 82, REFUSE+CANCEL+DISPOSE; harness lets a frozen page keep running its sign-out; same loss with the earlier client).
- Final report to the lead not written.
## Next steps
1. `node --test tests/accounts.test.mjs tests/vocabulary-sync.test.mjs tests/progress-merge.test.mjs tests/release.test.mjs tests/storage*.test.mjs tests/secret-progress.test.mjs`
2. `timeout 170 /tmp/claude-0/s/332371888917/scratchpad/tools/turn node tests/account-play.mjs` (same for account-offline; with WEBKIT_AS_CHROMIUM=1: account-mobile, entry-gate, account-navigation, account-games).
3. Probes: /tmp/claude-0/s/332371888917/scratchpad/attack-client/ (p1..p13, b1..b4). Random histories: `cd /tmp/claude-0/s/332371888917/scratchpad/client2 && node fuzz6.mjs new 1 600` (env: REFUSE CANCEL DISPOSE NOMERGE NOZIP QUOTA NOFREEZE BULK; CLIENT_FILE picks the client).
4. Baselines for "fails before": client2/before/ (files as I found them), client2/check/ (`sh make.sh`, then `CLIENT_FILE=... node --test accounts.test.mjs`), client2/probes/ (b-secrets, b-waiting, b-attach, b-banner).
## Decided differently from the reviewer
- P1: keepalive requests whose answers are read, listening on the window after the games' own handlers, instead of lastChance() on hide. Limit: a page frozen before it hears a 409 keeps that save for the next visit.
- P12: lock-name announcement + self-heal instead of holding the lock 50 ms. Corner left: an older tab that writes within milliseconds of a new tab (healed by re-adding).
- P4 limit: a large notebook missing from the older copy, when nothing else went back, is found only when she changes it.
## Screen text changed
- Offline, play not open: was 'החיבור לחשבון פג' + 'כניסה מחדש'; now 'ההתקדמות מחכה לחיבור. אפשר לנסות לטעון אותה שוב.' + 'ניסיון נוסף'.
- Attach: 'ההתקדמות המקומית צורפה.' only on success; new 'ההתקדמות המקומית עדיין לא צורפה. היא שמורה במכשיר הזה, ואפשר לנסות שוב.' and 'לא נמצאה במכשיר הזה התקדמות לצירוף.'
- Parents: '...מה היא כבר עושה לבד...' -> '...מה הבת שלכם כבר עושה לבד...'.
## Not verified
Real WebKit/Safari 15.4, real phones, the live service (incl. the `account_deleted` answer).
