/* Suite de auditoría individual v0.2.63 — 21 últimas de C2 (cierre 50/50) + 4 primeras de C3 */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 73000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_island');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_mountain');
  const g = new Duel({ seed: 63, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_island')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_mountain')).map(id => mkCard(id, 1));
  }
  g.s.turn = 2;
  g.s.active = 0;
  g.s.phase = 'main1';
  g.s.pending = null;
  g.s.resume = null;
  g.s.players[0].life = 40;
  g.s.players[1].life = 40;
  g.s.players[0].manaPool = {};
  g.s.players[1].manaPool = {};
  g.q.length = 0;
  return g;
}

function addLands(g, pl, id, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(g.enter(pl, mkCard(id, pl), {}));
  return out;
}

function addPerm(g, pl, id, opt) {
  const c = g.enter(pl, mkCard(id, pl), Object.assign({ tapped: false, b2noTriggers: true }, opt || {}));
  if (opt && opt.sick != null) c.sick = !!opt.sick;
  else c.sick = false;
  return c;
}

function flush(g, max = 30) {
  for (let i = 0; i < max && !g.s.pending && g.q.length; i++) g.flush();
}

function pick(g, pred) {
  const q = g.s.pending;
  assert(q && q.type === 'choice', 'Se esperaba elección pendiente');
  const ix = typeof pred === 'number'
    ? pred
    : q.choices.findIndex(ch => !ch.disabled && pred(ch));
  assert(ix >= 0, 'Opción no encontrada: ' + q.choices.map(c => c.label).join(' | '));
  assert(g.chooseExtra(ix), 'chooseExtra devolvió false');
}

function saveRestore(g) {
  return Duel.restore(JSON.parse(JSON.stringify(g.s)));
}

function ensureAuxCards() {
  if (!C.l63_aux_ward) {
    C.l63_aux_ward = {
      id: 'l63_aux_ward',
      name: 'Guardián Rebatir L63',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '2M',
      el: 'M',
      p: 2,
      t: 3,
      types: ['Mago'],
      col: { ward: { mana: 2 } }
    };
  }
  if (!C.l63_aux_surfer) {
    C.l63_aux_surfer = {
      id: 'l63_aux_surfer',
      name: "Silver Surfer, Galactus's Herald",
      type: 'creature',
      cardTypes: ['creature'],
      cost: '3M',
      el: 'M',
      p: 3,
      t: 3,
      legendary: true,
      types: ['Alienígena']
    };
  }
  if (!C.l63_aux_any_enter) {
    C.l63_aux_any_enter = {
      id: 'l63_aux_any_enter',
      name: 'Vigilante Auxiliar L63',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1S',
      el: 'S',
      p: 1,
      t: 1,
      types: ['Soldado'],
      mech: { on: [{ when: 'anyEnter', ops: [{ k: 'gain', n: 1 }] }] }
    };
  }
}

function cleanupAuxCards() {
  delete C.l63_aux_ward;
  delete C.l63_aux_surfer;
  delete C.l63_aux_any_enter;
}

ensureAuxCards();

const TESTS = [
  {
    id: 'c24_036',
    name: 'Planetarium of Wan Shi Tong: adivinar 2, lanzamiento gratis 1/turno (incl. Vigilar B1) y filtro sin objetivo legal',
    fn() {
      // 1) Adivinar 2 a velocidad de instantáneo en turno rival y lanzar criatura del tope gratis
      const g = duel();
      const pln = addPerm(g, 0, 'c24_036');
      addLands(g, 0, 'mtg_island', 1);
      g.P(0).lib.unshift(mkCard('c24_018', 0), mkCard('mtg_island', 0));
      g.endTurn(0);
      assert(g.useAbility(0, pln, 0));
      pick(g, 0); // dejar c24_018 arriba
      pick(g, 0); // dejar mtg_island arriba (el 2.º scry va debajo/arriba)
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_planetarium');
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === true);
      flush(gR);
      assert(gR.P(0).field.some(c => c.id === 'c24_018'), 'Debe lanzar gratis la carta superior');

      // 2) Vigilar B1 (b1_surveil) también dispara Planetarium
      const g2 = duel();
      addPerm(g2, 0, 'c24_036');
      g2.P(0).lib.unshift(mkCard('c24_018', 0), mkCard('mtg_island', 0));
      g2.op({ k: 'b1', a: 'surveil' }, { pl: 0, src: null, targets: [] });
      assert(g2.s.pending && g2.s.pending.action.kind === 'b1_surveil');
      pick(g2, ch => ch.value === 'keep');
      pick(g2, ch => ch.value === 'mill');
      flush(g2);
      assert(g2.s.pending && g2.s.pending.action.kind === 'cp24_planetarium', 'Vigilar B1 debe disparar Planetarium');
      pick(g2, ch => ch.value === true);
      flush(g2);
      assert(g2.P(0).field.some(c => c.id === 'c24_018'));

      // 3) Si el tope es un hechizo con objetivo obligatorio sin objetivos legales, NO se ofrece lanzarlo
      const g3 = duel();
      const pln3 = addPerm(g3, 0, 'c24_036');
      addLands(g3, 0, 'mtg_island', 1);
      g3.P(0).lib.unshift(mkCard('relic25_card_014', 0), mkCard('mtg_island', 0));
      assert(g3.useAbility(0, pln3, 0));
      pick(g3, 0);
      pick(g3, 0);
      flush(g3);
      assert(!g3.s.pending, 'No debe ofrecer lanzar un hechizo sin objetivos legales');
      assert.strictEqual(g3.P(0).lib[0].id, 'relic25_card_014');
    }
  },
  {
    id: 'c24_037',
    name: 'Quicksilver Amulet: {4},{T} pone criatura de la mano al campo a velocidad de instantáneo',
    fn() {
      const g = duel(['c24_035']);
      const qa = addPerm(g, 0, 'c24_037');
      addLands(g, 0, 'mtg_island', 4);
      g.endTurn(0); // turno del rival
      assert(g.useAbility(0, qa, 0));
      const gR = saveRestore(g);
      pick(gR, 0);
      flush(gR);
      assert(gR.P(0).field.some(c => c.id === 'c24_035') && gR.P(0).hand.length === 0);
    }
  },
  {
    id: 'c24_038',
    name: 'Replicator: ETB Comida y {2},{T} copia girada ficha propia heredando propiedades copiables CR 707.2',
    fn() {
      const g = duel();
      const rep = g.enter(0, mkCard('c24_038', 0), {});
      rep.sick = false;
      flush(g);
      assert(g.P(0).field.some(c => g.isFood(c)), 'ETB crea una ficha de Comida');
      const emry = addPerm(g, 0, 'c24_015'); // Emry legendaria en mesa
      const tok = g.cpMake(0, 'c24_015', 1, { notLegendary: true, cardTypes: ['artifact'], copiable: true }, true)[0];
      addLands(g, 0, 'mtg_island', 2);
      assert(g.useAbility(0, rep, 0, tok.uid));
      flush(g);
      assert(!g.s.pending, 'La copia debe heredar notLegendary sin disparar Regla de Leyendas');
      const copies = g.P(0).field.filter(c => c.id === 'c24_015' && c.uid !== emry.uid && c.uid !== tok.uid);
      assert.strictEqual(copies.length, 1);
      assert(copies[0].tapped && copies[0].notLegendary && g.permanentType(copies[0], 'artifact'), 'Debe entrar girada y conservar notLegendary y tipo artefacto');
    }
  },
  {
    id: 'c24_039',
    name: 'Riddlesmith: al lanzar hechizo de artefacto permite robar y luego descartar opcionalmente',
    fn() {
      const g = duel(['c24_007']);
      addPerm(g, 0, 'c24_039');
      addLands(g, 0, 'mtg_island', 2);
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert(g.s.pending && g.s.pending.choices.some(ch => ch.value === false));
      pick(g, ch => ch.value === true);
      pick(g, 0);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, 0);
      assert.strictEqual(g.P(0).grave.length, 1);
    }
  },
  {
    id: 'c24_040',
    name: 'Sewer-veillance Cam: destello, ETB/LTB girar o enderezar con Rebatir, y {3}{U}, sac roba 2',
    fn() {
      const g = duel(['c24_040']);
      const camCard = g.P(0).hand[0];
      assert((C.c24_040.kw || []).includes('flash'));
      addLands(g, 0, 'mtg_island', 6);
      const oppW = addPerm(g, 1, 'l63_aux_ward');
      g.endTurn(0); // lanzar en turno rival con destello
      assert(g.playable(0, camCard.uid), 'Destello permite jugar en turno rival');
      assert(g.play(0, camCard.uid));
      flush(g);
      pick(g, ch => ch.value === oppW.uid);
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'ETB debe comprobar Rebatir del rival');
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === false); // no pagar Ward -> contrarrestada
      flush(gR);
      assert(!gR.s.pending && !oppW.tapped);

      // En campo: sacrificar con {3}{U} roba 2 y dispara LTB sobre criatura propia
      const cam = gR.P(0).field.find(c => c.id === 'c24_040');
      const own = addPerm(gR, 0, 'c24_018', { tapped: false });
      const hand0 = gR.P(0).hand.length;
      assert(gR.useAbility(0, cam, 0));
      flush(gR);
      pick(gR, ch => ch.value === own.uid);
      pick(gR, ch => ch.value === 'tap');
      flush(gR);
      assert.strictEqual(gR.P(0).hand.length - hand0, 2);
      assert(own.tapped);
    }
  },
  {
    id: 'c24_041',
    name: 'Shuri, Wakandan Inventor: reduce {1} a artefactos y {1},{T} como conjuro convierte artefacto en copia no legendaria EOT',
    fn() {
      const g = duel();
      const sh = addPerm(g, 0, 'c24_041');
      assert.strictEqual(g.spellCost(0, C.c24_032, { zone: 'hand', targets: [] }).g, 6);
      const a1 = addPerm(g, 0, 'c24_029');
      const leg = addPerm(g, 0, 'c24_036'); // Planetarium legendario
      addLands(g, 0, 'mtg_island', 1);
      g.endTurn(0); // en turno rival no puede activarse
      assert(!g.abilityOK(sh, g.abilities(sh)[0], 0));
      g.endTurn(1);
      assert(g.useAbility(0, sh, 0));
      pick(g, ch => ch.value === a1.uid);
      pick(g, ch => ch.value === leg.uid);
      flush(g);
      assert.strictEqual(a1.id, 'c24_036');
      assert(a1.notLegendary && g.P(0).field.some(c => c.uid === a1.uid) && g.P(0).field.some(c => c.uid === leg.uid));
      g.endTurn(0);
      assert.strictEqual(g.find(a1.uid).id, 'c24_029');
    }
  },
  {
    id: 'c24_044',
    name: 'Spire of Industry: da {C} sin artefactos y cualquier color con artefacto pagando 1 vida sin contar como daño',
    fn() {
      const g = duel(['c24_027']);
      addPerm(g, 0, 'c24_044');
      assert(!g.playable(0, g.P(0).hand[0].uid));
      addPerm(g, 0, 'c24_029');
      assert(g.playable(0, g.P(0).hand[0].uid));
      const life0 = g.P(0).life;
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert.strictEqual(life0 - g.P(0).life, 1);
      assert(!(g.s.avDamaged && g.s.avDamaged['0:' + g.s.turn]), 'Pagar 1 vida no debe marcar avDamaged');
    }
  },
  {
    id: 'c24_047',
    name: 'Transit Mage: ETB busca artefacto con valor de maná 4 o 5 en la biblioteca y lo pone en la mano',
    fn() {
      const g = duel();
      g.P(0).lib.unshift(mkCard('c24_029', 0), mkCard('c24_034', 0), mkCard('c24_012', 0), mkCard('c24_036', 0));
      g.enter(0, mkCard('c24_047', 0), {});
      flush(g);
      const ids = g.s.pending.choices.filter(c => c.id).map(c => c.id);
      assert(ids.includes('c24_034') && ids.includes('c24_012') && !ids.includes('c24_029') && !ids.includes('c24_036'));
      pick(g, ch => ch.id === 'c24_034');
      flush(g);
      assert(g.P(0).hand.some(c => c.id === 'c24_034'));
    }
  },
  {
    id: 'c24_048',
    name: 'Triplicate Titan: vuelo/vigilancia/arrollar, crea 3 Gólems 3/3 al morir en lote único compatible con Moonlit Meditation',
    fn() {
      const g = duel();
      const tt = addPerm(g, 0, 'c24_048');
      assert(g.kw(tt, 'flying') && g.kw(tt, 'vigilance') && g.kw(tt, 'trample'));
      g.die([tt]);
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c24t_golemFly' && g.kw(c, 'flying')));
      assert(g.P(0).field.some(c => c.id === 'c24t_golemVigilance' && g.kw(c, 'vigilance')));
      assert(g.P(0).field.some(c => c.id === 'c24t_golemTrample' && g.kw(c, 'trample')));

      // Con Moonlit Meditation activa reemplaza las 3 fichas simultáneamente por 3 copias
      const gM = duel(['c24_031']);
      const fi = addPerm(gM, 0, 'c24_018');
      addLands(gM, 0, 'mtg_island', 3);
      assert(gM.play(0, gM.P(0).hand[0].uid, [fi.uid]));
      flush(gM);
      const tt2 = addPerm(gM, 0, 'c24_048');
      gM.die([tt2]);
      flush(gM);
      assert(gM.s.pending && gM.s.pending.action.kind === 'cp24_moon');
      pick(gM, 0);
      flush(gM);
      assert.strictEqual(gM.P(0).field.filter(c => c.id === 'c24_018' && c.token).length, 3, 'Moonlit Meditation debe reemplazar los 3 Gólems en el mismo lote');
      assert.strictEqual(gM.P(0).field.filter(c => /^c24t_golem/.test(c.id)).length, 0);
    }
  },
  {
    id: 'c24_005',
    name: "Saheeli, the Sun's Brilliance: copia con tipo artefacto copiable y prisa, sacrificada al paso final sin robar carta",
    fn() {
      const g = duel();
      const sah = addPerm(g, 0, 'c24_005');
      const rid = addPerm(g, 0, 'c24_039'); // criatura no artefacto, no legendaria
      addLands(g, 0, 'mtg_island', 1);
      addLands(g, 0, 'mtg_mountain', 1);
      assert(g.useAbility(0, sah, 0, rid.uid));
      flush(g);
      const tok = g.P(0).field.find(c => c.token && c.id === 'c24_039');
      assert(tok && g.permanentType(tok, 'artifact') && g.kw(tok, 'haste'));
      assert(tok.cpCopiable24 && (tok.cpCopiable24.cardTypes || []).includes('artifact') && tok.cpCopiable24.copiable, 'El tipo artefacto debe ser parte de los valores copiables');
      const handBeforeEnd = g.P(0).hand.length;
      assert(g.endTurn(0));
      assert(!g.P(0).field.some(c => c.uid === tok.uid), 'La ficha se sacrifica al paso final');
      assert.strictEqual(g.P(0).hand.length, handBeforeEnd, 'LCI 239: Saheeli NO debe robar carta al sacrificar la ficha');
    }
  },
  {
    id: 'c24_011',
    name: 'Darksteel Angel: vuelo, indestructible, no pierdes por vidas<=0 ni mazo vacío y bloquea contadores -1/-1',
    fn() {
      const g = duel();
      const da = addPerm(g, 0, 'c24_011');
      assert(g.kw(da, 'flying') && g.kw(da, 'indestructible'));
      g.hit(0, 50);
      g.checkLife();
      assert.strictEqual(g.s.winner, null);
      g.P(0).lib = [];
      g.draw(0, 1);
      assert.strictEqual(g.s.winner, null);
      g.addCounters(da, -2);
      assert.strictEqual(da.counters || 0, 0);
    }
  },
  {
    id: 'upd022_ecc_93',
    name: "Descendants' Fury: al dañar en combate permite sacrificar una y buscar otra criatura de tipo compartido",
    fn() {
      const g = duel();
      addPerm(g, 0, 'upd022_ecc_93');
      const a1 = addPerm(g, 0, 'c24_016'); // Goblin Artífice
      const a2 = addPerm(g, 0, 'c24_017'); // Vedalken Artífice
      g.P(0).lib.unshift(mkCard('mtg_island', 0), mkCard('c24_018', 0), mkCard('c24_039', 0));
      assert(g.declareAttackers(0, [a1.uid, a2.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      pick(g, ch => ch.value === a1.uid);
      flush(g);
      assert(!g.P(0).field.some(c => c.uid === a1.uid));
      assert(g.P(0).field.some(c => c.id === 'c24_039'));
    }
  },
  {
    id: 'c24_019',
    name: 'Galactus, Devourer of Worlds: ETB exilia con Rebatir y mustattack se desactiva con Silver Surfer',
    fn() {
      const g = duel();
      const oppW = addPerm(g, 1, 'l63_aux_ward');
      const gal = g.enter(0, mkCard('c24_019', 0), {});
      gal.sick = false;
      flush(g);
      assert(g.kw(gal, 'flying') && g.kw(gal, 'trample') && g.kw(gal, 'indestructible') && g.kw(gal, 'mustattack'));
      assert(!g.s.pending.choices.some(ch => ch.value === null), 'ETB es obligatorio si hay objetivo legal');
      pick(g, ch => ch.value === oppW.uid);
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Debe disparar Rebatir al hacer objetivo a permanente rival');
      pick(g, ch => ch.value === false);
      flush(g);
      assert(g.P(1).field.some(c => c.uid === oppW.uid), 'Si no paga Rebatir, el permanente no se exilia');

      // Sin Silver Surfer, debe atacar; con Silver Surfer, Galactus's Herald deja de estar obligado
      assert(g.kw(gal, 'mustattack'));
      const surfer = addPerm(g, 0, 'l63_aux_surfer');
      assert(!g.kw(gal, 'mustattack'), 'Con Silver Surfer no está obligado a atacar');
      g.die([surfer]);
      assert(g.kw(gal, 'mustattack'));
    }
  },
  {
    id: 'c24_023',
    name: 'Iron Man, Bleeding Edge: vuelo y 1 vez/turno al lanzar artefacto permite crear copia no legendaria',
    fn() {
      const g = duel(['c24_029', 'c24_036', 'c24_029']);
      const im = addPerm(g, 0, 'c24_023');
      assert(g.kw(im, 'flying'));
      addLands(g, 0, 'mtg_island', 16);
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      pick(g, ch => ch.value === false); // declinar el 1.º no gasta el límite
      flush(g);
      assert(g.play(0, g.P(0).hand[0].uid)); // lanza c24_036 legendario y lo copia
      flush(g);
      pick(g, ch => ch.value === true); // aceptar el 2.º
      flush(g);
      const plns = g.P(0).field.filter(c => c.id === 'c24_036');
      assert.strictEqual(plns.length, 2);
      assert(plns.some(c => c.token && c.notLegendary) && plns.some(c => !c.token));
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert(!g.s.pending, 'El 3.er artefacto del mismo turno ya no ofrece copiar');
    }
  },
  {
    id: 'c24_024',
    name: 'Iron Man, Master of Machines: vuelo, vigilancia, +1/+0 por cada otro artefacto propio y robo si entró artefacto',
    fn() {
      const g = duel();
      const im = addPerm(g, 0, 'c24_024');
      assert(g.kw(im, 'flying') && g.kw(im, 'vigilance'));
      addPerm(g, 1, 'c24_029'); // rival no cuenta
      g.endTurn(0); g.endTurn(1); // nuevo turno sin artefactos entrados este turno
      assert.strictEqual(g.stats(im).p, 1);
      const h0 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [im.uid]));
      flush(g);
      assert.strictEqual(g.P(0).hand.length - h0, 0);
      g.declareBlockers(1, {});
      g.combatDamage();
      g.endTurn(0); g.endTurn(1);
      addPerm(g, 0, 'c24_029');
      assert.strictEqual(g.stats(im).p, 2);
      const h1 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [im.uid]));
      flush(g);
      assert.strictEqual(g.P(0).hand.length - h1, 1);
    }
  },
  {
    id: 'c24_025',
    name: 'Iron Man, Titan of Innovation: vuelo, prisa, crea Tesoro al atacar y tutoriza artefacto de MV+1 girado',
    fn() {
      const g = duel();
      const im = addPerm(g, 0, 'c24_025', { sick: true });
      assert(g.kw(im, 'flying') && g.kw(im, 'haste'));
      g.P(0).lib.unshift(mkCard('c24_040', 0)); // MV 1 (Tesoro MV 0 + 1)
      assert(g.declareAttackers(0, [im.uid]));
      flush(g);
      pick(g, 0); // sacrificar Tesoro (MV 0)
      pick(g, ch => ch.id === 'c24_040');
      flush(g);
      const cam = g.P(0).field.find(c => c.id === 'c24_040');
      assert(cam && cam.tapped);
    }
  },
  {
    id: 'c24_026',
    name: 'Krang, Utrom Warlord: otorga vuelo, arrollar, indestructible y prisa a otras criaturas artefacto propias',
    fn() {
      const g = duel();
      const kr = addPerm(g, 0, 'c24_026');
      const fi = addPerm(g, 0, 'c24_018', { sick: true });
      const nonArt = addPerm(g, 0, 'c24_015', { sick: true });
      for (const kw of ['flying', 'trample', 'indestructible', 'haste']) {
        assert(g.kw(kr, kw) && g.kw(fi, kw) && !g.kw(nonArt, kw));
      }
    }
  },
  {
    id: 'c24_033',
    name: 'Padeem, Consul of Innovation: antimaleficio a tus artefactos y robo en mantenimiento si empatas o lideras mayor MV',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_033');
      const a = addPerm(g, 0, 'c24_029'); // MV 3
      assert(g.kw(a, 'hexproof'));
      addPerm(g, 1, 'c24_034'); // MV 4 en rival
      const h0 = g.P(0).hand.length;
      g.endTurn(0); g.endTurn(1);
      assert.strictEqual(g.P(0).hand.length - h0, 1, 'Solo robo normal si el rival tiene mayor MV');
      addPerm(g, 0, 'c24_034'); // empate en MV 4
      const h1 = g.P(0).hand.length;
      g.endTurn(0); g.endTurn(1);
      assert.strictEqual(g.P(0).hand.length - h1, 2, 'Empate en mayor MV dispara el robo de mantenimiento');
    }
  },
  {
    id: 'c24_034',
    name: 'Panharmonicon: duplica ETB propios de artefacto/criatura y también anyEnter propios ante entradas rivales',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_034');
      g.enter(0, mkCard('c24_038', 0), {});
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => g.isFood(c)).length, 2, 'ETB de artefacto propio se dispara dos veces');

      addPerm(g, 0, 'l63_aux_any_enter');
      const life0 = g.P(0).life;
      g.enter(1, mkCard('c24_018', 1), {});
      flush(g);
      assert.strictEqual(g.P(0).life - life0, 2, 'Disparo propio anyEnter por entrada de criatura rival se dispara dos veces');
    }
  },
  {
    id: 'upd022_dmr_139',
    name: 'Sneak Attack: {R} pone criatura de la mano al campo con prisa y la sacrifica en el próximo paso final',
    fn() {
      const g = duel(['c24_035']);
      const sa = addPerm(g, 0, 'upd022_dmr_139');
      addLands(g, 0, 'mtg_mountain', 1);
      const creUid = g.P(0).hand[0].uid;
      assert(g.useAbility(0, sa, 0));
      pick(g, ch => ch.value === creUid);
      flush(g);
      const c = g.P(0).field.find(x => x.uid === creUid);
      assert(c && g.kw(c, 'haste') && g.canAttack(c));
      g.endTurn(0);
      assert(!g.P(0).field.some(x => x.uid === creUid));
    }
  },
  {
    id: 'c24_046',
    name: 'Tony Stark // The Invincible Iron Man: lanzamiento modal de cara B desde la mano, transformación y Equipo al combate',
    fn() {
      // 1) Cara B lanzable directamente desde la mano (modal_dfc)
      const g = duel(['c24_046']);
      addLands(g, 0, 'mtg_island', 5);
      addLands(g, 0, 'mtg_mountain', 1);
      const tsHand = g.P(0).hand[0];
      const faces = g.castFaces(0, tsHand, 'hand');
      assert(faces.some(f => f.face === 'modalBack'), 'Debe ofrecer lanzar The Invincible Iron Man desde la mano');
      assert(g.play(0, tsHand.uid));
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === 'modalBack');
      flush(gR);
      const backEntered = gR.P(0).field.find(c => c.id === 'c24_046__b');
      assert(backEntered && gR.kw(backEntered, 'flying') && gR.kw(backEntered, 'haste') && gR.stats(backEntered).p === 5);

      // 2) Cara A: {1},{T} mira 4 y toma artefacto; {4}{U}{R} transforma solo como conjuro y en combate baja y anexa Equipo
      const eqId = Object.keys(C).find(id => (C[id].types || []).includes('Equipo') && C[id].type === 'artifact');
      const g2 = duel([eqId]);
      const ts = addPerm(g2, 0, 'c24_046');
      addLands(g2, 0, 'mtg_island', 6);
      addLands(g2, 0, 'mtg_mountain', 1);
      g2.P(0).lib.unshift(mkCard('mtg_island', 0), mkCard('c24_029', 0), mkCard('mtg_island', 0), mkCard('mtg_island', 0));
      assert(g2.useAbility(0, ts, 0));
      pick(g2, ch => ch.id === 'c24_029');
      flush(g2);
      assert(g2.P(0).hand.some(c => c.id === 'c24_029'));
      assert(g2.useAbility(0, ts, 1));
      flush(g2);
      assert.strictEqual(ts.id, 'c24_046__b');
      assert(g2.beginCombat(0));
      flush(g2);
      pick(g2, ch => ch.id === eqId);
      flush(g2);
      const eqField = g2.P(0).field.find(c => c.id === eqId);
      assert(eqField && eqField.attached && eqField.attached.uid === ts.uid, 'El Equipo bajado debe anexarse a The Invincible Iron Man');
    }
  },
  {
    id: 'c24_052',
    name: 'Big Wheel: arrollar, ETB descartar para robar opcional y Tripular 2 incluso con criatura con mareo',
    fn() {
      const g = duel(['mtg_mountain']);
      const bw = g.enter(0, mkCard('c24_052', 0), {});
      assert(g.kw(bw, 'trample'));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_optionalDiscard');
      pick(g, 0);
      flush(g);
      assert.strictEqual(g.P(0).grave.length, 1);
      assert.strictEqual(g.P(0).hand.length, 1);

      const sickCre = addPerm(g, 0, 'c24_018', { sick: true }); // fuerza 3 >= 2
      assert(g.useAbility(0, bw, 0));
      pick(g, ch => ch.value === sickCre.uid);
      flush(g);
      assert(g.isCreature(bw) && sickCre.tapped);
    }
  },
  {
    id: 'c24_053',
    name: 'Boosted Sloop: amenaza, Tripular 1 y al atacar robas 1 y luego descartas 1 incluso sin estar tripulada',
    fn() {
      const g = duel();
      const bs = addPerm(g, 0, 'c24_053');
      assert(g.kw(bs, 'menace') && !g.isCreature(bs));
      const atk = addPerm(g, 0, 'c24_018');
      const h0 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [atk.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_discard');
      assert.strictEqual(g.P(0).hand.length - h0, 1);
      pick(g, 0);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, h0);
    }
  },
  {
    id: 'c24_054',
    name: 'Borg Scout Sphere: ETB roba 1, Estacionar como conjuro y a 6+ cargas es criatura 5/5 y da vuelo al equipo artefacto',
    fn() {
      const g = duel();
      const bss = g.enter(0, mkCard('c24_054', 0), {});
      flush(g);
      assert.strictEqual(g.P(0).hand.length, 1);
      assert(!g.isCreature(bss));
      const helper = addPerm(g, 0, 'c24_035'); // fuerza 9
      g.endTurn(0); // velocidad de conjuro: bloqueada en turno rival
      assert(!g.abilityOK(bss, g.abilities(bss).find(a => a.cpStation), 0));
      g.endTurn(1);
      assert(g.useAbility(0, bss, 0));
      pick(g, ch => ch.value === helper.uid);
      flush(g);
      const fi = addPerm(g, 0, 'c24_018');
      assert(g.isCreature(bss) && g.kw(bss, 'flying') && g.kw(fi, 'flying'));
    }
  },
  {
    id: 'c24_055',
    name: "Captain America's Motorcycle: destello, Tripular 1 y ETB +2/+0 a criatura o Vehículo con Rebatir",
    fn() {
      const g = duel();
      const oppW = addPerm(g, 1, 'l63_aux_ward');
      const moto = g.enter(0, mkCard('c24_055', 0), {});
      assert(g.kw(moto, 'flash'));
      flush(g);
      assert(g.s.pending.choices.some(ch => ch.value === moto.uid), 'Puede elegir el propio Vehículo');
      pick(g, ch => ch.value === oppW.uid);
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Debe disparar Rebatir sobre criatura rival');
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(g.stats(oppW).p, 2, 'Sin pagar Rebatir no recibe +2/+0');

      const ownV = addPerm(g, 0, 'c24_052');
      g.enter(0, mkCard('c24_055', 0), {});
      flush(g);
      pick(g, ch => ch.value === ownV.uid);
      flush(g);
      assert.strictEqual(g.stats(ownV).p, 6);
    }
  }
];

if (require.main === module && process.env.MR_AUDIT_FILTER_ID) {
  const target = process.env.MR_AUDIT_FILTER_ID;
  const item = TESTS.find(t => t.id === target);
  if (!item) { cleanupAuxCards(); process.exit(2); }
  try {
    item.fn();
    cleanupAuxCards();
    console.log('PASS_ID:' + target);
    process.exit(0);
  } catch (e) {
    cleanupAuxCards();
    console.error('FAIL_ID:' + target + ' -> ' + (e && e.message || e));
    process.exit(1);
  }
} else {
  let passed = 0;
  for (const t of TESTS) {
    t.fn();
    passed++;
    console.log('PASS 063 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 063 completado:', passed, 'pruebas');
}

module.exports = TESTS;
