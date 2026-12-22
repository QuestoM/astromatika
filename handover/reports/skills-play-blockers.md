# Skills and Play: blockers (phase 1)

Written 2026-12-22, about 13:50 UTC, by the independent reviewer of the skills area (market, pizzeria, rover, Morse, typing) and the play area (arcade, puzzle club).

## Verdict

**One blocker found, and it is already fixed in the working tree. Nothing else stops publication of these two areas.**

The frozen snapshot on port 8003 still has the blocker. The working tree on port 8000 has the fix.

## The blocker

**Pizzeria: an empty pizza gave free advice on an order that still counted as her own.**

- Reproduction (port 8003): open `#market/13`, press "תורי להכין", solve the shared first order, press "להזמנה הבאה". On the new order press "לשלוח לשולחן" without touching a slice. The screen answers "אין עדיין זיתים על הפיצה. חלקי את 6 הפרוסות ל־2 קבוצות שוות." The saved record still says `assisted:false`. She now places three slices, sends, and the order counts toward the star.
- Why it matters: that sentence is the same coaching a real mistake gets, and a real mistake turns the order into practice. Here she got the coaching and kept the star credit. In the live version an empty pizza counted as a mistake, so this is a weakening of mastery introduced today.
- Fix: an empty pizza is still not judged (the builder's intent, a slip of the finger costs nothing), but it now only says "הפיצה עדיין ריקה. געי בפרוסה כדי להוסיף תוספת." No advice, no lit slice, no change to the saved record.
- Files: `/home/user/astromatika/pizza-room.js`, `/home/user/astromatika/tests/market-play.mjs`.
- Test: the pizzeria step of `tests/market-play.mjs` now checks the neutral sentence, that it contains no advice and no number, and that the order stays independent. It passes on port 8000 (32.9 s) and fails on the unfixed port 8003, as it should.

## What I covered, and how

1. **The builder's own journeys, run by me on the frozen snapshot (port 8003).** All pass: market and pizzeria 36 s, rover 46 s, typing and Morse key 12 s, Morse entry 9 s, puzzle club 9 s (Pixel 5 profile, reduced motion, no page errors), arcade against the real time service in both of its halves.
2. **Unit tests of both areas plus the two narration tests on the snapshot:** 168 pass, 0 fail.
3. **Saved progress from the live version.**
   - I played on port 8001 (typing with a mistake, Morse entry with a mistake and a coached press, market stage 1, rover stage 1, puzzle club) and dumped the real records. Opened in the new code they are read correctly: typing offers the saved place ("מילים, שורה 2 מתוך 3"), the Morse entry continues at the same sign, the market basket and the rover program are there, the puzzle demo is there. No page errors.
   - I also built records in the old shapes: starred stages, one success out of two, a hinted stage, a half-made pizza, a half-written rover program, a typing check in the middle, a Morse course run in the middle. All open in the right state, and stars and half stars show on the maps.
   - Puzzles are identical before and after for every stage and seed I compared: 720 market orders, 1,440 pizza orders, 1,440 rover missions, 7,320 club puzzles (question, drawing, answer). So a saved draft or a saved proof of a star still belongs to the same puzzle.
4. **Server acceptance.** The allowed domains and fields for morse, typing, market, rover and mind are unchanged between the live commit and the snapshot. I played typing, Morse, market, pizzeria, rover and the puzzle club against the production handlers (the local account site of the snapshot): no save was rejected.
5. **Mastery.** The shared progress modules (`workshop-progress.js`, `mind-progress.js`) are byte-identical to the live ones. The Morse course scoring function (`next`) is unchanged, the Morse entry counts guided and independent presses as before, and the typing pass rule is unchanged. A wrong basket, a wrong program, a hint and a demonstration still turn the round into practice. The one hole was the empty pizza above.
6. **Screens at 390x844, 844x390 and 320x568.** First screens of every game and map in both areas, and the resumed screens from old saves, looked at by eye: no page scroll, nothing cut. The arcade was played on a 390x844 phone through start, count, round and end screen for sky and cat (reef: start screen and round).
7. **Page errors:** none in any run.

## Not covered yet (phase 2)

- Full play of every game as three girls at three sizes, with the before and after comparison by eye.
- Quiet mode, reduced motion and keyboard only.
- The arcade at 844x390 and 320x568 by eye (the builder's journey measures it at 320x480 and 480x320 and passes).
- Texts: the new feedback sentences were not yet read one by one for Hebrew and for correctness.
- Safari or WebKit, and a real phone: not available here.
