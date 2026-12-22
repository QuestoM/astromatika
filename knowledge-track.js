import { knowledgeTotal } from './knowledge-meta.js';
import { roomStyle } from './knowledge-style.js';

const dressed = (name, room) => Promise.all([room, roomStyle(name)]).then(([mount, styled]) => {
  if (!styled) throw new Error('stylesheet');
  return mount;
});
const rooms = {
  feelings:{title:'מחליפות עדשה', art:'knowledge/feelings.webp'},
  middot:{title:'מה קרה אחר כך?', art:'knowledge/middot.webp'},
};
export const knowledgeTrack = {
  title:'בית הסקרנות', href:'#knowledge', area:'thinking', storage:'astromatika.knowledge.v1',
  style:'knowledge', art:'knowledge/invention.webp', total:knowledgeTotal,
  // The name and the picture of the room she chose, while it is loading.
  opening:(hash = location.hash) => rooms[hash.split('/')[1]],
  loader:(hash = location.hash) => {
    const [, area, subject] = hash.split('/');
    if (area === 'feelings') return dressed('feelings', import('./feelings-room.js').then(m => m.mountFeelings));
    if (area === 'middot' && subject === 'together')
      return dressed('middot-duo', import('./middot-duo.js').then(m => (root, api) => m.renderMiddotDuo(root, api.path.slice(2), api)));
    if (area === 'middot') {
      // Usually both arrive together and the story opens at once. When the sheet
      // is late, the reader's own waiting screen offers a way out.
      const sheet = Promise.race([roomStyle('middot'), new Promise(later => setTimeout(later, 700))]);
      return Promise.all([import('./middot-experience.js'), sheet]).then(([m]) => m.mountMiddot);
    }
    return import('./knowledge-room.js').then(m => m.mountKnowledge);
  },
  resumeHref:s=>s.checkpoint?.value ? '#knowledge/resume' : '#knowledge',
  summary(s) {
    const done = new Set(s.solved || []).size, opened = new Set(s.explored || []).size;
    return { done, started:opened, resume:!!s.checkpoint?.value,
      label:opened + ' תגליות שנפתחו', detail:'תגליות, מכונת זמן ותיקי חקירה',
      journal:opened || done ? opened + ' תגליות שנפתחו · ' + done + ' חידות שפוענחו' : '' };
  }
};
