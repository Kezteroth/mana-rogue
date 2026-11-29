/* v0.2.42 Fase 2 — Consolidación de identidades de reglas, impresiones y alias retrocompatibles.
 * Cargar en assets/index.html inmediatamente después de content/catalogo-politica-042.js.
 *
 * Qué hace de forma segura y sin romper mazos ni partidas guardadas:
 *   1. Registra los grupos duplicados verificados en sobres C en MR.CARD_ALIASES y MR.PRINTINGS.
 *   2. Sincroniza los campos de reglas de cada alias desde su identidad canónica (1 sola fuente de
 *      verdad de reglas por carta), conservando el arte, edición y número de cada impresión.
 *   3. Marca los alias como `aliasOf: canonicalId` para que MR.catalogCollectible() y los sobres
 *      genéricos (pk_aleatorio, pk_staples, pk_mono_*) solo ofrezcan la identidad canónica.
 */
(function (MR) {
  'use strict';

  const C = MR.CARDS || {};

  // Tabla verificada de unificación: [canonicalId, [aliasId1, aliasId2, ...]]
  const VERIFIED_GROUPS = [
    ['c7_004', ['mox41b_c18_austere_command']],
    ['mox41_c8_beast_within', ['mox41_c15_beast_within', 'mox41b_c17_beast_within']],
    ['mox41_c8_bite_down', ['mox41_c15_bite_down', 'mox41b_c17_bite_down']],
    ['mox41_c1_blasphemous_act', ['mox41_c11_blasphemous_act']],
    ['mox41_c11_chaos_warp', ['mox41b_c20_chaos_warp', 'c35_chaos_warp']],
    ['c7_012', ['c35_chromatic_lantern']],
    ['mox41_c10_counterspell', ['mox41_c14_counterspell', 'mox41b_c18_counterspell']],
    ['mox41_c10_deadly_dispute', ['mox41_c13_deadly_dispute']],
    ['mox41_c8_delighted_halfling', ['mox41_c15_delighted_halfling', 'mox41b_c17_delighted_halfling']],
    ['mox41_c8_garruk_s_uprising', ['mox41_c15_garruk_s_uprising', 'mox41b_c21_garruk_s_uprising']],
    ['mox41b_c19_goblin_bombardment', ['mox41b_c20_goblin_bombardment', 'c35_goblin_bombardment']],
    ['c7_005', ['c35_heralds_horn_e']],
    ['mox41_c8_heroic_intervention', ['mox41b_c17_heroic_intervention']],
    ['c5_015', ['mox41_c8_hulking_raptor']],
    ['mox41_infernal_grasp', ['mox41b_c20_infernal_grasp']],
    ['mox41_c11_lightning_bolt', ['mox41_c12_lightning_bolt', 'mox41_c14_lightning_bolt']],
    ['mox41_c9_path_to_exile', ['mox41b_c18_path_to_exile']],
    ['mox41_c8_ram_through', ['mox41_c15_ram_through']],
    ['mox41_c8_return_of_the_wildspeaker', ['mox41_c15_return_of_the_wildspeaker']],
    ['c6_042', ['mox41_c9_swords_to_plowshares', 'mox41b_c18_swords_to_plowshares']]
  ];

  // Campos que pertenecen a la identidad de reglas (se unifican desde la carta canónica)
  const RULE_FIELDS = [
    'cost', 'el', 'type', 'cardTypes', 'sub', 'types', 'p', 't',
    'kw', 'tg', 'fx', 'etb', 'col', 'mech', 'b1', 'b2', 'c35', 'tx', 'oracle', 'legendary'
  ];

  const deepClone = v => (v == null || typeof v !== 'object') ? v : JSON.parse(JSON.stringify(v));

  let aliasesApplied = 0;
  for (const [canonId, aliases] of VERIFIED_GROUPS) {
    const canon = C[canonId];
    if (!canon) continue;

    canon.rulesKey = canonId;

    for (const aliasId of aliases) {
      const dup = C[aliasId];
      if (!dup) continue;

      if (MR.registerCardAlias) {
        MR.registerCardAlias(aliasId, canonId, {
          name: dup.name,
          faceImage: dup.faceImage || dup.img || dup.art || null,
          printing: dup.printing || null,
          scryfallId: dup.scryfallId || null
        });
      } else {
        MR.CARD_ALIASES = MR.CARD_ALIASES || {};
        MR.CARD_ALIASES[aliasId] = canonId;
      }

      // Sincronizar reglas desde la identidad canónica preservando arte/impresión propia
      for (const k of RULE_FIELDS) {
        if (canon[k] !== undefined) {
          dup[k] = deepClone(canon[k]);
        } else if (dup[k] !== undefined) {
          delete dup[k];
        }
      }
      dup.rulesKey = canonId;
      dup.aliasOf = canonId;
      aliasesApplied++;
    }
  }

  // Evitar que los alias entren en sobres genéricos (manteniendo intactos los sobres C propios)
  if (MR.catalogCollectible && !MR._fase2CatalogWrapped) {
    const origCollectible = MR.catalogCollectible;
    MR.catalogCollectible = function (opts) {
      return origCollectible(opts).filter(d => !d.aliasOf);
    };
    MR._fase2CatalogWrapped = true;
  }

  if (MR.rebuildGenericPacks) MR.rebuildGenericPacks();
  MR.FASE2_ALIASES_COUNT = aliasesApplied;
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
