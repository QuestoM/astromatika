// Drawing and directional text shared by the shelf, the reader and the mail.
const marks = {
  play:'M7 4 20 12 7 20Z', stop:'M5 5H19V19H5Z',
  speaker:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M22 9L16 15',
  heart:'M12 21C9 18 2 14 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 14 15 18 12 21Z',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  voice:'M4 10V14 M8 5V19 M12 2V22 M16 7V17 M20 10V14',
  right:'M4 12H20M13 5L20 12L13 19',left:'M20 12H4M11 5L4 12L11 19',
  more:'M4 6H20M4 12H20M4 18H20M9 4V8M15 10V14M8 16V20',
  close:'M5 5L19 19M19 5L5 19',mic:'M9 5A3 3 0 0 1 15 5V12A3 3 0 0 1 9 12ZM5 11A7 7 0 0 0 19 11M12 18V22M9 22H15',
  chat:'M21 9Q21 4 15 4H8Q3 4 3 9V12Q3 17 8 17V21L13 17H16Q21 17 21 12Z M8 9H16M8 12H13',
  mail:'M3 6H21V19H3Z M3 7L12 14L21 7',
};
export const icon = id => `<svg class="dt-icon" aria-hidden="true" viewBox="0 0 24 24" fill="${['play','stop'].includes(id)?'currentColor':'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[id]}"/></svg>`;
export const foreign = (lang,s) => `<bdi dir="ltr" lang="${lang}">${s}</bdi>`;
export const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// Hebrew with foreign words inside. Each run of words keeps its own direction.
export const mixed = (lang,s) => escape(s).replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*(?: [A-Za-zÀ-ÖØ-öø-ÿ’']+)*[?!]?/g, part => foreign(lang,part));
