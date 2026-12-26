# Variables de Entorno para Cloudflare Pages / Vercel / Netlify (Can Trencadís)

Para conectar Supabase en vivo y habilitar la sincronización de reservas y carta en tiempo real, configura las siguientes variables de entorno en el panel de despliegue de tu plataforma (Cloudflare Pages -> Settings -> Environment Variables):

| Variable | Valor |
| :--- | :--- |
| `VITE_SUPABASE_URL` | `https://hgmpjohddkvftrqivpxf.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_t8ok6bXU5_fDFM_25ysYtQ_R7VnXQnq` |
| `CAN_TRENCADIS_RESERVAS_API` | `https://hgmpjohddkvftrqivpxf.supabase.co/functions/v1/reservas` |
| `ADMIN_BASIC_AUTH` | `admin:tu_password_segura` (opcional para proteger /admin) |
