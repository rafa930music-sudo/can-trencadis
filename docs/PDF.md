# Generador automático de PDF · Can Trencadis (`pdf-lib`)

La carta descargable `public/descargas/carta-can-trencadis.pdf` se genera de forma **100 % automática en Node.js puro** con **`pdf-lib`** (única dependencia añadida en `dependencies`), sin Playwright Chromium, sin Ghostscript y sin red externa.

## 1. Decisión técnica

| Aspecto | Antes | Ahora (`pdf-lib`) |
|---|---|---|
| Motor | Playwright Chromium + Ghostscript | `pdf-lib` (Node.js puro) |
| Fuentes | HTML/sistema Chromium | `StandardFonts` (TimesRoman / Helvetica) |
| Imágenes | Base64 WebP en HTML | Miniaturas JPEG/PNG en `scripts/pdf-thumbs/` (235 KB total) |
| Tiempo de build | ~6–12 s + binario Chromium | **< 1 s** |
| Tamaño PDF | 338 KB | **< 350 KB** (8 hojas A4) |
| Compatibilidad Cloudflare Pages | Requiere binario de navegador | Funciona nativamente en cualquier runner Node |

> `pdf-lib` no admite WebP directamente. Por ello se conservan copias redimensionadas JPEG/PNG en `scripts/pdf-thumbs/` (`280px` platos, `840px` portada) con respaldo a `docs/backups-originales/`.

## 2. Estructura del PDF (8 hojas A4)

1. **Portada + Índice (Pàg. 01):** fotografía de portada con scrim esmeralda, isotipo, logotipo, título *«La Carta»*, dirección *Rambla del Poblenou, 88 · Barcelona*, fecha de edición, índice de las 7 categorías con número de platos y página, y bloque de horario/contacto.
2. **Secciones (Pàg. 02–08):** una hoja A4 por categoría (*Per Compartir*, *De l'Hort*, *Ous Estrellats*, *Arrossos i Pasta*, *Carns a la Brasa*, *Del Mar i Llotja*, *Postres i Celler*).
   - Categorías ≤ 10 platos: retícula editorial de 1 columna.
   - Categorías > 10 platos (*Per Compartir*, 19 platos): retícula compacta de 2 columnas.
   - Cada plato muestra: nombre (CA), precio tabular, descripción corta (máx. 100 caracteres), alérgenos/etiquetas compactos y miniatura real o placeholder *«FOTO PENDENT»*.
   - Pie con dirección, teléfono, `cantrencadis.cat` y número de página (`Pag. XX / 08`).

## 3. Cómo funciona en local

```bash
npm run sync:menu && npm run build:pdf && npm run build
```

- `npm run sync:menu`: sincroniza `public/data/menu.json` desde la fuente canónica `assets/data/contenido.json` (52 platos).
- `npm run build:pdf`: regenera `public/descargas/carta-can-trencadis.pdf`.
- `npm run build`: compila Vite y copia el PDF actualizado a `dist/descargas/carta-can-trencadis.pdf`.

## 4. Cómo funciona en Cloudflare Pages

En el panel de **Cloudflare Pages → Settings → Builds & deployments → Build command**, configura manualmente:

```bash
npm run sync:menu && npm run build:pdf && npm run build
```

Cada vez que el propietario publique cambios en `/admin/menu/` o se haga push a la rama principal, Cloudflare Pages regenerará `menu.json`, el PDF descargable y `dist/` automáticamente.

## 5. Cómo añadir un plato nuevo o cambiar una foto

1. Añade o edita el plato en `/admin/menu/` (o en `assets/data/contenido.json`).
2. Si incluye fotografía real nueva, guarda el original optimizado con `npm run optimize:img` y genera su miniatura JPEG en `scripts/pdf-thumbs/<nombre>.jpg` (280 px de ancho, calidad 68).
3. Ejecuta:
   ```bash
   npm run sync:menu && npm run build:pdf && npm run build
   ```
4. Verifica que el PDF mantiene 8 hojas A4 y pesa menos de 500 KB.
