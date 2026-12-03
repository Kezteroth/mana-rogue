/* Ajustes de definiciones para el Lote v0.2.84 (cierre C15 Beorn + 13 primeras de C16 Ashling, 50 cartas). */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* Ficha Shapeshifter de Springleaf Parade: tiene cambiaformas real (changeling). */
  patch('mox41_tok_shapeshifter', d => {
    d.changeling = true;
    d.tx = 'Cambiaformas (esta carta es de todos los tipos de criatura).';
    d.text = d.tx;
  });

  /* 9. Night of the Sweets' Revenge: ETB Food; tus Comidas tienen "{T}: Agrega {V}"; {5}{V}{V}, Sacrificar: +X/+X (como conjuro). */
  patch('mox41_c15_night_of_the_sweets_revenge', d => {
    d.etb = [{ k: 'token', id: 'bt_food', n: 1 }];
    d.mech = Object.assign({}, d.mech, { l84SweetsRevenge: true });
    delete d.mech.static;
    d.tx = 'Al entrar, crea una ficha de Comida. Las Comidas que controlas tienen "{T}: Agrega {V}". {5}{V}{V}, sacrificar este encantamiento: las criaturas que controlas obtienen +X/+X hasta el final del turno, donde X es la cantidad de Comidas que controlas. Activa esto solo como un conjuro.';
    d.text = d.tx;
  });

  /* 10. Welcome to Sweettooth: Saga (I: Humano 1/1; II: Comida; III: 1 + Comidas contadores +1/+1 en criatura propia objetivo). */
  patch('mox41_c15_welcome_to_sweettooth', d => {
    d.sub = 'Saga';
    d.types = ['Saga'];
    d.etb = [];
    d.mech = Object.assign({}, d.mech, {
      saga: [
        [{ k: 'token', id: 'bt_human', n: 1 }],
        [{ k: 'token', id: 'bt_food', n: 1 }],
        [{ k: 'mech', a: 'l84SweettoothCh3' }]
      ]
    });
    d.tx = 'Saga — I: Crea una ficha de criatura Humano blanca 1/1. II: Crea una ficha de Comida. III: Pon X contadores +1/+1 sobre una criatura objetivo que controlas, donde X es 1 más la cantidad de Comidas que controlas.';
    d.text = d.tx;
  });

  /* 11. Honored Dreyleader: ETB +1/+1 por cada otra Ardilla o Comida (sin contar doble si es ambos); disparo en cola respetando blanked. */
  patch('mox41_honored_dreyleader', d => {
    d.etb = [{ k: 'mech', a: 'l84DreyleaderEtb' }];
    d.mech = Object.assign({}, d.mech, { l84Dreyleader: true });
    delete d.mech.dreyleader35;
  });

  /* 12. Quina, Qu Gourmet: reemplazo +1 ficha Rana 1/1 verde incluso si entra Rana; {2}, sacrificar una Rana (coste): +1/+1. */
  patch('mox41_quina_qu_gourmet', d => {
    d.mech = Object.assign({}, d.mech, { l84Quina: true });
    delete d.mech.quina35;
    delete d.mech.act;
    d.tx = 'Si se fueran a crear una o más fichas bajo tu control, en vez de eso se crean esas fichas más una ficha de criatura Rana verde 1/1. {2}, sacrificar una Rana: pon un contador +1/+1 sobre Quina.';
    d.text = d.tx;
  });

  /* 13. Unlucky Cabbage Merchant: solo al sacrificar una Comida, "puedes" buscar básica girada y luego poner UCM en biblioteca antes de barajar. */
  patch('mox41_unlucky_cabbage_merchant', d => {
    d.mech = Object.assign({}, d.mech, { l84UnluckyCabbage: true });
    delete d.mech.unluckyCabbage35;
    d.tx = 'Siempre que sacrifiques una Comida, puedes buscar en tu biblioteca una carta de tierra básica, ponerla en el campo girada y luego poner esta criatura en la biblioteca de su propietario y barajar.';
    d.text = d.tx;
  });

  /* 20. Return of the Wildspeaker: instantáneo modal exacto (+3/+3 a no Humanos o robar por fuerza máxima de no Humanos). */
  patch('mox41_c15_return_of_the_wildspeaker', d => {
    d.fx = [{ k: 'mech', a: 'l76WildspeakerDraw' }];
    d.col = Object.assign({}, d.col, {
      modes: [
        { label: 'Robar cartas igual a la mayor fuerza entre criaturas no Humano que controlas', ops: [{ k: 'mech', a: 'l76WildspeakerDraw' }], score: 12 },
        { label: 'Las criaturas no Humano que controlas obtienen +3/+3 hasta el final del turno', ops: [{ k: 'mech', a: 'l76WildspeakerPump' }], score: 10 }
      ]
    });
    d.tx = 'Elige uno — • Roba una cantidad de cartas igual a la fuerza más alta entre las criaturas que no sean Humano que controlas. • Las criaturas que no sean Humano que controlas obtienen +3/+3 hasta el final del turno.';
    d.text = d.tx;
  });

  /* 22. Craterhoof Behemoth: prisa propia y ETB con kw: ['trample'] en array real. */
  patch('mox41_c15_craterhoof_behemoth', d => {
    d.etb = [{ k: 'mech', a: 'l84Craterhoof' }];
  });

  /* 23. Ayula, Queen Among Bears: el modo 1 permite cualquier Oso objetivo (propio o rival). */
  patch('b2_verde_23', d => {
    if (d.b2 && Array.isArray(d.b2.on) && d.b2.on[0] && d.b2.on[0].ops && d.b2.on[0].ops[0] && Array.isArray(d.b2.on[0].ops[0].options)) {
      d.b2 = Object.assign({}, d.b2);
      d.b2.on = d.b2.on.map((trig, ti) => ti !== 0 ? trig : Object.assign({}, trig, {
        ops: trig.ops.map((op, oi) => oi !== 0 ? op : Object.assign({}, op, {
          options: op.options.map((opt, ki) => ki === 0 ? Object.assign({}, opt, { tg: { s: 'c', f: { sub: 'Oso' } } }) : opt)
        }))
      }));
    }
  });

  /* 24. Jaheira, Friend of the Forest: respeta blanked en Jaheira y en las fichas. */
  patch('mox41_jaheira_friend_of_the_forest', d => {
    d.mech = Object.assign({}, d.mech, { l84Jaheira: true });
    delete d.mech.jaheiraTokensMana;
  });

  /* 25. Owlbear Cub: Mama's Coming — si el jugador defensor controla 8+ tierras, mira top 8, pon criatura girada y atacando, resto al fondo al azar. */
  patch('mox41_c15_owlbear_cub', d => {
    d.atk = [{ k: 'mech', a: 'l84OwlbearCub' }];
    d.tx = 'Siempre que esta criatura ataque a un jugador que controla ocho o más tierras, mira las ocho primeras cartas de tu biblioteca. Puedes poner una carta de criatura de entre ellas en el campo de batalla girada y atacando a ese jugador. Pon el resto en el fondo de tu biblioteca en orden aleatorio.';
    d.text = d.tx;
  });

  /* 26. Delighted Halfling: {T}: {C} o cualquier color para legendarios haciéndolos incontrarrestables. */
  patch('mox41_c15_delighted_halfling', d => {
    d.mech = { delightedHalfling76: true };
    d.tx = '{T}: Agrega {C}. {T}: Agrega un maná de cualquier color. Gasta este maná solo para lanzar un hechizo legendario, y ese hechizo no puede ser contrarrestado.';
    d.text = d.tx;
  });

  /* 27. Spider-Ham, Peter Porker: respeta blanked y lista de 18 tipos de animales. */
  patch('mox41_spider_ham_peter_porker', d => {
    d.mech = Object.assign({}, d.mech, { l84SpiderHam: true });
    delete d.mech.spiderHamLord;
  });

  /* 28. The Cabbage Merchant: trigger no-criatura rival (no copias), daño de combate -> sacrifica una Comida, girar 2 Comidas -> 1 maná de cualquier color. */
  patch('mox41_the_cabbage_merchant', d => {
    d.mech = Object.assign({}, d.mech, { l84CabbageMerchant: true });
    delete d.mech.cabbageMerchant35;
    delete d.mech.act;
    d.tx = 'Siempre que un oponente lance un hechizo que no sea de criatura, crea una ficha de Comida. Siempre que una o más criaturas te hagan daño de combate, sacrifica una Comida. Girar dos Comidas enderezadas que controlas: agrega un maná de cualquier color.';
    d.text = d.tx;
  });

  /* 29. Michelangelo, the Heart: al comienzo de tu segunda fase principal si atacaste este turno, +1/+1 en criatura propia objetivo y crea Comida. */
  patch('mox41_michelangelo_the_heart', d => {
    d.mech = Object.assign({}, d.mech, { l84Michelangelo: true });
    delete d.mech.michelangelo35;
    d.tx = 'Al comienzo de tu segunda fase principal, si atacaste este turno, pon un contador +1/+1 sobre una criatura objetivo que controlas y crea una ficha de Comida.';
    d.text = d.tx;
  });

  /* 30. The Earth King: legendario; busca hasta X tierras básicas giradas donde X es atacantes con fuerza 4+, respeta blanked. */
  patch('mox41_c15_the_earth_king', d => {
    d.legendary = true;
    d.mech = Object.assign({}, d.mech, { l84EarthKing: true });
    delete d.mech.earthKing35;
    d.tx = 'Al entrar, crea una ficha de criatura Oso verde 4/4. Siempre que una o más criaturas que controlas con fuerza de 4 o más ataquen, busca en tu biblioteca hasta esa cantidad de cartas de tierra básica, ponlas en el campo giradas y luego baraja.';
    d.text = d.tx;
  });

  /* 31. Springleaf Parade: ficha Cambiaformas con changeling y maná de cualquier color para tus fichas de criatura (respeta blanked). */
  patch('mox41_springleaf_parade', d => {
    d.mech = Object.assign({}, d.mech, { l84SpringleafParade: true });
    delete d.mech.springleafParade35;
  });

  /* 32. Mutagen Man, Living Ooze: reducción {1} a habilidades activadas de fichas de artefacto (respeta blanked). */
  patch('mox41b_mutagen_man_living_ooze', d => {
    d.mech = Object.assign({}, d.mech, { l84MutagenDiscount: true });
    delete d.mech.mutagenDiscount35;
  });

  /* 33. Ninja Pizza: 2.ª main fase -> Comida; tus Comidas tienen "{T}, sacrificar este artefacto: agrega 1 maná de cualquier color". */
  patch('mox41_ninja_pizza', d => {
    d.mech = Object.assign({}, d.mech, { l84NinjaPizza: true });
    delete d.mech.ninjaPizza35;
    d.tx = 'Al comienzo de tu segunda fase principal, crea una ficha de Comida. Los artefactos que controlas tienen "{T}, sacrificar este artefacto: Agrega un maná de cualquier color" si son Comidas.';
    d.text = d.tx;
  });

  /* 34. Vastlands Scavenger // Bind to Life: moler 7 y permitir elegir qué criatura molida poner en el campo de batalla. */
  patch('mox41_prep_bind_to_life', d => {
    d.fx = [{ k: 'mech', a: 'l84BindToLife' }];
    d.tx = 'Muele siete cartas. Luego pon una carta de criatura de entre ellas en el campo de batalla.';
    d.text = d.tx;
  });

  /* 35. Heroic Feast: disparo en pila, elige hasta X criaturas propias objetivo (respeta velo y blanked). */
  patch('mox41_heroic_feast', d => {
    d.mech = Object.assign({}, d.mech, { l84HeroicFeast: true });
    delete d.mech.heroicFeast35;
  });

  /* 38. Ashnod's Altar: sacrificar cualquier criatura propia como coste (incluso con velo) para agregar {C}{C}, respeta blanked. */
  patch('mox41b_ashnod_s_altar', d => {
    d.mech = Object.assign({}, d.mech, { l84AshnodAltar: true });
    delete d.mech.act;
    d.tx = 'Sacrificar una criatura: agrega {C}{C}.';
    d.text = d.tx;
  });

  /* 40. Shriekmaw: Inspirar temor (Fear via static.fear), Evocar {1}{N}, destruir criatura objetivo no artefacto y no negra. */
  patch('mox41b_c16_shriekmaw', d => {
    d.kw = [];
    d.etb = [{ k: 'mech', a: 'l84ShriekmawEtb' }];
    d.mech = Object.assign({}, d.mech, { evoke: { cost: '1N' }, static: { fear: true }, l84Shriekmaw: true });
    d.tx = 'Inspirar temor (solo puede ser bloqueada por criaturas artefacto y/o negras). Cuando entre al campo, destruye la criatura objetivo que no sea artefacto ni negra. Evocar {1}{N}.';
    d.text = d.tx;
  });

  /* 41. Leafkin Avenger: {T}: X veces {V} reales por criaturas con fuerza 4+; {7}{F}: elige jugador y hazle daño = fuerza de esta criatura. */
  patch('mox41b_leafkin_avenger', d => {
    d.mech = Object.assign({}, d.mech, { l84LeafkinAvenger: true });
    delete d.mech.leafkinAvenger35;
    delete d.mech.act;
    d.tx = '{T}: Agrega {V} por cada criatura que controlas con fuerza de 4 o más. {7}{F}: Esta criatura hace una cantidad de daño igual a su fuerza al jugador objetivo.';
    d.text = d.tx;
  });

  /* 42. Chandra's Embercat: {T}: {F} solo para hechizos Elemental. */
  patch('mox41b_chandra_s_embercat', d => {
    d.mech = { mana: { colors: 'F', n: 1, for: { sub: 'Elemental' } } };
    d.tx = '{T}: Agrega {F}. Gasta este maná solo para lanzar un hechizo de Elemental.';
    d.text = d.tx;
  });

  /* 43. Leafkin Druid: {T}: {V} o {V}{V} si controlas 4+ criaturas (reales), respeta blanked. */
  patch('mox41b_leafkin_druid', d => {
    d.mech = { l84LeafkinDruid: true };
    delete d.mech.leafkinDruid35;
    delete d.mech.deviceMana;
    d.tx = '{T}: Agrega {V}. Si controlas cuatro o más criaturas, en vez de eso agrega {V}{V}.';
    d.text = d.tx;
  });

  /* 44. Risen Reef: dispara al entrar él mismo u otro Elemental; mira top 1 (sin robar), tierra al campo girada o carta a la mano. */
  patch('c35_risen_reef', d => {
    d.mech = Object.assign({}, d.mech, { l84RisenReef: true });
    delete d.mech.risenReef35;
    d.tx = 'Siempre que esta criatura u otro Elemental que controlas entre al campo de batalla, mira la primera carta de tu biblioteca. Si es una carta de tierra, puedes ponerla en el campo de batalla girada. Si no la pones en el campo de batalla, ponla en tu mano.';
    d.text = d.tx;
  });

  /* 45. Spitebellows: Evocar {1}{F}{F}; al abandonar el campo (LTB), 6 daños a la criatura objetivo. */
  patch('mox41b_c16_spitebellows', d => {
    d.etb = [];
    d.mech = Object.assign({}, d.mech, { evoke: { cost: '1FF' }, l84Spitebellows: true });
    d.tx = 'Cuando esta criatura abandone el campo de batalla, hace 6 puntos de daño a la criatura objetivo. Evocar {1}{F}{F}.';
    d.text = d.tx;
  });

  /* 49. Catalyst Elemental: sacrificar como coste y respetar blanked. */
  patch('mox41b_catalyst_elemental', d => {
    d.mech = Object.assign({}, d.mech, { l84Catalyst: true });
    delete d.mech.act;
  });

  /* 50. Earth-Cult Elemental: usa this.random() y cada jugador afectado elige qué permanente(s) sacrificar. */
  patch('mox41b_earth_cult_elemental', d => {
    d.etb = [{ k: 'mech', a: 'l84EarthCult' }];
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
