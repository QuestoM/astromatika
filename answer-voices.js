// Small spoken acknowledgments can precede any recorded explanation.
// Never announce a solution while an attempt is still open.
const reactions = {
  right:'נכון! הנה הסיבה.',
  miss:'הפעם זה לא התאים. בואי נבדוק למה.',
  again:'עוד לא. נסי שוב.',
  second:'נכון! מצאת את ההתחלה. מה קרה מיד אחר כך?',
  third:'נכון! נשאר רק האירוע האחרון.',
  later:'עוד לא. זה קורה בהמשך. מה צריך לקרות קודם?',
  ordered:'נכון! כל שלושת האירועים במקום.',
};
export const replyVoices = ['kepler','luma','lyra','roni','pip','nitza'].flatMap(speaker =>
  Object.entries(reactions).map(([key,text]) => ({id:'reply-'+speaker+'-'+key,speaker,text})));

export function replyBefore(speaker,key,after) {
  const cue=replyVoices.find(line=>line.id==='reply-'+speaker+'-'+key);
  return after ? {...cue,text:cue.text+' '+after.text,afterId:after.id} : cue;
}
