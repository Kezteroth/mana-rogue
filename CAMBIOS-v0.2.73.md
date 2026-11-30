# Mana Rogue v0.2.73 — Rutas de sobres, las 22 pruebas antiguas revisadas y 6 fallos reales corregidos

**Versión:** `0.2.73` (`android:versionCode="74"`, paquete `com.david.manarogue`)

## 1. Rutas de los sobres C2, C3 y C4
- **El problema:** los sobres declaraban `img` y `coverImage` como `art/packs/cN.png`, que no existe en el disco. La interfaz no fallaba porque `UI.packCover` fuerza `.webp`.
- **Corregido** en `assets/content/arte-artifices-025.js`, que es de donde sale el dato, y en sus copias de `assets/data/` (`official-art-manifest.json`, `artifices-art-025.json` y `c5-pool.json`, este con las de c5 a c7).
- **Nueva comprobación en `tools/validar.cjs`:** toda imagen declarada por un sobre, una reliquia o un personaje debe existir. Con la corrección retirada, la comprobación detecta los 6 errores de c2, c3 y c4.

## 2. Las 22 pruebas antiguas, caso por caso
**Criterio:**
- **Caso que pasa:** se conserva.
- **Carta eliminada del juego sin equivalente:** se retira el caso.
- **Carta que sigue con otro ID de impresión:** se cambia al ID actual. Si entonces falla, se investiga como posible fallo real.
- **Comprueba datos cambiados a propósito** (conteos, precios, listas, rutas, selectores de pantallas antiguas): se retira o se generaliza.

**Cómo se detectan las cartas eliminadas:** con un precargador que hace fallar `Duel.mk` y la búsqueda por nombre con `CARTA_RETIRADA` cuando la carta no existe. Así se distinguen de los demás fallos.

| Retirada | Sucesora | Casos que quedan | Lo retirado o adaptado |
|---|---|---:|---|
| `test_expedicion_029` | `test_legado_029_expedicion` | 14/15 | Savage Ventmaw (eliminada). Headless Rider con su ID actual; el salón de la fama vive en el registro `meta`; la etiqueta F/R siempre se ve |
| `test_dinosaurios_026` | `test_legado_026_dinosaurios` | 43/46 | Conteos de 0.2.26 y rarezas fijas de C5. Los sobres antiguos pasan a sobres vigentes (`reestructura-035`); Rampant Growth → Explore |
| `test_animaciones_023` | `test_legado_023_animaciones` | 9/9 | `shatter` usa 6 esquirlas; los efectos se prueban dentro de un duelo, que es donde se limpian; `pk_coleccion` → `c1` |
| `test_relic_menu_021_dom` | `test_legado_021_reliquias_dom` | 7/7 | La cabecera del HUD tiene 2 elementos; solo se exige ilustración a las reliquias que la declaran |
| `test_shop_020` | `test_legado_020_tienda` | 7/8 | «Sobre personal en cada tienda» (desde 0.2.70 sale ~50 %; lo cubre `test_tienda_niveles_070`). Etiqueta `uncommon-glow`; máximo 2 refrescos por visita |
| `test_shop_020_dom` | `test_legado_020_tienda_dom` | completa | La tienda empieza en nivel 3 (el primero con reliquias); sin las medidas de mano y permanentes (linkedom no mide); el sobre es una escena 3D |
| `test_endstep_019` | `test_legado_019_paso_final` | 13/13 | La mitad «sin máximo de mano» (Wizard Class eliminada) |
| `test_art_integration` | — | retirada | Su línea base de reglas de 0.2.14 está superada: 130 de 303 cartas se corrigieron a propósito en los lotes. Lo vigente (todas las imágenes existen) lo comprueba `validar.cjs` |
| `test_update_016` | `test_legado_016_mayhem` | 7/8 | «Economía v2» (sobres a 28; la sustituye la economía v3). Prison Break pide una criatura en el cementerio (lote 059) |
| `test_pantlaza` | `test_legado_pantlaza` | 25/33 | Cartas eliminadas y listas aprobadas de 20 (reescritas en `mazos-rivales-rush-041`). «Descubrir» usa Nature's Lore |
| `test_grimgrin` | `test_legado_grimgrin` | 28/40 | Cartas eliminadas y lista aprobada de 20. La migración de Wilhelt no cuenta tierras; los 60 duelos omiten a Namor |
| `test_full_cards` | `test_legado_cartas_completas` | 12/12 | Recuento fijo de 1008 imágenes → «todas con imagen, ninguna de demo»; Bronzebeak → otro Dinosaurio |
| `test_collection` | `test_legado_coleccion` | 11/52 | 37 cartas eliminadas y 4 casos que dependían de `pk_coleccion`. Las cartas se buscan por nombre |
| `test_b1` | `test_legado_b1` | 13/45 | 32 casos del sobre B1 y sus cartas eliminadas. Ajustados: Humano `b2t_human`, opción `'tok'` de Felidar, Stomping Ground |
| `test_b2` | `test_legado_b2` | 6/39 | 33 casos del sobre B2 (quedan 28 de sus 160 cartas). Village Rites y Rapacious Dragon con su ID actual |
| `test_b3` | `test_legado_b3` | 4/30 | 26 casos del sobre B3. Seis cartas con ID actual; la Clase guarda `c35Level`; el disturbio se elige antes de entrar |
| `test_c1` | `test_legado_c1` | 17/23 | Recuento de 100 cartas y las 6 C1 eliminadas. La exclusividad sigue la política de catálogo 0.2.42 |
| `test_mecanicas` | `test_legado_mecanicas` | 8/15 | 7 casos de compatibilidad entre los sobres B1, B2 y colección, que ya no existen |
| `test_sobres` | — | retirada | Probaba los sobres de expansión B2/B3 (retirados en 0.2.35), el reparto 70/30 y los monocolor solo de cartas B |
| `test_reliquias` | `test_legado_reliquias` | 7/20 | 17 de las 25 reliquias `relic25_*` se sustituyeron por `rel_*`. Se conservan Chispas y los bonos por valor de maná |
| `test_pending_018_dom` | `test_legado_018_pendientes_dom` | 7/7 | Thermo-Alchemist (eliminada) → ficha de prueba con su misma habilidad (el menú `col_ability` es genérico) |
| `test_heroes_034` | `test_legado_034_heroes` | 8/8 | Portadas `.webp`; las rarezas de sobre y la probabilidad de mítica se calculan de los datos actuales |

**Dónde se ejecutan:**
- **En `validar.cjs`:** las 16 sucesoras rápidas, cada una en su propio proceso.
- **Solo en `npm test`:** las 4 lentas (C1, B3, mecánicas y reliquias, por sus estreses de duelos con IA).
- **`npm test` y `npm run test:ui` terminan en verde por primera vez.**

## 3. Fallos reales encontrados y corregidos
1. **«Destruye» ignoraba la indestructibilidad** (lote 073, `assets/js/engine-lote-073.js`). Stroke of Midnight, Get Lost, Erode y Saw in Half llamaban a `die()` directamente y destruían permanentes indestructibles, como Darksteel Plate. Ahora pasan por `destroyPermanents`, que respeta indestructible y regeneración. Saw in Half solo crea sus copias si la criatura muere.
2. **Dwarven Mattock no daba su protección {1}** (lote 073, `assets/content/revision-cartas-073.js`).
3. **La tienda perdía reliquias bloqueadas** (`assets/js/run-tienda-070.js`). En los niveles 1 y 2, que no tienen reliquias, un refresco vaciaba también las reliquias bloqueadas. Puede pasar en partidas guardadas antes de la 0.2.70: al cargarlas, la tienda queda en nivel 1 y conserva sus reliquias. Ahora las bloqueadas se conservan.

**Comprobación:**
- `tests/test_revision_cartas_073.cjs`: las 5 cartas corregidas fallan en la v0.2.72 y pasan ahora.
- La tienda la cubre `test_legado_020_tienda`.
- **Registro:** `docs/revision-cartas-MR.csv` y `docs/guia-de-cartas-MR.md` (357 corregidas, 202 comprobadas y 491 pendientes).

## 4. Para decidir
- **Hulk es jugable pero nunca aparece como rival:** no tiene mazos de rival definidos (`tiers`).
- **Las 17 reliquias nuevas (`rel_*`) no tienen pruebas.**
- **Prueba de humo para los sobres C:** una prueba que lance cada carta de cada sobre C y pase un fin de turno, al estilo de la retirada `test_sobres`, encontraría fallos como los de esta entrega.
- **Pruebas que no ejecuta ningún comando:**
  - siguen fallando 7 (`test_all_c35_cards`, `test_art_dom`, `test_c22_hulk_043`, `test_pasada_final_e5`, `test_politica_y_reglas_042`, `test_ritmo_e1_dom` y `test_v035_overhaul`);
  - otras 5 pasan y podrían entrar en la validación.

## 5. Pruebas
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (unos 56 s).
- `npm test`: exit 0 (unos 4 min 20 s).
- `npm run test:ui`: exit 0.
