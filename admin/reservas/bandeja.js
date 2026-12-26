/* Can Trencadis — Full Reservations Inbox Controller (/admin/reservas/bandeja.js) */

import { getMadridDateIso } from '../../src/config/restaurant.js';
import {
  getAuthHeaders,
  getSupabaseConfig,
  isSupabaseConfigured,
  mountAdminAuthBar,
} from '../../src/adminAuth.js';
import { getAdminFlagSvg, getAdminLangName, initAdminShell } from '../../src/adminShell.js';
import { tAdmin } from '../../src/adminI18n.js';

const LOCAL_INBOX_KEY = 'ct_reservas_bandeja';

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
  { estado: 'cancelada', label: 'Cancelar' },
];

const ZONE_LABELS = {
  sala: 'Sala interior',
  terrassa: 'Terrassa',
  barra: 'Barra',
  indiferente: 'Indiferente',
};

const LANG_LABELS = {
  ca: 'Català',
  es: 'Español',
  en: 'English',
};

let allBookings = [];
let activeFilter = 'all';
let activeRole = '';
let liveMode = false;
let autoRefreshTimer = 0;
let lastSheetTrigger = null;
let openBookingId = null;
let openDrawerMode = null; // 'detail' | 'create' | null

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showStatus(msg, isError = false) {
  const el = document.getElementById('inbox-status');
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
  window.setTimeout(() => el.remove(), isError ? 4600 : 2800);
}

function getTomorrowIso() {
  const todayIso = getMadridDateIso();
  const [y, m, d] = todayIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0));
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

function formatShortDate(iso) {
  const parts = String(iso || '').split('-');
  if (parts.length !== 3) return iso || '—';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatReceivedAt(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return String(iso);
  return dt.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function sanitizeTel(raw) {
  return String(raw || '').replace(/[^\d+]/g, '');
}

function sanitizeEmail(raw) {
  const val = String(raw || '').trim();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(val) ? val : '';
}

function buildWhatsAppHref(booking) {
  const digits = String(booking.telefono || '').replace(/\D/g, '');
  if (!digits) return '';
  const intl = digits.length === 9 ? `34${digits}` : digits;
  const name = booking.nombre || '';
  const ref = booking.referencia || '';
  const when = `${formatShortDate(booking.fecha)} ${booking.hora || ''}`.trim();
  const pax = Number(booking.personas) || 2;
  const lang = String(booking.lang || 'es').toLowerCase();

  let msg;
  if (lang === 'ca') {
    msg = `Hola ${name}, et contactem de Can Trencadís per confirmar la teva reserva (${ref}) per a ${pax} persones el ${when}.`;
  } else if (lang === 'en') {
    msg = `Hello ${name}, this is Can Trencadís confirming your table reservation (${ref}) for ${pax} guests on ${when}.`;
  } else {
    msg = `Hola ${name}, te escribimos de Can Trencadís para confirmar tu reserva (${ref}) para ${pax} personas el ${when}.`;
  }
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

function readLocalBookings() {
  try {
    const raw = localStorage.getItem(LOCAL_INBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeLocalBookings(list) {
  try {
    localStorage.setItem(LOCAL_INBOX_KEY, JSON.stringify(list.slice(0, 200)));
  } catch (_) {}
}

function buildDemoBookings() {
  const today = getMadridDateIso();
  const tomorrow = getTomorrowIso();
  const now = Date.now();
  return [
    {
      id: 'demo-1',
      referencia: 'CT-4821',
      fecha: today,
      turno: 'cena',
      hora: '21:00',
      zona: 'terrassa',
      personas: 4,
      modo: 'encargo',
      arroz_apartado: true,
      nombre: 'Marta Soler',
      telefono: '+34612345678',
      email: 'marta.soler@ejemplo.cat',
      notas: '1 persona celíaca (sin gluten). Arroz del senyoret reservado.',
      lang: 'ca',
      origen: 'demo',
      canal: 'demo',
      estado: 'pendiente',
      created_at: new Date(now - 14 * 60_000).toISOString(),
    },
    {
      id: 'demo-2',
      referencia: 'CT-4819',
      fecha: today,
      turno: 'comida',
      hora: '14:00',
      zona: 'sala',
      personas: 2,
      modo: 'mesa',
      arroz_apartado: false,
      nombre: 'James Carter',
      telefono: '+447700900421',
      email: 'james.carter@example.com',
      notas: 'Allergic to shellfish. Quiet table if possible.',
      lang: 'en',
      origen: 'demo',
      canal: 'demo',
      estado: 'confirmada',
      created_at: new Date(now - 95 * 60_000).toISOString(),
    },
    {
      id: 'demo-3',
      referencia: 'CT-4814',
      fecha: tomorrow,
      turno: 'comida',
      hora: '13:30',
      zona: 'sala',
      personas: 6,
      modo: 'mesa',
      arroz_apartado: false,
      nombre: 'Carlos Navarro',
      telefono: '+34655987321',
      email: 'carlos.navarro@ejemplo.es',
      notas: 'Cumpleaños familiar. Necesitamos trona para bebé.',
      lang: 'es',
      origen: 'demo',
      canal: 'demo',
      estado: 'pendiente',
      created_at: new Date(now - 210 * 60_000).toISOString(),
    },
    {
      id: 'demo-4',
      referencia: 'CT-4808',
      fecha: tomorrow,
      turno: 'cena',
      hora: '20:30',
      zona: 'barra',
      personas: 2,
      modo: 'mesa',
      arroz_apartado: false,
      nombre: 'Laia Puig',
      telefono: '+34699112233',
      email: 'laia.puig@ejemplo.cat',
      notas: '',
      lang: 'ca',
      origen: 'demo',
      canal: 'demo',
      estado: 'confirmada',
      created_at: new Date(now - 380 * 60_000).toISOString(),
    },
  ];
}

function updateSourceUi() {
  const sourceLabel = document.getElementById('inbox-source-label');
  const localBanner = document.getElementById('inbox-local-banner');
  const clearBtn = document.getElementById('inbox-clear-demo-btn');
  const autoWrap = document.getElementById('inbox-autorefresh-wrap');
  const hasDemo = allBookings.some((b) => b.canal === 'demo' || b.origen === 'demo');

  if (sourceLabel) {
    sourceLabel.textContent = liveMode
      ? tAdmin('inbox.sourceLive', { count: allBookings.length })
      : tAdmin('inbox.sourceLocal', { count: allBookings.length });
  }
  if (localBanner) localBanner.hidden = liveMode;
  if (clearBtn) clearBtn.hidden = !hasDemo;
  if (autoWrap) autoWrap.hidden = !liveMode;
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
  setText('inbox-kpi-total', rows.length);
  setText('inbox-kpi-pending', pending);
  setText('inbox-kpi-confirmed', confirmed);
  setText('inbox-kpi-pax', pax);
}

function getFilteredBookings() {
  const q = String(document.getElementById('inbox-search')?.value || '').trim().toLowerCase();
  const today = getMadridDateIso();
  const tomorrow = getTomorrowIso();

  return allBookings.filter((r) => {
    if (activeFilter === 'today' && r.fecha !== today) return false;
    if (activeFilter === 'tomorrow' && r.fecha !== tomorrow) return false;
    if (activeFilter === 'pendiente' && r.estado !== 'pendiente') return false;
    if (activeFilter === 'confirmada' && r.estado !== 'confirmada' && r.estado !== 'sentada') return false;
    if (activeFilter === 'cancelada' && r.estado !== 'cancelada' && r.estado !== 'no_show') return false;
    if (!q) return true;
    const hay = [
      r.referencia,
      r.nombre,
      r.telefono,
      r.email,
      r.notas,
      r.zona,
      r.turno,
      r.fecha,
      r.hora,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

function updateFilterCounts() {
  const today = getMadridDateIso();
  const tomorrow = getTomorrowIso();
  const counts = {
    all: allBookings.length,
    today: allBookings.filter((r) => r.fecha === today).length,
    tomorrow: allBookings.filter((r) => r.fecha === tomorrow).length,
    pendiente: allBookings.filter((r) => r.estado === 'pendiente').length,
    confirmada: allBookings.filter((r) => r.estado === 'confirmada' || r.estado === 'sentada').length,
    cancelada: allBookings.filter((r) => r.estado === 'cancelada' || r.estado === 'no_show').length,
  };
  const labels = {
    all: tAdmin('inbox.fAll'),
    today: tAdmin('inbox.fToday'),
    tomorrow: tAdmin('inbox.fTomorrow'),
    pendiente: tAdmin('inbox.fPending'),
    confirmada: tAdmin('inbox.fConfirmed'),
    cancelada: tAdmin('inbox.fCancelled'),
  };
  document.querySelectorAll('[data-inbox-filter]').forEach((btn) => {
    const key = btn.getAttribute('data-inbox-filter');
    if (key && labels[key]) btn.textContent = `${labels[key]} (${counts[key] || 0})`;
  });
}

function renderList() {
  const root = document.getElementById('inbox-list');
  const clearBtn = document.getElementById('inbox-search-clear');
  const countEl = document.getElementById('inbox-filter-count');
  const q = String(document.getElementById('inbox-search')?.value || '').trim();
  if (clearBtn) clearBtn.hidden = !q;

  updateSourceUi();
  renderKpis(allBookings);
  updateFilterCounts();

  const filtered = getFilteredBookings();
  if (countEl) {
    countEl.textContent =
      filtered.length === allBookings.length
        ? tAdmin('inbox.countZero', { count: allBookings.length })
        : tAdmin('inbox.countFiltered', { shown: filtered.length, total: allBookings.length });
  }
  if (!root) return;
  root.innerHTML = '';

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'admin-inbox-empty';
    if (allBookings.length === 0) {
      empty.innerHTML = `
        <h2 class="admin-inbox-empty-title">Aún no hay reservas en esta bandeja</h2>
        <p class="admin-note">Cuando un cliente envíe el formulario público desde este navegador o conectes Supabase, aparecerán aquí con todos sus datos. Pulsa <strong>Cargar ejemplo</strong> para probar la experiencia ahora mismo.</p>
      `;
    } else {
      empty.innerHTML = `
        <h2 class="admin-inbox-empty-title">Sin coincidencias</h2>
        <p class="admin-note">No hay reservas que coincidan con el filtro o la búsqueda actual.</p>
      `;
    }
    root.appendChild(empty);
    return;
  }

  filtered.forEach((b) => {
    const card = document.createElement('article');
    card.className = `admin-inbox-card admin-inbox-card--${escapeHtml(b.estado || 'pendiente')}`;
    const telClean = sanitizeTel(b.telefono);
    const phoneHref = telClean ? `tel:${telClean}` : '';
    const waHref = buildWhatsAppHref(b);
    const safeEmail = sanitizeEmail(b.email);
    const mailHref = safeEmail
      ? `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(
          `Reserva Can Trencadís ${b.referencia || ''}`
        )}`
      : '';
    const zoneLabel = ZONE_LABELS[b.zona] || b.zona || 'Sala';
    const langCode = String(b.lang || 'es').toLowerCase();
    const langName = LANG_LABELS[langCode] || getAdminLangName(langCode);
    const langFlag = getAdminFlagSvg(langCode);
    const tags = [];
    if (b.arroz_apartado) tags.push('<span class="admin-state-text admin-state-text--gold">Arroz apartado</span>');
    if (b.modo === 'encargo') tags.push('<span class="admin-state-text admin-state-text--gold">Encargo</span>');
    if (b.canal === 'demo' || b.origen === 'demo') tags.push('<span class="admin-state-text admin-state-text--warn">Ejemplo</span>');

    card.innerHTML = `
      <div class="admin-inbox-card-head">
        <div class="admin-inbox-when">
          <strong class="admin-reserva-time">${escapeHtml(b.hora || '—')}</strong>
          <span class="admin-inbox-date">${escapeHtml(formatShortDate(b.fecha))}</span>
          <span class="admin-reserva-pax">${Number(b.personas) || 1} pax</span>
        </div>
        <span class="admin-state-text ${STATUS_TONE[b.estado] || ''}">${escapeHtml(
          STATUS_LABELS[b.estado] || b.estado || 'Pendiente'
        )}</span>
      </div>

      <div>
        <h3 class="admin-inbox-guest-name">${escapeHtml(b.nombre || 'Cliente')}</h3>
        <p class="admin-meta-line">
          <span>${escapeHtml(zoneLabel)} · ${escapeHtml(b.turno || '—')}</span>
          <span class="admin-inbox-lang-badge" title="${escapeHtml(langName)}" aria-label="Idioma: ${escapeHtml(langName)}">${langFlag}</span>
          <code>${escapeHtml(b.referencia || '—')}</code>
          ${tags.join(' ')}
        </p>
      </div>

      ${
        b.notas
          ? `<div class="admin-inbox-alert" role="note"><strong>Alergias / Notas:</strong> ${escapeHtml(b.notas)}</div>`
          : ''
      }

      <div class="admin-contact-links">
        ${phoneHref ? `<a href="${escapeHtml(phoneHref)}" class="admin-contact-link">Llamar ${escapeHtml(b.telefono)}</a>` : ''}
        ${waHref ? `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="admin-contact-link">WhatsApp</a>` : ''}
        ${mailHref ? `<a href="${escapeHtml(mailHref)}" class="admin-contact-link">Email</a>` : ''}
      </div>

      <div class="admin-tap-actions" role="group" aria-label="Cambiar estado de ${escapeHtml(b.referencia || b.nombre)}">
        ${QUICK_ACTIONS.map(
          (act) => `<button
            type="button"
            class="admin-tap-btn admin-tap-btn--${act.estado}${b.estado === act.estado ? ' is-current' : ''}"
            data-inbox-id="${escapeHtml(b.id)}"
            data-next-estado="${act.estado}"
            ${b.estado === act.estado ? 'disabled' : ''}
          >${escapeHtml(act.label)}</button>`
        ).join('')}
      </div>

      <div class="admin-inbox-footer-row">
        <span class="admin-inbox-received">Recibida: ${escapeHtml(formatReceivedAt(b.created_at))}</span>
        <button type="button" class="admin-row-edit-btn" data-open-detail="${escapeHtml(b.id)}">Ver ficha</button>
      </div>
    `;

    card.querySelectorAll('[data-next-estado]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextEstado = btn.getAttribute('data-next-estado');
        if (!nextEstado) return;
        btn.disabled = true;
        await updateBookingStatus(b.id, nextEstado);
      });
    });

    card.querySelector('[data-open-detail]')?.addEventListener('click', (e) => {
      openBookingSheet(b.id, e.currentTarget);
    });

    root.appendChild(card);
  });
}

function renderSheetBody(b) {
  const body = document.getElementById('inbox-sheet-body');
  const titleEl = document.getElementById('inbox-sheet-title');
  if (!body || !b) return;

  if (titleEl) titleEl.textContent = `${b.nombre || 'Cliente'} · ${b.referencia || ''}`;

  const telClean = sanitizeTel(b.telefono);
  const phoneHref = telClean ? `tel:${telClean}` : '';
  const waHref = buildWhatsAppHref(b);
  const safeEmail = sanitizeEmail(b.email);
  const mailHref = safeEmail
    ? `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(`Reserva Can Trencadís ${b.referencia || ''}`)}`
    : '';
  const zoneLabel = ZONE_LABELS[b.zona] || b.zona || 'Sala';
  const langCode = String(b.lang || 'es').toLowerCase();
  const langName = LANG_LABELS[langCode] || getAdminLangName(langCode);
  const langFlag = getAdminFlagSvg(langCode);

  body.innerHTML = `
    <div class="admin-inbox-detail-grid">
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Estado</span>
        <strong class="admin-inbox-detail-val admin-state-text ${STATUS_TONE[b.estado] || ''}">${escapeHtml(
          STATUS_LABELS[b.estado] || b.estado || 'Pendiente'
        )}</strong>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Referencia</span>
        <code class="admin-inbox-detail-val">${escapeHtml(b.referencia || '—')}</code>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Fecha y hora</span>
        <span class="admin-inbox-detail-val">${escapeHtml(formatShortDate(b.fecha))} · ${escapeHtml(b.hora || '—')}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Comensales y turno</span>
        <span class="admin-inbox-detail-val">${Number(b.personas) || 1} personas · ${escapeHtml(b.turno || '—')}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Zona solicitada</span>
        <span class="admin-inbox-detail-val">${escapeHtml(zoneLabel)}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Idioma / Canal</span>
        <span class="admin-inbox-detail-val admin-inbox-lang-inline" title="${escapeHtml(langName)}">${langFlag} <span>${escapeHtml(langName)}</span> · ${escapeHtml(b.canal || b.origen || 'web')}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Teléfono</span>
        <span class="admin-inbox-detail-val">${escapeHtml(b.telefono || '—')}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Email</span>
        <span class="admin-inbox-detail-val">${escapeHtml(b.email || '—')}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Modo / Arroz</span>
        <span class="admin-inbox-detail-val">${b.arroz_apartado ? 'Arroz apartado (encargo)' : escapeHtml(b.modo || 'Mesa')}</span>
      </div>
      <div class="admin-inbox-detail-item">
        <span class="admin-inbox-detail-label">Recibida el</span>
        <span class="admin-inbox-detail-val">${escapeHtml(formatReceivedAt(b.created_at))}</span>
      </div>
    </div>

    ${
      b.notas
        ? `<div class="admin-inbox-alert"><strong>Alergias / Observaciones del cliente:</strong><br />${escapeHtml(b.notas)}</div>`
        : '<p class="admin-note">Sin alergias ni observaciones registradas.</p>'
    }

    <div class="admin-contact-links">
      ${phoneHref ? `<a href="${escapeHtml(phoneHref)}" class="admin-btn-primary">Llamar</a>` : ''}
      ${waHref ? `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="admin-btn-secondary">Abrir WhatsApp</a>` : ''}
      ${mailHref ? `<a href="${escapeHtml(mailHref)}" class="admin-btn-secondary">Enviar Email</a>` : ''}
    </div>

    <div>
      <p class="field-label">Cambiar estado rápido</p>
      <div class="admin-tap-actions">
        ${QUICK_ACTIONS.concat([{ estado: 'no_show', label: 'No-Show' }])
          .map(
            (act) => `<button
              type="button"
              class="admin-tap-btn admin-tap-btn--${act.estado}${b.estado === act.estado ? ' is-current' : ''}"
              data-sheet-estado="${act.estado}"
              ${b.estado === act.estado ? 'disabled' : ''}
            >${escapeHtml(act.label)}</button>`
          )
          .join('')}
      </div>
    </div>
  `;

  body.querySelectorAll('[data-sheet-estado]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextEstado = btn.getAttribute('data-sheet-estado');
      if (!nextEstado) return;
      btn.disabled = true;
      await updateBookingStatus(b.id, nextEstado);
      const updated = allBookings.find((x) => x.id === b.id);
      if (updated) renderSheetBody(updated);
    });
  });
}

function openBookingSheet(id, triggerEl = null) {
  const b = allBookings.find((item) => item.id === id);
  const sheet = document.getElementById('inbox-sheet');
  const backdrop = document.getElementById('inbox-sheet-backdrop');
  if (!b || !sheet || !backdrop) return;

  openBookingId = b.id;
  openDrawerMode = 'detail';
  lastSheetTrigger = triggerEl || document.activeElement;
  renderSheetBody(b);

  backdrop.hidden = false;
  sheet.hidden = false;
  window.requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
    document.getElementById('inbox-sheet-close')?.focus();
  });
  document.body.classList.add('admin-sheet-open');
}

function buildManualTimeOptions(turno) {
  const slots =
    turno === 'comida'
      ? ['13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30']
      : ['20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45'];
  return slots.map((s) => `<option value="${s}">${s}</option>`).join('');
}

function openCreateBookingSheet(triggerEl = null) {
  const sheet = document.getElementById('inbox-sheet');
  const backdrop = document.getElementById('inbox-sheet-backdrop');
  const body = document.getElementById('inbox-sheet-body');
  const titleEl = document.getElementById('inbox-sheet-title');
  const doneBtn = document.getElementById('inbox-sheet-done');
  if (!sheet || !backdrop || !body) return;

  openBookingId = null;
  openDrawerMode = 'create';
  lastSheetTrigger = triggerEl || document.activeElement;
  if (titleEl) titleEl.textContent = 'Nueva reserva manual';
  if (doneBtn) doneBtn.textContent = 'Cancelar';

  const today = getMadridDateIso();
  body.innerHTML = `
    <form id="inbox-manual-form" class="admin-manual-form">
      <div class="admin-fields-grid">
        <div>
          <label class="field-label" for="man-nombre">Nombre del cliente *</label>
          <input id="man-nombre" type="text" required class="field-input" placeholder="Ej. Laura Pérez" />
        </div>
        <div>
          <label class="field-label" for="man-telefono">Teléfono *</label>
          <input id="man-telefono" type="tel" inputmode="tel" required class="field-input" placeholder="+34 612 345 678" />
        </div>
        <div>
          <label class="field-label" for="man-email">Email (opcional)</label>
          <input id="man-email" type="email" class="field-input" placeholder="cliente@ejemplo.com" />
        </div>
        <div>
          <label class="field-label" for="man-personas">Comensales *</label>
          <input id="man-personas" type="number" min="1" max="30" required class="field-input" value="2" inputmode="numeric" />
        </div>
        <div>
          <label class="field-label" for="man-fecha">Fecha *</label>
          <input id="man-fecha" type="date" required class="field-input" value="${escapeHtml(today)}" />
        </div>
        <div>
          <label class="field-label" for="man-turno">Turno</label>
          <select id="man-turno" class="field-input">
            <option value="comida">Comida</option>
            <option value="cena" selected>Cena</option>
          </select>
        </div>
        <div>
          <label class="field-label" for="man-hora">Hora</label>
          <select id="man-hora" class="field-input">${buildManualTimeOptions('cena')}</select>
        </div>
        <div>
          <label class="field-label" for="man-zona">Zona preferida</label>
          <select id="man-zona" class="field-input">
            <option value="sala" selected>Sala interior</option>
            <option value="terrassa">Terrassa</option>
            <option value="barra">Barra</option>
          </select>
        </div>
        <div>
          <label class="field-label" for="man-idioma">Idioma</label>
          <select id="man-idioma" class="field-input">
            <option value="ca">Català</option>
            <option value="es" selected>Español</option>
            <option value="en">English</option>
          </select>
        </div>
        <div>
          <label class="field-label" for="man-estado">Estado inicial</label>
          <select id="man-estado" class="field-input">
            <option value="confirmada" selected>Confirmada</option>
            <option value="pendiente">Pendiente</option>
            <option value="sentada">Sentada</option>
          </select>
        </div>
      </div>

      <label class="admin-switch">
        <input type="checkbox" class="admin-switch-input" id="man-arroz" />
        <span class="admin-switch-track" aria-hidden="true"></span>
        <span>Arroz apartado (encargo)</span>
      </label>

      <div>
        <label class="field-label" for="man-notas">Alergias / Notas de sala</label>
        <textarea id="man-notas" rows="3" class="field-textarea" placeholder="Ej. Sin gluten, trona, aniversario…"></textarea>
      </div>

      <div class="admin-actions-row">
        <button type="submit" id="man-submit-btn" class="admin-btn-primary">Guardar reserva</button>
      </div>
    </form>
  `;

  const turnoSel = body.querySelector('#man-turno');
  const horaSel = body.querySelector('#man-hora');
  turnoSel?.addEventListener('change', () => {
    if (horaSel) horaSel.innerHTML = buildManualTimeOptions(turnoSel.value);
  });

  const form = body.querySelector('#inbox-manual-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = body.querySelector('#man-submit-btn');
    const nombre = String(body.querySelector('#man-nombre')?.value || '').trim();
    const telefono = String(body.querySelector('#man-telefono')?.value || '').trim();
    const email = String(body.querySelector('#man-email')?.value || '').trim();
    const personas = Math.max(1, Math.min(30, Number(body.querySelector('#man-personas')?.value) || 2));
    const fecha = String(body.querySelector('#man-fecha')?.value || today).trim();
    const turno = String(body.querySelector('#man-turno')?.value || 'cena');
    const hora = String(body.querySelector('#man-hora')?.value || '21:00');
    const zona = String(body.querySelector('#man-zona')?.value || 'sala');
    const lang = String(body.querySelector('#man-idioma')?.value || 'es');
    const estado = String(body.querySelector('#man-estado')?.value || 'confirmada');
    const arroz = Boolean(body.querySelector('#man-arroz')?.checked);
    const notas = String(body.querySelector('#man-notas')?.value || '').trim();

    if (!nombre || !telefono || !fecha) {
      toast('Completa nombre, teléfono y fecha.', true);
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Guardando…';
    }

    const ref = `CT-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const newEntry = {
      id: `man-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      referencia: ref,
      fecha,
      turno,
      hora,
      zona,
      personas,
      modo: arroz ? 'encargo' : 'mesa',
      arroz_apartado: arroz,
      nombre,
      telefono,
      email,
      notas,
      lang,
      origen: 'telefono/sala',
      canal: liveMode ? 'supabase' : 'manual',
      estado,
      created_at: new Date().toISOString(),
    };

    try {
      if (liveMode) {
        const { url } = getSupabaseConfig();
        const res = await fetch(`${url}/rest/v1/reservas`, {
          method: 'POST',
          headers: getAuthHeaders({
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          }),
          body: JSON.stringify({
            referencia: newEntry.referencia,
            fecha: newEntry.fecha,
            turno: newEntry.turno,
            hora: newEntry.hora,
            zona: newEntry.zona,
            personas: newEntry.personas,
            modo: newEntry.modo,
            arroz_apartado: newEntry.arroz_apartado,
            nombre: newEntry.nombre,
            telefono: newEntry.telefono,
            email: newEntry.email,
            notas: newEntry.notas,
            lang: newEntry.lang,
            estado: newEntry.estado,
          }),
        });
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            throw new Error(
              'Permiso RLS denegado para insertar directamente. Crea una política INSERT para owner/sala o despliega la Edge Function reservas.'
            );
          }
          throw new Error(`HTTP ${res.status}`);
        }
        const inserted = await res.json();
        const saved = Array.isArray(inserted) && inserted[0] ? { ...inserted[0], canal: 'supabase' } : newEntry;
        allBookings.unshift(saved);
      } else {
        const nextList = [newEntry, ...readLocalBookings()];
        writeLocalBookings(nextList);
        allBookings = nextList;
      }
      renderList();
      closeBookingSheet();
      toast(`Reserva ${ref} creada para ${nombre} (${personas} pax).`);
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Guardar reserva';
      }
      toast(`No se pudo guardar la reserva: ${err.message}`, true);
    }
  });

  backdrop.hidden = false;
  sheet.hidden = false;
  window.requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
    body.querySelector('#man-nombre')?.focus();
  });
  document.body.classList.add('admin-sheet-open');
}

function closeBookingSheet() {
  const sheet = document.getElementById('inbox-sheet');
  const backdrop = document.getElementById('inbox-sheet-backdrop');
  const doneBtn = document.getElementById('inbox-sheet-done');
  if (!sheet || !backdrop || sheet.hidden) return;
  sheet.classList.remove('is-open');
  backdrop.classList.remove('is-open');
  document.body.classList.remove('admin-sheet-open');
  openBookingId = null;
  openDrawerMode = null;
  if (doneBtn) doneBtn.textContent = 'Cerrar ficha';
  window.setTimeout(() => {
    sheet.hidden = true;
    backdrop.hidden = true;
    if (lastSheetTrigger && typeof lastSheetTrigger.focus === 'function') {
      lastSheetTrigger.focus();
    }
    lastSheetTrigger = null;
  }, 200);
}

async function fetchBookings() {
  if (liveMode) {
    const { url } = getSupabaseConfig();
    const params = new URLSearchParams();
    params.set(
      'select',
      'id,referencia,fecha,turno,hora,zona,personas,modo,arroz_apartado,nombre,telefono,email,notas,estado,created_at'
    );
    params.set('order', 'created_at.desc');
    params.set('limit', '200');
    const res = await fetch(`${url}/rest/v1/reservas?${params.toString()}`, {
      headers: getAuthHeaders(),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Error cargando reservas (HTTP ${res.status}).`);
    const rows = await res.json();
    allBookings = (Array.isArray(rows) ? rows : []).map((r) => ({ ...r, canal: 'supabase' }));
    renderList();
    return;
  }

  allBookings = readLocalBookings().sort((a, b) =>
    String(b.created_at || '').localeCompare(String(a.created_at || ''))
  );
  renderList();
}

async function updateBookingStatus(id, nextEstado) {
  const target = allBookings.find((b) => b.id === id);
  if (!target) return;

  if (liveMode) {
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
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      const row = Array.isArray(updated) && updated[0] ? updated[0] : { estado: nextEstado };
      allBookings = allBookings.map((item) => (item.id === id ? { ...item, ...row } : item));
      renderList();
      toast(`${target.referencia} → ${STATUS_LABELS[nextEstado] || nextEstado}`);
    } catch (err) {
      toast(`No se pudo actualizar ${target.referencia}: ${err.message}`, true);
      renderList();
    }
    return;
  }

  allBookings = allBookings.map((item) => (item.id === id ? { ...item, estado: nextEstado } : item));
  writeLocalBookings(allBookings);
  renderList();
  toast(`${target.referencia} → ${STATUS_LABELS[nextEstado] || nextEstado} (local)`);
}

function csvSafeCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const rows = getFilteredBookings();
  if (!rows.length) {
    toast('No hay reservas para exportar con los filtros actuales.', true);
    return;
  }
  const header = [
    'referencia',
    'estado',
    'fecha',
    'hora',
    'turno',
    'personas',
    'zona',
    'nombre',
    'telefono',
    'email',
    'alergias_notas',
    'arroz_apartado',
    'idioma',
    'canal',
    'recibida_en',
  ];
  const lines = rows.map((r) =>
    [
      csvSafeCell(r.referencia),
      csvSafeCell(STATUS_LABELS[r.estado] || r.estado),
      csvSafeCell(r.fecha),
      csvSafeCell(r.hora),
      csvSafeCell(r.turno),
      csvSafeCell(r.personas),
      csvSafeCell(ZONE_LABELS[r.zona] || r.zona),
      csvSafeCell(r.nombre),
      csvSafeCell(r.telefono),
      csvSafeCell(r.email),
      csvSafeCell(r.notas),
      csvSafeCell(r.arroz_apartado ? 'Sí' : 'No'),
      csvSafeCell(r.lang || 'es'),
      csvSafeCell(r.canal || r.origen || 'web'),
      csvSafeCell(r.created_at),
    ].join(',')
  );
  const content = `\uFEFF${header.join(',')}\n${lines.join('\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `reservas-can-trencadis-${getMadridDateIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast(`Exportadas ${rows.length} reservas a CSV.`);
}

function setAutoRefresh(enabled) {
  window.clearInterval(autoRefreshTimer);
  autoRefreshTimer = 0;
  if (enabled && liveMode) {
    autoRefreshTimer = window.setInterval(() => {
      fetchBookings().catch(() => {});
    }, 30_000);
  }
}

function bindEvents() {
  const searchEl = document.getElementById('inbox-search');
  searchEl?.addEventListener('input', renderList);
  document.getElementById('inbox-search-clear')?.addEventListener('click', () => {
    if (searchEl) {
      searchEl.value = '';
      searchEl.focus();
    }
    renderList();
  });

  document.querySelectorAll('[data-inbox-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeFilter = chip.getAttribute('data-inbox-filter') || 'all';
      document.querySelectorAll('[data-inbox-filter]').forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderList();
    });
  });

  document.getElementById('inbox-refresh-btn')?.addEventListener('click', () => {
    fetchBookings()
      .then(() => toast(tAdmin('inbox.updated')))
      .catch((err) => toast(err.message, true));
  });

  document.getElementById('inbox-new-btn')?.addEventListener('click', (e) => {
    openCreateBookingSheet(e.currentTarget);
  });

  document.getElementById('inbox-export-csv-btn')?.addEventListener('click', exportCsv);

  document.getElementById('inbox-seed-demo-btn')?.addEventListener('click', () => {
    const existing = readLocalBookings().filter((b) => b.canal !== 'demo' && b.origen !== 'demo');
    const merged = [...buildDemoBookings(), ...existing];
    writeLocalBookings(merged);
    allBookings = merged;
    renderList();
    toast(tAdmin('inbox.demoLoaded'));
  });

  document.getElementById('inbox-clear-demo-btn')?.addEventListener('click', () => {
    const cleaned = readLocalBookings().filter((b) => b.canal !== 'demo' && b.origen !== 'demo');
    writeLocalBookings(cleaned);
    allBookings = cleaned;
    closeBookingSheet();
    renderList();
    toast(tAdmin('inbox.demoCleared'));
  });

  document.getElementById('inbox-autorefresh')?.addEventListener('change', (e) => {
    setAutoRefresh(Boolean(e.target.checked));
    toast(e.target.checked ? tAdmin('inbox.autoOn') : tAdmin('inbox.autoOff'));
  });

  document.getElementById('inbox-sheet-close')?.addEventListener('click', closeBookingSheet);
  document.getElementById('inbox-sheet-done')?.addEventListener('click', closeBookingSheet);
  document.getElementById('inbox-sheet-backdrop')?.addEventListener('click', closeBookingSheet);

  window.addEventListener('ct:admin-lang-change', () => {
    renderList();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (openBookingId || openDrawerMode)) {
      closeBookingSheet();
    }
  });
}

function init() {
  initAdminShell({ activePage: 'bandeja' });
  bindEvents();

  const authRoot = document.getElementById('admin-auth-root');
  const workspace = document.getElementById('inbox-workspace');

  const localBanner = document.getElementById('inbox-local-banner');
  const sourceLabel = document.getElementById('inbox-source-label');
  const statusEl = document.getElementById('inbox-status');
  const setHeaderActionsEnabled = (enabled) => {
    ['inbox-new-btn', 'inbox-export-csv-btn', 'inbox-refresh-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = !enabled;
    });
  };

  mountAdminAuthBar({
    container: authRoot,
    onAuthChange: (session, role) => {
      activeRole = role || '';
      const configured = isSupabaseConfigured();
      if (!configured) {
        liveMode = false;
        setAutoRefresh(false);
        setHeaderActionsEnabled(true);
        if (workspace) workspace.hidden = false;
        fetchBookings()
          .then(() => {
            const params = new URLSearchParams(window.location.search);
            if (params.get('new') === '1') openCreateBookingSheet();
          })
          .catch((err) => showStatus(err.message, true));
        return;
      }
      liveMode = true;
      if (localBanner) localBanner.hidden = true;
      const allowed = Boolean(session && (activeRole === 'owner' || activeRole === 'sala'));
      if (workspace) workspace.hidden = !allowed;
      setHeaderActionsEnabled(allowed);
      if (!session) {
        setAutoRefresh(false);
        allBookings = [];
        if (statusEl) statusEl.hidden = true;
        if (sourceLabel) sourceLabel.textContent = 'Supabase Auth · Inicia sesión para acceder';
      } else if (!allowed) {
        setAutoRefresh(false);
        showStatus('Tu rol no tiene acceso a los datos de clientes (requiere Propietario o Sala).', true);
        if (sourceLabel) sourceLabel.textContent = 'Acceso restringido';
      } else {
        if (statusEl) statusEl.hidden = true;
        if (sourceLabel) sourceLabel.textContent = 'Supabase en vivo · Cargando reservas…';
        fetchBookings()
          .then(() => {
            const params = new URLSearchParams(window.location.search);
            if (params.get('new') === '1') openCreateBookingSheet();
          })
          .catch((err) => showStatus(err.message, true));
      }
    },
    localHint:
      'Respaldo local activo: aquí ves las reservas enviadas desde este navegador y puedes cargar ejemplos. Al configurar Supabase, entran en vivo desde cualquier dispositivo.',
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
