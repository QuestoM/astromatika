// The instrument's dial always names something in the story. Its two readings
// are physical quantities, before the written problem introduces an unknown.
const reading = (label, value, unit = '') => ({label, value, unit});
const meter = (min,max,initial,step = 1) => ({min,max,initial,step});

function bars(label, dial, target, unit, names, fixed, rate, style = 'meters') {
  const play = {race:'להזניק את הרצות',laps:'לרכוב סיבוב אחרי סיבוב',accounts:'להפעיל את הקופות'}[style];
  return {label, ...dial, target, play, scene(n) {
    const values = fixed.map((base,i) => base + rate[i]*n);
    return {kind:style, n, readings:values.map((v,i) => reading(names[i],v,unit)), fixed,
      limit:Math.max(...fixed.map((base,i) => base + rate[i]*dial.max))};
  }};
}

function balance(label, dial, target, unit, names, groups, loose, style='balance') {
  return {label, ...dial, target, scene(n) {
    const values = [0,1].map(i=>groups[i]*n+loose[i]);
    return {kind:style,groups,loose,n,readings:values.map((v,i)=>reading(names[i],v,unit))};
  }};
}

function numberline(label, dial, target, extent, pins, captions, readings, style='axis') {
  return {label,...dial,target,scene(n) {
    return {kind:style,extent,pins:pins(n),captions,readings:readings(n)};
  }};
}

function rectangle(label, dial, target, outline, dimensions, mode, unit, caption) {
  return {label,...dial,target,scene(n) {
    const [w,h]=dimensions(n), [a,b]=outline;
    const area=w*h, edge=2*(w+h);
    const values=mode==='fence' ? [reading('אורך הגדר',edge,unit),reading('רוחב הגינה',h,unit)] :
      mode==='border' ? [reading('היקף',edge,unit),reading('רוחב הפוסטר',w,unit)] :
      mode==='area' ? [reading('שטח הדגם',area,'משבצות'),reading('שטח המקור',a*b,'משבצות')] :
      mode==='ring' ? [reading('אריחים בשביל',area-a*b),reading('אריחים בחלקה',a*b)] :
      mode==='extension' ? [reading('מקומות שנוספו',area-a*b),reading('מקומות בסך הכול',area)] :
      mode==='poster' ? [reading('הפרש בשטח',area-a*b,'משבצות'),reading('רוחב הכרזה',w,'משבצות')] :
      [reading('רוחב השלט',w,unit),reading('רוחב הסקיצה',a,unit)];
    return {kind:'rectangle',w,h,a,b,mode,caption,readings:values};
  }};
}

function chance(label,dial,target,rows,cols,favourable,total,unit,shape) {
  return {label, ...dial,target,scene(n) {
    const percent=unit==='%' ? n : n*100/total;
    return {kind:'chance',rows,cols,favourable,shape,percent, total,
      readings:[reading('החלק המסומן',favourable+' / '+(rows*cols)),reading('ההצעה שלך',n,unit)]};
  }};
}

// Order is the stable story index inside each existing level.
const labs={
  linear:[
    bars('ספרים בסל',meter(0,9,1),5,'₪',['החשבון שלך','הקבלה של נעמה'],[6,26],[4,0],'books'),
    bars('סיבובים בפארק',meter(0,10,1),7,'דק׳',['ביומן הרכיבה','היעד'],[9,30],[3,0],'laps'),
    bars('שניות מהזינוק של תמר',meter(0,7,0),3,'מ׳',['תמר','נועה'],[0,6],[4,2],'race'),
    bars('סיבובים ביריד',meter(0,10,0),6,'₪',['קופה כחולה','קופה ירוקה'],[36,12],[2,6],'accounts'),
    bars('מחיר לתמונה נוספת',meter(1,7,1),3,'₪',['תוספת ל־4 תמונות','ההפרש בין הקבלות'],[0,12],[4,0],'prints'),
    bars('תוספת גובה בכל יום',meter(1,8,1),4,'ס״מ',['הגובה ביום 5 לפי ההצעה','הגובה שנמדד ביום 5'],[11,23],[3,0],'seedling'),
  ],
  balance:[
    balance('מדבקות בכל מעטפה',meter(1,10,2),6,'מדבקות',['שלוש מעטפות ועוד שתיים','הסך שספרת'],[3,0],[2,20]),
    balance('מסת המים בבקבוק',meter(0,250,50,10),150,'גרם',['בקבוק עם מים','המסה שנמדדה'],[1,0],[40,190]),
    balance('חרוזים בכל שקית',meter(1,12,2),7,'חרוזים',['שירה','גל'],[3,1],[2,16]),
    balance('גובה קובייה אחת',meter(1,9,2),5,'ס״מ',['המגדל הראשון','המגדל השני'],[4,2],[1,11],'towers'),
    balance('עפרונות בקופסה',meter(1,13,2),8,'עפרונות',['בשתי המגירות','על השולחן'],[2,1],[6,14]),
    balance('חרוזי עץ בצמיד',meter(1,14,2),9,'חרוזים',['נועה','ליה'],[3,2],[6,15]),
  ],
  graph:[
    numberline('צעדים מזרחה',meter(0,8,0),5,[0,12],n=>[3,3+n],['תחנה','ספרייה'],n=>[reading('נקודת מוצא',3),reading('הכתובת שאליה הגעת',3+n)]),
    numberline('קומות שירדת',meter(0,7,0),4,[-6,4],n=>[2,2-n],['יציאה','מעלית'],n=>[reading('קומת יציאה',2),reading('קומה עכשיו',2-n)],'lift'),
    numberline('ההזזה של הכדור',meter(-3,9,0),7,[-6,8],n=>[-3,-3+n],['תחילת מסירה','הכדור'],n=>[reading('מיקום הכדור',-3+n),reading('מיקום היעד',4)]),
    numberline('הזזה על ציר הצפון',meter(-8,3,0),-5,[-5,8],n=>[4,4+n],['יציאה','מיקום חדש'],n=>[reading('מיקום כעת',4+n),reading('מיקום היעד',-1)]),
    numberline('כתובת הספסל',meter(2,12,3),7,[0,14],n=>[2,n,12],['דנה','ספסל','אור'],n=>[reading('מדנה לספסל',n-2),reading('מהספסל לאור',12-n)]),
    numberline('כתובת הפנס השני',meter(-3,10,0),6,[-6,11],n=>[-4,(n-4)/2,n],['פנס','אמצע','פנס'],n=>[reading('כתובת האמצע',(n-4)/2),reading('האמצע המבוקש',1)]),
  ],
  scale:[
    rectangle('פי כמה להגדיל',meter(1,5,1),3,[4,2],n=>[4*n,2*n],'width','ס״מ','השלט'),
    bars('סנטימטרים על המפה',meter(0,8,1),6,'מ׳',['אורך במציאות','הדרך לחוג'],[0,1200],[200,0],'map'),
    rectangle('רוחב הפוסטר',meter(2,14,4),10,[0,0],n=>[n,8],'border','ס״מ','סרט סביב הפוסטר'),
    rectangle('פי כמה להגדיל את הגינה',meter(1,4,1),2,[9,4],n=>[9*n,4*n],'fence','מ׳','הגדר'),
    rectangle('פי כמה להגדיל את הצלע',meter(1,4,1),2,[3,3],n=>[3*n,3*n],'area','משבצות','שטח ההדפס'),
    rectangle('פי כמה להגדיל כל אורך',meter(1,4,1),3,[3,2],n=>[3*n,2*n],'area','משבצות','הרצפה'),
  ],
  chance:[
    chance('ההצעה שלך באחוזים',meter(0,100,0,5),25,1,4,1,100,'%','pens'),
    chance('ההצעה שלך באחוזים',meter(0,100,0,5),75,1,8,6,100,'%','wheel'),
    chance('כחולים מתוך 20 אסימונים',meter(0,20,2),8,1,5,2,20,'מתוך 20','tokens'),
    chance('מאוירים מתוך 32 פתקים',meter(0,32,3),8,3,4,3,32,'מתוך 32','paper'),
    chance('ההצעה שלך באחוזים',meter(0,100,0,5),25,2,2,1,100,'%','coins'),
    chance('ההצעה שלך באחוזים',meter(0,100,0,5),10,2,5,1,100,'%','pairs'),
  ],
  growth:[
    bars('יום ביריד',meter(1,7,1),5,'שולחנות',['שולחנות שעמדו ביום הראשון','נוספו מהיום הראשון'],[4,-3],[0,3],'tables'),
    bars('מספר הדגם',meter(1,9,1),6,'חוליות',['חוליות בדגם הראשון','נוספו מאז'],[7,-2],[0,2],'chain'),
    {label:'מדבקות בכל שורה של הריבוע',...meter(1,7,2), target:5,scene:n=>({kind:'square',n,readings:[reading('בריבוע',n*n),reading('עם מדבקת החתימה',n*n+1)]})},
    rectangle('רוחב השביל בכל צד',meter(0,3,0),1,[3,3],n=>[3+2*n,3+2*n],'ring','אריחים','החלקה והשביל'),
    rectangle('שורות ועמודות שנוספו',meter(0,3,0),1,[6,6],n=>[6+n,6+n],'extension','מקומות','מקומות ביציע'),
    rectangle('משבצות שנוספו לרוחב',meter(0,5,0),3,[8,8],n=>[8+n,8],'poster','משבצות','שטחי הכרזות'),
  ]
};

export function storyInstrument(story) {
  return labs[story.game]?.[story.level*2+story.index];
}

// These are authored models with a deliberately small arithmetic grammar.
// Show both results of a learner's substitution, including negative quantities.
export function substituteSides(equation, trial) {
  const sides = equation.split('=');
  function valueOf(expression) {
    const tokens=expression.match(/\d+|[x()+−×÷]/g);
    let i=0;
    function atom(){
      const t=tokens[i++];
      if(t==='−') return -atom();
      if(t==='x') return trial;
      if(t==='(') {
        const result=sum();
        if(tokens[i++]!==')') throw Error('Missing closing parenthesis');
        return result;
      }
      if(!/^\d+$/.test(t)) throw Error('Unknown symbol in authored formula');
      return Number(t);
    }
    function product() {
      let value=atom();
      while(tokens[i]==='×'||tokens[i]==='÷') {
        const op=tokens[i++], next=atom();
        value=op==='×' ? value*next : value/next;
      }
      return value;
    }
    function sum() {
      let value=product();
      while(tokens[i]==='+'||tokens[i]==='−'){
        const op=tokens[i++], next=product();
        value=op==='+' ? value+next : value-next;
      }
      return value;
    }
    const result=sum();
    if(i!==tokens.length || !Number.isFinite(result)) throw Error('Incomplete model');
    return result;
  }
  return sides.map(valueOf);
}
