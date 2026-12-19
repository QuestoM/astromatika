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
      'area-physics':{src:'welcome.mp3',text:'ברוכה הבאה'},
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
  assert.equal(calls.length,0);
  voice.playDevice();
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

test('follow and asides stay recorded even after an error, on a device with voices',async()=>{
  const {voice,audio,calls,advance}=setup();
  for(const fail of ['none','story','continuation']) {
    voice.setNarration({id:'comic-nitza-'+fail,recordingId:'story',afterId:'pick',spokenAfter:'עוד משפט'});
    advance(125);
    assert.equal(audio.src,'story.mp3');
    if(fail==='story') audio.onerror();
    else {
      audio.onended();
      assert.equal(audio.src,'options.mp3');
      if(fail==='continuation')audio.onerror();
      else audio.onended();
    }
    assert.equal(voice.active,false);
    assert.equal(voice.notice,'');
    voice.playDevice();
    assert.equal(calls.length,0);
  }
  voice.tryAside({id:'story'});
  audio.onerror();
  assert.equal(voice.notice,'');
  assert.equal(await voice.playEnglish('wave','עוד משפט',{automatic:true}),false);
  assert.equal(calls.length,0);
});

test('a relevant guide plays once between dynamic turns while exact recordings always play',()=>{
  const {voice,audio,calls,advance}=setup();
  function turn(id,options) {
    voice.setNarration({id,text:'כמה זה?',guideId:'story',...options});
    advance(125);
    assert.equal(voice.notice,'');
    assert.deepEqual(calls,[]);
  }
  turn('generated-1');
  assert.equal(audio.src,'story.mp3');
  audio.onended();
  turn('feedback',{recordingId:'pick'});
  assert.equal(audio.src,'options.mp3');
  audio.onended();
  turn('generated-2');
  assert.equal(voice.active,false);
  voice.play();
  assert.equal(audio.src,'story.mp3','manual replay still works');
  assert.equal(calls.length,0);
  voice.playDevice();
  assert.equal(audio.paused,true);
  assert.equal(calls[0].text,'כמה זה?');
  calls.length=0;
  turn('no-guide',{guideId:'area-physics'});
  assert.equal(voice.active,false);
  turn('exact-1',{exactOnly:true,recordingId:'story',deviceText:'התרגיל המלא'});
  assert.equal(audio.src,'story.mp3');
  audio.onended();
  turn('exact-2',{exactOnly:true,recordingId:'story',deviceText:'התרגיל הבא'});
  assert.equal(voice.active,true);
  audio.onended();
  voice.play();
  voice.playDevice();
  assert.equal(calls[0].text,'התרגיל הבא');
});

test('manual device reading is never implicit and respects mute and screen changes',()=>{
  const {voice,audio,calls,advance,mute}=setup('');
  voice.setNarration({id:'comic-nitza-1',speaker:'nitza',recordingId:'story',afterId:'pick'});
  advance(125);
  assert.equal(voice.notice,'');
  voice.play();
  assert.match(voice.notice,/Chrome/);
  assert.equal(audio.src,undefined);
  assert.equal(calls.length,0);
  voice.setNarration({id:'other',text:'תוכן אחר'});
  voice.playDevice();
  assert.equal(calls.length,0);
  voice.play(false,{id:'custom',perform(player){assert.equal(player,audio);return ()=>{};}});
  assert.equal(voice.active,true);
  assert.equal(voice.notice,'');
  voice.play();
  mute();
  voice.playDevice();
  assert.equal(calls.length,0);
  assert.equal(voice.notice,'');
  assert.equal(voice.active,false);
});

test('an exact-only dynamic prompt must not be replaced by a fallback recording',()=>{
  const {voice,audio,advance,calls}=setup();
  voice.setNarration({id:'dynamic',guideId:'story',exactOnly:true,text:'המספר החדש'});
  advance(125);
  voice.play();
  assert.equal(audio.src,undefined);
  assert.equal(calls.length,0);
  voice.playDevice();
  assert.equal(calls[0].text,'המספר החדש');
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

test('the learner may request numbered meanings separately after an English word or city recording',async()=>{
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
      voice.play();
      assert.equal(audio.src,'word.mp3');
      audio.onended();
    }
    assert.equal(calls.length,word?1:0);
    voice.playDevice();
    assert.equal(calls.at(-1).text,'בחרי את הפירוש.');
    calls.at(-1).onend();advance(430);
    assert.deepEqual(cursor.at(-1),[0,2,id]);
    calls.at(-1).onend();
    voice.setNarration({id,speaker:'pip',spokenAfter:spokenChoices(['אי','גל'])});
    assert.deepEqual([...timers.values()],[125],'stale choice timers must be canceled');
    assert.equal(cursor.at(-1),null);
  }
});

test('manual replay after a failed recording offers just the unread part and distinguishes a network error',()=>{
  for(const storyFailed of [false,true]) {
    const {voice,audio,calls,advance}=setup();
    voice.setNarration({id:'comic-nitza-1',speaker:'nitza',recordingId:'story',afterId:'pick'});
    voice.play();
    if(!storyFailed) audio.onended();
    audio.onerror();
    assert.match(voice.notice,/נטענה/);
    assert.doesNotMatch(voice.notice,/Chrome/);
    assert.equal(calls.length,0);
    voice.playDevice();
    assert.equal(calls.length,1);
    assert.equal(calls[0].text,storyFailed?'רוח חזקה בחרי איך להמשיך':'בחרי איך להמשיך');
    calls[0].onend();
    assert.equal(voice.active,false);
  }
});
