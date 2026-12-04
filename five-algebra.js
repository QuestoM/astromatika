import { fraction } from './five-model.js';

const mult=(k,x='x')=>k===1?x:k+x;
const add=(a,b)=>b<0?a+' − '+Math.abs(b):a+' + '+b;
const expr=(boxes,units)=>boxes?(units?add(mult(boxes),units):mult(boxes)):String(units);
const opts=(correct,wrong1,wrong2)=>[correct,wrong1,wrong2];
// Each step asks for a specific helpful operation, since many other operations
// might also preserve equality without isolating the unknown.
export function fiveAlgebra(p) {
  const g=p.g, lv=p.level;
  let variable,equations,goal,actions,reduced,target,verify;
  const operation=(instruction,a,b,c,after)=>{ goal=instruction;actions=opts(a,b,c);reduced=after; };
  switch(p.id){
    case 'linear':
      if(lv===0){
        target=g.dist;const total=g.base+g.rate*target;
        variable='x הוא מספר הקילומטרים. המחיר הסופי '+total+' ₪.';
        equations=opts(add(mult(g.rate),g.base)+' = '+total,mult(g.base)+' + '+g.rate+' = '+total,mult(g.rate)+' − '+g.base+' = '+total);
        // With equal coefficients, use a different incorrect expression.
        if(g.base===g.rate)equations[1]='('+g.base+' + '+g.rate+')·x = '+total;
        operation('איזו פעולה מבטלת את מחיר הפתיחה באגף השמאלי?','להחסיר '+g.base+' משני האגפים','להוסיף '+g.base+' לשני האגפים','לחלק את שני האגפים ב־'+g.base,mult(g.rate)+' = '+(total-g.base));
        verify=g.rate+' × '+target+' + '+g.base+' = '+total+' ₪';
      } else if(lv===1){
        target=g.dist;const head=g.otherBase,a=g.otherRate,b=g.rate;
        variable='x הוא הזמן בשניות. המשוואה צריכה לתאר את הרגע שבו שתי הרצות באותו מקום.';
        equations=opts(head+' + '+mult(a)+' = '+mult(b),head+' + '+mult(b)+' = '+mult(a),head+' + '+a+' = '+mult(b));
        operation('איזו פעולה תבטל את מרחק הריצה '+mult(a)+' באגף השמאלי?','להחסיר '+mult(a)+' משני האגפים','להוסיף '+mult(a)+' לשני האגפים','להחסיר '+head+' משני האגפים',head+' = ('+b+' − '+a+')·x');
        verify=head+' + '+a+' × '+target+' = '+b+' × '+target+' = '+b*target+' מ׳';
      } else {
        const dx=g.x2-g.x1,dy=g.y2-g.y1;target=g.rate;
        variable='x הוא המחיר לקילומטר. בין הקבלות נוספו '+dx+' ק״מ והמחיר עלה ב־'+dy+' ₪.';
        equations=opts(mult(dx)+' = '+dy,target+dx===dy?'x − '+dx+' = '+dy:'x + '+dx+' = '+dy,mult(g.x2)+' = '+dy);
        operation('איך מוצאות את התוספת לקילומטר יחיד?','לחלק את שני האגפים ב־'+dx,'להחסיר '+dx+' משני האגפים','להכפיל את שני האגפים ב־'+dx,'x = '+dy+' ÷ '+dx);
        verify=g.base+' + '+target+' × '+g.x2+' = '+g.y2+' ₪';
      }
      break;
    case 'balance': {
      const l=expr(g.leftBoxes,g.leftUnits),r=expr(g.rightBoxes,g.rightUnits);
      variable='x הוא המסה של קופסה. כל קופסה תורמת אותה מסה לכף שעליה היא מונחת.';
      equations=opts(l+' = '+r,expr(g.leftBoxes,-g.leftUnits)+' = '+r,l+' = '+expr(g.rightBoxes,g.rightUnits+1));
      const gap=g.leftBoxes-g.rightBoxes;
      if(g.rightBoxes){
        operation('איזו פעולה תשאיר קופסאות רק באגף השמאלי?','להחסיר '+mult(g.rightBoxes)+' משני האגפים','להחסיר '+mult(g.leftBoxes)+' רק מימין','להוסיף '+mult(g.rightBoxes)+' לשני האגפים',expr(gap,g.leftUnits)+' = '+g.rightUnits);
        reduced+='   ⇒   '+mult(gap)+' = '+g.rightUnits+' − '+g.leftUnits;
      } else {
        operation('איך מסירים את המשקולות החופשיות שבאגף השמאלי?','להחסיר '+g.leftUnits+' משני האגפים','להוסיף '+g.leftUnits+' לשני האגפים','להחסיר '+g.leftUnits+' רק משמאל',mult(g.leftBoxes)+' = '+g.rightUnits+' − '+g.leftUnits);
      }
      target=g.mass;verify=g.leftBoxes+' × '+target+' + '+g.leftUnits+' = '+(g.leftBoxes*target+g.leftUnits)+' = '+g.rightBoxes+' × '+target+' + '+g.rightUnits;
      break;
    }
    case 'graph': {
      const i=p.seed%2,a=g.end[i],axis=i?'Y':'X';
      target=a;
      if(lv===2){
        const v1=g.start[i],v2=g.far[i],sum=v1+v2;
        variable='x מסמן כאן את רכיב '+axis+' של נקודת האמצע. שתי התחנות ברכיב הזה הן '+v1+' ו־'+v2+'.';
        equations=opts('2·x = '+add(v1,v2),'x = '+add(v1,v2),'2·x = '+add(v1,-v2));
        if(sum===0)equations[1]='x − 1 = '+sum;
        if(v2===0)equations[2]='2·x = '+(sum+1);
        operation('איך מקבלים את הממוצע של שתי הכתובות?','לחלק את סכומן ב־2','להוסיף 2 לסכום','להכפיל את הסכום ב־2','x = ('+add(v1,v2)+') ÷ 2');
        verify=target+' × 2 = '+sum;
      }else {
        const step=lv===0?2+(p.seed%3):g.shift[i],finish=target+step;
        variable='x הוא רכיב '+axis+' של הכתובת שמצאת. אם מוסיפות לו עוד '+(step<0?'('+step+')':step)+', מגיעים ל־'+finish+'.';
        equations=opts(add('x',step)+' = '+finish,add('x',-step)+' = '+finish,add('x',step)+' = '+(finish+1));
        operation('איזו פעולה תחזיר אותנו לכתובת שלפני ההזזה?',(step<0?'להוסיף ':'להחסיר ')+Math.abs(step)+' משני האגפים',(step<0?'להחסיר ':'להוסיף ')+Math.abs(step)+' משני האגפים','להכפיל את האגף הימני ב־2','x = '+add(finish,-step));
        verify=add(target,step)+' = '+finish;
      }
      break;
    }
    case 'scale': {
      const small=lv===0?g.w:lv===1?2*(g.w+g.h):g.w*g.h;
      const big=small*(lv===2?g.k*g.k:g.k);
      const kind=['הרוחב','ההיקף','השטח'][lv],unit=lv===2?'יחידות ריבועיות':'יחידות אורך';
      variable='x הוא גורם הגדלה חיובי. '+kind+' בתכנית '+small+' ובדגם '+big+' '+unit+'.';
      equations=lv===2?opts(small+'·x² = '+big,mult(small)+' = '+big,small+' + x² = '+big):
        opts(mult(small)+' = '+big,(small+g.k===big?small+' − x':small+' + x')+' = '+big,small+'·x² = '+big);
      operation('איך מבודדים את '+(lv===2?'ריבוע הגורם':'גורם ההגדלה')+'?', 'לחלק את שני האגפים ב־'+small,'להחסיר '+small+' משני האגפים','לכפול את שני האגפים ב־'+small,lv===2?'x² = '+g.k*g.k:'x = '+big+' ÷ '+small);
      target=g.k;verify=small+' × '+target+(lv===2?' × '+target:'')+' = '+big;
      break;
    }
    case 'chance': {
      const den=lv===2?g.aN*g.bN:lv===1?g.total:g.n;
      const a=lv===2?g.a:1,stars=lv===2?g.b:p.solution.star;
      const good=a*stars,prob=fraction(good,den);
      variable='x הוא מספר הכוכבים '+(lv===2?'בשק ב׳':'בשק שלך')+'. הסיכוי המבוקש '+prob+'.';
      const left=(a===1?'x':'('+mult(a)+')')+' / '+den;
      equations=opts(left+' = '+prob,den+' / '+(a===1?'x':'('+mult(a)+')')+' = '+prob,add(mult(a),den)+' = '+prob);
      operation('איזו פעולה תבטל את המכנה '+den+'?', 'לכפול את שני האגפים ב־'+den,'לחלק את שני האגפים ב־'+den,'להוסיף '+den+' לשני האגפים',mult(a)+' = ('+prob+') × '+den);
      target=stars;verify='('+a+' × '+stars+') / '+den+' = '+prob;
      break;
    }
    case 'growth': {
      target=g.n;variable='x הוא מספר השלב, מספר שלם וחיובי.';
      if(lv===0){
        const total=g.start+(target-1)*g.step;
        equations=opts(g.start+' + '+g.step+'·(x − 1) = '+total,g.start+' + '+mult(g.step)+' = '+total,g.start+' + (x − 1) = '+total);
        operation('איך מסירים את אריחי שלב 1 מהחשבון?', 'להחסיר '+g.start+' משני האגפים','להוסיף '+g.start+' לשני האגפים','להחסיר '+g.step+' רק מימין',g.step+'·(x − 1) = '+(total-g.start));
        verify=g.start+' + '+g.step+' × ('+target+' − 1) = '+total;
      }else if(lv===1){
        const side=target+g.offset,added=2*side-1, len=g.offset?add('x',g.offset):'x';
        variable+=' אורך הצלע הנוכחית הוא '+len+'.';
        equations=opts('('+len+') + ('+len+' − 1) = '+added,'2·('+len+') = '+added,'('+len+')² = '+added);
        operation('איך מאחדים את האיברים בלי לספור את הפינה פעמיים?', 'לחבר x ועוד x ולחבר בנפרד את המספרים','להכפיל את שני האיברים שמכילים x','לבטל את שני ה־x כאילו היו בחיסור',add('2·x',2*g.offset-1)+' = '+added);
        verify=side+' + ('+side+' − 1) = '+added;
      }else{
        const total=target*(target+g.extra);
        equations=opts('x·(x + '+g.extra+') = '+total,'2·x + '+g.extra+' = '+total,'x² + '+g.extra+' = '+total);
        operation('איך פותחים את הסוגריים בלי לשנות את השטח?', 'להכפיל את x בשני האיברים שבסוגריים','להכפיל רק את x הראשון ולהשאיר את התוספת','לחבר את שתי הצלעות במקום לכפול אותן','x² + '+mult(g.extra)+' = '+total);
        verify=target+' × ('+target+' + '+g.extra+') = '+total;
      }
      break;
    }
  }
  return {variable,equations,goal,actions,reduced,target,verify};
}
export function orderedFiveChoices(choices,seed) {
  const offset=seed%3;
  return Array.from({length:3},(_,i)=>({text:choices[(i+offset)%3],correct:(i+offset)%3===0}));
}
