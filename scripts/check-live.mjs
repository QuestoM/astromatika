// The public address answers: every file its first page needs is there, the account
// service replies and a guide's recording can be heard. After a deployment, pass the
// build folder too, and the address must serve exactly that build.
// node scripts/check-live.mjs https://site.example [dist-cloud]
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [site, built] = process.argv.slice(2);
if (!site) throw new Error('Usage: check-live.mjs ORIGIN [BUILD_FOLDER]');
const base = site.replace(/\/?$/, '/');
const pause = seconds => new Promise(done => setTimeout(done, seconds * 1000));
const expected = built && await readFile(join(built, 'index.html'), 'utf8');
const recording = /"area-thinking":.*?"src":"\.\/([^"]+\.mp3)"/.exec(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'))[1];

async function inspect() {
  const page = await fetch(base, {cache:'no-store'});
  if (!page.ok) return 'the home page answered ' + page.status;
  const html = await page.text();
  if (expected && html !== expected) return 'the home page is still an earlier version';
  const files = [...html.matchAll(/(?:src|href)="\.\/([\w./-]+\.(?:js|css)(?:\?v=\w+)?)"/g)].map(match => match[1]);
  if (files.length < 5) return 'the home page is not the academy';
  const answers = await Promise.all(files.map(async file => [file, await fetch(base + file)]));
  const broken = answers.filter(([, answer]) => !answer.ok || /text\/html/.test(answer.headers.get('content-type')));
  if (broken.length) return 'missing files: ' + broken.map(([file, answer]) => file + ' ' + answer.status).join(', ');
  const session = await fetch(base + 'api/academy/session', {cache:'no-store'});
  if (!session.ok || (await session.json()).user !== null) return 'the account service answered ' + session.status;
  const voice = await fetch('https://questom.github.io/astromatika/' + recording, {method:'HEAD'});
  if (!voice.ok) return 'a guide recording answered ' + voice.status;
  checked = files.length;
}

let problem, checked = 0;
for (let attempt = 0; attempt < (built ? 12 : 4); attempt++) {
  problem = await inspect().catch(error => error.message);
  if (!problem) break;
  console.log('Waiting: ' + problem);
  await pause(15);
}
if (problem) throw new Error('The site at ' + base + ' is not ready: ' + problem);
console.log('Live: ' + base + (built ? ' serves this build,' : ' serves') + ' ' + checked + ' first-page files, the account service and the recordings.');
