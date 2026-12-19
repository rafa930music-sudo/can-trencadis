#!/usr/bin/env node
/**
 * Builds public/descargas/carta-can-trencadis.pdf from carta/pdf.html using Puppeteer.
 * Usage:
 *   npm run preview -- --port 4173 &
 *   node scripts/build-pdf.js http://127.0.0.1:4173/carta/pdf.html
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

async function main() {
  const targetUrl = process.argv[2] || 'http://127.0.0.1:4173/carta/pdf.html';
  const outPath = path.resolve(process.cwd(), 'public/descargas/carta-can-trencadis.pdf');

  let puppeteer;
  try {
    ({ default: puppeteer } = await import('puppeteer'));
  } catch {
    console.error('Puppeteer no está instalado. Ejecuta: npm i -D puppeteer');
    process.exitCode = 1;
    return;
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1240, height: 1754, deviceScaleFactor: 2 });
    await page.goto(targetUrl, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));

    await page.pdf({
      path: outPath,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });

    console.log(`PDF editorial generado correctamente en: ${outPath}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('Error al generar el PDF editorial:', err);
  process.exitCode = 1;
});
