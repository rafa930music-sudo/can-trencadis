#!/usr/bin/env node
/**
 * Can Trencadis · Phase 8 JSON Backup Script
 * Copies assets/data/contenido.json, imagenes.json and i18n/*.json into backups/YYYY-MM-DD/
 * Retains the latest 30 snapshots and deletes older ones.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'assets', 'data');
const backupsDir = path.join(rootDir, 'backups');
const MAX_BACKUPS = 30;

function formatDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return true;
}

function runBackup() {
  const today = formatDate(new Date());
  const targetDir = path.join(backupsDir, today);
  fs.mkdirSync(targetDir, { recursive: true });

  const filesToCopy = ['contenido.json', 'contenido.schema.json', 'imagenes.json'];
  let copiedCount = 0;

  for (const rel of filesToCopy) {
    if (copyIfExists(path.join(dataDir, rel), path.join(targetDir, rel))) {
      copiedCount += 1;
    }
  }

  const i18nSrc = path.join(dataDir, 'i18n');
  const i18nDest = path.join(targetDir, 'i18n');
  if (fs.existsSync(i18nSrc)) {
    fs.mkdirSync(i18nDest, { recursive: true });
    for (const file of fs.readdirSync(i18nSrc)) {
      if (file.endsWith('.json')) {
        if (copyIfExists(path.join(i18nSrc, file), path.join(i18nDest, file))) {
          copiedCount += 1;
        }
      }
    }
  }

  const snapshots = fs
    .readdirSync(backupsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(d.name))
    .map((d) => d.name)
    .sort();

  let removedCount = 0;
  while (snapshots.length > MAX_BACKUPS) {
    const oldest = snapshots.shift();
    if (oldest) {
      fs.rmSync(path.join(backupsDir, oldest), { recursive: true, force: true });
      removedCount += 1;
    }
  }

  console.log(
    `[backup] ${today}: ${copiedCount} files saved to backups/${today}/ (${removedCount} old snapshots pruned, keeping ${snapshots.length}/${MAX_BACKUPS}).`
  );
}

runBackup();
