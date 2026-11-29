/* Suite de auditoría individual v0.2.65 — 20 últimas de C4 (cierre 50/50) + 5 primeras de C5 */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 75000;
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
  const g = new Duel({ seed: 65, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_island')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_mountain')).map(id => mkCard(id, 1));
  }
  g.s.turn = 3;
  g.s.active = 0;
  g.s.prio = 0;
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
  for (let i = 0; i < n; i++) {
    const c = g.enter(pl, mkCard(id, pl), {});
    c.tapped = false;
    c.sick = false;
    out.push(c);
  }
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
  if (!C.l65_aux_ward) {
    C.l65_aux_ward = {
      id: 'l65_aux_ward',
      name: 'Guardián Rebatir L65',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '2M',
      el: 'M',
      p: 2,
      t: 4,
      types: ['Mago'],
      col: { ward: { mana: 2 } }
    };
  }
  if (!C.l65_aux_bear) {
    C.l65_aux_bear = {
      id: 'l65_aux_bear',
      name: 'Oso Auxiliar L65',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '2',
      el: '',
      p: 2,
      t: 2,
      types: ['Oso']
    };
  }
}

function cleanupAuxCards() {
  delete C.l65_aux_ward;
  delete C.l65_aux_bear;
}

ensureAuxCards();

const TESTS = [
  {
    id: 'b3_azul_05',
    name: 'Efficient Construction: crea Tóptero 1/1 volador al lanzar artefacto propio (no rival ni no-artefacto)',
    fn() {
      const g = duel(['c24_067', 'l65_aux_bear']);
      addLands(g, 0, 'mtg_island', 4);
      addPerm(g, 0, 'b3_azul_05');
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1);

      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1, 'Criatura no artefacto no dispara');

      addLands(g, 1, 'mtg_island', 2);
      const oppArt = mkCard('c24_067', 1);
      g.P(1).hand.push(oppArt);
      g.s.active = 1; g.s.prio = 1;
      assert(g.play(1, oppArt.uid));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1, 'Artefacto del rival no dispara');
    }
  },
  {
    id: 'c24_087',
    name: 'Iron Spider, Stark Upgrade: contadores a criaturas artefacto/Vehículos y {2} + quitar 2 contadores como coste (sin duplicarse con Cámara)',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_island', 5);
      const sp = addPerm(g, 0, 'c24_087');
      const veh = addPerm(g, 0, 'c24_072');
      const wp = addPerm(g, 0, 'b1_mh3_298');
      assert(g.kw(sp, 'vigilance'));

      assert(g.useAbility(0, sp, 0));
      assert.strictEqual(sp.counters, 1);
      assert.strictEqual(veh.counters, 1);
      assert.strictEqual(wp.counters || 0, 0, 'Artefacto no criatura no Vehículo no recibe contador');

      g.addCounters(sp, 3); // total 4 en sp + 1 en veh = 5
      const cam = addPerm(g, 0, 'c24_067');
      const hand0 = g.P(0).hand.length;
      assert(g.useAbility(0, sp, 1));
      g = saveRestore(g);
      const spCur = g.P(0).field.find(c => c.id === 'c24_087');
      pick(g, ch => ch.value === spCur.uid);
      pick(g, ch => ch.value === spCur.uid);
      const camCur = g.P(0).field.find(c => c.id === 'c24_067');
      assert(g.s.pending && g.s.pending.title.includes('Camera'));
      pick(g, ch => ch.value === camCur.uid);
      flush(g);

      assert.strictEqual(g.P(0).hand.length - hand0, 2, 'Cámara copia el robo de carta -> roba 2');
      const totalCtrs = (spCur.counters || 0) + (g.P(0).field.find(c => c.id === 'c24_072').counters || 0);
      assert.strictEqual(totalCtrs, 3, 'Solo debe pagar 2 contadores como coste una vez (quedan 3 de 5)');
    }
  },
  {
    id: 'c24_092',
    name: 'Pia, Determined Rebuilder: ETB Tóptero 1/1 volador y {5}{R} +X/+0 respetando Rebatir',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_mountain', 6);
      const oppW = addPerm(g, 1, 'l65_aux_ward');
      const pia = g.enter(0, mkCard('c24_092', 0), {});
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1);

      assert(g.useAbility(0, pia, 0, oppW.uid));
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Debe disparar Rebatir al hacer objetivo a criatura rival');
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(g.stats(g.P(1).field.find(c => c.uid === oppW.uid)).p, 2, 'Sin pagar Rebatir no aplica +X/+0');

      addLands(g, 0, 'mtg_mountain', 6);
      assert(g.useAbility(0, pia, 0, pia.uid));
      assert.strictEqual(g.stats(g.P(0).field.find(c => c.uid === pia.uid)).p, 3, 'Sobre propia da +X/+0 (1 artefacto)');
    }
  },
  {
    id: 'c24_093',
    name: 'Rapid Augmenter: prisa a fuerza base 1 y contador + imbloqueable solo si no fue lanzada',
    fn() {
      const g = duel(['c24_096']); // Sai 1/4 en mano
      addLands(g, 0, 'mtg_island', 3);
      const ra = addPerm(g, 0, 'c24_093');
      assert(g.kw(ra, 'haste'));

      const tok = g.createTokens(0, 'b3t_thopter', 1)[0]; // ficha 1/1 no lanzada
      flush(g);
      assert(g.kw(tok, 'haste'), 'Ficha base 1 gana prisa');
      assert.strictEqual(ra.counters, 1, 'Criatura no lanzada da +1/+1 a Rapid Augmenter');
      assert(g.kw(ra, 'unblockable'), 'Rapid Augmenter no puede ser bloqueado este turno');

      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      const sai = g.P(0).field.find(c => c.id === 'c24_096');
      assert(g.kw(sai, 'haste'), 'Sai 1/4 con fuerza base 1 gana prisa');
      assert.strictEqual(ra.counters, 1, 'Criatura lanzada NO añade contador extra a Rapid Augmenter');
    }
  },
  {
    id: 'c24_094',
    name: 'Ravenous Robots: crea Robot 1/1 al lanzar artefacto y {R},{T} da prisa a fichas de criatura',
    fn() {
      const g = duel(['c24_067']);
      addLands(g, 0, 'mtg_mountain', 3);
      const rr = addPerm(g, 0, 'c24_094');
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      const rob = g.P(0).field.find(c => c.id === 'c24t_robot');
      assert(rob && !g.kw(rob, 'haste'));

      assert(g.useAbility(0, rr, 0));
      assert(g.kw(rob, 'haste'));
    }
  },
  {
    id: 'c24_096',
    name: 'Sai, Master Thopterist: Tóptero al lanzar artefacto y {1}{U} sacrificando 2 artefactos no criatura roba carta',
    fn() {
      let g = duel(['c24_067']);
      addLands(g, 0, 'mtg_island', 5);
      const sai = addPerm(g, 0, 'c24_096');
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1);

      const wp1 = addPerm(g, 0, 'b1_mh3_298');
      const wp2 = addPerm(g, 0, 'b1_mh3_298');
      const cam = g.P(0).field.find(c => c.id === 'c24_067');
      if (cam) cam.tapped = true; // aislar prueba de Sai respecto a Peter Parker's Camera
      const hand0 = g.P(0).hand.length;
      assert(g.useAbility(0, sai, 0));
      g = saveRestore(g);
      const wp1Cur = g.P(0).field.find(c => c.uid === wp1.uid);
      const wp2Cur = g.P(0).field.find(c => c.uid === wp2.uid);
      pick(g, ch => ch.value === wp1Cur.uid);
      pick(g, ch => ch.value === wp2Cur.uid);
      flush(g);
      assert.strictEqual(g.P(0).hand.length - hand0, 1, 'Debe robar 1 tras sacrificar ambos artefactos no criatura');
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b1_mh3_298').length, 0);
    }
  },
  {
    id: 'c24_097',
    name: 'Surge Conductor: prolifera todos los tipos de contadores (incl. shield, stun y poison) al entrar otro artefacto no ficha',
    fn() {
      const g = duel();
      const own = addPerm(g, 0, 'c24_081');
      own.shield = 1;
      const reactor = addPerm(g, 0, 'c24_059');
      g.cpCounter(reactor, 'charge', 1);
      const opp = addPerm(g, 1, 'l65_aux_bear');
      opp.stun = 1;
      g.P(1).poison = 1;
      addPerm(g, 0, 'c24_097'); // entra después para probar la entrada de la ficha aislada

      g.createTokens(0, 'b3t_thopter', 1);
      flush(g);
      assert.strictEqual(own.shield, 1, 'Ficha no dispara Surge Conductor');
      assert.strictEqual(own.counters, 2, 'Ficha no prolifera contadores');

      g.enter(0, mkCard('b1_mh3_298', 0), {});
      flush(g);
      assert.strictEqual(own.counters, 3, 'Prolifera +1/+1 (2 -> 3)');
      assert.strictEqual(own.shield, 2, 'Prolifera shield propio (1 -> 2)');
      assert.strictEqual(reactor.avCounters.charge, 2, 'Prolifera carga (1 -> 2)');
      assert.strictEqual(opp.stun, 2, 'Prolifera stun rival (1 -> 2)');
      assert.strictEqual(g.P(1).poison, 2, 'Prolifera veneno rival (1 -> 2)');
    }
  },
  {
    id: 'c24_098',
    name: 'Teo, Spirited Glider: volar, 1 disparo al atacar con voladoras (roba/descarta y +1/+1 si no tierra)',
    fn() {
      let g = duel(['c24_067']);
      const teo = addPerm(g, 0, 'c24_098');
      const thop = addPerm(g, 0, 'b3t_thopter');
      assert(g.kw(teo, 'flying'));

      assert(g.declareAttackers(0, [teo.uid, thop.uid]));
      flush(g);
      assert.strictEqual(g.q.length, 0, 'Solo un disparo por grupo de voladoras atacantes');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c24_067');
      assert(g.s.pending);
      const teoCur = g.P(0).field.find(c => c.id === 'c24_098');
      pick(g, ch => ch.value === teoCur.uid);
      flush(g);
      assert.strictEqual(teoCur.counters, 1);
    }
  },
  {
    id: 'b3_azul_rojo_09',
    name: 'Third Path Iconoclast: Soldado artefacto 1/1 al lanzar no-criatura (no criatura artefacto)',
    fn() {
      const g = duel(['c24_067', 'c24_069']);
      addLands(g, 0, 'mtg_island', 5);
      addPerm(g, 0, 'b3_azul_rojo_09');
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_artsoldier').length, 1);

      assert(g.play(0, g.P(0).hand[0].uid)); // criatura artefacto
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_artsoldier').length, 1);
    }
  },
  {
    id: 'c24_102',
    name: 'Thopter Fabricator: volar, Crew 2 y crea Tóptero 1/1 volador en tu 2.º robo del turno',
    fn() {
      const g = duel();
      const fab = addPerm(g, 0, 'c24_102');
      assert(g.kw(fab, 'flying'));
      g.draw(0, 1);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 0);
      g.draw(0, 1);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1);
      g.draw(0, 1);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1);
    }
  },
  {
    id: 'c24_104',
    name: 'Thought Monitor: afinidad por artefactos, volar y roba 2 cartas al entrar',
    fn() {
      const g = duel(['c24_104']);
      addLands(g, 0, 'mtg_island', 3);
      for (let i = 0; i < 4; i++) addPerm(g, 0, 'b1_mh3_298');
      const card = g.P(0).hand[0];
      assert.strictEqual(g.spellCost(0, C[card.id], { zone: 'hand', card }).g, 2, 'Afinidad reduce {6}{U} a {2}{U}');
      const handBefore = g.P(0).hand.length - 1;
      assert(g.play(0, card.uid));
      flush(g);
      const tm = g.P(0).field.find(c => c.id === 'c24_104');
      assert(tm && g.kw(tm, 'flying'), 'Thought Monitor debe tener volar (flying)');
      assert.strictEqual(g.P(0).hand.length - handBefore, 2, 'Al entrar roba 2 cartas');
    }
  },
  {
    id: 'c24_083',
    name: 'Draconic Visitor: reemplaza fichas artefacto (incl. copias convertidas en artefacto como Saheeli) por Dragones 5/5 con volar',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_island', 2);
      addLands(g, 0, 'mtg_mountain', 2);
      addPerm(g, 0, 'c24_083');
      g.createTokens(0, 'b3t_thopter', 2);
      g.createTokens(0, 'bt_human', 1);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24t_dragon').length, 2);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'bt_human').length, 1, 'Ficha no artefacto intacta');

      const sah = addPerm(g, 0, 'c24_005');
      const bear = addPerm(g, 0, 'l65_aux_bear');
      assert(g.useAbility(0, sah, 0, bear.uid));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24t_dragon').length, 3, 'Copia de criatura convertida en artefacto también se reemplaza por Dragón');
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'l65_aux_bear' && c.token).length, 0);
    }
  },
  {
    id: 'c24_085',
    name: 'Hangarback Walker: entra con X contadores por {X}{X}, {1},{T} añade contador y crea Tópteros al morir',
    fn() {
      const g = duel(['c24_085']);
      addLands(g, 0, 'mtg_island', 5);
      assert(g.play(0, g.P(0).hand[0].uid));
      pick(g, ch => ch.value === 2);
      flush(g);
      const hw = g.P(0).field.find(c => c.id === 'c24_085');
      assert(hw && hw.counters === 2);
      hw.sick = false;
      assert(g.useAbility(0, hw, 0));
      assert.strictEqual(hw.counters, 3);
      g.die([hw]);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 3);
    }
  },
  {
    id: 'c24_086',
    name: 'Iron Man, Tony Stark: volar, +1/+0 a atacantes y crea Robot Héroe 2/1 volador al lanzar hechizo rojo',
    fn() {
      const g = duel(['relic25_card_009']);
      addLands(g, 0, 'mtg_mountain', 2);
      const im = addPerm(g, 0, 'c24_086');
      assert(g.kw(im, 'flying'));
      assert.strictEqual(g.stats(im).p, 3);

      assert(g.play(0, g.P(0).hand[0].uid, ['P1']));
      flush(g);
      const hero = g.P(0).field.find(c => c.id === 'c24t_robotHero');
      assert(hero && g.kw(hero, 'flying') && g.stats(hero).p === 2 && g.stats(hero).t === 1);

      assert(g.declareAttackers(0, [im.uid]));
      assert.strictEqual(g.stats(im).p, 4, 'Atacantes ganan +1/+0');
    }
  },
  {
    id: 'c24_088',
    name: 'Leonardo da Vinci: {3}{U}{U} fija F/R de Tópteros a cartas en mano EOT y {2}{U},{T} copia artefacto descartado como Tóptero 0/2',
    fn() {
      let g = duel(['c24_059', 'mtg_island', 'mtg_island']);
      addLands(g, 0, 'mtg_island', 8);
      const leo = addPerm(g, 0, 'c24_088');
      const thop = addPerm(g, 0, 'b3t_thopter');
      assert(g.useAbility(0, leo, 0));
      assert.deepStrictEqual(g.stats(thop), { p: 3, t: 3 });
      g.cleanup(0);
      assert.deepStrictEqual(g.stats(thop), { p: 1, t: 1 }, 'F/R X/X revierte al final del turno');

      assert(g.useAbility(0, leo, 1));
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c24_059');
      flush(g);
      assert(g.P(0).exile.some(c => c.id === 'c24_059'));
      const copy = g.P(0).field.find(c => c.id === 'c24_059' && c.token);
      assert(copy && g.isCreature(copy) && g.kw(copy, 'flying') && g.hasType(copy, 'Tóptero'));
      assert.deepStrictEqual(g.stats(copy), { p: 0, t: 2 });
    }
  },
  {
    id: 'b1_mkc_109',
    name: 'Mechanized Production: copia artefacto encantado en mantenimiento y gana con 8 del mismo nombre',
    fn() {
      const g = duel(['b1_mkc_109']);
      addLands(g, 0, 'mtg_island', 4);
      const dr = addPerm(g, 0, 'c24_059');
      assert(g.play(0, g.P(0).hand[0].uid, [dr.uid]));

      g.createTokens(0, 'b3t_thopter', 7);
      g.endTurn(0);
      g.endTurn(1);
      while (g.s.pending) pick(g, ch => ch.value === false);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24_059').length, 2);
      assert.strictEqual(g.s.winner, null, 'Con 7 Tópteros aún no gana');

      g.createTokens(0, 'b3t_thopter', 1); // 8 Thopters
      g.endTurn(0);
      g.endTurn(1);
      while (g.s.pending) pick(g, ch => ch.value === false);
      assert.strictEqual(g.s.winner, 0, 'Con 8 artefactos del mismo nombre gana la partida');
    }
  },
  {
    id: 'c24_090',
    name: "Mm'menon, the Right Hand: múltiples artefactos desde el tope y {U} en artefactos (incl. Sol Ring / Powerstone) solo desde fuera de la mano",
    fn() {
      const g = duel(['c24_068'], [], ['c24_068', 'c24_067']);
      addPerm(g, 0, 'c24_090');
      const wp = addPerm(g, 0, 'b1_mh3_298'); // Worn Powerstone (enters tapped by default)
      wp.tapped = false;
      addPerm(g, 0, 'c24_049');    // Sol Ring

      const top1 = g.P(0).lib[0]; // Rimefire Torque {1}{U}
      const handSpell = g.P(0).hand[0]; // Rimefire Torque {1}{U}
      assert(!g.playable(0, handSpell.uid), 'No puede usar maná azul de Mmmenon desde la mano');
      assert(g.canExternal(0, top1.uid, 'library'), 'Worn Powerstone + Sol Ring sí pagan {1}{U} desde la cima');
      assert(g.castExternal(0, top1.uid, 'library'));
      flush(g);
      if (g.s.pending) pick(g, 0);

      const top2 = g.P(0).lib[0]; // Camera {1}
      assert(g.canExternal(0, top2.uid, 'library'), 'Permite lanzar varios artefactos por turno desde la cima');
    }
  },
  {
    id: 'c24_091',
    name: "Mm'menon, Uthros Exile: volar y +1/+1 en criatura objetivo al entrar artefacto respetando Rebatir",
    fn() {
      let g = duel();
      const mm = addPerm(g, 0, 'c24_091');
      assert(g.kw(mm, 'flying'));
      const oppW = addPerm(g, 1, 'l65_aux_ward');

      g.enter(0, mkCard('c24_059', 0), {});
      flush(g);
      g = saveRestore(g);
      const oppCur = g.P(1).field.find(c => c.uid === oppW.uid);
      pick(g, ch => ch.value === oppCur.uid);
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Debe disparar Rebatir al elegir criatura rival');
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(oppCur.counters || 0, 0, 'Sin pagar Rebatir no pone contador');
    }
  },
  {
    id: 'b1_tla_64',
    name: 'The Mechanist, Aerial Artisan: Pista al lanzar no-criatura y anima ficha como Constructo 3/1 voladora limpiando Constructo al final',
    fn() {
      const g = duel(['c24_067']);
      addLands(g, 0, 'mtg_island', 3);
      const mech = addPerm(g, 0, 'b1_tla_64');
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      const clue = g.P(0).field.find(c => c.id === 'bt_clue');
      assert(clue);

      assert(g.useAbility(0, mech, 0, clue.uid));
      assert(g.isCreature(clue) && g.kw(clue, 'flying') && g.hasType(clue, 'Constructo'));
      assert.deepStrictEqual(g.stats(clue), { p: 3, t: 1 });

      g.cleanup(0);
      assert(!g.isCreature(clue) && !g.kw(clue, 'flying'), 'Deja de ser criatura 3/1 con volar');
      assert(!g.hasType(clue, 'Constructo'), 'Debe perder también el subtipo temporal Constructo al cleanup');
    }
  },
  {
    id: 'b3_azul_09',
    name: 'Thopter Spy Network: Tóptero en mantenimiento con artefacto y roba 1 carta por grupo de criaturas artefacto que dañen jugador',
    fn() {
      const g = duel();
      addPerm(g, 0, 'b3_azul_09');
      g.endTurn(0); g.endTurn(1);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 0, 'Sin artefacto no crea Tóptero');

      addPerm(g, 0, 'c24_059');
      g.endTurn(0); g.endTurn(1);
      while (g.s.pending) pick(g, ch => ch.value === false);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'b3t_thopter').length, 1);

      const t1 = addPerm(g, 0, 'b3t_thopter');
      const t2 = addPerm(g, 0, 'b3t_thopter');
      const hand0 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [t1.uid, t2.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert.strictEqual(g.P(0).hand.length - hand0, 1, 'Roba exactamente 1 carta por el grupo');
    }
  },
  {
    id: 'c5_003',
    name: 'Atzocan Seer: {T} da cualquier color y sacrificar (con mareo) devuelve Dinosaurio del cementerio',
    fn() {
      const g = duel();
      const seer = addPerm(g, 0, 'c5_003', { sick: true });
      assert(!g.manaSources(0, { g: 0, c: ['V'] }).some(s => s.card && s.card.uid === seer.uid), 'Con mareo no da maná');
      assert(!g.abilityOK(seer, g.abilities(seer)[0], 0), 'Sin Dinosaurio en cementerio no activa sacrificar');

      g.P(0).grave.push(mkCard('c5_004', 0));
      assert(g.abilityOK(seer, g.abilities(seer)[0], 0));
      assert(g.useAbility(0, seer, 0));
      if (g.s.pending) pick(g, 0);
      assert(!g.find(seer.uid));
      assert(g.P(0).hand.some(c => c.id === 'c5_004'));
    }
  },
  {
    id: 'c5_004',
    name: 'Bellowing Aegisaur: Enfurecer pone +1/+1 en cada otra criatura propia y respeta blanked',
    fn() {
      const g = duel();
      const aegi = addPerm(g, 0, 'c5_004');
      const other = addPerm(g, 0, 'c5_003');
      g.hurt(aegi, 1, false, 1, null);
      flush(g);
      assert.strictEqual(other.counters, 1);
      assert.strictEqual(aegi.counters || 0, 0);

      aegi.b2blankTurn = g.s.turn;
      g.hurt(aegi, 1, false, 1, null);
      flush(g);
      assert.strictEqual(other.counters, 1, 'Blanked NO debe disparar Enfurecer');
    }
  },
  {
    id: 'c5_005',
    name: 'Commune with Dinosaurs: mira 5, toma Dinosaurio o tierra a la mano y pone el resto al fondo',
    fn() {
      let g = duel(['c5_005'], [], ['c24_067', 'c5_004', 'mtg_island', 'c24_069', 'c24_059', 'c24_072']);
      addLands(g, 0, 'mtg_forest', 1);
      const libBefore = g.P(0).lib.length;
      assert(g.play(0, g.P(0).hand[0].uid));
      assert(g.s.pending);
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c5_004');
      flush(g);
      assert(g.P(0).hand.some(c => c.id === 'c5_004'));
      assert.strictEqual(g.P(0).lib.length, libBefore - 1);
    }
  },
  {
    id: 'mtg_curious_altisaur',
    name: 'Curious Altisaur: alcance, vigilancia y roba carta por cada Dinosaurio que dañe en combate',
    fn() {
      const g = duel();
      const alt = addPerm(g, 0, 'mtg_curious_altisaur');
      const scav = addPerm(g, 0, 'c5_007');
      assert(g.kw(alt, 'reach') && g.kw(alt, 'vigilance'));
      const hand0 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [alt.uid, scav.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert.strictEqual(g.P(0).hand.length - hand0, 2, 'Roba 1 por cada Dinosaurio que dañó');
    }
  },
  {
    id: 'c5_007',
    name: 'Deathgorge Scavenger: al entrar/atacar exilia carta de cementerio (criatura +2 vidas; no-criatura +1/+1 EOT)',
    fn() {
      const g = duel();
      g.P(1).grave.push(mkCard('c5_004', 1), mkCard('c24_059', 1));
      const dgs = g.enter(0, mkCard('c5_007', 0), {});
      dgs.sick = false;
      flush(g);
      pick(g, ch => ch.id === 'c5_004');
      assert.strictEqual(g.P(0).life, 42);

      assert(g.declareAttackers(0, [dgs.uid]));
      flush(g);
      pick(g, ch => ch.id === 'c24_059');
      assert.deepStrictEqual(g.stats(dgs), { p: 4, t: 3 });
      g.declareBlockers(1, {});
      g.combatDamage();
      g.cleanup(0);
      assert.deepStrictEqual(g.stats(dgs), { p: 3, t: 2 });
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
    console.log('PASS 065 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 065 completado:', passed, 'pruebas');
}

module.exports = TESTS;
