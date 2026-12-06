import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// WebKit requires HTTPS for the real __Host- session cookie on loopback. Only
// certificate validation is bypassed; the application, cookie and API are real.
export async function localTls(upstream) {
  const directory = mkdtempSync(join(tmpdir(), 'academy-keyboard-'));
  let tls;
  try {
    const file = join(directory, 'key.pem');
    const cert = execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=localhost',
        '-keyout',
        file,
      ],
      { stdio: ['ignore', 'pipe', 'ignore'] },
    );
    tls = { key: readFileSync(file), cert };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
  let base;
  const server = createServer(tls, (req, res) => {
    const headers = { ...req.headers };
    if (headers.origin === base) headers.origin = upstream;
    const hop = request(upstream + req.url, { method: req.method, headers }, (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    hop.on('error', () => {
      res.writeHead(502).end();
    });
    req.pipe(hop);
  });
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ok);
  });
  base = 'https://127.0.0.1:' + server.address().port;
  return { base, close: () => new Promise((ok) => server.close(ok)) };
}
