// A tab can stay open through a release. The screen it asks for next may then
// belong to files that no longer exist. The page itself is never cached, so one
// reload brings the new release, and saved progress stays where it was.
const key = 'astromatika.reload.v1';
export function recoverModule(now = Date.now()) {
  if (!globalThis.AstroAssets || navigator.onLine === false) return false;
  try {
    if (now - Number(sessionStorage.getItem(key)) < 60000) return false;
    sessionStorage.setItem(key, String(now));
  } catch { return false; }
  location.reload();
  return true;
}
