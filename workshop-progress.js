// Shopping baskets and rover programs use the same practice cycle. A seed
// identifies a playthrough. Its variant identifies the actual puzzle so that
// seeing the same one again cannot count as a second independent success.
export const stageCount = 24;
const stages = Array.from({length:stageCount}, (_,i) => i+1);
const initial = () => ({seed:1, assisted:true, solved:false, at:0, draft:[], proofs:[]});
// A rover draft starts with a repeat count. A market draft only contains
// shelf indexes. Readers without a game accept either shape.
function validDraft(draft, game, level) {
  const max = level > 12 ? (game === "market" ? 3 : 5) : 2;
  if (!Array.isArray(draft) || draft.length > 10) return false;
  const choices = draft.every(n => Number.isInteger(n) && n >= 0 && n <= max);
  if (game !== 'rover' && choices) return true;
  if (game === 'market' || draft.length > (level > 12 ? 9 : 7)) return false;
  return draft.every((n,i) => Number.isInteger(n) && (i === 0 ? n >= 1 && n <= 3 : n >= 0 && n <= max));
}
const validProof = value => Number.isSafeInteger(value) && value >= 0;
function valid(stage, game, level) {
  return stage && Number.isSafeInteger(stage.at) && stage.at > 0 &&
    Number.isInteger(stage.seed) && stage.seed >= 1 && stage.seed <= 0xffffffff &&
    typeof stage.assisted === 'boolean' && typeof stage.solved === 'boolean' &&
    (stage.seed !== 1 || stage.assisted) && validDraft(stage.draft,game,level) &&
    Array.isArray(stage.proofs) && stage.proofs.length <= 2 &&
    stage.proofs.every((pair,i) => Array.isArray(pair) && pair.length === 2 &&
      Number.isInteger(pair[0]) && pair[0] >= 2 && validProof(pair[1]) &&
      (pair[0] < stage.seed || (pair[0] === stage.seed && stage.solved && !stage.assisted)) &&
      (!i || (stage.proofs[0][0] < pair[0] && stage.proofs[0][1] !== pair[1])));
}

function proofsOf(entries) {
  const pairs = entries.flatMap(s => s.proofs).sort(([a,x],[b,y]) => a-b || x-y);
  for (const first of pairs) {
    const other = pairs.find(([seed,variant]) => seed > first[0] && variant !== first[1]);
    if (other) return [[...first],[...other]];
  }
  return pairs.length ? [[...pairs[0]]] : [];
}

// Keep one coherent program or basket, never a mix of individual moves
// from different devices. A slower clock cannot roll a puzzle back.
export function mergeWorkshop(game,...docs) {
  const slots = {};
  for (const n of stages) {
    const entries = docs.map(doc => doc?.slots?.[n]).filter(slot => valid(slot,game,n));
    if (!entries.length) continue;
    const seed = Math.max(...entries.map(s => s.seed));
    const current = entries.filter(s => s.seed === seed);
    current.sort((a,b) => Number(b.solved)-Number(a.solved) ||
      b.at-a.at || a.draft.join('').localeCompare(b.draft.join('')));
    const {solved,draft} = current[0];
    const assisted = current.some(s => s.assisted) && !current.some(s => s.solved && !s.assisted);
    slots[n] = {seed, at:Math.max(...current.map(s => s.at)), assisted, solved,
      draft:[...draft], proofs:proofsOf(entries)};
  }
  return {slots};
}

function view({seed,assisted,solved,draft,proofs}) {
  return {seed,assisted,solved,draft:[...draft],hits:proofs.length,done:proofs.length === 2};
}

export function stageState(raw,n) {
  if (!stages.includes(n)) throw new RangeError('Unknown workshop stage');
  const slot = raw?.slots?.[n];
  return view(valid(slot,undefined,n) ? slot : initial());
}

export function report(raw, game) {
  const {slots} = mergeWorkshop(game,raw);
  const stars = stages.filter(n => slots[n]?.proofs.length === 2);
  const last = stages.filter(n => slots[n] && !stars.includes(n)).sort((a,b) => slots[b].at-slots[a].at)[0];
  return {done:stars.length,last,stars};
}

export function updateStage(api,n,action,seed,value) {
  if (!stages.includes(n)) throw new RangeError('Unknown workshop stage');
  const doc = mergeWorkshop(api.workshop,api.load());
  const current = doc.slots[n] || initial();
  const unchanged = () => ({...view(current),awarded:0});
  if (seed !== undefined && current.seed !== seed) return unchanged();
  const before = current.proofs.length;
  switch (action) {
    case 'enter':
      if (current.at && Object.values(doc.slots).every(s => s.at <= current.at)) return unchanged();
      break;
    case 'edit':
      if (!validDraft(value,api.workshop,n)) throw new RangeError('Invalid workshop draft');
      if (current.solved || current.draft.join('') === value.join('')) return unchanged();
      current.draft = [...value];
      break;
    case 'wrong':
    case 'hint':
      if (current.solved || current.assisted) return unchanged();
      current.assisted = true;
      break;
    case 'correct':
      if (current.solved) return unchanged();
      current.solved = true;
      if (!current.assisted && before < 2 && !current.proofs.some(([,variant]) => variant === value)) {
        if (!validProof(value)) throw new RangeError('Missing workshop variant');
        current.proofs.push([current.seed,value]);
      }
      break;
    case 'next':
      if (!current.solved || current.seed === 0xffffffff) return unchanged();
      current.seed++;
      // A repaired attempt can cycle back to the only credited puzzle.
      // Skip that rotation instead of promising a star the child can't earn.
      if (current.proofs.length===1 &&
          current.proofs[0][1]===value && current.seed<0xffffffff) current.seed++;
      current.assisted = current.solved = false;
      current.draft = [];
      break;
    default: throw new RangeError('Unknown workshop action');
  }
  current.at = Math.min(Number.MAX_SAFE_INTEGER, Math.max(Date.now(),...Object.values(doc.slots).map(s => s.at+1)));
  doc.slots[n] = current;
  api.save(doc);
  return {...view(current), awarded:Number(before < 2 && current.proofs.length === 2)};
}

function track(id,title,area,loader) {
  const href = '#' + id;
  return {
    title,area,href,style:id,art:id+'.webp',storage:'astromatika.'+id+'.v1',total:stageCount,
    loader:async () => {
      const mount = await loader();
      return (panel,api) => mount(panel,{...api,workshop:id});
    },
    summary(raw) {
      const {done,last} = report(raw,id);
      const label = done+' מתוך '+stageCount+' שלבים הושלמו';
      return {done,label,resume:!!last,journal:done || last ? label : '',
        detail:'כוכב לכל שלב שבו פתרת שתי משימות שונות בעצמך, בלי רמז.'};
    },
    resumeHref(raw) {
      const {last} = report(raw,id);
      return last ? href+'/'+last : href;
    },
  };
}

export const workshops = {
  rover:track('rover','הרובוט של רוני','skills',()=>import('./rover-room.js').then(m=>m.mountRover)),
  market:track('market','שוק השכונה','classroom',()=>import('./market-room.js').then(m=>m.mountMarket)),
};
