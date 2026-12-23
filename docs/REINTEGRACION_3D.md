# Guía de Reintegración de Experiencias 3D — Can Trencadis

Para maximizar el rendimiento (LCP / INP / TBT), reducir el peso del bundle JS en más de 500 KB y simplificar la navegación, toda la capa WebGL/Three.js (`carta-3d.html`, visores de platos en 3D, títulos WebGL, mapa 3D del local y fuentes `.typeface.json`) fue retirada de producción y reemplazada por:

- **Carta única unificada:** `carta.html` y `#carta` en `index.html`, con descarga directa de PDF real (`/descargas/carta-can-trencadis.pdf`).
- **Títulos de sección:** Letterings dorados pre-renderizados en WebP (`/assets/img/lettering/{ca,es,en}/lettering-*.webp`) basados en la tipografía Fraunces.
- **Selector de zonas:** Selector plano accesible `#local-zone-card` sincronizado con el formulario de reservas mediante el evento `ct:zone-select`.

---

## Cómo reintegrar un visor 3D en el futuro (sin degradar Core Web Vitals)

1. **Dependencias:**
   ```bash
   npm install three @types/three
   ```
   Asegurar `vite.config.ts` con `manualChunks` aislado para `three` de modo que **nunca** forme parte del chunk principal (`app.js`).

2. **Modelos y optimización previa:**
   - Exportar modelos en formato `.glb` con compresión Draco / Meshopt (`< 500 KB` por plato) y texturas KTX2/WebP max `1024px`.
   - Guardar en `public/assets/models/*.glb`.

3. **Carga diferida estricta (Zero-impact on initial load):**
   - Montar el visor únicamente mediante `import()` dinámico tras **interacción explícita del usuario** (clic en un botón "Ver en 3D") o `IntersectionObserver` con fallback de imagen estática `<picture>`.
   - Respetar `@media (prefers-reduced-motion: reduce)` y comprobar `navigator.deviceMemory >= 4`.

4. **Accesibilidad y limpieza:**
   - Envolver cualquier canvas WebGL en `<figure>` con descripción alternativa y controles de teclado (`Escape` para cerrar modales).
   - Liberar recursos GPU (`renderer.dispose()`, `geometry.dispose()`, `material.dispose()`) al desmontar o cerrar el visor.
