# Mana Rogue v0.2.89 — Redistribución C2 (Storm), C3 (Iron Man), C4 (Da Vinci) y retirada de Ultron

**Versión:** `0.2.89` (`android:versionCode="90"`, paquete `com.david.manarogue`)

## Resumen de cambios
- **Sobre C2 → Storm (Tormenta, X-Men):**
  - Nueva portada `assets/art/packs/c2.webp` y retrato `assets/art/portraits/storm.webp`.
  - 50 cartas exactas desde Moxfield (`0Storm`, `edIW8HF7r0ONDoGKMoiKIg`): 10 reutilizadas del catálogo + **40 cartas nuevas** con arte oficial de Scryfall en `assets/art/cards/c2-storm-089/`.
  - **Storm** registrada **solo como personaje jugable** (`MR.CHARACTERS.storm`, `MR.STARTERS.storm`, `noRival: true`, tierras temáticas `msh`). No se incluye en `MR.FOES` ni en `MR.ACTS`.
- **Sobre C3 → Iron Man:**
  - Conserva la imagen base del sobre `assets/art/packs/c3.webp`.
  - 50 cartas exactas desde Moxfield (`00iron`, `FaF8KPboukeI0i8a7E3MoA`): 37 reutilizadas + **13 cartas nuevas** (incluyendo ambas caras de *Tony Stark // The Invincible Iron Man*).
  - Personaje `ironman` reasignado a `pack: 'c3'`, `startPacks: ['c3', 'c3']`, identidad `MNF`.
- **Sobre C4 → Da Vinci:**
  - Conserva `assets/art/packs/c4.webp`.
  - 50 cartas exactas desde Moxfield (`00Da Vinci`, `YiWiAf1qZXu-gPBBKQFUlA`): 45 reutilizadas + **5 cartas nuevas** (*Brudiclad*, *Idol of Oblivion*, *Kuldotha Rebirth*, *Gleeful Demolition*, *Molten Gatekeeper*).
- **Retirada de Ultron:**
  - Eliminado de `MR.CHARACTERS`, `MR.STARTERS`, `MR.FOES`, `MR.ACTS` y `MR.BOSSES`. Su carta histórica (`c24_074`) se conserva en `MR.CARDS` para no romper partidas guardadas ni pruebas de legado.

## Cómo aplicarlo y subirlo a GitHub (3 pasos)
1. Descomprime `ManaRogue-v0.2.89-Storm-C2-C3-C4.zip` directamente dentro de la carpeta raíz de tu repositorio `mana-rogue` (sobrescribiendo `assets/art/packs/c2.webp` cuando pregunte).
2. Abre una terminal en la raíz del repositorio y ejecuta el instalador (parchea `index.html`, `validar.cjs`, versiones y CSV sin tocar tus lotes `080`–`088`, y corre la validación completa):
   ```bash
   node aplicar_cambio_c2_c3_c4_089.cjs
   ```
3. Sube los cambios a GitHub:
   ```bash
   git status
   git add assets/ android/AndroidManifest.xml package.json tools/validar.cjs tests/test_c2_c3_c4_storm_089.cjs docs/revision-cartas-MR.csv CAMBIOS-v0.2.89.md
   git commit -m "v0.2.89: Storm en C2, Iron Man en C3, Da Vinci en C4 y retirada de Ultron"
   git push origin main
   ```
