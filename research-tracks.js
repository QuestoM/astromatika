// The map and journal only load metadata. Question banks load when a research game opens.
export const research = {
  analogies: {
    title: 'מצפה הקשרים',
    subject: 'קשרים בין מילים',
    art: 'analogy-observatory.webp',
    intro: 'גלי מה מחבר שתי מילים, ובחרי זוג עם אותו קשר.',
    action: 'למצפה הקשרים',
    imageLabel: 'שתי עדשות',
    color: '#77559a',
    load: async () => {
      const m = await import('./bank-analogies.js');
      return { items: m.analogyBank, guides: m.analogyGuides };
    },
  },
  context: {
    title: 'ארכיון המילים האבודות',
    subject: 'מילים מתוך הקשר',
    art: 'word-archive.webp',
    intro: 'מילה משונה הגיעה לארכיון. איזה משפט יעזור לפענח אותה?',
    action: 'לארכיון המילים',
    imageLabel: 'מברק מהארכיון',
    color: '#246d70',
    load: async () => {
      const m = await import('./bank-context.js');
      return { items: m.contextBank, guides: m.contextGuides, variant: m.makeContextVariant };
    },
  },
  quant: {
    title: 'מחסן המשלחות',
    subject: 'בעיות מילוליות',
    art: 'supply-depot.webp',
    intro: 'המשלחת מחכה לתשובה. גלי אילו נתונים צריך ואיך לחבר ביניהם.',
    action: 'למחסן המשלחות',
    imageLabel: 'יומן המשלחת',
    color: '#965b31',
    load: async () => {
      const m = await import('./bank-quant.js');
      return { items: m.quantBank, guides: m.quantGuides };
    },
  },
  expedition: {
    title: 'מסע חקר משולב',
    subject: 'מסע חקר משולב',
    art: 'research-voyage.webp',
    intro: '20 חידות משלוש התחנות של קפלר. אפשר לעצור ולחזור גם באמצע.',
    action: 'למסע של 20 חידות',
    imageLabel: 'מפת המסע',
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
        area: 'thinking',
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
        summary(state) {
          const run = state.runs?.[mode],
            stats = state.stats?.[mode],
            total = mode === 'expedition' ? 20 : 5;
          const best = Math.max(0, Math.min(total, Number(stats?.best) || 0));
          const rounds = Math.max(0, Number(stats?.rounds) || 0);
          return {
            done: best,
            label: rounds
              ? 'שיא עצמאי · ' + best + ' מתוך ' + total
              : run
                ? 'סיבוב בתהליך'
                : 'טרם הושלם סיבוב',
            detail: rounds ? 'סיבובים שהושלמו · ' + rounds : '',
            resume: !!run,
            journal: run
              ? 'אפשר להמשיך בחידה ' + Math.min(total, run.index + 1) + ' מתוך ' + total
              : rounds
                ? 'סיבובים שהושלמו · ' + rounds
                : null,
          };
        },
      },
    ]),
  );
}
