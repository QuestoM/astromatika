import { deflateRawSync } from 'node:zlib';
import { DOMAINS } from './protocol.js';
// One top-level, user-initiated navigation. The enclosed guest save only enters this tab's storage.
const pages = 'https://questom.github.io';
const domains = new Set(DOMAINS.map(name => 'astromatika.' + name + '.v1'));
const maxBytes = 5 * 1024 * 1024;
function failure(message, status = 400) {
  return {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    body: message,
  };
}
export async function handoff(request) {
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== pages ||
    !request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')
  )
    return failure('המעבר לחשבון זמין מתוך האקדמיה.', 403);
  const body = await request.text();
  if (Buffer.byteLength(body) > maxBytes * 6) return failure('השמירה גדולה מדי להעברה אחת.', 413);
  const form = new URLSearchParams(body),
    raw = form.get('save') || '{}';
  if (Buffer.byteLength(raw) > maxBytes) return failure('השמירה גדולה מדי להעברה אחת.', 413);
  let data;
  try {
    data = JSON.parse(raw);
    if (
      !data ||
      Array.isArray(data) ||
      typeof data !== 'object' ||
      Object.entries(data).some(
        ([k, v]) => !domains.has(k) || !v || typeof v !== 'object' || Array.isArray(v),
      )
    )
      throw Error();
  } catch {
    return failure('לא ניתן היה לקרוא את השמירה. אפשר לחזור למשחק במכשיר.');
  }
  const target = form.get('target') || '/';
  if (
    !/^\/(?:index\.html|math\.html|brand\.html)?(?:\?(?:world=[0-3]|mode=(?:resume|daily|exam|badges|pilot)))?(?:#[a-zA-Z0-9/_-]{0,160})?$/.test(
      target,
    )
  )
    return failure('כתובת משחק לא תקינה.');
  const safe = (value) =>
    JSON.stringify(value)
      .replace(/</g, '\\u003c')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  // Large atlas imports also have to fit in WebKit's sessionStorage during the redirect.
  const snapshot = JSON.stringify(data);
  const transfer = snapshot.length > 180000 && Object.hasOwn(data,'astromatika.vocabulary.v1')
    ? '~deflate1:' + deflateRawSync(snapshot,{level:1}).toString('base64') : snapshot;
  const script =
    "try{sessionStorage.setItem('astromatika.arrival.v1'," +
    safe(transfer) +
    ');const dest=new URL(' +
    safe(target) +
    ",location.origin);dest.searchParams.set('account','1');dest.searchParams.set('from','academy');location.replace(dest.href);}catch{document.querySelector('p').textContent='הדפדפן חסם את העברת השמירה. ההתקדמות המקורית עדיין במכשיר.';document.querySelector('a').hidden=false;}";
  const { createHash } = await import('node:crypto'),
    hash = createHash('sha256').update(script).digest('base64');
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; script-src 'sha256-" +
        hash +
        "'",
    },
    body:
      '<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><title>מעבר לחשבון האקדמיה</title><p>פותחות את האקדמיה…</p><a hidden href="https://questom.github.io/astromatika/?guest=1">חזרה לאקדמיה</a><script>' +
      script +
      '</script></html>',
  };
}
