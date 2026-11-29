# Auditoría de Game Feel, VFX de Daño y Fluidez — Mana Rogue (mejoras de UI sobre la v0.2.62)

## 1. Diagnóstico sobre la base v0.2.62
Al revisar `assets/js/ui-duel.js` en la versión `0.2.62`, se identificaron cuatro áreas de mejora directa para la sensación de impacto y lectura del duelo:

1. **Animación de daño genérica («bolita de luces»):** Tanto `impactFx()` como los proyectiles de hechizo dependían de un destello circular uniforme sin distinguir el tipo de fuente (un rayo eléctrico como *Lightning Bolt*, una mordida/lucha como *Bite Down*, fuego/explosión o drenaje sombrío).
2. **Lectura de la carta jugada (`showcase`):** La presentación ampliada de cada carta lanzada gustaba visualmente, pero no permitía tocar para adelantar la espera cuando el jugador ya la conocía.
3. **Eventos secundarios sin respuesta visual diferenciada:** Disparos (`trig`), contrahechizos (`counter`) y transformaciones (`transform`) compartían un pulso mínimo o pasaban desapercibidos en cadenas largas.
4. **Arquitectura desacoplada para coexistir con lotes de cartas:** Los módulos visuales nuevos debían mantenerse aislados de `ui-duel.js` y `ui-hud.js` para no interferir con los 7 enganches del HUD ni con el estado serializable del motor (`g.s`).

## 2. Soluciones implementadas

### 2.1 Sprites ilustrados de daño offline (`assets/art/vfx/`)
Se crearon 4 sprites originales en formato WebP con canal alfa limpio (384×384 px, peso total ~250 KB, 100 % offline):
- `vfx_lightning.webp` — Arco eléctrico para rayos y chispas (*Lightning Bolt*, *Lightning Strike*, *Shock*, *Chain Lightning*).
- `vfx_bite.webp` — Mordida/fauces con zarpazo para efectos de lucha, mordida y choque de combate (*Bite Down*, *Colossal Collision*, *Epic Fight*, combates `clash`/`combat`).
- `vfx_fire.webp` — Estallido ígneo para daño de fuego/explosión (*Pyrogoyf*, *Warstorm Surge*, *Blasphemous Act* y respaldo rojo).
- `vfx_shadow.webp` — Desgarro sombrío/necromántico para drenaje y pérdida de vida (*Syr Konrad*, *Blood Artist*, *Dark Deed* y fuentes negras).

### 2.2 Módulo `assets/js/ui-anim-063.js` y hoja `assets/css/pulido-063.css`
- **Clasificación contextual (`observeBatch` + `classifyDamageVfx`):** Observa cada lote de eventos del motor (`cast`, `trig`, `strikes`) en modo de solo lectura (sin mutar `g.s`) para seleccionar automáticamente el sprite adecuado antes de disparar `spawnDamageVfx`.
- **Animación 100 % GPU:** Todas las transiciones usan únicamente `transform` y `opacity`, con limpieza garantizada de nodos en `#fx` al finalizar la animación.
- **Respeto a perfiles y accesibilidad:** Respeta `UI.tf()`, perfiles de calidad (`Ligero`/`Normal`/`Completo`) y `prefers-reduced-motion`.
- **Tap-to-skip en `showcase` (`makeSkippable`):** Mantiene intacta la carta ampliada al jugarse, permitiendo tocar sobre la carta o el fondo atenuado para acelerar la pausa sin romper la secuencia.
- **Indicador de pila y eventos (`updateStackPill`, `playEventFx`):** Añade pulso visual diferenciado para `trig`, fractura breve para `counter` y píldora discreta de profundidad de pila.

## 3. Preservación del HUD y rendimiento
- Se conservan las **7 líneas** con `UI.hud` en `assets/js/ui-duel.js` y la carga de `css/hud.css` y `js/ui-hud.js` en `assets/index.html`.
- No se reintroduce barra de vida.
- Todas las llamadas desde `ui-duel.js` usan encadenamiento opcional (`UI.anim063?.`, `UI.audio?.`) para garantizar degradación segura.
