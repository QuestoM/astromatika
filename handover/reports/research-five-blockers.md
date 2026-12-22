# Research question games and "הדרך ל־5 יחידות": blockers

Written 13:53 UTC by the independent reviewer of these two areas. Reviewed copy: the frozen snapshot on port 8003
(for every file of the two areas the working tree is byte-identical to it, checked with `cmp`).

## Verdict

**No blockers found.** Nothing I have seen so far has to stop publication of these two areas.
Three small defects are listed at the end; none of them is a blocker and I am fixing them in the second pass.

## What I covered, and how

### Saved progress from the live version (played on port 8001, opened on port 8003)

| Live record | What happened in the rebuilt code |
|---|---|
| Balance lab, level 1, task 1 solved alone, left in the middle of task 2 | Opened at "משימה 2 מתוך 3" with the same seed and numbers, tasks 2 and 3 solved, level recorded: `completed {balance:[0]}`, slot closed |
| Map (graph) lab, level 1, task 1 solved alone, left in task 2 (this lab's equation wording changed today) | Opened at task 2 with the same target (−4, 0); the equation step is worded with the new arrow, the answer is the same; level recorded: `completed {graph:[0]}` |
| Practice workshop, round left at card 3 of 4 after a guided answer | Home screen offers "להמשיך · 3 / 4", round continued and closed; `seen`, `last` and the run id kept |
| Research round (analogies) left at question 3 of 5, first answer wrong, second with a hint; record made by the live engine with the live bank | Opened at "חידה 3 מתוך 5", same question, same order of answers; finished; the result screen kept "נתרגל שוב" and "בעזרת רמז" for the two old answers |

No record was lost, reset or misread. I seeded every record through `AstroAccounts.save` after sign-in
(not through the screenshot helper's seed file), and each resumed state was visible on the screen.

### A hinted or revealed answer stays practice

* Research, all nine games (analogies, context, quant, logic, expedition, class-clock, class-measure, english-words,
  english-radio) played to the end at 390x844 as a girl who errs then succeeds, takes a hint, errs then taps
  "להראות את הפתרון", refreshes in the middle, and errs twice. Context also at 320x568.
  The first answer is saved at once: wrong then right on the second try stays `correct:false`; a hint gives
  `assisted:true`; a revealed solution stays `correct:false`. `skills.counts` rose only for an independent first answer.
  Refresh after a revealed solution returns to the same solution, not to a fresh try.
* Labs: chance lab level 1 with task 1 full of mistakes, task 2 with a hint, task 3 alone: the level is NOT recorded
  (`completed {}`), because two independent tasks are needed. Graph level with tasks 1 and 3 alone and task 2 with
  mistakes: recorded, and task 2 is labelled "פתרת את המשימה אחרי תרגול".
* Workshop: a guided card or a card after "רמז" is saved with `hint:true` and adds nothing to `wins`; a wrong card
  is followed by a guided card of the same skill.

### Shapes the server accepts

Read `api/src/protocol.js`, `progress.js`, `station-document.js`, `practice-document.js` of the snapshot against what the
new code writes. `research-engine.js` is unchanged from the live version; the second try is kept in memory only.
The five draft is still `schema:1` with the same fields; workshop memory has the same fields. No new saved field.

### Answer keys and feedback

* Bank identity, live against rebuilt: 1,512 items in eight banks, the same count in each, 0 ids removed, 0 added.
* Solved by hand so far: all 46 analogies whose answers were rearranged today and the three lantern-parade items
  (רקפת → פרג). Every key and explanation is right. (The 200-item sample continues in the second pass.)
* Labs: 54,000 generated tasks (3,000 seeds x 6 labs x 3 levels) checked by program: the keyed model is accepted,
  the keyed equation is true for the answer, both other equations are false for it, no duplicate options,
  no feedback text contains the right option. Then I read the named reason for every wrong model, equation, step
  and value of two or three seeds per level in all six labs (several hundred lines): each one is true for that answer
  and none gives the answer away.

### Screens

* Ten research routes and sixteen five routes (road, lab entry, practice, play, transfer, jump, placement, stories,
  free play, map page) at 390x844, 320x568 and 844x390: no page scrolling, no page error, no failed request.
* Play-throughs above at 390x844 and 320x568 with the screenshots looked at: passage, question, note and all four
  options are on one screen at 320x568; the lab note, options and picture fit at 320x568.
* The dial and the units workshop browser checks pass on the snapshot at 390x844 and 844x390.
* Unit tests of both areas in the working tree: 215 tests, 215 pass.

## Not covered yet at this point (second pass)

1440x900; keyboard only; quiet mode and reduced motion; a full lab play-through at 844x390 (only the entry screens);
placement and leap played to the end from a live record (code read, entry screens seen); transfer stories played
to the end; the remaining items of the 200-item sample.

## Defects found so far, none blocking

1. Map lab: the caption under the map prints the target with a hyphen ("היעד (-4, 0)") while the cursor address
   beside it uses the true minus sign.
2. Lab answer field accepts only a plain whole number: "25%" or "1,200" get the gentle "חסר מספר שלם" reminder
   (no mistake is counted). Transfer stories do accept both forms.
3. Several touch targets are 34 to 38 px high (research "רמז", "דוגמה", "להראות את הפתרון"; lab "−"/"+").

Correction, 13:56 UTC: an earlier copy of this file listed a fourth defect, a negative fraction drawn out of order
in the chance lab note. I measured the glyph positions on the screen: "x = −1" and "−1/10" are drawn left to right
with the minus sign left of its number. It was my misreading of a small screenshot, not a defect.
