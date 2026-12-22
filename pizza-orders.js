// A fraction describes part of the entire pizza. A plain slice is a valid
// part of a recipe, including when the other toppings cover less than one.
export const flavours = ['גבינה','זיתים','עגבניות','פטריות'];
export const pizzaAisles = ['ההזמנות הראשונות','שברים בתחפושת','מי חולקות?','משמרת הלילה'];
export const recipes = [
  // Four distinct denominator / numerator combinations per stage. Different
  // toppings or arrangement alone never count as different proofs.
  // [slices, portions for first topping, portions for second topping]
  ['חצי בשבילי','חצי',[[2,1],[4,2],[6,3],[8,4]]],
  ['רבע לשולחן','רבע',[[4,1],[8,2],[4,3],[8,6]]],
  ['שלוש אחיות','שליש',[[3,1],[6,2],[9,3],[6,4],[3,2],[9,6]]],
  ['קרנבל השברים','חלק',[[5,2],[5,3],[10,4],[10,6],[10,8]]],
  ['משהו חסר','שארית',[[4,3],[6,4],[8,2],[9,3],[5,2]]],
  ['מחליפות שולחן','שווה',[[8,4],[6,3],[10,5],[8,2],[9,6],[6,2],[10,6]]],
  ['חצי חצי','זוג',[[4,2,2],[6,3,3],[8,4,4],[10,5,5]]],
  ['שתי הזמנות','זוג',[[3,1,2],[6,4,2],[4,3,1],[8,2,6],[5,3,2],[10,2,8]]],
  ['שמרי לי מקום','שאר',[[6,3,1],[8,2,4],[8,4,1],[9,3,2],[10,2,5]]],
  ['פי שניים','כפול',[[6,2,4],[8,2,4],[10,3,6],[9,3,6],[5,1,2]]],
  ['האורחת השלישית','שלוש',[[4,2,1],[6,2,3],[8,2,2],[10,3,2],[9,3,3]]],
  ['סעודת ירח','סיום',[[6,1,2],[8,1,2],[9,2,4],[10,2,4],[8,2,4],[10,3,6]]],
];
export const pizzaFirst=13;
export const pizzaEnd=pizzaFirst+recipes.length-1;
const gcd=(a,b)=>b?gcd(b,a%b):a;
function ratio(count,n) {
  const d=gcd(count,n), a=count/d,b=n/d;
  return {a,b,label:({'1/2':'חצי','1/3':'שליש','1/4':'רבע','2/3':'שני שלישים','3/4':'שלושה רבעים','1/5':'חמישית'})[a+'/'+b]||''};
}
export function pizzaOrder(stage,seed){
  const [title,kind,versions]=recipes[stage-pizzaFirst];
  const proof=seed%versions.length;
  const [slices,x,y=0]=versions[proof];
  const offset=(stage+seed)%3, picks=[0,1,2].map(i=>1+(i+offset)%3);
  const values=[x,y,['שלוש','סיום'].includes(kind)?slices-x-y:0];
  const toppings=picks.slice(0,values.filter(Boolean).length).map((food,i)=>{
    const count=values[i],reverse=kind==='שארית', double=i===1 && (kind==='כפול'||kind==='סיום');
    const part=ratio(reverse?slices-count:count,slices);
    return {food,count,part,special:double?'double':i===2?'rest':reverse?'without':''};
  });
  return {title,kind,slices,toppings,proof};
}
export const recipeLine=({food,part,special},first)=>{
  const amount=part.label || part.a+' מתוך '+part.b+' חלקים שווים';
  if(special==='rest')return 'כל השאר עם '+flavours[food];
  if(special==='double')return 'פי שניים '+flavours[food]+' לעומת '+flavours[first];
  if(special==='without')return amount+' בלי '+flavours[food];
  return amount+' עם '+flavours[food];
};
export const counts=(draft,food)=>draft.filter(id=>id===food).length;
export function pizzaCheck(o,draft) {
  const entries=o.toppings.map(t=>({...t,now:counts(draft,t.food)}));
  const gap=entries.find(t=>t.now!==t.count);
  const ok=draft.length===o.slices && draft.every(food=>food===0||entries.some(t=>t.food===food)) && !gap;
  return {ok,gap,entries};
}
export function pizzaHelp(o,entry){
  const {food,part:{a,b},special,count}=entry;
  const who=flavours[food], group=o.slices/b;
  if(special==='double')return 'פי שניים זה פעמיים אותו מספר. '+(count===2?'פרוסה אחת ועוד פרוסה אחת':(count/2)+' ועוד '+(count/2)+' פרוסות')+' עם '+who+'.';
  if(special==='without')return 'משאירים '+(o.slices-count===1?'פרוסה אחת':(o.slices-count)+' פרוסות')+' בלי תוספת. על שאר הפרוסות שמים '+who+'.';
  if(special==='rest')return 'הוסיפי '+who+' לכל פרוסה שנשארה בלי תוספת.';
  if(group===1)return 'יש '+o.slices+' חלקים שווים. שימי '+who+' על '+(a===1?'פרוסה אחת.':a+' מהם.');
  return 'בכל קבוצה '+group+' פרוסות. '+(a===1?'קבוצה אחת עם ':'צריך '+a+' קבוצות עם ')+who+'.';
}
const sliced=n=>n===1?'פרוסה אחת':n+' פרוסות';
const outOf=(n,all)=>n===1?'פרוסה אחת מתוך '+all:n+' מתוך '+all+' פרוסות';
// Name what is on the pizza now, then one thing to count. The number of
// slices the order needs stays hers to find, unless she asks for a hint.
export function pizzaFeedback(o,t) {
  const f=flavours[t.food], first=o.toppings[0], base=flavours[first.food];
  if(t.special==='double')return 'יש '+sliced(first.count)+' עם '+base+(t.now?' ו'+(t.now===1?'אחת':'־'+t.now):', ועדיין אין')+' עם '+f+'. לכל פרוסה עם '+base+' צריך שתיים עם '+f+'.';
  if(t.special==='without'){
    const plain=o.slices-t.now;
    return (plain?'בלי '+f+(plain===1?' נשארה ':' נשארו ')+outOf(plain,o.slices)+'. '+(t.now<t.count?'זה יותר מדי. ':'זה לא מספיק. '):'לא נשארה אף פרוסה בלי '+f+'. ')+'ההזמנה אומרת איזה חלק להשאיר ריק.';
  }
  if(t.special==='rest')return t.count-t.now===1?'נשארה פרוסה אחת בלי תוספת. גם היא צריכה '+f+'.':'נשארו פרוסות בלי תוספת. גם הן צריכות '+f+'.';
  return (t.now?f+' על '+outOf(t.now,o.slices)+'. '+(t.now<t.count?'חסר עוד. ':'זה יותר מדי. '):'אין עדיין '+f+' על הפיצה. ')+
    (t.part.b===o.slices?'המספר התחתון בשבר הוא מספר הפרוסות, והעליון אומר כמה מהן צריך.':'חלקי את '+o.slices+' הפרוסות ל־'+t.part.b+' קבוצות שוות.');
}
// A coach points to one editable slice. Preserve every correct topping and
// don't remove a different topping until there are no empty slices.
export function pizzaCoach(o,draft){
  const {entries}=pizzaCheck(o,draft);
  const over=entries.find(t=>t.now>t.count);
  if(over)return {index:draft.indexOf(over.food),entry:over,remove:true};
  const under=entries.find(t=>t.now<t.count);
  if(under)return {index:draft.indexOf(0),entry:under,remove:false};
  return null;
}
export const pizzaLines = {
  map:'ברוכות הבאות לפיצריית הירח! מה עושים כשהלקוחה רוצה חצי פיצה, אבל כבר חתכנו לשמונה פרוסות? בחרי הזמנה וננסה.',
  demo:'הנה הזמנה מוכנה. תראי על כמה פרוסות יש תוספת. בהזמנה הבאה את תכיני את הפיצה.',
  guide:'געי בפרוסה המסומנת כדי להוסיף תוספת. נגיעה נוספת תוריד אותה.',
  part:'הגיעה הזמנה! שימי את התוספת רק על החלק המבוקש. כשהפיצה מוכנה, שלחי אותה ללקוחה.',
  left:'הפעם כתוב איזה חלק להשאיר בלי תוספת. שימי את התוספת על כל השאר.',
  both:'יש לנו שתי תוספות. בחרי תוספת ואז געי בפרוסות שלה. אחר כך עברי לתוספת הבאה.',
  three:'שלוש חברות חולקות פיצה אחת. בחרי תוספת ואז את הפרוסות שלה. כל פרוסה מקבלת תוספת אחת.',
  twice:'פי שניים! על כל פרוסה מהסוג הראשון צריך להכין שתיים מהסוג השני.',
  check:'זה נראה מוכן. בואי נשלח את הפיצה.',
  more:'חסרות פרוסות עם התוספת הזאת. שימי לב לכמה חלקים חתכנו את הפיצה.',
  less:'יש יותר מדי פרוסות עם התוספת הזאת. געי באחת מהן כדי להסיר אותה.',
  hint:'נסי את הפרוסה המסומנת. בהזמנה הבאה תוכלי לנסות לבד.',
  practice:'הפיצה הגיעה לשולחן! עכשיו מחכה לך הזמנה חדשה.',
  first:'ההזמנה יצאה בדיוק כמו שביקשו. עוד הזמנה אחת בלי עזרה ויש לך כוכב.',
  star:'יש לנו כוכב חדש בפיצרייה! כבר מחכים לנו בשולחן הבא.',
  replay:'עוד פיצה יצאה מהתנור! ננסה הזמנה אחרת?',
  finish:'כל השולחנות קיבלו את ההזמנה שלהם. נשארה גם פרוסה בשבילי?',
};
export const pizzaVoiceLines=Object.entries(pizzaLines).map(([name,text])=>({id:'pizza-'+name,speaker:'luma',text}));
