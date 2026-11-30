# Mana Rogue v0.2.71 — Halos visibles, emblema de tienda y presentación en grande

**Versión:** `0.2.71` (`android:versionCode="72"`, paquete `com.david.manarogue`)

## 1. Archivos de esta entrega
- **Nuevos:**
  - `assets/js/ui-fx-071.js`;
  - `assets/css/fx-071.css`;
  - `tests/test_fx_071_dom.cjs`;
  - este archivo.
- **Modificados:**
  - `assets/index.html`;
  - `assets/css/style.css` y `assets/css/fx-070.css`;
  - `assets/js/ui-run.js` y `assets/js/ui-duel.js`;
  - `tools/validar.cjs`;
  - las versiones en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml`.
- **Sin cambios:**
  - el motor (`g.s` y `engine-*.js`);
  - el arte, que se reutilizan las 34 piezas de la Tanda 3.

## 2. Halos de rareza sin la luz que los tapaba (tienda y sobres)
- **Luces antiguas eliminadas:**
  - en `style.css`, los `box-shadow` y la respiración de `.flip.on.r2/.r3/.myth .card`;
  - en `fx-070.css`, los anillos `.shopitem.uncommon-glow` y los de rareza.
- **Halo visible:** la carta solo conserva una sombra negra, así que el halo ilustrado (`fx.halo_uncommon/rare/mythic`) queda a la vista detrás de ella.
- **Error corregido, halos de sobre:** nunca se veían, porque el CSS usaba `.flip.open` y `ui-packs.js` marca la carta girada con `.on`.
- **Error corregido, halos de tienda:** los halos giratorios orbitaban descentrados, porque la propiedad `rotate` se componía con `translate(-50%,-50%)`. Ahora el giro va dentro de los fotogramas de `transform`.
- **Reserva CSS:** el anillo CSS solo se pinta si falta la ilustración. El halo con arte lleva `.has-art`.

## 3. Emblema de tienda grande y transformación al mejorar
- **Banner de nivel:**
  - emblema ilustrado de 84 px (68 px en pantallas de 360 px o menos), con brillo y flotación;
  - «Nivel N» en grande y una fila de 7 puntos de progreso;
  - en el nivel 7, un borde morado.
- **Al mejorar** (`UI.fx071.shopLevelUp(from, to)`):
  1. el emblema antiguo se carga de luz en el centro;
  2. estalla con `fx.shop_levelup` y `fx.coins_burst`;
  3. aparece el emblema nuevo con «Tienda mejorada · Nivel N»;
  4. el emblema nuevo vuela a su hueco en el banner, que hace un pulso.

  La animación se salta con un toque. En modo rápido o con movimiento reducido solo hace el pulso.

## 4. Presentación en grande
- **Invocación sobre la carta grande:** las cartas que entran al campo (no las tierras) muestran sus efectos de invocación sobre la carta grande del escaparate.
  - Las cartas épicas llevan además la presentación de jefe.
  - Al aterrizar en el campo, la copia pequeña ya no repite la invocación, solo un pequeño destello.
- **Contadores sobre una sola carta:** la carta sale en grande al centro y el juego se detiene mientras dura. El fondo se oscurece y se bloquean los toques.
  - De 1 a 4 contadores, cada orbe cae, la carta lo absorbe con un anillo y crece un poco.
  - Con 5 o más, los orbes caen de golpe, hay un estallido de crecimiento, la mesa tiembla y la carta crece mucho.
  - Los −1/−1 usan `fx.wither` y la carta encoge.
  - El rótulo muestra «+N contadores +1/+1».
  - Si los contadores van a varias cartas, se mantiene la animación de grupo de la 0.2.70.
- **Transformación de una sola carta:** la cara nueva se presenta en grande con `fx.transform` y un giro.

## 5. Herald's Horn y otras elecciones al entrar
- **Causa:** `animate()` se saltaba la presentación cuando la jugada dejaba una decisión pendiente del jugador (`g.s.pending?.pl !== 0`), así que el selector tapaba la entrada.
- **Ahora:** primero se ve la presentación completa y después sale el selector, desde `pump()` → `showPick()`.

## 6. Pruebas
- `node tools/validar.cjs --fichas-estrictas`: exit 0.
- `tests/test_fx_071_dom.cjs`: 9/9.
  - Va en un proceso propio dentro de `validar.cjs`, porque `test_fx_070_dom` termina con `process.exit`.
- Las demás pruebas de `npm test` y `npm run test:ui` dan el mismo resultado que la v0.2.70 original. Los fallos que ya existían están en la sección 7.

## 7. Fallos que ya estaban en la v0.2.70 (no los causa esta entrega)
Se comprobaron ejecutando cada prueba sobre una copia limpia de la v0.2.70.

Estas 28 pruebas salen con código ≠ 0 tanto en la v0.2.70 original como en la v0.2.71:
- **Motor y expedición:**
  - `test_expedicion_029`, `test_dinosaurios_026` y `test_dinosaurios_026_dom`;
  - `test_characters_024`, `test_decks_022` y `test_reliquias`;
  - `test_full_cards`, `test_collection`, `test_mecanicas` y `test_sobres`;
  - `test_b1`, `test_b2`, `test_b3` y `test_c1`;
  - `test_pantlaza`, `test_grimgrin` y `test_heroes_034`.
- **Interfaz:**
  - `test_ui_024`, `test_animaciones_023` y `test_mana_ui`;
  - `test_shop_020`, `test_shop_020_dom`, `test_endstep_019` y `test_relic_menu_021_dom`;
  - `test_roster_017_dom`, `test_pending_018_dom` y `test_update_016`;
  - `test_art_integration`.

En las 10 pruebas de interfaz y tienda más cercanas a esta entrega, la salida PASS/FAIL coincide línea por línea con la de la v0.2.70. Son pruebas de versiones antiguas, desfasadas con el contenido actual. Ninguna depende de los archivos que cambia esta entrega.

Como `npm test` encadena con `&&`, se detiene en `test_expedicion_029`. La comprobación que exige `AGENTS.md` (`validar.cjs --fichas-estrictas`) pasa.
