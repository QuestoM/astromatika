// A tiny practice balance. The actual exercise never has mass 1.
export const firstScale = {id:'balance', level:0, g:{leftBoxes:1,rightBoxes:0,leftUnits:1,rightUnits:2,mass:1}};
export const scaleLessons = [
  ['start','שתי הכפות באותו גובה','הקופסה והמשקולת יחד שוקלות כמו שתי יחידות. מה יקרה אם נוריד יחידה רק משמאל?','להוריד אחת משמאל'],
  ['left','הכף השמאלית עלתה','עכשיו היא קלה יותר. כמה יחידות נוריד מימין כדי להחזיר את האיזון?','להוריד אחת מימין'],
  ['both','המאזניים שוב מאוזנים','הורדנו יחידה מכל צד. נשארה קופסה מול יחידה אחת. כמה שוקלת הקופסה?','לגלות את המספר'],
  ['symbol','לקופסה יש שם קצר','אִיקְס הוא המספר שמסתתר בקופסה. הסימן שווה אומר שלשני הצדדים אותו ערך. כאן איקס שווה אחת.','']
];
export const scaleResponses = {
  left:'הורדת משקל רק משמאל. הכף השמאלית עלתה כי היא קלה יותר. מה אפשר לשנות כדי שהמוט יישאר ישר?',
  add:'המוט נשאר ישר כי הוספת משקל שווה לשתי הכפות. אבל עכשיו יש עוד יותר משקולות ליד הקופסה. נסי פעולה אחרת.',
  empty:'אם נוריד את כל המשקל מימין, הקופסה תישאר מול כף ריקה. כמה הורדנו משמאל?',
  count:'מימין נשארה רק משקולת אחת. איזה מספר כתוב עליה?'
};
export const firstStepVoices = [
  ...scaleLessons.map(([key,,text])=>({id:'five-small-'+key,speaker:'kepler',text})),
  ...Object.entries(scaleResponses).map(([key,text])=>({id:'five-try-'+key,speaker:'kepler',text}))
];
