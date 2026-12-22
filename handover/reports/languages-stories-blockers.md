# Languages and stories: blockers (phase 1)

Written 2026-12-22 about 13:56 UTC by the independent reviewer of the two areas.

## Verdict: No blockers found

Nothing I found has to stop publication of the two areas. The second pass continues, and four smaller defects found so far are listed at the end; I am fixing them in the working tree.

## What I covered, and how

All browser work was done in Chromium against the frozen AFTER copy (port 8003), signed in through tests/signed-in-fixture.mjs. Screenshots were looked at, not only measured.

1. **Saved progress from the live version.** I played the live copy (port 8001, commit 841492b8) to produce real records: a city visit stopped at step 4 of 12, a personal word list with three entries (one dictionary word, two own words), three opened discoveries with one solved, one missed and two hearts, a knowledge bookmark, a Hebrew comic with a changed choice and two bookmarks, a talking comic at page 3 with a saved phrase, a nearly finished one, an Italian one, and one delivered parcel. I exported them with `AstroAccounts.load`, wrote them into the rebuilt copy with `AstroAccounts.save` after sign-in, reloaded, and opened every room at 390x844 and 844x390.
   - City: "עצרת בצעד 4 מתוך 12", the same card and answers return. Knowledge: shelf of 2, "המשך המשחק" opens the same discovery, the solved mark is on the right book. Hebrew comics: "להמשיך מעמוד 4" and "מעמוד 2", the choice is kept. Talking comics: the shelf links to page 3, `#dialogue/en/frame` opens page 3, the saved phrase is kept, the post office shows 1 of 8.
   - After the visit the vocabulary, knowledge and station records were byte-identical to the live ones; the comic and dialogue records differed only by the bookmarks that my own visit moved.
   - Note on the helper: I did not use the seed argument of tools/shot.mjs for any of this (it was fixed at 13:50). After the correction I repeated the whole check with an explicit reload after seeding; same result.
2. **Server acceptance.** Compared the fields the new code writes with `topFields` and the validators in api/src (protocol.js, dialogue-document.js, comic-document.js). The engine, dialogue-progress, comic-progress and knowledge-progress write the same fields and shapes as the live version (vocabulary-engine.js differs in two lines, neither about storage; dialogue-progress.js only gained two read-only helpers; knowledge-progress.js only sorts the favourites it returns). No new saved field.
3. **Social-story rule.** Read feelings-room.js, middot-experience.js and middot-duo.js completely, then played a feelings story twice, a middot story to its end and all three two-player experiments, and dumped localStorage, sessionStorage and the account record. Feelings stores only the neutral receipt `proofs["feel-<story>"] = ["reflection"]`, exactly as the live version does. Middot alone and together store nothing at all. The picks she makes live in memory of the open page only. No score, praise, count or host comment on a social choice appears on any screen I read; the ending shows what the other person does or says. The only confirmation in these rooms ("כן, את זה אפשר היה לראות או לשמוע") belongs to the reading question about what is written in the story, as in the live version.
4. **Mastery and stars.**
   - Riddles: first miss disables that answer and opens the discovery, nothing is recorded; second miss shows the solution; "לענות שוב" then gives "נכון! זכרת את התשובה" with no star and no solved mark; after a reload in between the count of misses is kept; the returned riddle answered alone gives the solved mark and 2 stars. A live bookmark left on the old "learn" screen is read as "solution already seen".
   - City: a hinted answer says "נכון, עם רמז" and gives no "כתבת בעצמך" mark; a girl who erred on every card ends with 0 of 12 and no word marked; a correct visit marks all three words. Post office: unchanged rules (dialogue-dispatch.js is identical).
5. **Start, play, finish.** City visit played to the results three times (always wrong at 390x844; correct at 844x390; miss, hint, miss at 320x568). Riddle flow at 390x844 and 320x568. Time machine and a detective case finished at 844x390, with a miss and a clue. Feelings at 390x844. Middot and the three two-player experiments at 844x390. Post office with two misses at 844x390. Talking comic reader, word sheet, guessing game and speaking studio at 390x844. Hebrew comic through a choice to the end of a chapter at 390x844.
6. **Loading in parts.** With the dictionary blocked the map still opens; the tap shows "המילון לא נטען. בדקי את החיבור ונסי שוב." with "לטעון שוב"; after the retry the next tap starts the visit. With the dictionary delayed 4 seconds an early tap on the dictionary is carried out when the words arrive. With a story file blocked: "הדפים לא הגיעו. בדקי את החיבור ונסי שוב." with a retry that opens the story.
7. **Speaking without a microphone.** The studio opens, the example and "בלי דיבור בביקור הזה" work, and a failed recording leaves the sheet usable. (This machine has no audio input, so a refused microphone could not be told apart from a missing one; see below.)
8. **Screens and errors.** Entry screens of all 13 routes at 1440x900, 390x844, 844x390 and 320x568: no page scroll, no text under 12px, no page error, no failed request. No page error in any of the play sessions above.
9. **Content.** The eight confirmed corrections are in the data (beat, dove, super, cord, court, thirteen look-alike meanings, capitals for weekdays and Roman, fill-in options read from the dictionary). All 24 feelings stories: the word that is marked after a miss is in the wrong sentence and not in the story. Area unit tests plus voice-catalog and station-narration on the frozen copy: 186 of 186 pass.

## Found so far, not blockers (being fixed in phase 2)

- **wrong, knowledge**: the riddle whose solution was shown "returns after three other discoveries", but three taps on "דלגי להבא" count as three discoveries. A girl can see the solution, skip three cards in a few seconds and collect the 2 stars. The live version gives the stars even faster (immediately after the solution), so this is not a regression, but it is weaker than the rule promises.
- **wrong, city**: when the missing word opens a quoted sentence the feedback prints it in lower case: “welcome to our class!” (same in the live version).
- **weak, speaking studio**: with no microphone at all the message is "ההקלטה נקטעה. אפשר לנסות שוב", which invites her to try again for ever (same in the live version).
- **weak, Hebrew comics**: an address without a page (`#comics/nitza`) opens page 1 and moves the bookmark there (same in the live version; the library itself links to the bookmarked page).

## Not seen in phase 1

Safari/WebKit, a real microphone and a real phone keyboard; the full sample of 150 words and sentences; keyboard-only, quiet mode and reduced motion; the Italian edition beyond its shelf, one story page and the post office map. These are in the second pass.
