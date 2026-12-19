# PENDIENTES DE PROPIEDAD — CAN TRENCADIS

Lista consolidada de todos los datos reales no confirmados que permanecen marcados explícitamente como `[PENDIENTE: …]` en código (`src/config/restaurant.js`, `public/data/restaurant.json`, `assets/data/i18n/{ca,es,en}.json`, `app.js`, `legal.js`, `aviso-legal.html`, `eventos.html` e `historia.html`).

> **Regla aplicada:** No se ha inventado ningún dato legal, fiscal, de aforo, biográfico ni operativo.

## 1. Datos fiscales y legales obligatorios (LSSI-CE / RGPD)

| Campo | Ubicación en código | Qué debe aportar propiedad |
| :--- | :--- | :--- |
| Razón social completa | `src/config/restaurant.js`, `public/data/restaurant.json`, `aviso-legal.html`, `legal.js`, `app.js`, `assets/data/i18n/*.json` | Nombre mercantil exacto de la sociedad o titular autónomo. |
| NIF / CIF | `src/config/restaurant.js`, `public/data/restaurant.json`, `legal.js`, `aviso-legal.html` | Identificación fiscal oficial. |
| Registro Mercantil | `src/config/restaurant.js`, `public/data/restaurant.json`, `legal.js`, `aviso-legal.html` | Tomo, folio, hoja e inscripción en el Registro Mercantil de Barcelona (si es SL/SA). |
| Registro Sanitario y Hojas de Reclamación | `src/config/restaurant.js`, `public/data/restaurant.json`, `legal.js`, `aviso-legal.html` | Número de registro sanitario y disponibilidad de hojas oficiales. |
| Representante legal | `src/config/restaurant.js`, `public/data/restaurant.json` | Nombre y apellidos del administrador o titular. |

## 2. Operativa, calendario e idioma (`Europe/Madrid`)

| Concepto | Ubicación | Acción requerida |
| :--- | :--- | :--- |
| Festivos cerrados (`festivosCerrados`) | `src/config/restaurant.js`, `public/data/restaurant.json` | Añadir fechas reales ISO `YYYY-MM-DD` en el array `hours.holidaysClosed` (cuando haya fechas cargadas, tanto el badge de horario como los formularios de reserva/eventos bloquearán automáticamente esos días). |
| Horarios especiales de festivos | `src/config/restaurant.js` | Confirmar si el restaurante abre en Navidad, Sant Esteve, Año Nuevo, Reyes, Semana Santa o agosto. |

## 3. Eventos, aforos y grupos (`eventos.html`)

| Concepto | Ubicación | Acción requerida |
| :--- | :--- | :--- |
| Aforo máximo sala interior | `eventos.html`, `app.js`, `assets/data/i18n/*.json` (`eventsPage.space1Cap`) | Confirmar capacidad máxima exacta de comensales en mesa larga / sala. |
| Aforo mesas agrupables en terraza | `eventos.html`, `app.js`, `assets/data/i18n/*.json` (`eventsPage.space2Cap`) | Confirmar número máximo de plazas o mesas agrupables en Rambla del Poblenou. |
| Condiciones de aperitivo en barra | `eventos.html`, `app.js`, `assets/data/i18n/*.json` (`eventsPage.space3Cap`) | Confirmar aforo y duración máxima para cóctel de bienvenida. |
| Paga y señal (`> 12` comensales) y bebidas incluidas | `eventos.html`, `app.js`, `assets/data/i18n/*.json` (`eventsPage.cond3` y `depositAlert`) | Definir si se aplica fianza previa por comensal y qué bebidas incluye el menú de 37,50 €. |

## 4. Historia, equipo y canales opcionales

| Concepto | Ubicación | Acción requerida |
| :--- | :--- | :--- |
| Apellidos y biografía del chef y equipo | `historia.html`, `app.js`, `assets/data/i18n/*.json` (`historyPage.teamPendingNote`), `src/config/restaurant.js` | Aportar apellidos reales y trayectoria verificada de Santi, Shan y Patrick. |
| Tarjetas regalo (`tarjetaRegaloUrl`) | `src/config/restaurant.js`, `public/data/restaurant.json`, `src/layoutHydrator.js` | Insertar URL real de pasarela o mantener oculto `[data-gift-card-block]`. |
| Endpoint Newsletter doble opt-in | `src/config/restaurant.js`, `public/data/restaurant.json`, `src/layoutHydrator.js` | Configurar endpoint real RGPD si se activa captación de boletín. |
| Google Place ID y enlace directo de reseñas | `src/config/restaurant.js`, `public/data/restaurant.json` | Confirmar `ChIJ...` exacto para enlazar reseñas verificadas. |
| Redes sociales adicionales (`extraSocialLinks`) | `src/config/restaurant.js`, `public/data/restaurant.json`, `src/layoutHydrator.js` | Añadir URLs reales de TikTok, TripAdvisor o TheFork si existen cuentas oficiales. |

## 5. Seguridad y despliegue (GitHub privado + Netlify Free)

| Elemento | Archivo | Acción de infraestructura requerida |
| :--- | :--- | :--- |
| Autenticación HTTP Basic en borde para `/admin`, `/admin.html`, `/admin.js`, `/admin/menu/*`, `/admin/reservas/*`, `/admin/ayuda.html` | `netlify.toml` (`path = "/admin*"`) + `netlify/edge-functions/admin-auth.ts` | La función es *fail-closed* (devuelve `401` si no está configurada). En **Netlify → Site configuration → Environment variables**, añadir `ADMIN_BASIC_AUTH` con formato `usuario:contraseña_segura` (sin subir valores al repositorio). No se requiere Supabase ni Cloudflare Access. |
| Encabezados de seguridad y caché | `_headers`, `netlify.toml` | `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: no-store, max-age=0`, `X-Frame-Options: DENY` y CSP estricta con hashes SHA-256 (`npm run csp:hashes`). |
| Traducciones ES/EN de 40 platos derivados | `public/data/menu.json` (generado por `npm run sync:menu`) | Tras unificar `assets/data/contenido.json` (52 platos) → `public/data/menu.json` (52 platos), 12 conservan traducción ES/EN previa y 40 quedan con `nombre_es`/`nombre_en`/`descripcion_es`/`descripcion_en` vacíos (no inventados) para completar con el propietario. |
| Archivo `docs/showcase/` fuera de `dist/` | `docs/showcase/` (no entra en `dist/`) | Contiene maqueta comercial y dos `.mp4` (3,4 MB en total), excluidos del build de Vite. Confirmar con el propietario si se mantiene archivado en el repo privado o se mueve fuera. |

## 6. Activación comercial y paso a producción al entregar la web

| Paso | Ubicación | Acción requerida al cerrar acuerdo |
| :--- | :--- | :--- |
| Activar envío real por WhatsApp (`preHandoverPreview`) | `src/config/restaurant.js` (línea 7) | Cambiar `preHandoverPreview: true` a `preHandoverPreview: false` para habilitar el envío directo por WhatsApp al `+34 934 50 89 78`, recompilar con `npm run build` y regenerar CSP con `npm run csp:hashes`. |
| Email destinatario en Formbase | Panel de Formbase (`https://formbase.dev/s/tDTnYqaWX07xmEk` → *Settings → Notifications*) | Confirmar que las solicitudes de reserva, contacto y eventos llegan al buzón real de recepción (`hola@cantrencadis.com` o el definitivo de propiedad). |
| URL directa de TripAdvisor | `index.html`, `carta.html`, `historia.html`, `visita.html`, `reservar.html`, `contacto.html` | Sustituir el enlace de búsqueda en TripAdvisor por la URL exacta de la ficha verificada del propietario (Google Maps y TheFork `r862792` ya enlazan a fichas verificadas). |
| Publicación y dominio | GitHub repo privado + Netlify Free (0 €/año) | Conectar el repo privado a Netlify Free (`npm run build` / `dist`), añadir dominio propio opcional (~15 €/año) el día de la entrega, definir `ADMIN_BASIC_AUTH` y decidir flujo de actualización de textos/carta (commit en GitHub o edición guiada con `npm run sync:menu`). |
| Checklist final en producción | Dominio final + navegador real | Verificar `/admin.html` y `/admin/menu/` sin sesión → `401`, envío Formbase → `/gracias.html` (`ct_ultima_reserva`), splash `3–5 s`, pruebas en iOS Safari / Android Chrome y Lighthouse/PageSpeed tras el despliegue. |

