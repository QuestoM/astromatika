// Run with node tests/comic-lab-play.mjs [webkit]. No server or account required.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const browser = await (process.argv.includes('webkit') ? webkit : chromium).launch();
try {
  const page = await browser.newPage({ locale:'he-IL', reducedMotion:'reduce' });
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path==='/') return route.fulfill({ contentType:'text/html', body:
      '<!doctype html><html dir="rtl" lang="he"><link rel="stylesheet" href="/comic-lab.css">' +
      '<main style="width:276px;height:160px"></main></html>' });
    if (/^\/comic-lab\.(js|css)$/.test(path)) return route.fulfill({path:'.'+path});
    return route.abort();
  });
  await page.goto('https://comic.invalid/');
  const count = await page.evaluate(async () => {
    const { mountLab } = await import('./comic-lab.js');
    const root = document.querySelector('main');
    const directions = { LEFT:0, UP:1, DOWN:2, RIGHT:3 };
    const alphabet = Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter,i) =>
      [letter,'.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(' ')[i]]));
    const story = {9:'TEN', 21:'BUS', 47:'RONI', 48:'HI'};
    let total=0;
    for (const speaker of ['kepler','nitza','pip','lyra','roni','luma']) {
      for (let page=1; page<=50; page++) {
        const chapter=Math.ceil(page/5);
        const check=(condition,label) => {
          if (!condition) throw new Error(speaker+' page '+page+' '+label);
        };
        const results=[], frames=[];
        let replay=false;
        const dispose=mountLab(root,{speaker,page,chapter,frame:11,
          onTurn:n=>frames.push(n), onSolved:s=>results.push(s), onReplay:()=>{replay=true;}});
        const word=root.querySelector('svg').textContent;
        if (speaker==='roni' && story[page]) check(word===story[page],'match story');
        const signals=speaker==='roni' ? [...word].map(c=>alphabet[c]).join('') : '';
        const keys=root.querySelector('.cxl-keys');
        const press=i=>keys.children[i].dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:String(i+1)}));
        if (speaker==='roni') {
          press(signals[0]==='.' ? 1 : 0);
          check(!results.length && !frames.length && root.querySelector('[data-state=retry]'),'retry');
        }
        for (let step=0;step<15;step++) {
          check(root.scrollWidth<=277 && root.scrollHeight<=161,'overflow');
          for (const button of keys.children) {
            const r=button.getBoundingClientRect();
            check(r.width>=36 && r.height>=36 && button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'button');
          }
          if (results.length) break;
          let i=1; // Clockwise gear, forward orbit, or five more minutes.
          if (speaker==='kepler') {
            const stars=Array.from(root.querySelectorAll('svg text'),t=>Number(t.textContent)).filter(Number.isFinite);
            const next=chapter>=8 ? 2*stars.at(-1) : stars.at(-1)+stars[1]-stars[0];
            i=Array.from(keys.children).findIndex(b=>Number(b.textContent)===next);
          } else if (speaker==='pip') i=directions[root.querySelector('[lang=en]').textContent];
          else if (speaker==='roni') i=signals[step]==='.' ? 0 : 1;
          check(keys.children[i],'answer');
          press(i);
          check(frames.length===step+1,'each accepted step turns the relic');
        }
        check(results.length===1 && results[0],'completion');
        check(frames.every(n=>Number.isInteger(n) && n>=0 && n<12),'sprite boundary');
        keys.firstElementChild.click();
        check(replay && root.querySelector('[data-state=active]'),'replay');
        dispose();
        check(!root.childElementCount,'dispose');
        total++;
      }
    }
    return total;
  });
  assert.equal(count,300);
  console.log(count+' comic puzzles solved, replayed and closed.');
} finally {
  await browser.close();
}
