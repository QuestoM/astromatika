import { createHash, timingSafeEqual } from 'node:crypto';
import { fail } from './protocol.js';
import { statusOf } from './store.js';

const partition = 'support.callbacks';
const day = 86400000;
const digest = value => createHash('sha256').update(value).digest('hex');
const secretEquals = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length===64 && b.length===64 &&
  timingSafeEqual(Buffer.from(a,'ascii'), Buffer.from(b,'ascii'));
const validTicket = value => typeof value==='string' && /^r\.\d{8}\.[a-f0-9]{32}$/.test(value);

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
