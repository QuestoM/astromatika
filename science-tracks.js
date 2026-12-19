import { physicsAccess } from './physics-progression.js';

export const science = {
  physics: {
    title: 'מעבדת הפיזיקה',
    host: 'ניצה',
    art: 'physics-lab.webp',
    accent: '#23796f',
    pale: '#d8efe6',
    first: 'inertia',
    invitation: 'ניצה תראה לך מה לחפש. תוכלי לדחוף מעבורת ולגלות מה קורה כשהמנוע כבה.',
    primary: 'לסיור עם ניצה',
    noun: 'ניסויים',
    groups: [
      {
        name: 'תנועה וכוחות',
        ids: ['inertia', 'force-mass', 'free-fall', 'ramp-energy', 'lever-balance', 'collision'],
      },
      { name: 'מכונות ומדידה', ids: ['spring-scale', 'gear-train', 'friction-brake', 'pendulum-clock', 'pulley-lift'] },
      { name: 'גלים ואור', ids: ['wave-rope', 'sound-medium', 'mirror-ray', 'photons'] },
      { name: 'מסעות הקול והאור', ids: ['echo-ranging', 'refraction-tank', 'converging-lens', 'tuning-beats'] },
      { name: 'חשמל ומגנטיות', ids: ['electric-loop', 'compass-current', 'charge-forces', 'parallel-branches', 'capacitor-charge'] },
      { name: 'חום ונוזלים', ids: ['thermal-particles', 'melting', 'liquid-pressure', 'buoyancy', 'mixing-cups', 'gas-piston'] },
    ],
    async load() {
      const [{ mechanicsScenes }, { phenomenaScenes }, { frontierPhysics }, { withMysteries }, { physicsInstruments }, { withPhysicsTransfer }] = await Promise.all([
        import('./physics-mechanics.js'),
        import('./physics-phenomena.js'),
        import('./science-frontiers.js'),
        import('./science-mysteries.js'),
        import('./physics-instruments.js'),
        import('./physics-transfer.js'),
      ]);
      return [...[...mechanicsScenes, ...phenomenaScenes, ...frontierPhysics].map(withMysteries).map(withPhysicsTransfer), ...physicsInstruments];
    },
  },
  astronomy: {
    title: 'מצפה היקום',
    host: 'לירה',
    art: 'astronomy-dome.webp',
    accent: '#64529d',
    pale: '#ece5fa',
    first: 'lunar-phases',
    invitation: 'עם לירה תראי את הירח משני מקומות ותגלי מתי רואים סהר ומתי ירח מלא.',
    primary: 'לסיור עם לירה',
    noun: 'תצפיות',
    groups: [
      { name: 'השמיים שלנו', ids: ['lunar-phases', 'rotation', 'seasons'] },
      { name: 'מערכת השמש', ids: ['solar-atlas', 'orbital-periods'] },
      { name: 'האור מספר', ids: ['light-travel', 'stellar-spectrum', 'transit'] },
    ],
    async load() {
      const [{ astronomyScenes }, { frontierAstronomy }, { withMysteries }] = await Promise.all([
        import('./astronomy-scenes.js'),
        import('./science-frontiers.js'),
        import('./science-mysteries.js'),
      ]);
      return [...astronomyScenes, ...frontierAstronomy].map(withMysteries);
    },
  },
};
export const scienceAreas = Object.entries(science).map(([id, v]) => ({
  id,
  title: v.title,
  art: v.art,
  tint: v.accent,
  pale: v.pale,
  description: v.invitation,
  map: '#' + id,
  featureCount: v.groups.flatMap((g) => g.ids).length + ' ' + v.noun,
  subjects: [
    {
      id: 'lab',
      title: v.title,
      topics: [
        {
          id: 'instruments',
          title: v.title,
          map: '#' + id,
          games: [
            { id: 'instruments', track: id, title: v.title, description: v.invitation, art: v.art },
          ],
        },
      ],
    },
  ],
}));
export const scienceTracks = Object.fromEntries(
  Object.entries(science).map(([id, v]) => {
    const ids = v.groups.flatMap((g) => g.ids),
      total = ids.length;
    const canResume = state => ids.includes(state.last) &&
      (id !== 'physics' || physicsAccess(state.scenes).available(state.last));
    return [
      id,
      {
        title: v.title,
        href: '#' + id,
        area: id,
        resumeHref: (state) =>
          canResume(state)
            ? '#' + id + '/' + state.last + (state.lastMode === 'mission' ? '/mission' :
              state.lastMode === 'target' && state.scenes?.[state.last]?.target ? '/target' : '')
            : '#' + id,
        style: 'science',
        storage: 'astromatika.' + id + '.v1',
        total,
        art: v.art,
        loader: async () => {
          const [library, scenes, game] = await Promise.all([
            import('./science-player.js'), v.load(),
            globalThis.location?.hash?.endsWith('/target') ? import('./science-target-game.js') : null,
          ]);
          return (root, api) => {
            const station = game && api.path[1] === 'target' && scenes.find(s => s.id === api.path[0]);
            if (station && (id !== 'physics' || physicsAccess(api.load()?.scenes || {}).available(station.id))) {
              return game.mountTarget(root, api, id, station);
            }
            return library.mountScience(root, api, id, scenes);
          };
        },
        summary(state) {
          const discovered = ids.filter((i) => state.scenes?.[i]?.discoveries > 0).length;
          const done = ids.filter((i) => state.scenes?.[i]?.mastered === true).length;
          return {
            done,
            label: done + ' מתוך ' + total + ' חותמי חקר',
            resume: canResume(state),
            detail: discovered ? 'תגליות שתועדו · ' + discovered : '',
            journal: discovered ? 'השווית מדידות ב־' + discovered + ' תחנות.' : null,
          };
        },
      },
    ];
  }),
);
