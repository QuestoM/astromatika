import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { splitVoiceLines } from '../scripts/release-bundle.mjs';
import { loadingScreen } from '../loading-screen.js';
import { recoverModule } from '../module-recovery.js';
import { warmUp } from '../warm-up.js';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('voice-lines.js', root), 'utf8');

test('a release keeps every recorded line and sends only the lobby ahead of the first paint', async () => {
  const sandbox = {window:{}};
  vm.runInNewContext(source, sandbox);
  const lines = JSON.parse(JSON.stringify(sandbox.window.AstroVoiceLines));
  const {core, registry} = splitVoiceLines(source, ['mind-wrong']);
  for (const id of ['home', 'account', 'account-gate', 'mind-wrong']) assert.deepEqual(JSON.parse(JSON.stringify(core[id])), lines[id], id);
  assert.ok(JSON.stringify(core).length < 90_000, 'the lobby lines grew to ' + JSON.stringify(core).length);
  // The page rebuilds the backup addresses. Run that code on the split files.
  const page = {window:{}, fetch:async () => ({ok:true, json:async () => JSON.parse(registry)}), setTimeout, Promise, Object, Error};
  vm.runInNewContext(readFileSync(new URL('voice-library.js', root), 'utf8'), page);
  await page.window.AstroVoiceReady;
  assert.deepEqual(JSON.parse(JSON.stringify(page.window.AstroVoiceLines)), lines);
});

test('a tab from an earlier release reloads once, never in a loop and never into a dead line', async t => {
  const before = Object.fromEntries(['sessionStorage', 'location', 'navigator', 'fetch'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  t.after(() => {
    delete globalThis.AstroAssets;
    for (const [name, value] of Object.entries(before)) value ? Object.defineProperty(globalThis, name, value) : delete globalThis[name];
  });
  const stored = new Map(), network = {onLine:true};
  let reloads = 0, answers = true;
  const set = (name, value) => Object.defineProperty(globalThis, name, {value, configurable:true, writable:true});
  set('sessionStorage', {getItem:key => stored.get(key) ?? null, setItem:(key, value) => stored.set(key, value)});
  set('location', {href:'https://example.test/#times', reload:() => { reloads++; }});
  set('fetch', async () => { if (!answers) throw new TypeError('no line'); return {ok:true}; });
  set('navigator', network);
  assert.equal(await recoverModule(1e12), false, 'the source tree has no releases');
  globalThis.AstroAssets = {};
  network.onLine = false;
  assert.equal(await recoverModule(1e12), false, 'a reload without a connection would lose the page');
  network.onLine = true;
  answers = false;
  assert.equal(await recoverModule(1e12), false, 'the browser believes in a connection that does not answer');
  answers = true;
  assert.deepEqual(await Promise.all([recoverModule(1e12), recoverModule(1e12)]), [true, true], 'a screen and its style sheet ask together');
  assert.equal(reloads, 1);
  assert.equal(await recoverModule(1e12 + 5000), false);
  assert.equal(await recoverModule(1e12 + 61_000), true);
  assert.equal(reloads, 2);
});

test('nothing is fetched ahead on a metered line or for an unknown address', t => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => before ? Object.defineProperty(globalThis, 'navigator', before) : delete globalThis.navigator);
  const connection = {saveData:true, effectiveType:'4g'};
  Object.defineProperty(globalThis, 'navigator', {value:{connection}, configurable:true});
  assert.equal(warmUp('#body'), false);
  Object.assign(connection, {saveData:false, effectiveType:'slow-2g'});
  assert.equal(warmUp('#body'), false);
  Object.assign(connection, {effectiveType:'4g'});
  for (const href of ['', '#', '#constructor', '#home', './math.html', undefined]) assert.equal(warmUp(href), false, String(href));
});

test('the loading screen shows a name as text', () => {
  const html = loadingScreen({title:'<b>שוק</b>', art:'a".webp'});
  assert.match(html, /&lt;b&gt;שוק/);
  assert.match(html, /a&quot;\.webp/);
  assert.doesNotMatch(loadingScreen({title:'שוק'}), /<img/);
});

test('no screen needs a look-behind, which iPhones before 16.4 reject', () => {
  // In the packed release such an expression fails only when its line runs, so
  // nothing else would catch it: there the device voice went silent on options.
  const found = readdirSync(root).filter(name => /\.(?:js|html)$/.test(name))
    .filter(name => /\(\?<[=!]/.test(readFileSync(new URL(name, root), 'utf8')));
  assert.deepEqual(found, []);
});

test('every stylesheet a screen asks for by name exists', () => {
  const missing = [];
  for (const name of readdirSync(root).filter(file => /\.(?:js|html)$/.test(file)))
    for (const [, file] of readFileSync(new URL(name, root), 'utf8').matchAll(/assetUrl\('([\w.-]+)'\)/g))
      if (!existsSync(new URL(file, root))) missing.push(name + ' → ' + file);
  assert.deepEqual(missing, []);
});
