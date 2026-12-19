/* Can Trencadis — Live Reservations, Holidays & Capacity Panel (/admin/reservas/reservas-admin.js) */

import { getMadridDateIso } from '../../src/config/restaurant.js';
import {
  getAuthHeaders,
  getSupabaseConfig,
  isSupabaseConfigured,
  mountAdminAuthBar,
} from '../../src/adminAuth.js';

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
  const pending = rows.filter((r) => r.estado === 'pendiente' || r.estado === 'confirmada').length;
  const seated = rows.filter((r) => r.estado === 'sentada').length;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  setText('res-kpi-total', rows.length);
  setText('res-kpi-pax', pax);
  setText('res-kpi-pending', pending);
  setText('res-kpi-seated', seated);
}

function renderReservations() {
  const root = document.getElementById('res-list-root');
  if (!root) return;
  renderKpis(reservationsCache);

  if (!reservationsCache.length) {
    root.innerHTML = '<p class="admin-note">No hay reservas que coincidan con los filtros seleccionados.</p>';
    return;
  }

  root.innerHTML = '';
  reservationsCache.forEach((r) => {
    const card = document.createElement('article');
    card.className = `admin-reserva-card admin-reserva-card--${r.estado}`;
    const phoneHref = r.telefono ? `tel:${String(r.telefono).replace(/[^+\d]/g, '')}` : '';
    const arrozBadge = r.arroz_apartado ? '<span class="admin-tag-arroz">Arroz apartado</span>' : '';
    const modoBadge = r.modo === 'encargo' ? '<span class="admin-tag-modo">Encargo</span>' : '';

    card.innerHTML = `
      <div class="admin-reserva-head">
        <div class="admin-reserva-meta">
          <strong class="admin-reserva-time">${escapeHtml(r.hora)}</strong>
          <span class="admin-reserva-pax">${Number(r.personas) || 1} pax</span>
          <span class="admin-reserva-zone">${escapeHtml(r.zona)} · ${escapeHtml(r.turno)}</span>
          <code class="admin-reserva-ref">${escapeHtml(r.referencia)}</code>
          ${arrozBadge}
          ${modoBadge}
        </div>
        <span class="admin-status-pill admin-status-pill--${escapeHtml(r.estado)}">${escapeHtml(
          STATUS_LABELS[r.estado] || r.estado
        )}</span>
      </div>
      <div class="admin-reserva-body">
        <p class="admin-reserva-guest">
          <strong>${escapeHtml(r.nombre || 'Cliente')}</strong>
          ${phoneHref ? ` · <a href="${escapeHtml(phoneHref)}" class="admin-inline-link">${escapeHtml(r.telefono)}</a>` : ''}
          ${r.email ? ` · <span>${escapeHtml(r.email)}</span>` : ''}
        </p>
        ${r.notas ? `<p class="admin-reserva-notes">${escapeHtml(r.notas)}</p>` : ''}
      </div>
      <div class="admin-tap-actions" role="group" aria-label="Cambiar estado de ${escapeHtml(r.referencia)}">
        ${QUICK_ACTIONS.map(
          (act) => `
          <button
            type="button"
            class="admin-tap-btn admin-tap-btn--${act.estado}${r.estado === act.estado ? ' is-current' : ''}"
            data-res-id="${escapeHtml(r.id)}"
            data-next-estado="${act.estado}"
            ${r.estado === act.estado ? 'disabled' : ''}
          >${escapeHtml(act.label)}</button>`
        ).join('')}
      </div>
    `;

    card.querySelectorAll('[data-next-estado]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextEstado = btn.getAttribute('data-next-estado');
        const id = btn.getAttribute('data-res-id');
        if (!id || !nextEstado) return;
        btn.disabled = true;
        await updateReservaEstado(id, nextEstado, r.referencia);
      });
    });

    root.appendChild(card);
  });
}

async function fetchReservations() {
  const { url } = getSupabaseConfig();
  const { fecha, turno, zona, estado } = getFilterValues();
  const params = new URLSearchParams();
  params.set('select', 'id,referencia,fecha,turno,hora,zona,personas,modo,arroz_apartado,nombre,telefono,email,notas,estado,created_at');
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
    showStatus(`Reserva ${referencia} marcada como "${STATUS_LABELS[nextEstado] || nextEstado}".`);
    if (!document.getElementById('res-audit-list')?.hidden) {
      fetchAuditLog().catch(() => {});
    }
  } catch (err) {
    showStatus(`Error actualizando ${referencia}: ${err.message}`, true);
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
    const turnoText = h.turno_afectado === 'comida' ? 'Solo comida' : h.turno_afectado === 'cena' ? 'Solo cena' : 'Todo el día';

    row.innerHTML = `
      <div>
        <strong>${escapeHtml(h.fecha)}</strong> · <span class="admin-holiday-shift">${escapeHtml(turnoText)}</span>
        <p class="admin-note">${escapeHtml(h.motivo || 'Cierre programado')}</p>
      </div>
      <button type="button" class="admin-del-dish-btn" data-del-holiday="${escapeHtml(h.fecha)}" data-del-turno="${escapeHtml(
        h.turno_afectado || ''
      )}">Quitar</button>
    `;

    const delBtn = row.querySelector('[data-del-holiday]');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        await deleteHoliday(h.fecha, h.turno_afectado || '');
      });
    }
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
  showStatus(`Cierre añadido para ${fecha}.`);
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
    showStatus(`No se pudo eliminar el cierre ${fecha} (HTTP ${res.status}).`, true);
    return;
  }
  await fetchHolidays();
  showStatus(`Cierre ${fecha} eliminado.`);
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
        min="1"
        max="200"
        step="1"
        class="field-input admin-cap-input"
        value="${Number(cap.max_comensales) || 20}"
        aria-label="Aforo máximo ${escapeHtml(label)}"
        ${isOwner ? '' : 'disabled'}
      />
      ${isOwner ? '<button type="button" class="btn-secondary btn-secondary--compact">Guardar</button>' : ''}
    `;

    const saveBtn = row.querySelector('button');
    const input = row.querySelector('input');
    if (saveBtn && input) {
      saveBtn.addEventListener('click', async () => {
        const nextVal = parseInt(input.value, 10);
        if (!Number.isInteger(nextVal) || nextVal < 1 || nextVal > 200) {
          showStatus('Introduce un aforo válido entre 1 y 200 comensales.', true);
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
  const res = await fetch(`${url}/rest/v1/config_capacidad?select=zona,turno,max_comensales&order=zona.asc,turno.asc`, {
    headers: getAuthHeaders(),
    cache: 'no-store',
  });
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
    showStatus(`Error guardando aforo de ${zona}/${turno} (HTTP ${res.status}).`, true);
    return;
  }
  await fetchCapacity();
  showStatus(`Aforo actualizado: ${zona} · ${turno} = ${maxComensales} comensales.`);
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
        fetchReservations().catch((err) => showStatus(err.message, true));
      }
    });
  });

  document.getElementById('res-today-btn')?.addEventListener('click', () => {
    const fechaInput = document.getElementById('res-filter-fecha');
    if (fechaInput) fechaInput.value = getMadridDateIso();
    if (isSupabaseConfigured() && activeRole) {
      fetchReservations().catch((err) => showStatus(err.message, true));
    }
  });

  document.getElementById('res-refresh-btn')?.addEventListener('click', () => {
    if (isSupabaseConfigured() && activeRole) {
      loadAll();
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
      showStatus(err.message, true);
    }
  });

  document.getElementById('res-toggle-audit-btn')?.addEventListener('click', async () => {
    const ul = document.getElementById('res-audit-list');
    if (!ul) return;
    ul.hidden = !ul.hidden;
    if (!ul.hidden && isSupabaseConfigured() && activeRole) {
      await fetchAuditLog().catch(() => {});
    }
  });
}

function init() {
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
      const allowed = Boolean(session && (activeRole === 'owner' || activeRole === 'sala'));
      if (workspace) workspace.hidden = !allowed;
      if (session && !allowed) {
        showStatus('Tu rol no tiene acceso a la gestión operativa de reservas (requiere Propietario o Sala).', true);
      } else if (allowed) {
        loadAll();
      }
    },
    localHint:
      'Configura supabase.url y supabase.anonKey en src/config/restaurant.js para gestionar reservas, festivos y aforos reales.',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
