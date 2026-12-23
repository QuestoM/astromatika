// The last game played and today's three suggestions. Only game names, one
// starting count per game, a mark on a stop she finished today and a chosen
// exercise level are kept. There is no history of days, so nothing here can
// become a streak.
const games = new Set(['times','math','five','quant','mind','analogies','context','logic','market','class-clock',
  'class-measure','rover','typing','morse','en','it','english-vocabulary','english-words','english-radio',
  'physics','astronomy','body','knowledge']);
const reasons = new Set(['continue','strengthen','again','discover']);
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
// Every named field is there, and nothing else except marks. A mark is either true or absent.
const shaped = (value, fields, marks = []) => object(value) && fields.every(key => Object.hasOwn(value, key)) &&
  Object.keys(value).every(key => fields.includes(key) || (marks.includes(key) && value[key] === true));

export function validStationDocument(value) {
  if (!object(value)) return false;
  // Level 0 is her own choice of "a bit of everything". A document without a level says nothing about it.
  if (value.level !== undefined && ![0,1,2,3].includes(value.level)) return false;
  if (value.trail === undefined) return true;
  const {trail} = value;
  // `kept` says that she changed the trail or played in it, so no later suggestion replaces it.
  // `done` on a stop says that she finished it today, whatever its game saves afterwards.
  return shaped(trail, ['day','at','stops'], ['kept']) && typeof trail.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(trail.day) &&
    Number.isSafeInteger(trail.at) && trail.at > 0 && Array.isArray(trail.stops) && trail.stops.length === 3 &&
    trail.stops.every(stop => shaped(stop, ['id','kind','from'], ['done']) && games.has(stop.id) && reasons.has(stop.kind) &&
      Number.isSafeInteger(stop.from) && stop.from >= 0) &&
    new Set(trail.stops.map(stop => stop.id)).size === 3;
}
