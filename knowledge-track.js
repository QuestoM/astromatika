import { knowledgeTotal } from './knowledge-meta.js';
export const knowledgeTrack = {
  title:'בית הסקרנות', href:'#knowledge', area:'thinking', storage:'astromatika.knowledge.v1',
  style:'knowledge', art:'knowledge/invention.webp', total:knowledgeTotal,
  loader:()=>location.hash.split('/')[1] === 'feelings'
    ? import('./feelings-room.js').then(m=>m.mountFeelings) : import('./knowledge-room.js').then(m=>m.mountKnowledge),
  resumeHref:s=>s.checkpoint?.value ? '#knowledge/resume' : '#knowledge',
  summary(s) {
    const done = new Set(s.solved || []).size, opened = new Set(s.explored || []).size;
    return { done, started:opened, resume:!!s.checkpoint?.value,
      label:opened + ' תגליות שנפתחו', detail:'תגליות, מכונת זמן ותיקי חקירה',
      journal:opened || done ? opened + ' תגליות שנפתחו · ' + done + ' חידות שפוענחו' : '' };
  }
};
