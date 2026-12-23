// Each district is a walk with four stops. This is only the map, so that it can
// open at once. What Pip says at each stop is in vocabulary-phrases.js.
export const districts = [
  {id:'school', title:'יום בבית הספר', pins:[[79,72],[78,25],[23,70],[22,24]]},
  {id:'coast', title:'בדרך אל הים', pins:[[81,64],[74,24],[22,24],[22,70]]},
  {id:'hill', title:'מגלות את העיר', pins:[[77,69],[76,24],[21,64],[26,19]]},
  {id:'forest', title:'יום בטבע', pins:[[79,72],[77,24],[22,70],[23,24]]},
  {id:'town', title:'ברחוב הראשי', pins:[[79,72],[77,24],[22,70],[23,24]]},
  {id:'festival', title:'פסטיבל הכישרונות', pins:[[79,72],[77,24],[22,70],[23,24]]},
];

export const cityStops = [
  {id:'gate', title:'בשער', intro:'תלמידה חדשה מחפשת את הכיתה. איך מקבלים את פניה?', words:['hello','name','welcome']},
  {id:'class', title:'בכיתה', intro:'יש דף חלק וצריך לצייר כביש ישר. איך תבקשי סרגל מחברה?', words:['pencil','ruler','borrow']},
  {id:'lunch', title:'בהפסקה', intro:'הגיע הזמן לאכול בחצר. מה אפשר להציע למי שיושבת לידך?', words:['water','apple','share']},
  {id:'library', title:'בספרייה', intro:'פיפ מחפש ספר על לווייתנים. איפה הספרנית מציעה לחפש?', words:['quiet','book','shelf']},
  {id:'bus', title:'בתחנה', intro:'האוטובוס מגיע. פיפ צריך למצוא את הקו הנכון ולהציג כרטיס.', words:['bus','wait','ticket']},
  {id:'park', title:'בפארק', intro:'איך מגיעים לעץ התפוזים? עקבי אחרי ההוראות בדרך מעל הבריכה.', words:['bridge','left','right']},
  {id:'market', title:'בשוק', intro:'מצאת מטבע בכיס. איך מבררים כמה עולה אגס?', words:['price','coin','buy']},
  {id:'beach', title:'בחוף', intro:'מי מחק את השם של פיפ מהחול? ומה הוא מבקש כדי להתייבש?', words:['sand','wave','towel']},
  {id:'garden', title:'בגינה', intro:'הכיתה מנסה להנביט שעועית. איך תסבירי מה צריך לשים בעציץ?', words:['soil','seed','grow']},
  {id:'lab', title:'במעבדה', intro:'שני כדורים עומדים ליפול. מה נוכל לנחש, למדוד ולהשוות?', words:['predict','measure','compare']},
  {id:'theater', title:'בתיאטרון', intro:'ההופעה מתחילה בעוד רגע. מי עומדת על הבמה ומי יושב באולם?', words:['stage','curtain','audience']},
  {id:'stars', title:'במצפה', intro:'באיזה מכשיר אפשר לראות את הטבעות של שבתאי?', words:['moon','planet','telescope']},
  {id:'camp', title:'במחנה', intro:'איפה האוהל של פיפ? לפני שיוצאים לדרך צריך גם לארוז משהו טעים.', words:['tent','zipper','pack']},
  {id:'trail', title:'בשביל', intro:'השביל מתפצל. מה יוביל אותנו לנהר, המצפן או החיצים?', words:['path','compass','follow']},
  {id:'falls', title:'במפל', intro:'מה משמיע רעש כל כך חזק, ואיך נרטבו לפיפ הגרביים?', words:['waterfall','loud','wet']},
  {id:'campfire', title:'ליד המדורה', intro:'השמש שקעה. מה אפשר לראות ומה אפשר להרגיש ליד המדורה?', words:['dark','light','warm']},
  {id:'bakery', title:'במאפייה', intro:'מה עובר על הלחמניות מרגע שמודדים קמח ועד שהן יוצאות מהתנור?', words:['flour','dough','oven']},
  {id:'clothes', title:'בחנות', intro:'השרוולים לוחצים. איך מבקשים חולצה במידה שמתאימה לך?', words:['size','tight','fit']},
  {id:'post', title:'בדואר', intro:'כרטיס ברכה מחכה לצאת לדרך. מה צריך להוסיף למעטפה?', words:['envelope','address','stamp']},
  {id:'clinic', title:'במרפאה', intro:'הארנבת של פיפ לא קופצת היום. איך מתארים מה מציק לה?', words:['rabbit','paw','rest']},
  {id:'studio', title:'בסטודיו', intro:'יש לנו רק אדום וכחול. איך נצייר שמיים סגולים בשעת השקיעה?', words:['mix','purple','paint']},
  {id:'band', title:'עם הלהקה', intro:'הזמרות כבר על הבמה. איך אפשר להצטרף לקצב בלי כלי נגינה?', words:['drum','rhythm','practice']},
  {id:'court', title:'במגרש', intro:'הכדור בדרך אלייך. מה אומרת חברה שרוצה לקבל ממך מסירה?', words:['pass','catch','score']},
  {id:'robotics', title:'במרוץ', intro:'למה הרובוט של פיפ לא זז? גם אחרי התיקון הראשון מחכה עוד הפתעה.', words:['wheel','fix','battery']},
];

export const cityStop = id => cityStops.find(stop => stop.id === id);
export function cityScore(state, stop) {
  return stop.words.filter(word => state.words['word-' + word]?.cityProof).length;
}

export function districtStops(area) {
  return cityStops.slice(area * 4, area * 4 + 4);
}

// Opening the atlas resumes a visit. Finishing one instead follows the road
// ahead, even when the engine has restored a different parked activity.
export function nextCityStop(state, {after, area} = {}) {
  const stops = area == null ? cityStops : districtStops(area);
  if (!after) {
    const saved = cityStop(state.run?.visit);
    if (saved && stops.includes(saved)) return saved;
  }
  const start = stops.findIndex(stop => stop.id === (after || state.last?.visit)) + 1;
  const ordered = stops.slice(start).concat(stops.slice(0,start));
  return ordered.find(stop => cityScore(state,stop) < stop.words.length) || ordered[0];
}
