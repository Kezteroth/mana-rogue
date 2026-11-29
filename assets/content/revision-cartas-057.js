/* Datos y correcciones de cartas auditadas en la v0.2.57 (12 restantes de C21 · Disa + 13 de C22 · Hulk). */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const op = (a, extra) => ({ k: 'mech', a, ...(extra || {}) });

  // 1. Necrogoyf: Demencia {1}{B}{B} real al exilio y mantenimiento en cola
  delete C.mox41b_c21_necrogoyf.mech.madness;
  delete C.mox41b_c21_necrogoyf.mech.necrogoyfUpkeep;
  Object.assign(C.mox41b_c21_necrogoyf.mech, { necrogoyf57: true, madness57: '1NN' });

  // 2. Disa the Restless: cobertura de Lhurgoyf contrarrestado y combate por instancia
  C.c21_disa.mech.disa57 = true;

  // 3. Coram, the Undertaker: +X/+0 en todos los turnos, solo cartas desde bibliotecas, 1 tierra y 1 hechizo
  delete C.c21_coram.mech.coramUndertaker;
  C.c21_coram.mech.coram57 = true;
  C.c21_coram.tx = C.c21_coram.text =
    'Coram obtiene +X/+0, donde X es la mayor fuerza entre las cartas de criatura en todos los cementerios. Cuando Coram ataca, cada jugador muele una carta. Durante tu turno, puedes jugar una tierra y lanzar un hechizo de entre las cartas en cementerios que fueron puestas ahí desde bibliotecas este turno.';

  // 4. Bloodbraid Challenger: Cascada opcional y Escapar exiliando 3 otras cartas elegidas
  delete C.c21_bloodbraid.mech.cascade;
  delete C.c21_bloodbraid.mech.escape;
  Object.assign(C.c21_bloodbraid.mech, { cascade57: 5, escape57: { cost: '3FV', exile: 3 } });

  // 5. Fanatic of Rhonas (+ ficha eternizada): color verde en manaSources y maná manual
  const fanText = '{T}: Agrega {G}. Feroz — {T}: Agrega {G}{G}{G}{G}. Activa solo si controlas una criatura con fuerza 4 o mayor. Eternizar {2}{G}{G}.';
  Object.assign(C.mox41b_c21_fanatic_of_rhonas, {
    tx: fanText, text: fanText,
    mech: { ...C.mox41b_c21_fanatic_of_rhonas.mech, mana: 'V', manaColors: 'V', fanaticRhonas35: true, fanatic57: true },
    col: {
      abilities: [{
        kind: 'floatFanatic57',
        label: 'Girar · Agrega {G} ({G}{G}{G}{G} si controlas fuerza 4+)',
        cost: '', tap: true, isMana: true
      }]
    }
  });
  Object.assign(C.c21t_fanatic_rhonas, {
    mech: { ...C.c21t_fanatic_rhonas.mech, mana: 'V', manaColors: 'V', fanaticRhonas35: true, fanatic57: true },
    col: {
      abilities: [{
        kind: 'floatFanatic57',
        label: 'Girar · Agrega {G} ({G}{G}{G}{G} si controlas fuerza 4+)',
        cost: '', tap: true, isMana: true
      }]
    }
  });

  // 6. Springheart Nantuko: Conceder {1}{G} y Aterrizaje con pago opcional para copiar la criatura encantada
  delete C.mox41b_c21_springheart_nantuko.mech.springheartNantuko;
  Object.assign(C.mox41b_c21_springheart_nantuko, {
    sub: 'Insecto Monje',
    tx: 'Conceder {1}{G}. La criatura encantada obtiene +1/+1. Aterrizaje — Siempre que una tierra entre bajo tu control, puedes pagar {1}{G} si este permanente está anexado a una criatura que controlas. Si lo haces, crea una ficha copia de esa criatura. Si no creaste una ficha así, crea una ficha de criatura Insecto verde 1/1.',
    text: 'Conceder {1}{G}. La criatura encantada obtiene +1/+1. Aterrizaje — Siempre que una tierra entre bajo tu control, puedes pagar {1}{G} si este permanente está anexado a una criatura que controlas. Si lo haces, crea una ficha copia de esa criatura. Si no creaste una ficha así, crea una ficha de criatura Insecto verde 1/1.',
    mech: { ...C.mox41b_c21_springheart_nantuko.mech, springheart57: true, bestow57: '1V' }
  });

  // 7. Barrowgoyf: moler opcional y graveEvents
  delete C.mox41b_c21_barrowgoyf.mech.barrowgoyf;
  C.mox41b_c21_barrowgoyf.mech.barrowgoyf57 = true;

  // 8. Pyrogoyf: cualquier objetivo, damageToPlayer/hurt con fuente y rebatir
  delete C.mox41b_c21_pyrogoyf.mech.pyrogoyf;
  C.mox41b_c21_pyrogoyf.mech.pyrogoyf57 = true;

  // 10. Tarmogoyf Nest: Kindred Enchantment — Lhurgoyf Aura, objetivo tierra al lanzar
  delete C.mox41b_c21_tarmogoyf_nest.mech.tarmogoyfNest;
  Object.assign(C.mox41b_c21_tarmogoyf_nest, {
    cardTypes: ['enchantment', 'kindred'],
    types: ['Lhurgoyf', 'Aura'],
    sub: 'Lhurgoyf Aura',
    tg: 'land',
    tx: 'Encanta una tierra. La tierra encantada tiene «{1}{G}, {T}: Crea una ficha Tarmogoyf».',
    text: 'Encanta una tierra. La tierra encantada tiene «{1}{G}, {T}: Crea una ficha Tarmogoyf».',
    mech: { ...C.mox41b_c21_tarmogoyf_nest.mech, tarmogoyfNest57: true }
  });

  // 11. The Soul Stone: maná manual {B}, exilio antes de comprometer con cancelar y mantenimiento en cola
  delete C.mox41b_c21_the_soul_stone.mech.soulStone;
  Object.assign(C.mox41b_c21_the_soul_stone, {
    manualDeviceMana: true,
    mech: { ...C.mox41b_c21_the_soul_stone.mech, soulStone57: true, deviceMana: { colors: 'N' } }
  });

  // 12. Mutable Explorer (+ ficha Mutavault): corregir estadísticas y todos los tipos al animar
  delete C.c21t_mutavault.mech.mutavault;
  C.c21t_mutavault.mech.mutavault57 = true;

  // 13. HULK SMASH!: elección de modos y objetivos reales, indestructible y rebatir
  Object.assign(C.c6_025, {
    mech: { teamwork34: 4, hulkSmash57: true },
    fx: [op('hulkSmash57')]
  });

  // 14. Monstrous Vortex: Descubrir X al lanzar criatura con fuerza >= 5
  const vortexText = 'Siempre que lances un hechizo de criatura con fuerza 5 o mayor, descubre X, donde X es el valor de maná de ese hechizo.';
  Object.assign(C.mox41_c8_monstrous_vortex, {
    tx: vortexText, text: vortexText,
    mech: { monstrousVortex57: true }
  });

  // 15. Rishkar's Expertise: sin tope de 5 cartas + lanzar hechizo gratis de MV <= 5
  const rishkarText = 'Roba cartas igual a la mayor fuerza entre las criaturas que controlas. Puedes lanzar un hechizo con valor de maná 5 o menor desde tu mano sin pagar su coste de maná.';
  Object.assign(C.mox41_c8_rishkar_s_expertise, {
    tx: rishkarText, text: rishkarText,
    fx: [op('rishkar57')]
  });

  // 16. Warstorm Surge: cualquier objetivo con fuente real y rebatir
  Object.assign(C.mox41_warstorm_surge, { mech: { warstorm57: true } });

  // 17. Vigor: barajar en la biblioteca desde cualquier cementerio
  C.mox41b_vigor.mech.vigor57 = true;

  // 18. Universal Automaton: changeling en nivel superior para todo el motor
  C.c22_universal_automaton.changeling = true;

  // 19. Moonmist: prevención de combate real y transformación de Humanos de doble cara
  C.c22_moonmist.fx = [op('moonmist57')];

  // 20. Descendants' Path: revelar, lanzamiento opcional gratis y changeling/allTypes
  C.c22_descendants_path.mech = { descendantsPath57: true };

  // 21. Colossal Collision: doble objetivo ['own', 'opp'] y Ciclo de tierra básica {2}
  delete C.c22_colossal_collision.mech.hand;
  Object.assign(C.c22_colossal_collision, {
    tg: ['own', 'opp'],
    fx: [op('colossalCollision57')],
    typeCycle: { cost: '2', types: null, label: 'Ciclo de tierra básica' }
  });

  // 22. Escape to the Wilds: exilio hasta el final de tu próximo turno y tierra adicional real
  C.c22_escape_to_the_wilds.fx = [op('escapeWilds57')];

  // 23. Germination Practicum: exilio al resolver y Paradigma opcional por jugador
  Object.assign(C.c22_germination_practicum, {
    mech: { paradigm57: true },
    fx: [op('germination57')]
  });
  // 25. Hulk, Gamma Goliath: su habilidad Power-up requería kind: 'powerup' y n: 5 para poner los 5 contadores +1/+1
  Object.assign(C.c22_hulk_gamma_goliath.col.abilities[0], { kind: 'powerup', n: 5 });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
