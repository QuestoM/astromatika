// Each mission follows one instrument from a first reading to a prediction or a repair.
// Its seed is supplied by the flight so reopening it restores exactly the same readings.
export const mathField = (() => {
  const isolate = value => '\u2066' + value + '\u2069';
  const stations = [
    {
      name: 'אנטנת האותות',
      levels: ['קפיצות שוות בין אותות', 'שתי קפיצות בתורות', 'שני משדרים בערוץ אחד'],
      intro: 'האנטנה קולטת מספר בכל פעימה. נשתמש במה שכבר נקלט כדי לשחזר אות שנעלם.',
      example: '5 , 8 , ? , 14',
      solution: 'מ־5 עד 8 נוספו 3. אם נוסיף עוד 3 נקבל 11, ומהאות הזה נגיע ל־14.'
    },
    {
      name: 'לוח הפיקוד',
      levels: ['הפעלת פקודה אחת', 'שתי פקודות לפי הסדר', 'תכנון פקודות הלוך וחזור'],
      intro: 'כל כפתור משנה את המספר שעל הצג. מפעילים את הכפתורים לפי הסדר.',
      example: '4 → +3 → ×2 → ?',
      solution: 'מתחילות ב־4. אחרי הוספת 3 הצג מראה 7. ההכפלה בשתיים מביאה אותנו ל־14.'
    },
    {
      name: 'בית המלאכה',
      levels: ['אריזה במגשים שווים', 'מגשים ודוגמאות בודדות', 'שתי מכונות באותו פס ייצור'],
      intro: 'מכונת האריזה מקבלת מגשים ומדווחת כמה דגימות יצאו. זוגות הקלט והפלט מגלים איך היא פועלת.',
      example: '1 → 4     2 → 8     3 → ?',
      solution: 'בכל מגש יש 4 דגימות. המכונה קיבלה שלושה מגשים, ולכן תוציא 12 דגימות.'
    },
    {
      name: 'רכב הירח',
      levels: ['קדימה לאורך המסילה', 'תחנות בדרך חזרה', 'קפיצות בקני מידה שונים'],
      intro: 'המספר בתחנה הוא המיקום על המסילה. הסימן מעל החץ מספר בכמה זז הרכב.',
      example: '8 → (+3) → 11 → (−2) → ?',
      solution: 'הרכב הגיע לתחנה 11. הוא חזר שני סימונים ועצר בתחנה 9.'
    }
  ];

  function signals(level, index, pick) {
    const start = pick(3, 10), small = pick(2, 4), big = small + pick(1, 3);
    const readings = Array.from({length: 8}, (_, n) => {
      if (level === 2) return n % 2 === 0 ? start + n / 2 * small : start + 30 - Math.floor(n / 2) * big;
      if (level === 1) return start + Math.floor(n / 2) * (small + big) + n % 2 * small;
      return start + n * small;
    });
    const hint = [
      'בדקי כמה נוסף בין שתי קריאות סמוכות. נסי את אותה קפיצה שוב.',
      'מדדי שתי קפיצות רצופות. איזו מהן מגיעה עכשיו בתור?',
      'המשדר הראשון שולח את האות הראשון, השלישי, החמישי והשביעי. קראי כל משדר בנפרד.'
    ][level];
    const rule = [
      'בכל פעימה נוספו ' + small,
      'הקפיצות מתחלפות בין ' + small + ' ל־' + big,
      'משדר אחד עולה בקפיצות של ' + small + ', והשני יורד בקפיצות של ' + big
    ][level];
    const hidden = [6, 3, 4, 2, 7][index], repair = index === 2;
    if (index === 3) {
      const gap = Math.abs(readings[hidden + 1] - readings[hidden]);
      return {
        prompt: 'בכמה נבדלים שני האותות המסומנים בסוגריים?',
        display: readings.map((n,i) => i === hidden || i === hidden + 1 ? '[' + n + ']' : n).join(' , '),
        correct: gap, nearby: [gap + 1, gap - 1, readings[hidden], readings[hidden + 1]],
        hint: 'מצאי את הגדול מבין שני האותות המסומנים. חסרי ממנו את הקטן.',
        explanation: 'המרחק בין האותות הוא ' + isolate(Math.max(readings[hidden], readings[hidden + 1]) + ' − ' + Math.min(readings[hidden], readings[hidden + 1]) + ' = ' + gap) + '.'
      };
    }
    const shown = readings.map((n,i) => i === hidden ? repair ? '[' + (n + 1) + ']' : '?' : n);
    const value = readings[hidden];
    return {
      prompt: repair ? 'הקריאה שבסוגריים שגויה. איזה אות צריך לשדר במקומה?' :
        index === 4 ? 'איזה אות יגיע בפעימה הבאה?' : 'איזה אות חסר בהקלטה?',
      display: shown.join(' , '), correct: value,
      nearby: [value + small, value - small, value + big, value + 1],
      hint, explanation: rule + '. הקריאה במקום הזה היא ' + value + '.'
    };
  }

  function consoleTask(level, index, pick) {
    const fuel = pick(3, 8), gain = pick(2, 5), factor = pick(2, 4);
    const reverse = index === 2 || index === 4;
    const operations = level === 0 ? [index % 2 === 0 ? ['+', gain] : ['×', factor]]
      : level === 1 ? [['+',gain], ['×',factor]]
      : [['×',factor], [index % 2 === 0 ? '−' : '+',gain], ['×',2]];
    const readings = [fuel];
    for (const [op, n] of operations) {
      const x = readings.at(-1);
      readings.push(op === '+' ? x + n : op === '−' ? x - n : x * n);
    }
    const hidden = reverse ? 0 : readings.length - 1;
    if (index === 3) {
      const [symbol, n] = operations[0];
      return {
        prompt: 'הכפתור הראשון נשחק. איזה מספר חסר על הכפתור?',
        display: fuel + ' → (' + symbol + '?) → ' + readings[1], correct: n,
        nearby: [fuel, readings[1], n + 1, n - 1],
        hint: symbol === '×' ? 'חלקי את התוצאה במספר שהופיע בהתחלה.' : 'בדקי את ההפרש בין שתי הקריאות.',
        explanation: 'הכפתור חישב ' + isolate(fuel + ' ' + symbol + ' ' + n + ' = ' + readings[1]) + '.'
      };
    }
    const display = [hidden === 0 ? '?' : fuel];
    operations.forEach(([op,n], i) => {
      display.push('(' + op + n + ')');
      if (i + 1 === hidden) display.push('?');
      else if (i === operations.length - 1) display.push(readings.at(-1));
    });
    const correct = readings[hidden];
    // On the third stage the buttons she walks back through subtract and never add.
    const backwards = level === 2 ? 'התחילי מהתוצאה ועברי לאחור. בטלי כל כפל בחילוק וכל חיסור בחיבור.' :
      'התחילי מהתוצאה ועברי לאחור. בטלי כל כפל בחילוק וכל חיבור בחיסור.';
    return {
      prompt: reverse ? 'איזה מספר היה על הצג לפני הפעלת הכפתורים?' :
        'איזה מספר יופיע במקום סימן השאלה?',
      display: display.join(' → '), correct,
      nearby: [correct + gain, correct - gain, correct + factor, correct + 1],
      hint: reverse ? backwards :
        'התחילי במספר שמשמאל. בכל כפתור שַני את מה שמופיע כרגע על הצג.',
      explanation: 'קריאות הצג לפי הסדר הן ' + isolate(readings.join(' → ')) + '.'
    };
  }

  function workshop(level, index, pick) {
    const perTray = pick(2, 6), extras = pick(1, 4), boxes = pick(2, 4);
    const pack = trays => level === 0 ? trays * perTray :
      level === 1 ? trays * perTray + extras : (trays * perTray + extras) * boxes;
    const trays = pick(5, 9), inverse = index === 1 || index === 3;
    const examples = [1, 2, 3].map(n => [n, pack(n)]);
    const amount = pack(trays);
    const change = level === 2 ? boxes * perTray : perTray;
    const rule = [
      'כל מגש מוסיף ' + perTray + ' דגימות.',
      'בכל מגש יש ' + perTray + ' דגימות, ומוסיפים עוד ' + extras + ' למשלוח כולו.',
      'מוסיפים ' + extras + ' דגימות למגשים ומכינים ' + boxes + ' ארגזים זהים. כל מגש נוסף מגדיל את המשלוח ב־' + change + ' דגימות.'
    ][level];
    if (index === 2) {
      const extraTrays = pick(2,4);
      return {
        prompt: 'המכונה כבר ארזה ' + trays + ' מגשים. יגיעו עוד ' + extraTrays + '. כמה דגימות יתווספו למשלוח?',
        pairs: examples, correct: change * extraTrays,
        nearby: [change, extraTrays, amount, amount + change * extraTrays],
        hint: 'בדקי בכמה גדל המשלוח בכל מגש נוסף. הכפילי את התוספת במספר המגשים החדשים.',
        explanation: 'כל מגש מוסיף ' + change + ' דגימות. יחד נוספו ' + isolate(extraTrays + ' × ' + change + ' = ' + (change * extraTrays)) + ' דגימות.'
      };
    }
    if (index === 3) {
      const missing = pick(3, 5);
      return {
        prompt: 'שורת הזמנה נמחקה. כמה מגשים שייכים למשלוח האמצעי?',
        pairs: [[missing - 1, pack(missing - 1)], ['?', pack(missing)], [missing + 2, pack(missing + 2)]],
        correct: missing, nearby: [missing + 1, missing - 1, change, pack(missing)],
        hint: 'השתמשי בהפרש בין המשלוחים הידועים כדי למצוא מה התוספת של מגש אחד.',
        explanation: 'המונה עלה מ־' + pack(missing - 1) + ' ל־' + pack(missing) + '. זו תוספת של מגש אחד, ולכן בהזמנה יש ' + missing + ' מגשים.'
      };
    }
    const previous = amount - change;
    const correct = index === 4 ? change : inverse ? trays : amount;
    const prompt = index === 4 ? 'נכנס עוד מגש. בכמה יגדל מספר הדגימות במשלוח?' :
      inverse ? 'המונה מראה ' + amount + ' דגימות. כמה מגשים נכנסו למכונה?' :
      'נכנסו ' + trays + ' מגשים. כמה דגימות יֵצאו במשלוח?';
    return {
      prompt, pairs: examples, correct, nearby: [correct + change, correct - 1, correct + extras, correct + 1],
      hint: 'הטור השמאלי סופר מגשים והימני דגימות. בדקי מה משתנה כשנכנס עוד מגש אחד.',
      explanation: rule + (index === 4 ? ' ההפרש בין שתי השורות הראשונות הוא ' + change + '.' :
        inverse ? ' אחרי ' + (trays - 1) + ' מגשים המונה מראה ' + previous + '. מגש נוסף מביא אותו ל־' + amount + '.' :
        ' לפי הקצב הזה, אחרי ' + trays + ' מגשים המונה מראה ' + amount + '.')
    };
  }

  function rover(level, index, pick) {
    const scale = level === 2 ? pick(2, 4) : 1;
    const steps = Array.from({length:4}, (_,i) => pick(2, 6) * (level > 0 && (i + index) % 2 ? -1 : 1));
    const positions = [level === 0 ? pick(2, 8) : pick(50, 60)];
    steps.forEach(step => positions.push(positions.at(-1) + step * scale));
    const missingMove = index === 2 || index === 4;
    const hidden = [4, 2, 1, 0, 2][index];
    const correct = missingMove ? Math.abs(steps[hidden]) : positions[hidden];
    const description = scale === 1 ? 'כל צעד הוא סימון אחד.' : 'כל צעד הוא ' + scale + ' סימונים.';
    const stepLabel = n => (n < 0 ? '−' : '+') + Math.abs(n);
    const top = steps.map((n,i) => missingMove && i === hidden ? (n < 0 ? '−?' : '+?') : stepLabel(n));
    const bottom = positions.map((n,i) => !missingMove && i === hidden ? '?' : n);
    const explainIndex = missingMove ? hidden : Math.max(0, hidden - 1);
    return {
      prompt: missingMove ? 'כמה צעדים נסע הרכב בחץ המסומן?' :
        index === 3 ? 'מאיזו תחנה יצא הרכב?' : 'מה מספר התחנה החסרה במסלול?',
      diagram: {top, bottom, operationLabel: description}, correct,
      nearby: [correct + scale, correct - scale, correct + 1, correct + 3],
      hint: missingMove ? 'מדדי את המרחק בין שתי התחנות הסמוכות לחץ. כמה צעדים נכנסים במרחק הזה?' :
        'עקבי אחרי החץ שבין תחנה ידועה לתחנה החסרה. פלוס מקדם את הרכב ומינוס מחזיר אותו.',
      explanation: 'הרכב יצא מתחנה ' + positions[explainIndex] + ', נסע ' + Math.abs(steps[explainIndex]) +
        ' צעדים ' + (steps[explainIndex] > 0 ? 'קדימה' : 'אחורה') + ' והגיע לתחנה ' + positions[explainIndex + 1] + '. ' + description
    };
  }

  const instruments = [signals, consoleTask, workshop, rover];
  return {stations, question: (world, level, index, pick) => instruments[world](level, index, pick)};
})();
