/* v0.2.90 — Auditoría individual de las 18 cartas restantes: C3 · Iron Man (13 + reverso) y C4 · Da Vinci (5). */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patchCard(id, patch) {
    if (!C[id]) return;
    const d = C[id];
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) delete d[k];
      else d[k] = v;
    }
  }

  // ── C3 · Iron Man (13 cartas nuevas c89_* + reverso) ──

  patchCard('c89_baleful_strix', {
    kw: ['deathtouch', 'flying'],
    etb: [{ k: 'draw', n: 1 }]
  });

  patchCard('c89_thran_dynamo', {
    mech: { deviceMana: { colors: 'C', n: 3 } }
  });

  patchCard('c89_meteor_golem', {
    tg: undefined,
    etb: [{ k: 'col', a: 'meteor' }]
  });

  patchCard('c89_noxious_gearhulk', {
    tg: undefined,
    kw: ['menace'],
    etb: [{ k: 'mech', a: 'l90NoxiousGearhulk' }]
  });

  patchCard('c89_chronomancer', {
    kw: ['flying'],
    col: {
      abilities: [
        {
          label: '{1}, {T}, Sacrificar otro artefacto: Roba una carta',
          cost: '1',
          tap: true,
          kind: 'l90_chronomancer_draw'
        }
      ]
    },
    mech: {
      abilities: [
        {
          zone: 'grave',
          label: 'Desenterrar {2}{B} (vuelve con prisa; exiliar al final o al salir)',
          cost: '2N',
          sorcery: true,
          ops: [{ k: 'mech', a: 'returnHasteExile' }]
        }
      ]
    }
  });

  patchCard('c89_marionette_apprentice', {
    etb: [{ k: 'mech', a: 'l90Fabricate', n: 1 }],
    mech: { c89Marionette: true }
  });

  patchCard('c89_golbez_crystal_collector', {
    mech: { l90Golbez: true }
  });

  patchCard('c89_umbral_collar_zealot', {
    col: {
      abilities: [
        {
          label: 'Sacrificar otra criatura o artefacto: Escrutar 1',
          cost: '',
          kind: 'l90_zealot_surveil'
        }
      ]
    }
  });

  patchCard('c89_obsessive_pursuit', {
    etb: [{ k: 'mech', a: 'l90ObsessiveTrigger' }],
    mech: { l90ObsessivePursuit: true }
  });

  patchCard('c89_phoenix_fleet_airship', {
    p: 4,
    t: 4,
    kw: ['flying'],
    mech: { crew24: 1, l90PhoenixAirship: true }
  });

  patchCard('c89_tony_stark', {
    kw: [],
    etb: undefined,
    col: {
      abilities: [
        {
          label: '{1}, {T}: Mira top 4 y pon hasta 1 artefacto en tu mano',
          cost: '1',
          tap: true,
          kind: 'l90_tony_look'
        },
        {
          label: '{4}{U}{R}: Transformar en The Invincible Iron Man (solo conjuro)',
          cost: '4MF',
          sorcery: true,
          kind: 'l90_tony_transform'
        }
      ]
    },
    mech: { l90TonyFront: true }
  });

  patchCard('c89_tony_stark__b', {
    cost: '',
    cardTypes: ['creature', 'artifact'],
    types: ['Human', 'Hero'],
    p: 5,
    t: 5,
    kw: ['flying', 'haste'],
    col: undefined,
    mech: { l90InvincibleIronMan: true }
  });

  patchCard('c89_scientist_supreme_of_a_i_m', {
    mech: { l90ScientistAim: true }
  });

  patchCard('c89_szarekh_the_silent_king', {
    kw: ['flying'],
    mech: { l90Szarekh: true }
  });

  // ── C4 · Da Vinci (5 cartas nuevas c89_*) ──

  patchCard('c89_brudiclad_telchor_engineer', {
    mech: { l90Brudiclad: true }
  });

  patchCard('c89_idol_of_oblivion', {
    mech: undefined,
    col: {
      abilities: [
        {
          label: '{T}: Roba una carta (solo si creaste una ficha este turno)',
          cost: '',
          tap: true,
          kind: 'l90_idol_draw'
        },
        {
          label: '{8}, {T}, Sacrificar este artefacto: Crea ficha Eldrazi 10/10',
          cost: '8',
          tap: true,
          sacSelf: true,
          kind: 'l90_idol_eldrazi'
        }
      ]
    }
  });

  patchCard('c89_kuldotha_rebirth', {
    fx: [{ k: 'token', id: 'ct_goblin', n: 3 }],
    mech: { add: [{ sac: 'artifact' }] }
  });

  patchCard('c89_gleeful_demolition', {
    tg: 'artifact',
    fx: [{ k: 'mech', a: 'l90GleefulDemolition' }]
  });

  patchCard('c89_molten_gatekeeper', {
    allyEtb: undefined,
    mech: {
      l90MoltenGatekeeper: true,
      abilities: [
        {
          zone: 'grave',
          label: 'Desenterrar {R} (vuelve con prisa; exiliar al final o al salir)',
          cost: 'F',
          sorcery: true,
          ops: [{ k: 'mech', a: 'returnHasteExile' }]
        }
      ]
    }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
