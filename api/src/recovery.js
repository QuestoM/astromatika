import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { fail } from './protocol.js';
import { throttleRecovery } from './accounts.js';
import { statusOf } from './store.js';
import { noticeVerifier } from './recovery-notice-key.js';

const partition = 'support.callbacks';
const day = 86400000;
const digest = value => createHash('sha256').update(value).digest('hex');
const secretEquals = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length===64 && b.length===64 &&
  timingSafeEqual(Buffer.from(a,'ascii'), Buffer.from(b,'ascii'));
const validTicket = value => typeof value==='string' && /^r\.\d{8}\.[a-f0-9]{32}$/.test(value);
const safeBody = (data, fields) => Object.keys(data).every(k => fields.includes(k));

function phoneValue(input) {
  if (typeof input!=='string' || input.length>32 || !/^[+\d .()-]+$/.test(input)) fail(400,'invalid_phone');
  let n=input.replace(/[ .()-]/g,'');
  if (n.startsWith('00')) n='+'+n.substring(2);
  if (/^0[2-9]\d{7,8}$/.test(n)) n='+972'+n.substring(1);
  if (!/^\+[1-9]\d{7,14}$/.test(n)) fail(400,'invalid_phone');
  return n;
}
async function rows(db, now, after='') {
  // Date-prefixed keys keep the oldest requests first even after the first page is full.
  for (;;) {
    const batch=await db.list(partition,'r.',101,after);
    const expired=batch.filter(r=>Number(r.createdAt) <= now()-30*day);
    if (!expired.length) return batch;
    await Promise.all(expired.map(row=>db.remove(partition,row.rowKey,row.etag).catch(e=>{
      if (![404,412].includes(statusOf(e))) throw e;
    })));
  }
}
export async function requestCallback(db,req,data,pepper,now) {
  if (!safeBody(data,['phone','nickname'])) fail(400,'invalid_request');
  const phone=phoneValue(data.phone);
  const nickname=(data.nickname??'');
  if(typeof nickname!=='string'||nickname.length>48||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(nickname)) fail(400,'invalid_request');
  await throttleRecovery(db,req,phone,pepper,now);
  await rows(db,now);
  const createdAt=now();
  const date=new Date(createdAt).toISOString().slice(0,10).replaceAll('-','');
  const handle=nickname.trim().normalize('NFC');
  const keyed=createHmac('sha256',pepper).update('callback\0'+date+'\0'+phone+'\0'+handle).digest('hex').slice(0,32);
  const rowKey='r.'+date+'.'+keyed;
  const cancel=randomBytes(24).toString('base64url');
  try {
    await db.transaction([['create',{partitionKey:partition,rowKey,phone,nickname:handle,createdAt,cancelHash:digest(cancel)}]]);
    return {accepted:true,ticket:rowKey,cancel};
  } catch (e) {
    if(statusOf(e)!==409) throw e;
    // Retries acknowledge receipt without issuing control over someone else's original callback.
    return {accepted:true,ticket:'r.'+date+'.'+randomBytes(16).toString('hex'),cancel};
  }
}
export async function cancelCallback(db,data) {
  if (!validTicket(data.ticket)||typeof data.cancel!=='string'||data.cancel.length!==32) fail(400,'invalid_request');
  const row=await db.get(partition,data.ticket);
  if(row && secretEquals(row.cancelHash,digest(data.cancel)))
    await db.remove(partition,data.ticket,row.etag).catch(e=>{if(![404,412].includes(statusOf(e))) throw e;});
  return {ok:true};
}
export function requireCallbackOwner(req) {
  // SWA authenticates this protected route and supplies its own client principal.
  // An Academy nickname has no bearing on access to contact details.
  let identity;
  try { identity=JSON.parse(Buffer.from(req.headers.get('x-ms-client-principal')||'','base64').toString('utf8')); } catch {}
  if (identity?.identityProvider!=='github' || identity.userDetails?.toLowerCase()!=='questom' ||
      !identity.userId || !Array.isArray(identity.userRoles) || !identity.userRoles.includes('authenticated')) fail(403,'owner_only');
}
export async function inbox(db,req,now) {
  requireCallbackOwner(req);
  const after=new URL(req.url).searchParams.get('after') || '';
  if(after && !validTicket(after)) fail(400,'invalid_request');
  const pending=await rows(db,now,after);
  return {next:pending.length>100?pending[99].rowKey:null,requests:pending.slice(0,100).map(row=>({id:row.rowKey,phone:row.phone,nickname:row.nickname,createdAt:row.createdAt}))};
}
export async function closeCallback(db,req,data) {
  requireCallbackOwner(req);
  if (!validTicket(data.ticket)) fail(400,'invalid_request');
  await db.remove(partition,data.ticket).catch(e=>{if(statusOf(e)!==404) throw e;});
  return {ok:true};
}
export async function mailReferences(db,req,now,verifier=noticeVerifier) {
  const token=req.headers.get('x-academy-notice')||'';
  if(!token || token.length>256 || !secretEquals(digest(token),verifier)) fail(403,'not_allowed');
  const after=new URL(req.url).searchParams.get('after') || '';
  if(after && !validTicket(after)) fail(400,'invalid_request');
  const pending=await rows(db,now,after);
  return {next:pending.length>100?pending[99].rowKey:null,references:pending.slice(0,100).map(row=>'ASTRO-'+digest(row.rowKey+':'+row.cancelHash).slice(0,20))};
}
