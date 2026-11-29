/* Suite de auditoría individual v0.2.64 — 23 últimas de C3 (cierre 50/50) + 2 primeras de C4 */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 74000;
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
  const g = new Duel({ seed: 64, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  if (!C.l64_aux_ward) {
    C.l64_aux_ward = {
      id: 'l64_aux_ward',
      name: 'Guardián Rebatir L64',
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
  if (!C.l64_aux_bear) {
    C.l64_aux_bear = {
      id: 'l64_aux_bear',
      name: 'Oso Auxiliar L64',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '2',
      el: '',
      p: 2,
      t: 2,
      types: ['Oso']
    };
  }
  if (!C.l64_aux_cantlose) {
    C.l64_aux_cantlose = {
      id: 'l64_aux_cantlose',
      name: 'Ángel Escudo L64',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '4',
      el: '',
      p: 3,
      t: 3,
      types: ['Ángel'],
      mech: { cantLose24: true }
    };
  }
}

function cleanupAuxCards() {
  delete C.l64_aux_ward;
  delete C.l64_aux_bear;
  delete C.l64_aux_cantlose;
}

ensureAuxCards();

const TESTS = [
  {
    id: 'c24_056',
    name: "Chief Miles O'Brien: 2.º robo dobla todos los contadores (incl. +1/+1, carga, stun y shield)",
    fn() {
      let g = duel();
      addPerm(g, 0, 'c24_056');
      const art = addPerm(g, 0, 'c24_059');
      g.cpCounter(art, 'charge', 3);
      const cre = addPerm(g, 0, 'c24_081');
      cre.stun = 1;
      cre.shield = 2;

      g.draw(0, 1);
      flush(g);
      assert(!g.s.pending, '1.er robo no dispara');

      g.draw(0, 1);
      flush(g);
      assert(g.s.pending, '2.º robo dispara');
      g = saveRestore(g);
      const creCur = g.P(0).field.find(c => c.id === 'c24_081');
      pick(g, ch => ch.value === creCur.uid);
      flush(g);
      assert.strictEqual(creCur.counters, 4, 'Debe doblar contadores +1/+1 (2 -> 4)');
      assert.strictEqual(creCur.stun, 2, 'Debe doblar contadores de aturdimiento (1 -> 2)');
      assert.strictEqual(creCur.shield, 4, 'Debe doblar contadores de escudo (2 -> 4)');

      g.draw(0, 1);
      flush(g);
      assert(!g.s.pending, '3.er robo no dispara');
    }
  },
  {
    id: 'c24_060',
    name: 'Dynamite Diver: tripula con fuerza +2 (respeta blanked) y al morir hace 1 daño con Rebatir',
    fn() {
      let g = duel();
      const diver = addPerm(g, 0, 'c24_060');
      const balloon = addPerm(g, 0, 'c24_078'); // Crew 3
      const oppW = addPerm(g, 1, 'l64_aux_ward');

      const crewIx = g.abilities(balloon).findIndex(a => a.cpCrew);
      assert(g.abilityOK(balloon, g.abilities(balloon)[crewIx], crewIx), '1/1 con +2 fuerza tripulación alcanza Crew 3');
      diver.b2blankTurn = g.s.turn;
      assert(!g.abilityOK(balloon, g.abilities(balloon)[crewIx], crewIx), 'Si pierde habilidades solo aporta fuerza 1');
      delete diver.b2blankTurn;

      assert(g.useAbility(0, balloon, crewIx));
      pick(g, ch => ch.value === diver.uid);
      assert(g.isCreature(balloon) && diver.tapped);

      g.die([diver]);
      flush(g);
      g = saveRestore(g);
      pick(g, ch => ch.value === oppW.uid);
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Al hacer objetivo a criatura con Rebatir debe preguntar Rebatir');
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(oppW.damage || 0, 0, 'Sin pagar Rebatir el daño queda contrarrestado');
    }
  },
  {
    id: 'c24_063',
    name: 'Gavel of the Righteous: carga al combate, +1/+1 por contador, dañar dos veces 4+ y equipar quitando 1 contador como coste',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_island', 5);
      const gavel = addPerm(g, 0, 'c24_063');
      const cam = addPerm(g, 0, 'c24_067');
      const cre = addPerm(g, 0, 'l64_aux_bear');

      g.beginCombat(0);
      assert(g.s.pending && g.s.pending.title.includes('Camera'), 'Camera pregunta si copiar el disparo de Gavel o resolver sin copiar');
      pick(g, ch => ch.value === null);
      flush(g);
      assert.strictEqual(gavel.avCounters.charge, 1, 'Gana 1 carga al inicio del combate');
      g.s.phase = 'main1';
      g.s.step = null;

      gavel.stun = 1; // 1 charge + 1 stun = 2 counters totales
      const rmIx = g.abilities(gavel).findIndex(a => a.b2k === 2402);
      assert(g.useAbility(0, gavel, rmIx, cre.uid));
      pick(g, ch => ch.value === 'charge'); // quita charge, queda 1 stun
      // Peter Parker's Camera ofrece copiar la habilidad de equipar
      assert(g.s.pending && g.s.pending.title.includes('Camera'));
      pick(g, ch => ch.value === cam.uid);
      flush(g);
      if (g.s.pending) pick(g, ch => ch.value === null); // mantener objetivo
      flush(g);
      assert.strictEqual(gavel.avCounters.charge, 0, 'Quitar contador es coste: copiar no quita un segundo contador');
      assert.strictEqual(gavel.stun, 1, 'Conserva el contador stun tras copiar');
      assert.deepStrictEqual(g.stats(cre), { p: 3, t: 3 }, 'Equipada +1/+1 por el contador stun restante');

      g.cpCounter(gavel, 'charge', 3); // 3 charges + 1 stun = 4 contadores
      assert(g.kw(cre, 'double'), 'Con 4 contadores totales (incl. stun) otorga dañar dos veces');
      gavel.b2blankTurn = g.s.turn;
      assert(!g.kw(cre, 'double'), 'Blanked deja de dar dañar dos veces');
      assert.deepStrictEqual(g.stats(cre), { p: 2, t: 2 }, 'Blanked deja de dar +1/+1');
      g = saveRestore(g);
      assert.strictEqual(g.P(0).field.find(c => c.id === 'c24_063').stun, 1);
    }
  },
  {
    id: 'c24_064',
    name: 'Golem Foundry: carga opcional al lanzar artefacto propio, crear Gólem 3/3 y coste de 3 cargas con Cámara',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_island', 6);
      const gf = addPerm(g, 0, 'c24_064');
      const cam = addPerm(g, 0, 'c24_067');

      addLands(g, 1, 'mtg_island', 2);
      const oppArt = mkCard('c24_063', 1);
      g.P(1).hand.push(oppArt);
      g.s.active = 1; g.s.prio = 1;
      assert(g.play(1, oppArt.uid));
      flush(g);
      assert(!g.s.pending, 'No dispara con artefactos del rival');

      g.s.active = 0; g.s.prio = 0;
      const ownArt = mkCard('c24_063', 0);
      g.P(0).hand.push(ownArt);
      assert(g.play(0, ownArt.uid));
      flush(g);
      assert(g.s.pending, 'Dispara opcional al lanzar artefacto propio');
      if (g.s.pending.title.includes('Camera')) {
        pick(g, ch => ch.value === null);
        flush(g);
      }
      pick(g, ch => ch.value === true);
      flush(g);
      assert.strictEqual(gf.avCounters.charge, 1);

      g.cpCounter(gf, 'charge', 5); // total 6
      assert(g.useAbility(0, gf, 0));
      g = saveRestore(g);
      pick(g, ch => ch.value === g.P(0).field.find(x => x.id === 'c24_067').uid);
      flush(g);
      const gfAfter = g.P(0).field.find(x => x.id === 'c24_064');
      const golems = g.P(0).field.filter(x => x.id === 'c24t_golem');
      assert.strictEqual(golems.length, 2, 'Cámara copia el efecto y crea 2 Gólems 3/3');
      assert.strictEqual(gfAfter.avCounters.charge, 3, 'Solo debe pagar 3 cargas una vez (quedan 3 de 6)');
    }
  },
  {
    id: 'c24_067',
    name: "Peter Parker's Camera: no se auto-gira y copia habilidad con nuevo objetivo aunque la fuente haya salido del campo",
    fn() {
      let g = duel();
      const cam = addPerm(g, 0, 'c24_067');
      assert.strictEqual(cam.avCounters.film, 3, 'Entra con 3 contadores film');

      // Caso 1: Animar Camera con criatura artefacto y tener solo 1 Isla -> NO puede girarse a sí misma
      addLands(g, 0, 'mtg_island', 1);
      addPerm(g, 0, 'c24_002'); // otorga {T}: C para artefactos/habilidades a criaturas artefacto
      cam.cpCreature24 = true;
      cam.cpBase24 = { p: 1, t: 1 };
      const wb = addPerm(g, 0, 'c24_078');
      g.P(0).manaPool = { C: 1 };
      const fireIx = g.abilities(wb).findIndex(a => a.label && a.label.includes('fuego'));
      assert(g.useAbility(0, wb, fireIx));
      assert(!g.s.pending, 'Camera no puede usarse a sí misma como fuente de maná para su propio {2}');

      // Caso 2: Copiar habilidad cuya fuente se sacrifica como coste (Mutagen) y elegir otro objetivo
      delete cam.cpCreature24;
      delete cam.cpBase24;
      addLands(g, 0, 'mtg_island', 3);
      const mut = addPerm(g, 0, 'b3t_mutagen');
      const a1 = addPerm(g, 0, 'l64_aux_bear');
      const a2 = addPerm(g, 0, 'l64_aux_bear');
      assert(g.useAbility(0, mut, 0, a1.uid));
      assert(g.s.pending && g.s.pending.title.includes('Camera'));
      g = saveRestore(g);
      const camAfter = g.P(0).field.find(x => x.id === 'c24_067');
      pick(g, ch => ch.value === camAfter.uid);
      assert(g.s.pending && g.s.pending.title.includes('Objetivo de la habilidad copiada'), 'Debe ofrecer elegir nuevo objetivo aunque Mutagen se sacrificó');
      pick(g, ch => ch.value === a2.uid);
      flush(g);
      assert.strictEqual(g.P(0).field.find(x => x.uid === a1.uid).counters, 1);
      assert.strictEqual(g.P(0).field.find(x => x.uid === a2.uid).counters, 1);
      assert.strictEqual(camAfter.avCounters.film, 2);
    }
  },
  {
    id: 'c24_068',
    name: 'Rimefire Torque: solo elige tipos de criatura, gana carga al entrar elegido y acumula copias al activarse',
    fn() {
      let g = duel([], [], ['c24_070', 'c24_082']);
      addLands(g, 0, 'mtg_island', 6);
      addLands(g, 0, 'mtg_mountain', 2);
      const torque = g.enter(0, mkCard('c24_068', 0), {});
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_type');
      assert(!g.s.pending.choices.some(ch => ch.value === 'Vehículo'), 'No debe ofrecer tipos de no-criatura como Vehículo');
      pick(g, ch => ch.value === 'Robot');

      addPerm(g, 0, 'c24_081'); // Robot
      flush(g);
      assert.strictEqual(torque.avCounters.charge, 1, 'Gana 1 carga al entrar Robot');

      g.cpCounter(torque, 'charge', 5); // total 6
      assert(g.useAbility(0, torque, 0));
      torque.tapped = false;
      assert(g.useAbility(0, torque, 0));
      assert.strictEqual(torque.avCounters.charge, 0);

      const bolt = mkCard('relic25_card_009', 0);
      g.P(0).hand.push(bolt);
      assert(g.play(0, bolt.uid, ['P1']));
      g = saveRestore(g);
      let safety = 10;
      while (g.s.pending && safety-- > 0) {
        pick(g, ch => ch.value === 'P1');
      }
      flush(g);
      assert.strictEqual(g.P(1).life, 31, 'Hechizo original + 2 copias acumuladas = 9 daños (40 -> 31)');
    }
  },
  {
    id: 'c24_069',
    name: 'Shimmer Myr: destello y permiso para lanzar artefactos con destello (respeta blanked)',
    fn() {
      const g = duel(['c24_067']);
      addLands(g, 0, 'mtg_island', 3);
      const myr = addPerm(g, 0, 'c24_069');
      assert(g.kw(myr, 'flash'));

      g.s.active = 1;
      g.s.prio = 0;
      g.s.phase = 'main1';
      const artUid = g.P(0).hand[0].uid;
      assert(g.playable(0, artUid), 'Permite lanzar artefactos en turno rival');

      myr.b2blankTurn = g.s.turn;
      assert(!g.playable(0, artUid), 'Blanked pierde permiso de destello en artefactos');
      delete myr.b2blankTurn;

      assert(g.play(0, artUid));
      assert(g.P(0).field.some(c => c.id === 'c24_067'));
    }
  },
  {
    id: 'c24_070',
    name: 'Sky Cycle: volar, Crew 2 y ETB hace 2×Vehículos daños a hasta una criatura respetando Rebatir',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_island', 2);
      const oppW = addPerm(g, 1, 'l64_aux_ward');
      addPerm(g, 0, 'c24_072'); // 1.er Vehículo
      const sc = g.enter(0, mkCard('c24_070', 0), {});
      assert(g.kw(sc, 'flying'));
      flush(g);
      g = saveRestore(g);
      const oppWCur = g.P(1).field.find(c => c.uid === oppW.uid);
      pick(g, ch => ch.value === oppWCur.uid);
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Sky Cycle debe respetar Rebatir');
      pick(g, ch => ch.value === true); // Paga Rebatir {2}
      flush(g);
      assert.strictEqual(oppWCur.damage, 4, 'Con 2 Vehículos hace 4 daños al pagar Rebatir');
    }
  },
  {
    id: 'c24_072',
    name: 'The Regalia: prisa, Crew 1 y al atacar revela hasta tierra y la pone girada en juego',
    fn() {
      const g = duel([], [], ['c24_067', 'c24_069', 'mtg_island', 'c24_063']);
      const libBefore = g.P(0).lib.length;
      const reg = addPerm(g, 0, 'c24_072');
      const pilot = addPerm(g, 0, 'l64_aux_bear', { sick: true });
      const crewIx = g.abilities(reg).findIndex(a => a.cpCrew);
      assert(g.useAbility(0, reg, crewIx));
      pick(g, ch => ch.value === pilot.uid);
      assert(g.isCreature(reg) && g.kw(reg, 'haste') && g.canAttack(reg));
      assert(g.declareAttackers(0, [reg.uid]));
      flush(g);
      const lands = g.P(0).field.filter(c => C[c.id].type === 'land');
      assert.strictEqual(lands.length, 1);
      assert.strictEqual(lands[0].tapped, true, 'La tierra entra girada');
      assert.strictEqual(g.P(0).lib.length, libBefore - 1, 'El resto vuelve al fondo de la biblioteca');
    }
  },
  {
    id: 'c24_076',
    name: 'Vibranium Mining Mech: crea ficha Vibranium al entrar y atacar; Vibranium paga habilidades y artefactos, no hechizos no-artefacto',
    fn() {
      const g = duel(['c24_063', 'l64_aux_bear']);
      const mech = g.enter(0, mkCard('c24_076', 0), {});
      mech.sick = false;
      flush(g);
      const vib1 = g.P(0).field.find(c => c.id === 'c24t_vibranium');
      assert(vib1 && vib1.tapped && g.kw(vib1, 'indestructible'), 'Crea ficha Vibranium girada e indestructible');

      // Simula ataque (tripulando con Oso) -> crea 2.ª ficha Vibranium
      const bear = addPerm(g, 0, 'l64_aux_bear');
      const crewIx = g.abilities(mech).findIndex(a => a.cpCrew);
      assert(g.useAbility(0, mech, crewIx));
      pick(g, ch => ch.value === bear.uid);
      assert(g.declareAttackers(0, [mech.uid]));
      flush(g);
      const vibs = g.P(0).field.filter(c => c.id === 'c24t_vibranium');
      assert.strictEqual(vibs.length, 2);

      // En main2 enderezamos ambos Vibranium y probamos pagos
      g.declareBlockers(1, {});
      g.combatDamage();
      vibs.forEach(v => { v.tapped = false; });

      const pumpIx = g.abilities(mech).findIndex(a => a.label && a.label.includes('+1/+0'));
      assert(g.abilityOK(mech, g.abilities(mech)[pumpIx], pumpIx), 'Vibranium puede pagar habilidad {2} (no es hechizo no artefacto)');
      assert(g.useAbility(0, mech, pumpIx));
      assert.strictEqual(g.stats(mech).p, 7);

      vibs.forEach(v => { v.tapped = false; });
      const artSpell = g.P(0).hand.find(c => c.id === 'c24_063');
      const nonArtSpell = g.P(0).hand.find(c => c.id === 'l64_aux_bear');
      assert(g.payment(0, g.spellCost(0, C[artSpell.id], { zone: 'hand', card: artSpell })) !== null, 'Vibranium paga hechizo artefacto');
      assert.strictEqual(g.payment(0, g.spellCost(0, C[nonArtSpell.id], { zone: 'hand', card: nonArtSpell })), null, 'Vibranium NO paga hechizo no artefacto');
    }
  },
  {
    id: 'c24_077',
    name: 'Vision Quest: busca criatura artefacto con VM <= X en biblioteca o cementerio con X +1/+1 y prisa si X >= 4',
    fn() {
      let g = duel(['c24_077'], [], ['c24_081', 'mtg_island']);
      addLands(g, 0, 'mtg_island', 3);
      addLands(g, 0, 'mtg_mountain', 3);
      assert(g.play(0, g.P(0).hand[0].uid));
      pick(g, ch => ch.value === 4);
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c24_081');
      flush(g);
      const bm = g.P(0).field.find(c => c.id === 'c24_081');
      assert(bm && bm.counters === 6 && g.kw(bm, 'haste'), 'Big Mother Mouser entra con 2+4=6 contadores y prisa');

      const g2 = duel(['c24_077'], [], ['c24_081', 'mtg_island']);
      g2.P(0).grave.push(mkCard('c24_069', 0)); // Shimmer Myr MV 3 en cementerio
      addLands(g2, 0, 'mtg_island', 3);
      addLands(g2, 0, 'mtg_mountain', 2);
      assert(g2.play(0, g2.P(0).hand[0].uid));
      pick(g2, ch => ch.value === 3);
      assert(!g2.s.pending.choices.some(ch => ch.id === 'c24_081'), 'Con X=3 no puede elegir VM 4');
      pick(g2, ch => ch.id === 'c24_069');
      flush(g2);
      const myr = g2.P(0).field.find(c => c.id === 'c24_069');
      assert(myr && myr.counters === 3 && !g2.kw(myr, 'haste'), 'Con X=3 entra desde cementerio con 3 +1/+1 sin prisa');
    }
  },
  {
    id: 'c24_078',
    name: 'War Balloon: volar, Crew 3, {1}: contador fuego; es criatura con 3+ y respeta blanked',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_island', 4);
      const wb = addPerm(g, 0, 'c24_078');
      const fireIx = g.abilities(wb).findIndex(a => a.label && a.label.includes('fuego'));
      g.useAbility(0, wb, fireIx);
      g.useAbility(0, wb, fireIx);
      assert(!g.isCreature(wb), 'Con 2 contadores fuego no es criatura');
      g.useAbility(0, wb, fireIx);
      assert(g.isCreature(wb) && g.kw(wb, 'flying'), 'Con 3 contadores fuego sí es criatura 4/3 con volar');
      assert.deepStrictEqual(g.stats(wb), { p: 4, t: 3 });

      wb.b2blankTurn = g.s.turn;
      assert(!g.isCreature(wb), 'Si está blanked con 3 contadores fuego deja de ser criatura');
    }
  },
  {
    id: 'b1_mh3_298',
    name: 'Worn Powerstone: entra girada, agrega {C}{C} y respeta blanked en ambos modos',
    fn() {
      const g = duel();
      const wp = g.enter(0, mkCard('b1_mh3_298', 0), {});
      assert.strictEqual(wp.tapped, true, 'Entra girada');
      wp.tapped = false;

      assert(g.pay(0, { g: 1, c: [] }), 'Auto-tapper usa Worn Powerstone');
      assert.strictEqual(wp.tapped, true);
      assert.strictEqual(g.P(0).manaPool.C, 1, 'Deja {C} sobrante en la reserva');

      wp.tapped = false;
      g.P(0).manaPool = {};
      assert(g.useAbility(0, wp, 0), 'Habilidad activada produce {C}{C}');
      assert.strictEqual(g.P(0).manaPool.C, 2);

      wp.tapped = false;
      wp.b2blankTurn = g.s.turn;
      assert.strictEqual(g.manaSources(0, { g: 2, c: [] }).filter(s => s.card && s.card.uid === wp.uid).length, 0);
      assert(!g.abilityOK(wp, g.abilities(wp)[0], 0), 'Blanked no puede activar la habilidad de maná b1');
    }
  },
  {
    id: 'c24_057',
    name: 'Class-4 Tactical Cube: crea 2 Borgs 1/1, Estacionar (solo conjuro) y a 7+ es criatura 5/5 con volar y +1/+1 (respeta blanked)',
    fn() {
      const g = duel();
      const cube = g.enter(0, mkCard('c24_057', 0), {});
      flush(g);
      const borgs = g.P(0).field.filter(c => c.id === 'c24t_borg');
      assert.strictEqual(borgs.length, 2);
      assert(!g.isCreature(cube));

      const stIx = g.abilities(cube).findIndex(a => a.cpStation);
      g.s.active = 1;
      assert(!g.abilityOK(cube, g.abilities(cube)[stIx], stIx), 'Estacionar es solo como conjuro');
      g.s.active = 0;

      assert(g.useAbility(0, cube, stIx));
      pick(g, ch => ch.value === borgs[0].uid);
      assert.strictEqual(cube.avCounters.charge, 1);

      g.cpCounter(cube, 'charge', 6); // 7+
      assert(g.isCreature(cube) && g.kw(cube, 'flying'));
      assert.deepStrictEqual(g.stats(cube), { p: 5, t: 5 });
      assert.deepStrictEqual(g.stats(borgs[0]), { p: 2, t: 2 }, 'Borgs reciben +1/+1 por himno');

      cube.b2blankTurn = g.s.turn;
      assert(!g.isCreature(cube), 'Si está blanked con 7+ cargas deja de ser criatura');
    }
  },
  {
    id: 'b1_eoc_69',
    name: 'Cyberdrive Awakener: anima no-criaturas 4/4 hasta fin de turno y solo da volar a criaturas artefacto',
    fn() {
      const g = duel();
      const mech = addPerm(g, 0, 'c24_076');
      const myr = addPerm(g, 0, 'c24_069');
      const gavel = addPerm(g, 0, 'c24_063');
      gavel.attached = { uid: myr.uid, instance: myr.instance };

      g.enter(0, mkCard('b1_eoc_69', 0), {});
      flush(g);
      assert(g.isCreature(mech) && g.kw(mech, 'flying'));
      assert.deepStrictEqual(g.stats(mech), { p: 4, t: 4 });
      assert(g.kw(myr, 'flying'), 'Otra criatura artefacto gana volar');
      assert(!gavel.attached, 'Al convertirse en criatura el Equipo se desanexa (CR 301.5c)');

      g.cleanup(0);
      assert(!g.isCreature(mech), 'Al final del turno vuelve a no ser criatura');
      assert(!g.kw(mech, 'flying'), 'Un artefacto no criatura sin volar impreso NO debe tener volar de Cyberdrive');
    }
  },
  {
    id: 'c24_059',
    name: 'Darksteel Reactor: indestructible, carga opcional en mantenimiento y victoria al llegar a 20 cargas',
    fn() {
      const g = duel();
      const dr = addPerm(g, 0, 'c24_059');
      assert(g.kw(dr, 'indestructible'));
      g.cpCounter(dr, 'charge', 19);
      g.sba();
      assert.strictEqual(g.s.winner, null);

      const oppShield = addPerm(g, 1, 'l64_aux_cantlose');
      g.endTurn(0);
      g.endTurn(1); // mantenimiento jugador 0
      assert(g.s.pending);
      pick(g, ch => ch.value === true);
      flush(g);
      assert.strictEqual(dr.avCounters.charge, 20);
      assert.strictEqual(g.s.winner, null, 'Con efecto rival de no perder el juego aún no gana');

      g.die([oppShield]);
      g.sba();
      assert.strictEqual(g.s.winner, 0, 'Sin bloqueo rival y con 20 cargas gana la partida');
    }
  },
  {
    id: 'c24_065',
    name: 'Lt. Cmdr. Geordi La Forge: duplica contadores de carga en artefactos propios (solo carga, solo propios)',
    fn() {
      const g = duel();
      const geordi = addPerm(g, 0, 'c24_065');
      const reactor = addPerm(g, 0, 'c24_059');
      const wb = addPerm(g, 0, 'c24_078');
      const oppReactor = addPerm(g, 1, 'c24_059');

      g.cpCounter(reactor, 'charge', 2);
      assert.strictEqual(reactor.avCounters.charge, 4);
      g.cpCounter(wb, 'fire', 2);
      assert.strictEqual(wb.avCounters.fire, 2, 'No duplica contadores distintos de carga');
      g.cpCounter(oppReactor, 'charge', 2);
      assert.strictEqual(oppReactor.avCounters.charge, 2, 'No duplica artefactos del rival');

      geordi.b2blankTurn = g.s.turn;
      g.cpCounter(reactor, 'charge', 1);
      assert.strictEqual(reactor.avCounters.charge, 5, 'Blanked no duplica');
    }
  },
  {
    id: 'c24_066',
    name: 'Optimization Annex: +1 contador de carga en artefactos propios y sinergia aditiva/multiplicativa con Geordi',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_066');
      addPerm(g, 0, 'c24_065');
      const reactor = addPerm(g, 0, 'c24_059');
      const oppReactor = addPerm(g, 1, 'c24_059');

      g.cpCounter(reactor, 'charge', 1); // (1 + 1) * 2 = 4
      assert.strictEqual(reactor.avCounters.charge, 4);
      g.cpCounter(oppReactor, 'charge', 1);
      assert.strictEqual(oppReactor.avCounters.charge, 1);
    }
  },
  {
    id: 'c24_071',
    name: 'Synthesizer Labship: Estacionar, 2+ anima otro artefacto 2/2 con volar en combate y 9+ es 4/4 (respeta blanked)',
    fn() {
      const g = duel();
      const lab = addPerm(g, 0, 'c24_071');
      const wp = addPerm(g, 0, 'b1_mh3_298');

      g.beginCombat(0);
      assert(!g.s.pending, 'Con <2 cargas no dispara al combate');
      g.s.phase = 'main1'; g.s.step = null;

      g.cpCounter(lab, 'charge', 2);
      g.beginCombat(0);
      assert(g.s.pending);
      pick(g, ch => ch.value === wp.uid);
      flush(g);
      assert(g.isCreature(wp) && g.kw(wp, 'flying'));
      assert.deepStrictEqual(g.stats(wp), { p: 2, t: 2 });

      g.s.phase = 'main2'; g.s.step = null;
      g.endTurn(0);
      assert(!g.isCreature(wp) && !g.kw(wp, 'flying'), 'Animación expira al fin del turno');

      g.cpCounter(lab, 'charge', 7); // total 9
      assert(g.isCreature(lab) && g.kw(lab, 'flying') && g.kw(lab, 'vigilance'));
      lab.b2blankTurn = g.s.turn;
      assert(!g.isCreature(lab), 'Blanked con 9+ cargas deja de ser criatura');
    }
  },
  {
    id: 'c24_073',
    name: 'The Thanos-Copter: volar, prisa, anima Vehículos al entrar y roba por cada Vehículo que dañe al jugador en combate',
    fn() {
      const g = duel();
      const reg = addPerm(g, 0, 'c24_072');
      const copter = g.enter(0, mkCard('c24_073', 0), {});
      flush(g);
      assert(g.isCreature(copter) && g.isCreature(reg));
      assert(g.kw(copter, 'flying') && g.kw(copter, 'haste'));

      const hand0 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [copter.uid, reg.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert.strictEqual(g.P(0).hand.length - hand0, 2, 'Roba 1 por cada Vehículo que hace daño de combate');
    }
  },
  {
    id: 'c24_074',
    name: 'Ultron, Artificial Malevolence: copia otros artefactos no ficha por {2}; no-criaturas se hacen 2/2 Robot Villano',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_island', 6);
      g.enter(0, mkCard('c24_074', 0), {});
      flush(g);
      assert(!g.s.pending, 'No dispara por sí mismo');

      g.enter(0, mkCard('c24_076', 0), {}); // Vibranium Mining Mech (no criatura)
      flush(g);
      assert(g.s.pending);
      pick(g, ch => ch.value === true);
      flush(g);
      assert(!g.s.pending, 'La ficha copia no dispara Ultron en bucle');
      const mcopy = g.P(0).field.find(c => c.id === 'c24_076' && c.token);
      assert(mcopy && g.isCreature(mcopy));
      assert.deepStrictEqual(g.stats(mcopy), { p: 2, t: 2 });
      assert(g.hasType(mcopy, 'Robot') && g.hasType(mcopy, 'Villano') && g.hasType(mcopy, 'Vehículo'));

      g.enter(0, mkCard('c24_066', 0), {}); // Optimization Annex (1/3 criatura)
      flush(g);
      pick(g, ch => ch.value === true);
      flush(g);
      const acopy = g.P(0).field.find(c => c.id === 'c24_066' && c.token);
      assert.deepStrictEqual(g.stats(acopy), { p: 1, t: 3 }, 'Copia de criatura artefacto conserva P/R original');
      assert(!g.hasType(acopy, 'Villano'));
    }
  },
  {
    id: 'c24_075',
    name: 'Unwinding Clock: endereza artefactos en el paso de enderezar rival respetando stun',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_075');
      const wp = addPerm(g, 0, 'b1_mh3_298', { tapped: true });
      const wpStun = addPerm(g, 0, 'b1_mh3_298', { tapped: true });
      wpStun.stun = 1;
      const land = addPerm(g, 0, 'mtg_island', { tapped: true });
      const miles = addPerm(g, 0, 'c24_056', { tapped: true });

      g.endTurn(0);
      assert.strictEqual(wp.tapped, false, 'Endereza artefactos propios en el turno rival');
      assert.strictEqual(wpStun.tapped, true, 'El contador stun reemplaza el enderezar');
      assert.strictEqual(wpStun.stun, 0);
      assert.strictEqual(land.tapped, true, 'No endereza tierras no artefacto');
      assert.strictEqual(miles.tapped, true, 'No endereza criaturas no artefacto');
    }
  },
  {
    id: 'c24_080',
    name: 'Zefram Cochrane, Warp Pioneer: lanza 1 artefacto por turno desde la cima y Naves entran con +2 cargas',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_island', 6);
      addPerm(g, 0, 'c24_080');
      const top1 = mkCard('c24_067', 0);
      const top2 = mkCard('c24_067', 0);
      g.P(0).lib.unshift(top1, top2);

      assert(g.canExternal(0, top1.uid, 'library'));
      assert(g.castExternal(0, top1.uid, 'library'));
      assert(!g.canExternal(0, top2.uid, 'library'), 'Solo una vez por turno');

      const lab = g.enter(0, mkCard('c24_071', 0), {});
      assert.strictEqual(lab.avCounters.charge, 2, 'Nave entra con 2 contadores de carga extra');
    }
  },
  {
    id: 'c24_081',
    name: 'Big Mother Mouser: entra con 2 +1/+1, los duplica al atacar y crea esa cantidad de Robots 1/1 al morir',
    fn() {
      const g = duel();
      const bm = addPerm(g, 0, 'c24_081');
      assert.strictEqual(bm.counters, 2);
      assert(g.declareAttackers(0, [bm.uid]));
      flush(g);
      assert.strictEqual(bm.counters, 4);
      g.declareBlockers(1, {});
      g.combatDamage();
      g.die([bm]);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24t_robot').length, 4);

      const bmZero = addPerm(g, 0, 'c24_081');
      g.addCounters(bmZero, -2);
      g.sba();
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24t_robot').length, 4, 'Con 0 contadores no crea fichas extra');
    }
  },
  {
    id: 'c24_082',
    name: 'Donatello, Mutant Mechanic: anima artefacto como Robot 0/0 con 3 +1/+1 y mueve contadores al morir (incluidas fichas artefacto)',
    fn() {
      let g = duel();
      const don = addPerm(g, 0, 'c24_082');
      const wp = addPerm(g, 0, 'b1_mh3_298');
      const myr = addPerm(g, 0, 'c24_069');

      g.s.active = 1;
      assert(!g.abilityOK(don, g.abilities(don)[0], 0), 'Habilidad activada solo como conjuro');
      g.s.active = 0;

      assert(g.useAbility(0, don, 0, wp.uid));
      assert(g.isCreature(wp) && g.hasType(wp, 'Robot'));
      assert.deepStrictEqual(g.stats(wp), { p: 3, t: 3 });

      wp.stun = 1;
      g.die([wp]);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_transfer');
      pick(g, ch => ch.value === myr.uid);
      flush(g);
      assert.strictEqual(myr.counters, 3, 'Mueve los 3 contadores +1/+1');
      assert.strictEqual(myr.stun, 1, 'Mueve también contadores stun');

      // Prueba clave: ficha artefacto con contadores que muere también dispara Donatello
      const tok = g.createTokens(0, 'c24t_borg', 1)[0];
      g.addCounters(tok, 2);
      g.die([tok]);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_transfer', 'Ficha artefacto con contadores que muere también dispara Donatello');
      g = saveRestore(g);
      const myrCur = g.P(0).field.find(c => c.id === 'c24_069');
      pick(g, ch => ch.value === myrCur.uid);
      flush(g);
      assert.strictEqual(myrCur.counters, 5);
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
    console.log('PASS 064 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 064 completado:', passed, 'pruebas');
}

module.exports = TESTS;
