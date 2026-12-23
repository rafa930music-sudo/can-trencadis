# Manifiesto de Fotografía de Platos — Can Trencadis

Auditoría real de los **52 platos** de `assets/data/contenido.json` → `public/data/menu.json` (sin inventar URLs ni usar imágenes de Google Images / bancos con marca de agua).

## Resumen de estado actual

- **Total de platos en carta:** 52
- **Con `hasPhoto: true` en `menu.json`:** 8
  - Con foto propia de plato verificada en `assets/img/`: **6** (`croquetes-calcots`, `amanida-burrata`, `arros-gamba-vermella`, `llobarro-planxa`, `vermut-negre`, `vins-do`)
  - Con imagen provisional de sala/espacio (no es foto del plato): **2** (`pop-allet` → `sala.webp`, `crema-catalana` → `sobretaula.webp`)
- **Con `hasPhoto: false` (muestran placeholder limpio *«Foto en preparació»*):** **44**
- **Regla de clasificación:**
  - **TIPO A (genérico):** Apto para fotografía de stock libre de derechos (Unsplash / Pexels / Pixabay, licencia comercial libre sin atribución obligatoria). Formato recomendado: **WebP 1200×900 px (<200 KB)** en `public/assets/platos/{id}.webp`.
  - **TIPO B (de la casa / insignia):** **Solo fotografía real del restaurante o placeholder.** No sustituir por stock genérico para no inducir a error al cliente.

> **Nota técnica:** No se han descargado fotos de stock sin verificación manual visual/API para evitar asignar imágenes incorrectas o enlaces rotos. Cada fila TIPO A enlaza a la búsqueda directa oficial en **Unsplash / Pexels / Pixabay**; una vez descargada y verificada la imagen en `public/assets/platos/{id}.webp`, actualizar `image` y `hasPhoto: true` en `public/data/menu.json`.

---

## Tabla completa de los 52 platos

| # | ID | Plato (CA) | Tipo | Archivo actual | Búsqueda sugerida | URL candidata (Unsplash / Pexels / Pixabay) | Estado |
| :-: | :--- | :--- | :-: | :--- | :--- | :--- | :--- |
| 1 | `patates-braves` | Patates Braves Can Trencadis | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real de la casa (salsa brava fumada y allioli) | N/A — foto real obligatoria | Pendiente foto real |
| 2 | `amanida-russa` | Amanida Russa de la Casa | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real de la casa | N/A — foto real obligatoria | Pendiente foto real |
| 3 | `pebrots-padron` | Pebrots de Padrón a la Planxa | TIPO A | `sala.webp` (`hasPhoto: false`) | `padron peppers sea salt tapas` | https://unsplash.com/s/photos/padron-peppers | Pendiente stock libre |
| 4 | `torrezno-soria` | Torrezno de Soria Cruixent | TIPO A | `sala.webp` (`hasPhoto: false`) | `crispy pork belly spanish tapa` | https://www.pexels.com/search/crispy%20pork%20belly%20tapas/ | Pendiente stock libre |
| 5 | `croquetes-calcots` | Croquetes Artesanes de Calçots (4 u.) | **TIPO B** | `assets/img/platos/croquetas-ibericas.webp` | Foto real específica de calçots (actual es croquetas ibéricas) | N/A — revisar coincidencia real | OK provisional (revisar) |
| 6 | `croquetes-cocido` | Croquetes Meloses de Cocido (4 u.) | TIPO A | `sala.webp` (`hasPhoto: false`) | `spanish croquettes tapas plate` | https://unsplash.com/s/photos/spanish-croquettes | Pendiente stock libre |
| 7 | `pernil-iberic` | Pernil Ibèric de Gla | TIPO A | `sala.webp` (`hasPhoto: false`) | `jamon iberico spanish ham sliced` | https://unsplash.com/s/photos/jamon-iberico | Pendiente stock libre |
| 8 | `assortiment-iberics` | Assortiment d’Ibèrics | TIPO A | `sala.webp` (`hasPhoto: false`) | `spanish charcuterie board iberico` | https://www.pexels.com/search/charcuterie%20board%20spanish/ | Pendiente stock libre |
| 9 | `formatge-curat` | Formatge Curat | TIPO A | `sala.webp` (`hasPhoto: false`) | `manchego aged cheese wedge` | https://unsplash.com/s/photos/manchego-cheese | Pendiente stock libre |
| 10 | `taula-formatges` | Assortiment de Formatges | TIPO A | `sala.webp` (`hasPhoto: false`) | `artisan cheese board rustic` | https://unsplash.com/s/photos/cheese-board | Pendiente stock libre |
| 11 | `musclos-vinagreta` | Musclos amb Vinagreta | TIPO A | `sala.webp` (`hasPhoto: false`) | `mussels vinaigrette spanish tapas` | https://www.pexels.com/search/mussels%20tapas/ | Pendiente stock libre |
| 12 | `anxoves-cantabric` | Anxoves del Cantàbric | TIPO A | `sala.webp` (`hasPhoto: false`) | `anchovies olive oil tapas` | https://pixabay.com/images/search/anchovies%20tapas/ | Pendiente stock libre |
| 13 | `seitons-vinagre` | Seitons en Vinagre | TIPO A | `sala.webp` (`hasPhoto: false`) | `boquerones marinated anchovies` | https://pixabay.com/images/search/marinated%20anchovies/ | Pendiente stock libre |
| 14 | `calamars-andalusa` | Calamars a l’Andalusa | TIPO A | `sala.webp` (`hasPhoto: false`) | `fried calamari squid rings lemon` | https://unsplash.com/s/photos/fried-calamari | Pendiente stock libre |
| 15 | `gambes-allet` | Gambes a l’Allet | TIPO A | `sala.webp` (`hasPhoto: false`) | `gambas al ajillo garlic shrimp` | https://unsplash.com/s/photos/garlic-shrimp | Pendiente stock libre |
| 16 | `pepito-vedella` | Pepito de Vedella | TIPO A | `sala.webp` (`hasPhoto: false`) | `steak sandwich crusty bread` | https://www.pexels.com/search/steak%20sandwich/ | Pendiente stock libre |
| 17 | `ravioli-cua-bou` | Ravioli Cruixent de Cua de Bou (6 u.) | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real de la casa (ravioli crujiente propio) | N/A — foto real obligatoria | Pendiente foto real |
| 18 | `tires-pollastre` | Tires de Pollastre Arrebossades | TIPO A | `sala.webp` (`hasPhoto: false`) | `crispy chicken tenders plate` | https://unsplash.com/s/photos/chicken-tenders | Pendiente stock libre |
| 19 | `pa-amb-tomaquet` | Pa amb Tomàquet | TIPO A | `sala.webp` (`hasPhoto: false`) | `pan con tomate catalan bread` | https://www.pexels.com/search/tomato%20bread%20tapas/ | Pendiente stock libre |
| 20 | `amanida-tomaquet` | Amanida de Tomàquet amb Ventresca | TIPO A | `sala.webp` (`hasPhoto: false`) | `heirloom tomato tuna belly salad` | https://unsplash.com/s/photos/tomato-salad | Pendiente stock libre |
| 21 | `amanida-burrata` | Burrata amb Rúcula, Nous i Mel | TIPO A | `assets/img/platos/ensalada-horta.webp` | Ya asignada (`hasPhoto: true`) | — | OK existente |
| 22 | `parrillada-verdures` | Graellada de Verdures amb Romesco | TIPO A | `sala.webp` (`hasPhoto: false`) | `grilled mediterranean vegetables platter` | https://unsplash.com/s/photos/grilled-vegetables | Pendiente stock libre |
| 23 | `ous-estrellats` | Ous Estrellats Clàssics | TIPO A | `sala.webp` (`hasPhoto: false`) | `huevos rotos fried eggs potatoes` | https://www.pexels.com/search/fried%20eggs%20potatoes/ | Pendiente stock libre |
| 24 | `ous-xistorra` | Ous Estrellats amb Xistorra | TIPO A | `sala.webp` (`hasPhoto: false`) | `fried eggs chorizo potatoes pan` | https://pixabay.com/images/search/eggs%20chorizo%20potatoes/ | Pendiente stock libre |
| 25 | `ous-pernil` | Ous Estrellats amb Pernil Ibèric | TIPO A | `sala.webp` (`hasPhoto: false`) | `fried eggs jamon potatoes tapas` | https://www.pexels.com/search/huevos%20rotos/ | Pendiente stock libre |
| 26 | `ous-foie` | Ous Estrellats amb Foie | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real de la casa | N/A — foto real obligatoria | Pendiente foto real |
| 27 | `arros-gamba-vermella` | Arròs Sec de Gamba Vermella i Cranc Blau | **TIPO B** | `assets/img/plato-estrella.webp` | Foto principal verificada del plato insígnia | — | OK foto real |
| 28 | `paella-marisc` | Paella de Marisc | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real de la paella de Can Trencadis | N/A — foto real obligatoria | Pendiente foto real |
| 29 | `arros-negre` | Arròs Negre de Calamar | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real en paella fina con allioli | N/A — foto real obligatoria | Pendiente foto real |
| 30 | `risotto-boletus` | Risotto de Boletus i Foie | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real del emplatado con foie | N/A — foto real obligatoria | Pendiente foto real |
| 31 | `espaguetis-frutti` | Espaguetis Frutti di Mare | TIPO A | `sala.webp` (`hasPhoto: false`) | `spaghetti frutti di mare seafood` | https://unsplash.com/s/photos/seafood-pasta | Pendiente stock libre |
| 32 | `entrecot-vedella` | Entrecot de Vedella a la Brasa (250 g) | TIPO A | `sala.webp` (`hasPhoto: false`) | `grilled entrecote steak sliced` | https://unsplash.com/s/photos/grilled-steak | Pendiente stock libre |
| 33 | `mitjana-vedella` | Mitjana de Vedella a la Brasa (1 kg) | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real chuletón a la brasa (pieza insignia) | N/A — foto real obligatoria | Pendiente foto real |
| 34 | `filet-bou` | Filet de Bou a la Brasa | TIPO A | `sala.webp` (`hasPhoto: false`) | `grilled beef tenderloin steak` | https://unsplash.com/s/photos/beef-tenderloin | Pendiente stock libre |
| 35 | `filet-bou-foie` | Filet de Bou amb Foie i Ceba Caramel·litzada | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real del emplatado de la casa | N/A — foto real obligatoria | Pendiente foto real |
| 36 | `costelles-xai` | Costelles i Mitjanes de Xai a la Brasa | TIPO A | `sala.webp` (`hasPhoto: false`) | `grilled lamb chops herbs` | https://unsplash.com/s/photos/lamb-chops | Pendiente stock libre |
| 37 | `hamburguesa-trencadis` | Hamburguesa Can Trencadis | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real obligatoria (nombre de la casa) | N/A — foto real obligatoria | Pendiente foto real |
| 38 | `foie-planxa` | Foie a la Plantxa amb Ceba Caramel·litzada | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real del emplatado de cocina | N/A — foto real obligatoria | Pendiente foto real |
| 39 | `llobarro-planxa` | Llobarro a la Planxa amb Verdures | **TIPO B** | `assets/img/platos/lubina-brasa.webp` | Ya asignada (`hasPhoto: true`) | — | OK existente |
| 40 | `bacalla-gratinat` | Bacallà Gratinat amb Allioli de Taronja | **TIPO B** | `sala.webp` (`hasPhoto: false`) | Foto real de la receta propia | N/A — foto real obligatoria | Pendiente foto real |
| 41 | `pop-allet` | Pop Gallec a l’Allet amb Patata | **TIPO B** | `assets/img/espai/sala.webp` (`hasPhoto: true`) | Imagen actual es de sala, no del plato | N/A — foto real obligatoria | Pendiente sustituir |
| 42 | `gambes-planxa` | Gambes a la Planxa | TIPO A | `sala.webp` (`hasPhoto: false`) | `grilled red prawns sea salt` | https://unsplash.com/s/photos/grilled-prawns | Pendiente stock libre |
| 43 | `tellines-allet` | Tellines a l’Allet | TIPO A | `sala.webp` (`hasPhoto: false`) | `clams garlic parsley white wine` | https://www.pexels.com/search/clams%20garlic/ | Pendiente stock libre |
| 44 | `calamar-planxa` | Calamar a la Planxa amb Ceba Caramel·litzada | TIPO A | `sala.webp` (`hasPhoto: false`) | `grilled squid calamari olive oil` | https://www.pexels.com/search/grilled%20squid/ | Pendiente stock libre |
| 45 | `musclos-vapor` | Musclos al Vapor | TIPO A | `sala.webp` (`hasPhoto: false`) | `steamed mussels lemon parsley` | https://unsplash.com/s/photos/steamed-mussels | Pendiente stock libre |
| 46 | `mel-i-mato` | Mel i Mató | TIPO A | `sala.webp` (`hasPhoto: false`) | `fresh ricotta honey walnuts dessert` | https://www.pexels.com/search/ricotta%20honey%20walnuts/ | Pendiente stock libre |
| 47 | `brownie-gelat` | Brownie de Xocolata amb Gelat de Vainilla | TIPO A | `sala.webp` (`hasPhoto: false`) | `chocolate brownie vanilla ice cream` | https://unsplash.com/s/photos/brownie-ice-cream | Pendiente stock libre |
| 48 | `pastis-formatge` | Pastís de Formatge Artesà | TIPO A | `sala.webp` (`hasPhoto: false`) | `basque cheesecake slice rustic` | https://unsplash.com/s/photos/basque-cheesecake | Pendiente stock libre |
| 49 | `crema-catalana` | Crema Catalana Cremada | **TIPO B** | `assets/img/espai/sobretaula.webp` (`hasPhoto: true`) | Imagen actual es de sobremesa, no del plato | N/A — foto real obligatoria | Pendiente sustituir |
| 50 | `gelat-variat` | Gelat Sabors Variats (2 boles) | TIPO A | `sala.webp` (`hasPhoto: false`) | `artisan gelato scoops bowl` | https://unsplash.com/s/photos/gelato-scoops | Pendiente stock libre |
| 51 | `vermut-negre` | Vermut Negre de la Casa | **TIPO B** | `assets/img/platos/vermut-artesano.webp` | Ya asignada (`hasPhoto: true`) | — | OK existente |
| 52 | `vins-do` | Vins DO Penedès / DO Montsant | **TIPO B** | `assets/img/platos/cellar-wine-vermut.webp` | Ya asignada (`hasPhoto: true`) | — | OK existente |

---

## Recuento final

- **TIPO A (stock libre permitido):** 34 platos (1 con foto existente, 33 pendientes de selección/descarga verificada)
- **TIPO B (foto real obligatoria de la casa):** 18 platos (5 con foto asignada de plato — `croquetes-calcots` a revisar —, 2 con foto provisional de sala/sobremesa a sustituir, 11 con placeholder *«Foto en preparació»*)
