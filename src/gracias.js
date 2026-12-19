/* Can Trencadis — Personalized Reservation Confirmation (CSP-safe, textContent only) */
(function initGraciasPage() {
  const STORAGE_KEY = 'ct_ultima_reserva';
  const TTL_MS = 30 * 60 * 1000;

  const COPY = {
    ca: {
      greetingNamed: 'Gràcies, {name}.',
      subtitleNamed:
        'La vostra taula ja està apuntada. Encenem la brasa d’alzina amb calma i us esperem a la Rambla del Poblenou.',
      greetingFallback: 'Gràcies. La vostra taula us espera.',
      subtitleFallback:
        'Hem rebut la vostra sol·licitud. En breu us confirmem per telèfon o WhatsApp.',
      guestsSuffix: 'persones',
      guestSingle: 'persona',
    },
    es: {
      greetingNamed: 'Gracias, {name}.',
      subtitleNamed:
        'Vuestra mesa ya está apuntada. Encendemos la brasa de encina con calma y os esperamos en la Rambla del Poblenou.',
      greetingFallback: 'Gracias. Vuestra mesa os espera.',
      subtitleFallback:
        'Hemos recibido vuestra solicitud. En breve os confirmamos por teléfono o WhatsApp.',
      guestsSuffix: 'personas',
      guestSingle: 'persona',
    },
    en: {
      greetingNamed: 'Thank you, {name}.',
      subtitleNamed:
        'Your table is noted. We are lighting the holm oak fire and look forward to welcoming you on Rambla del Poblenou.',
      greetingFallback: 'Thank you. Your table awaits.',
      subtitleFallback:
        'We have received your request. We will confirm shortly by phone or WhatsApp.',
      guestsSuffix: 'guests',
      guestSingle: 'guest',
    },
  };

  function getActiveLang() {
    const htmlLang = (
      document.documentElement.getAttribute('data-active-lang') ||
      document.documentElement.lang ||
      'ca'
    ).toLowerCase();
    return COPY[htmlLang] ? htmlLang : 'ca';
  }

  function capitalizeFirstName(rawName) {
    const cleaned = String(rawName || '').trim();
    if (!cleaned) return '';
    const firstToken = cleaned.split(/\s+/)[0] || '';
    if (!firstToken) return '';
    const lang = getActiveLang();
    return (
      firstToken.charAt(0).toLocaleUpperCase(lang) +
      firstToken.slice(1).toLocaleLowerCase(lang)
    );
  }

  function formatDateDisplay(isoDate, lang) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || ''))) {
      return String(isoDate || '');
    }
    try {
      const [y, m, d] = isoDate.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      const locale = lang === 'ca' ? 'ca-ES' : lang === 'es' ? 'es-ES' : 'en-GB';
      return new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }).format(dt);
    } catch (_) {
      return String(isoDate);
    }
  }

  function readValidBooking() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const ts = Number(parsed.timestamp || 0);
      if (!Number.isFinite(ts) || Date.now() - ts > TTL_MS) {
        sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return {
        nombre: typeof parsed.nombre === 'string' ? parsed.nombre.trim() : '',
        fecha: typeof parsed.fecha === 'string' ? parsed.fecha.trim() : '',
        hora: typeof parsed.hora === 'string' ? parsed.hora.trim() : '',
        comensales:
          parsed.comensales !== undefined && parsed.comensales !== null
            ? String(parsed.comensales).trim()
            : '',
        zona: typeof parsed.zona === 'string' ? parsed.zona.trim() : '',
      };
    } catch (_) {
      return null;
    }
  }

  function renderGracias() {
    const titleEl = document.getElementById('gracias-heading');
    const subtitleEl = document.getElementById('gracias-subtitle');
    const summaryEl = document.getElementById('gracias-summary');
    if (!titleEl || !subtitleEl) return;

    const lang = getActiveLang();
    const copy = COPY[lang] || COPY.ca;
    const booking = readValidBooking();
    const firstName = booking ? capitalizeFirstName(booking.nombre) : '';

    if (booking && firstName) {
      titleEl.textContent = copy.greetingNamed.replace('{name}', firstName);
      subtitleEl.textContent = copy.subtitleNamed;

      if (summaryEl) {
        const fechaEl = document.getElementById('gracias-val-fecha');
        const horaEl = document.getElementById('gracias-val-hora');
        const comensalesEl = document.getElementById('gracias-val-comensales');
        const zonaEl = document.getElementById('gracias-val-zona');

        if (fechaEl) fechaEl.textContent = formatDateDisplay(booking.fecha, lang);
        if (horaEl) horaEl.textContent = booking.hora ? `${booking.hora} h` : '—';
        if (comensalesEl) {
          const n = booking.comensales;
          comensalesEl.textContent = n
            ? `${n} ${n === '1' ? copy.guestSingle : copy.guestsSuffix}`
            : '—';
        }
        if (zonaEl) zonaEl.textContent = booking.zona || '—';

        summaryEl.hidden = false;
      }
    } else {
      titleEl.textContent = copy.greetingFallback;
      subtitleEl.textContent = copy.subtitleFallback;
      if (summaryEl) summaryEl.hidden = true;
    }
  }

  function bindActions() {
    document.querySelectorAll('[data-clear-booking]').forEach((el) => {
      el.addEventListener('click', () => {
        try {
          sessionStorage.removeItem(STORAGE_KEY);
        } catch (_) {}
      });
    });
  }

  function boot() {
    renderGracias();
    bindActions();
    window.addEventListener('ct:lang-changed', renderGracias);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
