/* Reglas auditadas de Vampiros y cartas de sacrificio de C13. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const op = (a, extra) => ({ k: 'vamp53', a, ...extra });
  function revise(id, text, fields) {
    Object.assign(C[id], { text, tx: text }, fields);
  }
  const front = 'mox41_c13_voldaren_bloodcaster';
  const back = {
    id: front + '__b', name: 'Bloodbat Summoner', type: 'creature', cardTypes: ['creature'], cost: '', manaValue: 2,
    el: 'N', p: 3, t: 3, sub: 'Vampiro Hechicero', types: ['Vampiro', 'Hechicero'], kw: ['flying'],
    tx: 'Vuela. Al comienzo del combate en tu turno, hasta una ficha Sangre propia se convierte en un Murciélago negro 2/2 con vuelo y prisa, además de sus otros tipos.',
    g: '◆', r: 0, backOf: front, faceKind: 'official', printing: { set: 'VOW', number: '338' },
    faceImage: 'art/cards/mox_c1_c15/vow-338-back.jpg', img: 'art/cards/mox_c1_c15/vow-338-back.jpg',
    mech: { on: [{ when: 'yourCombat', ops: [op('animateBlood')] }] }
  };
  C[back.id] = back;
  revise(front, 'Vuela. Cuando esta criatura u otra criatura que controlas que no sea ficha muera, crea una Sangre. Cuando creas una Sangre, si controlas cinco o más, transforma esta criatura.', {
    name: 'Voldaren Bloodcaster', back, reverseFace: back, etb: null,
    mech: { death53: 'makeBlood', bloodTransform53: true }
  });
  revise('mox41_c13_blood_artist', 'Cuando esta u otra criatura muera, el jugador objetivo pierde 1 vida y tú ganas 1 vida.', { mech: { death53: 'drainPlayer' } });
  C.b1_j25_441.b1 = { ...C.b1_j25_441.b1, anyDies: undefined };
  C.b1_j25_441.mech = { ...C.b1_j25_441.mech, death53: 'drainPlayer' };
  revise('mox41_c13_zulaport_cutthroat', 'Cuando esta u otra criatura que controlas muera, cada oponente pierde 1 vida y tú ganas 1 vida.', {
    sub: 'Humano Pícaro Aliado', types: ['Humano', 'Pícaro', 'Aliado'], mech: { death53: 'drainOpponents' }
  });
  Object.assign(C.col_fdn_76, { allyDies: null, mech: { death53: 'drainOpponent' } });
  C.b1_j25_125.etb = [op('drainOpponent')];
  revise('mox41_c13_vampire_cutthroat', 'Escurridizo (las criaturas con más fuerza no pueden bloquearlo). Vínculo vital.', { kw: ['skulk', 'lifelink'] });
  revise('mox41_c13_vampire_gourmand', 'Al atacar puedes sacrificar otra criatura. Si lo haces, roba una carta y Vampire Gourmand no puede ser bloqueado este turno.', { atk: [op('gourmand')] });

  function ability(id, cost, label, options, ops) {
    const d = C[id];
    d.mech = { ...d.mech, act: undefined, abilities: [{ cost, label, ...options, ops }] };
  }
  ability('mox41_viscera_seer', '', 'Sacrificar una criatura · Adivina 1', { sacrifice53: 'any' }, [{ k: 'mech', a: 'scry', n: 1 }]);
  ability('mox41_indulgent_aristocrat', '2', 'Sacrificar una criatura · Pon un contador +1/+1 en cada Vampiro propio', { sacrifice53: 'any' }, [op('vampireCounters')]);
  ability('mox41_vampiric_rites', '1N', 'Sacrificar una criatura · Gana 1 vida y roba una carta', { sacrifice53: 'any' }, [{ k: 'gain', n: 1 }, { k: 'draw', n: 1 }]);
  C.mox41_yahenni_undying_partisan.mech = { death53: 'yahenni' };
  ability('mox41_yahenni_undying_partisan', '', 'Sacrificar otra criatura · Indestructible hasta el final del turno', { sacrifice53: 'other' }, [op('protect')]);
  ability('mox41_cutthroat_contender', '', 'Paga 1 vida · +1/+0 hasta el final del turno, una vez por turno', { life53: 1 }, [{ k: 'pump', w: 'self', p: 1, t: 0 }]);
  ability('b3t_blood', '1', 'Girar, descartar una carta y sacrificar · Roba una carta', { tap: true, discard53: true, sacSelf: true }, [{ k: 'draw', n: 1 }]);

  revise('mox41_c13_vito_thorn_of_the_dusk_rose', 'Cuando ganas vidas, el oponente objetivo pierde esa cantidad. {3}{B}{B}: Las criaturas que controlas ganan vínculo vital hasta el final del turno.', {
    mech: { on: [{ when: 'gainLife', ops: [op('drainByGain')] }], abilities: [{ cost: '3NN', label: 'Tus criaturas ganan vínculo vital este turno', ops: [{ k: 'pump', w: 'own', p: 0, t: 0, kw: ['lifelink'] }] }] }
  });
  C.mox41_defiant_bloodlord.mech = { on: [{ when: 'gainLife', ops: [op('drainByGain')] }] };
  C.mox41_sanctum_seeker.mech = { vampireAttack53: true };
  C.mox41_vraan_executioner_thane.mech = { death53: 'vraan' };
  revise('mox41_c13_champion_of_dusk', 'Al entrar, roba X cartas y pierde X vidas. X es la cantidad de Vampiros que controlas.', { etb: [op('championDusk')] });
})(typeof module !== 'undefined' && module.exports ? require('../js/ns.js') : window.MR);
