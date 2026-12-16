import test from 'node:test';
import assert from 'node:assert/strict';
import { rules } from '../mind-rules.js';

// Reconstruct each problem from the rendered pieces. These checks deliberately
// do not import the generator's solution functions, seeds or internal models.
const numbers = (s,re) => Array.from(s.matchAll(re),m=>Number(m[1]));
const tokens = s => numbers(s,/data-token="(\d+)"/g);
const stars = s => numbers(s,/data-star="(\d+)"/g);
const lamps = s => numbers(s,/data-lights="(\d+|\?)"/g);
const digits = s => numbers(s,/>(\d+)<\/text>/g);
const range = n => Array.from({length:n},(_,i)=>i);
const winner = (q,valid) => {
  const validIndices = range(q.options.length).filter(i=>valid(q.options[i]));
  assert.deepEqual(validIndices,[q.answer]);
};

function mosaic(q,level) {
  const puzzle = lamps(q.art);
  const missing = puzzle.findIndex(Number.isNaN);
  assert.equal(missing,level===11?puzzle.length-2:puzzle.length-1);
  // For inputs (off/off, on/off, off/on, on/on), infer one table from
  // the examples or take the explicitly stated rule for beginner levels.
  const logic = ['0111','0111','0111','0001','0100','0010','0110','1000','1001',null,'0110',null][level-1];
  const bit = (n,i) => n>>i & 1;
  const index = (a,b,i) => bit(a,i)+2*bit(b,i);
  const table = logic ? [...logic].map(Number) : [];
  for (let r=0;r<puzzle.length-3;r+=3) for (let i=0;i<4;i++) {
    const key = index(puzzle[r],puzzle[r+1],i), result = bit(puzzle[r+2],i);
    table[key] ??= result;
    assert.equal(table[key],result);
  }
  assert.ok(range(4).every(key=>[0,1].includes(table[key])));
  const possible = range(16).filter(levels=>{
    const [a,b,c]=puzzle.slice(-3).map(n=>Number.isNaN(n)?levels:n);
    return range(4).every(i=>bit(c,i)===table[index(a,b,i)]);
  });
  assert.equal(possible.length,1);
  winner(q,o=>lamps(o.art)[0]===possible[0]);
  puzzle[missing]=possible[0];
  assert.deepEqual(lamps(q.solutionArt),puzzle);
}

function safe(q) {
  const alphabet = tokens(q.art).slice(0,3);
  const scores = digits(q.art);
  const clues = q.art.split('data-score="').slice(1).map(tokens);
  assert.equal(clues.length,scores.length);
  const width = clues[0].length;
  const fits = code => clues.every((row,j)=>row.filter((v,i)=>v===code[i]).length===scores[j]);
  const possible = range(3**width).map(n=>range(width).map(i=>alphabet[Math.floor(n/3**i)%3])).filter(fits);
  assert.equal(possible.length,1);
  for (const o of q.options) {
    const code = tokens(o.art);
    assert.equal(code.length,width);
    assert.ok(code.every(id=>alphabet.includes(id)));
  }
  winner(q,o=>fits(tokens(o.art)));
  assert.deepEqual(tokens(q.solutionArt.split('data-score="code"')[1]),possible[0]);
}

function cargo(q) {
  const loads = q.art.split('data-weight="').slice(1).map(tokens);
  const masses = digits(q.art);
  assert.equal(masses.length,loads.length-1);
  // Eliminate one item at a time using known scales. The target must
  // reduce to a known mass even if some individual weights are unknowable.
  const rows = loads.map((load,i)=>[
    ...range(6).map(id=>load.filter(n=>n===id).length), -(masses[i]||0)
  ]);
  const target = rows.pop();
  for (const id of range(6)) {
    const pivot = rows.find(row=>row[id]!==0);
    if (!pivot) continue;
    rows.splice(rows.indexOf(pivot),1);
    for(const row of [...rows,target]) {
      const multiplier = row[id]/pivot[id];
      for (const i of range(7)) row[i] -= multiplier*pivot[i];
    }
  }
  assert.ok(target.slice(0,6).every(n=>Math.abs(n)<1e-6));
  const mass = Math.round(target[6]);
  assert.ok(Math.abs(target[6]-mass)<1e-6);
  winner(q,o=>digits(o.art)[0]===mass);
  assert.equal(digits(q.solutionArt.split('data-weight="').at(-1))[0],mass);
}

function orbit(q,level) {
  const zones = s=>s.split('data-zone="').slice(1).map(stars);
  const sets = zones(q.art);
  const all = sets.flat();
  assert.equal(new Set(all).size,all.length);
  if (level<=4) {
    const region = [0,2,1,3][level-1];
    winner(q,o=>sets[region].includes(stars(o.art)[0]));
  } else {
    if ([10,11].includes(level)) {
      const id = Number(q.ask.match(/\d+/)[0]);
      const from = sets[level-10];
      assert.ok(from.includes(id));
      sets[level-9].push(...from.splice(from.indexOf(id),1));
    }
    const [sea,both,fire,out] = sets.map(s=>s.length);
    const answer = [sea+both,sea+out,all.length-out,sea+fire,both+out,both,sea+fire,sea+fire+2*both][level-5];
    winner(q,o=>digits(o.art)[0]===answer);
  }
  assert.deepEqual(zones(q.solutionArt),sets);
}

function rails(q,level) {
  const edges = Array.from(q.art.matchAll(/data-rail="(\d)-(\d)"[^>]*>.*?>(\d+)<\/text>/g),
    ([,from,to,time])=>({from:+from,to:+to,time:+time}));
  const special = ['לב','ברק','טיפה','יהלום','טבעת','עלה'].findIndex(name=>q.ask.includes('תחנת ה'+name));
  assert.equal(special!==-1,[7,8,10].includes(level));
  const trips = [];
  function travel(path,time) {
    const station = path.at(-1);
    if (station===7) {
      const through = path.includes(special);
      const valid = !(level===7&&!through || level===8&&through);
      trips.push({path:path.slice(1,-1).join(''),time:time+(level===10&&through?5:0),valid});
      return;
    }
    for (const leg of edges.filter(e=>e.from===station)) {
      assert.ok(!path.includes(leg.to));
      const middle = leg.from!==6 && leg.to!==7;
      const minutes = middle && level===11 ? 1 : middle && level===12 ? leg.time*2 : leg.time;
      travel([...path,leg.to],time+minutes);
    }
  }
  travel([6],0);
  for (const o of q.options) assert.ok(trips.some(t=>t.path===tokens(o.art).join('')));
  const valid = trips.filter(t=>t.valid);
  const goal = [3,5,9].includes(level) ? Number(q.ask.match(/\d+/)[0]) : Math.min(...valid.map(t=>t.time));
  const possible = valid.filter(t=>t.time===goal);
  assert.equal(possible.length,1);
  winner(q,o=>tokens(o.art).join('')===possible[0].path);
  const path = '6'+possible[0].path+'7';
  for (const [,from,to,opacity,time] of q.solutionArt.matchAll(/data-rail="(\d)-(\d)" opacity="([^"]+)">.*?>(\d+)<\/text>/g)) {
    assert.equal(+opacity===1,path.includes(from+to));
    const {time:minutes} = edges.find(e=>e.from===+from && e.to===+to);
    const middle = from!=='6' && to!=='7';
    assert.equal(+time,middle && level===11 ? 1 : middle && level===12 ? minutes*2 : minutes);
  }
}

for (const game of rules) test(`${game.id} gives one provable answer on all 12 levels`,()=>{
  const solve = {mosaic,safe,cargo,orbit,rails}[game.id];
  for (let level=1;level<=12;level++) {
    const visible = new Set();
    const independent = [];
    for (const seed of [...range(48),0xffffffff]) {
      const q = game.make(level,seed);
      try {
        if (seed===0) assert.deepEqual(q,game.make(level,seed));
        assert.ok(q.alt && q.solutionAlt && q.ask && q.hint && q.why);
        assert.ok(q.ask.length<=58 && q.hint.length<=105 && q.why.length<=105);
        assert.notEqual(q.art,q.solutionArt);
        assert.equal(q.options.length,3);
        for (const key of ['label','art']) assert.equal(new Set(q.options.map(o=>o[key])).size,3);
        q.options.forEach((option,i)=>{
          if (i!==q.answer) assert.ok(option.retry && option.retry.length<=100);
          else assert.equal(option.retry,undefined);
        });
        assert.doesNotMatch([q.art,q.solutionArt,...q.options.map(o=>o.art)].join(''),/NaN|undefined|Infinity/);
        if (seed<8) visible.add(q.ask+q.art.replaceAll(/data-star="\d+"/g,''));
        if (seed===2 || seed===3) independent.push(q.options[q.answer].label);
        solve(q,level);
      } catch(error) {
        throw new Error(`${game.id} level ${level} seed ${seed}`,{cause:error});
      }
    }
    assert.equal(visible.size,8,'Repeated early board on level '+level);
    assert.notEqual(...independent,'Repeated answer on both independent checks at level '+level);
  }
});
