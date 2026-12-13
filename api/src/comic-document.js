// The six series unlock in parallel, one page per distinct Jerusalem calendar day.
const jerusalemDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const pagePattern = /^(?:kepler|luma|nitza|roni|pip|lyra)-([1-9]|[1-4][0-9]|50)$/;

export function validComicDocument(value, now = Date.now()) {
  if (Object.keys(value).length === 0) return true;
  const { days, choices } = value;
  if (!Array.isArray(days) || days.length > 50 || !choices || typeof choices !== 'object' || Array.isArray(choices)) return false;
  const parts = Object.fromEntries(jerusalemDay.formatToParts(now).map(p => [p.type, p.value]));
  const today = parts.year + '-' + parts.month + '-' + parts.day;
  for (let index = 0; index < days.length; index++) {
    const day = days[index];
    if (typeof day !== 'string' || !datePattern.test(day) || day > today ||
        (index > 0 && days[index - 1] >= day)) return false;
    const date = new Date(day + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return false;
  }
  return Object.entries(choices).every(([key, choice]) => {
    const page = pagePattern.exec(key);
    return page !== null && Number(page[1]) <= days.length && (choice === 0 || choice === 1);
  });
}
