/* Suite de auditoría individual v0.2.68 — 25 cartas de C6 (Capitán América) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 78000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_plains');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_plains');
  const g = new Duel({ seed: 68, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.P(0).ai = false;
  g.P(1).ai = false;
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_plains')).map(id => mkCard(id, 0));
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

function drain(g, max = 30) {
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
  if (!C.l68_aux_vanilla) {
    C.l68_aux_vanilla = {
      id: 'l68_aux_vanilla',
      name: 'Soldado Auxiliar L68',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1S',
      el: 'S',
      p: 2,
      t: 2,
      types: ['Humano'],
      sub: 'Humano',
      kw: []
    };
  }
  if (!C.l68_aux_big) {
    C.l68_aux_big = {
      id: 'l68_aux_big',
      name: 'Guardián Mayor L68',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '3S',
      el: 'S',
      p: 4,
      t: 4,
      types: ['Humano'],
      sub: 'Humano',
      kw: []
    };
  }
  if (!C.l68_aux_big_ench) {
    C.l68_aux_big_ench = {
      id: 'l68_aux_big_ench',
      name: 'Encantamiento Mayor L68',
      type: 'enchantment',
      cardTypes: ['enchantment'],
      cost: '3S',
      el: 'S',
      types: [],
      sub: '',
      kw: []
    };
  }
  if (!C.l68_aux_sacrifice_watcher) {
    C.l68_aux_sacrifice_watcher = {
      id: 'l68_aux_sacrifice_watcher',
      name: 'Vigilante Sacrificio L68',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1S',
      el: 'S',
      p: 1,
      t: 1,
      types: ['Humano'],
      sub: 'Humano',
      kw: []
    };
  }
}

function cleanupAuxCards() {
  delete C.l68_aux_vanilla;
  delete C.l68_aux_big;
  delete C.l68_aux_big_ench;
  delete C.l68_aux_sacrifice_watcher;
}

const TESTS = [
  {
    id: 'c6_007',
    name: 'Blur of Heroism: ETB roba 1, destello a Héroes y respeta blanked',
    fn() {
      ensureAuxCards();
      const g = duel(['c6_007', 'c6_023', 'l68_aux_vanilla']);
      addLands(g, 0, 'mtg_plains', 6);
      const blurCard = g.P(0).hand[0];
      const hBefore = g.P(0).hand.length;
      assert(g.play(0, blurCard.uid), 'Blur of Heroism debe jugarse');
      drain(g);
      assert.strictEqual(g.P(0).hand.length, hBefore, 'ETB debe robar 1 (-1 lanzada +1 robo)');
      const blur = g.P(0).field.find(c => c.id === 'c6_007');
      assert(blur, 'Blur debe estar en el campo');

      /* En turno rival / paso de trucos da flash a Héroe, no a no-Héroe */
      g.s.active = 1;
      g.s.phase = 'combat';
      g.s.step = 'tricks';
      const hero = g.P(0).hand.find(c => c.id === 'c6_023');
      const vanilla = g.P(0).hand.find(c => c.id === 'l68_aux_vanilla');
      assert.strictEqual(g.playable(0, hero.uid), true, 'Debe dar flash a hechizos Héroe');
      assert.strictEqual(g.playable(0, vanilla.uid), false, 'No debe dar flash a criaturas no Héroe');

      /* Si Blur está blanked, deja de dar flash */
      blur.b2blankTurn = g.s.turn;
      assert.strictEqual(g.playable(0, hero.uid), false, 'Blanked no debe otorgar flash a Héroes');
    }
  },
  {
    id: 'c6_008',
    name: 'Bucky Barnes, Eager Ally: vigilancia, look top 4 al morir, saveRestore y respeta blanked',
    fn() {
      let g = duel([], [], ['mtg_plains', 'c6_023', 'mtg_plains', 'mtg_plains']);
      const bucky = g.enter(0, mkCard('c6_008', 0), {});
      drain(g);
      assert(g.kw(bucky, 'vigilance'), 'Bucky debe tener vigilancia');
      const topCard = g.P(0).lib[1];
      g.die([bucky]);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'h34_pick_card', 'Al morir debe abrir h34_pick_card');
      g = saveRestore(g);
      pick(g, ch => ch.value === topCard.uid);
      drain(g);
      assert(g.P(0).hand.some(x => x.uid === topCard.uid), 'Debe poner el Héroe revelado en la mano');

      /* Blanked al morir no dispara */
      const g2 = duel([], [], ['c6_023', 'mtg_plains', 'mtg_plains', 'mtg_plains']);
      const bucky2 = addPerm(g2, 0, 'c6_008');
      bucky2.b2blankTurn = g2.s.turn;
      g2.die([bucky2]);
      drain(g2);
      assert.strictEqual(g2.s.pending, null, 'Blanked al morir no debe disparar Bucky Barnes');
    }
  },
  {
    id: 'c6_009',
    name: 'Captain America, Living Legend: endereza 1.er giro en tu turno (ataque y maná), no 2.º ni blanked',
    fn() {
      const g = duel();
      const cap = addPerm(g, 0, 'c6_009');
      assert(g.kw(cap, 'vigilance'), 'Captain America debe tener vigilancia');
      const ally = addPerm(g, 0, 'c6_023');
      g.declareAttackers(0, [ally.uid]);
      drain(g);
      assert.strictEqual(ally.tapped, false, '1.er giro al atacar debe enderezarse');

      /* 2.º giro en el mismo turno ya NO endereza */
      ally.tapped = true;
      g.emit({ t: 'tap', uid: ally.uid });
      assert.strictEqual(ally.tapped, true, '2.º giro en el mismo turno no debe enderezarse');

      /* Criatura de maná girada al pagar en tu turno sí endereza la 1.ª vez */
      const gMana = duel();
      addPerm(gMana, 0, 'c6_009');
      const dork = addPerm(gMana, 0, 'col_fdn_227'); // Llanowar Elves
      assert.strictEqual(gMana.pay(0, { g: 0, c: ['V'] }), true);
      assert.strictEqual(dork.tapped, false, '1.er giro por habilidad de maná también debe enderezarse');

      /* No en turno rival */
      const gOpp = duel();
      addPerm(gOpp, 0, 'c6_009');
      gOpp.s.active = 1;
      const aOpp = addPerm(gOpp, 0, 'c6_023');
      aOpp.tapped = true;
      gOpp.emit({ t: 'tap', uid: aOpp.uid });
      assert.strictEqual(aOpp.tapped, true, 'En turno rival no debe enderezarse');

      /* Blanked no endereza */
      const gBlank = duel();
      const capB = addPerm(gBlank, 0, 'c6_009');
      capB.b2blankTurn = gBlank.s.turn;
      const aB = addPerm(gBlank, 0, 'c6_023');
      gBlank.declareAttackers(0, [aB.uid]);
      drain(gBlank);
      assert.strictEqual(aB.tapped, true, 'Blanked no debe enderezar criaturas');
    }
  },
  {
    id: 'c6_015',
    name: 'Champions from Beyond: X fichas Hero 1/1 incoloras, Light Party, Full Party y respeta blanked',
    fn() {
      const g = duel(['c6_015']);
      addLands(g, 0, 'mtg_plains', 5); // X=3 + SS
      assert(g.play(0, g.P(0).hand[0].uid));
      pick(g, ch => ch.value === 3);
      drain(g);
      const heroes = g.P(0).field.filter(c => c.id === 'c6t_hero11');
      assert.strictEqual(heroes.length, 3, 'Con X=3 debe crear 3 fichas Hero 1/1');
      assert.strictEqual(heroes[0].p || C.c6t_hero11.p, 1);
      assert.strictEqual(C.c6t_hero11.el, '', 'Ficha Hero debe ser incolora');

      /* Light Party (4 atacantes): scry 2 + draw 1 */
      for (const h of heroes) h.sick = false;
      addPerm(g, 0, 'c6_023');
      const hBefore = g.P(0).hand.length;
      const atks4 = g.creatures(0).slice(0, 4);
      assert.strictEqual(g.declareAttackers(0, atks4.map(c => c.uid)), true, 'Deben poder atacar los 4 atacantes');
      drain(g);
      while (g.s.pending) pick(g, 0);
      drain(g);
      assert.strictEqual(g.P(0).hand.length, hBefore + 1, 'Light Party debe robar 1 tras scry 2');

      /* Full Party (8 atacantes): +4/+4 solo a atacantes */
      const g8 = duel();
      addPerm(g8, 0, 'c6_015');
      const group = [];
      for (let i = 0; i < 8; i++) group.push(addPerm(g8, 0, 'c6t_hero11'));
      const bystander = addPerm(g8, 0, 'c6t_hero11');
      g8.declareAttackers(0, group.map(c => c.uid));
      drain(g8);
      while (g8.s.pending) pick(g8, 0);
      drain(g8);
      assert.strictEqual(g8.stats(group[0]).p, 5, 'Full Party debe dar +4/+4 a atacantes');
      assert.strictEqual(g8.stats(bystander).p, 1, 'No atacantes no deben recibir +4/+4');

      /* Blanked no dispara ni Light ni Full Party */
      const gB = duel();
      const chB = addPerm(gB, 0, 'c6_015');
      chB.b2blankTurn = gB.s.turn;
      const groupB = [];
      for (let i = 0; i < 8; i++) groupB.push(addPerm(gB, 0, 'c6t_hero11'));
      gB.declareAttackers(0, groupB.map(c => c.uid));
      drain(gB);
      assert.strictEqual(gB.s.pending, null, 'Blanked no debe abrir scry de Light Party');
      assert.strictEqual(gB.stats(groupB[0]).p, 1, 'Blanked no debe dar +4/+4 de Full Party');
    }
  },
  {
    id: 'c6_016',
    name: 'Crossover Collaboration: exilia 2 hasta fin de tu próximo turno (también en turno rival) y Tesoro solo con Teamwork',
    fn() {
      /* Turno rival (turno 2 -> fin de tu próximo turno es turno 3, no 4) */
      const gOpp = duel(['c6_016']);
      gOpp.s.turn = 2;
      gOpp.s.active = 1;
      gOpp.s.phase = 'combat';
      gOpp.s.step = 'tricks';
      addLands(gOpp, 0, 'mtg_mountain', 3);
      addPerm(gOpp, 0, 'c6_023'); // fuerza 2 -> Teamwork 2 disponible
      assert(gOpp.play(0, gOpp.P(0).hand[0].uid));
      pick(gOpp, ch => ch.value === true); // usar Teamwork
      drain(gOpp);
      assert.strictEqual(gOpp.P(0).exile.length, 2, 'Debe exiliar 2 cartas');
      assert.strictEqual(gOpp.P(0).exile[0].playUntil, 3, 'En turno rival debe ser jugable hasta el fin de tu próximo turno (3)');
      assert.strictEqual(gOpp.P(0).field.filter(c => c.id === 'ct_treasure').length, 1, 'Con Teamwork debe crear 1 Tesoro');

      /* En tu turno (turno 3 -> playUntil 5) y sin Teamwork al relanzar no crea Tesoro */
      const gOwn = duel(['c6_016']);
      addLands(gOwn, 0, 'mtg_mountain', 6);
      const ally = addPerm(gOwn, 0, 'c6_023');
      const card = gOwn.P(0).hand[0];
      assert(gOwn.play(0, card.uid));
      pick(gOwn, ch => ch.value === true);
      drain(gOwn);
      assert.strictEqual(gOwn.P(0).exile[0].playUntil, 5, 'En tu turno debe durar hasta turn+2 (5)');
      const returned = gOwn.P(0).grave.pop();
      gOwn.P(0).hand.push(returned);
      ally.tapped = false;
      assert(gOwn.play(0, returned.uid));
      pick(gOwn, ch => ch.value === false); // declinar Teamwork
      drain(gOwn);
      assert.strictEqual(gOwn.P(0).field.filter(c => c.id === 'ct_treasure').length, 1, 'Relanzar sin Teamwork no debe heredar el Tesoro');
    }
  },
  {
    id: 'c6_018',
    name: 'Destroy Evil: requiere objetivo, permite elegir encantamiento aunque haya criatura 4+, respeta indestructible/hexproof/shroud/Ward',
    fn() {
      ensureAuxCards();
      let g = duel(['c6_018']);
      addLands(g, 0, 'mtg_plains', 2);
      assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Sin objetivos legales no es lanzable');

      /* Hexproof & shroud ignorados; indestructible no destruido; elige encantamiento aunque exista R>=4 */
      const foeHex = addPerm(g, 1, 'l68_aux_big'); foeHex.tkw.push('hexproof');
      const foeShroud = addPerm(g, 1, 'l68_aux_big'); foeShroud.tkw.push('shroud');
      const foeInd = addPerm(g, 1, 'l68_aux_big'); foeInd.tkw.push('indestructible');
      const foeEnch = addPerm(g, 1, 'c6_007');
      assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true);
      assert(g.play(0, g.P(0).hand[0].uid));
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_destroy_evil', 'Debe pedir elegir objetivo');
      const vals = g.s.pending.choices.map(c => c.value);
      assert(!vals.includes(foeHex.uid) && !vals.includes(foeShroud.uid), 'No debe listar hexproof ni shroud');
      assert(vals.includes(foeInd.uid) && vals.includes(foeEnch.uid), 'Debe permitir elegir indestructible o encantamiento');
      g = saveRestore(g);
      pick(g, ch => ch.value === foeEnch.uid);
      drain(g);
      assert(!g.current(foeEnch), 'Debe destruir el encantamiento elegido');
      assert(g.current(foeInd), 'La criatura indestructible debe seguir en juego');

      /* Indestructible sobrevive si se elige */
      const gInd = duel(['c6_018']);
      addLands(gInd, 0, 'mtg_plains', 2);
      const ind = addPerm(gInd, 1, 'c6_009'); ind.tkw.push('indestructible');
      assert(gInd.play(0, gInd.P(0).hand[0].uid));
      drain(gInd);
      pick(gInd, ch => ch.value === ind.uid);
      drain(gInd);
      assert(gInd.current(ind), 'Destroy Evil no debe destruir criatura con indestructible');

      /* Ward 2 contrarresta si no se paga */
      const gW = duel(['c6_018']);
      addLands(gW, 0, 'mtg_plains', 2);
      const wardC = addPerm(gW, 1, 'c5_015'); // Ward 2
      wardC.counters = 2; // 2/2 + 2/+2 -> 4/4
      assert(gW.play(0, gW.P(0).hand[0].uid));
      drain(gW);
      pick(gW, ch => ch.value === wardC.uid);
      drain(gW);
      assert(gW.s.pending && gW.s.pending.action.kind === 'col_ward', 'Debe disparar Rebatir');
      pick(gW, ch => ch.value === false);
      drain(gW);
      assert(gW.current(wardC), 'Si no paga Rebatir no destruye el objetivo');
    }
  },
  {
    id: 'c6_021',
    name: 'Hawkeye, Master Marksman: hasta 3 flechas distintas ({1} c/u), Net/Explosive/Boomerang, Ward y blanked',
    fn() {
      let g = duel(['mtg_plains']);
      addLands(g, 0, 'mtg_mountain', 3);
      const hk = addPerm(g, 0, 'c6_021');
      assert(g.kw(hk, 'reach') && g.kw(hk, 'first'), 'Reach y first strike');
      const foe = addPerm(g, 1, 'c6_023');
      const foeWard = addPerm(g, 1, 'c5_015'); // Ward 2 (0 maná disponible)

      g.declareAttackers(0, [hk.uid]);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_hawkeye_arrow', 'Al atacar y girarse debe disparar Trick Arrows');

      /* 1. Net en foe: no puede bloquear, sin girarla */
      pick(g, ch => ch.value === 'net');
      g = saveRestore(g);
      pick(g, ch => ch.value === foe.uid);
      drain(g);
      const foeR = g.find(foe.uid);
      assert.strictEqual(foeR.noBlockTurn, g.s.turn, 'Net debe impedir bloquear este turno');
      assert.strictEqual(foeR.tapped, false, 'Net no debe girar la criatura');

      /* 2. Explosive: 2 daños al rival (no puede repetir Net) */
      assert(g.s.pending && g.s.pending.action.kind === 'l68_hawkeye_arrow');
      assert(!g.s.pending.choices.some(c => c.value === 'net'), 'No debe permitir repetir el modo Net');
      pick(g, ch => ch.value === 'explosive');
      pick(g, ch => ch.value === 1);
      drain(g);
      assert.strictEqual(g.P(1).life, 38, 'Explosive debe hacer 2 daños al jugador elegido');

      /* 3. Boomerang: descarta 1 via P.discard y roba 1 */
      assert(g.s.pending && g.s.pending.action.kind === 'l68_hawkeye_arrow');
      pick(g, ch => ch.value === 'boomerang');
      const toDisc = g.P(0).hand[0];
      pick(g, ch => ch.value === toDisc.uid);
      drain(g);
      assert(g.P(0).grave.some(x => x.uid === toDisc.uid && x.h34GraveTurn === g.s.turn), 'Boomerang debe usar discard');
      assert.strictEqual(g.P(0).hand.length, 1, 'Boomerang debe robar 1 carta tras descartar');
      assert.strictEqual(g.s.pending, null, 'Máximo 3 flechas usadas');

      /* Blanked no dispara al atacar */
      const gB = duel();
      addLands(gB, 0, 'mtg_mountain', 2);
      const hkB = addPerm(gB, 0, 'c6_021');
      hkB.b2blankTurn = gB.s.turn;
      gB.declareAttackers(0, [hkB.uid]);
      drain(gB);
      assert.strictEqual(gB.s.pending, null, 'Blanked no debe disparar Trick Arrows');

      /* Net respeta Ward */
      const gW = duel();
      addLands(gW, 0, 'mtg_mountain', 1);
      const hkW = addPerm(gW, 0, 'c6_021');
      const fw = addPerm(gW, 1, 'c5_015');
      gW.declareAttackers(0, [hkW.uid]);
      drain(gW);
      pick(gW, ch => ch.value === 'net');
      pick(gW, ch => ch.value === fw.uid);
      drain(gW);
      assert(gW.s.pending && gW.s.pending.action.kind === 'col_ward', 'Net debe disparar Ward');
      pick(gW, ch => ch.value === false);
      drain(gW);
      assert.notStrictEqual(fw.noBlockTurn, gW.s.turn, 'Si no paga Ward, Net no se aplica');
    }
  },
  {
    id: 'c6_022',
    name: 'Hawkeye, Trick Shot: daño igual a Héroes desde el Héroe entrante (lifelink/deathtouch), Shroud, Ward y blanked',
    fn() {
      const g = duel();
      const hk = g.enter(0, mkCard('c6_022', 0), {});
      drain(g);
      assert(g.kw(hk, 'reach') && g.kw(hk, 'first'));
      pick(g, ch => ch.value && ch.value.kind === 'player' && ch.value.pl === 1);
      drain(g);
      assert.strictEqual(g.P(1).life, 39, 'Con 1 Héroe debe hacer 1 daño');

      /* Entra Night Nurse (lifelink) -> 2 Héroes -> gana 2 vidas */
      const shroudFoe = addPerm(g, 1, 'c6_023'); shroudFoe.tkw.push('shroud');
      g.enter(0, mkCard('c6_032', 0), {}); // 2.º Héroe con lifelink
      drain(g);
      assert(!g.s.pending.choices.some(c => c.value && c.value.uid === shroudFoe.uid), 'No debe poder elegir criatura con shroud');
      const l0 = g.P(0).life;
      pick(g, ch => ch.value && ch.value.kind === 'player' && ch.value.pl === 1);
      drain(g);
      assert.strictEqual(g.P(1).life, 37, 'Con 2 Héroes debe hacer 2 daños');
      assert.strictEqual(g.P(0).life, l0 + 2, 'El daño proviene del Héroe entrante (lifelink gana 2 vidas)');

      /* Deathtouch mata a criatura objetivo con 1+ daño y respeta Ward */
      const gD = duel();
      addPerm(gD, 0, 'c6_022');
      const big = addPerm(gD, 1, 'c6_009'); // 3/4
      const dtHero = mkCard('c6_023', 0);
      const ent = gD.enter(0, dtHero, {});
      ent.tkw.push('deathtouch');
      drain(gD);
      pick(gD, ch => ch.value && ch.value.uid === big.uid);
      drain(gD);
      assert(!gD.current(big), 'Deathtouch en el Héroe entrante debe destruir la criatura');

      /* Blanked no dispara */
      const gB = duel();
      const hkB = addPerm(gB, 0, 'c6_022');
      hkB.b2blankTurn = gB.s.turn;
      gB.enter(0, mkCard('c6_023', 0), {});
      drain(gB);
      assert.strictEqual(gB.s.pending, null, 'Blanked no debe disparar Hawkeye, Trick Shot');
    }
  },
  {
    id: 'c6_023',
    name: 'Hero in Training: ETB roba 1 carta; si controlas otro Héroe ganas 2 vidas',
    fn() {
      ensureAuxCards();
      const g = duel();
      const h0 = g.P(0).hand.length, l0 = g.P(0).life;
      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 1, 'Sola debe robar 1 carta');
      assert.strictEqual(g.P(0).life, l0, 'Sin otro Héroe no gana vidas');

      const gNon = duel();
      addPerm(gNon, 0, 'l68_aux_vanilla'); // Humano no Héroe
      const lNon = gNon.P(0).life;
      gNon.enter(0, mkCard('c6_023', 0), {});
      drain(gNon);
      assert.strictEqual(gNon.P(0).life, lNon, 'Con criatura no Héroe no gana vidas');

      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert.strictEqual(g.P(0).life, l0 + 2, 'Con otro Héroe en el campo debe ganar 2 vidas');
    }
  },
  {
    id: 'c6_024',
    name: 'Heroic Teamwork: 1 o 2 criaturas elegidas (sin tocar shroud), Ward en 2.º objetivo y robo solo con Teamwork 3',
    fn() {
      const g = duel(['c6_024']);
      addLands(g, 0, 'mtg_plains', 6);
      const a1 = addPerm(g, 0, 'c6_023'); // 2/2
      const aSh = addPerm(g, 0, 'c6_023'); aSh.tkw.push('shroud');
      const a2 = addPerm(g, 0, 'c6_009'); // 3/4
      const wardFoe = addPerm(g, 1, 'c5_015'); // Ward 2

      assert(g.play(0, g.P(0).hand[0].uid, [a1.uid]));
      pick(g, ch => ch.value === true); // usar Teamwork (gira 1 Hero)
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_heroic_tw_second', 'Debe ofrecer 2.º objetivo');
      assert(!g.s.pending.choices.some(c => c.value === aSh.uid), 'No debe permitir elegir aliado con shroud');
      assert(g.s.pending.choices.some(c => c.value === null), 'Debe permitir elegir solo 1 objetivo');
      const hBefore = g.P(0).hand.length;
      pick(g, ch => ch.value === a2.uid);
      drain(g);
      assert.strictEqual(g.stats(a1).p, 4);
      assert.strictEqual(g.stats(a2).p, 5);
      assert.strictEqual(g.stats(aSh).p, 2, 'La criatura con shroud no debe haberse dopado');
      assert.strictEqual(g.P(0).hand.length, hBefore + 1, 'Con Teamwork debe robar 1 carta');

      /* Relanzar sin Teamwork no debe heredar el robo de Teamwork */
      const ret = g.P(0).grave.find(x => x.id === 'c6_024');
      g.P(0).grave.splice(g.P(0).grave.indexOf(ret), 1);
      g.P(0).hand.push(ret);
      a1.tapped = false; a2.tapped = false;
      const hBefore2 = g.P(0).hand.length;
      assert(g.play(0, ret.uid, [a1.uid]));
      pick(g, ch => ch.value === false); // declinar Teamwork
      drain(g);
      pick(g, ch => ch.value === null); // solo 1 objetivo
      drain(g);
      assert.strictEqual(g.P(0).hand.length, hBefore2 - 1, 'Relanzar sin Teamwork no debe robar carta');

      /* Ward declinado en 2.º objetivo contrarresta el hechizo (CR 702.21a) */
      const g2 = duel(['c6_024']);
      addLands(g2, 0, 'mtg_plains', 3);
      const o1 = addPerm(g2, 0, 'c6_023');
      const fw = addPerm(g2, 1, 'c5_015');
      assert(g2.play(0, g2.P(0).hand[0].uid, [o1.uid]));
      drain(g2);
      assert(g2.s.pending && g2.s.pending.action.kind === 'l68_heroic_tw_second');
      pick(g2, ch => ch.value === fw.uid);
      drain(g2);
      assert(g2.s.pending && g2.s.pending.action.kind === 'col_ward');
      pick(g2, ch => ch.value === false);
      drain(g2);
      assert.strictEqual(g2.stats(o1).p, 2, 'Si no se paga Rebatir del 2.º objetivo, el hechizo se contrarresta');
    }
  },
  {
    id: 'c6_027',
    name: 'K\'un-Lun Warrior: descarta vía P.discard o sacrifica vía P.sacrifice para robar 1, con saveRestore',
    fn() {
      let g = duel(['mtg_plains']);
      const toDisc = g.P(0).hand[0];
      g.enter(0, mkCard('c6_027', 0), {});
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'h34_kunlun');
      g = saveRestore(g);
      pick(g, ch => ch.value === 'discard');
      assert(g.s.pending && g.s.pending.action.kind === 'h34_discard_draw');
      pick(g, ch => ch.value === toDisc.uid);
      drain(g);
      assert(g.P(0).grave.some(x => x.uid === toDisc.uid && x.h34GraveTurn === g.s.turn), 'Debe usar discard marcando graveTurn');
      assert.strictEqual(g.P(0).hand.length, 1, 'Debe robar 1 carta tras descartar');

      /* Sacrificio de artefacto vía P.sacrifice */
      const gS = duel();
      const art = addPerm(gS, 0, 'ct_treasure');
      let sacCalled = 0;
      const origSac = gS.sacrifice.bind(gS);
      gS.sacrifice = list => { sacCalled++; return origSac(list); };
      gS.enter(0, mkCard('c6_027', 0), {});
      drain(gS);
      pick(gS, ch => ch.value === 'sac');
      drain(gS);
      assert.strictEqual(sacCalled, 1, 'Debe sacrificar el artefacto usando Duel.prototype.sacrifice');
      assert(!gS.current(art), 'El artefacto debe haber sido sacrificado');
      assert.strictEqual(gS.P(0).hand.length, 1, 'Debe robar 1 carta al sacrificar artefacto');
    }
  },
  {
    id: 'c6_028',
    name: 'Kid Loki: contador al 2.º robo, hexproof por contadores +1/+1 puestos este turno (incluso al entrar) y blanked',
    fn() {
      const g = duel();
      const loki = addPerm(g, 0, 'c6_028');
      g.draw(0, 1); drain(g);
      assert.strictEqual(loki.counters || 0, 0);
      assert.strictEqual(g.hexproof(loki), false, 'Sin contadores este turno no tiene hexproof');
      g.draw(0, 1); drain(g);
      assert.strictEqual(loki.counters, 1, 'Al 2.º robo debe ganar contador +1/+1');
      assert.strictEqual(g.hexproof(loki), true, 'Al recibir contador +1/+1 este turno gana hexproof');

      /* Criatura que entra con contador +1/+1 (opt.counters) también recibe hexproof */
      const enteredWithCtr = g.enter(0, mkCard('c6_023', 0), { counters: 1 });
      drain(g);
      assert.strictEqual(g.hexproof(enteredWithCtr), true, 'Entrar con contador +1/+1 este turno cuenta (CR 122.6)');

      /* Turno siguiente sin nuevos contadores pierde hexproof */
      g.s.turn = 4;
      assert.strictEqual(g.hexproof(loki), false, 'En turno siguiente sin contador nuevo ya no tiene hexproof');

      /* Blanked deja de otorgar hexproof aunque tenga contador este turno */
      g.addCounters(enteredWithCtr, 1);
      assert.strictEqual(g.hexproof(enteredWithCtr), true);
      loki.b2blankTurn = g.s.turn;
      assert.strictEqual(g.hexproof(enteredWithCtr), false, 'Kid Loki blanked no debe otorgar hexproof');
    }
  },
  {
    id: 'c6_029',
    name: 'Marvel Boy, Noh-Varr: coste híbrido R/W, +1/+1 por otra criatura o Power-up y respeta blanked',
    fn() {
      const g = duel(['c6_029', 'c6_029']);
      addLands(g, 0, 'mtg_mountain', 2);
      assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true, 'Debe poderse pagar solo con Montañas');
      assert(g.play(0, g.P(0).hand[0].uid));
      drain(g);
      const mb = g.P(0).field.find(c => c.id === 'c6_029');
      assert.strictEqual(mb.counters || 0, 0, 'No debe disparar por sí mismo');

      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert.strictEqual(mb.counters, 1, 'Al entrar otra criatura debe ganar +1/+1');

      const qs = addPerm(g, 0, 'c6_038');
      assert.strictEqual(mb.counters, 2, 'Al entrar Quicksilver también cuenta como criatura');
      qs.enteredTurn = g.s.turn;
      addLands(g, 0, 'mtg_mountain', 4);
      assert(g.useAbility(0, qs, 0), 'Power-up debe activar a Marvel Boy');
      assert.strictEqual(mb.counters, 3);

      /* Blanked no gana contadores */
      mb.b2blankTurn = g.s.turn;
      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert.strictEqual(mb.counters, 3, 'Blanked no debe disparar Marvel Boy');
    }
  },
  {
    id: 'c6_030',
    name: 'Methods of the Mighty: elegir 1+ modos con objetivos específicos, respeta indestructible/hexproof/shroud/Ward',
    fn() {
      let g = duel(['c6_030']);
      addLands(g, 0, 'mtg_plains', 4);
      const own = addPerm(g, 0, 'c6_023');
      const art = addPerm(g, 1, 'ct_treasure');
      const tapInd = addPerm(g, 1, 'c6_009'); tapInd.tapped = true; tapInd.tkw.push('indestructible');
      const tapHex = addPerm(g, 1, 'c6_023'); tapHex.tapped = true; tapHex.tkw.push('hexproof');

      assert(g.play(0, g.P(0).hand[0].uid));
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_methods_art');
      g = saveRestore(g);
      pick(g, ch => ch.value === art.uid);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_methods_tap');
      assert(!g.s.pending.choices.some(c => c.value === tapHex.uid), 'No debe listar criatura girada con hexproof');
      pick(g, ch => ch.value === tapInd.uid);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_methods_ctr');
      pick(g, ch => ch.value === true);
      drain(g);
      assert(!g.current(art), 'Debe destruir el artefacto elegido');
      assert(g.current(tapInd), 'Criatura girada con indestructible no se destruye');
      assert.strictEqual(g.find(own.uid).counters, 1, 'Debe poner +1/+1 en cada criatura propia');

      /* Con Ward en objetivo rival contrarresta todo el hechizo si no se paga */
      const gW = duel(['c6_030']);
      addLands(gW, 0, 'mtg_plains', 4);
      const oW = addPerm(gW, 0, 'c6_023');
      const fw = addPerm(gW, 1, 'c5_015'); fw.tapped = true;
      assert(gW.play(0, gW.P(0).hand[0].uid));
      drain(gW);
      pick(gW, ch => ch.value === fw.uid);
      pick(gW, ch => ch.value === true);
      drain(gW);
      assert(gW.s.pending && gW.s.pending.action.kind === 'col_ward');
      pick(gW, ch => ch.value === false);
      drain(gW);
      assert(gW.current(fw) && !(oW.counters > 0), 'Al no pagar Ward contrarresta todo Methods of the Mighty');
    }
  },
  {
    id: 'c6_031',
    name: 'Murdock\'s Crusade: requiere objetivos, elige ambos con Teamwork 4, usa exilePermanent y respeta hexproof/Ward',
    fn() {
      ensureAuxCards();
      const g = duel(['c6_031']);
      addLands(g, 0, 'mtg_plains', 4);
      assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Sin objetivos legales no es lanzable');

      const hexC = addPerm(g, 1, 'l68_aux_big'); hexC.tkw.push('hexproof');
      assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Hexproof no es objetivo legal');

      const bigC = addPerm(g, 1, 'l68_aux_big'); // 4/4
      const bigE = addPerm(g, 1, 'l68_aux_big_ench'); // encantamiento MV 4
      const helper = addPerm(g, 0, 'c6_009'); helper.counters = 1; // fuerza 4 para Teamwork 4
      assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true);
      assert(g.play(0, g.P(0).hand[0].uid));
      pick(g, ch => ch.value === true); // usar Teamwork 4
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_murdock_both_c');
      pick(g, ch => ch.value === bigC.uid);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_murdock_both_e');
      pick(g, ch => ch.value === bigE.uid);
      drain(g);
      assert(!g.current(bigC) && g.P(1).exile.some(x => x.id === 'l68_aux_big'), 'Debe exiliar criatura R>=4');
      assert(!g.current(bigE) && g.P(1).exile.some(x => x.id === 'l68_aux_big_ench'), 'Debe exiliar encantamiento VM>=4');
    }
  },
  {
    id: 'c6_032',
    name: 'Night Nurse, Healer of Heroes: flash, lifelink, devuelve permanente puesto en cementerio este turno desde cualquier zona',
    fn() {
      const g = duel(['c6_023', 'c6_030'], [], ['c6_035']);
      const permDisc = g.P(0).hand[0];
      const instantDisc = g.P(0).hand[1];
      assert(g.discard(0, permDisc.uid, true), 'Descartar permanente');
      assert(g.discard(0, instantDisc.uid, true), 'Descartar instantáneo');
      g.millCards(0, 1); // millea c6_035 este turno
      const oldCard = mkCard('c6_008', 0); oldCard.h34GraveTurn = 1; oldCard.graveTurn = 1;
      g.P(0).grave.push(oldCard);

      const nn = g.enter(0, mkCard('c6_032', 0), {});
      drain(g);
      assert(g.kw(nn, 'flash') && g.kw(nn, 'lifelink'));
      assert(g.s.pending && g.s.pending.action.kind === 'l68_night_nurse', 'Con 2 permanentes elegibles debe abrir selector');
      const vals = g.s.pending.choices.map(c => c.value);
      assert(!vals.includes(instantDisc.uid), 'No debe listar instantáneos');
      assert(!vals.includes(oldCard.uid), 'No debe listar cartas de turnos anteriores');
      assert(vals.includes(permDisc.uid), 'Debe listar el permanente descartado este turno');
      const milled = g.P(0).grave.find(x => x.id === 'c6_035');
      assert(vals.includes(milled.uid), 'Debe listar el permanente milleado este turno');
      pick(g, ch => ch.value === permDisc.uid);
      drain(g);
      assert(g.P(0).hand.some(x => x.uid === permDisc.uid), 'Debe devolver el permanente elegido a la mano');
    }
  },
  {
    id: 'c6_033',
    name: 'Nighthawk, Dark Defender: flying, elige criatura objetivo +1/+1, respeta shroud/Ward y blanked',
    fn() {
      const g = duel();
      const nh = g.enter(0, mkCard('c6_033', 0), {});
      drain(g);
      assert(g.kw(nh, 'flying'));
      assert(g.s.pending && g.s.pending.action.kind === 'l68_nighthawk_buff');
      pick(g, ch => ch.value === nh.uid);
      drain(g);
      assert.strictEqual(g.stats(nh).p, 3, 'Debe dar +1/+1 al objetivo elegido');

      const sh = addPerm(g, 0, 'c6_023'); sh.tkw.push('shroud');
      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert(!g.s.pending.choices.some(c => c.value === sh.uid), 'No debe poder elegir criatura con shroud');
      pick(g, ch => ch.value === nh.uid);
      drain(g);

      /* Blanked no dispara al entrar otro Héroe */
      nh.b2blankTurn = g.s.turn;
      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert.strictEqual(g.s.pending, null, 'Blanked no debe disparar Nighthawk');
    }
  },
  {
    id: 'c6_034',
    name: 'Origin of the Avengers: capítulos I (scry 2), II (modal Héroe VM<=3 o robar), III (+1/+1 y sacrificio) y blanked',
    fn() {
      const g = duel(['c6_023', 'c6_022', 'c6_007']);
      const saga = g.enter(0, mkCard('c6_034', 0), {});
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'b2_scry', 'Capítulo I debe hacer Scry 2');
      while (g.s.pending) pick(g, 0);
      drain(g);

      /* Capítulo II */
      g.s.turn = 4; g.s.active = 0; g.s.phase = 'begin';
      g.finishStartTurn(0);
      drain(g);
      /* Si hubo scry pendiente ya cerró o aquí en main1 */
      assert(g.s.pending && g.s.pending.action.kind === 'l68_origin_ch2', 'Capítulo II debe abrir elección opcional');
      const ch2Vals = g.s.pending.choices.map(c => c.id);
      assert(ch2Vals.includes('c6_023'), 'Debe ofrecer Héroe criatura VM 3 o menos');
      assert(!ch2Vals.includes('c6_022'), 'No debe ofrecer Héroe de VM 4');
      assert(!ch2Vals.includes('c6_007'), 'No debe ofrecer encantamiento no criatura');
      const hero = g.P(0).hand.find(c => c.id === 'c6_023');
      pick(g, ch => ch.value === hero.uid);
      drain(g);
      const heroOnField = g.find(hero.uid);
      assert(heroOnField, 'Debe poner el Héroe elegido en el campo');

      /* Blanked no avanza capítulo III */
      g.s.turn = 5; g.s.active = 0; g.s.phase = 'main1';
      saga.b2blankTurn = 5;
      g.finishStartTurn(0);
      drain(g);
      assert.strictEqual(saga.avCounters.lore, 2, 'Blanked no debe avanzar de capítulo');

      /* Sin blanked en turno 6 avanza capítulo III (+1/+1 y sacrifica la Saga) */
      g.s.turn = 6; g.s.active = 0; g.s.phase = 'main1';
      saga.b2blankTurn = 0;
      g.finishStartTurn(0);
      drain(g);
      assert.strictEqual(g.stats(heroOnField).p, 3, 'Capítulo III debe poner +1/+1 en tus criaturas');
      assert(!g.current(saga), 'Capítulo III debe sacrificar la Saga');
    }
  },
  {
    id: 'c6_035',
    name: 'Patriot, Shield Wielder: {2}, {T} a otra criatura (rechaza self y shroud), +2/+0 + hexproof y blanked',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_plains', 2);
      const pat = addPerm(g, 0, 'c6_035');
      const ally = addPerm(g, 0, 'c6_023');
      const sh = addPerm(g, 0, 'c6_023'); sh.tkw.push('shroud');
      assert.strictEqual(g.useAbility(0, pat, 0, pat.uid), false, 'notSelf debe rechazar hacerse objetivo a sí mismo');
      assert.strictEqual(g.useAbility(0, pat, 0, sh.uid), false, 'Debe rechazar aliado con shroud');
      assert.strictEqual(g.useAbility(0, pat, 0, ally.uid), true, 'Debe aceptar otra criatura tuya');
      assert.strictEqual(g.stats(ally).p, 4);
      assert.strictEqual(g.kw(ally, 'hexproof'), true);
      pat.b2blankTurn = g.s.turn;
      assert.strictEqual(g.abilities(pat).length, 0, 'Blanked debe perder su habilidad activada');
    }
  },
  {
    id: 'c6_036',
    name: 'Peggy Carter, Secret Agent: atacar sola da indestructible, no con 2+ atacantes, y respeta blanked',
    fn() {
      const g = duel();
      const peg = addPerm(g, 0, 'c6_036');
      const ally = addPerm(g, 0, 'c6_023');
      g.declareAttackers(0, [ally.uid]);
      drain(g);
      assert.strictEqual(g.kw(ally, 'indestructible'), true, 'Al atacar sola debe ganar indestructible');
      g.hurt(ally, 5, false, 1);
      g.sba();
      assert(g.current(ally), 'Indestructible debe sobrevivir al daño letal');

      /* 2 atacantes */
      const g2 = duel();
      const p2 = addPerm(g2, 0, 'c6_036');
      const a1 = addPerm(g2, 0, 'c6_023');
      const a2 = addPerm(g2, 0, 'c6_023');
      g2.declareAttackers(0, [a1.uid, a2.uid]);
      drain(g2);
      assert.strictEqual(g2.kw(a1, 'indestructible'), false, 'Con 2 atacantes no debe dar indestructible');

      /* Blanked */
      const gB = duel();
      const pB = addPerm(gB, 0, 'c6_036');
      pB.b2blankTurn = gB.s.turn;
      const aB = addPerm(gB, 0, 'c6_023');
      gB.declareAttackers(0, [aB.uid]);
      drain(gB);
      assert.strictEqual(gB.kw(aB, 'indestructible'), false, 'Blanked no debe dar indestructible');
    }
  },
  {
    id: 'c6_037',
    name: 'Quantum Reduction: flash solo si se lanza con Teamwork, Aura -5/-0 y blanked',
    fn() {
      const g = duel(['c6_037']);
      addLands(g, 0, 'mtg_island', 2);
      addPerm(g, 0, 'c6_023'); // fuerza 2 -> Teamwork 2
      const foe = addPerm(g, 1, 'c6_009'); // 3/4 vigilance
      g.s.active = 1; g.s.phase = 'combat'; g.s.step = 'tricks';
      const qr = g.P(0).hand[0];
      assert.strictEqual(g.playable(0, qr.uid), true, 'En turno rival con Teamwork 2 disponible debe poder lanzarse');
      assert(g.play(0, qr.uid, [foe.uid]));
      assert(g.s.pending && g.s.pending.action.kind === 'h34_teamwork');
      const skipChoice = g.s.pending.choices.find(c => c.value === false);
      assert(skipChoice && skipChoice.disabled, 'En velocidad de instantáneo no debe permitir lanzar sin Teamwork');
      assert.strictEqual(g.chooseExtra(g.s.pending.choices.indexOf(skipChoice)), false);
      pick(g, ch => ch.value === true);
      drain(g);
      assert.strictEqual(g.stats(foe).p, -2, 'Debe aplicar -5/-0');
      assert.strictEqual(g.blanked(foe), true, 'Debe quitar todas las habilidades');
      assert.strictEqual(g.kw(foe, 'vigilance'), false);
    }
  },
  {
    id: 'c6_038',
    name: 'Quicksilver, Brash Blur: apertura en mano inicial en keep(), coste reducido al entrar, +1/+1 + double strike persistente y blanked',
    fn() {
      let g = new Duel({
        seed: 138,
        first: 0,
        players: [
          { name: 'A', deck: Array(30).fill('mtg_mountain'), hand: 6 },
          { name: 'B', deck: Array(30).fill('mtg_mountain'), hand: 0 }
        ]
      });
      g.P(0).hand.push(mkCard('c6_038', 0));
      assert.strictEqual(g.keep(), true);
      assert(g.s.pending && g.s.pending.action.kind === 'l68_opening_hand', 'keep() debe preguntar si iniciar con Quicksilver en el campo');
      g = saveRestore(g);
      pick(g, ch => ch.value === true);
      drain(g);
      assert.strictEqual(g.s.phase, 'main1', 'Debe completar inicio del turno 1 tras keep');
      const qsField = g.P(0).field.find(c => c.id === 'c6_038');
      assert(qsField, 'Quicksilver debe comenzar en el campo de batalla');

      /* Turno de entrada: {4}{R} reducido por {R} -> {4}; añade +1/+1 y double strike persistente */
      const g2 = duel();
      addLands(g2, 0, 'mtg_mountain', 5);
      const qs = g2.enter(0, mkCard('c6_038', 0), {});
      drain(g2);
      assert(g2.kw(qs, 'haste'));
      const costSame = g2.abilityCost(qs, g2.abilities(qs)[0]);
      assert.strictEqual(costSame.g, 4);
      assert.strictEqual(costSame.c.length, 0);
      assert.strictEqual(g2.useAbility(0, qs, 0), true);
      assert.strictEqual(qs.counters, 1);
      assert.strictEqual(g2.kw(qs, 'double'), true);
      assert.strictEqual(g2.abilityOK(qs, g2.abilities(qs)[0], 0), false, 'Power-up solo una vez por objeto');
      g2.cleanup(0);
      assert.strictEqual(g2.kw(qs, 'double'), true, 'El contador double strike debe persistir tras cleanup');

      qs.b2blankTurn = g2.s.turn;
      assert.strictEqual(g2.abilities(qs).length, 0, 'Blanked pierde el Power-up');
    }
  },
  {
    id: 'c6_039',
    name: 'Repulsor Blast: 5 daño a criatura, +2 al controlador solo con Teamwork 2, respeta Ward y no hereda al relanzar',
    fn() {
      const g = duel(['c6_039']);
      addLands(g, 0, 'mtg_mountain', 8);
      const ally = addPerm(g, 0, 'c6_023');
      const foe = addPerm(g, 1, 'c6_009'); // 3/4
      assert(g.play(0, g.P(0).hand[0].uid, [foe.uid]));
      pick(g, ch => ch.value === true); // Teamwork 2
      drain(g);
      assert(!g.current(foe), 'Debe hacer 5 daño y destruir la 3/4');
      assert.strictEqual(g.P(1).life, 38, 'Con Teamwork debe hacer 2 daños al controlador');

      /* Relanzar sin Teamwork no debe heredar el bono */
      const foe2 = addPerm(g, 1, 'c6_009');
      const ret = g.P(0).grave.pop();
      g.P(0).hand.push(ret);
      ally.tapped = false;
      assert(g.play(0, ret.uid, [foe2.uid]));
      pick(g, ch => ch.value === false); // sin Teamwork
      drain(g);
      assert(!g.current(foe2));
      assert.strictEqual(g.P(1).life, 38, 'Sin Teamwork no debe heredar los 2 daños al controlador');

      /* Respeta Ward */
      const gW = duel(['c6_039']);
      addLands(gW, 0, 'mtg_mountain', 4);
      const fw = addPerm(gW, 1, 'c5_015');
      assert(gW.play(0, gW.P(0).hand[0].uid, [fw.uid]));
      drain(gW);
      assert(gW.s.pending && gW.s.pending.action.kind === 'col_ward');
      pick(gW, ch => ch.value === false);
      drain(gW);
      assert.strictEqual(fw.damage, 0, 'Ward declinado debe contrarrestar Repulsor Blast');
    }
  },
  {
    id: 'c6_041',
    name: 'Stature, Size Shifter: imbloqueable con fuerza <=1 (no si blanked), Power-up {X}{U}{U} elegible y sin tope en 6',
    fn() {
      let g = duel();
      addLands(g, 0, 'mtg_island', 9);
      const st = g.enter(0, mkCard('c6_041', 0), {});
      drain(g);
      const blk = addPerm(g, 1, 'c6_023');
      assert.strictEqual(g.canBlock(blk, st), false, 'Con fuerza 1 Stature es imbloqueable');
      st.b2blankTurn = g.s.turn;
      assert.strictEqual(g.canBlock(blk, st), true, 'Blanked sí puede ser bloqueada');
      assert.strictEqual(g.abilities(st).length, 0, 'Blanked pierde Power-up');

      /* Sin blanked: en turno de entrada cuesta {X}{U}, 9 Islas -> max X = 8! */
      st.b2blankTurn = 0;
      assert(g.useAbility(0, st, 0), 'Debe abrir selector de X para Power-up');
      assert(g.s.pending && g.s.pending.action.kind === 'l68_powerup_x');
      assert(g.s.pending.choices.some(c => c.value === 8), 'No debe tener tope artificial en X=6');
      g = saveRestore(g);
      pick(g, ch => ch.value === 8);
      drain(g);
      const stR = g.find(st.uid);
      const blkR = g.find(blk.uid);
      assert.strictEqual(stR.counters, 8, 'Debe poner los 8 contadores elegidos');
      assert.strictEqual(g.canBlock(blkR, stR), true, 'Con fuerza 9 ya puede ser bloqueada');
    }
  },
  {
    id: 'c6_044',
    name: 'Team Tactics: solo double strike sin Teamwork, double+trample con Teamwork 1, y no hereda al relanzar',
    fn() {
      const g = duel(['c6_044']);
      addLands(g, 0, 'mtg_mountain', 4);
      const ally = addPerm(g, 0, 'c6_023');
      const ally2 = addPerm(g, 0, 'c6_023');
      assert(g.play(0, g.P(0).hand[0].uid, [ally.uid]));
      pick(g, ch => ch.value === true); // usar Teamwork 1
      drain(g);
      assert(g.kw(ally, 'double') && g.kw(ally, 'trample'), 'Con Teamwork 1 debe dar double strike y trample');

      const ret = g.P(0).grave.pop();
      g.P(0).hand.push(ret);
      ally.tapped = false;
      assert(g.play(0, ret.uid, [ally2.uid]));
      pick(g, ch => ch.value === false); // sin Teamwork
      drain(g);
      assert.strictEqual(g.kw(ally2, 'double'), true);
      assert.strictEqual(g.kw(ally2, 'trample'), false, 'Sin Teamwork no debe heredar trample');

      g.cleanup(0);
      assert.strictEqual(g.kw(ally, 'double'), false, 'Cleanup limpia las palabras clave temporales');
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
    console.log('PASS 068 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 068 completado:', passed, 'pruebas');
}

module.exports = TESTS;
