import assert from 'node:assert/strict';
import {newSignedInPage} from './signed-in-fixture.mjs';

const typingKey='astromatika.typing.v1', morseKey='astromatika.morse.v1';
const load=(page,key)=>page.evaluate(k=>AstroAccounts.load(k),key);
const lineOf=page=>page.locator('#ty-readout').evaluate(el=>el.textContent.replace('הטקסט להקלדה: ',''));
const feedback=page=>page.locator('.ty-feedback').innerText();

async function signedIn(browser,base,options,saved={}) {
  const page=await newSignedInPage(browser,base,{reducedMotion:'reduce',...options});
  page.problems=[];
  page.on('pageerror',e=>page.problems.push(e.message));
  if(Object.keys(saved).length) {
    await page.goto(base+'#home');
    await page.waitForFunction(()=>window.AstroAccounts?.status().user && !AstroAccounts.status().restoring);
    await page.evaluate(records=>{for(const [k,v] of Object.entries(records)) AstroAccounts.save(k,v);},saved);
  }
  return page;
}

// The entry of every room in this wing: one main button in the academy's colour, words she can read,
// and nothing outside the window.
async function checkEntries(browser,base) {
  const page=await signedIn(browser,base,{viewport:{width:320,height:568},hasTouch:true});
  const rooms=[
    ['#market','.mk','.mk-go'],
    ['#market/pizza','.mk','.mk-go'],
    // The rover has nothing to run before its first command.
    ['#rover','.rv','.rv-go:enabled',()=>page.locator('[data-rv=F]').tap()],
    ['#morse','.mi-shell','[data-mi=start]'],
    ['#typing','.ty-lab','[data-ty=practice]'],
  ];
  try {
    for(const [hash,room,main,prepare] of rooms) for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:650}]) {
      await page.setViewportSize(viewport);
      await page.goto(base+hash);
      await page.locator(room).first().waitFor();
      if(prepare && !await page.locator(main).count()) await prepare();
      await page.locator(main).first().waitFor();
      const seen=await page.locator(room).first().evaluate(async(el,main)=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const button=getComputedStyle(el.querySelector(main));
        const small=[], outside=[];
        for(const node of el.querySelectorAll('*')) {
          if(node.closest('svg,[aria-hidden=true],[hidden]') || !node.checkVisibility?.({checkVisibilityCSS:true})) continue;
          const box=node.getBoundingClientRect();
          if(box.width<=1 || box.height<=1) continue;
          const words=[...node.childNodes].some(n=>n.nodeType===3 && n.textContent.trim());
          if(words && parseFloat(getComputedStyle(node).fontSize)<12) small.push(node.textContent.trim().slice(0,30));
          if(node.matches('button,a') && (box.left<-1 || box.top<-1 || box.right>innerWidth+1 || box.bottom>innerHeight+1)) outside.push(node.textContent.trim().slice(0,30));
        }
        return {colours:[button.backgroundColor,button.color],small,outside,
          page:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]};
      },main);
      const where=hash+' '+viewport.width+' × '+viewport.height;
      assert.deepEqual(seen.colours,['rgb(239, 191, 112)','rgb(20, 34, 52)'],where+': the main button');
      assert.deepEqual(seen.small,[],where+': readable words');
      assert.deepEqual(seen.outside,[],where+': controls inside the window');
      assert.ok(seen.page.every(n=>n<=0),where+': no page scrolling');
    }
    assert.deepEqual(page.problems,[]);
  } finally { await page.close(); }
}

async function checkKeyboardTyping(browser,base) {
  const page=await signedIn(browser,base,{viewport:{width:1280,height:650}});
  const action=key=>page.locator('[data-ty="'+key+'"]').first().click();
  const run=async()=>(await load(page,typingKey)).run;
  try {
    await page.goto(base+'#typing');
    await action('practice');
    const codes=await page.locator('.ty-kb [data-key]').evaluateAll(keys=>Object.fromEntries(keys.map(key=>
      [key.dataset.key==='Space' ? ' ' : key.textContent.trim(),key.dataset.key])));
    const press=letter=>page.keyboard.press(codes[letter]);
    const type=async text=>{for(const letter of text) await press(letter);};
    const first=await lineOf(page), start=first[0];
    assert.match(first,/^[כח] [כח]$/);

    // A wrong key is named. The map keeps it apart from the key to press, and the finger is lit.
    await press('ג');
    assert.match(await feedback(page),new RegExp('^הקשת ג\\. עכשיו '+start+', .+\\.$'));
    assert.deepEqual(await page.locator('.ty-kb .ty-slip').evaluateAll(keys=>keys.map(key=>key.dataset.key)),[codes['ג']]);
    assert.deepEqual(await page.locator('.ty-kb .ty-target').evaluateAll(keys=>keys.map(key=>key.dataset.key)),[codes[start]]);
    assert.equal(await page.locator('.ty-hands .ty-lit').count()>0,true);
    assert.deepEqual([(await run()).pos,(await run()).errors],[0,1]);

    // Nothing has to be erased, and asking to erase is not a mistake.
    await page.keyboard.press('Backspace');
    assert.match(await feedback(page),/אין צורך למחוק/);
    assert.deepEqual([(await run()).pos,(await run()).errors],[0,1]);

    // A click beside the line takes the focus away. The next key still belongs to the line.
    await page.mouse.click(4,646);
    assert.equal(await page.evaluate(()=>document.activeElement.matches('.ty-input')),false);
    await press(start);
    assert.equal((await run()).pos,1);
    await type(first.slice(1));
    assert.equal(await page.locator('.ty-feedback').getAttribute('data-tone'),'good');
    assert.match(await feedback(page),/^השורה הושלמה\. עכשיו /);

    // A break keeps the place, through a refresh as well.
    const second=await lineOf(page);
    await type(second.slice(0,2));
    await page.keyboard.press('Escape');
    await page.locator('[data-ty=resume]').waitFor();
    assert.match(await page.locator('.ty-pause-card').innerText(),/שורה 2 מתוך 3/);
    await page.reload();
    await action('resume');
    assert.equal(await lineOf(page),second);
    assert.equal(await page.locator('.ty-reader .ty-correct').count(),2);

    // Without the map the line stays, and so does the way back to the map.
    await action('hints');
    assert.equal(await page.locator('.ty-kb').count(),0);
    await type(second.slice(2));
    await action('hints');
    assert.equal(await page.locator('.ty-kb').count(),1);
    await type(await lineOf(page));
    await page.locator('.ty-result-title').waitFor();
    assert.match(await page.locator('.ty-refine').innerText(),new RegExp(start));
    let saved=await load(page,typingKey);
    assert.deepEqual([saved.practiced,saved.passed,saved.run],[[0],[],null],'practice does not pass a station');

    // The independent transmission names a wrong key and leaves the finding to her.
    await action('check');
    await page.locator('.ty-independent').waitFor();
    assert.equal(await page.locator('.ty-kb,.ty-hands,[data-ty=hints]').count(),0);
    await press('ג');
    assert.match(await feedback(page),/^הקשת ג\. עכשיו (כ|ח)\.$/);
    for(let i=(await run()).lines.length;i>0;i--) await type(await lineOf(page));
    await page.locator('.ty-report[data-passed]').waitFor();
    saved=await load(page,typingKey);
    assert.deepEqual(saved.passed,[0]);
    assert.deepEqual(page.problems,[]);
  } finally { await page.close(); }
}

// Phone keyboards with word suggestions keep a word open and send all of it again with every letter.
async function checkPhoneTyping(browser,base) {
  const page=await signedIn(browser,base,{viewport:{width:390,height:844},hasTouch:true,isMobile:true},
    {[typingKey]:{version:1,practiced:[0]}});
  const run=async()=>(await load(page,typingKey)).run;
  try {
    const phone=await page.context().newCDPSession(page);
    let word='';
    const compose=async letter=>{
      if(letter===' ') {await phone.send('Input.insertText',{text:word+' '});word='';}
      else {word+=letter;await phone.send('Input.imeSetComposition',{text:word,selectionStart:word.length,selectionEnd:word.length});}
    };
    await page.goto(base+'#typing');
    await page.locator('[data-ty=check]').tap();
    await page.locator('.ty-independent').waitFor();
    const line=await lineOf(page);
    let at=0;
    for(const letter of line.slice(0,-1)) {
      await compose(letter);
      at++;
      assert.deepEqual([(await run()).pos,(await run()).errors],[at,0],'one letter, one step: '+line.slice(0,at));
    }
    await compose(line.at(-1));
    assert.equal((await run()).line,1);
    // The open word ends with a space of its own once the line has moved on.
    await phone.send('Input.insertText',{text:word});
    word='';
    const before=await run();
    const count=before.touchCount;
    assert.deepEqual([before.line,before.pos,before.errors],[1,0,0]);

    // A whole suggested word is not typing, and a keyboard left in English is not a wrong key.
    await phone.send('Input.insertText',{text:'שלום'});
    assert.match(await feedback(page),/^אות אחרי אות/);
    await phone.send('Input.insertText',{text:'f'});
    assert.match(await feedback(page),/^המקלדת באנגלית\. עברי לעברית/);
    assert.deepEqual([(await run()).pos,(await run()).errors,(await run()).touchCount],[0,0,count]);

    // Perfect accuracy on glass is practice. A station is passed on real keys.
    while(await page.locator('.ty-independent').count())
      for(const letter of await lineOf(page)) await phone.send('Input.insertText',{text:letter});
    await page.locator('.ty-result-title').waitFor();
    assert.match(await page.locator('.ty-tally').innerText(),/100%/);
    assert.deepEqual((await load(page,typingKey)).passed,[]);
    assert.deepEqual(page.problems,[]);
  } finally { await page.close(); }
}

async function checkMorseKey(browser,base) {
  const task=queue=>({[morseKey]:{completed:[],speed:6,channel:'light',foundation:{completed:true,finished:true,started:true,history:{}},
    run:{planVersion:2,course:0,queue,total:20,done:3,mistakes:0,rx:0,tx:0,channel:'both',speed:8}}});
  const page=await signedIn(browser,base,{viewport:{width:390,height:844},hasTouch:true,isMobile:true},
    task([{kind:'echo',target:'א',method:'key'},{kind:'mix',target:'ת',method:'key'},{kind:'mix',target:'ו',method:'key'}]));
  const sent=()=>page.locator('.ms-tape').getAttribute('aria-label');
  const evidence=async letter=>(await load(page,morseKey)).evidence?.[letter];
  try {
    const phone=await page.context().newCDPSession(page);
    const hold=async ms=>{
      const {x,y,width,height}=await page.locator('.ms-key').boundingBox();
      await phone.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
      await page.waitForTimeout(ms);
      await phone.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForTimeout(170);
    };
    await page.goto(base+'#morse');
    await page.locator('[data-m=launch-main]').tap();
    await page.locator('.ms-key').waitFor();
    assert.match(await page.locator('.ms-note').innerText(),/לחיצה קצרה = נקודה\. לחיצה ארוכה = קו\./);

    // By touch: two short presses instead of short and long. The page names the sign to change.
    await hold(90);
    await hold(90);
    assert.match(await sent(),/קצר/);
    assert.doesNotMatch(await sent(),/ארוך/);
    await page.locator('[data-m=submit]').tap();
    await page.locator('.ms-feedback[data-result=retry]').waitFor();
    assert.match(await page.locator('.ms-why').innerText(),/קלטה.*(ארוך|קו)/s);
    assert.equal(await page.locator('.ms-compare .ms-sent').count(),1);
    await page.locator('[data-m=next]').tap();
    assert.equal((await evidence('א')).copies,0);

    // The same letter comes back. This time with a keyboard, after a tap beside the controls.
    await page.locator('.ms-key').waitFor();
    await page.locator('.ms-view-title').click();
    await page.keyboard.press('Space',{delay:90});
    await page.waitForTimeout(170);
    await page.keyboard.press('Space',{delay:700});
    assert.match(await sent(),/קצר.*ארוך/);
    await page.keyboard.press('Enter');
    await page.locator('.ms-feedback[data-result=received]').waitFor();
    await page.keyboard.press('Enter');
    assert.equal((await evidence('א')).copies,1);

    // A hint opens the signs. The right answer after it is still practice.
    await page.locator('[data-tool=hint]').tap();
    await page.locator('.ms-primary[data-m=close-tool]').tap();
    await hold(750);
    await page.locator('[data-m=submit]').tap();
    await page.locator('.ms-feedback[data-result=received]').waitFor();
    assert.match(await page.locator('.ms-view-title').innerText(),/בעזרת רמז/);
    await page.locator('[data-m=next]').tap();
    assert.equal((await evidence('ת')).mixed,0);
    assert.deepEqual(page.problems,[]);
  } finally { await page.close(); }
}

export async function checkSkills(browser,base) {
  await checkEntries(browser,base);
  await checkKeyboardTyping(browser,base);
  await checkPhoneTyping(browser,base);
  await checkMorseKey(browser,base);
}
