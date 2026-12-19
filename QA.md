# INFORME DE VERIFICACIÓN QA — CAN TRENCADIS

Registro exacto de las comprobaciones ejecutadas sobre el proyecto tras todos los cambios aplicados.

## 1. Matriz de resultados

| Comprobación | Comando / Método | Resultado | Detalle verificado |
| :--- | :--- | :---: | :--- |
| **Paridad i18n (`ca`, `es`, `en`)** | `npm run i18n:check` | **PASS** | `1000` claves exactas sincronizadas en `ca.json`, `es.json` y `en.json` (`0` claves faltantes o sobrantes). |
| **Sintaxis JSON completa** | `npm run qa:check` | **PASS** | `14` archivos `.json` parseados sin errores (`restaurant.json`, `contenido.json`, `imagenes.json`, `i18n/*.json`, `menu.json`, etc.). |
| **Pureza Design System (`tokens.css`)** | `npm run qa:check` | **PASS** | `8` hojas CSS verificadas: `0` colores hex/rgb/hsl literales y `0` `font-family` literales fuera de `src/styles/tokens.css`. |
| **Auditoría HTML, CSP y enlaces locales** | `npm run qa:check` | **PASS** | `19` archivos `.html` verificados: `0` `?v=`, `0` Service Workers, `0` `<script>` ejecutables inline, `0` atributos `style="..."` o `on*=`, `0` referencias locales rotas, `0` restos de `America/Toronto`. |
| **Tipado TypeScript (`checkJs`)** | `npm run lint` (`tsc --noEmit`) | **PASS** | `0` errores de compilación o tipos en `app.js`, `dish3d.js`, `legal.js`, `admin.js` y `src/**/*.js`. |
| **Build de producción multi-página** | `npm run build` (`vite build`) | **PASS** | `56` módulos transformados en `1.19 s`; `19` HTML generados en `dist/`; `dist/assets/main-*.css` (`197.98 kB` / `35.51 kB` gzip) sin advertencias PostCSS ni de activos CSS. |
| **Auditoría de archivos huérfanos** | Script Node de grafo de referencias | **PASS** | `0` archivos no referenciados entre los `19` HTML, `20` módulos en `src/` y `9` hojas CSS. |
| **Cabeceras de seguridad (`/admin` y CSP)** | Revisión + verificación en `_headers`, `netlify.toml`, `vercel.json` | **PASS** | `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: no-store, max-age=0` y `X-Frame-Options: DENY` aplicados para `/admin`, `/admin.html` y `/admin/*`. |

## 2. Flujos funcionales verificados en código

1. **Horario oficial y festivos (`Europe/Madrid`):** `getMadridDateIso()` + `isHolidayDate()` integrados en `app.js` y `legal.js`; hidratación automática en cabecera (`src/layoutHydrator.js`), drawer, footer, `visita.html` y rechazo en formularios (`booking.errHolidayClosed`).
2. **Eventos y grupos (`eventos.html`):** aviso dinámico `#events-deposit-alert` al superar `12` comensales, rechazo de festivos cerrados, prevención de doble envío, estado `.is-loading` y fallback directo por WhatsApp (`+34 934 50 89 78`) / correo (`hola@cantrencadis.com`).
3. **Consentimiento RGPD (`src/cookieConsent.js` + `cookies.html` + `visita.html`):** revocación en 1 clic (`revokeCookieConsent()`), limpieza de scripts de analítica y restauración inmediata de la tarjeta de consentimiento del mapa mediante evento `ct:consent-revoked`.
4. **Resiliencia sin red (`offline.html`) y error (`404.html`):** ambas comparten cabecera, selector de idioma, drawer y footer completos con `main.css` y recarga declarativa sin JavaScript inline.

## 3. Advertencias conocidas no bloqueantes del bundler

- `vendor-three-*.js` (`615.55 kB`) supera el umbral informativo de `500 kB` de Vite al agrupar Three.js en su propio chunk manual (`manualChunks`), cargado solo bajo demanda al abrir experiencias 3D.
- `src/dish3d.js` aparece importado dinámicamente en modales desde `app.js` y estáticamente en páginas dedicadas 3D (`src/carta3dInline.js`, `src/carta3dPage.js`), comportamiento esperado por arquitectura multi-página.
