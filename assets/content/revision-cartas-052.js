/* Reglas contrastadas con el arte impreso en la v0.2.52. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const op = a => ({ k: 'revision', a });
  const token = (id, n) => ({ k: 'token', id, n });
  const text = (id, value) => { C[id].text = C[id].tx = value; };
  const effects = {
    mox41_grand_crescendo: 'citizens52', mox41b_second_harvest: 'harvest52',
    mox41_giant_opportunity: 'giant52', mox41_bumi_s_feast_lecture: 'earthbend52'
  };
  for (const [id, a] of Object.entries(effects)) C[id].fx = [op(a)];
  C.mox41_rootborn_defenses.fx = [op('populate52'), { k: 'pump', w: 'own', p: 0, t: 0, kw: ['indestructible'] }];
  C.mox41_c8_nurturing_bristleback.etb = [token('token_dinosaur_plain33', 1)];
  text('mox41_c8_nurturing_bristleback', 'Al entrar, crea una ficha de Dinosaurio verde 3/3. Ciclo de Bosque {2}.');
  for (const id of ['mox41_c8_nurturing_bristleback', 'b1_fin_173']) {
    C[id].typeCycle = { cost: '2', types: ['Forest'], label: 'Ciclo de Bosque' };
  }
  C.mox41_c12_dwarven_reinforcements.foretell52 = '1F';
  text('mox41_c12_dwarven_reinforcements', 'Crea dos fichas de Enano Berserker rojas 2/1. Profetizar {1}{R}.');
  Object.assign(C.c35t_dwarf21, {
    cost: '', name: 'Enano Berserker', sub: 'Enano Berserker', types: ['Enano', 'Berserker'],
    tx: 'Ficha de Enano Berserker roja 2/1.', faceKind: 'official',
    printing: { set: 'TKHM', number: '12' }, sourceUrl: 'https://scryfall.com/card/tkhm/12/dwarf-berserker'
  });

  const halsin = C.mox41_c15_halsin_emerald_archdruid;
  halsin.p = 2;
  delete halsin.etb;
  halsin.mech.act = [{ cost: '1', target: 'own_token', label: '{1}: convertir ficha en Oso 4/4', ops: [op('halsin52')] }];
  text(halsin.id, 'Hasta el final del turno, la ficha objetivo que controlas es también una criatura Oso verde con fuerza y resistencia base 4/4.');

  const took = C.mox41_c15_peregrin_took;
  delete took.etb;
  took.mech.act = [{ cost: '0', foods52: 3, foodResult52: 'draw', label: 'Sacrificar tres Comidas: roba una carta', ops: [] }];
  text(took.id, 'Cuando se crearían fichas bajo tu control, crea esas fichas y una Comida adicional. Sacrifica tres Comidas: roba una carta.');

  const goose = C.mox41_c15_gilded_goose;
  delete goose.mech.mana;
  goose.mech.act = [
    { cost: '1V', tap: true, label: '{1}{G} y girar: crea una Comida', ops: [token('bt_food', 1)] },
    { cost: '0', tap: true, foods52: 1, foodResult52: 'mana', isMana: true, label: 'Girar y sacrificar una Comida: agrega un maná de cualquier color', ops: [] }
  ];
  text(goose.id, 'Vuela. Al entrar crea una Comida. {1}{G}, girar: crea una Comida. Girar y sacrificar una Comida: agrega un maná de cualquier color.');

  C.c35_horn_of_gondor.mech.act[0].ops = [op('horn52')];
  text('c35_horn_of_gondor', 'Al entrar, crea un Humano Soldado blanco 1/1. {3}, girar: crea un Humano Soldado blanco 1/1 por cada Humano que controlas.');
  C.mox41b_battle_cry_goblin.mech.pack52 = true;
  C.mox41b_battle_cry_goblin.atk = [op('pack52')];
  delete C.mox41b_c19_general_kreat_the_boltbringer.atk;
  C.mox41b_c19_general_kreat_the_boltbringer.mech.kreat52 = true;
  text('mox41b_c19_general_kreat_the_boltbringer', 'Cuando uno o más Trasgos que controlas atacan, crea un Trasgo rojo 1/1 girado y atacando. Cuando otra criatura entre bajo tu control, hace 1 daño a cada oponente.');
  C.mox41b_c21_dread_summons.mech = { ...C.mox41b_c21_dread_summons.mech, x: true };
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
