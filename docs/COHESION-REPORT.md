# INFORME DE COHESIÓN Y ARQUITECTURA — CAN TRENCADIS

Auditoría consolidada tras la unificación del sistema de diseño, estructura HTML, metadatos SEO, formularios y módulos JavaScript en las 19 páginas del sitio.

## 1. Antes vs. Después

| Área | Estado previo | Estado tras intervención |
| :--- | :--- | :--- |
| **CSS principal** | Monolito `styles.css` (~9.500 líneas) con cientos de literales de color/fuente dispersos. | Dividido en 6 módulos (`tokens`, `base`, `layout`, `components`, `pages`, `utilities`) cargados desde `main.css`; `408` tonos deduplicados + tokens semánticos en `tokens.css`; `0` literales fuera de `tokens.css`. |
| **Hojas de estilo en HTML** | Enlaces directos a `./styles.css` / `/styles.css` sin capa unificada de tokens ni `offline.html`. | Las `18` páginas con CSS global enlazan `main.css` (`./main.css` o `/main.css`); `carta/pdf.html` importa `./pdf.css` conectado a `src/styles/tokens.css`. |
| **Estado del restaurante (`Europe/Madrid`)** | Horario mostrado principalmente en drawer/footer/visita; sin comprobación unificada de `festivosCerrados`. | `isHolidayDate(getMadridDateIso())` aplicado en tiempo real tanto al estado vivo (incluyendo `.live-status-pill--header` inyectado en cabecera) como al bloqueo de fechas en reservas y eventos. |
| **Formularios de contacto y eventos** | Validación y estados heterogéneos; falta de contenedor visual de confirmación en `contacto.html` y aviso `> 12` comensales en `eventos.html`. | Validación unificada, estados `is-loading`, prevención de doble envío, `#contact-form-feedback`, `#events-deposit-alert` dinámico (`> 12`), rechazo de festivos y soporte opcional para `CAN_TRENCADIS_RESERVAS_API`. |
| **Páginas de error y sin red** | `404.html` aislada sin cabecera/drawer/footer completos; inexistencia de fallback `offline.html`. | `404.html` unificada con la navegación y footer reales; creada `offline.html` registrada en Vite (`vite.config.ts`) con recarga sin JS inline (`[data-offline-retry]`). |
| **SEO y metadatos** | `carta-3d.html`, `condiciones-reserva.html` y `accesibilidad.html` carecían de Twitter Cards o Schema.org JSON-LD; `sitemap.xml` sin `xhtml:link hreflang`. | Metadatos OG/Twitter, JSON-LD `WebPage` + `BreadcrumbList` y `sitemap.xml` con enlaces recíprocos `ca/es/en/x-default` completos. |
| **Seguridad `/admin`** | Protección básica en cliente; sin reglas explícitas de caché/indexación por ruta `/admin*` en los 3 proveedores. | `_headers`, `netlify.toml` y `vercel.json` endurecidos con `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: no-store, max-age=0` y `X-Frame-Options: DENY`. |
| **Privacidad RGPD** | Consentimiento granular sin botón directo de revocación en `cookies.html` ni desmontaje reactivo del mapa. | Botón de revocación en 1 clic (`revokeCookieConsent()`), insignia en vivo `[data-cookie-status]` y evento `ct:consent-revoked` que restaura la tarjeta consentida de Google Maps. |

## 2. Cobertura por página (`19` HTML totales)

- **Páginas públicas principales (`7`):** `index.html`, `carta.html`, `carta-3d.html`, `historia.html`, `eventos.html`, `visita.html`, `contacto.html` → `main.css`, header/drawer/footer compartidos, OG + Twitter + `hreflang` + JSON-LD.
- **Páginas legales y utilidad (`8`):** `aviso-legal.html`, `privacidad.html`, `cookies.html`, `condiciones-reserva.html`, `accesibilidad.html`, `legal.html`, `404.html`, `offline.html` → `main.css`, navegación compartida, paridad móvil/escritorio y traducción dinámica `CA/ES/EN`.
- **Impresión editorial (`1`):** `carta/pdf.html` + `carta/pdf.css` → conectado a `src/styles/tokens.css`.
- **Gestión privada (`3`, `noindex`):** `admin.html`, `admin/menu/index.html`, `admin/ayuda.html` → `main.css` y cabeceras `no-store`.

## 3. Auditoría de archivos huérfanos

- Comprobación automática sobre los `20` módulos en `src/`, `19` archivos HTML y `9` hojas CSS: **`0` archivos huérfanos o sin referencia** en todo el proyecto.
