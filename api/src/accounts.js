import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import {isIP} from 'node:net';
import {promisify} from 'node:util';
import {fail} from './protocol.js';
import {isRace} from './store.js';

const derive=promisify(scrypt);
const days30=30*24*60*60;
const cookieName='__Host-astro_session';
const digest=v=>createHash('sha256').update(v).digest('hex');
const fakeSalt=randomBytes(16).toString('hex');
const fakeHash=Buffer.alloc(64);
let activeHashes=0;
const profileKey='account';
const generationKey=id=>'generation.'+id;
const entity=(pk,rk,props)=>({partitionKey:pk,rowKey:rk,...props});
const touch=a=>['update',entity(a.partitionKey,profileKey,{guard:randomUUID()}),'Merge',{etag:a.etag}];
export const cookie=(token='')=>({name:cookieName,value:token,path:'/',httpOnly:true,secure:true,sameSite:'Lax',maxAge:token?days30:0});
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
async function passwordHash(p,salt) {
  if(activeHashes>=4)fail(503,'busy',undefined,{'Retry-After':'2'});
  activeHashes++;
  try{return await derive(p,Buffer.from(salt,'hex'),64,{N:65536,r:8,p:2,maxmem:96*1024*1024});}
  finally{activeHashes--;}
}
async function matches(p,a) {
  const got=await passwordHash(p,a?.salt||fakeSalt);
  const expected=a ? Buffer.from(a.passwordHash,'hex') : fakeHash;
  return got.length===expected.length&&timingSafeEqual(got,expected)&&!!a;
}
function freshSession(a,now) {
  // The opaque base64url value routes straight to one user's partition; the
  // independent 256-bit random half is never written to storage or a log.
  const token=Buffer.concat([Buffer.from(a.partitionKey.slice(2),'hex'),randomBytes(32)]).toString('base64url');
  return {token,entry:entity(a.partitionKey,'s.'+digest(token),{owner:a.id,expires:now()+days30*1000})};
}
function tokenFrom(req){
  const matches=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='));
  if(matches.length!==1)return null;
  const token=matches[0].slice(cookieName.length+1);
  if(!/^[A-Za-z0-9_-]{86}$/.test(token))return null;
  const raw=Buffer.from(token,'base64url');
  return raw.length===64&&raw.toString('base64url')===token ? {pk:'u.'+raw.subarray(0,32).toString('hex'),rk:'s.'+digest(token)} : null;
}
export async function authenticate(db,req,now,allowDeleting=false) {
  const s=tokenFrom(req);if(!s)return null;
  const [a,session]=await Promise.all([db.get(s.pk,profileKey),db.get(s.pk,s.rk)]);
  if(!session||!a||session.owner!==a.id||(!allowDeleting&&a.state!=='active'))return null;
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
async function takeBucket(db,pk,rk,limit,windowMs,now){
  for(let i=0;i<12;i++){
    const prev=await db.get(pk,rk),t=now(),fresh=!prev||prev.start+windowMs<=t;
    if(!fresh&&prev.count>=limit)fail(429,'rate_limited',undefined,{'Retry-After':String(Math.max(1,Math.ceil((prev.start+windowMs-t)/1000)))});
    const row=entity(pk,rk,{start:fresh?t:prev.start,count:fresh?1:prev.count+1});
    try{await db.transaction([prev?['update',row,'Replace',{etag:prev.etag}]:['create',row]]);return;}
    catch(e){if(!isRace(e))throw e;}
  }
  fail(429,'rate_limited',undefined,{'Retry-After':'2'});
}
async function throttle(db,req,action,name,pepper,now){
  if(!pepper)throw Error('missing rate configuration');
  const key=(kind,value)=>createHmac('sha256',pepper).update(kind+'\0'+value).digest('hex');
  const reg=action==='register', windowMs=reg?3600000:900000,pk='rate.'+action;
  // The IP gate comes first so invalid or novel names cannot create unrestricted name buckets.
  await takeBucket(db,pk,key('ip',clientIp(req)),reg?24:90,windowMs,now);
  await takeBucket(db,pk,key('name',name),reg?5:12,windowMs,now);
}
export async function throttleRecovery(db,req,phone,pepper,now) {
  if (!pepper) throw Error('missing rate configuration');
  const key=(kind,value)=>createHmac('sha256',pepper).update('callback.'+kind+'\0'+value).digest('hex');
  await takeBucket(db,'rate.recovery',key('ip',clientIp(req)),14,3600000,now);
  await takeBucket(db,'rate.recovery',key('phone',phone),4,86400000,now);
}
export async function accountGuard(db,pk,uid){
  const a=await db.get(pk,profileKey);
  if(!a||a.id!==uid||a.state!=='active')fail(401,'not_authenticated');
  return a;
}
export const guardAction=touch;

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
export async function register(db,req,data,pepper,now){
  const name=username(data.username);
  if(!name)fail(400,'invalid_username');
  if(!validPassword(data.password))fail(400,'invalid_password');
  await throttle(db,req,'register',name.pk,pepper,now);
  const prev=await db.get(name.pk,profileKey);
  if(prev?.state==='deleting')await purge(db,prev.partitionKey,prev.id);
  else if(prev)fail(409,'username_taken');
  const salt=randomBytes(16).toString('hex'),hash=await passwordHash(data.password,salt);
  const a=entity(name.pk,profileKey,{id:randomUUID(),name:name.name,state:'active',salt,passwordHash:hash.toString('hex'),created:now(),guard:randomUUID()});
  const s=freshSession(a,now);
  try{await db.transaction([['create',a],['create',entity(a.partitionKey,generationKey(a.id),{owner:a.id})],['create',s.entry]]);}
  catch(e){if(isRace(e))fail(409,'username_taken');throw e;}
  return {user:user(a),token:s.token};
}
export async function login(db,req,data,pepper,now){
  const u=username(data.username),p=data.password;
  if(!u||!validPassword(p))fail(401,'invalid_credentials');
  await throttle(db,req,'login',u.pk,pepper,now);
  const row=await db.get(u.pk,profileKey),a=row?.state==='active'?row:null;
  if(!await matches(p,a))fail(401,'invalid_credentials');
  const s=freshSession(a,now);
  for(let i=0;i<8;i++){
    const current=await accountGuard(db,u.pk,a.id);
    try{await db.transaction([touch(current),['create',s.entry]]);return {user:user(current),token:s.token};}
    catch(e){if(!isRace(e))throw e;}
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
export async function logout(db,auth){
  try{await db.remove(auth.a.partitionKey,auth.session.rowKey,auth.session.etag);}
  catch(e){if(!isRace(e))throw e;}
}
export async function deleteAccount(db,req,auth,data,pepper,now){
  await throttle(db,req,'delete',auth.a.partitionKey,pepper,now);
  if(!validPassword(data.password)||!await matches(data.password,auth.a))fail(401,'invalid_credentials');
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
