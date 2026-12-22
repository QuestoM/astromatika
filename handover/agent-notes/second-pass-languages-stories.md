# Second pass handover: languages + stories (stopped by the lead, 22 Dec ~14:00 UTC)

## Blockers verdict so far
No blockers found. Details: /tmp/claude-0/s/332371888917/scratchpad/review2/languages-stories-blockers.md
Checked in Chromium on the frozen copy (8003): 13 routes at 4 sizes (no overflow, no tiny text, no page errors); 186 unit tests pass;
real records made on the live copy (8001) are read correctly after seeding with AstroAccounts.save + reload (vocabulary run, knowledge
bookmark and shelf, comics bookmarks, dialogue pages, express parcel); no new saved fields; social stories store and say nothing about
the choice (feelings saves only proofs['feel-<id>']=['reflection'], middot and the duo save nothing).

## Files changed in /home/user/astromatika
NONE. I edited no repository file, so nothing is half-edited. No fix was made, no test was added.

## Findings by game (all OPEN, none fixed)
- knowledge / riddles (wrong, not a regression): after the solution is shown, three taps on "דלגי להבא" count as "three other
  discoveries", the riddle returns and gives 2 stars. Reopening the same card from the hub or shelf also starts with misses 0.
  Planned fix in knowledge-room.js: count only discoveries she read or answered, in a visit-local variable (not on `state`, which is saved).
- vocabulary / city and dictionary (wrong, same in live): a fill-in word that opens a quotation is printed lower-case:
  "A sign for new pupils says, “welcome to our class!”" (vocabulary-phrases.js prepareVisit: phrase.gap.replace('____', name)).
- vocabulary / city (weak, same in live): vocabulary-phrases.js line 123 Hebrew "כפת רגל רכה" should be "כף רגל רכה".
- vocabulary / dictionary examples (weak): 'curious' Hebrew "עקבות החיה מעוררות ... אותן" should be masculine ("מעוררים ... אותם").
- vocabulary / dictionary (weak, NOT verified in play): identical Hebrew meanings for different words: brown and heat "חום" (both band 1),
  fat and oil "שמן", ray and horn "קרן" (band 4), pedestal "כן", tablecloth "מפה", lip "שפה", sailor "מלח", fireplace "אח",
  induction "השראה". I had not yet read vocabulary-engine.js lines 180-216 to see whether two of them can meet in one choice card.
  Also nervous = "עצבני" (false friend, better "מתוח, לחוץ") and general = "גנרל" only.
- dialogue / speaking studio (weak, same in live): with no microphone the message is "ההקלטה נקטעה. אפשר לנסות שוב..." (only a
  refusal gets the access message; NotFoundError falls to the general one in dialogue-capture.js about line 146).
- Hebrew comics (weak, same in live): "#comics/<book>" without a page opens page 1 and moves the bookmark to 1.
- knowledge / detective case and time machine (proposal): completion stars are given after elimination or a clue (existed before).
- knowledge: the four corrected narrated texts (נבל, glacier body, "מי היה יכול לקרוא את מי?", "הַל האוס") are in the slice; their
  recordings may be stale (assets/guides/know-nat-glacier-river.3d3c1b80cc103315.mp3 is deleted in git status). Not checked.

## Passed in real play (Chromium)
Riddle rule screens at 390x844 and 320x568; time machine and case to the end at 844x390; city visits right / always wrong /
miss-hint-miss at three sizes; dictionary blocked and slow (early tap is carried out; after a failed load the kept tap is not
replayed, the next tap works); story file blocked then retried; reader word sheet, guessing game, studio open; express parcels 1-2.

## Not covered (phase 2 had just begun)
- The three-girls play of every game BEFORE and AFTER at 1440x900, 390x844, 844x390; quiet mode, reduced motion, keyboard only.
- Not played at all in AFTER: Italian beyond shelf and one page, mixed mode, reader settings/pages/saved phrases, express past
  parcel 2, vocabulary practice setup, dictionary search, lists, refresh in a visit, knowledge shelf and topic filter, feelings and
  middot paging, duo on a phone, Hebrew comic chapter ending and next chapter, lab puzzles.
- Content sample: about 200 dictionary words, 85 example sentences and 37 scenes read; the 72 city rows only partly judged;
  English and Italian story pages and post-office messages not sampled.
- Refused microphone (this machine has no audio device), Safari/WebKit, recordings by ear ('dove' now means the bird).
- The final report review2/languages-stories.json was NOT written. No browser tests were run on the working tree (8000).

## My tools and notes
/tmp/claude-0/s/332371888917/scratchpad/review2/languages-stories/ : drive.mjs (step runner), vplay.mjs (city visit player),
step files, records, screenshots, NOTES.txt.
