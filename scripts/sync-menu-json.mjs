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
      // Preserve verified rich metadata from existing menu.json while syncing canonical core and i18n fields
      const nombreEs = (typeof dish.nombre_es === 'string' && dish.nombre_es.trim()) ? dish.nombre_es.trim() : (prev.nombre_es || '');
      const nombreEn = (typeof dish.nombre_en === 'string' && dish.nombre_en.trim()) ? dish.nombre_en.trim() : (prev.nombre_en || '');
      const descEs = (typeof dish.descripcion_es === 'string' && dish.descripcion_es.trim()) ? dish.descripcion_es.trim() : (prev.descripcion_es || '');
      const descEn = (typeof dish.descripcion_en === 'string' && dish.descripcion_en.trim()) ? dish.descripcion_en.trim() : (prev.descripcion_en || '');
      const condEs = (typeof dish.condiciones_es === 'string' && dish.condiciones_es.trim())
        ? dish.condiciones_es.trim()
        : (typeof dish.condicion_es === 'string' && dish.condicion_es.trim())
          ? dish.condicion_es.trim()
          : (prev.condiciones_es || '');
      const condEn = (typeof dish.condiciones_en === 'string' && dish.condiciones_en.trim())
        ? dish.condiciones_en.trim()
        : (typeof dish.condicion_en === 'string' && dish.condicion_en.trim())
          ? dish.condicion_en.trim()
          : (prev.condiciones_en || '');
      if (!nombreEs || !nombreEn || !descEs || !descEn) {
        missingTranslations.push(dish.id);
      }
      synced.push({
        ...prev,
        id: dish.id,
        nombre: dish.nombre ?? prev.nombre ?? '',
        nombre_es: nombreEs,
        nombre_en: nombreEn,
        precio: typeof dish.precio === 'number' ? dish.precio : Number(prev.precio || 0),
        descripcion: dish.descripcion ?? prev.descripcion ?? '',
        descripcion_es: descEs,
        descripcion_en: descEn,
        ...(condEs ? { condiciones_es: condEs } : {}),
        ...(condEn ? { condiciones_en: condEn } : {}),
        destacado: typeof dish.destacado === 'boolean' ? dish.destacado : Boolean(prev.destacado),
        categoria: prev.categoria || mappedCatId,
        alergenos: Array.isArray(prev.alergenos) && prev.alergenos.length ? prev.alergenos : alergenos,
        dietas: Array.isArray(prev.dietas) && prev.dietas.length ? prev.dietas : dietas,
      });
    } else {
      const image = resolveImagePath(dish.imageKey, imagenes);
      const nombreEs = typeof dish.nombre_es === 'string' ? dish.nombre_es.trim() : '';
      const nombreEn = typeof dish.nombre_en === 'string' ? dish.nombre_en.trim() : '';
      const descEs = typeof dish.descripcion_es === 'string' ? dish.descripcion_es.trim() : '';
      const descEn = typeof dish.descripcion_en === 'string' ? dish.descripcion_en.trim() : '';
      const condEs = typeof dish.condiciones_es === 'string' ? dish.condiciones_es.trim() : (typeof dish.condicion_es === 'string' ? dish.condicion_es.trim() : '');
      const condEn = typeof dish.condiciones_en === 'string' ? dish.condiciones_en.trim() : (typeof dish.condicion_en === 'string' ? dish.condicion_en.trim() : '');
      const entry = {
        id: dish.id,
        nombre: dish.nombre || '',
        nombre_es: nombreEs,
        nombre_en: nombreEn,
        precio: typeof dish.precio === 'number' ? dish.precio : 0,
        precio_anterior: null,
        rebaja_activa: false,
        signature: Boolean(dish.destacado),
        descripcion: dish.descripcion || '',
        descripcion_es: descEs,
        descripcion_en: descEn,
        condiciones: dish.condicion || '',
        condiciones_es: condEs,
        condiciones_en: condEn,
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
      if (!nombreEs || !nombreEn || !descEs || !descEn) {
        missingTranslations.push(dish.id);
      }
    }
  }
}

const preservedCount = synced.filter((item) => existingById.has(item.id)).length;
const newDerivedCount = synced.length - preservedCount;
const orphanExisting = Array.isArray(existingMenu)
  ? existingMenu.filter((item) => item && item.id && !seenIds.has(item.id)).map((i) => i.id)
  : [];

fs.writeFileSync(MENU_PATH, `${JSON.stringify(synced, null, 2)}\n`, 'utf8');

console.log(`[sync-menu] OK: ${synced.length} platos escritos en public/data/menu.json (fuente canónica: assets/data/contenido.json).`);
console.log(`[sync-menu] Preservados con metadatos previos: ${preservedCount} | Derivados nuevos: ${newDerivedCount}`);
console.log(`[sync-menu] Mapeos de categoría: ${JSON.stringify(categoryRemaps)}`);
if (missingTranslations.length) {
  console.log(`[sync-menu] Pendientes de traducción ES/EN (vacíos, no inventados): ${missingTranslations.length} platos`);
} else {
  console.log(`[sync-menu] Paridad CA/ES/EN completa: ${synced.length}/${synced.length} platos.`);
}
if (unknownTags.size) {
  console.log(`[sync-menu] Tags no mapeados: ${[...unknownTags].join(', ')}`);
}
if (orphanExisting.length) {
  console.warn(`[sync-menu] IDs solo en menu.json antiguo omitidos: ${orphanExisting.join(', ')}`);
}
