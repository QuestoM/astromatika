// Each station shares the research notebook, with a separate saved flight and skill history.
export const schoolStations = {
  'english-words': {
    title: 'מחסן המילים של פיפ', subject: 'מילים באנגלית', area: 'english', art: 'supply-depot.webp',
    intro: 'קראי את תוויות הציוד ועזרי לפיפ לארוז למשלחת.',
    color: '#805624', symbol: 'Aa', load: () => import('./english-bank.js').then(m => m.words),
  },
  'english-radio': {
    title: 'הודעות מגשר הפיקוד', subject: 'הוראות באנגלית', area: 'english', art: 'radio.webp',
    intro: 'קראי הודעה באנגלית וגלי איזו פעולה הצוות צריך לבצע.',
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
