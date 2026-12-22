// Opens the public site the way a signed-in girl would, without touching the real
// account service: every /api/academy/ request is answered here, in memory.
// usage: node live-look.mjs OUTDIR [routes separated by |] [sizes d,p,l]
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
const require = createRequire('/home/user/astromatika/package.json');
const { chromium } = require('playwright');
const origin = process.env.SITE || 'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net';
const [out, routeList, sizeList = 'd,p'] = process.argv.slice(2);
const routes = (routeList || '#home|#parents|#parents/how|#games|#times|#mind|#market|#knowledge|#physics/inertia|math.html').split('|');
const sizes = { d:{viewport:{width:1440,height:900}}, p:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}, l:{viewport:{width:844,height:390},isMobile:true,hasTouch:true} };
await mkdir(out, { recursive:true });
const browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
const report = [];
for (const size of sizeList.split(',')) {
  const context = await browser.newContext({ ...sizes[size], locale:'he-IL' });
  const user = { id:randomUUID(), name:'נועה' }, records = new Map(), api = [];
  await context.route(origin + '/api/academy/**', async route => {
    const request = route.request(), action = new URL(request.url()).pathname.slice('/api/academy/'.length), method = request.method();
    api.push(method + ' ' + action);
    const answer = (status, json) => route.fulfill({ status, json, headers:{ 'Cache-Control':'no-store' } });
    if (action === 'session' && method === 'GET') return answer(200, { user });
    if (action === 'progress' && method === 'GET') return answer(200, { records:Object.fromEntries(records) });
    if (action.startsWith('progress/') && method === 'PUT') {
      const key = action.slice(9), previous = records.get(key), body = request.postDataJSON() || {};
      const next = { rev:(previous?.rev || 0) + 1, value:body.value };
      records.set(key, next);
      return answer(200, { rev:next.rev });
    }
    return answer(404, { error:'not-found' });
  });
  for (const route of routes) {
    const page = await context.newPage(), errors = [], failed = [], files = new Map();
    page.on('pageerror', error => errors.push(String(error.message).slice(0, 200)));
    page.on('console', message => { if (message.type() === 'error') errors.push('console: ' + message.text().slice(0, 200)); });
    page.on('response', response => {
      const url = response.url();
      if (url.includes('/api/academy/')) return;
      if (response.status() >= 400) failed.push(response.status() + ' ' + url.slice(0, 140));
      if (url.startsWith(origin) && /\.(?:js|css|json)(?:\?|$)/.test(url)) files.set(new URL(url).pathname.slice(1), response.headers()['cache-control'] || '');
    });
    const url = origin + '/' + (route.startsWith('#') ? route : route);
    let note = '';
    try {
      await page.goto(url, { waitUntil:'load', timeout:45000 });
      await page.waitForLoadState('networkidle', { timeout:20000 }).catch(() => { note = 'network never went quiet; '; });
      await page.waitForTimeout(1200);
    } catch (error) { note += 'navigation: ' + String(error.message).slice(0, 120); }
    const seen = await page.evaluate(() => ({
      title: document.title, hash: location.hash,
      text: (document.querySelector('main, #app, body')?.innerText || '').replace(/\s+/g, ' ').slice(0, 220),
      overflowY: document.documentElement.scrollHeight - innerHeight, overflowX: document.documentElement.scrollWidth - innerWidth,
      scripts: [...document.scripts].map(s => s.src.split('/').pop()).filter(Boolean).slice(0, 12),
      gate: !!document.querySelector('[data-academy-entry] .ac-gate, .ag-gate, dialog[open]')
    })).catch(error => ({ error:String(error.message) }));
    const name = size + '-' + route.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') + '.png';
    await page.screenshot({ path: out + '/' + name }).catch(() => {});
    const hashed = [...files.keys()].filter(f => /-[0-9a-f]{8,}\.(?:js|css|json)$/i.test(f) || /\.[0-9a-f]{8,}\.(?:js|css)$/i.test(f)).length;
    report.push({ size, route, note, errors, failed, files:files.size, hashed, cache:[...new Set(files.values())], ...seen, shot:name });
    await page.close();
  }
  report.push({ size, api:[...new Set(api)] });
  await context.close();
}
await browser.close();
await writeFile(out + '/report.json', JSON.stringify(report, null, 1));
for (const r of report) {
  if (r.api) { console.log(r.size, 'API calls answered locally:', r.api.join(', ')); continue; }
  console.log(`${r.size} ${r.route} | files ${r.files} (hashed ${r.hashed}) | overflow ${r.overflowX}x${r.overflowY} | errors ${r.errors.length} | failed ${r.failed.length} ${r.note}`);
  for (const e of [...r.errors, ...r.failed]) console.log('    ' + e);
  console.log('    ' + (r.text || r.error || '').slice(0, 160));
}
