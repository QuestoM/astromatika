// These are observations in the direction of the scrubber. Continuous
// variables (light, volume, effort…) are not discrete medical stages.
export const inBetween={
  itch:'קצות עצבים מגיבים',sweat:'טיפה יוצאת מהעור',sleep:'האור נחלש',memory:'מתרגלות שוב',
  volume:'הצליל מתחזק',balance:'הראש מתחיל להסתובב',sugar:'חיידקים מייצרים חומצה',brush:'סיבים מסירים רובד',
  pupil:'האור מתחזק',blink:'העפעפיים נסגרים',smell:'חלקיקים עולים באף',sneeze:'קצות עצבים מגיבים',
  breath:'הסרעפת יורדת',hiccup:'הסרעפת מתכווצת',pulse:'מתחילות לרוץ',blood:'חמצן עובר לשריר',
  digestion:'בקיבה',hunger:'הקיבה מתמלאת',elbow:'שריר מתקצר',effort:'המאמץ גובר',joint:'מתחילות לשבת',
  reflex:'אות לחוט השדרה',touch:'לחץ על העור',cut:'טסיות מצטופפות',dry:'יותר מים חומקים',
  flake:'תאים נפרדים יחד',cream:'קרם נמרח על העור',sun:'השמשייה מתקרבת',wax:'תאי עור נעים החוצה',
  pressure:'הלחץ בחוץ עולה',runny:'גרגר נלכד בריר',stuffy:'הרקמה משתנה',pins:'הראש מתרומם',
  chill:'שריר רועד',goose:'שריר זעיר מושך',wrinkle:'כלי הדם צרים יותר',voice:'המיתרים מתקרבים',
  tears:'בפינת העין',focus:'העדשה מתעגלת',loose:'השורש מתקצר',growl:'דופן המעי מתכווצת',
  freeze:'אות נע מהחך',
};
export function filmShots(tour,render){
  const labels=[tour.from,inBetween[tour.id],tour.to];
  return labels.map((label,i)=>{
    // Separate SVG documents keep each frame's gradients, masks and clips local.
    const frame=render(i/2,i);
    return {label,url:'data:image/svg+xml,'+encodeURIComponent(frame),alt:frame.match(/aria-label="([^"]+)"/)[1]};
  });
}
const layouts=[[2,0,1],[1,0,2],[1,2,0],[2,1,0],[0,2,1]];
export function editFilm(el,tour,render,speak,playAgain) {
  const frames=filmShots(tour,render);
  const order=layouts[Math.floor(Math.random()*layouts.length)];
  el.innerHTML=`<div class="bf-copy"><h2 tabindex="-1">${tour.title} · מה קרה קודם?</h2><p role="status"></p></div>
    <div class="bf-strip">${order.map(i=>{
      const {url,alt,label}=frames[i];
      return `<button data-shot="${i}" aria-label="${label}. ${alt}"><img alt="" src="${url}"><strong>${label}</strong><b></b></button>`;
    }).join('')}</div>
    <div class="bf-bottom"><button class="ba-quiet" data-play-film>לצפות שוב בהדמיה</button></div>`;
  const strip=el.querySelector('.bf-strip'),again=el.querySelector('[data-play-film]');
  const shots=Array.from(strip.children);
  let expected=0;
  function say(code,text){
    el.querySelector('p').textContent=text;
    speak('body-tour-rewind'+code);
  }
  // A chosen picture slides into its place, so the strip itself shows the
  // order found so far. The pictures that still wait keep their own order.
  function place(shot){
    const from=new Map(shots.map(b=>[b,b.getBoundingClientRect()]));
    strip.insertBefore(shot,strip.children[expected-1]);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    for(const b of shots){
      const old=from.get(b),now=b.getBoundingClientRect(),x=old.x-now.x,y=old.y-now.y;
      if(x||y)b.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:340,easing:'ease-in-out'});
    }
  }
  say('','ערבבתי שלוש תמונות מההדמיה. לחצי עליהן לפי הסדר שבו ראית אותן, מההתחלה ועד הסוף.');
  el.querySelector('h2').focus({preventScroll:true});
  for(const shot of shots)shot.onclick=()=>{
    if(expected===3){if(+shot.dataset.shot===0)playAgain();return;}
    shots.forEach(b=>b.classList.remove('bf-miss'));
    if(+shot.dataset.shot!==expected){
      shot.classList.add('bf-miss');
      say('-wrong','רגע, משהו קפץ קדימה. אפשר לחזור להדמיה ולחפש מה השתנה בין התמונות.');
      return;
    }
    shot.querySelector('b').textContent=String(++expected);
    shot.disabled=true;
    place(shot);
    if(expected===3){
      shots.find(b=>b.dataset.shot==='0').disabled=false;
      again.textContent='לצפות ברצף';
      again.className='ba-next';
      again.focus({preventScroll:true});
      say('-ok','מצאנו את הסדר! לחצי על התמונה הראשונה ותראי איך הכול מתחיל מחדש.');
    }else {
      strip.querySelector('button:not(:disabled)').focus({preventScroll:true});
      say('-continue','ומה מופיע עכשיו? בחרי את התמונה הבאה.');
    }
  };
}
