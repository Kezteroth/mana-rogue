---
name: auditoria-cartas-mr
description: Ejecuta un lote de auditoría individual de 25 cartas de Mana Rogue (verificación Oracle/Scryfall, reproducción en base, correcciones de motor/contenido, fichas, suite de pruebas, actualización de CSV/Guía, versión, ZIP acumulativo y compilación de APK).
---

# Auditoría de Cartas de Mana Rogue (Lotes de 25 IDs)

Usa esta skill cada vez que David pida auditar el siguiente lote de 25 cartas de Mana Rogue en Google Antigravity (Orchestrator).

## Paso 1 — Sincronizar con GitHub, verificar estado base y obtener los próximos 25 IDs
1. Ejecuta `git fetch origin`, lista `git branch -r` para verificar que ningún otro agente tenga reservado el siguiente `NNN`, y verifica en `origin/main` la versión vigente en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml` (`0.2.X`, `versionCode Y`). La candidata será `0.2.(X+1)` con `versionCode (Y+1)` (o el siguiente libre tras cualquier rama paralela abierta). Aunque haya entregas intermedias sin lote de 25 cartas (UI/motor), la numeración de archivos sigue la de `origin/main` y la cola de cartas sigue el CSV sin saltarse ningún ID pendiente.
2. Crea una rama de trabajo desde `origin/main` (`git checkout -b antigravity/lote-NNN origin/main`) y un `git worktree` limpio de `origin/main` (en una ruta temporal fuera del repo) para la comparación empírica del Paso 4.
3. Ejecuta el script auxiliar incluido en esta skill para extraer el siguiente lote de 25 IDs con estado `Pendiente de revisión individual` (priorizando completar el sobre activo, por ejemplo `C7`) y descargar sus textos Oracle desde Scryfall:
   ```bash
   python .agents/skills/auditoria-cartas-mr/scripts/siguiente_lote_mr.py --sobre C7 --cantidad 25 --scryfall
   ```
   *(Cuando el sobre activo tenga menos de 25 pendientes, `siguiente_lote_mr.py` completa automáticamente el lote con los primeros IDs pendientes del siguiente sobre; si se omite `--sobre`, toma los primeros 25 pendientes del CSV.)*
4. Ejecuta `node tools/validar.cjs --fichas-estrictas` sobre la base para confirmar que el punto de partida está en verde.

## Paso 2 — Auditar las 25 cartas contra Oracle y la base
Para cada uno de los 25 IDs:
1. **Identidad y arte**: revisa su definición actual en `MR.CARDS[id]` (cargando `tests/load.cjs`) y confirma su archivo de `Arte local` en `assets/`.
2. **Cláusulas y rulings**: desglosa habilidades estáticas, activadas, de maná, disparadas y de reemplazo frente al texto Oracle de Scryfall y las Comprehensive Rules.
3. **Diagnóstico en la base**: inspecciona el código en `assets/js/engine*.js` que implementa sus mecánicas y reproduce los casos clave por la ruta normal del motor:
   - Objetivos legales (antimaleficio, rebatir, indestructible, propio vs rival, "cualquier objetivo").
   - Costes antes de resolver (girar, descartar, exiliar, sacrificar) y cancelación antes de comprometer.
   - Duraciones ("este turno", "hasta el final de tu próximo turno", "al comienzo del paso final").
   - Cambios de zona, última información conocida y guardado/restauración JSON (`Duel.restore(JSON.parse(JSON.stringify(g.s)))`).
   - Interacciones con el jugador y con la IA.

## Paso 3 — Implementar correcciones, fichas y pruebas
1. Crea `assets/content/revision-cartas-NNN.js` con los ajustes de datos/texto/flags de las cartas del lote.
2. Crea `assets/js/engine-lote-NNN.js` con las correcciones de motor (prefijo único por lote en `action.kind` y `AV_OPS` para evitar colisiones).
3. Enlaza ambos scripts en `assets/index.html`: `revision-cartas-NNN.js` inmediatamente después del `revision-cartas-*` anterior (antes de `rarezas-personalizadas.js`) y `engine-lote-NNN.js` junto a los demás `engine-lote-*.js` (antes de `engine-fx-070.js`, `run.js` y los módulos `ui-*.js`, sin tocar ni reordenar los módulos de UI). Si agregas un tipo de objetivo nuevo en `tg`, añádelo a `assets/js/cards.js`.
4. Si alguna carta requiere una ficha impresa nueva, añádela en `assets/content/fichas-050.js` y ejecuta `python tools/descargar_fichas_scryfall.py`.
5. Crea `tests/test_revision_cartas_NNN.cjs` cubriendo los **25 IDs** (siguiendo el patrón de `tests/test_revision_cartas_056.cjs` y `057.cjs`, con soporte para `process.env.MR_AUDIT_LOADER`) y regístralo en `tools/validar.cjs` justo después del `test_revision_cartas_*` anterior (y antes de `test_enganches_ui.cjs` / `test_fx_070_dom.cjs`, porque `test_fx_070_dom.cjs` termina con `process.exit`).

## Paso 4 — Validación comparativa y clasificación
1. Ejecuta `node tests/test_revision_cartas_NNN.cjs` y `node tools/validar.cjs --fichas-estrictas` y verifica `✓ Sin errores`.
2. Ejecuta `tests/test_revision_cartas_NNN.cjs` apuntando `MR_AUDIT_LOADER` al `tests/load.cjs` del `git worktree` de `origin/main` para confirmar empíricamente qué IDs son **`Corregida`** (fallan en base, pasan en candidata) y cuáles **`Comprobada`** (pasan en ambas).
3. **Smoke test de UI con Chrome DevTools MCP (opcional con fallback limpio)**: si el servidor MCP `chrome-devtools` está conectado, abre `assets/index.html`, verifica ausencia de errores de consola JS, `MR.VERSION` visible y renderizado de artes/fichas/modales del lote (aplica también `a11y-debugging`, `memory-leak-debugging` o `debug-optimize-lcp` si se modificó `ui-*.js` o CSS). Si el MCP no está conectado, anota el fallback limpio en el resumen final sin bloquear el cierre del lote.

## Paso 5 — Documentación, versión, compilación local y push a GitHub
1. Actualiza `docs/revision-cartas-MR.csv` (UTF-8 con BOM y `;`) para los 25 IDs con: `Estado`, `Versión`, `Detalle`, `Fuente` (URL de Scryfall) y `Prueba automatizada` (`tests/test_revision_cartas_NNN.cjs`), manteniendo exactamente **9 columnas** en todas las filas y evitando `;` internos dentro de `Detalle`.
2. Actualiza `docs/guia-de-cartas-MR.md` agregando la sección `### Revisión individual de cartas en la v0.2.NNN` encima de la versión anterior con el resumen y los acumulados exactos, y crea `CAMBIOS-v0.2.NNN.md`.
3. Sincroniza la versión en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml` (`versionName` y `versionCode` +1, conservando `package="com.david.manarogue"`).
4. Si aplica, genera el **ZIP acumulativo** o compila y firma localmente el **APK** en `build/` (siempre fuera de Git, conservando `android/development.keystore` original) y verifica con `aapt2 dump badging` y `apksigner verify --verbose --print-certs`. Si `android` CLI está en `PATH` y hay un emulador/AVD o dispositivo físico conectado, instala y valida el APK (`android install`, `android run`, `android screen` / `android layout`); si no, aplica fallback limpio como verificación móvil pendiente.
5. Limpia el `git worktree` temporal (`git worktree remove --force <ruta_base>`).
6. Haz staging selectivo (`git add <rutas>`, nunca `git add -A`, excluyendo `.apk`, `.zip`, `.keystore`, `/build/` y respaldos), verifica `git diff --cached --stat`, crea el commit ordenado y súbelo a su rama en GitHub (`git push -u origin antigravity/lote-NNN`). No hagas force-push ni fusiones a `main` sin aprobación de David.
7. Entrega el resumen final según `docs/GUIA-DESARROLLO.md` §12 (`Tarea y base`, `Cambios`, `Pruebas`, `Evidencia visual`, `Riesgos y pendientes`) más el conteo de corregidas/comprobadas, el acumulado global y cualquier prueba web o móvil/física pendiente.

## Herramientas de apoyo de Customizations
- **Google Developer Knowledge** (`retrieving-developer-knowledge`, MCP `google-developer-knowledge_knowledge`): úsalo para consultas técnicas oficiales de Android SDK, WebView, `aapt2`/`apksigner`, Chrome/Web APIs o Firebase. Las reglas de cartas MTG se siguen verificando exclusivamente contra Scryfall/Gatherer y las Comprehensive Rules.
- **Firebase y Google Antigravity SDK** *(opcionales bajo demanda)*: Mana Rogue es 100 % offline por defecto; solo se integran previews en Firebase Hosting, Crashlytics, Auth/Firestore o scripts orquestadores en Python con Google Antigravity SDK cuando David lo pida explícitamente.
