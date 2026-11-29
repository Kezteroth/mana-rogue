/* Correcciones de las cartas comprobadas en la v0.2.48. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  function update(id, text, changes) {
    Object.assign(C[id], { tx: text, text }, changes);
  }
  const effect = (a, options = {}) => ({ k: 'revision', a, ...options });
  const search = options => effect('landSearch', options);
  const beast = 'Destruye el permanente objetivo. Su controlador crea una ficha de criatura Bestia verde 3/3.';
  C.ct_beast_33 = {
    id: 'ct_beast_33', name: 'Bestia', type: 'creature', cardTypes: ['creature'], types: ['Bestia'],
    sub: 'Bestia', cost: '', r: 0, el: 'V', p: 3, t: 3, kw: [], token: true, g: '◆',
    faceKind: 'token-summary', faceImage: C.ct_beast.faceImage
  };
  C.mox41_tok_elephant.faceKind = 'token-summary';
  for (const id of ['mox41_c8_beast_within', 'mox41_c15_beast_within', 'mox41b_c17_beast_within']) {
    update(id, beast, { tg: 'perm', fx: [effect('destroyAndToken', { id: 'ct_beast_33' })] });
  }
  update('mox41_generous_gift', 'Destruye el permanente objetivo. Su controlador crea una ficha de criatura Elefante verde 3/3.',
    { fx: [effect('destroyAndToken', { id: 'mox41_tok_elephant' })] });
  for (const id of ['mox41_c9_path_to_exile', 'mox41b_c18_path_to_exile']) {
    update(id, 'Exilia la criatura objetivo. Su controlador puede buscar una tierra básica, ponerla en el campo girada y luego barajar.',
      { tg: 'c', fx: [effect('path')] });
  }
  update('mox41_c10_feed_the_swarm', 'Destruye la criatura o encantamiento objetivo que controla un rival. Pierdes vidas igual a su valor de maná.',
    { tg: 'opp_creature_enchantment', fx: [effect('feed')] });
  update('mox41_c14_ponder', 'Mira las tres primeras cartas de tu biblioteca y vuelve a ponerlas encima en el orden que quieras. Puedes barajar. Roba una carta.',
    { fx: [effect('ponder'), { k: 'draw', n: 1 }] });
  update('mox41_c14_faithless_looting', 'Roba dos cartas y después descarta dos. Retrospectiva {2}{R}.',
    { col: { ...C.mox41_c14_faithless_looting.col, flashback: { g: 2, c: ['F'] } } });
  update('mox41b_farseek', 'Busca una carta de Llanura, Isla, Pantano o Montaña, ponla en el campo girada y luego baraja.',
    { fx: [search({ types: ['Plains', 'Island', 'Swamp', 'Mountain'], tapped: true })] });
  update('mox41b_c21_nature_s_lore', 'Busca una carta de Bosque, ponla en el campo y luego baraja.',
    { fx: [search({ types: ['Forest'] })] });
  update('mox41b_c21_cultivate', 'Busca hasta dos tierras básicas y muéstralas. Pon una en el campo girada y la otra en tu mano, luego baraja.',
    { fx: [search({ tapped: true, secondToHand: true, reveal: true })] });
  update('mox41_c8_bushwhack', 'Elige uno: busca una tierra básica, muéstrala, ponla en tu mano y baraja, o una criatura objetivo que controlas lucha contra una criatura objetivo que no controlas.',
    { fx: [search({ toHand: true, reveal: true })],
      col: { ...C.mox41_c8_bushwhack.col, modes: [
        { label: 'Buscar tierra básica', ops: [search({ toHand: true, reveal: true })], score: 8 },
        { label: 'Luchar contra una criatura rival', target: ['own', 'opp'], ops: [{ k: 'fight' }], score: 12 }
      ] } });
  update('mox41_shared_roots', 'Busca una tierra básica, ponla en el campo girada y luego baraja.',
    { fx: [search({ tapped: true })] });
  update('mox41_c15_many_partings', 'Busca una tierra básica, muéstrala, ponla en tu mano y baraja. Crea una ficha de Comida.',
    { fx: [search({ toHand: true, reveal: true }), { k: 'token', id: 'bt_food', n: 1 }] });
  update('mox41_c15_revive_the_shire', 'Regresa la carta de permanente objetivo de tu cementerio a tu mano. Crea una ficha de Comida.',
    { tg: 'grave_permanent', fx: [{ k: 'raise' }, { k: 'token', id: 'bt_food', n: 1 }] });
  update('c22_search_for_tomorrow', 'Busca una tierra básica, ponla en el campo y luego baraja. Suspender 2 — {G}.',
    { suspend: { cost: 'V', turns: 2 }, fx: [search()] });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
