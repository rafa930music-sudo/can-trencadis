#!/usr/bin/env node
/* Can Trencadis — Sync derived public/data/menu.json from canonical assets/data/contenido.json */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const CONTENIDO_PATH = path.join(rootDir, 'assets', 'data', 'contenido.json');
const IMAGENES_PATH = path.join(rootDir, 'assets', 'data', 'imagenes.json');
const MENU_PATH = path.join(rootDir, 'public', 'data', 'menu.json');

// Map canonical contenido.json categories to cartaPro.js CATEGORY_ORDER IDs
const CATEGORY_MAP = {
  pica: 'pica',
  horta: 'horta',
  ous: 'pica', // 4 dishes grouped under Per Compartir until a dedicated tab exists
  arrossos: 'arrossos',
  carns: 'carns',
  mar: 'mar',
  postres: 'postres-celler',
};

// Map exact Catalan tags in contenido.json to official EU-14 allergen IDs (src/allergens.js)
const ALLERGEN_TAG_MAP = {
  gluten: 'gluten',
  crustacis: 'crustaceos',
  ous: 'huevos',
  peix: 'pescado',
  cacauets: 'cacahuetes',
  soja: 'soja',
  làctics: 'lacteos',
  lactics: 'lacteos',
  'fruits de closca': 'frutos_secos',
  api: 'apio',
  mostassa: 'mostaza',
  sèsam: 'sesamo',
  sesam: 'sesamo',
  sulfits: 'sulfitos',
  tramussos: 'altramuces',
  'mol·luscs': 'moluscos',
  molluscs: 'moluscos',
};

// Map dietary tags in contenido.json to cartaPro.js diet filter keys
const DIET_TAG_MAP = {
  vegetarià: 'vegetaria',
  vegetaria: 'vegetaria',
  vegà: 'vega',
  vega: 'vega',
  'sense gluten': 'sense-gluten',
};

function resolveImagePath(imageKey, imagenes) {
  if (!imageKey || !imagenes || !imagenes.platos) return '';
  const raw = imagenes.platos[imageKey];
  if (!raw || typeof raw !== 'string') return '';
  return raw.startsWith('/') ? `.${raw}` : raw;
}

function parseTags(tags) {
  const alergenos = [];
  const dietas = [];
  const unknown = [];
  if (!Array.isArray(tags)) return { alergenos, dietas, unknown };
  for (const tag of tags) {
    const key = String(tag || '').trim().toLowerCase();
    if (!key) continue;
    if (ALLERGEN_TAG_MAP[key]) {
      const id = ALLERGEN_TAG_MAP[key];
      if (!alergenos.includes(id)) alergenos.push(id);
    } else if (DIET_TAG_MAP[key]) {
      const diet = DIET_TAG_MAP[key];
      if (!dietas.includes(diet)) dietas.push(diet);
    } else if (key !== 'especialitat de la casa') {
      unknown.push(tag);
    }
  }
  return { alergenos, dietas, unknown };
}

const contenido = JSON.parse(fs.readFileSync(CONTENIDO_PATH, 'utf8'));
const imagenes = fs.existsSync(IMAGENES_PATH)
  ? JSON.parse(fs.readFileSync(IMAGENES_PATH, 'utf8'))
  : { platos: {} };
const existingMenu = fs.existsSync(MENU_PATH)
  ? JSON.parse(fs.readFileSync(MENU_PATH, 'utf8'))
  : [];

const existingById = new Map();
if (Array.isArray(existingMenu)) {
  for (const item of existingMenu) {
    if (item && item.id) existingById.set(item.id, item);
  }
}

const categories = Array.isArray(contenido.carta) ? contenido.carta : [];
const synced = [];
const seenIds = new Set();
const categoryRemaps = {};
const missingTranslations = [];
const unknownTags = new Set();

for (const cat of categories) {
  const srcCatId = cat.id || 'pica';
  const mappedCatId = CATEGORY_MAP[srcCatId] || 'pica';
  const platos = Array.isArray(cat.platos) ? cat.platos : [];

  if (srcCatId !== mappedCatId) {
    categoryRemaps[`${srcCatId}->${mappedCatId}`] =
      (categoryRemaps[`${srcCatId}->${mappedCatId}`] || 0) + platos.length;
  }

  for (const dish of platos) {
    if (!dish || !dish.id) continue;
    if (seenIds.has(dish.id)) {
      console.warn(`[sync-menu] WARNING: duplicate dish id skipped: ${dish.id}`);
      continue;
    }
    seenIds.add(dish.id);

    const prev = existingById.get(dish.id);
    const { alergenos, dietas, unknown } = parseTags(dish.tags);
    for (const t of unknown) unknownTags.add(t);

    if (prev) {
      // Preserve verified rich metadata from existing menu.json while syncing canonical core fields
      synced.push({
        ...prev,
        id: dish.id,
        nombre: dish.nombre ?? prev.nombre ?? '',
        precio: typeof dish.precio === 'number' ? dish.precio : Number(prev.precio || 0),
        descripcion: dish.descripcion ?? prev.descripcion ?? '',
        destacado: typeof dish.destacado === 'boolean' ? dish.destacado : Boolean(prev.destacado),
        categoria: prev.categoria || mappedCatId,
        alergenos: Array.isArray(prev.alergenos) && prev.alergenos.length ? prev.alergenos : alergenos,
        dietas: Array.isArray(prev.dietas) && prev.dietas.length ? prev.dietas : dietas,
      });
    } else {
      const image = resolveImagePath(dish.imageKey, imagenes);
      const entry = {
        id: dish.id,
        nombre: dish.nombre || '',
        nombre_es: '',
        nombre_en: '',
        precio: typeof dish.precio === 'number' ? dish.precio : 0,
        precio_anterior: null,
        rebaja_activa: false,
        signature: Boolean(dish.destacado),
        descripcion: dish.descripcion || '',
        descripcion_es: '',
        descripcion_en: '',
        condiciones: '',
        condiciones_es: '',
        condiciones_en: '',
        ingredientes: [],
        ingredientes_es: [],
        ingredientes_en: [],
        alergenos,
        dietas,
        glb: '',
        zona: mappedCatId === 'postres-celler' ? 'barra' : 'cocina',
        categoria: mappedCatId,
        image,
        hasPhoto: false,
        personalizable: false,
        agotado: false,
        destacado: Boolean(dish.destacado),
        extras: [],
        quitar: [],
        quitar_es: [],
        quitar_en: [],
      };
      synced.push(entry);
      missingTranslations.push(dish.id);
    }
  }
}

const preservedCount = synced.filter((item) => existingById.has(item.id)).length;
const orphanExisting = Array.isArray(existingMenu)
  ? existingMenu.filter((item) => item && item.id && !seenIds.has(item.id)).map((i) => i.id)
  : [];

fs.writeFileSync(MENU_PATH, `${JSON.stringify(synced, null, 2)}\n`, 'utf8');

console.log(`[sync-menu] OK: ${synced.length} platos escritos en public/data/menu.json (fuente canónica: assets/data/contenido.json).`);
console.log(`[sync-menu] Preservados con metadatos previos: ${preservedCount} | Derivados nuevos: ${missingTranslations.length}`);
console.log(`[sync-menu] Mapeos de categoría: ${JSON.stringify(categoryRemaps)}`);
if (missingTranslations.length) {
  console.log(`[sync-menu] Pendientes de traducción ES/EN (vacíos, no inventados): ${missingTranslations.length} platos`);
}
if (unknownTags.size) {
  console.log(`[sync-menu] Tags no mapeados: ${[...unknownTags].join(', ')}`);
}
if (orphanExisting.length) {
  console.warn(`[sync-menu] IDs solo en menu.json antiguo omitidos: ${orphanExisting.join(', ')}`);
}
