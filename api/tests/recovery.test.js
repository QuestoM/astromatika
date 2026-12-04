import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash,randomBytes} from 'node:crypto';
import {createHandler} from '../src/handler.js';
import {cancelCallback} from '../src/recovery.js';

const origin='https://academy.test', day=86400000;
const partition='support.callbacks';
const error=statusCode=>Object.assign(Error('test storage'),{statusCode});
const identity = login=>({'x-ms-client-principal':Buffer.from(JSON.stringify({userId:'azure-assigned',userDetails:login,identityProvider:'github',userRoles:['authenticated']})).toString('base64')});

function legacyRequest(now) {
  const cancel=randomBytes(24).toString('base64url');
  const date=new Date(now).toISOString().slice(0,10).replaceAll('-','');
  const ticket='r.'+date+'.'+randomBytes(16).toString('hex');
  return {
    receipt:{ticket,cancel},
    row:{partitionKey:partition,rowKey:ticket,cancelHash:createHash('sha256').update(cancel).digest('hex'),
      phone:'+12025550132',nickname:'class alias',createdAt:now},
  };
}

function caller(handler) {
  return async (action,method,data,more={}) => {
    const req=new Request(origin+'/api/academy/'+action,{method,headers:{origin,'content-type':'application/json',...more},body:data===undefined?undefined:JSON.stringify(data)});
    req.params={action};
    return handler(req);
  };
}

function fixture() {
  const entries=new Map();
  let clock=Date.UTC(2026,10,1);
  const key=(pk,rk)=>pk+'|'+rk;
  const db={
    get:async(pk,rk)=>entries.get(key(pk,rk)),
    list:async(pk,prefix,limit,after='')=>[...entries.values()].filter(x=>x.partitionKey===pk&&x.rowKey.startsWith(prefix)&&x.rowKey>after).sort((a,b)=>a.rowKey.localeCompare(b.rowKey)).slice(0,limit),
    remove:async(pk,rk)=>{if(!entries.delete(key(pk,rk)))throw error(404);},
  };
  const call=caller(createHandler({origin,store:async()=>db,now:()=>clock}));
  function seed() {
    const {row,receipt}=legacyRequest(clock);
    entries.set(key(partition,row.rowKey),row);
    return receipt;
  }
  return {seed,call,entries,advance:n=>{clock+=n;}};
}

test('retired callback collection and notification endpoints return 404 without opening storage',async()=>{
  let opened=0;
  const call=caller(createHandler({origin,store:async()=>{opened++;throw Error('unexpected read');}}));
  const request=await call('recovery','POST',{phone:'+12025550132',nickname:'old client'});
  const notices=await call('recovery-notices','GET',undefined,{'x-academy-notice':'retired-notice-key'});
  for(const response of [request,notices]) {
    assert.equal(response.status,404);
    assert.deepEqual(response.jsonBody,{error:'not_found'});
  }
  assert.equal(opened,0);
});

test('only the verified owner can read or close a previously submitted callback',async()=>{
  const f=fixture(), previous=f.seed();
  assert.equal((await f.call('recovery-inbox','GET')).status,403);
  assert.equal((await f.call('recovery-inbox','GET',undefined,identity('other'))).status,403);
  const page=(await f.call('recovery-inbox','GET',undefined,identity('QuestoM'))).jsonBody;
  assert.equal(page.requests.length,1);
  assert.equal(page.requests[0].id,previous.ticket);
  assert.equal(page.requests[0].phone,'+12025550132');
  assert.deepEqual(Object.keys(page.requests[0]).sort(),['createdAt','id','nickname','phone']);
  assert.equal((await f.call('recovery-close','POST',{ticket:previous.ticket})).status,403);
  assert.equal((await f.call('recovery-close','POST',{ticket:previous.ticket},identity('questom'))).status,200);
  assert.equal(f.entries.size,0);
});

test('legacy receipts still withdraw their own requests and the inbox expires old cases',async()=>{
  const f=fixture(), first=f.seed(), second=f.seed();
  await f.call('recovery-cancel','POST',{ticket:first.ticket,cancel:second.cancel});
  assert.equal(f.entries.size,2);
  await f.call('recovery-cancel','POST',first);
  assert.equal(f.entries.size,1);
  f.advance(day*30);
  assert.deepEqual((await f.call('recovery-inbox','GET',undefined,identity('questom'))).jsonBody.requests,[]);
  assert.equal(f.entries.size,0);
});

test('the Azure SDK pages the private queue and cancels a legacy request against real local Tables', {skip:process.env.ACADEMY_AZURITE_TEST!=='1'}, async()=>{
  const {TableClient}=await import('@azure/data-tables');
  const {AccountTable}=await import('../src/store.js');
  const client=TableClient.fromConnectionString('UseDevelopmentStorage=true','AcademyAccounts');
  await client.createTable();
  const db=new AccountTable(client), {row,receipt}=legacyRequest(Date.now());
  await db.transaction([['create',row]]);
  try {
    assert.ok((await db.list(partition,'r.')).some(r=>r.rowKey===receipt.ticket));
    assert.ok((await db.list(partition,'r.',100,receipt.ticket)).every(r=>r.rowKey>receipt.ticket));
  } finally {
    await cancelCallback(db,receipt);
    assert.equal(await db.get(partition,receipt.ticket),null);
  }
});
