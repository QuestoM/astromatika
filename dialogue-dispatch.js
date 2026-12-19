// The edition and the printed district name, not shelf position, identify a
// delivery. This module has no image, story or voice dependencies: the shared
// account merger loads it when someone signs in on any screen.
import { labels, library } from './dialogue-catalog.js';

const validKey = key => /^([a-z]+)-[1-8]$/.test(key) && library.some(book=>book.id===key.split('-')[0]);
export const deliveryKey = (book,index) => book+'-'+(index+1);

function clean(state) {
  if (!Number.isSafeInteger(state?.at) || state.at<1 || !Number.isSafeInteger(state.round) || state.round<1 ||
      ![0,1,2].includes(state.help) || ![0,1,2,3].includes(state.miss) ||
      typeof state.done!=='boolean' || ![0,1,2].includes(state.best) || (state.done && !state.best)) return;
  const {at,round,help,miss,done,best} = state;
  return {at,round,help,miss,done,best};
}

// Retain the latest attempt per parcel, and preserve the best already-earned
// result even if the learner retried on a second offline device.
function latest(a,b) {
  if (!a) return b;
  const winner = (a.at-b.at || a.round-b.round || Number(a.done)-Number(b.done) ||
    a.miss-b.miss || a.help-b.help) >= 0 ? a : b;
  return {...winner,best:Math.max(a.best,b.best)};
}
export function mergeRoutes(documents) {
  const routes = {};
  for (const lang of Object.keys(labels)) {
    const progress = {};
    for (const doc of documents) {
      for(const [key,value] of Object.entries(doc?.routes?.[lang] ?? {})) {
        if (!validKey(key)) continue;
        const attempt = clean(value);
        if (attempt) progress[key] = latest(progress[key],attempt);
      }
    }
    if (Object.keys(progress).length) routes[lang] = progress;
  }
  return Object.keys(routes).length ? {routes} : {};
}

// Never grant independent credit after a picture was highlighted, a hint
// requested or a wrong answer tried. Recaps start with a different item.
export function updateAttempt(previous,index,action,time) {
  if(action==='start') {
    if (previous && !previous.done) return previous;
    const round = (previous?.round || 0)+1;
    return {at:time,round,help:round===1 && (index===0 || index===4)?2:0,miss:0,done:false,best:previous?.best||0};
  }
  if (!previous || previous.done) return previous;
  if (action==='hint') return {...previous,at:time,help:previous.help||1};
  if (Number.isInteger(action) && action>=1 && action<=3) return {...previous,at:time,miss:action};
  if (action==='sent') return {...previous,at:time,done:true,
    best:Math.max(previous.best,previous.help || previous.miss ? 1 : 2)};
  return previous;
}

export function dispatchStatus(route,book) {
  const attempts=Array.from({length:8},(_,i)=>route[deliveryKey(book,i)]);
  const delivered=attempts.filter(job=>job?.best).length;
  const solo=[0,4].map(start=>attempts.slice(start,start+4).filter(job=>job?.best===2).length);
  const pending=attempts.findIndex(job=>job && !job.done);
  let next=pending>=0 ? pending : attempts.findIndex(job=>!job);
  if (next<0) {
    const practice=attempts.map((s,i)=>({s,i})).filter(({s,i})=>solo[i<4?0:1]<2 && s.best!==2);
    next=practice.sort((a,b)=>a.s.at-b.s.at)[0]?.i ?? 0;
  }
  return {delivered,solo,next,pending,stamped:delivered===8 && solo.every(n=>n>=2)};
}

// Use a stable permutation until the order is delivered, including on reload.
// A second run of the same delivery puts the target in a different place.
export function rotateChoices(choices,index,round,code) {
  const seed=Array.from(code).reduce((n,c)=>n*31+c.charCodeAt(0),0);
  const steps=(seed+[0,2,2,1,0,1,0,2][index]+round)%choices.length;
  return choices.slice(steps).concat(choices.slice(0,steps));
}
