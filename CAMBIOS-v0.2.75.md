# Mana Rogue v0.2.75 — Lote de Auditoría Cierre C7 + Inicio C8 (25 cartas)

**Versión:** `0.2.75` (`android:versionCode="76"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-075` (sobre `origin/main` `3f033d6`, `v0.2.74`)

## Auditoría individual de cartas — Cierre C7 (10) + Inicio C8 (15)
Se auditaron 25 cartas pendientes (`assets/content/revision-cartas-075.js`, `assets/js/engine-lote-075.js`, `tests/test_revision_cartas_075.cjs`), cerrando el sobre **C7 (Nick Fury)** con **0 pendientes** y avanzando el sobre **C8 (Ghalta)** (**27 pendientes** restantes).

- **Clasificación empírica frente a `v0.2.74` (`MR_AUDIT_LOADER`):** **18 corregidas** y **7 comprobadas**.
- **Corregidas (18):**
  - `c7_014` (*Cosmic Cube*): selector `l75_cosmic_cube` sobre las 6 superiores para lanzar gratis por la pila un hechizo de VM ≤ mayor fuerza atacante; respeta `blanked`.
  - `c7_020` (*Hercules, Olympian Hero*): contadores por daño resueltos en cola (`l75HerculesCounters`) solo si sobrevive tras SBA.
  - `c7_023` (*Hyperion, Supreme Hero*): suprime su escudo al quedar `blanked` en `hurt` y `damageToPlayer`.
  - `c7_026` (*Jennifer Walters / The Sensational She-Hulk*): extiende el silencio en tu turno a exilio y cementerio (no-tierras) y permite reflejo opcional 1/turno de She-Hulk incluso si la criatura dañada muere, respetando Rebatir/Velo y declinaciones.
  - `c7_032` (*Multiversal Incursion*): pasa por `createTokens` con `notLegendary: true` para multiplicar copias sin disparar regla de leyendas ni copiar fichas previas.
  - `c7_033` (*Nick Fury, Agent of S.H.I.E.L.D.*): selector entre las 7 superiores (`l75_nick_fury_pick`) y transformación opcional para DFC (`l75_nick_fury_transform`).
  - `c7_040` (*Scarlet Witch, Chaotic Avenger*): exilio boca abajo vinculado (`l75ScarletSrc`) y selector `l75_scarlet_witch` para lanzar gratis un Héroe o hechizo no-criatura.
  - `c7_041` (*Shang-Chi, Martial Mentor*): duplica también contadores `+1/+1` al entrar al campo (`opt.counters`) y respeta `blanked`.
  - `c7_042` (*Shang-Chi, Master of Kung Fu*): prisa para habilidades activadas de maná y `{T}` agrega 2 manás del mismo color restringidos exclusivamente a habilidades activadas de criaturas (`creatureAbilityMana`).
  - `c6_045` (*The Mighty Thor, Jane Foster*): selector legal hasta 1 artefacto o criatura no ficha respetando Velo, Antimaleficio y Rebatir, con regreso girado bajo su propietario.
  - `mox41_c8_thrashing_brontodon` (*Thrashing Brontodon*): `{1}`, sacrificar pasa por `destroyPermanents` respetando *Indestructible*.
  - `mox41_c8_garruk_s_uprising` (*Garruk's Uprising*) y `mox41_c8_up_the_beanstalk` (*Up the Beanstalk*): migrados a `garrukUprising75` / `beanstalk75` respetando `blanked` y sumando `a.x` al valor de maná en pila.
  - `mox41_entish_restoration` (*Entish Restoration*): elección de tierra a sacrificar (`l75_entish_sac`) y búsqueda interactiva de hasta 2 o 3 básicas giradas (`l75_entish_search`).
  - `mox41_c8_poison_dart_frog` (*Poison Dart Frog*): retira `deathtouch` estático, añade `{2}: toque mortal hasta fin de turno` en `col.abilities` y corrige `manaSources` para garantizar `'SMNFV'`.
  - `mox41_c8_pathfinding_axejaw` (*Pathfinding Axejaw*): implementa *Explorar* completo (`l75ExploreSelf`).
  - `mox41_c8_armored_kincaller` (*Armored Kincaller*): gana 3 vidas con otro Dinosaurio en campo o revelando un Dinosaurio de la mano (`l75_kincaller_reveal`).
  - `mox41_c8_cavern_stomper` (*Cavern Stomper*): reemplaza `c35Scry` muerto por `{ k: 'mech', a: 'scry', n: 2 }` y añade `{3}{G}` contra bloqueadores de fuerza ≤ 2.
- **Comprobadas (7):** `b1_j25_646`, `mox41_c8_colossal_majesty`, `mox41_c8_ram_through`, `b1_iko_174`, `mox41_c8_snakeskin_veil`, `mox41_c8_bite_down`, `b1_lci_183`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 609 revisados (**394 corregidos**, **215 comprobados**), **441 pendientes** (`C1`–`C7`: 0 pendientes; `C8`: 27 pendientes).

## Verificación
- `node tests/test_revision_cartas_075.cjs`: 25/25 PASS (en `v0.2.74` base: 7 PASS / 18 FAIL).
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`).
