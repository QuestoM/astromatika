# Trail fixes: handover (stopped by the lead before any repository edit)

## State
- Repository files edited by me: NONE. Nothing is half-edited, nothing to undo, no git changes.
- Scratch only: /tmp/claude-0/s/332371888917/scratchpad/trailfix/ (env.mjs and site.mjs pointing at the working tree, adapted reviewer scripts, screens-before.mjs, cycles.mjs, before-*.png).
- Stopped at: design finished for every finding, about to write code. Planned order: daily-trail.js, mergeStation, api/src/station-document.js + progress.js, trail-store.js, game-map.js/.css, tests.

## Reproduced on the current code (all fail as the reviewers said)
- 1 overnight2.mjs, staleopen.mjs. 2 clocks2.mjs (40 polls = 40 station writes). 3 oldtab.mjs (trail and level erased).
- 4 five.mjs, five2.mjs, five3.mjs. 5 typing-browser.mjs, market-browser.mjs, full.mjs (body). 6 repeat.mjs, targetstop.mjs.
- 7 knowledge-browser.mjs (one discovery finishes the stop), skip.mjs (rover 23 of 24 stages). 8 times12.mjs. 9 morse.mjs (39-43 steps).
- 10, 13, 14: screens-before.mjs (reason next to 3/5; empty status line; level button over text at 568x232 and 427x240, not at 480x320). 11 NOT measured yet: window.AstroVoice is frozen so my spy saw nothing, and the mouse hover preview replaced the rest screen (move the mouse away first).

## Design decided
- Format: stop {id,kind,from,done?:true}; trail {day,at,stops,kept?:true}. kept = she swapped, chose a level or worked on a stop. Validator accepts only these two optional fields with value true, still accepts {track,updatedAt}, still rejects unknown fields.
- mergeStation (self-contained, no new import): later day wins; same day: kept beats automatic, two kept: later at, two automatic: earlier at; done marks are joined; a done stop of the losing trail replaces a not-done stop of the winner, from the end.
- 3 server: in putProgress a station write with neither trail nor level keeps the stored trail and level (like legacyComic). Level removal always travels with a trail, because chooseLevel always plans.
- 1 trail-store: with no trail for today show an unsaved plan, call AstroAccounts.sync() (limit 2.5 s, once per scope and day per page), then adopt the synced trail or save the plan. Swap and level save at once. Dispatch 'academy-trail-updated' (game-map listens and refreshes) if the plan changed.
- 2: one automatic save per page per scope and day; after that show the page's own copy (memory + sessionStorage) and never save because of a poll. Never write automatically over a trail dated exactly tomorrow; a trail more than one day ahead counts as broken. Done marks are saved by todaysTrail and by a listener on 'academy-account-status' (marks only, never a plan).
- 4 five: from = max(start of day, every slot at, every practice seen and last.at). gained = slots closed after from + one practice round (run whole or closed with an answer after from, or 4 cards answered since). Open only when the latest draft is not free mode (fiveSummary(doc).last); link #five/resume or #five.
- 8 times: from = max(start of day, latest session at that is not later than now + 2 min). gained = closed sessions after from and not later than now + 2 min. trailProgress(trail, read, now); effective baseline max(from, startOfDay(day)) so hand-made from:0 still works.
- 7 rover/market: solved = seed - 1 - floor((min(seed, second proof seed) - 1 - first proof seed) / cycle) + solved. Cycles, measured by cycles.mjs: rover [3,6,6,4,4,6,4,3,4,4,4,6,5,7,6,6,5,5,6,6,6,6,5,6]; market 1-24 [119,167,83,71,17,61,16,16,16,71,71,77,4,4,6,5,5,7,4,6,5,5,5,6]. Guard the table with a test against the models. Knowledge: count distinct ids in explored + solved + proofs of kind timeline or case, without feel- ids.
- 5: market 'שתי הזמנות בדרך לכוכב' (first visit 'שתי הזמנות'), link to the resumeHref stage or the first stage without a star, room = sum(2 - proofs) >= 2. Typing: count stations practised, 'אימון בתחנה חדשה' (first 'אימון בתחנה אחת'), room 8. Body: 'סיור חדש אחד בגוף' or 'משלוח אחד במשחק החמצן' by tracks.body.resumeHref(doc), room 52. en/it: 'חמישה עמודים חדשים בסיפור שתבחרי', link to the first unseen page of the last started book, else the shelf. Knowledge: 'שתי תגליות חדשות', room 324 - seen >= 2.
- 6 interrupted(): per task open(doc). Science: last scene has a lesson not skipped/done or an unscored run; link '#area/<scene>/mission/next', never /target or the free route. Knowledge: checkpoint stage not finish/correct/learn and already acted on. Body: tour at step 1-3 or oxygen trail started. Typing: run in a station not yet practised. class-clock: a round in progress only, link '#class-clock'. en/it: started book with unread pages. Export stopHref(game, read) for game-map.
- 9 morse: need 8, 'שמונה תרגילים קצרים עם רוני'. work = lesson (completed ? 10000 : min(9999, sum of coached+timed+symbols+soundAndLight+light over phases)) + letter evidence (models+copies+mixed+choices+receive.clean+send.clean) + 8 x (completed + deliveries + certified).
- 12: planTrail gets avoid = stop ids of the previous saved trail (all kinds), used again only when nothing else fits. The promise is not strictly guaranteed, so the sentence becomes 'מחר יחכה לך כאן מסלול חדש. בינתיים כל המשחקים פתוחים.'
- 10: once gained > 0 show goal and progress without the reason. 11: rest cue 'trail-rest'; mountHome calls AstroVoice.setNarration({id:'trail-rest', auto:false}) on arrival. Proposed line: 'סיימת את המסלול של היום. מחר יחכה לך כאן מסלול חדש. בינתיים כל המשחקים פתוחים.' 13: write the new stop or level into .gm-status after refresh. 14: in @container game-stage (max-height:340px) move .gm-level out of the text. 15: 'מתי שרוצים' -> 'מתי שתרצי'.

## Next steps
1. Implement in the order above. Tests: tests/daily-trail.test.mjs (pass now to trailProgress; the merge test must expect the earlier automatic plan), tests/progress-merge.test.mjs, a new api/tests/station.test.js, tests/home-feature-play.mjs (wait for the trail save after the sync).
2. Rerun the scripts in trailfix/ (browser ones through tools/turn timeout 170 node ...), then screenshots at 390x844, 844x390, 320x568, 1280x720.
3. For the lead's report: the API must deploy before or with the client; voice line 'trail-rest'; typing has no deep link to a station; market and pizza orders after a star are not saved (market-room.js, pizza-room.js).
