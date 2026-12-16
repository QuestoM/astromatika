const activities = [
  {track:'times', title:'לוח הכפל בשליפה', prompt:'איזו מכפלה תשדרי לתחנה הבאה?', art:'practice', href:'#times'},
  {track:'physics', title:'מאזני הסיפון', prompt:'איך משקולת קלה יכולה לאזן משקולת כבדה?', art:'lab', href:'#physics/lever-balance'},
  {track:'five', title:'הדרך ל־5 יחידות', prompt:'איך הופכים סיפור מהחיים למשוואה?', art:'puzzles', href:'#five/linear/transfer/1'},
];

export function learningDesk(resume) {
  const links = activities.map(a => {
    const savedHref = resume(a.track);
    const href = savedHref || a.href;
    const otherExperiment = a.track === 'physics' && savedHref && !savedHref.startsWith(a.href);
    const title = otherExperiment ? 'הניסוי שלי בפיזיקה' : a.title;
    const art = otherExperiment ? 'passport/physics-resume.webp' : 'desk-' + a.art + '.webp';
    return '<a class="desk-activity" data-track="' + a.track + '" href="' + href + '"' +
      (savedHref ? ' data-saved' : '') + '><img src="./assets/' + art + '" width="112" height="112" alt="">' +
      '<span class="desk-activity-copy"><strong>' + title + '</strong><small>' +
      (savedHref ? 'להמשיך מהמקום שעצרת בו' : a.prompt) +
      '</small></span><i aria-hidden="true">←</i></a>';
  });
  return '<nav class="learning-desk" aria-label="שולחן המשחק"><header><h2>שולחן המשחק</h2>' +
    '<a href="#games">כל המשחקים ←</a></header>' + links.join('') + '</nav>';
}

export const playModes = [
  {id:'puzzle', title:'לפצח חידה'},
  {id:'explore', title:'לחקור ולנסות'},
  {id:'practice', title:'להתאמן'},
];

export function playMode(track) {
  if (['physics','astronomy','class-measure','knowledge','body'].includes(track)) return 'explore';
  if (['times','morse','typing','english-vocabulary','english-words','english-radio','class-clock'].includes(track)) return 'practice';
  return 'puzzle';
}

export function browseHref(area = '', mode = '') {
  return '#games' + (mode ? '/' + (area || 'all') + '/' + mode : area ? '/' + area : '');
}
