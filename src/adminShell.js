/* Can Trencadís — Unified Admin Header, Flag Language Selector & Burger Drawer Controller */
import { bindAdminHeaderLogout, bindAdminThemeToggle } from './adminAuth.js';
import {
  ADMIN_LANG_KEY,
  ADMIN_LANG_NAMES,
  ADMIN_SUPPORTED_LANGS,
  applyAdminI18n,
  detectAdminLang,
  getAdminLang as getI18nAdminLang,
  setStoredAdminLang,
  tAdmin,
} from './adminI18n.js';

export { ADMIN_LANG_KEY, ADMIN_LANG_NAMES };

const SUPPORTED_LANGS = ADMIN_SUPPORTED_LANGS;

export const ADMIN_FLAG_SVGS = {
  ca: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#f4d03f"/><rect y="1.7" width="16" height="1.7" fill="#c0392b"/><rect y="5.1" width="16" height="1.7" fill="#c0392b"/><rect y="8.5" width="16" height="1.7" fill="#c0392b"/></svg>',
  es: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#aa151b"/><rect y="3" width="16" height="6" fill="#f1bf00"/></svg>',
  en: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#012169"/><path d="M0 0 L16 12 M16 0 L0 12" stroke="#fff" stroke-width="2.5"/><path d="M0 0 L16 12 M16 0 L0 12" stroke="#C8102E" stroke-width="1.2"/><path d="M8 0 V12 M0 6 H16" stroke="#fff" stroke-width="4"/><path d="M8 0 V12 M0 6 H16" stroke="#C8102E" stroke-width="2"/></svg>',
};

const NAV_ITEMS = [
  { id: 'menu', key: 'shell.navMenu', href: '/admin/menu/' },
  { id: 'textos', key: 'shell.navTextos', href: '/admin.html' },
  { id: 'reservas', key: 'shell.navReservas', href: '/admin/reservas/' },
  { id: 'bandeja', key: 'shell.navBandeja', href: '/admin/reservas/bandeja.html' },
  { id: 'instagram', key: 'shell.navInstagram', href: '/admin/instagram/' },
  { id: 'ayuda', key: 'shell.navAyuda', href: '/admin/ayuda.html' },
  { id: 'web', key: 'shell.navWeb', href: '/index.html', external: false },
];

export function getAdminFlagSvg(lang) {
  const key = SUPPORTED_LANGS.includes(lang) ? lang : 'es';
  return ADMIN_FLAG_SVGS[key];
}

export function getAdminLangName(lang) {
  const key = SUPPORTED_LANGS.includes(lang) ? lang : 'es';
  return ADMIN_LANG_NAMES[key];
}

export function getAdminLang() {
  return getI18nAdminLang();
}

export function showAdminToast(msg, isError = false) {
  let root = document.getElementById('admin-toast-root');
  if (!root && document.body) {
    root = document.createElement('div');
    root.id = 'admin-toast-root';
    root.className = 'admin-toast-root';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    root.setAttribute('aria-atomic', 'true');
    document.body.appendChild(root);
  }
  if (!root) return;
  const el = document.createElement('div');
  el.className = `admin-toast${isError ? ' is-error' : ''}`;
  el.textContent = msg;
  root.appendChild(el);
  window.setTimeout(() => {
    el.remove();
  }, isError ? 4600 : 2800);
}

function renderLangDropdownMarkup(menuId) {
  const current = getAdminLang();
  const itemsHtml = SUPPORTED_LANGS.map((code) => {
    const isActive = code === current;
    const name = ADMIN_LANG_NAMES[code];
    return `<button type="button" class="lang-menu-item${isActive ? ' is-active' : ''}" data-admin-lang="${code}" aria-pressed="${isActive ? 'true' : 'false'}" aria-label="${name}" title="${name}">
      ${ADMIN_FLAG_SVGS[code]}
      <span>${name}</span>
    </button>`;
  }).join('');

  return `<div class="lang-dropdown admin-lang-dropdown" data-admin-lang-dropdown>
    <button
      type="button"
      class="lang-toggle"
      data-admin-lang-toggle
      aria-expanded="false"
      aria-controls="${menuId}"
      data-admin-i18n-aria="shell.selectLang"
      data-admin-i18n-title="shell.selectLang"
      aria-label="${tAdmin('shell.selectLang', {}, current)}"
      title="${tAdmin('shell.selectLang', {}, current)}"
    >
      <span class="active-flag-slot" data-admin-active-flag aria-hidden="true">${ADMIN_FLAG_SVGS[current]}</span>
      <svg class="dropdown-chevron" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    </button>
    <div id="${menuId}" class="lang-menu" data-admin-lang-menu hidden>
      ${itemsHtml}
    </div>
  </div>`;
}

function ensureAdminShellMarkup(activePage) {
  const header = document.getElementById('admin-site-header');
  if (!header) return null;

  const lang = getAdminLang();
  header.className = 'site-header admin-site-header is-scrolled';
  header.innerHTML = `<div class="header-inner">
    <div class="header-zone header-zone--left">
      ${renderLangDropdownMarkup('admin-header-lang-menu')}
    </div>
    <a href="/admin/menu/" class="header-brand admin-header-brand" data-admin-i18n-aria="shell.brandAria" aria-label="${tAdmin('shell.brandAria', {}, lang)}">
      <img src="/isotipo.webp" alt="" aria-hidden="true" class="header-isotipo" width="44" height="44" loading="eager" decoding="async" />
      <img src="/logotipo.webp" alt="Can Trencadís" class="header-logo brand-logo" width="680" height="78" loading="eager" decoding="async" />
    </a>
    <div class="header-zone header-zone--right header-right-group">
      <button
        type="button"
        id="admin-burger-btn"
        class="burger-btn"
        aria-expanded="false"
        aria-controls="admin-nav-drawer"
        data-admin-i18n-aria="shell.openMenu"
        data-admin-i18n-title="shell.openMenu"
        aria-label="${tAdmin('shell.openMenu', {}, lang)}"
        title="${tAdmin('shell.openMenu', {}, lang)}"
      >
        <span class="burger-lines" aria-hidden="true">
          <span class="burger-line"></span>
          <span class="burger-line"></span>
          <span class="burger-line"></span>
        </span>
      </button>
    </div>
  </div>`;

  let drawer = document.getElementById('admin-nav-drawer');
  if (!drawer) {
    drawer = document.createElement('div');
    drawer.id = 'admin-nav-drawer';
    drawer.className = 'nav-drawer admin-nav-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('data-admin-i18n-aria', 'shell.drawerAria');
    drawer.setAttribute('aria-label', tAdmin('shell.drawerAria', {}, lang));
    drawer.hidden = true;
    header.insertAdjacentElement('afterend', drawer);
  }

  const navLinksHtml = NAV_ITEMS.map((item) => {
    const isCurrent = item.id === activePage;
    return `<a href="${item.href}" class="drawer-link${isCurrent ? ' is-active' : ''}"${isCurrent ? ' aria-current="page"' : ''} data-admin-drawer-link>
      <span data-admin-i18n="${item.key}">${tAdmin(item.key, {}, lang)}</span>
    </a>`;
  }).join('');

  drawer.innerHTML = `<div class="drawer-topbar">
    <div class="header-zone header-zone--left">
      ${renderLangDropdownMarkup('admin-drawer-lang-menu')}
    </div>
    <span class="drawer-brand">
      <img src="/logotipo.webp" alt="Can Trencadís" class="header-logo brand-logo" width="680" height="78" loading="lazy" decoding="async" />
    </span>
    <div class="header-zone header-zone--right header-right-group">
      <button
        type="button"
        id="admin-drawer-close-btn"
        class="burger-btn burger-btn--drawer"
        data-admin-i18n-aria="shell.closeMenu"
        data-admin-i18n-title="shell.closeMenu"
        aria-label="${tAdmin('shell.closeMenu', {}, lang)}"
        title="${tAdmin('shell.closeMenu', {}, lang)}"
      >
        <span class="burger-lines" aria-hidden="true">
          <span class="burger-line"></span>
          <span class="burger-line"></span>
          <span class="burger-line"></span>
        </span>
      </button>
    </div>
  </div>
  <div class="drawer-body admin-drawer-body">
    <nav class="drawer-nav" data-admin-i18n-aria="shell.drawerNavAria" aria-label="${tAdmin('shell.drawerNavAria', {}, lang)}">
      ${navLinksHtml}
    </nav>
    <div class="drawer-carta-nav admin-drawer-actions-col">
      <p class="drawer-cat-heading" data-admin-i18n="shell.drawerHeading">${tAdmin('shell.drawerHeading', {}, lang)}</p>
      <div class="admin-drawer-controls">
        <button
          type="button"
          class="admin-btn-secondary admin-drawer-ctrl-btn"
          data-admin-theme-toggle
          aria-pressed="false"
          aria-label="${tAdmin('shell.themeToDark', {}, lang)}"
        >
          <span class="admin-theme-icon" data-theme-icon aria-hidden="true"></span>
          <span class="admin-theme-label" data-theme-label>${tAdmin('shell.themeDark', {}, lang)}</span>
        </button>
        <button type="button" class="admin-btn-secondary admin-drawer-ctrl-btn" data-admin-header-logout data-admin-i18n="shell.logout">
          ${tAdmin('shell.logout', {}, lang)}
        </button>
      </div>
      <p class="admin-drawer-meta">Rambla del Poblenou, 88 · Barcelona</p>
    </div>
  </div>`;

  return { header, drawer };
}

function syncAdminLangUI(lang) {
  const safe = SUPPORTED_LANGS.includes(lang) ? lang : 'es';
  document.querySelectorAll('[data-admin-active-flag]').forEach((slot) => {
    slot.innerHTML = ADMIN_FLAG_SVGS[safe];
  });
  document.querySelectorAll('[data-admin-lang]').forEach((btn) => {
    const active = btn.getAttribute('data-admin-lang') === safe;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  applyAdminI18n(safe, document);
}

export function setAdminLang(lang, announce = true) {
  const safe = setStoredAdminLang(lang);
  syncAdminLangUI(safe);
  window.dispatchEvent(new CustomEvent('ct:admin-lang-change', { detail: { lang: safe } }));
  if (announce) {
    showAdminToast(tAdmin('shell.langSwitched', {}, safe));
  }
  return safe;
}

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll(
      'a[href]:not([hidden]), button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), select:not([disabled]):not([hidden]), textarea:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
}

let shellBound = false;

export function initAdminShell(options = {}) {
  const activePage = options.activePage || 'menu';
  const initialLang = detectAdminLang();
  setStoredAdminLang(initialLang);

  const els = ensureAdminShellMarkup(activePage);
  if (!els) {
    syncAdminLangUI(initialLang);
    bindAdminThemeToggle();
    bindAdminHeaderLogout();
    return;
  }

  const { header, drawer } = els;
  const burgerBtn = document.getElementById('admin-burger-btn');
  const closeBtn = document.getElementById('admin-drawer-close-btn');

  const closeAllLangMenus = () => {
    document.querySelectorAll('[data-admin-lang-dropdown]').forEach((wrap) => {
      wrap.classList.remove('is-open');
      const toggle = wrap.querySelector('[data-admin-lang-toggle]');
      const menu = wrap.querySelector('[data-admin-lang-menu]');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    });
    header.classList.remove('has-lang-open');
  };

  let previousOverflow = '';
  const openDrawer = () => {
    closeAllLangMenus();
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    if (burgerBtn) burgerBtn.setAttribute('aria-expanded', 'true');
    window.requestAnimationFrame(() => {
      drawer.classList.add('is-open');
      if (closeBtn) closeBtn.focus();
    });
  };

  const closeDrawer = (restoreFocus = true) => {
    if (drawer.hidden) return;
    closeAllLangMenus();
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (burgerBtn) burgerBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = previousOverflow;
    window.setTimeout(() => {
      if (!drawer.classList.contains('is-open')) {
        drawer.hidden = true;
      }
    }, 260);
    if (restoreFocus && burgerBtn) {
      burgerBtn.focus();
    }
  };

  burgerBtn?.addEventListener('click', () => {
    if (drawer.hidden || !drawer.classList.contains('is-open')) {
      openDrawer();
    } else {
      closeDrawer(true);
    }
  });

  closeBtn?.addEventListener('click', () => closeDrawer(true));

  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) {
      closeDrawer(true);
    }
  });

  drawer.querySelectorAll('[data-admin-drawer-link]').forEach((link) => {
    link.addEventListener('click', () => {
      closeDrawer(false);
    });
  });

  document.querySelectorAll('[data-admin-lang-dropdown]').forEach((wrap) => {
    const toggle = wrap.querySelector('[data-admin-lang-toggle]');
    const menu = wrap.querySelector('[data-admin-lang-menu]');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAllLangMenus();
      if (willOpen) {
        wrap.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
        menu.hidden = false;
        header.classList.add('has-lang-open');
      }
    });

    menu.querySelectorAll('[data-admin-lang]').forEach((item) => {
      item.addEventListener('click', () => {
        const next = item.getAttribute('data-admin-lang') || 'es';
        setAdminLang(next, true);
        closeAllLangMenus();
        toggle.focus();
      });
    });
  });

  syncAdminLangUI(initialLang);
  bindAdminThemeToggle();
  bindAdminHeaderLogout();

  if (!shellBound) {
    shellBound = true;
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-admin-lang-dropdown]')) {
        closeAllLangMenus();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openLang = document.querySelector('[data-admin-lang-dropdown].is-open');
        if (openLang) {
          e.preventDefault();
          closeAllLangMenus();
          openLang.querySelector('[data-admin-lang-toggle]')?.focus();
          return;
        }
        if (!drawer.hidden && drawer.classList.contains('is-open')) {
          e.preventDefault();
          closeDrawer(true);
        }
        return;
      }

      if (e.key === 'Tab' && !drawer.hidden && drawer.classList.contains('is-open')) {
        const focusables = getFocusableElements(drawer);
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
    });
  }
}
