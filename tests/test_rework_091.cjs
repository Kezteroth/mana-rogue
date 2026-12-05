'use strict';
/* Mana Rogue v0.2.91 — Suite lógica integral del Rework de Reliquias, Tienda 1–6, Rerolls y Eventos */
const assert = require('node:assert/strict');
const M = require('./load.cjs');
const { Duel, Run, CARDS: C, RELICS: R, PACKS, STARTERS, ECONOMY, collectible, parseCost } = M;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS 091-rework:', name);
  } catch (e) {
    failed++;
    console.error('FAIL 091-rework:', name, '\n', e.stack);
  }
}

function makeRun(hero = 'doom', seed = 9101, level = 1) {
  const r = Run.create(hero, seed);
  Run.useClassicDeck(r);
  r.state = 'shop';
  r.gold = 5000;
  r.node = r.map.nodes[0].id;
  r.shopLevel = level;
  r.shop = Run.genShop(r);
  return r;
}

function makeDuel(relics = [], opts = {}) {
  const deck0 = opts.deck0 || Array(60).fill('mtg_plains');
  const deck1 = opts.deck1 || Array(60).fill('mtg_swamp');
  const g = new Duel({
    seed: opts.seed || 77,
    players: [
      { name: 'Hero', deck: deck0, relics },
      { name: 'Foe', deck: deck1, ai: true, relics: opts.enemyRelics || [] }
    ]
  });
  g.keep();
  for (let k = 0; k < 40 && g.s.pending; k++) assert(g.autoChoose());
  g.s.active = 0;
  g.s.phase = 'main1';
  g.s.turn = Math.max(1, g.s.turn || 1);
  return g;
}

const pool = Object.values(C).filter(d =>
  d && collectible(d) && !d.retired && !d.exclusive && !d.token && !d.relicCard
);
const findCard = pred => {
  const found = pool.find(pred);
  assert(found, 'Debe existir una carta válida en el catálogo para el escenario');
  return found;
};

/* ── 1. Integridad del catálogo de reliquias y sobres ── */
test('1.1 Catálogo: 40 reliquias (14 rediseñadas + 15 nuevas), sin pasivos antiguos de combate/tienda', () => {
  const ids = Object.keys(R);
  assert.equal(ids.length, 40, 'Debe haber 40 reliquias registradas');

  const reworked14 = [
    'relic25_007', 'relic25_009', 'relic25_012', 'relic25_014', 'relic25_021', 'relic25_022', 'relic25_023',
    'rel_scalper', 'rel_2x1', 'rel_consistencia', 'rel_boostermania', 'rel_apuesta_fuego',
    'rel_corazon_herrero', 'rel_pura_cremita'
  ];
  for (const id of reworked14) {
    assert(R[id] && !R[id].retired, `Reliquia rediseñada activa requerida: ${id}`);
    assert(!R[id].grants, `${id} no debe conservar el viejo grantHand`);
    assert(!R[id].anthem, `${id} no debe conservar el viejo anthem`);
    assert(!(R[id].shop && (R[id].shop.firstRerollDiscount != null || R[id].shop.extraCats || R[id].shop.secondRandom)), `${id} no debe conservar viejos efectos de tienda`);
  }

  const new15 = [
    'rel_pureza_blanca', 'rel_mente_azul', 'rel_pacto_negro', 'rel_furia_roja', 'rel_raiz_verde',
    'rel_convergencia', 'rel_bendicion_luz', 'rel_diezmo_sagrado', 'rel_beca_academica',
    'rel_impuesto_funebre', 'rel_garras_goreclaw', 'rel_victoria_relampago',
    'rel_intocable', 'rel_interes_compuesto', 'rel_chatarra_valiosa'
  ];
  for (const id of new15) {
    assert(R[id] && !R[id].retired, `Reliquia nueva requerida: ${id}`);
  }

  for (const pid of ['pk_incoloro', 'pk_multicolor', 'pk_prem_rares', 'pk_prem_removal', 'pk_prem_equipos']) {
    assert(PACKS[pid], `Sobre requerido del rework: ${pid}`);
  }
  assert.equal(Object.keys(PACKS).length, 35, 'Debe haber 35 sobres en total');
});

/* ── 2. Los 10 acumuladores repetibles en duelo, JSON round-trip, tope 200g y pago solo al ganar ── */
test('1.2 Acumuladores en duelo: los 10 disparadores, serialización JSON, tope 200 y descarte al perder', () => {
  const equipCard = findCard(d => M.isEquipmentCard(d));
  const bigCreature = findCard(d => d.type === 'creature' && (d.p || 0) >= 4);
  const all10 = [
    'relic25_007', 'relic25_009', 'relic25_012', 'relic25_014', 'rel_corazon_herrero',
    'rel_bendicion_luz', 'rel_diezmo_sagrado', 'rel_beca_academica', 'rel_impuesto_funebre', 'rel_garras_goreclaw'
  ];
  const g = makeDuel(all10);
  // Aseguramos que duelConfig pasa reliquias de economía/duelo al duelo
  const rCfgCheck = makeRun('doom', 9102, 1);
  rCfgCheck.relics = all10.slice();
  const duelNode = rCfgCheck.map.nodes.find(nd => nd.foe);
  assert(duelNode, 'El mapa debe tener un nodo con rival');
  const cfg = Run.duelConfig(rCfgCheck, duelNode);
  for (const rid of all10) assert(cfg.players[0].relics.includes(rid), `duelConfig debe pasar ${rid}`);

  // 1) Abono pa mi huerto (+10): tierra entra bajo control de jugador 0
  g.enter(0, g.mk('mtg_plains'), {});
  assert.equal(g.s.runRecords.relicGold.relic25_007, 10);

  // 2) Chispas (+10): daño no de combate con fuente jugador 0
  const foeCre = g.enter(1, g.mk(findCard(d => d.type === 'creature' && (d.t || 0) >= 4).id), {});
  g.hurt(foeCre, 2, false, 0, null);
  assert.equal(g.s.runRecords.relicGold.relic25_009, 10);
  g.damageToPlayer(1, 2, 0);
  assert.equal(g.s.runRecords.relicGold.relic25_009, 20);

  // 3) Vuelven los muertos (+20): carta sale del cementerio de jugador 0
  const dead = g.mk('mtg_plains');
  g.P(0).grave.push(dead);
  g.flush();
  assert.equal(g.s.runRecords.relicGold.relic25_012 || 0, 0);
  g.P(0).grave.pop();
  g.P(0).hand.push(dead);
  g.flush();
  assert.equal(g.s.runRecords.relicGold.relic25_012, 20);

  // 4) Mejor ni lo intentes (+20): contrarrestar hechizo del rival
  g.emit({ t: 'counter', pl: 1, uid: 999901, id: 'mtg_swamp' });
  assert.equal(g.s.runRecords.relicGold.relic25_014, 20);
  // Mismo uid no se duplica
  g.emit({ t: 'counter', pl: 1, uid: 999901, id: 'mtg_swamp' });
  assert.equal(g.s.runRecords.relicGold.relic25_014, 20);

  // 5) Corazón de herrero (+20): lanzar Equipo
  g.emit({ t: 'cast', pl: 0, id: equipCard.id, land: false });
  assert.equal(g.s.runRecords.relicGold.rel_corazon_herrero, 20);

  // 6) Bendición de la luz (+10): ganar vida
  g.gain(0, 3);
  assert.equal(g.s.runRecords.relicGold.rel_bendicion_luz, 10);

  // 7) Diezmo sagrado (+10): crear ficha
  g.enter(0, g.mk(findCard(d => d.type === 'creature').id), { token: true });
  assert.equal(g.s.runRecords.relicGold.rel_diezmo_sagrado, 10);

  // 8) Beca académica (+10 por carta adicional): fuera del paso normal de robar
  g.draw(0, 2);
  assert.equal(g.s.runRecords.relicGold.rel_beca_academica, 20);
  // Primer robo normal del turno no suma, el 2.º sí
  g.s.active = 0; g.s.phase = 'begin'; g.s.turn = 2;
  g.draw(0, 1);
  assert.equal(g.s.runRecords.relicGold.rel_beca_academica, 20, 'Robo normal único en begin no suma');
  g.s.phase = 'main1';

  // 9) Impuesto fúnebre (+15): sacrificar permanente (también cuenta 2.ª tierra para Abono pa mi huerto)
  const sacTarget = g.enter(0, g.mk('mtg_plains'), {});
  g.sacrifice([sacTarget]);
  assert.equal(g.s.runRecords.relicGold.rel_impuesto_funebre, 15);
  assert.equal(g.s.runRecords.relicGold.relic25_007, 20);

  // 10) Garras de Goreclaw (+20): entra criatura con fuerza >= 4
  g.enter(0, g.mk(bigCreature.id), {});
  assert.equal(g.s.runRecords.relicGold.rel_garras_goreclaw, 20);

  // Serialización JSON en Duel.restore
  const savedJson = JSON.stringify(g.s);
  const restored = Duel.restore(JSON.parse(savedJson));
  assert.deepEqual(restored.s.runRecords.relicGold, g.s.runRecords.relicGold);

  // Tope anti-loop de 200 monedas por reliquia
  for (let i = 0; i < 30; i++) restored.gain(0, 1);
  assert.equal(restored.s.runRecords.relicGold.rel_bendicion_luz, 200, 'Bendición de la luz debe tener tope 200g');

  // Cobro al ganar vs descarte total al perder
  const rPay = makeRun('doom', 9103, 1);
  rPay.relics = ['relic25_007', 'rel_bendicion_luz', 'rel_garras_goreclaw'];
  const basePay = Run.quoteReward(rPay, 0, true, 5, [], 15, {});
  const withRecWin = Run.quoteReward(rPay, 0, true, 5, [], 15, restored.s.runRecords);
  assert.equal(withRecWin.total - basePay.total, 20 + 200 + 20, 'Al ganar cobra lo acumulado');

  const withRecLoss = Run.quoteReward(rPay, 0, false, 5, [], 0, restored.s.runRecords);
  const baseLoss = Run.quoteReward(rPay, 0, false, 5, [], 0, {});
  assert.equal(withRecLoss.total, baseLoss.total, 'Al perder se descarta todo el oro acumulado de reliquias');
});

/* ── 3. Restricciones de mazo (tierras excluidas) y condiciones de victoria ── */
test('1.3 Restricciones de mazo excluyen tierras (Fuerza incolora, Pequeños gigantes, Peso pesado, Ciclo monocolor)', () => {
  const colorlessCard = findCard(d => d.type !== 'land' && M.cardColorsOf(d).length === 0 && parseCost(d.cost || '').mv <= 3);
  const mv4Plus = findCard(d => d.type !== 'land' && parseCost(d.cost || '').mv >= 4);
  const monoCards = {
    S: findCard(d => d.type !== 'land' && M.cardColorsOf(d).length === 1 && M.cardColorsOf(d)[0] === 'S' && parseCost(d.cost || '').mv <= 3),
    M: findCard(d => d.type !== 'land' && M.cardColorsOf(d).length === 1 && M.cardColorsOf(d)[0] === 'M'),
    N: findCard(d => d.type !== 'land' && M.cardColorsOf(d).length === 1 && M.cardColorsOf(d)[0] === 'N'),
    F: findCard(d => d.type !== 'land' && M.cardColorsOf(d).length === 1 && M.cardColorsOf(d)[0] === 'F'),
    V: findCard(d => d.type !== 'land' && M.cardColorsOf(d).length === 1 && M.cardColorsOf(d)[0] === 'V')
  };

  function setupCustomDeckRun(relicIds, cardIds) {
    const r = makeRun('doom', 9104, 1);
    r.relics = relicIds.slice();
    r.col = [];
    r.deck = [];
    let k = 1;
    for (const id of cardIds) {
      r.col.push({ k, id });
      r.deck.push(k);
      k++;
    }
    return r;
  }

  // Fuerza incolora + Pequeños gigantes con tierras básicas de colores mezclados -> válido
  const rColorless = setupCustomDeckRun(
    ['relic25_021', 'relic25_022'],
    [colorlessCard.id, 'mtg_forest', 'mtg_mountain', 'mtg_island']
  );
  const qCol = Run.quoteReward(rColorless, 0, true, 5, [], 20, {});
  const qBase = Run.quoteReward(Object.assign({}, rColorless, { relics: [] }), 0, true, 5, [], 20, {});
  assert.equal(qCol.total - qBase.total, 150 + 100, 'Fuerza incolora (150) + Pequeños gigantes (100) ignoran tierras');
  assert(qCol.bonusPacks.includes('pk_incoloro'), 'Fuerza incolora otorga 1 Sobre Incoloro');

  // Si metemos una carta no-tierra blanca de coste <=3, Fuerza incolora falla pero Pequeños gigantes sigue aplicando
  rColorless.col.push({ k: 99, id: monoCards.S.id });
  rColorless.deck.push(99);
  const qMixed = Run.quoteReward(rColorless, 0, true, 5, [], 20, {});
  assert.equal(qMixed.total - qBase.total, 100, 'Carta no-tierra blanca invalida Fuerza incolora pero mantiene Pequeños gigantes');
  assert(!qMixed.bonusPacks.includes('pk_incoloro'));

  // Peso pesado (coste >=4 excluyendo tierras)
  const rHeavy = setupCustomDeckRun(['relic25_023'], [mv4Plus.id, 'mtg_plains', 'mtg_swamp']);
  const qHeavy = Run.quoteReward(rHeavy, 0, true, 5, [], 20, {});
  const qHeavyBase = Run.quoteReward(Object.assign({}, rHeavy, { relics: [] }), 0, true, 5, [], 20, {});
  assert.equal(qHeavy.total - qHeavyBase.total, 200, 'Peso pesado otorga 200g aunque haya tierras');

  // Ciclo de pureza de 5 colores
  const monoRelics = [
    ['S', 'rel_pureza_blanca', 'pk_mono_S'],
    ['M', 'rel_mente_azul', 'pk_mono_M'],
    ['N', 'rel_pacto_negro', 'pk_mono_N'],
    ['F', 'rel_furia_roja', 'pk_mono_F'],
    ['V', 'rel_raiz_verde', 'pk_mono_V']
  ];
  for (const [col, rid, expectedPack] of monoRelics) {
    const rMono = setupCustomDeckRun([rid], [monoCards[col].id, 'mtg_island', 'mtg_mountain', 'mtg_swamp']);
    const qMono = Run.quoteReward(rMono, 0, true, 5, [], 20, {});
    const qMonoBase = Run.quoteReward(Object.assign({}, rMono, { relics: [] }), 0, true, 5, [], 20, {});
    assert.equal(qMono.total - qMonoBase.total, 75, `${rid} paga 75g excluyendo tierras`);
    assert(qMono.bonusPacks.includes(expectedPack), `${rid} otorga ${expectedPack}`);
  }
});

test('1.4 Convergencia, Apuesta con fuego, Victoria relámpago, Intocable, Gana consistencia, Boostermania, Interés y Chatarra', () => {
  // Convergencia: jugar cartas de los 5 colores en el duelo -> 200g + pk_multicolor
  const gConv = makeDuel(['rel_convergencia']);
  for (const col of ['S', 'M', 'N', 'F', 'V']) {
    const cid = findCard(d => d.type !== 'land' && M.cardColorsOf(d).includes(col)).id;
    gConv.emit({ t: 'cast', pl: 0, id: cid, land: false });
    gConv.emit({ t: 'cast', pl: 0, id: cid, land: false }); // 2.ª vez para probar también Consistencia
  }
  assert.equal(gConv.s.runRecords.playedColors.length, 5);

  const r = makeRun('doom', 9105, 1);
  r.relics = ['rel_convergencia', 'rel_apuesta_fuego', 'rel_victoria_relampago', 'rel_intocable', 'rel_consistencia', 'rel_boostermania'];
  const qWinFastLow = Run.quoteReward(r, 0, true, 3, [], 3, gConv.s.runRecords);
  // Convergencia (200) + Apuesta con fuego (200) + Victoria relámpago (200)
  const rNoRel = Object.assign({}, r, { relics: [] });
  const qBaseFastLow = Run.quoteReward(rNoRel, 0, true, 3, [], 3, gConv.s.runRecords);
  assert.equal(qWinFastLow.total - qBaseFastLow.total, 600);
  assert(qWinFastLow.bonusPacks.includes('pk_multicolor'));
  assert(qWinFastLow.bonusPacks.some(p => PACKS[p] && (PACKS[p].personal || PACKS[p].type === 'character')), 'Boostermania da sobre de personaje');
  assert(qWinFastLow.consistencyCopies.length >= 1, 'Gana consistencia registra copias jugadas >=2 veces');
  assert.equal(new Set(qWinFastLow.consistencyCopies).size, qWinFastLow.consistencyCopies.length, 'Máximo 1 copia extra por carta distinta');

  // Intocable (vida inicial completa = 20+) y NO Apuesta con fuego / NO Victoria relámpago en el turno global 12
  // (v0.2.93: Victoria relámpago cuenta turnos propios, «tu 5.º turno o antes»; el 12 es el 6.º propio)
  const qUntouched = Run.quoteReward(r, 0, true, 12, [], 20, { startLife0: 20 });
  const qUntouchedBase = Run.quoteReward(rNoRel, 0, true, 12, [], 20, { startLife0: 20 });
  assert.equal(qUntouched.total - qUntouchedBase.total, 150, 'Solo Intocable (+150) en el 6.º turno propio y vida 20');

  // Interés compuesto: 15% con tope de 100g al entrar a la tienda
  const rInt = makeRun('doom', 9106, 1);
  rInt.relics = ['rel_interes_compuesto'];
  rInt.gold = 400;
  rInt.state = 'map';
  Run.openShop(rInt);
  assert.equal(rInt.shop.interestEarned, 60, '15% de 400 = 60g');
  assert.equal(rInt.gold, 460);
  rInt.gold = 2000;
  rInt.state = 'map';
  rInt.shop = null;
  Run.openShop(rInt);
  assert.equal(rInt.shop.interestEarned, 100, 'Tope de 100g por tienda');
  assert.equal(rInt.gold, 2100);

  // Chatarra valiosa (v0.2.94): la tienda ya no compra cartas; el Buhonero paga +50 % y rechazar el botín da +15g
  const rScrap = makeRun('doom', 9107, 1);
  rScrap.relics = ['rel_chatarra_valiosa'];
  const spare = Run.sellableSpareCards(rScrap)[0];
  assert(spare, 'Debe haber carta sobrante fuera del mazo');
  assert.equal(Run.sellSpareCard(rScrap, spare.k).ok, false, 'La tienda no compra cartas');
  rScrap.shop = Run.genMerchant(rScrap);
  const gBefore = rScrap.gold;
  const sellRes = Run.sellChalla(rScrap, spare.k);
  assert.equal(sellRes.ok, true);
  const p = Run.merchantBuyPrice(rScrap, spare.id);
  assert.equal(sellRes.gold, p.base + Math.floor(p.base * 0.5), 'Precio del Buhonero + 50 % de Chatarra valiosa');
  assert.equal(rScrap.gold, gBefore + sellRes.gold);
  rScrap.shop = null;

  rScrap.state = 'reward';
  rScrap.offer = { cards: [findCard(d => d.type !== 'land').id], gold: 0, tally: [], tookCard: false };
  const beforeRej = rScrap.gold;
  Run.finishReward(rScrap);
  assert.equal(rScrap.lastScrapRejectGold, 15);
  assert.equal(rScrap.gold, beforeRej + 15);
});

/* ── 4. Economía de tienda: Rerolls escalables, Niveles 1–6 y servicios ── */
test('2.1 Rerolls escalables (30 -> 60 -> 100 -> 150), descuentos por nivel y reseteo al ganar un duelo', () => {
  const r = makeRun('doom', 9110, 1);
  r.relics = [];
  r.gold = 2000;
  assert.equal(Run.rerollPrice(r), 30);
  assert.equal(Run.reroll(r), true);
  assert.equal(r.gold, 1970);
  assert.equal(Run.rerollPrice(r), 60);
  assert.equal(Run.reroll(r), true);
  assert.equal(r.gold, 1910);
  assert.equal(Run.rerollPrice(r), 100);
  assert.equal(Run.reroll(r), true);
  assert.equal(r.gold, 1810);
  assert.equal(Run.rerollPrice(r), 150);

  // Al ganar un duelo y volver a la tienda, el contador vuelve al precio base
  const duelNode2 = r.map.nodes.find(nd => nd.foe);
  r.node = duelNode2.id;
  Run.duelEnded(r, true, 4, [], 18, {});
  assert.equal(r.shop, null, 'duelEnded win limpia tienda previa');
  r.state = 'map';
  r.shop = Run.genShop(r);
  r.state = 'shop';
  assert.equal(r.shop.rerolls, 0);
  assert.equal(Run.rerollPrice(r), 30, 'Precio de reroll reiniciado a base tras ganar');

  // Nivel 6: -20% en rerolls -> 30 * 0.8 = 24
  r.shopLevel = 6;
  assert.equal(Run.rerollPrice(r), 24);
});

test('2.2 Pura cremita, Scalper, 2x1, descuentos acumulativos y servicios Nivel 1–6 (Transmutador, Premium, Tierras, Clonador)', () => {
  const r = makeRun('doom', 9111, 1);
  r.gold = 10000;
  r.relics = [];

  // Scalper añade +1 plaza de sobre actual y futura
  const packsBefore = r.shop.packs.length;
  Run.gainRelic(r, 'rel_scalper');
  assert.equal(r.shop.packs.length, packsBefore + 1, 'Scalper añade plaza a la tienda actual');

  // Pura cremita: 1er reroll solo raras y míticas; 2do reroll incluye bajas
  Run.gainRelic(r, 'rel_pura_cremita');
  assert.equal(Run.reroll(r), true);
  assert(r.shop.cards.every(it => C[it.id].mythic || (C[it.id].r || 1) >= 3), '1er reroll con Pura cremita ofrece solo raras/míticas');

  // 2x1: comprar suelta da copia aleatoria del mismo color (o multicolor)
  Run.gainRelic(r, 'rel_2x1');
  const targetIdx = r.shop.cards.findIndex(it => !it.sold && M.cardColorsOf(C[it.id]).length === 1);
  if (targetIdx >= 0) {
    const colWanted = M.cardColorsOf(C[r.shop.cards[targetIdx].id])[0];
    const colBefore = r.col.length;
    assert.equal(Run.buy(r, 'cards', targetIdx), true);
    assert.equal(r.col.length, colBefore + 2, '2x1 añade carta comprada + carta del mismo color');
    const bonusId = r.shop.cards[targetIdx].extra;
    assert(bonusId && M.cardColorsOf(C[bonusId]).includes(colWanted), 'Carta 2x1 coincide en color');
  }

  // Nivel 1: vender reliquia al 45% de su valor
  const relPrice = R.rel_pura_cremita.price || 95;
  const sellRel = Run.sellRelic(r, 'rel_pura_cremita');
  assert.equal(sellRel.ok, true);
  assert.equal(sellRel.gold, Math.round(relPrice * 0.45));

  // Subir paso a paso del Nivel 1 al 6 verificando servicios y descuentos
  assert.equal(Run.transmuteCard(r, r.col[0].k).ok, false, 'Transmutador bloqueado antes de Nivel 3');
  assert.equal(Run.cloneCard(r, r.col[0].k).ok, false, 'Clonador bloqueado antes de Nivel 6');

  for (let lv = 2; lv <= 6; lv++) {
    const up = Run.upgradeShop(r);
    assert.equal(up.ok, true, `Mejora a Nivel ${lv}`);
  }
  assert.equal(Run.shopLevel(r), 6);

  // Descuentos de Nivel 6 (-20% rerolls, -10% singles, -15% estándar y premium)
  const d6 = Run.shopDiscounts(r);
  assert.deepEqual(d6, { reroll: 0.20, singles: 0.10, standardPack: 0.15, premiumPack: 0.15 });
  assert((r.shop.premiumPacks || []).length >= 3, 'Nivel 6 ofrece Sobres Premium');
  assert((r.shop.specialLands || []).length >= 4, 'Nivel 6 ofrece Mercado de tierras especiales');

  // Comprar Sobre Premium y Tierra especial
  assert.equal(Run.buy(r, 'premiumPacks', 0), true, 'Compra de Sobre Premium en Nivel 4+');
  const colBeforeLand = r.col.length;
  assert.equal(Run.buy(r, 'specialLands', 0), true, 'Compra de Tierra especial en Nivel 5+');
  assert.equal(r.col.length, colBeforeLand + 1);

  // Nivel 3+ Transmutador: cambia 1 carta por otra distinta de la misma rareza
  const nonLandEntry = r.col.find(e => C[e.id] && C[e.id].type !== 'land' && !C[e.id].basic);
  const oldDef = C[nonLandEntry.id];
  const tr = Run.transmuteCard(r, nonLandEntry.k);
  assert.equal(tr.ok, true, 'Transmutador debe funcionar en Nivel 3+');
  assert.notEqual(tr.toId, tr.fromId);
  assert.equal(!!C[tr.toId].mythic, !!oldDef.mythic);
  if (!oldDef.mythic) assert.equal(C[tr.toId].r || 1, oldDef.r || 1);

  // Nivel 6 Clonador (Forja): duplica una carta existente en colección
  const lenBeforeClone = r.col.length;
  const cl = Run.cloneCard(r, nonLandEntry.k);
  assert.equal(cl.ok, true, 'Clonador debe funcionar en Nivel 6');
  assert.equal(r.col.length, lenBeforeClone + 1);
  assert.equal(r.col[r.col.length - 1].id, cl.cardId);
});

/* ── 5. Los 4 eventos dinámicos de expedición ── */
test('3.1 Eventos: Reliquia en el suelo, Guardián, Desafío única oportunidad (sin pérdida de corazón) y Pulverizador', () => {
  // 1) Reliquia en el suelo
  const rGround = makeRun('doom', 9120, 1);
  rGround.state = 'event';
  const nodeG = rGround.map.nodes[0];
  nodeG.type = 'event';
  nodeG.eventKind = 'relic_ground';
  rGround.event = Run.genEvent(rGround, nodeG);
  assert.equal(rGround.event.kind, 'relic_ground');
  const freeId = rGround.event.freeRelic;
  assert(freeId && R[freeId], 'Debe ofrecer una reliquia gratuita');
  const resFree = Run.resolveEvent(rGround, 'takeFree');
  assert.equal(resFree.ok, true);
  assert(rGround.relics.includes(freeId), 'Reliquia recogida entra en el inventario');

  // 2) Guardián de reliquia -> victoria entrega la reliquia custodiada
  const rGuard = makeRun('doom', 9121, 1);
  rGuard.state = 'event';
  const nodeGu = rGuard.map.nodes[0];
  nodeGu.type = 'event';
  nodeGu.eventKind = 'relic_guardian';
  rGuard.event = Run.genEvent(rGuard, nodeGu);
  assert.equal(rGuard.event.kind, 'relic_guardian');
  const guardedRelic = rGuard.event.relic;
  const fGuard = Run.resolveEvent(rGuard, 'fight');
  assert.equal(fGuard.startDuel, true);
  assert.equal(rGuard.activeEventDuel.kind, 'relic_guardian');
  Run.duelEnded(rGuard, true, 5, [], 16, {});
  assert(rGuard.relics.includes(guardedRelic), 'Derrotar al guardián otorga su reliquia');

  // 3) Desafío de única oportunidad -> derrota NO pierde corazón; victoria da premio
  const rChalLoss = makeRun('doom', 9122, 1);
  rChalLoss.state = 'event';
  const nodeCh = rChalLoss.map.nodes[0];
  nodeCh.type = 'event';
  nodeCh.eventKind = 'one_shot_challenge';
  rChalLoss.event = Run.genEvent(rChalLoss, nodeCh);
  assert.equal(rChalLoss.event.kind, 'one_shot_challenge');
  const heartsBefore = rChalLoss.hearts;
  assert.equal(Run.resolveEvent(rChalLoss, 'fight').startDuel, true);
  const lossRes = Run.duelEnded(rChalLoss, false, 6, [], 0, {});
  assert.equal(lossRes.eventChallengeFailed, true);
  assert.equal(rChalLoss.hearts, heartsBefore, 'Perder el desafío de única oportunidad NO quita alientos');
  assert.notEqual(rChalLoss.state, 'lost', 'La expedición continúa tras fallar el desafío');

  const rChalWin = makeRun('doom', 9123, 2);
  rChalWin.state = 'event';
  const nodeCh2 = rChalWin.map.nodes[0];
  nodeCh2.type = 'event';
  nodeCh2.eventKind = 'one_shot_challenge';
  rChalWin.event = Run.genEvent(rChalWin, nodeCh2);
  rChalWin.event.prize = 'shop_upgrade_half';
  assert.equal(Run.resolveEvent(rChalWin, 'fight').startDuel, true);
  Run.duelEnded(rChalWin, true, 4, [], 15, {});
  assert.equal(rChalWin.nextShopUpgradeDiscount, 0.5);
  assert.equal(Run.shopLevelUpPrice(rChalWin), Math.round(ECONOMY.shopLevelUpCosts[3] * 0.5));

  // 4) Estación de Pulverización -> sacrifica 8..10 sobrantes + activa Chatarra valiosa
  const rPulv = makeRun('doom', 9124, 1);
  rPulv.relics = ['rel_chatarra_valiosa'];
  // Añadimos 10 cartas sobrantes no básicas fuera del mazo
  const extraCard = findCard(d => d.type !== 'land');
  for (let i = 0; i < 10; i++) Run.gainCard(rPulv, extraCard.id);
  const elig = Run.pulverizeEligible(rPulv);
  assert(elig.length >= 8, 'Debe haber >=8 cartas elegibles');
  // Validación: 7 cartas deben ser rechazadas
  const bad = Run.pulverizeCards(rPulv, elig.slice(0, 7).map(e => e.k), 'buff');
  assert.equal(bad.ok, false);

  rPulv.state = 'event';
  const nodePu = rPulv.map.nodes[0];
  nodePu.type = 'event';
  nodePu.eventKind = 'pulverizer_station';
  rPulv.event = Run.genEvent(rPulv, nodePu);
  const goldBeforePulv = rPulv.gold;
  const pick8 = elig.slice(0, 8).map(e => e.k);
  const okPulv = Run.resolveEvent(rPulv, 'pulverize', pick8, 'buff');
  assert.equal(okPulv.ok, true);
  assert.equal(rPulv.gold, goldBeforePulv + 8 * 15, 'Chatarra valiosa paga +15g por cada carta pulverizada');
  assert.equal(rPulv.pulverizeBuff.gold, 120);
  const qBuff = Run.quoteReward(rPulv, 0, true, 5, [], 15, {});
  assert(qBuff.lines.some(([lbl, gAmt]) => /Pulverización/.test(lbl) && gAmt === 120));
});

console.log(JSON.stringify({ rework091Tests: passed + failed, passed, failed }));
if (failed) process.exit(1);
