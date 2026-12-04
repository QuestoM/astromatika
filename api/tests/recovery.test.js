import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {createHandler} from '../src/handler.js';
import {mailReferences} from '../src/recovery.js';

const origin='https://academy.test', day=86400000;
const error=statusCode=>Object.assign(Error('test storage'),{statusCode});
function fixture() {
  const entries=new Map(); let clock=Date.UTC(2026,10,1),etag=0;
  const key=(pk,rk)=>pk+'|'+rk;
  const db={
    get:async(pk,rk)=>entries.get(key(pk,rk)),
    list:async(pk,prefix,limit,after='')=>[...entries.values()].filter(x=>x.partitionKey===pk&&x.rowKey.startsWith(prefix)&&x.rowKey>after).sort((a,b)=>a.rowKey.localeCompare(b.rowKey)).slice(0,limit),
    remove:async(pk,rk)=>{if(!entries.delete(key(pk,rk)))throw error(404);},
    transaction:async actions=>{
      for(const [op,row,,options] of actions){
        const id=key(row.partitionKey,row.rowKey),old=entries.get(id);
        if(op==='create'&&old)throw error(409);
        if(options?.etag&&options.etag!==old?.etag)throw error(412);
        entries.set(id,{...row,etag:String(++etag)});
      }
    },
  };
  const now=()=>clock;
  const handler=createHandler({origin,store:async()=>db,pepper:()=>'test-only',now});
  async function call(action,method,data,more={}) {
    const req=new Request(origin+'/api/academy/'+action,{method,headers:{origin,'content-type':'application/json',...more},body:data===undefined?undefined:JSON.stringify(data)});
    req.params={action};
    return handler(req);
  }
  return {call,db,now,advance:n=>{clock+=n;},entries};
}
const identity = login=>({'x-ms-client-principal':Buffer.from(JSON.stringify({userId:'azure-assigned',userDetails:login,identityProvider:'github',userRoles:['authenticated']})).toString('base64')});
test('callback requests never expose account existence, require a phone, and only a verified owner can read or erase the private case',async()=>{
  const f=fixture();
  assert.equal((await f.call('recovery','POST',{nickname:'learner'})).status,400);
  assert.equal((await f.call('recovery','POST',{phone:'x<script>'})).status,400);
  assert.equal((await f.call('recovery','POST',{phone:'+12025550132',password:'private'})).status,400);
  const body={phone:'+1 (202) 555-0132',nickname:'class alias'};
  const created=await f.call('recovery','POST',body);
  assert.equal(created.status,202);
  const retry=await f.call('recovery','POST',body);
  assert.equal(retry.status,202); assert.notEqual(retry.jsonBody.cancel,created.jsonBody.cancel);
  assert.equal((await f.call('recovery-inbox','GET')).status,403);
  assert.equal((await f.call('recovery-inbox','GET',undefined,identity('other'))).status,403);
  let page=(await f.call('recovery-inbox','GET',undefined,identity('QuestoM'))).jsonBody;
  assert.equal(page.requests.length,1); assert.equal(page.requests[0].phone,'+12025550132');
  assert.deepEqual(Object.keys(page.requests[0]).sort(),['createdAt','id','nickname','phone']);
  assert.equal((await f.call('recovery-close','POST',{ticket:created.jsonBody.ticket})).status,403);
  await f.call('recovery-cancel','POST',retry.jsonBody);
  assert.equal((await f.call('recovery-inbox','GET',undefined,identity('questom'))).jsonBody.requests.length,1);
  await f.call('recovery-close','POST',{ticket:created.jsonBody.ticket},identity('questom'));
  assert.equal((await f.call('recovery-inbox','GET',undefined,identity('questom'))).jsonBody.requests.length,0);
});
test('notification access reveals only opaque references; cases expire after 30 days and can be cancelled by the original receipt',async()=>{
  const f=fixture();
  const request=new Request(origin+'/api/academy/recovery-notices',{headers:{'x-academy-notice':'test-ref-only'}});
  const verifier=createHash('sha256').update('test-ref-only').digest('hex');
  const a=await f.call('recovery','POST',{phone:'03-5551234'});
  const refs=await mailReferences(f.db,request,f.now,verifier);
  assert.match(refs.references[0],/^ASTRO-[a-f0-9]{20}$/);
  assert.doesNotMatch(JSON.stringify(refs),/5551234|03-|nickname|phone/);
  assert.equal((await f.call('recovery-notices','GET')).status,403);
  await f.call('recovery-cancel','POST',a.jsonBody);
  assert.equal((await mailReferences(f.db,request,f.now,verifier)).references.length,0);
  await f.call('recovery','POST',{phone:'03-5551234'});
  const reopened=await mailReferences(f.db,request,f.now,verifier);
  assert.equal(reopened.references.length,1);
  assert.notEqual(reopened.references[0],refs.references[0],'a fresh request after withdrawal must trigger its own email');
  f.advance(day*30);
  assert.deepEqual((await mailReferences(f.db,request,f.now,verifier)).references,[]);
  assert.equal([...f.entries.values()].filter(e=>e.phone).length,0);
});

test('the Azure SDK pages the private queue and cancels a callback against real local Tables', {skip:process.env.ACADEMY_AZURITE_TEST!=='1'}, async()=>{
  const {TableClient}=await import('@azure/data-tables');
  const {AccountTable}=await import('../src/store.js');
  const {requestCallback,cancelCallback}=await import('../src/recovery.js');
  const {randomBytes}=await import('node:crypto');
  const client=TableClient.fromConnectionString('UseDevelopmentStorage=true','AcademyAccounts');
  await client.createTable();
  const db=new AccountTable(client), req=new Request(origin), now=Date.now;
  const created=await requestCallback(db,req,{phone:'+12025550144',nickname:'qa-'+randomBytes(4).toString('hex')},'emulator-test-'+randomBytes(5).toString('hex'),now);
  try {
    const rows=await db.list('support.callbacks','r.');
    assert.ok(rows.some(row=>row.rowKey===created.ticket));
    assert.ok((await db.list('support.callbacks','r.',100,created.ticket)).every(row=>row.rowKey>created.ticket));
  } finally {
    await cancelCallback(db,created);
    assert.equal(await db.get('support.callbacks',created.ticket),null);
  }
});
