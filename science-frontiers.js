import { sky, orb, line, text, roundBox, arrow } from './space-art.js';

const gold = '#ffca76',
  mint = '#81e1cf',
  ink = '#192f43',
  white = '#f6f3ea';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const fmt = (v, d = 1) => Number(v.toFixed(d)).toString();
const select = (id, label, values, labels, initial) => ({
  id,
  label,
  min: Math.min(...values),
  max: Math.max(...values),
  step: values.some((v) => !Number.isInteger(v)) ? 0.5 : 1,
  value: initial,
  options: values.map((value, i) => ({ value, label: labels[i] })),
});
const ch = (setup, target, task, predict, choices, answer, why, hint) => ({
  setup,
  target,
  task,
  predict,
  choices,
  answer,
  why,
  hint,
});
const textbook = (section) => 'https://openstax.org/books/college-physics-2e/pages/' + section;

const contactTime = 1.6,
  cartWidth = 54,
  trackScale = 62,
  contactX = 380;
export function collisionValues(p, t) {
  const time = Math.max(0, t),
    hit = time >= contactTime,
    m = p.mass;
  const va = hit ? (p.stick ? 1 / (1 + m) : (1 - m) / (1 + m)) : 1;
  const vb = hit ? (p.stick ? va : 2 / (1 + m)) : 0;
  const a = hit ? (time - contactTime) * va : time - contactTime;
  const b = hit ? (time - contactTime) * vb : 0;
  // Positions are the two facing bumpers. The car bodies meet exactly there.
  return {
    a,
    b,
    va,
    vb,
    momentum: va + m * vb,
    kinetic: (va ** 2 + m * vb ** 2) / 2,
    centerA: contactX - cartWidth / 2 + a * trackScale,
    centerB: contactX + cartWidth / 2 + b * trackScale,
  };
}
function cart(ctx, x, y, c, m) {
  roundBox(ctx, x - 27, y - 23, 54, 24, 6, c, '#f2d9a9');
  // The load on the cart is as tall as its mass. Its value is on the name above.
  roundBox(ctx, x - 17, y - 25 - 14 * Math.sqrt(m), 34, 14 * Math.sqrt(m) + 2, 4, '#253c50', c);
  for (const dx of [-18, 18]) {
    orb(ctx, x + dx, y + 3, 6, '#15202b');
    orb(ctx, x + dx, y + 3, 2, gold);
  }
}
const collide = {
  id: 'collision',
  title: 'המפגש על המסילה',
  concept: 'תנע והתנגשויות',
  intro: 'עגלה נעה פוגשת עגלה נחה. עקבי אחרי שתיהן.',
  controls: [
    select('mass', 'המסה של עגלת הזהב', [0.5, 1, 2], ['חצי ק״ג', '1 ק״ג', '2 ק״ג'], 1),
    select('stick', 'סוג הפגוש', [0, 1], ['קפיצי אידיאלי', 'נצמד'], 0),
  ],
  duration: 5,
  readout(p, t) {
    const a = collisionValues(p, t);
    return 'מהירות הטורקיז ' + fmt(a.va, 2) + ' מ׳/ש׳ · הזהב ' + fmt(a.vb, 2) + ' מ׳/ש׳';
  },
  draw(ctx, p, t) {
    sky(ctx, '#19324b', '#173d43');
    const a = collisionValues(p, t);
    ctx.save();
    ctx.setLineDash([7, 6]);
    line(ctx, contactX, 174, contactX, 238, '#accbd1', 2);
    ctx.restore();
    for (let j = -4; j <= 5; j++) {
      const x = 380 + j * 62;
      line(ctx, x, 245, x, 255, '#bdd3ce', 1);
      text(ctx, String(j), x, 274, '#c5d4ce', 14);
    }
    line(ctx, 72, 242, 735, 242, '#aaa599', 6);
    line(ctx, 72, 235, 735, 235, gold, 2);
    cart(ctx, a.centerA, 228, mint, 1);
    cart(ctx, a.centerB, 228, gold, p.mass);
    for (const [x, v, col, y] of [
      [a.centerA, a.va, mint, 158],
      [a.centerB, a.vb, gold, 104],
    ])
      if (Math.abs(v) > 0.01) arrow(ctx, x, y, x + v * 53, y, col, 4);
      else orb(ctx, x, y, 4, col);
    const within = x => Math.max(128, Math.min(672, x));
    text(ctx, 'עגלת הטורקיז · 1 ק״ג', within(a.centerA), 130, mint, 20);
    text(ctx, 'עגלת הזהב · ' + fmt(p.mass) + ' ק״ג', within(a.centerB), 76, gold, 20);
    text(ctx, t < contactTime ? 'לפני המפגש' : 'אחרי המפגש', 172, 36, white, 23);
    text(ctx, 'תנע כולל ' + fmt(a.momentum, 2) + ' ק״ג·מ׳/ש׳', 400, 334, white, 21);
    text(ctx, 'אנרגיית תנועה כוללת ' + fmt(a.kinetic, 3) + ' ג׳ול', 400, 364, mint, 18);
    text(ctx, 'מטרים על המסילה', 400, 302, '#a9c5bd', 16);
  },
  fact: {
    text: 'במפגש שבו העגלות נצמדות נשמר התנע הכולל. חלק מאנרגיית התנועה הופך לחום ולעיוות.',
    source: 'OpenStax · התנגשויות',
    url: textbook('8-5-inelastic-collisions-in-one-dimension'),
  },
  modelNote:
    'מסילה אופקית ללא חיכוך. מסת עגלת הטורקיז קילוגרם אחד והיא נעה ימינה במטר לשנייה. מהירות שלילית מציינת תנועה שמאלה.',
  challenges: [
    ch(
      { mass: 1, stick: 0 },
      { stick: 1 },
      'בחרי פגוש נצמד.',
      'אחרי המפגש, איך ינועו העגלות?',
      ['ביחד', 'בכיוונים הפוכים'],
      0,
      'הפגוש מחבר אותן לגוף אחד. המהירות המשותפת היא חצי מטר לשנייה.',
      'חשבי מה קורה לשני גופים שמחוברים.',
    ),
    ch(
      { mass: 1, stick: 0 },
      { mass: 2 },
      'הוסיפי משקולת לעגלת הזהב עד שמסתה הכוללת תהיה שני קילוגרם.',
      'לאן תנוע עגלת הטורקיז אחרי המפגש?',
      ['ימינה', 'שמאלה', 'תישאר במנוחה'],
      1,
      'בהתנגשות קפיצית מול עגלה כבדה ונחה, העגלה הקלה ניתרת לאחור.',
      'העגלה שבאה משמאל עכשיו קלה מהעגלה שמולה.',
    ),
    ch(
      { mass: 2, stick: 0 },
      { mass: 1 },
      'בחרי עגלת זהב של 1 ק״ג.',
      'מה תעשה עגלת הטורקיז אחרי הפגיעה?',
      ['תיעצר', 'תאיץ ימינה', 'תנוע שמאלה'],
      0,
      'שתי מסות שוות מחליפות מהירויות בהתנגשות קפיצית ישרה.',
      'לפני המגע רק עגלה אחת נעה.',
    ),
    ch(
      { mass: 0.5, stick: 1 },
      { mass: 2 },
      'השאירי את הפגוש הנצמד והעלי את מסת עגלת הזהב מחצי קילוגרם לשני קילוגרם.',
      'אחרי שהעגלות נצמדו, איך תשתנה מהירותן המשותפת לעומת הניסוי בעגלה הקלה?',
      ['תגדל', 'תישאר זהה', 'תקטן'],
      2,
      'אותו תנע מתחלק עכשיו על גוש בעל מסה גדולה יותר.',
      'לעגלה הנחה לא נוסף תנע לפני המפגש.',
    ),
  ],
};

export function floatValues(p, t) {
  const h = 0.15,
    g = 9.81,
    bottom = 0.48;
  let y = -0.06,
    v = 0;
  const n = Math.ceil(Math.max(0, t) * 180),
    dt = n ? t / n : 0;
  for (let i = 0; i < n; i++) {
    const wet = clamp(y / h, 0, 1);
    const acceleration = g * (1 - (p.fluid * wet) / p.block) - v * (wet ? 6 : 0.05);
    v += acceleration * dt;
    y += v * dt;
    if (y > bottom) {
      y = bottom;
      if (v > 0) v = 0;
    }
  }
  const sub = clamp(y / h, 0, 1),
    grounded = y === bottom && v === 0;
  const weight = p.block * h ** 3 * g,
    buoyant = p.fluid * h ** 3 * sub * g;
  return {
    y,
    v,
    sub,
    bottom: grounded,
    weight,
    buoyant,
    normal: grounded ? Math.max(0, weight - buoyant) : 0,
  };
}
const buoyancy = {
  id: 'buoyancy',
  title: 'רציף הציפה',
  concept: 'צפיפות וציפה',
  intro: 'אותה קובייה יכולה לצוף או לשקוע. החליפי את החומר שבמכל.',
  controls: [
    select(
      'block',
      'צפיפות הקובייה',
      [600, 900, 1100],
      ['600 ק״ג/מ״ק', '900 ק״ג/מ״ק', '1,100 ק״ג/מ״ק'],
      900,
    ),
    select('fluid', 'הנוזל', [1000, 1200], ['מים', 'תמיסת מלח צפופה'], 1000),
  ],
  duration: 5,
  readout(p, t) {
    const v = floatValues(p, t);
    return Math.round(v.sub * 100) + '% מנפח הקובייה שקועים' + (v.bottom ? ' · על הקרקעית' : '');
  },
  draw(ctx, p, t) {
    sky(ctx, '#162f44', '#164651');
    const f = floatValues(p, t),
      surface = 155,
      scale = (350 - surface) / 0.48,
      h = 0.15 * scale,
      b = surface + f.y * scale;
    roundBox(ctx, 190, 72, 420, 285, 14, '#163646', '#8fb9bb');
    ctx.fillStyle = '#348494';
    ctx.fillRect(193, surface, 414, 350 - surface);
    for (let j = 0; j < 5; j++) line(ctx, 204, 185 + j * 34, 605, 185 + j * 34, '#8bcccb36', 1);
    roundBox(ctx, 400 - h / 2, b - h, h, h, 3, '#d69a53', '#ffe5a1');
    for (let stripe = 1; stripe < 5; stripe++) {
      const mark = b - h * stripe / 5;
      line(ctx, 402 - h / 2, mark, 398 + h / 2, mark, '#775231', 2);
    }
    line(ctx, 194, surface, 607, surface, '#a1eee0', 3);
    if (f.sub > 0) arrow(ctx, 454, b - h / 2, 454, b - h / 2 - 1.55 * f.buoyant, mint, 4);
    arrow(ctx, 343, b - h / 2, 343, b - h / 2 + 1.55 * f.weight, gold, 4);
    // Each force is named beside its arrow. The plate keeps the word clear of the water.
    const forceName = (name, x, width, y, color) => {
      roundBox(ctx, x - width / 2, y - 15, width, 30, 9, '#12303ce0');
      text(ctx, name, x, y + 1, color, 19);
    };
    forceName('משקל', 289, 80, b - h / 2 + 17, gold);
    if (f.sub > 0) forceName('כוח ציפה', 521, 104, Math.max(54, b - h / 2 - 18), mint);
    // A magnified face is easier to read than subpixel stripes on a phone.
    // Only the submerged part is tinted, using the same displacement as the tank.
    roundBox(ctx, 627, 81, 149, 184, 12, '#203e46', '#80a8a8');
    text(ctx, 'בהגדלה', 702, 105, white, 19);
    roundBox(ctx, 649, 128, 104, 104, 4, '#e1a968', '#ffe9b2');
    if (f.sub > 0) {
      ctx.fillStyle = '#6c9c9c';
      ctx.fillRect(651, 230 - 100 * f.sub, 100, 100 * f.sub);
    }
    for (let stripe = 1; stripe < 5; stripe++) {
      const mark = 230 - 20 * stripe;
      line(ctx, 651, mark, 751, mark, '#433f36', 2);
    }
    if (f.sub > 0 && f.sub < 1) {
      const water = 230 - f.sub * 100;
      line(ctx, 636, water, 767, water, '#b0ffef', 4);
    }
    if (f.bottom) {
      arrow(ctx, 406, b, 406, b - 1.55 * f.normal, white, 4);
      text(ctx, 'גם הקרקעית תומכת', 408, 378, white, 17);
    }
  },
  fact: {
    text: 'ספינת פלדה יכולה לצוף. החללים שבתוכה מורידים את הצפיפות הממוצעת של הספינה כולה.',
    source: 'OpenStax · עקרון ארכימדס',
    url: textbook('11-7-archimedes-principle'),
  },
  modelNote:
    'הקובייה אחידה וצלעה 15 ס״מ. כוח הציפה שווה למשקל הנוזל שנדחה. התנגדות לתנועה מדכאת את התנודות במודל. החצים מציגים משקל וציפה באותו קנה מידה בכל הרצות הניסוי. פני הנוזל קבועים כמו במכל רחב.',
  challenges: [
    ch(
      { block: 600, fluid: 1000 },
      { block: 900 },
      'כווני את צפיפות הקובייה ל־900.',
      'משחררות במים שתי קוביות באותו גודל, אחת בכל הרצה. השנייה צפופה יותר ולכן כבדה יותר. איזו קובייה תבלוט פחות מעל קו המים כשתתייצב?',
      ['הקובייה הכבדה מההרצה השנייה', 'הקובייה הקלה מההרצה הראשונה', 'שתיהן יבלטו באותה מידה'],
      0,
      'כדי לשאת משקל גדול יותר הקובייה דוחה יותר מים.',
      'הנפח החיצוני נשאר זהה.',
    ),
    ch(
      { block: 900, fluid: 1000 },
      { block: 1100 },
      'העלי את צפיפות הקובייה ל־1,100.',
      'מחליפות את הקובייה הצפה בקובייה כבדה יותר. הפעם צפיפותה גדולה מצפיפות המים. איפה נראה אותה בסוף ההרצה?',
      ['צפה וחלקה מחוץ למים', 'מונחת על קרקעית המכל'],
      1,
      'הקובייה צפופה יותר מהמים. גם כשהיא שקועה לגמרי כוח הציפה קטן ממשקלה.',
      'השווי בין 1,100 לצפיפות המים, 1,000.',
    ),
    ch(
      { block: 1100, fluid: 1000 },
      { fluid: 1200 },
      'החליפי את המים בתמיסת מלח צפופה.',
      'הקובייה שקעה במים רגילים. משחררות אותה כעת בתמיסת מלח צפופה ממנה. איפה תתייצב הקובייה?',
      ['תצוף עם חלק מעל פני התמיסה', 'תשקע עד קרקעית המכל'],
      0,
      'צפיפות התמיסה היא 1,200. הקובייה קלה מנפח זהה של התמיסה.',
      'כוח הציפה תלוי גם בנוזל.',
    ),
    ch(
      { block: 600, fluid: 1200 },
      { fluid: 1000 },
      'חזרי למים רגילים.',
      'בתמיסת המלח חצי מנפח הקובייה היה מתחת לפני הנוזל. מעבירות אותה למים רגילים, שצפופים פחות. איזה חלק מהקובייה יהיה מתחת לקו המים כשתתייצב?',
      ['פחות מחצי', 'בדיוק חצי', 'יותר מחצי'],
      2,
      'במים היחס הוא 600 חלקי 1,000, כלומר 60%.',
      'השווי את צפיפות הקובייה למחצית מצפיפות המים.',
    ),
  ],
};
const fusion = 333500,
  waterHeatCapacity = 4186,
  waterDensity = 1000,
  iceDensity = 917;
export function meltValues(p, t) {
  const minutes = clamp(t, 0, 6),
    energy = p.power * minutes * 60,
    mass = p.mass / 1000;
  const liquidMass = Math.min(mass, energy / fusion),
    iceMass = mass - liquidMass;
  const phase = energy === 0 ? 'ice' : iceMass > 0 ? 'mixture' : 'water';
  const temperature = Math.max(0, (energy - mass * fusion) / (mass * waterHeatCapacity));
  // A rectangular beaker (8 cm by 7.5 cm) and a geometrically similar shrinking ice cube.
  const area = 0.08 * 0.075,
    side = Math.cbrt(iceMass / iceDensity),
    liquidVolume = liquidMass / waterDensity;
  const draft = (side * iceDensity) / waterDensity;
  const aroundGrounded = liquidVolume / (area - side ** 2);
  const floating = side > 0 && aroundGrounded >= draft;
  const waterLevel = floating ? (liquidVolume + iceMass / waterDensity) / area : aroundGrounded;
  const iceBottom = floating ? Math.max(0, waterLevel - draft) : 0;
  return {
    fraction: liquidMass / mass,
    temperature,
    energy,
    liquidMass,
    iceMass,
    side,
    waterLevel,
    iceBottom,
    phase,
    minutes,
  };
}
const melt = {
  id: 'melting',
  title: 'המסת הקרח',
  concept: 'חום ומצב צבירה',
  intro: 'החימום פועל. האם מד החום חייב לעלות?',
  controls: [
    select('mass', 'כמות הקרח', [50, 100, 200], ['50 גרם', '100 גרם', '200 גרם'], 100),
    select('power', 'הספק גוף החימום', [40, 80, 100], ['40 ואט', '80 ואט', '100 ואט'], 40),
  ],
  duration: 6,
  readout(p, t) {
    const m = meltValues(p, t);
    return (
      'נמסו ' +
      fmt(m.liquidMass * 1000) +
      ' מתוך ' +
      p.mass +
      ' גרם · ' +
      fmt(m.temperature) +
      ' °C · ' +
      fmt(m.minutes) +
      ' דקות במודל'
    );
  },
  draw(ctx, p, t) {
    sky(ctx, '#182d41', '#27435a');
    const s = meltValues(p, t),
      scale = 2500,
      base = 302,
      left = 260,
      right = 460;
    roundBox(ctx, left - 4, 83, right - left + 8, 230, 10, '#253f50', '#a6d5da');
    const side = s.side * scale;
    if (side > 0.1)
      roundBox(
        ctx,
        360 - side / 2,
        base - s.iceBottom * scale - side,
        side,
        side,
        Math.min(5, side / 2),
        '#c0efe8',
        '#fff',
      );
    if (s.waterLevel > 0) {
      ctx.fillStyle = '#439ab9b0';
      ctx.fillRect(left, base - s.waterLevel * scale, right - left, s.waterLevel * scale);
      line(ctx, left, base - s.waterLevel * scale, right, base - s.waterLevel * scale, '#a8e8fa', 2);
    }
    roundBox(ctx, 244, 310, 232, 23, 8, '#ac754b', gold);
    // Keep track of the original sample even when its changing shape is subtle.
    const bar = 134, barHeight = 14, row = 207;
    text(ctx, 'מתוך ' + p.mass + ' גרם', 132, 143, white, 21);
    text(ctx, 'קרח · ' + fmt(s.iceMass * 1000) + ' גרם', 132, 182, '#dcfffa', 20);
    ctx.fillStyle = '#344e5e';
    ctx.fillRect(65, row, bar, barHeight);
    const asIce = bar * (1 - s.fraction);
    ctx.fillStyle = '#b7ebe4'; ctx.fillRect(65, row, asIce, barHeight);
    ctx.fillStyle = '#50a9d3'; ctx.fillRect(65 + asIce, row, bar - asIce, barHeight);
    text(ctx, 'מים · ' + fmt(s.liquidMass * 1000) + ' גרם', 132, 245, '#8ddcfa', 20);
    for (let j = 0; j < 5; j++) {
      const x = 266 + j * 47;
      const level = (t * 1.5 + j * 0.3) % 1;
      if (t > 0) line(ctx, x, 328, x, 328 - level * (10 + p.power * 0.14), '#ffbd5f', 3);
    }
    roundBox(ctx, 599, 87, 27, 215, 10, '#e0e2d6');
    roundBox(ctx, 607, 278 - s.temperature * 1.78, 10, 10 + s.temperature * 1.78, 4, '#df755d');
    orb(ctx, 612, 295, 16, '#db7559');
    for (const deg of [0, 50, 100]) {
      const y = 278 - deg * 1.78;
      line(ctx, 625, y, 635, y, '#c5d4d9', 2);
      text(ctx, String(deg), 657, y, white, 15);
    }
    text(ctx, fmt(s.temperature) + ' °C', 612, 346, white, 23);
    text(
      ctx,
      s.phase === 'ice' ? 'קרח' : s.phase === 'mixture' ? 'קרח ומים' : 'מים',
      360,
      49,
      white,
      22,
    );
  },
  fact: {
    text: 'כאשר קרח ומים טהורים נמצאים יחד בלחץ רגיל, חימום יכול להמיס קרח בלי להעלות את הטמפרטורה.',
    source: 'OpenStax · חום כמוס',
    url: textbook('14-3-phase-change-and-latent-heat'),
  },
  modelNote:
    'מתחילים בקרח טהור ב־0°C, בלחץ רגיל ובמכל מבודד. שנייה על המסך מייצגת דקת חימום. הגוש מתואר כקובייה מתכווצת בתחתית הכלי או בציפה. בטווח הניסוי המים אינם מגיעים לרתיחה.',
  challenges: [
    ch(
      { mass: 200, power: 40 },
      { power: 80 },
      'העלי את ההספק ל־80 ואט.',
      'מחממות קרח טהור שהתחיל באפס מעלות צלזיוס. גוף החימום חזק עכשיו פי שניים. מה יראה המדחום בזמן שיש בכלי גם קרח וגם מים?',
      ['יישאר באפס מעלות צלזיוס', 'יעלה מעל אפס מעלות צלזיוס', 'יירד מתחת לאפס מעלות צלזיוס'],
      0,
      'האנרגיה הנוספת ממיסה יותר קרח. בתערובת שעדיין יש בה קרח הטמפרטורה נשארת אפס.',
      'הביטי גם בגוש וגם במד.',
    ),
    ch(
      { mass: 100, power: 40 },
      { power: 80 },
      'הכפילי את ההספק ל־80 ואט.',
      'בשתי ההרצות מתחילות עם 100 גרם קרח ומחממות שש דקות. אם נכפיל את הספק החימום מ־40 ל־80 ואט, כמה קרח יימס בהשוואה להרצה הראשונה?',
      ['אותה כמות קרח', 'פי שניים קרח', 'חצי מכמות הקרח שנמסה קודם'],
      1,
      'שתי התערובות עדיין מכילות קרח. הכפלת האנרגיה ממיסה מסה כפולה.',
      'זמן החימום זהה.',
    ),
    ch(
      { mass: 100, power: 80 },
      { mass: 50 },
      'הפחיתי את כמות הקרח ל־50 גרם.',
      'ב־80 ואט נמסו בהרצה הראשונה יותר מ־50 גרם קרח בשש דקות. הפעם מתחילות עם 50 גרם בלבד ומחממות באותו הספק. מה יישאר בכלי אחרי שש דקות?',
      ['רק מים, חמים מאפס מעלות', 'כל 50 הגרמים יישארו קרח', 'תערובת של קרח ומים באפס מעלות'],
      0,
      'מסת הקרח הקטנה נמסה מוקדם. לאחר מכן החימום מעלה את טמפרטורת המים.',
      'למחצית מכמות הקרח נדרשת מחצית מאנרגיית ההמסה.',
    ),
    ch(
      { mass: 50, power: 100 },
      { mass: 200 },
      'בחרי 200 גרם קרח.',
      'באיזה ניסוי תהיה טמפרטורת הסיום גבוהה יותר?',
      ['בראשון, עם 50 גרם', 'בשני, עם 200 גרם', 'בשניהם תהיה זהה'],
      0,
      'בכמות הגדולה נשאר קרח בסוף שש הדקות. הכמות הקטנה כבר נמסה והמים התחממו.',
      'בדקי באיזה מכל יישאר קרח.',
    ),
  ],
};
const colors = ['#ff7f6e', '#8ee78c', '#92a8ff'],
  wl = [650, 540, 440];
const photonFlight = 0.7,
  faceX = 410,
  sourceX = 175;
export function photoValues(p, t) {
  const ev = 1239.84 / wl[p.color],
    kinetic = Math.max(0, ev - 2.5);
  const arrivals = Math.max(0, Math.floor((t - photonFlight) * p.rate + 1e-9) + 1);
  return { ev, kinetic, arrivals, count: kinetic > 0 ? arrivals : 0 };
}
export function particleAt(p, index, t) {
  const age = t - index / p.rate,
    y = 160 + (index % 4) * 24;
  if (age < 0) return null;
  if (age < photonFlight - 1e-10)
    return { kind: 'photon', x: sourceX + (age / photonFlight) * (faceX - sourceX), y };
  const after = Math.max(0, age - photonFlight);
  if (photoValues(p, t).kinetic <= 0 || after >= 1.45) return null;
  // Electrons leave the illuminated face back into the light-source half-space.
  return { kind: 'electron', x: faceX - 9 - after * 108, y: y - after * 91 };
}
const photons = {
  id: 'photons',
  title: 'שער הפוטונים',
  concept: 'אור וקוונטים',
  intro: 'אור מגיע במנות הנקראות פוטונים. איזה אור יכול לשחרר אלקטרון מהלוח?',
  controls: [
    select('color', 'צבע האור', [0, 1, 2], ['אדום', 'ירוק', 'כחול'], 0),
    select('rate', 'פוטונים לשנייה', [2, 4, 6], ['2', '4', '6'], 2),
  ],
  duration: 4,
  readout(p, t) {
    const s = photoValues(p, t);
    return (
      'אנרגיה לפוטון ' + fmt(s.ev, 2) + ' eV · פגיעות ' + s.arrivals + ' · אלקטרונים שהשתחררו ' + s.count
    );
  },
  draw(ctx, p, t) {
    sky(ctx, '#22253d', '#253143');
    const v = photoValues(p, t);
    roundBox(ctx, 75, 164, 97, 83, 14, '#325563', mint);
    orb(ctx, 167, 205, 16, colors[p.color]);
    for (let lane = 0; lane < 4; lane++) {
      const y = 160 + lane * 24;
      line(ctx, 166, y, sourceX, y, colors[p.color], 3);
    }
    roundBox(ctx, 410, 84, 26, 244, 7, '#c4b8a4', '#ece5d4');
    for (let j = 0; j <= Math.floor(t * p.rate); j++) {
      const particle = particleAt(p, j, t);
      if (!particle) continue;
      const { kind, x, y } = particle;
      if (kind === 'photon') {
        line(ctx, x - 10, y, x, y, colors[p.color], 3);
        orb(ctx, x, y, 6, colors[p.color]);
      } else {
        orb(ctx, x, y, 9, mint);
        text(ctx, '−', x, y, ink, 14);
      }
    }
    text(ctx, 'מקור אור', 120, 290, white, 20);
    text(ctx, 'לוח מתכת', 422, 355, white, 20);
    roundBox(ctx, 499, 76, 255, 163, 15, '#172b39', '#78949d');
    line(ctx, 516, 157, 737, 157, '#526771', 2);
    text(ctx, 'פגיעות בלוח', 628, 99, white, 22);
    text(ctx, String(v.arrivals), 628, 135, colors[p.color], 34);
    text(ctx, 'אלקטרונים שיצאו', 628, 181, white, 22);
    text(ctx, String(v.count), 628, 216, mint, 34);
  },
  fact: {
    text: 'באפקט הפוטואלקטרי, צבע האור קובע את האנרגיה של כל פוטון. באותו צבע ובאותו שטח הארה, עוצמה גבוהה יותר פירושה יותר פוטונים בשנייה.',
    source: 'OpenStax · האפקט הפוטואלקטרי',
    url: 'https://openstax.org/books/university-physics-volume-3/pages/6-2-photoelectric-effect',
  },
  modelNote:
    'לוח אידיאלי בעל סף של 2.5 אלקטרון־וולט. במודל כל פוטון שמעל הסף משחרר אלקטרון אחד מהמשטח המואר ברגע הפגיעה. המעוף עד הלוח מואט בציור, והחלקיקים מוגדלים.',
  challenges: [
    ch(
      { color: 0, rate: 2 },
      { color: 2 },
      'החליפי את האור האדום בכחול.',
      'כדי לשחרר אלקטרון מהלוח, פוטון אחד צריך להביא לפחות 2.5 אלקטרון־וולט. פוטון אדום מביא 1.91 ופוטון כחול 2.82. איזה אור ישחרר אלקטרונים?',
      ['כחול', 'אדום', 'בשניהם'],
      0,
      'לפוטון הכחול יש מספיק אנרגיה כדי לעבור את הסף של הלוח.',
      'השווי את האנרגיה של פוטון לסף 2.5.',
    ),
    ch(
      { color: 0, rate: 2 },
      { rate: 6 },
      'שלחי שישה פוטונים אדומים בשנייה.',
      'שני פוטונים אדומים בשנייה פגעו בלוח בלי לשחרר אלקטרונים. שולחות שישה אדומים בשנייה, באותו לוח. מה יראה מונה האלקטרונים?',
      ['המונה יתחיל לעלות', 'המונה יישאר על אפס'],
      1,
      'לכל פוטון אדום עדיין חסרה אנרגיה. תוספת פוטונים אינה משנה את הצבע.',
      'כמות הפוטונים והאנרגיה לפוטון הן שני דברים שונים.',
    ),
    ch(
      { color: 2, rate: 2 },
      { rate: 4 },
      'בחרי ארבעה פוטונים כחולים בשנייה.',
      'שולחות ארבעה פוטונים כחולים בשנייה במקום שניים. הצבע ומשך ההארה נשארים קבועים. מה יגדל בהרצה השנייה?',
      ['מספר האלקטרונים המשתחררים', 'האנרגיה של כל פוטון'],
      0,
      'כל פוטון כחול במודל יכול לשחרר אלקטרון. יותר פוטונים פוגעים באותו הזמן.',
      'הצבע קובע כמה אנרגיה מביא פוטון יחיד. ספרי בדמיון כמה פוטונים מגיעים בשנייה בכל אחת מההרצות.',
    ),
    ch(
      { color: 2, rate: 6 },
      { color: 1 },
      'השאירי את הקצב ובחרי אור ירוק.',
      'באור כחול יצאו אלקטרונים מהלוח. עוברות לירוק. כל פוטון ירוק מביא 2.3 אלקטרון־וולט והלוח צריך לפחות 2.5. מה יקרה לשחרור האלקטרונים?',
      ['יימשך באותו קצב', 'ייפסק'],
      1,
      'אנרגיית הפוטון הירוק כאן נמוכה מ־2.5 אלקטרון־וולט.',
      'הסף תלוי במתכת שבניסוי.',
    ),
  ],
};
export const frontierPhysics = [collide, buoyancy, melt, photons];

export const planets = [
  ['כוכב חמה', 0.383, 0.387, '#b6a497'],
  ['נוגה', 0.949, 0.723, '#e7b36f'],
  ['כדור הארץ', 1, 1, '#68abbf'],
  ['מאדים', 0.532, 1.52, '#d08665'],
  ['צדק', 11.21, 5.2, '#ccad86'],
  ['שבתאי', 9.45, 9.57, '#e3c994'],
  ['אורנוס', 4.01, 19.17, '#80caca'],
  ['נפטון', 3.88, 30.18, '#658bd3'],
];
const earthRadius = 7.2,
  rulerStart = 75,
  pixelsPerAu = 21.3;
export function solarValues(planet, t) {
  const [name, ratio, au, color] = planets[planet];
  return {
    name,
    ratio,
    au,
    color,
    earthRadius,
    radius: earthRadius * ratio,
    sunX: rulerStart,
    markerX: rulerStart + au * pixelsPerAu,
    scanX: rulerStart + au * pixelsPerAu * clamp(t / 4, 0, 1),
  };
}
function planetDisc(ctx, index, x, y, r) {
  const color = planets[index][3];
  const ring = (front) => {
    ctx.save();
    ctx.strokeStyle = '#efd4a7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.34, -0.24, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  };
  if (index === 5) ring(false);
  orb(ctx, x, y, r, color);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (index === 4 || index === 5) {
    for (const [rel, band] of [
      [-0.48, '#fff2d38a'],
      [-0.16, '#9b725e9e'],
      [0.16, '#fce3ba8a'],
      [0.47, '#a37a6288'],
    ]) {
      ctx.fillStyle = band;
      ctx.fillRect(x - r, y + r * rel, 2 * r, r * 0.13);
    }
    if (index === 4) {
      ctx.beginPath();
      ctx.ellipse(x + 0.27 * r, y + 0.26 * r, 0.14 * r, 0.055 * r, 0, 0, 2 * Math.PI);
      ctx.fillStyle = '#b97153';
      ctx.fill();
    }
  } else if (index === 2) {
    ctx.beginPath();
    ctx.ellipse(x - r * 0.22, y - r * 0.21, r * 0.47, r * 0.23, -0.45, 0, 2 * Math.PI);
    ctx.fillStyle = '#79ad7c';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.33, r * 0.16, r * 0.32, 0.4, 0, 2 * Math.PI);
    ctx.fill();
  } else if (index < 2 || index === 3) {
    ctx.fillStyle = index === 0 ? '#73675d83' : '#ecd0905c';
    ctx.beginPath();
    ctx.ellipse(x - 0.19 * r, y - 0.08 * r, 0.32 * r, 0.19 * r, 0.15, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
  if (index === 5) ring(true);
}
const solar = {
  id: 'solar-atlas',
  title: 'סרגל העולמות',
  concept: 'קנה מידה במערכת השמש',
  intro: 'השווי כוכב לכת לכדור הארץ ומדדי את מרחקו הממוצע מהשמש.',
  controls: [
    select(
      'planet',
      'כוכב לכת',
      planets.map((_, i) => i),
      planets.map((p) => p[0]),
      2,
    ),
  ],
  duration: 4,
  gesture(x, y) {
    if (y < 0.65) return {};
    const au = clamp((x * 800 - rulerStart) / pixelsPerAu, 0, 31);
    return {
      planet: planets.reduce(
        (best, p, i) => (Math.abs(p[2] - au) < Math.abs(planets[best][2] - au) ? i : best),
        0,
      ),
    };
  },
  readout(p, t = 4) {
    const { name, ratio, au } = solarValues(p.planet, t);
    return t <= 0
      ? name + ' נבחר למדידה.'
      : name + ' · קוטר ביחס לארץ ' + ratio + ' · מרחק ממוצע ' +
        (au === 1 ? 'של יחידה אסטרונומית אחת' : au + ' יחידות אסטרונומיות');
  },
  draw(ctx, p, t) {
    sky(ctx, '#152442', '#27304f');
    const v = solarValues(p.planet, t);
    const inner = p.planet < 4,
      baseY = inner ? 218 : 153;
    planetDisc(ctx, 2, 248, baseY, earthRadius);
    text(ctx, 'כדור הארץ', 248, 253, white, 20);
    if (inner) {
      text(ctx, 'עדשות · הגדלה פי 5', 380, 70, '#f2d49d', 16);
      for (const x of [248, 512]) {
        line(ctx, x, 186, x, 203, '#a6a6b7', 1);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, 137, 48, 0, 2 * Math.PI);
        ctx.fillStyle = '#283855';
        ctx.fill();
        ctx.strokeStyle = '#af9b83';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      planetDisc(ctx, 2, 248, 137, 5 * earthRadius);
      if (t > 0) planetDisc(ctx, p.planet, 512, 137, 5 * v.radius);
      else text(ctx, '?', 512, 137, '#b8c4d7', 30);
    }
    if (t > 0) {
      planetDisc(ctx, p.planet, 512, baseY, v.radius);
      text(ctx, 'יחס קטרים ' + fmt(v.ratio, 3), 512, 277, '#d1d8e6', 15);
    } else if (!inner) text(ctx, '?', 512, 153, '#b8c4d7', 35);
    text(ctx, v.name, 512, 253, gold, 20);
    text(ctx, 'השוואת קטרים', 378, 43, white, 23);
    line(ctx, rulerStart, 319, 737, 319, '#95a4bd');
    for (const au of [0, 10, 20, 30]) {
      const x = rulerStart + au * pixelsPerAu;
      line(ctx, x, 312, x, 328, '#b3bed3', 2);
      text(ctx, String(au), x, 344, white, 15);
    }
    orb(ctx, rulerStart, 294, 8, gold);
    line(ctx, rulerStart, 305, rulerStart, 314, gold, 1);
    for (const [, , au, color] of planets) {
      const x = rulerStart + au * pixelsPerAu;
      line(ctx, x, 314, x, 324, color, 2);
    }
    if (t > 0) {
      line(ctx, rulerStart, 319, v.scanX, 319, mint, 3);
      orb(ctx, v.markerX, 319, 5, v.color);
    }
    text(
      ctx,
      t > 0
        ? 'מהשמש עד ' + v.name + ' · ' + fmt(v.au, 3) + ' יחידות אסטרונומיות'
        : 'מרחק ממוצע מהשמש ביחידות אסטרונומיות',
      401,
      378,
      mint,
      18,
    );
  },
  fact: {
    text: 'צדק גדול מכדור הארץ בערך פי 11 בקוטר. נפטון נמצא בממוצע במרחק של כ־30 יחידות אסטרונומיות מהשמש.',
    source: 'NASA · נתוני כוכבי הלכת',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html',
  },
  modelNote:
    'הכדורים שמעל השמות מצוירים בקנה מידה קבוע. לכוכבי הלכת הפנימיים מוצגות גם שתי עדשות בהגדלה זהה, פי חמישה. הטבעות אינן חלק מקוטר שבתאי. למטה הסימנים מציינים מרחקים ממוצעים מהשמש בסרגל נפרד. יחידה אסטרונומית אחת היא כ־150 מיליון ק״מ. הסריקה היא פעולת מדידה סכמטית.',
  challenges: [
    ch(
      { planet: 2 },
      { planet: 4 },
      'בחרי בצדק.',
      'משווים את הרוחב של צדק לרוחב כדור הארץ דרך המרכז של כל אחד מהם. איזה קוטר גדול יותר?',
      ['של צדק', 'של הארץ', 'הם זהים'],
      0,
      'קוטר צדק גדול בערך פי 11 מקוטר הארץ.',
      'השווי את העיגולים בחלק העליון.',
    ),
    ch(
      { planet: 4 },
      { planet: 7 },
      'עברי מצדק לנפטון.',
      'כשעוברים מצדק לנפטון, מה קורה לקוטר של כוכב הלכת ולמרחק שלו מהשמש?',
      ['הקוטר גדל והמרחק קטן', 'הקוטר קטן והמרחק גדל'],
      1,
      'נפטון מרוחק יותר מהשמש, אך קטן מצדק.',
      'העיגולים מראים גודל. הסרגל התחתון מראה מרחק.',
    ),
    ch(
      { planet: 0 },
      { planet: 1 },
      'עברי מכוכב חמה לנוגה.',
      'מי קרוב יותר בגודלו לארץ?',
      ['כוכב חמה', 'נוגה'],
      1,
      'קוטר נוגה קרוב ל־95% מקוטר הארץ.',
      'השווי כל כוכב לאותו כדור ארץ.',
    ),
    ch(
      { planet: 6 },
      { planet: 7 },
      'עברי מאורנוס לנפטון.',
      'איזה כוכב רחוק יותר מן השמש?',
      ['נפטון', 'אורנוס'],
      0,
      'נפטון נמצא בממוצע בכ־30 יחידות אסטרונומיות, ואורנוס בכ־19.',
      'הסמן הרחוק יותר מהשמש נמצא ימינה בסרגל.',
    ),
  ],
};
export const frontierAstronomy = [solar];
