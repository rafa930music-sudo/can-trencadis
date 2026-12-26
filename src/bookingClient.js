/* Can Trencadis â€” Modular Booking API Client & RFC 5545 Calendar (.ics) Helper */

function escapeIcsValue(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsLocalTimestamp(dateStr, timeStr, addMinutes = 0) {
  const [y, m, d] = String(dateStr || '').split('-').map(Number);
  const [hh, mm] = String(timeStr || '20:00').split(':').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, hh || 20, (mm || 0) + addMinutes, 0));
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(
    dt.getUTCHours()
  )}${pad(dt.getUTCMinutes())}00`;
}

export function buildReservationIcs({
  reference,
  date,
  time,
  durationMinutes = 90,
  summary,
  location,
  description,
  alarmMinutes = 120,
}) {
  const dtStart = formatIcsLocalTimestamp(date, time, 0);
  const dtEnd = formatIcsLocalTimestamp(date, time, durationMinutes);
  const nowUtc = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const safeRef = String(reference || 'CT-0000').replace(/[^A-Za-z0-9_-]/g, '');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Can Trencadis//Barcelona//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${safeRef}-${dtStart}@cantrencadis.com`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART;TZID=Europe/Madrid:${dtStart}`,
    `DTEND;TZID=Europe/Madrid:${dtEnd}`,
    `SUMMARY:${escapeIcsValue(summary)}`,
    `LOCATION:${escapeIcsValue(location)}`,
    `DESCRIPTION:${escapeIcsValue(description)}`,
    'BEGIN:VALARM',
    `TRIGGER:-PT${Math.max(15, Number(alarmMinutes) || 120)}M`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsValue(summary)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

export function downloadReservationIcs(params) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  const content = buildReservationIcs(params);
  const safeRef = String(params?.reference || 'CT-0000').replace(/[^A-Za-z0-9_-]/g, '');
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Can-Trencadis-${safeRef}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

async function fetchWithTimeout(url, options, timeoutMs = 8000) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { ...options, signal: controller.signal } : options);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const LOCAL_INBOX_KEY = 'ct_reservas_bandeja';

function extractFormDataValue(formData, key, fallback = '') {
  try {
    if (formData && typeof formData.get === 'function') {
      const val = formData.get(key);
      if (val != null && String(val).trim() !== '') return String(val).trim();
    }
  } catch (_) {}
  return fallback;
}

export function appendLocalBookingInbox({ payload, formData, channel = 'formbase', serverRef = '' }) {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LOCAL_INBOX_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    const nowIso = new Date().toISOString();
    const ref =
      String(serverRef || '').trim() ||
      `CT-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const entry = {
      id: `loc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      referencia: ref,
      fecha: String(payload?.fecha || extractFormDataValue(formData, 'fecha')),
      turno: String(payload?.turno || extractFormDataValue(formData, 'turno', 'cena')),
      hora: String(payload?.hora || extractFormDataValue(formData, 'hora')),
      zona: String(payload?.zona || extractFormDataValue(formData, 'zona', 'sala')),
      personas: Number(payload?.personas || extractFormDataValue(formData, 'personas', '2')) || 2,
      modo: String(payload?.modo || 'mesa'),
      arroz_apartado: Boolean(payload?.arroz_apartado),
      nombre: String(payload?.nombre || extractFormDataValue(formData, 'nombre')),
      telefono: String(payload?.telefono || extractFormDataValue(formData, 'telefono')),
      email: String(payload?.email || extractFormDataValue(formData, 'email')),
      notas: String(payload?.notas || extractFormDataValue(formData, 'notas')),
      lang: String(payload?.lang || extractFormDataValue(formData, 'idioma', 'ca')),
      origen: String(extractFormDataValue(formData, 'origen', 'reservar.html')),
      estado: 'pendiente',
      canal: channel,
      created_at: nowIso,
    };
    safeList.unshift(entry);
    localStorage.setItem(LOCAL_INBOX_KEY, JSON.stringify(safeList.slice(0, 200)));
    return entry;
  } catch (_) {
    return null;
  }
}

async function sendBestEffortFormbaseMirror({
  formbaseEndpoint,
  formData,
  serverRef = '',
  fetchImpl = fetchWithTimeout,
  maxWaitMs = 1500,
}) {
  const endpoint = String(formbaseEndpoint || '').trim();
  if (!/^https:\/\//i.test(endpoint) || !formData) return 'skipped';

  try {
    if (typeof formData.append === 'function') {
      const hasFn = typeof formData.has === 'function';
      if (serverRef && (!hasFn || !formData.has('referencia'))) {
        formData.append('referencia', String(serverRef));
      }
      if (!hasFn || !formData.has('origen_entrega')) {
        formData.append('origen_entrega', 'supabase+formbase');
      }
    }
  } catch (_) {}

  let timer = null;
  try {
    const mirrorPromise = Promise.resolve(
      fetchImpl(
        endpoint,
        {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' },
          keepalive: true,
        },
        2500
      )
    )
      .then((res) => (res && res.ok ? 'sent' : 'queued'))
      .catch(() => 'queued');

    const timeoutPromise = new Promise((resolve) => {
      timer = setTimeout(() => resolve('queued'), maxWaitMs);
    });

    return await Promise.race([mirrorPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Sends a reservation request:
 * 1. If reservasApiEndpoint (e.g. Supabase Edge Function) is configured, tries JSON API first.
 *    - Returns `{ channel: 'api', ok: true, data, emailMirror }` on 2xx AND triggers a best-effort
 *      non-blocking backup copy to Formbase so the restaurant always receives an email notification.
 *    - Propagates 409 (slot full) or 429 (rate limit) as authoritative errors without silently duplicating.
 *    - Falls back to Formbase on network/5xx/404 failure or when unconfigured.
 * 2. Sends FormData to Formbase (`formbaseEndpoint`) as default reliable transport.
 */
export async function submitReservationRequest({
  payload,
  formData,
  formbaseEndpoint,
  reservasApiEndpoint = '',
  supabaseAnonKey = '',
  mirrorFormbaseOnApiSuccess = true,
  fetchImpl = fetchWithTimeout,
}) {
  const apiUrl = String(reservasApiEndpoint || '').trim();
  const isApiEnabled = /^https:\/\//i.test(apiUrl) && !/^https:\/\/supabase\.co\/?$/i.test(apiUrl);
  const safeAnonKey =
    typeof supabaseAnonKey === 'string' && supabaseAnonKey.trim().length > 10 && !/^sb_secret_/i.test(supabaseAnonKey.trim())
      ? supabaseAnonKey.trim()
      : '';

  if (isApiEnabled && payload && typeof payload === 'object') {
    const apiHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Prefer: 'return=minimal',
    };
    if (safeAnonKey && /\.supabase\.co\//i.test(apiUrl)) {
      apiHeaders.apikey = safeAnonKey;
      apiHeaders.Authorization = `Bearer ${safeAnonKey}`;
    }
    let apiRes = null;
    try {
      apiRes = await fetchImpl(apiUrl, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify(payload),
      });
    } catch (_) {
      apiRes = null;
    }

    if (apiRes) {
      if (apiRes.ok) {
        let data = {};
        try {
          data = await apiRes.json();
        } catch (_) {}
        const serverRef = data?.referencia || data?.reference || '';
        appendLocalBookingInbox({
          payload,
          formData,
          channel: 'supabase',
          serverRef,
        });
        const emailMirror = mirrorFormbaseOnApiSuccess
          ? await sendBestEffortFormbaseMirror({
              formbaseEndpoint,
              formData,
              serverRef,
              fetchImpl,
            })
          : 'skipped';
        return { channel: 'api', ok: true, data, emailMirror };
      }
      if (apiRes.status === 409 || apiRes.status === 429) {
        const err = new Error(apiRes.status === 409 ? 'SLOT_FULL' : 'RATE_LIMITED');
        err.status = apiRes.status;
        throw err;
      }
    }
  }

  const res = await fetchImpl(formbaseEndpoint, {
    method: 'POST',
    body: formData,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    const err = new Error('FORMBASE_ERROR');
    err.status = res.status;
    throw err;
  }
  appendLocalBookingInbox({ payload, formData, channel: 'formbase' });
  return { channel: 'formbase', ok: true, data: {} };
}
