/* Can Trencadis — Section Title Translations & Route/HTML Language Detection */

export const translations = {
  ca: {
    filosofia: 'Filosofia',
    cocina: 'El plat insígnia',
    barra: 'El bar',
    carta: 'La carta',
    celler: 'El celler',
    espacio: "L'Espai i Barra",
    testimonis: 'Ressenyes Reals',
    visita: "Vine a veure'ns",
    reserva: 'Reserva la teva taula',
  },
  es: {
    filosofia: 'Filosofía',
    cocina: 'El plato insignia',
    barra: 'El bar',
    carta: 'La carta',
    celler: 'La bodega',
    espacio: 'El Espacio y Barra',
    testimonis: 'Reseñas Reales',
    visita: 'Ven a vernos',
    reserva: 'Reserva tu mesa',
  },
  en: {
    filosofia: 'Philosophy',
    cocina: 'The signature dish',
    barra: 'The bar',
    carta: 'The menu',
    celler: 'The cellar',
    espacio: 'The Space & Bar',
    testimonis: 'Guest Reviews',
    visita: 'Come visit us',
    reserva: 'Book your table',
  },
};

export function detectActiveLang() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'ca';

  const path = window.location.pathname || '';
  if (path.startsWith('/en/') || path === '/en') return 'en';
  if (path.startsWith('/es/') || path === '/es') return 'es';

  try {
    const qsLang = new URLSearchParams(window.location.search || '').get('lang');
    if (qsLang && translations[qsLang.toLowerCase()]) return qsLang.toLowerCase();
  } catch (_) {}

  try {
    const stored = localStorage.getItem('ct-lang') || localStorage.getItem('cantrencadis_lang');
    if (stored && translations[stored]) return stored;
  } catch (_) {}

  const htmlAttr =
    document.documentElement.getAttribute('data-active-lang') ||
    document.documentElement.getAttribute('data-lang') ||
    document.documentElement.lang;
  if (htmlAttr && translations[htmlAttr.toLowerCase()]) {
    return htmlAttr.toLowerCase();
  }

  return 'ca';
}

export function getTitleTranslation(key, lang = detectActiveLang()) {
  if (!key) return '';
  const dict = translations[lang] || translations.ca;
  return dict[key] || translations.ca[key] || '';
}

export function getMixedHighlight(key, lang = detectActiveLang()) {
  if (key !== 'carta') return '';
  return lang === 'en' ? 'The' : 'La';
}
