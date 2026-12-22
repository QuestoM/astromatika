import { comicPageCount } from './comic-progress.js';
import nitza from './comic-nitza.js';
import nitzaEcho from './comic-echo-nitza.js';
import pip from './comic-pip.js';
import pipEcho from './comic-echo-pip.js';
import kepler from './comic-kepler.js';
import keplerEcho from './comic-echo-kepler.js';
import lyra from './comic-lyra.js';
import lyraEcho from './comic-echo-lyra.js';
import luma from './comic-luma.js';
import lumaEcho from './comic-echo-luma.js';
import roni from './comic-roni.js';
import roniEcho from './comic-echo-roni.js';
export const stories = {
  nitza: {book:nitza, echo:nitzaEcho, name:'ניצה', tint:'#107272', prop:'גלגל השיניים של ניצה'},
  pip: {book:pip, echo:pipEcho, name:'פיפ', tint:'#21558b', prop:'המטוס של פיפ'},
  kepler: {book:kepler, echo:keplerEcho, name:'קפלר', tint:'#5b4482', prop:'מצפן הכוכבים של קפלר'},
  lyra: {book:lyra, echo:lyraEcho, name:'לירה', tint:'#264d79', prop:'כוכב הלכת של לירה'},
  roni: {book:roni, echo:roniEcho, name:'רוני', tint:'#79375e', prop:'הרדיו של רוני'},
  luma: {book:luma, echo:lumaEcho, name:'לומה', tint:'#3e7457', prop:'שעון החול של לומה'},
};
export function routeFor(parts) {
  if (!Object.hasOwn(stories,parts[0])) return {};
  const [id,number='1']=parts;
  const page=Number(number);
  if (parts.length>2 || !Number.isInteger(page) || String(page)!==number || page<1 || page>comicPageCount)
    return {id,invalid:true};
  return {id,page};
}
export function nextRead(id,{choices,bookmarks={}}) {
  if (bookmarks[id]) return {page:bookmarks[id],started:true};
  // Older accounts have choices but no bookmark. Resume at the first open question.
  let page=1;
  while (page<comicPageCount && choices[id+'-'+page]!==undefined) page++;
  return {page,started:page>1};
}
// Choose a cut for the uninterrupted read. For example, Roni's microphone
// picks up the cat on the last page, and Luma's deputy brings his family.
// Only actual reader choices belong in the account.
const secondTake = {
  nitza:[2,5,10,12,16,19,24,25,33,38,44,49,50],
  pip:[2,3,7,13,20,21,24,25,30,33,34,44,45,50],
  kepler:[3,6,10,17,21,25,30,34,40,41,46],
  lyra:[5,6,20,22,24,28,31,33,35,36,39,41,45,48,49,50],
  roni:[5,9,12,13,15,17,24,25,29,33,42,43,45,50],
  luma:[5,8,10,13,16,20,25,28,31,33,36,37,43,46,48,50],
};
export function panelPath(id,page,{choices}) {
  return choices[id+'-'+page] ?? Number(secondTake[id].includes(page));
}

// A short scene between chapters is open to everyone. When a reader chooses
// one or more turns, give that preference priority. Break ties with her last pick.
export function storyEnd(id,n,state) {
  let balance=0, latest;
  for(let p=n*5-4;p<=n*5;p++) {
    const pick=state.choices[id+'-'+p];
    if (pick===0 || pick===1) {
      latest=pick;
      balance+=pick===1?1:-1;
    }
  }
  const variant=balance===0 ? latest ?? panelPath(id,n*5,state) : Number(balance>0);
  return {variant,text:stories[id].echo[n-1][variant]};
}
export function chapterEnd(id,n,state) {
  for(let p=n*5-4;p<=n*5;p++) {
    const pick=state.choices[id+'-'+p];
    if(pick!==0 && pick!==1) return null;
  }
  return storyEnd(id,n,state);
}
// Link to the real map, so a story cannot bypass a locked experiment.
const destinations={
  trial:['#physics/map/trail','לניסויים של ניצה'],
  sky:['#astronomy/map/trail','למצפה של לירה'],
  math:['#five','לדרך ל־5 יחידות'],
  cl:['#class-clock','לאתגרי השעון'],
  measure:['#class-measure','למשחקי מדידה'],
  words:['#english-vocabulary','לעיר האנגלית'],
  radio:['#english-radio','להאזנה באנגלית'],
  code:['#morse','לפצח מורס'],
  typing:['#typing','לתא ההקלדה'],
  think:['#logic','לחידות היגיון'],
  numbers:['#times','ללוח הכפל'],
  general:['#knowledge','לבית הסקרנות'],
};
const journeys={
  nitza:'trial trial measure trial trial trial cl trial trial trial',
  lyra:'sky sky sky trial trial sky sky code sky sky',
  kepler:'think math math numbers math math math math sky general',
  pip:'words words radio words numbers words radio radio words words',
  roni:'code code typing trial code code typing code code code',
  luma:'cl measure measure cl cl measure general trial cl cl',
};
export function experience(id,n) {return destinations[journeys[id].split(' ')[n-1]];}
export function textRun(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    // Closing gershayim after a mark such as ! may otherwise start the next line alone.
    .replace(/([!?.,…])״/g,'$1\u2060״')
    // An English phrase keeps its own comma and its closing ? or ! on the English side.
    .replace(/\d{1,2}:\d\d|(?:\d*x|\d+)(?:\s*[+=−-]\s*(?:\d*x|\d+))+|\d+x|[a-zA-Z]+(?:,? [a-zA-Z]+)*(?:[!?.](?=\u2060״))?/g,m=>'<bdi dir="ltr">'+m+'</bdi>');
}
