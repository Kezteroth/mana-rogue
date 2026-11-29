# Guía vigente de incorporación — 0.2.17

## Cartas

Cada carta necesita un ID estable, nombre real, tipo, coste, rareza, reglas soportadas e imagen completa local. Usa `tools/importar_cartas.py`, según `INCORPORAR-CARTAS.md`. Si las reglas no se reconocen, la carta permanece pendiente hasta implementarlas y verificarla. No añadas cartas inventadas ni recrees marcos. `r` vale 1 para común, 2 para poco común y 3 para rara/mítica; una mítica añade `mythic: true`.

B1 se registra en `assets/content/b1.js`, B2 y B3 en sus archivos correspondientes y C1 en `assets/content/c1.js`; los motores están en `assets/js/`. El índice HTML es la lista canónica de scripts. El registro de imágenes y nombres de las expansiones se aplica después de sus datos. Si agregas un script, conserva el orden de dependencias en `assets/index.html`.

`assets/data/catalog-base.json` y `pack-ids.json` reflejan el catálogo real; el importador prefiere leer el registro actual mediante Node cuando está disponible. Básicas: `mtg_plains`, `mtg_island`, `mtg_swamp`, `mtg_mountain`, `mtg_forest`. La ficha Zombi oficial usada por Headless Rider es `bt_zombie`.

## Personajes, mazos y avatares

Edita `assets/content/personajes.js` y actualiza el plan `assets/data/enemy-decks.json`. Cada perfil tiene nombre, colores internos (`S/M/N/F/V` = blanco/azul/negro/rojo/verde), `img`, `pack` y `tiers`.

- `tiers[0]`: lista completa de 20 cartas; `tiers[1]`: lista completa de 25; `tiers[2]`: lista completa de 30.
- Cada lista contiene pares `[id, cantidad]`. Incluye tierras y no excedas cuatro copias no básicas; conserva las restricciones de legendarias del plan.
- Marca `independentTiers: true` y `tierLife: [10,20,20]`. Nunca concatenes los niveles.
- Nivel 1: dos raras y ninguna mítica entre las no tierras. Nivel 2: al menos dos míticas distintas. Nivel 3: solo raras/míticas entre las no tierras.
- `playable: true` solo para Doom, Pantlaza y Grimgrin. Su `deck` de duelo libre es una lista completa de 20 cartas. El resto permanece como enemigo.
- Retratos: `assets/art/portraits/<id>.webp`. Sincroniza también la entrada de personaje en `presentacion-oficial.js` y `official-art-manifest.json` si cambias esa ruta.

Los tres jefes se construyen como copias de Smaug, Grimgrin y Doom, con su tercer mazo y 20 vidas. No conviertas el objeto del personaje jugable en un jefe por mutación.

## Rutas y guardado

`assets/content/rutas.js` define tres actos y las listas de enemigos normales/élites. `Run.enemyTier` calcula el nivel global según las victorias normales/élites: 1,2,2,3,3 y continúa en 3. Los jefes usan nivel 3; derrotas y jefes no avanzan el contador. `Run.enter` guarda el nivel del duelo en el nodo para que las recompensas usen el mazo que fue vencido.

Las partidas previas a 0.2.17 se descartan. Las actuales usan `mana-rogue-v3` con `contentVersion`. Si cambias el catálogo de forma incompatible, decide explícitamente si haces migración o reinicio; no reutilices IDs para otras cartas.

## Verificación

Ejecuta `npm install` y `npm test` antes de compilar. Las pruebas de producción deben cargar `tests/load.cjs`, que reproduce el índice HTML sin añadir piezas de laboratorio. Las pruebas aisladas de reglas pueden usar `load-rules-fixtures.cjs`; nunca cargues sus datos desde `assets/`.

Compila con `ANDROID_SDK_ROOT=/ruta/android-sdk python3 build_apk.py`. Mantén `android/development.keystore` para conservar la firma de esta aplicación personal. Cambia a la vez versión en `package.json`, `CONTENT_VERSION` y manifiesto Android cuando publiques una entrega nueva.

El documento `docs/GUIA-PROTOTIPO-HISTORICA.md` conserva la API y ejemplos del prototipo como referencia técnica; sus personajes, cartas ficticias, acumulación de mazos y progresión por acto ya no corresponden al juego actual.

## Continuación del paso final (0.2.19)

Los módulos de reglas registran etapas con IDs estables en `MR.END_STAGES`. `Duel.endTurn` abre el paso final y `advanceEndStep` registra cada etapa antes de ejecutarla. El estado JSON `endStep` conserva dueño, turno y etapas ya realizadas. No vuelvas a llamar a `endTurn` para continuar una decisión, ni generes de nuevo sus disparos: usa `continueAfterChoice` y la continuación del motor. `handLimit(i)` determina el descarte de limpieza. El campo `b2EndPending` solo se reconoce para recuperar determinados guardados antiguos.

## Inventario de reliquias (0.2.21)

No insertes listas `relicHTML` dentro de los HUD del duelo. Usa el botón lateral y `UI.showRelics([{title, ids}], onClose)`. Su menú comparte las descripciones normales de `relicInfo`; el callback solo se ejecuta al cerrar por completo. El duelo pausa sus acciones y temporizadores de IA mientras se consulta y reanuda al cerrar. El HUD tiene altura fija y el botón no participa en su tamaño. Las reliquias y sus permanentes concedidos permanecen en el estado del motor; esta función solo cambia cómo se consulta el inventario.

## Animaciones de salida del campo (0.2.23)

`assets/js/engine-causas.js` es la última capa del motor: si añades otra capa de reglas, regístrala en `index.html` **antes** de ella. Añade `cause` al evento `die` (`creature` = combate o lucha, `damage` = daño no de combate, `destroy` = destrucción sin daño letal o sacrificio); el exilio usa el evento `exile`. Para que una mecánica nueva cuente como golpe de criatura, emite `{ t: 'strikes', hits: [{ from, to, n }] }` antes de llamar a `hurt`, como hacen el combate y las luchas. Las animaciones están en `ui-duel.js` (`shatter`, `explode`, `dissolve`, `blackhole`) y se pueden probar con `MR.UI.leaveFx(b, tipo)` o `MR.UI.duelAct(fn)`.
