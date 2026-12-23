import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const storageError = (statusCode) =>
  Object.assign(new Error('Local table transaction failed'), { statusCode });

// Only persistence is substituted in the default fixture. The browser always
// calls the production handlers for password hashing, sessions, CAS and deletion.
class InMemoryTable {
  rows = new Map();
  serial = 0;
  async get(pk, rk) {
    return structuredClone(this.rows.get(pk + '|' + rk) || null);
  }
  // Storage compares row keys character by character, capitals before small letters.
  async list(pk, prefix = '', limit = Infinity, after = '', before = '') {
    return [...this.rows.values()]
      .filter((row) => row.partitionKey === pk && row.rowKey.startsWith(prefix) && row.rowKey > after && (!before || row.rowKey < before))
      .sort((a,b) => a.rowKey < b.rowKey ? -1 : 1)
      .slice(0, limit)
      .map((row) => structuredClone(row));
  }
  async remove(pk, rk, etag) {
    const row = await this.get(pk, rk);
    if (!row) throw storageError(404);
    if (etag && etag !== row.etag) throw storageError(412);
    this.rows.delete(pk + '|' + rk);
  }
  async transaction(actions) {
    const next = new Map(this.rows);
    for (const [op, row, mode, options] of actions) {
      const key = row.partitionKey + '|' + row.rowKey,
        prior = next.get(key);
      if (op === 'create' && prior) throw storageError(409);
      if ((op === 'update' || op === 'delete') && !prior) throw storageError(404);
      if (options?.etag && options.etag !== prior?.etag) throw storageError(412);
      if (op === 'delete') {
        next.delete(key);
        continue;
      }
      next.set(key, {
        ...(mode === 'Merge' ? prior : {}),
        ...structuredClone(row),
        etag: 'local-' + ++this.serial,
      });
    }
    this.rows = next;
  }
}

export async function localAccountSite(useAzurite = false, accountOrigin, now) {
  const { createHandler } = await import('../api/src/handler.js');
  const { handoff } = await import('../api/src/handoff.js');
  let store = new InMemoryTable(),
    client;
  if (useAzurite) {
    const requireApi = createRequire(new URL('../api/package.json', import.meta.url));
    const { TableClient } = requireApi('@azure/data-tables');
    const { AccountTable } = await import('../api/src/store.js');
    // Never point the local test at a configured production storage connection.
    client = TableClient.fromConnectionString(
      'UseDevelopmentStorage=true',
      'AccountUi' + randomBytes(8).toString('hex'),
    );
    await client.createTable();
    store = new AccountTable(client);
  }
  let base, handler;
  const server = createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://127.0.0.1');
      if (pathname.startsWith('/api/academy/')) {
        const [action, doc] = pathname.slice('/api/academy/'.length).split('/');
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const request = new Request(base + req.url, {
          method: req.method,
          headers: req.headers,
          ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
        });
        request.params = { action, doc };
        if (action === 'handoff') {
          const response = await handoff(request);
          res.writeHead(response.status, response.headers);
          res.end(response.body);
          return;
        }
        const response = await handler(request);
        const headers = { ...response.headers, 'Content-Type': 'application/json' };
        if (response.cookies)
          headers['Set-Cookie'] = response.cookies.map(
            (c) =>
              c.name +
              '=' +
              c.value +
              '; Path=' +
              c.path +
              '; HttpOnly; Secure; SameSite=' +
              c.sameSite +
              '; Max-Age=' +
              c.maxAge,
          );
        res.writeHead(response.status, headers);
        res.end(JSON.stringify(response.jsonBody));
        return;
      }
      const file = resolve(
        root,
        '.' + (pathname === '/' ? '/index.html' : decodeURIComponent(pathname)),
      );
      if (!file.startsWith(resolve(root) + sep) || !mime[extname(file)]) {
        res.writeHead(404).end();
        return;
      }
      res.setHeader('Content-Type', mime[extname(file)]);
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  try {
    await new Promise((ok, fail) => {
      server.once('error', fail);
      server.listen(0, '127.0.0.1', ok);
    });
    base = 'http://127.0.0.1:' + server.address().port;
    const pepper = randomBytes(32).toString('hex');
    handler = createHandler({
      origin: accountOrigin || base,
      now,
      store: async () => store,
      pepper: () => pepper,
    });
    return {
      base,
      memory: useAzurite ? undefined : store,
      close: async () => {
        await new Promise((done) => {
          server.close(done);
          server.closeIdleConnections?.();
        });
        if (client) await client.deleteTable();
      },
    };
  } catch (error) {
    server.close();
    if (client) await client.deleteTable();
    throw error;
  }
}
