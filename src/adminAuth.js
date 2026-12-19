/* Can Trencadis — Lightweight Supabase Auth & RBAC Helper for /admin* */
import { RESTAURANT_CONFIG } from './config/restaurant.js';

const SESSION_KEY = 'ct_admin_session_v1';

export function getSupabaseConfig() {
  const url = String(RESTAURANT_CONFIG?.supabase?.url || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = String(RESTAURANT_CONFIG?.supabase?.anonKey || '').trim();
  const menuCmsEndpoint = String(
    RESTAURANT_CONFIG?.links?.menuCmsEndpoint || (url ? `${url}/functions/v1/menu-cms` : '')
  ).trim();
  const reservasApiEndpoint = String(
    RESTAURANT_CONFIG?.links?.reservasApiEndpoint || (url ? `${url}/functions/v1/reservas` : '')
  ).trim();
  return { url, anonKey, menuCmsEndpoint, reservasApiEndpoint };
}

export function isSupabaseConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return /^https:\/\//i.test(url) && anonKey.length > 10;
}

export function normalizeRole(rawRole) {
  const r = String(rawRole || '').trim().toLowerCase();
  if (r === 'admin' || r === 'owner') return 'owner';
  if (r === 'marketing') return 'marketing';
  if (r === 'sala') return 'sala';
  return '';
}

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.access_token) return null;
    if (parsed.expires_at && Date.now() >= Number(parsed.expires_at) - 15_000) {
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

function writeSession(data) {
  try {
    if (!data) {
      sessionStorage.removeItem(SESSION_KEY);
      return;
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch (_) {}
}

export function getAuthSession() {
  return readSession();
}

export function getCurrentRole() {
  const s = readSession();
  return normalizeRole(s?.user?.app_metadata?.role);
}

export function hasRole(allowedRoles) {
  const role = getCurrentRole();
  if (!role) return false;
  return Array.isArray(allowedRoles) ? allowedRoles.includes(role) : role === allowedRoles;
}

export function getAuthHeaders(extra = {}) {
  const { anonKey } = getSupabaseConfig();
  const session = readSession();
  const headers = { ...extra };
  if (anonKey) headers.apikey = anonKey;
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  return headers;
}

export async function signInWithPassword(email, password) {
  const { url, anonKey } = getSupabaseConfig();
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado en src/config/restaurant.js');
  }
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: String(email || '').trim(), password: String(password || '') }),
  });

  if (!res.ok) {
    throw new Error(res.status === 400 ? 'Credenciales incorrectas.' : `Error de acceso (${res.status}).`);
  }

  const data = await res.json();
  const role = normalizeRole(data?.user?.app_metadata?.role);
  if (!role) {
    throw new Error('Este usuario no tiene un rol de personal asignado (owner / marketing / sala).');
  }

  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || '',
    expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    user: {
      id: data.user.id,
      email: data.user.email,
      app_metadata: { role },
    },
  };
  writeSession(session);
  return session;
}

export async function signOut() {
  const { url, anonKey } = getSupabaseConfig();
  const session = readSession();
  if (isSupabaseConfigured() && session?.access_token) {
    fetch(`${url}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
    }).catch(() => {});
  }
  writeSession(null);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ROLE_LABELS = {
  owner: 'Propietario',
  marketing: 'Marketing',
  sala: 'Sala',
};

export function mountAdminAuthBar({ container, onAuthChange, localHint = '' }) {
  if (!container) return;

  const render = () => {
    const configured = isSupabaseConfigured();
    const session = readSession();
    const role = getCurrentRole();

    if (!configured) {
      container.innerHTML = `
        <div class="admin-auth-banner admin-auth-banner--local" role="status">
          <div>
            <strong>Modo local / pre-configuración</strong>
            <p class="admin-auth-note">${escapeHtml(
              localHint ||
                'Añade supabase.url y supabase.anonKey en src/config/restaurant.js para activar inicio de sesión real con roles y sincronización en vivo.'
            )}</p>
          </div>
          <span class="admin-role-badge">LOCAL</span>
        </div>
      `;
      if (typeof onAuthChange === 'function') onAuthChange(null, '');
      return;
    }

    if (session && role) {
      container.innerHTML = `
        <div class="admin-auth-banner admin-auth-banner--active">
          <div class="admin-auth-user">
            <span class="admin-role-badge admin-role-badge--${escapeHtml(role)}">${escapeHtml(
              ROLE_LABELS[role] || role
            )}</span>
            <span>${escapeHtml(session.user?.email || 'Equipo')}</span>
          </div>
          <button type="button" class="btn-secondary btn-secondary--compact" data-admin-logout>Cerrar sesión</button>
        </div>
      `;
      container.querySelector('[data-admin-logout]')?.addEventListener('click', async () => {
        await signOut();
        render();
      });
      if (typeof onAuthChange === 'function') onAuthChange(session, role);
      return;
    }

    container.innerHTML = `
      <form class="admin-login-card" data-admin-login-form>
        <p class="section-kicker">Acceso de equipo · Supabase Auth</p>
        <h3 class="admin-card-title">Iniciar sesión en el panel</h3>
        <div class="admin-fields-grid">
          <div>
            <label for="admin-login-email" class="field-label">Correo electrónico</label>
            <input id="admin-login-email" name="email" type="email" autocomplete="username" required class="field-input" placeholder="equipo@cantrencadis.com" />
          </div>
          <div>
            <label for="admin-login-password" class="field-label">Contraseña</label>
            <input id="admin-login-password" name="password" type="password" autocomplete="current-password" required class="field-input" />
          </div>
        </div>
        <p class="admin-status-msg is-error" data-admin-login-error role="alert" hidden></p>
        <div class="admin-actions-row admin-mt-sm">
          <button type="submit" class="btn-primary">Entrar</button>
        </div>
      </form>
    `;

    const form = container.querySelector('[data-admin-login-form]');
    const errEl = container.querySelector('[data-admin-login-error]');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      const email = form.email?.value || '';
      const password = form.password?.value || '';
      try {
        await signInWithPassword(email, password);
        render();
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'No se pudo iniciar sesión.';
          errEl.hidden = false;
        }
      }
    });

    if (typeof onAuthChange === 'function') onAuthChange(null, '');
  };

  render();
}
