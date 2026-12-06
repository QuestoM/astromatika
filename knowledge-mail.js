// The rubber die and the impression reference one outline. The moving tool's
// origin is its contact point, in the same coordinates as the ink and paper.
let serial = 0;
export function mailTable(scene, step) {
  const inked = scene === 'stamp-ink';
  const phase = inked ? 'hit' : ['try', 'miss'].includes(step) ? step : 'show';
  const key = 'kn-post-' + (++serial) + '-';
  const paint = name => 'url(#' + key + name + ')';
  const star = '#' + key + 'star';
  return `<svg class="kn-mail-scene" data-mail-phase="${phase}" viewBox="0 0 600 285"
    xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <path id="${key}star" d="M0 -21 6.3 -7.1 21.2 -5.9 10.1 4.4 13.4 19.6 0 11.8 -13.4 19.6 -10.1 4.4 -21.2 -5.9 -6.3 -7.1Z" stroke-linejoin="round"/>
      <linearGradient id="${key}desk" x2=".85" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#346567"/><stop offset="1" stop-color="#193d43"/></linearGradient>
      <linearGradient id="${key}paper" x2="0" y2="1"><stop stop-color="#fff8df"/><stop offset="1" stop-color="#ead4aa"/></linearGradient>
      <linearGradient id="${key}wood"><stop stop-color="#794332"/><stop offset=".17" stop-color="#ae6340"/><stop offset=".39" stop-color="#ebb67a"/><stop offset=".53" stop-color="#eac195"/><stop offset=".76" stop-color="#bc7951"/><stop offset="1" stop-color="#7e4936"/></linearGradient>
      <linearGradient id="${key}brass"><stop stop-color="#987044"/><stop offset=".27" stop-color="#d6af6c"/><stop offset=".51" stop-color="#ffdf97"/><stop offset="1" stop-color="#ab7c4b"/></linearGradient>
      <linearGradient id="${key}ink" x2="1" y2=".8"><stop stop-color="#a273ac"/><stop offset=".48" stop-color="#8b519a"/><stop offset="1" stop-color="#693d83"/></linearGradient>
      <pattern id="${key}cloth" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h2m1 2h1" stroke="#e6c4dd" stroke-opacity=".33" stroke-width=".85"/></pattern>
      <pattern id="${key}airmail" width="36" height="30" patternUnits="userSpaceOnUse">
        <path d="M-8 30 8 0h8L0 30m28 0L44 0h8L36 30" fill="#bd625c"/><path d="m10 30 16-30h7L17 30" fill="#3b8891"/>
      </pattern>
    </defs>
    <rect width="600" height="285" rx="18" fill="${paint('desk')}"/>
    <g fill="none" stroke="#89b0a5" opacity=".39">
      <rect x="9" y="8" width="582" height="268" rx="12" stroke-dasharray="3 4"/>
      <path d="M22 241v19h20m-13-11h7m526 0h7m-10 11h19v-19" stroke-width="1.9"/>
    </g>
    <!-- The front of the envelope lies flat, with airmail strips on its edges. -->
    <path d="M225 146 551 146 574 253 202 253Z" fill="#0e2e35" opacity=".38" transform="translate(1 6)"/>
    <path d="M226 145Q226 143 230 143H548Q551 143 552 146L574 248Q575 252 570 253H207Q203 253 204 250Z"
      fill="${paint('paper')}" stroke="#8c775d" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="m227 145 323 0 1 5H226zM206 245h366l1 5H205z" fill="${paint('airmail')}" opacity=".9"/>
    <g fill="none" stroke="#b5a487" stroke-linecap="round">
      <path d="M267 199h86m-88 10h98m-100 10h66" stroke-width="2.4"/>
      <path d="M514 173h12l4 14m-21 24h-12" opacity=".72"/>
    </g>
    <g fill="#c99b5b" opacity=".75"><circle cx="256" cy="174" r="5"/><path d="M249 178q10 0 16-8" fill="none" stroke="#ae8453" stroke-width="2"/></g>
    ${inked ? `<g transform="translate(461 185)">
      <use class="kn-mail-print" data-mail-part="print" href="${star}" transform="scale(1 .68)" fill="#764094" stroke="#683984" stroke-width="1"/>
    </g>` : ''}
    <!-- A real, open pad: the tinted felt sits inside a recessed brass tray. -->
    <g data-mail-part="pad" transform="translate(123 203)">
      <ellipse cy="24" rx="74" ry="11" fill="#0b292e" opacity=".45"/>
      <path d="M-61 -12 -48 -36Q-45 -42 -38 -41L45 -34Q51 -33 49 -28L35 -6Z"
        fill="#315858" stroke="#25383b" stroke-width="2.5"/>
      <path d="m-53 -15 10-20q2-3 7-3l77 7-10 19" fill="none" stroke="#a5aa86" stroke-width="2"/>
      <path d="M-64 -3Q-64 -7 -58 -9L48 -10Q54 -11 58 -7L66 10v8q0 6-8 7H-59q-9 0-9-7v-9Z"
        fill="#495554" stroke="#29383a" stroke-width="2.4"/>
      <path d="M-57 -16H50q5 0 7 5l9 18q2 5-5 5H-63q-6 0-5-4l6-19q1-5 5-5Z"
        fill="${paint('brass')}" stroke="#665143" stroke-width="1.8"/>
      <defs><path id="${key}felt" d="M-52 -13H46q5 0 6 4l6 12q1 4-5 4H-57q-5 0-4-3l4-13q1-4 5-4Z"/></defs>
      <use href="#${key}felt" fill="${paint('ink')}"/><use href="#${key}felt" fill="${paint('cloth')}"/>
      <path d="M-61 16h119" stroke="#95a29a" stroke-width="1.4"/><rect x="-10" y="17" width="19" height="6" rx="2" fill="#cda86c"/>
    </g>
    <g class="kn-mail-still-route" fill="none" stroke="#e9cf91" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 7">
      <path d="M145 164q77-47 157-51m69 9q50 15 74 42"/><path d="m435 161 10 4-1-11" stroke-dasharray="none"/>
    </g>
    <g data-mail-part="tool" class="kn-mail-tool" transform="translate(282 120)">
      <g class="kn-mail-grip" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-15-31q9-9 8-23c-1-10-13-14-16-25-5-15 7-27 23-27s28 11 24 26c-3 12-16 16-17 26S9-39 16-31Z"
          fill="${paint('wood')}" stroke="#583d37" stroke-width="2.6"/>
        <path d="M-14-86q-3-11 11-15m1 7q-10 11-3 20t4 15" fill="none" stroke="#ffe4ab" opacity=".62" stroke-width="2"/>
        <ellipse cy="-34" rx="16" ry="4.5" fill="#ba9260" stroke="#6f523d" stroke-width="1.7"/>
        <path d="M-16-34q16 5 32 0v7q-16 5-32 0Z" fill="${paint('brass')}" stroke="#795e43" stroke-width="1.5"/>
        <path d="M-38-18q1-9 18-12 21-5 40 0 16 2 18 12v9h-76Z" fill="${paint('wood')}" stroke="#583d37" stroke-width="2.5"/>
        <path d="M-32-18q26-7 62-1" stroke="#f0c991" stroke-width="2" fill="none"/>
        <path d="M-37-11q37 6 74 0v8q0 3-5 4h-65q-4-1-4-4Z" fill="#644954" stroke="#49353e" stroke-width="2"/>
        <g class="kn-mail-die">
          <ellipse rx="36" ry="16" fill="#8d6871" stroke="#483941" stroke-width="2.5"/>
          <ellipse rx="31" ry="12.7" fill="#745762" stroke="#b38b94" stroke-width="1.2"/>
          <g transform="scale(1 .68)">
            <use href="${star}" data-mail-part="face" fill="#d7a39d" stroke="#523c49" stroke-width="2.2"/>
            <use href="${star}" class="kn-mail-ink" data-mail-part="ink" fill="#764094" stroke="#683984" stroke-width="1.4"/>
          </g>
        </g>
      </g>
    </g>
  </svg>`;
}
