/* Can Trencadis — Admin Menu & Pricing CMS Controller (/admin/menu/menu-admin.js) */

import { renderDishCard } from '../../src/dishCard.js';
import { ALLERGEN_ORDER, getAllergenLabel } from '../../src/allergens.js';
import { RESTAURANT_CONFIG } from '../../src/config/restaurant.js';
import {
  getAuthHeaders,
  getCurrentRole,
  getSupabaseConfig,
  hasRole,
  isSupabaseConfigured,
  mountAdminAuthBar,
} from '../../src/adminAuth.js';
import { getAdminFlagSvg, getAdminLang, getAdminLangName, initAdminShell } from '../../src/adminShell.js';
import { applyAdminI18n, tAdmin } from '../../src/adminI18n.js';

const OVERRIDES_KEY = 'ct_menu_cms_overrides_v1';
const AUDIT_KEY = 'ct_menu_cms_audit_v1';

const CATEGORY_ORDER = ['pica', 'horta', 'arrossos', 'carns', 'mar', 'postres-celler'];

const CATEGORY_LABELS = {
  pica: 'Per Compartir',
  horta: 'De l’Hort',
  arrossos: 'Arrossos',
  carns: 'Carns',
  mar: 'Del Mar',
  'postres-celler': 'Postres i Celler',
};

let menuItems = [];
let baselineSnapshot = [];
const dirtyIds = new Set();
let selectedDishId = null;
let lastSheetTrigger = null;
let activeSheetLang = 'ca';
let liveMode = false;
let activeRole = '';
let lastUndoSnapshot = null;
let pendingConfirmAction = null;
let publishResetTimer = 0;
let activeCategoryFilter = 'all';
const activeStateFilters = new Set();
const pendingImages = new Map(); // dishId -> { path, slug, base64, dataUrl, bytes, width, height }
const dishCommitTimers = new Map(); // dishId -> timeoutId
const MAX_UPLOAD_IMG_W = 900;
const MAX_UPLOAD_IMG_H = 675;
const TARGET_IMG_BYTES = 150 * 1024;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showStatus(msg, isError = false) {
  const el = document.getElementById('menu-admin-status');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('is-error', isError);
  el.hidden = false;
}

function toast(msg, isError = false) {
  const root = document.getElementById('admin-toast-root');
  if (!root) {
    showStatus(msg, isError);
    return;
  }
  const el = document.createElement('div');
  el.className = `admin-toast${isError ? ' is-error' : ''}`;
  el.textContent = msg;
  root.appendChild(el);
  window.setTimeout(() => {
    el.remove();
  }, isError ? 4600 : 2800);
}

function checkHolidaysWarning() {
  const warnEl = document.getElementById('menu-admin-holidays-warning');
  const holidays = RESTAURANT_CONFIG?.booking?.festivosCerrados;
  if (!Array.isArray(holidays) || holidays.length === 0) {
    if (warnEl) {
      warnEl.textContent = tAdmin('menu.holidaysWarn');
      warnEl.hidden = false;
    }
  } else if (warnEl) {
    warnEl.hidden = true;
  }
}

function canFullEdit() {
  if (!isSupabaseConfigured()) return true;
  return hasRole(['owner', 'marketing']);
}

function canQuickToggle() {
  if (!isSupabaseConfigured()) return true;
  return hasRole(['owner', 'marketing', 'sala']);
}

function resolveAdminImgSrc(imgPath) {
  const p = String(imgPath || '').trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p) || p.startsWith('/')) return p;
  if (p.startsWith('./')) return `../../${p.slice(2)}`;
  if (p.startsWith('../')) return p;
  return `../../${p}`;
}

function getDishPreviewSrc(dish) {
  if (!dish) return '';
  const pending = pendingImages.get(dish.id);
  if (pending && pending.dataUrl) return pending.dataUrl;
  if (dish.hasPhoto === false) return '';
  return resolveAdminImgSrc(dish.image);
}

function toSafeImageSlug(raw) {
  const slug = String(raw || 'plato')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return slug || `plato-${Date.now()}`;
}

function formatKb(bytes) {
  return `${(Number(bytes || 0) / 1024).toFixed(1)} KB`;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen comprimida.'));
    reader.readAsDataURL(blob);
  });
}

function loadBitmapOrImage(file) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('El archivo no es una imagen válida.'));
    };
    img.src = objUrl;
  });
}

function canvasToWebpBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Tu navegador no pudo codificar WebP.'));
        else resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

async function compressImageToWebp(file) {
  const img = await loadBitmapOrImage(file);
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  const scale = Math.min(1, MAX_UPLOAD_IMG_W / srcW, MAX_UPLOAD_IMG_H / srcH);
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar Canvas 2D.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let blob = await canvasToWebpBlob(canvas, 0.82);
  if (blob.size > TARGET_IMG_BYTES) {
    blob = await canvasToWebpBlob(canvas, 0.72);
  }
  if (blob.size > TARGET_IMG_BYTES) {
    blob = await canvasToWebpBlob(canvas, 0.6);
  }
  const dataUrl = await blobToDataUrl(blob);
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
  return {
    blob,
    dataUrl,
    base64,
    bytes: blob.size,
    width: targetW,
    height: targetH,
  };
}

function downloadPendingWebp(pending) {
  if (!pending || !pending.dataUrl) return;
  const a = document.createElement('a');
  a.href = pending.dataUrl;
  a.download = `${pending.slug}.webp`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function scheduleDishSync(dish, msg) {
  const prev = dishCommitTimers.get(dish.id);
  if (prev) window.clearTimeout(prev);
  const timer = window.setTimeout(async () => {
    dishCommitTimers.delete(dish.id);
    try {
      await syncDishToBackend(dish);
      recordAudit('update', dish.id, msg);
    } catch (err) {
      toast(`Error guardando "${dish.nombre}": ${err.message}`, true);
    }
  }, 550);
  dishCommitTimers.set(dish.id, timer);
}

function parsePriceInput(raw) {
  const normalized = String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.');
  if (normalized === '') return null;
  const num = parseFloat(normalized);
  if (!Number.isFinite(num) || num < 0) return NaN;
  return Number(num.toFixed(2));
}

function formatPricePlain(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '0,00';
  return n.toFixed(2).replace('.', ',');
}

function formatPriceEur(val) {
  return `${formatPricePlain(val)} €`;
}

function isDishUntranslated(d) {
  return (
    !String(d.nombre_es || '').trim() ||
    !String(d.descripcion_es || '').trim() ||
    !String(d.nombre_en || '').trim() ||
    !String(d.descripcion_en || '').trim()
  );
}

function isDishMissingPhoto(d) {
  return d.hasPhoto === false || !String(d.image || '').trim();
}

function isLangComplete(d, lang) {
  if (lang === 'ca') return Boolean(String(d.nombre || '').trim() && String(d.descripcion || '').trim());
  if (lang === 'es') return Boolean(String(d.nombre_es || '').trim() && String(d.descripcion_es || '').trim());
  return Boolean(String(d.nombre_en || '').trim() && String(d.descripcion_en || '').trim());
}

function saveLocalCache() {
  const map = {};
  menuItems.forEach((d) => {
    map[d.id] = d;
  });
  try {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
  } catch (_) {}
}

function captureBaseline() {
  baselineSnapshot = JSON.parse(JSON.stringify(menuItems));
  dirtyIds.clear();
  updatePendingBar();
}

function markDirty(id) {
  if (id) dirtyIds.add(id);
  updatePendingBar();
  const card = document.querySelector(`[data-dish-card="${CSS.escape(String(id))}"]`);
  if (card) card.classList.add('is-dirty');
}

function updatePendingBar() {
  const bar = document.getElementById('admin-pending-bar');
  const countEl = document.getElementById('admin-pending-count');
  const count = dirtyIds.size;
  const photoCount = pendingImages.size;
  if (countEl) {
    const baseText =
      count === 1 ? '1 cambio sin publicar' : `${count} cambios sin publicar`;
    countEl.textContent =
      photoCount > 0
        ? `${baseText} · ${photoCount} ${photoCount === 1 ? 'foto' : 'fotos'}`
        : baseText;
  }
  if (bar) {
    bar.hidden = count === 0;
  }
}

function updateSourceLabel() {
  const sourceLabel = document.getElementById('menu-admin-source-label');
  if (!sourceLabel) return;
  sourceLabel.removeAttribute('data-admin-i18n');
  const catCount = new Set(menuItems.map((d) => d.categoria).filter(Boolean)).size;
  const key = liveMode ? 'menu.sourceLive' : 'menu.sourceLocal';
  sourceLabel.textContent = tAdmin(key, { dishes: menuItems.length, cats: catCount });
}

function updateCategoryCounts() {
  const counts = { all: menuItems.length };
  menuItems.forEach((d) => {
    const c = d.categoria || 'pica';
    counts[c] = (counts[c] || 0) + 1;
  });
  document.querySelectorAll('[data-filter-cat]').forEach((chip) => {
    const cat = chip.getAttribute('data-filter-cat') || 'all';
    const n = counts[cat] || 0;
    if (cat === 'all') {
      chip.removeAttribute('data-admin-i18n');
      chip.textContent = tAdmin('menu.catAllCount', { count: n });
    } else {
      const baseLabel = CATEGORY_LABELS[cat] || cat;
      chip.textContent = `${baseLabel} (${n})`;
    }
  });

  const soldOutCount = menuItems.filter((d) => Boolean(d.agotado)).length;
  const saleCount = menuItems.filter((d) => Boolean(d.rebaja_activa)).length;
  const noPhotoCount = menuItems.filter(isDishMissingPhoto).length;
  const noTransCount = menuItems.filter(isDishUntranslated).length;
  const stateMap = {
    agotado: tAdmin('menu.stateSoldOutCount', { count: soldOutCount }),
    rebaja: tAdmin('menu.stateSaleCount', { count: saleCount }),
    sin_foto: tAdmin('menu.stateNoPhotoCount', { count: noPhotoCount }),
    sin_traducir: tAdmin('menu.stateUntranslatedCount', { count: noTransCount }),
  };
  document.querySelectorAll('[data-filter-state]').forEach((chip) => {
    const st = chip.getAttribute('data-filter-state');
    if (st && stateMap[st]) {
      chip.removeAttribute('data-admin-i18n');
      chip.textContent = stateMap[st];
    }
  });
}

function recordAudit(action, dishId, details) {
  try {
    const raw = localStorage.getItem(AUDIT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift({
      at: new Date().toISOString(),
      action,
      dishId,
      details,
    });
    localStorage.setItem(AUDIT_KEY, JSON.stringify(list.slice(0, 60)));
    renderAuditList();
  } catch (_) {}
}

async function renderAuditList() {
  const ul = document.getElementById('admin-audit-list');
  if (!ul) return;

  if (liveMode && isSupabaseConfigured() && getCurrentRole()) {
    try {
      const { url } = getSupabaseConfig();
      const res = await fetch(
        `${url}/rest/v1/menu_audit?select=action,item_id,user_email,created_at&order=created_at.desc&limit=25`,
        { headers: getAuthHeaders() }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length) {
          ul.innerHTML = rows
            .map(
              (ev) => `
              <li>
                <strong>${escapeHtml(ev.action)}</strong> · <code>${escapeHtml(ev.item_id)}</code>
                <br /><small>${escapeHtml(new Date(ev.created_at).toLocaleString('es-ES'))} — ${escapeHtml(
                  ev.user_email || 'equipo'
                )}</small>
              </li>`
            )
            .join('');
          return;
        }
      }
    } catch (_) {}
  }

  try {
    const raw = localStorage.getItem(AUDIT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!list.length) {
      ul.innerHTML = '<li>Sin cambios registrados todavía.</li>';
      return;
    }
    ul.innerHTML = list
      .slice(0, 20)
      .map(
        (ev) => `
        <li>
          <strong>${escapeHtml(ev.action)}</strong> · <code>${escapeHtml(ev.dishId)}</code>
          <br /><small>${escapeHtml(new Date(ev.at).toLocaleString('es-ES'))} — ${escapeHtml(ev.details || '')}</small>
        </li>`
      )
      .join('');
  } catch (_) {}
}

async function syncDishToBackend(dish) {
  saveLocalCache();
  if (!liveMode || !dish) return true;
  const { menuCmsEndpoint } = getSupabaseConfig();
  if (!menuCmsEndpoint) return true;

  const payload =
    activeRole === 'sala'
      ? { id: dish.id, agotado: Boolean(dish.agotado), rebaja_activa: Boolean(dish.rebaja_activa) }
      : dish;

  const res = await fetch(`${menuCmsEndpoint}?id=${encodeURIComponent(dish.id)}`, {
    method: 'PUT',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
  return true;
}

async function syncBulkToBackend(items, source = 'bulk') {
  saveLocalCache();
  if (!liveMode) return { count: items.length };
  const { menuCmsEndpoint } = getSupabaseConfig();
  if (!menuCmsEndpoint) return { count: items.length };

  const chunkSize = 200;
  let total = 0;
  for (let i = 0; i < items.length; i += chunkSize) {
    const slice = items.slice(i, i + chunkSize);
    const res = await fetch(menuCmsEndpoint, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ action: 'bulk-update', source, items: slice }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `HTTP ${res.status}`);
    }
    const data = await res.json().catch(() => ({}));
    total += Number(data.count) || slice.length;
  }
  return { count: total };
}

async function deleteDishFromBackend(dishId) {
  if (!liveMode) return true;
  const { menuCmsEndpoint } = getSupabaseConfig();
  if (!menuCmsEndpoint) return true;
  const res = await fetch(`${menuCmsEndpoint}?id=${encodeURIComponent(dishId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
  return true;
}

function debounce(fn, ms) {
  let timer = 0;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), ms);
  };
}

function syncToolbarPermissions() {
  const full = canFullEdit();
  ['admin-new-dish-btn', 'bulk-apply-btn', 'bulk-cat', 'bulk-percent', 'admin-import-file'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = !full;
  });

  const roleNote = document.getElementById('menu-admin-role-note');
  if (roleNote) {
    if (isSupabaseConfigured() && activeRole === 'sala') {
      roleNote.textContent = tAdmin('menu.salaNote');
      roleNote.classList.remove('is-error');
      roleNote.hidden = false;
    } else {
      roleNote.hidden = true;
    }
  }
}

function updateFilterCount(shownCount, totalCount) {
  const countEl = document.getElementById('admin-filter-count');
  if (countEl) {
    countEl.textContent =
      shownCount === totalCount
        ? tAdmin('menu.dishesCount', { count: totalCount })
        : tAdmin('menu.dishesFiltered', { shown: shownCount, total: totalCount });
  }
}

function buildMetaLineHtml(dish) {
  const catLabel = CATEGORY_LABELS[dish.categoria] || dish.categoria || '';
  const caOk = isLangComplete(dish, 'ca');
  const esOk = isLangComplete(dish, 'es');
  const enOk = isLangComplete(dish, 'en');
  const langBadge = (code, ok) => {
    const name = getAdminLangName(code);
    const statusText = ok ? tAdmin('common.complete') : tAdmin('common.pending');
    return `<span class="admin-flag-status ${ok ? 'is-ok' : 'is-warn'}" title="${name}: ${statusText}" aria-label="${name}: ${statusText}">${getAdminFlagSvg(code)}<span class="admin-flag-dot" aria-hidden="true">${ok ? '✓' : '!'}</span></span>`;
  };
  const langParts = [
    langBadge('ca', caOk),
    langBadge('es', esOk),
    langBadge('en', enOk),
  ].join(' ');
  const photoText = isDishMissingPhoto(dish)
    ? `<span class="admin-state-text admin-state-text--warn">${escapeHtml(tAdmin('menu.noPhoto'))}</span>`
    : `<span class="admin-state-text admin-state-text--ok">${escapeHtml(tAdmin('menu.photoOk'))}</span>`;
  const flags = [];
  if (dish.agotado) flags.push(`<span class="admin-state-text admin-state-text--danger">${escapeHtml(tAdmin('menu.soldOut'))}</span>`);
  if (dish.rebaja_activa) flags.push(`<span class="admin-state-text admin-state-text--gold">${escapeHtml(tAdmin('menu.sale'))}</span>`);
  return [escapeHtml(catLabel), langParts, photoText, ...flags].join(' · ');
}

function createThumbEl(dish) {
  const thumb = document.createElement('div');
  thumb.className = 'admin-dish-thumb';
  const initial = String(dish.nombre || '?').trim().charAt(0).toUpperCase() || '?';
  const src = getDishPreviewSrc(dish);
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      thumb.textContent = initial;
    });
    thumb.appendChild(img);
  } else {
    thumb.textContent = initial;
    thumb.setAttribute('aria-hidden', 'true');
  }
  return thumb;
}

function refreshCardSummary(dish) {
  const card = document.querySelector(`[data-dish-card="${CSS.escape(String(dish.id))}"]`);
  if (!card) return;
  card.classList.toggle('is-soldout', Boolean(dish.agotado));
  card.classList.toggle('is-dirty', dirtyIds.has(dish.id));
  const oldThumb = card.querySelector('.admin-dish-thumb');
  if (oldThumb) oldThumb.replaceWith(createThumbEl(dish));
  const nameEl = card.querySelector('[data-card-name]');
  if (nameEl) nameEl.textContent = dish.nombre || '';
  const metaEl = card.querySelector('[data-card-meta]');
  if (metaEl) metaEl.innerHTML = buildMetaLineHtml(dish);
  const priceInput = card.querySelector('[data-quick-price]');
  if (priceInput && document.activeElement !== priceInput) {
    priceInput.value = formatPricePlain(dish.precio);
  }
  const soldChk = card.querySelector('[data-quick-soldout]');
  if (soldChk) soldChk.checked = Boolean(dish.agotado);
}

function renderDishList() {
  const root = document.getElementById('admin-dish-list');
  const searchEl = document.getElementById('admin-search');
  const clearBtn = document.getElementById('admin-search-clear');
  if (!root) return;

  const q = String((searchEl && searchEl.value) || '').trim().toLowerCase();
  if (clearBtn) clearBtn.hidden = !q;

  const full = canFullEdit();
  const quick = canQuickToggle();
  const disAttr = full ? '' : 'disabled';
  const flagDisAttr = quick ? '' : 'disabled';

  updateCategoryCounts();
  updateSourceLabel();

  const filtered = menuItems.filter((d) => {
    if (activeCategoryFilter !== 'all' && d.categoria !== activeCategoryFilter) return false;
    if (activeStateFilters.has('agotado') && !d.agotado) return false;
    if (activeStateFilters.has('rebaja') && !d.rebaja_activa) return false;
    if (activeStateFilters.has('sin_foto') && !isDishMissingPhoto(d)) return false;
    if (activeStateFilters.has('sin_traducir') && !isDishUntranslated(d)) return false;
    if (!q) return true;
    const haystack = [
      d.nombre,
      d.nombre_es,
      d.nombre_en,
      d.descripcion,
      d.descripcion_es,
      d.descripcion_en,
      d.categoria,
      CATEGORY_LABELS[d.categoria] || '',
      Array.isArray(d.ingredientes) ? d.ingredientes.join(' ') : '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  updateFilterCount(filtered.length, menuItems.length);
  root.innerHTML = '';

  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'admin-card admin-note';
    empty.textContent = tAdmin('menu.emptyList');
    root.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  filtered.forEach((dish) => {
    const card = document.createElement('article');
    card.className = `admin-dish-card${dish.agotado ? ' is-soldout' : ''}${dirtyIds.has(dish.id) ? ' is-dirty' : ''}`;
    card.setAttribute('data-dish-card', dish.id);

    const top = document.createElement('div');
    top.className = 'admin-dish-card-top';
    top.appendChild(createThumbEl(dish));

    const info = document.createElement('div');
    info.className = 'admin-dish-info';
    const title = document.createElement('h3');
    title.className = 'admin-dish-name';
    title.setAttribute('data-card-name', '');
    title.textContent = dish.nombre || '';
    const meta = document.createElement('p');
    meta.className = 'admin-meta-line admin-mt-sm';
    meta.setAttribute('data-card-meta', '');
    meta.innerHTML = buildMetaLineHtml(dish);
    info.append(title, meta);
    top.appendChild(info);

    const controls = document.createElement('div');
    controls.className = 'admin-dish-controls';
    controls.innerHTML = `
      <label class="admin-quick-price" aria-label="Precio de ${escapeHtml(dish.nombre)}">
        <input
          type="text"
          inputmode="decimal"
          class="admin-quick-price-input"
          data-quick-price
          value="${escapeHtml(formatPricePlain(dish.precio))}"
          ${disAttr}
        />
        <span class="admin-quick-price-eur">€</span>
      </label>
      <div class="admin-dish-right-actions">
        <label class="admin-switch admin-switch--danger">
          <input
            type="checkbox"
            class="admin-switch-input"
            data-quick-soldout
            ${dish.agotado ? 'checked' : ''}
            ${flagDisAttr}
            aria-label="Marcar ${escapeHtml(dish.nombre)} como agotado"
          />
          <span class="admin-switch-track" aria-hidden="true"></span>
          <span>${escapeHtml(tAdmin('menu.soldOut'))}</span>
        </label>
        <button type="button" class="admin-row-edit-btn" data-open-sheet>${escapeHtml(tAdmin('common.edit'))}</button>
      </div>
    `;

    card.append(top, controls);
    fragment.appendChild(card);
  });

  root.appendChild(fragment);
}

function renderSheetPreview(dish, host) {
  if (!host || !dish) return;
  host.innerHTML = '';
  const pending = pendingImages.get(dish.id);
  const previewDish = pending ? { ...dish, hasPhoto: true, imagenUrl: pending.dataUrl } : dish;
  const previewCard = renderDishCard(previewDish, { lang: activeSheetLang });
  host.appendChild(previewCard);
}

function renderDishSheetBody(dish) {
  const body = document.getElementById('dish-sheet-body');
  const titleEl = document.getElementById('dish-sheet-title');
  const delBtn = document.getElementById('dish-sheet-delete');
  if (!body || !dish) return;

  const full = canFullEdit();
  const quick = canQuickToggle();
  const disAttr = full ? '' : 'disabled';
  const flagDisAttr = quick ? '' : 'disabled';

  if (titleEl) titleEl.textContent = dish.nombre || tAdmin('menu.sheetTitle');
  if (delBtn) {
    delBtn.hidden = !full;
    delete delBtn.dataset.armed;
    delBtn.textContent = tAdmin('common.delete');
    delBtn.classList.remove('is-armed');
    delBtn.disabled = false;
  }

  const uiLang = getAdminLang();
  const langMeta = [
    { id: 'ca', label: 'Català', nameKey: 'nombre', descKey: 'descripcion', ok: isLangComplete(dish, 'ca') },
    { id: 'es', label: 'Español', nameKey: 'nombre_es', descKey: 'descripcion_es', ok: isLangComplete(dish, 'es') },
    { id: 'en', label: 'English', nameKey: 'nombre_en', descKey: 'descripcion_en', ok: isLangComplete(dish, 'en') },
  ];

  const currentPreviewSrc = getDishPreviewSrc(dish);
  const pendingImg = pendingImages.get(dish.id) || null;
  const photoMetaText = pendingImg
    ? tAdmin('menu.photoReady', { w: pendingImg.width, h: pendingImg.height, size: formatKb(pendingImg.bytes) })
    : currentPreviewSrc
      ? tAdmin('menu.photoCurrent')
      : tAdmin('menu.photoEmpty');

  body.innerHTML = `
    <div class="admin-photo-editor">
      <p class="field-label" data-admin-i18n="menu.photoSection">${escapeHtml(tAdmin('menu.photoSection'))}</p>
      <div class="admin-photo-row">
        <div class="admin-photo-preview${currentPreviewSrc ? ' has-image' : ''}" data-sheet-photo-preview>
          ${currentPreviewSrc ? `<img src="${escapeHtml(currentPreviewSrc)}" alt="${escapeHtml(dish.nombre || 'Dish')}" />` : `<span data-admin-i18n="menu.noPhoto">${escapeHtml(tAdmin('menu.noPhoto'))}</span>`}
        </div>
        <div class="admin-photo-actions">
          <label class="admin-btn-secondary admin-btn-pointer" for="sheet-photo-input">
            <span data-admin-i18n="menu.photoUpload">${escapeHtml(tAdmin('menu.photoUpload'))}</span>
            <input
              id="sheet-photo-input"
              type="file"
              accept="image/*"
              capture="environment"
              data-sheet-photo-input
              ${disAttr}
              hidden
            />
          </label>
          <button
            type="button"
            class="admin-btn-danger"
            data-sheet-photo-remove
            data-admin-i18n="menu.photoRemove"
            ${!currentPreviewSrc || !full ? 'hidden' : ''}
          >${escapeHtml(tAdmin('menu.photoRemove'))}</button>
          <button
            type="button"
            class="admin-btn-secondary"
            data-sheet-photo-download
            data-admin-i18n="menu.photoDownload"
            ${!pendingImg ? 'hidden' : ''}
          >${escapeHtml(tAdmin('menu.photoDownload'))}</button>
        </div>
      </div>
      <p class="admin-photo-meta${pendingImg ? ' is-ok' : ''}" data-sheet-photo-meta>${escapeHtml(photoMetaText)}</p>
    </div>

    <div class="admin-fields-grid">
      <div>
        <label class="field-label" for="sheet-precio" data-admin-i18n="menu.priceLabel">${escapeHtml(tAdmin('menu.priceLabel'))}</label>
        <input id="sheet-precio" type="text" inputmode="decimal" class="field-input" data-sheet-price="precio" value="${escapeHtml(formatPricePlain(dish.precio))}" ${disAttr} />
      </div>
      <div>
        <label class="field-label" for="sheet-oldprice" data-admin-i18n="menu.oldPriceLabel">${escapeHtml(tAdmin('menu.oldPriceLabel'))}</label>
        <input id="sheet-oldprice" type="text" inputmode="decimal" class="field-input" data-sheet-price="precio_anterior" value="${dish.precio_anterior != null ? escapeHtml(formatPricePlain(dish.precio_anterior)) : ''}" data-admin-i18n-placeholder="menu.oldPricePlaceholder" placeholder="${escapeHtml(tAdmin('menu.oldPricePlaceholder'))}" ${disAttr} />
      </div>
    </div>

    <div>
      <label class="field-label" for="sheet-cat" data-admin-i18n="menu.categoryLabel">${escapeHtml(tAdmin('menu.categoryLabel'))}</label>
      <select id="sheet-cat" class="field-input" data-sheet-bind="categoria" ${disAttr}>
        ${CATEGORY_ORDER.map(
          (c) => `<option value="${c}" ${dish.categoria === c ? 'selected' : ''}>${escapeHtml(CATEGORY_LABELS[c] || c)}</option>`
        ).join('')}
      </select>
    </div>

    <div class="admin-actions-row">
      <label class="admin-switch admin-switch--danger">
        <input type="checkbox" class="admin-switch-input" data-sheet-bind="agotado" ${dish.agotado ? 'checked' : ''} ${flagDisAttr} />
        <span class="admin-switch-track" aria-hidden="true"></span>
        <span data-admin-i18n="menu.soldOut">${escapeHtml(tAdmin('menu.soldOut'))}</span>
      </label>
      <label class="admin-switch">
        <input type="checkbox" class="admin-switch-input" data-sheet-bind="rebaja_activa" ${dish.rebaja_activa ? 'checked' : ''} ${flagDisAttr} />
        <span class="admin-switch-track" aria-hidden="true"></span>
        <span data-admin-i18n="menu.saleActive">${escapeHtml(tAdmin('menu.saleActive'))}</span>
      </label>
    </div>

    <div>
      <p class="field-label" data-admin-i18n="menu.contentLangLabel">${escapeHtml(tAdmin('menu.contentLangLabel'))}</p>
      <div class="admin-segmented" role="tablist" data-admin-i18n-aria="menu.contentLangAria" aria-label="${escapeHtml(tAdmin('menu.contentLangAria'))}">
        ${langMeta
          .map(
            (l) => `<button type="button" class="admin-segmented-btn admin-flag-tab-btn${activeSheetLang === l.id ? ' is-active' : ''}" role="tab" data-sheet-lang-tab="${l.id}" aria-selected="${activeSheetLang === l.id ? 'true' : 'false'}" aria-label="${l.label}" title="${l.label}">
              ${getAdminFlagSvg(l.id)}
              <span class="admin-state-text ${l.ok ? 'admin-state-text--ok' : 'admin-state-text--warn'}">${l.ok ? '✓' : '!'}</span>
            </button>`
          )
          .join('')}
      </div>
      ${langMeta
        .map(
          (l) => `<div class="admin-mt-sm" data-sheet-lang-panel="${l.id}" role="tabpanel" ${activeSheetLang === l.id ? '' : 'hidden'}>
            <div class="admin-field-block">
              <label class="field-label" for="sheet-${l.nameKey}" data-sheet-name-label="${escapeHtml(l.label)}">${escapeHtml(tAdmin('menu.nameLabel', { lang: l.label }))}</label>
              <input id="sheet-${l.nameKey}" type="text" class="field-input" data-sheet-bind="${l.nameKey}" value="${escapeHtml(dish[l.nameKey] || '')}" placeholder="${l.id === 'ca' ? '' : `Fallback: ${escapeHtml(dish.nombre || '')}`}" ${disAttr} />
            </div>
            <div class="admin-field-block">
              <label class="field-label" for="sheet-${l.descKey}" data-sheet-desc-label="${escapeHtml(l.label)}">${escapeHtml(tAdmin('menu.descLabel', { lang: l.label }))}</label>
              <textarea id="sheet-${l.descKey}" rows="3" class="field-textarea" data-sheet-bind="${l.descKey}" ${disAttr}>${escapeHtml(dish[l.descKey] || '')}</textarea>
            </div>
          </div>`
        )
        .join('')}
    </div>

    <div>
      <p class="field-label" data-admin-i18n="menu.allergensLabel">${escapeHtml(tAdmin('menu.allergensLabel'))}</p>
      <div class="admin-allergen-grid">
        ${ALLERGEN_ORDER.map((a) => {
          const checked = Array.isArray(dish.alergenos) && dish.alergenos.includes(a);
          return `<label class="admin-allergen-chip${checked ? ' is-checked' : ''}">
            <input type="checkbox" data-sheet-allergen="${a}" ${checked ? 'checked' : ''} ${disAttr} />
            <span>${escapeHtml(getAllergenLabel(a, uiLang))}</span>
          </label>`;
        }).join('')}
      </div>
    </div>

    <details class="admin-section-details">
      <summary class="admin-section-summary"><span data-admin-i18n="menu.scheduleSale">${escapeHtml(tAdmin('menu.scheduleSale'))}</span></summary>
      <div class="admin-section-body">
        <div class="admin-fields-grid">
          <div>
            <label class="field-label" for="sheet-rebaja-inicio" data-admin-i18n="menu.saleStart">${escapeHtml(tAdmin('menu.saleStart'))}</label>
            <input id="sheet-rebaja-inicio" type="datetime-local" class="field-input" data-sheet-bind="rebaja_inicio" value="${escapeHtml(dish.rebaja_inicio || '')}" ${disAttr} />
          </div>
          <div>
            <label class="field-label" for="sheet-rebaja-fin" data-admin-i18n="menu.saleEnd">${escapeHtml(tAdmin('menu.saleEnd'))}</label>
            <input id="sheet-rebaja-fin" type="datetime-local" class="field-input" data-sheet-bind="rebaja_fin" value="${escapeHtml(dish.rebaja_fin || '')}" ${disAttr} />
          </div>
        </div>
      </div>
    </details>

    <details class="admin-section-details" data-sheet-preview-details>
      <summary class="admin-section-summary"><span data-admin-i18n="menu.livePreview">${escapeHtml(tAdmin('menu.livePreview'))}</span></summary>
      <div class="admin-section-body">
        <div id="sheet-live-preview"></div>
      </div>
    </details>
  `;

  const previewHost = body.querySelector('#sheet-live-preview');
  const previewDetails = body.querySelector('[data-sheet-preview-details]');
  previewDetails?.addEventListener('toggle', () => {
    if (previewDetails.open) renderSheetPreview(dish, previewHost);
  });

  const photoInput = body.querySelector('[data-sheet-photo-input]');
  const photoPreview = body.querySelector('[data-sheet-photo-preview]');
  const photoMeta = body.querySelector('[data-sheet-photo-meta]');
  const photoRemoveBtn = body.querySelector('[data-sheet-photo-remove]');
  const photoDownloadBtn = body.querySelector('[data-sheet-photo-download]');

  photoInput?.addEventListener('change', async () => {
    const file = photoInput.files?.[0];
    if (!file || !canFullEdit()) return;
    if (!/^image\//i.test(file.type || '')) {
      toast('Selecciona un archivo de imagen válido (JPG, PNG, WebP).', true);
      photoInput.value = '';
      return;
    }
    if (photoMeta) {
      photoMeta.textContent = 'Optimizando y comprimiendo a WebP…';
      photoMeta.className = 'admin-photo-meta';
    }
    try {
      const compressed = await compressImageToWebp(file);
      const slug = toSafeImageSlug(dish.id || dish.nombre);
      const repoPath = `public/assets/img/platos/${slug}.webp`;
      pendingImages.set(dish.id, {
        path: repoPath,
        slug,
        base64: compressed.base64,
        dataUrl: compressed.dataUrl,
        bytes: compressed.bytes,
        width: compressed.width,
        height: compressed.height,
      });
      dish.image = `./assets/img/platos/${slug}.webp`;
      dish.hasPhoto = true;

      if (photoPreview) {
        photoPreview.classList.add('has-image');
        photoPreview.innerHTML = `<img src="${escapeHtml(compressed.dataUrl)}" alt="${escapeHtml(dish.nombre || 'Plato')}" />`;
      }
      if (photoMeta) {
        const kb = formatKb(compressed.bytes);
        photoMeta.textContent = `Lista para publicar: ${compressed.width}×${compressed.height} px · ${kb} WebP`;
        photoMeta.className = compressed.bytes <= TARGET_IMG_BYTES ? 'admin-photo-meta is-ok' : 'admin-photo-meta is-warn';
      }
      if (photoRemoveBtn) photoRemoveBtn.hidden = false;
      if (photoDownloadBtn) photoDownloadBtn.hidden = false;

      markDirty(dish.id);
      refreshCardSummary(dish);
      updateCategoryCounts();
      if (previewDetails?.open) renderSheetPreview(dish, previewHost);
      toast(`Foto comprimida (${formatKb(compressed.bytes)} WebP).`);
      recordAudit('photo', dish.id, `Foto preparada (${compressed.width}×${compressed.height}, ${formatKb(compressed.bytes)})`);
    } catch (err) {
      if (photoMeta) {
        photoMeta.textContent = `Error al procesar la imagen: ${err.message}`;
        photoMeta.className = 'admin-photo-meta is-warn';
      }
      toast(`Error al comprimir la foto: ${err.message}`, true);
    } finally {
      photoInput.value = '';
    }
  });

  photoRemoveBtn?.addEventListener('click', () => {
    if (!canFullEdit()) return;
    pendingImages.delete(dish.id);
    dish.hasPhoto = false;
    dish.image = '';
    if (photoPreview) {
      photoPreview.classList.remove('has-image');
      photoPreview.textContent = 'Sin foto';
    }
    if (photoMeta) {
      photoMeta.textContent = 'Foto quitada. Pulsa Publicar en la web para guardar el cambio.';
      photoMeta.className = 'admin-photo-meta';
    }
    photoRemoveBtn.hidden = true;
    if (photoDownloadBtn) photoDownloadBtn.hidden = true;
    markDirty(dish.id);
    refreshCardSummary(dish);
    updateCategoryCounts();
    if (previewDetails?.open) renderSheetPreview(dish, previewHost);
    toast(`Foto quitada en "${dish.nombre}".`);
    scheduleDishSync(dish, 'foto eliminada');
  });

  photoDownloadBtn?.addEventListener('click', () => {
    const entry = pendingImages.get(dish.id);
    if (entry) {
      downloadPendingWebp(entry);
      toast(`Descargada ${entry.slug}.webp`);
    }
  });

  const commitSheetChange = debounce(async (msg) => {
    try {
      await syncDishToBackend(dish);
      recordAudit('update', dish.id, msg);
    } catch (err) {
      toast(`Error guardando "${dish.nombre}": ${err.message}`, true);
    }
  }, 550);

  const updateTabIndicators = () => {
    body.querySelectorAll('[data-sheet-lang-tab]').forEach((tab) => {
      const id = tab.getAttribute('data-sheet-lang-tab');
      const ok = isLangComplete(dish, id);
      const badge = tab.querySelector('.admin-state-text');
      if (badge) {
        badge.textContent = ok ? '✓' : '!';
        badge.classList.toggle('admin-state-text--ok', ok);
        badge.classList.toggle('admin-state-text--warn', !ok);
      }
    });
  };

  body.querySelectorAll('[data-sheet-lang-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeSheetLang = tab.getAttribute('data-sheet-lang-tab') || 'ca';
      body.querySelectorAll('[data-sheet-lang-tab]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      body.querySelectorAll('[data-sheet-lang-panel]').forEach((panel) => {
        panel.hidden = panel.getAttribute('data-sheet-lang-panel') !== activeSheetLang;
      });
      if (previewDetails?.open) renderSheetPreview(dish, previewHost);
    });
  });

  body.querySelectorAll('[data-sheet-price]').forEach((input) => {
    const field = input.getAttribute('data-sheet-price');
    input.addEventListener('change', () => {
      const parsed = parsePriceInput(input.value);
      if (Number.isNaN(parsed)) {
        input.value = dish[field] != null ? formatPricePlain(dish[field]) : '';
        toast('Precio no válido (usa punto o coma).', true);
        return;
      }
      dish[field] = parsed === null ? (field === 'precio' ? 0 : null) : parsed;
      input.value = dish[field] != null ? formatPricePlain(dish[field]) : '';
      markDirty(dish.id);
      refreshCardSummary(dish);
      if (previewDetails?.open) renderSheetPreview(dish, previewHost);
      commitSheetChange(`${field} actualizado`);
    });
  });

  body.querySelectorAll('[data-sheet-bind]').forEach((input) => {
    const field = input.getAttribute('data-sheet-bind');
    const evt = input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'input';
    input.addEventListener(evt, () => {
      dish[field] = input.type === 'checkbox' ? Boolean(input.checked) : input.value || '';
      if (field === 'nombre' && titleEl) {
        titleEl.textContent = dish.nombre || 'Editar plato';
      }
      markDirty(dish.id);
      refreshCardSummary(dish);
      updateCategoryCounts();
      updateTabIndicators();
      if (previewDetails?.open) renderSheetPreview(dish, previewHost);
      commitSheetChange(`${field} actualizado`);
    });
  });

  body.querySelectorAll('[data-sheet-allergen]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const aId = chk.getAttribute('data-sheet-allergen');
      const set = new Set(Array.isArray(dish.alergenos) ? dish.alergenos : []);
      if (chk.checked) set.add(aId);
      else set.delete(aId);
      dish.alergenos = Array.from(set);
      chk.closest('.admin-allergen-chip')?.classList.toggle('is-checked', chk.checked);
      markDirty(dish.id);
      if (previewDetails?.open) renderSheetPreview(dish, previewHost);
      commitSheetChange('alérgenos actualizados');
    });
  });
}

function openDishSheet(dishId, triggerEl = null) {
  const dish = menuItems.find((d) => d.id === dishId);
  const sheet = document.getElementById('dish-sheet');
  const backdrop = document.getElementById('dish-sheet-backdrop');
  if (!dish || !sheet || !backdrop) return;

  selectedDishId = dish.id;
  lastSheetTrigger = triggerEl || document.activeElement;
  renderDishSheetBody(dish);

  backdrop.hidden = false;
  sheet.hidden = false;
  window.requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
    document.getElementById('dish-sheet-close')?.focus();
  });
  document.body.classList.add('admin-sheet-open');
}

function closeDishSheet() {
  const sheet = document.getElementById('dish-sheet');
  const backdrop = document.getElementById('dish-sheet-backdrop');
  if (!sheet || !backdrop || sheet.hidden) return;
  sheet.classList.remove('is-open');
  backdrop.classList.remove('is-open');
  document.body.classList.remove('admin-sheet-open');
  window.setTimeout(() => {
    sheet.hidden = true;
    backdrop.hidden = true;
    if (lastSheetTrigger && typeof lastSheetTrigger.focus === 'function') {
      lastSheetTrigger.focus();
    }
    lastSheetTrigger = null;
  }, 200);
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(current);
      current = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(current);
      rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ''));
}

function parseCsvBool(raw) {
  const v = String(raw ?? '').trim().toLowerCase();
  if (['true', '1', 'si', 'sí', 'yes'].includes(v)) return true;
  if (['false', '0', 'no'].includes(v)) return false;
  return null;
}

async function loadMenuCatalog() {
  try {
    let loadedFromRemote = false;

    if (isSupabaseConfigured() && getCurrentRole()) {
      const { menuCmsEndpoint } = getSupabaseConfig();
      if (menuCmsEndpoint) {
        try {
          const remoteRes = await fetch(menuCmsEndpoint, {
            method: 'GET',
            headers: getAuthHeaders(),
            cache: 'no-store',
          });
          if (remoteRes.ok) {
            const payload = await remoteRes.json();
            if (Array.isArray(payload.items) && payload.items.length > 0) {
              menuItems = payload.items;
              loadedFromRemote = true;
              liveMode = true;
            }
          }
        } catch (_) {}
      }
      if (!loadedFromRemote && menuCmsEndpoint) {
        liveMode = true;
      }
    } else {
      liveMode = false;
    }

    if (!loadedFromRemote) {
      const res = await fetch('../../data/menu.json', { cache: 'default' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const base = await res.json();
      let overrides = null;
      if (!liveMode) {
        try {
          const raw = localStorage.getItem(OVERRIDES_KEY);
          if (raw) overrides = JSON.parse(raw);
        } catch (_) {}
      }
      menuItems = (Array.isArray(base) ? base : []).map((d) =>
        overrides && overrides[d.id] ? { ...d, ...overrides[d.id] } : d
      );
      if (overrides) {
        Object.values(overrides).forEach((ov) => {
          if (ov && ov.id && !menuItems.some((m) => m.id === ov.id)) {
            menuItems.push(ov);
          }
        });
      }
    }

    selectedDishId = menuItems[0] ? menuItems[0].id : null;
    captureBaseline();
    syncToolbarPermissions();
    renderDishList();
    renderAuditList();
  } catch (err) {
    showStatus(`Error cargando la carta: ${err.message}`, true);
  }
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function requestInlineConfirmation(message, onConfirm) {
  const bar = document.getElementById('admin-confirm-bar');
  const msgEl = document.getElementById('admin-confirm-msg');
  if (!bar || !msgEl) {
    onConfirm();
    return;
  }
  pendingConfirmAction = onConfirm;
  msgEl.textContent = message;
  bar.hidden = false;
  document.getElementById('admin-confirm-yes')?.focus();
}

function clearInlineConfirmation() {
  const bar = document.getElementById('admin-confirm-bar');
  if (bar) bar.hidden = true;
  pendingConfirmAction = null;
}

function saveUndoSnapshot(label) {
  lastUndoSnapshot = {
    label,
    items: JSON.parse(JSON.stringify(menuItems)),
  };
  const undoBtn = document.getElementById('admin-undo-btn');
  if (undoBtn) {
    undoBtn.textContent = `Deshacer: ${label}`;
    undoBtn.hidden = false;
  }
}

async function publishMenu() {
  const btn = document.getElementById('admin-publish-btn');
  const barBtn = document.getElementById('admin-pending-publish');
  if ((btn && btn.disabled) || (barBtn && barBtn.disabled)) return;
  if (!Array.isArray(menuItems) || menuItems.length === 0) {
    toast('No se puede publicar: la lista de platos está vacía.', true);
    return;
  }
  window.clearTimeout(publishResetTimer);
  saveLocalCache();
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Publicando…';
  }
  if (barBtn) {
    barBtn.disabled = true;
    barBtn.textContent = 'Publicando…';
  }
  showStatus('Enviando carta a GitHub para publicar en Cloudflare Pages…');
  try {
    const imagesPayload = Array.from(pendingImages.values()).map(({ path, base64 }) => ({
      path,
      base64,
    }));
    const res = await fetch('/admin/api/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'menu',
        items: menuItems,
        ...(imagesPayload.length > 0 ? { images: imagesPayload } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Error del servidor (HTTP ${res.status})`);
    }
    const successMsg = data.message || 'Publicado. La web pública se actualizará en unos 30 segundos.';
    pendingImages.clear();
    captureBaseline();
    renderDishList();
    if (btn) btn.textContent = 'Publicado';
    if (barBtn) barBtn.textContent = 'Publicar en la web';
    showStatus(successMsg, false);
    toast(successMsg, false);
    recordAudit('publish', 'all', `Publicado en GitHub (${menuItems.length} platos${imagesPayload.length ? `, ${imagesPayload.length} fotos` : ''})`);
    publishResetTimer = window.setTimeout(() => {
      if (btn) {
        btn.textContent = 'Publicar en la web';
        btn.disabled = false;
      }
      if (barBtn) barBtn.disabled = false;
    }, 3500);
  } catch (err) {
    if (btn) {
      btn.textContent = 'Publicar en la web';
      btn.disabled = false;
    }
    if (barBtn) {
      barBtn.textContent = 'Publicar en la web';
      barBtn.disabled = false;
    }
    const errMsg = `No se pudo publicar (${err.message}). Tus cambios locales siguen guardados.`;
    showStatus(errMsg, true);
    toast(errMsg, true);
  }
}

async function discardPendingChanges() {
  if (!baselineSnapshot.length) return;
  closeDishSheet();
  pendingImages.clear();
  menuItems = JSON.parse(JSON.stringify(baselineSnapshot));
  dirtyIds.clear();
  updatePendingBar();
  saveLocalCache();
  renderDishList();
  toast('Cambios locales descartados.');
}

function bindEvents() {
  const dishListRoot = document.getElementById('admin-dish-list');
  dishListRoot?.addEventListener('change', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;
    const card = target.closest('[data-dish-card]');
    const dishId = card?.getAttribute('data-dish-card');
    const dish = dishId ? menuItems.find((d) => d.id === dishId) : null;
    if (!dish) return;

    if (target.hasAttribute('data-quick-price')) {
      const parsed = parsePriceInput(target.value);
      if (parsed === null || Number.isNaN(parsed)) {
        target.value = formatPricePlain(dish.precio);
        toast('Introduce un precio válido (ej. 14,50).', true);
        return;
      }
      dish.precio = parsed;
      target.value = formatPricePlain(parsed);
      markDirty(dish.id);
      refreshCardSummary(dish);
      toast(`Precio actualizado: ${formatPriceEur(parsed)}`);
      scheduleDishSync(dish, `precio → ${formatPriceEur(parsed)}`);
      return;
    }

    if (target.hasAttribute('data-quick-soldout')) {
      dish.agotado = Boolean(target.checked);
      markDirty(dish.id);
      refreshCardSummary(dish);
      updateCategoryCounts();
      toast(dish.agotado ? `Agotado: ${dish.nombre}` : `Disponible: ${dish.nombre}`);
      scheduleDishSync(dish, dish.agotado ? 'marcado como agotado' : 'disponible de nuevo');
      if (activeStateFilters.has('agotado') && !dish.agotado) {
        window.setTimeout(renderDishList, 180);
      }
    }
  });

  dishListRoot?.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-open-sheet]') : null;
    if (!btn) return;
    const card = btn.closest('[data-dish-card]');
    const dishId = card?.getAttribute('data-dish-card');
    if (dishId) openDishSheet(dishId, btn);
  });

  const searchEl = document.getElementById('admin-search');
  searchEl?.addEventListener('input', renderDishList);
  document.getElementById('admin-search-clear')?.addEventListener('click', () => {
    if (searchEl) {
      searchEl.value = '';
      searchEl.focus();
    }
    renderDishList();
  });

  document.querySelectorAll('[data-filter-cat]').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeCategoryFilter = chip.getAttribute('data-filter-cat') || 'all';
      document.querySelectorAll('[data-filter-cat]').forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderDishList();
    });
  });

  document.querySelectorAll('[data-filter-state]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const stateKey = chip.getAttribute('data-filter-state');
      if (!stateKey) return;
      if (activeStateFilters.has(stateKey)) {
        activeStateFilters.delete(stateKey);
        chip.classList.remove('is-active');
        chip.setAttribute('aria-pressed', 'false');
      } else {
        activeStateFilters.add(stateKey);
        chip.classList.add('is-active');
        chip.setAttribute('aria-pressed', 'true');
      }
      renderDishList();
    });
  });

  document.getElementById('dish-sheet-close')?.addEventListener('click', closeDishSheet);
  document.getElementById('dish-sheet-done')?.addEventListener('click', closeDishSheet);
  document.getElementById('dish-sheet-backdrop')?.addEventListener('click', closeDishSheet);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDishSheet();
    }
  });

  const delBtn = document.getElementById('dish-sheet-delete');
  if (delBtn) {
    let armTimer = 0;
    delBtn.addEventListener('click', async () => {
      if (!canFullEdit() || !selectedDishId) return;
      const dish = menuItems.find((d) => d.id === selectedDishId);
      if (!dish) return;
      if (!delBtn.dataset.armed) {
        delBtn.dataset.armed = '1';
        delBtn.textContent = '¿Confirmar?';
        delBtn.classList.add('is-armed');
        armTimer = window.setTimeout(() => {
          delete delBtn.dataset.armed;
          delBtn.textContent = 'Eliminar';
          delBtn.classList.remove('is-armed');
        }, 4000);
        return;
      }
      window.clearTimeout(armTimer);
      delBtn.disabled = true;
      try {
        await deleteDishFromBackend(dish.id);
        saveUndoSnapshot(`Eliminar ${dish.nombre}`);
        menuItems = menuItems.filter((item) => item.id !== dish.id);
        dirtyIds.add(dish.id);
        updatePendingBar();
        saveLocalCache();
        closeDishSheet();
        renderDishList();
        recordAudit('delete', dish.id, `Eliminado "${dish.nombre}"`);
        toast(`Plato eliminado: ${dish.nombre}`);
      } catch (err) {
        delBtn.disabled = false;
        delete delBtn.dataset.armed;
        delBtn.textContent = 'Eliminar';
        delBtn.classList.remove('is-armed');
        toast(`Error eliminando plato: ${err.message}`, true);
      }
    });
  }

  document.getElementById('admin-confirm-yes')?.addEventListener('click', async () => {
    const action = pendingConfirmAction;
    clearInlineConfirmation();
    if (typeof action === 'function') {
      await action();
    }
  });

  document.getElementById('admin-confirm-cancel')?.addEventListener('click', () => {
    clearInlineConfirmation();
    toast('Operación cancelada.');
  });

  document.getElementById('admin-undo-btn')?.addEventListener('click', async () => {
    if (!lastUndoSnapshot) return;
    const { label, items } = lastUndoSnapshot;
    lastUndoSnapshot = null;
    const undoBtn = document.getElementById('admin-undo-btn');
    if (undoBtn) undoBtn.hidden = true;
    menuItems = items;
    if (!menuItems.some((d) => d.id === selectedDishId)) {
      selectedDishId = menuItems[0]?.id || null;
    }
    try {
      await syncBulkToBackend(menuItems, 'undo');
      renderDishList();
      recordAudit('undo', 'all', `Deshecho: ${label}`);
      toast(`Deshecho: ${label}`);
    } catch (err) {
      renderDishList();
      toast(`Restaurado localmente (${err.message}).`, true);
    }
  });

  document.getElementById('admin-publish-btn')?.addEventListener('click', publishMenu);
  document.getElementById('admin-pending-publish')?.addEventListener('click', publishMenu);
  document.getElementById('admin-pending-discard')?.addEventListener('click', discardPendingChanges);

  document.getElementById('toggle-audit-btn')?.addEventListener('click', () => {
    const panel = document.getElementById('admin-audit-panel');
    if (panel) {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) renderAuditList();
    }
  });

  document.getElementById('bulk-apply-btn')?.addEventListener('click', () => {
    if (!canFullEdit()) return;
    const cat = document.getElementById('bulk-cat')?.value || 'all';
    const pctRaw = String(document.getElementById('bulk-percent')?.value || '0').replace(',', '.');
    const pct = parseFloat(pctRaw);
    if (!Number.isFinite(pct) || pct === 0) return;
    const targetCount = menuItems.filter((d) => cat === 'all' || d.categoria === cat).length;
    if (!targetCount) {
      toast('No hay platos en la categoría seleccionada.', true);
      return;
    }
    const catLabel = cat === 'all' ? 'toda la carta' : CATEGORY_LABELS[cat] || cat;
    const sign = pct > 0 ? '+' : '';
    requestInlineConfirmation(
      `¿Aplicar ${sign}${pct}% a ${targetCount} platos (${catLabel})? Podrás deshacerlo justo después.`,
      async () => {
        saveUndoSnapshot(`Ajuste ${sign}${pct}%`);
        const modified = [];
        menuItems.forEach((d) => {
          if (cat === 'all' || d.categoria === cat) {
            d.precio = Number(Math.max(0.5, Number(d.precio || 0) * (1 + pct / 100)).toFixed(2));
            modified.push(d);
            dirtyIds.add(d.id);
          }
        });
        updatePendingBar();
        try {
          await syncBulkToBackend(modified, 'bulk');
          renderDishList();
          recordAudit('bulk_price', cat, `${sign}${pct}% (${modified.length} platos)`);
          toast(`Precios actualizados (${sign}${pct}%) en ${modified.length} platos.`);
        } catch (err) {
          toast(`Error en actualización masiva: ${err.message}`, true);
        }
      }
    );
  });

  document.getElementById('admin-new-dish-btn')?.addEventListener('click', async (e) => {
    if (!canFullEdit()) return;
    const newId = `plat-${Date.now()}`;
    const dish = {
      id: newId,
      nombre: 'Nou Plat de Temporada',
      nombre_es: 'Nuevo Plato de Temporada',
      nombre_en: 'New Seasonal Dish',
      precio: 14.5,
      precio_anterior: null,
      rebaja_activa: false,
      descripcion: 'Elaborat al moment amb producte fresc de mercat.',
      descripcion_es: 'Elaborado al momento con producto fresco de mercado.',
      descripcion_en: 'Prepared to order with fresh market produce.',
      ingredientes: ['producte de mercat', "oli d'oliva"],
      alergenos: [],
      dietas: [],
      zona: 'cocina',
      categoria: activeCategoryFilter !== 'all' ? activeCategoryFilter : 'pica',
      image: './assets/img/plato-estrella.webp',
      hasPhoto: false,
      personalizable: true,
      agotado: false,
      destacado: false,
      extras: [],
      quitar: [],
    };
    menuItems.unshift(dish);
    dirtyIds.add(newId);
    updatePendingBar();
    renderDishList();
    openDishSheet(newId, e.currentTarget);
    try {
      await syncDishToBackend(dish);
      recordAudit('create', newId, 'Nuevo plato añadido');
      toast('Nuevo plato creado. Completa los detalles.');
    } catch (err) {
      toast(`Añadido localmente (${err.message}).`, true);
    }
  });

  document.getElementById('admin-export-json-btn')?.addEventListener('click', () => {
    downloadFile('menu.json', JSON.stringify(menuItems, null, 2), 'application/json;charset=utf-8');
    toast('menu.json exportado.');
  });

  document.getElementById('admin-export-csv-btn')?.addEventListener('click', () => {
    const header = [
      'id',
      'nombre',
      'nombre_es',
      'nombre_en',
      'descripcion_es',
      'descripcion_en',
      'precio',
      'precio_anterior',
      'rebaja_activa',
      'categoria',
      'agotado',
    ];
    const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = menuItems.map((d) =>
      [
        d.id,
        csvCell(d.nombre),
        csvCell(d.nombre_es),
        csvCell(d.nombre_en),
        csvCell(d.descripcion_es),
        csvCell(d.descripcion_en),
        d.precio,
        d.precio_anterior ?? '',
        Boolean(d.rebaja_activa),
        d.categoria,
        Boolean(d.agotado),
      ].join(',')
    );
    downloadFile('menu-cantrencadis.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
    toast('CSV exportado.');
  });

  document.getElementById('admin-import-file')?.addEventListener('change', async (e) => {
    if (!canFullEdit()) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('El JSON debe ser una lista no vacía de platos.');
        }
        requestInlineConfirmation(
          `¿Reemplazar los ${menuItems.length} platos actuales por los ${parsed.length} de "${file.name}"?`,
          async () => {
            saveUndoSnapshot(`Importar ${file.name}`);
            try {
              menuItems = parsed;
              parsed.forEach((p) => {
                if (p && p.id) dirtyIds.add(p.id);
              });
              updatePendingBar();
              await syncBulkToBackend(menuItems, 'import');
              selectedDishId = menuItems[0]?.id || null;
              renderDishList();
              recordAudit('import', 'all', `JSON importado (${parsed.length} platos)`);
              toast(`Importados ${parsed.length} platos desde JSON.`);
            } catch (importErr) {
              toast(`Error importando JSON: ${importErr.message}`, true);
            }
          }
        );
      } else if (file.name.toLowerCase().endsWith('.csv')) {
        const rows = parseCsvRows(text);
        if (rows.length < 2) throw new Error('CSV vacío o sin filas de datos.');
        const headers = rows[0].map((h) => String(h).trim().toLowerCase());
        const idxOf = (name) => headers.indexOf(name);
        const idIdx = idxOf('id');
        if (idIdx === -1) throw new Error('El CSV debe incluir la columna "id".');

        const touched = [];
        for (let i = 1; i < rows.length; i += 1) {
          const cols = rows[i];
          const id = String(cols[idIdx] || '').trim();
          const found = menuItems.find((d) => d.id === id);
          if (!found) continue;

          const nameIdx = idxOf('nombre');
          const nameEsIdx = idxOf('nombre_es');
          const nameEnIdx = idxOf('nombre_en');
          const descEsIdx = idxOf('descripcion_es');
          const descEnIdx = idxOf('descripcion_en');
          const priceIdx = idxOf('precio');
          const oldPriceIdx = idxOf('precio_anterior');
          const saleIdx = idxOf('rebaja_activa');
          const catIdx = idxOf('categoria');
          const soldIdx = idxOf('agotado');

          if (nameIdx !== -1 && cols[nameIdx] !== undefined && String(cols[nameIdx]).trim() !== '') {
            found.nombre = String(cols[nameIdx]).trim();
          }
          if (nameEsIdx !== -1 && cols[nameEsIdx] !== undefined) found.nombre_es = String(cols[nameEsIdx]).trim();
          if (nameEnIdx !== -1 && cols[nameEnIdx] !== undefined) found.nombre_en = String(cols[nameEnIdx]).trim();
          if (descEsIdx !== -1 && cols[descEsIdx] !== undefined) found.descripcion_es = String(cols[descEsIdx]).trim();
          if (descEnIdx !== -1 && cols[descEnIdx] !== undefined) found.descripcion_en = String(cols[descEnIdx]).trim();
          if (priceIdx !== -1 && cols[priceIdx] !== undefined && String(cols[priceIdx]).trim() !== '') {
            const p = parsePriceInput(cols[priceIdx]);
            if (p !== null && Number.isFinite(p)) found.precio = p;
          }
          if (oldPriceIdx !== -1 && cols[oldPriceIdx] !== undefined) {
            const op = parsePriceInput(cols[oldPriceIdx]);
            found.precio_anterior = op === null || Number.isNaN(op) ? null : op;
          }
          if (saleIdx !== -1 && cols[saleIdx] !== undefined) {
            const b = parseCsvBool(cols[saleIdx]);
            if (b !== null) found.rebaja_activa = b;
          }
          if (catIdx !== -1 && cols[catIdx] !== undefined && String(cols[catIdx]).trim() !== '') {
            found.categoria = String(cols[catIdx]).trim();
          }
          if (soldIdx !== -1 && cols[soldIdx] !== undefined) {
            const b = parseCsvBool(cols[soldIdx]);
            if (b !== null) found.agotado = b;
          }
          touched.push(found);
          dirtyIds.add(found.id);
        }

        if (!touched.length) {
          toast('No se encontraron IDs coincidentes en el CSV.', true);
          return;
        }
        updatePendingBar();
        await syncBulkToBackend(touched, 'import');
        renderDishList();
        recordAudit('import', 'csv', `CSV importado (${touched.length} platos)`);
        toast(`Actualizados ${touched.length} platos desde CSV.`);
      }
    } catch (err) {
      toast(`Error importando archivo: ${err.message}`, true);
    } finally {
      e.target.value = '';
    }
  });
}

function init() {
  activeSheetLang = getAdminLang();
  initAdminShell({ activePage: 'menu' });
  window.addEventListener('ct:admin-lang-change', () => {
    // IMPORTANT: Keep activeSheetLang and any unsaved dish fields untouched!
    // Only refresh UI chrome (toolbar counts, warnings, role note, dish card labels, allergen names).
    checkHolidaysWarning();
    syncToolbarPermissions();
    if (menuItems.length > 0) {
      updateSourceLabel();
      updateCategoryCounts();
    }
    renderDishList();
    if (selectedDishId) {
      const dish = menuItems.find((d) => String(d.id) === String(selectedDishId));
      const sheet = document.getElementById('dish-sheet');
      if (dish && sheet && !sheet.hidden) {
        const uiLang = getAdminLang();
        applyAdminI18n(uiLang, sheet);
        sheet.querySelectorAll('[data-sheet-name-label]').forEach((el) => {
          const langLabel = el.getAttribute('data-sheet-name-label') || '';
          el.textContent = tAdmin('menu.nameLabel', { lang: langLabel }, uiLang);
        });
        sheet.querySelectorAll('[data-sheet-desc-label]').forEach((el) => {
          const langLabel = el.getAttribute('data-sheet-desc-label') || '';
          el.textContent = tAdmin('menu.descLabel', { lang: langLabel }, uiLang);
        });
        const metaEl = sheet.querySelector('[data-sheet-photo-meta]');
        if (metaEl) {
          const pendingImg = pendingImages.get(dish.id) || null;
          const currentPreviewSrc = getDishPreviewSrc(dish);
          metaEl.textContent = pendingImg
            ? tAdmin('menu.photoReady', { w: pendingImg.width, h: pendingImg.height, size: formatKb(pendingImg.bytes) }, uiLang)
            : currentPreviewSrc
              ? tAdmin('menu.photoCurrent', {}, uiLang)
              : tAdmin('menu.photoEmpty', {}, uiLang);
        }
        document.querySelectorAll('#dish-sheet-body [data-sheet-allergen]').forEach((inp) => {
          const key = inp.getAttribute('data-sheet-allergen');
          const lblSpan = inp.closest('label')?.querySelector('span');
          if (key && lblSpan) lblSpan.textContent = getAllergenLabel(key, uiLang);
        });
      }
    }
  });
  checkHolidaysWarning();
  bindEvents();

  const authRoot = document.getElementById('admin-auth-root');
  const workspace = document.getElementById('menu-admin-workspace');

  if (authRoot) {
    mountAdminAuthBar({
      container: authRoot,
      onAuthChange: (session, role) => {
        activeRole = role || '';
        const configured = isSupabaseConfigured();
        const allowed = !configured || Boolean(session && ['owner', 'marketing', 'sala'].includes(activeRole));
        if (workspace) workspace.hidden = !allowed;
        if (allowed) {
          loadMenuCatalog();
        }
      },
      localHintKey: 'menu.localHint',
    });
  } else {
    loadMenuCatalog();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
