import test from 'node:test';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';
import { fiveRoute, fiveTaskHref, highestFiveLevel, nextFiveTask } from '../five-road.js';
import { fiveTrack } from '../five-track.js';
import { fiveSummary } from '../five-progress.js';
import { areas, catalogRoute, gameHref, gamesIn, tracks } from '../catalog.js';

const fresh = fiveSummary({});
test('the academy has a discoverable road and preserves the four original planet destinations', () => {
  const games = areas.flatMap(gamesIn);
  assert.deepEqual(games.filter(g => g.track === 'five').map(gameHref), ['#five']);
  assert.equal(catalogRoute(['area','thinking','math','five']).destination,'#five');
  assert.equal(tracks.five,fiveTrack);
  assert.equal(fiveTrack.total,18);
  assert.deepEqual(games.filter(g => g.track === 'math').map(gameHref), [0,1,2,3].map(i=>'./math.html?world='+i));
});

test('new explorers can enter any foundation or free lab, choose a higher placement, and never bypass a locked practice or transfer', () => {
  for (const {id} of fiveGames) {
    assert.equal(highestFiveLevel(fresh,id),0);
    assert.equal(fiveRoute([id,'free'],fresh).mode,'free');
    assert.equal(fiveRoute([id,'play','1'],fresh).mode,'practice');
    assert.equal(fiveRoute([id,'transfer','1'],fresh).screen,'transfer');
    for (const n of [2,3]) {
      for (const action of ['play','transfer','jump']) {
        assert.equal(fiveRoute([id,action,String(n)],fresh).screen,'jump');
      }
      const placement = fiveRoute([id,'placement',String(n)],fresh);
      assert.equal(placement.mode,'placement');
      assert.equal(placement.level,n-2);
    }
    for (const invalid of ['0','4','01','x'])
      assert.equal(fiveRoute([id,'play',invalid],fresh).screen,'levels');
  }
});

test('placement unlocks that game through the tested tier without labeling earlier levels as passed', () => {
  const placed=fiveSummary({placement:{balance:2},completed:{graph:[0]}});
  assert.deepEqual(placed.completed,{graph:[0]});
  assert.equal(highestFiveLevel(placed,'balance'),2);
  assert.equal(highestFiveLevel(placed,'graph'),1);
  assert.equal(highestFiveLevel(placed,'linear'),0);
  for (let n=1; n<=3; n++) {
    assert.equal(fiveRoute(['balance','play',String(n)],placed).screen,'game');
    assert.equal(fiveRoute(['balance','transfer',String(n)],placed).screen,'transfer');
  }
  assert.equal(fiveRoute(['balance','placement','3'],placed).screen,'levels');
  assert.equal(fiveTrack.summary({placement:{balance:2}}).done,0);
});

test('all supported checkpoint kinds resolve to the correct game and tier', () => {
  const state=fiveSummary({completed:{scale:[0]}});
  for (const [mode,lv,target] of [['practice',1,'play/2'],['free',0,'free'],['placement',1,'placement/3'],['transfer',1,'transfer/2']]) {
    assert.equal(fiveTaskHref('scale',lv,mode),'#five/scale/'+target);
    const resumed=fiveRoute(['resume'],{...state,last:'scale/'+lv+'/'+mode});
    assert.equal(resumed.game.id,'scale');
    assert.equal(resumed.level,lv);
    assert.equal(resumed.mode,mode);
    assert.equal(resumed.screen,mode==='transfer'?'transfer':'game');
  }
  assert.equal(fiveRoute(['resume'],fresh).screen,'map');
  assert.equal(fiveRoute(['resume'],{...fresh,last:'missing/0/free'}).screen,'map');
});


test('the map starts a foundation, follows earned chapters, and skips a superseded placement draft', () => {
  assert.equal(nextFiveTask(fresh).href,'#five/linear/play/1');
  assert.equal(nextFiveTask(fiveSummary({completed:{graph:[0]}})).href,'#five/graph/play/2');
  assert.equal(nextFiveTask(fiveSummary({placement:{balance:2}})).href,'#five/balance/play/3');
  assert.equal(nextFiveTask(fiveSummary({placement:{balance:2},completed:{balance:[2]}})).href,'#five/balance/play/1');
  const oldPlacement = 'balance/0/placement', free = 'scale/0/free';
  const state = {...fresh, placement:{balance:1}, last:oldPlacement, drafts:{[oldPlacement]:{}, [free]:{}}};
  assert.equal(nextFiveTask(state).href,'#five/scale/free');
  assert.equal(nextFiveTask({...state,last:free}).href,'#five/resume');
});

test('after the last level the road leads through every open story and then to the workshop', () => {
  const completed = Object.fromEntries(fiveGames.map(game => [game.id,[0,1,2]]));
  const every = fiveGames.flatMap(game => [0,1,2].flatMap(level => [0,1].map(index => [game.id,level,index].join('/'))));
  const after = transfers => nextFiveTask(fiveSummary({completed,transfers}));
  assert.equal(after([]).href,'#five/linear/transfer/1');
  assert.equal(after(['linear/0/0']).href,'#five/linear/transfer/1','one of the two stories is still waiting');
  assert.equal(after(['linear/0/0','linear/0/1']).href,'#five/linear/transfer/2');
  for (const missing of every) {
    const [id,level] = missing.split('/');
    const next = after(every.filter(key => key !== missing));
    assert.equal(next.href,'#five/'+id+'/transfer/'+(Number(level)+1));
    assert.equal(fiveRoute(next.href.slice(6).split('/'),fiveSummary({completed})).screen,'transfer');
  }
  assert.deepEqual([after(every).mode,after(every).href],['workshop','#five/practice']);
  // A level that is not finished comes before any story.
  const unfinished = {...completed, chance:[0,1]};
  assert.equal(nextFiveTask(fiveSummary({completed:unfinished})).href,'#five/chance/play/3');
});
