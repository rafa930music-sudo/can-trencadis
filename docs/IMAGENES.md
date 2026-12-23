# Gestión y optimización de imágenes · Can Trencadis

Política de formatos, compresión, inventario final y flujo de mantenimiento de imágenes en la web estática de **Can Trencadis** (`Vite` multipágina, `dependencies: {}`, Cloudflare Pages).

## 1. Política de formatos y excepciones

- **Formato principal de entrega:** **WebP** (compatible con todos los navegadores modernos) y **AVIF** progresivo mediante `<picture><source type="image/avif">...<source type="image/webp">...<img></picture>`.
- **Excepciones conservadas en JPG/PNG (6 archivos):**
  - `assets/img/og-image.jpg` — `1200×630` JPG (`211.5 KB`, q74) para compatibilidad universal con rastreadores OpenGraph, Twitter Cards y Schema.org.
  - `public/favicon.png` — Icono de pestaña `32×32`.
  - `public/apple-touch-icon.png` — Icono iOS `180×180`.
  - `public/icon-192.png` — Icono PWA `192×192`.
  - `public/icon-512.png` — Icono PWA `512×512`.
  - `public/icon-maskable-512.png` — Icono PWA maskable `512×512`.
- **Originales archivados (fuera de `dist/`):** `docs/backups-originales/` conserva los 23 JPG originales de `assets/img/`, los originales de splash/OG y el PNG no referenciado `bc120165-d834-4b83-ab34-bfba3765144c__1__94d106fa.png` (`2.9 MB`). Ningún backup entra en el build público.
- **Platos sin foto real:** se mantiene el placeholder editorial *«Foto en preparació»* (`docs/fotos-pendientes.md`). No se inventan ni sustituyen imágenes falsas.

## 2. Parámetros de compresión (`scripts/optimize-images.mjs`)

Herramienta local sin dependencias npm de ejecución (`dependencies: {}`): usa **ImageMagick `convert`** (AVIF 1.12.0, libwebp 1.2.2, libjpeg-turbo 2.1.2) y elimina metadatos EXIF/GPS (`-strip`).

| Grupo | Ancho máx. | Calidad WebP | Calidad AVIF | Calidad JPG | Objetivo |
|---|---:|---:|---:|---:|---|
| Splash horizontal | 1920 px | 74 | 48 | — | < 380 KB |
| Splash vertical | 1080 px | 74 | 48 | — | < 380 KB |
| `assets/img/og-image.jpg` | 1200×630 | — | — | 74 | < 250 KB |
| Recursos editoriales (`aistudio/*.webp`) | 1600 px | 76 | — | — | < 400 KB |
| Platos y galerías (`assets/img/**`) | 400 / 800 / original | 76 | 48–50 | — | Responsive `srcset` |

## 3. Inventario tras la optimización (`public/` + `assets/`)

| Formato | Cantidad | Peso total |
|---|---:|---:|
| WebP | 125 | 8.4 MB |
| AVIF | 73 | 2.8 MB |
| JPG (`og-image.jpg`) | 1 | 212 KB |
| PNG (favicon + iconos PWA) | 5 | 63 KB |

### Splash y OpenGraph verificados
- `public/assets/aistudio/horizontal-Splash-screen_a9ec3b42.avif`: `100.1 KB`
- `public/assets/aistudio/horizontal-Splash-screen_a9ec3b42.webp`: `161.2 KB` (antes `1779.0 KB`)
- `public/assets/aistudio/vertical-Splash-screen_8274c543.avif`: `101.6 KB`
- `public/assets/aistudio/vertical-Splash-screen_8274c543.webp`: `165.1 KB` (antes `1736.5 KB`)
- `assets/img/og-image.jpg`: `211.5 KB` (antes `733.8 KB`)

### Atributos de carga y accesibilidad en HTML
En las 21 páginas HTML del repositorio (`145` etiquetas `<img>`):
- `0` sin atributo `alt` (decorativas con `alt=""`).
- `0` sin `width` / `height` explícitos (evita CLS).
- `0` sin `decoding="async"`.
- Splash precargado en las 16 páginas públicas con `<link rel="preload" as="image" type="image/avif">` y `<picture>` con `media="(max-width: 767px)"` / `media="(min-width: 768px)"`.
- Imágenes fuera de pantalla con `loading="lazy"`; hero/splash críticos con `loading="eager"` y `fetchpriority="high"`.

## 4. Cómo añadir o sustituir una imagen

1. Coloca la foto en `assets/img/platos/` (o subcarpeta correspondiente) en minúsculas con guiones (`kebab-case`, p. ej. `suquet-peix.jpg`).
2. Ejecuta:
   ```bash
   npm run optimize:img
   ```
   El script es **idempotente**: genera WebP/AVIF, elimina metadatos EXIF/GPS, archiva el original en `docs/backups-originales/` y omite las excepciones protegidas.
3. Si actualizas la carta o una miniatura del PDF:
   ```bash
   npm run sync:menu && npm run build:pdf
   ```
4. Verifica y compila:
   ```bash
   npm run i18n:check && npm run build && npm run qa:check
   ```
