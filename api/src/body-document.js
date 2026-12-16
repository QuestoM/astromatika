// Fixed lesson IDs and progress only. Never accept notes, responses or measurements.
const ids = new Set([
  'itch','sweat','sleep','memory','volume','balance','sugar','brush',
  'pupil','blink','smell','sneeze','breath','hiccup','pulse','blood',
  'digestion','hunger','elbow','effort','joint','reflex','touch','cut',
  'dry','flake','cream','sun','wax','pressure','runny','stuffy','pins',
  'chill','goose','wrinkle','voice','tears','focus','loose','growl','freeze',
]);
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);

export function validBodyDocument(value) {
  if (!object(value)) return false;
  if (!Object.keys(value).length) return true;
  if (Object.keys(value).some(key => key !== 'tours' && key !== 'last')) return false;
  const {tours,last} = value;
  if (!object(tours) || !Object.entries(tours).every(([id,step]) =>
    ids.has(id) && Number.isInteger(step) && step >= 0 && step <= 4)) return false;
  return last === undefined || (object(last) && Object.keys(last).length === 2 &&
    ids.has(last.id) && Object.hasOwn(tours,last.id) && Number.isSafeInteger(last.at) && last.at > 0);
}
