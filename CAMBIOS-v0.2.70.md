# Mana Rogue v0.2.70 — Tienda por niveles, animaciones e integración de Tanda 3 (34 recursos)

## Revisión final incluida en el código completo

- Recursos de Tanda 3 y placas de tema con canal alfa. Los botones de rendición y salida cargan su arte local.
- Sellos de lanzamiento por color, pilar blanco, efectos de destrucción, exilio y quema, robo y orbes de maná activos. Las animaciones de salida usan las texturas de fragmentos, explosión, quemadura y vacío del juego.
- El duelo usa el perfil visual Completo y el ritmo Normal, con limpieza de preferencias antiguas de velocidad.
- Esta revisión pasó `node tools/validar.cjs --fichas-estrictas` con el catálogo completo y 11 pruebas DOM de efectos. También se compiló con Android SDK 35.

Las notas y resultados que siguen corresponden a la entrega original de la v0.2.70.


**Versión:** `0.2.70` (`android:versionCode="71"`, paquete `com.david.manarogue`)

## 1. Archivos incluidos en esta entrega
- **Código y configuración:** `package.json`, `android/AndroidManifest.xml`, `assets/index.html`, `assets/js/ns.js`, `assets/js/arte.js`, `assets/js/engine-fx-070.js`, `assets/js/run-tienda-070.js`, `assets/js/ui-core.js`, `assets/js/ui-present.js`, `assets/js/ui-fx-bus.js`, `assets/js/ui-fx-070.js`, `assets/js/ui-run.js`, `assets/js/ui-packs.js`, `assets/js/ui-duel.js`, `assets/css/fx-070.css`, `tools/validar.cjs`.
- **Pruebas:** `tests/test_tienda_niveles_070.cjs`, `tests/test_fx_070_dom.cjs`.
- **Arte optimizado (34 archivos en `assets/art/fx/`):** redimensionados a máx. 1024 px respetando proporciones exactas (58,5 MB → 30,3 MB).

## 2. Mapeo completo de los 34 recursos de Tanda 3

| Grupo | Clave `MR.ART` | Archivo `assets/art/fx/` | Integración, modo de fusión y evento |
|---|---|---|---|
| Tienda (7) | `ui.shop_level_1` … `ui.shop_level_7` | `shop_level_1.webp` … `shop_level_7.webp` | Emblema de cabecera en `ui-run.js` (64 px, alpha normal); abre modal `shopLevelInfo`. |
| Tienda (1) | `ui.shop_levelup` | `shop_levelup.webp` | Icono del botón «Mejorar tienda · 100 🪙» en `ui-run.js` (alpha normal). |
| Tienda (1) | `fx.shop_levelup` | `fx_shop_levelup.png` | Destello tras compra confirmada en `ui-run.js` (`screen`, 600–900 ms, no bloqueante). |
| Tienda / Sobres (1) | `fx.halo_uncommon` | `halo_uncommon.png` | Halo azul en `ui-packs.js` (apertura de sobres, proporción `63:88`, pulso 680 ms) y en `ui-run.js` (`uncommon-glow`, `screen`). |
| Botones (3) | `sys.surrender`, `sys.exit`, `ui.button_danger` | `sys_surrender.webp`, `sys_exit.webp`, `button_danger.png` | Menú de duelo (`ui-duel.js`): «Salir» + «Rendirse» con confirmación `confirmConcede` y `border-image` nine-slice (`120 160 fill`) sobre `button_danger.png` (alpha normal). |
| Tormenta (4) | `state.storm`, `fx.storm_cloud`, `fx.storm_bolt`, `fx.storm_ring` | `state_storm.webp`, `fx_storm_cloud.png`, `fx_storm_bolt.png`, `fx_storm_ring.png` | HUD `#storm-hud-0`/`#storm-hud-1` (alpha normal) y evento `storm` en `ui-fx-070.js` (`screen`, copias confirmadas por motor). |
| Contadores (5) | `fx.counter_plus`, `fx.counter_minus`, `fx.absorb_ring`, `fx.growth_burst`, `fx.wither` | `fx_counter_plus.png`, `fx_counter_minus.png`, `fx_absorb_ring.png`, `fx_growth_burst.png`, `fx_wither.png` | Evento agrupado `ctr` en `ui-fx-070.js` (`screen`): 1–4 paso a paso, ≥ 5 añadidos en el evento → `fx_growth_burst`, negativos → `fx_wither`, multi-carta en paralelo. |
| Copia (3) | `fx.copy_mirror`, `fx.copy_split`, `fx.copy_sparkles` | `fx_copy_mirror.png`, `fx_copy_split.png`, `fx_copy_sparkles.png` | Evento `copy` emitido por `copyTokens` (`screen`, velo + partición + chispas). |
| Aterrizaje (3) | `fx.quake_cracks`, `fx.quake_debris`, `fx.landfall_pulse` | `fx_quake_cracks.png`, `fx_quake_debris.png`, `fx_landfall_pulse.png` | Evento `landfall` (`quake_cracks` y `quake_debris` en **alpha normal**, `landfall_pulse` en **`screen`**, sacudida horizontal de 500 ms). |
| Mecánicas (5) | `fx.sacrifice`, `fx.reanimate`, `fx.transform`, `fx.proliferate`, `fx.bounce` | `fx_sacrifice.png`, `fx_reanimate.png`, `fx_transform.png`, `fx_proliferate.png`, `fx_bounce.png` | Todos en `screen`: sacrificio (`cause: 'sacrifice'`), reanimar (columna púrpura/oscura en destino, 680 ms), transformar (giro 3D), proliferar (zarcillos), devolver a mano (desplazamiento hacia mano sin revelar cartas ocultas). |
| Habilidades (1) | `ui.kw_plate` | `kw_plate.png` | Placa detrás de los 21 iconos `kw_*` existentes en `ui-duel.js` (alpha normal, tope 3 + `+N`, pulso `.kw-gained`). |

## 3. Precarga, rendimiento y limpieza
- Precarga en `DUEL_PRELOAD` (`ui-duel.js`) para los recursos de combate/efectos.
- `UI.fx070.clear()` cancela todos los temporizadores activos y elimina inmediatamente los nodos `.fx70-*` de `#fx` al iniciar duelo, salir (`duelExit`) o terminar (`duelDone`).

## 4. Resultados de pruebas verificadas
- `MR.validate()`: `0.2.70`, **0 errores**.
- `tests/test_tienda_niveles_070.cjs`: **9/9 PASS** (reroll, relic25_024, 500 muestras por nivel 1–7, mejora idempotente, persistencia).
- `tests/test_fx_070_dom.cjs`: **9/9 PASS** (escudos, medallones, selectores eliminados, tormenta, contadores, copia, aterrizaje, sacrificio/mecánicas, 34 claves en `MR.ART` + existencia física en disco, `halo_uncommon` en sobres, cancelación con `clear()`).
- Regresiones aprobadas: `test_enganches_ui.cjs`, `test_lectura_e2_dom.cjs`, `test_animacion_e3_dom.cjs`, `test_reglas_tribales.cjs`.
- **No ejecutado en este entorno:** compilación de APK ni pruebas en emulador/dispositivo físico Android, ni `tools/validar.cjs --fichas-estrictas` sobre la carpeta completa de cartas `.webp` (no descargada al entorno).

## 5. Observaciones de arte pendientes (borradores de producción)
Estas correcciones visuales indicadas en `PROMPT_IMPLEMENTACION.md` siguen pendientes de retoque artístico antes de publicar la versión final (no se han retocado manualmente los dibujos):
- `fx_bounce.png`: revisar y retirar cartas o símbolos oficiales si aparecen, dejando solo el viento.
- `sys_exit.webp`: revisar y retirar símbolos oficiales si estuvieran presentes.
- `fx_growth_burst.png`: eliminar silueta de dinosaurio/rocas si aparecen.
- `fx_storm_bolt.png`: aislar rayo vertical sin impacto diagonal para rotar por código.
- `fx_quake_cracks.png`: ajustar perspectiva inclinada a vista cenital si no encaja bien bajo la carta.
- `fx_landfall_pulse.png`: reducir o retirar rocas redundantes.
- `kw_plate.png`: simplificar gemas/borde grueso si perjudican lectura a 24 px.
- `button_danger.png`: verificar visualmente el nine-slice (`120 160 fill`) en distintos anchos de botón en pantalla real.

## 6. Selector de estilo de interfaz (`assets/js/ui-themes-070.js`, `assets/css/themes-070.css`)
- Añadido el botón **«Estilo de interfaz»** en el menú principal (`UI.home`) con previsualización en vivo y persistencia en `localStorage` (`mana-rogue-ui-theme`).
- Incluye los **6 estilos completos** que renuevan banners principales, selección de modo, barra y cintas de cambio de fase (`Main 1`, `Combate`, `Tu turno`), botón de turno, toasts y menús modales:
  1. **Bronce forjado** (previo — Tanda 2)
  2. **Clásico original** (previo — CSS limpio sin placas metálicas)
  3. **Obsidiana y Oro Astral** (nuevo)
  4. **Grimorio y Lacre Carmesí** (nuevo)
  5. **Cristal de Maná** (nuevo)
  6. **Basalto Rúnico** (nuevo)

## Placas ilustradas a medida por tema (16 archivos WebP)
- Cada uno de los 4 temas nuevos (`obsidian`, `grimoire`, `crystal`, `runic`) incluye 4 placas `.webp` recortadas con transparencia limpia en `assets/art/fx/themes/<tema>/` (592 KB en total):
  - `frame_modal.webp` (marco nine-slice para menús y ventanas modales)
  - `button_primary.webp` (botones principales, botón dorado y botón de acción de turno)
  - `button_secondary.webp` (botones estándar y botón Salir del duelo)
  - `phase_ribbon.webp` (cintas de cambio de fase: Tu turno, Combate, Fase principal, etc.)
- Las 16 placas están registradas en `assets/js/arte.js`, se precargan automáticamente al cambiar o iniciar un tema en `assets/js/ui-themes-070.js` y se aplican en `assets/css/themes-070.css`.
