/* Suite de auditoría individual v0.2.66 — siguientes 25 cartas pendientes de C5 (Pantlaza) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 76000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_forest');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_plains');
  const g = new Duel({ seed: 66, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.P(0).ai = false;
  g.P(1).ai = false;
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_forest')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_plains')).map(id => mkCard(id, 1));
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
    const c = g.enter(pl, mkCard(id, pl), { b2noTriggers: true });
    c.tapped = false;
    c.sick = false;
    out.push(c);
  }
  g.q.length = 0;
  return out;
}

function addPerm(g, pl, id, opt) {
  const c = g.enter(pl, mkCard(id, pl), Object.assign({ tapped: false, b2noTriggers: true }, opt || {}));
  g.q.length = 0;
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

function cleanupAuxCards() {
  delete C.l66_aux_vanilla;
  delete C.l66_aux_vil;
}

function ensureAuxCards() {
  if (!C.l66_aux_vanilla) {
    C.l66_aux_vanilla = {
      id: 'l66_aux_vanilla',
      name: 'Oso Auxiliar L66',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1V',
      el: 'V',
      p: 2,
      t: 2,
      types: ['Oso'],
      sub: 'Oso',
      kw: []
    };
  }
  if (!C.l66_aux_vil) {
    C.l66_aux_vil = {
      id: 'l66_aux_vil',
      name: 'Mercenario Auxiliar L66',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1N',
      el: 'N',
      p: 2,
      t: 2,
      types: ['Villano'],
      sub: 'Villano',
      kw: []
    };
  }
}

const TESTS = [
  {
    id: 'mtg_descendants_path',
    name: "Descendants' Path: revela en mantenimiento, lanza gratis si comparte tipo (incl. Changeling) o envía al fondo",
    fn() {
      let g = duel([], [], ['c5_028', 'mtg_forest']);
      addPerm(g, 0, 'mtg_descendants_path');
      addPerm(g, 0, 'c22_universal_automaton');
      g.s.active = 1;
      g.s.turn = 2;
      g.endTurn(1);
      assert(g.s.pending && g.s.pending.action.kind === 'free', 'Debe ofrecer lanzar gratis el Dinosaurio vía Changeling');
      g = saveRestore(g);
      pick(g, ch => ch.value === 'cast');
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c5_028'), 'Raging Regisaur entra lanzado gratis');

      /* Si la carta superior no es criatura o no comparte tipo, va al fondo */
      let g2 = duel([], [], ['mtg_mountain', 'mtg_forest']);
      addPerm(g2, 0, 'mtg_descendants_path');
      addPerm(g2, 0, 'c5_030');
      g2.s.active = 1;
      g2.s.turn = 2;
      g2.endTurn(1);
      assert(g2.s.pending && g2.s.pending.action.kind === 'path_bottom');
      g2 = saveRestore(g2);
      pick(g2, ch => ch.value === 'bottom');
      assert.strictEqual(g2.P(0).lib[g2.P(0).lib.length - 1].id, 'mtg_mountain');
    }
  },
  {
    id: 'mtg_dinosaur_egg',
    name: 'Dinosaur Egg: Evolucionar, descubrir X al morir (mínimo 0 si resistencia < 0) y respeto de blanked',
    fn() {
      let g = duel([], [], ['c5_028', 'mtg_forest']);
      const egg = addPerm(g, 0, 'mtg_dinosaur_egg');
      assert.strictEqual(egg.counters || 0, 0);
      g.enter(0, mkCard('c5_015', 0), {});
      flush(g);
      assert.strictEqual(egg.counters, 1, 'Evoluciona a 1/4 al entrar 5/3');

      g.die([egg]);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'discover_confirm');
      assert.strictEqual(g.s.pending.action.n, 4);
      g = saveRestore(g);
      pick(g, ch => ch.value === true);
      assert(g.s.pending && g.s.pending.action.kind === 'free');
      pick(g, ch => ch.value === 'cast');
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c5_028'));

      /* Resistencia negativa antes de morir -> Descubrir 0 (CR 107.1b) */
      const gNeg = duel([], [], ['c24_051', 'mtg_forest']);
      const eggNeg = addPerm(gNeg, 0, 'mtg_dinosaur_egg');
      eggNeg.tt = -4; // 0/-1
      gNeg.sba();
      flush(gNeg);
      assert(gNeg.s.pending && gNeg.s.pending.action.kind === 'discover_confirm', 'Debe disparar descubrir al morir');
      assert.strictEqual(gNeg.s.pending.action.n, 0, 'X negativo debe normalizarse a 0');
      pick(gNeg, ch => ch.value === true);
      assert(gNeg.s.pending && gNeg.s.pending.action.kind === 'free', 'Debe encontrar hechizo MV 0');
      pick(gNeg, ch => ch.value === 'cast');
      flush(gNeg);
      assert(gNeg.P(0).field.some(c => c.id === 'c24_051'));

      /* Si está blanked al morir, no dispara Descubrir */
      const gBlank = duel([], [], ['c5_019']);
      const eggBlank = addPerm(gBlank, 0, 'mtg_dinosaur_egg');
      eggBlank.b2blankTurn = gBlank.s.turn;
      gBlank.die([eggBlank]);
      flush(gBlank);
      assert.strictEqual(gBlank.s.pending, null, 'Dinosaur Egg blanked no debe disparar al morir');
    }
  },
  {
    id: 'c5_012',
    name: 'Gert and Old Lace, Runaways: coste híbrido 2[R/G], arrollar, descartar opcional para buscar básica a la mano',
    fn() {
      let g = duel(['c5_012', 'mtg_plains'], [], ['mtg_forest', 'mtg_mountain']);
      addLands(g, 0, 'mtg_mountain', 1);
      addLands(g, 0, 'mtg_plains', 2);
      const gert = g.P(0).hand.find(c => c.id === 'c5_012');
      assert(g.playable(0, gert.uid), 'Debe poder pagarse con {R} y genéricos');
      assert(g.play(0, gert.uid, []));
      assert(g.s.pending && g.s.pending.action.kind === 'av_discard');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'mtg_plains');
      assert(g.s.pending && g.s.pending.action.kind === 'c5_basic');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'mtg_forest');
      flush(g);
      const onBoard = g.P(0).field.find(c => c.id === 'c5_012');
      assert(onBoard && g.kw(onBoard, 'trample') && C.c5_012.legendary);
      assert(g.P(0).hand.some(c => c.id === 'mtg_forest'));
      assert(g.P(0).grave.some(c => c.id === 'mtg_plains'));

      /* Declinar el descarte no busca tierra básica */
      const gDec = duel(['c5_012', 'mtg_plains'], [], ['mtg_forest']);
      addLands(gDec, 0, 'mtg_forest', 3);
      assert(gDec.play(0, gDec.P(0).hand[0].uid, []));
      pick(gDec, ch => ch.value === null);
      flush(gDec);
      assert.strictEqual(gDec.s.pending, null);
      assert.strictEqual(gDec.P(0).hand.length, 1);
    }
  },
  {
    id: 'c5_015',
    name: 'Hulking Raptor: Rebatir {2} y agrega {G}{G} al comienzo de la 1.ª fase principal incluso tras pausa en robo',
    fn() {
      const g = duel();
      const hr = addPerm(g, 0, 'c5_015');
      assert.strictEqual(g.wardFor(1, hr.uid).mana, 2);
      g.s.active = 1;
      g.s.turn = 2;
      g.endTurn(1);
      assert.strictEqual(g.s.phase, 'main1');
      assert.strictEqual(g.P(0).manaPool.V, 2, 'Agrega {G}{G} al iniciar main1 normal');

      /* Caso con pausa en finishStartTurn (p. ej. disparo en robo que fija resume = enterMain1) */
      const gPause = duel();
      addPerm(gPause, 0, 'c5_015');
      gPause.s.active = 0;
      gPause.s.turn = 4;
      gPause.s.phase = 'begin';
      const origDraw = gPause.draw.bind(gPause);
      gPause.draw = function (pl, n) {
        origDraw(pl, n);
        gPause.q.push({ pl: 0, src: gPause.P(0).field[0], ops: [{ k: 'mech', a: 'scry', n: 1 }], name: 'PausaRobo' });
      };
      gPause.finishStartTurn(0);
      assert.strictEqual(gPause.s.resume, 'enterMain1');
      assert(gPause.s.pending);
      pick(gPause, 0);
      flush(gPause);
      assert.strictEqual(gPause.s.phase, 'main1');
      assert.strictEqual(gPause.P(0).manaPool.V, 2, 'También agrega {G}{G} al entrar a main1 vía continueAfterChoice');

      /* Blanked no agrega maná */
      const gB = duel();
      const hrB = addPerm(gB, 0, 'c5_015');
      hrB.b2blankTurn = 3;
      gB.s.active = 1;
      gB.s.turn = 2;
      gB.endTurn(1);
      assert.strictEqual(gB.P(0).manaPool.V || 0, 0);
    }
  },
  {
    id: 'mtg_itzquinth_firstborn_of_gishath',
    name: 'Itzquinth, Firstborn of Gishath: prisa, excluye antimaleficio/velo y respeta Rebatir',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_forest', 2);
      const hex = addPerm(g, 1, 'c5_030');
      hex.tkw = ['hexproof'];
      const shr = addPerm(g, 0, 'c5_032');
      shr.tkw = ['shroud'];
      const warded = addPerm(g, 1, 'c5_015'); // Ward {2}

      const itz = g.enter(0, mkCard('mtg_itzquinth_firstborn_of_gishath', 0), {});
      flush(g);
      assert(g.kw(itz, 'haste') && C.mtg_itzquinth_firstborn_of_gishath.legendary);
      pick(g, ch => ch.value === true); // paga {2}
      const ownIds = g.s.pending.choices.map(ch => ch.value);
      assert(!ownIds.includes(shr.uid), 'Dinosaurio con velo no puede ser objetivo');
      pick(g, ch => ch.value === itz.uid);
      const otherIds = g.s.pending.choices.map(ch => ch.value);
      assert(!otherIds.includes(hex.uid), 'Criatura rival con antimaleficio no puede ser objetivo');
      assert(otherIds.includes(warded.uid));
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), 'Debe disparar Rebatir {2}');
      g = saveRestore(g);
      pick(g, ch => ch.value === false); // declina Rebatir
      flush(g);
      assert.strictEqual(g.find(warded.uid).damage, 0, 'Si no paga Rebatir, se contrarresta la habilidad');

      /* Con maná para pagar Rebatir y vínculo vital/toque mortal, hace 2 daños */
      const g2 = duel();
      addLands(g2, 0, 'mtg_forest', 4);
      const warded2 = addPerm(g2, 1, 'c5_015');
      const itz2 = g2.enter(0, mkCard('mtg_itzquinth_firstborn_of_gishath', 0), {});
      itz2.tkw = ['lifelink', 'deathtouch'];
      flush(g2);
      pick(g2, ch => ch.value === true);
      pick(g2, ch => ch.value === itz2.uid);
      pick(g2, ch => ch.value === warded2.uid);
      pick(g2, ch => ch.value === true); // paga Rebatir {2}
      flush(g2);
      assert.strictEqual(warded2.damage, 2);
      assert.strictEqual(warded2.dt, true);
      assert.strictEqual(g2.P(0).life, 42);
    }
  },
  {
    id: 'mtg_ixallis_lorekeeper',
    name: "Ixalli's Lorekeeper: produce cualquier color solo para hechizos o habilidades Dinosaurio (incl. Changeling)",
    fn() {
      const g = duel(['c5_019', 'mtg_itzquinth_firstborn_of_gishath', 'c22_universal_automaton']);
      const lore = addPerm(g, 0, 'mtg_ixallis_lorekeeper', { sick: true });
      addLands(g, 0, 'mtg_forest', 1);
      const itz = g.P(0).hand.find(c => c.id === 'mtg_itzquinth_firstborn_of_gishath');
      assert(!g.playable(0, itz.uid), 'Mareo impide girar Lorekeeper');
      lore.sick = false;
      const caller = g.P(0).hand.find(c => c.id === 'c5_019');
      assert(!g.playable(0, caller.uid), 'No puede pagar hechizos no Dinosaurio');
      assert(g.playable(0, itz.uid), 'Puede pagar {R} de hechizo Dinosaurio');

      /* Changeling desde campo vacío con solo Lorekeeper */
      g.P(0).field = [lore];
      const ch = g.P(0).hand.find(c => c.id === 'c22_universal_automaton');
      assert(g.playable(0, ch.uid), 'Puede pagar hechizo Changeling');

      /* También paga habilidades activadas de Dinosaurio, pero no si está blanked */
      const sp = addPerm(g, 0, 'c5_040');
      addLands(g, 0, 'mtg_plains', 5);
      assert(g.abilityOK(sp, g.abilities(sp)[0], 0));
      lore.b2blankTurn = g.s.turn;
      assert(!g.abilityOK(sp, g.abilities(sp)[0], 0), 'Blanked no aporta maná');
    }
  },
  {
    id: 'mtg_jungle_shrine',
    name: 'Jungle Shrine: entra girada y produce {R}, {G} o {W}',
    fn() {
      const g = duel(['mtg_jungle_shrine']);
      assert(g.play(0, g.P(0).hand[0].uid, []));
      const shrine = g.P(0).field.find(c => c.id === 'mtg_jungle_shrine');
      assert.strictEqual(shrine.tapped, true, 'Debe entrar girada');
      g.s.active = 1;
      g.s.turn = 2;
      g.endTurn(1);
      assert.strictEqual(shrine.tapped, false, 'Se endereza en el paso de enderezar');
      assert(g.payment(0, { g: 0, c: ['F'] }) !== null);
      assert(g.payment(0, { g: 0, c: ['V'] }) !== null);
      assert(g.payment(0, { g: 0, c: ['S'] }) !== null);
      assert.strictEqual(g.payment(0, { g: 0, c: ['M'] }), null);
    }
  },
  {
    id: 'c5_019',
    name: "Kinjalli's Caller: hechizos de Dinosaurio cuestan {1} menos (solo genérico, respeta blanked)",
    fn() {
      const g = duel();
      const caller = addPerm(g, 0, 'c5_019');
      const dinoCost = g.spellCost(0, C.c5_030, { zone: 'hand', card: mkCard('c5_030', 0), targets: [] });
      assert.strictEqual(dinoCost.g, 1);
      assert.deepStrictEqual(dinoCost.c, ['V']);

      const pipCost = g.spellCost(0, C.mtg_itzquinth_firstborn_of_gishath, { zone: 'hand', card: mkCard('mtg_itzquinth_firstborn_of_gishath', 0), targets: [] });
      assert.strictEqual(pipCost.g, 0);
      assert.deepStrictEqual(pipCost.c, ['F', 'V']);

      const nonDino = g.spellCost(0, C.c5_023, { zone: 'hand', card: mkCard('c5_023', 0), targets: [] });
      assert.strictEqual(nonDino.g, 1);

      caller.b2blankTurn = g.s.turn;
      const blankedCost = g.spellCost(0, C.c5_030, { zone: 'hand', card: mkCard('c5_030', 0), targets: [] });
      assert.strictEqual(blankedCost.g, 2);
    }
  },
  {
    id: 'mtg_kinjallis_sunwing',
    name: "Kinjalli's Sunwing: volar y las criaturas de tus oponentes entran giradas",
    fn() {
      const g = duel();
      const sw = addPerm(g, 0, 'mtg_kinjallis_sunwing');
      assert(g.kw(sw, 'flying'));
      const oppC = g.enter(1, mkCard('c5_019', 1), {});
      const ownC = g.enter(0, mkCard('c5_019', 0), {});
      assert.strictEqual(oppC.tapped, true);
      assert.strictEqual(ownC.tapped, false);

      sw.b2blankTurn = g.s.turn;
      const oppBlank = g.enter(1, mkCard('c5_019', 1), {});
      assert.strictEqual(oppBlank.tapped, false);
    }
  },
  {
    id: 'c5_021',
    name: "Lifecrafter's Bestiary: adivina 1 en mantenimiento y paga {G} al lanzar criatura para robar 1",
    fn() {
      let g = duel(['c5_019', 'c5_026'], [], ['mtg_mountain', 'c5_030', 'mtg_forest']);
      const best = addPerm(g, 0, 'c5_021');
      addLands(g, 0, 'mtg_plains', 1);
      addLands(g, 0, 'mtg_forest', 2);

      /* Mantenimiento: scry 1 */
      g.s.active = 1;
      g.s.turn = 2;
      g.endTurn(1);
      assert(g.s.pending && g.s.pending.title.includes('Adivinar'));
      g = saveRestore(g);
      pick(g, ch => (ch.label || '').includes('Al fondo')); // mtg_mountain al fondo
      flush(g);
      assert.strictEqual(g.s.phase, 'main1');
      // Robo de turno 3 robó c5_030 -> top es mtg_forest
      assert.strictEqual(g.P(0).hand.length, 3);

      /* Lanzar criatura -> pregunta pagar {G} para robar */
      const caller = g.P(0).hand.find(c => c.id === 'c5_019');
      assert(g.play(0, caller.uid, []));
      assert(g.s.pending && g.s.pending.action.kind === 'av_pay');
      g = saveRestore(g);
      const handBefore = g.P(0).hand.length;
      pick(g, ch => ch.value === true);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, handBefore + 1);

      /* Hechizo no criatura no dispara, ni criatura cuando Bestiary está blanked */
      const pounce = g.P(0).hand.find(c => c.id === 'c5_026');
      assert.strictEqual(g.s.pending, null);
      g.P(0).field.find(c => c.id === 'c5_021').b2blankTurn = g.s.turn;
      const dHand = mkCard('c5_019', 0);
      g.P(0).hand.push(dHand);
      addLands(g, 0, 'mtg_plains', 1);
      assert(g.play(0, dHand.uid, []));
      assert.strictEqual(g.s.pending, null);
    }
  },
  {
    id: 'c5_022',
    name: 'Migration Path: busca hasta 2 tierras básicas al campo giradas y Ciclo {2}',
    fn() {
      let g = duel(['c5_022', 'c5_022'], [], ['mtg_mountain', 'mtg_plains', 'mtg_forest']);
      addLands(g, 0, 'mtg_forest', 6);
      const mp1 = g.P(0).hand[0];
      assert(g.play(0, mp1.uid, []));
      assert(g.s.pending && g.s.pending.action.kind === 'c5_basic');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'mtg_mountain');
      pick(g, ch => ch.id === 'mtg_plains');
      flush(g);
      const mtn = g.P(0).field.find(c => c.id === 'mtg_mountain');
      const pln = g.P(0).field.find(c => c.id === 'mtg_plains');
      assert(mtn && mtn.tapped && pln && pln.tapped, 'Ambas básicas entran giradas');

      /* Ciclo {2}: descarta y roba 1 */
      const mp2 = g.P(0).hand.find(c => c.id === 'c5_022');
      assert(g.canCycle(0, mp2.uid));
      const hBefore = g.P(0).hand.length;
      assert(g.cycle(0, mp2.uid));
      assert.strictEqual(g.P(0).hand.length, hBefore);
      assert(g.P(0).grave.some(c => c.uid === mp2.uid));
    }
  },
  {
    id: 'c5_023',
    name: 'Otepec Huntmaster: reduce coste de Dinosaurios en {1} y {T} da prisa EOT respetando Rebatir',
    fn() {
      let g = duel();
      const ot = addPerm(g, 0, 'c5_023');
      const ownDino = addPerm(g, 0, 'c5_030', { sick: true });
      const nonDino = addPerm(g, 0, 'c5_019');
      const oppWard = addPerm(g, 1, 'c5_015'); // Ward {2}

      const targets = g.abilityTargets(ot, g.abilities(ot)[0]);
      assert(targets.includes(ownDino.uid));
      assert(!targets.includes(nonDino.uid), 'No puede hacer objetivo a no-Dinosaurio');

      /* Contra Dinosaurio rival con Rebatir {2}, declinar no otorga prisa */
      assert(g.useAbility(0, { uid: ot.uid, instance: ot.instance }, 0, oppWard.uid));
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'));
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert(!g.kw(g.find(oppWard.uid), 'haste'), 'Declinar Rebatir evita prisa');

      /* Otorga prisa a Dinosaurio propio hasta fin de turno */
      const otNow = g.find(ot.uid);
      otNow.tapped = false;
      assert(g.useAbility(0, { uid: otNow.uid, instance: otNow.instance }, 0, ownDino.uid));
      assert(g.kw(g.find(ownDino.uid), 'haste'));
      g.cleanup(0);
      assert(!g.kw(g.find(ownDino.uid), 'haste'), 'Prisa expira en cleanup');
    }
  },
  {
    id: 'c5_025',
    name: 'Poetic Ingenuity: Tesoros por Dinosaurios atacantes y Dinosaurio 3/1 al 1.er artefacto por turno',
    fn() {
      const g = duel(['c24_004', 'c24_004']);
      const po = addPerm(g, 0, 'c5_025');
      const d1 = addPerm(g, 0, 'c5_030');
      const d2 = addPerm(g, 0, 'c5_032');
      addLands(g, 0, 'mtg_forest', 6);

      assert(g.play(0, g.P(0).hand[0].uid, []));
      flush(g);
      const tok31 = g.P(0).field.filter(c => c.id === 'c5t_dino31');
      assert.strictEqual(tok31.length, 1);
      assert.deepStrictEqual(g.stats(tok31[0]), { p: 3, t: 1 });
      assert.strictEqual(C.c5t_dino31.el, 'F');

      /* 2.º artefacto en el mismo turno no dispara */
      assert(g.play(0, g.P(0).hand[0].uid, []));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c5t_dino31').length, 1);

      /* Al atacar con 2 Dinosaurios crea 2 fichas Tesoro */
      assert(g.declareAttackers(0, [d1.uid, d2.uid]));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 2);

      /* Siguiente turno propio vuelve a disparar con artefacto, pero no si está blanked */
      g.declareBlockers(1, {});
      g.combatDamage();
      g.endTurn(0);
      g.endTurn(1);
      const poNow = g.find(po.uid);
      poNow.b2blankTurn = g.s.turn;
      const art3 = mkCard('c24_004', 0);
      g.P(0).hand.push(art3);
      assert(g.play(0, art3.uid, []));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c5t_dino31').length, 1);
    }
  },
  {
    id: 'c5_026',
    name: 'Pounce: instantáneo de lucha simultánea que respeta Rebatir, toque mortal y vínculo vital',
    fn() {
      const g = duel(['c5_026']);
      addLands(g, 0, 'mtg_forest', 2);
      const atk = addPerm(g, 0, 'c5_032'); // 4/5
      const warded = addPerm(g, 1, 'c5_015'); // 5/3 Ward {2}
      assert(g.declareAttackers(0, [atk.uid]));
      g.declareBlockers(1, {});
      assert.strictEqual(g.s.step, 'tricks');
      const pounce = g.P(0).hand[0];
      assert(g.playable(0, pounce.uid), 'Instantáneo jugable en combat tricks');
      assert(g.play(0, pounce.uid, [atk.uid, warded.uid]));
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'));
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(atk.damage, 0);
      assert.strictEqual(warded.damage, 0);

      /* Lucha resuelta con deathtouch + lifelink */
      const g2 = duel(['c5_026']);
      addLands(g2, 0, 'mtg_forest', 2);
      const own = addPerm(g2, 0, 'c5_012'); // 4/3
      own.tkw = ['deathtouch', 'lifelink'];
      const opp = addPerm(g2, 1, 'c5_032'); // 4/5
      assert(g2.play(0, g2.P(0).hand[0].uid, [own.uid, opp.uid]));
      flush(g2);
      assert(!g2.find(own.uid), '4/3 muere al recibir 4 daños en lucha');
      assert(!g2.find(opp.uid), '4/5 muere por toque mortal');
      assert.strictEqual(g2.P(0).life, 44, 'Vínculo vital gana 4 vidas');
    }
  },
  {
    id: 'c5_028',
    name: 'Raging Regisaur: al atacar hace 1 daño a cualquier objetivo respetando Rebatir',
    fn() {
      let g = duel();
      const rr = addPerm(g, 0, 'c5_028');
      const warded = addPerm(g, 1, 'c5_015'); // Ward {2}
      assert(g.declareAttackers(0, [rr.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_target');
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'));
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(g.find(warded.uid).damage, 0, 'Declinar Rebatir previene el disparo');

      /* Pagando Rebatir o eligiendo jugador hace 1 daño */
      const g2 = duel();
      addLands(g2, 0, 'mtg_forest', 2);
      const rr2 = addPerm(g2, 0, 'c5_028');
      const warded2 = addPerm(g2, 1, 'c5_015');
      assert(g2.declareAttackers(0, [rr2.uid]));
      flush(g2);
      pick(g2, ch => ch.value === warded2.uid);
      pick(g2, ch => ch.value === true);
      flush(g2);
      assert.strictEqual(warded2.damage, 1);

      const gP = duel();
      const rrP = addPerm(gP, 0, 'c5_028');
      assert(gP.declareAttackers(0, [rrP.uid]));
      flush(gP);
      pick(gP, ch => ch.value === 'P1');
      flush(gP);
      assert.strictEqual(gP.P(1).life, 39);
    }
  },
  {
    id: 'c5_029',
    name: 'Raging Swordtooth: arrollar y al entrar hace 1 daño a cada otra criatura (respeta toque mortal y vínculo vital)',
    fn() {
      const g = duel();
      const ownOther = addPerm(g, 0, 'c5_030'); // 2/3 Enrage
      const opp1 = addPerm(g, 1, 'c5_032'); // 4/5
      const opp2 = addPerm(g, 1, 'c5_019'); // 0/3
      const sw = g.enter(0, mkCard('c5_029', 0), {});
      assert(g.kw(sw, 'trample'));
      sw.tkw = ['deathtouch', 'lifelink'];
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_basic', 'Dispara Enfurecer en Ranging Raptors propio');
      pick(g, ch => ch.value === null); // no buscar tierra
      flush(g);
      assert.strictEqual(sw.damage, 0, 'No se daña a sí mismo');
      assert(!g.find(ownOther.uid) && !g.find(opp1.uid) && !g.find(opp2.uid), 'Toque mortal mata a todas las demás criaturas dañadas');
      assert.strictEqual(g.P(0).life, 43, 'Vínculo vital gana 3 vidas por el daño a las 3 otras criaturas');
    }
  },
  {
    id: 'c5_030',
    name: 'Ranging Raptors: Enfurecer busca tierra básica girada incluso con daño letal; no dispara con 0 ni blanked',
    fn() {
      let g = duel([], [], ['mtg_mountain', 'mtg_forest']);
      const rr = addPerm(g, 0, 'c5_030'); // 2/3
      g.hurt(rr, 3, false, 1, null);
      g.sba();
      flush(g);
      assert(!g.find(rr.uid));
      assert(g.s.pending && g.s.pending.action.kind === 'c5_basic');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'mtg_mountain');
      flush(g);
      const mtn = g.P(0).field.find(c => c.id === 'mtg_mountain');
      assert(mtn && mtn.tapped);

      const gB = duel([], [], ['mtg_mountain']);
      const rrB = addPerm(gB, 0, 'c5_030');
      rrB.b2blankTurn = gB.s.turn;
      gB.hurt(rrB, 1, false, 1, null);
      flush(gB);
      assert.strictEqual(gB.s.pending, null);
    }
  },
  {
    id: 'c5_032',
    name: 'Ripjaw Raptor: Enfurecer roba 1 carta al recibir daño (incl. daño letal); no con 0 ni blanked',
    fn() {
      const g = duel([], [], ['mtg_forest', 'mtg_mountain']);
      const rj = addPerm(g, 0, 'c5_032'); // 4/5
      const h0 = g.P(0).hand.length;
      g.hurt(rj, 2, false, 1, null);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 1);

      rj.b2blankTurn = g.s.turn;
      g.hurt(rj, 1, false, 1, null);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 1, 'Blanked no dispara Enfurecer');

      delete rj.b2blankTurn;
      g.hurt(rj, 3, false, 1, null); // total 6 >= 5 letal
      g.sba();
      flush(g);
      assert(!g.find(rj.uid));
      assert.strictEqual(g.P(0).hand.length, h0 + 2, 'Daño letal también dispara Enfurecer');
    }
  },
  {
    id: 'c5_033',
    name: 'Runic Armasaur: roba opcional si rival activa habilidad no-maná de criatura o tierra; ignora maná/artefacto no-criatura/propia',
    fn() {
      ensureAuxCards();
      let g = duel([], [], ['mtg_mountain', 'mtg_plains']);
      const ra = addPerm(g, 0, 'c5_033');
      const ot = addPerm(g, 1, 'c5_023');
      const oppDino = addPerm(g, 1, 'c5_030');
      g.s.active = 1;
      assert(g.useAbility(1, { uid: ot.uid, instance: ot.instance }, 0, oppDino.uid));
      assert(g.s.pending && g.s.pending.action.kind === 'c5_draw');
      g = saveRestore(g);
      const h0 = g.P(0).hand.length;
      pick(g, ch => ch.value === true);
      assert.strictEqual(g.P(0).hand.length, h0 + 1);

      /* Habilidad no-maná de tierra rival (c1_098 Villainous Hideout) */
      const hideout = addPerm(g, 1, 'c1_098');
      addPerm(g, 1, 'l66_aux_vil');
      addLands(g, 1, 'mtg_plains', 3);
      assert(g.useAbility(1, { uid: hideout.uid, instance: hideout.instance }, 0));
      pick(g, 0); // objetivo Villano
      if (g.s.pending && g.s.pending.action.kind !== 'c5_draw') pick(g, 0); // descarte de confabular si pide
      assert(g.s.pending && g.s.pending.action.kind === 'c5_draw', 'Debe disparar por habilidad no-maná de tierra');
      pick(g, ch => ch.value === true);
      assert.strictEqual(g.P(0).hand.length, h0 + 2);

      /* No dispara por artefacto no criatura (Basalt Monolith) ni por habilidad de maná (Ixalli's Lorekeeper) ni si está blanked */
      const mono = addPerm(g, 1, 'c24_004', { tapped: true });
      addLands(g, 1, 'mtg_forest', 3);
      assert(g.useAbility(1, { uid: mono.uid, instance: mono.instance }, 0));
      assert.strictEqual(g.s.pending, null, 'Artefacto no criatura no debe disparar Runic Armasaur');

      addPerm(g, 1, 'mtg_ixallis_lorekeeper');
      addLands(g, 1, 'mtg_mountain', 1);
      const itz = mkCard('mtg_itzquinth_firstborn_of_gishath', 1);
      g.P(1).hand.push(itz);
      assert(g.play(1, itz.uid, []));
      assert.strictEqual(g.s.pending && g.s.pending.action.kind, 'itz_pay', 'Habilidad de maná no debe disparar Runic Armasaur');
      pick(g, ch => ch.value === false);
    }
  },
  {
    id: 'mtg_savage_stomp',
    name: 'Savage Stomp: cuesta {2} menos si hace objetivo a Dinosaurio (incl. Changeling/Saurio), pone +1/+1 antes de luchar y respeta Rebatir',
    fn() {
      const g = duel(['mtg_savage_stomp']);
      addLands(g, 0, 'mtg_forest', 1);
      const dino = addPerm(g, 0, 'c5_030'); // 2/3 Dinosaurio
      const opp = addPerm(g, 1, 'c5_019'); // 0/3
      const stomp = g.P(0).hand[0];
      assert(g.playable(0, stomp.uid), 'Con 1 bosque + Dinosaurio debe ser lanzable por {G}');
      assert(g.play(0, stomp.uid, [dino.uid, opp.uid]));
      flush(g);
      assert.strictEqual(dino.counters, 1, 'Gana contador +1/+1 antes de luchar');
      assert(!g.find(opp.uid), '2/3 como 3/4 mata a 0/3');

      /* También con contador saurio y respeta Rebatir rival */
      const g2 = duel(['mtg_savage_stomp']);
      addLands(g2, 0, 'mtg_forest', 1);
      const hum = addPerm(g2, 0, 'c5_019'); // 0/3 -> 5/5 Dinosaurio verde
      g2.cpCounter(hum, 'saurian', 1);
      const warded = addPerm(g2, 1, 'c5_015'); // Ward {2}
      assert(g2.play(0, g2.P(0).hand[0].uid, [hum.uid, warded.uid]));
      assert(g2.s.pending && g2.s.pending.title.includes('Rebatir'));
      pick(g2, ch => ch.value === false);
      flush(g2);
      assert.strictEqual(hum.counters || 0, 0, 'Contrarrestado por Rebatir no pone contador');
      assert.strictEqual(warded.damage, 0);
    }
  },
  {
    id: 'c5_036',
    name: 'Scion of Calamity: Miríada (0 fichas en 1v1 CR 702.116a) y daño de combate destruye artefacto/encantamiento respetando Rebatir',
    fn() {
      let g = duel();
      const scion = addPerm(g, 0, 'c5_036');
      const wardArt = addPerm(g, 1, 'c7_014'); // Cosmic Cube: artefacto con Ward {2}
      const ench = addPerm(g, 1, 'c5_025'); // encantamiento
      const artCrea = addPerm(g, 1, 'c24_104'); // criatura artefacto

      assert(g.declareAttackers(0, [scion.uid]));
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.token).length, 0, 'En 1v1 Miríada crea 0 fichas (CR 702.116a)');
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_target');
      const opts = g.s.pending.choices.map(ch => ch.value);
      assert(opts.includes(wardArt.uid) && opts.includes(ench.uid) && opts.includes(artCrea.uid));
      pick(g, ch => ch.value === wardArt.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), 'Debe disparar Rebatir del artefacto rival');
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert(g.find(wardArt.uid), 'Declinar Rebatir deja vivo el artefacto');

      /* Si paga Rebatir {2}, lo destruye (y respeta indestructible) */
      const g2 = duel();
      addLands(g2, 0, 'mtg_forest', 2);
      const sc2 = addPerm(g2, 0, 'c5_036');
      const wardArt2 = addPerm(g2, 1, 'c7_014');
      assert(g2.declareAttackers(0, [sc2.uid]));
      g2.declareBlockers(1, {});
      g2.combatDamage();
      flush(g2);
      pick(g2, ch => ch.value === wardArt2.uid);
      pick(g2, ch => ch.value === true);
      flush(g2);
      assert(!g2.find(wardArt2.uid), 'Pagar Rebatir destruye el artefacto');
    }
  },
  {
    id: 'c5_037',
    name: 'Sunfrill Imitator: al atacar copia Dinosaurio manteniendo nombre y disparo; no dispara si blanked',
    fn() {
      let g = duel();
      const sun = addPerm(g, 0, 'c5_037');
      const itz = addPerm(g, 0, 'mtg_itzquinth_firstborn_of_gishath'); // Legendario 2/3 prisa
      const sw = addPerm(g, 0, 'c5_029'); // 5/5 arrollar

      assert(g.declareAttackers(0, [sun.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_imitate');
      g = saveRestore(g);
      pick(g, ch => ch.value === itz.uid);
      g.sba();
      assert.strictEqual(g.s.pending, null, 'Mantiene el nombre Sunfrill Imitator, sin regla de leyendas');
      const sunNow = g.find(sun.uid);
      assert(sunNow && sunNow.cpName24 === 'Sunfrill Imitator');
      assert(g.kw(sunNow, 'haste'));
      g.declareBlockers(1, {});
      g.combatDamage();
      g.endTurn(0);
      g.endTurn(1);

      /* Vuelve a disparar en segundo ataque y copia 5/5 */
      assert(g.declareAttackers(0, [sun.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_imitate');
      pick(g, ch => ch.value === sw.uid);
      const sun2 = g.find(sun.uid);
      assert.deepStrictEqual(g.stats(sun2), { p: 5, t: 5 });
      assert(g.kw(sun2, 'trample'));

      /* Blanked al atacar no dispara c5Imitate */
      const gB = duel();
      const sunB = addPerm(gB, 0, 'c5_037');
      addPerm(gB, 0, 'c5_032');
      sunB.b2blankTurn = gB.s.turn;
      assert(gB.declareAttackers(0, [sunB.uid]));
      flush(gB);
      assert.strictEqual(gB.s.pending, null, 'Sunfrill Imitator blanked no debe disparar al atacar');
    }
  },
  {
    id: 'c5_038',
    name: 'Temple Altisaur: previene todo excepto 1 de daño a otros Dinosaurios (no a sí mismo ni no-Dinosaurios)',
    fn() {
      ensureAuxCards();
      const g = duel();
      const ta = addPerm(g, 0, 'c5_038'); // 3/4
      const otherDino = addPerm(g, 0, 'c5_030'); // 2/3
      const bear = addPerm(g, 0, 'l66_aux_vanilla'); // 2/2 no-Dinosaurio
      g.hurt(otherDino, 4, false, 1, null);
      g.hurt(ta, 3, false, 1, null);
      g.hurt(bear, 2, false, 1, null);
      assert.strictEqual(otherDino.damage, 1, 'Reduce daño a otro Dinosaurio a 1');
      assert.strictEqual(ta.damage, 3, 'No se protege a sí mismo');
      assert.strictEqual(bear.damage, 2, 'No protege no-Dinosaurios');

      /* Dos Temple Altisaur se protegen mutuamente, pero Toque mortal con 1 de daño aún destruye */
      const g2 = duel();
      const ta1 = addPerm(g2, 0, 'c5_038');
      addPerm(g2, 0, 'c5_038');
      g2.hurt(ta1, 4, true, 1, null);
      assert.strictEqual(ta1.damage, 1);
      g2.sba();
      assert(!g2.find(ta1.uid), '1 de daño con toque mortal sigue siendo letal');

      /* Combate con arrollar: bloqueador Dinosaurio recibe 1 daño y arrollar pasa el exceso asignado */
      const g3 = duel();
      const atk = addPerm(g3, 1, 'c5_029'); // 5/5 arrollar
      const blk = addPerm(g3, 0, 'c5_030'); // 2/3 Dinosaurio
      addPerm(g3, 0, 'c5_038');
      g3.s.active = 1;
      assert(g3.declareAttackers(1, [atk.uid]));
      g3.declareBlockers(0, { [atk.uid]: [blk.uid] });
      g3.combatDamage();
      flush(g3);
      assert.strictEqual(blk.damage, 1);
      assert(g3.find(blk.uid));
      assert.strictEqual(g3.P(0).life, 38);
      if (g3.s.pending) pick(g3, ch => ch.value === null);
    }
  },
  {
    id: 'c5_039',
    name: 'Thunderherd Migration: coste adicional revelar Dinosaurio o pagar {1}, busca básica girada y respeta canCastFree',
    fn() {
      let g = duel(['c5_039'], [], ['mtg_mountain', 'mtg_forest']);
      addLands(g, 0, 'mtg_forest', 2);
      const tm = g.P(0).hand[0];
      assert(!g.playable(0, tm.uid), 'Sin Dinosaurio en mano no puede lanzarse con solo 2 manás');

      g.P(0).hand.push(mkCard('c5_030', 0));
      assert(g.playable(0, tm.uid), 'Con Dinosaurio en mano sí es lanzable con 2 manás');
      assert(g.play(0, tm.uid, []));
      assert(g.s.pending && g.s.pending.action.m === 'migration26');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c5_030'); // revela Dinosaurio
      pick(g, ch => ch.id === 'mtg_mountain');
      flush(g);
      const mtn = g.P(0).field.find(c => c.id === 'mtg_mountain');
      assert(mtn && mtn.tapped);

      /* Con 3 manás puede elegir pagar {1} adicional */
      const gPay = duel(['c5_039', 'c5_030'], [], ['mtg_mountain']);
      addLands(gPay, 0, 'mtg_forest', 3);
      assert(gPay.play(0, gPay.P(0).hand[0].uid, []));
      pick(gPay, ch => ch.value === null); // pagar {1}
      assert.strictEqual(gPay.lands(0).filter(l => l.tapped).length, 3);
      pick(gPay, ch => ch.id === 'mtg_mountain');

      /* canCastFree exige Dinosaurio en mano o {1} abierto */
      const gFree = duel([], [], ['c5_039', 'mtg_forest']);
      const egg = addPerm(gFree, 0, 'mtg_dinosaur_egg');
      gFree.die([egg]);
      flush(gFree);
      pick(gFree, ch => ch.value === true);
      assert.strictEqual(gFree.s.pending.choices[0].disabled, true);
    }
  },
  {
    id: 'c5_040',
    name: 'Thundering Spineback: +1/+1 a otros Dinosaurios y {5}{G} crea Dinosaurio 3/3 con arrollar (4/4 en campo)',
    fn() {
      const g = duel();
      const sp = addPerm(g, 0, 'c5_040', { sick: true }); // 5/5
      const otherDino = addPerm(g, 0, 'c5_030'); // 2/3 -> 3/4
      const nonDino = addPerm(g, 0, 'c5_019'); // 0/3 -> 0/3
      addPerm(g, 0, 'mtg_ixallis_lorekeeper');
      addLands(g, 0, 'mtg_plains', 5);

      assert.deepStrictEqual(g.stats(sp), { p: 5, t: 5 });
      assert.deepStrictEqual(g.stats(otherDino), { p: 3, t: 4 });
      assert.deepStrictEqual(g.stats(nonDino), { p: 0, t: 3 });

      assert(g.abilityOK(sp, g.abilities(sp)[0], 0));
      assert(g.useAbility(0, { uid: sp.uid, instance: sp.instance }, 0));
      const tok = g.P(0).field.find(c => c.id === 'c5t_dino33');
      assert(tok && g.kw(tok, 'trample') && C.c5t_dino33.el === 'V');
      assert.deepStrictEqual(g.stats(tok), { p: 4, t: 4 }, 'Ficha 3/3 recibe el +1/+1 de Spineback');

      sp.b2blankTurn = g.s.turn;
      assert.deepStrictEqual(g.stats(otherDino), { p: 2, t: 3 }, 'Blanked retira el +1/+1');
      assert.deepStrictEqual(g.stats(tok), { p: 3, t: 3 });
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
    console.log('PASS 066 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 066 completado:', passed, 'pruebas');
}

module.exports = TESTS;
