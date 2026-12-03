/* Ajustes individuales de cartas para v0.2.87 (cierre C18 Bard + 33 C19 Krenko + 5 C20 Loki). */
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

  /* ── C18 · Bard, King of Dale ── */
  setCard('mox41b_boromir_gondor_s_hope', {
    legendary: true,
    etb: [{ k: 'mech', a: 'l87BoromirHope' }],
    atk: [{ k: 'mech', a: 'l87BoromirHope' }]
  });

  setCard('c35_faramir_steward', {
    p: 2,
    t: 2,
    legendary: true,
    etb: undefined,
    mech: { l87FaramirSteward: true },
    tx: 'Siempre que una criatura legendaria que controlas con valor de maná de 4 o más entre, te conviertes en el monarca. Al comienzo de tu paso final, si eres el monarca, crea dos fichas de criatura Soldado Humano blancas 1/1.'
  });

  setCard('mox41b_minas_tirith_garrison', {
    atk: [{ k: 'mech', a: 'l87MinasGarrisonAtk' }]
  });

  setCard('mox41b_c18_delney_streetwise_lookout', {
    legendary: true,
    mech: { l87Delney: true },
    tx: 'Las criaturas que controlas con fuerza de 2 o menos no pueden ser bloqueadas por criaturas con fuerza de 3 o más. Si se dispara una habilidad disparada de una criatura que controlas con fuerza de 2 o menos, esa habilidad se dispara una vez adicional.'
  });

  setCard('mox41b_voice_of_victory', {
    atk: [{ k: 'mech', a: 'l87Mobilize', n: 2 }],
    mech: { static: { oppNoCastYourTurn: true }, l87VoiceVictory: true }
  });

  setCard('mox41b_katara_water_tribe_s_hope', {
    legendary: true,
    types: ['Humano', 'Guerrero', 'Aliado'],
    etb: [{ k: 'token', id: 'b3t_ally', n: 1 }],
    mech: {
      l87KataraWaterbend: true
    }
  });

  setCard('mox41b_white_lotus_tile', {
    tapped: true,
    mech: { l87WhiteLotusTile: true }
  });

  setCard('mox41b_c18_suki_courageous_rescuer', {
    cost: '1SS',
    p: 2,
    t: 4,
    legendary: true,
    types: ['Humano', 'Guerrero', 'Aliado'],
    etb: undefined,
    mech: {
      static: { anthems: [{ other: true, p: 1, t: 0 }] },
      l87SukiLeave: true
    },
    tx: 'Las otras criaturas que controlas obtienen +1/+0. Siempre que otro permanente que controlas deje el campo de batalla durante tu turno, crea una ficha de criatura Aliado blanca 1/1. Esta habilidad solo se dispara una vez por turno.'
  });

  setCard('b3_blanco_azul_02', {
    legendary: true,
    cardTypes: ['creature']
  });

  setCard('b3_blanco_azul_03', {
    cardTypes: ['creature']
  });

  /* ── C19 · Krenko ── */
  setCard('mox41b_c19_foundry_street_denizen', {
    mech: { l87FoundryDenizen: true },
    tx: 'Siempre que otra criatura roja que controlas entre, esta criatura obtiene +1/+0 hasta el final del turno.'
  });

  setCard('mox41b_c19_skirk_prospector', {
    mech: { l87SkirkProspector: true },
    tx: 'Sacrificar un Trasgo: agrega {F}.'
  });

  setCard('mox41b_c19_torch_courier', {
    kw: ['haste'],
    mech: { l87TorchCourier: true },
    tx: 'Prisa. Sacrificar esta criatura: otra criatura objetivo gana prisa hasta el final del turno.'
  });

  setCard('mox41b_patriar_s_seal', {
    mech: {
      deviceMana: { colors: 'SMNFV', n: 1 },
      l87PatriarSeal: true
    }
  });

  setCard('mox41b_dawn_blessed_pennant', {
    mech: { l87DawnPennant: true }
  });

  setCard('mox41b_c19_goblin_bombardment', {
    mech: { l87GoblinBombardment: true }
  });

  setCard('mox41b_c19_krenko_mob_boss', {
    legendary: true,
    mech: { l87Krenko: true }
  });

  setCard('mox41b_brash_taunter', {
    kw: ['indestructible'],
    mech: { l87BrashTaunter: true }
  });

  setCard('mox41b_c19_conspicuous_snoop', {
    upkeep: undefined,
    mech: { l87Snoop: true },
    tx: 'Juega con la carta superior de tu biblioteca revelada. Puedes lanzar hechizos de Trasgo desde la parte superior de tu biblioteca. Mientras la carta superior de tu biblioteca sea una carta de Trasgo, esta criatura tiene todas las habilidades activadas de esa carta.'
  });

  setCard('mox41b_c19_goblin_king', {
    mech: { l87GoblinKing: true },
    tx: 'Los otros Trasgos obtienen +1/+1 y tienen la habilidad de cruzar montañas.'
  });

  setCard('c35_thousand_year_elixir', {
    mech: { l87ElixirHaste: true, l87ElixirUntap: true },
    tx: 'Puedes activar habilidades de criaturas que controlas como si tuvieran prisa. {1}, {T}: Endereza la criatura objetivo.'
  });

  setCard('mox41b_c19_goblin_trashmaster', {
    mech: {
      lord: { sub: 'Trasgo', p: 1, t: 1 },
      l87Trashmaster: true
    },
    tx: 'Los otros Trasgos que controlas obtienen +1/+1. Sacrificar un Trasgo: destruye el artefacto objetivo.'
  });

  setCard('mox41b_c19_legion_warboss', {
    upkeep: undefined,
    mech: { l87LegionWarboss: true },
    tx: 'Mentor. Al comienzo del combate en tu turno, crea una ficha de criatura Trasgo roja 1/1. Esa ficha gana prisa hasta el final del turno y ataca en este combate si puede.'
  });

  setCard('mox41b_c19_pashalik_mons', {
    legendary: true,
    mech: { l87Pashalik: true },
    tx: 'Siempre que Pashalik Mons u otro Trasgo que controlas muera, Pashalik Mons hace 1 punto de daño a cualquier objetivo. {3}{F}, sacrificar un Trasgo: crea dos fichas de criatura Trasgo rojas 1/1.'
  });

  setCard('mox41b_shared_animosity', {
    mech: { l87SharedAnimosity: true }
  });

  setCard('mox41b_c19_muxus_goblin_grandee', {
    legendary: true,
    etb: [{ k: 'mech', a: 'l87MuxusEtb' }],
    atk: [{ k: 'mech', a: 'c35MuxusPump' }],
    tx: 'Cuando Muxus entre, revela las seis cartas superiores de tu biblioteca. Pon en el campo de batalla todas las cartas de criatura Trasgo con valor de maná de 5 o menos de entre ellas y el resto en el fondo en orden aleatorio. Cuando ataque, obtiene +1/+1 hasta el final del turno por cada otro Trasgo que controlas.'
  });

  setCard('mox41b_c19_hobgoblin_bandit_lord', {
    mech: {
      lord: { sub: 'Trasgo', p: 1, t: 1 },
      l87HobgoblinBanditLord: true
    },
    tx: 'Los otros Trasgos que controlas obtienen +1/+1. {F}, {T}: Hace daño a cualquier objetivo igual a la cantidad de Trasgos que entraron bajo tu control este turno.'
  });

  setCard('mox41b_goro_goro_disciple_of_ryusei', {
    legendary: true,
    mech: { l87GoroGoro: true }
  });

  setCard('mox41b_c19_rundvelt_hordemaster', {
    mech: {
      lord: { sub: 'Trasgo', p: 1, t: 1 },
      l87Rundvelt: true
    },
    tx: 'Los otros Trasgos que controlas obtienen +1/+1. Siempre que esta criatura u otro Trasgo que controlas muera, exilia la carta superior de tu biblioteca. Si es una carta de criatura Trasgo, puedes lanzarla hasta el final de tu próximo turno.'
  });

  setCard('c35_sting_dagger', {
    legendary: true,
    mech: {
      stingUntap35: true,
      l87StingFirstStrike: true,
      equip: { cost: '2', p: 1, t: 1, kw: ['haste'] }
    },
    tx: 'La criatura equipada obtiene +1/+1 y tiene prisa. Al comienzo de cada combate, endereza la criatura equipada. Tiene primer golpe mientras bloquee o sea bloqueada por un Trasgo u Orco. Equipar {2}.'
  });

  setCard('c35_agathas_cauldron', {
    legendary: true,
    mech: { l87Cauldron: true },
    tx: 'Puedes gastar maná como si fuera de cualquier color para activar habilidades de criaturas que controlas. Las criaturas que controlas con contadores +1/+1 tienen todas las habilidades activadas de las cartas de criatura exiliadas con ella. {T}: Exilia la carta objetivo de un cementerio; si es criatura, pon un contador +1/+1 sobre una criatura objetivo que controlas.'
  });

  setCard('mox41b_marvin_murderous_mimic', {
    legendary: true,
    mech: { l87Marvin: true }
  });

  setCard('mox41b_c19_howlsquad_heavy', {
    types: ['Trasgo', 'Mercenario'],
    upkeep: undefined,
    mech: {
      lord: { sub: 'Trasgo', p: 0, t: 0, kw: 'haste' },
      static: { speedStart: true },
      l87Howlsquad: true
    },
    tx: '¡Enciendan sus motores! Los otros Trasgos que controlas tienen prisa. Al comienzo del combate en tu turno, crea un Trasgo rojo 1/1 que ataca este combate si puede. Velocidad máxima — {T}: Agrega {F} por cada Trasgo que controlas.'
  });

  /* ── C20 · Loki (primeras 5) ── */
  setCard('c1_061', {
    cardTypes: ['creature'],
    kw: ['lifelink'],
    mech: {
      abilities: [{ label: '3N: 1 daño a cada oponente', cost: '3N', ops: [{ k: 'mech', a: 'l87EnforcersPing' }] }]
    }
  });

  setCard('c1_031', {
    kw: ['flying'],
    mech: { l87Octobot: true }
  });

  setCard('c1_090', {
    legendary: true,
    cardTypes: ['creature']
  });

  setCard('mox41b_alchemax_slayer_bots', {
    types: ['Robot', 'Villano'],
    etb: [{ k: 'mech', a: 'l87SlayerBots' }]
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
