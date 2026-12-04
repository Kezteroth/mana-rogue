# Mana Rogue — Reglas Permanentes del Proyecto (Google Antigravity)

Este archivo define las reglas y convenciones fijas de **Mana Rogue** (`com.david.manarogue`). Se aplica en todas las sesiones de Antigravity (Orchestrator, subagentes y CLI `agy`).

## 1. Arquitectura y carga del motor
- La guía detallada (guardado y compatibilidad, trampas de las pruebas, firma del APK, trabajo con varios agentes) está en `docs/GUIA-DESARROLLO.md`. Si contradice este archivo, manda este archivo.
- El orden de carga de scripts vive en `assets/index.html`. **`tests/load.cjs` lee ese mismo orden** (omitiendo `ui-*.js` y `main.js`), por lo que todo módulo nuevo de contenido o motor debe registrarse en `assets/index.html`.
- Las definiciones de cartas están en `assets/content/` y la lógica del motor en `assets/js/engine*.js`.
- Para cada lote de auditoría `NNN` (ej. `058`), usa archivos dedicados en lugar de reescribir módulos históricos:
  - Contenido/datos: `assets/content/revision-cartas-NNN.js` (registrado en `assets/index.html` justo después del `revision-cartas-*` anterior, antes de `rarezas-personalizadas.js`)
  - Reglas/motor: `assets/js/engine-lote-NNN.js` (registrado en `assets/index.html` junto a los demás `engine-lote-*.js`, antes de `engine-fx-070.js`, `run.js` y todos los módulos `ui-*.js` sin reordenarlos ni tocarlos)
  - Pruebas del lote: `tests/test_revision_cartas_NNN.cjs` (registrado en `tools/validar.cjs` justo después del `test_revision_cartas_*` anterior y antes de `test_enganches_ui.cjs` / `test_fx_070_dom.cjs`, ya que `test_fx_070_dom.cjs` termina con `process.exit`)
- Si una carta introduce un tipo de objetivo nuevo en `tg`, regístralo en la lista blanca de `assets/js/cards.js`.
- **Caché de consultas (v0.2.92)**: `assets/js/engine-rendimiento-092.js` debe ser la **última** envoltura de `stats`/`kw`/`blanked`/`sources`: va en `assets/index.html` inmediatamente después de `engine-fx-070.js` y antes de `run.js`. Ningún archivo posterior puede redefinir esas consultas (lo comprueba `tests/test_rendimiento_092.cjs`). Para comparar sin caché: `MR.QUERY_CACHE = false`.
- **Azar del motor**: todo azar dentro de un duelo usa `this.random()` / `g.random()` (semilla en `s.seed`, serializable); nunca `Math.random()`.
- **Simulación de equilibrio**: Rush es el modo principal. Usa `node tools/simular-expedicion.cjs <n> [política] [--hilos N] [--salida f.jsonl] [--comparar <ruta_base>]` (Rush por defecto, `--clasico` opcional) y `node tools/analizar-simulacion.cjs f.jsonl`.

## 2. Convenciones de reglas y motor
- **Colores de maná**: el motor usa `S M N F V` para blanco, azul, negro, rojo y verde (`W U B R G` en el texto impreso).
- **Guardado y restauración**: toda decisión pendiente (`this.s.pending`), referencia a instancia (`{ uid, id, pl, instance }`) y estado diferido debe ser 100 % serializable en JSON y sobrevivir a `Duel.restore(JSON.parse(JSON.stringify(g.s)))`.
- **Combate y daño**:
  - `hurt(c, n, deathtouch, fromPl, src)` recibe `deathtouch` en el 3.er parámetro (no `combat`).
  - El daño de combate se distingue con `this._b2Combat` (establecido en `combatDamage`).
  - `declareAttackers(pl, uids)` se invoca desde `phase === 'main1'`.
  - `discard(pl, uid, true)` requiere `inner = true` cuando el descarte proviene de un efecto fuera de la fase de limpieza.
  - Al lanzar hechizos gratis o ya pagados vía `launch(pl, cast)` cuando la carta ya fue extraída de su zona o es una copia, pasa `zone: null` y controla el coste en `P.spellCost`.
- **Preservación de identidad**: nunca borres IDs existentes ni rompas partidas guardadas ni alias.

## 3. Estándar de auditoría y clasificación
- **Fuente oficial**: contrasta cada carta con su texto Oracle en Scryfall/Gatherer y las Comprehensive Rules de Wizards of the Coast. Comprueba también la imagen en `Arte local` (`assets/<ruta>`).
- **Clasificación empírica obligatoria**:
  - **`Corregida`**: solo si el escenario de `tests/test_revision_cartas_NNN.cjs` **falla en la base anterior** al ejecutar con `MR_AUDIT_LOADER=<ruta_base>/tests/load.cjs` y **pasa en la versión nueva**.
  - **`Comprobada`**: si las pruebas pasan ya sobre la base anterior sin cambios de comportamiento.
  - **`Pendiente de revisión individual`**: si falta una verificación sustantiva.
- **Limitaciones 1v1**: documenta con precisión cualquier mecánica multijugador que en 1v1 resuelva con 0 otros oponentes (p. ej. Miríada, CR 702.116a).

## 4. Fichas (Tokens)
- Valida nombre, tipos, color, fuerza/resistencia y habilidades de cada ficha implicada.
- Si hace falta una ficha impresa nueva, agrégala en `assets/content/fichas-050.js` con su impresión exacta de Scryfall y ejecuta `python tools/descargar_fichas_scryfall.py` para guardar imagen y hash locales.

## 5. Registro, versiones y validación obligatoria
- **`docs/revision-cartas-MR.csv`**: mantener siempre codificación **UTF-8 con BOM** (`utf-8-sig`) y separador **punto y coma (`;`)**, con los 1.050 IDs intactos.
- **`docs/guia-de-cartas-MR.md`**: añadir el encabezado `### Revisión individual de cartas en la v0.2.NNN` al inicio del historial con el resumen del lote y el acumulado global.
- **Sincronización de versión**: actualizar siempre en conjunto `package.json` (`version`), `assets/js/ns.js` (`MR.VERSION`) y `android/AndroidManifest.xml` (`android:versionName` y `android:versionCode` incremental), conservando `package="com.david.manarogue"`.
- **Puerta de salida obligatoria**: antes de cerrar cualquier lote, debe pasar con código de salida `0`:
  ```bash
  node tools/validar.cjs --fichas-estrictas
  ```
- **Compilación Android**: revisar el script local de build antes de ejecutarlo (flujo `aapt2`, `javac`, `d8`, `zipalign`, `apksigner`) y conservar el certificado de firma anterior.

## 6. Herramientas de Customizations y verificación extendida
- **Google Developer Knowledge** (`retrieving-developer-knowledge`, MCP `google-developer-knowledge_knowledge`): usarlo para consultar documentación oficial de Android SDK/WebView/`aapt2`/`apksigner`, Chrome/Web APIs o Firebase. Para reglas de cartas MTG la fuente autoritativa sigue siendo Scryfall/Gatherer y las Comprehensive Rules.
- **Chrome DevTools** (`chrome-devtools` MCP + `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`): cuando el MCP esté conectado, ejecutar un smoke test de UI sobre `assets/index.html` (0 errores de consola JS, `MR.VERSION` visible, carga de artes/fichas y modales de decisión del lote); usar `a11y`/LCP/memoria si se modifica `ui-*.js` o CSS. Si el MCP no está activo, registrarlo como fallback limpio sin bloquear el cierre del lote.
- **Android CLI** (`android-cli` / `android-device-hub`): cuando `android` esté en `PATH` y haya un AVD o dispositivo físico conectado, instalar y validar el APK firmado (`android install`, `android run`, `android screen` / `android layout` leyendo `references/interact.md`). Si no hay CLI o dispositivo disponible, indicarlo en el reporte final como verificación móvil pendiente.
- **Extensiones opcionales bajo demanda (Firebase y Google Antigravity SDK)**: Mana Rogue permanece 100 % offline por defecto; solo integrar Firebase (Hosting preview, Crashlytics, Auth/Firestore) o scripts Python del Google Antigravity SDK cuando David lo solicite explícitamente.

## 7. Flujo GitHub, ramas y numeración continua
- **Inicio de sesión / lote**: ejecutar siempre `git fetch origin`, inspeccionar `origin/main` y listar las ramas remotas abiertas (`git branch -r`) antes de elegir el siguiente número `NNN`, para evitar colisiones si otro agente ya reservó una versión en paralelo. Luego crear una rama dedicada `antigravity/lote-NNN` desde `origin/main` y levantar un `git worktree` temporal de `origin/main` para la comparación empírica `MR_AUDIT_LOADER` (eliminarlo con `git worktree remove` al finalizar).
- **Numeración y organigrama sin saltos**: la numeración de entrega (`0.2.NNN` y `versionCode` +1) sigue siempre la versión vigente en `origin/main` (después de comprobar `git branch -r` por si hay otra rama paralela pendiente de merge), incluso cuando existan entregas intermedias de UI o motor sin lote de 25 cartas (p. ej. `v0.2.70`–`v0.2.72`). La cola de auditoría se rige exclusivamente por las filas `Pendiente de revisión individual` de `docs/revision-cartas-MR.csv`, garantizando que nunca se omita ninguna carta ni sobre del organigrama.
- **Registro de cambios**: al cerrar un lote, crear `CAMBIOS-v0.2.NNN.md` junto con la actualización de `docs/revision-cartas-MR.csv`, `docs/guia-de-cartas-MR.md` y los 3 archivos de versión (`package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`).
- **Commits y push ordenados**: usar staging selectivo (`git add <rutas>`, nunca `git add -A` a ciegas); nunca subir `.keystore`, `.apk`, `.zip`, `/build/` ni carpetas de respaldo locales; subir a GitHub (`git push -u origin antigravity/lote-NNN`) solo tras pasar `node tools/validar.cjs --fichas-estrictas`; nunca hacer force-push ni fusionar a `main` sin aprobación explícita de David (alineado con `docs/GUIA-DESARROLLO.md` §12).
- **Formato de entrega**: reportar siguiendo la estructura de `docs/GUIA-DESARROLLO.md` §12 (`Tarea y base`, `Cambios`, `Pruebas`, `Evidencia visual`, `Riesgos y pendientes`), incluyendo el desglose de auditoría, el acumulado global, el estado del APK/ZIP local y los fallbacks limpios de Chrome DevTools MCP / Android CLI.
