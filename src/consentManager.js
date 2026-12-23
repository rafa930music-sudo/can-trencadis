/* Can Trencadis — Cookie Consent Banner, Granular Controls & Consent Revocation */
const CONSENT_VERSION = '2026-12';
const CONSENT_STORAGE_KEY = 'ct_cookie_consent_v1';

let currentViewConsent = null;
let cookieBannerInitialized = false;
let cookieTriggerBound = false;
let activeBannerKeydownHandler = null;
let lastFocusedBeforeBanner = null;

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const COPY = {
  ca: {
    title: 'Privacitat i galetes',
    desc: 'Fem servir galetes tècniques necessàries i, només si ho acceptes, analítica anònima sense perfilat i càrrega de mapes.',
    closeLabel: 'Tancar configuració de galetes',
    acceptAll: 'Acceptar totes',
    rejectAll: 'Rebutjar',
    configure: 'Configurar',
    savePrefs: 'Desar preferències',
    revokeBtn: 'Revocar consentiment',
    revokedToast: 'Consentiment revocat: només queden actives les galetes tècniques necessàries.',
    moreInfo: 'Política de Cookies',
    statusActive: 'Consentiment actiu',
    statusMinimal: 'Només tècniques necessàries',
    cats: {
      necesarias: { name: 'Necessàries (sempre actives)', desc: 'Idioma, selecció de taula en curs i seguretat bàsica.' },
      analiticas: { name: 'Analítiques (Plausible sense cookies)', desc: 'Mesura anònima de visites per millorar la web.' },
      funcionales: { name: 'Funcionals (Mapes i preferències)', desc: 'Recorda ajustos visuals de la carta i habilita Google Maps incrustat.' },
      marketing: { name: 'Comunicacions', desc: 'Novetats gastronòmiques només si ho sol·licites.' },
    },
  },
  es: {
    title: 'Privacidad y cookies',
    desc: 'Usamos cookies técnicas necesarias y, solo si aceptas, analítica anónima sin perfilado y carga de mapas.',
    closeLabel: 'Cerrar configuración de cookies',
    acceptAll: 'Aceptar todas',
    rejectAll: 'Rechazar',
    configure: 'Configurar',
    savePrefs: 'Guardar preferencias',
    revokeBtn: 'Revocar consentimiento',
    revokedToast: 'Consentimiento revocado: solo quedan activas las cookies técnicas necesarias.',
    moreInfo: 'Política de Cookies',
    statusActive: 'Consentimiento activo',
    statusMinimal: 'Solo técnicas necesarias',
    cats: {
      necesarias: { name: 'Necesarias (siempre activas)', desc: 'Idioma, selección de mesa en curso y seguridad básica.' },
      analiticas: { name: 'Analíticas (Plausible sin cookies)', desc: 'Medición anónima de visitas para mejorar la web.' },
      funcionales: { name: 'Funcionales (Mapas y preferencias)', desc: 'Recuerda ajustes de la carta y habilita Google Maps incrustado.' },
      marketing: { name: 'Comunicaciones', desc: 'Novedades de temporada solo bajo solicitud.' },
    },
  },
  en: {
    title: 'Privacy & cookies',
    desc: 'We use essential technical cookies and, only with your consent, privacy-first analytics and embedded maps.',
    closeLabel: 'Close cookie settings',
    acceptAll: 'Accept all',
    rejectAll: 'Reject all',
    configure: 'Configure',
    savePrefs: 'Save preferences',
    revokeBtn: 'Withdraw consent',
    revokedToast: 'Consent withdrawn: only strictly necessary technical storage remains active.',
    moreInfo: 'Cookie Policy',
    statusActive: 'Consent granted',
    statusMinimal: 'Strictly necessary only',
    cats: {
      necesarias: { name: 'Necessary (always active)', desc: 'Language preference, active table selection, and security.' },
      analiticas: { name: 'Analytics (Cookie-free Plausible)', desc: 'Anonymous visit metrics to improve performance.' },
      funcionales: { name: 'Functional (Maps & preferences)', desc: 'Remembers interactive menu settings and allows embedded Google Maps.' },
      marketing: { name: 'Communications', desc: 'Seasonal updates only when requested.' },
    },
  },
};

function getLang() {
  try {
    const l = localStorage.getItem('ct-lang') || localStorage.getItem('cantrencadis_lang');
    if (l && COPY[l]) return l;
  } catch (_) {}
  return COPY[document.documentElement.lang] ? document.documentElement.lang : 'ca';
}

function readStoredConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.categories) return parsed;
  } catch (_) {}
  return null;
}

export function getCookieConsent() {
  if (!currentViewConsent) {
    currentViewConsent = readStoredConsent();
  }
  return currentViewConsent;
}

export function hasAnalyticsConsent() {
  const c = getCookieConsent();
  return Boolean(c && c.categories && c.categories.analiticas === true);
}

export function hasFunctionalConsent() {
  const c = getCookieConsent();
  return Boolean(c && c.categories && c.categories.funcionales === true);
}

function syncCookieStatusLabels() {
  if (typeof document === 'undefined') return;
  const lang = getLang();
  const copy = COPY[lang] || COPY.ca;
  const c = getCookieConsent();
  const hasOptional = Boolean(
    c && c.categories && (c.categories.analiticas || c.categories.funcionales || c.categories.marketing)
  );
  document.querySelectorAll('[data-cookie-status]').forEach((el) => {
    el.textContent = hasOptional ? copy.statusActive : copy.statusMinimal;
    el.classList.toggle('ct-badge--success', hasOptional);
    el.classList.toggle('ct-badge--neutral', !hasOptional);
  });
}

function loadPlausibleIfAllowed() {
  if (!hasAnalyticsConsent() || typeof document === 'undefined') return;
  if (typeof window !== 'undefined') {
    const h = window.location.hostname || '';
    if (h === 'localhost' || h === '127.0.0.1' || window.location.protocol === 'file:') return;
  }
  if (document.querySelector('script[data-ct-plausible]')) return;
  window.plausible =
    window.plausible ||
    function () {
      (window.plausible.q = window.plausible.q || []).push(arguments);
    };
  const s = document.createElement('script');
  s.defer = true;
  s.dataset.domain = 'cantrencadis.com';
  s.dataset.ctPlausible = 'true';
  s.src = 'https://plausible.io/js/script.js';
  document.head.appendChild(s);
}

function removeThirdPartyScriptsOnRevoke() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('script[data-ct-plausible]').forEach((s) => s.remove());
  if (typeof window !== 'undefined' && window.plausible) {
    window.plausible = undefined;
  }
}

function saveConsent(categories, { revoked = false } = {}) {
  currentViewConsent = {
    version: CONSENT_VERSION,
    timestamp: new Date().toISOString(),
    categories: {
      necesarias: true,
      analiticas: Boolean(categories.analiticas),
      funcionales: Boolean(categories.funcionales),
      marketing: Boolean(categories.marketing),
    },
  };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(currentViewConsent));
  } catch (_) {}
  if (currentViewConsent.categories.analiticas) {
    loadPlausibleIfAllowed();
  } else {
    removeThirdPartyScriptsOnRevoke();
  }
  syncCookieStatusLabels();
  window.dispatchEvent(new CustomEvent('ct:consent-updated', { detail: currentViewConsent }));
  if (revoked) {
    window.dispatchEvent(new CustomEvent('ct:consent-revoked', { detail: currentViewConsent }));
  }
}

export function revokeCookieConsent() {
  saveConsent({ necesarias: true, analiticas: false, funcionales: false, marketing: false }, { revoked: true });
  const copy = COPY[getLang()] || COPY.ca;
  const toast = typeof document !== 'undefined' ? document.getElementById('site-toast') : null;
  if (toast) {
    toast.textContent = copy.revokedToast;
    toast.hidden = false;
    toast.classList.add('is-visible');
    window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => {
        if (!toast.classList.contains('is-visible')) toast.hidden = true;
      }, 280);
    }, 3200);
  }
}

function hasActiveBlockingOverlay() {
  if (typeof document === 'undefined') return false;
  const navDrawer = document.getElementById('universal-nav-drawer');
  const drawerOpen = Boolean(navDrawer && navDrawer.classList.contains('is-open') && !navDrawer.hidden);
  const lightboxOpen = Boolean(document.querySelector('.ct-lightbox.is-open'));
  const orderTrayOpen = Boolean(document.querySelector('#order-tray-root .order-tray-overlay'));
  return drawerOpen || lightboxOpen || orderTrayOpen;
}

export function closeCookieBanner(banner) {
  if (typeof document === 'undefined') return;
  const target = banner || document.getElementById('ct-cookie-banner');
  if (activeBannerKeydownHandler) {
    document.removeEventListener('keydown', activeBannerKeydownHandler);
    activeBannerKeydownHandler = null;
  }

  // Always clear any residual aria-modal / inert / scroll lock left behind
  if (document.body) {
    document.body.classList.remove('has-cookie-banner');
    document.body.removeAttribute('aria-modal');
    if ('inert' in document.body) document.body.inert = false;
    document.body.removeAttribute('inert');
    if (!hasActiveBlockingOverlay() && document.body.style.overflow === 'hidden') {
      document.body.style.overflow = '';
      document.body.style.overflowY = '';
    }
  }
  const siteHeader = document.getElementById('site-header');
  if (siteHeader) {
    if ('inert' in siteHeader) siteHeader.inert = false;
    siteHeader.removeAttribute('inert');
  }

  const focusTarget =
    lastFocusedBeforeBanner && document.contains(lastFocusedBeforeBanner) ? lastFocusedBeforeBanner : null;
  lastFocusedBeforeBanner = null;

  if (target) {
    target.classList.remove('is-open');
    target.classList.add('is-hiding');
    target.setAttribute('aria-hidden', 'true');
    target.removeAttribute('aria-modal');
    target.style.pointerEvents = 'none';
    target.style.display = 'none';
    target.hidden = true;
    if (target.parentNode) {
      target.remove();
    }
  }

  if (focusTarget && typeof focusTarget.focus === 'function') {
    try {
      focusTarget.focus({ preventScroll: true });
    } catch (_) {
      focusTarget.focus();
    }
  }
}

export function openCookieBanner(showConfig = false) {
  if (typeof document === 'undefined') return;
  const stale = document.getElementById('ct-cookie-banner');
  const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!stale || !activeEl || !stale.contains(activeEl)) {
    lastFocusedBeforeBanner = activeEl;
  }
  if (stale) {
    stale.classList.remove('is-open');
    stale.hidden = true;
    stale.style.display = 'none';
    stale.remove();
  }
  if (activeBannerKeydownHandler) {
    document.removeEventListener('keydown', activeBannerKeydownHandler);
    activeBannerKeydownHandler = null;
  }

  const lang = getLang();
  const copy = COPY[lang] || COPY.ca;
  const cookiePolicyHref = './cookies.html';
  const stored = getCookieConsent();
  const current = (stored && stored.categories) || {
    necesarias: true,
    analiticas: false,
    funcionales: false,
    marketing: false,
  };

  const banner = document.createElement('aside');
  banner.id = 'ct-cookie-banner';
  banner.className = 'cookie-consent-banner is-open';
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-label', copy.title);
  banner.setAttribute('tabindex', '-1');
  if (showConfig) banner.dataset.userOpened = '1';

  banner.innerHTML = `
    <div class="cookie-banner-head">
      <h2 class="cookie-banner-title">${escapeHtml(copy.title)}</h2>
      <div class="cookie-banner-head-actions">
        <a href="${escapeHtml(cookiePolicyHref)}" class="cookie-banner-link">${escapeHtml(copy.moreInfo)}</a>
        <button type="button" id="ct-cookie-close" class="cookie-banner-close" aria-label="${escapeHtml(copy.closeLabel)}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>
    <p class="cookie-banner-desc">${escapeHtml(copy.desc)}</p>
    <div id="ct-cookie-config" class="cookie-config-panel" ${showConfig ? '' : 'hidden'}>
      ${Object.entries(copy.cats)
        .map(
          ([key, info]) => `
          <label class="cookie-cat-row">
            <input type="checkbox" data-cookie-cat="${escapeHtml(key)}" ${
            key === 'necesarias' ? 'checked disabled' : current[key] ? 'checked' : ''
          } />
            <span>
              <strong>${escapeHtml(info.name)}</strong>
              <small>${escapeHtml(info.desc)}</small>
            </span>
          </label>`
        )
        .join('')}
      <div class="cookie-config-actions">
        <button type="button" id="ct-cookie-save" class="cookie-btn cookie-btn--primary cookie-btn--save">
          ${escapeHtml(copy.savePrefs)}
        </button>
        <button type="button" id="ct-cookie-revoke" class="cookie-btn cookie-btn--ghost">
          ${escapeHtml(copy.revokeBtn)}
        </button>
      </div>
    </div>
    <div class="cookie-banner-actions">
      <button type="button" id="ct-cookie-reject" class="cookie-btn cookie-btn--ghost">${escapeHtml(copy.rejectAll)}</button>
      <button type="button" id="ct-cookie-toggle" class="cookie-btn cookie-btn--ghost">${escapeHtml(copy.configure)}</button>
      <button type="button" id="ct-cookie-accept" class="cookie-btn cookie-btn--primary">${escapeHtml(copy.acceptAll)}</button>
    </div>
  `;

  document.body.appendChild(banner);
  document.body.classList.add('has-cookie-banner');

  const getFocusable = () =>
    Array.from(
      banner.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el instanceof HTMLElement && !el.closest('[hidden]') && el.offsetParent !== null);

  activeBannerKeydownHandler = (e) => {
    if (!document.body.contains(banner) || e.defaultPrevented) return;
    const langOpen = Boolean(document.querySelector('[data-lang-dropdown].is-open'));
    if (hasActiveBlockingOverlay() || langOpen) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeCookieBanner(banner);
      return;
    }
    if (e.key === 'Tab' && banner.contains(document.activeElement)) {
      const focusables = getFocusable();
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', activeBannerKeydownHandler);

  if (showConfig) {
    window.requestAnimationFrame(() => {
      const initialFocus = banner.querySelector('#ct-cookie-accept') || banner.querySelector('#ct-cookie-close') || banner;
      if (initialFocus instanceof HTMLElement) {
        try {
          initialFocus.focus({ preventScroll: true });
        } catch (_) {
          initialFocus.focus();
        }
      }
    });
  }

  banner.querySelector('#ct-cookie-close')?.addEventListener('click', (e) => {
    e.preventDefault();
    saveConsent({ necesarias: true, analiticas: false, funcionales: false, marketing: false });
    closeCookieBanner(banner);
  });
  banner.querySelector('#ct-cookie-accept')?.addEventListener('click', (e) => {
    e.preventDefault();
    saveConsent({ necesarias: true, analiticas: true, funcionales: true, marketing: false });
    closeCookieBanner(banner);
  });
  banner.querySelector('#ct-cookie-reject')?.addEventListener('click', (e) => {
    e.preventDefault();
    saveConsent({ necesarias: true, analiticas: false, funcionales: false, marketing: false });
    closeCookieBanner(banner);
  });
  banner.querySelector('#ct-cookie-toggle')?.addEventListener('click', (e) => {
    e.preventDefault();
    const panel = banner.querySelector('#ct-cookie-config');
    if (panel) panel.hidden = !panel.hidden;
  });
  banner.querySelector('#ct-cookie-save')?.addEventListener('click', (e) => {
    e.preventDefault();
    const cats = { necesarias: true };
    banner.querySelectorAll('[data-cookie-cat]').forEach((chk) => {
      const k = chk.getAttribute('data-cookie-cat');
      if (k && k !== 'necesarias') cats[k] = Boolean(chk.checked);
    });
    saveConsent(cats);
    closeCookieBanner(banner);
  });
  banner.querySelector('#ct-cookie-revoke')?.addEventListener('click', (e) => {
    e.preventDefault();
    revokeCookieConsent();
    closeCookieBanner(banner);
  });
}

function bindGlobalCookieTriggers() {
  if (cookieTriggerBound || typeof document === 'undefined') return;
  cookieTriggerBound = true;
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    if (target.closest('.footer-cookie-pref-btn, .cookie-settings-btn, [data-open-cookie-prefs], [data-cookie-prefs]')) {
      e.preventDefault();
      e.stopPropagation();
      openCookieBanner(true);
      return;
    }
    if (target.closest('[data-revoke-cookie-prefs]')) {
      e.preventDefault();
      revokeCookieConsent();
    }
  });
  window.addEventListener('ct:lang-changed', syncCookieStatusLabels);
}

export function initCookieConsent() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  currentViewConsent = readStoredConsent();
  if (currentViewConsent && currentViewConsent.categories && currentViewConsent.categories.analiticas) {
    loadPlausibleIfAllowed();
  }
  syncCookieStatusLabels();
  bindGlobalCookieTriggers();

  if (cookieBannerInitialized) return;
  cookieBannerInitialized = true;

  if (currentViewConsent) {
    return;
  }

  const r = document.documentElement;
  const splash = document.getElementById('ct-splash') || document.getElementById('splash');
  const splashStillRunning =
    !r.hasAttribute('data-ct-splash-done') &&
    !r.hasAttribute('data-ct-splash-cooldown') &&
    (r.classList.contains('ct-preloading') ||
      Boolean(splash && !splash.classList.contains('is-hiding') && splash.style.display !== 'none'));
  if (splashStillRunning) {
    let shown = false;
    const showAfterSplash = () => {
      if (shown) return;
      shown = true;
      window.removeEventListener('ct:splash-ended', showAfterSplash);
      openCookieBanner(false);
    };
    window.addEventListener('ct:splash-ended', showAfterSplash, { once: true });
    window.setTimeout(showAfterSplash, 2300);
    return;
  }

  openCookieBanner(false);
}

// Expose single global cookie preferences open/close API
if (typeof window !== 'undefined') {
  window.ctOpenCookiePrefs = function () {
    try {
      openCookieBanner(true);
    } catch (err) {
      console.error('[Can Trencadis] ctOpenCookiePrefs error:', err);
    }
  };
  window.ctCloseCookiePrefs = function () {
    try {
      closeCookieBanner();
    } catch (err) {
      console.error('[Can Trencadis] ctCloseCookiePrefs error:', err);
    }
  };
}

if (typeof document !== 'undefined') {
  bindGlobalCookieTriggers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCookieConsent);
  } else {
    initCookieConsent();
  }
}
