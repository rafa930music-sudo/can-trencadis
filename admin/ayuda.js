/* Can Trencadis — Admin Help Page Shell Binder */
import { initAdminShell } from '../src/adminShell.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initAdminShell({ activePage: 'ayuda' }));
} else {
  initAdminShell({ activePage: 'ayuda' });
}
