# Body and science: blockers (reviewer, phase 1)

**No blockers found.** (Written 14:52 UTC. Phase 2, the full second pass with fixes, continues; if it turns up a blocker this file is updated at the top.)

Everything below was checked on the frozen AFTER copy (port 8003, folder slice2), which is byte-identical to the working tree for every body-*, science-*, physics-*, astronomy-* file and space-art.js.

## What was covered, and how

**Can be started, played and finished**
- Science, played by my own script from the first visit at 390x844 (physics/inertia): the tour (launch, reading question, change, compare, explanation), then the first mission through observe, tune, predict, reveal. One visible main action at every step, no dead end.
- The builder's browser flows, run by me against the snapshot (not the working tree): science room, the long science flow (two areas, tour, missions, notebook, comparison), target game (five flags, practice, refresh), journey maps. All four pass.
- Body tours "itch" and "balance" at 390x844 as an erring girl: three steps, the film (a miss, then the right order), the quiz with two wrong answers, then the right one. Star saved once (`tours.itch = 4`).
- Oxygen game: all ten deliveries played to the end at 390x844 without hints (`cleared: 10`), and in landscape with a hint on every independent map.
- No page error and no page scrolling at 390x844, 844x390 and 320x568 on #body, #body/oxygen, #physics, #astronomy, #physics/inertia, #astronomy/seasons, #physics/notebook, #physics/targets, and in all the saved states listed below.

**Saved progress from the live version**
- Science records were built with the OLD engine (before/science-engine.js) in 14 states: tour at the change step and at the check question, first mission waiting, guided prediction, guided result, independent tune / predict / mid-reveal / first success / wrong / helped, mystery prediction, seal just earned, seal earned and idle. Opened in the new code for physics/inertia, physics/wave-rope, astronomy/seasons and astronomy/lunar-phases at 390x844, 844x390 and 320x568: **every record was kept field for field and resumed in the right phase.** (The only write on opening is the usual `revision` and, in the free experiment, the existing `free` field.)
- Body records valid in the old code (tours at steps 1 to 4, an oxygen route half drawn with a hint, all ten deliveries done, all 42 tours done) opened on #body, #body/balance, #body/oxygen: kept, and resumed at the saved step, the saved route and the "practice with a hint" state.

**Nothing counted that she did not do alone**
- science-engine.js differs from BEFORE by one read-only helper. The player sets `helped` in the same five places as BEFORE. Seen in play: "כווני בשבילי ליעד" and the hint both turn the run into practice; a helped correct result says "נעזרת בדרך, לכן זה נרשם כתרגול" and adds nothing to the seal; a guided result adds nothing; the seal still needs two independent correct predictions in different experiments.
- Oxygen game: a delivery finished with a hint on an independent map gives "בואי ננסה בלי רמז", keeps `cleared` and opens a new variant (seen three times in a row). body-progress.js, the only writer of body progress, is unchanged.

**Nothing the server would reject**
- The set of fields written by science-player.js, science-target-game.js and science-engine.js is identical to BEFORE (compared mechanically). Top level stays `version scenes last lastMode`, which is what api/src/protocol.js allows for physics and astronomy. The body document stays `tours last oxygen`.

**The model files**
- Slow file (3.5 s): the twelve names are there after about 1 to 2 s, a quiet "עוד רגע יופיעו כל הפרטים" shows, organs answer, the detailed model replaces the simple one.
- Aborted request, 404, an HTML page answered with status 200, a file cut in half, an empty file: in each case "הפרטים הקטנים לא הגיעו" with "לנסות שוב", every organ still opens, no page error, and the retry brings the model.
- Correct bytes served as text/plain: the model loads normally.

**Facts and answer keys**
- The challenge data of all 38 stations is unchanged from BEFORE (the scene files differ only in label positions and two added drawing labels), so no answer key moved.
- The corrected ear drawing was checked against the physiology: the fluid lags behind the turning canal and bends the cupula against the direction of the turn; the drawing, its arrow and the text now agree.

## Not blockers, but already noticed (handled in phase 2)

- tools/shot.mjs: its optional seed is written to `astromatika.profile.guest.*`, while the page is signed in by the fixture and reads `astromatika.profile.<user id>.*`. A "seeded" screenshot therefore shows a first visit. Anyone who judged saved states from such screenshots should repeat them with `AstroAccounts.save(key, value)` after sign-in followed by a reload.
- Body quiz: after a second wrong answer the first wrong answer becomes pressable again (to be compared with BEFORE).
- If a model file never finishes arriving, "עוד רגע יופיעו כל הפרטים" stays without a way to retry (the room stays fully usable).

## Still to do in phase 2

All 42 tours and the daily tour, the five remaining corrected drawings against sources, the measures table against each station's calculation, hand calculations for reference points, direction of numbers in Hebrew lines, quiet mode, reduced motion, keyboard only, speed against BEFORE, and a by-eye comparison of BEFORE and AFTER at the three sizes.
