import { spokenChoices } from './spoken-choices.js';
import { readEquation } from './math-speech.js';
import { fraction, mapMove, tileCount, unknownOf } from './five-model.js';
import { balanceAlgebraView } from './five-balance.js';
import { substituteSides } from './five-story-models.js';

const mult=(k,x='x')=>k===1?x:k+x;
const add=(a,b)=>b<0?a+' − '+Math.abs(b):a+' + '+b;
const expr=(boxes,units)=>boxes?(units?add(mult(boxes),units):mult(boxes)):String(units);
const opts=(correct,wrong1,wrong2)=>[correct,wrong1,wrong2];
// Each step asks for a specific helpful operation, since many other operations
// might also preserve equality without isolating the unknown.
export function fiveAlgebra(p) {
  const g=p.g, lv=p.level, target=unknownOf(p);
  let variable,equations,goal,actions,reduced,verify;
  const operation=(instruction,a,b,c,after)=>{ goal=instruction;actions=opts(a,b,c);reduced=after; };
  switch(p.id){
    case 'linear':
      if(lv===0){
        const total=g.base+g.rate*target;
        variable='x הוא המרחק בק״מ. משלמות '+g.base+' ₪ בפתיחה ועוד '+g.rate+' ₪ לק״מ. החשבון הגיע ל־'+total+' ₪.';
        equations=opts(add(mult(g.rate),g.base)+' = '+total,mult(g.base)+' + '+g.rate+' = '+total,mult(g.rate)+' − '+g.base+' = '+total);
        // With equal coefficients, use a different incorrect expression.
        if(g.base===g.rate)equations[1]='('+g.base+' + '+g.rate+')·x = '+total;
        operation('איזו פעולה מבטלת את מחיר הפתיחה באגף השמאלי?','להחסיר '+g.base+' משני האגפים','להוסיף '+g.base+' לשני האגפים','לחלק את שני האגפים ב־'+g.base,mult(g.rate)+' = '+(total-g.base));
        verify=g.rate+' × '+target+' + '+g.base+' = '+total+' ₪';
      } else if(lv===1){
        const head=g.otherBase,a=g.otherRate,b=g.rate;
        variable='x הוא הזמן בשניות עד המפגש. הסגולה מתחילה במטר '+head+' ורצה '+a+' מ׳ בשנייה. הכתומה מתחילה באפס ורצה '+b+' מ׳ בשנייה.';
        equations=opts(head+' + '+mult(a)+' = '+mult(b),head+' + '+mult(b)+' = '+mult(a),head+' + '+a+' = '+mult(b));
        operation('איזו פעולה תבטל את מרחק הריצה '+mult(a)+' באגף השמאלי?','להחסיר '+mult(a)+' משני האגפים','להוסיף '+mult(a)+' לשני האגפים','להחסיר '+head+' משני האגפים',head+' = ('+b+' − '+a+')·x');
        verify=head+' + '+a+' × '+target+' = '+b+' × '+target+' = '+b*target+' מ׳';
      } else {
        const dx=g.x2-g.x1,dy=g.y2-g.y1;
        variable='x הוא המחיר לקילומטר. בין הקבלות נוספו '+dx+' ק״מ והמחיר עלה ב־'+dy+' ₪.';
        equations=opts(mult(dx)+' = '+dy,target+dx===dy?'x − '+dx+' = '+dy:'x + '+dx+' = '+dy,mult(g.x2)+' = '+dy);
        operation('איך מוצאות את התוספת לקילומטר יחיד?','לחלק את שני האגפים ב־'+dx,'להחסיר '+dx+' משני האגפים','להכפיל את שני האגפים ב־'+dx,'x = '+dy+' ÷ '+dx);
        verify=g.base+' + '+target+' × '+g.x2+' = '+g.y2+' ₪';
      }
      break;
    case 'balance': {
      const l=expr(g.leftBoxes,g.leftUnits),r=expr(g.rightBoxes,g.rightUnits);
      variable='x הוא מסת קופסה. '+(lv===2?'בכפות המקוריות, ':'')+balanceAlgebraView(p,'equation').reading+'.';
      equations=opts(l+' = '+r,expr(g.leftBoxes,-g.leftUnits)+' = '+r,l+' = '+expr(g.rightBoxes,g.rightUnits+1));
      const gap=g.leftBoxes-g.rightBoxes;
      if(g.rightBoxes){
        operation('איזו פעולה תשאיר קופסאות רק באגף השמאלי?','להחסיר '+mult(g.rightBoxes)+' משני האגפים','להחסיר '+mult(g.leftBoxes)+' רק מימין','להוסיף '+mult(g.rightBoxes)+' לשני האגפים',expr(gap,g.leftUnits)+' = '+g.rightUnits);
        reduced+='   ⇒   '+mult(gap)+' = '+(g.rightUnits-g.leftUnits);
      } else {
        operation('איך מסירים את המשקולות משמאל ושומרים על האיזון?','להחסיר '+g.leftUnits+' משני האגפים','להוסיף '+g.leftUnits+' לשני האגפים','להחסיר '+g.leftUnits+' רק משמאל',mult(g.leftBoxes)+' = '+(g.rightUnits-g.leftUnits));
      }
      verify=balanceAlgebraView(p,'proof').equation;
      break;
    }
    case 'graph': {
      const i=p.seed%2;
      if(lv===2){
        const v1=g.start[i],v2=g.far[i],sum=v1+v2;
        variable='x הוא המספר ה'+(i?'שני':'ראשון')+' בכתובת האמצע, '+(i?'הגובה':'המקום לרוחב')+'. בתחנה א׳ הוא '+v1+', ובתחנה ב׳ הוא '+v2+'.';
        equations=opts('2·x = '+add(v1,v2),'x = '+add(v1,v2),'2·x = '+add(v1,-v2));
        if(sum===0)equations[1]='x − 1 = '+sum;
        if(v2===0)equations[2]='2·x = '+(sum+1);
        operation('איך מקבלים את הממוצע של שתי הכתובות?','לחלק את סכומן ב־2','להוסיף 2 לסכום','להכפיל את הסכום ב־2','x = ('+add(v1,v2)+') ÷ 2');
        verify=target+' × 2 = '+sum;
      }else {
        const {step}=mapMove(p),finish=target+step,far=Math.abs(step),squares=far===1?'משבצת אחת':far+' משבצות';
        const way=i?(step<0?'למטה':'למעלה'):(step<0?'שמאלה':'ימינה');
        variable='x הוא המספר ה'+(i?'שני':'ראשון')+' בכתובת שמצאת, '+(i?'הגובה':'המקום לרוחב')+'. אם '+
          (lv===0?'נזוז עוד ':'נחזור ')+squares+' '+way+', נגיע ל־'+finish+(lv===0?'.':', כמו בתחנה א׳.');
        equations=opts(add('x',step)+' = '+finish,add('x',-step)+' = '+finish,add('x',step)+' = '+(finish+1));
        operation('איזו פעולה תחזיר אותנו לכתובת שלפני ההזזה?',(step<0?'להוסיף '+Math.abs(step)+' לשני האגפים':'להחסיר '+Math.abs(step)+' משני האגפים'),(step<0?'להחסיר '+Math.abs(step)+' משני האגפים':'להוסיף '+Math.abs(step)+' לשני האגפים'),'להכפיל את האגף הימני ב־2','x = '+add(finish,-step));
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
      verify=small+' × '+target+(lv===2?' × '+target:'')+' = '+big;
      break;
    }
    case 'chance': {
      const den=lv===2?g.aN*g.bN:lv===1?g.total:g.n;
      const a=lv===2?g.a:1,stars=lv===2?g.b:p.solution.star;
      const good=a*stars,prob=fraction(good,den);
      variable=lv===2?'בשק א׳ '+a+' מתוך '+g.aN+' אסימונים הם כוכבים. בשק ב׳ '+g.bN+' אסימונים, מהם x כוכבים. הסיכוי לשני כוכבים הוא '+prob+'.':
        'בשק '+den+' אסימונים, מהם x כוכבים. הסיכוי לשלוף כוכב הוא '+prob+'.';
      const left=(a===1?'x':'('+mult(a)+')')+' / '+den;
      equations=opts(left+' = '+prob,den+' / '+(a===1?'x':'('+mult(a)+')')+' = '+prob,add(mult(a),den)+' = '+prob);
      operation('איזו פעולה תבטל את המכנה '+den+'?', 'לכפול את שני האגפים ב־'+den,'לחלק את שני האגפים ב־'+den,'להוסיף '+den+' לשני האגפים',mult(a)+' = ('+prob+') × '+den);
      verify=(a===1?stars:'('+a+' × '+stars+')')+' / '+den+' = '+prob;
      break;
    }
    case 'growth': {
      variable='x הוא מספר השלב, מספר שלם וחיובי.';
      if(lv===0){
        const total=g.start+(target-1)*g.step;
        variable+=' בשלב 1 '+(g.start===1?'היה ':'היו ')+tileCount(g.start)+'. בכל מעבר נוספו '+g.step+', עד שהתקבלו '+total+' אריחים.';
        equations=opts(g.start+' + '+g.step+'·(x − 1) = '+total,g.start+' + '+mult(g.step)+' = '+total,g.start+' + (x − 1) = '+total);
        operation('איך מסירים את אריחי שלב 1 מהחשבון?', 'להחסיר '+g.start+' משני האגפים','להוסיף '+g.start+' לשני האגפים','להחסיר '+g.step+' רק מימין',g.step+'·(x − 1) = '+(total-g.start));
        verify=g.start+' + '+g.step+' × ('+target+' − 1) = '+total;
      }else if(lv===1){
        const side=target+g.offset,added=2*side-1, len=g.offset?add('x',g.offset):'x', whole=g.offset?'('+len+')':'x';
        variable+=' אורך הצלע כעת '+len+'. במעבר לשלב הזה נוספו '+added+' אריחים.';
        equations=opts(whole+' + ('+len+' − 1) = '+added,'2·'+whole+' = '+added,whole+'² = '+added);
        operation('איך מאחדים את האיברים בלי לספור את הפינה פעמיים?', 'לחבר x ועוד x ולחבר בנפרד את המספרים','להכפיל את שני האיברים שמכילים x','לבטל את שני ה־x כאילו היו בחיסור',add('2·x',2*g.offset-1)+' = '+added);
        verify=side+' + ('+side+' − 1) = '+added;
      }else{
        const total=target*(target+g.extra);
        variable+=' יש x שורות. בכל שורה יש '+tileCount(g.extra)+' יותר ממספר השורות, ובסך הכול '+total+' אריחים.';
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

// The buttons, grading and device voice share exactly the same seeded order.
// Only read the accepted equation after the student has chosen it.
export function fiveChoiceTask(algebra,phase,seed) {
  const equation=phase==='equation';
  const instruction=equation?'איזו משוואה מתארת את הדגם?':algebra.goal;
  const ordered=orderedFiveChoices(equation?algebra.equations:algebra.actions,(seed+(equation?0:13))>>>0)
    .map(choice=>({...choice,spoken:readEquation(choice.text)}));
  const context=equation?'הדגם נכון. '+readEquation(algebra.variable.replaceAll(' · ','. ')):
    'המשוואה נכונה. '+readEquation(algebra.equations[0])+'.';
  const task=equation?'בחרי את המשוואה המתאימה לדגם':readEquation(instruction)+' בחרי פעולה אחת';
  return {instruction,ordered,text:context+' '+spokenChoices(ordered.map(choice=>choice.spoken),task)};
}

// Both the diagram and its worksheet use the first, authored equation. Expand
// the worksheet's compact notation for the story lab's arithmetic evaluator.
export function fiveSubstitution(equation, value) {
  const expanded=equation.replace(/(\d)(?=x)/g,'$1 × ').replaceAll('x²','(x × x)')
    .replaceAll('·','×').replaceAll('/','÷').replaceAll('-','−');
  return substituteSides(expanded,value);
}
