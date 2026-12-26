/* Can Trencadis — Admin CMS Texts Controller (/admin.js) */

import { RESTAURANT_CONFIG } from './src/config/restaurant.js';
import { isSupabaseConfigured, mountAdminAuthBar } from './src/adminAuth.js';
import { getAdminLang, getAdminLangName, initAdminShell } from './src/adminShell.js';
import { tAdmin } from './src/adminI18n.js';

const PREVIEW_STORAGE_KEY = 'ct_contenido_preview';

let cmsData = null;
let cmsSchema = null;
let baselineJson = '';
let activeI18nLang = getAdminLang();
const i18nCache = {};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showStatus(msg, isError) {
  const el = document.getElementById('admin-status-msg');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('is-error', Boolean(isError));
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
  const warnEl = document.getElementById('admin-holidays-warning');
  const holidays = RESTAURANT_CONFIG?.booking?.festivosCerrados;
  if (!Array.isArray(holidays) || holidays.length === 0) {
    if (warnEl) {
      warnEl.textContent = tAdmin('textos.holidaysWarn');
      warnEl.hidden = false;
    }
  } else if (warnEl) {
    warnEl.hidden = true;
  }
}

function getVal(id, fallback) {
  const el = document.getElementById(id);
  return el && typeof el.value === 'string' ? el.value : fallback || '';
}

function setVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}

function updateDirtyState() {
  if (!cmsData || !baselineJson) return;
  const current = JSON.stringify(collectFormIntoData(true));
  const isDirty = current !== baselineJson;
  const bar = document.getElementById('admin-pending-bar');
  const countEl = document.getElementById('admin-pending-count');
  if (countEl) {
    countEl.textContent = tAdmin('common.unsavedChanges');
  }
  if (bar) bar.hidden = !isDirty;
}

function validateAgainstSchema(data, schema) {
  const errors = [];
  if (!data || typeof data !== 'object') {
    errors.push('El documento raíz debe ser un objeto JSON.');
    return errors;
  }

  const requiredTop = (schema && Array.isArray(schema.required) && schema.required) || [
    'restaurante',
    'horarios',
    'menuDia',
    'carta',
    'historia',
    'cocina',
    'resenas',
    'seo',
  ];

  requiredTop.forEach((key) => {
    if (!(key in data)) errors.push(`Falta el bloque obligatorio "${key}".`);
  });

  if (data.restaurante) {
    if (!data.restaurante.nombre || data.restaurante.nombre.length < 2) {
      errors.push('restaurante.nombre es obligatorio.');
    }
    if (!/^[0-9]{9,15}$/.test(String(data.restaurante.whatsapp || ''))) {
      errors.push('restaurante.whatsapp debe contener entre 9 y 15 dígitos sin signos.');
    }
    if (!/@/.test(String(data.restaurante.email || ''))) {
      errors.push('restaurante.email debe ser válido.');
    }
  }

  if (!Array.isArray(data.horarios) || data.horarios.length !== 7) {
    errors.push('horarios debe contener los 7 días de la semana.');
  }

  if (!data.menuDia || !(Number(data.menuDia.precio) > 0)) {
    errors.push('menuDia.precio debe ser mayor que 0.');
  }

  if (!Array.isArray(data.carta) || data.carta.length === 0) {
    errors.push('carta debe contener al menos una categoría.');
  } else {
    data.carta.forEach((cat, idx) => {
      if (!cat.categoria) errors.push(`Categoría #${idx + 1} sin nombre.`);
      if (!Array.isArray(cat.platos)) return;
      cat.platos.forEach((plato, pIdx) => {
        if (!plato.nombre || Number(plato.precio) < 0 || Number.isNaN(Number(plato.precio))) {
          errors.push(`Plato inválido en ${cat.categoria || idx + 1} (#${pIdx + 1}).`);
        }
      });
    });
  }

  return errors;
}

function renderHorariosForm(horarios) {
  const root = document.getElementById('cms-horarios-list');
  if (!root) return;
  root.innerHTML = '';

  (horarios || []).forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'admin-horario-row';

    const dayLabel = document.createElement('strong');
    dayLabel.textContent = item.dia;
    dayLabel.className = 'admin-day-name';

    const closedSwitch = document.createElement('label');
    closedSwitch.className = 'admin-switch admin-switch--danger';
    const closedChk = document.createElement('input');
    closedChk.type = 'checkbox';
    closedChk.className = 'admin-switch-input';
    closedChk.checked = Boolean(item.cerrado);
    closedChk.dataset.horarioClosed = String(idx);
    closedChk.setAttribute('aria-label', `${item.dia} cerrado`);
    const track = document.createElement('span');
    track.className = 'admin-switch-track';
    track.setAttribute('aria-hidden', 'true');
    const switchText = document.createElement('span');
    switchText.dataset.adminI18n = 'textos.closed';
    switchText.textContent = tAdmin('textos.closed');
    closedSwitch.append(closedChk, track, switchText);

    const lunchSlot = document.createElement('div');
    lunchSlot.className = 'admin-horario-slot';
    const lunchLbl = document.createElement('label');
    lunchLbl.className = 'admin-horario-slot-label';
    lunchLbl.htmlFor = `cms-lunch-${idx}`;
    lunchLbl.dataset.adminI18n = 'textos.lunch';
    lunchLbl.textContent = tAdmin('textos.lunch');
    const lunchInput = document.createElement('input');
    lunchInput.id = `cms-lunch-${idx}`;
    lunchInput.type = 'text';
    lunchInput.className = 'field-input';
    lunchInput.placeholder = '13:00-16:00';
    lunchInput.value = Array.isArray(item.comidas) && item.comidas.length === 2 ? item.comidas.join('-') : '';
    lunchInput.dataset.horarioLunch = String(idx);
    lunchInput.disabled = Boolean(item.cerrado);
    lunchSlot.append(lunchLbl, lunchInput);

    const dinnerSlot = document.createElement('div');
    dinnerSlot.className = 'admin-horario-slot';
    const dinnerLbl = document.createElement('label');
    dinnerLbl.className = 'admin-horario-slot-label';
    dinnerLbl.htmlFor = `cms-dinner-${idx}`;
    dinnerLbl.dataset.adminI18n = 'textos.dinner';
    dinnerLbl.textContent = tAdmin('textos.dinner');
    const dinnerInput = document.createElement('input');
    dinnerInput.id = `cms-dinner-${idx}`;
    dinnerInput.type = 'text';
    dinnerInput.className = 'field-input';
    dinnerInput.placeholder = '20:00-23:30';
    dinnerInput.value = Array.isArray(item.cenas) && item.cenas.length === 2 ? item.cenas.join('-') : '';
    dinnerInput.dataset.horarioDinner = String(idx);
    dinnerInput.disabled = Boolean(item.cerrado);
    dinnerSlot.append(dinnerLbl, dinnerInput);

    closedChk.addEventListener('change', () => {
      const closed = Boolean(closedChk.checked);
      lunchInput.disabled = closed;
      dinnerInput.disabled = closed;
      updateDirtyState();
    });
    lunchInput.addEventListener('input', updateDirtyState);
    dinnerInput.addEventListener('input', updateDirtyState);

    row.append(dayLabel, closedSwitch, lunchSlot, dinnerSlot);
    root.appendChild(row);
  });
}

function renderResenasForm(resenas) {
  const root = document.getElementById('cms-resenas-list');
  if (!root) return;
  root.innerHTML = '';

  (resenas || []).forEach((rev, idx) => {
    const row = document.createElement('div');
    row.className = 'admin-review-row';

    const authorWrap = document.createElement('div');
    const authorLbl = document.createElement('label');
    authorLbl.className = 'field-label';
    authorLbl.htmlFor = `cms-rev-author-${idx}`;
    authorLbl.textContent = tAdmin('textos.authorN', { n: idx + 1 });
    authorLbl.dataset.revAuthorIdx = String(idx + 1);
    const authorIn = document.createElement('input');
    authorIn.id = `cms-rev-author-${idx}`;
    authorIn.type = 'text';
    authorIn.className = 'field-input';
    authorIn.value = rev.autor || '';
    authorIn.addEventListener('input', () => {
      rev.autor = authorIn.value;
      updateDirtyState();
    });
    authorWrap.append(authorLbl, authorIn);

    const quoteWrap = document.createElement('div');
    const quoteLbl = document.createElement('label');
    quoteLbl.className = 'field-label';
    quoteLbl.htmlFor = `cms-rev-quote-${idx}`;
    quoteLbl.dataset.adminI18n = 'textos.quote';
    quoteLbl.textContent = tAdmin('textos.quote');
    const quoteIn = document.createElement('textarea');
    quoteIn.id = `cms-rev-quote-${idx}`;
    quoteIn.rows = 2;
    quoteIn.className = 'field-textarea';
    quoteIn.value = rev.cita || '';
    quoteIn.addEventListener('input', () => {
      rev.cita = quoteIn.value;
      updateDirtyState();
    });
    quoteWrap.append(quoteLbl, quoteIn);

    row.append(authorWrap, quoteWrap);
    root.appendChild(row);
  });
}

function flattenI18n(obj, prefix = '', out = []) {
  if (!obj || typeof obj !== 'object') return out;
  Object.keys(obj).forEach((key) => {
    const val = obj[key];
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof val === 'string') {
      out.push({ key: path, value: val });
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      flattenI18n(val, path, out);
    }
  });
  return out;
}

async function ensureI18nLoaded(lang) {
  if (i18nCache[lang]) return i18nCache[lang];
  try {
    const res = await fetch(`./assets/data/i18n/${lang}.json`, { cache: 'default' });
    if (!res.ok) return [];
    const data = await res.json();
    const list = flattenI18n(data);
    i18nCache[lang] = list;
    return list;
  } catch (_) {
    return [];
  }
}

async function renderI18nReference() {
  const host = document.getElementById('cms-i18n-ref-list');
  const countEl = document.getElementById('cms-i18n-count');
  const searchEl = document.getElementById('cms-search-input');
  if (!host) return;

  const list = await ensureI18nLoaded(activeI18nLang);
  const q = String((searchEl && searchEl.value) || '').trim().toLowerCase();
  const matches = q
    ? list.filter((item) => item.key.toLowerCase().includes(q) || item.value.toLowerCase().includes(q))
    : list;

  if (countEl) {
    const langLabel = getAdminLangName(activeI18nLang);
    countEl.textContent = q
      ? `${matches.length} de ${list.length} (${langLabel})`
      : `${list.length} claves (${langLabel})`;
  }

  const slice = matches.slice(0, 60);
  if (!slice.length) {
    host.innerHTML = '<p class="admin-note">Sin claves que coincidan con la búsqueda actual.</p>';
    return;
  }

  host.innerHTML = slice
    .map(
      (item) => `<div class="admin-i18n-ref-row">
        <div class="admin-i18n-ref-key">${escapeHtml(item.key)}</div>
        <div class="admin-i18n-ref-val">${escapeHtml(item.value)}</div>
      </div>`
    )
    .join('');

  if (matches.length > slice.length) {
    const more = document.createElement('p');
    more.className = 'admin-note admin-mt-sm';
    more.textContent = `Mostrando ${slice.length} de ${matches.length} claves. Escribe en el buscador superior para afinar.`;
    host.appendChild(more);
  }
}

function filterSectionsBySearch() {
  const q = String(document.getElementById('cms-search-input')?.value || '').trim().toLowerCase();
  document.querySelectorAll('[data-cms-section]').forEach((details) => {
    if (!q) {
      details.hidden = false;
      return;
    }
    const kw = (details.getAttribute('data-cms-section') || '').toLowerCase();
    const text = (details.textContent || '').toLowerCase();
    const hit = kw.includes(q) || text.includes(q);
    details.hidden = !hit;
    if (hit) details.open = true;
  });
  renderI18nReference();
}

function populateFormFromData() {
  if (!cmsData) return;
  setVal('cms-nombre', (cmsData.restaurante && cmsData.restaurante.nombre) || '');
  setVal('cms-telefono', (cmsData.restaurante && cmsData.restaurante.telefono) || '');
  setVal('cms-whatsapp', (cmsData.restaurante && cmsData.restaurante.whatsapp) || '');
  setVal('cms-email', (cmsData.restaurante && cmsData.restaurante.email) || '');
  setVal('cms-direccion', (cmsData.restaurante && cmsData.restaurante.direccion) || '');
  setVal('cms-ciudad', (cmsData.restaurante && cmsData.restaurante.ciudad) || '');

  setVal('cms-menu-precio', String((cmsData.menuDia && cmsData.menuDia.precio) ?? 14.95));
  setVal(
    'cms-menu-festivos',
    String((cmsData.menuDia && (cmsData.menuDia.precioGrupo ?? cmsData.menuDia.precioFestivos)) ?? 37.5)
  );
  setVal('cms-menu-dias', (cmsData.menuDia && cmsData.menuDia.dias) || '');
  setVal('cms-seo-title', (cmsData.seo && cmsData.seo.title) || '');
  setVal('cms-seo-desc', (cmsData.seo && cmsData.seo.description) || '');

  setVal('cms-hist-titulo', (cmsData.historia && cmsData.historia.titulo) || '');
  setVal('cms-hist-parrafos', ((cmsData.historia && cmsData.historia.parrafos) || []).join('\n'));
  setVal('cms-hist-quote', (cmsData.historia && cmsData.historia.pullquote) || '');

  renderHorariosForm(cmsData.horarios);
  renderResenasForm(cmsData.resenas);
}

function collectFormIntoData(cloneOnly = false) {
  if (!cmsData) return null;
  const target = cloneOnly ? JSON.parse(JSON.stringify(cmsData)) : cmsData;

  target.restaurante.nombre = getVal('cms-nombre').trim();
  target.restaurante.telefono = getVal('cms-telefono').trim();
  target.restaurante.whatsapp = getVal('cms-whatsapp').replace(/\D/g, '');
  target.restaurante.email = getVal('cms-email').trim();
  target.restaurante.direccion = getVal('cms-direccion').trim();
  target.restaurante.ciudad = getVal('cms-ciudad').trim();

  target.menuDia.precio = parseFloat(String(getVal('cms-menu-precio')).replace(',', '.')) || 14.95;
  target.menuDia.precioGrupo = parseFloat(String(getVal('cms-menu-festivos')).replace(',', '.')) || 37.5;
  if ('precioFestivos' in target.menuDia) delete target.menuDia.precioFestivos;
  target.menuDia.dias = getVal('cms-menu-dias').trim();
  target.seo.title = getVal('cms-seo-title').trim();
  target.seo.description = getVal('cms-seo-desc').trim();

  target.historia.titulo = getVal('cms-hist-titulo').trim();
  target.historia.parrafos = getVal('cms-hist-parrafos')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  target.historia.pullquote = getVal('cms-hist-quote').trim();

  (target.horarios || []).forEach((item, idx) => {
    const closedEl = document.querySelector(`[data-horario-closed="${idx}"]`);
    const lunchEl = document.querySelector(`[data-horario-lunch="${idx}"]`);
    const dinnerEl = document.querySelector(`[data-horario-dinner="${idx}"]`);
    item.cerrado = Boolean(closedEl && closedEl.checked);
    const parseRange = (val) => {
      const m = String(val || '').match(/(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
      return m ? [m[1], m[2]] : [];
    };
    item.comidas = item.cerrado ? [] : parseRange(lunchEl && lunchEl.value);
    item.cenas = item.cerrado ? [] : parseRange(dinnerEl && dinnerEl.value);
  });

  return target;
}

function downloadJsonFile(filename, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function loadCmsResources() {
  try {
    const [contentRes, schemaRes] = await Promise.all([
      fetch('./assets/data/contenido.json', { cache: 'no-cache' }),
      fetch('./assets/data/contenido.schema.json', { cache: 'no-cache' }),
    ]);
    if (!contentRes.ok) throw new Error('No se pudo cargar contenido.json');
    cmsData = await contentRes.json();
    if (schemaRes.ok) cmsSchema = await schemaRes.json();
    populateFormFromData();
    baselineJson = JSON.stringify(collectFormIntoData(true));
    updateDirtyState();
    renderI18nReference();
  } catch (err) {
    showStatus(`Error cargando CMS: ${err.message}`, true);
  }
}

async function publishContenido() {
  const btn = document.getElementById('admin-publish-btn');
  const barBtn = document.getElementById('admin-pending-publish');
  if ((btn && btn.disabled) || (barBtn && barBtn.disabled)) return;
  const updated = collectFormIntoData();
  const errors = validateAgainstSchema(updated, cmsSchema);
  if (errors.length) {
    const msg = `No se puede publicar: ${errors.join(' ')}`;
    showStatus(msg, true);
    toast(msg, true);
    return;
  }
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Publicando…';
  }
  if (barBtn) {
    barBtn.disabled = true;
    barBtn.textContent = 'Publicando…';
  }
  showStatus('Enviando cambios a GitHub para publicar en Cloudflare Pages…', false);
  try {
    const res = await fetch('./admin/api/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'contenido', data: updated }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Error del servidor (HTTP ${res.status})`);
    }
    baselineJson = JSON.stringify(collectFormIntoData(true));
    updateDirtyState();
    const okMsg = data.message || 'Publicado. La web pública se actualizará en unos 30 segundos.';
    showStatus(okMsg, false);
    toast(okMsg, false);
    if (btn) btn.textContent = 'Publicado';
    if (barBtn) barBtn.textContent = 'Publicar en la web';
    window.setTimeout(() => {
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
      barBtn.textContent = tAdmin('common.publish');
      barBtn.disabled = false;
    }
    try {
      localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(updated));
    } catch (_) {}
    const errMsg = tAdmin('textos.publishFallback', { err: err.message });
    showStatus(errMsg, true);
    toast(errMsg, true);
  }
}

function init() {
  initAdminShell({ activePage: 'textos' });
  checkHolidaysWarning();

  const authRoot = document.getElementById('admin-auth-root');
  const workspace = document.getElementById('admin-workspace');
  let cmsLoaded = false;

  const applyAccess = (session, role) => {
    const configured = isSupabaseConfigured();
    const canAccess = !configured || Boolean(session && (role === 'owner' || role === 'marketing'));
    const accessMsg = document.getElementById('admin-access-msg');
    if (workspace) workspace.hidden = !canAccess;
    if (accessMsg) {
      if (configured && session && !canAccess) {
        accessMsg.textContent = tAdmin('textos.roleDenied');
        accessMsg.hidden = false;
      } else {
        accessMsg.hidden = true;
      }
    }
    if (canAccess && !cmsLoaded) {
      cmsLoaded = true;
      loadCmsResources();
    }
  };

  if (authRoot) {
    mountAdminAuthBar({
      container: authRoot,
      onAuthChange: applyAccess,
      localHintKey: 'textos.localHint',
    });
  } else {
    loadCmsResources();
  }

  document.getElementById('cms-search-input')?.addEventListener('input', filterSectionsBySearch);

  const syncCmsLangTabs = (lang) => {
    activeI18nLang = lang || 'ca';
    document.querySelectorAll('[data-cms-lang]').forEach((t) => {
      const active = t.getAttribute('data-cms-lang') === activeI18nLang;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderI18nReference();
  };

  syncCmsLangTabs(activeI18nLang);

  document.querySelectorAll('[data-cms-lang]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const next = tab.getAttribute('data-cms-lang') || 'ca';
      syncCmsLangTabs(next);
      toast(tAdmin('shell.refLangSwitched', { lang: getAdminLangName(next) }));
    });
  });

  window.addEventListener('ct:admin-lang-change', () => {
    checkHolidaysWarning();
    document.querySelectorAll('[data-rev-author-idx]').forEach((el) => {
      el.textContent = tAdmin('textos.authorN', { n: el.dataset.revAuthorIdx });
    });
    const countEl = document.getElementById('cms-i18n-count');
    if (countEl && i18nCache[activeI18nLang]) {
      renderI18nReference();
    }
    const accessMsg = document.getElementById('admin-access-msg');
    if (accessMsg && !accessMsg.hidden) {
      accessMsg.textContent = tAdmin('textos.roleDenied');
    }
  });

  [
    'cms-nombre',
    'cms-telefono',
    'cms-whatsapp',
    'cms-email',
    'cms-direccion',
    'cms-ciudad',
    'cms-menu-precio',
    'cms-menu-festivos',
    'cms-menu-dias',
    'cms-seo-title',
    'cms-seo-desc',
    'cms-hist-titulo',
    'cms-hist-parrafos',
    'cms-hist-quote',
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updateDirtyState);
  });

  document.getElementById('admin-publish-btn')?.addEventListener('click', publishContenido);
  document.getElementById('admin-pending-publish')?.addEventListener('click', publishContenido);
  document.getElementById('admin-pending-discard')?.addEventListener('click', () => {
    if (!baselineJson) return;
    cmsData = JSON.parse(baselineJson);
    populateFormFromData();
    updateDirtyState();
    toast(tAdmin('textos.discarded'));
  });

  document.getElementById('admin-preview-btn')?.addEventListener('click', () => {
    const updated = collectFormIntoData();
    if (!updated) {
      const msg = tAdmin('textos.cmsLoading');
      showStatus(msg, true);
      toast(msg, true);
      return;
    }
    const errors = validateAgainstSchema(updated, cmsSchema);
    if (errors.length) {
      const msg = tAdmin('textos.validationError', { errs: errors.join(' ') });
      showStatus(msg, true);
      toast(msg, true);
      return;
    }
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(updated));
    showStatus(tAdmin('textos.previewOpening'), false);
    toast(tAdmin('textos.previewSaved'));
    window.location.href = './index.html?preview=1';
  });

  document.getElementById('admin-download-btn')?.addEventListener('click', () => {
    const updated = collectFormIntoData();
    const errors = validateAgainstSchema(updated, cmsSchema);
    if (errors.length) {
      const msg = tAdmin('textos.exportError', { errs: errors.join(' ') });
      showStatus(msg, true);
      toast(msg, true);
      return;
    }
    downloadJsonFile('contenido.json', updated);
    toast(tAdmin('textos.jsonDownloaded'));
  });

  document.getElementById('admin-backup-btn')?.addEventListener('click', async () => {
    const updated = collectFormIntoData();
    if (!updated) {
      toast(tAdmin('textos.cmsNotLoaded'), true);
      return;
    }
    let imgJson = {};
    try {
      const r = await fetch('./assets/data/imagenes.json', { cache: 'no-cache' });
      if (r.ok) imgJson = await r.json();
    } catch (_) {}
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `can-trencadis-backup-${stamp}.json`;
    downloadJsonFile(filename, {
      exportedAt: new Date().toISOString(),
      contenido: updated,
      imagenes: imgJson,
    });
    toast(tAdmin('textos.backupDownloaded', { file: filename }));
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
