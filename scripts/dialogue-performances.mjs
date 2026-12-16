// Print only the original scripts for production. No learner-generated content.
import { recordingPlan } from './voice-profiles.mjs';
import { labels, library, shelfCue } from '../dialogue-catalog.js';
import { pathToFileURL } from 'node:url';

const actors = {radio:['roni','kepler'],balloon:['pip','lyra']};
const guide = {
  bridge:'בקומיקס המעורב, רוב השיחה בעברית. חפשי את המילים הצבעוניות. קודם הקשיבי, ואז נסי להבין לפי הציור. נגיעה במילה תגלה מה היא אומרת.',
  explore:'לכל ציור יש סוד. נגיעה בניצוץ תעיר אותו. את יכולה גם לגעת בכל מקום בציור כדי לחפש. ואם את באמצע המתח, פשוט דפדפי!',
  studio:'שמעי איך הדמות אומרת את זה. כשתרצי, לחצי על המיקרופון, דברי, ואז לחצי על סיום. תוכלי להשוות בין שני הקולות. יש רעש מסביב? אפשר גם רק להקשיב.',
  listen:'הקשיבי, ונסי לומר את זה בקול שלך. המילים לא חייבות לרוץ באותו קצב.',
  repeat:'ננסה שוב? הפעם נשמע את הדוגמה קצת יותר לאט.',
  quiet:'אפשר להמשיך לקרוא ולהקשיב. המיקרופון ינוח עד שתבחרי להחזיר אותו.',
};
export async function performances(type, ids) {
  const plans = {};
  if (type==='map') {
    for (const lang of Object.keys(labels)) for (const mode of ['only','mixed']) {
      const cue = shelfCue(lang,mode);
      plans[cue.id] = {...recordingPlan(cue),text:cue.text};
    }
  } else if (type==='coach') {
    for (const [key,text] of Object.entries(guide))
      plans[key] = {...recordingPlan({speaker:'pip',text}),text};
  } else if (type==='mix' || type==='hot') {
    const names = ids.length ? ids : library.filter(b=>type==='hot'||b.mode==='mixed').map(b=>b.id);
    for(const id of names) {
      const book = type==='mix' ? (await import('../dialogue-'+id+'.js')).default : null;
      let scenes;
      if (book) scenes = book.pages;
      else if (actors[id] || id === 'frame') scenes = (await import('../dialogue-'+id+'-secrets.js')).default;
      else scenes = (await import('../dialogue-secrets.js')).default[id];
      const size = actors[id] ? 16 : 18;
      if (scenes.length !== library.find(entry=>entry.id===id)?.pages) throw Error('Missing panels for '+id);
      for(const lang of Object.keys(labels)) {
        const cast = book ? actors[id] : ['pip'];
        for(const [i,speaker] of cast.entries()) {
          const direction = !book ? (lang==='it'?'playfully in Italian':'playfully in American English') :
            (id==='radio'?['curious','dramatically']:['excited','with dry humor'])[i];
          for(let n=0;n<scenes.length/size;n++) {
            const lines=scenes.slice(n*size,(n+1)*size).map((scene,j)=>{
              const slot = book && scene.reverse ? 1-i : i;
              const text = book ? scene.lines[slot].replace(/\{(\w+)\}/g,(_,term)=>book.terms[term][lang][0])
                : scene[lang==='en'?4:5];
              if (!text || /[{}]/.test(text)) throw Error('Invalid line '+id+' '+j);
              return {page:n*size+j+1,slot,text};
            });
            const {synthesis} = recordingPlan({speaker,text:lines.map(l=>l.text).join('\n[long pause]\n')},direction);
            if(!book) synthesis.voice_id = lang==='it'?'7gpyIxKR4btmRCm20etG':'cgSgspJ2msm6clMCkdW9';
            plans[[lang,id,i,n].join('-')]={lines,synthesis};
          }
        }
      }
    }
  } else throw Error('Use map, coach, mix or hot');
  return plans;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  process.stdout.write(JSON.stringify(await performances(process.argv[2],process.argv.slice(3)),null,2));
