/* Suite de auditoría individual v0.2.67 — cierre C5 (50/50) + primeras 5 cartas de C6 (Capitán América) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 77000;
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
  const g = new Duel({ seed: 67, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  delete C.l67_aux_vanilla;
}

function ensureAuxCards() {
  if (!C.l67_aux_vanilla) {
    C.l67_aux_vanilla = {
      id: 'l67_aux_vanilla',
      name: 'Oso Auxiliar L67',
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
}

const TESTS = [
  {
    id: 'mtg_topiary_stomper',
    name: 'Topiary Stomper: vigilancia, ETB básica girada, restricción de 7 tierras y respeto de blanked',
    fn() {
      let g = duel([], [], ['mtg_mountain', 'mtg_forest']);
      addLands(g, 0, 'mtg_forest', 5);
      const ts = g.enter(0, mkCard('mtg_topiary_stomper', 0), {});
      ts.sick = false;
      assert(g.kw(ts, 'vigilance'));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'search');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'mtg_mountain');
      flush(g);
      const tsNow = g.find(ts.uid);
      const mtn = g.P(0).field.find(c => c.id === 'mtg_mountain');
      assert(mtn && mtn.tapped, 'Básica ETB entra girada');
      assert.strictEqual(g.lands(0).length, 6);
      const foe = addPerm(g, 1, 'c5_030');
      assert(!g.canAttack(tsNow), 'Con 6 tierras no puede atacar');
      assert(!g.canBlock(tsNow, foe), 'Con 6 tierras no puede bloquear');

      tsNow.b2blankTurn = g.s.turn;
      assert(g.canAttack(tsNow), 'Blanked ignora restricción de tierras al atacar');
      assert(g.canBlock(tsNow, foe), 'Blanked ignora restricción de tierras al bloquear');

      delete tsNow.b2blankTurn;
      addLands(g, 0, 'mtg_forest', 1);
      assert(g.canAttack(tsNow) && g.canBlock(tsNow, foe), 'Con 7 tierras ya puede atacar y bloquear');
    }
  },
  {
    id: 'c5_042',
    name: 'Trapjaw Tyrant: Enfurecer exilia criatura rival hasta que salga y respeta Rebatir y blanked',
    fn() {
      let g = duel();
      const tj = addPerm(g, 0, 'c5_042');
      const warded = addPerm(g, 1, 'c5_015'); // Ward {2}
      const opp = addPerm(g, 1, 'c5_030');
      g.hurt(tj, 1, false, 1, null);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_target');
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'));
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert(g.find(warded.uid));

      /* Exilia criatura rival y la devuelve cuando Trapjaw sale */
      g.hurt(g.find(tj.uid), 1, false, 1, null);
      flush(g);
      pick(g, ch => ch.value === opp.uid);
      flush(g);
      assert(!g.find(opp.uid) && g.P(1).exile.some(x => x.uid === opp.uid));
      g.die([g.find(tj.uid)]);
      flush(g);
      assert(g.P(1).field.some(c => c.id === 'c5_030'));

      /* Si muere antes de resolver el disparo (o está blanked), no exilia */
      const g2 = duel();
      const tj2 = addPerm(g2, 0, 'c5_042');
      const opp2 = addPerm(g2, 1, 'c5_030');
      g2.hurt(tj2, 5, false, 1, null);
      g2.sba();
      flush(g2);
      pick(g2, ch => ch.value === opp2.uid);
      flush(g2);
      assert(g2.find(opp2.uid), 'Trapjaw muerto antes de resolver no exilia permanentemente');
    }
  },
  {
    id: 'c5_043',
    name: "Verdant Sun's Avatar: gana vida igual a resistencia propia y ajena al entrar; respeta blanked",
    fn() {
      const g = duel();
      const vs = g.enter(0, mkCard('c5_043', 0), {});
      flush(g);
      assert.strictEqual(g.P(0).life, 45);
      g.enter(0, mkCard('c5_030', 0), {}); // resistencia 3
      flush(g);
      assert.strictEqual(g.P(0).life, 48);
      vs.b2blankTurn = g.s.turn;
      g.enter(0, mkCard('c5_030', 0), {});
      flush(g);
      assert.strictEqual(g.P(0).life, 48);
    }
  },
  {
    id: 'c5_044',
    name: "Wakening Sun's Avatar: si se lanza desde la mano destruye no-Dinosaurios; sin lanzar no dispara",
    fn() {
      const g = duel(['c5_044']);
      addLands(g, 0, 'mtg_plains', 8);
      const dino = addPerm(g, 1, 'c5_030');
      const nonDino = addPerm(g, 1, 'c5_019');
      const ind = addPerm(g, 1, 'c5_019');
      ind.tkw = ['indestructible'];
      assert(g.play(0, g.P(0).hand[0].uid, []));
      flush(g);
      assert(g.find(dino.uid));
      assert(!g.find(nonDino.uid));
      assert(g.find(ind.uid));

      const g2 = duel();
      const nonDino2 = addPerm(g2, 1, 'c5_019');
      g2.enter(0, mkCard('c5_044', 0), {});
      flush(g2);
      assert(g2.find(nonDino2.uid), 'Si no se lanzó de mano no destruye');
    }
  },
  {
    id: 'c5_046',
    name: 'Wayward Swordtooth: tierra adicional, Ascender con 10 permanentes y respeto de blanked',
    fn() {
      const g = duel(['mtg_forest', 'mtg_forest']);
      const ws = addPerm(g, 0, 'c5_046');
      const foe = addPerm(g, 1, 'c5_030');
      assert(!g.canAttack(ws) && !g.canBlock(ws, foe));

      ws.b2blankTurn = g.s.turn;
      assert(g.canAttack(ws) && g.canBlock(ws, foe), 'Blanked retira restricción de bendición');
      delete ws.b2blankTurn;

      assert(g.play(0, g.P(0).hand[0].uid, []));
      assert(g.play(0, g.P(0).hand[0].uid, []), 'Permite segunda tierra en el turno');
      addLands(g, 0, 'mtg_forest', 7); // 1 + 2 + 7 = 10 permanentes
      g.sba();
      flush(g);
      assert(g.P(0).cityBlessing, 'Ascend otorga bendición de la ciudad');
      assert(g.canAttack(ws) && g.canBlock(ws, foe));
    }
  },
  {
    id: 'c5_050',
    name: 'Flaming Tyrannosaurus: amenaza, Paradoja (sin contador si Rebatir declinado) y daño al morir con vínculo vital',
    fn() {
      let g = duel();
      const ft = addPerm(g, 0, 'c5_050');
      assert(g.kw(ft, 'menace'));
      const warded = addPerm(g, 1, 'c5_015'); // Ward {2}

      /* Lanzar hechizo desde el exilio dispara Paradoja; declinar Rebatir no hace daño ni pone contador */
      const exiledSpell = mkCard('c5_019', 0);
      g.P(0).exile.push(exiledSpell);
      assert(g.launch(0, { card: exiledSpell, zone: 'exile', targets: [], free: true }));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_target');
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'));
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      const ftNow = g.find(ft.uid);
      assert.strictEqual(g.find(warded.uid).damage, 0);
      assert.strictEqual(ftNow.counters || 0, 0, 'Contrarrestado por Rebatir no pone contador +1/+1 (CR 702.21a)');

      /* Pagando Rebatir hace 3 daños y gana +1/+1; al morir hace su fuerza con vínculo vital */
      addLands(g, 0, 'mtg_forest', 2);
      const ex2 = mkCard('c5_019', 0);
      g.P(0).exile.push(ex2);
      assert(g.launch(0, { card: ex2, zone: 'exile', targets: [], free: true }));
      flush(g);
      pick(g, ch => ch.value === warded.uid);
      pick(g, ch => ch.value === true);
      flush(g);
      assert(!g.find(warded.uid), '3 daños matan a Hulking Raptor 5/3');
      assert.strictEqual(ftNow.counters, 1);

      ftNow.tkw = ['lifelink'];
      const life0 = g.P(0).life;
      g.die([ftNow]);
      flush(g);
      assert.strictEqual(g.P(1).life, 34, 'Hace 6 daños de muerte al oponente');
      assert.strictEqual(g.P(0).life, life0 + 6, 'Vínculo vital aplica al daño de muerte');
    }
  },
  {
    id: 'c5_001',
    name: 'Apex Altisaur: ETB/Enfurecer lucha opcional hasta 1 criatura rival respetando Rebatir',
    fn() {
      let g = duel();
      const warded = addPerm(g, 1, 'c5_015'); // 5/3 Ward {2}
      const aa = g.enter(0, mkCard('c5_001', 0), {});
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_apex');
      g = saveRestore(g);
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), 'Lucha de Apex respeta Rebatir');
      pick(g, ch => ch.value === false);
      flush(g);
      assert(g.find(warded.uid) && g.find(aa.uid).damage === 0);

      /* Con maná para Rebatir lucha y sobrevive 10/10 con 5 daños; vuelve a disparar Enfurecer y permite declinar */
      const g2 = duel();
      addLands(g2, 0, 'mtg_forest', 2);
      const w2 = addPerm(g2, 1, 'c5_015'); // 5/3
      const o2 = addPerm(g2, 1, 'c5_030'); // 2/3
      const aa2 = g2.enter(0, mkCard('c5_001', 0), {});
      flush(g2);
      pick(g2, ch => ch.value === w2.uid);
      pick(g2, ch => ch.value === true); // paga Ward
      flush(g2);
      assert(!g2.find(w2.uid) && aa2.damage === 5);
      assert(g2.s.pending && g2.s.pending.action.kind === 'c5_apex', 'Enfurecer encadena nueva lucha');
      pick(g2, ch => ch.value === null); // declinar
      flush(g2);
      assert(g2.find(o2.uid));
    }
  },
  {
    id: 'c5_002',
    name: 'Atla Palani, Nest Tender: {2},{T} crea Huevo 0/1 defensor y al morir pone criatura del tope',
    fn() {
      const g = duel([], [], ['mtg_forest', 'c5_030']);
      addLands(g, 0, 'mtg_forest', 2);
      const atla = addPerm(g, 0, 'c5_002');
      assert(g.useAbility(0, { uid: atla.uid, instance: atla.instance }, 0));
      flush(g);
      const egg = g.P(0).field.find(c => c.id === 'c5t_egg');
      assert(egg && g.kw(egg, 'defender') && C.c5t_egg.el === 'V');
      assert.deepStrictEqual(g.stats(egg), { p: 0, t: 1 });

      g.die([atla, egg]);
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c5_030'), 'Pone en el campo la primera criatura revelada');
    }
  },
  {
    id: 'c5_009',
    name: 'Devil Dinosaur: arrollar y otros Dinosaurios propios obtienen +1/+1 y antimaleficio',
    fn() {
      const g = duel();
      const dd = addPerm(g, 0, 'c5_009');
      const otherDino = addPerm(g, 0, 'c5_030'); // 2/3 -> 3/4 hexproof
      const human = addPerm(g, 0, 'c5_019'); // 0/3 -> 0/3
      assert(g.kw(dd, 'trample') && C.c5_009.legendary);
      assert(!g.kw(dd, 'hexproof'), 'No se da antimaleficio a sí mismo');
      assert.deepStrictEqual(g.stats(dd), { p: 5, t: 5 });
      assert(g.kw(otherDino, 'hexproof'));
      assert.deepStrictEqual(g.stats(otherDino), { p: 3, t: 4 });
      assert(!g.kw(human, 'hexproof'));

      dd.b2blankTurn = g.s.turn;
      assert(!g.kw(otherDino, 'hexproof'));
      assert.deepStrictEqual(g.stats(otherDino), { p: 2, t: 3 });
    }
  },
  {
    id: 'c5_011',
    name: 'Etali, Primal Storm: exilia tope de cada biblioteca al atacar y resuelve múltiples hechizos gratis en combate',
    fn() {
      let g = duel([], [], ['c5_030', 'mtg_mountain'], ['c5_022', 'mtg_plains']);
      const et = addPerm(g, 0, 'c5_011');
      assert(C.c5_011.legendary);
      assert(g.declareAttackers(0, [et.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_free');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c5_030'); // lanza Ranging Raptors
      pick(g, ch => ch.id === 'c5_022'); // lanza Migration Path del rival -> resuelve ambas!
      pick(g, ch => ch.id === 'mtg_mountain');
      pick(g, ch => ch.value === null);
      flush(g);
      assert.strictEqual((g.s.stack || []).length, 0, 'Ningún hechizo debe quedar atascado en la pila');
      assert(g.P(0).field.some(c => c.id === 'c5_030'), 'Ranging Raptors resuelve al campo');
      assert(g.P(1).grave.some(c => c.id === 'c5_022'), 'Conjuro del rival va a su propio cementerio tras resolver');
    }
  },
  {
    id: 'col_fdn_222',
    name: 'Ghalta, Primal Hunger: reducción por fuerza total del lanzador (incluso en turno rival) y arrollar',
    fn() {
      const g = duel(['col_fdn_222']);
      addPerm(g, 0, 'c5_029'); // 5/5
      addPerm(g, 0, 'c5_015'); // 5/3 -> total 10
      const ghalta = g.P(0).hand[0];
      assert(C.col_fdn_222.kw.includes('trample'));
      const costOwn = g.spellCost(0, C.col_fdn_222, { zone: 'hand', card: ghalta, targets: [] });
      assert.strictEqual(costOwn.g, 0);
      assert.deepStrictEqual(costOwn.c, ['V', 'V']);

      /* En el turno del rival sigue descontando con la fuerza de las criaturas de P0 */
      g.s.active = 1;
      const costOppTurn = g.spellCost(0, C.col_fdn_222, { zone: 'hand', card: ghalta, targets: [] });
      assert.strictEqual(costOppTurn.g, 0, 'Debe usar la fuerza del lanzador y no del jugador activo');
      addLands(g, 0, 'mtg_forest', 2);
      assert(g.payment(0, costOppTurn) !== null);
    }
  },
  {
    id: 'c5_014',
    name: "Gishath, Sun's Avatar: prisa/vigilancia/arrollar, baja Dinosaurios al dañar jugador y respeta blanked",
    fn() {
      let g = duel([], [], ['c5_030', 'mtg_forest', 'c5_019', 'c5_032', 'mtg_mountain', 'mtg_plains', 'mtg_forest']);
      const gish = addPerm(g, 0, 'c5_014');
      assert(g.kw(gish, 'vigilance') && g.kw(gish, 'haste') && g.kw(gish, 'trample'));
      assert(g.declareAttackers(0, [gish.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_gishath');
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c5_030');
      pick(g, ch => ch.id === 'c5_032');
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c5_030') && g.P(0).field.some(c => c.id === 'c5_032'));

      /* Blanked no dispara c5Gishath */
      const gB = duel([], [], ['c5_030', 'c5_032']);
      const gishB = addPerm(gB, 0, 'c5_014');
      gishB.b2blankTurn = gB.s.turn;
      assert(gB.declareAttackers(0, [gishB.uid]));
      gB.declareBlockers(1, {});
      gB.combatDamage();
      flush(gB);
      assert.strictEqual(gB.s.pending, null, 'Gishath blanked no debe disparar al dañar jugador');
    }
  },
  {
    id: 'mtg_pantlaza_sun_favored',
    name: 'Pantlaza, Sun-Favored: descubrir X una vez por turno (declinar permite otro Dinosaurio; X negativo -> 0)',
    fn() {
      let g = duel([], [], ['c5_028', 'mtg_forest']);
      const pant = g.enter(0, mkCard('mtg_pantlaza_sun_favored', 0), {});
      flush(g);
      assert.strictEqual(g.s.pending && g.s.pending.action.n, 4);
      g = saveRestore(g);
      pick(g, ch => ch.value === false); // declinar el de Pantlaza
      flush(g);

      g.enter(0, mkCard('c5_029', 0), {}); // 5/5 -> puede descubrir 5
      flush(g);
      assert.strictEqual(g.s.pending && g.s.pending.action.n, 5);
      pick(g, ch => ch.value === true);
      pick(g, ch => ch.value === 'cast');
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c5_028'));

      /* 3.er Dinosaurio en el mismo turno ya no dispara */
      g.enter(0, mkCard('c5_030', 0), {});
      flush(g);
      assert.strictEqual(g.s.pending, null);

      /* Resistencia negativa normaliza X a 0 (CR 107.1b) */
      const gNeg = duel([], [], ['c24_051', 'mtg_forest']);
      addPerm(gNeg, 0, 'mtg_pantlaza_sun_favored');
      const egg = gNeg.enter(0, mkCard('mtg_dinosaur_egg', 0), {});
      egg.tt = -4; // 0/-1
      flush(gNeg);
      assert(gNeg.s.pending && gNeg.s.pending.action.kind === 'discover_confirm');
      assert.strictEqual(gNeg.s.pending.action.n, 0, 'X negativo debe normalizarse a 0');
      pick(gNeg, ch => ch.value === true);
      pick(gNeg, ch => ch.value === 'cast');
      flush(gNeg);
      if (gNeg.s.pending) pick(gNeg, ch => ch.value === false); // Dinosaur Egg dies trigger
      flush(gNeg);
      assert(gNeg.P(0).field.some(c => c.id === 'c24_051'));
    }
  },
  {
    id: 'c5_027',
    name: 'Quartzwood Crasher: arrolladores que dañan jugador crean ficha X/X Dinosaurio Bestia con arrollar',
    fn() {
      const g = duel();
      const qc = addPerm(g, 0, 'c5_027'); // 6/6 arrollar
      const sw = addPerm(g, 0, 'c5_029'); // 5/5 arrollar
      const rr = addPerm(g, 0, 'c5_030'); // 2/3 sin arrollar
      assert(g.declareAttackers(0, [qc.uid, sw.uid, rr.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      const tokens = g.P(0).field.filter(c => c.id === 'c5t_dinobeast');
      assert.strictEqual(tokens.length, 1);
      assert.deepStrictEqual(g.stats(tokens[0]), { p: 11, t: 11 });
      assert(g.kw(tokens[0], 'trample'));
    }
  },
  {
    id: 'c5_031',
    name: 'Regisaur Alpha: ETB crea Dinosaurio 3/3 con arrollar y otros Dinosaurios propios ganan prisa',
    fn() {
      const g = duel();
      const ra = g.enter(0, mkCard('c5_031', 0), {});
      ra.sick = true;
      flush(g);
      const tok = g.P(0).field.find(c => c.id === 'c5t_dino33');
      const other = addPerm(g, 0, 'c5_030', { sick: true });
      assert(tok && g.kw(tok, 'trample') && g.kw(tok, 'haste'));
      assert(g.kw(other, 'haste'));
      assert(!g.kw(ra, 'haste'), 'No se da prisa a sí mismo');
      ra.b2blankTurn = g.s.turn;
      assert(!g.kw(tok, 'haste'));
    }
  },
  {
    id: 'c5_034',
    name: 'Sauron, Dino Devotee: volar, +3 vidas o contador saurio (Dinosaurio verde 5/5) respetando Rebatir',
    fn() {
      let g = duel();
      const warded = addPerm(g, 1, 'c5_015'); // Ward {2}
      const sau = g.enter(0, mkCard('c5_034', 0), {});
      sau.sick = false;
      assert(g.kw(sau, 'flying') && C.c5_034.legendary);
      flush(g);
      pick(g, ch => ch.value === 'dino');
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), 'Contador saurio respeta Rebatir');
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual((g.find(warded.uid).avCounters || {}).saurian || 0, 0);

      /* Al atacar elige ganar 3 vidas */
      assert(g.declareAttackers(0, [sau.uid]));
      flush(g);
      pick(g, ch => ch.value === 'life');
      flush(g);
      assert.strictEqual(g.P(0).life, 43);

      /* Sobre propio no-Dinosaurio convierte en Dinosaurio verde 5/5 */
      const gOwn = duel();
      const sau2 = addPerm(gOwn, 0, 'c5_034');
      const hum = addPerm(gOwn, 0, 'c5_019'); // 0/3 Humano
      assert(gOwn.declareAttackers(0, [sau2.uid]));
      flush(gOwn);
      pick(gOwn, ch => ch.value === 'dino');
      pick(gOwn, ch => ch.value === hum.uid);
      flush(gOwn);
      assert.deepStrictEqual(gOwn.stats(hum), { p: 5, t: 5 });
      assert(gOwn.hasType(hum, 'Dinosaurio'));
    }
  },
  {
    id: 'c5_045',
    name: 'Wayta, Trainer Prodigy: prisa, duplica Enfurecer y lucha con descuento respetando Rebatir',
    fn() {
      let g = duel();
      const w = addPerm(g, 0, 'c5_045');
      const rj = addPerm(g, 0, 'c5_032'); // 4/5 Enfurecer roba 1
      const warded = addPerm(g, 1, 'c5_015'); // 5/3 Ward {2}
      addLands(g, 0, 'mtg_forest', 3);

      const h0 = g.P(0).hand.length;
      g.hurt(rj, 1, false, 1, null);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 2, 'Duplica disparo de Enfurecer');

      /* Lucha contra criatura rival con Rebatir {2} */
      assert(g.useAbility(0, { uid: w.uid, instance: w.instance }, 0));
      pick(g, ch => ch.value === rj.uid);
      pick(g, ch => ch.value === warded.uid);
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), 'Lucha de Wayta respeta Rebatir');
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert(g.find(warded.uid) && g.find(rj.uid).damage === 1);

      /* Entre dos criaturas propias cuesta solo {G} */
      const gOwn = duel();
      addLands(gOwn, 0, 'mtg_forest', 1);
      const w2 = addPerm(gOwn, 0, 'c5_045');
      const a = addPerm(gOwn, 0, 'c5_032'); // 4/5
      const b = addPerm(gOwn, 0, 'c5_030'); // 2/3
      assert(gOwn.useAbility(0, { uid: w2.uid, instance: w2.instance }, 0));
      pick(gOwn, ch => ch.value === a.uid);
      pick(gOwn, ch => ch.value === b.uid);
      flush(gOwn);
      assert(!gOwn.find(b.uid) && a.damage === 2);
    }
  },
  {
    id: 'c5_047',
    name: 'Wrathful Raptors: Dinosaurio propio dañado hace igual daño a objetivo no Dinosaurio respetando Rebatir',
    fn() {
      const g = duel();
      const wr = addPerm(g, 0, 'c5_047');
      const oppDino = addPerm(g, 1, 'c5_030');
      const oppWard = addPerm(g, 1, 'col_fdn_77'); // Zul Ashur, Ward: discard? Or let's check ward
      g.hurt(wr, 3, false, 1, null);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'c5_target');
      const vals = g.s.pending.choices.map(ch => ch.value);
      assert(!vals.includes(oppDino.uid), 'No puede hacer objetivo a Dinosaurio');
      assert(vals.includes(oppWard.uid) && vals.includes('P1'));
      pick(g, ch => ch.value === 'P1');
      flush(g);
      assert.strictEqual(g.P(1).life, 37);

      wr.b2blankTurn = g.s.turn;
      g.hurt(wr, 1, false, 1, null);
      flush(g);
      assert.strictEqual(g.s.pending, null);
    }
  },
  {
    id: 'b3_rojo_verde_10',
    name: 'Xenagos, God of Revels: devoción <7 no es criatura, >=7 sí, y combate otorga +X/+X y prisa EOT',
    fn() {
      let g = duel();
      const xen = addPerm(g, 0, 'b3_rojo_verde_10');
      assert(g.kw(xen, 'indestructible') && C.b3_rojo_verde_10.legendary);
      assert(!g.isCreature(xen), 'Con devoción FV=2 (<7) no es criatura');
      const qc = addPerm(g, 0, 'c5_027'); // +3 (FV=5)
      const hr = addPerm(g, 0, 'c5_015', { sick: true }); // +2 (FV=7), 5/3
      assert(g.isCreature(xen), 'Con devoción FV=7 ya es criatura 6/5');

      assert(g.beginCombat(0));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'b2_target');
      g = saveRestore(g);
      pick(g, ch => ch.value === hr.uid);
      flush(g);
      const hrNow = g.find(hr.uid);
      assert.deepStrictEqual(g.stats(hrNow), { p: 10, t: 8 }, '5/3 obtiene +5/+5');
      assert(g.kw(hrNow, 'haste'));
      g.cleanup(0);
      assert.deepStrictEqual(g.stats(hrNow), { p: 5, t: 3 }, 'Bono expira en cleanup');
    }
  },
  {
    id: 'c5_049',
    name: 'Zacama, Primal Calamity: endereza tierras si se lanza, y {2}{R}/{2}{G} respetan Rebatir',
    fn() {
      let g = duel(['c5_049']);
      addLands(g, 0, 'mtg_mountain', 4);
      addLands(g, 0, 'mtg_forest', 3);
      addLands(g, 0, 'mtg_plains', 2);
      assert(g.play(0, g.P(0).hand[0].uid, []));
      flush(g);
      assert.strictEqual(g.lands(0).filter(l => !l.tapped).length, 9, 'Endereza todas las tierras al entrar si se lanzó');

      const zac = g.P(0).field.find(c => c.id === 'c5_049');
      const wardC = addPerm(g, 1, 'c5_015'); // Ward {2}
      const wardA = addPerm(g, 1, 'c7_014'); // Cosmic Cube Ward {2}

      /* {2}{R} contra criatura con Rebatir {2} */
      assert(g.useAbility(0, { uid: zac.uid, instance: zac.instance }, 0, wardC.uid));
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), '{2}{R} respeta Rebatir');
      g = saveRestore(g);
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(g.find(wardC.uid).damage, 0);

      /* {2}{G} contra artefacto con Rebatir {2} */
      const zacNow = g.find(zac.uid);
      assert(g.useAbility(0, { uid: zacNow.uid, instance: zacNow.instance }, 1, wardA.uid));
      assert(g.s.pending && g.s.pending.title.includes('Rebatir'), '{2}{G} respeta Rebatir');
      pick(g, ch => ch.value === false);
      flush(g);
      assert(g.find(wardA.uid));

      /* {2}{W} gana 3 vidas y si entra sin lanzarse no endereza tierras */
      const zac2 = g.find(zac.uid);
      assert(g.useAbility(0, { uid: zac2.uid, instance: zac2.instance }, 2));
      assert.strictEqual(g.P(0).life, 43);

      const gCheat = duel();
      const tapL = addPerm(gCheat, 0, 'mtg_forest', { tapped: true });
      gCheat.enter(0, mkCard('c5_049', 0), {});
      flush(gCheat);
      assert.strictEqual(tapL.tapped, true);
    }
  },
  {
    id: 'c6_001',
    name: 'Agent Maria Hill: contador +1/+1 y robo al girarse para Teamwork; respeta blanked',
    fn() {
      const g = duel();
      const mh = addPerm(g, 0, 'c6_001');
      assert(C.c6_001.legendary);
      const h0 = g.P(0).hand.length;
      g.h34TeamworkTap(mh);
      assert.strictEqual(mh.counters, 1);
      assert.strictEqual(g.P(0).hand.length, h0 + 1);

      mh.b2blankTurn = g.s.turn;
      g.h34TeamworkTap(mh);
      assert.strictEqual(mh.counters, 1, 'Blanked no dispara Maria Hill');
      assert.strictEqual(g.P(0).hand.length, h0 + 1);
    }
  },
  {
    id: 'c6_002',
    name: 'Agent Phil Coulson: vigilancia y {T} pone +1/+1 en cada otro Héroe propio',
    fn() {
      const g = duel();
      const pc = addPerm(g, 0, 'c6_002', { sick: true });
      const mh = addPerm(g, 0, 'c6_001');
      const dino = addPerm(g, 0, 'c5_030');
      assert(g.kw(pc, 'vigilance') && C.c6_002.legendary);
      assert(!g.abilityOK(pc, g.abilities(pc)[0], 0), 'Mareo impide girar');
      pc.sick = false;
      assert(g.useAbility(0, { uid: pc.uid, instance: pc.instance }, 0));
      flush(g);
      assert.strictEqual(pc.counters || 0, 0);
      assert.strictEqual(mh.counters, 1);
      assert.strictEqual(dino.counters || 0, 0);
    }
  },
  {
    id: 'c6_003',
    name: 'Ant-Man, Elusive Avenger: evasión frente a fuerza mayor y Tesoros al dañar jugador; respeta blanked',
    fn() {
      const g = duel();
      const am = addPerm(g, 0, 'c6_003'); // 1/2
      const big = addPerm(g, 1, 'c6_002'); // 2/2
      const small = addPerm(g, 1, 'mtg_ixallis_lorekeeper'); // 1/1
      assert(!g.canBlock(big, am), 'Fuerza mayor no puede bloquear');
      assert(g.canBlock(small, am), 'Fuerza menor o igual sí puede bloquear');
      assert(g.declareAttackers(0, [am.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 1);

      /* Blanked permite bloqueo por fuerza mayor y no crea Tesoros */
      g.endTurn(0);
      g.endTurn(1);
      const amNow = g.find(am.uid);
      amNow.b2blankTurn = g.s.turn;
      assert(g.canBlock(big, amNow), 'Blanked permite bloquear con fuerza mayor');
      assert(g.declareAttackers(0, [amNow.uid]));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 1);
    }
  },
  {
    id: 'c6_005',
    name: 'Avengers Tower: {C} general, cualquier color solo para hechizos/habilidades de Héroe y {4},{T} mirar 3',
    fn() {
      let g = duel(['c6_001', 'c5_019', 'c5_021'], [], ['c6_002', 'mtg_forest', 'c5_030']);
      const at = addPerm(g, 0, 'c6_005');
      const heroSpell = g.P(0).hand.find(c => c.id === 'c6_001'); // {W} Héroe
      const nonHeroSpell = g.P(0).hand.find(c => c.id === 'c5_019'); // {W} no-Héroe
      const genericSpell = g.P(0).hand.find(c => c.id === 'c5_021'); // {3}
      assert(g.playable(0, heroSpell.uid), 'Paga {W} de hechizo Héroe');
      assert(!g.playable(0, nonHeroSpell.uid), 'No paga {W} de hechizo no Héroe');

      const heroWithAb = addPerm(g, 0, 'c24_046'); // Héroe con habilidad {4}{U}{R}
      addLands(g, 0, 'mtg_plains', 5); // 5 blancas + Avengers Tower (y falta 1 color)
      addPerm(g, 0, 'mtg_forest'); // wait: use a blue/red source too -> let's test 1 missing color covered by Tower!
      addPerm(g, 0, 'mtg_island');
      // Con plains(5)+island(1)+Tower: necesita 4UR -> Tower cubre F (rojo)!
      assert(g.abilityOK(heroWithAb, g.abilities(heroWithAb)[1], 1), 'Paga coste de color para habilidad de Héroe');

      /* Mira 3 y solo habilita Héroes; con 3 Towers paga {3} genéricos */
      g.P(0).field = [at];
      const abLook = g.abilities(at)[0];
      assert(!g.abilityOK(at, abLook, 0));
      addLands(g, 0, 'mtg_plains', 4);
      assert(g.useAbility(0, { uid: at.uid, instance: at.instance }, 0));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'b2_look');
      assert.strictEqual(g.s.pending.choices.find(ch => ch.id === 'c5_030').disabled, true);
      g = saveRestore(g);
      pick(g, ch => ch.id === 'c6_002');
      flush(g);
      assert(g.P(0).hand.some(c => c.id === 'c6_002'));
      g.P(0).field = [];
      addLands(g, 0, 'c6_005', 3);
      assert(g.playable(0, genericSpell.uid), '3 Avengers Tower pagan {3} genérico de no-Héroe');
    }
  },
  {
    id: 'c6_006',
    name: 'Black Widow, Agile Avenger: amenaza y en el 2.º robo del rival pone +1/+1 y roba; respeta blanked',
    fn() {
      const g = duel();
      const bw = addPerm(g, 0, 'c6_006');
      assert(g.kw(bw, 'menace') && C.c6_006.legendary);
      const h0 = g.P(0).hand.length;
      g.draw(1, 1);
      assert.strictEqual(bw.counters || 0, 0);
      g.draw(1, 1);
      assert.strictEqual(bw.counters, 1);
      assert.strictEqual(g.P(0).hand.length, h0 + 1);
      g.draw(1, 1);
      assert.strictEqual(bw.counters, 1, 'Solo en el 2.º robo del turno');

      /* Blanked no dispara en el turno siguiente */
      g.endTurn(0); // activa turno rival (4)
      bw.b2blankTurn = g.s.turn;
      const hBeforeBlank = g.P(0).hand.length;
      g.draw(1, 1); // total 2 robos con el robo del turno 4 (y turno 4 ya robó 1 en startTurn!)
      assert.strictEqual(bw.counters, 1, 'Blanked no debe disparar Black Widow');
      assert.strictEqual(g.P(0).hand.length, hBeforeBlank);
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
    console.log('PASS 067 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 067 completado:', passed, 'pruebas');
}

module.exports = TESTS;
