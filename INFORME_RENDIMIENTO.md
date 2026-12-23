# INFORME DE RENDIMIENTO Y CORE WEB VITALS — CAN TRENCADIS

Estado actualizado tras las optimizaciones de audio MP3, eliminación de doble render en `carta.html` y endurecimiento de cabeceras para **Cloudflare Pages** (`dist/`, 22 HTML).

## 1. Optimizaciones clave aplicadas

- **`carta.html` sin doble renderizado (`C-03`):**
  - Antes: `#carta-pro-root` (`17.091 px`, 52 platos) + `#full-menu-body` (`8.953 px`, 52 platos duplicados) = **`28.127 px`** de altura en escritorio.
  - Ahora: `#full-menu-body` permanece oculto por defecto (`hidden`, `aria-hidden="true"`, `.carta-full-fallback`) y solo se muestra si falla `cartaPro.js`, sin JavaScript (`<noscript>`) o al imprimir (`@media print` / `beforeprint`).
- **Audio ambiental MP3 optimizado (`C-09`):**
  - `public/assets/audio/ambiente.mp3` recomprimido de **`5.6 MB`** (`5:30` stereo 141 kbps) a **`~1.1 MB`** (`1:55` mono 80 kbps, 44.1 kHz, fade-in 2 s / fade-out 3 s).
  - Mantiene `preload="none"` para impacto cero en la carga inicial.
- **Splash Screen ágil con control por sesión (`sessionStorage.ct_splash_seen`):**
  - Se omite en navegación interna reciente (`< 30 s`) y respeta `prefers-reduced-motion`.
- **Caché HTTP y `bfcache` (`_headers` + `public/_redirects` + `_routes.json`):**
  - HTML público con `Cache-Control: public, max-age=0, must-revalidate` para mantener compatibilidad con **Back/Forward Cache**.
  - `src/cartaPro.js` carga `./data/menu.json` con ruta relativa y `cache: 'default'`; datos JSON con `max-age=60, stale-while-revalidate=300`.
  - Assets estáticos con hash (`/assets/*.js`, `/assets/*.css`, imágenes, fuentes): `public, max-age=31536000, immutable`.
  - Panel privado (`/admin*`): `no-store, no-cache, must-revalidate, max-age=0` y `X-Robots-Tag: noindex, nofollow, noarchive`.
- **Seguridad y red (`_headers`):**
  - CSP pública endurecida sin comodines `https:`, con `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, `X-Frame-Options: SAMEORIGIN` y `frame-ancestors 'self'`.
  - Hashes SHA-256 sincronizados automáticamente con `npm run csp:hashes`.
- **PDF editorial ligero:** `public/descargas/carta-can-trencadis.pdf` = **`113 KB`** (8 páginas A4, 52/52 platos).

## 2. Verificación automatizada

- `npm run test:e2e` (Playwright) verifica `0` errores de consola, `0` violaciones CSP y medición de CLS en `index.html`, `carta.html`, `reservar.html`, `visita.html` y `contacto.html` (1280×800 y 375×800).
- `npm run test:phase2` verifica las 9 invariantes de rendimiento/arquitectura/integraciones.

## 3. Verificación en red real (pendiente tras deploy en Cloudflare Pages)

Una vez conectado el repositorio privado a **Cloudflare Pages** y desplegado en el dominio final:

```bash
npx lighthouse https://cantrencadis.com --view
```

para validar métricas CrUX/Lighthouse de campo (LCP, INP, CLS) en red 4G real.
