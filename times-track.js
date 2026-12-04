import { timesKey, timesSummary } from './times-progress.js';

export const timesTrack = {
  title:'מעבדת לוח הכפל', href:'#times', area:'thinking', storage:timesKey,
  style:'times', art:'times-lab.webp', total:100,
  loader:() => import('./times-room.js').then(module => module.mountTimesRoom),
  resumeHref:raw => timesSummary(raw).draft ? '#times/resume' : '#times',
  summary(raw) {
    const state = timesSummary(raw);
    const label = state.mastered + ' מתוך 100 תרגילים נקלטו לאורך זמן';
    return {done:state.mastered, resume:!!state.draft, label,
      detail:state.percent + '% בדרך לשליטה בלוח',
      journal:state.draft || state.known || state.recent.length ? state.known + ' תרגילים נפתרו לבד · ' + label : ''};
  },
};
