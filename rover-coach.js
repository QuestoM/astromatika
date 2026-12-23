import { commands, execute } from './rover-model.js';

const laps = ['','חזרה אחת','שתי חזרות','שלוש חזרות'];

// Say what the run showed on this board and leave the repair to her. Every
// sentence points at something still visible: a marked command or a tile.
export function outcome(board, {result,frames}) {
  const tail=frames.at(-1), {goal}=board;
  if (result!=='ok') {
    const where='בפקודה '+(tail.i+1)+(board.repeat?' בחזרה '+tail.lap:'');
    const rock=tail.target && board.rocks.includes(tail.target.x+','+tail.target.y);
    const left=board.gems.length-tail.picked.length;
    const passed=frames.some(f=>f.x===goal.x && f.y===goal.y);
    if (result==='blocked') return rock
      ? where+' יש סלע מול המשולש. איך אפשר '+(board.moves.includes('J')?'לעבור':'לעקוף')+' אותו?'
      : where+' הרובוט הגיע לקצה הלוח. לאן המשולש צריך לפנות?';
    if (result==='landing') return 'אין מקום לנחיתה: '+
      (rock?'יש סלע במשבצת השנייה.':'המשבצת השנייה מחוץ ללוח.')+' מאיפה כדאי לקפוץ?';
    if (result==='missing') return left===1
      ? 'הגעת לתחנה. נשאר גביש כחול בדרך. איך תעברי גם דרכו?'
      : 'הגעת לתחנה. נשארו '+left+' גבישים כחולים. איך תעברי גם דרכם?';
    if (result==='skipped') return 'קפצת מעל גביש! נסי לעבור במשבצת שלו או לנחות עליה.';
    if (result==='ignore') return 'אין חץ מתחת לרובוט, ולכן הוא לא הסתובב. איפה יש חץ?';
    if (result==='stalled') return 'הגלישה נעצרה מיד, כי הדרך מול המשולש חסומה. לאן כדאי לפנות קודם?';
    if (passed) return 'הרובוט עבר בתחנה והמשיך הלאה. איזו פקודה לקחה אותו משם?';
    return (board.repeat?'אחרי '+laps[tail.lap]+' הרובוט עצר':'הרובוט עצר')+' מחוץ לתחנה. '+
      (board.repeat?'מה קורה לו בכל חזרה?':'בדקי את הכיוון ואת מספר הצעדים.');
  }
  const jumps=frames.filter(f=>f.cmd==='J').length;
  const distance=frames.filter(f=>f.cmd==='F' || f.distance).length+2*jumps;
  const travel=distance===1?'משבצת אחת':distance+' משבצות';
  if (tail.lap>1) return `${tail.i?'בכל חזרה '+(tail.i+1)+' פקודות':'בכל חזרה פקודה אחת'}, ${tail.lap} חזרות. יחד עברת ${travel} עד התחנה.`;
  if (frames.some(f=>f.cmd==='G')) return 'הרובוט גלש כל עוד הדרך הייתה פנויה ועבר בסך הכול '+travel+'.';
  if (frames.some(f=>f.cmd==='S')) return 'הרובוט קרא את החץ רק כשהגיע לפקודת ״כיוון״. המסלול הושלם!';
  if (jumps) return `כל קפיצה שווה שני צעדים. עברת בסך הכול ${travel}.`;
  if (board.broken) return 'תיקנת את התוכנית! עכשיו הרובוט עוצר בדיוק בתחנה.';
  if (board.gems.length) return 'עברת דרך כל הגבישים והבאת את האנרגיה לתחנה!';
  return board.level===1?'כל צעד קידם את הרובוט במשבצת אחת עד התחנה.':'הפנייה שינתה את הכיוון. הצעדים הובילו את הרובוט לתחנה.';
}

// How many of her commands can stay, in order, on the way to the worked route.
function shared(a, b) {
  let row=Array(b.length+1).fill(0);
  for (const x of a) row=row.reduce((next,_,j)=>{
    next.push(j ? x===b[j-1] ? row[j-1]+1 : Math.max(row[j],next[j-1]) : 0);
    return next;
  },[]);
  return row[b.length];
}

// One step toward a worked route, keeping as much of her program as possible:
// drop a command the route has no use for, then fill the first missing place.
// Returns the control to press, what to say, and where a new command belongs.
export function hint(board, code, times, inspected) {
  const ready=['run','התוכנית מוכנה. לחצי על הפעלה.'];
  if (code && execute(board,code,times).result==='ok') return ready;
  if (board.broken && code===board.broken && !inspected) return ['run','הפעילי ובדקי היכן הרובוט סוטה מהדרך.'];
  let at=0;
  while (at<code.length && code[at]===board.code[at]) at++;
  const kept=shared(code,board.code);
  for (let i=at; i<code.length; i++) {
    if (shared(code.slice(0,i)+code.slice(i+1),board.code)===kept)
      return ['slot'+i,'לחצי על פקודה '+(i+1)+' כדי למחוק אותה.'];
  }
  const cmd=board.code[at];
  if (cmd) return [cmd,'הוסיפי את הפקודה ״'+commands[cmd]+'״'+(at<code.length?' לפני פקודה '+(at+1):'')+'.',at];
  if (times!==board.times) return ['loop','לחצי על הלולאה עד שיופיע המספר '+board.times+'.'];
  return ready;
}
