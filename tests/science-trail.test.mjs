import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { physicsAccess, physicsLevels } from '../physics-progression.js';
import { initialScience } from '../science-engine.js';
import { science } from '../science-tracks.js';
import { scienceMapView } from '../science-voyage-map.js';
import { trailPoints, trailVoices } from '../science-trail.js';

const parts = {};
for (const field of ['physics','astronomy']) {
  const meta = science[field];
  const byId = new Map((await meta.load()).map(s => [s.id,s]));
  parts[field] = {meta, byId};
}

function view(field, data, focus) {
  const {meta,byId}=parts[field];
  const state=initialScience(data);
  return scienceMapView(field,['map','trail',focus],meta,byId,state,physicsAccess(state.scenes));
}
const stops=html => [...html.matchAll(/<button [^>]*data-stop="([^"]+)"[^>]*>/g)].map(([tag,id])=>({tag,id}));
const home=html => stops(html).filter(s=>s.tag.includes('data-home="true"')).map(s=>s.id);
const chosen=html => stops(html).filter(s=>s.tag.includes('aria-pressed="true"')).map(s=>s.id);
const sealed = {mastered:true,clean:[0,1]};

test('both route introductions match the recorded words and their own guide',async()=>{
  const sandbox={window:{}};
  runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url),'utf8'),sandbox);
  for (const {id,speaker,text} of Object.values(trailVoices)) {
    const clip=sandbox.window.AstroVoiceLines[id];
    assert.equal(clip?.speaker,speaker,id);
    assert.equal(clip.text,text,id);
  }
});

test('every station is present exactly once and in its own illustrated chapter',()=>{
  for (const field of ['physics','astronomy']) {
    const {meta,byId}=parts[field];
    const {html,voice}=view(field,{});
    const ordered=field==='physics'?physicsLevels:meta.groups;
    const marks=stops(html);
    assert.deepEqual(marks.map(p=>p.id),ordered.flatMap(c=>c.ids));
    assert.equal(new Set(marks.map(p=>p.id)).size,byId.size);
    assert.equal(marks.length,byId.size);
    assert.equal(voice,trailVoices[field]);
    assert.deepEqual(home(html),[meta.first]);
    assert.deepEqual(chosen(html),[meta.first]);
    if (field==='astronomy') for(const mark of marks) assert.ok(mark.tag.includes('data-play="#astronomy/'+mark.id+'"'));
    assert.equal(html.match(/class="tr-land"/g).length,ordered.length);
  }
});

test('a locked stop can be inspected but never receives a launch link or saved mode',()=>{
  const data={last:'free-fall',lastMode:'mission',scenes:{'free-fall':{run:{scored:false}}}};
  const {html}=view('physics',data,'free-fall');
  assert.deepEqual(home(html),['inertia']);
  assert.deepEqual(chosen(html),['free-fall']);
  assert.equal(stops(html).filter(s=>s.tag.includes('data-play=')).length,physicsLevels[0].ids.length);
  assert.doesNotMatch(html,/#physics\/free-fall/);
  assert.match(html,/עוד חותם אחד לפתיחה/);
  data.scenes.inertia=sealed;
  const opened=view('physics',data).html;
  assert.deepEqual(home(opened),['free-fall']);
  assert.match(opened,/data-play="#physics\/free-fall\/mission"/);
  assert.match(opened,/data-stop="inertia"[^>]*data-earned="true"/);
});

test('the guide follows the next open chapter or unfinished observation. Invalid deep links fall back to it',()=>{
  const entries = Object.fromEntries(physicsLevels[0].ids.slice(0,3).map(id=>[id,sealed]));
  const start=view('physics',{scenes:entries},'not-an-instrument').html;
  assert.deepEqual(chosen(start),['force-mass']);
  const sky=view('astronomy',{last:'transit',scenes:{transit:{lesson:{phase:'landmark'}}}}).html;
  assert.deepEqual(home(sky),['transit']);
  assert.deepEqual(chosen(sky),['transit']);
  const wander=view('physics',{scenes:entries},'inertia').html;
  assert.deepEqual(chosen(wander),['inertia']);
  assert.deepEqual(home(wander),['force-mass']);
});

test('the route grows with the catalogue and retains clear touch and label spacing',()=>{
  for (const count of [8,30,180]) for (const [w,h] of [[305,216],[542,154],[980,420],[1270,549]]) {
    const {points,total}=trailPoints(count,w,h,61,64);
    assert.equal(points.length,count);
    assert.ok(total>w);
    for (let i=0;i<count;i++) {
      assert.ok(points[i].x>=48&&points[i].x<=total-48);
      assert.ok(points[i].y>=61&&points[i].y<=h-64);
      if (i>0) assert.ok(points[i-1].x-points[i].x>=99);
    }
  }
});
