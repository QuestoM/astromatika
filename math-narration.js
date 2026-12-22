// Question guides describe the instrument and the task. Only an explicit hint uses the hint script.
export const mathVoice = (() => {
  const introductions = [
    ['המספרים בסדרה נקראים משמאל לימין.', 'באנטנת האותות רשומות הקריאות לפי הסדר.'],
    ['על הצג כתובים כלל הפעולה והביטוי שצריך לפענח.', 'על לוח הפיקוד מופיעים המספרים והכפתורים של המשימה.'],
    ['בכל שורה בטבלה מופיעים קלט ופלט של המכונה.', 'בטבלת המשלוח מתואר הקשר בין המגשים לבין הדגימות.'],
    ['השורה התחתונה מציגה תחנות. החצים מציגים את המעברים ביניהן.', 'במפת רכב הירח מופיעים מספרי התחנות והחצים שביניהן.'],
  ];
  const changingPrompts = [
    [/^נכנסו \d+ מגשים\. כמה דגימות יֵצאו במשלוח\?$/, 'מספר המגשים שהגיעו כתוב במשימה. כמה דגימות יֵצאו במשלוח הזה?'],
    [/^המונה מראה \d+ דגימות\. כמה מגשים נכנסו למכונה\?$/, 'מספר הדגימות שהמונה מציג כתוב במשימה. כמה מגשים נכנסו למכונה?'],
    [/^המכונה כבר ארזה \d+ מגשים\. יגיעו עוד \d+\. כמה דגימות יתווספו למשלוח\?$/, 'המשלוח כבר נארז בחלקו ובדרך יש מגשים נוספים. כמה דגימות יתווספו למשלוח?'],
  ];
  function line(kind, text) {
    const hash = Array.from(text).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0, 0);
    return { id: 'math-flight-' + kind + '-' + hash.toString(36), text, speaker: 'kepler' };
  }
  function guide(q, field) {
    if (q.advanced) return line("task", q.prompt);
    const question = field && q.world === 2 ? changingPrompts.find(([match]) => match.test(q.prompt))?.[1] : '';
    return line('task', introductions[q.world][Number(Boolean(field))] + ' ' + (question || q.prompt));
  }
  return { guide, hint: q => line('hint', q.hint) };
})();
