// Keep the requested URL in place while the account host authenticates and loads its save.
(() => {
  const doc = document.documentElement;
  const screen = document.querySelector('.aa-entry-screen');
  const api = window.AstroAccounts;
  if (!screen || !api) return;
  const message = screen.querySelector('[role=status]');
  const retry = screen.querySelector('button');
  let opening = false;
  async function openEntry() {
    if (opening || doc.dataset.academyAccess === 'open') return;
    opening = true;
    try { await api.open({ required: true }); }
    catch {
      message.textContent = 'מסך הכניסה לא נטען. בדקי את החיבור ונסי שוב.';
      retry.hidden = false;
    } finally { opening = false; }
  }
  function reflect() {
    const access = doc.dataset.academyAccess;
    if (access === 'open') return;
    window.AstroVoice?.stop();
    for (const layer of document.querySelectorAll('dialog[open]:not(.aa-dialog)')) layer.close();
    retry.hidden = access === 'checking';
    if (access === 'checking' && api.status().sync === 'offline') {
      message.textContent = 'ההתקדמות מחכה לחיבור. אפשר לנסות לטעון אותה שוב.';
      retry.hidden = false;
    } else message.textContent = access === 'checking' ? 'טוענות את החשבון…' : 'כניסה לאקדמיה';
    if (access === 'locked') openEntry();
  }
  retry.addEventListener('click', () => {
    if (api.status().restoring && api.status().sync === 'offline') api.sync().catch(reflect);
    else openEntry();
  });
  window.addEventListener('academy-access-changed', reflect);
  window.addEventListener('academy-account-status', () => { if (doc.dataset.academyAccess === 'checking') reflect(); });
  window.addEventListener('academy-panel-closed', reflect);
  reflect();
})();
