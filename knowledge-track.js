import { knowledgeTotal } from './knowledge-meta.js';
export const knowledgeTrack = {
  title:'בית הסקרנות', href:'#knowledge', area:'thinking', storage:'astromatika.knowledge.v1',
  style:'knowledge', art:'knowledge/invention.webp', total:knowledgeTotal,
  loader:() => {
    const [, area, subject] = location.hash.split('/');
    if (area === 'feelings') return import('./feelings-room.js').then(m => m.mountFeelings);
    if (area === 'middot' && subject === 'together')
      return import('./middot-duo.js').then(m => (root, api) => m.renderMiddotDuo(root, api.path.slice(2), api));
    if (area === 'middot') return import('./middot-experience.js').then(m => m.mountMiddot);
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
