/* Parches de auditoría individual para el Lote v0.2.81 (cierre C12 Thorin: 19 cartas + C13 Timothar: 6 cartas).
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

  // 1. Akroma's Will: elección modal oficial (en 1v1 Rush sin comandante siempre elige 1 modo)
  patchCard('mox41_c12_akroma_s_will', {
    fx: [{ k: 'mech', a: 'l81AkromaWill' }],
    tx: 'Elige uno (en 1v1 Rush sin comandante): Tus criaturas ganan volar, vigilancia y dañar dos veces hasta el final del turno; o tus criaturas ganan vínculo vital, indestructible y protección contra cada color hasta el final del turno.',
    text: 'Elige uno (en 1v1 Rush sin comandante): Tus criaturas ganan volar, vigilancia y dañar dos veces hasta el final del turno; o tus criaturas ganan vínculo vital, indestructible y protección contra cada color hasta el final del turno.'
  });

  // 2. Magda, Brazen Outlaw: legendaria, Tesoro al girarse cualquier Enano propio, sacrificar 5 Tesoros para tutor y blanked-safe
  patchCard('mox41_c12_magda_brazen_outlaw', {
    legendary: true,
    st: { anthem: { f: { sub: 'Enano', other: true }, p: 1, t: 0 } },
    mech: {
      l81MagdaOutlaw: true,
      act: [
        {
          cost: '0',
          l81MagdaTutor: true,
          label: 'Sacrificar 5 Tesoros: buscar artefacto o Dragón al campo',
          ops: []
        }
      ]
    },
    tx: 'Los otros Enanos que controlas obtienen +1/+0. Siempre que un Enano que controlas se gire, crea una ficha de Tesoro. Sacrificar cinco Tesoros: Busca en tu biblioteca una carta de artefacto o Dragón, ponla en el campo de batalla y luego baraja.',
    text: 'Los otros Enanos que controlas obtienen +1/+0. Siempre que un Enano que controlas se gire, crea una ficha de Tesoro. Sacrificar cinco Tesoros: Busca en tu biblioteca una carta de artefacto o Dragón, ponla en el campo de batalla y luego baraja.'
  });
  if (C.mox41_c12_magda_brazen_outlaw && C.mox41_c12_magda_brazen_outlaw.mech) {
    delete C.mox41_c12_magda_brazen_outlaw.mech.lord;
    delete C.mox41_c12_magda_brazen_outlaw.mech.dwarfTreasure35;
  }

  // 3. Nettlecyst: arma viviente + bono por artefactos/encantamientos propios (respeta blanked)
  patchCard('mox41_nettlecyst', {
    etb: [{ k: 'mech', a: 'l81LivingWeapon', tok: 'mox41_tok_germ' }],
    mech: {
      equip: { cost: '2', p: 0, t: 0 },
      l81Nettlecyst: true
    }
  });
  if (C.mox41_nettlecyst && C.mox41_nettlecyst.mech) {
    delete C.mox41_nettlecyst.mech.nettlecyst35;
  }

  // 4. Lizard Blades: Reconfigure {2} (deja de ser criatura al estar anexada, otorga double strike sin +1/+1)
  patchCard('mox41_lizard_blades', {
    mech: {
      l81Reconfigure: '2',
      l81LizardDouble: true
    }
  });
  if (C.mox41_lizard_blades && C.mox41_lizard_blades.mech) {
    delete C.mox41_lizard_blades.mech.equip;
  }

  // 5. Forge Anew: ETB devuelve Equipo del cementerio al campo, equipar como instantáneo en tu turno y primer equipar por {0}
  patchCard('mox41_c12_forge_anew', {
    etb: [{ k: 'mech', a: 'l81ForgeAnewEtb' }],
    mech: { l81ForgeAnew: true },
    tx: 'Cuando Forge Anew entre al campo de batalla, regresa la carta de Equipo objetivo de tu cementerio al campo de batalla. Durante tu turno, puedes activar habilidades de equipar en cualquier momento en que pudieras lanzar un instantáneo. Puedes pagar {0} en vez de pagar el coste de equipar de la primera habilidad de equipar que actives durante cada uno de tus turnos.',
    text: 'Cuando Forge Anew entre al campo de batalla, regresa la carta de Equipo objetivo de tu cementerio al campo de batalla. Durante tu turno, puedes activar habilidades de equipar en cualquier momento en que pudieras lanzar un instantáneo. Puedes pagar {0} en vez de pagar el coste de equipar de la primera habilidad de equipar que actives durante cada uno de tus turnos.'
  });
  if (C.mox41_c12_forge_anew && C.mox41_c12_forge_anew.mech) {
    delete C.mox41_c12_forge_anew.mech.static;
  }

  // 6. Glóin, Dwarf Emissary: legendaria Consejero, 1/turno al lanzar histórico crea Tesoro, {T} sacrificar Tesoro: incitar criatura objetivo
  patchCard('mox41_c12_gl_in_dwarf_emissary', {
    legendary: true,
    sub: 'Enano Consejero',
    types: ['Enano', 'Consejero'],
    etb: [],
    atk: [],
    mech: {
      l81Gloin: true,
      act: [
        {
          cost: '0',
          tap: true,
          target: 'c',
          l81GloinGoad: true,
          label: '{T}, sacrificar un Tesoro: Incitar criatura objetivo',
          ops: []
        }
      ]
    },
    tx: 'Siempre que lances un hechizo histórico, crea una ficha de Tesoro. Esta habilidad solo se dispara una vez por turno. {T}, sacrificar un Tesoro: Incita la criatura objetivo.',
    text: 'Siempre que lances un hechizo histórico, crea una ficha de Tesoro. Esta habilidad solo se dispara una vez por turno. {T}, sacrificar un Tesoro: Incita la criatura objetivo.'
  });

  // 8. Unfinished Business: objetivo de criatura obligatorio en cementerio, hasta 2 Auras/Equipos y las Auras ilegales quedan en cementerio
  patchCard('mox41_unfinished_business', {
    fx: [{ k: 'mech', a: 'l81UnfinishedBusiness' }],
    mech: { l81NeedsGraveCreature: true }
  });

  // 10. An Unexpected Party // At the Door: elegir tipo de criatura (+2/+2) y Aventura {X}{2}{W}
  patchCard('mox41_an_unexpected_party', {
    etb: [],
    mech: {
      l81UnexpectedParty: true,
      adventure: {
        cost: '2S',
        label: 'At the Door · {X}{2}{S} (crea X Enanos 2/2)',
        sorcery: true,
        ops: [{ k: 'mech', a: 'l81AtTheDoor' }]
      }
    },
    tx: 'An Unexpected Party ({2}{W}{W}): Al entrar, elige un tipo de criatura. Las criaturas que controlas del tipo elegido obtienen +2/+2. // At the Door ({X}{2}{W}, Conjuro — Aventura): Crea X fichas de criatura Enano rojas 2/2.',
    text: 'An Unexpected Party ({2}{W}{W}): Al entrar, elige un tipo de criatura. Las criaturas que controlas del tipo elegido obtienen +2/+2. // At the Door ({X}{2}{W}, Conjuro — Aventura): Crea X fichas de criatura Enano rojas 2/2.'
  });
  if (C.mox41_an_unexpected_party && C.mox41_an_unexpected_party.mech) {
    delete C.mox41_an_unexpected_party.mech.unexpectedParty35;
  }

  // 11. The Lonely Mountain: entra girada salvo controlar Equipo, agrega {R}, {4}{R} -1 por Equipo crea Enano 2/2 (blanked-safe)
  patchCard('mox41_the_lonely_mountain', {
    tapped: true,
    el: 'F',
    mech: {
      l81LonelyMountain: true,
      act: [
        {
          cost: '4F',
          tap: true,
          sorcery: true,
          l81LonelyAct: true,
          label: '{4}{F}, girar (-1 por Equipo): Enano 2/2',
          ops: [{ k: 'token', id: 'mox41_tok_dwarf22', n: 1 }]
        }
      ]
    }
  });
  if (C.mox41_the_lonely_mountain && C.mox41_the_lonely_mountain.mech) {
    delete C.mox41_the_lonely_mountain.mech.mana;
    delete C.mox41_the_lonely_mountain.mech.entersTapped;
    delete C.mox41_the_lonely_mountain.mech.deviceMana;
    delete C.mox41_the_lonely_mountain.mech.lonelyMountain35;
  }

  // 12. Ori, Plate Stacker: coste {5}{W}{W}, legendaria, destruye artefactos/encantamientos rivales y gana 1 vida por destruido real
  patchCard('mox41_c12_ori_plate_stacker', {
    cost: '5SS',
    legendary: true,
    etb: [{ k: 'mech', a: 'l81OriEtb' }],
    tx: 'Cuando Ori entre al campo de batalla, destruye todos los artefactos y encantamientos que controlan tus oponentes. Ganas 1 vida por cada permanente destruido de esta manera.',
    text: 'Cuando Ori entre al campo de batalla, destruye todos los artefactos y encantamientos que controlan tus oponentes. Ganas 1 vida por cada permanente destruido de esta manera.'
  });

  // 13. Dáin's Company: look top 4, revelación opcional de Enano/Equipo a la mano, resto al fondo en orden aleatorio, lifelink si otro Enano (blanked-safe)
  patchCard('mox41_d_in_s_company', {
    etb: [{ k: 'mech', a: 'l81DainCompanyEtb' }],
    mech: { l81DainCompanyLifelink: true }
  });
  if (C.mox41_d_in_s_company && C.mox41_d_in_s_company.mech) {
    delete C.mox41_d_in_s_company.mech.dainCompanyLifelink;
  }

  // 15. Dáin of the Ancient Halls: legendaria 4/5 vigilancia, prisa, daño por número de Enanos propios al atacar (blanked-safe)
  patchCard('c35_fili_kili', {
    legendary: true,
    p: 4,
    t: 5,
    atk: [{ k: 'mech', a: 'l81DainBurn' }]
  });

  // 16. Dwalin, Weaponmaster: legendaria 2/1 daña primero, al entrar o atacar pone contador de afilado (+1/+0) en cada Equipo propio
  patchCard('c35_dwalin_axe', {
    legendary: true,
    p: 2,
    t: 1,
    etb: [{ k: 'mech', a: 'l81DwalinHone' }],
    atk: [{ k: 'mech', a: 'l81DwalinHone' }],
    tx: 'Daña primero. Siempre que Dwalin entre o ataque, pon un contador de afilado sobre cada Equipo que controlas. (Cada contador de afilado sobre un Equipo otorga +1/+0 a la criatura equipada.)',
    text: 'Daña primero. Siempre que Dwalin entre o ataque, pon un contador de afilado sobre cada Equipo que controlas. (Cada contador de afilado sobre un Equipo otorga +1/+0 a la criatura equipada.)'
  });

  // 17. Balin, Loremaster: legendaria 4/4 con Storied, wheel opcional al entrar Balin/otro Enano y daño X con historia perdurable
  patchCard('mox41_c12_balin_loremaster', {
    legendary: true,
    etb: [],
    mech: { l80Storied: true, l81Balin: true },
    tx: 'Storied (Si controlas tres o más artefactos, legendarias y/o Sagas, tienes una historia perdurable por el resto de la partida). Siempre que Balin u otro Enano que controlas entre al campo de batalla, puedes descartar tu mano. Roba X cartas, donde X es la cantidad de cartas descartadas de esta manera. Si tienes una historia perdurable, Balin hace X puntos de daño a cada oponente.',
    text: 'Storied (Si controlas tres o más artefactos, legendarias y/o Sagas, tienes una historia perdurable por el resto de la partida). Siempre que Balin u otro Enano que controlas entre al campo de batalla, puedes descartar tu mano. Roba X cartas, donde X es la cantidad de cartas descartadas de esta manera. Si tienes una historia perdurable, Balin hace X puntos de daño a cada oponente.'
  });

  // 18. Fíli the Pathfinder: Storied persistente (+1/+1 a tus criaturas) y ficha Enano 2/2 al entrar Fíli u otro Enano no ficha
  patchCard('mox41_f_li_the_pathfinder', {
    mech: { l80Storied: true, l81FiliAnthem: true }
  });
  if (C.mox41_f_li_the_pathfinder && C.mox41_f_li_the_pathfinder.mech) {
    delete C.mox41_f_li_the_pathfinder.mech.filiStoriedAnthem;
  }

  // 19. Kíli the Resourceful: Storied (primer equipar cada turno por {0}) y robo 1/turno al entrar otro Enano o Equipo (blanked-safe)
  patchCard('mox41_k_li_the_resourceful', {
    mech: { l80Storied: true, l81Kili: true }
  });
  if (C.mox41_k_li_the_resourceful && C.mox41_k_li_the_resourceful.mech) {
    delete C.mox41_k_li_the_resourceful.mech.kiliDrawOnce;
  }

  // 20. Bloodline Necromancer: regreso opcional desde el cementerio (permite declinar) y respeta blanked
  patchCard('mox41_bloodline_necromancer', {
    etb: [{ k: 'mech', a: 'l81BloodlineNecro' }]
  });

  // 21. Markov Baron: Convocar, Vínculo vital, otros Vampiros +1/+1 (blanked-safe) y Demencia {2}{B}
  patchCard('mox41_c13_markov_baron', {
    st: { anthem: { f: { sub: 'Vampiro', other: true }, p: 1, t: 1 } },
    mech: { l81Convoke: true, madness57: '2N' },
    tx: 'Convocar. Vínculo vital. Los otros Vampiros que controlas obtienen +1/+1. Demencia {2}{N}.',
    text: 'Convocar. Vínculo vital. Los otros Vampiros que controlas obtienen +1/+1. Demencia {2}{N}.'
  });
  if (C.mox41_c13_markov_baron && C.mox41_c13_markov_baron.mech) {
    delete C.mox41_c13_markov_baron.mech.lord;
  }

  // 22. Arnyn, Deathbloom Botanist: LKI de fuerza/resistencia <= 1 al morir, crimen/hexproof y respeto a blanked
  patchCard('mox41_arnyn_deathbloom_botanist', {
    mech: { l81Arnyn: true }
  });
  if (C.mox41_arnyn_deathbloom_botanist && C.mox41_arnyn_deathbloom_botanist.mech) {
    delete C.mox41_arnyn_deathbloom_botanist.mech.arnyn35;
  }

  // 24. Jet Medallion: reduce hechizos negros (el/cost N), apila y respeta blanked
  patchCard('c35_jet_medallion', {
    mech: { l81JetMedallion: true }
  });
  if (C.c35_jet_medallion && C.c35_jet_medallion.mech) {
    delete C.c35_jet_medallion.mech.medallion35;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
