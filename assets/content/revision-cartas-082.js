/* Parches de auditoría individual para el Lote v0.2.82 (cierre C13 Timothar: 14 cartas + C14 Vivi Ornitier: 11 cartas).
 * Preserva IDs, artes e impresiones originales; actualiza únicamente definiciones divergentes. */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  function patchCard(id, patch) {
    const c = C[id];
    if (!c) return;
    for (const [k, v] of Object.entries(patch)) {
      if (k === 'mech' && v && typeof v === 'object' && !Array.isArray(v)) {
        c.mech = Object.assign({}, c.mech || {}, v);
      } else {
        c[k] = v;
      }
    }
  }

  // 1. Nullpriest of Oblivion: Estímulo {3}{B} y al entrar estimulado devuelve carta de criatura objetivo del cementerio
  patchCard('mox41_c13_nullpriest_of_oblivion', {
    mech: {
      kicker: {
        cost: '3N',
        label: 'Estímulo {3}{N}',
        text: 'Al entrar estimulado, devuelve la carta de criatura objetivo de tu cementerio al campo.'
      }
    },
    etb: [{ k: 'mech', a: 'l82NullpriestEtb' }],
    tx: 'Amenaza, vínculo vital. Estímulo {3}{N}. Cuando entre al campo de batalla, si fue estimulado, devuelve la carta de criatura objetivo de tu cementerio al campo de batalla.',
    text: 'Amenaza, vínculo vital. Estímulo {3}{N}. Cuando entre al campo de batalla, si fue estimulado, devuelve la carta de criatura objetivo de tu cementerio al campo de batalla.'
  });

  // 2. Haunting Voyage: elegir tipo, devolver hasta 2 criaturas del cementerio (todas si fue profetizado), Profetizar {5}{B}{B}
  patchCard('mox41_haunting_voyage', {
    foretell52: '5NN',
    fx: [{ k: 'mech', a: 'l82HauntingVoyage' }]
  });

  // 5. Olivia's Wrath: cada criatura no Vampiro recibe -X/-X (X = Vampiros que controlas)
  patchCard('mox41_c13_olivia_s_wrath', {
    fx: [{ k: 'mech', a: 'l82OliviasWrath' }],
    tx: 'Cada criatura que no sea Vampiro obtiene -X/-X hasta el final del turno, donde X es la cantidad de Vampiros que controlas.',
    text: 'Cada criatura que no sea Vampiro obtiene -X/-X hasta el final del turno, donde X es la cantidad de Vampiros que controlas.'
  });

  // 6. Queen's Bay Paladin: regresar Vampiro opcional con contador de finalidad (también con 1 candidato)
  patchCard('mox41_queen_s_bay_paladin', {
    etb: [{ k: 'mech', a: 'l82QueensBay' }],
    atk: [{ k: 'mech', a: 'l82QueensBay' }]
  });

  // 7. Dusk Legion Sergeant: {1}{B}, sacrificar -> persistir hasta fin de turno a Vampiros no ficha (vía sacrifice)
  patchCard('mox41_dusk_legion_sergeant', {
    mech: {
      act: [
        {
          cost: '1N',
          sacSelf: true,
          l82DuskAct: true,
          label: '{1}{N}, sacrificar: persistir a tus Vampiros',
          ops: [{ k: 'mech', a: 'l82DuskSergeantPersist' }]
        }
      ]
    }
  });

  // 8. Vadmir, New Blood: migrado a l82Vadmir (respeta blanked en contador y en amenaza/vínculo vital)
  patchCard('mox41_vadmir_new_blood', {
    mech: { l82Vadmir: true }
  });
  if (C.mox41_vadmir_new_blood && C.mox41_vadmir_new_blood.mech) {
    delete C.mox41_vadmir_new_blood.mech.vadmir35;
  }

  // 9. Bloodthirsty Conqueror: migrado a l82Conqueror (respeta blanked y cubre combate, daño y pérdida directa)
  patchCard('mox41_c13_bloodthirsty_conqueror', {
    mech: { l82Conqueror: true }
  });
  if (C.mox41_c13_bloodthirsty_conqueror && C.mox41_c13_bloodthirsty_conqueror.mech) {
    delete C.mox41_c13_bloodthirsty_conqueror.mech.conqueror35;
  }

  // 10. Stensian Sanguinist: elección de objetivo al atacar (+deathtouch, crimen/ward) y prepara si ese atacante hace daño de combate
  patchCard('mox41_stensian_sanguinist', {
    mech: { l82Stensian: true }
  });
  if (C.mox41_stensian_sanguinist && C.mox41_stensian_sanguinist.mech) {
    delete C.mox41_stensian_sanguinist.mech.stensian35;
  }

  // 11. Scheming Silvertongue // Sign in Blood: prepara al pasar a main2 tras ganar 2+ vidas (blanked-safe) y Sign in Blood elige jugador objetivo
  patchCard('mox41_scheming_silvertongue', {
    mech: { l82Silvertongue: true }
  });
  if (C.mox41_scheming_silvertongue && C.mox41_scheming_silvertongue.mech) {
    delete C.mox41_scheming_silvertongue.mech.silvertongue35;
  }
  patchCard('mox41_prep_sign_in_blood', {
    fx: [{ k: 'mech', a: 'l82TargetPlayerDrawLose', n: 2, title: 'Sign in Blood' }],
    tx: 'El jugador objetivo roba 2 cartas y pierde 2 vidas.',
    text: 'El jugador objetivo roba 2 cartas y pierde 2 vidas.'
  });

  // 12. Emeritus of Woe: prepara en tu paso final si murieron 2+ criaturas (blanked-safe)
  patchCard('mox41_emeritus_of_woe', {
    mech: { l82Emeritus: true }
  });
  if (C.mox41_emeritus_of_woe && C.mox41_emeritus_of_woe.mech) {
    delete C.mox41_emeritus_of_woe.mech.emeritus35;
  }

  // 13. Bloodline Recollector // Ancestral Craving: prepara en cada paso final si murieron 3+ (blanked-safe) y Ancestral Craving elige jugador objetivo
  patchCard('mox41_bloodline_recollector', {
    mech: { l82Recollector: true }
  });
  if (C.mox41_bloodline_recollector && C.mox41_bloodline_recollector.mech) {
    delete C.mox41_bloodline_recollector.mech.recollector35;
  }
  patchCard('mox41_prep_ancestral_craving', {
    fx: [{ k: 'mech', a: 'l82TargetPlayerDrawLose', n: 3, title: 'Ancestral Craving' }],
    tx: 'El jugador objetivo roba 3 cartas y pierde 3 vidas.',
    text: 'El jugador objetivo roba 3 cartas y pierde 3 vidas.'
  });

  // 14. Salt Vampire: coste {1}{B}, subtipo Vampiro Cambiaformas, ETB mira mano rival y exilia opcionalmente una no-tierra -> roba 1
  patchCard('mox41_c13_salt_vampire', {
    cost: '1N',
    sub: 'Vampiro Cambiaformas',
    types: ['Vampiro', 'Cambiaformas'],
    etb: [{ k: 'mech', a: 'l82SaltVampireEtb' }],
    tx: 'Vínculo vital. Cuando entre al campo de batalla, mira la mano del oponente objetivo. Puedes elegir una carta que no sea tierra de ella; si lo haces, ese jugador la exilia y luego roba una carta.',
    text: 'Vínculo vital. Cuando entre al campo de batalla, mira la mano del oponente objetivo. Puedes elegir una carta que no sea tierra de ella; si lo haces, ese jugador la exilia y luego roba una carta.'
  });

  // 15. Grapeshot: cualquier objetivo (tg='any'), 1 daño + Tormenta con copias dirigibles
  patchCard('mox41_c14_grapeshot', {
    tg: 'any',
    fx: [{ k: 'mech', a: 'l82GrapeshotHit' }],
    mech: { l82StormGrapeshot: true },
    storm: true,
    tx: 'Grapeshot hace 1 punto de daño a cualquier objetivo. Tormenta.',
    text: 'Grapeshot hace 1 punto de daño a cualquier objetivo. Tormenta.'
  });

  // 17. Young Pyromancer: ficha Elemental 1/1 roja al lanzar instantáneo/conjuro (blanked-safe)
  patchCard('mox41_c14_young_pyromancer', {
    mech: { l82YoungPyro: true }
  });
  if (C.mox41_c14_young_pyromancer && C.mox41_c14_young_pyromancer.mech) {
    delete C.mox41_c14_young_pyromancer.mech.spellTok35;
  }

  // 18. Desperate Ritual: añade Splice onto Arcane {1}{R} además de {R}{R}{R}
  patchCard('mox41_desperate_ritual', {
    mech: { l82SpliceArcane: '1F' }
  });

  // 19. Mana Geyser: agrega {R} por cada tierra girada que controlen tus oponentes
  patchCard('mox41_c14_mana_geyser', {
    fx: [{ k: 'mech', a: 'l82ManaGeyser' }],
    tx: 'Agrega {F} por cada tierra girada que controlan tus oponentes.',
    text: 'Agrega {F} por cada tierra girada que controlen tus oponentes.'
  });

  // 20. Haze of Rage: Recuperar {2} y Tormenta sobre todas las criaturas propias (+1/+0 por copia)
  patchCard('mox41_haze_of_rage', {
    fx: [{ k: 'mech', a: 'l82HazeOfRage' }],
    mech: { l82Buyback: '2' },
    storm: true
  });

  // 21. Goblin Electromancer: descuento {1} a instantáneos y conjuros respetando blanked
  patchCard('c35_goblin_electromancer', {
    mech: { l82Electromancer: 1 }
  });
  if (C.c35_goblin_electromancer && C.c35_goblin_electromancer.mech) {
    delete C.c35_goblin_electromancer.mech.spellDiscount35;
  }

  // 24. Expressive Iteration: mira las 3 superiores (mano / fondo / exilio jugable este turno)
  patchCard('c35_expressive_iter', {
    fx: [{ k: 'mech', a: 'l82ExpressiveIteration' }],
    tx: 'Mira las tres primeras cartas de tu biblioteca. Pon una de ellas en tu mano, pon una de ellas en el fondo de tu biblioteca y exilia la otra. Puedes jugar la carta exiliada este turno.',
    text: 'Mira las tres primeras cartas de tu biblioteca. Pon una de ellas en tu mano, pon una de ellas en el fondo de tu biblioteca y exilia la otra. Puedes jugar la carta exiliada este turno.'
  });

  // 25. Balmor, Battlemage Captain: legendaria, Vuela, al lanzar instantáneo/conjuro tus criaturas ganan +1/+0 y arrollar (blanked-safe)
  patchCard('c35_balmor', {
    legendary: true,
    mech: { l82Balmor: true }
  });
  if (C.c35_balmor && C.c35_balmor.mech) {
    delete C.c35_balmor.mech.spellPump35;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
