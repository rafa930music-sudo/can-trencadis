# Can Trencadis · Rambla del Poblenou, 88 · Barcelona

Web multipágina estática de **Can Trencadis** construida con HTML semántico, Design System modular CSS (`src/styles/` + `main.css`) y JavaScript vanilla (`CA | ES | EN`), optimizada para SEO local, accesibilidad WCAG 2.2 AA, rendimiento móvil y mantenimiento autónomo mediante archivos JSON.

---

## 1. Requisitos y comandos de verificación

- **Sin base de datos obligatoria:** funciona en cualquier hosting estático (Netlify, Vercel, GitHub Pages, Apache/Nginx).
- **Requisitos de desarrollo / QA:** Node.js `>= 18`.

```bash
npm install
npm run sync:menu    # Sincroniza public/data/menu.json desde assets/data/contenido.json (52 platos)
npm run i18n:check   # Verifica paridad de las 1.037 claves entre ca.json, es.json y en.json
npm run csp:hashes   # Regenera hashes SHA-256 de CSP en _headers, netlify.toml y vercel.json
npm run qa:check     # Verifica 14 JSON, pureza de tokens CSS, 21 HTML, CSP y enlaces locales
npm run lint         # Validación TypeScript (tsc --noEmit)
npm run build        # Compila los 21 puntos de entrada en dist/
```

---

## 2. Arquitectura de archivos principales

- `index.html`, `carta.html`, `carta-3d.html`, `historia.html`, `eventos.html`, `visita.html`, `contacto.html` — Páginas públicas con SEO local, `hreflang`, canonical, OpenGraph, Twitter Cards y Schema.org JSON-LD.
- `aviso-legal.html`, `privacidad.html`, `cookies.html`, `condiciones-reserva.html`, `accesibilidad.html`, `legal.html` — Documentación legal LSSI-CE, RGPD (con revocación de consentimiento en 1 clic en `cookies.html`) y accesibilidad.
- `404.html` y `offline.html` — Páginas personalizadas de error y sin conexión con paridad completa de cabecera, selector de idioma y pie de página.
- `main.css` y `src/styles/{tokens,base,layout,components,pages,utilities}.css` — Sistema de diseño unificado sin valores de color/fuente fuera de `tokens.css` (`styles.css` reenvía a `main.css`).
- `src/config/restaurant.js` + `public/data/restaurant.json` — Configuración centralizada (horarios `Europe/Madrid`, `hours.holidaysClosed` en formato ISO `YYYY-MM-DD`, contacto, umbral de fianza >12 personas y campos marcados como `[PENDIENTE: …]`).
- `app.js` + `src/` (`cartaPro.js`, `cookieConsent.js`, `layoutHydrator.js`, `galleryLightbox.js`, `faqAccordion.js`, `mobileActions.js`, `dish3d.js`) — Interactividad modular sin JavaScript ni CSS inline, estado vivo en cabecera y mapa Google click-to-load revocable bajo RGPD.
- `admin.html`, `admin/ayuda.html`, `admin/menu/index.html` — Panel CMS offline/estático (`noindex, nofollow, noarchive`, `Cache-Control: no-store`).
- Documentación técnica del proyecto: `PENDIENTES.md`, `docs/DESIGN-SYSTEM.md`, `docs/COHESION-REPORT.md`, `INFORME_RENDIMIENTO.md` y `QA.md`.
- `assets/img/` — Fotografías en **AVIF + WebP + JPEG** (`400w`, `800w`).
- `assets/data/i18n/{ca,es,en}.json` + `assets/data/{contenido,imagenes}.json` — Contenidos e internacionalización.
- `scripts/backup.js` — Copia automática en `backups/YYYY-MM-DD/` (conserva los últimos 30 snapshots).

> **Datos pendientes de propiedad:** Consulta la lista completa y exacta en [`PENDIENTES.md`](./PENDIENTES.md) antes de lanzar en producción.

---

## 3. Despliegue rápido y protección `/admin`

### Netlify / Vercel / Cloudflare Pages
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- Los archivos `_headers`, `netlify.toml` y `vercel.json` configuran automáticamente HSTS, CSP estricta, caché inmutable para `/assets/*` y `X-Robots-Tag: noindex, nofollow, noarchive` + `Cache-Control: no-store` en `/admin`, `/admin.html` y `/admin/*`.

### Protección obligatoria en servidor para `/admin`
El panel `/admin`, `/admin.html` y `/admin/*` está protegido en servidor (fail-closed, devuelve `401` si falta la variable de entorno):
- **Netlify:** Edge Function `netlify/edge-functions/admin-auth.ts` activada en `netlify.toml` para `/admin*`. Configura la variable de entorno `ADMIN_BASIC_AUTH=usuario:contraseña_segura` en **Site configuration → Environment variables**.
- **Vercel:** Edge Middleware `middleware.ts` activado en `/admin*`. Configura `ADMIN_BASIC_AUTH=usuario:contraseña_segura` en **Project Settings → Environment Variables**.
- **Cloudflare Pages:** crea una política **Cloudflare Zero Trust Access** restringiendo `/admin*` al correo del restaurante.

---

## 4. Correo, copias de seguridad y analítica

- **Contacto directo por defecto:** WhatsApp `+34 934 50 89 78` y correo `hola@cantrencadis.com` (con soporte opcional para webhook/API asignando `window.CAN_TRENCADIS_RESERVAS_API`).
- **Analítica (`src/analytics.js` + `src/cookieConsent.js`):** Plausible sin cookies cargado únicamente en producción si el usuario activa la categoría *Analíticas*; al revocar el consentimiento se eliminan el script y la cola en memoria.
- **Backups locales:** `node scripts/backup.js` guarda snapshot fechado en `backups/YYYY-MM-DD/` (retención de 30 copias).
