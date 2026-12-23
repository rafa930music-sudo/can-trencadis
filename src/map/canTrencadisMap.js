/* Can Trencadis — Lazy MapLibre GL JS + OpenFreeMap Custom Brand Map */
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { detectActiveLang } from '../i18n.js';
import customStyle from './can-trencadis-style.json';

const MAP_COORDS = [
  Number(RESTAURANT_CONFIG?.address?.geo?.longitude ?? 2.203611),
  Number(RESTAURANT_CONFIG?.address?.geo?.latitude ?? 41.398889),
];
const MAP_ZOOM = 15.5;

const COPY = {
  ca: {
    title: 'On som · Rambla del Poblenou, 88',
    ariaLabel: 'Mapa interactiu de Can Trencadis a la Rambla del Poblenou, 88, Barcelona',
    markerLabel: 'Veure adreça i horari de Can Trencadis',
    openCard: 'Obrir targeta del local',
    closeCard: 'Tancar targeta del local',
    address: 'Rambla del Poblenou, 88, 08005 Barcelona',
    phone: '93 450 89 70',
    hours: 'Dimarts – Diumenge · 13:00–16:00 i 20:00–23:30 · Dilluns tancat',
    directions: 'Com arribar',
    call: 'Trucar',
    reserve: 'Reservar',
    fallbackNote: 'Mostrant la vista estàtica d’ubicació (mode estalvi de dades, WebGL no disponible o error de connexió).',
    attribution: 'Dades cartogràfiques © OpenStreetMap contributors · OpenFreeMap',
  },
  es: {
    title: 'Dónde estamos · Rambla del Poblenou, 88',
    ariaLabel: 'Mapa interactivo de Can Trencadis en la Rambla del Poblenou, 88, Barcelona',
    markerLabel: 'Ver dirección y horario de Can Trencadis',
    openCard: 'Abrir ficha del local',
    closeCard: 'Cerrar ficha del local',
    address: 'Rambla del Poblenou, 88, 08005 Barcelona',
    phone: '93 450 89 70',
    hours: 'Martes – Domingo · 13:00–16:00 y 20:00–23:30 · Lunes cerrado',
    directions: 'Cómo llegar',
    call: 'Llamar',
    reserve: 'Reservar',
    fallbackNote: 'Mostrando vista estática de ubicación (ahorro de datos, WebGL no disponible o error de conexión).',
    attribution: 'Datos cartográficos © OpenStreetMap contributors · OpenFreeMap',
  },
  en: {
    title: 'Find us · Rambla del Poblenou, 88',
    ariaLabel: 'Interactive map of Can Trencadis at Rambla del Poblenou, 88, Barcelona',
    markerLabel: 'View address and opening hours for Can Trencadis',
    openCard: 'Open restaurant card',
    closeCard: 'Close restaurant card',
    address: 'Rambla del Poblenou, 88, 08005 Barcelona',
    phone: '93 450 89 70',
    hours: 'Tuesday – Sunday · 13:00–16:00 & 20:00–23:30 · Closed Mondays',
    directions: 'Get directions',
    call: 'Call',
    reserve: 'Reserve',
    fallbackNote: 'Showing static location card (data saver enabled, WebGL unavailable, or connection error).',
    attribution: 'Map data © OpenStreetMap contributors · OpenFreeMap',
  },
};

function getLang() {
  const detected = detectActiveLang();
  return COPY[detected] ? detected : 'ca';
}

function getCopy() {
  const lang = getLang();
  const base = COPY[lang] || COPY.ca;
  const hours = RESTAURANT_CONFIG?.hours?.scheduleSummary?.[lang] || base.hours;
  return { ...base, lang, hours };
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isWebGLSupported() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
    );
  } catch (_) {
    return false;
  }
}

function shouldUseStaticFallback() {
  try {
    if (navigator?.connection?.saveData) return true;
  } catch (_) {}
  if (!isWebGLSupported()) return true;
  return false;
}

function isReducedMotion() {
  try {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (_) {
    return false;
  }
}

function buildDirectionsUrl() {
  return (
    RESTAURANT_CONFIG?.links?.mapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Can+Trencadis,+Rambla+del+Poblenou+88,+08005+Barcelona'
  );
}

function showStaticFallback(container, reasonNote = '') {
  const fallback = container.querySelector('.ct-map-fallback');
  const canvasHost = container.querySelector('.ct-map-canvas');
  const card = container.querySelector('.ct-map-card');
  if (canvasHost) canvasHost.hidden = true;
  if (card) card.hidden = true;
  if (fallback) {
    fallback.hidden = false;
    fallback.setAttribute('aria-hidden', 'false');
    if (reasonNote) {
      const noteEl = fallback.querySelector('[data-map-fallback-note]');
      if (noteEl) noteEl.textContent = reasonNote;
    }
  }
  container.dataset.mapState = 'fallback';
}

function hideStaticFallback(container) {
  const fallback = container.querySelector('.ct-map-fallback');
  const canvasHost = container.querySelector('.ct-map-canvas');
  if (fallback) {
    fallback.hidden = true;
    fallback.setAttribute('aria-hidden', 'true');
  }
  if (canvasHost) canvasHost.hidden = false;
}

function renderInteractiveCard(container, markerBtn) {
  let existing = container.querySelector('.ct-map-card');
  if (existing) existing.remove();

  const c = getCopy();
  const phoneText = RESTAURANT_CONFIG?.contact?.phone || c.phone;
  const phoneHref = `tel:${RESTAURANT_CONFIG?.contact?.phoneE164 || '+34934508970'}`;
  const directionsUrl = buildDirectionsUrl();

  const card = document.createElement('div');
  card.className = 'ct-map-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'false');
  card.setAttribute('aria-label', `${RESTAURANT_CONFIG.name} · ${c.address}`);
  card.hidden = true;
  card.innerHTML = `
    <div class="ct-map-card__head">
      <div class="ct-map-card__brand">
        <img src="./isotipo.webp" alt="" aria-hidden="true" width="32" height="32" class="ct-map-card__logo" decoding="async" />
        <div>
          <p class="ct-map-card__name">${escapeHtml(RESTAURANT_CONFIG.name)}</p>
          <p class="ct-map-card__addr">${escapeHtml(c.address)}</p>
        </div>
      </div>
      <button type="button" class="ct-map-card__close" aria-label="${escapeHtml(c.closeCard)}">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
    <p class="ct-map-card__meta">
      <a href="${escapeHtml(phoneHref)}" class="ct-map-card__phone tabular-nums">${escapeHtml(phoneText)}</a>
      <span class="ct-map-card__hours">${escapeHtml(c.hours)}</span>
    </p>
    <div class="ct-map-card__actions">
      <a href="${escapeHtml(directionsUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-gold-metallic ct-map-card__btn">${escapeHtml(c.directions)}</a>
      <a href="${escapeHtml(phoneHref)}" class="btn-secondary btn-gold-metallic ct-map-card__btn">${escapeHtml(c.call)}</a>
      <a href="./reservar.html" class="btn-secondary btn-gold-metallic ct-map-card__btn">${escapeHtml(c.reserve)}</a>
    </div>
  `;
  container.appendChild(card);

  const closeBtn = card.querySelector('.ct-map-card__close');
  let isOpen = false;

  const setOpen = (open, restoreFocus = false) => {
    isOpen = Boolean(open);
    card.hidden = !isOpen;
    card.classList.toggle('is-open', isOpen);
    markerBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      window.requestAnimationFrame(() => {
        closeBtn?.focus({ preventScroll: true });
      });
    } else if (restoreFocus) {
      try {
        markerBtn.focus({ preventScroll: true });
      } catch (_) {
        markerBtn.focus();
      }
    }
  };

  markerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!isOpen, false);
  });

  closeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(false, true);
  });

  container.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false, true);
    }
  });

  document.addEventListener('click', (e) => {
    if (!isOpen) return;
    if (!card.contains(e.target) && !markerBtn.contains(e.target)) {
      setOpen(false, false);
    }
  });

  return { card, setOpen };
}

function createMarkerButton() {
  const c = getCopy();
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ct-map-marker';
  btn.setAttribute('aria-label', c.markerLabel);
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = `<img src="./isotipo.webp" alt="" aria-hidden="true" width="38" height="38" class="ct-map-marker__img" decoding="async" />`;
  return btn;
}

async function mountMap(container) {
  if (!container || container.dataset.mapMounted === '1') return null;
  container.dataset.mapMounted = '1';

  const c = getCopy();
  if (shouldUseStaticFallback()) {
    showStaticFallback(container, c.fallbackNote);
    return null;
  }

  let canvasHost = container.querySelector('.ct-map-canvas');
  if (!canvasHost) {
    canvasHost = document.createElement('div');
    canvasHost.className = 'ct-map-canvas';
    canvasHost.setAttribute('aria-label', c.ariaLabel);
    container.prepend(canvasHost);
  }

  try {
    const [maplibreMod, workerUrlMod] = await Promise.all([
      import('maplibre-gl'),
      import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
      import('maplibre-gl/dist/maplibre-gl.css'),
    ]);
    const maplibregl = maplibreMod.default || maplibreMod;
    if (typeof maplibregl.setWorkerUrl === 'function' && workerUrlMod?.default) {
      maplibregl.setWorkerUrl(workerUrlMod.default);
    }

    hideStaticFallback(container);
    container.dataset.mapState = 'loading';

    const map = new maplibregl.Map({
      container: canvasHost,
      style: customStyle,
      center: MAP_COORDS,
      zoom: MAP_ZOOM,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      cooperativeGestures: false,
      renderWorldCopies: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-left');
    if (window.innerWidth >= 768) {
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    }

    const markerEl = createMarkerButton();
    if (!isReducedMotion()) {
      markerEl.classList.add('is-animated');
    }
    new maplibregl.Marker({ element: markerEl, anchor: 'bottom' })
      .setLngLat(MAP_COORDS)
      .addTo(map);

    renderInteractiveCard(container, markerEl);

    let fatalErrored = false;
    map.on('load', () => {
      if (!fatalErrored) {
        container.dataset.mapState = 'ready';
      }
    });

    map.on('error', () => {
      if (container.dataset.mapState === 'ready') return;
      fatalErrored = true;
      try {
        map.remove();
      } catch (_) {}
      showStaticFallback(container, c.fallbackNote);
    });

    return map;
  } catch (_) {
    showStaticFallback(container, c.fallbackNote);
    return null;
  }
}

export function initCanTrencadisMap(container) {
  if (!container || typeof window === 'undefined') return;
  if (container.dataset.mapObserved === '1') return;
  container.dataset.mapObserved = '1';

  // Ensure accessible aria-label matches active language
  const syncCardCopy = () => {
    const c = getCopy();
    const marker = container.querySelector('.ct-map-marker');
    if (marker) marker.setAttribute('aria-label', c.markerLabel);
    const closeBtn = container.querySelector('.ct-map-card__close');
    if (closeBtn) closeBtn.setAttribute('aria-label', c.closeCard);
    const hoursEl = container.querySelector('.ct-map-card__hours');
    if (hoursEl) hoursEl.textContent = c.hours;
  };
  window.addEventListener('ct:lang-changed', syncCardCopy);

  if (shouldUseStaticFallback()) {
    showStaticFallback(container, getCopy().fallbackNote);
    return;
  }

  if (!('IntersectionObserver' in window)) {
    mountMap(container);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        mountMap(container);
      }
    },
    { rootMargin: '200px 0px' }
  );
  observer.observe(container);
}

export function initAllCanTrencadisMaps() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.ct-map[data-map-lazy]').forEach((el) => {
    initCanTrencadisMap(el);
  });
}
