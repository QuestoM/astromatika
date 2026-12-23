import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createHandler } from '../src/handler.js';
import { AccountTable } from '../src/store.js';
import { hasher, username } from '../src/accounts.js';
import { validComicDocument } from '../src/comic-document.js';
import { DOMAINS, MAX_DOC, encodeDoc, decodeDoc } from '../src/protocol.js';

const origin='https://academy.test';
const error=n=>Object.assign(new Error('table error'),{statusCode:n});
const sessionName='__Host-astro_session',deviceName='__Host-academy-device';
const deviceKey=(name,value)=>'d.'+createHash('sha256').update(username(name).pk+'\0'+value).digest('hex').toUpperCase();
const isDevice=row=>/^d\.[0-9A-F]{64}$/.test(row.rowKey);
// As in a browser that was signed in before the device cookies existed: a page load made it known, and no password was typed since.
const forgetProofs=f=>{for(const row of f.db.rows.values())if(isDevice(row))delete row.proof;};
// A sign-in that made the browser known sets the session cookie, the device cookie, and the session cookie once more.
const signedInAndKnown=[sessionName,deviceName,sessionName];
// Stands in for the slow password hash where a test only counts, and tells how many passwords were checked.
function quickHash(){
  const hash={checks:0,derive:async(password,salt)=>{hash.checks++;return createHash('sha512').update(salt+'\0'+password).digest();}};
  return hash;
}
const until=async reached=>{for(let turns=0;!reached();turns++){assert.ok(turns<20000,'nothing happened');await new Promise(next=>setImmediate(next));}};
class MemoryTable {
  rows=new Map(); serial=0;
  key(pk,rk){return pk+'|'+rk;}
  async get(pk,rk){return structuredClone(this.rows.get(this.key(pk,rk))||null);}
  async list(pk,prefix='',limit=Infinity,after='',before=''){return [...this.rows.values()].filter(e=>e.partitionKey===pk&&e.rowKey.startsWith(prefix)&&e.rowKey>after&&(!before||e.rowKey<before)).sort((a,b)=>a.rowKey<b.rowKey?-1:1).slice(0,limit).map(e=>({...e}));}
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
function fixture(db=new MemoryTable(),more={}){
  let time=Date.now();
  const act=createHandler({store:async()=>db,pepper:()=> 'local-test-pepper',origin,now:()=>time,...more});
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
  // A browser keeps the cookies it is given and sends them back, as a real one does.
  function browser(address='192.0.2.10'){
    const jar=new Map();let id;
    return {jar,async call(action,method='GET',data,more={}){
      const headers={'x-azure-clientip':address,...more};
      if(jar.size)headers.cookie=[...jar].map(([name,value])=>name+'='+value).join('; ');
      if(id&&jar.has(sessionName))headers['x-academy-user']=id;
      const res=await call(action,method,data,{headers});
      for(const c of res.cookies||[]){if(c.maxAge)jar.set(c.name,c.value);else jar.delete(c.name);}
      if(res.jsonBody?.user)id=res.jsonBody.user.id;
      return res;
    }};
  }
  const partition=name=>[...db.rows.values()].filter(r=>r.partitionKey===username(name).pk);
  return {db,call,account,browser,partition,now:()=>time,advance:ms=>time+=ms};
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
  // A whole school can share one address, and several girls may ask for the same nickname at once.
  const taken=await Promise.all(Array.from({length:40},()=>f.call('register','POST',{username:'טייסת אחת',password:'abc123'})));
  assert.deepEqual([...new Set(taken.map(r=>r.status))],[409]);
  for(let i=41;i<120;i++)assert.equal((await f.call('register','POST',{username:'טייסת אחת',password:'abc123'})).status,409);
  const again=()=>f.call('register','POST',{username:'טייסת אחת',password:'abc123'}),limited=await again();assert.equal(limited.status,429);assert.equal(limited.headers['Retry-After'],'120');
  f.advance(119000);assert.equal((await again()).headers['Retry-After'],'1');
  f.advance(1000);assert.equal((await again()).status,409);assert.equal((await again()).status,429);
  assert.ok(!JSON.stringify([...f.db.rows.values()].filter(r=>r.partitionKey.startsWith('rate.'))).includes('192.0.2.10'));
  f.advance(3600001);assert.equal((await f.call('register','POST',{username:'טייסת אחת',password:'abc123'})).status,409);
  assert.equal((await f.call('progress','GET',undefined,{session:a,headers:{'x-academy-versions':'[]'}})).status,400);
});
test('wrong passwords typed at one address take nothing from a girl at another',async()=>{
  const f=fixture();await f.account('Star Child');
  const attempt=(address,password='wrong99')=>f.call('login','POST',{username:'star child',password},{headers:{'x-azure-clientip':address}});
  const there=await Promise.all(Array.from({length:14},()=>attempt('203.0.113.50')));
  assert.deepEqual(there.map(r=>r.status).sort(),[...Array(12).fill(401),429,429]);
  assert.equal((await attempt('198.51.100.7','abc123')).status,200);
});
// Every request of the next tests comes from another address.
const elsewhere=i=>({'x-azure-clientip':'203.0.'+(i>>8)+'.'+(i&255),'x-forwarded-for':'198.18.'+(i>>8)+'.'+(i&255)+', 100.64.0.'+(i&255)+':4711'});
const typed=(f,name,i)=>f.call('login','POST',{username:name,password:'wrong '+i},{headers:elsewhere(i)});
test('a browser that has opened the account opens it again, whatever is typed in other browsers',async()=>{
  const hash=quickHash(),f=fixture(new MemoryTable(),{derive:hash.derive}),home=f.browser('198.51.100.7'),secret={username:'star child',password:'abc123'};
  assert.equal((await home.call('register','POST',{username:'Star Child',password:'abc123'})).status,201);
  assert.equal((await home.call('logout','POST',{})).status,200);
  hash.checks=0;
  const answers=[];
  for(let i=0;i<70;i++)answers.push((await typed(f,'star child',i)).status);
  assert.deepEqual(answers,[...Array(60).fill(401),...Array(10).fill(429)]);
  assert.equal(hash.checks,60,'all new browsers share one count for a nickname');
  // A browser that never opened the account waits for its turn among them, also with the right password. It is told how long.
  const fresh=f.browser('192.0.2.200'),refused=await fresh.call('login','POST',secret);
  assert.equal(refused.status,429);assert.deepEqual(refused.jsonBody,{error:'rate_limited'});assert.equal(refused.headers['Retry-After'],'75');
  assert.equal(refused.cookies,undefined);
  // Her own browser has its own count, also when it is carried to another network.
  assert.equal((await home.call('login','POST',{username:'star child',password:'wrong99'},elsewhere(68))).status,401);
  assert.equal((await home.call('login','POST',secret,elsewhere(69))).status,200);
  assert.equal((await home.call('session')).jsonBody.user.name,'Star Child');
  f.advance(75000);
  assert.equal((await fresh.call('login','POST',secret)).status,200);
  // Over three hours of trying, new browsers share twelve checks in a quarter of an hour, as many as ever.
  f.advance(75*60000);
  for(let i=0;i<60;i++)await typed(f,'star child',100+i);
  hash.checks=0;
  for(let i=0;i<6*60;i++){f.advance(30000);await typed(f,'star child',200+i);}
  assert.equal(hash.checks,3*4*12);
  // The same holds when everything arrives together.
  f.advance(75*60000);hash.checks=0;
  const together=await Promise.all(Array.from({length:70},(_,i)=>typed(f,'star child',1000+i)));
  assert.ok(hash.checks>0&&hash.checks<=60,String(hash.checks));
  assert.equal(together.filter(r=>r.status===401).length,hash.checks);
  assert.ok(together.every(r=>[401,429,503].includes(r.status)));
  assert.equal((await home.call('login','POST',secret)).status,200);
});
test('a full school address does not hold up a browser that knows the girl, and serves new ones again within seconds',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),school='198.51.100.7',home=f.browser(school),secret={username:'star child',password:'abc123'};
  await home.call('register','POST',secret);await home.call('logout','POST',{});
  // Eight classes sign in through one address within the same minute, and nobody is turned away.
  for(let group=0;group<8;group++){
    const pupils=await Promise.all(Array.from({length:30},(_,i)=>f.call('login','POST',{username:'pupil '+group+' '+i,password:'123456'},{headers:{'x-azure-clientip':school}})));
    assert.deepEqual([...new Set(pupils.map(r=>r.status))],[401]);
  }
  const visitor=f.browser(school),refused=await visitor.call('login','POST',secret);
  assert.equal(refused.status,429);assert.equal(refused.headers['Retry-After'],'10');
  assert.equal((await home.call('login','POST',secret)).status,200);
  assert.equal((await f.browser('192.0.2.1').call('login','POST',secret)).status,200);
  f.advance(10000);
  assert.equal((await visitor.call('login','POST',secret)).status,200);
});
test('a try that is refused takes no place from anybody',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),school='198.51.100.7',at=address=>({'x-azure-clientip':address});
  for(const name of ['star child','class mate'])await f.browser('192.0.2.1').call('register','POST',{username:name,password:'abc123'});
  // One visitor to the school goes on and on with one nickname.
  const answers=[];
  for(let i=0;i<400;i++)answers.push((await f.call('login','POST',{username:'star child',password:'wrong '+i},{headers:at(school)})).status);
  assert.deepEqual(answers,[...Array(12).fill(401),...Array(388).fill(429)]);
  // Elsewhere there are still places for that nickname, and at the school there are places for everybody else.
  assert.equal((await f.call('login','POST',{username:'star child',password:'abc123'},{headers:at('203.0.113.1')})).status,200);
  for(let i=0;i<227;i++)assert.equal((await f.call('login','POST',{username:'visitor '+i,password:'wrong99'},{headers:at(school)})).status,401);
  assert.equal((await f.call('login','POST',{username:'class mate',password:'abc123'},{headers:at(school)})).status,200);
  assert.equal((await f.call('login','POST',{username:'class mate',password:'abc123'},{headers:at(school)})).status,429);
});
test('her own browser has twelve tries of its own, and from then on one more every 75 seconds',async()=>{
  const hash=quickHash(),f=fixture(new MemoryTable(),{derive:hash.derive}),home=f.browser('198.51.100.7'),secret={username:'own tries',password:'abc123'};
  assert.equal((await home.call('register','POST',secret)).status,201);
  await home.call('logout','POST',{});
  hash.checks=0;
  const wrong=[];
  for(let i=0;i<13;i++)wrong.push((await home.call('login','POST',{username:'own tries',password:'wrong '+i},elsewhere(i))).status);
  assert.deepEqual(wrong,[...Array(12).fill(401),429]);assert.equal(hash.checks,12);
  // They are counted in one place, for this browser and this account, and apart from what others type.
  assert.deepEqual([...f.db.rows.values()].map(r=>r.partitionKey).filter(key=>key.startsWith('rate.')),['rate.register','rate.browser']);
  assert.equal((await f.browser('198.51.100.7').call('login','POST',{username:'own tries',password:'nope99'})).status,401);
  // After twelve wrong passwords the right one has to wait a little as well.
  const early=await home.call('login','POST',secret);
  assert.equal(early.status,429);assert.equal(early.headers['Retry-After'],'75');
  f.advance(74000);assert.equal((await home.call('login','POST',secret)).headers['Retry-After'],'1');
  f.advance(1000);assert.equal((await home.call('login','POST',{username:'own tries',password:'nope99'})).status,401);
  assert.equal((await home.call('login','POST',secret)).status,429);
  f.advance(75000);assert.equal((await home.call('login','POST',secret)).status,200);
  // After a quarter of an hour without a try, all twelve are free again.
  f.advance(900000);
  for(let i=0;i<12;i++)assert.equal((await home.call('login','POST',{username:'own tries',password:'wrong '+i})).status,401);
  assert.equal((await home.call('login','POST',secret)).status,429);
});
test('nobody who tries at most twelve times in any quarter of an hour is ever refused',async()=>{
  for(let run=0;run<40;run++){
    const f=fixture(new MemoryTable(),{derive:quickHash().derive}),her=f.browser('198.51.100.7'),name='patient '+run,tries=[];
    if(run%2)await her.call('register','POST',{username:name,password:'abc123'});
    for(let i=0;i<120;i++){
      f.advance(Math.floor(Math.random()**3*400000));
      if(tries.filter(t=>t>f.now()-900000).length>=12)continue;
      tries.push(f.now());
      assert.equal((await her.call('login','POST',{username:name,password:'wrong99'})).status,401,'run '+run+' try '+i);
    }
    assert.ok(tries.length>30);
  }
});
test('a device cookie of another account counts as unknown, and an unknown nickname costs the same work as a wrong password',async()=>{
  const hash=quickHash(),f=fixture(new MemoryTable(),{derive:hash.derive});
  const hers=f.browser('198.51.100.7'),theirs=f.browser('203.0.113.9'),nobody=f.browser('203.0.113.10');
  await hers.call('register','POST',{username:'Quiet Child',password:'abc123'});
  await theirs.call('register','POST',{username:'Other Child',password:'abc123'});
  await theirs.call('logout','POST',{});
  assert.ok(theirs.jar.has(deviceName)&&!theirs.jar.has(sessionName)&&!nobody.jar.size);
  // What one sign-in asks of storage and of the processor, and everything the caller gets back.
  async function attempt(caller,name){
    const asked=[];
    for(const method of ['get','list','transaction'])f.db[method]=function(...args){
      asked.push(method+' '+(method==='transaction'?args[0][0][1].partitionKey:args[0]).replace(/^u\..*/,'account'));
      return MemoryTable.prototype[method].apply(this,args);
    };
    hash.checks=0;
    const res=await caller.call('login','POST',{username:name,password:'wrong99'});
    for(const method of ['get','list','transaction'])delete f.db[method];
    return {asked,checks:hash.checks,status:res.status,body:res.jsonBody,headers:res.headers,cookies:res.cookies};
  }
  // The first request from an address also tidies old counters, so each address is used once before comparing.
  for(const caller of [theirs,nobody])await attempt(caller,'warm up');
  for(const caller of [nobody,theirs]){
    const unknown=await attempt(caller,'nobody here'),wrong=await attempt(caller,'quiet child');
    assert.deepEqual(wrong,unknown);
    assert.equal(wrong.status,401);assert.deepEqual(wrong.body,{error:'invalid_credentials'});assert.equal(wrong.checks,1);assert.equal(wrong.cookies,undefined);
  }
  assert.equal((await attempt(theirs,'quiet child')).asked.filter(step=>step==='get account').length,2,'the cookie is looked up in her account');
  assert.equal((await attempt(nobody,'quiet child')).asked.filter(step=>step==='get account').length,1);
  // When new browsers have to wait, the other account's cookie changes nothing, and hers lets her in.
  for(let i=0;i<60;i++)await typed(f,'quiet child',i);
  const visitor=await nobody.call('login','POST',{username:'quiet child',password:'abc123'}),other=await theirs.call('login','POST',{username:'quiet child',password:'abc123'});
  assert.equal(other.status,429);assert.deepEqual([other.jsonBody,other.cookies],[visitor.jsonBody,visitor.cookies]);
  assert.equal((await hers.call('login','POST',{username:'quiet child',password:'abc123'})).status,200);
});
test('a browser that opens an account gets a device cookie for 400 days, and only a digest is stored',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),computer=f.browser();
  const first=await computer.call('register','POST',{username:'Big Sister',password:'abc123'});
  assert.deepEqual(first.cookies.map(c=>c.name),signedInAndKnown);
  assert.deepEqual(first.cookies[2],first.cookies[0]);
  assert.deepEqual({...first.cookies[0],value:''},{name:sessionName,value:'',path:'/',httpOnly:true,secure:true,sameSite:'Lax',maxAge:2592000});
  const device=first.cookies[1];
  assert.deepEqual({...device,value:''},{name:deviceName,value:'',path:'/',httpOnly:true,secure:true,sameSite:'Lax',maxAge:34560000});
  assert.match(device.value,/^[A-Za-z0-9_-]{43}$/);assert.equal(Buffer.from(device.value,'base64url').length,32);
  const proofs=f.partition('big sister').filter(isDevice).map(row=>row.proof);assert.match(proofs[0],/^[0-9a-f]{64}$/);
  assert.deepEqual(f.partition('big sister').filter(isDevice).map(({etag,...row})=>row),
    [{partitionKey:username('big sister').pk,rowKey:deviceKey('big sister',device.value),owner:first.jsonBody.user.id,seen:f.now(),proof:proofs[0]}]);
  const stored=JSON.stringify([...f.db.rows.values()]);
  assert.ok(!stored.includes(device.value)&&!stored.includes(first.cookies[0].value)&&!stored.includes('abc123'));
  // Signing out ends the session. The browser keeps its device cookie and stays known.
  const out=await computer.call('logout','POST',{});
  assert.deepEqual(out.cookies.map(c=>[c.name,c.value,c.maxAge]),[[sessionName,'',0]]);
  assert.equal(computer.jar.get(deviceName),device.value);assert.equal(f.partition('big sister').filter(isDevice).length,1);
  // Her sister uses the same computer. It keeps its cookie and is known for both accounts,
  // and the two stored rows do not show that they belong to one browser.
  const second=await computer.call('register','POST',{username:'Little Sister',password:'abc123'});
  assert.equal(second.cookies[1].value,device.value);
  assert.deepEqual(f.partition('little sister').filter(isDevice).map(row=>[row.rowKey,row.owner]),[[deviceKey('little sister',device.value),second.jsonBody.user.id]]);
  assert.notEqual(deviceKey('little sister',device.value),deviceKey('big sister',device.value));
  await computer.call('logout','POST',{});
  f.advance(5000);
  // Signing in again renews the cookie and notes when the browser was seen.
  const again=await computer.call('login','POST',{username:'big sister',password:'abc123'});
  assert.deepEqual(again.cookies.map(c=>c.name),signedInAndKnown);
  assert.deepEqual([again.cookies[1].value,again.cookies[1].maxAge],[device.value,34560000]);
  assert.deepEqual(f.partition('big sister').filter(isDevice).map(row=>row.seen),[f.now()]);
  // Anything that is not exactly one value of the service's own making is replaced by a new one.
  for(const broken of ['short',device.value+'A',device.value.slice(0,42)+'B',device.value+'; '+deviceName+'='+device.value]){
    const res=await f.call('login','POST',{username:'big sister',password:'abc123'},{headers:{cookie:deviceName+'='+broken}});
    assert.equal(res.status,200,broken);assert.notEqual(res.cookies[1].value,device.value);assert.match(res.cookies[1].value,/^[A-Za-z0-9_-]{43}$/);
  }
  // Five browsers and two sisters use one password, and no two rows show it.
  const all=[...f.db.rows.values()].filter(isDevice).map(row=>row.proof);assert.equal(all.length,6);assert.equal(new Set(all).size,6);
  // A failed sign-in sets nothing.
  assert.equal((await f.call('login','POST',{username:'big sister',password:'wrong99'},{headers:{cookie:deviceName+'='+device.value}})).cookies,undefined);
});
test('in a browser that has opened the account with this password, the password needs no slow check',async()=>{
  const hash=quickHash();let during;
  const f=fixture(new MemoryTable(),{derive:async(...args)=>{const made=await hash.derive(...args);during?.();return made;}}),home=f.browser('198.51.100.7'),tablet=f.browser('198.51.100.8');
  const open=async(browser,password)=>{hash.checks=0;const {status}=await browser.call('login','POST',{username:'quick child',password});return [status,hash.checks];};
  await home.call('register','POST',{username:'quick child',password:'abc123'});await home.call('logout','POST',{});
  assert.deepEqual(await open(home,'abc123'),[200,0]);
  // Any other password goes the usual way, and so does every browser that has not opened the account yet.
  assert.deepEqual(await open(home,'abc124'),[401,1]);
  assert.deepEqual(await open(tablet,'abc123'),[200,1]);assert.deepEqual(await open(tablet,'abc123'),[200,0]);
  // Page loads on the following days leave it as it is.
  for(let i=0;i<3;i++){f.advance(86400000);assert.equal((await home.call('session')).status,200);}
  assert.equal(f.partition('quick child').find(row=>row.rowKey===deviceKey('quick child',home.jar.get(deviceName))).seen,f.now());
  assert.deepEqual(await open(home,'abc123'),[200,0]);
  // What is stored for one browser is worth nothing in another.
  const [mine,theirs]=[home,tablet].map(browser=>f.partition('quick child').find(row=>row.rowKey===deviceKey('quick child',browser.jar.get(deviceName))));
  assert.notEqual(mine.proof,theirs.proof);theirs.proof=mine.proof;assert.deepEqual(await open(tablet,'abc123'),[200,1]);
  // A new password ends it for the old one, also when it is stored while the old one is being checked.
  const change=password=>{const account=f.partition('quick child').find(row=>row.rowKey==='account');
    Object.assign(account,{salt:createHash('md5').update(password).digest('hex'),etag:'new '+password});account.passwordHash=createHash('sha512').update(account.salt+'\0'+password).digest('hex');};
  change('second1');
  assert.deepEqual(await open(home,'abc123'),[401,1]);assert.deepEqual(await open(home,'second1'),[200,1]);assert.deepEqual(await open(home,'second1'),[200,0]);
  during=()=>{during=undefined;change('third11');};
  assert.deepEqual(await open(tablet,'second1'),[200,1]);
  assert.deepEqual(await open(tablet,'second1'),[401,1]);assert.deepEqual(await open(tablet,'third11'),[200,1]);
});
test('two cookies that were joined with a comma on the way are both read',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser();await home.call('register','POST',{username:'Comma Child',password:'abc123'});
  const [session,device]=[sessionName,deviceName].map(name=>name+'='+home.jar.get(name)),ask=cookie=>f.call('session','GET',undefined,{headers:{cookie}});
  for(const cookie of [session+'; '+device,session+', '+device,device+','+session,'theme=dark; '+device+' , '+session]){
    const res=await ask(cookie);assert.equal(res.jsonBody.user?.name,'Comma Child',cookie);assert.equal(res.cookies,undefined,'this browser is known: '+cookie);
  }
  // Another site could set a cookie with a name of its own. Nothing in its value counts as one of these two.
  assert.deepEqual((await ask('theme=dark, '+session)).jsonBody,{user:null});
  // However long a cookie is, it is read at once.
  const from=performance.now();await ask('__Host-long='+' '.repeat(200000)+'end');assert.ok(performance.now()-from<1000);
});
test('the check at page load gives a signed-in browser its device cookie once',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),a=await f.account('Earlier Session');
  // `a` holds only the session cookie, like a browser that signed in before these cookies existed.
  for(const row of f.partition('earlier session').filter(isDevice))f.db.rows.delete(f.db.key(row.partitionKey,row.rowKey));
  const devices=()=>f.partition('earlier session').filter(isDevice);
  assert.equal((await f.call('session')).cookies,undefined);
  const first=await f.call('session','GET',undefined,{session:a});
  assert.equal(first.status,200);assert.deepEqual(first.jsonBody,{user:{id:a.id,name:'Earlier Session'}});
  assert.deepEqual(first.cookies.map(c=>[c.name,c.maxAge]),[[deviceName,34560000]]);
  assert.deepEqual(devices().map(row=>[row.rowKey,row.owner]),[[deviceKey('earlier session',first.cookies[0].value),a.id]]);
  const both={headers:{cookie:a.cookie+'; '+deviceName+'='+first.cookies[0].value}},stored=JSON.stringify([...f.db.rows]);
  for(let i=0;i<2;i++){
    const next=await f.call('session','GET',undefined,both);
    assert.deepEqual(next.jsonBody,first.jsonBody);assert.equal(next.cookies,undefined);
  }
  assert.equal(JSON.stringify([...f.db.rows]),stored,'later page loads of the same day write nothing');
  // No other request hands one out.
  assert.equal((await f.call('progress','GET',undefined,{session:a})).cookies,undefined);
  // Five tabs that were open load at the same moment. One of them gets the cookie, and one row is stored.
  for(const row of devices())f.db.rows.delete(f.db.key(row.partitionKey,row.rowKey));
  const tabs=await Promise.all(Array.from({length:5},()=>f.call('session','GET',undefined,{session:a})));
  assert.deepEqual(tabs.map(r=>r.jsonBody),Array(5).fill(first.jsonBody));
  assert.equal(tabs.filter(r=>r.cookies).length,1);assert.equal(devices().length,1);
  // An ended session gets none.
  f.advance(30*86400000+1);
  const ended=await f.call('session','GET',undefined,{session:a});
  assert.deepEqual(ended.jsonBody,{user:null});assert.equal(ended.cookies,undefined);assert.equal(devices().length,1);
});
test('a browser in use stays known, however many others the account is opened in',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser('198.51.100.7'),secret={username:'two places',password:'abc123'};
  await home.call('register','POST',secret);
  const value=home.jar.get(deviceName),mine=()=>f.partition('two places').filter(row=>row.rowKey===deviceKey('two places',value));
  // A page load on another day notes the visit and renews the cookie.
  f.advance(86400000);
  const visit=await home.call('session');
  assert.deepEqual(visit.cookies.map(c=>[c.name,c.value,c.maxAge]),[[deviceName,value,34560000]]);
  assert.deepEqual(mine().map(row=>row.seen),[f.now()]);
  // The school computers forget their cookies, so each sign-in there is a new browser.
  for(let day=0;day<20;day++){
    f.advance(86400000);await home.call('session');
    for(let lesson=0;lesson<3;lesson++)assert.equal((await f.browser('203.0.113.9').call('login','POST',secret)).status,200);
  }
  assert.equal(mine().length,1);
  // Pushed out while it was not used, it is known again from its next page load.
  for(let i=0;i<31;i++){f.advance(1000);await f.browser('203.0.113.'+i).call('login','POST',secret);}
  assert.equal(mine().length,0);
  assert.equal((await home.call('session')).cookies[0].value,value);
  assert.equal(mine().length,1);
  await home.call('logout','POST',{});
  for(let i=0;i<61;i++)await typed(f,'two places',i);
  assert.equal((await home.call('login','POST',secret)).status,200);
});
// Runs on the in-memory table here and on the storage emulator in CI.
async function manyBrowsers(db,name){
  const hash=quickHash(),f=fixture(db,{derive:hash.derive}),pk=username(name).pk,secret={username:name,password:'abc123'};
  const browsers=Array.from({length:32},(_,i)=>f.browser('198.51.100.'+(i+1)));
  const known=async()=>(await db.list(pk,'d.',Infinity,'','d.G')).map(row=>row.rowKey).sort();
  const keys=list=>list.map(b=>deviceKey(name,b.jar.get(deviceName))).sort();
  assert.equal((await browsers[0].call('register','POST',secret)).status,201);
  assert.equal((await browsers[0].call('progress/typing','PUT',{base:null,value:{level:2}})).status,200);
  for(let i=1;i<30;i++){f.advance(20000);assert.equal((await browsers[i].call('login','POST',secret)).status,200);}
  assert.deepEqual(await known(),keys(browsers.slice(0,30)));
  // The first browser signs in again, so the second is now the one seen longest ago.
  f.advance(20000);assert.equal((await browsers[0].call('login','POST',secret)).status,200);
  f.advance(20000);assert.equal((await browsers[30].call('login','POST',secret)).status,200);
  assert.deepEqual(await known(),keys([browsers[0],...browsers.slice(2,31)]));
  f.advance(20000);assert.equal((await browsers[31].call('login','POST',secret)).status,200);
  assert.deepEqual(await known(),keys([browsers[0],...browsers.slice(3,32)]));
  // The two that made room are treated like any browser that never opened the account.
  for(let i=0;i<61;i++)await typed(f,name,i);
  assert.equal((await browsers[2].call('login','POST',secret)).status,429);
  assert.equal((await browsers[3].call('login','POST',secret)).status,200);
  // A page load on the next day notes the visit and nothing else, so her password still needs no slow check.
  f.advance(86400000);assert.equal((await browsers[0].call('session')).jsonBody.user.name,name);hash.checks=0;
  assert.equal((await browsers[0].call('login','POST',secret)).status,200);assert.equal(hash.checks,0);
  // The saved document was neither read as a device nor harmed.
  assert.deepEqual((await browsers[0].call('progress')).jsonBody.records.typing,{rev:1,value:{level:2}});
  assert.equal((await browsers[0].call('account','DELETE',{password:'abc123'})).status,200);
  assert.deepEqual(await db.list(pk),[]);
}
test('thirty browsers stay known for an account, and one more replaces the one seen longest ago',()=>manyBrowsers(new MemoryTable(),'Many Screens'));
test('a browser that was not seen for 400 days is forgotten',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),day=86400000,secret={username:'long away',password:'abc123'};
  const old=f.browser('198.51.100.1'),recent=f.browser('198.51.100.2');
  const known=()=>f.partition('long away').filter(isDevice).map(row=>row.rowKey).sort();
  const keys=list=>list.map(b=>deviceKey('long away',b.jar.get(deviceName))).sort();
  await old.call('register','POST',secret);
  f.advance(399*day);
  assert.equal((await recent.call('login','POST',secret)).status,200);
  assert.deepEqual(known(),keys([old,recent]));
  f.advance(day);
  for(let i=0;i<61;i++)await typed(f,'long away',i);
  // Its cookie would have ended in the browser by now. Kept anyway, it no longer counts.
  assert.equal((await old.call('login','POST',secret)).status,429);
  assert.deepEqual(known(),keys([old,recent]));
  // The next sign-in removes the row together with the session that has ended since.
  f.advance(31*day);
  const sessions=()=>f.partition('long away').filter(row=>row.rowKey.startsWith('s.')).map(row=>row.rowKey);
  const ended=sessions();
  assert.equal(ended.length,1);
  assert.equal((await recent.call('login','POST',secret)).status,200);
  assert.deepEqual(known(),keys([recent]));
  assert.equal(sessions().length,1);assert.notEqual(sessions()[0],ended[0]);
});
test('deleting the account removes its device rows, and a nickname registered again does not know the old browsers',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),secret={username:'Second Life',password:'abc123'};
  const home=f.browser('198.51.100.1'),tablet=f.browser('198.51.100.2'),newcomer=f.browser('198.51.100.3');
  await home.call('register','POST',secret);
  assert.equal((await tablet.call('login','POST',secret)).status,200);
  const before=f.partition('second life').filter(isDevice);
  assert.equal(before.length,2);
  assert.equal((await home.call('account','DELETE',{password:'abc123'})).status,200);
  assert.deepEqual(f.partition('second life'),[]);
  // Another child takes the free nickname. A row of the earlier owner, had one been left behind, would count for nothing.
  assert.equal((await newcomer.call('register','POST',secret)).status,201);
  for(const row of before)f.db.rows.set(f.db.key(row.partitionKey,row.rowKey),row);
  for(let i=0;i<60;i++)await typed(f,'second life',i);
  assert.equal((await tablet.call('login','POST',secret)).status,429);
  assert.equal((await newcomer.call('login','POST',secret)).status,200);
  assert.deepEqual(f.partition('second life').filter(isDevice).map(row=>row.rowKey),[deviceKey('second life',newcomer.jar.get(deviceName))]);
});
test('a sign-in makes the browser known, also when the account changes at that very moment',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),tablet=f.browser('198.51.100.8'),store=f.db.transaction.bind(f.db);let changes=0,asked=0;
  await f.browser('198.51.100.7').call('register','POST',{username:'busy child',password:'abc123'});
  f.db.transaction=async(actions,once)=>{if(actions.some(([,row])=>isDevice(row))){asked++;if(changes-->0)throw error(412);}return store(actions,once);};
  changes=3;const signedIn=await tablet.call('login','POST',{username:'busy child',password:'abc123'});
  assert.deepEqual(signedIn.cookies.map(c=>c.name),signedInAndKnown);assert.equal(asked,4);
  assert.equal(f.partition('busy child').filter(isDevice).length,2);
  // The next page load serves the rest, so a page load asks once.
  tablet.jar.delete(deviceName);changes=1;asked=0;
  assert.equal((await tablet.call('session')).cookies,undefined);assert.equal(asked,1);
  assert.deepEqual((await tablet.call('session')).cookies.map(c=>c.name),[deviceName]);
});
test('a device row that cannot be stored or read never keeps a child out',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser(),{transaction,list,get}=MemoryTable.prototype;
  f.db.transaction=async function(actions){if(actions.some(([,row])=>isDevice(row)))throw error(500);return transaction.call(this,actions);};
  const made=await home.call('register','POST',{username:'Stormy Day',password:'abc123'});
  assert.equal(made.status,201);assert.deepEqual(made.cookies.map(c=>c.name),[sessionName]);
  const check=await home.call('session');
  assert.equal(check.jsonBody.user.name,'Stormy Day');assert.equal(check.cookies,undefined);
  await home.call('logout','POST',{});
  const back=await home.call('login','POST',{username:'stormy day',password:'abc123'});
  assert.equal(back.status,200);assert.deepEqual(back.cookies.map(c=>c.name),[sessionName]);
  delete f.db.transaction;f.db.list=async function(pk,prefix,...rest){if(prefix==='d.')throw error(500);return list.call(this,pk,prefix,...rest);};
  const third=await home.call('login','POST',{username:'stormy day',password:'abc123'});
  assert.equal(third.status,200);assert.deepEqual(third.cookies.map(c=>c.name),[sessionName]);
  assert.equal((await home.call('progress')).status,200);
  assert.deepEqual(f.partition('stormy day').filter(isDevice),[]);
  // Once storage answers again, the next page load makes the browser known.
  delete f.db.list;
  assert.deepEqual((await home.call('session')).cookies.map(c=>c.name),[deviceName]);
  assert.equal(f.partition('stormy day').filter(isDevice).length,1);
  // A known browser whose row cannot be read is treated like a new one and gets in.
  await home.call('logout','POST',{});
  f.db.get=async function(pk,rk){if(isDevice({rowKey:rk}))throw error(500);return get.call(this,pk,rk);};
  const fourth=await home.call('login','POST',{username:'stormy day',password:'abc123'});
  assert.equal(fourth.status,200);assert.deepEqual(fourth.cookies.map(c=>c.name),signedInAndKnown);
});
test('what only helps later keeps nobody waiting for more than two seconds',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser(),secret={username:'Patient Girl',password:'abc123'};
  // From here on storage never answers when it is asked for a list, which only the device rows and the tidying need.
  const {list}=MemoryTable.prototype,never=()=>{stuck++;return new Promise(()=>{});};
  let stuck=0;f.db.list=never;
  const answered=async(ask,lists)=>{
    let res;stuck=0;ask.then(r=>{res=r;});
    await until(()=>stuck===lists);t.mock.timers.tick(1999);for(let i=0;i<9;i++)await new Promise(next=>setImmediate(next));
    assert.equal(res,undefined);t.mock.timers.tick(1);await until(()=>res);return res;
  };
  // Five lists for the tidying, one for the device rows and, at a sign-in, one for the sessions that have ended.
  const made=await answered(home.call('register','POST',secret),6);
  assert.equal(made.status,201);assert.deepEqual(made.cookies.map(c=>c.name),[sessionName]);
  const check=await answered(home.call('session'),1);
  assert.equal(check.jsonBody.user.name,'Patient Girl');assert.equal(check.cookies,undefined);
  const back=await answered(home.call('login','POST',secret),7);
  assert.equal(back.status,200);assert.deepEqual(back.cookies.map(c=>c.name),[sessionName]);
  // When only the tidying hangs, the browser still becomes known.
  f.advance(3600001);f.db.list=(...range)=>range[1]==='d.' ? list.apply(f.db,range) : never();
  const known=await answered(home.call('login','POST',secret),6);
  assert.equal(known.status,200);assert.deepEqual(known.cookies.map(c=>c.name),signedInAndKnown);
  // A wrong password is answered without any wait.
  f.advance(3600001);stuck=0;
  assert.equal((await home.call('login','POST',{...secret,password:'wrong99'})).status,401);assert.equal(stuck,5);
  delete f.db.list;
  assert.equal((await home.call('progress')).status,200);
});
test('writes that no child should wait for are sent to storage once',async()=>{
  // The real table keeps a second client for them, one that does not repeat a refused write.
  const sent=[],client=name=>({submitTransaction:async()=>{sent.push(name);}});
  const table=new AccountTable(client('patient'),client('single'));
  await table.transaction([]);await table.transaction([],true);await new AccountTable(client('only')).transaction([],true);
  assert.deepEqual(sent,['patient','single','only']);
  // The device row and the removal of ended sessions and old counters go that way, and nothing else does.
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser(),batches=[];
  f.db.transaction=async function(actions,once){
    const device=actions.some(([op,row])=>op==='upsert'&&isDevice(row)),tidying=actions.every(([op,row])=>op==='delete'&&row.rowKey!=='account');
    batches.push({once:!!once,device,tidying});
    return MemoryTable.prototype.transaction.call(this,actions);
  };
  assert.equal((await home.call('register','POST',{username:'Quick Door',password:'abc123'})).status,201);
  f.advance(31*86400000);
  assert.equal((await home.call('login','POST',{username:'quick door',password:'abc123'})).status,200);
  assert.equal((await home.call('account','DELETE',{password:'abc123'})).status,200);
  assert.deepEqual(batches.filter(b=>b.once!==(b.device||b.tidying)),[]);
  assert.equal(batches.filter(b=>b.device).length,2);assert.ok(batches.filter(b=>b.tidying).length>=2);assert.ok(batches.filter(b=>!b.once).length>=8);
});
test('device rows are read without the saved documents',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser();
  await home.call('register','POST',{username:'Full Shelf',password:'abc123'});
  for(const d of DOMAINS)assert.equal((await home.call('progress/'+d,'PUT',{base:null,value:{}})).status,200);
  assert.equal(f.partition('full shelf').filter(row=>/^d\.[a-z]/.test(row.rowKey)).length,DOMAINS.length);
  const read=[],list=f.db.list.bind(f.db);
  f.db.list=async(...args)=>{const rows=await list(...args);read.push(...rows);return rows;};
  assert.equal((await home.call('login','POST',{username:'full shelf',password:'abc123'})).status,200);
  assert.equal(read.filter(isDevice).length,1);
  assert.deepEqual(read.filter(row=>/^[dh]\.[a-z]/.test(row.rowKey)),[]);
  // The real table is asked for the same range, and the earlier kinds of listing read as before.
  const asked=[],table=new AccountTable({listEntities:options=>{asked.push(options.queryOptions.filter);return (async function*(){})();}});
  await table.list('u.abc','d.',Infinity,'','d.G');await table.list('u.abc','h.');await table.list('u.abc','r.',5,"r.o'k");await table.list('u.abc');
  assert.deepEqual(asked,["PartitionKey eq 'u.abc' and RowKey ge 'd.' and RowKey lt 'd.G'","PartitionKey eq 'u.abc' and RowKey ge 'h.' and RowKey lt 'h/'",
    "PartitionKey eq 'u.abc' and RowKey ge 'r.' and RowKey lt 'r/' and RowKey gt 'r.o''k'","PartitionKey eq 'u.abc'"]);
});
test('the confirmation of a deletion is counted for the account alone',async()=>{
  const hash=quickHash(),f=fixture(new MemoryTable(),{derive:hash.derive}),home=f.browser('198.51.100.7');
  await home.call('register','POST',{username:'Sure Child',password:'abc123'});
  // What is typed at the sign-in, and what other girls at the same address delete, is counted elsewhere.
  for(let i=0;i<61;i++)await typed(f,'sure child',i);
  for(let i=0;i<8;i++){
    const other=f.browser('198.51.100.7');await other.call('register','POST',{username:'Other Child '+i,password:'abc123'});
    for(let k=0;k<12;k++)assert.equal((await other.call('account','DELETE',{password:'wrong '+k})).status,401);
  }
  hash.checks=0;
  const wrong=[];
  for(let i=0;i<13;i++)wrong.push((await home.call('account','DELETE',{password:'wrong '+i},elsewhere(500+i))).status);
  assert.deepEqual(wrong,[...Array(12).fill(401),429]);assert.equal(hash.checks,12);
  assert.equal((await home.call('session')).jsonBody.user.name,'Sure Child');
  f.advance(75000);
  assert.equal((await home.call('account','DELETE',{password:'abc123'})).status,200);
});
test('an IPv6 line counts as one address for its whole /56, while mapped IPv4 visitors stay separate',async()=>{
  const f=fixture();await f.account('taken name');
  const ask=async address=>(await f.call('register','POST',{username:'taken name',password:'123456'},{headers:{'x-azure-clientip':address}})).status;
  // One home line can move between 256 networks, each with more addresses than anyone could count.
  for(let i=0;i<120;i++)assert.equal(await ask('2001:db8:0:7'+i.toString(16).padStart(2,'0')+'::'+i.toString(16)),409);
  for(const same of ['2001:0DB8:0000:07FF:1:2:3:4','2001:db8::700:ffff:0:0:9','2001:db8:0:7a5::','2001:db8:0:780:0:0:192.0.2.1','2001:db8::7a0:0:0:192.0.2.1'])assert.equal(await ask(same),429,same);
  for(const other of ['2001:db8:0:800::1','2001:db8:0:6ff::1','2001:db8:1:700::1','2001:db8::192.0.2.1'])assert.equal(await ask(other),409,other);
  for(let i=0;i<121;i++)assert.equal(await ask('::ffff:192.0.2.'+i),409);
});
test('a request steps aside for others at a shared counter, and is counted in the end',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),{transaction}=MemoryTable.prototype;await f.account('last in line');
  // A hundred girls behind one address write to the same row. Here somebody else is quicker `times` times in a row.
  const after=async times=>{
    let res,lost=0;f.db.transaction=async function(actions){if(actions[0][1].partitionKey==='rate.login'&&lost<times){lost++;throw error(412);}return transaction.call(this,actions);};
    f.browser().call('login','POST',{username:'last in line',password:'abc123'}).then(r=>{res=r;});
    await until(()=>{t.mock.timers.tick(100);return res;});return res;
  };
  assert.equal((await after(19)).status,200);
  const busy=await after(20);assert.equal(busy.status,503);assert.deepEqual(busy.jsonBody,{error:'busy'});assert.ok(+busy.headers['Retry-After']>0);
});
test('girls who sign in together wait for each other, and nobody is turned away',async()=>{
  const f=fixture();
  const all=await Promise.all(Array.from({length:30},(_,i)=>f.call('login','POST',{username:'girl '+i,password:'123456'},{headers:{'x-azure-clientip':'198.51.100.'+i}})));
  assert.deepEqual([...new Set(all.map(r=>r.status))],[401]);
});
// Holds every password check until the test lets it go or ends, and notes the order in which they begin.
function heldChecks(t){
  const quick=quickHash(),held=[],begun=[];let holding=false;
  const letGo=()=>{holding=false;held.splice(0).forEach(end=>end());};
  t.after(letGo);
  return {begun,letGo,
    async derive(password,salt){begun.push(password);if(holding)await new Promise(end=>held.push(end));return quick.derive(password,salt);},
    hold(){holding=true;begun.length=0;},
    // One check ends, and the password whose turn it is begins.
    async next(){const before=begun.length;held.shift()();await until(()=>begun.length>before);return begun.at(-1);}};
}
// Sends a sign-in, with the nickname as its password, and returns once it is being checked, was refused or stands in line.
// What comes back asks for the answer, and fails the test if there is none.
function lineUp(f){
  let counted=0;const {transaction}=MemoryTable.prototype;
  f.db.transaction=async function(actions,once){const done=await transaction.call(this,actions,once);if(['rate.login','rate.browser'].includes(actions[0]?.[1].partitionKey))counted++;return done;};
  return async(browser,name)=>{
    const from=counted;let answer;
    browser.call('login','POST',{username:name,password:name}).then(res=>{answer=res;});
    await until(()=>counted>from);for(let i=0;i<5;i++)await new Promise(next=>setImmediate(next));
    return async()=>{await until(()=>answer);return answer;};
  };
}
test('a crowd at one address keeps nobody waiting elsewhere',async t=>{
  const checks=heldChecks(t),f=fixture(new MemoryTable(),{derive:checks.derive}),line=lineUp(f),crowd='203.0.113.9';
  for(const name of ['her account','his account'])await f.browser().call('register','POST',{username:name,password:name});
  checks.hold();
  // Four are being checked and a hundred wait, all from one address. There is no place for one more from there.
  const sent=[];for(let i=0;i<104;i++)sent.push(await line(f.browser(crowd),'visitor '+i));
  assert.equal(checks.begun.length,4);
  const refused=await (await line(f.browser(crowd),'visitor 104'))();
  assert.equal(refused.status,503);assert.deepEqual(refused.jsonBody,{error:'busy'});assert.ok(+refused.headers['Retry-After']>0);
  // Two visitors from elsewhere find a place all the same, which the last ones of the crowd give up.
  const hers=await line(f.browser('198.51.100.7'),'her account'),his=await line(f.browser('198.51.100.8'),'his account');
  for(const last of [103,102])assert.equal((await sent[last]()).status,503);
  const four=[];for(let i=0;i<4;i++)four.push(await checks.next());
  assert.deepEqual(four.sort(),['her account','his account','visitor 4','visitor 5']);
  checks.letGo();
  assert.equal((await hers()).status,200);assert.equal((await his()).status,200);
  for(const answer of sent.slice(0,102))assert.equal((await answer()).status,401);
});
test('a class that shares an address is not kept waiting by a few visitors from many',async t=>{
  const checks=heldChecks(t),f=fixture(new MemoryTable(),{derive:checks.derive}),line=lineUp(f),school='198.51.100.7';
  const visit=(i,round)=>line(f.browser('203.0.113.'+i),'visitor '+i+' '+round);
  checks.hold();
  // Ten visitors send a new password whenever the last one was checked. A class of twenty signs in after them.
  for(let i=0;i<4;i++)await line(f.browser(school),'early '+i);
  for(let i=0;i<10;i++)await visit(i,0);
  for(let i=0;i<20;i++)await line(f.browser(school),'pupil '+i);
  let pupils=0;
  for(let i=1;i<=52;i++){const name=await checks.next();if(name.startsWith('pupil'))pupils++;else await visit(name.split(' ')[1],i);}
  // The ten were there first, and from then on every second turn is one of the class.
  assert.equal(pupils,20);
});
test('whoever has waited too long hears it at once and uses up nobody\'s turn',async t=>{
  const checks=heldChecks(t),f=fixture(new MemoryTable(),{derive:checks.derive}),line=lineUp(f),school='198.51.100.7';
  checks.hold();
  const late=[];for(let i=0;i<14;i++)late.push(await line(f.browser(school),'pupil '+i));
  f.advance(9001);
  for(let i=4;i<14;i++)await line(f.browser(school),'again '+i);
  for(let i=0;i<5;i++)await line(f.browser('203.0.113.'+i),'visitor '+i);
  const four=[await checks.next()];
  for(const answer of late.slice(4))assert.equal((await answer()).status,503);
  for(let i=0;i<3;i++)four.push(await checks.next());
  assert.deepEqual(four.sort(),['again 4','again 5','visitor 0','visitor 1']);
  for(const answer of late.slice(0,4))assert.equal((await answer()).status,401);
});
test('in her own browser the right password opens the account at once, however many others wait',async t=>{
  const checks=heldChecks(t),f=fixture(new MemoryTable(),{derive:checks.derive}),line=lineUp(f),school='198.51.100.7',secret={username:'her account',password:'her account'};
  const home=f.browser(school);await home.call('register','POST',secret);await home.call('logout','POST',{});
  // Somebody at her own address has accounts as well. Wrong passwords fill both lines, and no check comes to an end.
  const members=[];for(let i=0;i<104;i++){const own=f.browser(school);assert.equal((await own.call('register','POST',{username:'member '+i,password:'abc123'})).status,201);members.push(own);}
  checks.hold();
  for(let i=0;i<104;i++)await line(members[i],'member '+i);
  for(let i=0;i<100;i++)await line(f.browser(school),'visitor '+i);
  assert.equal((await home.call('login','POST',secret)).status,200);
  assert.equal((await home.call('session')).jsonBody.user.name,'her account');
  assert.equal(checks.begun.length,4);
  // A new browser takes its turn like all the others there, and a wrong password does so in hers.
  assert.equal((await (await line(f.browser(school),'her account'))()).status,503);
  assert.equal((await home.call('login','POST',{...secret,password:'wrong99'})).status,503);
});
test('browsers that know the account wait in a line of their own, and the two lines take turns',async t=>{
  const checks=heldChecks(t),f=fixture(new MemoryTable(),{derive:checks.derive}),line=lineUp(f);
  const home=f.browser('198.51.100.7');await home.call('register','POST',{username:'her account',password:'her account'});await home.call('logout','POST',{});
  forgetProofs(f);
  // A hundred visitors from a hundred addresses fill the line of the new browsers, so nobody there gives up a place.
  checks.hold();
  const visitors=[];for(let i=0;i<104;i++)visitors.push(await line(f.browser('203.0.113.'+i),'visitor '+i));
  assert.equal((await (await line(f.browser('203.0.113.200'),'visitor 200'))()).status,503);
  const hers=await line(home,'her account'),early=[await checks.next(),await checks.next()].sort();
  assert.deepEqual(early,['her account','visitor 4']);
  checks.letGo();
  assert.equal((await hers()).status,200);
  for(const answer of visitors)assert.equal((await answer()).status,401);
  // The other way round: a hundred known browsers at one address, and a girl who opens her account in a new one.
  const crowd=[];
  for(let i=0;i<104;i++){const own=f.browser('203.0.113.9');assert.equal((await own.call('register','POST',{username:'member '+i,password:'member '+i})).status,201);crowd.push(own);}
  forgetProofs(f);checks.hold();
  const members=[];for(let i=0;i<104;i++)members.push(await line(crowd[i],'member '+i));
  assert.equal((await (await line(crowd[0],'member 0'))()).status,503);
  const school=await line(f.browser('198.51.100.9'),'her account');
  const turns=[await checks.next(),await checks.next()].sort();
  assert.deepEqual(turns,['her account','member 4']);
  checks.letGo();
  assert.equal((await school()).status,200);
  for(const answer of members)assert.equal((await answer()).status,200);
});
test('four passwords are checked at a time, and everybody gets an answer',async()=>{
  for(let seed=1;seed<=40;seed++){
    let state=seed*48271,running=0,most=0,open=0,time=0;const held=[],answers=[];
    const random=()=>(state=state*48271%2147483647)/2147483647,later=()=>new Promise(next=>setImmediate(next));
    // Some checks fail, as they would if the machine ran out of memory. Their place must be free again as well.
    const derive=password=>new Promise((done,failed)=>{most=Math.max(most,++running);held.push(()=>{running--;random()<.15?failed(Error('no memory')):done(password);});});
    const end=()=>{if(held.length)held.splice(Math.floor(random()*held.length),1)[0]();};
    for(let i=0;i<150;i++){
      const visitor={headers:new Headers({'x-azure-clientip':'198.51.100.'+Math.floor(random()*random()*30)})};open++;
      answers.push(hasher(visitor,()=>time,derive)('password '+i,'00',random()<.4).then(()=>'checked',e=>e.code||e.message).finally(()=>open--));
      if(random()<.3)await later();
      if(random()<.5)end();
      if(random()<.05)time+=5000;
    }
    while(open){await later();end();}
    assert.equal(most,4);
    for(const answer of await Promise.all(answers))assert.ok(['checked','busy','no memory'].includes(answer),answer);
  }
});
test('on a slow processor a password that waited more than nine seconds for its turn is refused before any work',async()=>{
  // Four passwords are hashed at a time. While `slow` is set, this stand-in hash holds each of them until the test lets go.
  const quick=quickHash(),held=[];let started=0,slow=true;
  const derive=async(password,salt)=>{started++;if(slow)await new Promise(letGo=>held.push(letGo));return quick.derive(password,salt);};
  const finish=()=>{slow=false;held.splice(0).forEach(letGo=>letGo());};
  const f=fixture(new MemoryTable(),{derive});
  const ask=(action,i)=>f.call(action,'POST',{username:'slow girl '+i,password:'abc123'},{headers:{'x-azure-clientip':'198.51.100.'+i}});
  const class10=Array.from({length:10},(_,i)=>ask('register',i));
  await until(()=>started===4);
  f.advance(9001);finish();
  const answers=await Promise.all(class10),late=answers.flatMap((r,i)=>r.status===503?[i]:[]);
  assert.deepEqual(answers.map(r=>r.status).sort(),[201,201,201,201,503,503,503,503,503,503]);
  assert.equal(started,4,'nothing was hashed for the girls who were refused');
  for(const i of late){
    assert.deepEqual(answers[i].jsonBody,{error:'busy'});assert.ok(+answers[i].headers['Retry-After']>0);assert.equal(answers[i].cookies,undefined);
    assert.deepEqual(f.partition('slow girl '+i),[],'no account was created behind her back');
  }
  // Her browser gave up after 18 seconds. Pressing the button again creates her account, because her nickname is still free.
  for(const i of late)assert.equal((await ask('register',i)).status,201);
  // Exactly nine seconds are still in time, and they are counted from the moment each request arrived.
  slow=true;started=0;
  const five=Array.from({length:5},(_,i)=>ask('login',i));
  await until(()=>started===4);
  f.advance(9000);
  const sixth=ask('login',5);
  finish();
  assert.deepEqual((await Promise.all([...five,sixth])).map(r=>r.status),Array(6).fill(200));
  assert.equal(started,6);
  // A sign-in and the confirmation of a deletion wait in the same line. Refused, they change nothing.
  const leaving=await f.account('slow leaver');
  slow=true;started=0;
  const four=Array.from({length:4},(_,i)=>ask('login',i));
  await until(()=>started===4);
  const waiting=[ask('login',4),f.call('account','DELETE',{password:'abc123'},{session:leaving})];
  // Both have been counted and stand in line by the time the clock moves.
  await until(()=>[...f.db.rows.values()].filter(r=>r.partitionKey==='rate.delete').length===1);
  await new Promise(done=>setTimeout(done,20));
  f.advance(9001);finish();
  assert.deepEqual((await Promise.all(four)).map(r=>r.status),Array(4).fill(200));
  for(const refused of await Promise.all(waiting)){assert.equal(refused.status,503);assert.deepEqual(refused.jsonBody,{error:'busy'});assert.equal(refused.cookies,undefined);}
  assert.equal(started,4);
  assert.equal((await f.call('session','GET',undefined,{session:leaving})).jsonBody.user.name,'slow leaver');
  assert.equal((await f.call('account','DELETE',{password:'abc123'},{session:leaving})).status,200);
  // Where nobody has to wait for a turn, slow storage alone is no reason to turn her away.
  f.db.get=async function(pk,rk){if(rk==='account')f.advance(9001);return MemoryTable.prototype.get.call(this,pk,rk);};
  assert.equal((await ask('register',20)).status,201);assert.equal((await ask('login',20)).status,200);
});
test('a write that was stored but never acknowledged still opens the account and the session',async()=>{
  const f=fixture(),store=f.db.transaction.bind(f.db);let unanswered=1;
  // The storage client sends such a transaction again and only reports the conflict with itself.
  f.db.transaction=async actions=>{
    await store(actions);
    if(actions.some(([op,row])=>op==='create'&&row.rowKey.startsWith('s.'))&&unanswered-->0)throw error(409);
  };
  const a=await f.account('New Pilot');
  assert.equal((await f.call('session','GET',undefined,{session:a})).jsonBody.user.name,'New Pilot');
  unanswered=1;
  const again=await f.call('login','POST',{username:'new pilot',password:'abc123'});assert.equal(again.status,200);
  const a2={id:a.id,cookie:again.cookies[0].name+'='+again.cookies[0].value};
  assert.equal((await f.call('session','GET',undefined,{session:a2})).jsonBody.user.id,a.id);
  assert.equal([...f.db.rows.values()].filter(r=>r.rowKey.startsWith('s.')).length,2);
});
test('ended sessions, old counters and expired callback numbers are cleared when somebody signs in',async()=>{
  const f=fixture(),a=await f.account('Long Timer'),other=await f.account('Other Child'),day=86400000;
  const callback=(age,mark)=>({partitionKey:'support.callbacks',rowKey:'r.20260101.'+mark.repeat(32),phone:'+12025550132',nickname:'',createdAt:Date.now()-age*day});
  await f.db.transaction([['create',callback(0,'a')],['create',callback(-25,'b')]]);
  assert.equal((await f.call('account','DELETE',{password:'different'},{session:other})).status,401);
  f.advance(31*day);
  const rows=()=>[...f.db.rows.values()];
  assert.deepEqual([...new Set(rows().filter(r=>r.partitionKey.startsWith('rate.')).map(r=>r.partitionKey))],['rate.register','rate.delete']);
  assert.equal((await f.call('login','POST',{username:'long timer',password:'abc123'})).status,200);
  assert.equal(rows().filter(r=>r.owner===a.id&&r.rowKey.startsWith('s.')).length,1);
  assert.deepEqual([...new Set(rows().filter(r=>r.partitionKey.startsWith('rate.')).map(r=>r.partitionKey))],['rate.login']);
  assert.equal(rows().filter(r=>r.partitionKey==='rate.login').length,3);
  assert.deepEqual(rows().filter(r=>r.partitionKey==='support.callbacks').map(r=>r.rowKey),['r.20260101.'+'b'.repeat(32)]);
  // A counter stays for a day after it has run out. One of the version before notes when it started.
  await f.db.transaction([['create',{partitionKey:'rate.login',rowKey:'earlier version',start:f.now(),count:12}]]);
  const from=async i=>{assert.equal((await f.call('login','POST',{username:'long timer',password:'abc123'},{headers:elsewhere(i)})).status,200);return rows().filter(r=>r.partitionKey==='rate.login');};
  f.advance(23*3600000);assert.equal((await from(1)).length,6);
  f.advance(2*3600000);const left=await from(2);assert.equal(left.length,5);assert.ok(left.every(r=>r.until>f.now()-3*3600000));
  f.advance(3*day);f.db.list=async()=>{throw error(500);};
  assert.equal((await f.call('login','POST',{username:'long timer',password:'abc123'})).status,200,'clean-up never blocks a sign-in');
});
test('old counters are found behind a hundred that are in use',async()=>{
  const f=fixture();await f.account('Tidy Child');
  // One visit reads a hundred rows from the front. When not all of those are old, it goes on from anywhere between 0000 and ffff.
  const put=(front,length,until)=>f.db.transaction(Array.from({length},(_,i)=>['create',{partitionKey:'rate.login',rowKey:front+i.toString(16).padStart(2,'0'),until}]));
  await put('0!',100,f.now()+60000);await put('ffff',60,f.now()-2*86400000);
  assert.equal((await f.call('login','POST',{username:'tidy child',password:'abc123'})).status,200);
  const left=[...f.db.rows.values()].filter(r=>r.partitionKey==='rate.login');
  assert.equal(left.filter(r=>r.rowKey.startsWith('0!')).length,100);assert.equal(left.length,103);
  // Once the hundred at the front are old as well, one visit clears them all.
  f.advance(3*86400000);assert.equal((await f.call('login','POST',{username:'tidy child',password:'abc123'})).status,200);
  assert.deepEqual([...f.db.rows.keys()].filter(key=>key.startsWith('rate.login|0!')),[]);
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

test('a deletion that was cut off on its last step ends in success when she confirms it again',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser();
  assert.equal((await home.call('register','POST',{username:'Leaving User',password:'abc123'})).status,201);
  assert.equal((await home.call('progress/typing','PUT',{base:null,value:{level:2}})).status,200);
  const left=()=>f.partition('leaving user').map(row=>row.rowKey).sort();
  f.db.failFinalDelete=true;
  const first=await home.call('account','DELETE',{password:'abc123'});
  assert.equal(first.status,503);assert.equal(first.cookies,undefined);
  // The account row, its incarnation row and the session that asked are all that is left.
  const remains=left();
  assert.equal(remains.length,3);assert.ok(remains.includes('account'));assert.ok(!remains.some(key=>key.startsWith('d.')||key.startsWith('h.')));
  // The page asks for her progress in between. Every such request is told that nobody is signed in and removes nothing.
  for(const [action,method,data] of [['progress','GET'],['progress/typing','PUT',{base:null,value:{level:3}}],['arcade','POST',{action:'status'}],['logout','POST',{}]]){
    const between=await home.call(action,method,data);
    assert.equal(between.status,401,action);assert.deepEqual(between.jsonBody,{error:'not_authenticated'});assert.equal(between.cookies,undefined);
    assert.deepEqual(left(),remains,action);
  }
  assert.equal((await f.call('login','POST',{username:'leaving user',password:'abc123'})).status,401);
  assert.deepEqual(left(),remains);
  assert.equal((await home.call('account','DELETE',{password:'wrong99'})).status,401);
  const second=await home.call('account','DELETE',{password:'abc123'});
  assert.equal(second.status,200);assert.deepEqual(second.jsonBody,{ok:true,user:null});
  assert.deepEqual(second.cookies.map(c=>[c.name,c.value,c.maxAge]),[[sessionName,'',0]]);
  assert.deepEqual(left(),[]);
  assert.deepEqual((await home.call('session')).jsonBody,{user:null});
});
test('a page that loads after a cut-off deletion finishes it and is told that the account is gone',async()=>{
  const f=fixture(new MemoryTable(),{derive:quickHash().derive}),home=f.browser(),tablet=f.browser('198.51.100.7');
  await home.call('register','POST',{username:'Leaving User',password:'abc123'});
  assert.equal((await tablet.call('login','POST',{username:'leaving user',password:'abc123'})).status,200);
  assert.equal((await home.call('progress/typing','PUT',{base:null,value:{level:2}})).status,200);
  f.db.failFinalDelete=true;
  assert.equal((await home.call('account','DELETE',{password:'abc123'})).status,503);
  // Her other device lost its session with the first step, so its page load is an ordinary signed-out one.
  const other=await tablet.call('session');
  assert.equal(other.status,200);assert.deepEqual(other.jsonBody,{user:null});
  assert.equal(f.partition('leaving user').length,3);
  const check=await home.call('session');
  assert.equal(check.status,401);assert.deepEqual(check.jsonBody,{error:'account_deleted'});
  assert.deepEqual(check.cookies.map(c=>[c.name,c.value,c.maxAge]),[[sessionName,'',0]]);
  assert.equal(check.headers['Cache-Control'],'no-store, private');
  assert.deepEqual(f.partition('leaving user'),[]);
  // It is said once. From then on this browser is simply signed out, with or without the old cookie.
  assert.deepEqual((await home.call('session')).jsonBody,{user:null});
  const stale=await f.call('session','GET',undefined,{headers:{cookie:sessionName+'='+Buffer.concat([Buffer.from(username('leaving user').pk.slice(2),'hex'),randomBytes(32)]).toString('base64url')}});
  assert.equal(stale.status,200);assert.deepEqual(stale.jsonBody,{user:null});
  // The browser stays the same browser, and the nickname is free for a new, empty account.
  assert.ok(home.jar.has(deviceName));
  const reborn=await home.call('register','POST',{username:'Leaving User',password:'abc123'});
  assert.equal(reborn.status,201);assert.deepEqual((await home.call('progress')).jsonBody,{records:{}});
  // If storage fails again while the page load finishes the deletion, nothing is claimed and the next load tries again.
  f.db.failFinalDelete=true;
  assert.equal((await home.call('account','DELETE',{password:'abc123'})).status,503);
  f.db.failFinalDelete=true;
  const failed=await home.call('session');
  assert.equal(failed.status,503);assert.equal(failed.cookies,undefined);
  assert.deepEqual((await home.call('session')).jsonBody,{error:'account_deleted'});
  assert.deepEqual(f.partition('leaving user'),[]);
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
test('known devices on the real Azure Tables SDK against local Azurite: their range holds no saved document', {skip:process.env.ACADEMY_AZURITE_TEST!=='1'},async()=>{
  const {TableClient}=await import('@azure/data-tables');
  const client=TableClient.fromConnectionString('UseDevelopmentStorage=true','AcademyAccounts');
  await client.createTable();
  await manyBrowsers(new AccountTable(client),'qa-'+randomBytes(6).toString('hex'));
});
