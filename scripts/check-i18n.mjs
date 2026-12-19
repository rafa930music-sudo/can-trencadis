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
