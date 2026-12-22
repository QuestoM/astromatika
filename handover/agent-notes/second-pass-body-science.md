# Second pass, body room and science: handover (stopped early by the lead)

Blockers verdict: none found. Details in /tmp/claude-0/s/332371888917/scratchpad/review2/body-science-blockers.md
Files changed in /home/user/astromatika: NONE. Nothing is half-edited. All my scripts are in /tmp/claude-0/s/332371888917/scratchpad/review2/body-science/

## Body room (nothing fixed, all items open)
- Checked and fine: the two .bin files hold exactly the old atlas (14 parts, every vertex and triangle; normals within 3 degrees, colours within 1.5 of 255), compared with my own script against before/assets/body-model-atlas.js.
- Checked and fine: model file slow, aborted, 404, HTML with status 200, cut short, empty: simple figure stays, "לנסות שוב" brings the model; correct bytes as text/plain load.
- Checked and fine: the six corrected drawings (balance, sneeze, hiccup, sun, loose tooth, freezing) at five moments each, BEFORE and AFTER: labels, descriptions and pictures agree with each other and with the physiology.
- Checked and fine: all 42 tour texts, answer keys, retry hints and explanations read; no wrong fact or key; hints do not give the answer.
- Checked and fine: old saved records (partial, last tour, all cleared) are kept; oxygen game, all 10 levels on the right path; a hinted delivery on a solo board stays practice.
- OPEN, weak: a model file that never finishes leaves "עוד רגע יופיעו כל הפרטים" for ever, with no retry (no time limit in body-atlas.js / body-model.js).
- OPEN, weak: in a tour quiz, after a second wrong answer the first wrong choice can be pressed again (only the latest wrong one is disabled). Not yet compared with BEFORE.

## Science (nothing fixed, all items open)
- Checked and fine: mastery rule unchanged (two independent correct predictions in different experiments; hint or "כווני בשבילי" makes practice); the same saved fields as BEFORE; 14 saved states of the live version reopen in the right phase with the record kept (8 stations, 3 sizes).
- Checked and fine: science-measures.js, all 38 names match what each station's readout reports.
- Checked and fine by hand calculation: default readouts of about 30 stations (inertia 3.6 m, ramp 4.43 m/s and 4.9 J, lever 5.75 and 3.83 N·m at the stop, helium 1367 m/s, 29.4 kPa, 9 mN, 43.2 g of ice, 1.91 eV, 2.04 m, 2.01 s, 25.37°, 15 cm, 5.19 V, 14 h 6 min at 32°, 966 nm, 1% dip and more).
- Checked and fine: the builder's flows targets, journeys, room, science pass against the snapshot; narration tests 41 pass, 0 fail; unit tests of both areas 131 pass, 0 fail.
- OPEN, weak: parallel-branches readout "זרם תחתון 1" has no unit (the two others say אמפר). Not yet checked whether BEFORE has it too.
- OPEN, weak: short dial name "חום הכוכב" stands for a temperature (station label: "טמפרטורת פני הכוכב"); science-measures.js.
- OPEN, weak: free-fall dial name "בתוך התא" reads oddly after "משנות:" in the table head.
- PROPOSAL: "כווני בשבילי ליעד ונעבור לתחזית" turns the run into practice without saying so first (same in BEFORE); the hint button now does say it.

## Half-done
- /tmp/claude-0/s/332371888917/scratchpad/review2/body-science/play.mjs: new station player for the three girls (sets dials herself, waits for runs, reloads and compares). Written, never run.
- /tmp/claude-0/s/332371888917/scratchpad/review2/body-science.json (the full report) is NOT written.

## Not covered
- The three-girl play of 12 stations at 1440x900, 390x844, 844x390 on BEFORE and AFTER (only the inertia tour and the saved states were played).
- Maps, notebook, target game and voyage by eye; direction of numbers, signs and units in Hebrew lines by eye.
- Body: the daily tour, oxygen game with wrong moves and with a refresh, sizes 1440x900 and 320x568, credits link.
- Quiet mode, reduced motion, keyboard only; speed against BEFORE; WebKit; audio.

## For the lead (shared files, not mine)
- tools/shot.mjs seeds astromatika.profile.guest.*, which a signed-in page never reads; seed with AstroAccounts.save after sign-in.
- The builders' own shared requests still stand (BODY_MODEL_SOURCES.md line 24, scripts/body-model-*.py/.mjs, station.css reduced motion, SCIENCE_DESIGN.md, LEARNING_DESIGN.md).
