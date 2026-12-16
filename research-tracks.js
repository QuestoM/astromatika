// The map and journal only load metadata. Question banks load when a research game opens.
import { bestCorrect, correctCount } from './research-score.js';
import { schoolStations } from './school-tracks.js';
const expanded = async (domain, bank) => (await import('./research-cases.js')).withCases(domain, bank);
export const research = {
  analogies: {
    title: 'מצפה הקשרים',
    subject: 'קשרים בין מילים',
    art: 'analogy-observatory.webp',
    intro: 'גלי מה מחבר שתי מילים, ובחרי זוג עם אותו קשר.',
    color: '#77559a',
    load: async () => {
      const m = await import('./bank-analogies.js');
      return expanded('analogies', { items: m.analogyBank, guides: m.analogyGuides });
    },
  },
  context: {
    title: 'ארכיון המילים האבודות',
    subject: 'מילים מתוך הקשר',
    art: 'word-archive.webp',
    intro: 'מילה משונה הגיעה לארכיון. איזה משפט יעזור לפענח אותה?',
    color: '#246d70',
    load: async () => {
      const m = await import('./bank-context.js');
      return expanded('context', { items: m.contextBank, guides: m.contextGuides, variant: m.makeContextVariant });
    },
  },
  quant: {
    title: 'מחסן המשלחות',
    subject: 'בעיות מילוליות',
    art: 'supply-depot.webp',
    intro: 'המשלחת מחכה לתשובה. גלי אילו נתונים צריך ואיך לחבר ביניהם.',
    color: '#965b31',
    load: async () => {
      const m = await import('./bank-quant.js');
      return expanded('quant', { items: m.quantBank, guides: m.quantGuides });
    },
  },
  logic: {
    title: 'לשכת בלשי ההיגיון', subject: 'מסקנות מרמזים', art: 'analogy-observatory.webp',
    intro: 'עקבי אחרי העדויות, סדרי את הרמזים וגלי מה חייב להיות נכון.',
    color: '#495b88', symbol: '◇', load: () => import('./logic-bank.js').then(m => expanded('logic', m.logicBank)),
  },
  ...schoolStations,
  expedition: {
    title: 'מסע חקר משולב',
    subject: 'מסע חקר משולב',
    art: 'research-voyage.webp',
    intro: 'פענחי מילים, חברי זוגות והכיני ציוד למשלחת. אפשר לעצור ולחזור.',
    color: '#435e82',
  },
};
export const domains = ['analogies', 'context', 'quant'];
export const researchKey = 'astromatika.research.v1';
export function researchTracks() {
  return Object.fromEntries(
    Object.entries(research).map(([mode, settings]) => [
      mode,
      {
        title: settings.subject,
        href: '#' + mode,
        storage: researchKey,
        total: mode === 'expedition' ? 20 : 5,
        art: settings.art,
        style: 'research',
        area: settings.area || 'thinking',
        loader: async () => {
          const game = await import('./research-game.js');
          const entries = await Promise.all(
            (mode === 'expedition' ? domains : [mode]).map(async (id) => [
              id,
              await research[id].load(),
            ]),
          );
          const banks = Object.fromEntries(entries);
          return (root, api) => game.mountResearch(root, api, mode, banks);
        },
        ...(mode === 'class-clock' && { resumeHref: state =>
          state.clockDial && !state.clockDial.finished && !state.runs?.[mode] ? '#class-clock/dial' : '#class-clock' }),
        summary(state) {
          const run = state.runs?.[mode],
            stats = state.stats?.[mode],
            total = mode === 'expedition' ? 20 : 5;
          const atResults = run?.results?.length === total && run.id !== state.last?.[mode]?.id;
          const best = Math.min(total, Math.max(bestCorrect(state, mode), atResults ? correctCount(run) : 0));
          const rounds = Math.max(state.last?.[mode] ? 1 : 0, Number(stats?.rounds) || 0) + Number(atResults);
          const adjustingClock = mode === 'class-clock' && state.clockDial && !state.clockDial.finished;
          const workshop = mode === 'class-measure' && state.units;
          const proofs = Object.values(workshop?.topics || {}).reduce((n, topic) => n + Object.values(topic.proofs || {}).filter(Boolean).length, 0);
          const unitProgress = proofs ? 'מקרי מדידה שנפתרו בעצמך · ' + proofs : '';
          return {
            done: best,
            label: rounds
              ? 'שיא תשובות נכונות · ' + best + ' מתוך ' + total
              : run
                ? 'סיבוב בתהליך'
                : workshop?.open ? 'חקירת יחידות בתהליך' : adjustingClock ? 'המחוגים שלך מחכים' : 'טרם הושלם סיבוב',
            detail: [rounds ? 'סיבובים שהושלמו · ' + rounds : '', unitProgress].filter(Boolean).join(' · '),
            resume: !!run || !!workshop?.open || !!adjustingClock,
            journal: workshop?.open ? 'אפשר להמשיך במעבדת היחידות' : atResults ? 'למשוב ולתוצאות הסיבוב' : run
              ? 'אפשר להמשיך בחידה ' + Math.min(total, run.index + 1) + ' מתוך ' + total
              : rounds
                ? 'סיבובים שהושלמו · ' + rounds
                : unitProgress || null,
          };
        },
      },
    ]),
  );
}
