/* Ajustes de definiciones para el Lote v0.2.85 (cierre C16 Ashling + 13 primeras de C17 Thranduil, 50 cartas). */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 1. Hivespine Wolverine: ETB modal con 3 modos (+1/+1 propia, lucha con ficha criatura, destruir artefacto/encantamiento). */
  patch('mox41b_hivespine_wolverine', d => {
    d.etb = [{ k: 'mech', a: 'l85Hivespine' }];
    d.tx = 'Al entrar al campo de batalla, elige uno — • Pon un contador +1/+1 sobre la criatura objetivo que controlas. • Esta criatura lucha contra la ficha de criatura objetivo. • Destruye el artefacto o encantamiento objetivo.';
    d.text = d.tx;
  });

  /* 3. Shinestriker: Vuela, Vívido — cuenta colores solo entre permanentes que controlas (tierras son incoloras). */
  patch('mox41b_shinestriker', d => {
    d.etb = [{ k: 'mech', a: 'l85Shinestriker' }];
  });

  /* 6. Eclipsed Realms: elige uno de los 8 tipos Lorwyn al entrar; {T}:{C} o {T}: cualquier color solo para el tipo elegido. */
  patch('mox41b_eclipsed_realms', d => {
    d.mech = Object.assign({}, d.mech, { mana: 'C', l85EclipsedRealms: true });
    d.tx = 'Al entrar, elige Elemental, Elfo, Hada, Gigante, Trasgo, Kithkin, Tritón o Puebloarbóreo. {T}: Agrega {C}. {T}: Agrega un maná de cualquier color, solo para lanzar un hechizo del tipo elegido o activar una habilidad de una fuente del tipo elegido.';
    d.text = d.tx;
  });

  /* 7. Kulrath Zealot: Ciclo de tierra básica {1}{F} + ETB impulso hasta final del próximo turno. */
  patch('mox41b_kulrath_zealot', d => {
    d.col = Object.assign({}, d.col, { landcycle: true });
    d.mech = Object.assign({}, d.mech, { l85LandcycleCost: { g: 1, c: ['F'] } });
  });

  /* 8. Twinflame Travelers: duplica habilidades disparadas de otros Elementales que controlas (ETB, ataque, muerte), respeta blanked. */
  patch('mox41b_twinflame_travelers', d => {
    d.mech = Object.assign({}, d.mech, { l85Twinflame: true });
    delete d.mech.twinflameTravelers35;
  });

  /* 10. Animar, Soul of Elements: legendaria, protección contra blanco y negro, contador al lanzar criatura, descuento por contadores. */
  patch('c35_animar', d => {
    d.legendary = true;
    d.mech = Object.assign({}, d.mech, { l85Animar: true });
    delete d.mech.animar35;
    d.tx = 'Protección contra blanco y contra negro. Siempre que lances un hechizo de criatura, pon un contador +1/+1 sobre Animar. Los hechizos de criatura que lances cuestan {1} menos por cada contador +1/+1 sobre Animar.';
    d.text = d.tx;
  });

  /* 11. Herald's Horn: elimina el scry espurio duplicado en mantenimiento (conserva heraldsHorn34). */
  patch('c35_heralds_horn_e', d => {
    d.upkeep = [];
  });

  /* 12. Cavalier of Flame: ETB descartar cualquier número de cartas y robar esa cantidad; {1}{F}: +1/+0 y prisa; muerte = tierras en cementerio. */
  patch('mox41b_cavalier_of_flame', d => {
    d.etb = [{ k: 'mech', a: 'l85CavFlameEtb' }];
    d.mech = Object.assign({}, d.mech, { l85CavFlame: true });
    delete d.mech.act;
  });

  /* 13. Cavalier of Thorns: ETB revela 5, elige tierra al campo; al morir puedes exiliarlo y poner otra carta del cementerio arriba de biblioteca. */
  patch('mox41b_cavalier_of_thorns', d => {
    d.etb = [{ k: 'mech', a: 'l85CavThornsEtb' }];
    d.dies = [{ k: 'mech', a: 'l85CavThornsDies' }];
  });

  /* 14. Omnath, Locus of the Roil: legendaria; ETB daños = Elementales a cualquier objetivo; landfall +1/+1 en Elemental y roba si 8+ tierras. */
  patch('c35_omnath_roil', d => {
    d.legendary = true;
    d.etb = [{ k: 'mech', a: 'l85OmnathRoilEtb' }];
    d.mech = Object.assign({}, d.mech, { l85OmnathRoil: true });
    d.tx = 'Cuando Omnath entre, hace daño a cualquier objetivo igual al número de Elementales que controlas. Aterrizaje — Siempre que una tierra bajo tu control entre, pon un contador +1/+1 sobre un Elemental objetivo que controlas. Si controlas ocho o más tierras, roba una carta.';
    d.text = d.tx;
  });

  /* 15. Yarok, the Desecrated: duplica todos los disparadores de entrada causados por permanentes que entran bajo tu control (respeta blanked). */
  patch('mox41b_yarok_the_desecrated', d => {
    d.mech = Object.assign({}, d.mech, { l85Yarok: true });
    delete d.mech.yarok35;
  });

  /* 17. Kindred Summons: elige un tipo de criatura, revela hasta X criaturas de ese tipo y ponlas en el campo, baraja el resto reveladas. */
  patch('mox41b_c16_kindred_summons', d => {
    d.fx = [{ k: 'mech', a: 'l85KindredSummons' }];
  });

  /* 18. Bane of Progress: destruye artefactos y encantamientos respetando indestructible y gana +1/+1 solo por los realmente destruidos. */
  patch('mox41b_bane_of_progress', d => {
    d.etb = [{ k: 'mech', a: 'l85BaneOfProgress' }];
  });

  /* 19. Greater Good: sacrifica como coste (incluso con velo), roba igual a la fuerza y descarta 3 cartas. */
  patch('mox41b_greater_good', d => {
    d.mech = Object.assign({}, d.mech, { l85GreaterGood: true });
    delete d.mech.act;
  });

  /* 20. Greenwarden of Murasa: ETB opcional devolver carta del cementerio; al morir exilio opcional para devolver otra. */
  patch('mox41b_greenwarden_of_murasa', d => {
    d.etb = [{ k: 'mech', a: 'l85GreenwardenEtb' }];
    d.dies = [{ k: 'mech', a: 'l85GreenwardenDies' }];
  });

  /* 21. Omnath, Locus of Rage: legendaria; sin ETB; landfall crea token_elemental_55_rg 5/5; muerte de Elemental -> 3 daños a cualquier objetivo. */
  patch('c35_omnath_rage', d => {
    d.legendary = true;
    d.etb = [];
    d.mech = Object.assign({}, d.mech, { l85OmnathRage: true });
    delete d.mech.landfallTok35;
    d.tx = 'Aterrizaje — Siempre que una tierra bajo tu control entre al campo de batalla, crea una ficha de criatura Elemental roja y verde 5/5. Siempre que Omnath u otro Elemental que controlas muera, Omnath hace 3 puntos de daño a cualquier objetivo.';
    d.text = d.tx;
  });

  /* 22. Maelstrom Wanderer: tus criaturas tienen prisa (respeta blanked); Cascada x2 al lanzar incluyendo hechizos con objetivo. */
  patch('mox41b_maelstrom_wanderer', d => {
    d.mech = Object.assign({}, d.mech, { l85Maelstrom: true });
    delete d.mech.cascadeN;
    delete d.mech.static;
  });

  /* 23. Semblance Anvil: Estampar carta no tierra de mano al entrar; reduce {2} a hechizos que compartan tipo de carta (respeta blanked). */
  patch('c35_semblance_anvil', d => {
    d.etb = [{ k: 'mech', a: 'l85SemblanceImprint' }];
    d.mech = Object.assign({}, d.mech, { l85SemblanceAnvil: true });
    delete d.mech.creatureDiscount35;
    d.tx = 'Estampar — Al entrar, puedes exiliar una carta de tu mano que no sea tierra. Los hechizos que lances que compartan algún tipo de carta con la carta exiliada te cuestan {2} menos.';
    d.text = d.tx;
  });

  /* 24. Horde of Notions: legendaria; sin ETB; {S}{M}{N}{F}{V}: puedes lanzar carta Elemental de tu cementerio sin pagar su coste. */
  patch('c35_horde_notions', d => {
    d.legendary = true;
    d.etb = [];
    d.mech = Object.assign({}, d.mech, { l85HordeNotions: true });
    d.tx = 'Vigilancia, arrollar, prisa. {S}{M}{N}{F}{V}: Puedes lanzar la carta de Elemental objetivo de tu cementerio sin pagar su coste de maná.';
    d.text = d.tx;
  });

  /* 25. Primal Beyond: al entrar revela Elemental de mano o entra girada; {T}:{C} o cualquier color solo para Elemental o habilidad de Elemental. */
  patch('c35_bane_progress', d => {
    d.mech = Object.assign({}, d.mech, { mana: 'C', l85PrimalBeyond: true });
    d.tx = 'Al entrar, puedes revelar una carta de Elemental de tu mano; si no lo haces, entra girada. {T}: Agrega {C}. {T}: Agrega un maná de cualquier color, solo para lanzar un hechizo de Elemental o activar una habilidad de un Elemental.';
    d.text = d.tx;
  });

  /* 26. Descendants' Path: reutiliza motor ya auditado descendantsPath57 (evitando ancestro duplicado). */
  patch('mox41b_c16_descendants_path', d => {
    d.upkeep = [];
    d.mech = { descendantsPath57: true };
  });

  /* 27. Tyrant of Discord: comprueba playerHexproof, comete crimen, usa this.random() sin límite artificial. */
  patch('mox41b_tyrant_of_discord', d => {
    d.etb = [{ k: 'mech', a: 'l85TyrantDiscord' }];
  });

  /* 28. Heartless Summoning: tus criaturas -1/-1 y hechizos de criatura -{2} respetando blanked. */
  patch('mox41b_heartless_summoning', d => {
    d.mech = Object.assign({}, d.mech, { l85Heartless: true });
    delete d.mech.creatureDiscount35;
    delete d.mech.static;
  });

  /* 29. Titan of Industry: alcance, arrollar y ETB elige dos modos distintos entre los cuatro oficiales (incl. contador escudo). */
  patch('mox41b_titan_of_industry', d => {
    d.etb = [{ k: 'mech', a: 'l85TitanIndustry' }];
  });

  /* 30. Eirdu // Isilu: Convocar real con criaturas propias (frontal), transformación opcional en 1.ª main, Persistir en trasera. */
  patch('mox41b_eirdu_carrier_of_dawn', d => {
    d.mech = Object.assign({}, d.mech, { l85Eirdu: true });
    delete d.mech.eirduConvoke35;
  });

  /* 31. Ashling, Rekindled // Ashling, Rimebound: 1/3 Hechicero -> transformación por {M} a Rimebound (2 manás para MV 4+) y vuelta por {F}. */
  patch('mox41b_c16_ashling_rekindled', d => {
    d.legendary = true;
    d.p = 1;
    d.t = 3;
    d.etb = [{ k: 'mech', a: 'l85AshlingRekindledTrig' }];
    d.mech = Object.assign({}, d.mech, { l85AshlingRekindled: true });
    delete d.mech.mana;
    d.tx = 'Siempre que entre o se transforme en Ashling, Rekindled, puedes descartar una carta y si lo haces robar una carta. Al comienzo de tu primera fase principal, puedes pagar {M} para transformarla en Ashling, Rimebound ({F} para volver). En su cara posterior agrega 2 manás de un color solo para hechizos de coste 4 o más.';
    d.text = d.tx;
  });

  /* 33. Mass of Mysteries: comienzo de tu combate otro Elemental propio objetivo gana Miríada hasta fin de turno. */
  patch('mox41b_mass_of_mysteries', d => {
    d.mech = Object.assign({}, d.mech, { l85MassMysteries: true });
  });

  /* 34. Jubilation: ETB +2/+2 y arrollar; Encore {7}{V}{V} desde el cementerio (como conjuro). */
  patch('mox41b_jubilation', d => {
    d.mech = Object.assign({}, d.mech, { l85Encore: '7VV' });
  });

  /* 35. Subterfuge: ETB criatura objetivo gana volar y robo de daño de combate; Encore {7}{M}{M} desde el cementerio. */
  patch('mox41b_subterfuge', d => {
    d.etb = [{ k: 'mech', a: 'l85SubterfugeEtb' }];
    d.mech = Object.assign({}, d.mech, { l85Encore: '7MM' });
  });

  /* 36. Sunderflock: {7}{M}{M}, reduce por el mayor MV entre tus Elementales, ETB solo si se lanzó devuelve no Elementales. */
  patch('mox41b_c16_sunderflock', d => {
    d.cost = '7MM';
    d.sub = 'Elemental';
    d.types = ['Elemental'];
    d.etb = [{ k: 'mech', a: 'l85SunderflockEtb' }];
    d.mech = Object.assign({}, d.mech, { l85Sunderflock: true });
    delete d.mech.affinitySub;
  });

  /* 40. Wood Elves: busca cualquier Bosque (básico o no básico) y lo pone en el campo ENDREZADO. */
  patch('mox41b_wood_elves', d => {
    d.etb = [{ k: 'mech', a: 'l85WoodElves' }];
  });

  /* 45. Celeborn the Wise: legendario; atacas con Elfos -> adivinar 1; cuando adivinas, +1/+1 por cada carta vista. */
  patch('mox41b_c17_celeborn_the_wise', d => {
    d.legendary = true;
    d.atk = [];
    d.mech = Object.assign({}, d.mech, { l85Celeborn: true });
  });

  /* 46. Lothlórien Lookout: al atacar adivina 1 usando el operador nativo scry. */
  patch('mox41b_c17_lothl_rien_lookout', d => {
    d.atk = [{ k: 'mech', a: 'scry', n: 1 }];
  });

  /* 48. Elvish Regrower: ETB devuelve una carta de permanente objetivo de tu cementerio a tu mano. */
  patch('mox41b_c17_elvish_regrower', d => {
    d.etb = [{ k: 'mech', a: 'l85ElvishRegrower' }];
  });

  /* 49. Dionus, Elvish Archdruid: legendario, sin ETB ni lord +1/+1; cuando un Elfo se gira en tu turno (1/turno) lo endereza y pone +1/+1. */
  patch('mox41b_c17_dionus_elvish_archdruid', d => {
    d.legendary = true;
    d.etb = [];
    d.mech = Object.assign({}, d.mech, { l85Dionus: true });
    delete d.mech.lord;
    d.tx = 'Los Elfos que controlas tienen "Siempre que esta criatura se gire durante tu turno, enderézala y pon un contador +1/+1 sobre ella. Esta habilidad solo se dispara una vez por turno."';
    d.text = d.tx;
  });

  /* 50. Ride the Shoopuf: aterrizaje +1/+1 en criatura propia objetivo (respeta velo y blanked); {5}{V}{V}: se convierte en Bestia 7/7 sin perder habilidades. */
  patch('mox41b_ride_the_shoopuf', d => {
    d.mech = Object.assign({}, d.mech, { l85Shoopuf: true });
    delete d.mech.shoopuf35;
    delete d.mech.act;
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
