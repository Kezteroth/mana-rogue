# Mana Rogue v0.2.91 — Rework de reliquias, tienda niveles 1–6, eventos, guardado y rarezas C2/C3/C4

**Versión:** `0.2.91` (`android:versionCode="92"`, paquete `com.david.manarogue`)

## Resumen de cambios
- **Fase 1 — Rework completo de reliquias y sobres (`40` reliquias, `35` sobres):**
  - **14 reliquias rediseñadas conservando sus IDs:** `relic25_007` (*Abono pa mi huerto*), `relic25_009` (*Chispas*), `relic25_012` (*Vuelven los muertos*), `relic25_014` (*Mejor ni lo intentes*), `relic25_021` (*Fuerza incolora*), `relic25_022` (*Pequeños gigantes*), `relic25_023` (*Peso pesado*), `rel_scalper`, `rel_2x1`, `rel_consistencia`, `rel_boostermania`, `rel_apuesta_fuego`, `rel_corazon_herrero` y `rel_pura_cremita`.
  - **15 reliquias nuevas:** ciclo de pureza monocolor (`rel_pureza_blanca`, `rel_mente_azul`, `rel_pacto_negro`, `rel_furia_roja`, `rel_raiz_verde`), `rel_convergencia`, acumuladores/condiciones en duelo (`rel_bendicion_luz`, `rel_diezmo_sagrado`, `rel_beca_academica`, `rel_impuesto_funebre`, `rel_garras_goreclaw`, `rel_victoria_relampago`, `rel_intocable`) y economía (`rel_interes_compuesto`, `rel_chatarra_valiosa`).
  - **Motor (`assets/js/engine-reliquias-091.js`):** acumuladores en `g.s.runRecords` 100 % serializables con `Duel.restore`, tope de `200` de oro por reliquia/duelo, pago exclusivo en victoria (descarte al perder) y exclusión explícita de tierras en las restricciones de mazo.
  - **Sobres (`assets/content/sobres-rework-091.js`):** `pk_incoloro`, `pk_multicolor`, `pk_prem_rares`, `pk_prem_removal` y `pk_prem_equipos`.
- **Fase 2 — Economía de tienda Niveles `1–6`, rerolls escalables y modal HUD de 2 pestañas:**
  - Rerolls progresivos por visita (`30 → 60 → 100 → 150...`) reiniciados al precio base tras ganar un duelo.
  - Progresión `1–6` con descuentos acumulados, venta de reliquias (`45 %`), venta de cartas sobrantes (`Chatarra valiosa`), *Transmutador* (Nv. 3), *Sobres Premium* (Nv. 4), *Mercado de tierras especiales* (Nv. 5) y *Clonador/Forja* (Nv. 6).
  - Botón permanente en el HUD (`runBar`) con modal de 2 pestañas (`Tienda actual` vs `Ver bonos de la próxima tienda` con silueta negra `filter: brightness(0)`).
- **Fase 3 y 4 — Eventos dinámicos y gestión de guardados:**
  - 4 eventos nuevos: *Reliquia en el suelo* (`relic_ground`), *Guardián de reliquia* (`relic_guardian`), *Desafío de única oportunidad* (`one_shot_challenge`, sin pérdida de aliento al perder) y *Estación de Pulverización* (`pulverizer_station`, 8–10 sobrantes).
  - Botón explícito `🗑️ Borrar` con modal de confirmación en ranuras de expedición y duelo libre guardado.
- **Fase 5 — Assets visuales (`27` archivos verificados en disco):**
  - **11 iconos PNG 512×512 generados con `image-generator`** (`rel_pureza_blanca.png`, `rel_mente_azul.png`, `rel_pacto_negro.png`, `rel_furia_roja.png`, `rel_raiz_verde.png`, `rel_bendicion_luz.png`, `rel_diezmo_sagrado.png`, `rel_beca_academica.png`, `rel_impuesto_funebre.png`, `rel_victoria_relampago.png`, `rel_chatarra_valiosa.png`).
  - **9 iconos/ilustraciones `.webp` integrados desde el banco pictórico interno de Mana Rogue** (`rel_convergencia.webp`, `rel_garras_goreclaw.webp`, `rel_intocable.webp`, `rel_interes_compuesto.webp`, `shop_panel.webp`, `event_relic_ground.webp`, `event_relic_guardian.webp`, `event_one_shot.webp`, `event_pulverizer.webp`).
  - **7 assets `.webp` reutilizados:** `reroll.webp` y `shop_level_1.webp`..`shop_level_6.webp`.
- **Rarezas personalizadas previas (`assets/content/rarezas-personalizadas.js`):** ajustes de rarezas para sobres `C2`, `C3` y `C4`.
- **Pruebas:** nuevas suites `tests/test_rework_091.cjs` (`7/7`) y `tests/test_rework_091_dom.cjs` (`5/5`) registradas en `tools/validar.cjs`, y actualización de las suites heredadas afectadas (`test_tienda_niveles_070.cjs`, `test_legado_020_tienda.cjs`, `test_legado_020_tienda_dom.cjs`, `test_legado_021_reliquias_dom.cjs`).
