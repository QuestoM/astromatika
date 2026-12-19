import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { books, image } from '../dialogue-books.js';
import { practiceCard, practiceRound } from '../dialogue-drills.js';
import { deliveryScript } from '../dialogue-express.js';
import { districts, message } from '../dialogue-deliveries.js';
import { deliveryKey, dispatchStatus, rotateChoices, updateAttempt } from '../dialogue-dispatch.js';
import { dialogueKey, mergeDialogueProgress, readDeliveries, recordDelivery } from '../dialogue-progress.js';
import { mergeProgressKey } from '../progress-merge.js';
import { validateDoc } from '../api/src/protocol.js';

test('automatic mail narration keeps actors in display order and reserves unrecorded Hebrew for deliberate listening',()=>{
  const prompt={job:'מה לשלוח?',tip:'חפשי את הגביע.'};
  const ordinal=id=>({src:id+'.mp3'});
  const pictures=deliveryScript({...prompt,kind:'parcel'},[{text:'כוס'},{text:'גביע'}],true,ordinal);
  assert.deepEqual(pictures.recordings,[]);
  assert.equal(pictures.deviceText,'מה לשלוח? חפשי את הגביע. אפשרות ראשונה. כוס. אפשרות שנייה. גביע.');
  for(const lang of ['en','it']) {
    const {id,jobs}=districts[0];
    const task=jobs.at(-1);
    const options=task.choices.slice(1).reverse().map(c=>message(lang,id,c));
    const reply=deliveryScript(task,options,true,ordinal);
    assert.deepEqual(reply.recordings.map(item=>item.src),['choice-1.mp3',options[0].src,'choice-2.mp3',options[1].src]);
    assert.equal(reply.deviceText,task.job+' '+task.tip);
    assert.equal(deliveryScript(task,options,false,ordinal).deviceText,task.job);
  }
});

test('every delivery uses its own comic, original artwork and recorded lines in both editions',()=>{
  assert.equal(districts.length,6);
  assert.equal(new Set(districts.map(d=>d.id)).size,districts.length);
  const present=src=>assert.ok(existsSync(new URL('../'+src,import.meta.url)),src);
  const goals=new Set();
  for(const {id,jobs,cover} of districts) {
    present(image(id,cover));
    assert.equal(jobs.length,8);
    jobs.forEach((job,i)=>{
      assert.equal(job.kind,i<4?'parcel':'reply');
      assert.equal(job.choices.length,i===4?2:3);
      assert.equal(new Set(job.choices).size,job.choices.length);
      for(const line of [job.job,job.tip,job.payoff])assert.match(line,/[א-ת]/);
      assert.ok(!goals.has(job.job),job.job);goals.add(job.job);
      for(const lang of ['en','it']) {
        const order=message(lang,id,job.request);
        assert.ok(order.name && order.text);
        const heard=new Set();
        for(const ref of [job.request,...(i<4?[]:job.choices)]) {
          const mail=message(lang,id,ref);
          present(mail.src);
          present(image(id,mail.page));
          assert.equal(typeof books[lang][id].pages[mail.page-1].alt,'string');
          if(ref===job.request)continue;
          assert.ok(!heard.has(mail.text),mail.text);
          heard.add(mail.text);
        }
      }
      const first=rotateChoices(job.choices,i,1,id);
      assert.deepEqual(first,rotateChoices(job.choices,i,1,id));
      assert.notEqual(first.indexOf(job.choices[0]),rotateChoices(job.choices,i,2,id).indexOf(job.choices[0]));
    });
  }
});

test('a delivery session survives leaving before a reply, a second try and an offline merge',t=>{
  let doc={};
  const previous=globalThis.window;
  globalThis.window={AstroAccounts:{
    confirmedProgress:k=>k===dialogueKey?{}:null,
    load:k=>structuredClone(doc),
    save(k,d){assert.equal(k,dialogueKey);validateDoc('dialogue',d);doc=structuredClone(d);},
  }};
  t.after(()=>{if(!previous)delete globalThis.window;else globalThis.window=previous;});
  const action=(n,a)=>recordDelivery('en','runway',n,a);
  const status=()=>dispatchStatus(readDeliveries('en'),'runway');
  for(let i=0;i<8;i++) {
    const route=action(i,'start');
    const key=deliveryKey('runway',i);
    assert.equal(route[key].help,i===0||i===4?2:0);
    if(i===1||i===6) {
      const before=action(i,2);
      assert.equal(status().pending,i);
      assert.deepEqual(action(i,'start'),before);
    }
    if(i===2)action(i,'hint');
    action(i,'sent');
  }
  assert.deepEqual(status(),{next:0,delivered:8,stamped:false,solo:[1,2],pending:-1});
  const partial=doc;
  const review=action(0,'start');
  assert.equal(review['runway-1'].help,0);
  assert.equal(review['runway-1'].round,2);
  action(0,'sent');
  assert.equal(status().stamped,true);
  assert.deepEqual(readDeliveries('it'),{});
  const other=structuredClone(partial);
  other.routes.it={...other.routes.en};
  const merged=mergeProgressKey(dialogueKey,partial,doc,other);
  validateDoc('dialogue',merged);
  assert.deepEqual(merged,mergeDialogueProgress(other,doc));
  assert.equal(dispatchStatus(merged.routes.en,'runway').stamped,true);
  assert.equal(dispatchStatus(merged.routes.it,'runway').stamped,false);
});

test('only valid delivery IDs and counters may be saved, never recordings or transcripts',()=>{
  const value=updateAttempt(undefined,2,'start',17);
  const check=(key,data)=>validateDoc('dialogue',{books:{},routes:{it:{[key]:data}}});
  check('radio-3',value);
  for(const forged of [{...value,at:0},{...value,round:0},{...value,help:3},{...value,miss:4},
    {...value,done:true},{...value,best:3},{...value,words:'private'}])
    assert.throws(()=>check('radio-3',forged));
  for(const bad of ['radio-0','radio-9','invented-1'])assert.throws(()=>check(bad,value));
});
test('optional between-delivery practice uses distinct voiced scenes of the same skill in EN and IT',()=>{
  const seen=new Set();
  for(const {id,jobs} of districts) {
    jobs.forEach(({kind},index)=>{
      const cycle=[0,1,2].map(turn=>practiceCard(id,index,turn));
      assert.equal(new Set(cycle.map(task=>task.request)).size,3);
      assert.equal(practiceCard(id,index,3),cycle[0]);
      const position=turn=>{
        const {choices}=practiceCard(id,index,turn);
        return rotateChoices(choices,index,practiceRound(turn),id).indexOf(choices[0]);
      };
      for(let turn=0;turn<9;turn++){
        assert.notEqual(position(turn),position(turn+1));
        assert.notEqual(position(turn),position(turn+3));
      }
      for(const task of cycle){
        assert.equal(task.kind,kind);
        assert.ok(!jobs.some(job=>job.request===task.request));
        assert.equal(new Set(task.choices).size,3);
        seen.add(task);
        for(const lang of ['en','it']) {
          const clips=[task.request,...(kind==='reply'?task.choices:[])].map(ref=>message(lang,id,ref));
          assert.equal(new Set(clips.map(clip=>clip.text)).size,clips.length);
          for(const clip of clips) {
            assert.ok(clip.text?.trim());
            assert.ok(existsSync(new URL('../'+clip.src,import.meta.url)),clip.src);
          }
        }
      }
    });
  }
  assert.equal(seen.size,36);
});
