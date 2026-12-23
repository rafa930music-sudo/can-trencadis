# INFORME DE VERIFICACIÓN QA — CAN TRENCADIS

Registro actualizado de las comprobaciones estáticas, de seguridad, accesibilidad y E2E sobre **Cloudflare Pages** (22 HTML, 1.038 claves i18n, 52/52 platos).

## 1. Matriz de resultados

| Comprobación | Comando / Método | Resultado | Detalle verificado |
| :--- | :--- | :---: | :--- |
| **Paridad i18n (`ca`, `es`, `en`)** | `npm run i18n:check` | **PASS** | `1.038` claves sincronizadas en `ca.json`, `es.json` y `en.json`; paridad de `340` claves HTML en `app.js`. |
| **Sintaxis JSON completa** | `npm run qa:check` | **PASS** | `14` archivos `.json` parseados sin errores. |
| **Pureza Design System (`tokens.css`)** | `npm run qa:check` | **PASS** | `7` hojas CSS principales verificadas sin colores/fuentes literales fuera de `tokens.css`. |
| **Auditoría HTML, CSP y enlaces locales** | `npm run qa:check` | **PASS** | `22` archivos `.html` verificados sin referencias rotas, sin inline handlers/styles y sin `.mp4`/`showcase` en `dist/`. |
| **Tipado TypeScript (`checkJs`)** | `npx tsc --noEmit` | **PASS** | `0` errores de compilación o tipos. |
| **Hashes SHA-256 de CSP** | `npm run csp:hashes` | **PASS** | Regenerados en `_headers` y `dist/_headers` sin comodines `https:`. |
| **Suite Fase 2** | `npm run test:phase2` | **PASS** | `9/9` comprobaciones automatizadas (sitemap 12 URLs, `_redirects`, CSP/noindex, bfcache, `menu.json` 52 platos, ICS RFC 5545, `bookingClient`). |
| **Build de producción multi-página** | `npm run build` | **PASS** | `sync:menu` + `build:pdf` (`113 KB`) + `vite build` (`22` HTML en `dist/`). |
| **E2E Playwright sobre `dist/`** | `npm run test:e2e` | **PASS** | Cookie banner no tapa flotantes (1280×800 y 375×800), `carta.html` sin doble render (52 platos visibles), `reservar.html` (fecha min, privacidad, honeypot `aria-hidden`, TheFork), `0` errores de consola y `0` violaciones CSP en `index`/`carta`/`reservar`/`visita`/`contacto`. |

## 2. Correcciones aplicadas en la ronda P0/P1/P2

1. **C-02 (Cookie banner vs flotantes):** `src/consentManager.js` alterna `body.has-cookie-banner` al abrir/cerrar/reabrir y `src/styles/components.css` oculta temporalmente `.floating-left` y `.floating-actions` con `pointer-events: none` (WCAG 2.4.11).
2. **C-03 (Doble render en `carta.html`):** `#full-menu-body` y `#carta-cat-nav` permanecen ocultos cuando `#carta-pro-root` hidrata; visibles solo con `<noscript>`, en error de carga o al imprimir (`@media print`).
3. **C-04 (CSP endurecida + HSTS + `frame-ancestors`):** `_headers` y `scripts/update-csp-hashes.mjs` eliminan comodines `https:` en `/*` y `/admin*`, añaden `Strict-Transport-Security`, `X-Frame-Options` y `frame-ancestors`.
4. **C-06 (`og:*` y `twitter:*` únicos):** las 14 páginas públicas tienen `og:title`, `og:description`, `twitter:title` y `twitter:description` propios.
5. **C-09 (Audio ligero):** `public/assets/audio/ambiente.mp3` recomprimido de `5.6 MB` a **`~1.1 MB`** (`80 kbps` mono, `44.1 kHz`).
6. **C-10 (A11y + timing-safe):** `skip-link` en las 5 páginas de `/admin/` y `carta/pdf.html`, `aria-hidden="true"` en el honeypot `b_url_security`, `.bottom-nav-item` a `12px`, `.mode-tab-btn`/`.img-fallback-box::before` a `11px`, y `timingSafeEqualStr` sobre SHA-256 de longitud fija en `functions/admin/_middleware.ts` y `functions/admin/api/publish.ts`.
7. **V-10 / V-08 / V-03:** creados `wrangler.toml`, `_routes.json` y `docs/DEPLOY.md`; añadido `<meta name="robots" content="index, follow" />` en páginas legales; documentación sincronizada a Cloudflare Pages.

## 3. Verificaciones pendientes en entorno real

- Respuesta `401` real en Cloudflare Pages (`/admin.html`) y publicación `POST /admin/api/publish` tras configurar env vars.
- Políticas RLS de Supabase y entrega efectiva de correos en Formbase.
- Datos legales definitivos del propietario y `preHandoverPreview: false` el día de la entrega.
