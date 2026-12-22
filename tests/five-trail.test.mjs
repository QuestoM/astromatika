import test from 'node:test';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';
import { fiveTrailState, fiveRoute } from '../five-road.js';
import { stationOffer } from '../five-trail.js';
import { transferProblems } from '../math-transfer-lines.js';
import { fiveSummary } from '../five-progress.js';

const stops = state => fiveTrailState(state).flatMap(chapter => chapter.stops);

test('a single numbered trail covers every level and every locked preview leads to the correct gate', () => {
  const state = fiveSummary({});
  const route = stops(state);
  assert.deepEqual(route.map(stop => stop.title), fiveGames.flatMap(game => game.levels.map(level => level.title)));
  assert.equal(route.length, 18);
  assert.deepEqual(route.filter(stop => stop.recommended).map(stop => stop.number), [1]);
  for (const [i, stop] of route.entries()) {
    assert.equal(stop.number, i + 1);
    assert.equal(stop.locked, stop.level > 0);
    const target = fiveRoute(stop.href.slice(6).split('/'), state);
    assert.equal(target.screen, stop.locked ? 'jump' : 'game');
    assert.equal(target.game, stop.game);
    assert.equal(target.level, stop.level);
  }
});

test('placement moves the trail forward without adding completed stops or bypassing the next game', () => {
  const state = fiveSummary({placement:{growth:2},completed:{balance:[0,1,2],chance:[0,1,2]}});
  const route = stops(state);
  assert.equal(route.find(stop => stop.recommended).number, 18);
  assert.deepEqual(route.filter(stop => stop.done).map(stop => stop.number), [4,5,6,13,14,15]);
  assert.equal(route.at(-1).href, '#five/growth/play/3');
  assert.equal(route[7].locked, true);
  for (const [index, chapter] of fiveTrailState(state).entries()) {
    const page = String(1 + Math.floor(index / 3));
    assert.equal(fiveRoute(['map',page,chapter.game.id],state).selected, chapter.game);
  }
  assert.deepEqual(fiveRoute(['map','2'],state),{screen:'map',page:1});
  assert.deepEqual(fiveRoute(['map','1','growth'],state),{screen:'map',page:0});
});

test('checkpoints point to the practiced level, or the target of a placement challenge', () => {
  const state = fiveSummary({completed:{scale:[0]}});
  for (const [key, number] of [['scale/1/practice',11],['scale/1/placement',12],['scale/1/transfer',11],['scale/0/free',10]]) {
    const snap = {...state, last:key, drafts:{[key]:{}}};
    const [current] = stops(snap).filter(stop => stop.recommended);
    assert.equal(current.number, number);
    assert.equal(current.resume, true);
    assert.equal(current.href, '#five/resume');
    assert.equal(fiveRoute(['resume'],snap).mode,current.mode);
    assert.equal(current.locked, current.mode === 'placement');
  }
  const old = 'scale/0/placement', next = 'growth/0/practice';
  const route = stops({...state,last:old,drafts:{[old]:{},[next]:{}}});
  assert.equal(route.find(stop => stop.recommended).number,16);
  assert.equal(route[10].resume,false);
});

test('a station offers the step that fits what she has already done there', () => {
  const offer = (saved, number) => stationOffer(stops(fiveSummary(saved))[number-1]);
  const first = offer({},1);
  assert.deepEqual([first.action,first.href,first.state,first.again],['לשחק','#five/linear/play/1','פתוחה',undefined]);
  const locked = offer({},2);
  assert.deepEqual([locked.action,locked.href,locked.state],['לאתגר קפיצה','#five/linear/jump/2','אחרי תחנה 1']);
  const done = offer({completed:{linear:[0]}},1);
  assert.deepEqual([done.action,done.href,done.state],['לחידות מהחיים','#five/linear/transfer/1','מחכות שתי חידות']);
  assert.deepEqual(done.again,{href:'#five/linear/play/1',action:'לשחק שוב'});
  assert.equal(offer({completed:{linear:[0]},transfers:['linear/0/1']},1).state,'נשארה חידה אחת');
  const solved = offer({completed:{linear:[0]},transfers:['linear/0/0','linear/0/1']},1);
  assert.deepEqual([solved.action,solved.href,solved.again],['לשחק שוב','#five/linear/play/1',undefined]);
  // Stories of an unfinished level stay out of the way of its practice.
  assert.equal(offer({transfers:['linear/0/0']},1).action,'לשחק');
});

test('every station names its own game, question and recording, also at the end of the road', () => {
  const completed = Object.fromEntries(fiveGames.map(game => [game.id,[0,1,2]]));
  const transfers = transferProblems.map(({game,level,index}) => [game,level,index].join('/'));
  for (const saved of [{},{completed},{completed,transfers}]) {
    const route = stops(fiveSummary(saved));
    assert.equal(route.filter(stop => stop.recommended).length,1);
    for (const stop of route) {
      const {name,question,state,action,href,cue} = stationOffer(stop);
      for (const text of [name,question,state,action]) assert.match(text,/[א-ת]{2,}/);
      const target = fiveRoute(href.slice(6).split('/'),fiveSummary(saved));
      if (stop.mode === 'workshop') {
        assert.deepEqual([href,cue,stop.number],['#five/practice',undefined,18]);
      } else {
        assert.equal(target.game,stop.game);
        assert.equal(target.level,stop.level);
        assert.equal(cue,stop.game.id+'-'+stop.level);
      }
    }
  }
});
