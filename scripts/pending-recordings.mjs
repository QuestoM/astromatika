import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { recordingPlan } from './voice-profiles.mjs';

// Lines that wait for the next recording session. The corrected wording is already
// in voice-lines.js. `heard` quotes what the present clip still says. A line with no
// `heard` has no clip, so the device's own voice reads it when she asks to listen.
export const pendingRecordings = {
  // The rectangle lab also works in metres.
  'practice-even-s-rectangle-m': {},
  // A lantern parade used a girl's name with a masculine verb. The name changed, so these five have no clip.
  'research-logic-order-1-5-mjjrke': {},
  'research-logic-order-2-5-bx4itg': {},
  'research-explain-kepler-u3f4o0': {},
  'research-logic-order-3-5-1iir0m5': {},
  'research-explain-kepler-gk303l': {},
  // A place is asked for as a place, not as an item.
  'research-english-words-library-message-pr7gjq': {heard:'איזה פריט מבקשים שתמצאי?'},
  'research-english-words-kitchen-message-15k52di': {heard:'איזה פריט מבקשים שתמצאי?'},
  'research-english-words-garden-message-rilv2q': {heard:'איזה פריט מבקשים שתמצאי?'},
  'research-english-words-stage-message-drifq1': {heard:'איזה פריט מבקשים שתמצאי?'},
  'research-english-words-clinic-message-dfyiji': {heard:'איזה פריט מבקשים שתמצאי?'},
  'research-english-words-workshop-message-8vy4vc': {heard:'איזה פריט מבקשים שתמצאי?'},
  // The gloss of which agrees with the feminine noun.
  'research-english-radio-where-1-ok1c0e': {heard:'איזה מבין האפשרויות'},
  'research-english-radio-who-1-wmek3': {heard:'איזה מבין האפשרויות'},
  'research-english-radio-how-many-1-1qy4grt': {heard:'איזה מבין האפשרויות'},
  'research-english-radio-which-1-ghza7o': {heard:'איזה מבין האפשרויות'},
  'research-explain-pip-of67f0': {heard:'איזה מבין האפשרויות'},
  // One metre, one kilogram and one litre take a singular verb.
  'research-explain-luma-1txlfm1': {heard:'1 מטר הם 100 ס״מ.'},
  'research-explain-luma-a3jif2': {heard:'1 מטר הם 100 ס״מ.'},
  'research-explain-luma-6c98aw': {heard:'1 מטר הם 100 ס״מ.'},
  'research-explain-luma-19d1f28': {heard:'1 מטר הם 100 ס״מ.'},
  'research-explain-luma-szkdra': {heard:'1 מטר הם 100 ס״מ.'},
  'research-explain-luma-1bglovc': {heard:'1 ק״ג הם 1000 גרם.'},
  'research-explain-luma-1s9ficv': {heard:'1 ק״ג הם 1000 גרם.'},
  'research-explain-luma-vjs1rf': {heard:'1 ק״ג הם 1000 גרם.'},
  'research-explain-luma-1mqc6fj': {heard:'1 ק״ג הם 1000 גרם.'},
  'research-explain-luma-1m9dyj': {heard:'1 ק״ג הם 1000 גרם.'},
  'research-explain-luma-122ne4x': {heard:'1 ליטר הם 1000 מ״ל.'},
  'research-explain-luma-1dxc8mw': {heard:'1 ליטר הם 1000 מ״ל.'},
  'research-explain-luma-hg5jva': {heard:'1 ליטר הם 1000 מ״ל.'},
  'research-explain-luma-18e8wpk': {heard:'1 ליטר הם 1000 מ״ל.'},
  'research-explain-luma-1mjqy1i': {heard:'1 ליטר הם 1000 מ״ל.'},
  // The house of curiosity: a withered cap, two scholars who are men, and the pointing of Hull House. Nobody has listened to the Hull House clip yet.
  'quiz-nat-fungal-fibres': {heard:'הכובע נבלם ונעלם'},
  'know-hum-chronology-scholars': {heard:'מי יכלה לקרוא את מי?'},
  'know-hum-jane-addams': {heard:'האֵל האוס'},
  // The old clip said that snow joins a glacier even if some of it does not melt. It was withdrawn.
  'know-nat-glacier-river': {},
  // On the third stage of the control panel the buttons subtract, so the way back adds.
  'math-flight-hint-1ha565n': {},
  // The ray enters a clear material with the index the instrument shows, not water.
  'voyage-stop-refraction-tank': {heard:'שעוברת מהאוויר למים'},
  // The name Eliya is pointed so it is not read as a preposition. Nobody has listened to the clip yet.
  'feelings-case-last-pass': {heard:'פנויה, ואליה מוסרת'},
};

// English words that the games show and that have no recording in assets/english/pronunciation.
// Until the session they are spoken by the device. The recording of dove was never checked by ear.
export const pendingWords = ['sharpener', 'gloves', 'boots', 'socks', 'workshop', 'tripod'];

// node scripts/pending-recordings.mjs prints the scripts for the session.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sandbox = {window:{}};
  runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), sandbox);
  for (const [id, {heard}] of Object.entries(pendingRecordings)) {
    const line = sandbox.window.AstroVoiceLines[id];
    console.log(JSON.stringify({id, speaker:line.speaker, text:line.text, heard, ...recordingPlan(line)}, null, 2));
  }
  console.log(JSON.stringify({englishWords:pendingWords}, null, 2));
}
