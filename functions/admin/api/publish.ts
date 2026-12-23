/* Can Trencadis — Cloudflare Pages Function: POST /admin/api/publish (fail-closed GitHub publisher) */

interface Env {
  ADMIN_BASIC_AUTH?: string;
  GITHUB_PUBLISH_TOKEN?: string;
  GITHUB_REPO_OWNER?: string;
  GITHUB_REPO_NAME?: string;
  GITHUB_BRANCH?: string;
}

interface PagesFunctionContext<E> {
  request: Request;
  env: E;
  next: () => Promise<Response>;
}

type PagesFunction<E> = (context: PagesFunctionContext<E>) => Response | Promise<Response>;

const CANONICAL_PATH = 'assets/data/contenido.json';
const DERIVED_MENU_PATH = 'public/data/menu.json';
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB safety limit
const MAX_IMAGES_PER_COMMIT = 10;
const MAX_IMAGE_BYTES = 250 * 1024; // 250 KB per WebP image
const ALLOWED_IMAGE_PATH_RE = /^public\/assets\/img\/platos\/[a-z0-9][a-z0-9-]{0,79}\.webp$/;
const STRICT_BASE64_RE = /^[A-Za-z0-9+/]+=*$/;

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
  image?: string;
  hasPhoto?: boolean;
  [key: string]: unknown;
}

interface ValidatedUploadImage {
  path: string;
  base64: string;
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

async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const ha = await crypto.subtle.digest('SHA-256', enc.encode(String(a)));
  const hb = await crypto.subtle.digest('SHA-256', enc.encode(String(b)));
  const ua = new Uint8Array(ha);
  const ub = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < ua.length; i += 1) {
    diff |= ua[i] ^ ub[i];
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
    { 'WWW-Authenticate': 'Basic realm="Admin Can Trencadis", charset="UTF-8"' }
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

function validateUploadImages(raw: unknown): { ok: true; value: ValidatedUploadImage[] } | { ok: false; error: string } {
  if (raw === undefined || raw === null) {
    return { ok: true, value: [] };
  }
  if (!Array.isArray(raw)) {
    return { ok: false, error: 'El campo "images" debe ser una lista.' };
  }
  if (raw.length > MAX_IMAGES_PER_COMMIT) {
    return { ok: false, error: `Máximo ${MAX_IMAGES_PER_COMMIT} imágenes por publicación.` };
  }
  const seenPaths = new Set<string>();
  const validated: ValidatedUploadImage[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (!isPlainObject(entry)) {
      return { ok: false, error: `La imagen #${i + 1} no es válida.` };
    }
    const imgPath = typeof entry.path === 'string' ? entry.path.trim() : '';
    if (!ALLOWED_IMAGE_PATH_RE.test(imgPath)) {
      return { ok: false, error: `Ruta de imagen no permitida: "${imgPath}". Solo se admite public/assets/img/platos/<slug>.webp.` };
    }
    if (seenPaths.has(imgPath)) {
      return { ok: false, error: `Ruta de imagen duplicada: "${imgPath}".` };
    }
    seenPaths.add(imgPath);

    let b64 = typeof entry.base64 === 'string' ? entry.base64.trim() : '';
    if (b64.startsWith('data:image/webp;base64,')) {
      b64 = b64.slice('data:image/webp;base64,'.length);
    }
    if (!b64 || !STRICT_BASE64_RE.test(b64) || b64.length % 4 !== 0) {
      return { ok: false, error: `Contenido base64 inválido para "${imgPath}".` };
    }
    let decoded = '';
    try {
      decoded = atob(b64);
    } catch {
      return { ok: false, error: `No se pudo decodificar base64 para "${imgPath}".` };
    }
    if (decoded.length < 16 || decoded.length > MAX_IMAGE_BYTES) {
      return { ok: false, error: `La imagen "${imgPath}" supera el límite de 250 KB o está corrupta.` };
    }
    // Verify WebP container magic bytes: "RIFF" (0..3) and "WEBP" (8..11)
    if (
      decoded.slice(0, 4) !== 'RIFF' ||
      decoded.slice(8, 12) !== 'WEBP'
    ) {
      return { ok: false, error: `El archivo "${imgPath}" no es una imagen WebP válida.` };
    }
    validated.push({ path: imgPath, base64: b64 });
  }
  return { ok: true, value: validated };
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
      prev && item.categoria === 'pica' && prev.catId === 'ous'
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

function sanitizeMenuItemsForCommit(items: DishItem[]): DishItem[] {
  return items.map((item) => {
    const clean = { ...item };
    if (typeof clean.image === 'string' && /^data:/i.test(clean.image.trim())) {
      clean.image = '';
      clean.hasPhoto = false;
    }
    return clean;
  });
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

interface GitHubTreeEntry {
  path: string;
  mode: '100644';
  type: 'blob';
  sha: string;
}

async function githubFetchJson(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Can-Trencadis-Admin-Publish',
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const status = res.status === 409 ? 409 : 500;
    return {
      ok: false,
      status,
      error: `Error GitHub API (HTTP ${res.status})${errText ? ': ' + errText.slice(0, 180) : ''}`,
    };
  }
  const data = (await res.json()) as Record<string, unknown>;
  return { ok: true, data };
}

async function githubCommitFilesAtomic(
  owner: string,
  repo: string,
  branch: string,
  token: string,
  files: Array<{ path: string; content: string; encoding: 'utf-8' | 'base64' }>,
  commitMessage: string
): Promise<{ ok: true; commitUrl: string; sha: string } | { ok: false; status: number; error: string }> {
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const refRes = await githubFetchJson(`${base}/git/ref/heads/${encodeURIComponent(branch)}`, token);
  if (!refRes.ok) return refRes;
  const refObj = refRes.data.object as { sha?: string } | undefined;
  const headCommitSha = refObj?.sha || '';
  if (!headCommitSha) return { ok: false, status: 500, error: 'GitHub no devolvió HEAD SHA de la rama.' };

  const headCommitRes = await githubFetchJson(`${base}/git/commits/${encodeURIComponent(headCommitSha)}`, token);
  if (!headCommitRes.ok) return headCommitRes;
  const treeObj = headCommitRes.data.tree as { sha?: string } | undefined;
  const baseTreeSha = treeObj?.sha || '';
  if (!baseTreeSha) return { ok: false, status: 500, error: 'GitHub no devolvió SHA del árbol base.' };

  const treeEntries: GitHubTreeEntry[] = [];
  for (const f of files) {
    const blobRes = await githubFetchJson(`${base}/git/blobs`, token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ content: f.content, encoding: f.encoding }),
    });
    if (!blobRes.ok) return blobRes;
    const blobSha = typeof blobRes.data.sha === 'string' ? blobRes.data.sha : '';
    if (!blobSha) return { ok: false, status: 500, error: `No se pudo crear blob para ${f.path}.` };
    treeEntries.push({ path: f.path, mode: '100644', type: 'blob', sha: blobSha });
  }

  const newTreeRes = await githubFetchJson(`${base}/git/trees`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ base_tree: baseTreeSha, tree: treeEntries }),
  });
  if (!newTreeRes.ok) return newTreeRes;
  const newTreeSha = typeof newTreeRes.data.sha === 'string' ? newTreeRes.data.sha : '';
  if (!newTreeSha) return { ok: false, status: 500, error: 'GitHub no devolvió SHA del nuevo árbol.' };

  const newCommitRes = await githubFetchJson(`${base}/git/commits`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      message: commitMessage,
      tree: newTreeSha,
      parents: [headCommitSha],
    }),
  });
  if (!newCommitRes.ok) return newCommitRes;
  const newCommitSha = typeof newCommitRes.data.sha === 'string' ? newCommitRes.data.sha : '';
  if (!newCommitSha) return { ok: false, status: 500, error: 'GitHub no devolvió SHA del nuevo commit.' };

  const updateRefRes = await githubFetchJson(`${base}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ sha: newCommitSha, force: false }),
  });
  if (!updateRefRes.ok) return updateRefRes;

  return {
    ok: true,
    sha: newCommitSha,
    commitUrl: typeof newCommitRes.data.html_url === 'string' ? newCommitRes.data.html_url : '',
  };
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  // 1. Fail-closed HTTP Basic Auth (defense in depth alongside _middleware.ts)
  const expectedAuth = (env.ADMIN_BASIC_AUTH || '').trim();
  if (!expectedAuth || !expectedAuth.includes(':')) {
    return unauthorized('Admin authentication is not configured (set ADMIN_BASIC_AUTH in Cloudflare Pages env).');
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
  if (!(await timingSafeEqualStr(decoded, expectedAuth))) {
    return unauthorized('Invalid credentials.');
  }

  // 2. Same-origin check when Origin header is present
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

  // 3. Required GitHub environment variables (fail-closed, never log values)
  const token = (env.GITHUB_PUBLISH_TOKEN || '').trim();
  const owner = (env.GITHUB_REPO_OWNER || '').trim();
  const repo = (env.GITHUB_REPO_NAME || '').trim();
  const branch = (env.GITHUB_BRANCH || 'main').trim() || 'main';

  const missingVars: string[] = [];
  if (!token) missingVars.push('GITHUB_PUBLISH_TOKEN');
  if (!owner) missingVars.push('GITHUB_REPO_OWNER');
  if (!repo) missingVars.push('GITHUB_REPO_NAME');
  if (missingVars.length > 0) {
    return jsonResponse(
      { ok: false, error: `Faltan variables de entorno en Cloudflare Pages: ${missingVars.join(', ')}.` },
      500
    );
  }

  // 4. Parse & bound request body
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

  // 5A. Publish from /admin.html (full contenido.json — 1 commit)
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

  // 5B. Publish from /admin/menu/ (atomic single commit when images present, else 2-step PUT)
  const itemsValidation = validateMenuItems(payload.items);
  if (!itemsValidation.ok) {
    return jsonResponse({ ok: false, error: itemsValidation.error }, 400);
  }
  const imagesValidation = validateUploadImages(payload.images);
  if (!imagesValidation.ok) {
    return jsonResponse({ ok: false, error: imagesValidation.error }, 400);
  }
  const cleanItems = sanitizeMenuItemsForCommit(itemsValidation.value);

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

  const mergedContenido = mergeMenuItemsIntoContenido(currentContenido, cleanItems);
  const mergedValidation = validateContenidoDoc(mergedContenido);
  if (!mergedValidation.ok) {
    return jsonResponse({ ok: false, error: mergedValidation.error }, 400);
  }

  const menuFormatted = `${JSON.stringify(cleanItems, null, 2)}\n`;
  const contenidoFormatted = `${JSON.stringify(mergedValidation.value, null, 2)}\n`;

  if (imagesValidation.value.length > 0) {
    const commitFiles: Array<{ path: string; content: string; encoding: 'utf-8' | 'base64' }> = [
      { path: DERIVED_MENU_PATH, content: menuFormatted, encoding: 'utf-8' },
      { path: CANONICAL_PATH, content: contenidoFormatted, encoding: 'utf-8' },
      ...imagesValidation.value.map((img) => ({
        path: img.path,
        content: img.base64,
        encoding: 'base64' as const,
      })),
    ];
    const atomicRes = await githubCommitFilesAtomic(
      owner,
      repo,
      branch,
      token,
      commitFiles,
      `chore(menu): actualizar carta y ${imagesValidation.value.length} foto(s) — ${dateLabel} — Admin`
    );
    if (!atomicRes.ok) {
      return jsonResponse({ ok: false, error: atomicRes.error }, atomicRes.status);
    }
    return jsonResponse(
      {
        ok: true,
        target: 'menu',
        files: commitFiles.map((f) => f.path),
        dishCount: cleanItems.length,
        imageCount: imagesValidation.value.length,
        commitSha: atomicRes.sha,
        commitUrl: atomicRes.commitUrl,
        message: 'Publicado. La web pública y las nuevas fotos se actualizarán en unos 30 segundos',
      },
      200
    );
  }

  const currentMenuRes = await githubGetFile(owner, repo, branch, DERIVED_MENU_PATH, token);
  if (!currentMenuRes.ok) {
    return jsonResponse({ ok: false, error: currentMenuRes.error }, currentMenuRes.status);
  }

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
      dishCount: cleanItems.length,
      imageCount: 0,
      commitSha: contenidoPut.sha,
      commitUrl: contenidoPut.commitUrl,
      message: 'Publicado. La web pública se actualizará en unos 30 segundos',
    },
    200
  );
};
