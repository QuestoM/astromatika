import { createSecretStudio } from './academy-secrets.js';
import { secrets } from './secrets-catalog.js';
import { loadFound, rememberSecret, secretKey } from './secret-progress.js';

let studio;
let owner;
function mount() {
  if (!window.AstroAccounts?.readyToPlay()) { studio?.destroy(); studio = undefined; return; }
  const scope = window.AstroAccounts?.scope() || 'guest';
  if (studio && owner === scope) {
    studio.refresh();
    return;
  }
  studio?.destroy();
  owner = scope;
  studio = createSecretStudio({ catalog: secrets, isFound: id => loadFound().has(id), onFind: rememberSecret });
}
mount();
window.addEventListener('academy-access-changed', mount);
window.addEventListener('academy-account-changing', () => {
  studio?.destroy();
  studio = undefined;
});
window.addEventListener('academy-account-changed', mount);
window.addEventListener('academy-progress-updated', event => {
  if (event.detail.keys.includes(secretKey)) studio?.refresh();
});
window.addEventListener('pageshow', event => { if (event.persisted) mount(); });
document.addEventListener('click', event => {
  const button = event.target.closest?.('button[data-secret-replay]');
  if (button && loadFound().has(button.dataset.secretReplay)) studio?.open(button.dataset.secretReplay, button);
});
