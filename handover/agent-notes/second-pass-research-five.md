# Handover: second pass, research question games and "הדרך ל־5 יחידות" (stopped 14:00 UTC)

**Blockers verdict: none found.** Details: /tmp/claude-0/s/332371888917/scratchpad/review2/research-five-blockers.md
**Files changed in /home/user/astromatika: none.** Nothing is half-edited. No fix was made, so every finding is OPEN.
My scripts and screenshots: /tmp/claude-0/s/332371888917/scratchpad/review2/research-five/ (rplay, fplay, wplay, rtransplant, lib with a direction checker).

## Proved (rebuilt copy on port 8003; area files in the working tree are byte-identical to it)
- Live records carried over from port 8001: balance level half-way, map level half-way, workshop round at card 3 of 4,
  research round at question 3 of 5. All resumed at the right place and completed; nothing lost or reset.
- Hint, reveal and second try stay practice: research saves the first answer only (all 9 games); a lab level with one
  independent task of three is not recorded; a workshop card with a hint has `hint:true` and no win.
- No new saved field (engine unchanged; five draft `schema:1`; workshop memory same fields).
- Banks: 1,512 items, 0 ids added or removed. Solved by hand: 46 rearranged analogies and 3 lantern items, all right.
- Labs: 54,000 generated tasks consistent; named reasons read for all six labs (2-3 seeds per level), all true.
- All 9 research games played with mistakes, hint, reveal, refresh at 390x844 and 844x390 (context also 320x568):
  no page error, no scrolling, no direction fault. 26 routes at 390x844, 320x568, 844x390: no overflow, no error.
- Unit tests of both areas: 215 of 215 pass. Dial and units workshop browser checks pass at 390x844 and 844x390.
- Negative numbers in lab notes ("x = −1", "−1/10") measured on screen: minus sign left of its number.

## Findings (all open, all "weak")
- Research, every game: "רמז" 56x34 (52x28 at 844x390), "דוגמה" 71x34 (67x28), "להראות את הפתרון" 135x34: under 44 px.
- class-measure at 844x390: ruler numbers in the drawing after an answer are 11 px.
- Map lab: caption "היעד (-4, 0)" uses a hyphen; the cursor address beside it uses the true minus sign.
- Labs: the answer field takes only a plain whole number; "25%" or "1,200" get "חסר מספר שלם" (no mistake counted),
  while transfer stories accept both. Proposal: share `typedNumber` of five-transfer.js with five-player.js.
- Labs at 320 wide: "−"/"+" 38x38. Workshop: "לסיכום" 67x32, "אימון מעורב" 39 px high.
- Wording: map level 3 note "ו־משבצת אחת" and "0 משבצות"; race lab note "כתוב באגף השמאלי 6x" (it is 30 + 6x).
- Transfer story at 844x390: four texts under 12 px (counted, not yet looked at).

## For the lead to check (not verified by me)
- The narrated corrections the research builder left for the lead (פרג, איזו, "איזה מקום", "אחד הוא") ARE in the snapshot
  and their recordings are deleted; I did not run tests/voice-catalog or tests/station-narration.
- Builder-reported, outside my files: `daily-trail.js` crash on `topic.proofs` as an object; `station.css` `.st-crumbs` 11 px.

## Not covered
- 1440x900 anywhere; keyboard only; quiet mode; reduced motion; side-by-side comparison with the live copy.
- Labs: only balance, map and chance level 1 were played; race, scale and tiles and all levels 2-3 only by generated table.
- Placement, leap and transfer stories played to the end; road map; 35 of 36 workshop skills; worked examples.
- 200-item sample: 49 solved. Quant, context, clock, measure and English keys not sampled by hand.
- Final report research-five.json: not written.
