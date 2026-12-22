import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createHandler } from '../src/handler.js';
import { AccountTable } from '../src/store.js';
import { username } from '../src/accounts.js';
import { validComicDocument } from '../src/comic-document.js';
import { DOMAINS, MAX_DOC, encodeDoc, decodeDoc } from '../src/protocol.js';

const origin='https://academy.test';
const error=n=>Object.assign(new Error('table error'),{statusCode:n});
class MemoryTable {
  rows=new Map(); serial=0;
  key(pk,rk){return pk+'|'+rk;}
  async get(pk,rk){return structuredClone(this.rows.get(this.key(pk,rk))||null);}
  async list(pk,prefix='',limit=Infinity){return [...this.rows.values()].filter(e=>e.partitionKey===pk&&e.rowKey.startsWith(prefix)).slice(0,limit).map(e=>({...e}));}
  async remove(pk,rk,etag){const k=this.key(pk,rk),prev=this.rows.get(k);if(!prev)throw error(404);if(etag&&prev.etag!==etag)throw error(412);this.rows.delete(k);}
  async transaction(actions){
    if(this.failFinalDelete&&actions.some(([op,e])=>op==='delete'&&e.rowKey==='account')){this.failFinalDelete=false;throw error(503);}
    const next=new Map(this.rows);const ps=new Set(actions.map(a=>a[1].partitionKey));assert.equal(ps.size,1);assert.ok(actions.length<=100);
    const used=new Set();
    for(const [type,row,mode,options] of actions){
      const k=this.key(row.partitionKey,row.rowKey),prev=next.get(k);assert.ok(!used.has(k));used.add(k);
      if(type==='create'&&prev)throw error(409);
      if((type==='update'||type==='delete')&&!prev)throw error(404);
      if(options?.etag&&prev?.etag!==options.etag)throw error(412);
      if(type==='delete')next.delete(k);
      else next.set(k,{...(mode==='Merge'?prev:null),...structuredClone(row),etag:'etag'+(++this.serial)});
    }
    this.rows=next;
  }
}
function fixture(db=new MemoryTable()){
  let time=Date.now();
  const act=createHandler({store:async()=>db,pepper:()=> 'local-test-pepper',origin,now:()=>time});
  async function call(action,method='GET',data,options={}){
    const [name,doc]=action.split('/');
    const headers=new Headers({'content-type':'application/json','x-azure-clientip':'192.0.2.10',...options.headers});
    if(method!=='GET' && !headers.has('origin'))headers.set('origin',origin);
    if(options.session){headers.set('cookie',options.session.cookie);headers.set('x-academy-user',options.session.id);}
    if(options.expected!==undefined)headers.set('x-academy-user',options.expected);
    const req=new Request((options.upstream||origin)+'/api/academy/'+action,{method,headers,body:data===undefined?undefined:JSON.stringify(data)});
    req.params={action:name,...doc?{doc}:{}};
    return act(req);
  }
  async function account(name='טייסת אחת'){
    const res=await call('register','POST',{username:name,password:'abc123'});assert.equal(res.status,201,JSON.stringify(res.jsonBody));
    return {id:res.jsonBody.user.id,cookie:res.cookies[0].name+'='+res.cookies[0].value};
  }
  return {db,call,account,advance:ms=>time+=ms};
}
test('normalized names, signup race, unique salted hashes, host-only cookie and expiry',async()=>{
  assert.equal(username('  Pilot  ONE ').pk,username('pilot one').pk);assert.equal(username('א'),null);
  const f=fixture();assert.deepEqual((await f.call('session')).jsonBody,{user:null});
  const body={username:'  Pilot One ',password:'123456'};
  const attempts=await Promise.all([f.call('register','POST',body),f.call('register','POST',{...body,username:'pilot ONE'})]);
  assert.deepEqual(attempts.map(r=>r.status).sort(),[201,409]);
  const res=attempts.find(r=>r.status===201),c=res.cookies[0],s={id:res.jsonBody.user.id,cookie:c.name+'='+c.value};
  assert.match(s.id,/^[a-f0-9-]{36}$/);assert.equal(c.name,'__Host-astro_session');assert.equal(c.httpOnly,true);assert.equal(c.secure,true);assert.equal(c.path,'/');assert.equal(c.domain,undefined);assert.equal(c.sameSite,'Lax');assert.equal(c.maxAge,2592000);
  const other=await f.call('register','POST',{username:'שם נוסף',password:'123456'});assert.equal(other.status,201);
  const profiles=[...f.db.rows.values()].filter(r=>r.rowKey==='account');
  assert.equal(profiles.length,2);assert.notEqual(profiles[0].salt,profiles[1].salt);assert.notEqual(profiles[0].passwordHash,profiles[1].passwordHash);
  const persisted=JSON.stringify([...f.db.rows.values()]);assert.ok(!persisted.includes(c.value));assert.ok(!persisted.includes('"password":'));
  assert.equal((await f.call('session','GET',undefined,{session:s})).jsonBody.user.id,s.id);
  f.advance(30*86400000+1);assert.deepEqual((await f.call('session','GET',undefined,{session:s})).jsonBody,{user:null});
  assert.equal((await f.call('progress','GET',undefined,{session:s})).status,401);
});
test('SWA internal upstream routing accepts same-origin browser calls; foreign Origin or fetch context still fails',async()=>{
  const f=fixture(),proxy={upstream:'https://internal-functions.example.test',headers:{'sec-fetch-site':'same-origin'}};
  const health=await f.call('health','GET',undefined,proxy);
  assert.equal(health.status,200);assert.deepEqual(health.jsonBody,{ok:true});
  const guest=await f.call('session','GET',undefined,proxy);assert.deepEqual(guest.jsonBody,{user:null});
  const res=await f.call('register','POST',{username:'proxy test',password:'123456'},proxy);assert.equal(res.status,201);
  const wrong=await f.call('register','POST',{username:'proxy other',password:'123456'},{
    upstream:proxy.upstream,headers:{origin:'https://foreign.example.test','x-academy-request':'1'}
  });assert.equal(wrong.status,403);assert.equal(wrong.jsonBody.error,'origin_denied');
  const cross=await f.call('session','GET',undefined,{upstream:proxy.upstream,headers:{'sec-fetch-site':'cross-site'}});
  assert.equal(cross.status,403);assert.equal(cross.headers['Access-Control-Allow-Origin'],undefined);
  const req=new Request(proxy.upstream+'/api/academy/login',{method:'POST',headers:{'Content-Type':'application/json','X-Academy-Request':'1'},body:'{}'});
  req.params={action:'login'};
  const missing=await createHandler({store:async()=>f.db,origin,pepper:()=>'test'})(req);
  assert.equal(missing.status,403,'unsafe request still requires the actual browser Origin');
});

test('generic invalid login, per-user sessions, authenticated scope fencing and revocation',async()=>{
  const f=fixture(),a=await f.account('User A'),b=await f.account('User B');
  for(const name of ['User A','Unknown User']){
    const deny=await f.call('login','POST',{username:name,password:'badpass'});assert.equal(deny.status,401);assert.deepEqual(deny.jsonBody,{error:'invalid_credentials'});
  }
  const fresh=await f.call('login','POST',{username:'USER A',password:'abc123'});assert.equal(fresh.status,200);
  const a2={id:a.id,cookie:fresh.cookies[0].name+'='+fresh.cookies[0].value};assert.notEqual(a2.cookie,a.cookie);
  for(const [path,method,body] of [['progress','GET'],['progress/typing','PUT',{base:null,value:{level:1}}],['logout','POST',{}],['account','DELETE',{password:'abc123'}]]){
    const reject=await f.call(path,method,body,{session:b,expected:a.id});assert.equal(reject.status,409);assert.equal(reject.jsonBody.error,'scope_changed');
  }
  const out=await f.call('logout','POST',{}, {session:a});assert.equal(out.status,200);assert.equal(out.cookies[0].maxAge,0);
  assert.equal((await f.call('session','GET',undefined,{session:a})).jsonBody.user,null);
  assert.equal((await f.call('session','GET',undefined,{session:a2})).jsonBody.user.id,a.id);
});
test('conditional saves, concurrent conflicts, per-user visibility and version-filtered reads',async()=>{
  const f=fixture(),a=await f.account('first user'),b=await f.account('other user');
  const put=(base,level)=>f.call('progress/typing','PUT',{base,value:{level}},{session:a});
  const first=await Promise.all([put(null,1),put(null,2)]);assert.deepEqual(first.map(r=>r.status).sort(),[200,409]);
  const one=first.find(r=>r.status===200).jsonBody, conflict=first.find(r=>r.status===409).jsonBody;
  assert.equal(one.rev,1);assert.deepEqual(conflict,{error:'conflict',record:one});
  const update=await Promise.all([put(1,3),put(1,4)]);assert.deepEqual(update.map(r=>r.status).sort(),[200,409]);
  assert.deepEqual(update.find(r=>r.status===409).jsonBody.record,update.find(r=>r.status===200).jsonBody);
  await f.call('progress/station','PUT',{base:null,value:{track:'typing'}},{session:a});
  const delta=await f.call('progress','GET',undefined,{session:a,headers:{'x-academy-versions':'{"typing":2}'}});
  assert.deepEqual(delta.jsonBody,{records:{station:{rev:1,value:{track:'typing'}}}});
  assert.deepEqual((await f.call('progress','GET',undefined,{session:b})).jsonBody,{records:{}});
  assert.equal((await f.call('progress/browser','PUT',{base:null,value:{}},{session:a})).status,404);
  assert.equal((await f.call('progress/typing','PUT',{base:2,value:{browsingHistory:[]}},{session:a})).status,400);
});
test('comics keep reversible answers and all six bookmarks for the signed-in account', async () => {
  const f = fixture();
  const first = await f.account('Comic reader one'), second = await f.account('Comic reader two');
  const put = (session, base, value) => f.call('progress/comics', 'PUT', {base, value}, {session});
  const days = ['2024-02-26', '2024-02-29'];
  const before = {days, choices:{'pip-2':0}};
  const after = {lastBook:'pip',bookmarks:{pip:3,roni:50}, choices:{'pip-2':1,'roni-50':0}};
  assert.deepEqual((await put(first, null, before)).jsonBody,
    {rev:1, value:{choices:before.choices,bookmarks:{}}});
  assert.deepEqual((await put(first, 1, after)).jsonBody, {rev:2, value:after});
  const stale = await put(first, 1, before);
  assert.equal(stale.status, 409);
  assert.deepEqual(stale.jsonBody.record, {rev:2, value:after});
  assert.deepEqual((await f.call('progress','GET',undefined,{session:second})).jsonBody.records, {});
  assert.deepEqual((await f.call('progress','GET',undefined,{session:first})).jsonBody.records.comics,
    {rev:2,value:after});
  const wrongScope = await f.call('progress/comics','PUT',{base:2,value:before},{session:second,expected:first.id});
  assert.equal(wrongScope.jsonBody.error,'scope_changed');
  for (const invalid of [
    {bookmarks:{pip:0},choices:{}}, {bookmarks:{pip:51},choices:{}}, {bookmarks:{pip:1.5},choices:{}},
    {bookmarks:{pip:'1'},choices:{}}, {bookmarks:{unknown:2},choices:{}}, {bookmarks:[],choices:{}},
    {bookmarks:null,choices:{}}, {choices:{}}, {days,bookmarks:{},choices:{}},
    {...after,lastBook:'unknown'}, {...after,lastBook:'lyra'}, {...after,lastBook:['pip']},
    {...before,lastBook:'pip'},
    {days, choices:{'pip-0':0}}, {days, choices:{'pip-02':1}}, {days, choices:{'someone-1':1}},
    {days, choices:{'pip-1':'1'}}, {days, choices:[]}, {days, choices:{}, notes:'invalid'},
    {days:['2023-02-29'], choices:{}}, {days:['2024-2-29'], choices:{}}, {days:[null], choices:{}},
    {days:[days[0],days[0]], choices:{}}, {days:[...days].reverse(), choices:{}},
  ]) assert.equal((await put(first, 2, invalid)).status, 400);
  const visits = Array.from({length:51}, (_, index) => new Date(Date.UTC(2024,0,index+1)).toISOString().slice(0,10));
  const choices = {}, bookmarks = {};
  for (const speaker of ['kepler','luma','nitza','roni','pip','lyra']) {
    bookmarks[speaker] = 50;
    for (let page = 1; page <= 50; page++) choices[speaker + '-' + page] = page % 2;
  }
  const complete = {bookmarks, choices,lastBook:'nitza'};
  assert.equal(Object.keys(choices).length, 300);
  assert.deepEqual((await put(first, 2, complete)).jsonBody, {rev:3, value:complete});
  assert.equal((await put(first, 3, {days:visits, choices})).status, 400);
  assert.equal((await put(first, 3, {bookmarks, choices:{'nitza-51':1}})).status, 400);
  // A still-open daily reader only knows the first two pages. It can change
  // a choice, but must not erase the reader's later choices or bookmarks.
  const revised = {...complete,choices:{...choices,'pip-2':1}};
  assert.deepEqual((await put(first, 3, {days,choices:{'pip-2':1}})).jsonBody, {rev:4, value:revised});
  assert.deepEqual((await f.call('progress','GET',undefined,{session:first})).jsonBody.records.comics,
    {rev:4, value:revised});
});

test('mind accepts bounded level evidence only for the signed-in learner',async()=>{
  const f=fixture(), session=await f.account('Mind player'), other=await f.account('Mind sibling');
  const put=(base,value,options={session})=>f.call('progress/mind','PUT',{base,value},options);
  const one=[2,'a'.repeat(64)], two=[4,'b'.repeat(64)];
  const slot={seed:4,at:2,assisted:false,solved:true,proofs:[one,two]};
  const initial={slots:{'turn/1':slot}}, more={slots:{...initial.slots,'rails/12':slot}};
  assert.equal((await put(null,initial,{})).status,401);
  assert.equal((await put(null,initial,{session,expected:other.id})).status,409);
  assert.deepEqual((await put(null,initial)).jsonBody,{rev:1,value:initial});
  assert.equal((await put(null,more)).status,409);
  assert.deepEqual((await put(1,more)).jsonBody,{rev:2,value:more});
  for(const bad of [
    {answers:[]},{slots:[]},
    ...['unknown/1','fold/0','safe/02','orbit/13','cargo/1/1'].map(id=>({slots:{[id]:slot}})),
    ...[{text:'drawing'},{assisted:true},{solved:false},{seed:-1},{at:0},{seed:4.5},{proofs:[null]},
      {proofs:[two,one]},{proofs:[one,[2,two[1]]]},{proofs:[one,[3,one[1]]]},{proofs:[one,two,two]},
      {proofs:[[1,one[1]]]},{proofs:[[5,one[1]]]},{proofs:[[2,'choice-B']]},
      {proofs:[],seed:1,assisted:false},{proofs:[],seed:0,solved:true}
    ].map(changes=>({slots:{'turn/1':{...slot,...changes}}})),
  ]) assert.equal((await put(2,bad)).status,400);
  assert.deepEqual((await f.call('progress','GET',undefined,{session})).jsonBody.records.mind,{rev:2,value:more});
  assert.deepEqual((await f.call('progress','GET',undefined,{session:other})).jsonBody.records,{});
});

test('baskets and rover programs are independent, strictly bounded and private', async()=>{
  const f=fixture(), session=await f.account('Market player'), other=await f.account('Rover sibling');
  const expected={};
  for (const domain of ['market','rover']) {
    const put=(base,value,options={session})=>f.call('progress/'+domain,'PUT',{base,value},options);
    const draft=domain==='market'?[0,2,1]:[3,1,0,2];
    const slot={draft,seed:4,at:10,assisted:false,solved:true,proofs:[[2,0],[4,1]]};
    const value={slots:{12:slot}};
    assert.equal((await put(null,value,{})).status,401);
    assert.equal((await put(null,value,{session,expected:other.id})).status,409);
    expected[domain]={rev:1,value};
    assert.deepEqual((await put(null,value)).jsonBody,expected[domain]);
    assert.equal((await put(null,value)).status,409);
    const draft2=domain==='market'?[2,3,2,0,1,1,3,0,1,3]:[2,3,4,5,1,1,3,0,2];
    for (const slots of [{25:slot},{'01':slot},{13:{...slot,draft:[1,domain==='market'?4:6]}},{24:{...slot,draft:[...draft2,1]}}])
      assert.equal((await put(1,{slots})).status,400);
    for (const bad of [{draft:['text']},{draft:domain==='market'?[3]:[0]},{draft:[1,3]},{draft:Array(11).fill(1)},
        {proofs:[[1,0]]},{proofs:[[2,1],[4,1]]},{proofs:[[4,0],[4,1]]},{assisted:true}])
      assert.equal((await put(1,{slots:{12:{...slot,...bad}}})).status,400);
    expected[domain]={rev:2,value:{slots:{12:slot,24:{...slot,draft:draft2}}}};
    assert.deepEqual((await put(1,expected[domain].value)).jsonBody,expected[domain]);
  }
  assert.deepEqual((await f.call('progress','GET',undefined,{session})).jsonBody.records,expected);
  assert.deepEqual((await f.call('progress','GET',undefined,{session:other})).jsonBody.records,{});
});

test('body tours accept only lesson steps and a bounded bookmark scoped to the signed-in account', async()=>{
  const f=fixture(), session=await f.account('Body learner'), other=await f.account('Body sibling');
  const put=(base,value,options={session})=>f.call('progress/body','PUT',{base,value},options);
  const partial={tours:{itch:2},last:{id:'itch',at:2}};
  const complete={tours:{itch:4,cut:3},last:{id:'cut',at:5}};
  assert.equal((await put(null,partial,{})).status,401);
  assert.equal((await put(null,partial,{session,expected:other.id})).status,409);
  assert.deepEqual((await put(null,partial)).jsonBody,{rev:1,value:partial});
  assert.equal((await put(null,complete)).status,409);
  assert.deepEqual((await put(1,complete)).jsonBody,{rev:2,value:complete});
  for (const invalid of [
    {answers:[]},{notes:'text'},{tours:[]},{tours:{unknown:4}},
    ...[-1,1.1,5,70,'4',null,false,[],{text:'entry'}].map(value=>({tours:{pulse:value}})),
    ...[null,{},[],{id:'cut',at:1},{id:'itch',at:0},{id:'itch',at:1.5},{id:'itch',at:2,answer:1}]
      .map(last=>({tours:{itch:2},last})),
  ]) assert.equal((await put(2,invalid)).status,400);
  assert.deepEqual((await f.call('progress','GET',undefined,{session})).jsonBody.records.body,{rev:2,value:complete});
  assert.deepEqual((await f.call('progress','GET',undefined,{session:other})).jsonBody.records,{});
});

test('a stale atlas revision cannot erase earlier discoveries or a new tour',async()=>{
  const f=fixture(), session=await f.account('Atlas learner');
  const put=(base,value)=>f.call('progress/body','PUT',{base,value},{session});
  const old={tours:{itch:4,balance:4,cut:4},last:{id:'cut',at:1}};
  const expanded={tours:{...old.tours,dry:4,freeze:2},last:{id:'freeze',at:2}};
  assert.equal((await put(null,old)).status,200);
  assert.deepEqual((await put(1,expanded)).jsonBody,{rev:2,value:expanded});
  const stale=await put(1,old);
  assert.equal(stale.status,409);
  assert.deepEqual(stale.jsonBody.record,{rev:2,value:expanded});
  assert.equal((await put(2,{tours:{'not-a-tour':4}})).status,400);
  assert.deepEqual((await f.call('progress','GET',undefined,{session})).jsonBody.records.body,{rev:2,value:expanded});
});

test('dialogue accepts direct jumps, validates book and phrase IDs, and scopes revisions to the account', async () => {
  const f = fixture();
  const session = await f.account('Dialogue reader'), sibling = await f.account('Dialogue sibling');
  const put = (base, value) => f.call('progress/dialogue', 'PUT', {base, value}, {session});
  const book = {page: 18, at: 1000, seen: [18], marks: {18: {on: true, at: 1001}}};
  const initial = {books: {'en-runway': book}};
  const changed = {books: {'en-runway': {
    page: 2, at: 1002, seen: [2, 18], marks: {18: {on: false, at: 1003}},
  }, 'it-runway': book}};
  assert.equal((await f.call('progress/dialogue', 'PUT', {base: null, value: initial})).status, 401);
  assert.deepEqual((await put(null, initial)).jsonBody, {rev: 1, value: initial});
  assert.deepEqual((await put(1, changed)).jsonBody, {rev: 2, value: changed});
  const stale = await put(1, initial);
  assert.equal(stale.status, 409);
  assert.deepEqual(stale.jsonBody.record, {rev: 2, value: changed});
  assert.deepEqual((await f.call('progress', 'GET', undefined, {session: sibling})).jsonBody.records, {});
  const known = {session, headers: {'x-academy-versions': '{"dialogue":2}'}};
  assert.deepEqual((await f.call('progress', 'GET', undefined, known)).jsonBody.records, {});
  for (const invalid of [
    {notes: 'unexpected'}, {books: []}, {books: {'fr-runway': book}}, {books: {'en-unknown': book}},
    ...[{page: 0}, {page: 2}, {page: 19, seen: [19]}, {at: 0}, {at: 1.5}, {seen: [18, 18]},
      {seen: [18, 3]}, {seen: ['18']}, {notes: 'unexpected'}, {marks: []},
      {marks: {'01': book.marks[18]}}, {marks: {19: book.marks[18]}},
      {marks: {1: {on: 1, at: 10}}}, {marks: {1: {on: true, at: 10, text: 'unexpected'}}},
    ].map(part => ({books: {'it-scoop': {...book, ...part}}})),
  ]) assert.equal((await put(2, invalid)).status, 400);
  const data = await f.call('progress', 'GET', undefined, {session});
  assert.deepEqual(data.jsonBody.records, {dialogue: {rev: 2, value: changed}});
});

test('dialogue checks bookmarks, visit history and phrase IDs against each edition length', async () => {
  const f = fixture(), session = await f.account('Mixed comic lengths');
  const put = (base, books) => f.call('progress/dialogue', 'PUT', {base, value: {books}}, {session});
  const lengths = {runway: 18, midnight: 18, scoop: 18, radio: 48, balloon: 48};
  const books = {};
  const mark = {on: true, at: 1001};
  for (const lang of ['en', 'it']) {
    for (const [id, page] of Object.entries(lengths)) {
      const seen = Array.from({length: page}, (_, i) => i + 1);
      books[lang + '-' + id] = {page, at: 1000, seen, marks: Object.fromEntries(seen.map(n => [n, mark]))};
    }
  }
  assert.deepEqual((await put(null, books)).jsonBody, {rev: 1, value: {books}});
  for (const [id, book] of Object.entries(books)) {
    const pastEnd = book.page + 1;
    for (const invalid of [
      {page: pastEnd, seen: [pastEnd]},
      {seen: [book.page, pastEnd]},
      {marks: {[pastEnd]: mark}},
      {marks: {['0' + book.page]: mark}},
    ]) assert.equal((await put(1, {[id]: {...book, ...invalid}})).status, 400, id);
  }
  for (const id of ['en-radio-1', 'radio-en', 'it-Balloon', 'de-radio']) {
    assert.equal((await put(1, {[id]: books['en-radio']})).status, 400, id);
  }
  const revised = structuredClone(books);
  revised['it-balloon'].marks[48] = {on: false, at: 2000};
  assert.deepEqual((await put(1, revised)).jsonBody, {rev: 2, value: {books: revised}});
  const stale = await put(1, books);
  assert.equal(stale.status, 409);
  assert.deepEqual(stale.jsonBody.record, {rev: 2, value: {books: revised}});
});

test('comic page validation is independent of dates and still bounds each key', () => {
  for (const metadata of [{bookmarks:{}}, {days:[]}]) {
    assert.ok(validComicDocument({...metadata, choices:{'lyra-50':0}}));
    for (const id of ['lyra-51', 'lyra-050', 'lyra-1-2', 'lyra-*', 'Luma-5'])
      assert.equal(validComicDocument({...metadata, choices:{[id]:1}}), false, id);
  }
});
test('compression, multi-row round trip, shrink cleanup and validated game document bounds',async()=>{
  const f=fixture(),a=await f.account();
  const value={version:1,draws:{}};
  for(let i=0;i<11500;i++)value.draws[randomBytes(20).toString('hex')]=i;
  const packed=await encodeDoc(value);
  assert.ok(packed.length>1);
  for(const row of packed)for(const field of Object.values(row))assert.ok(field.length*2<=65536);
  assert.deepEqual(await decodeDoc(packed),value);
  const saved=await f.call('progress/research','PUT',{base:null,value},{session:a});assert.equal(saved.status,200);
  assert.deepEqual((await f.call('progress','GET',undefined,{session:a})).jsonBody.records.research,{rev:1,value});
  assert.equal((await f.call('progress/research','PUT',{base:1,value:{version:1}},{session:a})).status,200);
  assert.equal([...f.db.rows.values()].filter(r=>r.rowKey.startsWith('d.research.')).length,1);
  const oversize=await f.call('progress/research','PUT',{base:2,value:{draws:{label:'a'.repeat(MAX_DOC+500)}}},{session:a});
  assert.equal(oversize.status,413);
});
test('only same-origin JSON mutations are accepted and throttling survives concurrent requests',async()=>{
  const f=fixture();
  assert.equal((await f.call('register','POST',{username:'example',password:'123456'},{headers:{origin:'https://different.test'}})).status,403);
  assert.equal((await f.call('login','POST',{}, {headers:{'content-type':'text/plain'}})).status,415);
  assert.equal((await f.call('login','POST',{username:'example',password:'123456'},{headers:{'sec-fetch-site':'cross-site'}})).status,403);
  assert.equal((await f.call('register','POST',{username:'x',password:'123456'})).jsonBody.error,'invalid_username');
  assert.equal((await f.call('register','POST',{username:'example',password:'123'})).jsonBody.error,'invalid_password');
  const a=await f.account();
  for(let i=0;i<4;i++)assert.equal((await f.call('register','POST',{username:'טייסת אחת',password:'abc123'})).status,409);
  const limited=await f.call('register','POST',{username:'טייסת אחת',password:'abc123'});assert.equal(limited.status,429);assert.ok(+limited.headers['Retry-After']>0);
  assert.ok(!JSON.stringify([...f.db.rows.values()].filter(r=>r.partitionKey.startsWith('rate.'))).includes('192.0.2.10'));
  f.advance(3600001);assert.equal((await f.call('register','POST',{username:'טייסת אחת',password:'abc123'})).status,409);
  assert.equal((await f.call('progress','GET',undefined,{session:a,headers:{'x-academy-versions':'[]'}})).status,400);
});
test('password-confirmed deletion is resumable, invalidates all sessions, and a reused name is an empty new account',async()=>{
  const f=fixture(),a=await f.account('Temporary User');
  const extra=await f.call('login','POST',{username:'temporary user',password:'abc123'});
  const a2={id:a.id,cookie:extra.cookies[0].name+'='+extra.cookies[0].value};
  for(const d of DOMAINS)assert.equal((await f.call('progress/'+d,'PUT',{base:null,value:{}},{session:a})).status,200);
  assert.equal((await f.call('account','DELETE',{password:'different'},{session:a})).status,401);
  f.db.failFinalDelete=true;
  assert.equal((await f.call('account','DELETE',{password:'abc123'},{session:a})).status,503);
  assert.equal((await f.call('progress','GET',undefined,{session:a2})).status,401);
  assert.equal((await f.call('account','DELETE',{password:'abc123'},{session:a})).status,200);
  assert.ok(![...f.db.rows.values()].some(r=>r.partitionKey===username('temporary user').pk));
  const reborn=await f.account('Temporary User');assert.notEqual(reborn.id,a.id);
  assert.deepEqual((await f.call('progress','GET',undefined,{session:reborn})).jsonBody,{records:{}});
  assert.equal((await f.call('session','GET',undefined,{session:a2})).jsonBody.user,null);
});

test('real Azure Tables SDK against local Azurite, including transactional write races and multirow records', {skip:process.env.ACADEMY_AZURITE_TEST!=='1'},async()=>{
  const {TableClient}=await import('@azure/data-tables');
  // This opt-in test only permits the standard local emulator, never production credentials.
  const client=TableClient.fromConnectionString('UseDevelopmentStorage=true','AcademyAccounts');
  await client.createTable();
  const f=fixture(new AccountTable(client)),name='qa-'+randomBytes(6).toString('hex'),a=await f.account(name);
  try{
    const value={version:1,draws:{}};
    for(let i=0;i<12000;i++)value.draws[randomBytes(20).toString('hex')]=i;
    const one=await f.call('progress/research','PUT',{base:null,value},{session:a});
    assert.equal(one.status,200,JSON.stringify(one.jsonBody.error));
    const got=await f.call('progress','GET',undefined,{session:a});
    assert.equal(got.status,200);assert.deepEqual(got.jsonBody.records.research.value,value);
    const update=await Promise.all([6,8].map(level=>f.call('progress/research','PUT',{base:1,value:{version:1,answers:level}},{session:a})));
    assert.deepEqual(update.map(r=>r.status).sort(),[200,409],JSON.stringify(update.map(r=>r.jsonBody.error||r.jsonBody.rev)));
    assert.deepEqual(update.find(r=>r.status===409).jsonBody.record,update.find(r=>r.status===200).jsonBody);
    const docs=await f.db.list(username(name).pk,'d.research.');
    assert.equal(docs.length,1);
  }finally{
    const del=await f.call('account','DELETE',{password:'abc123'},{session:a});
    assert.equal(del.status,200,JSON.stringify(del.jsonBody));
    assert.equal((await f.db.list(username(name).pk)).length,0);
  }
});
