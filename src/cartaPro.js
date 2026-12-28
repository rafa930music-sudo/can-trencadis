/* Can Trencadis — Interactive Pro Menu Showcase + Sticky Editorial Index + Allergen Filter */
import { ALLERGEN_ORDER, getAllergenLabel, renderAllergenBadgeHtml } from './allergens.js';
import { renderDishCard, renderAllergenFilterBar } from './dishCard.js';
import { detectActiveLang } from './i18n.js';
import { RESTAURANT_CONFIG } from './config/restaurant.js';

const STORAGE_OVERRIDES_KEY = 'ct_menu_cms_overrides_v1';
const LIVE_MENU_CACHE_KEY = 'ct_live_menu_cache_v1';
const LIVE_MENU_CACHE_TTL_MS = 30_000;

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const CATEGORY_ORDER = ['pica', 'horta', 'arrossos', 'mar', 'carns', 'postres-celler'];

const COPY = {
  ca: {
    kicker: 'Carta Interactiva i Personalització',
    title: 'Configura el teu plat i filtra al·lèrgens',
    subtitle:
      'Consulta els 14 al·lèrgens oficials, adapta ingredients al moment o prepara la teva selecció per a taula.',
    allCategories: 'Tots els plats',
    indexHeading: 'Seccions de la carta',
    searchPlaceholder: 'Cerca per plat, ingredient o estil (ex. gamba, arros, brasa)...',
    clearSearchAria: 'Netejar cerca',
    dietGroupAria: 'Filtres per dieta',
    dietLabels: { all: 'Totes les dietes', glutenFree: 'Sense Gluten', veg: 'Vegetarià', vegan: 'Vegà', sig: 'Recomanats' },
    emptyFilter: 'Cap plat coincideix amb aquest filtre o cerca.',
    resultsCount: (shown, total) => `Mostrant ${shown} de ${total} plats configurables`,
    loadErrorTitle: 'No hem pogut carregar la carta interactiva',
    loadErrorBody: 'Comprova la connexió o consulta el llistat complet més avall.',
    retryBtn: 'Tornar a provar',
    jumpFullMenuBtn: 'Veure carta completa',
    legendSummary: 'Llegenda oficial dels 14 al·lèrgens (Reglament UE 1169/2011)',
    legendNote: 'La nostra cuina comparteix espais de brasa i fregidora; en cas d’al·lèrgia greu o celiaquia, avisa sempre el nostre equip de sala.',
    categories: {
      pica: 'Per Compartir',
      horta: 'De l’Hort',
      arrossos: 'Arrossos',
      mar: 'Del Mar',
      carns: 'Carns',
      'postres-celler': 'Postres i Celler',
    },
    pairings: {
      pica: 'Recomanació de barra: Vermut negre artesà o Cava Brut Nature.',
      horta: 'Maridatge suggerit: Xarel·lo jove ecològic DO Penedès.',
      arrossos: 'Maridatge suggerit: Garnatxa blanca amb criança sobre lies.',
      mar: 'Maridatge suggerit: Picapoll blanc DO Pla de Bages molt fresc.',
      carns: 'Maridatge suggerit: Negre criança DO Montsant o Priorat.',
      'postres-celler': 'Sobretaula: Moscatell de Sitges o cafè d’especialitat.',
    },
  },
  es: {
    kicker: 'Carta Interactiva y Personalización',
    title: 'Configura tu plato y filtra alérgenos',
    subtitle:
      'Consulta los 14 alérgenos oficiales, adapta ingredientes al instante o prepara tu selección para la mesa.',
    allCategories: 'Todos los platos',
    indexHeading: 'Secciones de la carta',
    searchPlaceholder: 'Buscar por plato, ingrediente o estilo (ej. gamba, arroz, brasa)...',
    clearSearchAria: 'Limpiar búsqueda',
    dietGroupAria: 'Filtros por dieta',
    dietLabels: { all: 'Todas las dietas', glutenFree: 'Sin Gluten', veg: 'Vegetariano', vegan: 'Vegano', sig: 'Recomendados' },
    emptyFilter: 'Ningún plato coincide con este filtro o búsqueda.',
    resultsCount: (shown, total) => `Mostrando ${shown} de ${total} platos configurables`,
    loadErrorTitle: 'No pudimos cargar la carta interactiva',
    loadErrorBody: 'Comprueba tu conexión o consulta el listado completo más abajo.',
    retryBtn: 'Reintentar',
    jumpFullMenuBtn: 'Ver carta completa',
    legendSummary: 'Leyenda oficial de los 14 alérgenos (Reglamento UE 1169/2011)',
    legendNote: 'Nuestra cocina comparte espacios de brasa y freidora; en caso de alergia grave o celiaquía, avisa siempre al equipo de sala.',
    categories: {
      pica: 'Para Compartir',
      horta: 'De la Huerta',
      arrossos: 'Arroces',
      mar: 'Del Mar',
      carns: 'Carnes',
      'postres-celler': 'Postres y Bodega',
    },
    pairings: {
      pica: 'Recomendación de barra: Vermut negro artesano o Cava Brut Nature.',
      horta: 'Maridaje sugerido: Xarel·lo joven ecológico DO Penedès.',
      arrossos: 'Maridaje sugerido: Garnacha blanca con crianza sobre lías.',
      mar: 'Maridaje sugerido: Picapoll blanco DO Pla de Bages bien frío.',
      carns: 'Maridaje sugerido: Tinto crianza DO Montsant o Priorat.',
      'postres-celler': 'Sobremesa: Moscatel de Sitges o café de especialidad.',
    },
  },
  en: {
    kicker: 'Interactive Menu and Customization',
    title: 'Customize your dish & filter allergens',
    subtitle:
      'Check the official EU 14 allergens, customize ingredients or prepare your selection for the table.',
    allCategories: 'All dishes',
    indexHeading: 'Menu sections',
    searchPlaceholder: 'Search by dish, ingredient or style (e.g. prawn, rice, embers)...',
    clearSearchAria: 'Clear search',
    dietGroupAria: 'Dietary filters',
    dietLabels: { all: 'All diets', glutenFree: 'Gluten-Free', veg: 'Vegetarian', vegan: 'Vegan', sig: 'Chef Picks' },
    emptyFilter: 'No dishes match the active filter or search query.',
    resultsCount: (shown, total) => `Showing ${shown} of ${total} customizable dishes`,
    loadErrorTitle: 'Could not load the interactive menu',
    loadErrorBody: 'Please check your connection or view the full printed menu below.',
    retryBtn: 'Try again',
    jumpFullMenuBtn: 'View full menu',
    legendSummary: 'Official 14 EU Allergens Legend (Regulation EU 1169/2011)',
    legendNote: 'Our kitchen shares holm-oak grill and fryer zones; please inform our dining room team of any severe allergy or coeliac requirement.',
    categories: {
      pica: 'To Share',
      horta: 'From the Garden',
      arrossos: 'Rice Dishes',
      mar: 'From the Sea',
      carns: 'Grilled Meats',
      'postres-celler': 'Desserts & Cellar',
    },
    pairings: {
      pica: 'Bar pairing: House dark botanical vermouth or Cava Brut Nature.',
      horta: 'Suggested pairing: Organic Xarel·lo white DO Penedès.',
      arrossos: 'Suggested pairing: Lees-aged White Garnatxa DO Terra Alta.',
      mar: 'Suggested pairing: Chilled Picapoll white DO Pla de Bages.',
      carns: 'Suggested pairing: Oak-aged red DO Montsant or Priorat.',
      'postres-celler': 'Dessert pairing: Aged Moscatel or specialty espresso.',
    },
  },
};

function getCurrentLang() {
  const detected = detectActiveLang();
  return COPY[detected] ? detected : 'ca';
}

function applyActivePromotions(items) {
  const now = new Date();
  let overrides = null;
  try {
    const raw = localStorage.getItem(STORAGE_OVERRIDES_KEY);
    if (raw) overrides = JSON.parse(raw);
  } catch (_) {}

  return items.map((dish) => {
    const patch = overrides && overrides[dish.id] ? overrides[dish.id] : null;
    const item = patch ? { ...dish, ...patch } : { ...dish };

    if (item.rebaja_inicio && item.rebaja_fin && item.precio_anterior) {
      const start = new Date(item.rebaja_inicio);
      const end = new Date(item.rebaja_fin);
      if (now >= start && now <= end) {
        item.rebaja_activa = true;
      }
    }
    return item;
  });
}

async function tryLoadLiveMenuFromSupabase() {
  const url = String(RESTAURANT_CONFIG?.supabase?.url || '').trim().replace(/\/+$/, '');
  const anonKey = String(RESTAURANT_CONFIG?.supabase?.anonKey || '').trim();
  if (!/^https:\/\//i.test(url) || anonKey.length <= 10) return null;

  try {
    const cachedRaw = sessionStorage.getItem(LIVE_MENU_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (
        cached &&
        Array.isArray(cached.items) &&
        cached.items.length > 0 &&
        Date.now() - Number(cached.ts || 0) < LIVE_MENU_CACHE_TTL_MS
      ) {
        return cached.items;
      }
    }
  } catch (_) {}

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${url}/rest/v1/menu_items?select=*`, {
      method: 'GET',
      headers: { apikey: anonKey },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    try {
      sessionStorage.setItem(LIVE_MENU_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: rows }));
    } catch (_) {}
    return rows;
  } catch (_) {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

let _localMenuPromise = null;

export async function loadMenuJson() {
  if (!_localMenuPromise) {
    _localMenuPromise = fetch('./data/menu.json', { cache: 'default' })
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load menu.json');
        return res.json();
      })
      .then((data) => (Array.isArray(data) ? data : []))
      .catch((err) => {
        _localMenuPromise = null;
        throw err;
      });
  }
  const cachedLive = (() => {
    try {
      const raw = sessionStorage.getItem(LIVE_MENU_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0 && Date.now() - Number(parsed.ts || 0) < LIVE_MENU_CACHE_TTL_MS) {
        return parsed.items;
      }
    } catch (_) {}
    return null;
  })();

  if (cachedLive) {
    return applyActivePromotions(cachedLive);
  }

  // Kick off background Supabase refresh without blocking first paint
  tryLoadLiveMenuFromSupabase().catch(() => {});

  const data = await _localMenuPromise;
  return applyActivePromotions(data);
}

export async function initCartaProShowcase(rootSelector = '#carta-pro-root', options = {}) {
  const root = typeof rootSelector === 'string' ? document.querySelector(rootSelector) : rootSelector;
  if (!root) return null;

  const setFullFallbackVisible = (visible) => {
    const fullBody = document.getElementById('full-menu-body');
    const catNav = document.getElementById('carta-cat-nav');
    if (visible && typeof window !== 'undefined' && typeof window.__ctMountFullMenuFallback === 'function') {
      window.__ctMountFullMenuFallback();
    }
    if (fullBody) {
      fullBody.hidden = !visible;
      fullBody.setAttribute('aria-hidden', visible ? 'false' : 'true');
      fullBody.classList.toggle('is-fallback-visible', visible);
    }
    if (catNav) {
      catNav.hidden = !visible;
      catNav.setAttribute('aria-hidden', visible ? 'false' : 'true');
    }
  };

  const renderError = () => {
    const lang = getCurrentLang();
    const copy = COPY[lang] || COPY.ca;
    root.hidden = true;
    root.style.display = 'none';
    setFullFallbackVisible(true);
    const fullBody = document.getElementById('full-menu-body');
    if (fullBody) return;
    root.hidden = false;
    root.style.display = '';
    root.innerHTML = `
      <div class="carta-pro-error-box" role="alert">
        <p class="carta-pro-error-title">${escapeHtml(copy.loadErrorTitle)}</p>
        <p class="carta-pro-error-body">${escapeHtml(copy.loadErrorBody)}</p>
        <div class="carta-pro-error-actions">
          <button type="button" class="btn-primary btn-gold-metallic btn-primary--compact" data-carta-retry>${escapeHtml(copy.retryBtn)}</button>
          <a href="#full-menu-body" class="btn-secondary btn-gold-metallic btn-secondary--compact">${escapeHtml(copy.jumpFullMenuBtn)}</a>
        </div>
      </div>
    `;
    root.querySelector('[data-carta-retry]')?.addEventListener('click', () => {
      initCartaProShowcase(rootSelector, options);
    });
  };

  let items = [];
  try {
    items = await loadMenuJson();
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Menu payload empty');
    }
  } catch (_) {
    renderError();
    return null;
  }

  let activeCategory = 'all';
  let activeDiet = 'all';
  let searchQuery = '';
  const excludedAllergens = new Set();
  const allergenFilterState = { open: false };
  let spyObserver = null;

  const setActiveNavChip = (catKey) => {
    root.querySelectorAll('[data-carta-index-cat]').forEach((btn) => {
      const active = btn.getAttribute('data-carta-index-cat') === catKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
      if (btn.getAttribute('role') === 'tab') {
        btn.setAttribute('aria-selected', String(active));
      }
    });
  };

  const render = () => {
    const lang = getCurrentLang();
    const copy = COPY[lang] || COPY.ca;

    if (spyObserver) {
      spyObserver.disconnect();
      spyObserver = null;
    }

    root.innerHTML = `
      <section class="carta-pro-section" aria-label="${escapeHtml(copy.title)}">
        <div class="carta-pro-head">
          <div>
            <p class="section-kicker">${escapeHtml(copy.kicker)}</p>
            <h2 class="carta-pro-title">${escapeHtml(copy.title)}</h2>
            <p class="carta-pro-subtitle">${escapeHtml(copy.subtitle)}</p>
          </div>
        </div>

        <div class="carta-pro-controls">
          <!-- Real-time search bar -->
          <div class="carta-search-bar" role="search">
            <svg class="carta-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="search"
              class="carta-search-input"
              id="carta-search-input"
              placeholder="${escapeHtml(copy.searchPlaceholder)}"
              aria-label="${escapeHtml(copy.searchPlaceholder)}"
              value="${escapeHtml(searchQuery)}"
            />
            <button type="button" class="carta-search-clear" id="carta-search-clear" aria-label="${escapeHtml(copy.clearSearchAria)}"${searchQuery ? '' : ' hidden'}>&times;</button>
          </div>

          <!-- Dietary filter chips -->
          <div class="dietary-filters-row" role="group" aria-label="${escapeHtml(copy.dietGroupAria)}">
            <button type="button" class="dietary-filter-chip${activeDiet === 'all' ? ' is-active' : ''}" data-diet="all" aria-pressed="${activeDiet === 'all'}">${escapeHtml(copy.dietLabels.all)}</button>
            <button type="button" class="dietary-filter-chip${activeDiet === 'sense-gluten' ? ' is-active' : ''}" data-diet="sense-gluten" aria-pressed="${activeDiet === 'sense-gluten'}">${escapeHtml(copy.dietLabels.glutenFree)}</button>
            <button type="button" class="dietary-filter-chip${activeDiet === 'vegetaria' ? ' is-active' : ''}" data-diet="vegetaria" aria-pressed="${activeDiet === 'vegetaria'}">${escapeHtml(copy.dietLabels.veg)}</button>
            <button type="button" class="dietary-filter-chip${activeDiet === 'vega' ? ' is-active' : ''}" data-diet="vega" aria-pressed="${activeDiet === 'vega'}">${escapeHtml(copy.dietLabels.vegan)}</button>
            <button type="button" class="dietary-filter-chip${activeDiet === 'destacat' ? ' is-active' : ''}" data-diet="destacat" aria-pressed="${activeDiet === 'destacat'}">${escapeHtml(copy.dietLabels.sig)}</button>
          </div>

          <div class="carta-pro-allergen-slot"></div>
        </div>

        <div class="carta-pro-sticky-bar">
          <div class="carta-pro-cat-bar" role="tablist" aria-label="${escapeHtml(copy.allCategories)}"></div>
        </div>

        <p class="carta-pro-results-status" aria-live="polite" hidden></p>

        <div class="carta-editorial-shell">
          <aside class="carta-editorial-index" aria-label="${escapeHtml(copy.indexHeading)}">
            <p class="carta-editorial-index-title">${escapeHtml(copy.indexHeading)}</p>
            <ul class="carta-editorial-index-list"></ul>
          </aside>
          <div class="carta-editorial-sections"></div>
        </div>

        <details class="carta-allergen-legend" open>
          <summary>${escapeHtml(copy.legendSummary)}</summary>
          <div class="carta-allergen-legend-body">
            <ul class="carta-allergen-legend-grid">
              ${ALLERGEN_ORDER.map(
                (a) => `<li class="carta-allergen-legend-item">${renderAllergenBadgeHtml(a, lang)}<span>${escapeHtml(getAllergenLabel(a, lang))}</span></li>`
              ).join('')}
            </ul>
            <p class="carta-allergen-legend-note">${escapeHtml(copy.legendNote)}</p>
          </div>
        </details>
      </section>
    `;

    const searchInput = root.querySelector('#carta-search-input');
    const searchClear = root.querySelector('#carta-search-clear');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        if (searchClear) searchClear.hidden = !searchQuery;
        renderSections();
      });
    }
    if (searchClear) {
      searchClear.addEventListener('click', () => {
        searchQuery = '';
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        searchClear.hidden = true;
        renderSections();
      });
    }

    root.querySelectorAll('[data-diet]').forEach((chip) => {
      chip.addEventListener('click', () => {
        activeDiet = chip.getAttribute('data-diet') || 'all';
        root.querySelectorAll('[data-diet]').forEach((c) => {
          const isActive = c.getAttribute('data-diet') === activeDiet;
          c.classList.toggle('is-active', isActive);
          c.setAttribute('aria-pressed', String(isActive));
        });
        renderSections();
      });
    });

    const catBar = root.querySelector('.carta-pro-cat-bar');
    const indexList = root.querySelector('.carta-editorial-index-list');
    const allergenSlot = root.querySelector('.carta-pro-allergen-slot');
    const statusEl = root.querySelector('.carta-pro-results-status');
    const sectionsHost = root.querySelector('.carta-editorial-sections');

    if (catBar) {
      const cats = ['all', ...CATEGORY_ORDER];
      catBar.innerHTML = '';
      cats.forEach((catKey) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'tab';
        const isActive = activeCategory === catKey;
        btn.className = `carta-pro-cat-btn${isActive ? ' is-active' : ''}`;
        btn.dataset.cartaIndexCat = catKey;
        btn.setAttribute('aria-selected', String(isActive));
        btn.textContent = catKey === 'all' ? copy.allCategories : copy.categories[catKey] || catKey;
        btn.addEventListener('click', () => {
          activeCategory = catKey;
          render();
          if (catKey !== 'all') {
            const target = root.querySelector(`#carta-pro-sec-${catKey}`);
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
        catBar.appendChild(btn);
      });
    }

    if (indexList) {
      const cats = ['all', ...CATEGORY_ORDER];
      indexList.innerHTML = '';
      cats.forEach((catKey, idx) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `carta-index-link${activeCategory === catKey ? ' is-active' : ''}`;
        btn.dataset.cartaIndexCat = catKey;
        const label = catKey === 'all' ? copy.allCategories : copy.categories[catKey] || catKey;
        btn.innerHTML = `<span class="carta-index-num">${escapeHtml(String(idx).padStart(2, '0'))}</span><span>${escapeHtml(label)}</span>`;
        btn.addEventListener('click', () => {
          if (catKey === 'all') {
            activeCategory = 'all';
            render();
            return;
          }
          if (activeCategory !== 'all') {
            activeCategory = 'all';
            render();
          }
          setActiveNavChip(catKey);
          const sec = root.querySelector(`#carta-pro-sec-${catKey}`);
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        li.appendChild(btn);
        indexList.appendChild(li);
      });
    }

    renderAllergenFilterBar(
      allergenSlot,
      excludedAllergens,
      lang,
      () => {
        renderSections();
      },
      allergenFilterState
    );

    const renderSections = () => {
      if (!sectionsHost) return;
      if (spyObserver) {
        spyObserver.disconnect();
        spyObserver = null;
      }
      sectionsHost.innerHTML = '';

      const matchesFilters = (dish) => {
        if (activeCategory !== 'all' && dish.categoria !== activeCategory) return false;

        // Diet filter
        if (activeDiet === 'sense-gluten') {
          const diets = dish.dietas || [];
          if (!diets.includes('sense-gluten')) return false;
        } else if (activeDiet === 'vegetaria') {
          const diets = dish.dietas || [];
          if (!diets.includes('vegetaria') && !diets.includes('vegetarià') && !diets.includes('vegetariano')) return false;
        } else if (activeDiet === 'vega') {
          const diets = dish.dietas || [];
          if (!diets.includes('vega') && !diets.includes('vegà') && !diets.includes('vegano')) return false;
        } else if (activeDiet === 'destacat') {
          if (!dish.destacado && !dish.signature) return false;
        }

        // Allergen filter
        if (excludedAllergens.size > 0 && Array.isArray(dish.alergenos)) {
          for (const al of dish.alergenos) {
            if (excludedAllergens.has(al)) return false;
          }
        }

        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const nameMatch =
            (dish.nombre && dish.nombre.toLowerCase().includes(q)) ||
            (dish.nombre_es && dish.nombre_es.toLowerCase().includes(q)) ||
            (dish.nombre_en && dish.nombre_en.toLowerCase().includes(q));
          const descMatch =
            (dish.descripcion && dish.descripcion.toLowerCase().includes(q)) ||
            (dish.descripcion_es && dish.descripcion_es.toLowerCase().includes(q)) ||
            (dish.descripcion_en && dish.descripcion_en.toLowerCase().includes(q));
          const ingList = [
            ...(Array.isArray(dish.ingredientes) ? dish.ingredientes : []),
            ...(Array.isArray(dish.ingredientes_es) ? dish.ingredientes_es : []),
            ...(Array.isArray(dish.ingredientes_en) ? dish.ingredientes_en : []),
          ];
          const ingMatch = ingList.some((ing) => String(ing).toLowerCase().includes(q));
          if (!nameMatch && !descMatch && !ingMatch) return false;
        }

        return true;
      };

      const filteredAll = items.filter(matchesFilters);
      if (statusEl) {
        const hasFilters = activeCategory !== 'all' || excludedAllergens.size > 0 || activeDiet !== 'all' || searchQuery.trim().length > 0;
        statusEl.hidden = !hasFilters;
        statusEl.textContent = hasFilters ? copy.resultsCount(filteredAll.length, items.length) : '';
      }
      if (filteredAll.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'carta-pro-empty';
        empty.textContent = copy.emptyFilter;
        sectionsHost.appendChild(empty);
        return;
      }

      const categoriesToShow =
        activeCategory === 'all'
          ? CATEGORY_ORDER.filter((ck) => filteredAll.some((d) => d.categoria === ck))
          : [activeCategory];

      categoriesToShow.forEach((catKey) => {
        const catItems = filteredAll.filter((d) => d.categoria === catKey);
        if (catItems.length === 0) return;

        const section = document.createElement('section');
        section.id = `carta-pro-sec-${catKey}`;
        section.className = 'carta-pro-cat-section';
        section.dataset.catSection = catKey;

        const headingRow = document.createElement('header');
        headingRow.className = 'carta-pro-cat-rule-head';
        headingRow.innerHTML = `
          <h3 class="carta-pro-cat-heading">${escapeHtml(copy.categories[catKey] || catKey)}</h3>
          <span class="carta-pro-cat-line" aria-hidden="true"></span>
          <span class="carta-pro-cat-count tabular-nums">${escapeHtml(String(catItems.length))}</span>
        `;
        section.appendChild(headingRow);

        const grid = document.createElement('div');
        grid.className = 'carta-pro-grid';

        catItems.forEach((dish) => {
          const card = renderDishCard(dish, { lang });
          grid.appendChild(card);
        });

        section.appendChild(grid);

        if (copy.pairings[catKey]) {
          const pairing = document.createElement('p');
          pairing.className = 'carta-pro-pairing-note';
          pairing.textContent = copy.pairings[catKey];
          section.appendChild(pairing);
        }

        sectionsHost.appendChild(section);
      });

      const cards = sectionsHost.querySelectorAll('.dish-card-pro');
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !('IntersectionObserver' in window)) {
        cards.forEach((c) => c.classList.add('is-visible'));
      } else {
        document.documentElement.classList.add('ct-js-ready');
        const revealObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                revealObs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12, rootMargin: '40px 0px' }
        );
        cards.forEach((c, idx) => {
          c.style.setProperty('--i', String(idx % 6));
          const rect = c.getBoundingClientRect();
          if (rect.top < window.innerHeight + 60 && rect.bottom > -60) {
            c.classList.add('is-visible');
          } else {
            revealObs.observe(c);
          }
        });
      }

      if ('IntersectionObserver' in window && activeCategory === 'all') {
        spyObserver = new IntersectionObserver(
          (entries) => {
            const visible = entries
              .filter((e) => e.isIntersecting)
              .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
            if (visible.length > 0) {
              const cat = visible[0].target.getAttribute('data-cat-section');
              if (cat) setActiveNavChip(cat);
            }
          },
          { rootMargin: '-120px 0px -65% 0px', threshold: 0.01 }
        );
        sectionsHost.querySelectorAll('[data-cat-section]').forEach((sec) => spyObserver.observe(sec));
      }
    };

    renderSections();
  };

  try {
    root.hidden = false;
    root.style.display = '';
    render();
    setFullFallbackVisible(false);
  } catch (_) {
    renderError();
    return null;
  }

  if (typeof window !== 'undefined' && !window.__ctCartaPrintBound) {
    window.__ctCartaPrintBound = true;
    const isPrintNow = window.matchMedia && window.matchMedia('print').matches;
    if (isPrintNow) setFullFallbackVisible(true);
    window.addEventListener('beforeprint', () => setFullFallbackVisible(true));
    window.addEventListener('afterprint', () => setFullFallbackVisible(false));
  }

  const onLangChange = () => render();
  window.addEventListener('ct:lang-changed', onLangChange);
  return { refresh: render };
}
