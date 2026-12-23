import { validWorkshopDocument } from './workshop-document.js';
import { validComicDocument } from './comic-document.js';
import { validDialogueDocument } from './dialogue-document.js';
import { validMindDocument } from './mind-document.js';
import { validBodyDocument } from './body-document.js';
import { validTimesDocument } from './times-document.js';
import { validPracticeDocument } from './practice-document.js';
import { validStationDocument } from './station-document.js';
import { gzip, gunzip } from 'node:zlib';
import { promisify } from 'node:util';

export const CLOUD_ORIGIN='https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net';
export const DOMAINS=['progress','morse','typing','research','physics','astronomy','vocabulary','station','secrets','knowledge','five','times','comics','dialogue','mind','body','market','rover'];
export const MAX_DOC=2*1024*1024;
// The atlas can contain 5,000 scheduled words as well as the learner’s own study lists.
export const docLimit=domain=>domain==='vocabulary'?3*1024*1024:domain==='times'?256*1024:MAX_DOC;
const zip=promisify(gzip), unzip=promisify(gunzip);
export class ApiError extends Error {
  constructor(status,code,extra,headers) { super(code); this.status=status;this.code=code;this.extra=extra;this.headers=headers; }
}
export function fail(status,code,extra,headers) { throw new ApiError(status,code,extra,headers); }
export const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const topFields={
  progress:'version xp missions exams dailyDate sound completed drafts lastMission awards',
  morse:'version completed deliveries foundation evidence accessMethod legacyRun pausedCourse certified credential speed channel run practiceKeys xp percent',
  typing:'version completed level passed practiced selected best weak checks hints run',
  research:'version draws revisits pairs scenes skills due taught runs last stats tick answers units clockDial',
  physics:'version scenes last lastMode', astronomy:'version scenes last lastMode',
  vocabulary:'version words lists run parked finished last stats',
  station:'track updatedAt level trail',
  secrets:'found',
  knowledge:'explored solved proofs marks checkpoint',
  five:'completed placement slots transfers practice',
  times:'version facts sessions prefs',
  comics:'choices bookmarks lastBook days',
  dialogue:'books routes',
  mind:'slots',
  market:'slots', rover:'slots',
  body:'tours last oxygen',
};
export function validateDoc(domain,value) {
  if (!DOMAINS.includes(domain) || !plain(value)) fail(400,'invalid_progress');
  const fields=topFields[domain].split(' ');
  if(Object.keys(value).some(k=>!fields.includes(k)))fail(400,'invalid_progress');
  if (domain === 'comics' && !validComicDocument(value)) fail(400,'invalid_progress');
  if (domain === 'dialogue' && !validDialogueDocument(value)) fail(400,'invalid_progress');
  if ((domain === 'market' || domain === 'rover') && !validWorkshopDocument(domain,value)) fail(400,'invalid_progress');
  if (domain === 'mind' && !validMindDocument(value)) fail(400,'invalid_progress');
  if (domain === 'body' && !validBodyDocument(value)) fail(400,'invalid_progress');
  if (domain === 'times' && !validTimesDocument(value)) fail(400,'invalid_progress');
  if (domain === 'station' && !validStationDocument(value)) fail(400,'invalid_progress');
  if (domain === 'five' && value.practice !== undefined && !validPracticeDocument(value.practice)) fail(400,'invalid_progress');
  // Keep the JSON envelope compatible with all game versions while disallowing
  // object-prototype keys and pathological structures before compression.
  let nodes=0;
  const visit=(v,depth)=>{
    if(++nodes>(domain==='vocabulary'?350000:200000)||depth>48)fail(413,'progress_too_large');
    if(v===null||typeof v==='boolean'||typeof v==='string'||(typeof v==='number'&&Number.isFinite(v)))return;
    if(Array.isArray(v)){for(const x of v)visit(x,depth+1);return;}
    if(!plain(v))fail(400,'invalid_progress');
    for(const [k,x] of Object.entries(v)){
      if(k==='__proto__'||k==='prototype'||k==='constructor'||k.length>1024)fail(400,'invalid_progress');
      visit(x,depth+1);
    }
  };
  visit(value,0);
}
export async function encodeDoc(value,domain) {
  const data=Buffer.from(JSON.stringify(value));
  if(data.length>docLimit(domain))fail(413,'progress_too_large');
  const b64=(await zip(data,{level:6})).toString('base64');
  // Azure Edm.String has a 64 KiB UTF-16 property limit. Eight 20k ASCII
  // pieces per row stay under 320 KiB UTF-16 and 1 MiB per entity.
  const parts=b64.match(/.{1,20000}/g)||[];
  const groups=[];
  for(let i=0;i<parts.length;i+=8){
    const group={};
    parts.slice(i,i+8).forEach((v,j)=>{group['c'+j]=v;});
    groups.push(group);
  }
  return groups;
}
export async function decodeDoc(groups,domain) {
  const chunks=[];
  for(const row of groups)for(let i=0;typeof row['c'+i]==='string';i++)chunks.push(row['c'+i]);
  return JSON.parse((await unzip(Buffer.from(chunks.join(''),'base64'),{maxOutputLength:docLimit(domain)})).toString('utf8'));
}
export async function readJson(req,limit) {
  const length=Number(req.headers.get('content-length'));
  if(Number.isFinite(length)&&length>limit)fail(413,'request_too_large');
  const reader=req.body?.getReader?.();
  let bytes;
  if(reader){
    let size=0;const chunks=[];
    try{
      while(true){const {done,value}=await reader.read();if(done)break;
        size+=value.byteLength;
        if(size>limit){await reader.cancel();fail(413,'request_too_large');}
        chunks.push(Buffer.from(value));
      }
    }finally{reader.releaseLock();}
    bytes=Buffer.concat(chunks,size);
  }else{
    bytes=Buffer.from(await req.text());
    if(bytes.length>limit)fail(413,'request_too_large');
  }
  try{const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(plain(data))return data;}
  catch{}
  fail(400,'invalid_json');
}
export function checkOrigin(req,origin) {
  const supplied=req.headers.get('origin'), mutating=!['GET','HEAD'].includes(req.method.toUpperCase());
  if((supplied && supplied!==origin)||(mutating && supplied!==origin))fail(403,'origin_denied');
  const site=req.headers.get('sec-fetch-site');
  if(site==='cross-site'||site==='same-site')fail(403,'origin_denied');
  // Azure Static Web Apps terminates public TLS and may replace the entire
  // upstream host. Browser Origin and Fetch Metadata describe the initiating
  // page. A Functions request URL or forwarded Host does not authenticate it.
  if(mutating && (req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/json')fail(415,'json_required');
}
export function versions(req) {
  const raw=req.headers.get('x-academy-versions');
  if(!raw)return {};
  try{
    if(raw.length>512)throw Error();
    const v=JSON.parse(raw);
    if(!plain(v)||Object.entries(v).some(([k,n])=>!DOMAINS.includes(k)||!Number.isSafeInteger(n)||n<0))throw Error();
    return v;
  }catch{fail(400,'invalid_versions');}
}
