// After a deployment: the public address serves this build, every file its
// first page needs is there, and the account service answers.
// node scripts/check-live.mjs https://site.example dist-cloud
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [site, built] = process.argv.slice(2);
if (!site || !built) throw new Error('Usage: check-live.mjs ORIGIN BUILD_FOLDER');
const base = site.replace(/\/?$/, '/');
const pause = seconds => new Promise(done => setTimeout(done, seconds * 1000));
const expected = await readFile(join(built, 'index.html'), 'utf8');
const files = [...expected.matchAll(/(?:src|href)="\.\/([\w.-]+\.(?:js|css))"/g)].map(match => match[1]);
if (files.length < 5) throw new Error('The built page names too few files to check.');

async function inspect() {
  const page = await fetch(base, {cache:'no-store'});
  if (!page.ok) return 'the home page answered ' + page.status;
  if (await page.text() !== expected) return 'the home page is still an earlier version';
  const answers = await Promise.all(files.map(async file => [file, await fetch(base + file)]));
  const broken = answers.filter(([, answer]) => !answer.ok || /text\/html/.test(answer.headers.get('content-type')));
  if (broken.length) return 'missing files: ' + broken.map(([file, answer]) => file + ' ' + answer.status).join(', ');
  const session = await fetch(base + 'api/academy/session', {cache:'no-store'});
  if (!session.ok || (await session.json()).user !== null) return 'the account service answered ' + session.status;
}

let problem;
for (let attempt = 0; attempt < 12; attempt++) {
  problem = await inspect().catch(error => error.message);
  if (!problem) break;
  console.log('Waiting: ' + problem);
  await pause(15);
}
if (problem) throw new Error('The site at ' + base + ' is not ready: ' + problem);
console.log('Live: ' + base + ' serves this build, ' + files.length + ' first-page files and the account service.');
