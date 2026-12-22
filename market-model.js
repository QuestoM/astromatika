// One set of prices powers the labels, the receipt, the hint and the cashier.
// A stage has a fixed order book. A receipt identifies the economics of an
// order, never the order in which its items were tapped or its illustration.
export const marketStages = [
  'פירות להפסקה', 'אחד מכל סוג', 'בודדים וחבילות',
  'השוואת מחירים', 'מותר שיישאר', 'החבילה השנייה',
  'מחזירות עודף', 'שני מחירים בקופה', 'פחות מטבעות',
  'כמה יספיק?', 'כסף לנסיעה', 'יום המבצעים',
];
export const capacity = 10;
const kinds = [
  ['apple', 'תפוח', 'תפוחים'], ['orange', 'תפוז', 'תפוזים'], ['pear', 'אגס', 'אגסים'],
];
const fruit = (n, count, price) => {
  const [art, single, many] = kinds[n % kinds.length];
  return {art, count, price, label:count === 1 ? single : count + ' ' + many, many};
};
const coins = [1, 2, 5].map(price => ({
  art:'coin', price, count:0, label:price + ' ₪',
}));
const books = new Map();
function uniqueOrders(stage) {
  const entries = [];
  if (stage < 3) {
    for (let n = stage === 1 ? 2 : 4; n <= (stage===1 ? 5 : 7); n++) {
      for (let p = 1; p <= 4; p++) {
        for (let gap = 1; gap <= 3; gap++) {
          const prices = stage === 1 ? [p,p+gap] : [p,p+1,p+1+gap];
          // Always at least one of each, though level one allows any solution.
          for (let expensive=1; expensive<=n-prices.length+1; expensive++) {
            entries.push({n, prices, cash:n*p + expensive*(prices.at(-1)-p) + (stage===2 ? 1 : 0)});
          }
        }
      }
    }
  } else if (stage >= 7 && stage <= 9) {
    // Vary both the bill and the target change. Keep different bills that
    // give the same change apart, even across the end of a practice cycle.
    const payments = [
      [10,7],[10,4],[20,8],[20,13],[10,6],[20,9],[10,3],[20,14],[20,11],
      [20,7],[20,12],[20,4],[20,16],[20,6],[20,15],[20,3],[20,17],
    ];
    for (const [paid,due] of payments) {
      const cost=paid-due;
      entries.push({paid, cost, split:stage===8 ? Math.ceil(cost/3) : 0});
    }
  } else {
    // Price of one fruit, a small tray, then a large tray.
    const shelves = stage===5 ? [
      [4,7,9,2,4],[3,5,7,2,4],[4,10,11,3,5],[3,8,9,3,5],
      [4,10,12,3,6],[3,7,8,3,6],[3,5,7,2,5],[4,7,10,2,5],
    ] : [
      [3,5,11,2,5],[4,7,12,2,4],[3,7,12,3,6],[4,8,13,3,5],
      [3,4,9,2,5],[4,6,13,2,5],[4,9,15,3,6],[3,5,9,2,4],
      [4,11,16,3,5],[3,8,13,3,5],[4,6,11,2,4],[3,7,11,3,5],
    ];
    for (const [p,a,b,small,big] of shelves) {
      if (stage>=10) {
        for (let budget=9; budget<=19; budget++) {
          const reserve = stage===11 ? 4+budget%4 : 0;
          entries.push({p,a,b,small,big,cash:budget+reserve,reserve});
        }
      } else {
        for (let n=4; n<=10; n++) {
          // On exact-price orders, mix a large tray, small tray, and singles.
          const cash = stage===3 ? n>=big+small ? b+a+(n-big-small)*p :
            n>small ? a+(n-small)*p : p*n : 0;
          entries.push({p,a,b,small,big,n,cash});
        }
      }
    }
  }
  return entries;
}

export function receipt(order, draft) {
  let pieces=0, gross=0, small=0;
  for (const id of draft) {
    const offer = order.offers[id];
    pieces+=offer.count;
    gross+=offer.price;
    if (id===1) small++;
  }
  const discount = order.stage===6 || order.stage===12 ? Math.floor(small/2)*order.rebate : 0;
  return {pieces, gross, discount, cost:gross-discount};
}

// Nondecreasing shelf indices enumerate every basket/coin combination once.
function solutions(order) {
  let best = Infinity, baskets = [];
  function visit(items) {
    const {pieces,cost}=receipt(order,items);
    if (order.change) {
      if (cost>order.due) return;
    } else if (order.maximise) {
      if (cost>order.budget) return;
    } else if (!order.extra && pieces>order.n) return;
    const feasible = order.change ? cost===order.due : order.maximise ? pieces>0 :
      (order.extra ? pieces>=order.n : pieces===order.n) &&
      (order.stage!==2 || new Set(items).size===3) &&
      (!order.exact || cost===order.cash);
    if (feasible) {
      const score = order.change ? (order.fewest ? items.length : 0) :
        order.maximise ? -pieces : cost;
      if (score<best) { best=score; baskets=[]; }
      if (score===best) baskets.push(items);
      if (!order.maximise) return;
    }
    if (items.length === capacity) return;
    for (let i=items.at(-1) || 0; i<order.offers.length; i++) visit([...items, i]);
  }
  visit([]);
  return baskets.sort((a,b)=>a.length-b.length);
}
function build(stage, item, index) {
  const change=stage>=7 && stage<=9;
  const offers = change ? coins : item.prices ?
    item.prices.map((price,i)=>fruit(index+i,1,price)) :
    [fruit(index,1,item.p),fruit(index,item.small,item.a),fruit(index,item.big,item.b)];
  const order = {...item, stage, offers, change, exact:stage<=3, extra:stage===5, fewest:stage===9,
    maximise:stage>=10, budget:(item.cash||0)-(item.reserve||0), due:change ? item.paid-item.cost : 0,
    rebate:stage===6 || stage===12 ? Math.min(3,item.a-1) : 0};
  order.answers=solutions(order);
  if (order.extra) {
    const exact=solutions({...order,extra:false})[0];
    order.exactCost=receipt(order,exact).cost;
  }
  return order;
}

function variants(stage) {
  if (!books.has(stage)) {
    const all=uniqueOrders(stage).map((entry,i)=>build(stage,entry,i)).filter(order=>{
      if (!order.answers.length || (stage!==5 && order.answers[0].length<2)) return false;
      // A promotion must actually be usable, with the discounted order winning.
      if (order.rebate) return order.answers.every(d=>receipt(order,d).discount>0);
      if (stage===5) return order.answers.every(d=>receipt(order,d).pieces>order.n);
      return true;
    });
    // Spread offers across adjacent visits without relying on ambient randomness.
    all.forEach((item,i)=>{item.proof=i;});
    const spread = i => i*0.61803398875%1;
    if (stage>=7 && stage<=9) all.push(...all.splice(0,(stage-7)*4));
    else all.sort((a,b)=>spread(a.proof)-spread(b.proof));
    books.set(stage, all);
  }
  return books.get(stage);
}
export const countOrders = stage => variants(stage).length;
export function orderFor(stage, seed) {
  const book=variants(stage);
  // Keep the solved example out of the entire practice rotation.
  const order=book[seed===0 ? 0 : 1 + ((seed-1) % (book.length-1))];
  const {n,offers,cash,paid,cost,split,change,maximise,reserve,fewest,exact,extra,small,rebate} = order;
  const unit=stage<3 ? 'פירות' : offers[0].many;
  const rule = rebate ? 'על כל זוג חבילות של '+small+' חוסכים '+rebate+' ₪.' : '';
  let ask;
  if (change) ask = (split ? 'הקנייה עולה '+split+' ₪ ועוד '+(cost-split)+' ₪. קיבלת '+paid+' ₪. ' : 'קיבלת '+paid+' ₪ על קנייה ב־'+cost+' ₪. ')+
    (fewest ? 'החזירי עודף בכמה שפחות מטבעות.' : 'החזירי את העודף.');
  else if (maximise) ask = reserve ? 'יש לך '+cash+' ₪. שמרי '+reserve+' ₪ לנסיעה וקני כמה שיותר '+unit+'.' :
    'קני כמה שיותר '+unit+' ב־'+cash+' ₪ לכל היותר.';
  else if (exact) ask = 'ארזי בדיוק '+n+' '+unit+' במחיר כולל של '+cash+' ₪.'+(stage===2?' קחי לפחות אחד מכל סוג.':'');
  else ask = 'ארזי '+(extra?'לפחות ':'בדיוק ')+n+' '+unit+' במחיר הנמוך ביותר.';
  return {...order, ask, rule};
}

// Hebrew puts one after the noun and keeps it singular: "אגס אחד", "3 אגסים".
function fruits(order,amount) {
  const [one,many]=order.stage<3 ? ['פרי','פירות'] : [order.offers[0].label,order.offers[0].many];
  return amount===1 ? one+' אחד' : amount+' '+many;
}

export function checkBasket(order,draft) {
  const {pieces,cost,gross,discount}=receipt(order,draft);
  const {stage,n,change,due,paid,cost:bill,split,fewest,extra,cash,exact,maximise,budget,reserve,answers}=order;
  const best=receipt(order,answers[0]);
  const miss = text => ({ok:false, text});
  if (!draft.length) return miss(change ? 'לחצי על מטבע כדי לתת עודף.' : 'לחצי על פריט כדי להכניס אותו לסל.');
  if (change) {
    if (cost!==due) return miss('קנייה של '+(split ? split+' ₪ ועוד '+(bill-split) : bill)+' ₪ ועוד עודף של '+cost+' ₪ הם יחד '+(cost+bill)+
      ' ₪. הלקוחה נתנה '+paid+' ₪. '+(cost>due?'החזירי פחות.':'הוסיפי עודף.'));
    if (fewest && draft.length>answers[0].length) return miss('הסכום נכון, ויש במגש '+draft.length+' מטבעות. אפשר להחליף כמה מטבעות קטנים במטבע גדול.');
    const subtotal=split ? split+' + '+(bill-split) : bill;
    return {ok:true, text:fewest?'זה העודף הנכון במספר הקטן ביותר של מטבעות.':'מחיר הקנייה ועוד העודף שווים לתשלום שקיבלת.', equation:subtotal+' + '+cost+' = '+paid};
  }
  if (stage===2) {
    const missing=order.offers.filter((_,id)=>!draft.includes(id)).map(offer=>offer.label);
    if (missing.length) return miss('בסל עדיין '+(missing.length===1?'חסר ':'חסרים ')+missing.join(' ו')+'. צריך לפחות אחד מכל סוג.');
  }
  if (maximise) {
    if (cost>budget) {
      const left=cash-cost;
      return miss('הסל עולה '+cost+' ₪'+(left<0 ? ' ויש לך רק '+cash+' ₪.' :
        ' ו'+(left===0?'לא יישאר כסף':left===1?'יישאר רק 1 ₪':'יישארו רק '+left+' ₪')+'. לנסיעה צריך '+reserve+' ₪.')+' הוציאי פריט או בחרי חבילה זולה יותר.');
    }
    if (pieces<best.pieces) {
      const left=budget-cost;
      const room=draft.length<capacity ? order.offers.filter((_,id)=>receipt(order,[...draft,id]).cost<=budget) : [];
      const spare=left===1 ? 'נשאר לקנייה עוד 1 ₪.' : left ? 'נשארו לקנייה עוד '+left+' ₪.' : 'הכסף לקנייה נגמר.';
      return miss(spare+(room.some(offer=>offer.price<=left) ? ' זה מספיק לעוד פריט מהדוכן.' :
        room.length ? ' עם ההנחה על זוג חבילות אפשר להוסיף עוד אחת.' :
        ' אפשר לקבל יותר '+order.offers[0].many+' אם מחליפים בין גודלי החבילות.'));
    }
  } else {
    if (pieces<n) return miss('יש בסל '+fruits(order,pieces)+' וצריך '+(extra?'לפחות ':'')+n+'.'+(n-pieces===1?' חסר עוד אחד.':' חסרים עוד '+(n-pieces)+'.'));
    if (!extra && pieces>n) return miss('יש בסל '+fruits(order,pieces)+' במקום '+n+'. לחצי על פריט בסל כדי להוציא אותו.');
    if (exact && cost!==cash) return miss('הכמות נכונה! הסל עולה '+cost+' ₪ וצריך '+cash+' ₪. נסי החלפה '+(cost>cash?'שתוזיל':'שתייקר')+' אותו ב־'+Math.abs(cost-cash)+' ₪.');
    if (extra && draft.some(id=>pieces-order.offers[id].count>=n)) return miss('זה מספיק! נסי להוציא פריט מהסל ולבדוק אם עדיין יש לפחות '+n+'.');
    if (!exact && cost>best.cost) return miss(extra?'זה מספיק! בדקי אם חבילה קצת יותר גדולה יכולה לעלות פחות.':
      'הכמות מתאימה! נסי חבילות אחרות לאותה כמות במחיר נמוך יותר.');
  }
  const text=discount ? 'ההנחה חוסכת '+discount+' ₪. במקום '+gross+' ₪ הסל עולה '+cost+' ₪.' :
    order.reserve ? 'אחרי הקנייה נשארו '+(cash-cost)+' ₪. יש מספיק לנסיעה.' :
    maximise ? 'הוצאת '+cost+' ₪. עוד פרי כבר יחרוג מהתקציב.' :
    extra ? 'בדיוק '+n+' היו עולים '+order.exactCost+' ₪. קנית יותר בפחות כסף.' :
    exact ? 'גם מספר הפירות וגם הסכום מתאימים להזמנה.' :
    'בסל הכי זול חסכת '+(pieces*order.offers[0].price-cost)+' ₪ לעומת קנייה בבודדים.';
  const prices = order.offers.flatMap((offer,i)=>{
    const amount=draft.filter(id=>id===i).length;
    return amount ? [amount===1 ? offer.price : amount+'×'+offer.price] : [];
  });
  return {ok:true, text, equation:prices.join(' + ') + (discount?' − '+discount:'')+' = '+cost};
}

// The same order as short lines: what was asked and what the basket holds.
// A line has no verdict while it depends on another line that doesn't fit yet.
export function orderSlip(order,draft) {
  const {pieces,cost,discount}=receipt(order,draft);
  const {n,change,due,paid,cost:bill,split,fewest,extra,cash,exact,maximise,budget,reserve,answers,offers}=order;
  const best=receipt(order,answers[0]);
  if (change) {
    const rows=[{name:'הלקוחה נתנה',want:paid+' ₪'},
      {name:'הקנייה',want:split ? split+' ₪ + '+(bill-split)+' ₪' : bill+' ₪'},
      {name:'העודף',want:'',have:cost+' ₪',ok:cost===due}];
    if (fewest) rows.push({name:'מטבעות',want:'הכי מעט',have:String(draft.length),ok:cost===due ? draft.length===answers[0].length : undefined});
    return rows;
  }
  const rows=[], name=order.stage<3 ? 'פירות' : offers[0].many;
  if (maximise) {
    const fits=cost<=budget;
    rows.push(reserve ? {name:'נשאר לנסיעה',want:reserve+' ₪',have:cost>cash?'אין מספיק':cash-cost+' ₪',ok:fits} :
      {name:'מחיר',want:'עד '+budget+' ₪',have:cost+' ₪',ok:fits});
    rows.push({name,want:'הכי הרבה',have:String(pieces),ok:fits ? pieces===best.pieces : undefined});
  } else {
    const enough=extra ? pieces>=n : pieces===n;
    rows.push({name,want:(extra?'לפחות ':'')+n,have:String(pieces),ok:enough});
    if (order.stage===2) {
      const kindsIn=new Set(draft).size;
      rows.push({name:'סוגים',want:String(offers.length),have:String(kindsIn),ok:kindsIn===offers.length});
    }
    rows.push(exact ? {name:'מחיר',want:cash+' ₪',have:cost+' ₪',ok:cost===cash} :
      {name:'מחיר',want:'הכי נמוך',have:cost+' ₪',ok:enough ? cost===best.cost : undefined});
  }
  if (discount) rows.push({name:'הנחה',want:'',have:discount+' ₪'});
  return rows;
}

// Give just the next move toward the closest valid solution. A correct
// alternative basket never has to be cleared to follow our demonstration.
export function nextMove(order,draft) {
  const options = order.answers.map(items=>{
    const missing=[...items], remove=[];
    draft.forEach((id,i)=>{
      const pos=missing.indexOf(id);
      if (pos===-1) remove.push(i);
      else missing.splice(pos,1);
    });
    return {distance:missing.length+remove.length, remove, missing};
  });
  const {remove,missing}=options.sort((a,b)=>a.distance-b.distance)[0];
  if (remove.length) return {remove:remove[0],text:order.change?'הוציאי את המטבע המסומן מהמגש.':'הוציאי את הפריט המסומן מהסל.'};
  if (missing.length) return {add:missing[0],text:'הוסיפי '+order.offers[missing[0]].label+'. לחצי על הפריט המואר.'};
  return {check:true,text:'הכול מוכן. לחצי על בדיקה.'};
}

// Optional orders use a local copy of a completed stage. Edits, hints and
// retries must never overwrite its saved receipt or issue a second reward.
export function practiceOrder(state,action,value) {
  if(!state.done) return state;
  if(action==='practice' && state.solved) {
    return {...state,practice:(state.practice||0)+1,seed:state.seed+1,draft:[],
      solved:false,assisted:false,awarded:0};
  }
  if(!state.practice || state.solved) return state;
  if(action==='edit') return {...state,draft:[...value]};
  if(action==='hint'||action==='wrong') return {...state,assisted:true};
  if(action==='correct') return {...state,solved:true};
  return state;
}
