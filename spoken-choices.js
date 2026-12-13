// Supply these labels in reading order, after the same shuffle used by the
// buttons. Nothing about the index of the solution belongs in the narration.
const ordinal = ['ראשונה','שנייה','שלישית','רביעית','חמישית','שישית','שביעית','שמינית','תשיעית','עשירית'];
function sentence(value) {
  const s=String(value ?? '').trim().replace(/[:;,]$/u,'').trimEnd();
  return !s || /[.!?…][״"׳”»)]?$/u.test(s) ? s : s+'.';
}
export function spokenChoices(options, instruction='בחרי את התשובה המתאימה') {
  const parts = [sentence(instruction)];
  for (const [index, option] of options.entries()) {
    const label = ordinal[index] ? 'אפשרות '+ordinal[index] : 'אפשרות מספר '+(index+1);
    parts.push(label+'.', sentence(option));
  }
  return parts.filter(Boolean).join(' ');
}
