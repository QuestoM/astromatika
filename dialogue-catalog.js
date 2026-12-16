// Shared lightweight manifest for the language map, reader and account merge.
// Adding a story also requires running node scripts/dialogue-limits.mjs.
export const labels = {en:'אנגלית',it:'איטלקית'};
export const library = [
  {id:'frame',   he:'מחוץ למסגרת',    cover:3, pages:18, mode:'only'},
  {id:'runway',  he:'רק סיבוב קטן',    cover:3, pages:18, mode:'only'},
  {id:'midnight',he:'לאן נעלם הירח?',  cover:2, pages:18, mode:'only'},
  {id:'scoop',   he:'הגביע שברח',      cover:8, pages:18, mode:'only'},
  {id:'radio',   he:'חמש דקות קדימה',  cover:4, pages:48, mode:'mixed'},
  {id:'balloon', he:'אמא בפסים',       cover:6, pages:48, mode:'mixed'},
];
export const editions = mode => library.filter(book=>book.mode===mode);
export const image = (id,n) => './assets/dialogue/'+id+'/'+String(n).padStart(2,'0')+'.webp';

// Record the experience. The current count, selected book and page number
// belong in the live interface and never in a reusable recording.
export function shelfCue(lang,mode) {
  const language = labels[lang];
  const text = mode==='mixed'
    ? 'הסיפור בעברית, אבל מה הדמות אומרת ב'+language+'? געי במילים הצבעוניות וגלי.'
    : 'איך נשמעת הדמות שלך ב'+language+'? הקשיבי לשיחה ונסי לדבר במקומה.';
  return {id:'map-pin-english-'+lang+'-'+mode,speaker:'pip',text};
}
