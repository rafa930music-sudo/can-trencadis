/* Can Trencadis — Reusable Order Selection CTA Button with Live Badge, Loading & Success States */

const ORDER_STORAGE_KEY = 'ct_order_cart_v2';

const BTN_COPY = {
  ca: {
    defaultLabel: 'Afegir a la selecció',
    shortLabel: 'Afegir',
    loadingLabel: 'Afegint...',
    addedLabel: 'Afegit',
    badgePrefix: 'en selecció',
  },
  es: {
    defaultLabel: 'Añadir a la selección',
    shortLabel: 'Añadir',
    loadingLabel: 'Añadiendo...',
    addedLabel: 'Añadido',
    badgePrefix: 'en selección',
  },
  en: {
    defaultLabel: 'Add to selection',
    shortLabel: 'Add',
    loadingLabel: 'Adding...',
    addedLabel: 'Added',
    badgePrefix: 'in selection',
  },
};

const ICON_PLUS_SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
`;

const ICON_SPINNER_SVG = `
  <svg class="btn-order__spinner" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
    <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
  </svg>
`;

const ICON_CHECK_SVG = `
  <svg class="btn-order__check" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
`;

function getDishQtyFromStorage(dishId) {
  if (!dishId || typeof window === 'undefined') return 0;
  try {
    const raw = sessionStorage.getItem(ORDER_STORAGE_KEY) || localStorage.getItem(ORDER_STORAGE_KEY);
    if (!raw) return 0;
    const cart = JSON.parse(raw);
    if (!cart || typeof cart !== 'object' || Array.isArray(cart)) return 0;
    let total = 0;
    Object.values(cart).forEach((entry) => {
      if (!entry || entry.isSeed || entry.demo) return;
      if (entry.id === dishId || entry.baseId === dishId) {
        total += Number(entry.qty) || 0;
      }
    });
    return total;
  } catch (_) {
    return 0;
  }
}

function resolveLang(preferred) {
  if (preferred && BTN_COPY[preferred]) return preferred;
  if (typeof document !== 'undefined') {
    const docLang = (
      document.documentElement.getAttribute('data-active-lang') ||
      document.documentElement.getAttribute('data-lang') ||
      document.documentElement.lang ||
      ''
    ).toLowerCase();
    if (BTN_COPY[docLang]) return docLang;
  }
  return 'ca';
}

/**
 * Creates a reusable pill-style order button synced globally via `order:updated`.
 * Supports loading spinner, 1.5s animated success state, live cart badge count, and WCAG AA accessibility.
 */
export function createOrderButton(dish = {}, options = {}) {
  const dishKey = dish.baseId || dish.id || '';
  const dishName = dish.nombre || dish.name || '';
  const size = options.size === 'sm' ? 'sm' : options.size === 'lg' ? 'lg' : 'md';
  const showBadge = options.showBadge !== false;
  const soldOut = Boolean(options.disabled || dish.agotado);
  let activeLang = resolveLang(options.lang);
  const customLabel = options.label || '';
  let resetTimer = 0;
  let busy = false;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn-order btn-gold-metallic btn-order--${size}`;
  if (options.className) btn.classList.add(...String(options.className).split(/\s+/).filter(Boolean));
  if (dishKey) btn.dataset.orderBtnFor = dishKey;

  const iconSlot = document.createElement('span');
  iconSlot.className = 'btn-order__icon';
  iconSlot.setAttribute('aria-hidden', 'true');
  iconSlot.innerHTML = ICON_PLUS_SVG;

  const labelSlot = document.createElement('span');
  labelSlot.className = 'btn-order__label';

  const labelFull = document.createElement('span');
  labelFull.className = 'btn-order__label-full';
  const labelShort = document.createElement('span');
  labelShort.className = 'btn-order__label-short';
  labelSlot.appendChild(labelFull);
  labelSlot.appendChild(labelShort);

  const badgeSlot = document.createElement('span');
  badgeSlot.className = 'btn-order__badge tabular-nums';
  badgeSlot.setAttribute('aria-live', 'polite');
  badgeSlot.hidden = true;

  btn.appendChild(iconSlot);
  btn.appendChild(labelSlot);
  if (showBadge) btn.appendChild(badgeSlot);

  const setLabelText = (fullText, shortText = fullText) => {
    labelFull.textContent = fullText;
    labelShort.textContent = shortText;
  };

  const getLocalizedDishName = (lang) => {
    if (lang === 'es' && dish.nombre_es) return dish.nombre_es;
    if (lang === 'en' && dish.nombre_en) return dish.nombre_en;
    return dishName;
  };

  const syncLabels = () => {
    const copy = BTN_COPY[activeLang] || BTN_COPY.ca;
    const text = customLabel || copy.defaultLabel;
    const shortText = customLabel || copy.shortLabel;
    const localizedName = getLocalizedDishName(activeLang);
    if (!btn.classList.contains('is-loading') && !btn.classList.contains('is-added')) {
      setLabelText(text, shortText);
      iconSlot.innerHTML = ICON_PLUS_SVG;
    }
    btn.setAttribute('aria-label', localizedName ? `${text}: ${localizedName}` : text);
    btn.disabled = soldOut || busy;
  };

  const syncBadge = () => {
    if (!showBadge) return;
    const qty = getDishQtyFromStorage(dishKey);
    if (qty > 0) {
      badgeSlot.textContent = String(qty);
      badgeSlot.hidden = false;
      btn.classList.add('has-items');
    } else {
      badgeSlot.textContent = '';
      badgeSlot.hidden = true;
      btn.classList.remove('has-items');
    }
  };

  const triggerOrderAction = async () => {
    if (soldOut || busy) return;
    const copy = BTN_COPY[activeLang] || BTN_COPY.ca;

    busy = true;
    btn.disabled = true;
    btn.classList.add('is-loading');
    btn.classList.remove('is-added');
    iconSlot.innerHTML = ICON_SPINNER_SVG;
    setLabelText(copy.loadingLabel, copy.loadingLabel);

    try {
      if (typeof options.onClick === 'function') {
        await options.onClick(dish, btn);
      } else {
        window.dispatchEvent(
          new CustomEvent('ct:add-custom-dish', {
            detail: {
              id: dish.id || dishKey,
              baseId: dishKey,
              name: dishName,
              unitPrice: Number(dish.unitPrice ?? dish.precio) || 0,
              image: dish.image || '',
            },
          })
        );
      }

      // Allow subtle micro-feedback transition before confirming
      await new Promise((resolve) => window.setTimeout(resolve, 140));
    } finally {
      busy = false;
      btn.disabled = soldOut;
      btn.classList.remove('is-loading');
      btn.classList.add('is-added');
      iconSlot.innerHTML = ICON_CHECK_SVG;
      setLabelText(copy.addedLabel, copy.addedLabel);
      syncBadge();

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.classList.remove('is-added');
        syncLabels();
      }, 1500);
    }
  };

  btn.addEventListener('click', triggerOrderAction);

  const onCartUpdate = () => syncBadge();
  const onLangChanged = (evt) => {
    activeLang = resolveLang(evt?.detail?.lang);
    syncLabels();
  };

  window.addEventListener('order:updated', onCartUpdate);
  window.addEventListener('ct:lang-changed', onLangChanged);

  syncLabels();
  syncBadge();

  btn.destroy = () => {
    window.clearTimeout(resetTimer);
    window.removeEventListener('order:updated', onCartUpdate);
    window.removeEventListener('ct:lang-changed', onLangChanged);
  };

  return btn;
}
