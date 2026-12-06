// The ribbon goes behind the paper first. The paper mask lets that strand
// show through the punched hole, where the strand on the front begins.
const tagShape = 'M211 96 Q214 92 221 92 H463 Q474 92 474 103 V207 Q474 218 463 218 H221 Q214 218 210 213 L181 161 Q179 156 181 151 Z';
const backRibbon = 'M148 148 C168 164 196 176 215 167 Q234 161 245 150';
const frontRibbon = 'M245 150 C254 139 244 119 221 109 C193 96 166 96 141 117';

function wovenStrand(d, part, rear) {
  const edge = rear ? '#89432d' : '#905032',
    silk = rear ? '#d7854a' : '#f1ad61',
    light = rear ? '#efaa64' : '#ffe2a2';
  return `<g data-tag-part="${part}" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${d}" pathLength="100" stroke="${edge}" stroke-width="11"/>
    <path d="${d}" pathLength="100" stroke="${silk}" stroke-width="8"/>
    <path d="${d}" pathLength="100" stroke="${light}" stroke-width="1.6" transform="translate(0 -1.6)"/>
  </g>`;
}

const envelope = `<g transform="translate(16) rotate(9 404 144)" stroke-linejoin="round">
  <rect x="252" y="65" width="284" height="150" rx="6" fill="#132d32" opacity=".4" transform="translate(0 6)"/>
  <rect x="252" y="65" width="284" height="150" rx="6" fill="#f7dbab" stroke="#744f44" stroke-width="2.8"/>
  <path d="M256 208 388 130 Q395 126 402 130 L530 208" fill="#ffe8bd" stroke="#bd936b" stroke-width="2"/>
  <path d="M255 70 388 149 Q394 153 400 149 L532 70" fill="#ffedc5" stroke="#c59b71" stroke-width="2"/>
  <g fill="none" stroke-width="3.6" stroke-linecap="square">
    <path d="m270 76 9 -5 m24 5 9 -5 m24 5 9 -5 m24 5 9 -5" stroke="#ba635b"/>
    <path d="m286 76 9 -5 m24 5 9 -5 m24 5 9 -5" stroke="#548b89"/>
  </g>
  <rect x="486" y="79" width="31" height="33" rx="2" fill="#e7d4e2" stroke="#8d6d81" stroke-dasharray="3 2"/>
  <path d="m501 86 2.5 5.5 6 .8 -4.4 4.2 1.1 6.1 -5.2 -2.9 -5.2 2.9 1.1 -6.1 -4.4 -4.2 6.1 -.8z" fill="#825582"/>
</g>`;

function paper(prefix) {
  return `<g mask="url(#${prefix}-cut)">
    <path d="${tagShape}" fill="#153a38" opacity=".42" transform="translate(0 5)"/>
    <path d="${tagShape}" fill="#59956c" stroke="#294c46" stroke-width="3"/>
    <path d="${tagShape}" fill="url(#${prefix}-stock)" transform="translate(0 -2)"/>
    <path d="M217 98 H462 Q467 98 467 103 M219 208 H462" fill="none" stroke="#d5e9ae" stroke-width="1.6" opacity=".85"/>
    <path d="M324 171 H435 M324 181 H409" fill="none" stroke="#58926c" stroke-width="2" stroke-linecap="round"/>
    <g transform="translate(371 135) rotate(-12)" stroke="#427e62" fill="none">
      <ellipse rx="20" ry="9.5" stroke-width="2.2"/>
      <circle r="11.5" stroke-width="2.2" fill="#91c795"/>
      <path d="M-20 1 Q-16 9 -1 6 Q14 3 19 -2" stroke-width="2"/>
      <path d="M-35 -10 h6 m-3 -3 v6 m60 -12 h5 m-2.5 -2.5 v5" stroke-width="1.5"/>
    </g>
  </g>`;
}

function knot() {
  return `<g data-tag-part="knot" stroke-linejoin="round">
    <g fill="none" stroke-linecap="round">
      <path d="M141 117 Q131 125 143 134 Q150 140 148 148" stroke="#935333" stroke-width="11"/>
      <path d="M141 117 Q131 125 143 134 Q150 140 148 148" stroke="#efae62" stroke-width="8"/>
    </g>
    <g class="kn-tag-ends" stroke="#97542f" stroke-width="2">
      <path d="M141 130 C124 126 107 115 94 113 L81 110 88 119 79 124 C99 123 119 140 139 140 Z" fill="#f0b569"/>
      <path d="M143 132 C130 146 117 151 103 160 L97 170 109 169 112 175 C128 167 141 150 149 139 Z" fill="#e69b54"/>
      <path d="M134 135 Q109 121 92 119 M143 140 Q126 159 111 165" fill="none" stroke="#ffe0a2" stroke-width="1.6"/>
    </g>
    <g class="kn-tag-knot-turn">
      <path d="M135 122 C140 117 153 121 156 128 Q160 138 151 143 Q142 147 134 138 Q127 131 135 122 Z" fill="#b56b38" stroke="#8f4d31" stroke-width="2.5"/>
      <path d="M133 126 Q139 119 143 122 L152 137 Q149 143 143 142 Z" fill="#f4bc76" stroke="#9a5635" stroke-width="2"/>
      <path d="m138 125 8 13" fill="none" stroke="#ffdfa1" stroke-width="1.8" stroke-linecap="round"/>
    </g>
  </g>`;
}

// A still close-up at each step remains available when movement is reduced.
function stillSequence(prefix) {
  const snapshots = [
    { x:397, stage:'hole', label:'חור' },
    { x:215, stage:'thread', label:'השחלה' },
    { x:33, stage:'tie', label:'קשר' },
  ];
  return `<g data-tag-sequence>${snapshots.map(({x,stage,label}) => `
    <g data-tag-snapshot="${stage}" transform="translate(${x} 68)">
      <rect width="169" height="143" rx="15" fill="#193e42" stroke="#76968c" stroke-width="1.5"/>
      <svg x="3" y="3" width="163" height="107" viewBox="80 80 210 138" overflow="hidden">
        ${stage !== 'hole' ? wovenStrand(backRibbon,'back-ribbon',true) : ''}
        <use href="#${prefix}-paper"/>
        <circle cx="245" cy="150" r="11" fill="none" stroke="#527a57" stroke-width="2.5"/>
        ${stage !== 'hole' ? wovenStrand(frontRibbon,'front-ribbon',false) : ''}
        ${stage === 'tie' ? knot() : ''}
      </svg>
      <path d="M14 109 H155" stroke="#55746e"/>
      <text x="84.5" y="132" text-anchor="middle" fill="#fff1cd" font-size="21" font-weight="650">${label}</text>
    </g>`).join('')}</g>`;
}

export function tagTable(step) {
  const stage = ['retry', 'done'].includes(step) ? step : 'check';
  const prefix = 'kn-tag-' + stage;
  const tool = `<g data-tag-part="piercing">
    <g transform="translate(245 150)" stroke="#383d3b" stroke-width="2.5" stroke-linejoin="round">
      <path d="M-10 0 V-38 Q-9 -44 0 -45 Q10 -44 10 -38 V0 Q0 7 -10 0Z" fill="#83a3a1"/>
      <path d="M-12 -35 V-66 Q-12 -72 0 -74 Q12 -72 12 -65 V-35 Q0 -29 -12 -35Z" fill="#cc9562"/>
      <path d="M-7 -63 V-41 M-5 -27 V-5" stroke="#f0d9ab" stroke-width="2.3" stroke-linecap="round"/>
      <ellipse cy="0" rx="10" ry="3.4" fill="#435c5c"/>
    </g>
  </g>`;
  return `<svg class="kn-tag-art" data-tag-step="${stage}" viewBox="0 0 600 285" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${prefix}-stock" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#c7e8ad"/><stop offset=".6" stop-color="#9dd39d"/><stop offset="1" stop-color="#78b997"/></linearGradient>
      <radialGradient id="${prefix}-desk"><stop stop-color="#355d5c"/><stop offset="1" stop-color="#1c4146"/></radialGradient>
      <mask id="${prefix}-cut" maskUnits="userSpaceOnUse" x="155" y="75" width="350" height="170"><rect x="155" y="75" width="350" height="170" fill="white"/><circle class="kn-tag-cut" cx="245" cy="150" r="11" fill="black"/></mask>
      <g id="${prefix}-paper">${paper(prefix)}</g>
    </defs>
    <rect width="600" height="285" rx="6" fill="url(#${prefix}-desk)"/>
    <path d="M0 43 Q135 48 242 41 T468 37 M152 258 Q356 249 600 256 M0 222 Q49 225 102 220" stroke="#87b1a4" fill="none" opacity=".15"/>
    <g data-tag-main>
      ${envelope}
      <g transform="rotate(-8 301 152)">
        ${wovenStrand(backRibbon,'back-ribbon',true)}
        <use href="#${prefix}-paper"/>
        <g data-tag-part="hole"><circle cx="245" cy="150" r="11.4" fill="none" stroke="#56845f" stroke-width="2.5"/><path d="M235 153 Q240 166 252 158" fill="none" stroke="#d2eab2" stroke-width="1.7"/></g>
        ${wovenStrand(frontRibbon,'front-ribbon',false)}
        ${knot()}
        ${stage === 'done' ? tool + '<circle class="kn-tag-chad" cx="245" cy="150" r="9" fill="#a6d8a4" stroke="#669779" stroke-width="2"/>' : ''}
        ${stage === 'retry' ? '<path d="M226 139 V132 H234 M255 168 H263 V160" fill="none" stroke="#ffedbb" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
      </g>
    </g>
    ${stage === 'done' ? stillSequence(prefix) : ''}
  </svg>`;
}
