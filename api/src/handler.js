import { ApiError, CLOUD_ORIGIN, DOMAINS, docLimit, checkOrigin, fail, readJson, versions } from './protocol.js';
import { authenticate, cookie, deleteAccount, hasSessionCookie, login, logout, register, user } from './accounts.js';
import { getProgress, putProgress } from './progress.js';
import { requestCallback, cancelCallback, inbox, closeCallback, mailReferences } from './recovery.js';
import { openAccountTable } from './store.js';

const headers={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Cookie, Origin, X-Academy-User, X-Academy-Versions'};
const json=(status,jsonBody,more={})=>({status,jsonBody,headers:{...headers,...more}});
export function createHandler({store=openAccountTable,now=Date.now,pepper=()=>process.env.ACADEMY_RATE_PEPPER,origin=CLOUD_ORIGIN}={}){
  return async request=>{
    try{
      const {action,doc}=request.params||{},method=request.method.toUpperCase();
      checkOrigin(request,origin);
      const routes={health:'GET',register:'POST',login:'POST',session:'GET',logout:'POST',account:'DELETE',recovery:'POST','recovery-cancel':'POST','recovery-inbox':'GET','recovery-close':'POST','recovery-notices':'GET',progress:doc?'PUT':'GET'};
      if(!Object.hasOwn(routes,action)||(doc&&(action!=='progress'||!DOMAINS.includes(doc))))fail(404,'not_found');
      if(method!==routes[action])fail(405,'method_not_allowed',undefined,{'Allow':routes[action]});
      if(action==='session'&&!hasSessionCookie(request))return json(200,{user:null});
      const db=await store();
      if(action==='health'){
        if(!pepper())throw Error('missing configuration');
        await db.get('health','probe');
        return json(200,{ok:true});
      }
      if(action==='recovery') return json(202,await requestCallback(db,request,await readJson(request,1024),pepper(),now));
      if(action==='recovery-cancel') return json(200,await cancelCallback(db,await readJson(request,512)));
      if(action==='recovery-inbox') return json(200,await inbox(db,request,now));
      if(action==='recovery-close') return json(200,await closeCallback(db,request,await readJson(request,512)));
      if(action==='recovery-notices') return json(200,await mailReferences(db,request,now));
      if(action==='register'||action==='login'){
        const body=await readJson(request,2048);
        const result=await (action==='register'?register:login)(db,request,body,pepper(),now);
        return {...json(action==='register'?201:200,{user:result.user}),cookies:[cookie(result.token)]};
      }
      const auth=await authenticate(db,request,now,action==='account');
      if(action==='session')return json(200,{user:auth?user(auth.a):null});
      if(!auth)fail(401,'not_authenticated');
      if(request.headers.get('x-academy-user')!==auth.a.id)fail(409,'scope_changed');
      if(action==='logout'){await logout(db,auth);return {...json(200,{ok:true,user:null}),cookies:[cookie()]};}
      if(action==='account'){
        await deleteAccount(db,request,auth,await readJson(request,2048),pepper(),now);
        return {...json(200,{ok:true,user:null}),cookies:[cookie()]};
      }
      if(!doc)return json(200,await getProgress(db,auth,versions(request)));
      return json(200,await putProgress(db,auth,doc,await readJson(request,docLimit(doc)+256)));
    }catch(e){
      if(e instanceof ApiError)return json(e.status,{error:e.code,...e.extra},e.headers);
      // Never return exception messages, request payloads, credentials, or table connection details.
      return json(503,{error:'unavailable'},{'Retry-After':'3'});
    }
  };
}
