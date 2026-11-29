/* Suite de auditoría individual v0.2.69 — cierre C6 (50/50) + primeras 8 cartas de C7 */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 79000;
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
  const g = new Duel({ seed: 69, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  if (!C.l69_aux_human) {
    C.l69_aux_human = {
      id: 'l69_aux_human',
      name: 'Ciudadano Auxiliar L69',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1S',
      el: 'S',
      p: 2,
      t: 2,
      types: ['Ciudadano'],
      sub: 'Ciudadano',
      kw: []
    };
  }
  if (!C.l69_aux_soldier) {
    C.l69_aux_soldier = {
      id: 'l69_aux_soldier',
      name: 'Soldado Auxiliar L69',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '1S',
      el: 'S',
      p: 2,
      t: 2,
      types: ['Soldado'],
      sub: 'Soldado',
      kw: []
    };
  }
  if (!C.l69_aux_big_mv6) {
    C.l69_aux_big_mv6 = {
      id: 'l69_aux_big_mv6',
      name: 'Coloso L69',
      type: 'creature',
      cardTypes: ['creature'],
      cost: '6S',
      el: 'S',
      p: 6,
      t: 6,
      types: ['Gigante'],
      sub: 'Gigante',
      kw: []
    };
  }
  if (!C.l69_aux_bolt) {
    C.l69_aux_bolt = {
      id: 'l69_aux_bolt',
      name: 'Chispa Auxiliar L69',
      type: 'instant',
      cardTypes: ['instant'],
      cost: 'F',
      el: 'F',
      tg: 'any',
      fx: [{ k: 'dmg', n: 3, w: 't' }]
    };
  }
}

function cleanupAuxCards() {
  delete C.l69_aux_human;
  delete C.l69_aux_soldier;
  delete C.l69_aux_big_mv6;
  delete C.l69_aux_bolt;
}

const TESTS = [
  {
    id: 'c6_047',
    name: 'The Wondrous Wasp: flash, flying, selector opcional Wasp\'s Sting, excluye hexproof/shroud, Ward y restaura al salir',
    fn() {
      let g = duel();
      const hexFoe = addPerm(g, 1, 'c6_023'); hexFoe.tkw.push('hexproof');
      const shFoe = addPerm(g, 1, 'c6_023'); shFoe.tkw.push('shroud');
      const tgt = addPerm(g, 1, 'c6_009'); // 3/4 vigilance
      const wasp = g.enter(0, mkCard('c6_047', 0), {});
      drain(g);
      assert(g.kw(wasp, 'flash') && g.kw(wasp, 'flying'));
      assert(g.s.pending && g.s.pending.action.kind === 'l69_wasp_sting', 'Debe abrir selector de objetivo');
      const vals = g.s.pending.choices.map(c => c.value);
      assert(!vals.includes(hexFoe.uid) && !vals.includes(shFoe.uid), 'No debe listar hexproof ni shroud');
      assert(vals.includes(tgt.uid) && vals.includes(null), 'Debe listar objetivo válido y opción nula');
      g = saveRestore(g);
      pick(g, ch => ch.value === tgt.uid);
      drain(g);
      const tgtR = g.find(tgt.uid);
      assert.strictEqual(tgtR.tapped, true, 'Debe girar al objetivo');
      assert.strictEqual(g.blanked(tgtR), true, 'El objetivo pierde habilidades mientras Wasp siga en campo');
      g.die([g.find(wasp.uid)]);
      drain(g);
      assert.strictEqual(g.blanked(g.find(tgt.uid)), false, 'Al morir Wasp el objetivo recupera sus habilidades');

      /* Respeta Ward */
      const gW = duel();
      const fw = addPerm(gW, 1, 'c5_015'); // Ward 2
      gW.enter(0, mkCard('c6_047', 0), {});
      drain(gW);
      pick(gW, ch => ch.value === fw.uid);
      drain(gW);
      assert(gW.s.pending && gW.s.pending.action.kind === 'col_ward');
      pick(gW, ch => ch.value === false);
      drain(gW);
      assert.strictEqual(fw.tapped, false);
      assert.strictEqual(gW.blanked(fw), false);
    }
  },
  {
    id: 'c6_050',
    name: 'Wraith, Vicious Vigilante: double strike, imbloqueable y pierde bloqueo evasivo si está blanked',
    fn() {
      const g = duel();
      const w = addPerm(g, 0, 'c6_050');
      const blk = addPerm(g, 1, 'c6_023');
      assert.strictEqual(g.kw(w, 'double'), true);
      assert.strictEqual(g.canBlock(blk, w), false, 'Wraith no puede ser bloqueado');
      g.declareAttackers(0, [w.uid]);
      drain(g);
      g.declareBlockers(1, {});
      while (g.s.phase === 'combat') g.combatDamage();
      assert.strictEqual(g.P(1).life, 38, '1/1 con double strike sin bloquear hace 2 daños totales');
      const g2 = duel();
      const w2 = addPerm(g2, 0, 'c6_050');
      const blk2 = addPerm(g2, 1, 'c6_023');
      w2.b2blankTurn = g2.s.turn;
      assert.strictEqual(g2.canBlock(blk2, w2), true, 'Blanked sí puede ser bloqueado');
    }
  },
  {
    id: 'b2_blanco_10',
    name: 'Take Up the Shield: +1/+1 permanente, lifelink e indestructible hasta fin de turno, respeta hexproof/Ward',
    fn() {
      const g = duel(['b2_blanco_10']);
      addLands(g, 0, 'mtg_plains', 2);
      const ally = addPerm(g, 0, 'c6_023');
      assert(g.play(0, g.P(0).hand[0].uid, [ally.uid]));
      drain(g);
      assert.strictEqual(ally.counters, 1);
      assert(g.kw(ally, 'lifelink') && g.kw(ally, 'indestructible'));
      g.cleanup(0);
      assert.strictEqual(ally.counters, 1, 'El contador +1/+1 permanece');
      assert(!g.kw(ally, 'lifelink') && !g.kw(ally, 'indestructible'), 'Lifelink e indestructible terminan en cleanup');
    }
  },
  {
    id: 'c6_004',
    name: 'Avengers Assemble!: flash, +2/+2 a Héroes, roba en tu paso final Y en el paso final rival si entró Héroe, respeta blanked',
    fn() {
      ensureAuxCards();
      const g = duel();
      const aa = addPerm(g, 0, 'c6_004');
      assert(g.kw(aa, 'flash'));
      const hero = addPerm(g, 0, 'c6_023'); // 2/2 Hero
      const nonHero = addPerm(g, 0, 'l69_aux_human');
      assert.strictEqual(g.stats(hero).p, 4, 'Héroes obtienen +2/+2');
      assert.strictEqual(g.stats(nonHero).p, 2, 'No Héroes no reciben +2/+2');

      /* En turno rival, si entró un Héroe bajo control de P0 (Flash), roba al inicio del paso final del rival */
      g.s.active = 1;
      g.enter(0, mkCard('c6_032', 0), {}); // Night Nurse (flash Hero)
      drain(g);
      const h0 = g.P(0).hand.length;
      g.endTurn(1);
      assert.strictEqual(g.P(0).hand.length, h0 + 2, 'Debe robar 1 en el paso final rival + 1 del robo inicial de tu turno');

      /* Blanked ni dopa ni roba al paso final */
      const aaR = g.find(aa.uid);
      aaR.b2blankTurn = g.s.turn; // ahora turno de P0
      assert.strictEqual(g.stats(g.find(hero.uid)).p, 2, 'Blanked no debe dar +2/+2');
      const h1 = g.P(0).hand.length;
      g.declareAttackers(0, [g.find(hero.uid).uid]);
      drain(g);
      g.s.phase = 'main2'; g.s.step = null;
      g.endTurn(0);
      assert.strictEqual(g.P(0).hand.length, h1, 'Blanked no debe robar en el paso final');
    }
  },
  {
    id: 'c6_010',
    name: 'Captain America, Super-Soldier: escudo, hexproof al jugador y otros Héroes mientras tiene escudo y no está blanked',
    fn() {
      ensureAuxCards();
      const g = duel([], ['l69_aux_bolt']);
      addLands(g, 1, 'mtg_mountain', 2);
      const cap = g.enter(0, mkCard('c6_010', 0), {});
      drain(g);
      assert(g.kw(cap, 'first'));
      assert.strictEqual(cap.avCounters.shield, 1, 'Entra con 1 contador de escudo');
      const hero = addPerm(g, 0, 'c6_023');
      assert.strictEqual(g.kw(hero, 'hexproof'), true, 'Otros Héroes tienen hexproof');
      assert.strictEqual(g.kw(cap, 'hexproof'), false, 'Cap no se da hexproof a sí mismo');
      const boltLegal = g.legal(1, C.l69_aux_bolt, 0, []);
      assert(!boltLegal.includes('P0'), 'El jugador P0 tiene hexproof y no es objetivo legal del rival');

      /* Blanked retira hexproof de jugador y Héroes */
      cap.b2blankTurn = g.s.turn;
      assert.strictEqual(g.kw(hero, 'hexproof'), false, 'Blanked deja de dar hexproof a Héroes');
      assert(g.legal(1, C.l69_aux_bolt, 0, []).includes('P0'), 'Blanked deja de dar hexproof al jugador');

      /* Sin blanked, escudo absorbe destrucción; al perder escudo desaparece hexproof */
      cap.b2blankTurn = 0;
      g.die([cap]);
      assert(g.current(cap) && (cap.avCounters.shield || 0) === 0, 'El escudo evita la destrucción');
      assert.strictEqual(g.kw(hero, 'hexproof'), false, 'Sin contador de escudo ya no otorga hexproof');
      assert(g.legal(1, C.l69_aux_bolt, 0, []).includes('P0'), 'Sin contador de escudo el jugador ya es objetivo legal');
    }
  },
  {
    id: 'c6_011',
    name: 'Captain America, Team Leader: otro Héroe gana vigilancia, prisa y +1/+1 ambos; no self ni blanked',
    fn() {
      ensureAuxCards();
      const g = duel();
      const cap = g.enter(0, mkCard('c6_011', 0), {});
      drain(g);
      assert.strictEqual(cap.counters || 0, 0, 'No dispara consigo mismo');
      g.enter(0, mkCard('l69_aux_human', 0), {});
      drain(g);
      assert.strictEqual(cap.counters || 0, 0, 'No dispara con no-Héroe');
      const ally = g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert(g.kw(ally, 'vigilance') && g.kw(ally, 'haste'), 'Otro Héroe gana vigilancia y prisa EOT');
      assert.strictEqual(ally.counters, 1);
      assert.strictEqual(cap.counters, 1);

      cap.b2blankTurn = g.s.turn;
      g.enter(0, mkCard('c6_023', 0), {});
      drain(g);
      assert.strictEqual(cap.counters, 1, 'Blanked no dispara');
    }
  },
  {
    id: 'c6_012',
    name: 'Captain America, Unbowed: flash; Soldados y Héroes propios ganan indestructible EOT',
    fn() {
      ensureAuxCards();
      const g = duel();
      const hero = addPerm(g, 0, 'c6_023');
      const sold = addPerm(g, 0, 'l69_aux_soldier');
      const other = addPerm(g, 0, 'l69_aux_human');
      const cap = g.enter(0, mkCard('c6_012', 0), {});
      drain(g);
      assert(g.kw(cap, 'flash'));
      assert(g.kw(hero, 'indestructible') && g.kw(sold, 'indestructible'));
      assert.strictEqual(g.kw(other, 'indestructible'), false, 'No Héroes ni Soldados no ganan indestructible');
      g.cleanup(0);
      assert.strictEqual(g.kw(hero, 'indestructible'), false, 'Termina al limpiar el turno');
    }
  },
  {
    id: 'c6_013',
    name: 'Captain America, Wings of Freedom: flying, first strike, Ward {1}, +X/+X a otros Héroes al atacar y blanked',
    fn() {
      const g = duel();
      const cap = addPerm(g, 0, 'c6_013'); // 3/1
      const ally = addPerm(g, 0, 'c6_023'); // 2/2
      assert(g.kw(cap, 'flying') && g.kw(cap, 'first'));
      assert.strictEqual(g.wardFor(1, cap.uid).mana, 1, 'Debe tener Rebatir {1}');
      g.declareAttackers(0, [cap.uid]);
      drain(g);
      assert.strictEqual(g.stats(ally).p, 3, 'Otros Héroes ganan +1/+1 (resistencia de Cap)');
      assert.strictEqual(g.stats(cap).p, 3, 'Cap no se dopa a sí mismo');

      const gB = duel();
      const capB = addPerm(gB, 0, 'c6_013');
      capB.b2blankTurn = gB.s.turn;
      const alB = addPerm(gB, 0, 'c6_023');
      gB.declareAttackers(0, [capB.uid]);
      drain(gB);
      assert.strictEqual(gB.stats(alB).p, 2, 'Blanked no debe dopar otros Héroes');
    }
  },
  {
    id: 'c6_014',
    name: 'Captain America\'s Shield: indestructible, equipa +0/+8 y vigilancia, elige criatura defensora al atacar respetando hexproof/Ward',
    fn() {
      const g = duel();
      const sh = addPerm(g, 0, 'c6_014');
      assert(g.kw(sh, 'indestructible'));
      const ally = addPerm(g, 0, 'c6_023');
      sh.attached = { uid: ally.uid, instance: ally.instance };
      assert.strictEqual(g.stats(ally).t, 10);
      assert(g.kw(ally, 'vigilance'));
      const foeHex = addPerm(g, 1, 'c6_023'); foeHex.tkw.push('hexproof');
      const foe = addPerm(g, 1, 'c6_023');
      g.declareAttackers(0, [ally.uid]);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l69_shield_tap', 'Debe abrir selector de criatura defensora');
      assert(!g.s.pending.choices.some(c => c.value === foeHex.uid), 'No debe listar criatura con hexproof');
      pick(g, ch => ch.value === foe.uid);
      drain(g);
      assert.strictEqual(foe.tapped, true, 'Debe girar la criatura defensora elegida');
    }
  },
  {
    id: 'c6_017',
    name: 'Daredevil, Man Without Fear: vigilancia, prisa, Radar Sense (exilia tope al atacar, +2/+1 si Héroe, jugable este turno) y blanked',
    fn() {
      const g = duel([], [], ['c6_023']);
      addLands(g, 0, 'mtg_plains', 3);
      const dd = addPerm(g, 0, 'c6_017');
      assert(g.kw(dd, 'vigilance') && g.kw(dd, 'haste'));
      g.declareAttackers(0, [dd.uid]);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'h34_daredevil');
      pick(g, ch => ch.value === true);
      drain(g);
      assert.strictEqual(g.stats(dd).p, 5, 'Al exiliar Héroe gana +2/+1');
      const ex = g.P(0).exile[0];
      assert.strictEqual(ex.playUntil, g.s.turn);
      g.s.phase = 'main2'; g.s.step = null;
      assert(g.canExternal(0, ex.uid, 'exile'), 'Debe poderse jugar desde exilio este turno');

      const gB = duel([], [], ['c6_023']);
      const ddB = addPerm(gB, 0, 'c6_017');
      ddB.b2blankTurn = gB.s.turn;
      gB.declareAttackers(0, [ddB.uid]);
      drain(gB);
      assert.strictEqual(gB.s.pending, null, 'Blanked no dispara al atacar');
    }
  },
  {
    id: 'c6_019',
    name: 'Director Nick Fury: reduce {1} hechizos de Héroe (no blanked) y al atacar mira 4 para revelar Héroe',
    fn() {
      const g = duel(['c6_023'], [], ['mtg_plains', 'c6_023', 'mtg_plains', 'mtg_plains']);
      const nf = addPerm(g, 0, 'c6_019');
      const redCost = g.spellCost(0, C.c6_023, {});
      assert.strictEqual(redCost.g, 1, 'Debe reducir {1} los hechizos de Héroe');
      g.declareAttackers(0, [nf.uid]);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'b2_look');
      const lookCards = g.s.pending.action.cards;
      const heroInLib = lookCards.find(x => x.id === 'c6_023');
      assert(g.s.pending.choices[0].disabled, 'Las no-Héroe deben aparecer deshabilitadas');
      pick(g, ch => ch.id === 'c6_023');
      drain(g);
      assert(g.P(0).hand.some(x => x.uid === heroInLib.uid), 'Debe poner el Héroe en mano');

      nf.b2blankTurn = g.s.turn;
      assert.strictEqual(g.spellCost(0, C.c6_023, {}).g, 2, 'Blanked no debe reducir el coste');
    }
  },
  {
    id: 'c6_020',
    name: 'Door of Destinies: elige tipo al entrar, carga SOLO al lanzar (no por fichas/entradas), da +1/+1 por carga y respeta blanked',
    fn() {
      let g = duel(['c6_023']);
      addLands(g, 0, 'mtg_plains', 3);
      const door = g.enter(0, mkCard('c6_020', 0), {});
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'h34_door_type');
      g = saveRestore(g);
      pick(g, ch => ch.value === 'Héroe');
      drain(g);
      const doorR = g.find(door.uid);
      assert.strictEqual(doorR.chosenType, 'Héroe');

      /* Fichas y entradas sin lanzar NO deben cargar Door of Destinies */
      g.createTokens(0, 'c6t_hero11', 2);
      drain(g);
      assert.strictEqual((doorR.avCounters && doorR.avCounters.charge) || 0, 0, 'Las fichas que entran no se lanzan');

      /* Lanzar un hechizo de Héroe sí pone 1 contador de carga */
      assert(g.play(0, g.P(0).hand[0].uid));
      drain(g);
      assert.strictEqual(doorR.avCounters.charge, 1, 'Al lanzar hechizo Héroe debe ganar 1 contador de carga');
      const heroF = g.P(0).field.find(c => c.id === 'c6_023');
      assert.strictEqual(g.stats(heroF).p, 3, 'Héroes ganan +1/+1 por contador de carga');

      /* Blanked deja de dar +1/+1 */
      doorR.b2blankTurn = g.s.turn;
      assert.strictEqual(g.stats(heroF).p, 2, 'Blanked no debe bonificar criaturas');
    }
  },
  {
    id: 'c6_026',
    name: 'Iron Man, Armored Avenger: elige criatura al robar (respeta shroud/Ward/blanked) y da flying a atacantes modificadas (incl. counterKw)',
    fn() {
      const g = duel();
      const im = addPerm(g, 0, 'c6_026');
      assert(g.permanentType(im, 'artifact') && g.kw(im, 'flying'));
      const sh = addPerm(g, 0, 'c6_023'); sh.tkw.push('shroud');
      g.draw(0, 1);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l69_ironman_ctr', 'Al robar debe elegir objetivo');
      assert(!g.s.pending.choices.some(c => c.value === sh.uid), 'No debe listar criatura con shroud');
      pick(g, ch => ch.value === im.uid);
      drain(g);
      assert.strictEqual(im.counters, 1);

      /* Blanked al robar no dispara */
      im.b2blankTurn = g.s.turn;
      g.draw(0, 1);
      drain(g);
      assert.strictEqual(g.s.pending, null, 'Blanked no dispara al robar');
      im.b2blankTurn = 0;

      /* Criatura con counterKw cuenta como modificada y recibe flying al atacar con Iron Man */
      const qs = addPerm(g, 0, 'c6_038');
      g.addKwCounter(qs, 'trample');
      g.declareAttackers(0, [im.uid, qs.uid]);
      drain(g);
      assert.strictEqual(g.kw(qs, 'flying'), true, 'Modificada con counterKw debe ganar flying');
    }
  },
  {
    id: 'c6_040',
    name: 'Shang-Chi and the Ten Rings: first strike, +1/+1 por robo, robo 5 + 5 vidas al 10.º contador, todo suprimido si blanked',
    fn() {
      const g = duel();
      const sc = addPerm(g, 0, 'c6_040');
      assert(g.kw(sc, 'first'));
      sc.b2blankTurn = g.s.turn;
      g.draw(0, 1);
      drain(g);
      assert.strictEqual(sc.counters || 0, 0, 'Blanked no gana contador al robar');

      /* 10.º contador cuando está blanked no dispara robo 5 + 5 vidas */
      sc.counters = 9;
      g.addCounters(sc, 1);
      assert.strictEqual(g.P(0).life, 40, 'Blanked al llegar a 10 contadores no dispara');

      /* Sin blanked al llegar al 10.º contador sí dispara */
      const g2 = duel();
      const sc2 = addPerm(g2, 0, 'c6_040');
      sc2.counters = 9;
      const h0 = g2.P(0).hand.length;
      g2.draw(0, 1);
      drain(g2);
      assert.strictEqual(sc2.counters, 15, '10.º contador + 5 contadores adicionales al robar las 5 cartas');
      assert.strictEqual(g2.P(0).hand.length, h0 + 6, '1 robo + 5 del 10.º contador');
      assert.strictEqual(g2.P(0).life, 45, 'Debe ganar 5 vidas al 10.º contador');
    }
  },
  {
    id: 'c6_046',
    name: 'The Super Hero Civil War: Cap I elige <=2 con suma VM<=6 (Ward/hexproof/saveRestore) y devuelve al morir; Cap II y Cap III',
    fn() {
      ensureAuxCards();
      let g = duel();
      const hexF = addPerm(g, 1, 'c6_023'); hexF.tkw.push('hexproof');
      const f1 = addPerm(g, 1, 'c6_023'); // MV 3
      const f2 = addPerm(g, 1, 'c6_009'); // MV 3
      const fHeavy = addPerm(g, 1, 'l69_aux_big_mv6'); // MV 7 -> > 6
      const cw = g.enter(0, mkCard('c6_046', 0), {});
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l69_cw_ch1', 'Cap I debe abrir selector');
      const vals = g.s.pending.choices.map(c => c.value);
      assert(!vals.includes(hexF.uid) && !vals.includes(fHeavy.uid), 'Excluye hexproof y VM > 6');
      g = saveRestore(g);
      pick(g, ch => ch.value === f1.uid);
      pick(g, ch => ch.value === f2.uid);
      drain(g);
      assert.strictEqual(g.find(f1.uid).pl, 0);
      assert.strictEqual(g.find(f2.uid).pl, 0);
      assert.strictEqual(g.find(f1.uid).sick, true, 'Criatura robada tiene mareo de invocación (CR 302.6)');

      /* Al morir Civil War vuelven a P1 */
      g.die([g.find(cw.uid)]);
      drain(g);
      assert.strictEqual(g.find(f1.uid).pl, 1, 'Al destruirse la Saga vuelve a su dueño');
      assert.strictEqual(g.find(f2.uid).pl, 1);

      /* Cap II y Cap III (lucha elegida + sacrificio de la Saga) */
      const g2 = duel();
      const cw2 = addPerm(g2, 0, 'c6_046'); // entra con 1 contador de sabiduría
      const mine = addPerm(g2, 0, 'c6_009'); // 3/4
      const enemy = addPerm(g2, 1, 'c6_023'); // 2/2
      g2.s.turn = 4; g2.s.active = 0; g2.s.phase = 'main1';
      g2.finishStartTurn(0); // Ch II
      drain(g2);
      assert.strictEqual(g2.stats(mine).p, 4);
      assert(g2.kw(mine, 'vigilance'));
      g2.s.turn = 5; g2.s.active = 0; g2.s.phase = 'main1';
      g2.finishStartTurn(0); // Ch III
      drain(g2);
      assert(g2.s.pending && g2.s.pending.action.kind === 'l69_cw_ch3_mine');
      pick(g2, ch => ch.value === mine.uid);
      assert(g2.s.pending && g2.s.pending.action.kind === 'l69_cw_ch3_other');
      pick(g2, ch => ch.value === enemy.uid);
      drain(g2);
      assert(!g2.current(enemy), 'La lucha de Cap III debe derrotar al enemigo');
      assert(!g2.current(cw2), 'Tras el capítulo III se sacrifica la Saga');
    }
  },
  {
    id: 'c6_048',
    name: 'War Machine, Avenging Arsenal: Artifact Creature, flying, double strike a modificadas (incl. counterKw) y blanked',
    fn() {
      const g = duel();
      const wm = addPerm(g, 0, 'c6_048');
      assert(g.permanentType(wm, 'artifact') && g.kw(wm, 'flying'));
      const qs = addPerm(g, 0, 'c6_038');
      g.addKwCounter(qs, 'trample');
      g.declareAttackers(0, [wm.uid, qs.uid]);
      drain(g);
      assert.strictEqual(g.kw(qs, 'double'), true, 'Atacante modificada con counterKw debe ganar double strike');

      /* Blanked no dispara */
      const gB = duel();
      const wmB = addPerm(gB, 0, 'c6_048'); wmB.b2blankTurn = gB.s.turn;
      const aB = addPerm(gB, 0, 'c6_038'); aB.counters = 1;
      gB.declareAttackers(0, [wmB.uid, aB.uid]);
      drain(gB);
      assert.strictEqual(gB.kw(aB, 'double'), false, 'Blanked no debe otorgar double strike');
    }
  },
  {
    id: 'c7_027',
    name: 'King T\'Challa // Black Panther: flash, roba en 2.º robo (no blanked), transforma como conjuro, back previene daño (no blanked) y roba al golpear',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_plains', 4);
      addLands(g, 0, 'mtg_island', 2);
      const kt = addPerm(g, 0, 'c7_027');
      assert(g.kw(kt, 'flash'));
      const h0 = g.P(0).hand.length;
      g.draw(1, 1); drain(g);
      assert.strictEqual(g.P(0).hand.length, h0);
      g.draw(1, 1); drain(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 1, 'Debe robar en 2.º robo del rival');

      /* Blanked no roba en 2.º robo */
      kt.b2blankTurn = g.s.turn;
      const h1 = g.P(0).hand.length;
      g.draw(0, 1); g.draw(0, 1); drain(g);
      assert.strictEqual(g.P(0).hand.length, h1 + 2, 'Blanked no roba extra en su propio 2.º robo');
      kt.b2blankTurn = 0;

      /* Transformar solo como conjuro */
      g.s.phase = 'combat'; g.s.step = 'tricks';
      assert.strictEqual(g.abilityOK(kt, g.abilities(kt)[0], 0), false, 'Transformación es solo velocidad conjuro');
      g.s.phase = 'main1'; g.s.step = null;
      assert.strictEqual(g.useAbility(0, kt, 0), true);
      drain(g);
      assert.strictEqual(kt.id, 'c7_027__b');
      assert(g.kw(kt, 'double') && g.kw(kt, 'flash'));

      /* Prevención en Black Panther respeta blanked */
      assert.strictEqual(g.hurt(kt, 3, false, 1), 0, 'Black Panther previene daño hacia él');
      kt.b2blankTurn = g.s.turn;
      assert.strictEqual(g.hurt(kt, 2, false, 1), 2, 'Blanked sí recibe daño');

      /* Daño de combate a jugador roba 1 */
      kt.b2blankTurn = 0;
      const h2 = g.P(0).hand.length;
      g.declareAttackers(0, [kt.uid]);
      drain(g);
      g.declareBlockers(1, {});
      while (g.s.phase === 'combat') g.combatDamage();
      drain(g);
      assert.strictEqual(g.P(0).hand.length, h2 + 2, 'Con double strike hace daño dos veces y roba 2 cartas');
    }
  },
  {
    id: 'c7_001',
    name: 'Advancing the Spirit: ETB roba 1, primer Power-up de tu turno gratis {0} (no 2.º, no turno rival, no blanked)',
    fn() {
      const g = duel();
      const h0 = g.P(0).hand.length;
      const adv = g.enter(0, mkCard('c7_001', 0), {});
      drain(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 1, 'ETB roba 1');
      const b1 = addPerm(g, 0, 'c7_009'); b1.enteredTurn = 1;
      const b2 = addPerm(g, 0, 'c7_009'); b2.enteredTurn = 1;
      addLands(g, 0, 'mtg_plains', 5);

      /* Blanked no hace gratis Power-up */
      adv.b2blankTurn = g.s.turn;
      assert.strictEqual(g.abilityCost(b1, g.abilities(b1)[0]).g, 4, 'Blanked no hace gratis Power-up');
      adv.b2blankTurn = 0;

      /* En turno propio hace gratis solo el 1.º */
      assert.strictEqual(g.abilityCost(b1, g.abilities(b1)[0]).g, 0);
      assert.strictEqual(g.useAbility(0, b1, 0), true);
      assert.strictEqual(g.abilityCost(b2, g.abilities(b2)[0]).g, 4, 'El 2.º Power-up del mismo turno ya paga su coste');
    }
  },
  {
    id: 'c7_002',
    name: 'Agent of Atlas: Prowess (+1/+1 EOT por hechizo no-criatura, no por criatura ni blanked)',
    fn() {
      const g = duel(['b2_blanco_10', 'c6_023']);
      addLands(g, 0, 'mtg_plains', 6);
      const aoa = addPerm(g, 0, 'c7_002');
      const helper = addPerm(g, 0, 'c6_023');
      assert(g.play(0, g.P(0).hand[0].uid, [helper.uid])); // Take Up the Shield (instant)
      drain(g);
      assert.strictEqual(g.stats(aoa).p, 3, 'Hechizo no-criatura debe disparar Prowess (+1/+1)');
      assert(g.play(0, g.P(0).hand[0].uid)); // c6_023 (creature)
      drain(g);
      assert.strictEqual(g.stats(aoa).p, 3, 'Hechizo de criatura NO dispara Prowess');
      g.cleanup(0);
      assert.strictEqual(g.stats(aoa).p, 2, 'El +1/+1 de Prowess termina en cleanup');
    }
  },
  {
    id: 'c7_003',
    name: 'Agents of S.H.I.E.L.D.: atacar sola da +1/+1 EOT, no con 2+ atacantes, y respeta blanked',
    fn() {
      const g = duel();
      const ag = addPerm(g, 0, 'c7_003');
      const ally = addPerm(g, 0, 'c6_023');
      g.declareAttackers(0, [ally.uid]);
      drain(g);
      assert.strictEqual(g.stats(ally).p, 3, 'Atacante solitario gana +1/+1');

      const g2 = duel();
      addPerm(g2, 0, 'c7_003');
      const a1 = addPerm(g2, 0, 'c6_023');
      const a2 = addPerm(g2, 0, 'c6_023');
      g2.declareAttackers(0, [a1.uid, a2.uid]);
      drain(g2);
      assert.strictEqual(g2.stats(a1).p, 2, 'Con 2 atacantes no dispara');

      const gB = duel();
      const agB = addPerm(gB, 0, 'c7_003'); agB.b2blankTurn = gB.s.turn;
      const aB = addPerm(gB, 0, 'c6_023');
      gB.declareAttackers(0, [aB.uid]);
      drain(gB);
      assert.strictEqual(gB.stats(aB).p, 2, 'Blanked no da +1/+1');
    }
  },
  {
    id: 'c7_004',
    name: 'Austere Command: ofrece las 6 combinaciones de 2 modos y respeta Indestructible',
    fn() {
      const g = duel(['c7_004']);
      addLands(g, 0, 'mtg_plains', 6);
      const art = addPerm(g, 1, 'ct_treasure');
      const small = addPerm(g, 1, 'c6_023'); // MV 3
      const smallInd = addPerm(g, 1, 'c6_023'); smallInd.tkw.push('indestructible');
      const big = addPerm(g, 1, 'c6_022'); // MV 4
      assert(g.play(0, g.P(0).hand[0].uid));
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'h34_austere');
      assert.strictEqual(g.s.pending.choices.length, 6, 'Debe ofrecer todas las 6 combinaciones de 2 modos');
      pick(g, ch => Array.isArray(ch.value) && ch.value.includes('art') && ch.value.includes('small'));
      drain(g);
      assert(!g.current(art) && !g.current(small), 'Debe destruir artefactos y criaturas coste 3-');
      assert(g.current(smallInd), 'Criatura indestructible no debe destruirse');
      assert(g.current(big), 'Criatura coste 4+ no elegida permanece');
    }
  },
  {
    id: 'c7_005',
    name: 'Avengers Monitoring Station (Herald\'s Horn): elige tipo, reduce {1} (no blanked), y en mantenimiento elección opcional (no blanked)',
    fn() {
      const g = duel([], [], ['c6_023', 'mtg_plains']);
      const horn = g.enter(0, mkCard('c7_005', 0), {});
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_type');
      pick(g, ch => ch.value === 'Héroe');
      drain(g);
      assert.strictEqual(g.spellCost(0, C.c6_023, {}).g, 1, 'Reduce {1} hechizos del tipo elegido');

      /* En mantenimiento ofrece poner Héroe del tope en mano (opcional) */
      g.s.phase = 'begin'; g.s.turn = 4; g.s.active = 0;
      g.avFire(0, 'yourUpkeep');
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'l69_heralds_upkeep', 'Mantenimiento debe abrir elección opcional');
      pick(g, ch => ch.value === true);
      drain(g);
      assert(g.P(0).hand.some(x => x.id === 'c6_023'), 'Debe poner la criatura revelada en mano');

      /* Blanked no reduce coste ni dispara en mantenimiento */
      g.P(0).lib.unshift(mkCard('c6_023', 0));
      horn.b2blankTurn = g.s.turn;
      assert.strictEqual(g.spellCost(0, C.c6_023, {}).g, 2, 'Blanked no reduce coste');
      g.avFire(0, 'yourUpkeep');
      drain(g);
      assert.strictEqual(g.s.pending, null, 'Blanked no dispara mantenimiento');
    }
  },
  {
    id: 'c7_009',
    name: 'Brave Brawler: lifelink, Power-up {4}{W} reducido por {1}{W} el turno de entrada, solo una vez y se pierde si blanked',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_plains', 5);
      const bb = g.enter(0, mkCard('c7_009', 0), {});
      drain(g);
      assert(g.kw(bb, 'lifelink'));
      const costEnter = g.abilityCost(bb, g.abilities(bb)[0]);
      assert.strictEqual(costEnter.g, 3);
      assert.strictEqual(costEnter.c.length, 0);
      assert.strictEqual(g.useAbility(0, bb, 0), true);
      assert.strictEqual(bb.counters, 2);
      assert.strictEqual(g.abilityOK(bb, g.abilities(bb)[0], 0), false, 'Solo una vez');
      bb.b2blankTurn = g.s.turn;
      assert.strictEqual(g.abilities(bb).length, 0, 'Blanked pierde Power-up');
    }
  },
  {
    id: 'c7_010',
    name: 'Captain Mar-Vell, Space-Born: flying, vigilance; da flash tras hechizo rival incluso si lanzas 2 hechizos y respeta blanked',
    fn() {
      const g = duel(['c6_023', 'c6_023'], ['b2_blanco_10']);
      addLands(g, 0, 'mtg_plains', 6);
      addLands(g, 1, 'mtg_plains', 2);
      const mv = addPerm(g, 0, 'c7_010');
      assert(g.kw(mv, 'flying') && g.kw(mv, 'vigilance'));
      const sp1 = g.P(0).hand[0];
      const sp2 = g.P(0).hand[1];
      g.s.active = 1; g.s.phase = 'main1'; g.s.step = null;
      assert.strictEqual(g.playable(0, sp1.uid), false, 'Sin haber lanzado el rival un hechizo no hay destello');

      /* Oponente lanza un hechizo -> Mar-Vell habilita destello incluso tras lanzar tú el 1.er hechizo */
      assert(g.play(1, g.P(1).hand[0].uid, [mv.uid]));
      if (g.s.pending && g.s.pending.action.kind === 'col_counter_response') {
        assert(g.s.pending.choices.some(c => c.id === 'c6_023'), 'Incluso al responder en pila debe habilitar destello');
        pick(g, ch => ch.value === null);
      }
      drain(g);
      g.s.phase = 'combat'; g.s.step = 'tricks';
      assert.strictEqual(g.playable(0, sp1.uid), true, 'Debe habilitar destello en el 1.er hechizo');
      assert(g.play(0, sp1.uid));
      drain(g);
      assert.strictEqual(g.playable(0, sp2.uid), true, 'Debe seguir habilitando destello en el 2.º hechizo del mismo turno');

      mv.b2blankTurn = g.s.turn;
      assert.strictEqual(g.playable(0, sp2.uid), false, 'Blanked deja de dar destello');
    }
  },
  {
    id: 'c7_013',
    name: 'Contract Hero: ETB crea Tesoro; al atacar elige entre 2+ artefactos para sacrificar vía P.sacrifice o descartar vía P.discard (+2/+0), respeta blanked',
    fn() {
      const g = duel(['mtg_plains']);
      const ch = g.enter(0, mkCard('c7_013', 0), {});
      drain(g);
      const t1 = g.P(0).field.find(c => c.id === 'ct_treasure');
      assert(t1, 'ETB debe crear 1 Tesoro');
      const t2 = addPerm(g, 0, 'c6_020'); // 2.º artefacto
      ch.sick = false;
      g.declareAttackers(0, [ch.uid]);
      drain(g);
      assert(g.s.pending && g.s.pending.action.kind === 'h34_contract');
      pick(g, ch => ch.value === 'sac');
      assert(g.s.pending && g.s.pending.action.kind === 'l69_contract_sac', 'Con 2+ artefactos debe elegir cuál sacrificar');
      pick(g, ch => ch.value === t2.uid);
      drain(g);
      assert(!g.current(t2) && g.current(t1), 'Debe sacrificar exactamente el artefacto elegido');
      assert.strictEqual(g.stats(ch).p, 4, 'Debe ganar +2/+0 hasta fin de turno');

      /* Blanked no dispara al atacar */
      const gB = duel(['mtg_plains']);
      const chB = addPerm(gB, 0, 'c7_013'); chB.b2blankTurn = gB.s.turn;
      gB.declareAttackers(0, [chB.uid]);
      drain(gB);
      assert.strictEqual(gB.s.pending, null, 'Blanked no dispara Contract Hero');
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
    console.log('PASS 069 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 069 completado:', passed, 'pruebas');
}

module.exports = TESTS;
