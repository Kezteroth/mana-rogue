# Cambios v0.2.88

- **Versión**: `0.2.88` (`android:versionCode="89"`), sincronizada en `package.json`, `assets/js/ns.js` (`MR.VERSION`) y `android/AndroidManifest.xml`.
- **Auditoría individual final (41 cartas — cierre total del organigrama `C1`–`C22`)**:
  - **Cierre `C20 · Loki` (`0` pendientes)**: se revisaron las últimas **41 cartas pendientes** de `C20`.
  - Resultado empírico (`MR_AUDIT_LOADER` vs base `04fda00`): **11 corregidas** y **30 comprobadas** (`FALLA: 0`).
  - **Acumulado global final**: **1.050 / 1.050 cartas auditadas** (**679 corregidas**, **371 comprobadas**, `100,0 %`); **0 cartas pendientes** en todos los sobres `C1`–`C22`.
- **Motor y contenido (`assets/content/revision-cartas-088.js`, `assets/js/engine-lote-088.js`)**:
  - *Crossbones, Malicious Mercenary* (`1/turno` real con `oncePerTurn: true`); *Villainous Hideout* (objetivo exclusivo *Villano* propio); *Kingpin's Enforcers* (sacrificio incluyendo a sí mismo y elección); *Goblin Bombardment (C20)* (reutiliza `l87GoblinBombardment`); *Kindred Dominance* (tipos dinámicos `creatureTypes` + `destroyPermanents`); *Kingpin, Wilson Fisk* (crea Tesoros al sacrificarse a sí mismo); *Mysterio, Master of Illusion* (exilia Ilusiones vinculadas también al volver a la mano/exiliarse); *Taskmaster, Mercenary Mimic* (copia campo o cementerios conservando tipos propios); *Loki's Scepter* (funciona también sobre criatura propia); *Helmut Zemo, Mastermind* (filtra lanzables/objetivos legales y `+1/+1` al completarse el lanzamiento); *Tri-Sentinel, Act of Vengeance* (*Desenterrar* exilia ante `bounce`, CR 702.84a); más refuerzos en *Minion Missile* y *Killmonger, Ruthless Usurper*.
- **Pruebas**: `tests/test_revision_cartas_088.cjs` (`41/41`) registrado en `tools/validar.cjs`, superando `node tools/validar.cjs --fichas-estrictas` con código de salida `0`.
