const cloud = 'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net';
const el = id => document.getElementById(id);
let requests=[],index=0,pending=false;
function show() {
  const row=requests[index];
  el('card').hidden=!row;
  el('prev').disabled=index<=0;
  el('next').disabled=index+1>=requests.length;
  el('place').textContent=row ? (index+1)+' מתוך '+requests.length : '';
  el('confirm').hidden=true;
  el('resolve').hidden=false;
  if(!row) {
    el('received').textContent='';el('nickname').textContent='';el('phone').textContent='';el('phone').removeAttribute('href');
    return;
  }
  el('received').textContent=new Intl.DateTimeFormat('he-IL',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(row.createdAt);
  el('nickname').textContent=row.nickname || 'שם המשתמש לא נמסר';
  el('phone').textContent=row.phone;
  el('phone').href='tel:'+row.phone;
}
async function load() {
  if(pending)return;
  pending=true;
  try {
    const r=await fetch('/api/academy/recovery-inbox',{cache:'no-store',credentials:'same-origin'});
    if([401,403].includes(r.status)) {
      requests=[];index=0;show();el('work').hidden=true;el('signin').hidden=false;
      el('state').textContent='הכניסה לתיבה מיועדת לבעל האתר.';return;
    }
    if(!r.ok)throw Error();
    const data=await r.json();
    const all=[...data.requests];
    let cursor=data.next;
    while(cursor) {
      const more=await fetch('/api/academy/recovery-inbox?after='+encodeURIComponent(cursor),{cache:'no-store',credentials:'same-origin'});
      if(!more.ok) throw Error();
      const batch=await more.json();
      all.push(...batch.requests);
      cursor=batch.next;
    }
    requests=all;index=Math.min(index,Math.max(0,requests.length-1));
    el('state').textContent=requests.length?'בקשות שממתינות לחזרה':'אין בקשות ממתינות.';
    el('signin').hidden=true;el('logout').hidden=false;el('work').hidden=false;show();
  } catch {el('state').textContent='לא הצלחנו לפתוח את התיבה. אפשר לרענן ולנסות שוב.';el('refresh').hidden=false;}
  finally {pending=false;}
}
el('prev').onclick=()=>{if(index>0){index--;show();}};
el('next').onclick=()=>{if(index+1<requests.length){index++;show();}};
el('refresh').onclick=load;
el('resolve').onclick=()=>{el('resolve').hidden=true;el('confirm').hidden=false;el('back').focus();};
el('back').onclick=()=>{show();el('resolve').focus();};
el('finish').onclick=async()=>{
  if(pending||!requests[index])return;
  pending=true;
  try {
    const r=await fetch('/api/academy/recovery-close',{method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket:requests[index].id})});
    if(!r.ok)throw Error();
    pending=false;
    await load();
  } catch {el('state').textContent='הבקשה עדיין ברשימה. אפשר לנסות שוב.';}
  finally {pending=false;}
};
if(location.hostname==='questom.github.io') location.replace(cloud+'/recovery-admin.html');
else load();
window.addEventListener('pagehide',()=>{requests=[];index=0;el('phone').textContent='';el('phone').removeAttribute('href');el('nickname').textContent='';el('card').hidden=true;});
window.addEventListener('pageshow',event=>{if(event.persisted) load();});
