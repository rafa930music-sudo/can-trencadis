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

const OVERRIDES_KEY = 'ct_menu_cms_overrides_v1';
const AUDIT_KEY = 'ct_menu_cms_audit_v1';

let menuItems = [];
let selectedDishId = null;
let liveMode = false;
let activeRole = '';
let lastUndoSnapshot = null;
let pendingConfirmAction = null;
let publishResetTimer = 0;

function checkHolidaysWarning() {
  const warnEl = document.getElementById('menu-admin-holidays-warning');
  const holidays = RESTAURANT_CONFIG?.booking?.festivosCerrados;
  if (!Array.isArray(holidays) || holidays.length === 0) {
    const msg =
      'Aviso: festivosCerrados está vacío en src/config/restaurant.js. Añade las fechas ISO (YYYY-MM-DD) de cierre festivo o gestiónalas en /admin/reservas/.';
    console.warn(`[Can Trencadis Admin Carta] ${msg}`);
    if (warnEl) {
      warnEl.textContent = msg;
      warnEl.hidden = false;
    }
  } else if (warnEl) {
    warnEl.hidden = true;
  }
}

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

function canFullEdit() {
  if (!isSupabaseConfigured()) return true;
  return hasRole(['owner', 'marketing']);
}

function canQuickToggle() {
  if (!isSupabaseConfigured()) return true;
  return hasRole(['owner', 'marketing', 'sala']);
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

function renderPreview() {
  const host = document.getElementById('admin-live-preview');
  if (!host) return;
  const dish = menuItems.find((d) => d.id === selectedDishId) || menuItems[0];
  host.innerHTML = '';
  if (!dish) return;
  const card = renderDishCard(dish, { lang: 'ca' });
  host.appendChild(card);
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
  const newBtn = document.getElementById('admin-new-dish-btn');
  const bulkBtn = document.getElementById('bulk-apply-btn');
  const bulkCat = document.getElementById('bulk-cat');
  const bulkPct = document.getElementById('bulk-percent');
  const importInput = document.getElementById('admin-import-file');
  const roleNote = document.getElementById('menu-admin-role-note');

  if (newBtn) newBtn.disabled = !full;
  if (bulkBtn) bulkBtn.disabled = !full;
  if (bulkCat) bulkCat.disabled = !full;
  if (bulkPct) bulkPct.disabled = !full;
  if (importInput) importInput.disabled = !full;

  if (roleNote) {
    if (isSupabaseConfigured() && activeRole === 'sala') {
      roleNote.textContent =
        'Rol Sala activo: puedes marcar o desmarcar Agotado y Rebaja en tiempo real. La edición de precios, altas y bajas requiere Propietario o Marketing.';
      roleNote.classList.remove('is-error');
      roleNote.hidden = false;
    } else {
      roleNote.hidden = true;
    }
  }
}

function renderDishList() {
  const root = document.getElementById('admin-dish-list');
  const searchEl = document.getElementById('admin-search');
  if (!root) return;
  const q = String((searchEl && searchEl.value) || '').trim().toLowerCase();
  const full = canFullEdit();
  const quick = canQuickToggle();
  const disAttr = full ? '' : 'disabled';
  const flagDisAttr = quick ? '' : 'disabled';
  root.innerHTML = '';

  const filtered = menuItems.filter((d) => {
    if (!q) return true;
    return (
      String(d.nombre || '').toLowerCase().includes(q) ||
      String(d.categoria || '').toLowerCase().includes(q) ||
      (Array.isArray(d.ingredientes) && d.ingredientes.join(' ').toLowerCase().includes(q))
    );
  });

  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'admin-note';
    empty.textContent = 'No hay platos que coincidan con la búsqueda.';
    root.appendChild(empty);
    return;
  }

  filtered.forEach((dish) => {
    const card = document.createElement('article');
    card.className = `admin-card admin-dish-editor-card${dish.id === selectedDishId ? ' is-selected' : ''}`;

    const commitChange = debounce(async (msg) => {
      try {
        await syncDishToBackend(dish);
        recordAudit('update', dish.id, msg);
        showStatus(
          liveMode
            ? `Sincronizado en vivo "${dish.nombre}" (${Number(dish.precio || 0).toFixed(2)} €).`
            : `Guardado local "${dish.nombre}" (${Number(dish.precio || 0).toFixed(2)} €).`
        );
      } catch (err) {
        showStatus(`Error guardando "${dish.nombre}": ${err.message}`, true);
      }
    }, 650);

    card.innerHTML = `
      <div class="admin-dish-editor-top">
        <div class="admin-col-name">
          <label class="field-label">Nombre (CA)</label>
          <input type="text" class="field-input" data-bind="nombre" value="${escapeHtml(dish.nombre)}" ${disAttr} />
        </div>
        <div class="admin-col-price">
          <label class="field-label">Precio (€)</label>
          <input type="number" step="0.05" min="0" class="field-input" data-bind="precio" value="${Number(dish.precio || 0).toFixed(2)}" ${disAttr} />
        </div>
        <div class="admin-col-oldprice">
          <label class="field-label">Precio anterior</label>
          <input type="number" step="0.05" min="0" class="field-input" data-bind="precio_anterior" value="${dish.precio_anterior ?? ''}" placeholder="Ej. 24.00" ${disAttr} />
        </div>
        <div class="admin-col-flags">
          <label class="admin-inline-check">
            <input type="checkbox" data-bind="rebaja_activa" ${dish.rebaja_activa ? 'checked' : ''} ${flagDisAttr} /> Rebaja
          </label>
          <label class="admin-inline-check">
            <input type="checkbox" data-bind="agotado" ${dish.agotado ? 'checked' : ''} ${flagDisAttr} /> Agotado
          </label>
          ${full ? `<button type="button" class="admin-del-dish-btn" data-delete-dish="${escapeHtml(dish.id)}">Eliminar</button>` : ''}
        </div>
      </div>

      <div class="admin-dish-editor-mid">
        <div>
          <label class="field-label">Descripción (CA)</label>
          <textarea rows="2" class="field-textarea" data-bind="descripcion" ${disAttr}>${escapeHtml(dish.descripcion)}</textarea>
        </div>
        <div class="admin-fields-grid admin-mt-sm">
          <div>
            <label class="field-label">Categoría</label>
            <select class="field-input" data-bind="categoria" ${disAttr}>
              ${['pica', 'horta', 'arrossos', 'carns', 'mar', 'postres-celler']
                .map((c) => `<option value="${c}" ${dish.categoria === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Inicio rebaja</label>
            <input type="datetime-local" class="field-input" data-bind="rebaja_inicio" value="${escapeHtml(dish.rebaja_inicio || '')}" ${disAttr} />
          </div>
          <div>
            <label class="field-label">Fin rebaja</label>
            <input type="datetime-local" class="field-input" data-bind="rebaja_fin" value="${escapeHtml(dish.rebaja_fin || '')}" ${disAttr} />
          </div>
        </div>
        <div class="admin-mt-sm">
          <label class="field-label">Alérgenos UE</label>
          <div class="admin-allergen-checks">
            ${ALLERGEN_ORDER.map(
              (a) => `<label class="admin-inline-check">
                <input type="checkbox" data-allergen="${a}" ${
                  Array.isArray(dish.alergenos) && dish.alergenos.includes(a) ? 'checked' : ''
                } ${disAttr} /> ${escapeHtml(getAllergenLabel(a, 'es'))}
              </label>`
            ).join('')}
          </div>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      if (selectedDishId !== dish.id) {
        selectedDishId = dish.id;
        document.querySelectorAll('.admin-dish-editor-card').forEach((el) => el.classList.remove('is-selected'));
        card.classList.add('is-selected');
        renderPreview();
      }
    });

    card.querySelectorAll('[data-bind]').forEach((input) => {
      const field = input.getAttribute('data-bind');
      const evt = input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'input';
      input.addEventListener(evt, () => {
        selectedDishId = dish.id;
        if (input.type === 'checkbox') {
          dish[field] = Boolean(input.checked);
        } else if (field === 'precio' || field === 'precio_anterior') {
          const val = input.value === '' ? null : parseFloat(input.value);
          dish[field] =
            val !== null && Number.isFinite(val) ? Number(val.toFixed(2)) : field === 'precio' ? 0 : null;
        } else {
          dish[field] = input.value || '';
        }
        renderPreview();
        commitChange(`${field} actualizado`);
      });
    });

    card.querySelectorAll('[data-allergen]').forEach((chk) => {
      chk.addEventListener('change', () => {
        selectedDishId = dish.id;
        const aId = chk.getAttribute('data-allergen');
        const set = new Set(Array.isArray(dish.alergenos) ? dish.alergenos : []);
        if (chk.checked) set.add(aId);
        else set.delete(aId);
        dish.alergenos = Array.from(set);
        renderPreview();
        commitChange('alérgenos actualizados');
      });
    });

    const delBtn = card.querySelector('[data-delete-dish]');
    if (delBtn) {
      let armTimer = 0;
      delBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!canFullEdit()) return;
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
          menuItems = menuItems.filter((item) => item.id !== dish.id);
          saveLocalCache();
          selectedDishId = menuItems[0]?.id || null;
          renderDishList();
          renderPreview();
          recordAudit('delete', dish.id, `Eliminado "${dish.nombre}"`);
          showStatus(`Plato "${dish.nombre}" eliminado.`);
        } catch (err) {
          delBtn.disabled = false;
          delete delBtn.dataset.armed;
          delBtn.textContent = 'Eliminar';
          delBtn.classList.remove('is-armed');
          showStatus(`Error eliminando plato: ${err.message}`, true);
        }
      });
    }

    root.appendChild(card);
  });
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
  const sourceLabel = document.getElementById('menu-admin-source-label');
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

    if (sourceLabel) {
      sourceLabel.textContent = loadedFromRemote
        ? `Supabase menu_items · ${menuItems.length} platos (tiempo real)`
        : liveMode
          ? `Supabase conectado · ${menuItems.length} platos (semilla contenido.json → menu.json)`
          : `Modo local · ${menuItems.length} platos (fuente canónica contenido.json → menu.json)`;
    }

    selectedDishId = menuItems[0] ? menuItems[0].id : null;
    syncToolbarPermissions();
    renderDishList();
    renderPreview();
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

function bindEvents() {
  document.getElementById('admin-search')?.addEventListener('input', renderDishList);

  document.getElementById('admin-confirm-yes')?.addEventListener('click', async () => {
    const action = pendingConfirmAction;
    clearInlineConfirmation();
    if (typeof action === 'function') {
      await action();
    }
  });

  document.getElementById('admin-confirm-cancel')?.addEventListener('click', () => {
    clearInlineConfirmation();
    showStatus('Operación cancelada. No se realizaron cambios.');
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
      renderPreview();
      recordAudit('undo', 'all', `Deshecho: ${label}`);
      showStatus(`Se deshizo "${label}". Datos restaurados en memoria y guardados localmente.`);
    } catch (err) {
      renderDishList();
      renderPreview();
      showStatus(`Restaurado localmente, pero falló la sincronización remota: ${err.message}`, true);
    }
  });

  document.getElementById('admin-publish-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('admin-publish-btn');
    if (!btn || btn.disabled) return;
    if (!Array.isArray(menuItems) || menuItems.length === 0) {
      showStatus('No se puede publicar: la lista de platos está vacía.', true);
      return;
    }
    window.clearTimeout(publishResetTimer);
    saveLocalCache();
    btn.disabled = true;
    btn.textContent = 'Publicando cambios...';
    showStatus('Enviando carta a GitHub para publicar en Netlify...');
    try {
      const res = await fetch('/admin/api/publish', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'menu', items: menuItems }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Error del servidor (HTTP ${res.status})`);
      }
      const successMsg = data.message || 'Publicado. La web pública se actualizará en unos 30 segundos';
      btn.textContent = 'Publicado ✓';
      showStatus(successMsg, false);
      recordAudit('publish', 'all', `Publicado en GitHub (${menuItems.length} platos)`);
      publishResetTimer = window.setTimeout(() => {
        btn.textContent = 'Publicar en la web';
        btn.disabled = false;
      }, 4500);
    } catch (err) {
      btn.textContent = 'Publicar en la web';
      btn.disabled = false;
      showStatus(`No se pudo publicar (${err.message}). Tus cambios locales siguen intactos.`, true);
    }
  });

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
    const pct = parseFloat(document.getElementById('bulk-percent')?.value || '0');
    if (!Number.isFinite(pct) || pct === 0) return;
    const targetCount = menuItems.filter((d) => cat === 'all' || d.categoria === cat).length;
    if (!targetCount) {
      showStatus('No hay platos en la categoría seleccionada.', true);
      return;
    }
    const catLabel = cat === 'all' ? 'toda la carta' : `la categoría "${cat}"`;
    const sign = pct > 0 ? '+' : '';
    requestInlineConfirmation(
      `¿Confirmas aplicar un ajuste de ${sign}${pct}% a ${targetCount} platos (${catLabel})? Podrás deshacerlo justo después.`,
      async () => {
        saveUndoSnapshot(`Ajuste ${sign}${pct}% (${catLabel})`);
        const modified = [];
        menuItems.forEach((d) => {
          if (cat === 'all' || d.categoria === cat) {
            d.precio = Number(Math.max(0.5, Number(d.precio || 0) * (1 + pct / 100)).toFixed(2));
            modified.push(d);
          }
        });
        if (!modified.length) return;
        try {
          await syncBulkToBackend(modified, 'bulk');
          renderDishList();
          renderPreview();
          recordAudit('bulk_price', cat, `${sign}${pct}% (${modified.length} platos)`);
          showStatus(
            `Precios actualizados (${sign}${pct}%) en ${modified.length} platos${
              liveMode ? ' (sincronizado en vivo)' : ''
            }. Puedes pulsar "Deshacer" o "Publicar en la web".`
          );
        } catch (err) {
          showStatus(`Error en actualización masiva: ${err.message}`, true);
        }
      }
    );
  });

  document.getElementById('admin-new-dish-btn')?.addEventListener('click', async () => {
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
      ingredientes: ['producte de mercat', "oli d'oliva"],
      alergenos: [],
      dietas: [],
      zona: 'cocina',
      categoria: 'pica',
      image: './assets/img/plato-estrella.webp',
      personalizable: true,
      agotado: false,
      destacado: false,
      extras: [],
      quitar: [],
    };
    menuItems.unshift(dish);
    selectedDishId = newId;
    renderDishList();
    renderPreview();
    try {
      await syncDishToBackend(dish);
      recordAudit('create', newId, 'Nuevo plato añadido');
      showStatus(`Nuevo plato añadido${liveMode ? ' y sincronizado en vivo' : ''}.`);
    } catch (err) {
      showStatus(`Plato añadido localmente pero falló la sincronización: ${err.message}`, true);
    }
  });

  document.getElementById('admin-export-json-btn')?.addEventListener('click', () => {
    downloadFile('menu.json', JSON.stringify(menuItems, null, 2), 'application/json;charset=utf-8');
    showStatus('menu.json exportado correctamente.');
  });

  document.getElementById('admin-export-csv-btn')?.addEventListener('click', () => {
    const header = ['id', 'nombre', 'precio', 'precio_anterior', 'rebaja_activa', 'categoria', 'agotado'];
    const rows = menuItems.map((d) =>
      [
        d.id,
        `"${String(d.nombre || '').replace(/"/g, '""')}"`,
        d.precio,
        d.precio_anterior ?? '',
        Boolean(d.rebaja_activa),
        d.categoria,
        Boolean(d.agotado),
      ].join(',')
    );
    downloadFile('menu-cantrencadis.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
    showStatus('CSV exportado correctamente.');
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
          `¿Confirmas reemplazar los ${menuItems.length} platos actuales por los ${parsed.length} platos de "${file.name}"? Podrás deshacerlo justo después.`,
          async () => {
            saveUndoSnapshot(`Importar ${file.name}`);
            try {
              menuItems = parsed;
              await syncBulkToBackend(menuItems, 'import');
              selectedDishId = menuItems[0]?.id || null;
              renderDishList();
              renderPreview();
              recordAudit('import', 'all', `JSON importado (${parsed.length} platos)`);
              showStatus(`Importados ${parsed.length} platos desde JSON. Puedes pulsar "Deshacer" o "Publicar en la web".`);
            } catch (importErr) {
              showStatus(`Error aplicando importación JSON: ${importErr.message}`, true);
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

        const nameIdx = idxOf('nombre');
        const priceIdx = idxOf('precio');
        const oldPriceIdx = idxOf('precio_anterior');
        const saleIdx = idxOf('rebaja_activa');
        const catIdx = idxOf('categoria');
        const soldIdx = idxOf('agotado');

        const touched = [];
        for (let i = 1; i < rows.length; i += 1) {
          const cols = rows[i];
          const id = String(cols[idIdx] || '').trim();
          const found = menuItems.find((d) => d.id === id);
          if (!found) continue;

          if (nameIdx !== -1 && cols[nameIdx] !== undefined && String(cols[nameIdx]).trim() !== '') {
            found.nombre = String(cols[nameIdx]).trim();
          }
          if (priceIdx !== -1 && cols[priceIdx] !== undefined && String(cols[priceIdx]).trim() !== '') {
            const p = parseFloat(String(cols[priceIdx]).replace(',', '.'));
            if (Number.isFinite(p) && p >= 0) found.precio = Number(p.toFixed(2));
          }
          if (oldPriceIdx !== -1 && cols[oldPriceIdx] !== undefined) {
            const rawOld = String(cols[oldPriceIdx]).trim();
            if (rawOld === '') {
              found.precio_anterior = null;
            } else {
              const op = parseFloat(rawOld.replace(',', '.'));
              if (Number.isFinite(op) && op >= 0) found.precio_anterior = Number(op.toFixed(2));
            }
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
        }

        if (!touched.length) {
          showStatus('No se encontraron IDs coincidentes en el CSV.', true);
          return;
        }
        await syncBulkToBackend(touched, 'import');
        renderDishList();
        renderPreview();
        recordAudit('import', 'csv', `CSV importado (${touched.length} platos)`);
        showStatus(`Actualizados ${touched.length} platos desde CSV${liveMode ? ' y sincronizados en vivo' : ''}.`);
      }
    } catch (err) {
      showStatus(`Error importando archivo: ${err.message}`, true);
    } finally {
      e.target.value = '';
    }
  });
}

function init() {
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
      localHint:
        'Modo local: los cambios se guardan en este navegador y puedes exportarlos a JSON/CSV. Añade supabase.url y supabase.anonKey en src/config/restaurant.js para sincronizar la carta pública en vivo.',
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
