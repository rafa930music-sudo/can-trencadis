// Supabase Edge Function: Direct reservations with capacity verification, rate limiting, and ICS confirmation email
// Deploy with: supabase functions deploy reservas

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://cantrencadis.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SHIFT_SLOTS: Record<'comida' | 'cena', string[]> = {
  comida: ['13:00', '13:30', '14:00', '14:30', '15:00'],
  cena: ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'],
};

const ipRateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ipHash: string): boolean {
  const now = Date.now();
  const entry = ipRateMap.get(ipHash);
  if (!entry || entry.resetAt < now) {
    ipRateMap.set(ipHash, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 6) return false;
  entry.count += 1;
  return true;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function formatIcsDate(dateStr: string, timeStr: string, addMinutes: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, hh, mm + addMinutes, 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(
    dt.getUTCHours()
  )}${pad(dt.getUTCMinutes())}00`;
}

function escapeIcsText(input: string): string {
  return String(input || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function getMadridTodayIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

function isMadridMondayIso(dateStr: string): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
  }).format(dt);
  return weekday === 'Mon';
}

function generateBookingRef(): string {
  const arr = new Uint16Array(1);
  crypto.getRandomValues(arr);
  const num = 1000 + (arr[0] % 9000);
  return `CT-${num}`;
}

function buildIcsAttachment(ref: string, fecha: string, hora: string, personas: number, zona: string): string {
  const start = formatIcsDate(fecha, hora, 0);
  const end = formatIcsDate(fecha, hora, 90);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Can Trencadis//Barcelona//ES',
    'BEGIN:VEVENT',
    `UID:${ref}-${start}@cantrencadis.com`,
    `DTSTART;TZID=Europe/Madrid:${start}`,
    `DTEND;TZID=Europe/Madrid:${end}`,
    `SUMMARY:${escapeIcsText(`Can Trencadis · ${personas} pax (${zona})`)}`,
    'LOCATION:Rambla del Poblenou\\, 88\\, 08005 Barcelona',
    `DESCRIPTION:${escapeIcsText(`Reserva confirmada Ref ${ref}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  try {
    const rawIp = req.headers.get('x-forwarded-for') || 'unknown';
    const ipHash = await sha256Hex(rawIp);
    if (!checkRateLimit(ipHash)) {
      return new Response(JSON.stringify({ error: 'Too many requests' }), {
        status: 429,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const fecha = String(body.fecha || '').trim();
    const turno = body.turno === 'comida' ? 'comida' : 'cena';
    const hora = String(body.hora || '').trim();
    const zona = ['sala', 'terrassa', 'barra'].includes(body.zona) ? String(body.zona) : 'sala';
    const personas = Number(body.personas || 2);
    const modo = body.modo === 'encargo' ? 'encargo' : 'mesa';
    const nombre = String(body.nombre || '').trim().slice(0, 80);
    const telefono = String(body.telefono || '').trim().slice(0, 24);
    const email = body.email ? String(body.email).trim().slice(0, 120) : null;
    const notas = body.notas ? String(body.notas).trim().slice(0, 500) : null;
    const lang = ['ca', 'es', 'en'].includes(body.lang) ? String(body.lang) : 'ca';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < getMadridTodayIso()) {
      return new Response(JSON.stringify({ error: 'Invalid or past date' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    if (isMadridMondayIso(fecha)) {
      return new Response(JSON.stringify({ error: 'Closed on Mondays' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    if (!SHIFT_SLOTS[turno].includes(hora)) {
      return new Response(JSON.stringify({ error: 'Invalid slot' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: 'Invalid email' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    if (nombre.length < 2 || telefono.replace(/\D/g, '').length < 9 || personas < 1 || personas > 12) {
      return new Response(JSON.stringify({ error: 'Invalid reservation fields' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const referencia =
      typeof body.referencia === 'string' && /^CT-\d{4}$/.test(body.referencia)
        ? body.referencia
        : generateBookingRef();

    const { data: rpcResult, error: rpcErr } = await supabase.rpc('crear_reserva_atomica', {
      p_referencia: referencia,
      p_fecha: fecha,
      p_turno: turno,
      p_hora: hora,
      p_zona: zona,
      p_personas: personas,
      p_modo: modo,
      p_arroz_apartado: Boolean(body.arroz_apartado),
      p_nombre: nombre,
      p_telefono: telefono,
      p_email: email,
      p_notas: notas,
      p_lang: lang,
      p_ip_hash: ipHash,
    });

    if (rpcErr) throw rpcErr;

    if (!rpcResult || !rpcResult.ok) {
      const code = String(rpcResult?.code || 'INVALID_SLOT');
      if (code === 'SLOT_FULL') {
        return new Response(
          JSON.stringify({
            error: 'No availability for this time slot',
            code: 'SLOT_FULL',
            plazas_libres: rpcResult?.plazas_libres ?? 0,
          }),
          {
            status: 409,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          }
        );
      }
      if (code === 'CLOSED_DAY') {
        return new Response(
          JSON.stringify({ error: 'Restaurant is closed on this date or shift', code: 'CLOSED_DAY' }),
          {
            status: 422,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          }
        );
      }
      return new Response(JSON.stringify({ error: 'Invalid reservation slot', code: 'INVALID_SLOT' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (resendKey) {
      const notifyEmail = Deno.env.get('RESTAURANT_NOTIFICATION_EMAIL') || 'hola@cantrencadis.com';
      const emailTasks: Promise<Response>[] = [];

      if (email) {
        const icsContent = buildIcsAttachment(referencia, fecha, hora, personas, zona);
        emailTasks.push(
          fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'Can Trencadis <reserves@cantrencadis.com>',
              to: [email],
              subject: `Can Trencadis · Reserva ${referencia} (${fecha} · ${hora})`,
              text: `Gràcies, ${nombre}. Hem registrat la teva sol·licitud (${referencia}) per a ${personas} persones el ${fecha} a les ${hora} h (${zona}). Rambla del Poblenou, 88, Barcelona.`,
              attachments: [
                {
                  filename: `Can-Trencadis-${referencia}.ics`,
                  content: encodeBase64Utf8(icsContent),
                },
              ],
            }),
          })
        );
      }

      emailTasks.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Can Trencadis Web <reserves@cantrencadis.com>',
            to: [notifyEmail],
            reply_to: email || undefined,
            subject: `[Nova Reserva] ${referencia} · ${fecha} ${hora} · ${personas} pax (${zona})`,
            text: [
              `Nova reserva confirmada automàticament al web (cantrencadis.com):`,
              `Referència: ${referencia}`,
              `Data: ${fecha} · Torn: ${turno} · Hora: ${hora} h`,
              `Zona: ${zona} · Comensals: ${personas} pax · Mode: ${modo}`,
              `Arròs apartat: ${body.arroz_apartado ? 'Sí' : 'No'}`,
              `Nom: ${nombre}`,
              `Telèfon: ${telefono}`,
              `Email: ${email || '—'}`,
              `Idioma: ${lang}`,
              `Notes: ${notas || '—'}`,
            ].join('\n'),
          }),
        })
      );

      await Promise.allSettled(emailTasks);
    }

    return new Response(
      JSON.stringify({ ok: true, referencia, plazas_libres: rpcResult.plazas_libres ?? null }),
      {
        status: 201,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('[reservas] Internal error:', err);
    return new Response(JSON.stringify({ error: 'Unable to process reservation at this time' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
