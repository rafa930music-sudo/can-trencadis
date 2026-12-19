

import { RESTAURANT_CONFIG } from './src/config/restaurant.js';
import { isSupabaseConfigured, mountAdminAuthBar } from './src/adminAuth.js';

const PREVIEW_STORAGE_KEY = 'ct_contenido_preview';

let cmsData = null;
let cmsSchema = null;

function checkHolidaysWarning() {
  const warnEl = document.getElementById('admin-holidays-warning');
  const holidays = RESTAURANT_CONFIG?.booking?.festivosCerrados;
  if (!Array.isArray(holidays) || holidays.length === 0) {
    const msg =
      'Aviso: festivosCerrados está vacío en src/config/restaurant.js y public/data/restaurant.json. Añade las fechas ISO (YYYY-MM-DD) de cierre anual.';
    console.warn(`[Can Trencadis Admin] ${msg}`);
    if (warnEl) {
      warnEl.textContent = msg;
      warnEl.hidden = false;
    }
  } else if (warnEl) {
    warnEl.hidden = true;
  }
}

  function showStatus(msg, isError) {
    const el = document.getElementById('admin-status-msg');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', Boolean(isError));
    el.hidden = false;
  }

  function getVal(id, fallback) {
    const el = document.getElementById(id);
    return el && typeof el.value === 'string' ? el.value : fallback || '';
  }

  function setVal(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
  }

  function validateAgainstSchema(data, schema) {
    const errors = [];
    if (!data || typeof data !== 'object') {
      errors.push('El documento raíz debe ser un objeto JSON.');
      return errors;
    }

    const requiredTop =
      (schema && Array.isArray(schema.required) && schema.required) || [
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

      const closedLabel = document.createElement('label');
      closedLabel.className = 'admin-inline-check';
      const closedChk = document.createElement('input');
      closedChk.type = 'checkbox';
      closedChk.checked = Boolean(item.cerrado);
      closedChk.dataset.horarioClosed = String(idx);
      closedLabel.append(closedChk, document.createTextNode(' Cerrado'));

      const lunchInput = document.createElement('input');
      lunchInput.type = 'text';
      lunchInput.className = 'field-input';
      lunchInput.placeholder = '13:00-16:00';
      lunchInput.value = Array.isArray(item.comidas) && item.comidas.length === 2 ? item.comidas.join('-') : '';
      lunchInput.dataset.horarioLunch = String(idx);

      const dinnerInput = document.createElement('input');
      dinnerInput.type = 'text';
      dinnerInput.className = 'field-input';
      dinnerInput.placeholder = '20:00-23:30';
      dinnerInput.value = Array.isArray(item.cenas) && item.cenas.length === 2 ? item.cenas.join('-') : '';
      dinnerInput.dataset.horarioDinner = String(idx);

      row.append(dayLabel, closedLabel, lunchInput, dinnerInput);
      root.appendChild(row);
    });
  }

  function renderResenasForm(resenas) {
    const root = document.getElementById('cms-resenas-list');
    if (!root) return;
    root.innerHTML = '';

    (resenas || []).forEach((rev) => {
      const row = document.createElement('div');
      row.className = 'admin-review-row';

      const authorIn = document.createElement('input');
      authorIn.type = 'text';
      authorIn.className = 'field-input';
      authorIn.value = rev.autor || '';
      authorIn.addEventListener('input', () => {
        rev.autor = authorIn.value;
      });

      const quoteIn = document.createElement('textarea');
      quoteIn.rows = 2;
      quoteIn.className = 'field-textarea';
      quoteIn.value = rev.cita || '';
      quoteIn.addEventListener('input', () => {
        rev.cita = quoteIn.value;
      });

      row.append(authorIn, quoteIn);
      root.appendChild(row);
    });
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
    setVal('cms-menu-festivos', String((cmsData.menuDia && (cmsData.menuDia.precioGrupo ?? cmsData.menuDia.precioFestivos)) ?? 37.5));
    setVal('cms-menu-dias', (cmsData.menuDia && cmsData.menuDia.dias) || '');
    setVal('cms-seo-title', (cmsData.seo && cmsData.seo.title) || '');
    setVal('cms-seo-desc', (cmsData.seo && cmsData.seo.description) || '');

    setVal('cms-hist-titulo', (cmsData.historia && cmsData.historia.titulo) || '');
    setVal('cms-hist-parrafos', ((cmsData.historia && cmsData.historia.parrafos) || []).join('\n'));
    setVal('cms-hist-quote', (cmsData.historia && cmsData.historia.pullquote) || '');

    renderHorariosForm(cmsData.horarios);
    renderResenasForm(cmsData.resenas);
  }

  function collectFormIntoData() {
    if (!cmsData) return null;
    cmsData.restaurante.nombre = getVal('cms-nombre').trim();
    cmsData.restaurante.telefono = getVal('cms-telefono').trim();
    cmsData.restaurante.whatsapp = getVal('cms-whatsapp').replace(/\D/g, '');
    cmsData.restaurante.email = getVal('cms-email').trim();
    cmsData.restaurante.direccion = getVal('cms-direccion').trim();
    cmsData.restaurante.ciudad = getVal('cms-ciudad').trim();

    cmsData.menuDia.precio = parseFloat(getVal('cms-menu-precio')) || 14.95;
    cmsData.menuDia.precioGrupo = parseFloat(getVal('cms-menu-festivos')) || 37.5;
    if ('precioFestivos' in cmsData.menuDia) delete cmsData.menuDia.precioFestivos;
    cmsData.menuDia.dias = getVal('cms-menu-dias').trim();
    cmsData.seo.title = getVal('cms-seo-title').trim();
    cmsData.seo.description = getVal('cms-seo-desc').trim();

    cmsData.historia.titulo = getVal('cms-hist-titulo').trim();
    cmsData.historia.parrafos = getVal('cms-hist-parrafos')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    cmsData.historia.pullquote = getVal('cms-hist-quote').trim();

    (cmsData.horarios || []).forEach((item, idx) => {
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

    return cmsData;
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
    } catch (err) {
      showStatus(`Error cargando CMS: ${err.message}`, true);
    }
  }

  function init() {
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
          accessMsg.textContent = 'Tu rol no tiene permiso para editar los contenidos editoriales (requiere Propietario o Marketing).';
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
        localHint:
          'Modo estático local: puedes editar y descargar contenido.json validado. Configura supabase.url y supabase.anonKey en src/config/restaurant.js para activar acceso con roles.',
      });
    } else {
      loadCmsResources();
    }

    const publishBtn = document.getElementById('admin-publish-btn');
    if (publishBtn) {
      let publishResetTimer = 0;
      publishBtn.addEventListener('click', async () => {
        if (publishBtn.disabled) return;
        const updated = collectFormIntoData();
        const errors = validateAgainstSchema(updated, cmsSchema);
        if (errors.length) {
          showStatus(`No se puede publicar: ${errors.join(' ')}`, true);
          return;
        }
        window.clearTimeout(publishResetTimer);
        publishBtn.disabled = true;
        publishBtn.textContent = 'Publicando cambios...';
        showStatus('Enviando cambios a GitHub para publicar en Netlify...', false);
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
          publishBtn.textContent = 'Publicado ✓';
          showStatus(data.message || 'Publicado. La web pública se actualizará en unos 30 segundos', false);
          publishResetTimer = window.setTimeout(() => {
            publishBtn.textContent = 'Publicar en la web';
            publishBtn.disabled = false;
          }, 4500);
        } catch (err) {
          publishBtn.textContent = 'Publicar en la web';
          publishBtn.disabled = false;
          showStatus(`No se pudo publicar (${err.message}). Tus cambios locales siguen intactos.`, true);
        }
      });
    }

    const previewBtn = document.getElementById('admin-preview-btn');
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        const updated = collectFormIntoData();
        const errors = validateAgainstSchema(updated, cmsSchema);
        if (errors.length) {
          showStatus(`Errores de validación: ${errors.join(' ')}`, true);
          return;
        }
        localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(updated));
        showStatus('Vista previa local guardada. Abriendo ./index.html?preview=1…', false);
        window.location.href = './index.html?preview=1';
      });
    }

    const downloadBtn = document.getElementById('admin-download-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const updated = collectFormIntoData();
        const errors = validateAgainstSchema(updated, cmsSchema);
        if (errors.length) {
          showStatus(`No se puede exportar: ${errors.join(' ')}`, true);
          return;
        }
        downloadJsonFile('contenido.json', updated);
        showStatus('contenido.json validado y descargado correctamente.', false);
      });
    }

    const backupBtn = document.getElementById('admin-backup-btn');
    if (backupBtn) {
      backupBtn.addEventListener('click', async () => {
        const updated = collectFormIntoData();
        if (!updated) {
          showStatus('Contenido CMS aún no cargado.', true);
          return;
        }
        let imgJson = {};
        try {
          const r = await fetch('./assets/data/imagenes.json', { cache: 'no-cache' });
          if (r.ok) imgJson = await r.json();
        } catch (_) {}
        const stamp = new Date().toISOString().slice(0, 10);
        downloadJsonFile(`can-trencadis-backup-${stamp}.json`, {
          exportedAt: new Date().toISOString(),
          contenido: updated,
          imagenes: imgJson,
        });
        showStatus(`Backup can-trencadis-backup-${stamp}.json descargado.`, false);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
