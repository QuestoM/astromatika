import { workshops } from './workshop-progress.js';
import { knowledgeTrack } from './knowledge-track.js';
import { mindKey, mindTotal, summary as mindSummary, resumeHref as mindResume } from './mind-progress.js';
import { bodyKey, bodyCount, summary as bodySummary, resumeHref as bodyResume } from './body-progress.js';
import { fiveTrack } from './five-track.js';
import { timesTrack } from './times-track.js';
import { scienceAreas, scienceTracks } from './science-tracks.js';
import { vocabularyTrack } from './vocabulary-track.js';
import { research, researchTracks } from './research-tracks.js';
// Stable IDs are used in links. Only playable destinations have a game entry.
export const areas = [
  {
    id: 'thinking',
    title: 'אתגרי חשיבה',
    art: 'area-thinking.webp',
    tint: '#79559d',
    pale: '#f0e8f8',
    description: 'מספרים, קשרי מילים, צורות וחוקים סודיים.',
    subjects: [
      {
        id: 'math',
        title: 'מתמטיקה',
        description: 'כוכבי החידות, לוח הכפל והדרך ל־5 יחידות.',
        art: 'field-atlas/growth-mosaic.webp',
        topics: [
          {
            id: 'reasoning',
            map: './math.html',
            title: 'חשיבה מתמטית',
            description: 'ארבעה כוכבים לחקירה. בכל כוכב מחכה סוג אחר של חידה.',
            games: [
              {
                id: 'sequences',
                title: 'כוכב הסדרות',
                art: 'field-atlas/sequences.webp',
                description: 'לגלות את החוק ולחזות את המספר הבא.',
                track: 'math',
                world: 0,
              },
              {
                id: 'operators',
                title: 'כוכב הפעולות',
                art: 'field-atlas/operators.webp',
                description: 'לפענח את הכללים של סימנים חדשים.',
                track: 'math',
                world: 1,
              },
              {
                id: 'machines',
                title: 'כוכב המכונות',
                art: 'field-atlas/machines.webp',
                description: 'לגלות מה המכונה עושה לכל מספר שנכנס.',
                track: 'math',
                world: 2,
              },
              {
                id: 'routes',
                title: 'כוכב המסלולים',
                art: 'field-atlas/routes.webp',
                description: 'לעקוב אחרי חצים ולמצוא את המספר החסר.',
                track: 'math',
                world: 3,
              },
            ],
          },
          {
            id: 'five', title: fiveTrack.title, description: 'שישה משחקים שבונים הבנה מתמטית לקראת התיכון.',
            games: [{ id:'five', track:'five', title:fiveTrack.title, description:'לשחק עם מאזניים, מחירים, מפות וסיכויים.', art:fiveTrack.art }],
          },
          {
            id:'times', title:timesTrack.title, description:'לזכור את כל מאה המכפלות לאורך זמן.',
            games:[{id:'times',track:'times',title:timesTrack.title,description:'אימונים קצרים בלוח הכפל המתאימים את עצמם אלייך.',art:timesTrack.art}],
          },
          researchTopic('word-problems', 'quant'),
        ],
      },
      {
        id: 'verbal',
        title: 'חשיבה מילולית',
        description: 'פענוח מילים וקשרים בין זוגות.',
        art: 'word-archive.webp',
        topics: [
          researchTopic('word-relations', 'analogies'),
          researchTopic('word-detectives', 'context'),
          researchTopic('logic-clues', 'logic'),
        ],
      },
      {
        id:'visual', title:'חשיבה חזותית ומרחבית', description:'דמיון מרחבי והסקת מסקנות מתמונות.',
        topics:[{id:'club',title:'מועדון החידות',games:[
          {id:'mind',track:'mind',title:'מועדון החידות',art:'journeys/mind-spatial.webp',
            description:'קפלי נייר בדמיון, פצחי את הכספת של קפלר ומצאי את המסילה הנכונה.'},
        ]}],
      },
    ],
  },
  {
    id: 'skills',
    title: 'תכנות ותקשורת',
    art: 'area-skills.webp',
    tint: '#27776e',
    pale: '#e1f2ec',
    description: 'תכנות רובוט, קוד מורס והקלדה בעברית.',
    subjects: [
      {
        id: 'communication',
        title: 'תכנות ותקשורת',
        map: '#morse', // Previously this branch contained only Morse. Keep its old bookmark working.
        topics: [
          {
            id: 'hebrew-morse',
            title: 'קוד מורס בעברית',
            description: 'מכירות צליל קצר וצליל ארוך, ובונות מהם אותיות.',
            games: [
              {
                id: 'radio',
                title: 'תחנת הקשר',
                art: 'radio.webp',
                description: 'הבהבי הודעה לרוני.',
                track: 'morse',
              },
            ],
          },
          workshopTopic('programming', 'rover', 'הרכיבי פקודות לרובוט, אספי גבישים וגלי איך לקצר את התוכנית.'),
        ],
      },
      {
        id: 'computing',
        title: 'מחשבים',
        topics: [
          {
            id: 'touch-typing',
            title: 'הקלדה עיוורת בעברית',
            description: 'ממיקום האצבעות ועד כתיבה רציפה.',
            games: [
              {
                id: 'cockpit',
                title: 'תא הטייס',
                art: 'keyboard.webp',
                description: 'מצאי מקשים בלי להסתכל.',
                track: 'typing',
              },
            ],
          },
        ],
      },
    ],
  },
  ...scienceAreas,
  {
    id: 'classroom',
    title: 'חיי היום־יום',
    art: 'area-classroom.webp',
    tint: '#376c81',
    pale: '#e2f0f4',
    description: 'קריאת שעון, מדידות וקנייה בתקציב קבוע.',
    subjects: [{ id: 'lessons', title: 'מתמטיקה בכיתה', description: 'שעון, זמנים, מדידות וכסף.', topics: [
      researchTopic('time', 'class-clock'),
      researchTopic('measurement', 'class-measure'),
      workshopTopic('shopping', 'market', 'מלאי את סל הקניות, השווי מחירים ושמרי על התקציב.'),
    ] }],
  },
  {
    id: 'english',
    title: 'שפות',
    art: 'area-english.webp',
    tint: '#895d26',
    pale: '#fbefd9',
    description: 'קומיקס מדבר באנגלית ובאיטלקית ומשחקי אנגלית עם פיפ.',
    subjects: [{ id: 'lessons', title: 'שפות עם פיפ', description: 'קומיקס באנגלית ובאיטלקית, אטלס מילים ומשחקי שיחה באנגלית.', topics: [
      { id: 'atlas', title: vocabularyTrack.title, description: 'כרטיסיות באנגלית, תרגול משמיעה ורשימות מילים אישיות.',
        games: [{ id: 'english-vocabulary', track: 'english-vocabulary', title: vocabularyTrack.title,
          art: vocabularyTrack.art, description: 'לגלות מילים באנגלית ולחזור אליהן בזמן הנכון.' }] },
      researchTopic('vocabulary', 'english-words'),
      researchTopic('instructions', 'english-radio'),
    ] }],
  },
  {
    id:'body', title:'גוף האדם', art:'area-body.webp', tint:'#13766d', pale:'#d8f5ec',
    description:'מסעות מהעור אל המוח, מהאוזן אל הצליל ומפעימה אחת אל כל הגוף.',
    subjects:[{id:'human', title:'בתוך הגוף', topics:[{
      id:'tours',title:'סיורים בגוף',games:[{id:'body',track:'body',title:'מסע בגוף האדם',
        art:'area-body.webp',description:'סובבי את הגוף, בחרי איבר וגלי איך הוא עובד מבפנים.'}],
    }]}],
  },
];

const count = (value, max) => (Number.isInteger(value) ? Math.max(0, Math.min(value, max)) : 0);
// Match normalizeStats and mostRecentDraft in math.html. A daily checkpoint
// expires at local midnight, when an older planet draft can become current.
export function recentMathMission({ drafts, awards, lastMission } = {}) {
  const validKey = /^(?:[0-3]-[0-5](?:-field)?|exam|daily)$/;
  if (!drafts) {
    // Old planet bookmarks predate the per-mission drafts.
    if (Number.isInteger(lastMission?.world) && lastMission.world >= 0 && lastMission.world < 4)
      return lastMission.world + '-0';
    return typeof lastMission === 'string' && lastMission !== 'daily' && validKey.test(lastMission) ? lastMission : null;
  }
  let latest = null, time = -Infinity;
  for (const [key, draft] of Object.entries(drafts)) {
    if (!validKey.test(key) || !Number.isSafeInteger(draft?.seed)) continue;
    const id = typeof draft.id === 'string' && /^[a-zA-Z0-9_.:-]{1,140}$/.test(draft.id) &&
      !Object.hasOwn(Object.prototype, draft.id) ? draft.id : 'legacy-' + key + '-' + draft.seed;
    const award = awards?.[id];
    if (Number.isSafeInteger(award?.score) && award.score >= 0 && award.score <= 80 &&
        ['practice','exam','daily'].includes(award.mode)) continue;
    if (key === 'daily') {
      const now = new Date();
      const today = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
      if (draft.day ? draft.day !== today : draft.seed !== Number(today.replaceAll('-',''))) continue;
    }
    const at = Number.isFinite(draft.updatedAt) ? draft.updatedAt : 0;
    if (at > time || (at === time && key === lastMission)) {
      latest = key;
      time = at;
    }
  }
  return latest;
}

export const tracks = {
  knowledge: knowledgeTrack,
  five: fiveTrack,
  times: timesTrack,
  ...researchTracks(),
  'english-vocabulary': vocabularyTrack,
  ...scienceTracks,
  ...workshops,
  body: {
    title:'מסע בגוף האדם', href:'#body', area:'body', storage:bodyKey, total:bodyCount,
    summary:bodySummary, resumeHref:bodyResume, style:'body', art:'area-body.webp',
    loader:()=>import('./body-room.js').then(module=>module.mountBody),
  },
  mind: {
    title:'מועדון החידות', href:'#mind', area:'thinking', storage:mindKey, total:mindTotal,
    summary:mindSummary, resumeHref:mindResume, style:'mind', art:'journeys/mind-spatial.webp',
    loader:()=>import('./mind-room.js').then(module=>module.mountMind),
  },
  math: {
    title: 'מתמטיקה',
    href: './math.html',
    storage: 'astromatika.progress.v1',
    resumeHref: (state) => recentMathMission(state) ? './math.html?mode=resume' : './math.html',
    total: 48,
    art: 'world-violet.webp',
    summary(s) {
      const completed = Object.keys(s.completed || {}).filter(k => s.completed[k] === true);
      const classic = completed.filter(k => /^[0-3]-[0-5]$/.test(k)).length;
      const field = completed.filter(k => /^[0-3]-[0-5]-field$/.test(k)).length;
      const done = classic + field;
      return {
        done,
        label: done + ' מתוך 48 משימות',
        journal: classic || field ? 'חידות הכוכב · ' + classic + ' מתוך 24. משימות שטח · ' + field + ' מתוך 24.' : null,
        detail: s.xp > 0 ? count(s.xp, 1e9) + ' נקודות ניסיון' : '',
        resume: !!recentMathMission(s),
      };
    },
  },
  morse: {
    title: 'קוד מורס',
    href: '#morse',
    storage: 'astromatika.morse.v1',
    total: 7,
    art: 'radio.webp',
    loader: () => import('./morse.js').then((m) => m.mountMorse),
    summary(s) {
      const passed = Array.isArray(s.completed)
        ? new Set(s.completed.filter((i) => Number.isInteger(i) && i >= 0 && i < 6)).size
        : 0;
      const basics = s.foundation || {};
      const inBasics = basics.started === true && basics.completed !== true;
      const alphabet = [...'אבגדהוזחטיכלמנסעפצקרשת'];
      const countIndependentLetters = (direction) =>
        alphabet.filter((letter) => Number(s.evidence?.[letter]?.[direction]?.clean) > 0).length;
      const heard = countIndependentLetters('receive'),
        sent = countIndependentLetters('send');
      let journal;
      if (s.certified) journal = 'עברת את מבחן הקשר העצמאי.';
      else if (inBasics) journal = 'אימון היסודות שמור. אפשר להמשיך מהמקום שעצרת.';
      else if (heard || sent)
        journal = 'פענוח עצמאי · ' + heard + ' מתוך 22 אותיות. שידור עצמאי · ' + sent + ' מתוך 22.';
      else if (basics.completed) journal = 'השלמת את אימון היסודות של תחנת הקשר.';
      return {
        done: passed + Number(s.certified === true),
        label: inBasics && !passed ? 'באימון היסודות' : passed + ' מתוך 6 תחנות',
        detail: s.certified ? 'מבחן הקשר הושלם' : 'מתחילות בצליל קצר ובצליל ארוך.',
        journal,
        resume: !!s.run || inBasics,
      };
    },
  },
  typing: {
    title: 'הקלדה עיוורת',
    href: '#typing',
    storage: 'astromatika.typing.v1',
    total: 8,
    art: 'keyboard.webp',
    loader: () => import('./typing.js').then((m) => m.mountTyping),
    summary(s) {
      const done = count(s.completed, 8);
      const practiced = new Set([s.practiced, s.passed].filter(Array.isArray)
        .flat().filter((i) => Number.isInteger(i) && i >= 0 && i < 8)).size;
      const practiceLabel = practiced === 1 ? 'תרגול בתחנה אחת' : 'תרגול ב־' + practiced + ' תחנות';
      return {
        done,
        started: practiced > 0,
        label: practiced && !done ? practiceLabel : done + ' מתוך 8 תחנות',
        detail: [
          done && practiced > done ? practiceLabel : '',
          practiced && !done ? 'השידור העצמאי זמין במקלדת פיזית' : '',
          s.best > 0 ? 'שיא במבחן שעברת: ' + count(s.best, 1000) + ' מילים בדקה' : '',
        ].filter(Boolean).join(' · '),
        resume: !!s.run,
      };
    },
  },
};
export const gamesIn = (area) =>
  area.subjects.flatMap((subject) => subject.topics.flatMap((topic) => topic.games));
export const gameHref = (game) =>
  Number.isInteger(game.world) ? './math.html?world=' + game.world : tracks[game.track].href;

// Collapse a branch with only one destination while retaining its curriculum path.
export function catalogDestination(node) {
  if (node.map) return node.map;
  if (node.games) return node.games.length === 1 ? gameHref(node.games[0]) : null;
  const children = node.subjects || node.topics || [];
  return children.length === 1 ? catalogDestination(children[0]) : null;
}
export function catalogRoute(parts) {
  const [, areaId, subjectId, topicId] = parts;
  if (parts.length > 4) return null;
  const area = areas.find((item) => item.id === areaId);
  if (!area) return null;
  const subject = area.subjects.find((item) => item.id === subjectId);
  const topic = subject?.topics.find((item) => item.id === topicId);
  if ((subjectId && !subject) || (topicId && !topic)) return null;
  const node = topic || subject || area;
  return { area, subject, topic, node, destination: catalogDestination(node) };
}

function researchTopic(id, track) {
  const game = research[track];
  return {
    id,
    title: game.subject,
    description: game.intro,
    games: [{ id: track, title: game.title, description: game.intro, art: game.art, track }],
  };
}

function workshopTopic(id,track,description) {
  const {title,art} = workshops[track];
  return {id,title,description,games:[{id:track,track,title,art,description}]};
}
