# Mana Rogue v0.2.92 — Fase 0 del plan de ruta Rush (infraestructura)

Base: `origin/main` 207d7bf (v0.2.91). Plan: `docs/plan-ruta-rush-v0.2.92.md`. Informe previo: `docs/analisis-rush-v0.2.91.md`.
No cambia reglas, balance ni contenido: prepara el terreno para medir los arreglos de las fases 1–4.

## 1. Caché de consultas del motor (`assets/js/engine-rendimiento-092.js`)
- ~20 módulos envuelven `stats()` y cada capa volvía a recorrer el campo con `sources()` y `blanked()`. Una consulta
  externa costaba ~10 `sources()` y ~225 `blanked()` en Rush.
- Mientras dura una llamada externa a `stats()`, `kw()` o `blanked()` se memorizan `blanked(c)` y `sources(i)`; la caché
  se descarta al salir y no escribe nada en `this.s` (guardado y `Duel.restore` sin cambios).
- Va inmediatamente antes de `run.js` (después de `engine-fx-070.js`) y es la última envoltura de esas consultas.
  `MR.QUERY_CACHE = false` la desactiva.

| 40 duelos IA, semillas 1–40 | sin caché | con caché | estado final |
|---|---:|---:|---|
| Rush | 44,1 s · 86 ms/turno | **22,6 s · 44 ms/turno** (×1,95) | idéntico (hash) |
| Clásico | 17,9 s · 31 ms/turno | 10,8 s · 19 ms/turno (×1,66) | idéntico (hash) |

Rush con caché ya va a la velocidad que tenía el clásico en la v0.2.91 (~44 ms/turno).
Expediciones completas Rush (`--comparar`, 6 semillas): 13,8 s → 7,9 s por expedición, mismo desenlace en las 6.

## 2. Azar con semilla en todo el duelo
`Math.random()` hacía irreproducibles algunos duelos (la misma semilla daba resultados distintos). Ahora usan el RNG
del duelo (`g.random()`, semilla guardada en `s.seed`):
- Tyrant of Discord (`mox41TyrantDiscord`) y Earth-Cult Elemental (`mox41EarthCult`) en `engine-c8-c19-035.js`.
- Dáin's Company (`l81DainCompanyEtb`, rama IA y rama de elección) en `engine-lote-081.js`.
- `nextRng()` de `engine-lote-089.js` (d20 de Delina, Wild Mage y similares) usa `g.random()` en primer lugar.

**Fallo latente corregido al hacerlo — Delina, Wild Mage (`c89_delina_wild_mage`):** con un d20 de 1–14 la elección
de criatura devolvía `false` y no llamaba a `continueAfterChoice()` (el combate podía quedarse parado). Ahora las dos
elecciones (objetivo y «volver a tirar») siguen al cierre común cuando no hay nueva pregunta. La prueba con d20 = 1
falla en la v0.2.91 y pasa ahora (**Corregida**). La suite del lote 089 nunca lo vio porque, con la semilla 10, el RNG
antiguo sacaba 15 o más.

## 3. Simulador de expediciones (`tools/simular-expedicion.cjs`, `tools/analizar-simulacion.cjs`)
- **Rush por defecto** (`--clasico` opcional); la forma antigua `<n> <política> <rush 0|1> [reliquias] [semilla]` sigue valiendo.
- `--hilos N` (worker_threads), `--salida f.jsonl` (una línea por expedición, según terminan), `--resumen f.md`.
- `--comparar <ruta>`: juega las mismas semillas con otra copia del juego y muestra las dos columnas de indicadores
  (expediciones ganadas, muertes en Acto I, jefes por acto, oro por duelos/ventas, reliquias, errores, ms).
- Las decisiones del jugador simulado usan un RNG por expedición: misma semilla ⇒ misma expedición, con 1 o N hilos.
- El analizador lee JSONL o el JSON antiguo.

## 4. Pruebas y documentación
- `tests/test_rendimiento_092.cjs` (en `tools/validar.cjs`): orden de carga, equivalencia con/sin caché en 6 duelos
  Rush, caché tras `Duel.restore`, RNG sin `Math.random` en las 4 cartas y Delina con d20 bajo/alto.
  En la base v0.2.91: 3/9; ahora 9/9.
- `AGENTS.md` y `docs/GUIA-DESARROLLO.md`: regla de orden de `engine-rendimiento-092.js`, azar con `g.random()` y uso del simulador.
- Versión 0.2.92 (`versionCode` 93) en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml`.
