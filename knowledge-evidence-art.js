// Roni's recordings share one clock. An actor crosses the painted line at its
// scheduled time; that same event advances the matching camera's counter.
const minuteMs = 1850;
const gateMinuteMs = 3400;
const films = [
  {id:'morning', name:'בוקר', minutes:[[.18, .48, .81]], sky:'#f6d79d', far:'#c0ae83', near:'#758c7b'},
  {id:'recess', name:'הפסקה', minutes:[[.28, .68], [.44], [.21, .49, .78]], sky:'#c4e3db', far:'#8eb8b3', near:'#7a9c8a'},
];
const gates = [
  {id:'wood', name:'שער העץ', times:[.13, .32, .46, .68, .86], post:'#976743', rail:'#d89a64'},
  {id:'blue', name:'השער הכחול', times:[.09, .21, .37, .51, .64, .77, .90], post:'#355e82', rail:'#77aacc'},
];

function label(x, y, content, size = 18, color = '#fff2ce', extra = '') {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" ${extra}>${content}</text>`;
}

function surface(scene, step, description, body) {
  return `<svg class="kn-evidence" data-evidence-step="${step}" data-evidence-scene="${scene}" role="img" aria-label="${description}" viewBox="0 0 540 148" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="2" width="536" height="144" rx="14" fill="#193c41" stroke="#78988f" stroke-width="2"/>
    <g aria-hidden="true">${body}</g></svg>`;
}

function filmCanister(x, recording, index) {
  const lower = index ? '#38736f' : '#9e6a44';
  const holes = [[0,-17],[16,-5],[10,14],[-10,14],[-16,-5]].map(([cx,cy]) =>
    `<circle cx="${cx}" cy="${cy}" r="6" fill="#223d45" stroke="#a4a995" stroke-width="1.5"/>`).join('');
  return `<g transform="translate(${x},18)">
    <path d="M22 66 Q64 61 93 76 T184 72" fill="none" stroke="#0d282f" stroke-width="13"/>
    <path d="M22 62 Q64 57 93 72 T184 68" fill="none" stroke="#d6b57d" stroke-width="3" stroke-dasharray="5 6"/>
    <rect x="12" y="4" width="180" height="75" rx="12" fill="${lower}" stroke="#f2dab0" stroke-width="2"/>
    <path d="M14 57 H190" stroke="#1c4546" opacity=".44" stroke-width="2"/>
    <g transform="translate(53 37)"><circle r="28" fill="#ceb780" stroke="#5c604f" stroke-width="3"/>${holes}
      <circle r="3" fill="#33434a"/></g>
    <rect x="94" y="20" width="83" height="35" rx="4" fill="#fff0c9"/>
    ${label(135,44,recording.name,23,'#293f41')}
  </g>`;
}

function countBadge(x, y, times, color = '#fff1c8') {
  const states = [0, ...times].map((at, count) => `<g data-tally="${count}" style="--cue:${at}ms">
    <rect x="-14" y="-12" width="28" height="24" rx="5" fill="#203e43" stroke="#d6c89f" stroke-width="1.3"/>
    ${label(0,7,count,21,color,'direction="ltr"')}</g>`).join('');
  return `<g class="kn-evidence-counter" transform="translate(${x} ${y})">${states}</g>`;
}

// Each flight and walk reaches the line at the 52% keyframe. Waits, tally
// changes and the flight path use exactly the same recording time.
function passage(xStart, xLine, xEnd, at, duration) {
  return `--from:${xStart}px;--line:${xLine}px;--to:${xEnd}px;--start:${at-duration*.52}ms;--duration:${duration}ms`;
}

function bird(i, at, width, total) {
  const end = Math.round(width * .57 + (total - i - 1) * width * .12);
  const y = [23,17,27][i];
  return `<g data-bird="${i + 1}" transform="translate(0 ${y})"><g class="kn-evidence-passage kn-evidence-flight" style="${passage(-12, width*.40, end, at, 580)}">
    <path d="M-13 -1 Q-7 -1 -1 2 Q-5 -5 -6 -9 Q0 -7 5 -1 Q9 -5 12 -2 L17 -1 L12 1 Q9 6 3 6 Q-4 6 -13 0Z" fill="#28424c" stroke="#fff2ce" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M0 1 Q4 0 7 2" fill="none" stroke="#c58a4b" stroke-width="1.7"/>
  </g></g>`;
}

function filmMinute(recording, index, width, x, y, selected) {
  const times = recording.minutes[index].map(fraction => Math.round((index + fraction) * minuteMs));
  const count = times.length;
  const birds = times.map((at,i) => bird(i,at,width,count)).join('');
  const windowLine = width*.40;
  return `<g data-minute="${index + 1}" data-count="${count}" transform="translate(${x},${y})">
    <svg width="${width}" height="46" viewBox="0 0 ${width} 46" overflow="hidden">
      <rect width="${width}" height="46" fill="${recording.sky}"/>
      <circle cx="${width*.17}" cy="14" r="6" fill="#fff2cb"/>
      <path d="M0 31 Q${width*.25} 18 ${width*.52} 29 T${width} 26 V46 H0Z" fill="${recording.far}"/>
      <path d="M0 37 Q${width*.32} 30 ${width*.52} 37 T${width} 33 V46 H0Z" fill="${recording.near}"/>
      <path d="M${windowLine} 6 V39" fill="none" stroke="#245057" stroke-dasharray="3 3" opacity=".85"/>
      ${birds}${countBadge(16,28,times)}
      <path d="M0 3 H${width} M0 43 H${width}" stroke="#27444b" stroke-width="6"/>
      <path d="M3 3 H${width-3} M3 43 H${width-3}" stroke="#d9cfab" stroke-width="2" stroke-dasharray="5 7"/>
      <path class="kn-evidence-clock" d="M${width-2} 44 H2" pathLength="100" stroke="#ffd174" stroke-width="2.8" style="--cue:${index*minuteMs}ms;--duration:${minuteMs}ms"/>
    </svg>
    <rect width="${width}" height="46" rx="2" fill="none" stroke="${selected?'#f5c675':'#759487'}" stroke-width="${selected?3:1}"/>
  </g>`;
}

function filmBoard(selected) {
  const width = selected ? 290 : 119;
  const startX = selected ? 104 : 283;
  const header = (selected ? ['הדקה הראשונה בכל סרט'] : ['דקה 1','דקה 2','דקה 3'])
    .map((title,i) => label(startX-i*(width+8)+width/2,23,title,18)).join('');
  const strips = films.map((recording,row) => {
    const y = 31 + row*55;
    const minutes = selected ? [recording.minutes[0]] : recording.minutes;
    const cells = minutes.map((_,index) =>
      filmMinute(recording,index,width,startX-index*(width+8),y,selected)).join('');
    const end = !selected && row === 0 ?
      '<g class="kn-evidence-ended" style="--cue:'+minuteMs+'ms"><path d="M36 54 H265" stroke="#688981" stroke-dasharray="4 7"/>' +
      '<rect x="85" y="39" width="122" height="27" rx="12" fill="#193c41"/>' + label(146,59,'הסרט נגמר',17,'#d8deca') + '</g>' : '';
    return `<g data-recording="${recording.id}">${label(470,y+31,recording.name,24)}${cells}${end}</g>`;
  }).join('');
  return header + strips;
}

const shirts = ['#cb805a','#63869d','#a46989','#7da580','#bf9462','#719a96','#8678a2'];
const skin = ['#db9970','#ad785d','#edbd91','#91654f'];

function child(i, at, count) {
  const end = 124 + (count-i-1)*16;
  const baseline = 69 - i%2*4;
  return `<g data-child="${i + 1}" transform="translate(0,${baseline})"><g class="kn-evidence-passage kn-evidence-walk" style="${passage(13, 99, end, at, 520)}">
    <ellipse cy="1" rx="7" ry="1.6" fill="#6d795e" opacity=".52"/>
    <path d="M-2 -12 L-4 0 M2 -12 L5 0" stroke="#314651" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-4 -22 Q0 -25 4 -21 L6 -11 H-6Z" fill="${shirts[i]}" stroke="#41545b" stroke-width="1"/>
    <path d="M4 -19 L7 -16 L8 -19" fill="none" stroke="${skin[i%skin.length]}" stroke-width="2.7" stroke-linecap="round"/>
    <rect x="-6" y="-21" width="4" height="8" rx="2" fill="#435b62"/>
    <circle cx="0" cy="-27" r="4.7" fill="${skin[i%skin.length]}"/>
    <path d="M-5 -26 Q-6 -33 0 -33 Q5 -33 5 -29 L1 -30 Q0 -27 -5 -26" fill="#533e36"/>
  </g></g>`;
}

function schoolGate(gate, x) {
  const times = gate.times.map(t=>Math.round(t*gateMinuteMs));
  const children = times.map((at,i)=>child(i,at,times.length)).join('');
  return `<g data-gate="${gate.id}" data-count="${times.length}" transform="translate(${x},32)">
    <rect width="241" height="80" rx="7" fill="#ecdeb9" stroke="#e1ce9f" stroke-width="2"/>
    <rect x="2" y="2" width="237" height="51" rx="5" fill="#bcdad3"/>
    <path d="M2 48 Q25 35 52 47 T106 44 T161 46 T239 41 V56 H2Z" fill="#8ba99a"/>
    <path d="M3 63 H238" stroke="#c9b993" stroke-width="2"/>
    <path d="M3 31 H79 M3 45 H79" stroke="${gate.rail}" stroke-width="5"/>
    <path d="M10 24 V54 M24 24 V54 M38 24 V54 M52 24 V54 M66 24 V54" stroke="${gate.post}" stroke-width="4"/>
    <path d="M81 56 V13 H117 V56" fill="none" stroke="${gate.post}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M99 16 V72" stroke="#52686b" stroke-dasharray="3 4" stroke-width="1.3"/>
    ${children}${countBadge(221,20,times)}
  </g>`;
}

function gateBoard() {
  const clock = `<g data-clock="shared-minute">
    <path d="M76 124 H464" stroke="#698b83" stroke-width="4" stroke-linecap="round"/>
    <path class="kn-evidence-clock" d="M76 124 H464" pathLength="100" stroke="#ffd174" stroke-width="4" stroke-linecap="round" style="--cue:0ms;--duration:${gateMinuteMs}ms"/>
    ${label(47,133,'0:00',18,'#eee2c1','direction="ltr"')}${label(493,133,'1:00',18,'#eee2c1','direction="ltr"')}
    ${label(270,143,'אותה דקה בשני השערים',17)}</g>`;
  return label(398,23,gates[0].name,22) + label(142,23,gates[1].name,22) +
    schoolGate(gates[0],278) + schoolGate(gates[1],21) + clock;
}

export function evidenceTable(scene, step) {
  if (scene === 'films-closed') return surface(scene,step,'שני סרטים סגורים מהחלון של רוני. אחד מסומן בוקר והשני הפסקה.',
    filmCanister(291,films[0],0)+filmCanister(42,films[1],1)+label(270,133,'שני סרטים מאותו חלון',20));
  if (scene === 'gates') return surface(scene,step,'באותה דקת תצפית חצו חמישה ילדים את שער העץ ושבעה את השער הכחול.',gateBoard());
  if (scene === 'films-equal') return surface(scene,step,'שתי מסגרות שוות מציגות את הדקה הראשונה מכל סרט. בבוקר חצו שלוש ציפורים את הקו ובהפסקה שתיים.',filmBoard(true));
  if (scene === 'films-all') return surface(scene,step,'כל מסגרת היא דקת צילום שמוקרנת בהילוך מהיר. בסרט הבוקר שלוש ציפורים בדקה אחת. בסרט ההפסקה שתיים בדקה הראשונה, אחת בשנייה ושלוש בשלישית.',filmBoard(false));
  throw new RangeError('Unknown evidence scene: '+scene);
}
