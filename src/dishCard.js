/* Can Trencadis — Interactive Glassmorphic Dish Card Component */
import { ALLERGEN_ORDER, getAllergenLabel, renderAllergenBadgeHtml } from './allergens.js';
import { createOrderButton } from './orderButton.js';

const SIGNATURE_DISH_IDS = new Set(['arros-gamba-vermella', 'arros-gamba', 'pop-allet', 'crema-catalana']);

const UI_COPY = {
  ca: {
    signatureBadge: 'Signature',
    ingredientsLabel: 'Ingredients',
    allergensLabel: 'Al·lèrgens',
    customize: 'Personalitzar',
    removeLabel: 'Treure ingredients:',
    extrasLabel: 'Afegir extres:',
    addToOrder: 'Afegir a la selecció',
    soldOut: 'Esgotat avui',
    saleBadge: 'Rebaixat',
    photoPending: 'Foto en preparació',
    free: 'Gratis',
    withoutPrefix: 'Sense',
    filterAllergens: 'Evitar al·lèrgens',
    activeCount: (n) => (n === 1 ? '1 actiu' : `${n} actius`),
    clearFilters: 'Netejar filtres',
    readMore: 'Llegir més',
    readLess: 'Amagar',
  },
  es: {
    signatureBadge: 'Signature',
    ingredientsLabel: 'Ingredientes',
    allergensLabel: 'Alérgenos',
    customize: 'Personalizar',
    removeLabel: 'Quitar ingredientes:',
    extrasLabel: 'Añadir extras:',
    addToOrder: 'Añadir a la selección',
    soldOut: 'Agotado hoy',
    saleBadge: 'Rebajado',
    photoPending: 'Foto en preparación',
    free: 'Gratis',
    withoutPrefix: 'Sin',
    filterAllergens: 'Evitar alérgenos',
    activeCount: (n) => (n === 1 ? '1 activo' : `${n} activos`),
    clearFilters: 'Limpiar filtros',
    readMore: 'Leer más',
    readLess: 'Ocultar',
  },
  en: {
    signatureBadge: 'Signature',
    ingredientsLabel: 'Ingredients',
    allergensLabel: 'Allergens',
    customize: 'Customize',
    removeLabel: 'Remove ingredients:',
    extrasLabel: 'Add extras:',
    addToOrder: 'Add to selection',
    soldOut: 'Sold out today',
    saleBadge: 'Special price',
    photoPending: 'Photo in preparation',
    free: 'Free',
    withoutPrefix: 'No',
    filterAllergens: 'Avoid allergens',
    activeCount: (n) => (n === 1 ? '1 active' : `${n} active`),
    clearFilters: 'Clear filters',
    readMore: 'Read more',
    readLess: 'Show less',
  },
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEuro(amount) {
  const n = Number(amount) || 0;
  return `${n.toFixed(2).replace('.', ',')} €`;
}

function getLocalizedField(dish, field, lang) {
  if (lang === 'es' && dish[`${field}_es`]) return dish[`${field}_es`];
  if (lang === 'en' && dish[`${field}_en`]) return dish[`${field}_en`];
  return dish[field] || '';
}

/**
 * Renders an interactive glassmorphic dish card DOM element.
 * Includes animated gold hover frame, Signature badge, EU 14 allergen SVGs,
 * expandable description & ingredients, customization toggles, and Order Pill CTA.
 */
export function renderDishCard(dish, options = {}) {
  const lang = options.lang || 'ca';
  const copy = UI_COPY[lang] || UI_COPY.ca;
  const onAdd = typeof options.onAdd === 'function' ? options.onAdd : null;

  const name = getLocalizedField(dish, 'nombre', lang) || dish.name || '';
  const desc = getLocalizedField(dish, 'descripcion', lang) || dish.description || '';
  const basePrice = Number(dish.precio) || 0;
  const oldPrice = dish.rebaja_activa && dish.precio_anterior ? Number(dish.precio_anterior) : null;
  const locIngredients = getLocalizedField(dish, 'ingredientes', lang);
  const ingredients = Array.isArray(locIngredients) ? locIngredients : Array.isArray(dish.ingredientes) ? dish.ingredientes : [];
  const allergens = Array.isArray(dish.alergenos) ? dish.alergenos : [];
  const locRemovable = getLocalizedField(dish, 'quitar', lang);
  const removable = Array.isArray(locRemovable) ? locRemovable : Array.isArray(dish.quitar) ? dish.quitar : [];
  const extras = Array.isArray(dish.extras) ? dish.extras : [];
  const canCustomize = Boolean(dish.personalizable) && (removable.length > 0 || extras.length > 0);
  const soldOut = Boolean(dish.agotado);
  const isSignature = Boolean(dish.signature) || SIGNATURE_DISH_IDS.has(dish.id);

  const removedSet = new Set();
  const extraSet = new Set();

  const resolvedImage = dish.imagenUrl || dish.image || '';
  const hasPhoto = dish.hasPhoto !== false && Boolean(resolvedImage);

  const card = document.createElement('article');
  card.className = `dish-card-pro${soldOut ? ' is-sold-out' : ''}${isSignature ? ' is-signature' : ''}${hasPhoto ? '' : ' has-no-photo'}`;
  card.dataset.dishId = dish.id || '';
  card.dataset.allergens = allergens.join(',');

  const calcTotalPrice = () => {
    let total = basePrice;
    extras.forEach((ex) => {
      if (extraSet.has(ex.id)) {
        total += Number(ex.precio) || 0;
      }
    });
    return total;
  };

  const allergensHtml =
    allergens.length > 0
      ? `<div class="dish-pro-allergens" aria-label="${escapeHtml(copy.allergensLabel)}">${allergens
          .map((a) => renderAllergenBadgeHtml(a, lang))
          .join('')}</div>`
      : '';

  const needsExpandDesc = desc.length > 88;
  const descHtml = needsExpandDesc
    ? `<div class="dish-pro-desc-wrap">
        <p class="dish-pro-desc dish-pro-desc--clamped">${escapeHtml(desc)}</p>
        <details class="dish-pro-desc-details">
          <summary>${escapeHtml(copy.readMore)}</summary>
          <p class="dish-pro-desc dish-pro-desc--full">${escapeHtml(desc)}</p>
        </details>
      </div>`
    : `<p class="dish-pro-desc">${escapeHtml(desc)}</p>`;

  const ingredientsHtml =
    ingredients.length > 0
      ? `<details class="dish-pro-ingredients">
          <summary>${escapeHtml(copy.ingredientsLabel)} (${ingredients.length})</summary>
          <p>${escapeHtml(ingredients.join(', '))}</p>
        </details>`
      : '';

  const customizePanelHtml = canCustomize
    ? `<div class="dish-pro-customize-panel" hidden>
        ${
          removable.length > 0
            ? `<div class="dish-pro-custom-group">
                <p class="dish-pro-custom-title">${escapeHtml(copy.removeLabel)}</p>
                <div class="dish-pro-toggle-row">
                  ${removable
                    .map(
                      (item) => `<button type="button" class="dish-pro-toggle" data-remove-ing="${escapeHtml(
                        item
                      )}" aria-pressed="false">${escapeHtml(copy.withoutPrefix)} ${escapeHtml(item)}</button>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
        ${
          extras.length > 0
            ? `<div class="dish-pro-custom-group">
                <p class="dish-pro-custom-title">${escapeHtml(copy.extrasLabel)}</p>
                <div class="dish-pro-toggle-row">
                  ${extras
                    .map(
                      (ex) => `<button type="button" class="dish-pro-toggle" data-extra-id="${escapeHtml(
                        ex.id
                      )}" aria-pressed="false">+ ${escapeHtml(getLocalizedField(ex, 'nombre', lang) || ex.nombre)} (+${formatEuro(ex.precio)})</button>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>`
    : '';

  const mediaInnerHtml = !hasPhoto
    ? `<div class="dish-no-photo" role="img" aria-label="${escapeHtml(copy.photoPending)}">
        <svg class="dish-no-photo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 17h18"></path>
          <path d="M5 17a7 7 0 0 1 14 0"></path>
          <path d="M12 7V5"></path>
          <circle cx="12" cy="4" r="1"></circle>
        </svg>
        <span class="dish-no-photo-label">${escapeHtml(copy.photoPending)}</span>
      </div>`
    : `<img
        src="${escapeHtml(resolvedImage)}"
        alt="${escapeHtml(name)}"
        width="640"
        height="480"
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
      />`;

  card.innerHTML = `
    <div class="dish-pro-media">
      ${mediaInnerHtml}
      ${isSignature ? `<span class="dish-pro-signature-tag">${escapeHtml(copy.signatureBadge)}</span>` : ''}
      ${dish.rebaja_activa ? `<span class="dish-pro-sale-tag">${escapeHtml(copy.saleBadge)}</span>` : ''}
      ${soldOut ? `<span class="dish-pro-soldout-tag">${escapeHtml(copy.soldOut)}</span>` : ''}
    </div>
    <div class="dish-pro-body">
      <header class="dish-pro-header">
        <h3 class="dish-pro-title">${escapeHtml(name)}</h3>
        <div class="dish-pro-price-wrap">
          ${oldPrice ? `<s class="dish-pro-old-price tabular-nums">${escapeHtml(formatEuro(oldPrice))}</s>` : ''}
          <span class="dish-pro-price tabular-nums" data-live-price>${escapeHtml(formatEuro(basePrice))}</span>
        </div>
      </header>
      <div class="dish-pro-body-main">
        ${descHtml}
        ${allergensHtml}
        ${ingredientsHtml}
      </div>
      ${customizePanelHtml}
      <footer class="dish-pro-actions">
        ${
          canCustomize && !soldOut
            ? `<button type="button" class="dish-pro-btn btn-gold-metallic dish-pro-btn--custom" data-toggle-customize aria-expanded="false">${escapeHtml(
                copy.customize
              )}</button>`
            : ''
        }
        <span class="dish-pro-order-slot"></span>
      </footer>
    </div>
  `;

  const priceEl = card.querySelector('[data-live-price]');
  const customizeBtn = card.querySelector('[data-toggle-customize]');
  const customizePanel = card.querySelector('.dish-pro-customize-panel');
  const orderSlot = card.querySelector('.dish-pro-order-slot');
  const descDetails = card.querySelector('.dish-pro-desc-details');

  if (descDetails) {
    const summaryEl = descDetails.querySelector('summary');
    const clampedEl = card.querySelector('.dish-pro-desc--clamped');
    descDetails.addEventListener('toggle', () => {
      if (clampedEl) clampedEl.hidden = descDetails.open;
      if (summaryEl) summaryEl.textContent = descDetails.open ? copy.readLess : copy.readMore;
    });
  }

  if (customizeBtn && customizePanel) {
    customizeBtn.addEventListener('click', () => {
      const nextHidden = !customizePanel.hidden;
      customizePanel.hidden = nextHidden;
      customizeBtn.setAttribute('aria-expanded', String(!nextHidden));
    });
  }

  card.querySelectorAll('[data-remove-ing]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ing = btn.getAttribute('data-remove-ing');
      if (!ing) return;
      if (removedSet.has(ing)) {
        removedSet.delete(ing);
        btn.setAttribute('aria-pressed', 'false');
        btn.classList.remove('is-active');
      } else {
        removedSet.add(ing);
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('is-active');
      }
    });
  });

  card.querySelectorAll('[data-extra-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exId = btn.getAttribute('data-extra-id');
      if (!exId) return;
      if (extraSet.has(exId)) {
        extraSet.delete(exId);
        btn.setAttribute('aria-pressed', 'false');
        btn.classList.remove('is-active');
      } else {
        extraSet.add(exId);
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('is-active');
      }
      if (priceEl) {
        priceEl.textContent = formatEuro(calcTotalPrice());
      }
    });
  });

  if (orderSlot) {
    const orderBtn = createOrderButton(dish, {
      lang,
      disabled: soldOut,
      label: soldOut ? copy.soldOut : '',
      onClick: () => {
        if (soldOut) return;
        const total = calcTotalPrice();
        const removedList = Array.from(removedSet).map((i) => `${copy.withoutPrefix} ${i}`);
        const addedExtras = extras
          .filter((ex) => extraSet.has(ex.id))
          .map((ex) => `+${getLocalizedField(ex, 'nombre', lang) || ex.nombre}`);
        const customNote = [...removedList, ...addedExtras].join(', ');
        const payload = {
          id: customNote ? `${dish.id}__${customNote}` : dish.id,
          baseId: dish.id,
          name: customNote ? `${name} (${customNote})` : name,
          unitPrice: total,
          image: dish.image,
        };
        if (onAdd) {
          onAdd(payload);
        } else {
          window.dispatchEvent(new CustomEvent('ct:add-custom-dish', { detail: payload }));
        }
      },
    });
    orderSlot.replaceWith(orderBtn);
  }

  return card;
}

/**
 * Renders global allergen avoidance chips to filter out incompatible dish cards.
 */
export function renderAllergenFilterBar(container, excludedSet, lang = 'ca', onChange, filterState = null) {
  if (!container) return;
  const copy = UI_COPY[lang] || UI_COPY.ca;
  const state = filterState || { open: false };

  container.innerHTML = '';
  const details = document.createElement('details');
  details.className = 'allergen-filter-disclosure';
  if (state.open) details.open = true;

  details.addEventListener('toggle', () => {
    state.open = details.open;
  });

  const summary = document.createElement('summary');
  summary.className = 'allergen-filter-summary';

  const summaryTitle = document.createElement('span');
  summaryTitle.className = 'allergen-filter-label';
  summaryTitle.textContent = copy.filterAllergens;
  summary.appendChild(summaryTitle);

  const summaryMeta = document.createElement('span');
  summaryMeta.className = 'allergen-filter-meta tabular-nums';
  summaryMeta.textContent =
    excludedSet.size > 0 ? `· ${copy.activeCount(excludedSet.size)}` : `· ${ALLERGEN_ORDER.length}`;
  summary.appendChild(summaryMeta);

  details.appendChild(summary);

  const wrap = document.createElement('div');
  wrap.className = 'allergen-filter-bar';

  ALLERGEN_ORDER.forEach((id) => {
    const active = excludedSet.has(id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `allergen-filter-chip${active ? ' is-active' : ''}`;
    btn.setAttribute('aria-pressed', String(active));
    btn.dataset.allergenFilter = id;
    btn.textContent = getAllergenLabel(id, lang);
    btn.addEventListener('click', () => {
      state.open = true;
      if (excludedSet.has(id)) excludedSet.delete(id);
      else excludedSet.add(id);
      renderAllergenFilterBar(container, excludedSet, lang, onChange, state);
      if (typeof onChange === 'function') onChange(excludedSet);
    });
    wrap.appendChild(btn);
  });

  if (excludedSet.size > 0) {
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'allergen-filter-clear';
    clearBtn.textContent = copy.clearFilters;
    clearBtn.addEventListener('click', () => {
      state.open = details.open;
      excludedSet.clear();
      renderAllergenFilterBar(container, excludedSet, lang, onChange, state);
      if (typeof onChange === 'function') onChange(excludedSet);
    });
    wrap.appendChild(clearBtn);
  }

  details.appendChild(wrap);
  container.appendChild(details);
}
