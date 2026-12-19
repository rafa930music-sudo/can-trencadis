/* Can Trencadis — Netlify Edge Function: POST /admin/api/publish (fail-closed GitHub publisher) */

const CANONICAL_PATH = 'assets/data/contenido.json';
const DERIVED_MENU_PATH = 'public/data/menu.json';
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB safety limit

const ALLERGEN_ID_TO_CA_TAG: Record<string, string> = {
  gluten: 'Gluten',
  crustaceos: 'Crustacis',
  huevos: 'Ous',
  pescado: 'Peix',
  cacahuetes: 'Cacauets',
  soja: 'Soja',
  lacteos: 'Làctics',
  frutos_secos: 'Fruits de closca',
  apio: 'Api',
  mostaza: 'Mostassa',
  sesamo: 'Sèsam',
  sulfitos: 'Sulfits',
  altramuces: 'Tramussos',
  moluscos: 'Mol·luscs',
};

const DIET_ID_TO_CA_TAG: Record<string, string> = {
  vegetaria: 'Vegetarià',
  vega: 'Vegà',
  'sense-gluten': 'Sense gluten',
};

const MENU_TO_CONTENIDO_CAT: Record<string, string> = {
  pica: 'pica',
  horta: 'horta',
  ous: 'ous',
  arrossos: 'arrossos',
  carns: 'carns',
  mar: 'mar',
  postres: 'postres',
  'postres-celler': 'postres',
};

interface DishItem {
  id: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  destacado?: boolean;
  signature?: boolean;
  categoria?: string;
  alergenos?: string[];
  dietas?: string[];
  [key: string]: unknown;
}

interface ContenidoCategory {
  id: string;
  categoria?: string;
  subtitulo?: string;
  platos: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

interface ContenidoDoc {
  restaurante: Record<string, unknown>;
  horarios: unknown[];
  menuDia: Record<string, unknown>;
  carta: ContenidoCategory[];
  historia: Record<string, unknown>;
  resenas: unknown[];
  seo: Record<string, unknown>;
  [key: string]: unknown;
}

function getEnv(key: string): string {
  const g = globalThis as unknown as {
    Deno?: { env?: { get(k: string): string | undefined } };
    Netlify?: { env?: { get(k: string): string | undefined } };
  };
  return (g.Deno?.env?.get(key) || g.Netlify?.env?.get(key) || '').trim();
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function jsonResponse(body: Record<string, unknown>, status: number, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Frame-Options': 'DENY',
      ...extraHeaders,
    },
  });
}

function unauthorized(message: string): Response {
  return jsonResponse(
    { ok: false, error: message },
    401,
    { 'WWW-Authenticate': 'Basic realm="Can Trencadis Admin", charset="UTF-8"' }
  );
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUtf8(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function formatCommitDate(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())} UTC`;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function countContenidoDishes(carta: unknown): number {
  if (!Array.isArray(carta)) return 0;
  let total = 0;
  for (const cat of carta) {
    if (isPlainObject(cat) && Array.isArray(cat.platos)) {
      total += cat.platos.length;
    }
  }
  return total;
}

function validateContenidoDoc(doc: unknown): { ok: true; value: ContenidoDoc } | { ok: false; error: string } {
  if (!isPlainObject(doc)) {
    return { ok: false, error: 'El JSON de contenido.json debe ser un objeto válido.' };
  }
  if (!isPlainObject(doc.restaurante) || typeof doc.restaurante.nombre !== 'string' || !doc.restaurante.nombre.trim()) {
    return { ok: false, error: 'Falta el objeto "restaurante" o su campo obligatorio "nombre".' };
  }
  if (!Array.isArray(doc.horarios) || doc.horarios.length === 0) {
    return { ok: false, error: 'El array "horarios" no puede estar vacío.' };
  }
  if (!isPlainObject(doc.menuDia)) {
    return { ok: false, error: 'Falta el objeto "menuDia".' };
  }
  if (!Array.isArray(doc.carta) || doc.carta.length === 0) {
    return { ok: false, error: 'El array "carta" no puede estar vacío.' };
  }
  if (countContenidoDishes(doc.carta) === 0) {
    return { ok: false, error: 'La carta debe contener al menos un plato antes de publicar.' };
  }
  if (!isPlainObject(doc.historia)) {
    return { ok: false, error: 'Falta el objeto "historia".' };
  }
  if (!Array.isArray(doc.resenas)) {
    return { ok: false, error: 'El campo "resenas" debe ser una lista.' };
  }
  if (!isPlainObject(doc.seo)) {
    return { ok: false, error: 'Falta el objeto "seo".' };
  }
  return { ok: true, value: doc as ContenidoDoc };
}

function validateMenuItems(items: unknown): { ok: true; value: DishItem[] } | { ok: false; error: string } {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: 'La lista de platos no puede estar vacía.' };
  }
  const seen = new Set<string>();
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!isPlainObject(item)) {
      return { ok: false, error: `El plato en la posición ${i + 1} no es un objeto válido.` };
    }
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const nombre = typeof item.nombre === 'string' ? item.nombre.trim() : '';
    const precio = Number(item.precio);
    if (!id || !nombre) {
      return { ok: false, error: `El plato en la posición ${i + 1} requiere "id" y "nombre".` };
    }
    if (seen.has(id)) {
      return { ok: false, error: `Se detectó un ID de plato duplicado: "${id}".` };
    }
    seen.add(id);
    if (!Number.isFinite(precio) || precio < 0) {
      return { ok: false, error: `Precio inválido en el plato "${nombre}".` };
    }
  }
  return { ok: true, value: items as DishItem[] };
}

function buildTagsForDish(item: DishItem, existingTags: unknown): string[] {
  const result: string[] = [];
  const pushUnique = (tag: string) => {
    if (tag && !result.includes(tag)) result.push(tag);
  };
  if (Array.isArray(existingTags)) {
    for (const t of existingTags) {
      if (String(t || '').trim().toLowerCase() === 'especialitat de la casa') {
        pushUnique('Especialitat de la casa');
      }
    }
  }
  if (Array.isArray(item.dietas)) {
    for (const d of item.dietas) {
      const mapped = DIET_ID_TO_CA_TAG[String(d || '').trim().toLowerCase()];
      if (mapped) pushUnique(mapped);
    }
  }
  if (Array.isArray(item.alergenos)) {
    for (const a of item.alergenos) {
      const mapped = ALLERGEN_ID_TO_CA_TAG[String(a || '').trim().toLowerCase()];
      if (mapped) pushUnique(mapped);
    }
  }
  return result;
}

function mergeMenuItemsIntoContenido(contenido: ContenidoDoc, items: DishItem[]): ContenidoDoc {
  const nextDoc: ContenidoDoc = JSON.parse(JSON.stringify(contenido));
  const existingById = new Map<string, { catId: string; dish: Record<string, unknown> }>();

  for (const cat of nextDoc.carta) {
    if (!Array.isArray(cat.platos)) continue;
    for (const p of cat.platos) {
      if (p && typeof p.id === 'string') {
        existingById.set(p.id, { catId: cat.id, dish: p });
      }
    }
    cat.platos = [];
  }

  const catById = new Map<string, ContenidoCategory>();
  for (const cat of nextDoc.carta) {
    catById.set(cat.id, cat);
  }
  const fallbackCat = nextDoc.carta[0];

  for (const item of items) {
    const prev = existingById.get(item.id);
    const mappedCatId = MENU_TO_CONTENIDO_CAT[String(item.categoria || '')] || '';
    const targetCatId =
      prev && (item.categoria === 'pica' && prev.catId === 'ous')
        ? 'ous'
        : mappedCatId && catById.has(mappedCatId)
          ? mappedCatId
          : prev && catById.has(prev.catId)
            ? prev.catId
            : fallbackCat.id;

    const mergedDish: Record<string, unknown> = {
      ...(prev ? prev.dish : {}),
      id: item.id,
      nombre: String(item.nombre || '').trim(),
      precio: Number(Number(item.precio || 0).toFixed(2)),
      unidad: prev && typeof prev.dish.unidad === 'string' ? prev.dish.unidad : '',
      descripcion: typeof item.descripcion === 'string' ? item.descripcion : String(prev?.dish.descripcion || ''),
      destacado: typeof item.destacado === 'boolean' ? item.destacado : Boolean(prev?.dish.destacado),
      tags: buildTagsForDish(item, prev?.dish.tags),
    };

    const targetCat = catById.get(targetCatId) || fallbackCat;
    targetCat.platos.push(mergedDish);
  }

  return nextDoc;
}

interface GitHubFileResponse {
  sha: string;
  content?: string;
}

async function githubGetFile(
  owner: string,
  repo: string,
  branch: string,
  filePath: string,
  token: string
): Promise<{ ok: true; data: GitHubFileResponse } | { ok: false; status: number; error: string }> {
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Can-Trencadis-Admin-Publish',
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const status = res.status === 409 ? 409 : 500;
    return {
      ok: false,
      status,
      error: `No se pudo leer ${filePath} en GitHub (HTTP ${res.status})${errText ? ': ' + errText.slice(0, 180) : ''}`,
    };
  }
  const json = (await res.json()) as GitHubFileResponse;
  if (!json.sha) {
    return { ok: false, status: 500, error: `GitHub no devolvió SHA para ${filePath}.` };
  }
  return { ok: true, data: json };
}

async function githubPutFile(
  owner: string,
  repo: string,
  branch: string,
  filePath: string,
  token: string,
  sha: string,
  contentText: string,
  commitMessage: string
): Promise<{ ok: true; commitUrl: string; sha: string } | { ok: false; status: number; error: string }> {
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json; charset=utf-8',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Can-Trencadis-Admin-Publish',
    },
    body: JSON.stringify({
      message: commitMessage,
      content: utf8ToBase64(contentText),
      sha,
      branch,
    }),
  });
  if (res.status === 409) {
    return {
      ok: false,
      status: 409,
      error: `Conflicto de versión en GitHub al actualizar ${filePath}. Recarga la página e inténtalo de nuevo.`,
    };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return {
      ok: false,
      status: 500,
      error: `Error guardando ${filePath} en GitHub (HTTP ${res.status})${errText ? ': ' + errText.slice(0, 180) : ''}`,
    };
  }
  const payload = (await res.json()) as { commit?: { html_url?: string; sha?: string } };
  return {
    ok: true,
    commitUrl: payload.commit?.html_url || '',
    sha: payload.commit?.sha || '',
  };
}

export default async function adminPublish(request: Request): Promise<Response> {
  // 1. Method guard
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Método no permitido. Usa POST.' }, 405, { Allow: 'POST' });
  }

  // 2. Fail-closed HTTP Basic Auth (same logic as admin-auth.ts)
  const expectedAuth = getEnv('ADMIN_BASIC_AUTH');
  if (!expectedAuth || !expectedAuth.includes(':')) {
    return unauthorized('Admin authentication is not configured (set ADMIN_BASIC_AUTH in Netlify env).');
  }
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Basic ')) {
    return unauthorized('Authentication required.');
  }
  let decoded = '';
  try {
    decoded = atob(authHeader.slice(6).trim());
  } catch {
    return unauthorized('Invalid credentials.');
  }
  if (!timingSafeEqualStr(decoded, expectedAuth)) {
    return unauthorized('Invalid credentials.');
  }

  // 3. Same-origin check when Origin header is present
  const originHeader = request.headers.get('origin');
  if (originHeader) {
    try {
      const reqUrl = new URL(request.url);
      const originUrl = new URL(originHeader);
      if (originUrl.host !== reqUrl.host) {
        return jsonResponse({ ok: false, error: 'Origen no autorizado.' }, 403);
      }
    } catch {
      return jsonResponse({ ok: false, error: 'Origen inválido.' }, 400);
    }
  }

  // 4. Required GitHub environment variables (fail-closed, never log values)
  const token = getEnv('GITHUB_PUBLISH_TOKEN');
  const owner = getEnv('GITHUB_REPO_OWNER');
  const repo = getEnv('GITHUB_REPO_NAME');
  const branch = getEnv('GITHUB_BRANCH') || 'main';

  const missingVars: string[] = [];
  if (!token) missingVars.push('GITHUB_PUBLISH_TOKEN');
  if (!owner) missingVars.push('GITHUB_REPO_OWNER');
  if (!repo) missingVars.push('GITHUB_REPO_NAME');
  if (missingVars.length > 0) {
    return jsonResponse(
      { ok: false, error: `Faltan variables de entorno en Netlify: ${missingVars.join(', ')}.` },
      500
    );
  }

  // 5. Parse & bound request body
  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'El cuerpo supera el límite máximo permitido (2 MB).' }, 400);
  }

  let bodyRaw = '';
  try {
    bodyRaw = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: 'No se pudo leer el cuerpo de la petición.' }, 400);
  }
  if (bodyRaw.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'El cuerpo supera el límite máximo permitido (2 MB).' }, 400);
  }

  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(bodyRaw);
    if (!isPlainObject(parsed)) {
      return jsonResponse({ ok: false, error: 'El cuerpo JSON debe ser un objeto.' }, 400);
    }
    payload = parsed;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido.' }, 400);
  }

  const dateLabel = formatCommitDate();
  const commitMessage = `chore(menu): actualizar carta — ${dateLabel} — Admin`;
  const target = payload.target === 'menu' ? 'menu' : 'contenido';

  // 6A. Publish from /admin.html (full contenido.json)
  if (target === 'contenido') {
    const candidate = payload.data !== undefined ? payload.data : payload;
    const validation = validateContenidoDoc(candidate);
    if (!validation.ok) {
      return jsonResponse({ ok: false, error: validation.error }, 400);
    }

    const current = await githubGetFile(owner, repo, branch, CANONICAL_PATH, token);
    if (!current.ok) {
      return jsonResponse({ ok: false, error: current.error }, current.status);
    }

    const formatted = `${JSON.stringify(validation.value, null, 2)}\n`;
    const updated = await githubPutFile(owner, repo, branch, CANONICAL_PATH, token, current.data.sha, formatted, commitMessage);
    if (!updated.ok) {
      return jsonResponse({ ok: false, error: updated.error }, updated.status);
    }

    return jsonResponse(
      {
        ok: true,
        target: 'contenido',
        file: CANONICAL_PATH,
        commitSha: updated.sha,
        commitUrl: updated.commitUrl,
        message: 'Publicado. La web pública se actualizará en unos 30 segundos',
      },
      200
    );
  }

  // 6B. Publish from /admin/menu/ (flat 52-dish array -> sync public/data/menu.json + assets/data/contenido.json)
  const itemsValidation = validateMenuItems(payload.items);
  if (!itemsValidation.ok) {
    return jsonResponse({ ok: false, error: itemsValidation.error }, 400);
  }

  const currentContenidoRes = await githubGetFile(owner, repo, branch, CANONICAL_PATH, token);
  if (!currentContenidoRes.ok) {
    return jsonResponse({ ok: false, error: currentContenidoRes.error }, currentContenidoRes.status);
  }
  if (!currentContenidoRes.data.content) {
    return jsonResponse({ ok: false, error: `GitHub no devolvió el contenido de ${CANONICAL_PATH}.` }, 500);
  }

  let currentContenido: ContenidoDoc;
  try {
    currentContenido = JSON.parse(base64ToUtf8(currentContenidoRes.data.content)) as ContenidoDoc;
  } catch {
    return jsonResponse({ ok: false, error: `No se pudo decodificar ${CANONICAL_PATH} desde GitHub.` }, 500);
  }

  const mergedContenido = mergeMenuItemsIntoContenido(currentContenido, itemsValidation.value);
  const mergedValidation = validateContenidoDoc(mergedContenido);
  if (!mergedValidation.ok) {
    return jsonResponse({ ok: false, error: mergedValidation.error }, 400);
  }

  const currentMenuRes = await githubGetFile(owner, repo, branch, DERIVED_MENU_PATH, token);
  if (!currentMenuRes.ok) {
    return jsonResponse({ ok: false, error: currentMenuRes.error }, currentMenuRes.status);
  }

  // First commit derived menu.json with [skip ci] so all rich fields (rebajas, agotados, ES/EN) survive sync:menu
  const menuFormatted = `${JSON.stringify(itemsValidation.value, null, 2)}\n`;
  const menuPut = await githubPutFile(
    owner,
    repo,
    branch,
    DERIVED_MENU_PATH,
    token,
    currentMenuRes.data.sha,
    menuFormatted,
    `chore(menu): sincronizar precios y estados — ${dateLabel} — Admin [skip ci]`
  );
  if (!menuPut.ok) {
    return jsonResponse({ ok: false, error: menuPut.error }, menuPut.status);
  }

  // Second commit updates canonical contenido.json and triggers the single Netlify build (sync:menu && build)
  const contenidoFormatted = `${JSON.stringify(mergedValidation.value, null, 2)}\n`;
  const contenidoPut = await githubPutFile(
    owner,
    repo,
    branch,
    CANONICAL_PATH,
    token,
    currentContenidoRes.data.sha,
    contenidoFormatted,
    commitMessage
  );
  if (!contenidoPut.ok) {
    return jsonResponse({ ok: false, error: contenidoPut.error }, contenidoPut.status);
  }

  return jsonResponse(
    {
      ok: true,
      target: 'menu',
      files: [DERIVED_MENU_PATH, CANONICAL_PATH],
      dishCount: itemsValidation.value.length,
      commitSha: contenidoPut.sha,
      commitUrl: contenidoPut.commitUrl,
      message: 'Publicado. La web pública se actualizará en unos 30 segundos',
    },
    200
  );
}
