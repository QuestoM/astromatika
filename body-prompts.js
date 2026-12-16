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
  'area-body':'איזה מסע נתחיל? אפשר לסובב את הגוף ולבחור איבר, להציץ מתחת לעור, או לפתוח את כל הסיורים.',
  'body-start':'בחרי איבר על הגוף. בלחיצה על השכבות תראי מה מסתתר מתחת לעור. אפשר גם לבחור סיור לפי שאלה שמסקרנת אותך.',
  'body-list':'כל סיור מתחיל בשאלה מהחיים. בחרי שאלה, והזיזי את המחוון כדי לגלות מה קורה בפנים.',
};
for(const [layer,idea] of Object.entries(layerIdeas))bodyLines['body-tour-layer-'+layer]=idea;
for(const [anchor,name] of Object.entries(names)){
  const questions=tours.filter(t=>t.anchor===anchor).map(t=>t.question);
  bodyLines['body-tour-pin-'+anchor]=name+'. מה מסקרן אותך? '+spokenChoices(questions,'בחרי שאלה לסיור');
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
