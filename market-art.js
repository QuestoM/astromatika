// Small vector sprites share highlights and silhouettes across the stall,
// the basket and the illustrated route selectors. All weights are schematic.
export const marketArt = `<svg class="mk-defs" width="0" height="0" aria-hidden="true"><defs>
<radialGradient id="mk-red" cx=".33" cy=".24" r=".75"><stop stop-color="#ffb28e"/><stop offset=".36" stop-color="#fa5644"/><stop offset=".79" stop-color="#de2e31"/><stop offset="1" stop-color="#a41c2e"/></radialGradient>
<radialGradient id="mk-citrus" cx=".3" cy=".25" r=".76"><stop stop-color="#ffe899"/><stop offset=".49" stop-color="#ffae19"/><stop offset=".84" stop-color="#fc7b12"/><stop offset="1" stop-color="#d95709"/></radialGradient>
<radialGradient id="mk-green" cx=".28" cy=".22" r=".8"><stop stop-color="#fffaad"/><stop offset=".5" stop-color="#ced947"/><stop offset=".85" stop-color="#8cbe35"/><stop offset="1" stop-color="#5b942e"/></radialGradient>
<linearGradient id="mk-leaf" x2=".95" y2=".3"><stop stop-color="#358b40"/><stop offset="1" stop-color="#9ece36"/></linearGradient>
<linearGradient id="mk-silver" x2=".9" y2="1"><stop stop-color="#fff"/><stop offset=".4" stop-color="#e9eef6"/><stop offset=".55" stop-color="#abbacb"/><stop offset="1" stop-color="#e4e7ed"/></linearGradient>
<linearGradient id="mk-gold" x2="1" y2="1"><stop stop-color="#fffddb"/><stop offset=".3" stop-color="#ffdf6b"/><stop offset=".7" stop-color="#eaaa36"/><stop offset="1" stop-color="#ffea8e"/></linearGradient>
<g id="mk-stem"><path d="M50 33Q46 21 54 7" fill="none" stroke="#70391e" stroke-width="5" stroke-linecap="round"/>
<path d="M50 21Q59 0 84 10Q73 30 50 21" fill="url(#mk-leaf)" stroke="#326436" stroke-width="1.7"/><path d="M52 21L73 13" stroke="#397834" stroke-width="1.8"/></g>
<g id="mk-apple"><path d="M50 29C18 11 -4 40 14 72Q28 101 49 91Q70 104 86 72C105 31 78 14 50 29Z" fill="url(#mk-red)" stroke="#9f2b27" stroke-width="2.4"/>
<path d="M36 29Q48 38 61 29" fill="none" stroke="#a4221c" stroke-width="2.4"/>
<use href="#mk-stem"/>
<path d="M18 51Q18 32 33 34Q21 41 18 51" fill="#fff5c4"/><circle cx="17" cy="55" r="2.6" fill="#fff5c4"/>
<path d="M66 82Q83 70 85 49" fill="none" stroke="#ff9974" stroke-width="2.2" opacity=".6"/></g>
<g id="mk-orange"><circle cx="50" cy="56" r="39" fill="url(#mk-citrus)" stroke="#cd611d" stroke-width="2.5"/>
<use href="#mk-stem" transform="translate(0 -1) scale(1 .79)"/>
<path d="M21 42Q24 27 38 27" fill="none" stroke="#fff4c0" stroke-width="6" stroke-linecap="round"/>
<g fill="#b94000" opacity=".42"><circle cx="69" cy="55" r="1.6"/><circle cx="75" cy="65" r="2"/><circle cx="66" cy="69" r="1.2"/><circle cx="49" cy="82" r="1.4"/><circle cx="58" cy="75" r="1.5"/><circle cx="38" cy="74" r="1.8"/></g></g>
<g id="mk-pear"><use href="#mk-stem" transform="translate(0 -4)"/>
<path d="M50 20C33 18 36 37 26 45C-15 100 106 116 80 54C68 38 72 18 50 20Z" fill="url(#mk-green)" stroke="#638329" stroke-width="2.4"/>
<path d="M26 69Q25 57 34 49" fill="none" stroke="#fef9b4" stroke-width="6" stroke-linecap="round"/>
<g fill="#8c6b25" opacity=".7"><circle cx="60" cy="79" r="1.6"/><circle cx="65" cy="65" r="1.3"/><circle cx="63" cy="40" r="1.6"/><circle cx="39" cy="76" r="1.4"/></g></g>
<g id="mk-coin"><circle cx="50" cy="54" r="43" fill="#6f8290" stroke="#334a5a" stroke-width="2"/>
<circle cx="50" cy="49" r="43" fill="url(#mk-silver)" stroke="#4d5d71" stroke-width="2"/>
<circle cx="50" cy="49" r="36.5" stroke="#8497a7" stroke-width="1.8" fill="none"/><circle cx="50" cy="49" r="39.5" stroke="#f7f9fd" stroke-width="2" stroke-dasharray="2 4" fill="none"/>
<path d="M29 63Q19 51 29 35M71 63Q81 51 71 35" fill="none" stroke="#7c919a" stroke-width="2"/>
<path d="M17 27V11M9 19H25" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
</defs></svg>`;

export function illustration({art,count,price}) {
  let svg;
  const draw=(x,y,s,r=0)=>`<use href="#mk-${art}" transform="translate(${x} ${y}) scale(${s}) rotate(${r} 50 50)"/>`;
  if (art==='coin') {
    svg=draw(0,0,1)+(price===2?'<circle cx="50" cy="49" r="31" fill="url(#mk-gold)"/>':'')+
      `<text x="50" y="64" fill="#293c54" font-weight="800" font-size="46" text-anchor="middle">${price}</text>`;
  } else if(count===1) svg=draw(0,0,1);
  else {
    const rows = count<=3 ? [] : [count-3];
    rows.push(Math.min(count,3));
    svg='<path d="M4 51L17 29H83L96 51V83H4Z" fill="#89512f"/>';
    rows.forEach((qty,row)=>{
      const size=qty===3 ? .34 : .43;
      for(let j=0;j<qty;j++){
        svg+=draw(50+(j-qty/2)*size*98, row===rows.length-1 ? 58-size*75 : 32-size*75,size, (j%2 ? -1:1)*11);
      }
    });
    svg+='<g stroke="#914521" stroke-width="2"><path d="M4 53H96L90 87H9Z" fill="#935529"/><rect x="2" y="52" width="96" height="15" rx="3" fill="#ffc069"/><rect x="5" y="70" width="90" height="15" rx="3" fill="#efa352"/></g><path d="M16 58H58M38 75H82" stroke="#ffe5aa" stroke-width="2"/><path d="M10 60H11M89 60H90M13 77H14M86 77H87" stroke="#96552c" stroke-width="4" stroke-linecap="round"/>';
  }
  return `<svg class="mk-art" viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="92" rx="40" ry="6" fill="#40240b" opacity=".22"/>${svg}</svg>`;
}
