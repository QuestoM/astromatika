// These are observations in the direction of the scrubber. Continuous
// variables (light, volume, effort…) are not discrete medical stages.
export const inBetween={
  itch:'קצות עצבים מגיבים',sweat:'טיפה יוצאת מהעור',sleep:'האור נחלש',memory:'מתרגלות שוב',
  volume:'הצליל מתחזק',balance:'הנוזל נשאר מאחור',sugar:'חיידקים מייצרים חומצה',brush:'סיבים מסירים רובד',
  pupil:'האור מתחזק',blink:'העפעפיים נסגרים',smell:'חלקיקים עולים באף',sneeze:'האוויר משנה כיוון',
  breath:'הסרעפת יורדת',hiccup:'רגע לפני הכיווץ',pulse:'מתחילות לרוץ',blood:'חמצן עובר לשריר',
  digestion:'בקיבה',hunger:'הקיבה מתמלאת',elbow:'שריר מתקצר',effort:'המאמץ גובר',joint:'מתחילות לשבת',
  reflex:'אות לחוט השדרה',touch:'לחץ על העור',cut:'טסיות מצטופפות',dry:'יותר מים חומקים',
  flake:'תאים נפרדים יחד',cream:'קרם נמרח על העור',sun:'השמשייה נפתחת',wax:'תאי עור נעים החוצה',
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
    <div class="bf-bottom"><button data-back>לחזור לסיור</button><button class="ba-next" data-play-film>להדמיה</button></div>`;
  const shots=Array.from(el.querySelectorAll('[data-shot]'));
  let expected=0;
  function say(code,text){
    el.querySelector('p').textContent=text;
    speak('body-tour-rewind'+code);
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
    if(expected===3){
      for(const b of shots){
        b.style.order=b.dataset.shot;
        if(b.dataset.shot==='0')b.disabled=false;
      }
      el.querySelector('[data-play-film]').textContent='לצפות ברצף';
      say('-ok','מצאנו את הסדר! לחצי על התמונה הראשונה ותראי איך הכול מתחיל מחדש.');
    }else say('-continue','ומה מופיע עכשיו? בחרי את התמונה הבאה.');
  };
}
