/* Ajustes individuales de cartas para v0.2.86 (cierre C17 Thranduil + 24 C18 Bard). */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const setCard = (id, patch) => {
    if (!C[id]) return;
    Object.assign(C[id], patch);
    if (patch.type) C[id].cardTypes = [patch.type];
    if (Array.isArray(patch.types)) {
      C[id].types = patch.types.slice();
      C[id].sub = patch.types.join(' ');
    }
  };

  /* ── Ficha existente corregida: Phyrexian Mite (incolora, toxic 1, no bloquea) ── */
  setCard('mox41_tok_mite11', {
    el: '',
    cardTypes: ['artifact', 'creature'],
    types: ['Pirexiano', 'Ácaro'],
    sub: 'Pirexiano Ácaro',
    kw: ['cantblock'],
    mech: { toxic: 1 },
    tx: 'Toxico 1. Esta ficha no puede bloquear.'
  });

  /* ── C17 · Thranduil ── */
  setCard('mox41b_virulent_emissary', {
    types: ['Elfo', 'Asesino'],
    mech: { l86VirulentEmissary: true }
  });

  setCard('mox41b_vinebred_brawler', {
    mech: { l86MustBeBlocked: true },
    atk: [{ k: 'mech', a: 'l86VinebredAtk' }]
  });

  setCard('mox41b_topiary_lecturer', {
    mech: { l86Increment: true, l86PowerManaV: true }
  });

  setCard('mox41b_galion_elvenking_s_butler', {
    atk: [{ k: 'mech', a: 'l86GalionAtk' }]
  });

  setCard('mox41b_c17_mirkwood_nurturer', {
    cost: '2[VM]',
    el: 'MV',
    p: 3,
    t: 2,
    types: ['Elfo', 'Montaraz'],
    etb: [{ k: 'mech', a: 'l86MirkwoodNurturerEtb' }],
    tx: 'Cuando esta criatura entre, devuelve hasta otro permanente objetivo que controlas a la mano de su propietario. Si lo haces, pon un contador +1/+1 sobre esta criatura.',
    text: 'When this creature enters, return up to one other target permanent you control to its owner\'s hand. If you do, put a +1/+1 counter on this creature.'
  });

  setCard('c35_thranduil', {
    legendary: true,
    cost: '2[VM][VM]',
    el: 'MV',
    p: 2,
    t: 3,
    mech: {
      lord: { sub: 'Elfo', p: 1, t: 1 },
      l86ThranduilLandfall: true,
      adventure: {
        cost: '1[VM][VM]',
        sorcery: true,
        label: 'Silvan Rally',
        ops: [{ k: 'mech', a: 'l86SilvanRally' }]
      }
    },
    tx: 'Otros Elfos que controlas obtienen +1/+1. Aterrizaje — Siempre que una tierra que controlas entre, crea una ficha de criatura Elfo verde 1/1. // Silvan Rally ({1}{G/U}{G/U}, conjuro): Muele cuatro cartas, luego pon hasta dos cartas de tierra de entre ellas en tu mano.'
  });

  setCard('mox41b_boughside_wanderers', {
    mech: { l86BoughsideLandfall: true },
    etb: [{ k: 'mech', a: 'l86BoughsideEtb' }]
  });

  setCard('mox41b_guardian_of_the_halls', {
    mech: {
      l86BlankedAct: true,
      act: [{ cost: '5VV', label: '{5}{V}{V}: tres contadores +1/+1', ops: [{ k: 'ctr', w: 'self', n: 3 }] }]
    }
  });

  setCard('mox41b_marwyn_the_preserver', {
    mech: { l86MarwynPreserver: true }
  });

  setCard('mox41b_c17_elvish_archdruid', {
    mech: { lord: { sub: 'Elfo', p: 1, t: 1 }, l86ElvishArchdruid: true }
  });

  setCard('mox41b_c17_marwyn_the_nurturer', {
    legendary: true,
    mech: { l86MarwynNurturer: true, l86PowerManaV: true }
  });

  setCard('mox41b_realmwalker', {
    changeling: true,
    types: ['Cambiaformas'],
    mech: { l86Realmwalker: true }
  });

  setCard('mox41b_c17_delighted_halfling', {
    mech: { delightedHalfling76: true },
    tx: '{T}: Agrega {C}. {T}: Agrega un maná de cualquier color. Gasta este maná solo para lanzar un hechizo legendario, y ese hechizo no puede ser contrarrestado.'
  });

  setCard('mox41b_c17_legolas_master_archer', {
    legendary: true,
    atk: undefined,
    mech: { l86LegolasMaster: true },
    tx: 'Alcance. Siempre que lances un hechizo que haga objetivo a Legolas, pon un contador +1/+1 sobre él. Siempre que lances un hechizo que haga objetivo a una criatura que no controlas, Legolas hace daño igual a su fuerza a hasta una criatura objetivo.',
    text: 'Alcance. Siempre que lances un hechizo que haga objetivo a Legolas, pon un contador +1/+1 sobre él. Siempre que lances un hechizo que haga objetivo a una criatura que no controlas, Legolas hace daño igual a su fuerza a hasta una criatura objetivo.'
  });

  setCard('mox41b_legolas_greenleaf', {
    mech: { l86LegolasGreenleaf: true }
  });

  setCard('mox41b_maester_seymour', {
    mech: { l86Seymour: true }
  });

  setCard('mox41b_champions_of_the_perfect', {
    b1: { creatureCastDraw: true },
    mech: { l86ChampionsPerfect: true }
  });

  setCard('mox41b_emeritus_of_abundance', {
    mech: { l86EmeritusAbund: true },
    col: {
      prepared: {
        spellId: 'mox41_prep_regrowth',
        cost: { g: 1, c: ['V'] },
        sorcery: true,
        label: 'Preparado · lanzar Regrowth ({1}{V})'
      }
    }
  });
  setCard('mox41_prep_regrowth', {
    fx: [{ k: 'mech', a: 'l86Regrowth' }]
  });

  /* ── C18 · Bard, King of Dale ── */
  setCard('mox41b_c18_resolute_reinforcements', {
    etb: [{ k: 'b2', a: 'token', id: 'bt_soldier', n: 1 }],
    tx: 'Destello. Al entrar, crea una ficha de criatura Soldado blanca 1/1.',
    text: 'Destello. Al entrar, crea una ficha de criatura Soldado blanca 1/1.'
  });

  setCard('mox41b_c18_knights_of_dol_amroth', {
    etb: undefined,
    mech: { l86SecondDrawCtr: true },
    tx: 'Siempre que robes tu segunda carta cada turno, pon un contador +1/+1 sobre esta criatura.',
    text: 'Whenever you draw your second card each turn, put a +1/+1 counter on this creature.'
  });

  setCard('mox41b_westfold_rider', {
    mech: {
      l86BlankedAct: true,
      act: [{ cost: '0', sacSelf: true, sorcery: true, target: 'artifact_enchantment', label: 'Sacrificar: destruir artefacto o encantamiento', ops: [{ k: 'destroy', w: 't' }] }]
    }
  });

  setCard('mox41b_c18_errand_rider_of_gondor', {
    etb: [{ k: 'mech', a: 'l86ErrandRiderEtb' }],
    tx: 'Al entrar, roba una carta. Luego, si no controlas una criatura legendaria, pon una carta de tu mano en el fondo de tu biblioteca.',
    text: 'When this creature enters, draw a card. Then if you don\'t control a legendary creature, put a card from your hand on the bottom of your library.'
  });

  setCard('mox41b_patchwork_banner', {
    mech: { deviceMana: { colors: 'SMNFV', n: 1 }, l86PatchworkBanner: true }
  });

  setCard('mox41b_sokka_lateral_strategist', {
    cost: '1[SM][SM]',
    el: 'SM',
    mech: { l86Sokka: true }
  });

  setCard('mox41b_elite_interceptor', {
    mech: { l86PreparedGuard: true },
    col: {
      prepared: {
        spellId: 'mox41_prep_rejoinder',
        cost: { g: 1, c: ['S'] },
        sorcery: true,
        label: 'Preparado · lanzar Rejoinder ({1}{S})'
      }
    }
  });
  setCard('mox41_prep_rejoinder', {
    tg: 'c',
    fx: [{ k: 'mech', a: 'l86Rejoinder' }]
  });

  setCard('c35_esquire_king', {
    name: 'Lake-town',
    tapped: true,
    mech: { mana: 'SM', l86LakeTown: true },
    tx: 'Entra girada. {T}: Agrega {S} o {M}. {2}{S}{M}, {T}, sacrificar esta tierra: Pon dos contadores +1/+1 sobre el Humano objetivo que controlas. Activa esto solo como un conjuro.'
  });

  setCard('mox41b_c18_lake_town_lookout', {
    p: 1,
    t: 1,
    kw: [],
    mech: { l86LookoutRecruit: true },
    tx: 'Cuando esta criatura muera, recluta. (Roba una carta y luego descarta una carta. Si descartaste una carta que no sea tierra, crea una ficha de criatura Humano Soldado blanca 1/1.)',
    text: 'Cuando esta criatura muera, recluta.'
  });

  setCard('mox41b_wrath_of_god', {
    fx: [{ k: 'mech', a: 'l86WrathOfGod' }]
  });

  setCard('mox41b_hero_of_bladehold', {
    atk: [{ k: 'mech', a: 'l86HeroBladehold' }]
  });

  setCard('mox41b_keeper_of_the_accord', {
    mech: { l86KeeperAccord: true }
  });

  setCard('mox41b_tocasia_s_welcome', {
    mech: { l86TocasiaWelcome: true }
  });

  setCard('mox41b_white_sun_s_twilight', {
    fx: [{ k: 'mech', a: 'l86WhiteSunTwilight' }],
    mech: { x: true }
  });

  setCard('mox41b_c18_boromir_warden_of_the_tower', {
    legendary: true,
    etb: undefined,
    mech: { l86BoromirWarden: true },
    tx: 'Vigilancia. Siempre que un oponente lance un hechizo, si no se gastó maná para lanzarlo, contrarresta ese hechizo. Sacrificar a Boromir: Las criaturas que controlas ganan indestructible hasta el final del turno. El Anillo te tienta.',
    text: 'Vigilancia. Siempre que un oponente lance un hechizo, si no se gastó maná para lanzarlo, contrarresta ese hechizo. Sacrificar a Boromir: Las criaturas que controlas ganan indestructible hasta el final del turno. El Anillo te tienta.'
  });

  setCard('c35_faramir_ithilien', {
    legendary: true,
    upkeep: undefined,
    mech: { l86FaramirIthilien: true },
    tx: 'Al comienzo de tu paso final, elige un oponente. Al comienzo del próximo paso final de ese jugador, robas una carta si no te atacó ese turno; de lo contrario, crea tres fichas de criatura Humano Soldado blancas 1/1.',
    text: 'Al comienzo de tu paso final, elige un oponente. Al comienzo del próximo paso final de ese jugador, robas una carta si no te atacó ese turno; de lo contrario, crea tres fichas de criatura Humano Soldado blancas 1/1.'
  });

  setCard('c35_anduril', {
    legendary: true,
    mech: { equip: { cost: '2', p: 3, t: 1 }, l86Anduril: true }
  });

  setCard('mox41b_dawn_of_a_new_age', {
    etb: undefined,
    mech: { l86DawnNewAge: true }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
