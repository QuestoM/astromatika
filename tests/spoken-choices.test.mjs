import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { spokenChoices } from '../spoken-choices.js';

const player = await readFile(new URL('../academy-voice.js',import.meta.url),'utf8');
function setup(mp3='probably') {
  let audio,muted=false;
  const calls=[], timers=new Map(), cursor=[];
  const document={documentElement:{dataset:{}},addEventListener(){}};
  class Audio {
    constructor(){audio=this;}
    canPlayType(type){assert.equal(type,'audio/mpeg');return mp3;}
    play(){ this.paused=false; this.currentTime=0; this.onplaying?.(); return Promise.resolve(); }
    pause(){this.paused=true;}
  }
  const voice=(lang)=>({lang,localService:true});
  const handlers={};
  const window={
    speechSynthesis:{getVoices:()=>[voice('he-IL'),voice('en-US')],speak:msg=>calls.push(msg),cancel(){}},
    SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
    AstroVoiceLines:{
      story:{src:'story.mp3',text:'רוח חזקה'},
      pick:{src:'options.mp3',text:'בחרי איך להמשיך',marks:[2,5]},
      'city-pip-wave':{src:'word.mp3',text:'wave'}
    },
    AstroChoiceCursor:{mark:(i,n,id)=>cursor.push([i,n,id]),clear:()=>cursor.push(null)},
    addEventListener(type,fn){handlers[type]=fn;},dispatchEvent(){}
  };
  runInNewContext(player,{
    window, document, Audio, SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,
    localStorage:{getItem:()=>muted?'1':null}, Event, CustomEvent, customElements:{define(){}}, HTMLElement:class{},
    setTimeout(fn,ms){timers.set(fn,ms);return fn;}, clearTimeout(fn){timers.delete(fn);}
  });
  function advance(ms){
    const match=[...timers].find(([,delay])=>ms===delay);
    assert.ok(match,'Expected a pause of '+ms+' ms');
    timers.delete(match[0]);
    match[0]();
  }
  return {mute:()=>{muted=true;handlers.storage({key:'astromatika.audio.muted.v1',newValue:'1'});},voice:window.AstroVoice,calls,audio,cursor,timers,advance,handlers};
}

test('a fresh player retries only the blocked screen, and only on a real gesture',async()=>{
  const {voice,audio,advance,handlers,mute}=setup();
  assert.equal(voice.follow,true);
  const attempt=audio.play.bind(audio);
  audio.play=async()=>{throw Object.assign(new Error(),{name:'NotAllowedError'});};
  voice.setNarration({id:'story'});
  advance(125);
  await Promise.resolve();
  assert.equal(voice.active,false);
  assert.equal(voice.notice,'');
  audio.play=attempt;
  const gesture={isTrusted:true,target:{closest:()=>false}};
  handlers.click({...gesture,isTrusted:false});
  assert.equal(voice.active,false);
  handlers.click(gesture);
  assert.equal(audio.src,'story.mp3');
  assert.equal(voice.active,true);
  audio.onended();
  handlers.click(gesture);
  assert.equal(voice.active,false,'already read this page');
  let blocked, runs=0;
  voice.setNarration({id:'reader',perform:(_audio,_done,retry)=>{blocked=retry;runs++;}});
  advance(125);
  blocked();
  handlers.keydown({...gesture,key:'Tab'});
  assert.equal(runs,2);
  blocked();
  voice.setNarration({id:'silent-game',silent:true});
  handlers.click(gesture);
  assert.equal(runs,2);
  voice.setNarration({id:'reader-again',perform:(_audio,_done,retry)=>{blocked=retry;runs++;}});
  advance(125);
  blocked();
  mute();
  handlers.click(gesture);
  assert.equal(runs,3);
  assert.equal(voice.active,false);
});

test('Hebrew option prompts preserve the order, a real question mark, and decimal values',()=>{
  assert.equal(spokenChoices(['עוד סיבוב?','3.5 מטרים','שתי שניות!'],'בחרי איך להמשיך'),
    'בחרי איך להמשיך. אפשרות ראשונה. עוד סיבוב? אפשרות שנייה. 3.5 מטרים. אפשרות שלישית. שתי שניות!');
});

test('device speech separates the task, ordinals and choices and forgets them on navigation',()=>{
  const {voice,calls,cursor,advance,timers}=setup();
  voice.setNarration({id:'q',speaker:'pip',text:spokenChoices(['rain','sun'],'בחרי את המילה')});
  voice.play();
  assert.equal(calls[0].text,'בחרי את המילה.');
  calls[0].onend(); advance(430);
  assert.equal(calls[1].text,'אפשרות ראשונה.');
  assert.deepEqual(cursor.at(-1),[0,2,'q']);
  calls[1].onend(); advance(220);
  assert.equal(calls[2].text,'rain.');assert.equal(calls[2].lang,'en-US');
  calls[2].onend(); advance(430);
  assert.equal(calls[3].text,'אפשרות שנייה.');assert.equal(calls[3].lang,'he-IL');
  assert.deepEqual(cursor.at(-1),[1,2,'q']);
  calls[3].onend();
  voice.setNarration({id:'next',speaker:'roni',text:'הגענו'});
  assert.deepEqual([...timers.values()],[125],'only the next screen is queued');
  assert.equal(cursor.at(-1),null);
  assert.equal(voice.active,false);
});

test('MP3 guidance is manual only and preserves device narration, options and custom performances',()=>{
  const {voice,audio,calls,advance,mute}=setup('');
  voice.setNarration({id:'comic-nitza-1',speaker:'nitza',recordingId:'story',afterId:'pick'});
  voice.play();
  assert.match(voice.notice,/Chrome/);
  assert.equal(audio.src,undefined);
  assert.equal(calls[0].text,'רוח חזקה');
  calls[0].onend();advance(350);
  assert.equal(calls[1].text,'בחרי איך להמשיך');
  calls[1].onend();
  voice.play(false,undefined,true);
  assert.equal(voice.notice,'');
  assert.equal(calls.length,3);
  voice.play(false,{id:'custom',perform(player){assert.equal(player,audio);return ()=>{};}});
  assert.equal(voice.active,true);
  assert.equal(voice.notice,'');
  mute();
  voice.play();
  assert.equal(voice.notice,'');
  assert.equal(voice.active,false);
});

test('a failed request on a browser with possible MP3 support tries device speech without upgrade advice',()=>{
  const {voice,audio,calls}=setup('maybe');
  voice.setNarration({id:'story'});
  voice.play();
  audio.onerror();
  assert.equal(calls.length,1);
  assert.equal(voice.notice,'');
});

test('a comic continuation follows actual playback time and clears on mute',()=>{
  const {voice,audio,cursor,mute}=setup();
  voice.setNarration({id:'comic-nitza-1',speaker:'nitza',recordingId:'story',afterId:'pick'});
  voice.play();
  assert.equal(audio.src,'story.mp3');
  audio.onended();
  assert.equal(audio.src,'options.mp3');
  const update=audio.ontimeupdate;
  audio.currentTime=1; update();assert.equal(cursor.at(-1),null);
  audio.currentTime=2; update();assert.deepEqual(cursor.at(-1),[0,2,'pick']);
  audio.currentTime=5; update();assert.deepEqual(cursor.at(-1),[1,2,'pick']);
  mute();
  audio.currentTime=2; update();
  assert.equal(cursor.at(-1),null);
  assert.equal(audio.ontimeupdate,null);
});

test('a public word or an explicit city replay can be followed by numbered meanings',async()=>{
  for(const word of [true,false]) {
    const {voice,audio,cursor,calls,advance,timers}=setup();
    const spokenAfter=spokenChoices(['גל','אי'],'בחרי את הפירוש');
    const id='city-pip-wave';
    voice.setNarration({id,speaker:'pip',spokenAfter});
    if(word) {
      assert.ok(await voice.playEnglish('wave',spokenAfter));
      assert.equal(calls.at(-1).lang,'en-US');
      calls.at(-1).onend();
    } else {
      voice.play(false,{id,speaker:'pip',spokenAfter});
      assert.equal(audio.src,'word.mp3');
      audio.onended();
    }
    advance(350);assert.equal(calls.at(-1).text,'בחרי את הפירוש.');
    calls.at(-1).onend();advance(430);
    assert.deepEqual(cursor.at(-1),[0,2,id]);
    calls.at(-1).onend();
    voice.setNarration({id,speaker:'pip',spokenAfter:spokenChoices(['אי','גל'])});
    assert.deepEqual([...timers.values()],[125],'stale choice timers must be canceled');
    assert.equal(cursor.at(-1),null);
  }
});

test('if either half of a comic fails, the decision is read once without replaying the story',()=>{
  for(const storyFailed of [false,true]) {
    const {voice,audio,calls,advance}=setup();
    voice.setNarration({id:'comic-nitza-1',speaker:'nitza',recordingId:'story',afterId:'pick'});
    voice.play();
    if(storyFailed) {
      audio.onerror();
      assert.equal(calls[0].text,'רוח חזקה');
      calls[0].onend();
    } else {
      audio.onended();
      audio.onerror();
    }
    advance(350);
    assert.equal(calls.at(-1).text,'בחרי איך להמשיך');
    assert.equal(calls.length,storyFailed?2:1);
    calls.at(-1).onend();
    assert.equal(voice.active,false);
  }
});
