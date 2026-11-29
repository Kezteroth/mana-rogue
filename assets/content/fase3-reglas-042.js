/* v0.2.42 Fase 3 (Lote 1) — Correcciones de reglas verificadas bajo CR 2026-11-06.
 * Cargar en assets/index.html inmediatamente después de content/fase2-alias-042.js.
 *
 * Correcciones aplicadas (y propagadas automáticamente a cualquier alias de Fase 2):
 *   1. c35_anduril (Andúril, Flame of the West):
 *        - Registra la ficha oficial tok_spirit_11_w (Espíritu 1/1 blanco con volar).
 *        - Crea 2 Espíritus 1/1 blancos con volar; entran girados y atacando solo si la criatura
 *          equipada es legendaria (conectado con eqAttackTappedIfLegendary en engine-c8-c19-035.js).
 *   2. mox41b_c19_goblin_bombardment (+ alias mox41b_c20_goblin_bombardment / c35_goblin_bombardment):
 *        - Elimina la restricción artificial oncePerTurn.
 *        - Habilita objetivo 'any' (cualquier criatura o jugador, CR 115.4) y texto oficial.
 *   3. mox41b_c19_goblin_grenade (Goblin Grenade):
 *        - Restringe el coste adicional de sacrificio estrictamente a subtipo Trasgo ({ sub: 'Trasgo' }).
 */
(function (MR) {
  'use strict';

  const C = MR.CARDS || {};

  // 1. Ficha oficial de Espíritu 1/1 blanco con volar para Andúril
  if (!C.tok_spirit_11_w) {
    C.tok_spirit_11_w = {
      id: 'tok_spirit_11_w',
      name: 'Espíritu',
      cost: '',
      el: 'S',
      type: 'creature',
      cardTypes: ['creature'],
      sub: 'Espíritu',
      types: ['Espíritu'],
      p: 1,
      t: 1,
      kw: ['flying'],
      r: 0,
      token: true,
      g: '👻',
      tx: 'Volar.',
      faceImage: 'art/cards/official-expansions/b3t_spirit.webp',
      img: 'art/cards/official-expansions/b3t_spirit.webp'
    };
  }

  // 2. Corregir c35_anduril (Andúril, Flame of the West)
  if (C.c35_anduril) {
    const a = C.c35_anduril;
    a.mech = Object.assign({}, a.mech || {}, {
      eqAttackTok: 'tok_spirit_11_w',
      eqAttackN: 2,
      eqAttackTappedIfLegendary: true
    });
    a.tx = 'La criatura equipada obtiene +3/+1. Siempre que la criatura equipada ataque, crea dos fichas de criatura Espíritu blancas 1/1 con la habilidad de volar. Si esa criatura es legendaria, en vez de eso, crea esas fichas giradas y atacando.';
    a.text = a.tx;
  }

  // 3. Corregir Goblin Bombardment (identidad canónica + sus impresiones alias)
  const bombIds = ['mox41b_c19_goblin_bombardment', 'mox41b_c20_goblin_bombardment', 'c35_goblin_bombardment'];
  for (const id of bombIds) {
    const d = C[id];
    if (!d) continue;
    d.mech = Object.assign({}, d.mech || {}, {
      act: [
        {
          cost: '0',
          c35NeedCreature: true,
          target: 'any',
          label: 'Sacrificar criatura: 1 daño a cualquier objetivo',
          ops: [{ k: 'mech', a: 'c35BombardSac' }]
        }
      ]
    });
    d.tx = 'Sacrificar una criatura: Goblin Bombardment hace 1 punto de daño a cualquier objetivo.';
    d.text = d.tx;
  }

  // 4. Corregir Goblin Grenade (sacrificio adicional restringido a subtipo Trasgo)
  if (C.mox41b_c19_goblin_grenade) {
    const g = C.mox41b_c19_goblin_grenade;
    g.mech = Object.assign({}, g.mech || {}, {
      add: [{ sac: { sub: 'Trasgo' } }]
    });
    g.tx = 'Como coste adicional para lanzar este hechizo, sacrifica un Trasgo. Goblin Grenade hace 5 puntos de daño a cualquier objetivo.';
    g.text = g.tx;
  }

  MR.FASE3_LOTE1_APPLIED = true;
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
