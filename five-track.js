import { fiveKey, fiveLevelCount, fiveSummary } from './five-progress.js';

export const fiveTrack = {
  title:'הדרך ל־5 יחידות', href:'#five', area:'thinking', storage:fiveKey,
  style:'five-road', art:'research-voyage.webp', total:fiveLevelCount,
  loader:() => import('./five-road.js').then(module => module.mountFiveRoad),
  resumeHref:raw => fiveSummary(raw).last ? '#five/resume' : '#five',
  summary(raw) {
    const state = fiveSummary(raw);
    const done = Object.values(state.completed).reduce((n, levels) => n + levels.length, 0);
    const jumps = Object.keys(state.placement).length;
    return {
      done, resume:!!state.last, label:done + ' מתוך ' + fiveLevelCount + ' שלבים הושלמו',
      detail:'שישה משחקים על קשרים בין גדלים, צורות וסיכויים.',
      journal:(done || jumps || state.last) ? done + ' שלבים הושלמו' + (jumps === 1 ? ' · קיצור דרך במשחק אחד' : jumps ? ' · קיצורי דרך ב־' + jumps + ' משחקים' : '') : '',
    };
  },
};
