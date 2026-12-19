/* Can Trencadis — Modular Booking API Client & RFC 5545 Calendar (.ics) Helper */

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

/**
 * Sends a reservation request:
 * 1. If reservasApiEndpoint (e.g. Supabase Edge Function) is configured, tries JSON API first.
 *    - Returns `{ channel: 'supabase', ok: true, data }` on 2xx.
 *    - Propagates 409 (slot full) or 429 (rate limit) as authoritative errors without silently duplicating.
 *    - Falls back to Formbase on network/5xx failure or when unconfigured.
 * 2. Sends FormData to Formbase (`formbaseEndpoint`) as default reliable transport.
 */
export async function submitReservationRequest({
  payload,
  formData,
  formbaseEndpoint,
  reservasApiEndpoint = '',
  fetchImpl = fetchWithTimeout,
}) {
  const apiUrl = String(reservasApiEndpoint || '').trim();
  const isApiEnabled = /^https:\/\//i.test(apiUrl) && !/^https:\/\/supabase\.co\/?$/i.test(apiUrl);

  if (isApiEnabled && payload && typeof payload === 'object') {
    let apiRes = null;
    try {
      apiRes = await fetchImpl(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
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
        return { channel: 'api', ok: true, data };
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
  return { channel: 'formbase', ok: true, data: {} };
}
