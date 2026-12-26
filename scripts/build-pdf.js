#!/usr/bin/env node
/**
 * Can Trencadis — Editorial Restaurant Menu PDF Generator (pdf-lib, zero external deps)
 *
 * Usage:
 *   npm run build:pdf
 *
 * Sources:
 *   - Canonical: assets/data/contenido.json (52 dishes / 7 categories)
 *   - Enriched:  public/data/menu.json (hasPhoto, imagenUrl, alergenos)
 *   - Images:    scripts/pdf-thumbs/*.jpg|png (with fallback to docs/backups-originales/)
 *
 * Output:
 *   - public/descargas/carta-can-trencadis.pdf (8 A4 sheets, < 600 KB)
 */

import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const ROOT_DIR = process.cwd();
const CONTENIDO_PATH = path.join(ROOT_DIR, 'assets', 'data', 'contenido.json');
const MENU_PATH = path.join(ROOT_DIR, 'public', 'data', 'menu.json');
const OUT_PATH = path.join(ROOT_DIR, 'public', 'descargas', 'carta-can-trencadis.pdf');
const THUMBS_DIR = path.join(ROOT_DIR, 'scripts', 'pdf-thumbs');
const BACKUP_DIR = path.join(ROOT_DIR, 'docs', 'backups-originales');

const A4_W = 595.28;
const A4_H = 841.89;

// Warm cream editorial palette (terracotta + brushed gold + deep espresso ink)
const COLORS = {
  cream: rgb(249 / 255, 245 / 255, 237 / 255),
  creamCard: rgb(252 / 255, 249 / 255, 243 / 255),
  creamDeep: rgb(240 / 255, 233 / 255, 220 / 255),
  ink: rgb(26 / 255, 24 / 255, 21 / 255),
  inkBody: rgb(62 / 255, 56 / 255, 49 / 255),
  inkMuted: rgb(104 / 255, 95 / 255, 84 / 255),
  terracotta: rgb(152 / 255, 62 / 255, 36 / 255),
  terracottaSoft: rgb(186 / 255, 118 / 255, 94 / 255),
  gold: rgb(184 / 255, 146 / 255, 64 / 255),
  goldDeep: rgb(128 / 255, 96 / 255, 26 / 255),
  goldHairline: rgb(212 / 255, 192 / 255, 148 / 255),
  divider: rgb(222 / 255, 213 / 255, 198 / 255),
};

const SECTION_META = {
  pica: {
    label: 'Per Compartir',
    subtitle: "Tapes clàssiques de barra, conserves del Cantàbric i plats per obrir boca",
  },
  horta: {
    label: "De l'Hort",
    subtitle: 'Producte fresc del Baix Llobregat, burrata artesana i brasa vegetal',
  },
  ous: {
    label: 'Ous Estrellats',
    subtitle: 'Ous de pagès trencats al moment amb patata daurada i acompanyaments',
  },
  arrossos: {
    label: 'Arrossos i Pasta',
    subtitle: 'Arrossos en paella fina cuinats al moment amb fumet de roca i brasa',
  },
  carns: {
    label: 'Carns a la Brasa',
    subtitle: "Talls seleccionats i brasa viva d'alzina amb guarnicions de temporada",
  },
  mar: {
    label: 'Del Mar i Llotja',
    subtitle: 'Peix fresc de la llotja de Barcelona i Palamós, planxa i vapor',
  },
  postres: {
    label: 'Postres i Celler',
    subtitle: 'Dolços artesans fets a casa, vermut propi i vins catalans amb DO',
  },
};

const ALLERGEN_LABELS_CA = {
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

const NON_DISH_IMAGE_BLOCK = new Set([
  'sala.webp',
  'sobretaula.webp',
  'terrassa.webp',
  'barra.webp',
  'sala.jpg',
  'sobretaula.jpg',
]);

/** Replace characters outside WinAnsiEncoding so pdf-lib standard fonts never throw. */
function cleanText(input) {
  return String(input ?? '')
    .replace(/ŀ/g, 'l')
    .replace(/Ŀ/g, 'L')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA1-\xFF\u20AC\u00B7]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatEuro(amount) {
  const n = Number(amount) || 0;
  return `${n.toFixed(2).replace('.', ',')} €`;
}

function wrapText(text, font, size, maxWidth, maxLines = 3) {
  const words = cleanText(text).split(' ').filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  const usedWords = lines.join(' ').split(' ').filter(Boolean).length;
  if (usedWords < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 3 && font.widthOfTextAtSize(`${last}...`, size) > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    lines[lines.length - 1] = `${last}...`;
  }
  return lines;
}

function drawEditorialFrame(page, insetOuter = 18, insetInner = 23) {
  page.drawRectangle({ x: 0, y: 0, width: A4_W, height: A4_H, color: COLORS.cream });
  page.drawRectangle({
    x: insetOuter,
    y: insetOuter,
    width: A4_W - insetOuter * 2,
    height: A4_H - insetOuter * 2,
    borderColor: COLORS.terracotta,
    borderWidth: 1.0,
  });
  page.drawRectangle({
    x: insetInner,
    y: insetInner,
    width: A4_W - insetInner * 2,
    height: A4_H - insetInner * 2,
    borderColor: COLORS.goldHairline,
    borderWidth: 0.6,
  });
  // Crisp corner square ornaments
  const c = 4.5;
  const corners = [
    [insetOuter, insetOuter],
    [A4_W - insetOuter - c, insetOuter],
    [insetOuter, A4_H - insetOuter - c],
    [A4_W - insetOuter - c, A4_H - insetOuter - c],
  ];
  for (const [cx, cy] of corners) {
    page.drawRectangle({ x: cx, y: cy, width: c, height: c, color: COLORS.gold });
  }
}

function drawDotLeader(page, font, xStart, xEnd, y, size, color) {
  const gap = xEnd - xStart;
  if (gap <= 12) return;
  const unit = ' .';
  const unitW = font.widthOfTextAtSize(unit, size);
  const count = Math.floor((gap - 6) / unitW);
  if (count <= 0) return;
  page.drawText(unit.repeat(count), {
    x: xStart + 2,
    y,
    size,
    font,
    color,
  });
}

function drawCenteredText(page, text, y, font, size, color) {
  const clean = cleanText(text);
  const w = font.widthOfTextAtSize(clean, size);
  page.drawText(clean, { x: (A4_W - w) / 2, y, size, font, color });
}

function drawAccentRule(page, x, y, w) {
  const seg1 = Math.min(82, w * 0.22);
  page.drawRectangle({ x, y, width: seg1, height: 1.6, color: COLORS.terracotta });
  page.drawRectangle({ x: x + seg1 + 4, y: y + 0.4, width: w - seg1 - 4, height: 0.7, color: COLORS.gold });
}

function drawFramedImage(page, img, x, y, w, h) {
  page.drawRectangle({
    x: x - 1.5,
    y: y - 1.5,
    width: w + 3,
    height: h + 3,
    color: COLORS.creamCard,
    borderColor: COLORS.goldHairline,
    borderWidth: 0.7,
  });
  const scale = Math.min(w / img.width, h / img.height);
  const fitW = img.width * scale;
  const fitH = img.height * scale;
  page.drawImage(img, {
    x: x + (w - fitW) / 2,
    y: y + (h - fitH) / 2,
    width: fitW,
    height: fitH,
  });
}

function drawMinimalEmblem(page, x, y, size, label, fontSerifBold) {
  // Refined typographic monogram mark (replaces ugly gray placeholder boxes)
  const cx = x + size / 2;
  const cy = y + size / 2;
  page.drawRectangle({
    x,
    y,
    width: size,
    height: size,
    color: COLORS.creamCard,
    borderColor: COLORS.goldHairline,
    borderWidth: 0.6,
  });
  page.drawRectangle({
    x: x + 2.5,
    y: y + 2.5,
    width: size - 5,
    height: size - 5,
    borderColor: COLORS.divider,
    borderWidth: 0.35,
  });
  const ch = cleanText(label || 'C').slice(0, 1).toUpperCase() || 'C';
  const fsSize = size >= 34 ? 13 : 9.5;
  const tw = fontSerifBold.widthOfTextAtSize(ch, fsSize);
  page.drawText(ch, {
    x: cx - tw / 2,
    y: cy - fsSize * 0.34,
    size: fsSize,
    font: fontSerifBold,
    color: COLORS.terracottaSoft,
  });
}

async function loadImageCached(pdfDoc, cache, fullPath) {
  if (!fullPath || !fsSync.existsSync(fullPath)) return null;
  if (cache.has(fullPath)) return cache.get(fullPath);
  const bytes = await fs.readFile(fullPath);
  const ext = path.extname(fullPath).toLowerCase();
  const embedded = ext === '.png' ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
  cache.set(fullPath, embedded);
  return embedded;
}

function resolveDishThumbPath(menuEntry) {
  if (!menuEntry || menuEntry.hasPhoto === false) return null;
  const raw = String(menuEntry.imagenUrl || menuEntry.image || '').trim();
  if (!raw) return null;
  const baseName = path.basename(raw.split('?')[0]);
  if (NON_DISH_IMAGE_BLOCK.has(baseName.toLowerCase())) return null;

  const jpgName = baseName.replace(/\.(webp|avif|png|jpeg)$/i, '.jpg');
  const thumbCandidate = path.join(THUMBS_DIR, jpgName);
  if (fsSync.existsSync(thumbCandidate)) return thumbCandidate;

  const rel = raw.replace(/^\.\//, '').replace(/^\//, '').replace(/\.(webp|avif)$/i, '.jpg');
  const backupCandidate = path.join(BACKUP_DIR, rel);
  if (fsSync.existsSync(backupCandidate)) return backupCandidate;

  return null;
}

function formatAllergenTags(dish, enriched) {
  const list =
    Array.isArray(enriched.alergenos) && enriched.alergenos.length
      ? enriched.alergenos.map((a) => ALLERGEN_LABELS_CA[String(a).toLowerCase()] || String(a))
      : Array.isArray(dish.tags)
        ? dish.tags
        : [];
  const clean = list.map((t) => cleanText(t)).filter(Boolean);
  return clean.length ? clean.join(' · ') : '';
}

function drawPageFooter(page, fontSans, fontSansBold, pageNum, totalPages, marginX) {
  const lineY = 48;
  page.drawLine({
    start: { x: marginX, y: lineY },
    end: { x: A4_W - marginX, y: lineY },
    thickness: 0.6,
    color: COLORS.goldHairline,
  });
  const left = cleanText('Can Trencadís · Preus amb IVA inclòs · Al·lèrgens (UE 1169/2011): consulti possibles traces en brasa/cuina compartida · cantrencadis.com');
  page.drawText(left, { x: marginX, y: 34, size: 6.4, font: fontSans, color: COLORS.inkMuted });
  const pgLabel = cleanText(`Pàg. ${pageNum} / ${totalPages}`);
  const tw = fontSansBold.widthOfTextAtSize(pgLabel, 7.2);
  page.drawText(pgLabel, {
    x: A4_W - marginX - tw,
    y: 34,
    size: 7.2,
    font: fontSansBold,
    color: COLORS.goldDeep,
  });
}

async function main() {
  const t0 = Date.now();
  const contenido = JSON.parse(await fs.readFile(CONTENIDO_PATH, 'utf8'));
  const menuItems = JSON.parse(await fs.readFile(MENU_PATH, 'utf8'));
  const byId = new Map((Array.isArray(menuItems) ? menuItems : []).map((m) => [m.id, m]));
  const categories = Array.isArray(contenido.carta) ? contenido.carta : [];
  const totalPages = categories.length + 1;
  const totalDishes = categories.reduce((sum, c) => sum + (Array.isArray(c.platos) ? c.platos.length : 0), 0);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('Carta Oficial · Can Trencadis');
  pdfDoc.setAuthor('Can Trencadis · Rambla del Poblenou, 88, Barcelona');
  pdfDoc.setSubject("Cuina de mercat, arrossos en paella fina i brasa viva d'alzina");
  pdfDoc.setCreator('Can Trencadis Editorial PDF Generator');

  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const imgCache = new Map();
  const marginX = 44;
  const innerW = A4_W - marginX * 2;
  const todayLabel = new Intl.DateTimeFormat('ca-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // =========================================================================
  // PAGE 1: WARM CREAM EDITORIAL COVER + INDEX
  // =========================================================================
  const cover = pdfDoc.addPage([A4_W, A4_H]);
  drawEditorialFrame(cover, 20, 26);

  // Subtle decorative top band
  const topLabel = cleanText('BARCELONA · POBLENOU · EST. 2018');
  drawCenteredText(cover, topLabel, A4_H - 66, fontSansBold, 7.6, COLORS.goldDeep);

  // Centered Isotipo emblem (tiny crisp PNG already in repo)
  const isoImg = await loadImageCached(pdfDoc, imgCache, path.join(THUMBS_DIR, 'isotipo.png'));
  if (isoImg) {
    const iw = 54;
    const ih = (isoImg.height / isoImg.width) * iw;
    cover.drawImage(isoImg, { x: (A4_W - iw) / 2, y: A4_H - 134, width: iw, height: ih });
  }

  // Ornamental divider
  cover.drawLine({ start: { x: A4_W / 2 - 90, y: A4_H - 154 }, end: { x: A4_W / 2 + 90, y: A4_H - 154 }, thickness: 0.7, color: COLORS.gold });

  // Editorial Title
  drawCenteredText(cover, 'CAN TRENCADÍS', A4_H - 208, fontSerifBold, 34, COLORS.ink);
  drawCenteredText(cover, 'La Carta', A4_H - 242, fontSerifItalic, 20, COLORS.terracotta);
  drawCenteredText(
    cover,
    "Cuina de mercat, arrossos en paella fina i brasa viva d'alzina",
    A4_H - 268,
    fontSerifItalic,
    11.5,
    COLORS.inkBody
  );

  // Small horizontal terracotta rule
  cover.drawRectangle({ x: A4_W / 2 - 28, y: A4_H - 286, width: 56, height: 1.6, color: COLORS.terracotta });

  // Contact line on cover
  drawCenteredText(
    cover,
    'Rambla del Poblenou, 88 · 08005 Barcelona',
    A4_H - 310,
    fontSansBold,
    8.6,
    COLORS.ink
  );
  drawCenteredText(
    cover,
    '+34 934 50 89 78  ·  hola@cantrencadis.com  ·  cantrencadis.cat',
    A4_H - 325,
    fontSans,
    8.0,
    COLORS.inkMuted
  );

  // Index card panel
  const idxTop = A4_H - 364;
  const idxBoxH = 318;
  cover.drawRectangle({
    x: marginX,
    y: idxTop - idxBoxH,
    width: innerW,
    height: idxBoxH,
    color: COLORS.creamCard,
    borderColor: COLORS.goldHairline,
    borderWidth: 0.75,
  });

  let cy = idxTop - 28;
  drawCenteredText(cover, `ÍNDEX DE SECCIONS · ${totalDishes} PLATS`, cy, fontSansBold, 7.8, COLORS.terracotta);
  cy -= 12;
  drawAccentRule(cover, marginX + 26, cy, innerW - 52);
  cy -= 20;

  categories.forEach((cat, idx) => {
    const meta = SECTION_META[cat.id] || { label: cat.titulo || cat.id, subtitle: '' };
    const count = Array.isArray(cat.platos) ? cat.platos.length : 0;
    const rowX = marginX + 28;
    const rowRight = A4_W - marginX - 28;

    const numTxt = `0${idx + 1}`;
    cover.drawText(numTxt, { x: rowX, y: cy, size: 11.5, font: fontSerifBold, color: COLORS.terracotta });

    const labelTxt = cleanText(meta.label);
    const labelX = rowX + 28;
    cover.drawText(labelTxt, { x: labelX, y: cy, size: 11.2, font: fontSerifBold, color: COLORS.ink });

    const pgTxt = cleanText(`${count} plats   ·   Pàg. ${idx + 2}`);
    const pgW = fontSansBold.widthOfTextAtSize(pgTxt, 8.2);
    cover.drawText(pgTxt, { x: rowRight - pgW, y: cy + 1, size: 8.2, font: fontSansBold, color: COLORS.goldDeep });

    const leaderStart = labelX + fontSerifBold.widthOfTextAtSize(labelTxt, 11.2) + 8;
    const leaderEnd = rowRight - pgW - 8;
    drawDotLeader(cover, fontSans, leaderStart, leaderEnd, cy + 1, 7.5, COLORS.goldHairline);

    const subTxt = cleanText(meta.subtitle);
    if (subTxt) {
      const subLine = wrapText(subTxt, fontSerifItalic, 7.8, innerW - 84, 1)[0] || '';
      cover.drawText(subLine, { x: labelX, y: cy - 12, size: 7.8, font: fontSerifItalic, color: COLORS.inkMuted });
    }

    if (idx < categories.length - 1) {
      cover.drawLine({
        start: { x: rowX, y: cy - 20 },
        end: { x: rowRight, y: cy - 20 },
        thickness: 0.4,
        color: COLORS.divider,
      });
    }
    cy -= 36;
  });

  // Schedule & update date below index
  const metaY = idxTop - idxBoxH - 28;
  drawCenteredText(
    cover,
    'Dimarts a Diumenge  ·  Dinar 13:00-16:00  ·  Sopar 20:00-23:30  ·  Dilluns tancat',
    metaY,
    fontSans,
    7.8,
    COLORS.inkBody
  );
  drawCenteredText(
    cover,
    `Carta actualitzada: ${todayLabel}`,
    metaY - 16,
    fontSerifItalic,
    8.2,
    COLORS.goldDeep
  );

  drawPageFooter(cover, fontSans, fontSansBold, 1, totalPages, marginX);

  // =========================================================================
  // PAGES 2-8: ONE ELEGANT A4 SHEET PER CATEGORY
  // =========================================================================
  let withPhotoCount = 0;
  let emblemCount = 0;

  for (let idx = 0; idx < categories.length; idx++) {
    const cat = categories[idx];
    const meta = SECTION_META[cat.id] || { label: cat.titulo || cat.id, subtitle: '' };
    const dishes = Array.isArray(cat.platos) ? cat.platos : [];
    const dense = dishes.length > 10;

    const page = pdfDoc.addPage([A4_W, A4_H]);
    drawEditorialFrame(page, 18, 23);

    // Running header
    let y = A4_H - 46;
    page.drawText(cleanText(`0${idx + 1} · ${meta.label.toUpperCase()}`), {
      x: marginX,
      y,
      size: 7.4,
      font: fontSansBold,
      color: COLORS.terracotta,
    });
    const rhRight = cleanText('CAN TRENCADÍS · RAMBLA DEL POBLENOU, 88');
    const rhW = fontSans.widthOfTextAtSize(rhRight, 7.2);
    page.drawText(rhRight, { x: A4_W - marginX - rhW, y, size: 7.2, font: fontSans, color: COLORS.inkMuted });

    y -= 8;
    page.drawLine({ start: { x: marginX, y }, end: { x: A4_W - marginX, y }, thickness: 0.6, color: COLORS.goldHairline });

    // Section title block
    y -= 28;
    page.drawText(cleanText(meta.label), {
      x: marginX,
      y,
      size: 24,
      font: fontSerifBold,
      color: COLORS.ink,
    });
    const countTag = cleanText(`${dishes.length} plats`);
    const ctW = fontSansBold.widthOfTextAtSize(countTag, 7.8);
    page.drawText(countTag, {
      x: A4_W - marginX - ctW,
      y: y + 4,
      size: 7.8,
      font: fontSansBold,
      color: COLORS.goldDeep,
    });

    y -= 15;
    page.drawText(cleanText(meta.subtitle), {
      x: marginX,
      y,
      size: 9.2,
      font: fontSerifItalic,
      color: COLORS.inkMuted,
    });

    y -= 11;
    drawAccentRule(page, marginX, y, innerW);
    y -= 18;

    const availBottom = 60;
    const availH = y - availBottom;

    if (dense) {
      // Crisp 2-column classic menu grid for dense sections (e.g. Per Compartir: 19 dishes)
      const cols = 2;
      const gapX = 22;
      const rows = Math.ceil(dishes.length / cols);
      const colW = (innerW - gapX) / cols;
      const rowH = Math.min(62, availH / rows);

      // Vertical hairline column rule
      page.drawLine({
        start: { x: marginX + colW + gapX / 2, y: y + 2 },
        end: { x: marginX + colW + gapX / 2, y: y - rows * rowH + 8 },
        thickness: 0.45,
        color: COLORS.divider,
      });

      for (let d = 0; d < dishes.length; d++) {
        const dish = dishes[d];
        const col = d % cols;
        const row = Math.floor(d / cols);
        const cx = marginX + col * (colW + gapX);
        const rowTop = y - row * rowH;

        const enriched = byId.get(dish.id) || {};
        const thumbPath = resolveDishThumbPath(enriched);
        const img = thumbPath ? await loadImageCached(pdfDoc, imgCache, thumbPath) : null;

        let textX = cx;
        let textW = colW;
        if (img) {
          const tw = 44;
          const th = 34;
          drawFramedImage(page, img, cx, rowTop - th - 2, tw, th);
          textX = cx + tw + 9;
          textW = colW - tw - 9;
          withPhotoCount++;
        } else {
          emblemCount++;
        }

        const priceStr = cleanText(formatEuro(dish.precio));
        const priceW = fontSansBold.widthOfTextAtSize(priceStr, 8.2);
        const titleMaxW = textW - priceW - 8;
        const titleText = wrapText(dish.nombre, fontSerifBold, 8.7, titleMaxW, 1)[0] || '';
        const titleY = rowTop - 10;

        page.drawText(titleText, {
          x: textX,
          y: titleY,
          size: 8.7,
          font: fontSerifBold,
          color: COLORS.ink,
        });
        page.drawText(priceStr, {
          x: cx + colW - priceW,
          y: titleY,
          size: 8.2,
          font: fontSansBold,
          color: COLORS.terracotta,
        });
        const tW = fontSerifBold.widthOfTextAtSize(titleText, 8.7);
        drawDotLeader(page, fontSans, textX + tW + 3, cx + colW - priceW - 4, titleY, 6.5, COLORS.divider);

        const descLines = wrapText(dish.descripcion || enriched.descripcion || '', fontSans, 6.7, textW, 2);
        let dy = titleY - 10.5;
        for (const line of descLines) {
          page.drawText(line, { x: textX, y: dy, size: 6.7, font: fontSans, color: COLORS.inkBody });
          dy -= 8.5;
        }

        const alText = formatAllergenTags(dish, enriched);
        if (alText) {
          const alLine = wrapText(alText.toUpperCase(), fontSansBold, 5.4, textW, 1)[0] || '';
          page.drawText(alLine, { x: textX, y: Math.max(rowTop - rowH + 10, dy - 1), size: 5.4, font: fontSansBold, color: COLORS.goldDeep });
        }

        // Subtle bottom divider inside column
        if (row < rows - 1) {
          page.drawLine({
            start: { x: cx, y: rowTop - rowH + 5 },
            end: { x: cx + colW, y: rowTop - rowH + 5 },
            thickness: 0.4,
            color: COLORS.divider,
          });
        }
      }
    } else {
      // Spacious single-column editorial layout for categories <= 10 dishes
      const slotH = Math.min(84, availH / Math.max(1, dishes.length));
      const hasAnyPhoto = dishes.some((dish) => Boolean(resolveDishThumbPath(byId.get(dish.id) || {})));
      const mediaW = hasAnyPhoto ? 74 : 28;
      const mediaH = hasAnyPhoto ? 54 : 28;

      for (let d = 0; d < dishes.length; d++) {
        const dish = dishes[d];
        const rowTop = y - d * slotH;
        const rowMidY = rowTop - slotH / 2 + 2;
        const enriched = byId.get(dish.id) || {};
        const thumbPath = resolveDishThumbPath(enriched);
        const img = thumbPath ? await loadImageCached(pdfDoc, imgCache, thumbPath) : null;

        if (img) {
          const iy = rowMidY - mediaH / 2;
          drawFramedImage(page, img, marginX, iy, mediaW, mediaH);
          withPhotoCount++;
        } else {
          const embSize = hasAnyPhoto ? 36 : 26;
          const ex = marginX + (mediaW - embSize) / 2;
          const ey = rowMidY - embSize / 2;
          drawMinimalEmblem(page, ex, ey, embSize, dish.nombre, fontSerifBold);
          emblemCount++;
        }

        const bx = marginX + mediaW + 14;
        const bw = A4_W - marginX - bx;
        const priceStr = cleanText(formatEuro(dish.precio));
        const priceW = fontSerifBold.widthOfTextAtSize(priceStr, 11.4);
        const titleMaxW = bw - priceW - 14;
        const titleText = wrapText(dish.nombre, fontSerifBold, 11.5, titleMaxW, 1)[0] || '';
        const titleY = rowTop - Math.min(20, slotH * 0.28);

        page.drawText(titleText, {
          x: bx,
          y: titleY,
          size: 11.5,
          font: fontSerifBold,
          color: COLORS.ink,
        });
        page.drawText(priceStr, {
          x: A4_W - marginX - priceW,
          y: titleY,
          size: 11.4,
          font: fontSerifBold,
          color: COLORS.terracotta,
        });
        const tW = fontSerifBold.widthOfTextAtSize(titleText, 11.5);
        drawDotLeader(page, fontSans, bx + tW + 6, A4_W - marginX - priceW - 6, titleY, 7.6, COLORS.goldHairline);

        const descLines = wrapText(dish.descripcion || enriched.descripcion || '', fontSans, 8.4, bw, 2);
        let dy = titleY - 14;
        for (const line of descLines) {
          page.drawText(line, { x: bx, y: dy, size: 8.4, font: fontSans, color: COLORS.inkBody });
          dy -= 11.5;
        }

        const alText = formatAllergenTags(dish, enriched);
        if (alText) {
          const alLine = wrapText(`AL·LÈRGENS / ETIQUETES: ${alText.toUpperCase()}`, fontSansBold, 6.2, bw, 1)[0] || '';
          page.drawText(alLine, {
            x: bx,
            y: Math.max(rowTop - slotH + 12, dy - 2),
            size: 6.2,
            font: fontSansBold,
            color: COLORS.goldDeep,
          });
        }

        if (d < dishes.length - 1) {
          page.drawLine({
            start: { x: marginX, y: rowTop - slotH + 4 },
            end: { x: A4_W - marginX, y: rowTop - slotH + 4 },
            thickness: 0.45,
            color: COLORS.divider,
          });
        }
      }
    }

    drawPageFooter(page, fontSans, fontSansBold, idx + 2, totalPages, marginX);
  }

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  await fs.writeFile(OUT_PATH, pdfBytes);

  const kb = (pdfBytes.byteLength / 1024).toFixed(1);
  const ms = Date.now() - t0;
  console.log(
    `[build-pdf] OK (pdf-lib editorial): ${OUT_PATH} (${kb} KB, ${totalPages} hojas A4, ${totalDishes} platos: ${withPhotoCount} con foto, ${emblemCount} emblema tipográfico, ${ms} ms)`
  );
}

main().catch((err) => {
  console.error('[build-pdf] Error:', err);
  process.exitCode = 1;
});
