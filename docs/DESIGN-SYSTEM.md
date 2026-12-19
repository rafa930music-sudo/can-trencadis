# SISTEMA DE DISEÑO — CAN TRENCADIS

Arquitectura CSS modular unificada bajo un único punto de entrada (`main.css`, con `styles.css` reenviando vía `@import "./main.css";` para compatibilidad legacy).

## 1. Arquitectura de capas (`src/styles/`)

```text
main.css
 ├── src/styles/tokens.css      → Única fuente de verdad de colores, fuentes, espaciado, radios, bordes y transiciones
 ├── src/styles/base.css        → Reset accesible, fondos ambientales obsidian, tipografía base, focus-visible y skip-link
 ├── src/styles/layout.css      → Splash 5 s, cabecera fija unificada, drawer navegación, footer de 4 columnas, hero y secciones editoriales
 ├── src/styles/components.css  → Botones 3D oro, alertas, badges, tablas, breadcrumbs, modales, estados loading/empty/error, cookies y formularios
 ├── src/styles/pages.css       → La Carta Pro, filtros de 14 alérgenos UE, eventos, historia, visita/reservas, visor 3D, 404/offline y CMS admin
 └── src/styles/utilities.css   → Helpers visuales, tabular-nums, animaciones scroll-reveal, prefers-reduced-motion y reglas @media print
```

- **Pureza de tokens verificada:** `0` hexadecimales, `rgb/rgba()`, `hsl/hsla()` ni declaraciones literales `font-family` fuera de `src/styles/tokens.css` (validado automáticamente en `npm run qa:check`).

## 2. Paleta y tokens semánticos (`tokens.css`)

| Token semántico | Valor | Uso principal |
| :--- | :--- | :--- |
| `--obsidian`, `--color-bg-dark` | `#151c18` | Superficie principal oscura, splash y secciones editoriales nocturnas |
| `--obsidian-deep` | `#0b0f0d` | Fondos profundos de carta 3D, modales y contraste elevado |
| `--stone-warm`, `--color-bg-light` | `#f7f2e9` | Fondos claros de lectura editorial y páginas legales |
| `--stone-soft` | `#faf6ee` | Tarjetas claras y superficie impresa |
| `--gold-antique`, `--color-accent-gold` | `#c6a26b` | Acentos metálicos, enlaces interactivos, bordes y foco |
| `--gold-bright`, `--color-accent-gold-bright` | `#e8c77e` | Brillo superior en banner de cookies dorado y botón `#back-to-top-btn` |
| `--terracotta` | `#963d22` | Acentos cálidos de brasa / itálicas editoriales |
| `--color-status-success`, `--sage` | `#2d6a4f` / `#6ea47f` | Badge `Obert ara`, confirmaciones válidas |
| `--color-status-warning` | `#c6a26b` | Alerta de paga y senyal `> 12` comensales en `eventos.html` |
| `--color-status-error` | `#c0392b` | Mensajes `role="alert"` y validación de festivos cerrados |

## 3. Tipografía, escala, espaciado y capas

- **Display / Títulos:** `var(--font-serif)` (`"Fraunces", "Playfair Display", Georgia, serif`).
- **Cuerpo UI / Formularios:** `var(--font-sans)` (`"Plus Jakarta Sans", -apple-system, sans-serif`).
- **Etiquetas técnicas / Precios:** `var(--font-mono)` (`"Space Mono", "JetBrains Mono", monospace` + `.tabular-nums`).
- **Espaciado:** `--space-1` (`0.25rem`) a `--space-12` (`3rem`).
- **Radios:** `--radius-sm` (`6px`), `--radius-md` (`12px`), `--radius-lg` (`18px`), `--radius-pill` (`999px`).
- **Transiciones:** `--transition-fast` (`160ms`), `--transition-base` (`260ms`), `--transition-slow` (`480ms`).
- **Z-index jerárquico:** header fijo (`90`), barras flotantes de comanda/móvil (`95–120`), drawer móvil (`180`), modal/lightbox 3D (`320–400`), splash screen inicial (`500`).

## 4. Catálogo de componentes principales

- **Navegación unificada:** `#site-header` con selector de idioma `CA | ES | EN`, logotipo centrado, `.live-status-pill--header` (hidratado con horario `Europe/Madrid` y festivos en `src/layoutHydrator.js`) y `#burger-btn` sincronizado con `#universal-nav-drawer`.
- **Acciones y botones:** `.btn-primary`, `.btn-secondary`, `.btn-3d-gold`, `.ct-btn`, `.ct-btn--primary`, `.ct-btn--secondary`, `.ct-btn--ghost` con estado `:disabled` e `.is-loading` + `.ct-spinner`.
- **Feedback y estados:** `.ct-alert` (`--info`, `--warning`, `--error`), `.ct-badge` (`--success`, `--warning`, `--neutral`), `.ct-state-box`, `.ct-skeleton`, `.field-error`, `#site-toast`, `.booking-confirm-card`.
- **Privacidad y cookies:** `.cookie-consent-banner` (acabado dorado metálico) con botón de revocación en 1 clic (`#ct-cookie-revoke` y `[data-revoke-cookie-prefs]`) + `.cookie-prefs-card` en `cookies.html`.
- **Utilidades impresas:** `.no-print` y `@media print` optimizados para cartas editoriales (`/carta/pdf.html`).

## 5. Breakpoints y accesibilidad WCAG 2.2 AA

- **Breakpoints:** `320px–390px` (compacto móvil), `480px–767px` (móvil/tablet vertical), `768px–1023px` (tablet), `1024px–1440px+` (escritorio).
- **Contraste y foco:** `:focus-visible` de `2px solid var(--gold-antique)` con `outline-offset: 3px`, targets táctiles mínimos `44×44 px`, regiones `role="status"` / `role="alert"`, `aria-live="polite"`, `skip-link` y respeto estricto de `@media (prefers-reduced-motion: reduce)`.
