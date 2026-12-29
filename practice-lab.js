import { rectangleDimensions } from './practice-space.js';
import { netLab } from './practice-build.js';
import { foundationLab } from './practice-foundations.js';
import { everydayLab } from './practice-everyday.js';
import { advancedLab } from './practice-advanced.js';

const honey='#ffd176',mint='#78ecd0',pale='#e8edff',ice='#a6baff',dark='#112740';
const line=(x1,y1,x2,y2,color=pale,w=1)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"/>`;
const rect=(x,y,w,h,color,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="${r}"/>`;
const text=(x,y,str,col=pale,size=15)=>`<text x="${x}" y="${y}" fill="${col}" text-anchor="middle" font-size="${size}" font-weight="650">${str}</text>`;
const times=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const badge=(x,y,v,color)=>rect(x-18,y-13,36,24,color,6)+text(x,y+4,v,dark,15);

// Reuse the exact numbers just solved. The optional model has no scoring,
// saved answers or ability to reveal a later question in the session.
export function practiceLab({skill,context,variant},q) {
  const item={skill,context,variant};
  const extra=foundationLab(item,q)||everydayLab(item,q)||advancedLab(item,q);
  if(extra) return extra;
  if(skill==='s-net'||skill==='s-cube') return netLab(q.lab);
  if (skill==='a-meet') {
    const {lead,slow,fast}=q.lab;
    const max=q.answer+2;
    const one={שניות:'שנייה אחת',סיבובים:'סיבוב אחד',דקות:'דקה אחת',שבועות:'שבוע אחד',סבבים:'סבב אחד'};
    const [top,bottom,name]=[
      ['נועה','את','מרחק'],['גילי','את','קלפים'],['מכל א','מכל ב','כמות המים'],
      ['שירה','את','חיסכון'],['מדפסת א','מדפסת ב','דפים'],['כחולים','אדומים','נקודות'],
    ][context];
    return {title:'מתי יש שוויון?',task:'הזיזי את הסמן עד ששני הצדדים שווים.',label:'ערך x',min:0,max,start:0,
      legend:name+' · '+top+' מול '+bottom,
      at(t) {
        const a=lead+slow*t,b=fast*t;
        const left=20, scale=240/(max*fast);
        function lane(y,n,color,offset) {
          const x=left+n*scale;
          return line(left,y,271,y,'#445974',3)+line(left,y,x,y,color,5)+
            rect(left+offset*scale-2,y-10,4,20,color,2)+
            `<circle cx="${x}" cy="${y}" r="9" stroke="#fff" stroke-width="2" fill="${color}"/>`+badge(296,y,n,color);
        }
        return {ok:a===b, amount:t===1?one[q.unit]:t+' '+q.unit,
          art:lane(35,a,honey,lead)+lane(80,b,mint,0)+(a===b?line(left+a*scale,43,left+b*scale,72,pale,2):'')+
            text(140,17,lead+' + '+slow+'x',honey)+text(140,109,fast+'x',mint)+
            text(279,15,top,honey,14)+text(279,109,bottom,mint,14),
          equation:`${lead} + ${slow} × ${t} ${a===b?'=':a>b?'>':'<'} ${fast} × ${t}`,
          note:a===b?`נחסיר \u2066${slow}x\u2069 משני הצדדים. נשאר \u2066${lead} = ${fast-slow}x\u2069.`:a>b?'הכתום עדיין מוביל.':'הירוק כבר עבר את הכתום.'};
      }};
  }
  if (skill==='s-rectangle') {
    const [base,height]=rectangleDimensions(variant);
    const width=context===5?base*2:base, half=width+height;
    const meters=context>=1 && context<=3, unitName=meters?'מ׳':'ס״מ', areaName=meters?'מ״ר':'סמ״ר';
    const name=context===2?'מסביב לגינה, כולל הפתח':'היקף קבוע';
    // The closing sentence names the unit, so each unit has a line of its own.
    return {cue:meters?'even-s-rectangle-m':'even-s-rectangle',title:'אותו היקף, שטח אחר',task:'שני את אורך הצלע. מתי ייכנסו למסגרת הכי הרבה משבצות?',label:'אורך',min:1,max:half-1,start:width,
      legend:`${name} · ${2*half} ${unitName}`,
      at(w){
        const h=half-w;
        // Keep a fixed grid scale as the slider moves. Lay both shapes flat,
        // with the longer side across, so even tall rectangles remain readable.
        const unit=Math.min(134/(half-1),72/Math.floor(half/2));
        function shape(cx,u,v,tint,title){
          const cols=Math.max(u,v),rows=Math.min(u,v),W=unit*cols,H=unit*rows,x=cx-W/2,y=(96-H)/2;
          return rect(x,y,W,H,'#234358')+
            times(cols+1,i=>line(x+unit*i,y,x+unit*i,y+H,tint,i===0||i===cols?2:.75))+
            times(rows+1,i=>line(x,y+unit*i,x+W,y+unit*i,tint,i===0||i===rows?2:.75))+
            text(cx,109,title,tint,14);
        }
        const ok=Math.abs(w-h)<=1;
        return {ok,amount:w+' '+unitName,
          art:shape(242,width,height,honey,`${width} × ${height} = ${width*height}`)+
            shape(78,w,h,mint,`${w} × ${h} = ${w*h}`),
          equation:`2 × (${w} + ${h}) = ${2*half}`,
          note:`שטח מקורי ${width*height} ${areaName} · עכשיו ${w*h} ${areaName}${ok?' · זה השיא!':''}`};
      }};
  }
  if (skill==='n-part') {
    const {a,b,each}=q.lab;
    return {title:'כמה צבענו?',task:'צבעי את השבר מהחידה ובדקי כמה נשאר מחוץ לסימון.',label:'קבוצות צבועות',legend:'השלם · '+b*each+' '+q.unit,min:0,max:b,start:0,
      at(n){
        const w=294/b;
        return {ok:n===a,amount:`${n} מתוך ${b}`,art:
          text(160,22,'השבר מהחידה',pale)+text(160,43,a+' / '+b,honey,20)+
          times(b,i=>rect(14+i*w,53,w-3,33,i<n?mint:'#3d526e',4)+text(12+w*(i+.5),75,each,i<n?dark:pale))+
          text(160,108,`${each*n} + ${each*(b-n)} = ${b*each}`,mint,16),
          equation:`${n} / ${b} × ${b*each} = ${each*n}`,
          note:`צבועים ${each*n} · בחוץ ${each*(b-n)} · ביחד ${each*b}`};
      }};
  }
  if (skill==='d-mean'){
    const {values,center}=q.lab;
    const max=Math.max(...values),min=Math.min(...values);
    return {title:'ניסוי בקו הממוצע',task:'הזיזי את הקו עד שהעודף הכתום ישלים בדיוק את החסר הסגול.',label:'גובה הקו',legend:'כמה יהיה בכל עמודה אם נחלק שווה בשווה?',min,max,start:min,
      at(n){
        const gap=239/values.length,scale=82/max, y=108-n*scale;
        const extra=values.reduce((s,v)=>s+Math.max(0,v-n),0),missing=values.reduce((s,v)=>s+Math.max(0,n-v),0);
        return {ok:n===center,amount:String(n),art:
          values.map((v,i)=>{
            const x=6+(i+.5)*gap,h=108-v*scale;
            return rect(x-14,h,28,108-h,'#296765')+rect(x-14,Math.min(h,y),28,Math.abs(h-y),v<n?ice:honey)+
            text(x,Math.min(h,y)-6,v,pale,14);
          }).join('')+line(5,y,269,y,mint,2)+badge(289,y,n,mint),
          equation:`${values.reduce((a,b)=>a+b)} ${n===center?'=':n>center?'<':'>'} ${n} × ${values.length}`,
          note:extra===missing?'העודף שווה לחסר. זה הממוצע!':`עודף ${extra} · חסר ${missing}`};
      }};
  }
  return null;
}
