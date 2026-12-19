// Hand-drawn icons for the simplified route map. The two red heart symbols
// represent pumps in ONE heart, with the active side accented on each.
const icon = (art,name='') => '<svg class="'+name+'" aria-hidden="true" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>';
export const courier=icon(`
  <path d="M33 68C13 58 3 69 3 81L15 77 13 90Q35 86 44 73" fill="#ffbc36" stroke="#60203e" stroke-width="3"/>
  <path d="M23 48C9 28 5 27 2 28M26 40Q14 18 9 17" stroke="#ffe796" stroke-linecap="round" stroke-width="5" fill="none"/>
  <g transform="rotate(-13 51 51)" stroke-linejoin="round">
    <ellipse cx="53" cy="53" rx="42" ry="36" fill="#b52448" stroke="#561835" stroke-width="3"/>
    <ellipse cx="53" cy="46" rx="42" ry="33" fill="#ff5b55" stroke="#681337" stroke-width="3"/>
    <ellipse cx="54" cy="48" rx="29" ry="22" fill="#eb2c49"/>
    <path d="M21 37Q30 19 50 20" fill="none" stroke="#ffb793" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="27" cy="59" rx="8" ry="4" fill="#ff9e83"/>
    <ellipse cx="86" cy="57" rx="6" ry="4" fill="#ff9e83"/>
    <g stroke="#4b112a" stroke-width="2.5" fill="#fffbe9">
      <ellipse cx="42" cy="43" rx="13" ry="15"/><ellipse cx="73" cy="42" rx="13" ry="15"/>
    </g>
    <g fill="#201d39"><ellipse cx="46" cy="45" rx="7" ry="10"/><ellipse cx="77" cy="44" rx="7" ry="10"/>
      <path d="M48 59Q59 63 70 57Q66 76 54 68Q50 66 48 59Z"/></g>
    <path d="M53 66Q61 61 66 65Q60 72 53 66Z" fill="#ffad98"/>
    <circle cx="44" cy="40" r="3.5" fill="white"/><circle cx="75" cy="39" r="3.5" fill="white"/>
  </g>
`,'bo-courier');
const lungs=icon(`
  <path d="M32 21C14 28 2 60 6 81Q8 96 37 83Q47 80 46 62V41Q44 14 32 21M68 21C86 28 98 60 94 81Q92 96 63 83Q53 80 54 62V41Q56 14 68 21" fill="#ff927b" stroke="#89354b" stroke-width="4"/>
  <path d="M11 65Q14 45 29 32M90 65Q86 45 71 32" fill="none" stroke="#ffd0a6" stroke-width="5" stroke-linecap="round"/>
  <path d="M50 7V38L25 57M50 38L75 57" stroke="#6b4850" stroke-width="12" fill="none" stroke-linecap="round"/>
  <path d="M50 7V38L25 57M50 38L75 57" stroke="#fff4ce" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M25 55L19 72M75 55L81 72M33 51L34 68M67 51L66 68" stroke="#fff4ce" stroke-width="4" stroke-linecap="round"/>
`);
const heart=left=>icon(`
  <path d="M71 46C89 21 58 -3 50 21L45 41M35 35V13M61 40L82 19" stroke="#742c4d" stroke-width="15" fill="none" stroke-linecap="round"/>
  <path d="M71 46C89 21 58 -3 50 21L45 41" stroke="#ff775b" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M35 35V13M61 40L82 19" stroke="#83c8e8" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M51 32C25 14 4 32 10 55Q14 75 53 93L66 64Z" fill="${left?'#91365b':'#ff5c59'}" stroke="#522544" stroke-width="4"/>
  <path d="M51 32C68 20 92 35 90 57Q89 73 53 93Q64 66 51 32Z" fill="${left===false?'#91365b':'#ff5c59'}" stroke="#522544" stroke-width="4"/>
  <path d="M19 43Q23 34 34 35" fill="none" stroke="#ffbeb0" stroke-width="5" stroke-linecap="round"/>
  ${(left===null?[34,72]:[left?72:34]).map(x=>`<ellipse cx="${x}" cy="56" rx="10" ry="12" fill="#ffcb5b" stroke="#fff3c6" stroke-width="4"/>`).join('')}
`);
export const wholeHeart=heart(null);
const brain=icon(`
  <path d="M42 60L51 89H64L57 55" stroke="#87324d" stroke-width="4" fill="#f79979"/>
  <path d="M23 72C9 68 1 45 13 37Q13 20 31 21C38 8 58 10 65 17Q84 14 85 35C100 44 98 62 85 66Q75 81 59 70Q46 75 37 68Z" fill="#ff9d92" stroke="#813353" stroke-width="5"/>
  <path d="M31 21Q23 30 34 41M65 17Q54 23 63 34M86 36Q75 28 65 42Q54 50 62 62M26 64Q17 49 35 46Q50 41 44 28M32 56Q41 52 49 66M72 46Q83 44 79 59" fill="none" stroke="#b54763" stroke-width="5" stroke-linecap="round"/>
`);
const arm=icon(`
  <path d="M5 62L26 79Q37 91 51 77L88 40Q94 32 86 29L67 46 88 22Q88 11 77 16L56 38 73 13Q73 2 62 8L45 33 55 15Q53 7 44 11L24 41 23 25Q15 15 11 25L10 50Z" fill="#fcb882" stroke="#a24a4d" stroke-width="4"/>
  <path d="M20 56Q30 40 44 49M50 56L36 69" stroke="#f17969" stroke-width="5" fill="none" stroke-linecap="round"/>
`);
const leg=icon(`
  <path d="M44 7H76L68 55Q75 67 67 79Q62 87 36 83L12 84Q3 82 9 69L38 55Z" fill="#fbad82" stroke="#813450" stroke-width="4"/>
  <path d="M45 18Q34 34 44 53Q52 60 57 36L63 15Z" fill="#e53e48" stroke="#9f4543" stroke-width="2"/>
  <path d="M15 64L36 52 50 62Q56 66 69 56Q83 72 68 83H7Q2 68 15 64" fill="#52dabe" stroke="#185867" stroke-width="4"/>
  <path d="M8 77H71M23 60L30 68M33 56L38 64" fill="none" stroke="#fff9d7" stroke-width="5"/>
`);
export function organIcon(station,organ) {
  return [lungs,heart(true),{brain,arm,leg}[organ],heart(false)][station];
}
