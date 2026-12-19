import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const caData = JSON.parse(fs.readFileSync(path.join(rootDir, 'assets/data/i18n/ca.json'), 'utf8'));
const menuCategories = caData.menu?.categories || [];
const specialMenus = caData.menu?.specialMenus || [];

const WIN1252_EXTRA = {
  '€': 0x80,
  '‚': 0x82,
  '„': 0x84,
  '…': 0x85,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
  '·': 0xb7,
  '«': 0xab,
  '»': 0xbb,
  '€ ': 0x80,
};

function toWinAnsiHex(str) {
  const bytes = [];
  for (const ch of String(str || '')) {
    if (ch in WIN1252_EXTRA) {
      bytes.push(WIN1252_EXTRA[ch]);
    } else {
      const code = ch.charCodeAt(0);
      if (code >= 32 && code <= 255) {
        bytes.push(code);
      } else if (code === 0x2019 || code === 0x2018) {
        bytes.push(0x27);
      } else {
        bytes.push(0x20);
      }
    }
  }
  return '<' + bytes.map((b) => b.toString(16).padStart(2, '0')).join('') + '>';
}

function wrapText(text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars && line) {
      lines.push(line);
      line = w;
    } else {
      line = (line + ' ' + w).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

const PAGE_W = 595.28; // A4 width pt
const PAGE_H = 841.89; // A4 height pt
const MARGIN_X = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const pages = [];

function startSheet(sectionHeaderLabel = '') {
  const ops = [];
  // Warm stone background
  ops.push('0.969 0.949 0.914 rg');
  ops.push(`0 0 ${PAGE_W} ${PAGE_H} re f`);
  // Subtle outer gold frame
  ops.push('0.776 0.635 0.420 RG 0.8 w');
  ops.push(`22 22 ${PAGE_W - 44} ${PAGE_H - 44} re S`);

  if (sectionHeaderLabel) {
    // Crisp running top bar on interior section sheets
    ops.push('BT /F4 8 Tf 0.588 0.239 0.133 rg');
    ops.push(`${MARGIN_X} ${PAGE_H - 42} Td ${toWinAnsiHex(sectionHeaderLabel.toUpperCase())} Tj ET`);
    const brandRight = 'CAN TRENCADIS · RAMBLA DEL POBLENOU, 88';
    const rx = PAGE_W - MARGIN_X - brandRight.length * 4.3;
    ops.push('BT /F3 7.5 Tf 0.45 0.40 0.35 rg');
    ops.push(`${rx.toFixed(1)} ${PAGE_H - 42} Td ${toWinAnsiHex(brandRight)} Tj ET`);
    ops.push('0.776 0.635 0.420 RG 0.6 w');
    ops.push(`${MARGIN_X} ${PAGE_H - 50} m ${PAGE_W - MARGIN_X} ${PAGE_H - 50} l S`);
  }
  return ops;
}

function drawCategoryBanner(ops, chapterIdx, label, subtitle, startY) {
  let y = startY;
  const chapterStr = `CAPITOL 0${chapterIdx}`;
  ops.push('BT /F4 8.5 Tf 0.588 0.239 0.133 rg');
  ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(chapterStr)} Tj ET`);
  y -= 20;

  ops.push('BT /F2 20 Tf 0.082 0.110 0.094 rg');
  ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(String(label || ''))} Tj ET`);
  y -= 15;

  if (subtitle) {
    ops.push('BT /F3 9.5 Tf 0.34 0.31 0.28 rg');
    ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(subtitle)} Tj ET`);
    y -= 12;
  }

  ops.push('0.588 0.239 0.133 RG 1.2 w');
  ops.push(`${MARGIN_X} ${y} m ${MARGIN_X + 110} ${y} l S`);
  ops.push('0.776 0.635 0.420 RG 0.6 w');
  ops.push(`${MARGIN_X + 110} ${y} m ${PAGE_W - MARGIN_X} ${y} l S`);
  return y - 22;
}

// 1. COVER & TABLE OF CONTENTS SHEET (Page 1)
{
  const ops = startSheet('');
  // Deep charcoal cover banner
  ops.push('0.082 0.110 0.094 rg');
  ops.push(`22 ${PAGE_H - 250} ${PAGE_W - 44} 228 re f`);
  // Gold bottom border of banner
  ops.push('0.776 0.635 0.420 RG 1.6 w');
  ops.push(`22 ${PAGE_H - 250} m ${PAGE_W - 22} ${PAGE_H - 250} l S`);

  ops.push('BT /F4 9 Tf 0.776 0.635 0.420 rg');
  ops.push(`${MARGIN_X} ${PAGE_H - 64} Td ${toWinAnsiHex('CARTA OFICIAL DE CUINA I CELLER  ·  EDICIO 2026')} Tj ET`);

  ops.push('BT /F2 34 Tf 0.910 0.780 0.494 rg');
  ops.push(`${MARGIN_X} ${PAGE_H - 110} Td ${toWinAnsiHex('CAN TRENCADIS')} Tj ET`);

  ops.push('BT /F1 13 Tf 0.969 0.949 0.914 rg');
  ops.push(`${MARGIN_X} ${PAGE_H - 136} Td ${toWinAnsiHex('Cuina mediterrania de mercat, arrossos en paella fina i brasa viva d\'alzina')} Tj ET`);

  ops.push('BT /F3 9.5 Tf 0.86 0.82 0.76 rg');
  ops.push(`${MARGIN_X} ${PAGE_H - 170} Td ${toWinAnsiHex('Rambla del Poblenou, 88  ·  08005 Barcelona  ·  Tel. +34 934 50 89 78')} Tj ET`);

  ops.push('BT /F3 9 Tf 0.776 0.635 0.420 rg');
  ops.push(`${MARGIN_X} ${PAGE_H - 190} Td ${toWinAnsiHex('Dimarts a Diumenge: 13:00-16:00 / 20:00-23:30  ·  Dilluns tancat per descans')} Tj ET`);

  ops.push('BT /F3 8.5 Tf 0.78 0.74 0.68 rg');
  ops.push(`${MARGIN_X} ${PAGE_H - 210} Td ${toWinAnsiHex('Preus amb IVA inclos  ·  Servei en sala, terrassa a la Rambla i barra')} Tj ET`);

  // Index Section on Cover Sheet
  let y = PAGE_H - 295;
  ops.push('BT /F4 9 Tf 0.588 0.239 0.133 rg');
  ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex('INDEX DE SECCIONS')} Tj ET`);
  y -= 22;

  ops.push('BT /F2 18 Tf 0.082 0.110 0.094 rg');
  ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex('Contingut de la Carta')} Tj ET`);
  y -= 14;

  ops.push('0.776 0.635 0.420 RG 0.8 w');
  ops.push(`${MARGIN_X} ${y} m ${PAGE_W - MARGIN_X} ${y} l S`);
  y -= 26;

  menuCategories.forEach((cat, idx) => {
    const pageNum = idx + 2;
    const chNum = String(idx + 1).padStart(2, '0');
    ops.push('BT /F2 12 Tf 0.588 0.239 0.133 rg');
    ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(chNum)} Tj ET`);

    ops.push('BT /F4 11.5 Tf 0.082 0.110 0.094 rg');
    ops.push(`${MARGIN_X + 30} ${y} Td ${toWinAnsiHex(cat.label || '')} Tj ET`);

    const pLabel = `Pag. 0${pageNum}`;
    const px = PAGE_W - MARGIN_X - pLabel.length * 5.2;
    ops.push('BT /F4 10 Tf 0.45 0.40 0.35 rg');
    ops.push(`${px.toFixed(1)} ${y} Td ${toWinAnsiHex(pLabel)} Tj ET`);
    y -= 13;

    if (cat.subtitle) {
      ops.push('BT /F3 8.5 Tf 0.36 0.33 0.30 rg');
      ops.push(`${MARGIN_X + 30} ${y} Td ${toWinAnsiHex(cat.subtitle)} Tj ET`);
      y -= 10;
    }

    ops.push('0.85 0.80 0.72 RG 0.5 w');
    ops.push(`${MARGIN_X} ${y} m ${PAGE_W - MARGIN_X} ${y} l S`);
    y -= 20;
  });

  // Philosophy / Notice box at bottom of cover
  if (specialMenus.length > 0) {
    const sm = specialMenus[0];
    y -= 8;
    ops.push('0.925 0.882 0.820 rg');
    ops.push(`${MARGIN_X} ${y - 62} ${CONTENT_W} 68 re f`);
    ops.push('0.776 0.635 0.420 RG 0.9 w');
    ops.push(`${MARGIN_X} ${y - 62} ${CONTENT_W} 68 re S`);
    ops.push('0.588 0.239 0.133 RG 3 w');
    ops.push(`${MARGIN_X} ${y - 62} m ${MARGIN_X} ${y + 6} l S`);

    ops.push('BT /F4 11 Tf 0.082 0.110 0.094 rg');
    ops.push(`${MARGIN_X + 14} ${y - 14} Td ${toWinAnsiHex(`${sm.title}  ·  ${sm.price}`)} Tj ET`);

    const smLines = wrapText(sm.description || '', 88);
    let smY = y - 29;
    for (const line of smLines) {
      ops.push('BT /F3 8.5 Tf 0.28 0.25 0.22 rg');
      ops.push(`${MARGIN_X + 14} ${smY} Td ${toWinAnsiHex(line)} Tj ET`);
      smY -= 11;
    }
  }

  pages.push(ops.join('\n'));
}

// 2. ONE DEDICATED SHEET PER CATEGORY (No mixed categories, zero trailing blank gaps)
menuCategories.forEach((cat, idx) => {
  const chapterNum = idx + 1;
  const dishes = cat.dishes || [];
  const ops = startSheet(`0${chapterNum}. ${cat.label}`);
  let y = drawCategoryBanner(ops, chapterNum, cat.label, cat.subtitle, PAGE_H - 76);

  if (dishes.length > 10) {
    // 2-column layout so large categories (e.g. Per Compartir with 19 dishes) fit cleanly on ONE dedicated sheet!
    const colGap = 24;
    const colW = (CONTENT_W - colGap) / 2;
    const mid = Math.ceil(dishes.length / 2);
    const cols = [dishes.slice(0, mid), dishes.slice(mid)];

    cols.forEach((colDishes, colIdx) => {
      const colX = MARGIN_X + colIdx * (colW + colGap);
      let cy = y;
      for (const dish of colDishes) {
        const name = String(dish.name || '');
        const price = String(dish.price || '');
        const maxTitleChars = 34;
        const titleLines = wrapText(name, maxTitleChars);

        ops.push('BT /F4 9.5 Tf 0.082 0.110 0.094 rg');
        ops.push(`${colX} ${cy} Td ${toWinAnsiHex(titleLines[0] || '')} Tj ET`);

        const priceX = colX + colW - price.length * 5.2;
        ops.push('BT /F4 9.2 Tf 0.588 0.239 0.133 rg');
        ops.push(`${priceX.toFixed(1)} ${cy} Td ${toWinAnsiHex(price)} Tj ET`);
        cy -= 10.5;

        if (titleLines.length > 1) {
          ops.push('BT /F4 9.5 Tf 0.082 0.110 0.094 rg');
          ops.push(`${colX} ${cy} Td ${toWinAnsiHex(titleLines.slice(1).join(' '))} Tj ET`);
          cy -= 10.5;
        }

        const descLines = wrapText(dish.description || '', 48);
        for (const dl of descLines) {
          ops.push('BT /F3 7.8 Tf 0.28 0.25 0.22 rg');
          ops.push(`${colX} ${cy} Td ${toWinAnsiHex(dl)} Tj ET`);
          cy -= 9.2;
        }

        if (dish.condition) {
          const condLines = wrapText(dish.condition, 48);
          for (const cl of condLines) {
            ops.push('BT /F4 7.2 Tf 0.588 0.239 0.133 rg');
            ops.push(`${colX} ${cy} Td ${toWinAnsiHex(cl)} Tj ET`);
            cy -= 8.8;
          }
        }

        if (Array.isArray(dish.tags) && dish.tags.length > 0) {
          const tagStr = dish.tags.join(' · ');
          const tagLines = wrapText(tagStr, 54);
          for (const tl of tagLines) {
            ops.push('BT /F3 7 Tf 0.48 0.42 0.34 rg');
            ops.push(`${colX} ${cy} Td ${toWinAnsiHex(tl)} Tj ET`);
            cy -= 8.5;
          }
        }

        ops.push('0.88 0.84 0.78 RG 0.4 w');
        ops.push(`${colX} ${cy + 2} m ${colX + colW} ${cy + 2} l S`);
        cy -= 8.5;
      }
    });
  } else {
    // 1-column generous editorial layout
    for (const dish of dishes) {
      const name = String(dish.name || '');
      const price = String(dish.price || '');
      ops.push('BT /F4 11 Tf 0.082 0.110 0.094 rg');
      ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(name)} Tj ET`);

      const priceX = PAGE_W - MARGIN_X - price.length * 5.8;
      ops.push('BT /F4 10.5 Tf 0.588 0.239 0.133 rg');
      ops.push(`${priceX.toFixed(1)} ${y} Td ${toWinAnsiHex(price)} Tj ET`);
      y -= 13;

      const descLines = wrapText(dish.description || '', 86);
      for (const dl of descLines) {
        ops.push('BT /F3 9 Tf 0.28 0.25 0.22 rg');
        ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(dl)} Tj ET`);
        y -= 11;
      }

      if (dish.condition) {
        const condLines = wrapText(dish.condition, 86);
        for (const cl of condLines) {
          ops.push('BT /F4 8.2 Tf 0.588 0.239 0.133 rg');
          ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(cl)} Tj ET`);
          y -= 10;
        }
      }

      if (Array.isArray(dish.tags) && dish.tags.length > 0) {
        const tagStr = dish.tags.join(' · ');
        ops.push('BT /F3 8 Tf 0.48 0.42 0.34 rg');
        ops.push(`${MARGIN_X} ${y} Td ${toWinAnsiHex(tagStr)} Tj ET`);
        y -= 10;
      }

      ops.push('0.86 0.82 0.74 RG 0.5 w');
      ops.push(`${MARGIN_X} ${y + 2} m ${PAGE_W - MARGIN_X} ${y + 2} l S`);
      y -= 14;
    }

    // Add Menú del Dia highlight at the bottom of the final category sheet
    if (idx === menuCategories.length - 1 && specialMenus.length > 0) {
      const sm = specialMenus[0];
      const boxTop = Math.min(y - 8, 175);
      ops.push('0.925 0.882 0.820 rg');
      ops.push(`${MARGIN_X} ${boxTop - 64} ${CONTENT_W} 64 re f`);
      ops.push('0.776 0.635 0.420 RG 0.9 w');
      ops.push(`${MARGIN_X} ${boxTop - 64} ${CONTENT_W} 64 re S`);
      ops.push('0.588 0.239 0.133 RG 3 w');
      ops.push(`${MARGIN_X} ${boxTop - 64} m ${MARGIN_X} ${boxTop} l S`);

      ops.push('BT /F4 11 Tf 0.082 0.110 0.094 rg');
      ops.push(`${MARGIN_X + 14} ${boxTop - 18} Td ${toWinAnsiHex(`${sm.title}  ·  ${sm.price}`)} Tj ET`);

      const smLines = wrapText(sm.description || '', 84);
      let smY = boxTop - 34;
      for (const line of smLines) {
        ops.push('BT /F3 8.5 Tf 0.28 0.25 0.22 rg');
        ops.push(`${MARGIN_X + 14} ${smY} Td ${toWinAnsiHex(line)} Tj ET`);
        smY -= 11;
      }
    }
  }

  pages.push(ops.join('\n'));
});

// Add crisp footer to every page
for (let p = 0; p < pages.length; p++) {
  pages[p] += `\n0.776 0.635 0.420 RG 0.5 w\n${MARGIN_X} 48 m ${PAGE_W - MARGIN_X} 48 l S`;
  pages[p] += `\nBT /F3 7.8 Tf 0.45 0.40 0.35 rg ${MARGIN_X} 34 Td ${toWinAnsiHex(
    `Can Trencadis  ·  Rambla del Poblenou, 88, 08005 Barcelona  ·  Tel. +34 934 50 89 78  ·  Pag. ${String(p + 1).padStart(2, '0')} / ${String(pages.length).padStart(2, '0')}`
  )} Tj ET`;
}

// Build raw PDF 1.4 objects
const objects = [];
const addObj = (body) => {
  objects.push(body);
  return objects.length;
};

addObj('<< /Type /Catalog /Pages 2 0 R >>');
const pageIds = [];
const font1 = '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>';
const font2 = '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>';
const font3 = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
const font4 = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

addObj('');
const f1Id = addObj(font1);
const f2Id = addObj(font2);
const f3Id = addObj(font3);
const f4Id = addObj(font4);

for (const pageStream of pages) {
  const streamBytes = Buffer.byteLength(pageStream, 'latin1');
  const contentId = addObj(`<< /Length ${streamBytes} >>\nstream\n${pageStream}\nendstream`);
  const pageId = addObj(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${f1Id} 0 R /F2 ${f2Id} 0 R /F3 ${f3Id} 0 R /F4 ${f4Id} 0 R >> >> /Contents ${contentId} 0 R >>`
  );
  pageIds.push(pageId);
}

objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
const offsets = [0];
for (let i = 0; i < objects.length; i++) {
  offsets.push(Buffer.byteLength(pdf, 'latin1'));
  pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
}
const xrefStart = Buffer.byteLength(pdf, 'latin1');
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (let i = 1; i <= objects.length; i++) {
  pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
}
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

const outDir = path.join(rootDir, 'public', 'descargas');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'carta-can-trencadis.pdf');
fs.writeFileSync(outFile, Buffer.from(pdf, 'latin1'));
const stats = fs.statSync(outFile);
console.log(`Generated ${outFile} (${pages.length} sectioned pages, ${(stats.size / 1024).toFixed(1)} KB)`);
