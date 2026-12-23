import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const i18nDir = path.join(rootDir, 'assets', 'data', 'i18n');
const langs = ['ca', 'es', 'en'];

function flattenKeys(obj, prefix = '', out = new Set()) {
  if (obj === null || typeof obj !== 'object') {
    if (prefix) out.add(prefix);
    return out;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => flattenKeys(item, `${prefix}[${idx}]`, out));
    return out;
  }
  for (const key of Object.keys(obj)) {
    const next = prefix ? `${prefix}.${key}` : key;
    flattenKeys(obj[key], next, out);
  }
  return out;
}

const maps = {};
for (const lang of langs) {
  const filePath = path.join(i18nDir, `${lang}.json`);
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  maps[lang] = flattenKeys(parsed);
}

const baseKeys = maps.ca;
let errors = 0;

for (const lang of langs.slice(1)) {
  const missing = [...baseKeys].filter((k) => !maps[lang].has(k));
  const extra = [...maps[lang]].filter((k) => !baseKeys.has(k));
  if (missing.length || extra.length) {
    errors += missing.length + extra.length;
    console.error(`[i18n-check] ${lang}.json mismatch vs ca.json:`);
    if (missing.length) console.error('  Missing:', missing);
    if (extra.length) console.error('  Extra:', extra);
  } else {
    console.log(`[i18n-check] ${lang}.json OK (${maps[lang].size} keys aligned with ca.json)`);
  }
}

if (errors > 0) {
  process.exit(1);
}
console.log(`[i18n-check] All ${langs.length} i18n files match (${baseKeys.size} keys each).`);

// 2. Validate every [data-i18n*] key in public HTML exists (and is non-empty) in ca/es/en.json and app.js TRANSLATIONS.ca
const publicHtmlFiles = fs
  .readdirSync(rootDir)
  .filter((f) => f.endsWith('.html') && !f.startsWith('admin'))
  .sort();

const htmlKeys = new Set();
for (const file of publicHtmlFiles) {
  const html = fs.readFileSync(path.join(rootDir, file), 'utf8');
  for (const m of html.matchAll(/\bdata-i18n(?:-[a-z]+)?=["']([^"']+)["']/gi)) {
    htmlKeys.add(m[1].trim());
  }
}

function getByPath(obj, dotPath) {
  return dotPath.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

for (const lang of langs) {
  const parsed = JSON.parse(fs.readFileSync(path.join(i18nDir, `${lang}.json`), 'utf8'));
  const missing = [...htmlKeys].filter((k) => {
    const v = getByPath(parsed, k);
    return typeof v !== 'string' || v.trim().length === 0;
  });
  if (missing.length) {
    errors += missing.length;
    console.error(`[i18n-check] ${lang}.json missing/empty HTML keys:`, missing);
  }
}

const appJs = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');
const tStart = appJs.indexOf('const TRANSLATIONS = {');
const tEnd = appJs.indexOf('\n  /* State */');
if (tStart === -1 || tEnd === -1 || tEnd <= tStart) {
  errors++;
  console.error('[i18n-check] Could not locate TRANSLATIONS object in app.js');
} else {
  const tCode = appJs.slice(tStart, tEnd).replace('const TRANSLATIONS =', 'return');
  const dummyRestInfo = {
    images: new Proxy({}, { get: (_, prop) => String(prop) }),
    address: { street: '', postalCity: '', coordinates: '' },
    contact: { phone: '', email: '', whatsappDigits: '' },
  };
  const fn = new Function('RESTAURANT_INFO', tCode);
  const translations = fn(dummyRestInfo);
  const missingApp = [...htmlKeys].filter((k) => {
    const v = getByPath(translations.ca, k);
    return typeof v !== 'string' || v.trim().length === 0;
  });
  if (missingApp.length) {
    errors += missingApp.length;
    console.error('[i18n-check] app.js TRANSLATIONS.ca missing/empty HTML keys:', missingApp);
  } else {
    console.log(`[i18n-check] app.js TRANSLATIONS.ca + JSON parity OK for all ${htmlKeys.size} HTML i18n keys.`);
  }
}

if (errors > 0) {
  process.exit(1);
}
