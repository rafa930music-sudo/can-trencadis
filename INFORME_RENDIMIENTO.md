# INFORME DE RENDIMIENTO Y CORE WEB VITALS — CAN TRENCADIS

Mediciones verificadas sobre el build de producción real (`npm run build` con Vite `v8.4.0` en `0.90 s`, Fase 2).

## 1. Artefactos de producción medidos (`dist/assets/`)

| Artefacto | Tamaño sin comprimir | Tamaño Gzip | Rol y estrategia de carga |
| :--- | :---: | :---: | :--- |
| `main-*.css` | `219.20 kB` | `38.68 kB` | Hoja única compilada desde `src/styles/{tokens,base,layout,components,pages,utilities}.css` |
| `app-*.js` | `220.16 kB` | `62.28 kB` | Runtime interactivo modular, formularios, `bookingClient`, filtros de carta y traducciones `CA/ES/EN` |
| `cartaPdf-*.css` | `25.75 kB` | `7.36 kB` | Estilos exclusivos de edición editorial A4 (`/carta/pdf.html`) |
| `cartaPdf-*.js` | `1.29 kB` | `0.68 kB` | Runtime ligero para vista de impresión A4 |
| `legal-*.js` | `37.85 kB` | `12.46 kB` | Cargado únicamente en `legal.html` |
| `layoutHydrator-*.js` | `26.61 kB` | `7.22 kB` | Hidratación de cabecera, horarios `Europe/Madrid` y enlaces |
| `consentManager-*.js` | `12.57 kB` | `4.18 kB` | Gestor RGPD granular + carga diferida de Plausible |
| `admin-*.js` + `adminMenu-*.js` | `38.03 kB` | `12.34 kB` | Panel privado (`/admin*`), nunca cargado en páginas públicas |
| `restaurant-*.js` | `3.47 kB` | `1.89 kB` | Fuente única de configuración (`src/config/restaurant.js`) |
| `analytics-*.js` | `1.08 kB` | `0.58 kB` | Emisor de eventos de conversión bajo consentimiento |

*Nota: los antiguos artefactos `vendor-three-*.js` y `dish3d-*.js` ya no forman parte del bundle público.*

## 2. Optimizaciones de LCP, INP, CLS y `bfcache` implementadas (Fase 1 + Fase 2)

- **Splash Screen ágil en móvil (`app.js` + `#ct-preload-script`):**
  - Duración máxima **`1.2 s` en móvil** (failsafe `1.6 s`, `300 ms` con `prefers-reduced-motion`).
  - Se muestra **1 vez por sesión** (`sessionStorage`) en navegación interna (conservando el comportamiento especial de `historia.html`).
  - `pointer-events: none !important` forzado en estados `is-hiding`/`is-hidden` para no bloquear toques en los CTAs de reserva.
- **Caché HTTP y `bfcache` (`_headers`, `netlify.toml`, `vercel.json`):**
  - HTML público servido con `Cache-Control: public, max-age=0, must-revalidate` y sin `<meta http-equiv="Cache-Control|Pragma|Expires">` para habilitar **Back/Forward Cache** en móvil.
  - `src/cartaPro.js` carga `./data/menu.json` con ruta relativa y `cache: 'default'` (sin `?_t=Date.now()` ni `no-store`); JSON servido con `public, max-age=60, stale-while-revalidate=300`.
  - Assets con hash (`/assets/*.js`, `/assets/*.css`, imágenes y fuentes): `public, max-age=31536000, immutable`.
  - Panel privado (`/admin*`): `no-store, no-cache, must-revalidate, max-age=0`.
- **Seguridad CSP endurecida:**
  - Eliminado el comodín `https:` de `script-src` en cabeceras públicas (`scripts/update-csp-hashes.mjs` mantiene `'self'`, los **2 hashes SHA-256** activos y `https://plausible.io`).
- **Imágenes y recursos externos:**
  - `AVIF + WebP + JPEG` (`400w`/`800w`) con `fetchpriority="high"` en Hero y `loading="lazy"` en galerías secundarias.
  - Google Maps con patrón **click-to-load** bajo consentimiento funcional y Plausible inyectado solo en producción tras consentimiento analítico.
- **Integridad automatizada (`npm run test:phase2`):**
  - Suite automatizada de 9 comprobaciones sobre `sitemap.xml`, redirecciones i18n, CSP, `bfcache`, `cartaPro.js`, `menu.json`, helpers de analítica, generación `.ics` RFC 5545 y contrato `bookingClient` (Supabase-first + fallback a Formbase).

## 3. Verificación en red real (pendiente tras deploy)

Tras desplegar `dist/` en Vercel o Netlify en `https://cantrencadis.com`, ejecutar:

```bash
npx lighthouse https://cantrencadis.com --view
```

para validar métricas reales de LCP, INP y CLS en móvil y escritorio.
