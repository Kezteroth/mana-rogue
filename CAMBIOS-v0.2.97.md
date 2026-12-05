# Mana Rogue v0.2.97 — una sola expedición

Base: `origin/main` 489701b (v0.2.96).

Decisión de David: quitar la expedición normal (clásica), dejar solo la Rush y llamarla simplemente **«Expedición»**.

## 1. Cambios

| # | Antes (v0.2.96) | Ahora (v0.2.97) | Archivo |
|---|---|---|---|
| 1 | El menú principal tenía dos botones: «Nueva expedición» (clásica) y «Expedición Rush» | Un solo botón, **«Nueva expedición»**, que empieza la expedición con mazo de tierras aparte (la antigua Rush). El enlace interno `newRunRush` lleva a lo mismo | `ui-run.js` |
| 2 | Pantallas con «⚡ Nueva Expedición Rush», «Iniciar Expedición Rush ⚡», «⚡ Expedición Rush · Elige senda» y «Modo Rush:» | «Nueva expedición», «Iniciar expedición», «Elige tu senda» y la explicación del mazo de tierras aparte sin la palabra «Rush» | `ui-run.js` |
| 3 | Las ranuras marcaban «· ⚡ Rush» en las partidas Rush | Las expediciones nuevas no llevan marca. Las **clásicas guardadas antes** se ven con «· modo clásico (antiguo)» y **se pueden terminar** con normalidad | `ui-run.js` |
| 4 | «Cómo se juega» decía que las tierras básicas eran «gratis e ilimitadas» (regla clásica) | Explica el mazo de tierras aparte: 10 al empezar, hasta 15 cuando el mazo llega a 30, y una por turno con el botón del mazo de tierras | `ui-run.js` |
| 5 | Akroma's Will decía «en 1v1 Rush sin comandante» | «en 1v1 sin comandante» | `content/expedicion-unica-097.js` (nuevo) |

- **Sin cambios en el motor:** el modo clásico sigue existiendo por dentro (`rush: false`) para no romper partidas guardadas ni las pruebas antiguas. El simulador mantiene `--clasico`.
- **Duelo libre:** ya usaba el mazo de tierras aparte, así que no cambia.
- **Partidas guardadas:** ningún formato cambia y no se borra ningún identificador.

## 2. Pruebas

- **`tests/test_expedicion_097_dom.cjs`** (nuevo; linkedom con los módulos reales de interfaz). En `tools/validar.cjs` va tras `test_habilidades_096_dom`, en proceso propio. 7 escenarios:
  - menú con un solo botón y sin «Rush»;
  - «Nueva expedición» crea la expedición con mazo de tierras aparte;
  - el alias `newRunRush` lleva a lo mismo;
  - una clásica guardada se ve y se reanuda;
  - «Cómo se juega» explica el mazo de tierras aparte;
  - ninguna carta nombra «Rush» como modo;
  - sin errores de interfaz.

  **En la base: 2/7** (las dos de control). **Ahora: 7/7.**
- Las pruebas antiguas que empiezan expediciones desde el menú siguen pasando:
  - `test_art_dom`, `test_legado_017_dom`, `test_legado_023_animaciones`;
  - `test_legado_024_ui`, `test_legado_026_dom`;
  - `test_legado_029_expedicion` (14/14).
- **Puerta de salida:** `node tools/validar.cjs --fichas-estrictas` → código 0.

**Navegador** (servidor local, sin guardar):
- el menú muestra un solo «Nueva expedición»;
- las ranuras dicen «Iniciar expedición»;
- la senda dice «Elige tu senda» con la nota del mazo de tierras aparte;
- la expedición creada tiene mazo de tierras aparte y no aparece «Rush» en pantalla.

## 3. Versión

0.2.97 (`versionCode` 98) en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml`.
