import { ApiError, CLOUD_ORIGIN, DOMAINS, docLimit, checkOrigin, fail, readJson, versions } from './protocol.js';
import { authenticate, cookie, deleteAccount, deviceCookie, hasSessionCookie, hasher, introduce, login, logout, register, user } from './accounts.js';
import { arcade } from './arcade.js';
import { getProgress, putProgress } from './progress.js';
import { cancelCallback, inbox, closeCallback } from './recovery.js';
import { openAccountTable } from './store.js';

const headers={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Cookie, Origin, X-Academy-User, X-Academy-Versions'};
const json=(status,jsonBody,more={})=>({status,jsonBody,headers:{...headers,...more}});
// A device cookie goes out only when its row was stored, so the answer may set fewer cookies than were offered.
const withCookies=(reply,...offered)=>{
  const cookies=offered.filter(Boolean);
  return cookies.length ? {...reply,cookies} : reply;
};
export function createHandler({store=openAccountTable,now=Date.now,pepper=()=>process.env.ACADEMY_RATE_PEPPER,origin=CLOUD_ORIGIN,derive}={}){
  return async request=>{
    try{
      // Her browser waits 18 seconds from the moment it asked, so the wait for a password check is measured from here.
      const hash=hasher(request,now,derive);
      const {action,doc}=request.params||{},method=request.method.toUpperCase();
      checkOrigin(request,origin);
      const routes={health:'GET',register:'POST',login:'POST',session:'GET',logout:'POST',account:'DELETE',arcade:'POST','recovery-cancel':'POST','recovery-inbox':'GET','recovery-close':'POST',progress:doc?'PUT':'GET'};
      if(!Object.hasOwn(routes,action)||(doc&&(action!=='progress'||!DOMAINS.includes(doc))))fail(404,'not_found');
      if(method!==routes[action])fail(405,'method_not_allowed',undefined,{'Allow':routes[action]});
      if(action==='session'&&!hasSessionCookie(request))return json(200,{user:null});
      const db=await store();
      if(action==='health'){
        if(!pepper())throw Error('missing configuration');
        await db.get('health','probe');
        return json(200,{ok:true});
      }
      if(action==='recovery-cancel') return json(200,await cancelCallback(db,await readJson(request,512)));
      if(action==='recovery-inbox') return json(200,await inbox(db,request,now));
      if(action==='recovery-close') return json(200,await closeCallback(db,request,await readJson(request,512)));
      if(action==='register'||action==='login'){
        const body=await readJson(request,2048);
        const result=await (action==='register'?register:login)(db,request,body,pepper(),now,hash);
        // Nobody could check that the hosting hands two cookies of one answer on to the browser. The session cookie is
        // therefore first and last: whichever survives, she is signed in, and a page load offers the device cookie again.
        const session=cookie(result.token);
        return withCookies(json(action==='register'?201:200,{user:result.user}),session,...(result.device ? [deviceCookie(result.device),session] : []));
      }
      const auth=await authenticate(db,request,now,action);
      if(action==='session'){
        // The account was deleted for good just now. This code tells the browser to clear its own copy.
        if(auth?.deleted)return {...json(401,{error:'account_deleted'}),cookies:[cookie()]};
        if(!auth)return json(200,{user:null});
        const device=await introduce(db,auth.a,request,now);
        return withCookies(json(200,{user:user(auth.a)}),device&&deviceCookie(device));
      }
      if(!auth)fail(401,'not_authenticated');
      if(request.headers.get('x-academy-user')!==auth.a.id)fail(409,'scope_changed');
      if(action==='logout'){await logout(db,auth);return {...json(200,{ok:true,user:null}),cookies:[cookie()]};}
      if(action==='account'){
        await deleteAccount(db,auth,await readJson(request,2048),pepper(),now,hash);
        return {...json(200,{ok:true,user:null}),cookies:[cookie()]};
      }
      if(action==='arcade')return json(200,await arcade(db,auth,await readJson(request,512),now));
      if(!doc)return json(200,await getProgress(db,auth,versions(request)));
      return json(200,await putProgress(db,auth,doc,await readJson(request,docLimit(doc)+256)));
    }catch(e){
      if(e instanceof ApiError)return json(e.status,{error:e.code,...e.extra},e.headers);
      // Never return exception messages, request payloads, credentials, or table connection details.
      return json(503,{error:'unavailable'},{'Retry-After':'3'});
    }
  };
}
