# Mana Rogue v0.2.74 — Flujo GitHub-first, Blindaje de Build y Lote de Auditoría C7 (25 cartas)

**Versión:** `0.2.74` (`android:versionCode="75"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-074` (sobre `origin/main` `8d342ce`, `v0.2.73`)

## 1. Metodología permanente GitHub-first y prevención de colisiones
- Actualizados `AGENTS.md` (sección 7: flujo GitHub con comprobación previa de `git branch -r` para evitar colisiones de numeración entre ramas paralelas, ramas `antigravity/lote-NNN`, worktree temporal de `origin/main` para `MR_AUDIT_LOADER`, numeración continua sin saltos de auditoría aunque existan entregas intermedias de UI/motor/legado, `CAMBIOS-v0.2.NNN.md`, staging selectivo sin binarios ni `.keystore`, y orden estricto en `assets/index.html` y `tools/validar.cjs`) y `.agents/skills/auditoria-cartas-mr/SKILL.md`.
- **Blindaje de compilación Android contra metadatos de Google Drive (`desktop.ini`)**: eliminados los 58 `desktop.ini` locales bajo `android/` y `assets/`, añadido `desktop.ini` a `.gitignore`, y endurecidos `build_apk.py` y `tools/compilar_y_publicar_apk.py` mediante `stage_clean_dir` para compilar y empaquetar desde directorios temporales en `build/` sin `desktop.ini`/`Thumbs.db`/`.DS_Store`.

## 2. Auditoría individual de cartas — Lote C7 (25 IDs)
Se auditaron 25 cartas pendientes del sobre **C7 (Nick Fury)** (`assets/content/revision-cartas-074.js`, `assets/js/engine-lote-074.js`, `tests/test_revision_cartas_074.cjs`).

- **Clasificación empírica frente a `v0.2.73` (`MR_AUDIT_LOADER`):** **19 corregidas** y **6 comprobadas**.
- **Corregidas (19):**
  - `c7_015` (*Echo, Perceptive Prodigy*): copia habilidades activadas/disparadas reales de criatura pagando `{1}, {T}`, excluye habilidades de maná, permite cambiar objetivo único, impide auto-girarse y respeta `blanked`.
  - `c7_016` (*Extremis Elite*) y `c7_025` (*Iron Fist, Hero for Hire*): selector de objetivo para `Extremis Elite` (`l74_powerup_ping`) y reparto de 5 daños entre hasta 5 objetivos en `Iron Fist` (`l74_ironfist_target` / `l74_ironfist_amt`) respetando `hexproof`/`shroud`/`ward`; `prowess69` real para `Iron Fist`.
  - `c7_019` (*Helicarrier Strike*): objetivo restringido a criaturas atacantes o bloqueadoras (`combatCreatureTarget74`).
  - `c7_024` (*Invisible Woman, Sue Storm*) y `c7_030` (*Mister Fantastic, Reed Richards*): sin límite artificial de 1 vez por turno, elecciones opcionales, respeto de `blanked` y disparo agrupado por lote de fichas en `Mister Fantastic`.
  - `c7_029` (*Luke Cage, Power Man*): suprime el bono de ataque en solitario cuando está `blanked`.
  - `c7_031` (*Molly Hayes, Runaway*): ventana exacta `playUntil` hasta el final de tu próximo turno incluso al activarse en turno rival.
  - `c7_036` (*Quicksilver, Speedster*): *Destello* activo también desde exilio (`canExternal`) y cementerio (`canCastGrave`) mientras está girado y no `blanked`.
  - `c7_037` (*Quinjet Technician*): `{T}: {R}` para usos generales y `{T}: {R}{R}` restringido a *Power-up*, aislando el sobrante en `powerupMana`.
  - `c7_038` (*Raise Repulsor Shields*): lista dinámica de tipos de criatura presentes en campo/mazo además de la lista base.
  - `c7_039` (*S.H.I.E.L.D. Flying Car*): selector opcional hasta 1 criatura propia (`l74_flying_car_blink`), retorno en el próximo paso final y desaparición para fichas (CR 111.7).
  - `c7_043` (*Silver Sable, Mercenary Leader*): ETB elige cualquier otra criatura legal (`shroud`/`hexproof`/`ward`) y al atacar elige una criatura modificada propia (con `counterKw`).
  - `c7_048` (*The Thing, Ben Grimm*): dispara en daño de combate (incl. doble golpe) y no-combate de Héroes a un jugador, respetando `blanked`.
  - `c7_049` (*West Coast Expansion*): con `X >= 5` lanza gratis un hechizo de Héroe desde la mano vía `launch`/pila.
  - `c7_050` (*White Tiger, Ava Ayala*): texto Oracle completo y regla `maxBlockers74: 1` para `c7t_tiger_god` en `P.declareBlockers`.
  - `col_msh_136` (*Human Torch, Johnny Storm*): respeta Antimaleficio del jugador, registra crimen, asigna fuente (para `The Thing` / vínculo vital) y se integra con *Power-up*.
  - `c7_006` (*Avengers Quinjet*): selector modal entre modo de mano al campo y recuperación de Héroe del cementerio a la mano.
  - `c7_007` (*Black Panther, Most Dangerous*): refleja daño a cualquier otro objetivo (incluso tras daño letal), respetando `shroud`/`ward`/`deathtouch`/`lifelink`/`blanked`.
- **Comprobadas (6):** `c7_017`, `c7_018`, `c7_021`, `c7_034`, `c7_035`, `c7_011`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 584 revisados (**376 corregidos**, **208 comprobados**), **466 pendientes** (`C1`–`C6`: 0 pendientes; `C7`: 10 pendientes).

## 3. Verificación
- `node tests/test_revision_cartas_074.cjs`: 25/25 PASS (en `v0.2.73` base: 6 PASS / 19 FAIL).
- Adaptado `tests/test_legado_034_heroes.cjs` (caso de *Helicarrier Strike* + Teamwork) para declarar al objetivo como atacante en combate conforme a la regla Oracle de `c7_019`.
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`).
