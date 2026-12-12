// Each station shares the research notebook, with a separate saved flight and skill history.
export const schoolStations = {
  'english-words': {
    title: 'מחסן המילים של פיפ', subject: 'מילים באנגלית', area: 'english', art: 'english-town/school.webp',
    intro: 'מה פיפ צריך לשיעור? קראי או שמעי מילה באנגלית ובחרי מה להכניס לתיק.',
    color: '#805624', symbol: 'Aa', load: () => import('./english-bank.js').then(m => m.words),
  },
  'english-radio': {
    title: 'שיחות עם פיפ', subject: 'שיחות והוראות באנגלית', area: 'english', art: 'english-town/coast.webp',
    intro: 'חברה שלחה לך הודעה באנגלית. הקשיבי לה ובחרי תשובה שמתאימה לשיחה.',
    color: '#386b7b', symbol: '✉', load: () => import('./english-bank.js').then(m => m.radio),
  },
  'class-clock': {
    title: 'שעון השיגור', subject: 'שעון וזמן', area: 'classroom', art: 'bridge.webp',
    intro: 'קראי את מחוגי השעון ותכנני מתי הצוות יצא ומתי יחזור.',
    color: '#536595', symbol: '◷', load: () => import('./class-bank.js').then(m => m.clock),
  },
  'class-measure': {
    title: 'סדנת הציוד של לומה', subject: 'מידות ויחידות', area: 'classroom', art: 'mechanics-bench.webp',
    intro: 'בדקי אורכים, שקלי אספקה ומלאי מכלים לקראת הטיסה.',
    color: '#367468', symbol: '↔', load: async () => {
      const [bank, workshop] = await Promise.all([import('./class-bank.js'), import('./unit-workshop.js')]);
      return { ...bank.measure, workshop };
    },
  },
};
