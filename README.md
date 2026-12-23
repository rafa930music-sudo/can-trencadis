# Can Trencadis · Rambla del Poblenou, 88 · Barcelona

Web multipágina estática de **Can Trencadis** construida con Vite (base `'./'`), HTML semántico, Design System modular CSS (`src/styles/` + `main.css`) y JavaScript vanilla trilingüe (`CA | ES | EN`), optimizada para SEO local, accesibilidad WCAG 2.2 AA, rendimiento móvil y despliegue en **Cloudflare Pages**.

---

## 1. Requisitos y comandos de verificación

- **Hosting objetivo:** Cloudflare Pages conectado a repositorio privado de GitHub (`wrangler.toml`, `_routes.json`, `_headers`, `public/_redirects`, `functions/admin/`).
- **Requisitos de desarrollo / QA:** Node.js `>= 18`.

```bash
npm install
npm run sync:menu    # Sincroniza public/data/menu.json desde assets/data/contenido.json (52 platos, 52/52 ES/EN)
npm run optimize:img # Convierte y optimiza imágenes a WebP/AVIF (originales en docs/backups-originales/)
npm run build:pdf    # Genera public/descargas/carta-can-trencadis.pdf optimizado (113 KB, 8 A4)
npm run i18n:check   # Verifica paridad de las 1.038 claves entre ca.json, es.json y en.json
npm run csp:hashes   # Regenera hashes SHA-256 de CSP en _headers y dist/_headers
npm run qa:check     # Verifica 14 JSON, pureza de tokens CSS, 22 HTML, CSP y enlaces locales
npm run test:phase2  # Suite de 9 comprobaciones automatizadas (sitemap, CSP, ICS, bookingClient)
npm run test:e2e     # Suite E2E Playwright contra dist/ (cookies, carta única, reservar, CSP)
npm run lint         # Validación TypeScript (tsc --noEmit)
npm run build        # Sincroniza carta, regenera PDF y compila los 22 HTML en dist/
npm run verify:all   # Cadena completa de validación y compilación
```

---

## 2. Arquitectura de archivos principales

- `index.html`, `carta.html`, `historia.html`, `eventos.html`, `visita.html`, `reservar.html`, `contacto.html`, `gracias.html` — Páginas públicas principales con SEO local, `hreflang`, canonical, `og:*` y `twitter:*` únicos por página y Schema.org JSON-LD.
- `aviso-legal.html`, `privacidad.html`, `cookies.html`, `condiciones-reserva.html`, `accesibilidad.html`, `legal.html` — Documentación legal LSSI-CE, RGPD (con revocación granular en 1 clic) y accesibilidad.
- `404.html` y `offline.html` — Páginas personalizadas de error y sin conexión.
- `carta/pdf.html` — Vista editorial imprimible A4 (`/descargas/carta-can-trencadis.pdf`).
- `admin.html`, `admin/ayuda.html`, `admin/menu/index.html`, `admin/reservas/index.html`, `admin/reservas/bandeja.html` — Suite privada (`/admin*`, `noindex, nofollow, noarchive`, `Cache-Control: no-store`).
- `main.css` y `src/styles/{tokens,base,layout,components,pages,utilities}.css` — Sistema de diseño unificado sin valores de color/fuente fuera de `tokens.css`.
- `src/config/restaurant.js` + `public/data/restaurant.json` — Configuración centralizada (horarios `Europe/Madrid`, `festivosCerrados`, contacto, Supabase y campos legales marcados como `PENDIENTE DE DATOS DEL TITULAR`).
- `functions/admin/_middleware.ts` + `functions/admin/api/publish.ts` — Middleware HTTP Basic Auth *fail-closed* (comparación SHA-256 en tiempo constante) y publicación autenticada de cambios de carta hacia GitHub.
- `wrangler.toml`, `_routes.json`, `_headers`, `public/_redirects` — Configuración completa de Cloudflare Pages (CSP endurecida sin comodines `https:`, HSTS, `frame-ancestors`, `X-Frame-Options` y enrutamiento de Functions).

---

## 3. Despliegue en Cloudflare Pages y documentación operativa

Consulta la guía paso a paso completa en [`docs/DEPLOY.md`](./docs/DEPLOY.md):
- **Build command:** `npm run sync:menu && npm run build:pdf && npm run build`
- **Build output directory:** `dist`
- **Variables de entorno (solo en dashboard de Cloudflare Pages):** `ADMIN_BASIC_AUTH`, `GITHUB_PUBLISH_TOKEN`, `GITHUB_REPO_OWNER`, `GITHUB_REPO_NAME`, `GITHUB_BRANCH`.
- **Pendientes del propietario:** Consulta [`PENDIENTES.md`](./PENDIENTES.md) antes del lanzamiento comercial.

---

## 4. Reservas, correo y analítica

- **Entrega dual (`src/bookingClient.js`):** API-first a Supabase (`reservas`) con copia espejo y fallback automático a Formbase (`https://formbase.dev/s/tDTnYqaWX07xmEk`), más confirmación en `/gracias.html` (`sessionStorage.ct_ultima_reserva`) y botón directo a TheFork (`r862792`).
- **Audio ambiental (`src/ambientAudio.js`):** reproductor HTML5 MP3 (`public/assets/audio/ambiente.mp3`, `~1.1 MB`, `preload="none"`, fade-in suave).
- **Analítica (`src/analytics.js` + `src/consentManager.js`):** Plausible sin cookies cargado únicamente en producción si el usuario activa la categoría *Analíticas*; al revocar el consentimiento se eliminan el script y la cola en memoria.
- **Mapa interactivo (`src/map/canTrencadisMap.js` + `src/map/can-trencadis-style.json`):** MapLibre GL JS (`maplibre-gl`, dependencia npm justificada junto a `pdf-lib`) cargado en *lazy load* con `IntersectionObserver` y tiles vectoriales de **OpenFreeMap** (`© OpenStreetMap contributors`, licencia ODbL). Sustituye al antiguo `<iframe>` de Google Maps, permitiendo endurecer la CSP con `frame-src 'none'`, `worker-src 'self' blob:` y fallback estático automático bajo `saveData`, falta de WebGL o error de red.

