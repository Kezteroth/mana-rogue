# Cambios v0.2.87

- **Versión**: `0.2.87` (`android:versionCode="88"`), sincronizada en `package.json`, `assets/js/ns.js` (`MR.VERSION`) y `android/AndroidManifest.xml`.
- **Auditoría individual (50 cartas)**:
  - **Cierre `C18 · Bard, King of Dale` (12 cartas, 0 pendientes)** y **Cierre `C19 · Krenko` (33 cartas, 0 pendientes — sobres `C1`–`C19` completados al 100 %)**, más las **5 primeras cartas de `C20 · Loki`**.
  - Resultado empírico (`MR_AUDIT_LOADER` vs base `f14acda`): **31 corregidas** y **19 comprobadas** (`FALLA: 0`).
  - **Acumulado global**: **1.009 / 1.050 cartas auditadas** (**668 corregidas**, **341 comprobadas**, `96,1 %`); quedan **41 cartas pendientes**.
- **Fichas oficiales de Scryfall agregadas (`assets/content/fichas-050.js`)**:
  - `token_warrior_red` (`ttdm/13`, Guerrero rojo `1/1`) para *Voice of Victory*.
  - `token_dragon_spirit_55_r` (`tneo/7`, Espíritu dragón rojo `5/5` con vuelo) para *Goro-Goro, Disciple of Ryusei*.
  - `28/28` fichas locales verificadas mediante `python tools/descargar_fichas_scryfall.py`.
- **Motor y contenido (`assets/content/revision-cartas-087.js`, `assets/js/engine-lote-087.js`)**:
  - **C18**: *Monarca* completo según CR 724 y *Faramir, Steward of Gondor* (`2/2` legendario); *Delney, Streetwise Lookout* (evasión y duplicación de disparadas de criaturas fuerza `<= 2`); *Katara, Water Tribe's Hope* (*Aliado*, `b3t_ally` y *Waterbend {X}* real); *Suki, Courageous Rescuer* (`1SS` `2/4` legendaria con LTB una vez por turno); *Voice of Victory* (*Movilizar 2* con sacrificio al final y bloqueo de hechizos); *Boromir, Gondor's Hope*, *Minas Tirith Garrison* y *White Lotus Tile* ajustados y 100 % serializables.
  - **C19**: *Conspicuous Snoop* (lanzar Trasgos y habilidades del tope), *Goblin King* (+1/+1 simétrico y *cruzar montañas*), *Goblin Bombardment* (corrige `'P0'`/`'P1'` y elección de sacrificio), *Legion Warboss* (*Mentor* y Trasgo con prisa y ataque obligatorio en inicio de combate), *Muxus, Goblin Grandee* (top 6 Trasgos MV `<= 5`), *Hobgoblin Bandit Lord* (Trasgos entrados este turno), *Agatha's Soul Cauldron* (cualquier color para habilidades, cementerios e `act` + `abilities`), *Thousand-Year Elixir*, *Howlsquad Heavy* (*Velocidad máxima*), *Rundvelt Hordemaster*, *Pashalik Mons*, *Goro-Goro*, *Sting, the Glinting Dagger*, *Brash Taunter*, *Goblin Trashmaster*, *Skirk Prospector*, *Torch Courier*, *Dawn-Blessed Pennant*, *Patriar's Seal*, *Krenko, Mob Boss* y *Shared Animosity*.
  - **C20**: *Merciless Enforcers* (`3N` y vínculo vital no de combate), *Flying Octobot* (disparo único por turno real) y *Alchemax Slayer-Bots* (*Villano* con selección de objetivo).
- **Pruebas**: `tests/test_revision_cartas_087.cjs` (`50/50`) registrado en `tools/validar.cjs`, superando `node tools/validar.cjs --fichas-estrictas` con código de salida `0`.
