import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { areas, gamesIn, gameHref, recentMathMission, tracks } from '../catalog.js';
import { library as stories } from '../dialogue-catalog.js';
import { dialogueKey } from '../dialogue-progress.js';
import { fiveGames } from '../five-curriculum.js';
import { browseHref, directory, parentOf, playModes, searchEntries } from '../game-directory.js';
import { mapSelection, rememberReading } from '../game-map.js';
import { homeFeatureVoiceLines } from '../home-worlds.js';

function snapshot(docs = {}) {
  const read = key => docs[key] || {};
  const groups = directory(read);
  const cards = groups.flatMap(group => group.games);
  const results = groups.flatMap(group => searchEntries(group, read));
  return { groups, cards, results, card: id => cards.find(game => game.id === id) };
}
const mathSnapshot = math => snapshot({[tracks.math.storage]:math});
const resumable = games => games.filter(game => game.resumeHref).map(game => game.id).sort();

test('each saved game, story, free play game and daily challenge has one home subject', () => {
  const { groups, cards, card } = snapshot();
  assert.equal(new Set(groups.map(group => group.id)).size, groups.length);
  assert.deepEqual(cards.map(game => game.id).sort(),
    [...Object.keys(tracks), 'en', 'it', 'daily', 'comics', 'feelings', 'middot', 'sky', 'cat', 'reef'].sort());
  assert.equal(new Set(cards.map(game => game.href)).size, cards.length);
  assert.deepEqual(resumable(cards), []);
  for (const group of groups) {
    assert.ok(group.games.length && areas.some(area => area.id === group.host), group.id);
    for (const game of group.games) {
      assert.equal(parentOf(game.id).id, group.id);
      assert.equal(game.subject, group.title);
      assert.ok(game.title && game.description && game.cue && game.keywords, game.id);
      assert.ok(existsSync(new URL('../assets/'+game.cover, import.meta.url)), game.cover);
      assert.ok(playModes.some(mode => mode.id === game.mode), game.id);
      if (tracks[game.id]) assert.equal(game.href, tracks[game.id].href);
    }
  }
  assert.equal(card('market').subject, 'חיי היום־יום');
  assert.equal(card('rover').subject, 'תכנות ותקשורת');
  assert.equal(card('daily').href, './math.html?mode=daily');
  assert.equal(card('comics').href, '#comics');
  assert.equal(card('en').href, '#dialogue/en');
  assert.equal(card('it').href, '#dialogue/it');
});

test('free play has its own search mode and no saved learning track', () => {
  const { groups, results } = snapshot();
  const arcade = groups.find(group => group.id === 'arcade');
  assert.equal(arcade.title, 'משחקי אקשן');
  assert.equal(arcade.host, 'skills');
  assert.deepEqual(arcade.games.map(game => game.id), ['sky', 'cat', 'reef']);
  assert.deepEqual(results.filter(game => game.mode === 'action'), arcade.games);
  for (const game of arcade.games) {
    assert.equal(game.href, '#arcade/' + game.id);
    assert.equal(game.cue, 'arcade-' + game.id);
    assert.equal(game.track, undefined);
    assert.equal(game.resumeHref, '');
  }
});

test('the map opens on today’s trail and leads back to a story left halfway only in the same learner’s tab', t => {
  let user = 'a';
  const tab = new Map(), records = {a:{}, b:{}};
  globalThis.window = {AstroAccounts:{scope:()=>user,load:key=>records[user][key] || {},save:(key,value)=>{records[user][key]=value;},
    confirmedProgress:key=>records[user][key]}};
  globalThis.history = {state:null};
  globalThis.sessionStorage = {
    setItem:(key,value)=>tab.set(key,value), getItem:key=>tab.get(key), removeItem:key=>tab.delete(key),
  };
  t.after(() => { delete globalThis.window; delete globalThis.history; delete globalThis.sessionStorage; });
  const first = mapSelection([]);
  assert.equal(first.topic.id, 'today');
  assert.equal(first.game, first.topic.games[0]);
  assert.equal(first.topic.games.length, 3);
  assert.deepEqual(mapSelection([]).topic.games.map(game => game.id), first.topic.games.map(game => game.id), 'the plan is stored once a day');
  // When the three stops are behind her, the narrator says what the screen says and not the welcome.
  const station = records.a['astromatika.station.v1'], finish = stop => ({...stop, done:true});
  records.a['astromatika.station.v1'] = {...station, trail:{...station.trail, stops:station.trail.stops.map(finish)}};
  const rest = mapSelection([]).game, line = homeFeatureVoiceLines.find(cue => cue.id === rest.cue);
  assert.equal(line?.text, rest.title + '. ' + rest.description);
  records.a['astromatika.station.v1'] = station;
  // Free play has no unfinished mission. It stays one press away in its own subject.
  rememberReading('arcade/reef');
  assert.equal(mapSelection([]).topic.id, 'today');
  assert.equal(mapSelection(['arcade']).game.id, 'reef');
  assert.equal(mapSelection(['arcade','cat']).game.id, 'cat');
  records.a['astromatika.comics.v1'] = {choices:{}, bookmarks:{kepler:7}, lastBook:'kepler'};
  rememberReading('comics/kepler/7');
  const back = mapSelection([]);
  assert.equal(back.game.id, 'comics');
  assert.equal(back.game.resumeHref, '#comics/kepler/7');
  assert.equal(back.topic.games.length, 4, 'the three stops stay beside the open story');
  user = 'b';
  assert.equal(mapSelection([]).topic.games.length, 3);
  assert.equal(mapSelection(['skills']).game.id, 'rover');
});

test('search across all subjects retains every destination and expands the math map to its four planets once', () => {
  const { cards, results } = snapshot();
  const planets = areas.flatMap(gamesIn).filter(game => Number.isInteger(game.world));
  assert.deepEqual(results.map(game => game.href).sort(),
    [...cards.filter(game => game.id !== 'math').map(game => game.href), ...planets.map(gameHref)].sort());
  assert.equal(new Set(results.map(game => game.id)).size, results.length);
  assert.deepEqual(resumable(results), []);
  for (const lang of ['it','en']) {
    const game = results.find(game => game.id === lang);
    for (const story of stories) assert.ok(game.stories.includes(story.he), story.id);
  }
  assert.equal(browseHref(), '#games');
  assert.equal(browseHref('', 'practice'), '#games/all/practice');
  assert.equal(browseHref('math'), '#games/math');
  assert.equal(browseHref('skills','puzzle'), '#games/skills/puzzle');
});

test('a saved basket and a shared research record only mark the games actually in progress', () => {
  const { cards, results, card } = snapshot({
    [tracks.market.storage]: {slots:{4:{at:1, seed:1, draft:[1,0], assisted:true, solved:false, proofs:[]}}},
    [tracks['class-clock'].storage]: {runs:{'class-clock':{index:1}}},
  });
  for (const list of [cards,results]) assert.deepEqual(resumable(list), ['class-clock','market']);
  assert.equal(card('market').href, '#market');
  assert.equal(card('market').resumeHref, '#market/4');
});

test('planet and field progress stay separate and only the current planet offers to continue', () => {
  const { results, card } = mathSnapshot({
    completed:{'2-0':true,'2-1':true,'2-0-field':true,'3-3-field':true,'2-4':false,'2-6':true},
    drafts:{'2-2-field':{seed:11, updatedAt:2}}, lastMission:'2-2-field',
  });
  assert.match(card('math').note, /4 מתוך 48/);
  assert.deepEqual(resumable(results), ['machines']);
  const planet = id => results.find(game => game.id === id);
  assert.equal(planet('machines').resumeHref, './math.html?mode=resume');
  assert.match(planet('machines').note, /2\/6.*1\/6/);
  assert.match(planet('routes').note, /0\/6.*1\/6/);
  assert.equal(planet('sequences').note, '');
});

test('at local midnight yesterday’s challenge stops being resumable and an older planet draft reappears', t => {
  t.mock.timers.enable({apis:['Date'], now:new Date(2026, 8, 4, 23, 59, 59, 999).getTime()});
  const daily = {id:'run', seed:20260904, day:'2026-09-04', updatedAt:10};
  const state = {lastMission:'daily', drafts:{daily,'0-2':{seed:55, updatedAt:8}}};
  assert.deepEqual(resumable(mathSnapshot(state).cards), ['daily']);
  assert.deepEqual(resumable(mathSnapshot(state).results), ['daily']);
  assert.equal(recentMathMission({drafts:{daily:{seed:20260904}}}), 'daily');
  assert.equal(recentMathMission({...state, awards:{run:{score:50,mode:'daily'}}}), '0-2');
  assert.equal(recentMathMission({lastMission:'daily'}), null);
  t.mock.timers.tick(1);
  const expired = {lastMission:'daily', drafts:{daily}};
  assert.equal(tracks.math.summary(expired).resume, false);
  assert.equal(tracks.math.resumeHref(expired), './math.html');
  assert.deepEqual(resumable(mathSnapshot(expired).cards), []);
  assert.deepEqual(resumable(mathSnapshot(state).cards), ['math']);
  assert.deepEqual(resumable(mathSnapshot(state).results), ['sequences']);
});

test('reading resumes by language at the most recently opened unfinished story', () => {
  const [a,b,c] = stories;
  const {card,cards} = snapshot({[dialogueKey]:{books:{
    ['it-'+a.id]:{page:7, seen:[7], at:10},
    ['en-'+a.id]:{page:5, seen:[5], at:1},
    ['en-'+b.id]:{page:2, seen:[1,2], at:3},
    ['en-'+c.id]:{page:c.pages, seen:Array.from({length:c.pages}, (_,i)=>i+1), at:5},
  }}});
  assert.deepEqual(resumable(cards), ['en','it']);
  assert.equal(card('it').resumeHref, '#dialogue/it/'+a.id+'/7');
  assert.equal(card('en').resumeHref, '#dialogue/en/'+b.id+'/2');
  assert.ok(card('en').note.includes(b.he));
});

test('a comic resumes the last book, its actual chapter art and page from both entry points', async () => {
  const { comicKey } = await import('../comic-progress.js');
  const { stories } = await import('../comic-shelf.js');
  for (const [id,{book}] of Object.entries(stories)) {
    const { card, results } = snapshot({[comicKey]:{lastBook:id,bookmarks:{kepler:25,[id]:49}}});
    for (const tile of [card('comics'), results.find(g=>g.id==='comics')]) {
      assert.equal(tile.href, '#comics');
      assert.equal(tile.resumeHref, '#comics/'+id+'/49');
      assert.equal(tile.note, book.title+' · עמוד 49');
      assert.ok(tile.stories.includes(book.title));
      assert.equal(tile.cover, 'comic/'+id+'-10.webp');
      assert.ok(existsSync(new URL('../assets/'+tile.cover, import.meta.url)));
    }
  }
  for (const [id,page] of [['kepler',51],['made-up',2],['nitza','4']])
    assert.equal(snapshot({[comicKey]:{lastBook:id,bookmarks:{[id]:page}}}).card('comics').resumeHref, '');
});

test('a game is found by the name of whoever opens it', async () => {
  const window = {};
  runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), {window});
  const names = {kepler:'קפלר', roni:'רוני', nitza:'ניצה', lyra:'לירה', luma:'לומה', pip:'פיפ'};
  const { results } = snapshot();
  for (const game of results) {
    const speaker = window.AstroVoiceLines[game.cue]?.speaker;
    assert.ok(names[speaker], game.id + ' is opened by a member of the crew');
    const found = Object.values(names).filter(name => game.keywords.split(' ').includes(name));
    assert.deepEqual(found, [names[speaker]], game.id + ' is opened by ' + speaker);
  }
});

test('names on the screen are search words, and a shared word does not outrank what a game is about', () => {
  const { results, card } = snapshot();
  const game = id => results.find(item => item.id === id);
  for (const room of fiveGames) assert.ok(game('five').stories.includes(room.title), room.title);
  assert.ok(game('morse').keywords.includes('תחנת הקשר') && game('typing').keywords.includes('תא הטייס'));
  // A planet keeps its name on the tile. The search reads the name without the word all four share.
  for (const planet of ['sequences', 'operators', 'machines', 'routes']) {
    assert.match(game(planet).title, /^כוכב /);
    assert.equal('כוכב ' + game(planet).searchTitle, game(planet).title);
    assert.ok(game(planet).stories.split(' ').includes('כוכב'));
    assert.ok((game(planet).keywords + ' ' + game(planet).stories).includes('חשבון'), planet + ' is found by חשבון');
  }
  assert.equal(card('math').searchTitle, undefined, 'the home card of the maths map is not a search entry');
  // The foreign comics are found by "סיפורים" and "עברית" after the Hebrew stories.
  for (const id of ['en', 'it']) {
    assert.ok(!game(id).keywords.includes('סיפור') && game(id).stories.includes('סיפורים') && game(id).stories.includes('עברית'));
    for (const story of stories) assert.ok(game(id).stories.includes(story.he));
  }
  assert.ok(game('comics').keywords.includes('סיפורים') && game('comics').keywords.includes('לקרוא'));
  assert.ok(!game('class-clock').keywords.split(' ').includes('לקרוא') && game('class-clock').stories.includes('לקרוא'));
});
