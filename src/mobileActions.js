/* Can Trencadis — Mobile Bottom Navigation Bar & Hospitality Quick Parity Actions */
import { detectActiveLang } from './i18n.js';

const LABELS = {
  ca: {
    ariaNav: 'Navegació principal mòbil',
    home: 'Inici',
    history: 'Història',
    menu: 'La Carta',
    visit: 'Reserves',
    contact: 'Contacte',
  },
  es: {
    ariaNav: 'Navegación principal móvil',
    home: 'Inicio',
    history: 'Historia',
    menu: 'La Carta',
    visit: 'Reservas',
    contact: 'Contacto',
  },
  en: {
    ariaNav: 'Mobile main navigation',
    home: 'Home',
    history: 'Story',
    menu: 'Menu',
    visit: 'Book',
    contact: 'Contact',
  },
};

function getCopy() {
  const l = detectActiveLang();
  return LABELS[l] || LABELS.ca;
}

export function initMobileActions() {
  if (typeof document === 'undefined') return;

  const pageKind = (document.body && document.body.dataset.page) || 'index';
  const copy = getCopy();

  let nav = document.getElementById('mobile-bottom-nav');
  if (!nav) {
    const items = [
      {
        id: 'index',
        href: './index.html',
        i18n: 'nav.home',
        label: copy.home,
        icon: '<svg class="bottom-nav-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"></path></svg>',
      },
      {
        id: 'historia',
        href: './historia.html',
        i18n: 'nav.history',
        label: copy.history,
        icon: '<svg class="bottom-nav-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>',
      },
      {
        id: 'carta',
        href: './carta.html',
        i18n: 'nav.tabMenu',
        label: copy.menu,
        icon: '<svg class="bottom-nav-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18"></path><path d="M5 18a7 7 0 0 1 14 0"></path><path d="M12 8V6"></path><circle cx="12" cy="5" r="1"></circle><path d="M2 21h20"></path></svg>',
      },
      {
        id: 'visita',
        href: './reservar.html',
        i18n: 'nav.reserve',
        label: copy.visit,
        icon: '<svg class="bottom-nav-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"></rect><path d="M8 2v4"></path><path d="M16 2v4"></path><path d="M3 10h18"></path></svg>',
      },
      {
        id: 'contacto',
        href: './contacto.html',
        i18n: 'nav.contact',
        label: copy.contact,
        icon: '<svg class="bottom-nav-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.86 19.86 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"></path></svg>',
      },
    ];

    nav = document.createElement('nav');
    nav.id = 'mobile-bottom-nav';
    nav.className = 'mobile-bottom-nav';
    nav.setAttribute('aria-label', copy.ariaNav);

    nav.innerHTML = items
      .map((item) => {
        const active =
          item.id === 'visita' ? pageKind === 'visita' || pageKind === 'reservar' : pageKind === item.id;
        return `
        <a href="${item.href}" class="bottom-nav-item${active ? ' is-active' : ''}"${
          active ? ' aria-current="page"' : ''
        } data-mobile-nav-id="${item.id}">
          <span class="icon-gold-wrap bottom-nav-icon-wrap" aria-hidden="true">${item.icon}</span>
          <span class="bottom-nav-label" data-i18n="${item.i18n}">${item.label}</span>
        </a>
      `;
      })
      .join('');

    document.body.appendChild(nav);
  } else {
    nav.querySelectorAll('[data-mobile-nav-id]').forEach((anchor) => {
      const id = anchor.getAttribute('data-mobile-nav-id');
      const active =
        id === 'visita' ? pageKind === 'visita' || pageKind === 'reservar' : pageKind === id;
      anchor.classList.toggle('is-active', active);
      if (active) anchor.setAttribute('aria-current', 'page');
      else anchor.removeAttribute('aria-current');
    });
  }

  document.body.classList.add('has-mobile-bottom-nav');

  const syncMobileLabels = (nextLang) => {
    const l = nextLang && LABELS[nextLang] ? nextLang : detectActiveLang();
    const nextCopy = LABELS[l] || LABELS.ca;
    nav.setAttribute('aria-label', nextCopy.ariaNav);
    const keyMap = { index: 'home', historia: 'history', carta: 'menu', visita: 'visit', contacto: 'contact' };
    nav.querySelectorAll('[data-mobile-nav-id]').forEach((anchor) => {
      const id = anchor.getAttribute('data-mobile-nav-id');
      const labelSpan = anchor.querySelector('.bottom-nav-label');
      const copyKey = id ? keyMap[id] : '';
      if (labelSpan && copyKey && nextCopy[copyKey]) {
        labelSpan.textContent = nextCopy[copyKey];
      }
    });
  };

  syncMobileLabels(detectActiveLang());

  if (window.__ctMobileNavLangHandler) {
    window.removeEventListener('ct:lang-changed', window.__ctMobileNavLangHandler);
  }
  window.__ctMobileNavLangHandler = (ev) => {
    syncMobileLabels(ev && ev.detail && ev.detail.lang);
  };
  window.addEventListener('ct:lang-changed', window.__ctMobileNavLangHandler);
}
