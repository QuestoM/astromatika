// A phonetic spelling for speech engines that read an unpointed sin as shin.
// The logo, captions, accessible labels and search all keep the original text.
globalThis.AstroHebrewSpeech = text => text
  .replace(/(^|[^א-ת])([לבמ]?)משחוק(?![א-ת])/gu, (_, space, prefix) =>
    space + ({ל:'לְ', ב:'בְּ', מ:'מִ'}[prefix] || '') + 'מִסְחוּק')
  .replace(/(^|[^א-ת])ולחצי(?=\s+על(?:\s|$))/gu, '$1וְלַחֲצִי')
  .replace(/לשחות אל הפנינים/gu, 'לִשְׂחוֹת אל הַפְּנִינִים')
  .replace(/כוכב הים יגן עלייך/gu, 'כוכב הים יָגֵן עלייך');
