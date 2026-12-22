// A tab can stay open through a release. The screen it asks for next may then
// belong to files that no longer exist. The page itself is never cached, so one
// reload brings the new release, and saved progress stays where it was.
// A file is also missing when the connection is gone. A reload would then leave
// the browser's own error page, so the page has to answer before it is reloaded.
const key = 'astromatika.reload.v1';
let asking;
export function recoverModule(now = Date.now()) {
  return asking ||= recover(now).finally(() => { asking = undefined; });
}
async function recover(now) {
  if (!globalThis.AstroAssets || navigator.onLine === false) return false;
  const waiting = new AbortController(), limit = setTimeout(() => waiting.abort(), 5000);
  try {
    if (now - Number(sessionStorage.getItem(key)) < 60000) return false;
    const page = await fetch(location.href, {method:'HEAD', cache:'no-store', signal:waiting.signal});
    if (!page.ok) return false;
    sessionStorage.setItem(key, String(now));
  } catch { return false; } finally { clearTimeout(limit); }
  location.reload();
  return true;
}
