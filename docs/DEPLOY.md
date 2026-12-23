# Guía de despliegue en Cloudflare Pages — Can Trencadis

Guía operativa para publicar el sitio multipágina estático y las Functions de `/admin/*` en **Cloudflare Pages** desde un repositorio privado de GitHub.

---

## 1. Inicializar Git y subir a GitHub privado

1. Comprueba que `.gitignore` excluye `node_modules/`, `dist/`, `.env*` (salvo `.env.example`), `docs/backups/`, `docs/backups-originales/`, `backups/`, `*.bak`, `*.log` y `tmp-*`.
2. Deja **un solo lockfile** en la raíz (`package-lock.json` si usas `npm`, o `bun.lock` si usas `bun`).
3. Ejecuta:

```bash
git init
git status
git add .
git commit -m "Pre-produccion: P0/P1/P2 corregidos, CSP endurecida, Cloudflare Pages"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/can-trencadis.git
git push -u origin main
```

---

## 2. Crear proyecto en Cloudflare Pages

1. Entra en **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Selecciona el repositorio privado `can-trencadis`.
3. Configura el build:
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** `npm run sync:menu && npm run build:pdf && npm run build`
   - **Build output directory:** `dist`
4. Los archivos del repositorio ya configuran el borde automáticamente:
   - `wrangler.toml` (`pages_build_output_dir = "dist"`).
   - `_routes.json` (invoca Functions solo en `/admin`, `/admin/*`, `/admin.html`, `/admin/menu/*`, `/admin/reservas/*`, `/admin/api/*`, excluyendo assets estáticos).
   - `_headers` (CSP endurecida con hashes SHA-256, HSTS, `X-Frame-Options`, `frame-ancestors`, caché inmutable y `no-store` en `/admin*`).
   - `public/_redirects` (redirecciones i18n `301` y fallback `404`).

---

## 3. Variables de entorno (Production)

En **Settings → Environment variables → Production**, añade (sin subir valores al repositorio):

| Variable | Uso |
| :--- | :--- |
| `ADMIN_BASIC_AUTH` | Credenciales HTTP Basic en formato `usuario:contraseña_larga_segura` (*fail-closed*). |
| `GITHUB_PUBLISH_TOKEN` | Fine-grained PAT con permiso `contents: write` limitado solo a este repo. |
| `GITHUB_REPO_OWNER` | Usuario u organización propietaria del repo en GitHub. |
| `GITHUB_REPO_NAME` | Nombre del repo (ej. `can-trencadis`). |
| `GITHUB_BRANCH` | Rama de producción (`main`). |

Pulsa **Save and Deploy**.

---

## 4. Verificación tras el primer despliegue

1. **Protección `/admin`:** abre `https://<tu-proyecto>.pages.dev/admin.html` en ventana incógnito → debe devolver `401` / pedir HTTP Basic Auth.
2. **Cabeceras de seguridad:**
   ```bash
   curl -I https://<tu-proyecto>.pages.dev/
   ```
   Confirma que están presentes `Content-Security-Policy` (sin `https:` comodín), `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN` y `X-Content-Type-Options: nosniff`.
3. **Prueba de publicación CMS (`POST /admin/api/publish`):**
   - Inicia sesión en `/admin/menu/`, realiza un cambio menor y pulsa **Publicar**.
   - Confirma en GitHub que aparece el commit nuevo en la rama configurada y que Cloudflare Pages redespliega automáticamente en ~60 s.
4. **Reserva real:** comprueba `reservar.html` → Supabase (`hgmpjohddkvftrqivpxf`) + correo Formbase + `/gracias.html`.

---

## 5. Rollback

- **Rollback instantáneo de despliegue:** Cloudflare Dashboard → *Deployments* → despliegue estable anterior → **Rollback to this deployment**.
- **Rollback en código:**
  ```bash
  git revert <SHA_DEL_COMMIT>
  git push origin main
  ```
  Cloudflare Pages recompilará y publicará automáticamente la versión revertida.
