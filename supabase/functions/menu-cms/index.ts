// Supabase Edge Function: Admin Menu CMS API (RBAC owner/marketing/sala, bulk-update, DELETE, audit log)
// Deploy with: supabase functions deploy menu-cms

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://cantrencadis.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
};

const userRateMap = new Map<string, { count: number; resetAt: number }>();

function checkUserRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = userRateMap.get(userId);
  if (!entry || entry.resetAt < now) {
    userRateMap.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 120) return false;
  entry.count += 1;
  return true;
}

function sanitizeText(val: unknown, maxLen = 400): string {
  return String(val ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function normalizeRole(rawRole: unknown): 'owner' | 'marketing' | 'sala' | '' {
  const role = String(rawRole || '').toLowerCase();
  if (role === 'admin' || role === 'owner') return 'owner';
  if (role === 'marketing') return 'marketing';
  if (role === 'sala') return 'sala';
  return '';
}

function jsonResponse(body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', ...extraHeaders },
  });
}

function buildItemPayload(raw: Record<string, unknown>, id: string, actor: string) {
  const precio = Number(raw.precio);
  if (!Number.isFinite(precio) || precio < 0 || precio > 999) {
    throw new Error('INVALID_PRICE');
  }
  const precioAnterior =
    raw.precio_anterior !== null && raw.precio_anterior !== undefined && raw.precio_anterior !== ''
      ? Number(raw.precio_anterior)
      : null;
  if (precioAnterior !== null && (!Number.isFinite(precioAnterior) || precioAnterior < 0 || precioAnterior > 999)) {
    throw new Error('INVALID_OLD_PRICE');
  }

  return {
    id,
    nombre: sanitizeText(raw.nombre, 140),
    nombre_es: sanitizeText(raw.nombre_es, 140) || null,
    nombre_en: sanitizeText(raw.nombre_en, 140) || null,
    precio: Number(precio.toFixed(2)),
    precio_anterior: precioAnterior !== null ? Number(precioAnterior.toFixed(2)) : null,
    rebaja_activa: Boolean(raw.rebaja_activa),
    rebaja_inicio: raw.rebaja_inicio ? String(raw.rebaja_inicio) : null,
    rebaja_fin: raw.rebaja_fin ? String(raw.rebaja_fin) : null,
    descripcion: sanitizeText(raw.descripcion, 500),
    descripcion_es: sanitizeText(raw.descripcion_es, 500) || null,
    descripcion_en: sanitizeText(raw.descripcion_en, 500) || null,
    ingredientes: Array.isArray(raw.ingredientes) ? raw.ingredientes.slice(0, 30) : [],
    alergenos: Array.isArray(raw.alergenos) ? raw.alergenos.slice(0, 14) : [],
    dietas: Array.isArray(raw.dietas) ? raw.dietas.slice(0, 10) : [],
    glb: raw.glb ? sanitizeText(raw.glb, 32) : null,
    zona: sanitizeText(raw.zona || 'cocina', 32),
    categoria: sanitizeText(raw.categoria || 'pica', 32),
    image: sanitizeText(raw.image || './assets/img/plato-estrella.webp', 260),
    personalizable: raw.personalizable !== undefined ? Boolean(raw.personalizable) : true,
    agotado: Boolean(raw.agotado),
    destacado: Boolean(raw.destacado),
    extras: Array.isArray(raw.extras) ? raw.extras.slice(0, 10) : [],
    quitar: Array.isArray(raw.quitar) ? raw.quitar.slice(0, 15) : [],
    updated_at: new Date().toISOString(),
    updated_by: actor,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  if (req.method === 'GET') {
    const pub = createClient(supabaseUrl, anonKey);
    const { data, error } = await pub.from('menu_items').select('*').order('categoria');
    if (error) {
      console.error('[menu-cms] GET error:', error);
      return jsonResponse({ error: 'Unable to fetch menu' }, 500);
    }
    return jsonResponse({ items: data || [] }, 200, { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60' });
  }

  if (!['PUT', 'POST', 'DELETE'].includes(req.method)) {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: userRes, error: authErr } = await adminClient.auth.getUser(token);
  const user = userRes?.user;
  const role = normalizeRole(user?.app_metadata?.role);

  if (authErr || !user || !role) {
    return jsonResponse({ error: 'Forbidden: authorized staff role required' }, 403);
  }

  if (!checkUserRateLimit(user.id)) {
    return jsonResponse({ error: 'Rate limit exceeded' }, 429);
  }

  const actor = user.email || user.id;
  const isEditor = role === 'owner' || role === 'marketing';

  try {
    const url = new URL(req.url);

    // DELETE single item (owner / marketing only)
    if (req.method === 'DELETE') {
      if (!isEditor) {
        return jsonResponse({ error: 'Forbidden: owner or marketing role required to delete dishes' }, 403);
      }
      const id = sanitizeText(url.searchParams.get('id'), 64);
      if (!id || !/^[a-z0-9-]+$/i.test(id)) {
        return jsonResponse({ error: 'Invalid dish id' }, 400);
      }
      const { data: prevRow } = await adminClient.from('menu_items').select('*').eq('id', id).maybeSingle();
      if (!prevRow) {
        return jsonResponse({ error: 'Dish not found' }, 404);
      }
      const { error: delErr } = await adminClient.from('menu_items').delete().eq('id', id);
      if (delErr) throw delErr;

      await adminClient.from('menu_audit').insert({
        item_id: id,
        action: 'delete',
        prev_data: prevRow,
        next_data: null,
        user_email: actor,
      });

      return jsonResponse({ ok: true, deleted: id }, 200);
    }

    const body = await req.json();

    // POST bulk-update (owner / marketing only)
    if (req.method === 'POST' && body && body.action === 'bulk-update' && Array.isArray(body.items)) {
      if (!isEditor) {
        return jsonResponse({ error: 'Forbidden: owner or marketing role required for bulk updates' }, 403);
      }
      if (body.items.length === 0 || body.items.length > 200) {
        return jsonResponse({ error: 'Batch size must be between 1 and 200 items' }, 400);
      }

      const batch = [];
      for (const rawItem of body.items) {
        const itemId = sanitizeText(rawItem?.id, 64);
        if (!itemId || !/^[a-z0-9-]+$/i.test(itemId)) {
          return jsonResponse({ error: `Invalid dish id in batch: ${itemId}` }, 400);
        }
        batch.push(buildItemPayload(rawItem, itemId, actor));
      }

      const { error: bulkErr } = await adminClient.from('menu_items').upsert(batch, { onConflict: 'id' });
      if (bulkErr) throw bulkErr;

      const auditAction = body.source === 'import' ? 'import' : 'bulk_price';
      await adminClient.from('menu_audit').insert({
        item_id: 'batch',
        action: auditAction,
        prev_data: null,
        next_data: { count: batch.length, source: body.source || 'bulk' },
        user_email: actor,
      });

      return jsonResponse({ ok: true, count: batch.length }, 200);
    }

    // Single item PUT / POST
    const id = sanitizeText(url.searchParams.get('id') || body.id, 64);
    if (!id || !/^[a-z0-9-]+$/i.test(id)) {
      return jsonResponse({ error: 'Invalid dish id' }, 400);
    }

    const { data: prevRow } = await adminClient.from('menu_items').select('*').eq('id', id).maybeSingle();

    // Role 'sala' can ONLY toggle agotado / rebaja_activa on existing dishes
    if (role === 'sala') {
      if (!prevRow) {
        return jsonResponse({ error: 'Forbidden: sala role cannot create new dishes' }, 403);
      }
      const patch = {
        agotado: body.agotado !== undefined ? Boolean(body.agotado) : prevRow.agotado,
        rebaja_activa: body.rebaja_activa !== undefined ? Boolean(body.rebaja_activa) : prevRow.rebaja_activa,
        updated_at: new Date().toISOString(),
        updated_by: actor,
      };
      const { error: patchErr } = await adminClient.from('menu_items').update(patch).eq('id', id);
      if (patchErr) throw patchErr;

      await adminClient.from('menu_audit').insert({
        item_id: id,
        action: 'update',
        prev_data: { agotado: prevRow.agotado, rebaja_activa: prevRow.rebaja_activa },
        next_data: patch,
        user_email: actor,
      });

      return jsonResponse({ ok: true, item: { ...prevRow, ...patch } }, 200);
    }

    const payload = buildItemPayload(body, id, actor);
    const { error: upsertErr } = await adminClient.from('menu_items').upsert(payload, { onConflict: 'id' });
    if (upsertErr) throw upsertErr;

    await adminClient.from('menu_audit').insert({
      item_id: id,
      action: prevRow ? 'update' : 'create',
      prev_data: prevRow || null,
      next_data: payload,
      user_email: actor,
    });

    return jsonResponse({ ok: true, item: payload }, 200);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'INVALID_PRICE' || msg === 'INVALID_OLD_PRICE') {
      return jsonResponse({ error: msg }, 400);
    }
    console.error('[menu-cms] Internal error:', err);
    return jsonResponse({ error: 'Unable to update menu at this time' }, 500);
  }
});
