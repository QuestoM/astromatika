import test from 'node:test';
import assert from 'node:assert/strict';
import { drawFive } from '../five-art.js';
import { balanceAlgebraView } from '../five-balance.js';
import { fiveGames } from '../five-curriculum.js';
import { initialSettings, makeFiveProblem, readFive } from '../five-model.js';
import { collisions, crosses, plain, recorder } from './five-canvas.mjs';

// Sizes the picture really gets: desktop, tablet, phones upright and sideways,
// a small phone with an open note, and the cards of the summary.
const glasses = [[819,604],[714,282],[398,209],[368,330],[368,153],[298,190],[298,95],[264,141],[218,124]];
const cards = [[409,230],[362,192],[180,133],[133,91],[87,87],[84,69]];
const seeds = Array.from({length:60},(_,i) => i*7919+3);
// The routes, prices and goals. The grid behind them stays faint.
const strong = line => ['#ffbd70','#d6b4ff','#8be4c2'].includes(line.color);

globalThis.devicePixelRatio = 1;

function draw(p, view, [width,height]) {
  const page = recorder(width,height), algebra = view==='equation'||view==='card';
  const reading = p.id==='balance' && algebra ? balanceAlgebraView(p,view==='card'?'proof':'equation') :
    readFive(p,view==='start'?initialSettings(p):p.solution);
  drawFive(page.canvas,p,reading,algebra?{equation:!(view==='card'&&p.id==='growth')}:{goal:true});
  return page;
}

test('No word in a lab picture covers another or leaves the glass', () => {
  for (const {id} of fiveGames) for (const level of [0,1,2]) for (const seed of seeds) {
    const p = makeFiveProblem(id,level,seed);
    for (const view of ['start','solved','equation','card']) for (const size of view==='card'?cards:glasses) {
      const {texts} = draw(p,view,size), label = [id,level+1,seed,view,size.join('x')].join(' ');
      assert.deepEqual(collisions(texts),[],label);
      for (const {text,pixels,left,right,top,bottom} of texts) {
        assert.ok(left>=-1&&top>=-1&&right<=size[0]+1&&bottom<=size[1]+1,label+' cuts '+plain(text));
        // Weights and boxes shrink with a crowded pan; the inventory below says it in words.
        if (view!=='card' && id!=='balance') assert.ok(pixels>=12,label+' writes '+plain(text)+' at '+pixels.toFixed(1)+'px');
      }
    }
  }
});

test('Free experiments stay readable at both ends of every slider', () => {
  for (const {id} of fiveGames) for (const seed of seeds.slice(0,20)) {
    const p = makeFiveProblem(id,2,seed,true), start = initialSettings(p);
    const tries = [start,...p.controls.flatMap(({key,min,max}) => [{...start,[key]:min},{...start,[key]:max}]),
      Object.fromEntries(p.controls.map(({key,max}) => [key,max]))];
    for (const settings of tries) for (const size of glasses) {
      const {canvas,texts,points} = recorder(...size), label = [id,seed,JSON.stringify(settings),size.join('x')].join(' ');
      drawFive(canvas,p,readFive(p,settings),{goal:false});
      assert.deepEqual(collisions(texts),[],label);
      for (const [x,y] of points) assert.ok(x>=-2&&y>=-2&&x<=size[0]+2&&y<=size[1]+2,label+' draws at '+Math.round(x)+','+Math.round(y));
    }
  }
});

test('Lines leave the names of stations, prices and distances readable', () => {
  const names = /^[אב]$|^עוד |^היעד |x$/;
  for (const id of ['linear','graph']) for (const level of [0,1,2]) for (const seed of seeds) {
    const p = makeFiveProblem(id,level,seed);
    for (const view of ['solved','equation']) for (const size of glasses) {
      const {texts,lines} = draw(p,view,size), label = [id,level+1,seed,view,size.join('x')].join(' ');
      // Until the place is found the marker moves, and its two thin threads with it.
      const drawn = lines.filter(line => strong(line) && !(view==='solved' && line.color==='#8be4c2' && id==='graph'));
      for (const word of texts.filter(({text}) => names.test(plain(text)))) {
        const letters = {left:word.left+1,right:word.right-1,top:word.top+1,bottom:word.bottom-1};
        assert.ok(!drawn.some(line => crosses(line,letters)),label+' draws a line through '+plain(word.text));
      }
    }
  }
});

test('Two receipts are drawn on a scale of their own, which stays put while she tries prices', () => {
  for (const seed of seeds) {
    const p = makeFiveProblem('linear',2,seed), {texts} = draw(p,'equation',[819,604]);
    const words = texts.map(({text}) => plain(text));
    assert.ok(words.includes('עוד '+(p.g.x2-p.g.x1)+' ק״מ') && words.includes('עוד '+(p.g.y2-p.g.y1)+' ₪'),seed+': '+words);
    const scale = settings => {
      const {canvas,texts,points} = recorder(368,330);
      drawFive(canvas,p,readFive(p,settings),{goal:true});
      for (const [x,y] of points) assert.ok(x>=-1&&y>=-1&&x<=369&&y<=331,seed+' keeps a steep line on the glass');
      return texts.filter(({text}) => /^\d+$/.test(text)).map(({text,left,top}) => [text,left,top]);
    };
    const start = scale(initialSettings(p)), most = Math.max(...start.map(([text]) => Number(text)));
    assert.ok(p.g.y2>=most/3 && p.g.y2<=most*.75,seed+': the longer ride costs '+p.g.y2+' on a scale of '+most);
    assert.deepEqual(scale(p.solution),start,String(seed));
    assert.deepEqual(scale({base:12,rate:8}),start,String(seed));
  }
});
