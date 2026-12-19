import { trackEvent, ANALYTICS_EVENTS } from '../src/analytics.js';

const TOOLBAR_COPY = {
  ca: {
    kicker: 'Edició Editorial A4, Temporada 2026',
    back: 'Tornar a La Carta',
    print: 'Desar com a PDF / Imprimir',
  },
  es: {
    kicker: 'Edición Editorial A4, Temporada 2026',
    back: 'Volver a La Carta',
    print: 'Guardar como PDF / Imprimir',
  },
  en: {
    kicker: 'A4 Editorial Edition, 2026 Season',
    back: 'Back to The Menu',
    print: 'Save as PDF / Print',
  },
};

function triggerEditorialPrint() {
  trackEvent(ANALYTICS_EVENTS.PDF_DOWNLOAD, { source: 'carta_pdf_a4' });
  window.print();
}

function initEditorialPdfPage() {
  const params = new URLSearchParams(window.location.search);
  const rawLang = (params.get('lang') || document.documentElement.lang || 'ca').toLowerCase();
  const lang = TOOLBAR_COPY[rawLang] ? rawLang : 'ca';
  const copy = TOOLBAR_COPY[lang];

  document.documentElement.lang = lang;
  const kickerEl = document.querySelector('.pdf-toolbar-kicker');
  if (kickerEl) kickerEl.textContent = copy.kicker;
  const backLink = document.querySelector('.pdf-toolbar-actions a.pdf-btn');
  if (backLink) backLink.textContent = copy.back;
  const printSpan = document.querySelector('#pdf-print-btn span');
  if (printSpan) printSpan.textContent = copy.print;

  const printBtn = document.getElementById('pdf-print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', triggerEditorialPrint);
  }

  if (params.get('autoprint') === '1') {
    const startPrint = () => {
      window.setTimeout(() => {
        triggerEditorialPrint();
      }, 320);
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startPrint).catch(startPrint);
    } else {
      window.addEventListener('load', startPrint, { once: true });
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEditorialPdfPage, { once: true });
} else {
  initEditorialPdfPage();
}
