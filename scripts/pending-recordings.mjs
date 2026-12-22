import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { recordingPlan } from './voice-profiles.mjs';

// Lines that wait for the next recording session. The corrected wording is already
// in voice-lines.js. `heard` quotes what the present clip still says. A line with no
// `heard` has no clip, so the device's own voice reads it when she asks to listen.
export const pendingRecordings = {};

// node scripts/pending-recordings.mjs prints the scripts for the session.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sandbox = {window:{}};
  runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), sandbox);
  for (const [id, {heard}] of Object.entries(pendingRecordings)) {
    const line = sandbox.window.AstroVoiceLines[id];
    console.log(JSON.stringify({id, speaker:line.speaker, text:line.text, heard, ...recordingPlan(line)}, null, 2));
  }
}
