import { randomUUID } from 'node:crypto';

const isLoopback = host => ['127.0.0.1', 'localhost', '[::1]'].includes(host);
const endpoint = '/api/academy/';
const sites = new Set();
const sessions = new Map();

function reply(session, method, action, headers, body) {
  if (action === 'session' && method === 'GET') return [200, {user:session?.user || null}];
  if (!session || headers['x-academy-user'] !== session.user.id) return [401, {error:'unauthorized'}];
  const records = session.records;
  if (action === 'progress' && method === 'GET') {
    const versions = JSON.parse(headers['x-academy-versions'] || '{}');
    return [200, {records:Object.fromEntries([...records].filter(([key, record]) => versions[key] !== record.rev))}];
  }
  if (action.startsWith('progress/') && method === 'PUT') {
    const key = action.slice('progress/'.length);
    const previous = records.get(key);
    if (body.base !== (previous?.rev ?? null)) return [409, {error:'conflict', record:previous}];
    const next = {rev:(previous?.rev || 0) + 1, value:body.value};
    records.set(key, next);
    return [200, {rev:next.rev}];
  }
  return [404, {error:'not-found'}];
}

// Wrap the static-file handler. WebKit can issue keepalive writes as a page
// unloads, so let its real cookie jar and network stack finish those requests.
export function withSignedInAccounts(serveFiles) {
  return async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (!pathname.startsWith(endpoint)) return serveFiles(request, response);
    const token = /(?:^|;\s*)academy_fixture=([\w-]+)/.exec(request.headers.cookie || '')?.[1];
    let body = {};
    try {
      const chunks = [];
      for await (const part of request) chunks.push(part);
      if (chunks.length) body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      if (!response.destroyed) response.writeHead(400).end();
      return;
    }
    const [status, result] = reply(sessions.get(token), request.method, pathname.slice(endpoint.length), request.headers, body);
    response.writeHead(status, {'content-type':'application/json', 'cache-control':'no-store'}).end(JSON.stringify(result));
  };
}

export function registerSignedInSite(base) {
  const {origin, hostname} = new URL(base);
  if (!isLoopback(hostname)) throw new Error('An account fixture may only be registered on loopback.');
  sites.add(origin);
}

export async function newSignedInPage(browser, base, options = {}) {
  const {origin, hostname} = new URL(base);
  const externalState = !isLoopback(hostname) && process.env.ACADEMY_TEST_STORAGE_STATE;
  const context = await browser.newContext({...options, ...(externalState ? {storageState:externalState} : {})});
  const page = await context.newPage();
  page.once('close', () => { context.close().catch(() => {}); });
  // The page takes in a new window height with the resize event (viewport.js), and a browser
  // may hold that event for a frame or two. Until then the room keeps its old height. A check
  // that changes the window goes on once the page has taken it in, so it never measures between.
  const setViewportSize = page.setViewportSize.bind(page);
  page.setViewportSize = async viewport => {
    await setViewportSize(viewport);
    await page.waitForFunction(height => {
      const room = document.documentElement.style.getPropertyValue('--visible-height');
      return innerHeight === height && (!room || room === window.visualViewport.height + 'px');
    }, viewport.height);
  };
  if (!isLoopback(hostname)) return page;
  const session = {user:{id:randomUUID(), name:'נועה'}, records:new Map()};
  const token = randomUUID();
  sessions.set(token, session);
  page.once('close', () => sessions.delete(token));
  await context.addCookies([{name:'academy_fixture', value:token, url:origin, httpOnly:true, sameSite:'Strict'}]);
  await context.addInitScript(expected => {
    if (location.origin === expected) window.__astroLocalAccounts = true;
  }, origin);
  // Individual component journeys may also be driven on a plain local file server.
  if (!sites.has(origin)) await context.route(origin + endpoint + '**', async route => {
    const request = route.request();
    const action = new URL(request.url()).pathname.slice(endpoint.length);
    const headers = await request.allHeaders();
    const allowed = (await context.cookies(origin)).some(cookie => cookie.name === 'academy_fixture' && cookie.value === token);
    const [status, result] = reply(allowed ? session : null, request.method(), action, headers, request.postDataJSON() || {});
    await route.fulfill({status, json:result, headers:{'Cache-Control':'no-store'}});
  });
  return page;
}
