/* v0.2.89 — Auditoría individual de las 50 cartas de C2 · Storm (40 cartas nuevas c89_* ajustadas a Scryfall Oracle y CR). */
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

  // 1. Instantáneos y Conjuros con coste X / Estímulo / Retrospectiva / reglas exactas
  patchCard('c89_traumatic_critique', {
    cost: 'MF',
    tg: 'any',
    col: undefined,
    mech: { x: { counters: false } },
    fx: [{ k: 'mech', a: 'l89TraumaticCritique' }]
  });

  patchCard('c89_storm_king_s_thunder', {
    cost: 'FFF',
    tg: undefined,
    col: undefined,
    mech: { x: { counters: false } },
    fx: [{ k: 'mech', a: 'l89CopyNextSpell', n: 'X' }]
  });

  patchCard('c89_crackle_with_power', {
    cost: 'FF',
    tg: undefined,
    col: undefined,
    mech: { x: { counters: false, times: 3 } },
    fx: [{ k: 'mech', a: 'l89CrackleWithPower' }]
  });

  patchCard('c89_rite_of_replication', {
    tg: 'c',
    col: undefined,
    mech: {
      kicker: {
        cost: '5',
        label: 'Estímulo {5}',
        text: 'Crea cinco fichas que son copias de la criatura objetivo en lugar de una.'
      }
    },
    fx: [{ k: 'mech', a: 'l89RiteOfReplication' }]
  });

  patchCard('c89_cackling_counterpart', {
    tg: 'own',
    col: { flashback: { g: 5, c: ['M', 'M'] } },
    mech: undefined,
    fx: [{ k: 'mech', a: 'l89CacklingCounterpart' }]
  });

  patchCard('c89_isengard_unleashed', {
    tg: undefined,
    col: { flashback: { g: 4, c: ['F', 'F', 'F'] } },
    mech: undefined,
    fx: [{ k: 'mech', a: 'l89IsengardUnleashed' }]
  });

  patchCard('c89_repeated_reverberation', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89CopyNextSpell', n: 2 }]
  });

  patchCard('c89_reverberate', {
    tg: undefined,
    mech: { l89ReverberateSpell: true },
    fx: [{ k: 'mech', a: 'l89Reverberate' }]
  });

  patchCard('c89_rapturous_moment', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89RapturousMoment' }]
  });

  patchCard('c89_through_the_forest_gate', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89ThroughTheForestGate' }]
  });

  patchCard('c89_brass_s_bounty', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89BrassBounty' }]
  });

  patchCard('c89_face_yourself', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89FaceYourself' }]
  });

  patchCard('c89_genesis_ultimatum', {
    tg: undefined,
    mech: { l89ExileOnResolve: true },
    fx: [{ k: 'mech', a: 'l89GenesisUltimatum' }]
  });

  patchCard('c89_full_throttle', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89FullThrottle' }]
  });

  patchCard('c89_surge_to_victory', {
    tg: 'grave_spell',
    fx: [{ k: 'mech', a: 'l89SurgeToVictory' }]
  });

  patchCard('c89_wakanda_forever', {
    tg: undefined,
    fx: [{ k: 'mech', a: 'l89WakandaForever' }]
  });

  patchCard('c89_fury_of_the_horde', {
    tg: undefined,
    mech: { l89FuryAltCost: true },
    fx: [{ k: 'mech', a: 'l89FuryOfTheHorde' }]
  });

  patchCard('c89_furygale_flocking', {
    tg: undefined,
    mech: { l89GraveInstSorcDiscount: true },
    fx: [{ k: 'mech', a: 'l89FurygaleFlocking' }]
  });

  // 2. Criaturas, Artefactos y Encantamientos de C2 · Storm
  patchCard('c89_pink_horror', {
    kw: [],
    mech: { l89PinkHorror: true }
  });

  patchCard('c89_renegade_bull', {
    kw: ['trample'],
    mech: { l89RenegadeBull: true }
  });

  patchCard('c89_delina_wild_mage', {
    kw: [],
    mech: { l89Delina: true }
  });

  patchCard('c89_gogo_mysterious_mime', {
    kw: [],
    mech: { l89Gogo: true }
  });

  patchCard('c89_resonating_lute', {
    col: {
      abilities: [
        {
          label: '{T}: Roba una carta (solo con 7+ cartas en la mano)',
          cost: '',
          tap: true,
          kind: 'l89_lute_draw'
        }
      ]
    },
    mech: { l89ResonatingLute: true }
  });

  patchCard('c89_vision_spectral_synthezoid', {
    kw: ['flying'],
    col: {
      abilities: [
        {
          label: 'Lanzar gratis un hechizo no-criatura o Robot de tu mano (1/turno)',
          cost: '',
          kind: 'l89_vision_free'
        }
      ]
    },
    mech: { l89VisionFree: true }
  });

  patchCard('c89_zaffai_and_the_tempests', {
    kw: [],
    col: {
      abilities: [
        {
          label: 'Lanzar gratis un instantáneo o conjuro de tu mano (1/turno)',
          cost: '',
          kind: 'l89_zaffai_free'
        }
      ]
    },
    mech: { l89ZaffaiFree: true }
  });

  patchCard('c89_cosmic_crucible', {
    mech: { l89CosmicCrucible: true }
  });

  patchCard('c89_thousand_year_storm', {
    mech: { l89ThousandYearStorm: true }
  });

  patchCard('c89_double_vision', {
    mech: { l89DoubleVision: true }
  });

  patchCard('c89_torrential_gearhulk', {
    kw: ['flash'],
    mech: { l89TorrentialGearhulk: true }
  });

  patchCard('c89_trumpeting_carnosaur', {
    kw: ['trample'],
    mech: {
      l89Carnosaur: true,
      hand: {
        cost: '2F',
        label: 'Descartar ({2}{R}): 3 daños a criatura objetivo',
        tg: 'c',
        ops: [{ k: 'dmg', w: 't', n: 3 }]
      }
    }
  });

  patchCard('c89_goldlust_triad', {
    kw: ['flying'],
    mech: { l89GoldlustTriad: true, myriad: true }
  });

  patchCard('c89_craterclaw_colossus', {
    kw: ['haste'],
    mech: { l89CraterclawColossus: true }
  });

  patchCard('c89_prismari_the_inspiration', {
    kw: ['flying'],
    col: { ward: { life: 5 } },
    mech: { l89Prismari: true, wardLife: 5 }
  });

  patchCard('c89_quandrix_the_proof', {
    kw: ['flying', 'trample'],
    mech: { l89Quandrix: true }
  });

  patchCard('c89_goldspan_dragon', {
    kw: ['flying', 'haste'],
    atk: undefined,
    mech: { l89Goldspan: true }
  });

  patchCard('c89_galazeth_prismari', {
    kw: ['flying'],
    etb: undefined,
    mech: { l89Galazeth: true }
  });

  patchCard('c89_rootha_mastering_the_moment', {
    mech: { l89Rootha: true }
  });

  patchCard('c89_storm_force_of_nature', {
    kw: ['flying', 'vigilance'],
    mech: { l89StormForce: true }
  });

  patchCard('c89_the_dawning_archaic', {
    kw: ['reach'],
    mech: { l89GraveInstSorcDiscount: true, l89DawningArchaic: true }
  });

  patchCard('c89_aurora_awakener', {
    kw: ['trample'],
    mech: { l89AuroraAwakener: true }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
