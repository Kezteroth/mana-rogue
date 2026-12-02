/* Parches de auditoría individual para el Lote v0.2.80 (primeras 25 cartas de C12: Thorin).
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

  // 2. Open the Armory: búsqueda opcional de Aura o Equipo, revela y baraja siempre
  patchCard('mox41_open_the_armory', {
    fx: [{ k: 'mech', a: 'l80OpenArmory' }]
  });

  // 3. Reyav, Master Smith: legendaria + dañar dos veces al atacar cualquier criatura propia encantada o equipada
  patchCard('c35_reyav', {
    legendary: true,
    mech: { l80Reyav: true },
    tx: 'Siempre que una criatura que controlas que esté encantada o equipada ataque, esa criatura gana dañar dos veces hasta el final del turno.',
    text: 'Siempre que una criatura que controlas que esté encantada o equipada ataque, esa criatura gana dañar dos veces hasta el final del turno.'
  });
  if (C.c35_reyav && C.c35_reyav.mech) delete C.c35_reyav.mech.lord;

  // 6. Bruenor Battlehammer: legendaria, +2/+0 por Equipo anexado y primer equipar cada turno por {0}
  patchCard('c35_bruenor', {
    legendary: true,
    mech: { l80Bruenor: true },
    tx: 'Cada criatura que controlas obtiene +2/+0 por cada Equipo anexado a ella. Puedes pagar {0} en vez de pagar el coste de equipar de la primera habilidad de equipar que actives cada turno.',
    text: 'Cada criatura que controlas obtiene +2/+0 por cada Equipo anexado a ella. Puedes pagar {0} en vez de pagar el coste de equipar de la primera habilidad de equipar que actives cada turno.'
  });
  if (C.c35_bruenor && C.c35_bruenor.mech) delete C.c35_bruenor.mech.bruenorEquip35;

  // 8. Gimli's Fury: cualquier criatura objetivo (+3/+2 y arrollar solo si es legendaria)
  patchCard('mox41_c12_gimli_s_fury', {
    tg: 'c',
    fx: [{ k: 'mech', a: 'l80GimlisFury' }],
    tx: 'La criatura objetivo obtiene +3/+2 hasta el final del turno. Si es legendaria, también gana arrollar hasta el final del turno.',
    text: 'La criatura objetivo obtiene +3/+2 hasta el final del turno. Si es legendaria, también gana arrollar hasta el final del turno.'
  });

  // 9. Gimli, Counter of Kills: legendaria + arrolla + al morir criatura rival hace 1 daño a su controlador
  patchCard('mox41_c12_gimli_counter_of_kills', {
    legendary: true,
    atk: [],
    mech: { l80GimliCounter: true },
    tx: 'Arrolla. Siempre que una criatura que controla un oponente muera, Gimli hace 1 punto de daño al controlador de esa criatura.',
    text: 'Arrolla. Siempre que una criatura que controla un oponente muera, Gimli hace 1 punto de daño al controlador de esa criatura.'
  });

  // 11. Giott, King of the Dwarves: migrado a l80Giott (respeta blanked, título propio y discard real)
  patchCard('mox41_giott_king_of_the_dwarves', {
    mech: { l80Giott: true }
  });
  if (C.mox41_giott_king_of_the_dwarves && C.mox41_giott_king_of_the_dwarves.mech) {
    delete C.mox41_giott_king_of_the_dwarves.mech.giott35;
  }

  // 12. Mechanical Glider: ETB anexa respetando velo y blanked
  patchCard('mox41_mechanical_glider', {
    etb: [{ k: 'mech', a: 'l80GliderEtb' }]
  });

  // 13. Bifur, Melodic Rider: coste híbrido {4}{R/W}{R/W}, Storied y duplica disparos de Enanos propios
  patchCard('mox41_bifur_melodic_rider', {
    cost: '4[FS][FS]',
    etb: [{ k: 'mech', a: 'l80BifurCounter' }],
    atk: [],
    mech: { l80Storied: true, l80Bifur: true }
  });

  // 15. Iron Hills: entra girada, agrega {R} o {W}, activa sacrificio por 2 contadores +1/+1 solo a Enano propio
  patchCard('mox41_iron_hills', {
    tapped: true,
    el: 'FS',
    mech: {
      act: [
        {
          cost: '2FS',
          tap: true,
          sacSelf: true,
          sorcery: true,
          target: 'own',
          l80IronHills: true,
          label: '{2}{F}{S}, girar, sacrificar: +2/+2 a un Enano',
          ops: [{ k: 'mech', a: 'l80IronHillsCtr' }]
        }
      ]
    }
  });
  if (C.mox41_iron_hills && C.mox41_iron_hills.mech) {
    delete C.mox41_iron_hills.mech.mana;
    delete C.mox41_iron_hills.mech.entersTapped;
    delete C.mox41_iron_hills.mech.deviceMana;
  }

  // 16. Bombur, Gentle Dreamer: legendaria 5/3 Bardo con Storied y restricción de enderezar sin enduring story
  patchCard('mox41_c12_bombur_gentle_dreamer', {
    legendary: true,
    p: 5,
    t: 3,
    sub: 'Enano Bardo',
    types: ['Enano', 'Bardo'],
    etb: [],
    mech: { l80Storied: true, l80Bombur: true },
    tx: 'Storied (Si controlas tres o más artefactos, legendarias y/o Sagas, tienes una historia perdurable por el resto de la partida). Bombur no se endereza durante tu paso de enderezar a menos que tengas una historia perdurable.',
    text: 'Storied (Si controlas tres o más artefactos, legendarias y/o Sagas, tienes una historia perdurable por el resto de la partida). Bombur no se endereza durante tu paso de enderezar a menos que tengas una historia perdurable.'
  });

  // 17. Bofur, Reliable Guardian // Concerted Care: {W} legendaria 1/1 vínculo vital + Aventura {1}{W}
  patchCard('mox41_c12_bofur_reliable_guardian', {
    cost: 'S',
    legendary: true,
    p: 1,
    t: 1,
    kw: ['lifelink'],
    sub: 'Enano Explorador',
    types: ['Enano', 'Explorador'],
    etb: [],
    mech: {
      adventure: {
        label: 'Concerted Care · {1}{S}',
        cost: '1S',
        tg: 'own_artifact_creature',
        ops: [{ k: 'mech', a: 'l80ConcertedCare' }]
      }
    },
    tx: 'Vínculo vital. // Concerted Care ({1}{S}, Instantáneo — Aventura): El artefacto o criatura objetivo que controlas gana antimaleficio e indestructible hasta el final del turno.',
    text: 'Vínculo vital. // Concerted Care ({1}{S}, Instantáneo — Aventura): El artefacto o criatura objetivo que controlas gana antimaleficio e indestructible hasta el final del turno.'
  });

  // 20. Ragged Short Spear: descartar opcional con this.discard real para robar 2 y respeta blanked
  patchCard('mox41_ragged_short_spear', {
    etb: [{ k: 'mech', a: 'l80RaggedSpearEtb' }]
  });

  // 21. Sword of the Animist: respeta blanked, permite declinar y baraja siempre
  patchCard('mox41_sword_of_the_animist', {
    mech: {
      equip: { cost: '2', p: 1, t: 1 },
      l80SwordAnimist: true
    }
  });
  if (C.mox41_sword_of_the_animist && C.mox41_sword_of_the_animist.mech) {
    delete C.mox41_sword_of_the_animist.mech.swordAnimist35;
  }

  // 23. Sram, Senior Edificer: solo hechizos de Aura, Equipo o Vehículo (en cola para compatibilidad con Bifur) y blanked-safe
  patchCard('c35_sram_edificer', {
    mech: { l80Sram: true }
  });
  if (C.c35_sram_edificer && C.c35_sram_edificer.mech) {
    delete C.c35_sram_edificer.mech.sram35;
  }

  // 25. Masterwork of Ingenuity: entra opcionalmente como copia de cualquier Equipo en campo (dispara ETB copiado)
  patchCard('mox41_masterwork_of_ingenuity', {
    etb: [],
    mech: { l80Masterwork: true }
  });
  if (C.mox41_masterwork_of_ingenuity && C.mox41_masterwork_of_ingenuity.mech) {
    delete C.mox41_masterwork_of_ingenuity.mech.equip;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
