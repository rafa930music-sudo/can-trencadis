/* Can Trencadis — Live Reservations, Holidays & Capacity Panel (/admin/reservas/reservas-admin.js) */

import { getMadridDateIso } from '../../src/config/restaurant.js';
import {
  getAuthHeaders,
  getSupabaseConfig,
  isSupabaseConfigured,
  mountAdminAuthBar,
} from '../../src/adminAuth.js';
import { initAdminShell } from '../../src/adminShell.js';
import { tAdmin } from '../../src/adminI18n.js';

let activeRole = '';
let reservationsCache = [];
let holidaysCache = [];
let capacityCache = [];

const STATUS_LABELS = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  sentada: 'Sentada',
  completada: 'Completada',
  no_show: 'No-Show',
  cancelada: 'Cancelada',
};

const STATUS_TONE = {
  pendiente: 'admin-state-text--warn',
  confirmada: 'admin-state-text--ok',
  sentada: 'admin-state-text--gold',
  completada: 'admin-state-text--ok',
  no_show: 'admin-state-text--danger',
  cancelada: 'admin-state-text--danger',
};

const QUICK_ACTIONS = [
  { estado: 'confirmada', label: 'Confirmar' },
  { estado: 'sentada', label: 'Sentar' },
  { estado: 'completada', label: 'Completar' },
  { estado: 'no_show', label: 'No-Show' },
  { estado: 'cancelada', label: 'Cancelar' },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showStatus(msg, isError = false) {
  const el = document.getElementById('res-admin-status');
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

function normalizePhoneDigits(raw) {
  return String(raw || '').replace(/[^\d+]/g, '');
}

function buildWhatsAppHref(rawPhone, ref) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  const intl = digits.length === 9 ? `34${digits}` : digits;
  const text = encodeURIComponent(`Hola, te escribimos de Can Trencadís por tu reserva ${ref || ''}.`);
  return `https://wa.me/${intl}?text=${text}`;
}

function getFilterValues() {
  return {
    fecha: document.getElementById('res-filter-fecha')?.value || getMadridDateIso(),
    turno: document.getElementById('res-filter-turno')?.value || 'all',
    zona: document.getElementById('res-filter-zona')?.value || 'all',
    estado: document.getElementById('res-filter-estado')?.value || 'all',
  };
}

function renderKpis(rows) {
  const activeRows = rows.filter((r) => ['pendiente', 'confirmada', 'sentada'].includes(r.estado));
  const pax = activeRows.reduce((sum, r) => sum + (Number(r.personas) || 0), 0);
  const pending = rows.filter((r) => r.estado === 'pendiente').length;
  const confirmed = rows.filter((r) => r.estado === 'confirmada' || r.estado === 'sentada').length;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  setText('res-kpi-total', rows.length);
  setText('res-kpi-pending', pending);
  setText('res-kpi-confirmed', confirmed);
  setText('res-kpi-pax', pax);
}

function bindStateButtons(container) {
  container.querySelectorAll('[data-next-estado]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextEstado = btn.getAttribute('data-next-estado');
      const id = btn.getAttribute('data-res-id');
      const ref = btn.getAttribute('data-res-ref') || '';
      if (!id || !nextEstado) return;
      btn.disabled = true;
      await updateReservaEstado(id, nextEstado, ref);
    });
  });
}

function renderReservations() {
  const root = document.getElementById('res-list-root');
  if (!root) return;
  renderKpis(reservationsCache);

  if (!reservationsCache.length) {
    root.innerHTML = `<p class="admin-note">${tAdmin('res.emptyFiltered')}</p>`;
    return;
  }

  root.innerHTML = '';

  /* Mobile / Tablet Stacked Cards (< 960px) */
  const cardsWrap = document.createElement('div');
  cardsWrap.className = 'admin-reservas-cards';

  reservationsCache.forEach((r) => {
    const card = document.createElement('article');
    card.className = `admin-reserva-card admin-reserva-card--${r.estado}`;
    const telClean = normalizePhoneDigits(r.telefono);
    const phoneHref = telClean ? `tel:${telClean}` : '';
    const waHref = buildWhatsAppHref(r.telefono, r.referencia);
    const extras = [];
    if (r.arroz_apartado) extras.push('<span class="admin-state-text admin-state-text--gold">Arroz apartado</span>');
    if (r.modo === 'encargo') extras.push('<span class="admin-state-text admin-state-text--gold">Encargo</span>');

    card.innerHTML = `
      <div class="admin-reserva-head">
        <div class="admin-reserva-meta">
          <strong class="admin-reserva-time">${escapeHtml(r.hora)}</strong>
          <span class="admin-reserva-pax">${Number(r.personas) || 1} pax</span>
          <span class="admin-reserva-zone">${escapeHtml(r.zona)} · ${escapeHtml(r.turno)}</span>
        </div>
        <span class="admin-state-text ${STATUS_TONE[r.estado] || ''}">${escapeHtml(
          STATUS_LABELS[r.estado] || r.estado
        )}</span>
      </div>
      <div class="admin-reserva-body">
        <p class="admin-reserva-guest">
          <strong>${escapeHtml(r.nombre || 'Cliente')}</strong>
          <span class="admin-reserva-ref"> · ${escapeHtml(r.referencia)}</span>
        </p>
        ${extras.length ? `<p class="admin-meta-line">${extras.join(' · ')}</p>` : ''}
        ${r.notas ? `<p class="admin-reserva-notes">${escapeHtml(r.notas)}</p>` : ''}
        ${
          phoneHref || waHref
            ? `<div class="admin-contact-links">
                ${phoneHref ? `<a href="${escapeHtml(phoneHref)}" class="admin-contact-link">Llamar ${escapeHtml(r.telefono)}</a>` : ''}
                ${waHref ? `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="admin-contact-link">WhatsApp</a>` : ''}
              </div>`
            : ''
        }
      </div>
      <div class="admin-tap-actions" role="group" aria-label="Cambiar estado de ${escapeHtml(r.referencia)}">
        ${QUICK_ACTIONS.map(
          (act) => `
          <button
            type="button"
            class="admin-tap-btn admin-tap-btn--${act.estado}${r.estado === act.estado ? ' is-current' : ''}"
            data-res-id="${escapeHtml(r.id)}"
            data-res-ref="${escapeHtml(r.referencia)}"
            data-next-estado="${act.estado}"
            ${r.estado === act.estado ? 'disabled' : ''}
          >${escapeHtml(act.label)}</button>`
        ).join('')}
      </div>
    `;
    bindStateButtons(card);
    cardsWrap.appendChild(card);
  });

  /* Desktop Table View (>= 960px) */
  const tableWrap = document.createElement('div');
  tableWrap.className = 'admin-reservas-table-wrap';
  const table = document.createElement('table');
  table.className = 'admin-reservas-table';
  table.innerHTML = `
    <thead>
      <tr>
        <th>Hora</th>
        <th>Comensales</th>
        <th>Cliente</th>
        <th>Zona</th>
        <th>Estado</th>
        <th>Acciones</th>
      </tr>
    </thead>
    <tbody>
      ${reservationsCache
        .map((r) => {
          const telClean = normalizePhoneDigits(r.telefono);
          const phoneHref = telClean ? `tel:${telClean}` : '';
          const waHref = buildWhatsAppHref(r.telefono, r.referencia);
          return `<tr>
            <td><strong class="admin-reserva-time">${escapeHtml(r.hora)}</strong><br /><code class="admin-reserva-ref">${escapeHtml(r.referencia)}</code></td>
            <td><span class="admin-reserva-pax">${Number(r.personas) || 1}</span></td>
            <td>
              <strong>${escapeHtml(r.nombre || 'Cliente')}</strong>
              ${r.notas ? `<div class="admin-reserva-notes">${escapeHtml(r.notas)}</div>` : ''}
              ${
                phoneHref || waHref
                  ? `<div class="admin-contact-links">
                      ${phoneHref ? `<a href="${escapeHtml(phoneHref)}" class="admin-contact-link">${escapeHtml(r.telefono)}</a>` : ''}
                      ${waHref ? `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="admin-contact-link">WhatsApp</a>` : ''}
                    </div>`
                  : ''
              }
            </td>
            <td class="admin-reserva-zone">${escapeHtml(r.zona)} · ${escapeHtml(r.turno)}</td>
            <td><span class="admin-state-text ${STATUS_TONE[r.estado] || ''}">${escapeHtml(STATUS_LABELS[r.estado] || r.estado)}</span></td>
            <td>
              <div class="admin-actions-row">
                ${QUICK_ACTIONS.slice(0, 3)
                  .map(
                    (act) => `<button type="button" class="admin-tap-btn admin-tap-btn--${act.estado}${r.estado === act.estado ? ' is-current' : ''}" data-res-id="${escapeHtml(r.id)}" data-res-ref="${escapeHtml(r.referencia)}" data-next-estado="${act.estado}" ${r.estado === act.estado ? 'disabled' : ''}>${escapeHtml(act.label)}</button>`
                  )
                  .join('')}
                <button type="button" class="admin-tap-btn admin-tap-btn--cancelada${r.estado === 'cancelada' ? ' is-current' : ''}" data-res-id="${escapeHtml(r.id)}" data-res-ref="${escapeHtml(r.referencia)}" data-next-estado="cancelada" ${r.estado === 'cancelada' ? 'disabled' : ''}>Cancelar</button>
              </div>
            </td>
          </tr>`;
        })
        .join('')}
    </tbody>
  `;
  bindStateButtons(table);
  tableWrap.appendChild(table);

  root.append(cardsWrap, tableWrap);
}

async function fetchReservations() {
  const { url } = getSupabaseConfig();
  const { fecha, turno, zona, estado } = getFilterValues();
  const params = new URLSearchParams();
  params.set(
    'select',
    'id,referencia,fecha,turno,hora,zona,personas,modo,arroz_apartado,nombre,telefono,email,notas,estado,created_at'
  );
  if (fecha) params.set('fecha', `eq.${fecha}`);
  if (turno !== 'all') params.set('turno', `eq.${turno}`);
  if (zona !== 'all') params.set('zona', `eq.${zona}`);
  if (estado !== 'all') params.set('estado', `eq.${estado}`);
  params.set('order', 'hora.asc,created_at.asc');

  const res = await fetch(`${url}/rest/v1/reservas?${params.toString()}`, {
    headers: getAuthHeaders(),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`No se pudieron cargar las reservas (HTTP ${res.status}).`);
  }
  reservationsCache = await res.json();
  renderReservations();
}

async function updateReservaEstado(id, nextEstado, referencia) {
  const { url } = getSupabaseConfig();
  try {
    const res = await fetch(`${url}/rest/v1/reservas?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({ estado: nextEstado }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const updated = await res.json();
    const row = Array.isArray(updated) && updated[0] ? updated[0] : null;
    reservationsCache = reservationsCache.map((item) =>
      item.id === id ? { ...item, ...(row || { estado: nextEstado }) } : item
    );
    renderReservations();
    toast(`Reserva ${referencia} → ${STATUS_LABELS[nextEstado] || nextEstado}`);
    const detailsEl = document.getElementById('res-toggle-audit-summary')?.parentElement;
    if (detailsEl && detailsEl.open) {
      fetchAuditLog().catch(() => {});
    }
  } catch (err) {
    toast(`Error actualizando ${referencia}: ${err.message}`, true);
    renderReservations();
  }
}

function renderHolidays() {
  const root = document.getElementById('res-holidays-list');
  if (!root) return;
  if (!holidaysCache.length) {
    root.innerHTML = '<p class="admin-note">No hay festivos ni cierres especiales registrados.</p>';
    return;
  }

  root.innerHTML = '';
  holidaysCache.forEach((h) => {
    const row = document.createElement('div');
    row.className = 'admin-holiday-row';
    const turnoText =
      h.turno_afectado === 'comida' ? 'Solo comida' : h.turno_afectado === 'cena' ? 'Solo cena' : 'Todo el día';

    row.innerHTML = `
      <div>
        <strong>${escapeHtml(h.fecha)}</strong> · <span class="admin-holiday-shift">${escapeHtml(turnoText)}</span>
        <p class="admin-note">${escapeHtml(h.motivo || 'Cierre programado')}</p>
      </div>
      <button type="button" class="admin-btn-danger" data-del-holiday="${escapeHtml(h.fecha)}" data-del-turno="${escapeHtml(
        h.turno_afectado || ''
      )}">Quitar</button>
    `;

    row.querySelector('[data-del-holiday]')?.addEventListener('click', async () => {
      await deleteHoliday(h.fecha, h.turno_afectado || '');
    });
    root.appendChild(row);
  });
}

async function fetchHolidays() {
  const { url } = getSupabaseConfig();
  const res = await fetch(`${url}/rest/v1/dias_cerrados?select=fecha,turno_afectado,motivo&order=fecha.asc`, {
    headers: getAuthHeaders(),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Error cargando festivos (HTTP ${res.status}).`);
  holidaysCache = await res.json();
  renderHolidays();
}

async function addHoliday(fecha, turno, motivo) {
  const { url } = getSupabaseConfig();
  const res = await fetch(`${url}/rest/v1/dias_cerrados`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    }),
    body: JSON.stringify({
      fecha,
      turno_afectado: turno || null,
      motivo: motivo.trim(),
    }),
  });
  if (!res.ok) throw new Error(`No se pudo guardar el cierre (HTTP ${res.status}).`);
  await fetchHolidays();
  toast(`Cierre añadido para ${fecha}.`);
}

async function deleteHoliday(fecha, turno) {
  const { url } = getSupabaseConfig();
  const params = new URLSearchParams();
  params.set('fecha', `eq.${fecha}`);
  if (turno) params.set('turno_afectado', `eq.${turno}`);
  const res = await fetch(`${url}/rest/v1/dias_cerrados?${params.toString()}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    toast(`No se pudo eliminar el cierre ${fecha} (HTTP ${res.status}).`, true);
    return;
  }
  await fetchHolidays();
  toast(`Cierre ${fecha} eliminado.`);
}

function renderCapacity() {
  const root = document.getElementById('res-cap-grid');
  const note = document.getElementById('res-cap-role-note');
  if (!root) return;
  const isOwner = activeRole === 'owner';

  if (note) {
    note.textContent = isOwner
      ? 'Como Propietario puedes ajustar el máximo de comensales por zona y turno.'
      : 'Solo el rol Propietario puede modificar los aforos máximos (vista de solo lectura).';
  }

  if (!capacityCache.length) {
    root.innerHTML = '<p class="admin-note">Sin datos en config_capacidad.</p>';
    return;
  }

  root.innerHTML = '';
  capacityCache.forEach((cap) => {
    const row = document.createElement('div');
    row.className = 'admin-cap-row';
    const label = `${cap.zona} · ${cap.turno}`;

    row.innerHTML = `
      <strong class="admin-cap-label">${escapeHtml(label)}</strong>
      <input
        type="number"
        inputmode="numeric"
        min="1"
        max="200"
        step="1"
        class="field-input admin-cap-input"
        value="${Number(cap.max_comensales) || 20}"
        aria-label="Aforo máximo ${escapeHtml(label)}"
        ${isOwner ? '' : 'disabled'}
      />
      ${isOwner ? '<button type="button" class="admin-btn-secondary">Guardar</button>' : ''}
    `;

    const saveBtn = row.querySelector('button');
    const input = row.querySelector('input');
    if (saveBtn && input) {
      saveBtn.addEventListener('click', async () => {
        const nextVal = parseInt(input.value, 10);
        if (!Number.isInteger(nextVal) || nextVal < 1 || nextVal > 200) {
          toast('Introduce un aforo válido entre 1 y 200 comensales.', true);
          return;
        }
        await updateCapacity(cap.zona, cap.turno, nextVal);
      });
    }
    root.appendChild(row);
  });
}

async function fetchCapacity() {
  const { url } = getSupabaseConfig();
  const res = await fetch(
    `${url}/rest/v1/config_capacidad?select=zona,turno,max_comensales&order=zona.asc,turno.asc`,
    { headers: getAuthHeaders(), cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`Error cargando aforos (HTTP ${res.status}).`);
  capacityCache = await res.json();
  renderCapacity();
}

async function updateCapacity(zona, turno, maxComensales) {
  const { url } = getSupabaseConfig();
  const params = new URLSearchParams({
    zona: `eq.${zona}`,
    turno: `eq.${turno}`,
  });
  const res = await fetch(`${url}/rest/v1/config_capacidad?${params.toString()}`, {
    method: 'PATCH',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    body: JSON.stringify({ max_comensales: maxComensales }),
  });
  if (!res.ok) {
    toast(`Error guardando aforo de ${zona}/${turno} (HTTP ${res.status}).`, true);
    return;
  }
  await fetchCapacity();
  toast(`Aforo actualizado: ${zona} · ${turno} = ${maxComensales}`);
}

async function fetchAuditLog() {
  const ul = document.getElementById('res-audit-list');
  if (!ul) return;
  const { url } = getSupabaseConfig();
  const res = await fetch(
    `${url}/rest/v1/reservas_audit?select=referencia,action,prev_estado,next_estado,changed_by,created_at&order=created_at.desc&limit=25`,
    { headers: getAuthHeaders(), cache: 'no-store' }
  );
  if (!res.ok) {
    ul.innerHTML = '<li>No se pudo leer el historial de auditoría.</li>';
    return;
  }
  const rows = await res.json();
  if (!Array.isArray(rows) || !rows.length) {
    ul.innerHTML = '<li>Sin movimientos registrados todavía.</li>';
    return;
  }
  ul.innerHTML = rows
    .map(
      (ev) => `
      <li>
        <strong>${escapeHtml(ev.action)}</strong> · <code>${escapeHtml(ev.referencia)}</code>
        ${ev.prev_estado || ev.next_estado ? ` (${escapeHtml(ev.prev_estado || '—')} → ${escapeHtml(ev.next_estado || '—')})` : ''}
        <br /><small>${escapeHtml(new Date(ev.created_at).toLocaleString('es-ES'))} — ${escapeHtml(ev.changed_by || 'sistema')}</small>
      </li>`
    )
    .join('');
}

async function loadAll() {
  try {
    await Promise.all([fetchReservations(), fetchHolidays(), fetchCapacity()]);
  } catch (err) {
    showStatus(err.message || 'Error conectando con Supabase.', true);
  }
}

function bindEvents() {
  ['res-filter-fecha', 'res-filter-turno', 'res-filter-zona', 'res-filter-estado'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => {
      if (isSupabaseConfigured() && activeRole) {
        fetchReservations().catch((err) => toast(err.message, true));
      }
    });
  });

  document.getElementById('res-today-btn')?.addEventListener('click', () => {
    const fechaInput = document.getElementById('res-filter-fecha');
    if (fechaInput) fechaInput.value = getMadridDateIso();
    if (isSupabaseConfigured() && activeRole) {
      fetchReservations().catch((err) => toast(err.message, true));
    } else {
      toast(tAdmin('res.todayLocalToast'));
    }
  });

  document.getElementById('res-refresh-btn')?.addEventListener('click', () => {
    if (isSupabaseConfigured() && activeRole) {
      loadAll();
    } else {
      toast(tAdmin('res.refreshLocalToast'));
    }
  });

  document.getElementById('res-holiday-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fecha = document.getElementById('hol-fecha')?.value || '';
    const turno = document.getElementById('hol-turno')?.value || '';
    const motivo = document.getElementById('hol-motivo')?.value || '';
    if (!fecha || !motivo.trim()) return;
    try {
      await addHoliday(fecha, turno, motivo);
      e.target.reset();
    } catch (err) {
      toast(err.message, true);
    }
  });

  const auditSummary = document.getElementById('res-toggle-audit-summary');
  auditSummary?.parentElement?.addEventListener('toggle', async () => {
    if (auditSummary.parentElement.open && isSupabaseConfigured() && activeRole) {
      await fetchAuditLog().catch(() => {});
    }
  });
}

function init() {
  initAdminShell({ activePage: 'reservas' });
  window.addEventListener('ct:admin-lang-change', () => {
    if (isSupabaseConfigured() && activeRole) {
      renderReservations();
    }
  });
  const fechaInput = document.getElementById('res-filter-fecha');
  if (fechaInput && !fechaInput.value) {
    fechaInput.value = getMadridDateIso();
  }
  bindEvents();

  const authRoot = document.getElementById('admin-auth-root');
  const workspace = document.getElementById('res-admin-workspace');
  const localGuide = document.getElementById('res-local-guide');

  mountAdminAuthBar({
    container: authRoot,
    onAuthChange: (session, role) => {
      activeRole = role || '';
      const configured = isSupabaseConfigured();
      if (!configured) {
        if (workspace) workspace.hidden = true;
        if (localGuide) localGuide.hidden = false;
        return;
      }
      if (localGuide) localGuide.hidden = true;
      const statusEl = document.getElementById('res-admin-status');
      const allowed = Boolean(session && (activeRole === 'owner' || activeRole === 'sala'));
      if (workspace) workspace.hidden = !allowed;
      if (!session) {
        if (statusEl) statusEl.hidden = true;
      } else if (!allowed) {
        showStatus('Tu rol no tiene acceso a la gestión operativa de reservas (requiere Propietario o Sala).', true);
      } else {
        if (statusEl) statusEl.hidden = true;
        loadAll();
      }
    },
    localHint:
      'Las reservas públicas llegan ahora por Formbase (correo) y TheFork. Conecta Supabase más adelante si quieres gestionar turnos aquí en tiempo real.',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
