#!/usr/bin/env node
/**
 * Can Trencadis — Idempotent Image Optimizer (WebP + AVIF + OG JPG)
 * Uses system ImageMagick `convert` (AVIF 1.12 / libwebp / libjpeg-turbo).
 * Zero runtime npm dependencies (`dependencies: {}`).
 *
 * Usage: npm run optimize:img
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BACKUP_ROOT = path.join(ROOT, 'docs', 'backups-originales');

const SKIP_BASENAMES = new Set([
  'og-image.jpg',
  'favicon.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
]);

// Unreferenced oversized PNGs to archive safely in docs/backups-originales/
const ARCHIVE_ONLY_RELPATHS = new Set([
  'public/assets/aistudio/bc120165-d834-4b83-ab34-bfba3765144c__1__94d106fa.png',
]);

const SPLASH_CONFIGS = [
  {
    rel: 'public/assets/aistudio/horizontal-Splash-screen_a9ec3b42.webp',
    maxWidth: 1920,
    webpQuality: 74,
    avifQuality: 48,
    maxTargetKb: 380,
  },
  {
    rel: 'public/assets/aistudio/vertical-Splash-screen_8274c543.webp',
    maxWidth: 1080,
    webpQuality: 74,
    avifQuality: 48,
    maxTargetKb: 380,
  },
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function backupFile(fullPath) {
  const rel = path.relative(ROOT, fullPath);
  const dest = path.join(BACKUP_ROOT, rel);
  ensureDir(path.dirname(dest));
  if (!fs.existsSync(dest)) {
    fs.copyFileSync(fullPath, dest);
  }
  return dest;
}

function moveToBackup(fullPath) {
  const rel = path.relative(ROOT, fullPath);
  const dest = path.join(BACKUP_ROOT, rel);
  ensureDir(path.dirname(dest));
  if (fs.existsSync(dest)) {
    fs.unlinkSync(fullPath);
  } else {
    fs.renameSync(fullPath, dest);
  }
  return dest;
}

function kb(bytes) {
  return (bytes / 1024).toFixed(1);
}

function runConvert(args) {
  execFileSync('convert', args, { stdio: 'pipe' });
}

let convertedCount = 0;
let archivedCount = 0;
let skippedCount = 0;
let bytesBefore = 0;
let bytesAfter = 0;
const logLines = [];

function checkConvertAvailable() {
  try {
    execFileSync('convert', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function isNewerOrEqual(a, b) {
  return fs.existsSync(a) && fs.existsSync(b) && fs.statSync(a).mtimeMs >= fs.statSync(b).mtimeMs;
}

function optimizeOgImage() {
  const ogPath = path.join(ROOT, 'assets', 'img', 'og-image.jpg');
  if (!fs.existsSync(ogPath)) return;
  const origSize = fs.statSync(ogPath).size;
  if (origSize <= 240 * 1024) {
    skippedCount++;
    logLines.push(`SKIP OG: assets/img/og-image.jpg (${kb(origSize)} KB <= 240 KB)`);
    return;
  }
  backupFile(ogPath);
  const tmp = `${ogPath}.tmp.jpg`;
  let quality = 80;
  while (quality >= 58) {
    runConvert([
      ogPath,
      '-auto-orient',
      '-strip',
      '-resize',
      '1200x630^',
      '-gravity',
      'center',
      '-extent',
      '1200x630',
      '-interlace',
      'Plane',
      '-quality',
      String(quality),
      tmp,
    ]);
    if (fs.statSync(tmp).size <= 235 * 1024) break;
    quality -= 6;
  }
  const newSize = fs.statSync(tmp).size;
  fs.renameSync(tmp, ogPath);
  bytesBefore += origSize;
  bytesAfter += newSize;
  convertedCount++;
  logLines.push(`OPT OG: assets/img/og-image.jpg ${kb(origSize)} KB -> ${kb(newSize)} KB (q${quality}, 1200x630)`);
}

function optimizeSplashWebps() {
  for (const cfg of SPLASH_CONFIGS) {
    const full = path.join(ROOT, cfg.rel);
    if (!fs.existsSync(full)) continue;
    const origSize = fs.statSync(full).size;
    const avifPath = full.replace(/\.webp$/i, '.avif');

    if (origSize <= cfg.maxTargetKb * 1024 && fs.existsSync(avifPath)) {
      skippedCount++;
      logLines.push(`SKIP SPLASH: ${cfg.rel} (${kb(origSize)} KB)`);
      continue;
    }

    const srcForEncode = backupFile(full);
    const tmpWebp = `${full}.tmp.webp`;
    let q = cfg.webpQuality;
    while (q >= 52) {
      runConvert([
        srcForEncode,
        '-auto-orient',
        '-strip',
        '-resize',
        `${cfg.maxWidth}x>`,
        '-quality',
        String(q),
        '-define',
        'webp:method=6',
        tmpWebp,
      ]);
      if (fs.statSync(tmpWebp).size <= cfg.maxTargetKb * 1024) break;
      q -= 6;
    }
    const newWebpSize = fs.statSync(tmpWebp).size;
    fs.renameSync(tmpWebp, full);

    // Generate AVIF source alongside optimized splash WebP
    const tmpAvif = `${avifPath}.tmp.avif`;
    runConvert([
      srcForEncode,
      '-auto-orient',
      '-strip',
      '-resize',
      `${cfg.maxWidth}x>`,
      '-quality',
      String(cfg.avifQuality),
      tmpAvif,
    ]);
    const avifSize = fs.statSync(tmpAvif).size;
    fs.renameSync(tmpAvif, avifPath);

    bytesBefore += origSize;
    bytesAfter += newWebpSize;
    convertedCount++;
    logLines.push(
      `OPT SPLASH: ${cfg.rel} ${kb(origSize)} KB -> WebP ${kb(newWebpSize)} KB (q${q}) + AVIF ${kb(avifSize)} KB (q${cfg.avifQuality})`
    );
  }
}

function optimizeOversizedAistudioWebps() {
  const dirs = ['assets/aistudio', 'public/assets/aistudio'];
  const splashSet = new Set(SPLASH_CONFIGS.map((c) => c.rel));
  for (const relDir of dirs) {
    const absDir = path.join(ROOT, relDir);
    if (!fs.existsSync(absDir)) continue;
    for (const file of fs.readdirSync(absDir)) {
      if (!file.toLowerCase().endsWith('.webp')) continue;
      const full = path.join(absDir, file);
      const rel = path.relative(ROOT, full).replace(/\\/g, '/');
      if (splashSet.has(rel)) continue;
      const origSize = fs.statSync(full).size;
      if (origSize <= 260 * 1024) {
        skippedCount++;
        continue;
      }
      const src = backupFile(full);
      const tmp = `${full}.tmp.webp`;
      runConvert([
        src,
        '-auto-orient',
        '-strip',
        '-resize',
        '1600x>',
        '-quality',
        '76',
        '-define',
        'webp:method=6',
        tmp,
      ]);
      const newSize = fs.statSync(tmp).size;
      if (newSize < origSize) {
        fs.renameSync(tmp, full);
        bytesBefore += origSize;
        bytesAfter += newSize;
        convertedCount++;
        logLines.push(`OPT WEBP: ${rel} ${kb(origSize)} KB -> ${kb(newSize)} KB (q76, max 1600px)`);
      } else {
        fs.unlinkSync(tmp);
        skippedCount++;
      }
    }
  }
}

function processRasterOriginals() {
  const files = [...walk(path.join(ROOT, 'public')), ...walk(path.join(ROOT, 'assets'))].filter((f) =>
    /\.(jpe?g|png)$/i.test(f)
  );

  for (const full of files) {
    const base = path.basename(full).toLowerCase();
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');

    if (SKIP_BASENAMES.has(base)) {
      skippedCount++;
      continue;
    }

    const origSize = fs.statSync(full).size;

    if (ARCHIVE_ONLY_RELPATHS.has(rel)) {
      moveToBackup(full);
      bytesBefore += origSize;
      archivedCount++;
      logLines.push(`ARCHIVE UNUSED PNG: ${rel} (${kb(origSize)} KB) -> docs/backups-originales/${rel}`);
      continue;
    }

    // Standard photo JPG/PNG -> ensure WebP + AVIF exist, then move original to docs/backups-originales/
    const extRe = /\.(jpe?g|png)$/i;
    const webpPath = full.replace(extRe, '.webp');
    const avifPath = full.replace(extRe, '.avif');

    if (!fs.existsSync(webpPath) || !isNewerOrEqual(webpPath, full)) {
      const isDish = rel.includes('/platos/');
      const maxW = isDish ? 1200 : 1600;
      const q = isDish ? 80 : 78;
      runConvert([full, '-auto-orient', '-strip', '-resize', `${maxW}x>`, '-quality', String(q), '-define', 'webp:method=6', webpPath]);
      convertedCount++;
      logLines.push(`CONVERT WEBP: ${rel} -> ${path.relative(ROOT, webpPath).replace(/\\/g, '/')} (${kb(fs.statSync(webpPath).size)} KB)`);
    }

    if (!fs.existsSync(avifPath)) {
      const isDish = rel.includes('/platos/');
      const maxW = isDish ? 1200 : 1600;
      const q = isDish ? 52 : 50;
      runConvert([full, '-auto-orient', '-strip', '-resize', `${maxW}x>`, '-quality', String(q), avifPath]);
      logLines.push(`CONVERT AVIF: ${rel} -> ${path.relative(ROOT, avifPath).replace(/\\/g, '/')} (${kb(fs.statSync(avifPath).size)} KB)`);
    }

    // Move original JPG/PNG safely outside dist/
    moveToBackup(full);
    bytesBefore += origSize;
    archivedCount++;
    logLines.push(`BACKUP ORIG: ${rel} (${kb(origSize)} KB) -> docs/backups-originales/${rel}`);
  }
}

function main() {
  if (!checkConvertAvailable()) {
    console.error('[optimize-images] ImageMagick `convert` no está disponible.');
    process.exit(1);
  }
  ensureDir(BACKUP_ROOT);
  optimizeOgImage();
  optimizeSplashWebps();
  optimizeOversizedAistudioWebps();
  processRasterOriginals();

  const savedBytes = Math.max(0, bytesBefore - bytesAfter);
  const pct = bytesBefore > 0 ? ((savedBytes / bytesBefore) * 100).toFixed(1) : '0.0';
  for (const line of logLines) console.log(line);
  console.log(
    `[optimize-images] OK: convertidas/optimizadas=${convertedCount} | archivadas=${archivedCount} | omitidas=${skippedCount} | antes=${kb(bytesBefore)} KB | después=${kb(bytesAfter)} KB | ahorro=${kb(savedBytes)} KB (${pct}%)`
  );
}

main();
