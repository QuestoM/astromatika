import { accountGuard, guardAction } from './accounts.js';
import { DOMAINS, validateDoc, encodeDoc, decodeDoc, fail } from './protocol.js';
import { isRace } from './store.js';
import { validStationDocument } from './station-document.js';

const headerKey=domain=>'h.'+domain;
const chunkKey=(domain,i)=>'d.'+domain+'.'+i;
async function readRecord(db,a,domain,initialHead){
  const pk=a.partitionKey;
  for(let i=0;i<8;i++){
    const h=i===0&&initialHead?initialHead:await db.get(pk,headerKey(domain));
    if(!h)return {rev:null,value:{}};
    if(h.owner!==a.id)fail(401,'not_authenticated');
    if(!Number.isInteger(h.parts)||h.parts<1||h.parts>32)throw Error('invalid stored manifest');
    const parts=await Promise.all(Array.from({length:h.parts},(_,n)=>db.get(pk,chunkKey(domain,n))));
    // The manifest and all chunks are committed in one table transaction.
    // A later transaction may finish between our independent GETs.
    if(parts.some(p=>!p||p.rev!==h.rev||p.owner!==a.id))continue;
    const value=await decodeDoc(parts,domain);
    if(domain==='comics' && value.days) return {rev:h.rev,value:{choices:value.choices,bookmarks:{}}};
    return {rev:h.rev,value};
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
export async function getProgress(db,auth,versions){
  const heads=await db.list(auth.a.partitionKey,'h.');
  const pairs=await Promise.all(heads.filter(h=>h.owner===auth.a.id&&DOMAINS.includes(h.rowKey.slice(2))&&versions[h.rowKey.slice(2)]!==h.rev)
    .map(async h=>[h.rowKey.slice(2),await readRecord(db,auth.a,h.rowKey.slice(2),h)]));
  await accountGuard(db,auth.a.partitionKey,auth.a.id);
  return {records:Object.fromEntries(pairs.filter(([,r])=>r.rev!==null))};
}
export async function putProgress(db,auth,domain,body){
  if(!Object.hasOwn(body,'base')||!(body.base===null||(Number.isSafeInteger(body.base)&&body.base>0)))fail(400,'invalid_revision');
  validateDoc(domain,body.value);
  const legacyComic=domain==='comics'&&!Object.hasOwn(body.value,'bookmarks');
  // The chosen level and today's trail are written by the map only. A page that knows
  // nothing of one of them leaves it out, and that is not a request to remove it.
  const kept=domain==='station'?['level','trail'].filter(field=>!Object.hasOwn(body.value,field)):[];
  const encoded=legacyComic||kept.length?null:await encodeDoc(body.value,domain),pk=auth.a.partitionKey,uid=auth.a.id;
  for(let i=0;i<10;i++){
    const [a,h]=await Promise.all([accountGuard(db,pk,uid),db.get(pk,headerKey(domain))]);
    if(h&&h.owner!==uid)fail(401,'not_authenticated');
    if((h?.rev??null)!==body.base){
      const record=await readRecord(db,a,domain,h);
      await accountGuard(db,pk,uid);
      fail(409,'conflict',{record});
    }
    let value=body.value;
    if(legacyComic){
      // A cached reader only sends choices up to its last day. Keep the rest
      // of the book and every bookmark when accepting a pending old save.
      const prior=h?(await readRecord(db,a,domain,h)).value:{};
      value={choices:{...prior.choices,...body.value.choices},bookmarks:prior.bookmarks||{}};
      if(prior.lastBook) value.lastBook=prior.lastBook;
    }
    if(kept.length&&h){
      const prior=(await readRecord(db,a,domain,h)).value;
      const whole={...body.value};
      for(const field of kept)if(Object.hasOwn(prior,field))whole[field]=prior[field];
      if(validStationDocument(whole))value=whole;
    }
    const parts=encoded??await encodeDoc(value,domain);
    const rev=(h?.rev||0)+1;
    const manifest={partitionKey:pk,rowKey:headerKey(domain),owner:uid,rev,parts:parts.length};
    const actions=[guardAction(a),h?['update',manifest,'Replace',{etag:h.etag}]:['create',manifest]];
    for(const [n,data] of parts.entries())actions.push(['upsert',{partitionKey:pk,rowKey:chunkKey(domain,n),owner:uid,rev,...data},'Replace']);
    for(let n=parts.length;n<(h?.parts||0);n++)actions.push(['delete',{partitionKey:pk,rowKey:chunkKey(domain,n)}]);
    try{await db.transaction(actions);return {rev,value};}
    catch(e){if(!isRace(e))throw e;}
  }
  fail(503,'busy',undefined,{'Retry-After':'2'});
}
