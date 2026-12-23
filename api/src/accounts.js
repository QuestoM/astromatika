import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import {isIP} from 'node:net';
import {promisify} from 'node:util';
import {fail} from './protocol.js';
import {isRace} from './store.js';

const scryptHash=promisify(scrypt);
const day=24*60*60,days30=30*day,days400=400*day;
const cookieName='__Host-astro_session',deviceName='__Host-academy-device';
const digest=v=>createHash('sha256').update(v).digest('hex');
const fakeSalt=randomBytes(16).toString('hex');
const fakeHash=Buffer.alloc(64);
let activeHashes=0,turns=0;
// The passwords that wait for a turn: one line for browsers that know the account and one for all others.
const waiting={known:new Set(),others:new Set()};
const profileKey='account';
const generationKey=id=>'generation.'+id;
// The digest covers the account as well, so the rows of two sisters who share a computer cannot be matched to each other.
// Saved documents live under 'd.' and a lower-case name. Capitals sort before those, so one range reads the device rows alone.
const deviceKey=(pk,value)=>'d.'+digest(pk+'\0'+value).toUpperCase();
const deviceRow=/^d\.[0-9A-F]{64}$/,deviceEnd='d.G';
const entity=(pk,rk,props)=>({partitionKey:pk,rowKey:rk,...props});
const touch=a=>['update',entity(a.partitionKey,profileKey,{guard:randomUUID()}),'Merge',{etag:a.etag}];
export const cookie=(token='')=>({name:cookieName,value:token,path:'/',httpOnly:true,secure:true,sameSite:'Lax',maxAge:token?days30:0});
// Tells a browser that has opened an account apart from any other. It opens nothing: every sign-in still needs the password.
export const deviceCookie=value=>({name:deviceName,value,path:'/',httpOnly:true,secure:true,sameSite:'Lax',maxAge:days400});
export const user=a=>({id:a.id,name:a.name});

export function username(raw) {
  if(typeof raw!=='string'||raw.length>128 || /[\p{Cc}\p{Cf}]/u.test(raw))return null;
  const name=raw.normalize('NFKC').trim().replace(/ +/g,' ');
  if([...name].length<2||[...name].length>24||!/[a-z\u05d0-\u05ea]/i.test(name)||!/^[a-zA-Z\u05d0-\u05ea\d _-]+$/.test(name))return null;
  return {name,pk:'u.'+digest(name.toLowerCase())};
}
function validPassword(p) {
  return typeof p==='string'&&[...p].length>=6&&[...p].length<=128;
}
const slowHash=(p,salt)=>scryptHash(p,Buffer.from(salt,'hex'),64,{N:65536,r:8,p:2,maxmem:96*1024*1024});
// How many places each address has in a line.
const places=line=>{
  const count=new Map();
  for(const {home} of line)count.set(home,(count.get(home)||0)+1);
  return count;
};
// Classes sign in within the same minute, so the fifth girl waits her turn. A line has a hundred places. When all are
// taken, the address with the most of them gives one up to a visitor from elsewhere. Tells whether the turn came.
const turn=(line,home,arrived)=>new Promise(called=>{
  if(line.size>=100){
    const count=places(line),[most,taken]=[...count].reduce((a,b)=>b[1]>a[1]?b:a);
    if(taken<=(count.get(home)||0)+1)return called(false);
    const last=[...line].findLast(one=>one.home===most);
    line.delete(last);last.called(false);
  }
  line.add({home,arrived,called});
});
// The two lines take turns. In each of them one turn goes to whoever has waited longest and the next one to the address
// with the fewest places. So a crowd at one address does not keep others waiting, and a class that shares an address
// is not kept waiting by a few visitors from many.
function nextTurn(t){
  const lines=[waiting.known,waiting.others];
  if(turns++%2)lines.reverse();
  for(const line of lines){
    // Her browser waits 18 seconds for an answer, and on a slow processor a line can outlast that. An account
    // created after it gave up would meet her next attempt as a nickname that is already taken. So whoever has
    // waited too long hears it now, and uses up nobody's turn.
    for(const one of line)if(t-one.arrived>9000){line.delete(one);one.called(false);}
    if(!line.size)continue;
    const count=places(line),[oldest]=line;
    const next=turns%4<2?oldest:[...line].reduce((a,b)=>count.get(b.home)<count.get(a.home)?b:a);
    line.delete(next);
    return next.called;
  }
}
// The password hashing of one request, created when the request arrives. Tests pass their own `derive` to imitate a slow processor.
export function hasher(req,now,derive=slowHash) {
  const arrived=now(),home=household(clientIp(req));
  return async(p,salt,knows=false)=>{
    if(activeHashes<4)activeHashes++;
    else if(!await turn(knows?waiting.known:waiting.others,home,arrived))fail(503,'busy',undefined,{'Retry-After':'2'});
    try{return await derive(p,salt);}
    finally{
      const next=nextTurn(now());
      if(next)next(true);else activeHashes--;
    }
  };
}
async function matches(p,a,hash,knows) {
  const got=await hash(p,a?.salt||fakeSalt,knows);
  const expected=a ? Buffer.from(a.passwordHash,'hex') : fakeHash;
  return got.length===expected.length&&timingSafeEqual(got,expected)&&!!a;
}
function freshSession(a,now) {
  // The opaque base64url value routes straight to one user's partition; the
  // independent 256-bit random half is never written to storage or a log.
  const token=Buffer.concat([Buffer.from(a.partitionKey.slice(2),'hex'),randomBytes(32)]).toString('base64url');
  return {token,entry:entity(a.partitionKey,'s.'+digest(token),{owner:a.id,expires:now()+days30*1000})};
}
// A browser may send its cookies apart. Should a server on the way join them with a comma, both of hers are still found.
// Only names that begin with __Host- are read this way, because no other site can set those.
const cookieValues=(req,name)=>(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).flatMap(s=>s.startsWith('__Host-') ? s.split(',').map(part=>part.trim()) : s)
  .filter(s=>s.startsWith(name+'=')).map(s=>s.slice(name.length+1));
function tokenFrom(req){
  const found=cookieValues(req,cookieName);
  if(found.length!==1)return null;
  const token=found[0];
  if(!/^[A-Za-z0-9_-]{86}$/.test(token))return null;
  const raw=Buffer.from(token,'base64url');
  return raw.length===64&&raw.toString('base64url')===token ? {pk:'u.'+raw.subarray(0,32).toString('hex'),rk:'s.'+digest(token)} : null;
}
function deviceFrom(req){
  const found=cookieValues(req,deviceName);
  if(found.length!==1||!/^[A-Za-z0-9_-]{43}$/.test(found[0]))return null;
  return Buffer.from(found[0],'base64url').toString('base64url')===found[0] ? found[0] : null;
}
export async function authenticate(db,req,now,action) {
  const s=tokenFrom(req);if(!s)return null;
  const [a,session]=await Promise.all([db.get(s.pk,profileKey),db.get(s.pk,s.rk)]);
  if(!session||!a||session.owner!==a.id)return null;
  if(a.state!=='active'&&action!=='account'){
    // Only the check a page makes when it loads finishes a deletion that was cut off, and its answer
    // lets the browser clear its own copy. Any other request leaves the last rows where they are,
    // so that confirming the deletion once more still ends in success.
    if(action!=='session')return null;
    await purge(db,s.pk,a.id);
    return {deleted:true};
  }
  if(session.expires<=now()){
    try{await db.remove(s.pk,s.rk,session.etag);}catch(e){if(!isRace(e))throw e;}
    return null;
  }
  return {a,session};
}
export const hasSessionCookie=req=>!!tokenFrom(req);
function clientIp(req){
  for(const h of ['x-azure-clientip','x-forwarded-for','x-client-ip']){
    const fields=(req.headers.get(h)||'').split(',').reverse();
    for(const field of fields){
      const ip=field.trim().replace(/^\[([^\]]+)\](?::\d+)?$/,'$1').replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/,'$1');
      if(isIP(ip))return ip;
    }
  }
  return 'unknown';
}
// A home line on IPv6 is often given a /56 and can use a new address for every request, so all of it is one visitor.
function household(ip){
  if(isIP(ip)!==6||!/^[23][\da-f]{3}:/i.test(ip))return ip;
  // An IPv4 ending stands for the last two of the eight groups.
  const groups=part=>part ? part.split(':').flatMap(group=>group.includes('.') ? [0,0] : [parseInt(group,16)]) : [];
  const [start,end]=ip.split('::'),head=groups(start),tail=groups(end);
  while(head.length+tail.length<8)head.push(0);
  const [a,b,c,d]=[...head,...tail];
  return [a,b,c,d>>8].join(':');
}
async function forget(db,pk,prefix,expired){
  // Housekeeping never stands between a child and her account. It is sent once, and what fails waits for the next visit.
  // One visit reads a hundred rows. Where some of those are still in use, it looks in a different place each time,
  // so the old ones further on are found as well.
  try{
    let rows=await db.list(pk,prefix,100);
    if(rows.length===100&&!rows.every(expired))rows=await db.list(pk,prefix,100,prefix+randomBytes(2).toString('hex'));
    const old=rows.filter(expired);
    if(old.length)await db.transaction(old.map(row=>['delete',entity(pk,row.rowKey)]),true);
  }catch{}
}
// Nothing here runs on a schedule, so the first visit in a while clears old counters and the parents' phone numbers
// left from the retired callback form. A counter stays for a day after it has run out, so none is cleared while it is in
// use. Those of the version before have a start instead, and none of them runs for longer than an hour.
const tidy=(db,now)=>Promise.all([
  ...['register','login','browser','delete'].map(action=>forget(db,'rate.'+action,'',row=>!((row.until||row.start)+day*1000>now()))),
  forget(db,'support.callbacks','r.',row=>row.createdAt<=now()-days30*1000),
]);
// What only helps later has two seconds. After that it goes on by itself, and she gets her answer.
function soon(work){
  let timer;
  return Promise.race([work,new Promise(done=>{timer=setTimeout(done,2000);})]).finally(()=>clearTimeout(timer));
}
// Counts a request under everything it is given, and tells whether it is the first one there in a while.
// Every counter has a number of places that may be taken together. From then on a place opens every so many seconds,
// so nobody waits long once the last wrong password has been typed. A row holds the moment at which all places will
// be free again. The counters of one request are taken in one step, and when one of them is full, none is.
async function count(db,action,pepper,now,...counters){
  if(!pepper)throw Error('missing rate configuration');
  const pk='rate.'+action,all=counters.map(([places,seconds,...parts])=>({places,step:seconds*1000,rk:createHmac('sha256',pepper).update(parts.join('\0')).digest('hex')}));
  for(let i=0;i<20;i++){
    const rows=await Promise.all(all.map(({rk})=>db.get(pk,rk))),t=now();
    const until=all.map(({step},k)=>Math.max(rows[k]?.until||0,t)+step),wait=Math.max(...all.map(({places,step},k)=>until[k]-t-places*step));
    if(wait>0)fail(429,'rate_limited',undefined,{'Retry-After':String(Math.ceil(wait/1000))});
    const taken=all.map(({rk},k)=>rows[k] ? ['update',entity(pk,rk,{until:until[k]}),'Replace',{etag:rows[k].etag}] : ['create',entity(pk,rk,{until:until[k]})]);
    try{await db.transaction(taken);return !(rows[0]?.until>t);}
    catch(e){if(!isRace(e))throw e;}
    // A class behind one school address shares a row. Stepping aside for a moment lets everyone be counted.
    await new Promise(done=>setTimeout(done,Math.random()*40*(i+1)));
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
export async function accountGuard(db,pk,uid){
  const a=await db.get(pk,profileKey);
  if(!a||a.id!==uid||a.state!=='active')fail(401,'not_authenticated');
  return a;
}
export const guardAction=touch;

const known=(row,a,t)=>row.owner===a.id&&row.seen+days400*1000>t;
// Shows that this browser has opened the account with this password. The cookie is the key, and only its digest is stored,
// so the table alone gives nobody a quicker way to try passwords. A new password makes the proof void.
const proof=(value,a,p)=>createHmac('sha256',value).update(a.passwordHash+'\0'+p).digest();
const proven=(row,value,a,p)=>row.proof?.length===64&&timingSafeEqual(Buffer.from(row.proof,'hex'),proof(value,a,p));
// Notes that this browser has opened the account and returns the value for its cookie. A browser
// that already has one keeps it, so two sisters who share a computer are both known there.
// A sign-in hands over the password that was right for `a`. A page load has none and leaves the proof as it is.
async function remember(db,a,req,now,p){
  const value=deviceFrom(req)||randomBytes(32).toString('base64url'),pk=a.partitionKey,rk=deviceKey(pk,value);
  // This never stands between a child and her account. If the row cannot be stored, she gets in without it,
  // and the write is sent once so that she does not wait while storage is asked again.
  try{
    for(let i=0;i<(p?4:1);i++){
      const current=await db.get(pk,profileKey);
      if(!current||current.id!==a.id||current.state!=='active')return null;
      const t=now(),others=(await db.list(pk,'d.',Infinity,'',deviceEnd)).filter(row=>deviceRow.test(row.rowKey)&&row.rowKey!==rk);
      // Thirty browsers stay known, because a school computer that forgets its cookies is a new one at every sign-in.
      // The one seen longest ago makes room, and so does any that was not seen for 400 days.
      const kept=others.filter(row=>known(row,a,t)).sort((x,y)=>y.seen-x.seen).slice(0,29);
      const gone=others.filter(row=>!kept.includes(row)).slice(0,90);
      // Changing the account row in the same step keeps a deletion from leaving this row behind.
      try{
        await db.transaction([touch(current),['upsert',entity(pk,rk,{owner:a.id,seen:t,...p&&{proof:proof(value,a,p).toString('hex')}}),'Merge'],...gone.map(row=>['delete',entity(pk,row.rowKey)])],true);
        return value;
      }catch(e){if(!isRace(e))throw e;}
    }
  }catch{}
  return null;
}
// The check a page makes when it loads keeps a browser known for as long as it is used. It notes a visit once a day,
// and gives a cookie to a browser that was signed in before these cookies existed. Several tabs that load together
// each ask, so this is tried once: the first is stored and the next page load serves the rest.
export const introduce=(db,a,req,now)=>soon(meet(db,a,req,now));
async function meet(db,a,req,now){
  const value=deviceFrom(req),pk=a.partitionKey;
  try{
    const row=value&&await db.get(pk,deviceKey(pk,value));
    if(row&&known(row,a,now())&&row.seen+day*1000>now())return null;
  }catch{return null;}
  return remember(db,a,req,now);
}

async function purge(db,pk,uid){
  // While the tombstone exists, the ETag guard prevents login and document writes.
  // Another invocation can finish an interrupted purge safely, even after a name is reused.
  for(let attempts=0;attempts<128;attempts++){
    const a=await db.get(pk,profileKey);
    if(!a||a.id!==uid)return;
    if(a.state!=='deleting')throw Error('unexpected deletion state');
    const generation=generationKey(uid);
    if(a.deletionGuard!==uid){
      // An account created by the initial release may have no incarnation row yet.
      try{await db.transaction([['update',entity(pk,profileKey,{deletionGuard:uid}),'Merge',{etag:a.etag}],
        ['upsert',entity(pk,generation,{owner:uid}),'Replace']]);}
      catch(e){if(!isRace(e))throw e;}
      continue;
    }
    const rows=(await db.list(pk,'',93)).filter(row=>![profileKey,generation,a.deletionSession].includes(row.rowKey)).slice(0,90);
    try{
      if(!rows.length){
        // Removing the unique incarnation row in the same transaction guards
        // against delayed cleanup of a newly registered owner of the same name.
        const last=[['delete',entity(pk,generation)],['delete',entity(pk,profileKey)]];
        if(a.deletionSession && await db.get(pk,a.deletionSession))last.push(['delete',entity(pk,a.deletionSession)]);
        await db.transaction(last);return;
      }
      await db.transaction([touch(a),...rows.map(row=>['delete',entity(pk,row.rowKey)])]);
    }catch(e){if(!isRace(e))throw e;}
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
export async function register(db,req,data,pepper,now,hash){
  const name=username(data.username);
  if(!name)fail(400,'invalid_username');
  if(!validPassword(data.password))fail(400,'invalid_password');
  // Registration tests no password, so the address is its only counter, with room for a school that shares one.
  // Every girl who asks for a taken nickname should hear just that.
  const first=await count(db,'register',pepper,now,[120,120,'address',household(clientIp(req))]),tidying=first&&tidy(db,now);
  const prev=await db.get(name.pk,profileKey);
  if(prev?.state==='deleting')await purge(db,prev.partitionKey,prev.id);
  else if(prev)fail(409,'username_taken');
  const salt=randomBytes(16).toString('hex'),passwordHash=await hash(data.password,salt);
  const a=entity(name.pk,profileKey,{id:randomUUID(),name:name.name,state:'active',salt,passwordHash:passwordHash.toString('hex'),created:now(),guard:randomUUID()});
  const s=freshSession(a,now);
  try{await db.transaction([['create',a],['create',entity(a.partitionKey,generationKey(a.id),{owner:a.id})],['create',s.entry]]);}
  catch(e){
    if(!isRace(e))throw e;
    // The storage client repeats a write whose answer was lost and then trips over its own rows.
    // Finding this brand-new session proves that the first attempt went through.
    if(!await db.get(name.pk,s.entry.rowKey))fail(409,'username_taken');
  }
  const [device]=await Promise.all([remember(db,a,req,now,data.password),tidying].map(soon));
  return {user:user(a),token:s.token,device};
}
export async function login(db,req,data,pepper,now,hash){
  const u=username(data.username),p=data.password;
  if(!u||!validPassword(p))fail(401,'invalid_credentials');
  const device=deviceFrom(req),rk=device&&deviceKey(u.pk,device),home=household(clientIp(req));
  // Both rows are asked for whether or not they exist, so an unknown nickname costs the same work as a wrong password.
  // A device row that cannot be read leaves the browser unknown, which is how every browser was treated before.
  const [row,mark]=await Promise.all([db.get(u.pk,profileKey),rk ? db.get(u.pk,rk).catch(()=>null) : null]);
  const a=row?.state==='active'?row:null,knows=!!a&&!!mark&&known(mark,a,now());
  // A browser that has opened this account before is counted by itself, in a part of the table of its own. What happens in
  // any other browser, also one that shares its address, takes nothing from it. Many people can share an address, so it keeps
  // new browsers apart only as well as it can. When it is full, no nickname gets a counter of its own.
  const counters=knows ? [[12,75,'browser',rk]] : [[240,10,'address',home],[12,75,'nickname at address',home,u.pk],[60,75,'nickname',u.pk]];
  const first=await count(db,knows?'browser':'login',pepper,now,...counters),tidying=first&&tidy(db,now);
  // Where she has opened the account with this password before, she waits for nobody's turn.
  if(!(knows&&proven(mark,device,a,p))&&!await matches(p,a,hash,knows))fail(401,'invalid_credentials');
  const s=freshSession(a,now);
  for(let i=0;i<8;i++){
    const current=await accountGuard(db,u.pk,a.id);
    try{await db.transaction([touch(current),['create',s.entry]]);}
    catch(e){
      if(!isRace(e))throw e;
      // As in registration, the session may already be there.
      if(!await db.get(u.pk,s.entry.rowKey))continue;
    }
    const [remembered]=await Promise.all([remember(db,a,req,now,p),forget(db,u.pk,'s.',row=>row.expires<=now()),tidying].map(soon));
    return {user:user(current),token:s.token,device:remembered};
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
export async function logout(db,auth){
  try{await db.remove(auth.a.partitionKey,auth.session.rowKey,auth.session.etag);}
  catch(e){if(!isRace(e))throw e;}
}
export async function deleteAccount(db,auth,data,pepper,now,hash){
  // Only a browser that is signed in to this account gets this far, so the account is the only counter.
  await count(db,'delete',pepper,now,[12,75,'account',auth.a.partitionKey]);
  if(!validPassword(data.password)||!await matches(data.password,auth.a,hash,true))fail(401,'invalid_credentials');
  const {id,partitionKey:pk}=auth.a;
  for(let i=0;i<8;i++){
    const a=await db.get(pk,profileKey);
    if(!a||a.id!==id)return;
    if(a.state==='deleting'){await purge(db,pk,id);return;}
    try{await db.transaction([['update',entity(pk,profileKey,{state:'deleting',deletionSession:auth.session.rowKey,deletionGuard:id}),'Merge',{etag:a.etag}],
      ['upsert',entity(pk,generationKey(id),{owner:id}),'Replace']]);}
    catch(e){if(isRace(e))continue;throw e;}
    await purge(db,pk,id);return;
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
