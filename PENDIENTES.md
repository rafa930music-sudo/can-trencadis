# PENDIENTES DEL PROPIETARIO Y DESPLIEGUE — CAN TRENCADIS

Lista consolidada de todo lo que **NO puede completarse automáticamente en código** porque depende de datos reales del propietario, credenciales de hosting o pruebas en producción.

> **Regla aplicada:** No se ha inventado ningún dato legal, fiscal, de aforo, biográfico ni operativo. `preHandoverPreview: true` y `PENDIENTE DE DATOS DEL TITULAR` permanecen intactos hasta la entrega real.

---

## 1. PENDIENTES DEL PROPIETARIO

| Concepto | Ubicación | Acción requerida |
| :--- | :--- | :--- |
| **Datos legales (razón social, NIF, Registro Mercantil, representante)** | `src/config/restaurant.js`, `assets/data/i18n/{ca,es,en}.json`, `aviso-legal.html` | Sustituir los marcadores `PENDIENTE DE DATOS DEL TITULAR` por los datos fiscales y registrales reales (obligatorio por LSSI-CE art. 10 antes de producción). |
| **Festivos cerrados reales (`festivosCerrados`)** | `src/config/restaurant.js` | Añadir fechas reales ISO `YYYY-MM-DD` (Navidad, Sant Esteve, Año Nuevo, Reyes, etc.). Los formularios bloquearán automáticamente esos días. |
| **URL exacta de TripAdvisor** | `index.html`, `carta.html`, `historia.html`, `visita.html`, `reservar.html`, `contacto.html` | Sustituir la URL de búsqueda genérica por la ficha verificada de TripAdvisor (Google Maps y TheFork `r862792` ya enlazan a fichas verificadas). |
| **Fotos reales TIPO B (18 platos)** | `docs/fotos-pendientes.md`, `public/assets/img/platos/`, `public/data/menu.json` | Aportar fotos reales propias (prioridad: sustituir `croquetes-calcots` y los platos insígnia con placeholder *«Foto en preparació»*). |
| **Email receptor de Formbase** | Panel Formbase (`https://formbase.dev/s/tDTnYqaWX07xmEk` → *Settings → Notifications*) | Confirmar que las solicitudes de reserva, contacto y eventos llegan al buzón real de recepción (`hola@cantrencadis.com` o el definitivo de propiedad). |
| **Aforos exactos y condiciones de fianza (`eventos.html`)** | `eventos.html`, `assets/data/i18n/*.json` | Confirmar aforos máximos de sala interior, terraza y aperitivo en barra, así como bebidas incluidas en el menú de grupo de `37,50 €`. |
| **Biografía/apellidos del equipo (`historia.html`)** | `historia.html`, `assets/data/i18n/*.json`, `src/config/restaurant.js` | Confirmar apellidos y trayectoria verificada si se desea ampliar la ficha de equipo. |
| **Activación final (`preHandoverPreview: false`)** | `src/config/restaurant.js` (línea 7) | Cambiar `preHandoverPreview: true` → `false` **exclusivamente el día de la entrega real**, recompilar (`npm run build`) y publicar. |

---

## 2. PENDIENTES DE INFRAESTRUCTURA / USUARIO (GitHub + Cloudflare Pages + Supabase)

| Elemento | Dónde configurarlo | Acción requerida |
| :--- | :--- | :--- |
| **`git init` + repo privado GitHub + primer push** | Terminal local + GitHub | Inicializar repositorio Git (actualmente `NO_GIT`), elegir **un solo lockfile** (`package-lock.json` o `bun.lock`) y hacer push a la rama `main`. |
| **Variables de entorno en Cloudflare Pages** | *Dashboard Cloudflare → Workers & Pages → cantrencadis → Settings → Environment variables (Production)* | Añadir sin subir al repo: `ADMIN_BASIC_AUTH` (`usuario:contraseña_larga`), `GITHUB_PUBLISH_TOKEN` (fine-grained PAT con `contents: write`), `GITHUB_REPO_OWNER`, `GITHUB_REPO_NAME`, `GITHUB_BRANCH` (`main`). |
| **Verificar protección `401` y publicación real** | `https://<proyecto>.pages.dev/admin.html` y `/admin/api/publish` | Comprobar en incógnito que `/admin.html` pide HTTP Basic Auth (`401` sin sesión) y que guardar un cambio en `/admin/menu/` crea un commit en GitHub. |
| **Auditoría RLS de Supabase** | Supabase Dashboard (`hgmpjohddkvftrqivpxf`) | Revisar políticas RLS de `reservas` y `menu_items` (lectura pública controlada para carta; escritura de reservas solo vía Edge Function). |
| **Prueba real extremo a extremo de reserva** | `reservar.html` en producción | Enviar una reserva de prueba, verificar registro en Supabase, recepción de correo en Formbase y redirección a `/gracias.html` (`sessionStorage.ct_ultima_reserva`). |

---

## 3. Notas de estado actualizado

- **22 HTML compilados** en `dist/`.
- **Paridad trilingüe completa:** `1.038` claves alineadas en `ca.json`, `es.json` y `en.json`.
- **Carta traducida:** `52/52` platos con campos `descripcion_es`/`descripcion_en` y `nombre_en` (`50/52` `nombre_es` distintos; los 2 coincidentes con CA son `espaguetis-frutti` y `hamburguesa-trencadis`).
- **Cloudflare Pages Functions ya implementadas:** `functions/admin/_middleware.ts` y `functions/admin/api/publish.ts` con comparación SHA-256 en tiempo constante (`timingSafeEqualStr`), junto con `wrangler.toml` y `_routes.json`.
- **Audio optimizado:** `public/assets/audio/ambiente.mp3` recomprimido de `5.6 MB` a **`~1.1 MB`** (`80 kbps` mono `44.1 kHz`).
