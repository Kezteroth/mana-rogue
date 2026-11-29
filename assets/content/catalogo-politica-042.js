/* v0.2.42 — Política única de catálogo, identidad de reglas, alias retrocompatibles y sobres genéricos.
 * Cargar en assets/index.html inmediatamente después de content/sobres-20.js (y antes de js/engine.js).
 *
 * Responsabilidades:
 *   1. Marcar explícitamente las cartas exclusivas de mazos rivales Rush (`mox41r_*`) como `exclusive: true`
 *      y `rushExclusive: true` para impedir fugas hacia sobres genéricos (`pk_aleatorio`, `pk_staples`, `pk_mono_*`).
 *   2. Formalizar la excepción oficial de las 50 tierras duales (`dualPack20` → `pk_tierras`) y proteger
 *      las entradas auxiliares (fichas, caras traseras, aventuras, hechizos preparados, básicas y copias de reliquia).
 *   3. Exponer una fuente única post-carga (`MR.catalogCollectible(opts)`) y reconstruir los pools de
 *      `pk_staples` y `pk_aleatorio` desde dicha fuente sin depender del orden frágil de scripts.
 *   4. Proveer la capa de identidad de reglas + mapa de alias (`MR.CARD_ALIASES`, `MR.PRINTINGS`,
 *      `MR.resolveCardId`, `MR.migrateRunAliases`, `MR.migrateDuelAliases`) para consolidar duplicados
 *      sin romper mazos, colecciones ni partidas guardadas.
 */
(function (MR) {
  'use strict';

  const C = MR.CARDS || {};
  const PACKS = MR.PACKS || {};

  /* 1. Política oficial del catálogo post-041 */
  const RUSH_EXCLUSIVE_IDS = [
    'mox41r_abrade',
    'mox41r_gundabad_opportunist',
    'mox41r_raise_the_palisade',
    'mox41r_thran_dynamo'
  ];

  MR.CATALOG_POLICY = {
    version: '0.2.42',
    allowDualsInTierrasPack: true,
    allowDualsInGenericRandom: false,
    allowRushInGenericPacks: false,
    rushExclusiveIds: RUSH_EXCLUSIVE_IDS.slice()
  };

  for (const id of RUSH_EXCLUSIVE_IDS) {
    if (C[id]) {
      C[id].exclusive = true;
      C[id].rushExclusive = true;
    }
  }

  /* 2. Registro extensible de alias (identidad vieja → identidad canónica de reglas)
   *    y tabla de impresiones por sobre (arte, rareza, set/número).
   *    Se puebla incrementalmente al consolidar los 27 grupos duplicados (34 IDs) sin borrar alias
   *    hasta completar migración y pruebas de partidas guardadas. */
  MR.CARD_ALIASES = Object.assign(MR.CARD_ALIASES || {}, {
    // Ejemplo verificado en auditoría: Thran Dynamo (Rush) comparte identidad Oracle con Vibranium Dynamo (c24_050)
    // Se mantiene activo como exclusive hasta confirmar si Rush usará impresión de c24_050.
    // Añadir aquí cada par 'id_duplicado': 'id_canonico' al ejecutar el lote de consolidación de los 27 grupos.
  });

  MR.PRINTINGS = MR.PRINTINGS || {};

  MR.registerCardAlias = function registerCardAlias(oldId, canonicalId, printingMeta) {
    if (!oldId || !canonicalId || oldId === canonicalId) return false;
    MR.CARD_ALIASES[oldId] = canonicalId;
    if (printingMeta) {
      MR.PRINTINGS[canonicalId] = MR.PRINTINGS[canonicalId] || {};
      MR.PRINTINGS[canonicalId][oldId] = Object.assign({ fromAlias: oldId }, printingMeta);
    }
    return true;
  };

  MR.resolveCardId = function resolveCardId(id) {
    if (!id || typeof id !== 'string') return id;
    let cur = id;
    const seen = new Set();
    while (MR.CARD_ALIASES[cur] && !seen.has(cur)) {
      seen.add(cur);
      cur = MR.CARD_ALIASES[cur];
    }
    return cur;
  };

  /* 3. Migración segura de partidas guardadas y estado de duelo (100% JSON-serializable) */
  MR.migrateRunAliases = function migrateRunAliases(run) {
    if (!run || typeof run !== 'object') return run;
    const resolve = id => MR.resolveCardId(id);

    if (Array.isArray(run.col)) {
      for (const entry of run.col) {
        if (entry && entry.id) entry.id = resolve(entry.id);
      }
    }
    if (Array.isArray(run.reveal)) {
      for (const r of run.reveal) {
        if (r && Array.isArray(r.cards)) r.cards = r.cards.map(resolve);
      }
    }
    if (run.offer && Array.isArray(run.offer.cards)) {
      run.offer.cards = run.offer.cards.map(resolve);
    }
    if (run.shop && Array.isArray(run.shop.cards)) {
      for (const it of run.shop.cards) {
        if (it && it.id) it.id = resolve(it.id);
      }
    }
    return run;
  };

  MR.migrateDuelAliases = function migrateDuelAliases(s) {
    if (!s || typeof s !== 'object') return s;
    const resolve = id => MR.resolveCardId(id);
    if (Array.isArray(s.players)) {
      for (const p of s.players) {
        for (const zone of ['lib', 'hand', 'grave', 'field', 'exile']) {
          if (!Array.isArray(p[zone])) continue;
          for (const card of p[zone]) {
            if (card && card.id) card.id = resolve(card.id);
            if (card && card.originalCardId) card.originalCardId = resolve(card.originalCardId);
          }
        }
      }
    }
    if (Array.isArray(s.stack)) {
      for (const item of s.stack) {
        if (item && item.card && item.card.id) item.card.id = resolve(item.card.id);
      }
    }
    return s;
  };

  /* 4. Clasificador único de catálogo autorizado (post-carga) */
  MR.isAuxiliaryCard = function isAuxiliaryCard(d) {
    if (!d) return true;
    return !!(
      d.token ||
      d.basic ||
      d.backOf ||
      d.adventureOf ||
      d.b2Face ||
      d.relicCard ||
      /^land_/.test(d.id) ||
      /^basic_/.test(d.id)
    );
  };

  MR.catalogCollectible = function catalogCollectible(opts) {
    const o = opts || {};
    const includeDuals = o.includeDuals !== undefined
      ? !!o.includeDuals
      : !!MR.CATALOG_POLICY.allowDualsInGenericRandom;
    const includeRush = o.includeRush !== undefined
      ? !!o.includeRush
      : !!MR.CATALOG_POLICY.allowRushInGenericPacks;

    const seenOracle = new Set();
    const out = [];

    for (const d of Object.values(C)) {
      if (!d || !d.id) continue;
      if (MR.isAuxiliaryCard(d)) continue;
      if (MR.collectible && !MR.collectible(d)) continue;
      if (!includeRush && (d.exclusive || d.rushExclusive)) continue;
      if (!includeDuals && d.dualPack20) continue;

      if (o.dedupeByName) {
        const key = (d.name || d.id).split(/\s*\/\/\s*/)[0].trim().toLowerCase();
        if (seenOracle.has(key)) continue;
        seenOracle.add(key);
      }
      out.push(d);
    }
    return out;
  };

  /* 5. Reconstruir pools de sobres genéricos desde la fuente única autorizada */
  MR.rebuildGenericPacks = function rebuildGenericPacks() {
    const general = MR.catalogCollectible({ dedupeByName: true, includeDuals: false, includeRush: false });

    if (PACKS.pk_aleatorio) {
      PACKS.pk_aleatorio.common = general.filter(d => (d.r || 1) <= 2).map(d => d.id);
      PACKS.pk_aleatorio.rare = general.filter(d => (d.r || 1) >= 3).map(d => d.id);
    }

    if (PACKS.pk_staples && MR.stapleTags) {
      const staples = general.filter(d => MR.stapleTags(d).length > 0);
      PACKS.pk_staples.common = staples.filter(d => (d.r || 1) <= 2).map(d => d.id);
      PACKS.pk_staples.rare = staples.filter(d => (d.r || 1) >= 3).map(d => d.id);
    }

    // Asegurar que pk_mono_* nunca incluya cartas exclusivas/Rush ni duales
    for (const pk of Object.values(PACKS)) {
      if (!pk || !pk.mono) continue;
      const ok = id => {
        const d = C[id];
        return !!(d && !MR.isAuxiliaryCard(d) && !d.exclusive && !d.rushExclusive && !d.dualPack20);
      };
      if (Array.isArray(pk.common)) pk.common = pk.common.filter(ok);
      if (Array.isArray(pk.rare)) pk.rare = pk.rare.filter(ok);
      if (Array.isArray(pk.b1Printings)) pk.b1Printings = pk.b1Printings.filter(ok);
    }
  };

  MR.rebuildGenericPacks();
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
