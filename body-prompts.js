import { bodyExtraLines } from './body-extra-lines.js';
import { oxygenLines } from './body-oxygen-lines.js';
import { tours } from './body-tours.js';
import { spokenChoices } from './spoken-choices.js';

export const names = {brain:'מוח',heart:'לב',muscle:'שריר',knee:'ברך',eye:'עין',ear:'אוזן',lungs:'ריאות',hand:'כף היד',
  skin:'עור',teeth:'שיניים',belly:'עיכול',nose:'אף'};
export const layerIdeas = {
  body:'העור שלנו גמיש. נסי לדמיין איך הוא נמתח כשאת מכופפת את המרפק. בחרי איבר כדי להתקרב.',
  organs:'שימי לב ללב בין הריאות. בכל פעימה הוא שולח דם לריאות ולשאר הגוף.',
  bones:'הצלעות יוצרות מעין כלוב שמגן על הלב והריאות. נסי לסובב אותו כדי לראות איך הוא מתחבר לגב.',
  nerves:'ראי את הפיצולים שיוצאים מחוט השדרה. דרך העצבים האלה עוברים אותות הלוך ושוב.',
  vessels:'עקבי אחרי כלי הדם מהלב אל היד. האדום והכחול עוזרים להבדיל בין מסלולים. גם הדם בוורידים אדום.',
};
export const bodyLines = {
  ...oxygenLines, ...bodyExtraLines,
  'area-body':'איזה מסע נתחיל? אפשר לסובב את הגוף ולבחור איבר, להציץ מתחת לעור, או לפתוח את כל הסיורים.',
  'body-start':'הכדורית האדומה מחכה למשלוח! במשחק תוכלי להוביל איתה חמצן בגוף. לסיור משלך, סובבי את הדגם ובחרי איבר.',
  'body-list':'כל סיור מתחיל בשאלה מהחיים. בחרי שאלה, והזיזי את המחוון כדי לגלות מה קורה בפנים.',
};
// Group the directory by a child's question. Saved progress uses only tour
// IDs, so changing a shelf never changes the learner's discoveries.
const sections=[
  ['skin','עור ושיער','itch dry flake cream sun sweat'],
  ['ear','אף ואוזן','runny stuffy sneeze wax pressure volume'],
  ['senses','החושים','pupil blink focus tears smell balance'],
  ['food','מהפה לבטן','sugar brush loose hunger digestion growl'],
  ['move','לב ונשימה','breath hiccup voice pulse blood effort'],
  ['limb','ידיים ורגליים','pins elbow joint touch cut wrinkle'],
  ['brain','מוח ותחושה','sleep memory reflex freeze chill goose'],
];
export const sectionsOfBody=sections.flatMap(([id,title,order])=>{
  const ids=order.split(' ');
  return Array.from({length:Math.ceil(ids.length/6)},(_,i)=>{
    const rows=ids.slice(i*6,i*6+6).map(key=>tours.find(t=>t.id===key));
    const cue='body-tour-shelf-'+id+(i?'-'+(i+1):'');
    bodyLines[cue]=title+'. '+spokenChoices(rows.map(t=>t.title),'בחרי סיור');
    return {title,rows,cue};
  });
});
bodyLines['body-tour-topics']=spokenChoices([...sectionsOfBody.map(s=>s.title),'סיור בהפתעה'],'על מה תרצי לשאול?');
for(const [layer,idea] of Object.entries(layerIdeas))bodyLines['body-tour-layer-'+layer]=idea;
// Assemble buttons and recordings from the same page of questions. Adding a
// tour doesn't change the voice IDs of any full pages that precede it.
export function tourPairs(anchor) {
  const options=tours.filter(t=>t.anchor===anchor);
  return Array.from({length:Math.ceil(options.length/2)},(_,i)=>({
    id:'body-tour-pin-'+anchor+(i?'-'+(i+1):''),
    choices:options.slice(i*2,i*2+2),
  }));
}
for(const [anchor,name] of Object.entries(names)){
  for(const {id,choices} of tourPairs(anchor)) {
    const questions=choices.map(t=>t.question);
    bodyLines[id]=name+'. מה מסקרן אותך? '+(questions.length===1?questions[0]:spokenChoices(questions,'בחרי שאלה לסיור'));
  }
}
for (const tour of tours) {
  const key = 'body-tour-' + tour.id + '-';
  tour.steps.forEach(({title,text},i)=>{
    bodyLines[key+i] = [i === 0 ? tour.question : title, text, i === 0 ? tour.action : '']
      .filter(Boolean).map(s=>/[?!.]$/.test(s) ? s : s+'.').join(' ');
  });
  bodyLines[key+'quiz'] = tour.quiz.ask+' '+ spokenChoices(tour.quiz.choices);
  bodyLines[key+'retry'] = 'ננסה שוב. '+tour.quiz.retry;
  bodyLines[key+'why'] = 'נכון! '+tour.quiz.why;
}
