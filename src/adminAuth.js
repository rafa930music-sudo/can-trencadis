/* Can Trencadis — Lightweight Supabase Auth & RBAC Helper for /admin* */
import { RESTAURANT_CONFIG } from './config/restaurant.js';
import { tAdmin } from './adminI18n.js';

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
  return (
    /^https:\/\//i.test(url) &&
    !/^https:\/\/supabase\.co\/?$/i.test(url) &&
    anonKey.length > 10 &&
    !/^sb_secret_/i.test(anonKey)
  );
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
    if (res.status === 400 || res.status === 401) {
      throw new Error('Credenciales incorrectas o acceso denegado.');
    }
    throw new Error(`Error de acceso (${res.status}).`);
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

function getRoleLabel(role) {
  if (role === 'owner') return tAdmin('auth.roleOwner');
  if (role === 'marketing') return tAdmin('auth.roleMarketing');
  if (role === 'sala') return tAdmin('auth.roleSala');
  return role;
}

export function mountAdminAuthBar({ container, onAuthChange, localHint = '', localHintKey = '' }) {
  if (!container) return;

  let initialized = false;
  const render = (notify = true) => {
    const configured = isSupabaseConfigured();
    const session = readSession();
    const role = getCurrentRole();

    if (!configured) {
      const hintText = localHintKey ? tAdmin(localHintKey) : localHint || tAdmin('auth.localHintDefault');
      container.innerHTML = `
        <div class="admin-auth-banner" role="status">
          <div>
            <p class="admin-auth-note"><strong>${escapeHtml(tAdmin('auth.localMode'))}</strong> · ${escapeHtml(hintText)}</p>
          </div>
        </div>
      `;
      if (notify && typeof onAuthChange === 'function') onAuthChange(null, '');
      return;
    }

    if (session && role) {
      container.innerHTML = `
        <div class="admin-auth-banner">
          <div class="admin-auth-user">
            <span class="admin-role-text">${escapeHtml(getRoleLabel(role))}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHtml(session.user?.email || tAdmin('auth.team'))}</span>
          </div>
          <button type="button" class="admin-btn-secondary" data-admin-logout>${escapeHtml(tAdmin('shell.logout'))}</button>
        </div>
      `;
      container.querySelector('[data-admin-logout]')?.addEventListener('click', async () => {
        await signOut();
        render(true);
      });
      if (notify && typeof onAuthChange === 'function') onAuthChange(session, role);
      return;
    }

    container.innerHTML = `
      <form class="admin-login-card" data-admin-login-form>
        <p class="section-kicker">${escapeHtml(tAdmin('auth.kicker'))}</p>
        <h2 class="admin-card-title">${escapeHtml(tAdmin('auth.loginTitle'))}</h2>
        <div class="admin-fields-grid">
          <div>
            <label for="admin-login-email" class="field-label">${escapeHtml(tAdmin('auth.email'))}</label>
            <input id="admin-login-email" name="email" type="email" autocomplete="username" required class="field-input" placeholder="equipo@cantrencadis.com" />
          </div>
          <div>
            <label for="admin-login-password" class="field-label">${escapeHtml(tAdmin('auth.password'))}</label>
            <input id="admin-login-password" name="password" type="password" autocomplete="current-password" required class="field-input" />
          </div>
        </div>
        <p class="admin-status-msg is-error" data-admin-login-error role="alert" hidden></p>
        <div class="admin-actions-row admin-mt-sm">
          <button type="submit" class="btn-primary">${escapeHtml(tAdmin('auth.enter'))}</button>
        </div>
      </form>
    `;

    const form = container.querySelector('[data-admin-login-form]');
    const errEl = container.querySelector('[data-admin-login-error]');
    const submitBtn = form?.querySelector('button[type="submit"]');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      const email = form.email?.value || '';
      const password = form.password?.value || '';
      const originalLabel = submitBtn?.textContent || tAdmin('auth.enter');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = tAdmin('auth.entering');
      }
      try {
        await signInWithPassword(email, password);
        render(true);
      } catch (err) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
        if (errEl) {
          errEl.textContent = err.message || tAdmin('auth.loginError');
          errEl.hidden = false;
        }
      }
    });

    if (notify && typeof onAuthChange === 'function') onAuthChange(null, '');
  };

  render(true);
  initialized = true;
  if (typeof window !== 'undefined') {
    window.addEventListener('ct:admin-lang-change', () => {
      if (!initialized) return;
      render(false);
    });
  }
}

const ADMIN_THEME_KEY = 'ct_admin_theme';

const SUN_ICON_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

const MOON_ICON_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';

export function getAdminTheme() {
  const attr = document.documentElement.getAttribute('data-admin-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    const saved = localStorage.getItem(ADMIN_THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (_) {}
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncThemeButtons(theme, selector = '[data-admin-theme-toggle]') {
  const isDark = theme === 'dark';
  document.querySelectorAll(selector).forEach((btn) => {
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      isDark ? tAdmin('shell.themeToLight') : tAdmin('shell.themeToDark')
    );
    const iconSlot = btn.querySelector('[data-theme-icon]');
    const labelSlot = btn.querySelector('[data-theme-label]');
    if (iconSlot) iconSlot.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
    if (labelSlot) labelSlot.textContent = isDark ? tAdmin('shell.themeLight') : tAdmin('shell.themeDark');
  });
}

export function setAdminTheme(theme, persist = true) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-admin-theme', next);
  if (persist) {
    try {
      localStorage.setItem(ADMIN_THEME_KEY, next);
    } catch (_) {}
  }
  syncThemeButtons(next);
  return next;
}

export function toggleAdminTheme() {
  return setAdminTheme(getAdminTheme() === 'dark' ? 'light' : 'dark', true);
}

let systemThemeListenerBound = false;

export function bindAdminThemeToggle(selector = '[data-admin-theme-toggle]') {
  const current = getAdminTheme();
  setAdminTheme(current, false);

  document.querySelectorAll(selector).forEach((btn) => {
    if (btn.dataset.themeBound === '1') return;
    btn.dataset.themeBound = '1';
    btn.addEventListener('click', () => {
      toggleAdminTheme();
    });
  });

  if (!systemThemeListenerBound && window.matchMedia) {
    systemThemeListenerBound = true;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (ev) => {
      let saved = null;
      try {
        saved = localStorage.getItem(ADMIN_THEME_KEY);
      } catch (_) {}
      if (saved === 'dark' || saved === 'light') return;
      setAdminTheme(ev.matches ? 'dark' : 'light', false);
    };
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', handler);
    window.addEventListener('ct:admin-lang-change', () => {
      syncThemeButtons(getAdminTheme(), selector);
    });
  }
}

export function bindAdminHeaderLogout(selector = '[data-admin-header-logout]') {
  bindAdminThemeToggle();
  document.querySelectorAll(selector).forEach((btn) => {
    if (btn.dataset.logoutBound === '1') return;
    btn.dataset.logoutBound = '1';
    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      const originalText = btn.textContent || tAdmin('shell.logout');
      btn.textContent = tAdmin('shell.loggingOut');
      try {
        await signOut();
      } catch (_) {}
      try {
        // Send intentionally invalid Basic credentials to prompt browsers to drop cached realm auth.
        await fetch('/admin/api/logout', {
          method: 'GET',
          cache: 'no-store',
          credentials: 'include',
          headers: { Authorization: `Basic ${btoa('logout:logout')}` },
        });
      } catch (_) {}
      window.location.href = '/index.html';
      window.setTimeout(() => {
        btn.disabled = false;
        btn.textContent = originalText;
      }, 2500);
    });
  });
}

