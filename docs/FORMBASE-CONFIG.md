# Configuración de Formbase y bandeja única de correo — Can Trencadis

Todos los formularios públicos de la web (`#form-reservas`, `#contact-inquiry-form` y `#events-inquiry-form`) envían sus envíos al mismo endpoint centralizado en `src/config/restaurant.js`:

```js
export const FORMBASE_ENDPOINT = 'https://formbase.dev/s/tDTnYqaWX07xmEk';
```

> **Importante:** el correo electrónico de destino **no** se controla desde el HTML ni desde JavaScript. Se configura directamente en el panel de **Formbase**.

---

## 1. Campos enviados en cada envío

Todos los formularios incluyen campos de contexto para identificar el envío dentro del mismo panel y en los avisos de correo:

| Campo | Valores | Uso |
| :--- | :--- | :--- |
| `tipo` | `reserva` · `contacto` · `grupo` | Distingue reservas de mesa, consultas generales/prensa y solicitudes de grupos/eventos. |
| `origen` | `index.html` · `visita.html` · `reservar.html` · `contacto.html` · `eventos.html` | Indica desde qué página se envió el formulario. |
| `idioma` | `ca` · `es` · `en` | Idioma activo del visitante en el momento del envío. |
| `telefono` | E.164 (`+34612345678`, etc.) | Normalizado automáticamente en JS con el prefijo internacional seleccionado. |
| `referencia` | `CT-XXXX` · `CTC-XXXX` · `CTG-XXXX` | Código de referencia único generado en el envío. |

---

## 2. Pasos para unificar todo en el mismo correo Gmail (Panel Formbase)

1. Inicia sesión en **[formbase.dev](https://formbase.dev)** con la cuenta propietaria del formulario **`tDTnYqaWX07xmEk`**.
2. Abre el formulario **`tDTnYqaWX07xmEk`** en tu panel.
3. Ve a **Settings → Notifications** (Configuración → Notificaciones).
4. Activa las notificaciones por correo electrónico (**Email Notifications**).
5. Introduce el correo destinatario único:
   - **Para demo / pruebas:** `cantrencadis.demo@gmail.com` (o el Gmail de pruebas que utilices).
   - **En producción / entrega al restaurante:** sustitúyelo por el Gmail definitivo del restaurante.
6. Guarda los cambios.

---

## 3. Verificación rápida tras configurar el correo

1. Realiza un envío de prueba desde:
   - **Reserva de mesa** (`/reservar.html`, `/visita.html` o inicio): comprueba que llega con `tipo: reserva`, `origen` correcto y `telefono` en formato `+34...`.
   - **Contacto** (`/contacto.html`): comprueba `tipo: contacto` e `idioma`.
   - **Grupos y eventos** (`/eventos.html`): comprueba `tipo: grupo` y `comensales`.
2. Si en el futuro decides separar los envíos en **varios formularios distintos dentro de Formbase** (uno para reservas, otro para contacto y otro para grupos):
   - Entra en cada formulario dentro de Formbase → **Settings → Notifications** y asigna el **mismo Gmail destinatario** en todos ellos.
   - Si cambias el endpoint general o introduces endpoints por tipo, centralízalos en `src/config/restaurant.js` sin dispersar URLs por el HTML.
