// What a player sees between choosing a game and playing it: the picture and
// the name she just chose. Quick loads finish before it fades in.
const text = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
export function loadingScreen({ title, art }) {
  return '<div class="st-opening" role="status">' +
    (art ? '<img src="./assets/' + text(art) + '" alt="" decoding="async">' : '') +
    '<p><span>כבר פותחות</span> <b>' + text(title) + '</b></p><i aria-hidden="true"></i></div>';
}
