import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function walk(dir, filterFn, ignoreDirs = new Set(['node_modules', 'dist', '.git', 'backups', 'docs', ])) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignoreDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, filterFn, ignoreDirs));
    } else if (filterFn(full)) {
      out.push(full);
    }
  }
  return out.sort();
}

let failures = 0;
function fail(msg) {
  failures++;
  console.error(`[qa-check] FAIL: ${msg}`);
}

// 1. Validate all JSON files in project
const jsonFiles = walk(rootDir, (f) => f.endsWith('.json'));
for (const jf of jsonFiles) {
  try {
    JSON.parse(fs.readFileSync(jf, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${path.relative(rootDir, jf)}: ${err.message}`);
  }
}
console.log(`[qa-check] JSON syntax OK (${jsonFiles.length} files).`);

// 2. No Service Worker registration or sw.js file
if (fs.existsSync(path.join(rootDir, 'sw.js')) || fs.existsSync(path.join(rootDir, 'public', 'sw.js'))) {
  fail('Found forbidden sw.js file.');
}

// 3. Check CSS Design System tokenization (0 raw hex/rgb/hsl/font-family outside tokens.css)
const cssFiles = [
  'main.css',
  'carta/pdf.css',
  'src/styles/base.css',
  'src/styles/layout.css',
  'src/styles/components.css',
  'src/styles/pages.css',
  'src/styles/utilities.css',
];
for (const relCss of cssFiles) {
  const full = path.join(rootDir, relCss);
  if (!fs.existsSync(full)) {
    fail(`Missing CSS module: ${relCss}`);
    continue;
  }
  const stripped = fs.readFileSync(full, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rawColors = stripped.match(/(#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\))/g) || [];
  if (rawColors.length > 0) {
    fail(`${relCss} contains raw color literals outside tokens.css: ${rawColors.slice(0, 5).join(', ')}`);
  }
  const rawFonts = (stripped.match(/font-family\s*:\s*[^;]+/g) || []).filter(
    (d) => !d.includes('var(') && !/:\s*inherit\b/i.test(d)
  );
  if (rawFonts.length > 0) {
    fail(`${relCss} contains raw font-family outside tokens.css: ${rawFonts.join(', ')}`);
  }
}
console.log(`[qa-check] CSS Design System token purity OK (${cssFiles.length} stylesheets).`);

// 4. Audit all HTML pages
const htmlFiles = walk(rootDir, (f) => f.endsWith('.html'));
const publicNoPdf = htmlFiles.filter((f) => !f.endsWith(`carta${path.sep}pdf.html`));
const nonPublic = new Set(['carta/pdf.html', 'admin.html', 'admin/ayuda.html', 'admin/menu/index.html']);

for (const hf of htmlFiles) {
  const rel = path.relative(rootDir, hf).replace(/\\/g, '/');
  const html = fs.readFileSync(hf, 'utf8');
  const htmlNoScripts = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  if (/\?v=/.test(html)) fail(`${rel} contains ?v= query parameter.`);

  if (publicNoPdf.includes(hf)) {
    if (!/href=["'](?:\.|)\/main\.css["']/i.test(html) && !/href=["'](?:\.|)\.\/main\.css["']/i.test(html)) {
      fail(`${rel} does not reference main.css.`);
    }
  }

  // Every <svg> must have explicit width and height attributes
  for (const m of html.matchAll(/<svg\b[^>]*>/gi)) {
    if (!/\bwidth\s*=/.test(m[0]) || !/\bheight\s*=/.test(m[0])) {
      fail(`${rel} contains <svg> without width/height: ${m[0].slice(0, 80)}`);
      break;
    }
  }

  // Zero inline event handlers on*
  const inlineHandlers = htmlNoScripts.match(/<[a-z0-9-]+\b[^>]*\s(on[a-z]+)\s*=/gi) || [];
  if (inlineHandlers.length > 0) {
    fail(`${rel} contains forbidden inline event handler attribute.`);
  }

  if (!nonPublic.has(rel)) {
    // Public pages: zero inline style= attributes
    const inlineStyles = htmlNoScripts.match(/\sstyle\s*=\s*["'][^"']*["']/gi) || [];
    if (inlineStyles.length > 0) {
      fail(`${rel} contains inline style= attribute (${inlineStyles[0]}).`);
    }

    // Public pages: zero unwhitelisted inline <script>
    const inlineScripts = [...html.matchAll(/<script\b([^>]*)>/gi)].filter((m) => {
      const attrs = m[1] || '';
      if (/\bsrc\s*=/.test(attrs)) return false;
      if (/application\/ld\+json/i.test(attrs)) return false;
      if (/\bid=["']ct-preload-script["']/i.test(attrs)) return false;
      return true;
    });
    if (inlineScripts.length > 0) {
      fail(`${rel} contains unwhitelisted inline <script> without src/JSON-LD/ct-preload-script.`);
    }
  }

  // Forbidden legacy / placeholder strings
  if (/Restaurant\s*Guru|restaurantguru|thefork\.es\/search|600 000 000|tally\.so|RELLENAR|Diseñado por 930 Digital|showcase\.html|exports\/presentacion/i.test(html)) {
    fail(`${rel} contains forbidden legacy/placeholder/showcase reference.`);
  }

  // Internal asset / href integrity check
  const refs = [...html.matchAll(/(?:href|src)=["']([^"'#]+)["']/gi)].map((m) => m[1]);
  for (const rawRef of refs) {
    if (
      rawRef.startsWith('http://') ||
      rawRef.startsWith('https://') ||
      rawRef.startsWith('mailto:') ||
      rawRef.startsWith('tel:') ||
      rawRef.startsWith('data:') ||
      rawRef.startsWith('javascript:')
    ) {
      continue;
    }
    const cleanRef = rawRef.split('#')[0].split('?')[0];
    if (!cleanRef) continue;
    const baseDir = cleanRef.startsWith('/') ? rootDir : path.dirname(hf);
    const relPath = cleanRef.startsWith('/') ? cleanRef.slice(1) : cleanRef;
    const candidateRoot = path.resolve(baseDir, relPath);
    const candidatePublic = path.resolve(rootDir, 'public', relPath);
    const candidateIndex = path.resolve(candidateRoot, 'index.html');
    const exists =
      fs.existsSync(candidateRoot) || fs.existsSync(candidatePublic) || fs.existsSync(candidateIndex);
    if (!exists) {
      fail(`${rel} has broken local reference "${rawRef}".`);
    }
  }
}

// 5. Check JS modules & i18n JSON for banned strings / legacy refs
const jsAndJsonFiles = [
  ...walk(rootDir, (f) => /\.(?:js|mjs|ts)$/.test(f), new Set(['node_modules', 'dist', '.git', 'backups', 'scripts'])),
  'assets/data/i18n/ca.json',
  'assets/data/i18n/es.json',
  'assets/data/i18n/en.json',
];
for (const jf of jsAndJsonFiles) {
  const full = path.isAbsolute(jf) ? jf : path.join(rootDir, jf);
  if (!fs.existsSync(full)) continue;
  const rel = path.relative(rootDir, full);
  const txt = fs.readFileSync(full, 'utf8');
  if (txt.includes('America/Toronto')) fail(`${rel} still references America/Toronto.`);
  if (/Restaurant\s*Guru|restaurantguru|thefork\.es\/search|600 000 000|tally\.so|RELLENAR|serviceWorker\.register/i.test(txt)) {
    fail(`${rel} contains forbidden legacy/placeholder/SW reference.`);
  }
}

// 6. Ensure no showcase/exports artifacts remain in active build surface
for (const forbiddenPath of ['showcase.html', 'src/showcase']) {
  if (fs.existsSync(path.join(rootDir, forbiddenPath))) {
    fail(`Found active commercial showcase artifact that must remain archived outside build: ${forbiddenPath}`);
  }
}

// 7. Check public CSP in _headers has no unsafe-inline / unsafe-eval in script-src
const headersRaw = fs.readFileSync(path.join(rootDir, '_headers'), 'utf8');
if (/script-src[^;\n]*(?:'unsafe-inline'|'unsafe-eval')/i.test(headersRaw)) {
  fail('_headers public script-src still contains unsafe-inline or unsafe-eval.');
}

if (failures > 0) {
  console.error(`[qa-check] Failed with ${failures} issue(s).`);
  process.exit(1);
}
console.log(`[qa-check] All ${htmlFiles.length} HTML pages, local references, CSP headers, SVGs, and config checks passed.`);
