const marks = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, mark => marks[mark]);

// A line may break between "!" or "?" and the gershayim that closes a quote.
// The mark then opens the next line on its own. Keep it with its last word.
export const prose = (value, tag = 'span') =>
  escapeHtml(value).replace(/\S+[!?…]״/g, end => '<' + tag + ' class="kn-whole">' + end + '</' + tag + '>');
