/* Can Trencadis — Unified Header Live Status & Shared Config Hydration */
import RESTAURANT_CONFIG, { getMadridDateIso, isHolidayDate } from './config/restaurant.js';
import { detectActiveLang } from './i18n.js';

function computeHeaderOpenNow() {
  try {
    if (isHolidayDate(getMadridDateIso())) return false;
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const map = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });
    const weekday = String(map.weekday || '').toLowerCase();
    const hour = Number(map.hour);
    const minute = Number(map.minute);
    if (!Number.isFinite(hour) || !Number.isFinite(minute) || weekday === 'mon') return false;
    const mins = hour * 60 + minute;
    return (mins >= 13 * 60 && mins <= 16 * 60) || (mins >= 20 * 60 && mins <= 23 * 60 + 30);
  } catch (_) {
    return false;
  }
}

function renderExtraSocialLinks(root = document) {
  const extras = Array.isArray(RESTAURANT_CONFIG.links.extraSocialLinks)
    ? RESTAURANT_CONFIG.links.extraSocialLinks.filter((x) => x && x.url && x.label)
    : [];

  root.querySelectorAll('.footer-social-row').forEach((row) => {
    row.querySelectorAll('[data-extra-social="true"]').forEach((n) => n.remove());
    extras.forEach((item) => {
      const a = document.createElement('a');
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'social-icon-gold icon-gold-wrap social-icon-gold--text';
      a.dataset.extraSocial = 'true';
      a.setAttribute('aria-label', item.label);
      const span = document.createElement('span');
      span.textContent = String(item.short || item.label).slice(0, 3).toUpperCase();
      a.appendChild(span);
      row.appendChild(a);
    });
  });
}

function hydrateSharedContactData(root = document) {
  const cfg = RESTAURANT_CONFIG;
  root.querySelectorAll('[data-config-street]').forEach((el) => {
    el.textContent = cfg.address.street;
  });
  root.querySelectorAll('[data-config-district]').forEach((el) => {
    el.textContent = cfg.address.district;
  });
  root.querySelectorAll('[data-config-phone]').forEach((el) => {
    el.textContent = cfg.contact.phoneInternational;
    if (el.tagName === 'A') el.setAttribute('href', `tel:${cfg.contact.phoneE164}`);
  });
  root.querySelectorAll('[data-config-email]').forEach((el) => {
    el.textContent = cfg.contact.email;
    if (el.tagName === 'A') el.setAttribute('href', `mailto:${cfg.contact.email}`);
  });
}

function syncHeaderStatusPill(pill, lang) {
  const titleMap = {
    ca: RESTAURANT_CONFIG.hours.scheduleSummary.ca,
    es: RESTAURANT_CONFIG.hours.scheduleSummary.es,
    en: RESTAURANT_CONFIG.hours.scheduleSummary.en,
  };
  const openMap = { ca: 'Obert ara', es: 'Abierto ahora', en: 'Open now' };
  const closedMap = { ca: 'Tancat ara', es: 'Cerrado ahora', en: 'Closed now' };
  const isOpen = computeHeaderOpenNow();
  pill.classList.toggle('is-open', isOpen);
  pill.classList.toggle('is-closed', !isOpen);
  pill.setAttribute('title', titleMap[lang] || titleMap.ca);
  const textNode = pill.querySelector('.live-status-text');
  if (textNode) {
    textNode.textContent = isOpen ? openMap[lang] || openMap.ca : closedMap[lang] || closedMap.ca;
  }
}

function injectHeaderLiveStatus(root = document) {
  const headerRight = root.querySelector('#site-header .header-zone--right');
  if (!headerRight || headerRight.querySelector('[data-header-live-status]')) return;

  const pill = document.createElement('span');
  pill.className = 'live-status-pill live-status-pill--header';
  pill.dataset.liveStatus = '';
  pill.dataset.headerLiveStatus = 'true';

  const dot = document.createElement('span');
  dot.className = 'live-status-dot';
  dot.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'live-status-text';

  pill.appendChild(dot);
  pill.appendChild(text);

  syncHeaderStatusPill(pill, detectActiveLang());

  const burgerBtn = headerRight.querySelector('#burger-btn');
  if (burgerBtn) {
    headerRight.insertBefore(pill, burgerBtn);
  } else {
    headerRight.appendChild(pill);
  }

  if (typeof window !== 'undefined' && !window.__ctHeaderStatusLangBound) {
    window.__ctHeaderStatusLangBound = true;
    window.addEventListener('ct:lang-changed', (ev) => {
      const nextLang = (ev && ev.detail && ev.detail.lang) || detectActiveLang();
      document.querySelectorAll('[data-header-live-status]').forEach((el) => {
        syncHeaderStatusPill(el, nextLang);
      });
    });
  }
}

function syncOptionalOwnerBlocks(root = document) {
  const cfg = RESTAURANT_CONFIG;

  root.querySelectorAll('[data-gift-card-block]').forEach((block) => {
    const url = String(cfg.links.tarjetaRegaloUrl || '').trim();
    if (!url || url.includes('[PENDIENTE')) {
      block.hidden = true;
      block.setAttribute('aria-hidden', 'true');
    } else {
      block.hidden = false;
      block.removeAttribute('aria-hidden');
      const link = block.querySelector('a[data-gift-card-link]');
      if (link) link.setAttribute('href', url);
    }
  });

  const endpoint = String(cfg.links.newsletterEndpoint || '').trim();
  const isNewsletterConfigured = Boolean(endpoint && !endpoint.includes('[PENDIENTE'));

  root.querySelectorAll('[data-newsletter-block]').forEach((block) => {
    const form = block.querySelector('form');
    const submitBtn = block.querySelector('button[type="submit"]');
    const notice = block.querySelector('[data-newsletter-pending-notice]');
    const checkbox = block.querySelector('input[type="checkbox"]');
    if (form) form.dataset.endpoint = isNewsletterConfigured ? endpoint : '';
    if (submitBtn) submitBtn.disabled = !isNewsletterConfigured;
    if (checkbox && !isNewsletterConfigured) {
      checkbox.disabled = true;
      checkbox.checked = false;
    }
    if (notice) notice.hidden = isNewsletterConfigured;
  });
}

function detectCountryFromBrowserLang() {
  try {
    const nav = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
    if (!nav) return 'ES';
    if (nav === 'en-gb' || nav.startsWith('en-gb')) return 'GB';
    if (nav === 'en-au' || nav.startsWith('en-au')) return 'AU';
    if (nav === 'en-nz' || nav.startsWith('en-nz')) return 'NZ';
    if (nav === 'en-ie' || nav.startsWith('en-ie')) return 'IE';
    if (nav === 'en-ca' || nav.startsWith('en-ca')) return 'CA';
    if (nav.startsWith('en')) return 'US';
    if (nav.startsWith('fr')) return 'FR';
    if (nav.startsWith('de-ch')) return 'CH';
    if (nav.startsWith('de-at')) return 'AT';
    if (nav.startsWith('de')) return 'DE';
    if (nav.startsWith('it')) return 'IT';
    if (nav.startsWith('pt-br')) return 'BR';
    if (nav.startsWith('pt')) return 'PT';
    if (nav.startsWith('nl-be')) return 'BE';
    if (nav.startsWith('nl')) return 'NL';
    if (nav.startsWith('da')) return 'DK';
    if (nav.startsWith('sv')) return 'SE';
    if (nav.startsWith('nb') || nav.startsWith('nn') || nav.startsWith('no')) return 'NO';
    if (nav.startsWith('fi')) return 'FI';
    if (nav.startsWith('pl')) return 'PL';
    if (nav.startsWith('ja')) return 'JP';
    if (nav.startsWith('ko')) return 'KR';
    if (nav.startsWith('zh')) return 'CN';
    if (nav.startsWith('ru')) return 'RU';
    if (nav.startsWith('es-mx')) return 'MX';
    if (nav.startsWith('es-ar')) return 'AR';
    if (nav.startsWith('es-co')) return 'CO';
    if (nav.startsWith('es-cl')) return 'CL';
    if (nav.startsWith('es-pe')) return 'PE';
    if (nav.startsWith('es-ve')) return 'VE';
  } catch (_) {}
  return 'ES';
}

const INTERNATIONAL_COUNTRIES = [
  { code: 'ES', name: 'España', prefix: '+34', placeholder: '612 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#aa151b"/><rect y="4.5" width="24" height="9" fill="#f1bf00"/></svg>' },
  { code: 'FR', name: 'Francia', prefix: '+33', placeholder: '6 12 34 56 78', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#0055a5"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ef4135"/></svg>' },
  { code: 'GB', name: 'Reino Unido', prefix: '+44', placeholder: '7400 123456', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#012169"/><path d="M0 0l24 18m0-18L0 18" stroke="#fff" stroke-width="3"/><path d="M0 0l24 18m0-18L0 18" stroke="#C8102E" stroke-width="1.5"/><path d="M12 0v18M0 9h24" stroke="#fff" stroke-width="5"/><path d="M12 0v18M0 9h24" stroke="#C8102E" stroke-width="3"/></svg>' },
  { code: 'DE', name: 'Alemania', prefix: '+49', placeholder: '151 23456789', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#000"/><rect y="6" width="24" height="6" fill="#d00"/><rect y="12" width="24" height="6" fill="#ffce00"/></svg>' },
  { code: 'IT', name: 'Italia', prefix: '+39', placeholder: '320 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#009246"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ce2b37"/></svg>' },
  { code: 'PT', name: 'Portugal', prefix: '+351', placeholder: '912 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="9.6" height="18" fill="#006600"/><rect x="9.6" width="14.4" height="18" fill="#ff0000"/><circle cx="9.6" cy="9" r="4" fill="#ffcc00"/></svg>' },
  { code: 'NL', name: 'Países Bajos', prefix: '+31', placeholder: '6 12345678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ae1c28"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#21468b"/></svg>' },
  { code: 'BE', name: 'Bélgica', prefix: '+32', placeholder: '470 12 34 56', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#000"/><rect x="8" width="8" height="18" fill="#fdda24"/><rect x="16" width="8" height="18" fill="#ef3340"/></svg>' },
  { code: 'CH', name: 'Suiza', prefix: '+41', placeholder: '79 123 45 67', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ff0000"/><path d="M10 5h4v4h4v4h-4v4h-4v-4H6V9h4z" fill="#ffffff"/></svg>' },
  { code: 'AT', name: 'Austria', prefix: '+43', placeholder: '664 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ed2939"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#ed2939"/></svg>' },
  { code: 'IE', name: 'Irlanda', prefix: '+353', placeholder: '87 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#169b62"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ff883e"/></svg>' },
  { code: 'DK', name: 'Dinamarca', prefix: '+45', placeholder: '20 12 34 56', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#c8102e"/><rect x="7" width="3" height="18" fill="#ffffff"/><rect y="7.5" width="24" height="3" fill="#ffffff"/></svg>' },
  { code: 'SE', name: 'Suecia', prefix: '+46', placeholder: '70 123 45 67', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#006aa7"/><rect x="7" width="3" height="18" fill="#fecc00"/><rect y="7.5" width="24" height="3" fill="#fecc00"/></svg>' },
  { code: 'NO', name: 'Noruega', prefix: '+47', placeholder: '412 34 567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ba0c2f"/><rect x="7" width="5" height="18" fill="#ffffff"/><rect y="6.5" width="24" height="5" fill="#ffffff"/><rect x="8.5" width="2" height="18" fill="#00205b"/><rect y="8" width="24" height="2" fill="#00205b"/></svg>' },
  { code: 'FI', name: 'Finlandia', prefix: '+358', placeholder: '40 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ffffff"/><rect x="7" width="4" height="18" fill="#003580"/><rect y="7" width="24" height="4" fill="#003580"/></svg>' },
  { code: 'PL', name: 'Polonia', prefix: '+48', placeholder: '500 123 456', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="9" fill="#ffffff"/><rect y="9" width="24" height="9" fill="#dc143c"/></svg>' },
  { code: 'US', name: 'Estados Unidos', prefix: '+1', placeholder: '555 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#bf0a30"/><path d="M0 2.3h24M0 6.8h24M0 11.3h24M0 15.8h24" stroke="#fff" stroke-width="1.4"/><rect width="10" height="9.8" fill="#002868"/></svg>' },
  { code: 'CA', name: 'Canadá', prefix: '+1', placeholder: '416 555 1234', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="6" height="18" fill="#ff0000"/><rect x="18" width="6" height="18" fill="#ff0000"/><rect x="6" width="12" height="18" fill="#ffffff"/><path d="M12 4l1 3h3l-2.5 2 1 3L12 10.5l-2.5 1.5 1-3L8 7h3z" fill="#ff0000"/></svg>' },
  { code: 'MX', name: 'México', prefix: '+52', placeholder: '55 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#006341"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ce1126"/></svg>' },
  { code: 'AR', name: 'Argentina', prefix: '+54', placeholder: '11 2345 6789', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#74acdf"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#74acdf"/><circle cx="12" cy="9" r="1.5" fill="#fbd116"/></svg>' },
  { code: 'CO', name: 'Colombia', prefix: '+57', placeholder: '300 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="9" fill="#fcd116"/><rect y="9" width="24" height="4.5" fill="#003893"/><rect y="13.5" width="24" height="4.5" fill="#ce1126"/></svg>' },
  { code: 'CL', name: 'Chile', prefix: '+56', placeholder: '9 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="9" fill="#ffffff"/><rect y="9" width="24" height="9" fill="#d52b1e"/><rect width="9" height="9" fill="#0039a6"/><polygon points="4.5,2.5 5.2,4.2 7,4.3 5.5,5.5 6,7.2 4.5,6.2 3,7.2 3.5,5.5 2,4.3 3.8,4.2" fill="#fff"/></svg>' },
  { code: 'PE', name: 'Perú', prefix: '+51', placeholder: '912 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#d91023"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#d91023"/></svg>' },
  { code: 'VE', name: 'Venezuela', prefix: '+58', placeholder: '412 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ffcc00"/><rect y="6" width="24" height="6" fill="#00247d"/><rect y="12" width="24" height="6" fill="#cf142b"/></svg>' },
  { code: 'MA', name: 'Marruecos', prefix: '+212', placeholder: '612 345678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#c1272d"/><path d="M12 6l1.5 4h4l-3 2.5 1.2 4L12 13l-3.7 3.5 1.2-4-3-2.5h4z" fill="none" stroke="#006233" stroke-width="0.8"/></svg>' },
  { code: 'DZ', name: 'Argelia', prefix: '+213', placeholder: '55 12 34 56', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="12" height="18" fill="#006233"/><rect x="12" width="12" height="18" fill="#ffffff"/><circle cx="12" cy="9" r="3.5" fill="#d52b1e"/></svg>' },
  { code: 'EG', name: 'Egipto', prefix: '+20', placeholder: '100 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ce1126"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#000000"/></svg>' },
  { code: 'JP', name: 'Japón', prefix: '+81', placeholder: '90 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ffffff"/><circle cx="12" cy="9" r="4.5" fill="#bc002d"/></svg>' },
  { code: 'KR', name: 'Corea del Sur', prefix: '+82', placeholder: '10 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ffffff"/><circle cx="12" cy="9" r="4" fill="#cd2e3a"/></svg>' },
  { code: 'CN', name: 'China', prefix: '+86', placeholder: '138 0013 8000', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#de2910"/><path d="M4 4l1 3 3 1-2.5 2 1 3L4 11l-2.5 2 1-3L0 8l3-1z" fill="#ffde00" transform="scale(0.8)"/></svg>' },
  { code: 'IN', name: 'India', prefix: '+91', placeholder: '98765 43210', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ff9933"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#138808"/><circle cx="12" cy="9" r="2" fill="none" stroke="#000080" stroke-width="0.5"/></svg>' },
  { code: 'AU', name: 'Australia', prefix: '+61', placeholder: '412 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#012169"/><path d="M0 0l12 9m0-9L0 9" stroke="#fff" stroke-width="1.5"/><rect width="10" height="9" fill="#012169"/></svg>' },
  { code: 'NZ', name: 'Nueva Zelanda', prefix: '+64', placeholder: '21 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#00247d"/><path d="M0 0l10 7.5m0-7.5L0 7.5" stroke="#fff" stroke-width="1.2"/></svg>' },
  { code: 'BR', name: 'Brasil', prefix: '+55', placeholder: '11 98765 4321', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#009b3a"/><polygon points="12,2 22,9 12,16 2,9" fill="#fedf00"/><circle cx="12" cy="9" r="3.5" fill="#002776"/></svg>' },
  { code: 'ZA', name: 'Sudáfrica', prefix: '+27', placeholder: '82 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#007749"/><path d="M0 0l9 9L0 18z" fill="#ffb612"/><path d="M0 2l8 7L0 16z" fill="#000"/></svg>' },
  { code: 'RU', name: 'Rusia', prefix: '+7', placeholder: '912 345-67-89', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ffffff"/><rect y="6" width="24" height="6" fill="#0039a6"/><rect y="12" width="24" height="6" fill="#d52b1e"/></svg>' },
  { code: 'OTHER', name: 'Otro país / prefijo manual', prefix: '__otro__', placeholder: '+... o 00...', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#222"/><circle cx="12" cy="9" r="5" fill="none" stroke="#d4af37" stroke-width="1.5"/></svg>' },
];

function populateListboxOptions(listbox, activeCode) {
  if (!listbox) return;
  listbox.innerHTML = '';
  INTERNATIONAL_COUNTRIES.forEach((c) => {
    const opt = document.createElement('li');
    opt.className = 'phone-combobox-option';
    opt.setAttribute('role', 'option');
    opt.setAttribute('tabindex', '-1');
    opt.setAttribute('aria-selected', c.code === activeCode ? 'true' : 'false');
    opt.dataset.prefix = c.prefix;
    opt.dataset.code = c.code;
    opt.dataset.name = c.name;
    opt.dataset.placeholder = c.placeholder;
    const prefLabel = c.prefix === '__otro__' ? '+… / 00…' : c.prefix;
    opt.innerHTML = `<span class="phone-combobox-option-info"><span class="phone-country__flag">${c.svg}</span><span class="phone-country__name">${c.name}</span></span><span class="phone-country__code phone-combobox-option-prefix">${prefLabel}</span>`;
    listbox.appendChild(opt);
  });
}

function wireSingleCombobox(wrapper) {
  try {
    if (!wrapper || wrapper.__wired || wrapper.dataset.ctPhoneWired === '1') return;
    wrapper.__wired = true;
    wrapper.dataset.ctPhoneWired = '1';

    const trigger = wrapper.querySelector('.phone-country__trigger, .phone-combobox-trigger');
    const listbox = wrapper.querySelector('.phone-country__list, .phone-combobox-listbox');
    const hiddenInput = wrapper.querySelector('input[name="telefono_prefijo"]');
    const hiddenCountry = wrapper.querySelector('input[name="telefono_pais"]');
    const selectedDiv = wrapper.querySelector('.phone-country__selected, .phone-combobox-selected');
    if (!trigger || !listbox) return;

    const detectedCode = detectCountryFromBrowserLang();
    const initialCountry =
      INTERNATIONAL_COUNTRIES.find(
        (c) => c.code === ((hiddenCountry && hiddenCountry.value) || detectedCode)
      ) ||
      INTERNATIONAL_COUNTRIES.find((c) => c.code === detectedCode) ||
      INTERNATIONAL_COUNTRIES[0];

    if (listbox.children.length === 0) {
      populateListboxOptions(listbox, initialCountry.code);
    }

    const updateSelectedDisplay = (code, prefix, emitEvent = true) => {
      try {
        const country =
          INTERNATIONAL_COUNTRIES.find((c) => c.code === code && (!prefix || c.prefix === prefix)) ||
          INTERNATIONAL_COUNTRIES.find((c) => c.prefix === prefix) ||
          INTERNATIONAL_COUNTRIES[0];

        const prefDisplay = country.prefix === '__otro__' ? '+… / 00…' : country.prefix;
        if (selectedDiv) {
          selectedDiv.innerHTML = `<span class="phone-country__flag">${country.svg}</span><span class="phone-country__name">${country.name}</span> <span class="phone-country__code phone-combobox-option-prefix">(${prefDisplay})</span>`;
        }
        if (hiddenInput) hiddenInput.value = country.prefix;
        if (hiddenCountry) hiddenCountry.value = country.code;

        listbox.querySelectorAll('[role="option"]').forEach((opt) => {
          const isMatch = opt.dataset.code === country.code && opt.dataset.prefix === country.prefix;
          opt.setAttribute('aria-selected', isMatch ? 'true' : 'false');
          opt.classList.toggle('is-active', isMatch);
        });

        const phoneWrap = wrapper.closest('.phone-field-wrap, .field-phone-wrap, .phone-input-grid');
        if (phoneWrap) {
          const phoneInput = phoneWrap.querySelector('.phone-number-input, [data-field="phone"], input[type="tel"]');
          if (phoneInput) {
            phoneInput.placeholder = country.placeholder || '612 345 678';
          }
        }

        if (emitEvent) {
          wrapper.dispatchEvent(
            new CustomEvent('ct:phone-country-change', {
              bubbles: true,
              detail: {
                code: country.code,
                prefix: country.prefix,
                placeholder: country.placeholder || '612 345 678',
              },
            })
          );
        }
      } catch (_) {}
    };

    // Sync initial selection with browser language / pre-set country
    updateSelectedDisplay(initialCountry.code, initialCountry.prefix, false);

    const openList = (focusFirstOrSelected = true) => {
      try {
        document.querySelectorAll('.phone-country.is-open, .phone-combobox.is-open').forEach((other) => {
          if (other === wrapper) return;
          other.classList.remove('is-open');
          const ot = other.querySelector('.phone-country__trigger, .phone-combobox-trigger');
          const ol = other.querySelector('.phone-country__list, .phone-combobox-listbox');
          if (ot) ot.setAttribute('aria-expanded', 'false');
          if (ol) {
            ol.hidden = true;
            ol.setAttribute('hidden', '');
            ol.style.display = 'none';
          }
        });
        listbox.hidden = false;
        listbox.removeAttribute('hidden');
        listbox.style.display = 'block';
        trigger.setAttribute('aria-expanded', 'true');
        wrapper.classList.add('is-open');
        const selectedOpt = listbox.querySelector('[aria-selected="true"]') || listbox.firstElementChild;
        listbox.querySelectorAll('[role="option"]').forEach((o) => {
          o.classList.toggle('is-active', o === selectedOpt);
        });
        if (selectedOpt) {
          selectedOpt.scrollIntoView({ block: 'nearest' });
          if (focusFirstOrSelected && typeof selectedOpt.focus === 'function') {
            selectedOpt.focus({ preventScroll: true });
          }
        }
      } catch (err) {
        console.error('[Can Trencadis] openList error:', err);
      }
    };

    const closeList = (restoreFocus = false) => {
      try {
        listbox.hidden = true;
        listbox.setAttribute('hidden', '');
        listbox.style.display = 'none';
        trigger.setAttribute('aria-expanded', 'false');
        wrapper.classList.remove('is-open');
        if (restoreFocus && typeof trigger.focus === 'function') {
          trigger.focus();
        }
      } catch (_) {}
    };

    const chooseOption = (opt) => {
      if (!opt) return;
      const code = opt.dataset.code;
      const prefix = opt.dataset.prefix;
      updateSelectedDisplay(code, prefix, true);
      closeList(true);
    };

    listbox.querySelectorAll('[role="option"]').forEach((opt) => {
      if (!opt.hasAttribute('tabindex')) opt.setAttribute('tabindex', '-1');
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        chooseOption(opt);
      });
    });

    trigger.addEventListener('click', (e) => {
      try {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = wrapper.classList.contains('is-open') && !listbox.hidden && !listbox.hasAttribute('hidden');
        if (!isOpen) {
          openList(false);
        } else {
          closeList(false);
        }
      } catch (_) {}
    });

    trigger.addEventListener('keydown', (e) => {
      try {
        const isOpen = wrapper.classList.contains('is-open') && !listbox.hidden;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!isOpen) {
            openList(true);
          } else {
            closeList(false);
          }
        } else if (e.key === 'Escape' && isOpen) {
          e.preventDefault();
          closeList(true);
        }
      } catch (_) {}
    });

    listbox.addEventListener('keydown', (e) => {
      try {
        const items = Array.from(listbox.querySelectorAll('[role="option"]'));
        if (!items.length) return;
        const currentIndex = items.indexOf(document.activeElement);
        const setActive = (idx) => {
          const target = items[Math.max(0, Math.min(items.length - 1, idx))];
          if (!target) return;
          items.forEach((o) => o.classList.toggle('is-active', o === target));
          target.scrollIntoView({ block: 'nearest' });
          target.focus({ preventScroll: true });
        };

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActive(currentIndex >= 0 ? (currentIndex + 1) % items.length : 0);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActive(currentIndex > 0 ? currentIndex - 1 : items.length - 1);
        } else if (e.key === 'Home') {
          e.preventDefault();
          setActive(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          setActive(items.length - 1);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const target = items[currentIndex] || listbox.querySelector('.is-active') || items[0];
          chooseOption(target);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeList(true);
        } else if (e.key.length === 1 && /^[a-zA-ZÀ-ÿ]$/.test(e.key)) {
          const ch = e.key.toLowerCase();
          const start = currentIndex >= 0 ? currentIndex + 1 : 0;
          const ordered = items.slice(start).concat(items.slice(0, start));
          const match = ordered.find((o) => String(o.dataset.name || o.textContent || '').trim().toLowerCase().startsWith(ch));
          if (match) {
            setActive(items.indexOf(match));
          }
        }
      } catch (_) {}
    });

    document.addEventListener('click', (e) => {
      try {
        if (!(e.target instanceof Node) || !wrapper.contains(e.target)) {
          closeList(false);
        }
      } catch (_) {}
    });
  } catch (err) {
    console.error('[Can Trencadis] wireSingleCombobox error:', err);
  }
}

function initPhoneComboboxes(root = document) {
  try {
    root.querySelectorAll('.phone-combobox, .phone-country').forEach((container) => {
      wireSingleCombobox(container);
    });
  } catch (err) {
    console.error('[Can Trencadis] initPhoneComboboxes error:', err);
  }
}

export function initLayoutHydrator(root = document) {
  if (typeof document === 'undefined') return;
  try { injectHeaderLiveStatus(root); } catch (_) {}
  try { hydrateSharedContactData(root); } catch (_) {}
  try { renderExtraSocialLinks(root); } catch (_) {}
  try { syncOptionalOwnerBlocks(root); } catch (_) {}
  try { initPhoneComboboxes(root); } catch (_) {}
}
