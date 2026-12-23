/* Can Trencadis — Admin Help Page Header Logout Binder */
import { bindAdminHeaderLogout } from '../src/adminAuth.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => bindAdminHeaderLogout());
} else {
  bindAdminHeaderLogout();
}
