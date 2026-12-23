import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function extractTagHashes(tagName, idValue) {
  const hashes = new Set();
  const scanDirs = [rootDir];
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    scanDirs.push(distDir);
  }

  const re = new RegExp(
    `<${tagName}\\b[^>]*id=["']${idValue}["'][^>]*>([\\s\\S]*?)<\\/${tagName}>`,
    'gi'
  );

  for (const dir of scanDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
      const html = fs.readFileSync(path.join(dir, entry.name), 'utf8');
      for (const m of html.matchAll(re)) {
        const body = m[1];
        const digest = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
        hashes.add(`'sha256-${digest}'`);
      }
    }
  }

  return Array.from(hashes);
}

function replaceDirectivesInCsp(cspString, styleHashes, scriptHashes, isPublicRule) {
  let next = cspString;

  const styleTarget = `style-src 'self' ${styleHashes.join(' ')} https://fonts.googleapis.com;`;
  const styleSrcRe = /style-src\s+[^;]+;/i;
  if (styleSrcRe.test(next)) {
    next = next.replace(styleSrcRe, styleTarget);
  }

  if (isPublicRule && scriptHashes.length) {
    const scriptTarget = `script-src 'self' ${scriptHashes.join(' ')} https://plausible.io;`;
    const scriptSrcRe = /script-src\s+[^;]+;/i;
    if (scriptSrcRe.test(next)) {
      next = next.replace(scriptSrcRe, scriptTarget);
    }
  }

  return next;
}

function updateHeadersFile(filePath, styleHashes, scriptHashes) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  let seenFirstCsp = false;
  const next = raw.replace(
    /(Content-Security-Policy:\s*)([^\r\n]+)/g,
    (_, prefix, csp) => {
      const isPublic = !seenFirstCsp;
      seenFirstCsp = true;
      return `${prefix}${replaceDirectivesInCsp(csp, styleHashes, scriptHashes, isPublic)}`;
    }
  );
  fs.writeFileSync(filePath, next, 'utf8');
}

function updateNetlifyToml(filePath, styleHashes, scriptHashes) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  let seenFirstCsp = false;
  const next = raw.replace(
    /(Content-Security-Policy\s*=\s*")([^"]+)(")/g,
    (_, prefix, csp, suffix) => {
      const isPublic = !seenFirstCsp;
      seenFirstCsp = true;
      return `${prefix}${replaceDirectivesInCsp(csp, styleHashes, scriptHashes, isPublic)}${suffix}`;
    }
  );
  fs.writeFileSync(filePath, next, 'utf8');
}

function updateVercelJson(filePath, styleHashes, scriptHashes) {
  if (!fs.existsSync(filePath)) return;
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  for (const rule of parsed.headers || []) {
    const isPublic = rule.source === '/(.*)';
    for (const h of rule.headers || []) {
      if (h.key === 'Content-Security-Policy') {
        h.value = replaceDirectivesInCsp(h.value, styleHashes, scriptHashes, isPublic);
      }
    }
  }
  fs.writeFileSync(filePath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
}

function extractNoscriptStyleHashes() {
  const hashes = new Set();
  const scanDirs = [rootDir];
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) scanDirs.push(distDir);
  const re = /<noscript>\s*<style\b[^>]*>([\s\S]*?)<\/style>\s*<\/noscript>/gi;
  for (const dir of scanDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
      const html = fs.readFileSync(path.join(dir, entry.name), 'utf8');
      for (const m of html.matchAll(re)) {
        const digest = crypto.createHash('sha256').update(m[1], 'utf8').digest('base64');
        hashes.add(`'sha256-${digest}'`);
      }
    }
  }
  return Array.from(hashes);
}

const styleHashes = Array.from(new Set([...extractTagHashes('style', 'critical-css'), ...extractNoscriptStyleHashes()]));
const scriptHashes = extractTagHashes('script', 'ct-preload-script');

if (!styleHashes.length) {
  console.error('[csp:hashes] No <style id="critical-css"> blocks found.');
  process.exit(1);
}
if (!scriptHashes.length) {
  console.error('[csp:hashes] No <script id="ct-preload-script"> blocks found.');
  process.exit(1);
}

updateHeadersFile(path.join(rootDir, '_headers'), styleHashes, scriptHashes);

const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  const src = path.join(rootDir, '_headers');
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, '_headers'));
  }
}

console.log(`[csp:hashes] Updated _headers (and dist/_headers if present):`);
console.log(`  style-src hashes (${styleHashes.length}): ${styleHashes.join(' ')}`);
console.log(`  script-src hashes (${scriptHashes.length}): ${scriptHashes.join(' ')}`);
