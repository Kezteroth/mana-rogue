# Cambios 0.2.22

## Mazos

Archivo recibido: Mazos-14-personajes-42-listas(1).txt.
Nueve listas actualizadas: Doom 2/3; Arahbo 1/2/3; Smaug 1/2/3; Beorn 1.
Las otras 33 listas y sus IDs no cambian. Se conservan las cantidades y las excepciones de rareza escogidas por David. Los jefes utilizan las listas correspondientes de nivel 3. Las vidas, progresión y tres personajes seleccionables no cambian.

## Cartas nuevas

- Dragonskull Summit (MSC) 238 — upd022_msc_238
- Sulfur Falls (MSC) 269 — upd022_msc_269
- Descendants' Fury (ECC) 93 — upd022_ecc_93
- Dragon Egg (EMA) 126 — upd022_ema_126
- Dragon's Fire (AFR) 139 — upd022_afr_139
- Red Dragon (AFR) 160 — upd022_afr_160
- Smaug, the Great Calamity // Spew Flame (HOB) 109 — upd022_hob_109
- Stormshriek Feral // Flush Out (TDM) 124 — upd022_tdm_124
- Desolation of Smaug (HOB) 93 — upd022_hob_93
- Wrathful Red Dragon (CLB) 207 — upd022_clb_207
- Fury of the Horde (MAR) 71 — upd022_mar_71
- Gadrak, the Crown-Scourge (TDC) 214 — upd022_tdc_214
- Nova Hellkite (EOE) 148 — upd022_eoe_148
- Sneak Attack (DMR) 139 — upd022_dmr_139
- Subterranean Tremors (SOA) 48 — upd022_soa_48

Dos fichas oficiales: Dragón rojo 2/2 volador con aliento y Lagarto rojo 8/8. Dos caras auxiliares: Spew Flame y Flush Out; no son cartas adicionales en los mazos.

## Implementación

- `assets/content/mazos-022.js`: altas, datos, impresión, rareza e imágenes locales.
- `assets/js/engine-cartas-022.js`: extensiones de reglas y decisiones serializables.
- `assets/content/personajes.js`: las nueve listas sustituidas; los jefes se derivan de ellas.
- `assets/data/deck-update-022.json`: relación de las 42 listas, las nueve revisadas y la impresión solicitada de cada entrada.
- `assets/data/enemy-decks.json`: plan actualizado, cantidades y rarezas internas reales.
- `tests/test_decks_022.cjs`: listas exactas, efectos, costes, guardado y pasos finales.

El catálogo crece de 742 a 761 definiciones contando fichas y caras. No se amplían ni se reestructuran B1/B2/B3/C1. Se reutilizan las imágenes/reglas de cartas existentes; no se han cambiado todas sus impresiones por las anotaciones del archivo.

## Compatibilidad

Versión APK 0.2.22 (código 24). Esquema de contenido/guardado 0.2.17 conservado. Los duelos ya iniciados conservan su mazo guardado; las listas nuevas se usan al comenzar nuevos encuentros. Se mantiene el certificado de desarrollo para actualizar la instalación anterior.

Ver `VALIDACION-v0.2.22.txt` y los registros de pruebas para resultados y límites de verificación.
