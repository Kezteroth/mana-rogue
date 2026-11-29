/* Suite de auditoría individual v0.2.61 — 3 últimas de C1 (cierre 50/50) + 22 primeras de C2 */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 71000;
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
  const g = new Duel({ seed: 61, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  if (!C.l61_aux_ward) {
    C.l61_aux_ward = {
      id: 'l61_aux_ward',
      name: 'Guardián con Rebatir Aux',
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
  if (!C.l61_aux_pw) {
    C.l61_aux_pw = {
      id: 'l61_aux_pw',
      name: 'Caminante Aux',
      type: 'planeswalker',
      cardTypes: ['planeswalker'],
      cost: '3S',
      el: 'S',
      types: ['Gideon'],
      loyalty: 4
    };
  }
}

function cleanupAuxCards() {
  delete C.l61_aux_ward;
  delete C.l61_aux_pw;
}

ensureAuxCards();

const TESTS = [
  {
    id: 'mox41_doom_s_time_platform',
    name: "Doom's Time Platform: exilio obligatorio al atacar, serialización, lanzamiento opcional tras 2 mantenimientos y prisa",
    fn() {
      // 1) Jugador 0 ataca: objetivo obligatorio (sin opción "No exiliar") y guarda/restaura JSON
      const g = duel();
      addPerm(g, 0, 'mox41_doom_s_time_platform');
      const atk = addPerm(g, 0, 'c24_016');
      const gr = mkCard('c24_018', 0);
      g.P(0).grave.push(gr, mkCard('mtg_island', 0));
      assert(g.declareAttackers(0, [atk.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.pl === 0, 'Debe pedir elegir carta no tierra del cementerio');
      assert(!g.s.pending.choices.some(ch => ch.value === null), 'La habilidad disparada es obligatoria si hay objetivo legal');
      assert(!g.s.pending.choices.some(ch => ch.value && !C[g.P(0).grave.find(x => x.uid === ch.value)?.id]?.type?.replace('land', '')), 'No debe ofrecer tierras');
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === gr.uid);
      flush(gR);
      const ex = gR.P(0).exile.find(x => x.uid === gr.uid);
      assert(ex && ex.avTime === 2, 'La carta debe quedar exiliada con 2 contadores de tiempo');

      // 2) Tras 2 mantenimientos propios, ofrece lanzamiento opcional; aceptar lanza gratis con prisa
      gR.declareBlockers(1, {});
      gR.combatDamage();
      gR.endTurn(0);
      gR.endTurn(1); // mantenimiento 1 de P0 -> avTime = 1
      assert.strictEqual(gR.P(0).exile.find(x => x.uid === gr.uid).avTime, 1);
      assert(!gR.P(0).field.some(c => c.uid === gr.uid));
      gR.endTurn(0);
      gR.endTurn(1); // mantenimiento 2 de P0 -> avTime = 0 -> pregunta opcional
      assert(gR.s.pending && gR.s.pending.choices.some(ch => ch.value === false), 'CR 702.62a: debe permitir dejarla en el exilio');
      pick(gR, ch => ch.value === true);
      flush(gR);
      const entered = gR.P(0).field.find(c => c.uid === gr.uid);
      assert(entered, 'Foundry Inspector debe entrar al aceptar lanzarla');
      assert(gR.kw(entered, 'haste') && gR.canAttack(entered), 'La criatura suspendida debe tener prisa al entrar');

      // 3) Declinar lanzamiento opcional deja la carta en exilio; jugador 1 también recibe la elección
      const g2 = duel();
      addPerm(g2, 1, 'mox41_doom_s_time_platform');
      const atk1 = addPerm(g2, 1, 'c24_016');
      const gr1 = mkCard('c24_018', 1);
      g2.P(1).grave.push(gr1);
      g2.endTurn(0); // Turno de P1
      assert(g2.declareAttackers(1, [atk1.uid]));
      flush(g2);
      assert(g2.s.pending && g2.s.pending.pl === 1, 'Debe funcionar también para jugador 1');
      pick(g2, ch => ch.value === gr1.uid);
      flush(g2);
      g2.declareBlockers(0, {});
      g2.combatDamage();
      g2.endTurn(1); g2.endTurn(0); // mantenimiento 1 de P1
      g2.endTurn(1); g2.endTurn(0); // mantenimiento 2 de P1
      pick(g2, ch => ch.value === false);
      flush(g2);
      assert(g2.P(1).exile.some(x => x.uid === gr1.uid), 'Si declina lanzar, permanece en exilio');
      assert(!g2.P(1).field.some(x => x.uid === gr1.uid));

      // 4) Hechizo con objetivo sin objetivos legales al retirar el último contador permanece en el exilio sin error
      const g3 = duel();
      addPerm(g3, 0, 'mox41_doom_s_time_platform');
      const atk3 = addPerm(g3, 0, 'c24_016');
      const rem = mkCard('relic25_card_014', 0); // instantáneo tg:'c'
      g3.P(0).grave.push(rem);
      assert(g3.declareAttackers(0, [atk3.uid]));
      flush(g3);
      pick(g3, ch => ch.value === rem.uid);
      flush(g3);
      g3.declareBlockers(1, {});
      g3.combatDamage();
      g3.die([atk3]);
      g3.endTurn(0); g3.endTurn(1);
      g3.endTurn(0); g3.endTurn(1);
      assert(!g3.s.pending && g3.P(0).exile.some(x => x.uid === rem.uid), 'Sin objetivos legales queda en el exilio');
    }
  },
  {
    id: 'c1_051',
    name: 'Living Laser: prisa, copias no legendarias por descarte atacando, exilio final e identidad copiable CR 707.2',
    fn() {
      // 1) Prisa y 0 descartes -> 0 copias
      const g0 = duel();
      const ll0 = addPerm(g0, 0, 'c1_051', { sick: true });
      assert(g0.kw(ll0, 'haste') && g0.canAttack(ll0));
      assert(g0.declareAttackers(0, [ll0.uid]));
      flush(g0);
      assert.strictEqual(g0.P(0).field.filter(c => c.id === 'c1_051').length, 1);

      // 2) 2 descartes -> 2 copias no legendarias giradas y atacando, exiliadas al paso final
      const g = duel(['mtg_mountain', 'mtg_mountain']);
      const ll = addPerm(g, 0, 'c1_051');
      const [h1, h2] = g.P(0).hand.slice();
      assert(g.discard(0, h1.uid, true));
      assert(g.discard(0, h2.uid, true));
      assert(g.declareAttackers(0, [ll.uid]));
      flush(g);
      const lasers = g.P(0).field.filter(c => c.id === 'c1_051');
      assert.strictEqual(lasers.length, 3, 'Debe crear 2 copias atacantes por 2 descartes');
      assert(lasers.filter(x => x.uid !== ll.uid).every(x => x.token && x.notLegendary && x.tapped && (g.s.attackers || []).includes(x.uid)));
      g.declareBlockers(1, {});
      g.combatDamage();
      assert.strictEqual(g.P(1).life, 28, 'Las 3 copias (4/4 cada una) infligen 12 daños');
      g.endTurn(0);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c1_051').length, 1, 'Solo permanece el original tras el paso final');
      assert.strictEqual(g.P(0).grave.filter(c => c.id === 'c1_051').length, 0, 'Las fichas exiliadas no van al cementerio');

      // 3) CR 707.2: Mirage Mirror copiando Living Laser crea fichas copia de Living Laser (no de Mirage Mirror)
      const gC = duel(['mtg_mountain']);
      addLands(gC, 0, 'mtg_island', 2);
      const mm = addPerm(gC, 0, 'c24_029');
      const oppLaser = addPerm(gC, 1, 'c1_051');
      assert(gC.useAbility(0, mm, 0, oppLaser.uid));
      flush(gC);
      assert.strictEqual(mm.id, 'c1_051');
      assert(gC.discard(0, gC.P(0).hand[0].uid, true));
      assert(gC.declareAttackers(0, [mm.uid]));
      flush(gC);
      assert(gC.P(0).field.some(c => c.uid !== mm.uid && c.token && c.id === 'c1_051'), 'La copia atacante debe copiar la identidad actual (Living Laser), no Mirage Mirror');
    }
  },
  {
    id: 'c1_057',
    name: 'M.O.D.O.K., Evil Intellect: vuelo y en 2.º robo el oponente objetivo elige sacrificar no ficha',
    fn() {
      const g = duel([], [], ['mtg_island', 'mtg_island', 'mtg_island']);
      const modok = addPerm(g, 0, 'c1_057');
      assert(g.kw(modok, 'flying'));
      const big = addPerm(g, 1, 'c24_035'); // 9/9
      const small = addPerm(g, 1, 'c24_017'); // 1/2
      const tok = g.createTokens(1, 'c24t_myr11', 1)[0];
      g.draw(0, 2);
      flush(g);
      assert(g.s.pending && g.s.pending.pl === 1, 'Debe preguntar al oponente objetivo qué criatura no ficha sacrificar');
      assert(g.s.pending.choices.some(ch => ch.value === big.uid) && g.s.pending.choices.some(ch => ch.value === small.uid));
      assert(!g.s.pending.choices.some(ch => ch.value === tok.uid), 'No puede ofrecer fichas');
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === big.uid);
      flush(gR);
      assert(!gR.P(1).field.some(c => c.uid === big.uid) && gR.P(1).field.some(c => c.uid === small.uid));
      // 3.er robo del mismo turno no vuelve a disparar
      gR.draw(0, 1);
      flush(gR);
      assert(!gR.s.pending && gR.P(1).field.some(c => c.uid === small.uid));
      // También dispara en turno del oponente
      gR.endTurn(0);
      addPerm(gR, 1, 'c24_018');
      gR.draw(0, 2);
      flush(gR);
      assert(gR.s.pending && gR.s.pending.pl === 1);
    }
  },
  {
    id: 'c24_001',
    name: 'Abstract Performance: montones boca abajo/arriba, rival elige cementerio, lanza 1 gratis y resto a la mano',
    fn() {
      const g = duel(['c24_001']);
      addLands(g, 0, 'mtg_island', 6);
      const ap = g.P(0).hand[0];
      const oppCre = addPerm(g, 1, 'c24_018');
      // 4 boca abajo + 4 boca arriba (con hechizo con objetivo)
      g.P(0).lib.unshift(
        mkCard('mtg_island', 0), mkCard('mtg_island', 0), mkCard('mtg_island', 0), mkCard('mtg_island', 0),
        mkCard('relic25_card_014', 0), mkCard('mtg_mountain', 0), mkCard('mtg_mountain', 0), mkCard('mtg_mountain', 0)
      );
      assert(g.play(0, ap.uid));
      flush(g);
      assert(g.s.pending && g.s.pending.pl === 1 && g.s.pending.action.kind === 'cp24_piles');
      const gR = saveRestore(g);
      pick(gR, 0); // rival envía montón A al cementerio
      flush(gR);
      assert.strictEqual(gR.P(0).grave.filter(c => c.id === 'mtg_island').length, 4);
      const handBefore = gR.P(0).hand.length;
      pick(gR, 0); // lanzar Swords to Plowshares gratis
      flush(gR);
      pick(gR, ch => ch.value === oppCre.uid);
      flush(gR);
      assert(!gR.P(1).field.some(c => c.uid === oppCre.uid));
      assert.strictEqual(gR.P(0).hand.length - handBefore, 3, 'Las 3 cartas restantes van a la mano');
      assert.strictEqual(gR.P(0).exile.length, 0);
    }
  },
  {
    id: 'c24_002',
    name: 'Ambulatory Reactor: criaturas artefacto dan {C} solo para artefactos o habilidades de artefactos (incl. dinámicos)',
    fn() {
      const g = duel(['c24_007', 'c24_014']); // Chrome Dome {2} artefacto vs Donatello {2}{U}
      addLands(g, 0, 'mtg_island', 1);
      addPerm(g, 0, 'c24_002');
      addPerm(g, 0, 'c24_018'); // + además reduce {1} a artefactos
      const [artSp, nonArtSp] = g.P(0).hand;
      assert(g.playable(0, artSp.uid), 'Puede pagar artefacto con maná de criaturas artefacto');
      assert(!g.playable(0, nonArtSp.uid), 'No puede gastar maná de Reactor en hechizo no artefacto');

      // Habilidad de artefacto clásico y permanente convertido dinámicamente en artefacto (cpCardTypes)
      const g2 = duel();
      addPerm(g2, 0, 'c24_002');
      addPerm(g2, 0, 'c24_018');
      addLands(g2, 0, 'mtg_island', 1);
      const mm = addPerm(g2, 0, 'c24_029'); // {2}
      assert(g2.abilityOK(mm, g2.abilities(mm)[0], 0));
      const im = addPerm(g2, 0, 'c24_021'); // Impossible Man {2}{U}: no es artefacto al inicio
      assert(!g2.abilityOK(im, g2.abilities(im)[0], 0), 'No puede pagar habilidad de criatura no artefacto');
      im.cpCardTypes = ['artifact'];
      assert(g2.abilityOK(im, g2.abilities(im)[0], 0), 'Debe poder pagar habilidad de permanente convertido en artefacto');
    }
  },
  {
    id: 'c24_006',
    name: 'Castle Doom: {C} libre, cualquier color solo para artefactos y {3},{T},sac artefacto no se autopaga',
    fn() {
      const g = duel(['c24_017', 'c24_027']); // Etherium Sculptor {1}{U} artefacto vs Lady Octopus {U} no artefacto
      const cd = addPerm(g, 0, 'c24_006');
      addLands(g, 0, 'mtg_mountain', 1);
      assert(g.playable(0, g.P(0).hand[0].uid), 'Castle Doom da maná azul para artefacto');
      assert(!g.playable(0, g.P(0).hand[1].uid), 'El maná de cualquier color no paga no-artefactos');

      // Con solo 2 fuentes extra + artefacto para sacrificar, NO debe poder pagar {3} usando el propio Castle Doom que exige {T}
      const artSac = addPerm(g, 0, 'c24_029');
      addLands(g, 0, 'mtg_island', 1); // total con mountain = 2 fuentes aparte de cd
      const ab = g.abilities(cd)[0];
      assert(!g.abilityOK(cd, ab, 0), 'CR 118.10: no puede girarse para {3} y para {T} a la vez');
      assert(!g.useAbility(0, cd, 0), 'useAbility debe rechazar el autopago');

      // Con la 3.ª fuente sí activa en fase principal (como conjuro) y crea Doombot 3/3 Robot Villano
      addLands(g, 0, 'mtg_island', 1);
      g.endTurn(0); // Turno de P1 -> no es conjuro para P0
      assert(!g.abilityOK(cd, ab, 0), 'Solo como conjuro');
      g.endTurn(1); // Vuelve turno de P0
      assert(g.useAbility(0, cd, 0));
      flush(g);
      if (g.s.pending) pick(g, ch => ch.value === artSac.uid);
      flush(g);
      const bot = g.P(0).field.find(c => c.id === 'c24t_doombot');
      assert(bot && g.stats(bot).p === 3 && g.stats(bot).t === 3 && g.hasType(bot, 'Robot') && g.hasType(bot, 'Villano') && g.permanentType(bot, 'artifact'));
    }
  },
  {
    id: 'c24_007',
    name: 'Chrome Dome: +1/+0 a otras criaturas artefacto propias y {5} copia otro artefacto con prisa y sacrificio final',
    fn() {
      const g = duel();
      const cd = addPerm(g, 0, 'c24_007'); // 1/3
      const fi = addPerm(g, 0, 'c24_018'); // 3/2 -> 4/2
      const anim = addPerm(g, 0, 'c24_029');
      anim.cpCreatureTurn = g.s.turn;
      anim.cpBaseTurn = { turn: g.s.turn, p: 2, t: 2 }; // 2/2 -> 3/2
      const nonArt = addPerm(g, 0, 'c24_027'); // 0/2 -> 0/2
      assert.strictEqual(g.stats(cd).p, 1);
      assert.strictEqual(g.stats(fi).p, 4);
      assert.strictEqual(g.stats(anim).p, 3);
      assert.strictEqual(g.stats(nonArt).p, 0);

      addLands(g, 0, 'mtg_island', 5);
      const ab = g.abilities(cd)[0];
      const tgs = g.abilityTargets(cd, ab);
      assert(!tgs.includes(cd.uid) && tgs.includes(fi.uid));
      g.endTurn(0); // activa a velocidad de instantáneo en turno rival
      assert(g.useAbility(0, cd, 0, fi.uid));
      flush(g);
      const tok = g.P(0).field.find(c => c.token && c.id === 'c24_018');
      assert(tok && g.kw(tok, 'haste'), 'La copia entra con prisa');
      g.endTurn(1);
      assert(!g.P(0).field.some(c => c.uid === tok.uid), 'La copia se sacrifica en el próximo paso final');
    }
  },
  {
    id: 'c24_008',
    name: 'Co-Option Adjutant: roba carta cuando tus criaturas artefacto hacen daño de combate a jugador',
    fn() {
      const g = duel();
      const co = addPerm(g, 0, 'c24_008'); // 3/3 artefacto
      const fi = addPerm(g, 0, 'c24_018'); // 3/2 artefacto
      fi.permKw = ['double'];
      const nonArt = addPerm(g, 0, 'c24_015'); // 1/2 no artefacto
      const anim = addPerm(g, 0, 'c24_029');
      anim.cpCreatureTurn = g.s.turn;
      anim.cpBaseTurn = { turn: g.s.turn, p: 2, t: 2 };
      const hand0 = g.P(0).hand.length;
      assert(g.declareAttackers(0, [co.uid, fi.uid, nonArt.uid, anim.uid]));
      g.declareBlockers(1, {});
      g.combatDamage(); // primer golpe de double strike (fi)
      if (g.s.phase === 'combat') g.combatDamage(); // daño normal (co, fi, anim, nonArt)
      flush(g);
      assert.strictEqual(g.P(0).hand.length - hand0, 4, 'Debe robar 1+2+1=4 cartas (solo por criaturas artefacto)');
    }
  },
  {
    id: 'c24_009',
    name: 'Creative Technique: Demostrar opcional para ambos y lanzamiento gratis de primera no-tierra revelada',
    fn() {
      // 1) Demostrar aceptado: rival puede lanzar hasta conjuro en tu turno; luego controlador lanza
      const g = duel(['c24_009']);
      addLands(g, 0, 'mtg_mountain', 5);
      g.P(0).lib.unshift(mkCard('mtg_mountain', 0), mkCard('c24_018', 0), mkCard('mtg_mountain', 0), mkCard('c24_017', 0));
      g.P(1).lib.unshift(mkCard('c24_018', 1));
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      pick(g, ch => ch.value === true); // Demostrar para ambos
      flush(g);
      while (g.s.pending) { pick(g, 0); flush(g); }
      assert(g.P(1).field.some(c => c.id === 'c24_018'), 'La copia del rival resuelve primero');
      assert(g.P(0).field.some(c => c.id === 'c24_018') && g.P(0).field.some(c => c.id === 'c24_017'));

      // 2) Declinar Demostrar y biblioteca de solo tierras
      const g2 = duel(['c24_009']);
      addLands(g2, 0, 'mtg_mountain', 5);
      g2.P(0).lib = Array.from({ length: 12 }, () => mkCard('mtg_mountain', 0));
      assert(g2.play(0, g2.P(0).hand[0].uid));
      flush(g2);
      pick(g2, ch => ch.value === false);
      flush(g2);
      assert.strictEqual(g2.P(0).lib.length, 12);
      assert.strictEqual(g2.P(0).exile.length, 0);
    }
  },
  {
    id: 'c24_010',
    name: 'Dance with Calamity: exiliar a elección con límite 13 exacto, fallo >=14 y serialización',
    fn() {
      // 1) Suma exacta 13 (8 + 5) permite lanzar ambos gratis
      const g = duel(['c24_010']);
      addLands(g, 0, 'mtg_mountain', 8);
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      g.P(0).lib.unshift(mkCard('c24_035', 0), mkCard('c24_012', 0));
      pick(g, 0); // exiliar 8
      const gR = saveRestore(g);
      pick(gR, 0); // exiliar 5 -> total 13
      pick(gR, 1); // parar y lanzar
      while (gR.s.pending) { pick(gR, 0); flush(gR); }
      assert(gR.P(0).field.some(c => c.id === 'c24_035') && gR.P(0).field.some(c => c.id === 'c24_012'));

      // 2) Suma 14 (7 + 7) impide lanzar ninguno y quedan exiliadas
      const g2 = duel(['c24_010']);
      addLands(g2, 0, 'mtg_mountain', 8);
      assert(g2.play(0, g2.P(0).hand[0].uid));
      flush(g2);
      g2.P(0).lib.unshift(mkCard('c24_032', 0), mkCard('c24_032', 0));
      pick(g2, 0);
      pick(g2, 0);
      assert(!g2.s.pending && g2.P(0).exile.length === 2);
    }
  },
  {
    id: 'c24_012',
    name: 'Darksteel Juggernaut: indestructible, F/R igual a artefactos propios y mustattack',
    fn() {
      const g = duel();
      const dj = addPerm(g, 0, 'c24_012');
      addPerm(g, 1, 'c24_029'); // artefacto rival no suma
      assert.strictEqual(g.stats(dj).p, 1);
      assert.strictEqual(g.stats(dj).t, 1);
      addPerm(g, 0, 'c24_029');
      addPerm(g, 0, 'c24_018');
      assert.strictEqual(g.stats(dj).p, 3);
      assert.strictEqual(g.stats(dj).t, 3);
      assert(g.kw(dj, 'indestructible') && g.kw(dj, 'mustattack'));
      g.hurt(dj, 20, false, 1);
      g.sba();
      assert(g.P(0).field.some(c => c.uid === dj.uid), 'Indestructible sobrevive a daño letal');
      assert(g.declareAttackers(0, []));
      assert((g.s.attackers || []).includes(dj.uid), 'Debe atacar cada combate si puede');
    }
  },
  {
    id: 'c24_014',
    name: 'Donatello, Gadget Master: Sneak solo con atacante no bloqueado y al dañar copia artefacto propio',
    fn() {
      const g = duel(['c24_014']);
      addLands(g, 0, 'mtg_island', 2);
      const blocked = addPerm(g, 0, 'c24_018');
      const freeAtk = addPerm(g, 0, 'c24_017');
      const blocker = addPerm(g, 1, 'c24_018');
      const mm = addPerm(g, 0, 'c24_029');
      const donCard = g.P(0).hand[0];

      assert(g.declareAttackers(0, [blocked.uid, freeAtk.uid]));
      assert(g.declareBlockers(1, { [blocked.uid]: [blocker.uid] }));
      assert(g.playable(0, donCard.uid), 'Sneak disponible tras declarar bloqueadores con atacante no bloqueado');
      assert(g.play(0, donCard.uid));
      assert.strictEqual(g.s.pending.choices.length, 1, 'Solo debe permitir devolver atacantes no bloqueados');
      assert.strictEqual(g.s.pending.choices[0].value, freeAtk.uid);
      pick(g, 0);
      flush(g);
      assert(g.P(0).hand.some(c => c.uid === freeAtk.uid));
      const don = g.P(0).field.find(c => c.id === 'c24_014');
      assert(don && don.tapped && (g.s.attackers || []).includes(don.uid));

      g.combatDamage();
      flush(g);
      pick(g, ch => ch.value === mm.uid);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24_029' && c.token).length, 1);
    }
  },
  {
    id: 'c24_015',
    name: 'Emry, Lurker of the Loch: afinidad, molienda 4, permiso de cementerio con timing y CR 400.7',
    fn() {
      const g = duel(['c24_015']);
      addPerm(g, 0, 'c24_029');
      addPerm(g, 0, 'c24_029');
      addLands(g, 0, 'mtg_island', 5);
      const emCard = g.P(0).hand[0];
      const cst = g.spellCost(0, C.c24_015, { zone: 'hand', card: emCard, targets: [] });
      assert.strictEqual(cst.g, 0);
      assert.deepStrictEqual(cst.c, ['M']);
      const gr0 = g.P(0).grave.length;
      assert(g.play(0, emCard.uid));
      flush(g);
      assert.strictEqual(g.P(0).grave.length - gr0, 4, 'ETB muele 4 cartas');

      const em = g.P(0).field.find(c => c.id === 'c24_015');
      em.sick = false;
      const artGr = mkCard('c24_007', 0);
      g.P(0).grave.push(artGr);
      assert(g.useAbility(0, em, 0));
      pick(g, ch => ch.value === artGr.uid);
      flush(g);
      assert(g.canCastGrave(0, artGr.uid));
      assert(g.castGrave(0, artGr.uid));
      const cdField = g.P(0).field.find(c => c.uid === artGr.uid);
      assert(cdField);
      // CR 400.7: al morir ese mismo turno vuelve como objeto nuevo y NO puede volver a lanzarse con el mismo permiso
      g.sacrifice([cdField]);
      assert(g.P(0).grave.some(c => c.uid === artGr.uid));
      assert(!g.canCastGrave(0, artGr.uid), 'CR 400.7: si el artefacto vuelve al cementerio el mismo turno, es un objeto nuevo sin permiso');

      // Timing en turno rival y expiración al terminar el turno
      g.endTurn(0);
      em.tapped = false;
      const art2 = mkCard('c24_018', 0);
      g.P(0).grave.push(art2);
      assert(g.useAbility(0, em, 0));
      pick(g, ch => ch.value === art2.uid);
      assert(!g.canCastGrave(0, art2.uid), 'En turno rival no puede lanzar criatura artefacto sin destello');
      g.endTurn(1);
      assert(!g.canCastGrave(0, art2.uid), 'El permiso de Emry expira al final del turno');
    }
  },
  {
    id: 'c24_016',
    name: 'Enthusiastic Mechanaut: vuelo y reduce {1} genérico solo a artefactos propios',
    fn() {
      const g = duel();
      const m = addPerm(g, 0, 'c24_016');
      assert(g.kw(m, 'flying'));
      assert.strictEqual(g.spellCost(0, C.c24_032, { zone: 'hand', targets: [] }).g, 6);
      assert.strictEqual(g.spellCost(0, C.c24_014, { zone: 'hand', targets: [] }).g, 2);
      assert.strictEqual(g.spellCost(1, C.c24_032, { zone: 'hand', targets: [] }).g, 7);
    }
  },
  {
    id: 'c24_017',
    name: 'Etherium Sculptor: reduce {1} genérico solo a artefactos propios',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_017');
      assert.strictEqual(g.spellCost(0, C.c24_032, { zone: 'hand', targets: [] }).g, 6);
      assert.strictEqual(g.spellCost(0, C.c24_014, { zone: 'hand', targets: [] }).g, 2);
      assert.strictEqual(g.spellCost(1, C.c24_032, { zone: 'hand', targets: [] }).g, 7);
    }
  },
  {
    id: 'c24_018',
    name: 'Foundry Inspector: reduce {1} genérico solo a artefactos propios',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_018');
      assert.strictEqual(g.spellCost(0, C.c24_032, { zone: 'hand', targets: [] }).g, 6);
      assert.strictEqual(g.spellCost(0, C.c24_014, { zone: 'hand', targets: [] }).g, 2);
      assert.strictEqual(g.spellCost(1, C.c24_032, { zone: 'hand', targets: [] }).g, 7);
    }
  },
  {
    id: 'c24_020',
    name: 'Getaway Barrel: al ir al cementerio desde el campo revela 13 y pone criatura al azar; no dispara al exiliarse',
    fn() {
      const g = duel();
      const gb = addPerm(g, 0, 'c24_020');
      g.P(0).lib.unshift(mkCard('c24_018', 0));
      g.die([gb]);
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c24_018'));

      const gEx = duel();
      const gbEx = addPerm(gEx, 0, 'c24_020');
      gEx.P(0).lib.unshift(mkCard('c24_018', 0));
      gEx.exileFromPlay(gbEx);
      flush(gEx);
      assert.strictEqual(gEx.P(0).field.length, 0);

      const gEmpty = duel();
      const gbEm = addPerm(gEmpty, 0, 'c24_020');
      const libBefore = gEmpty.P(0).lib.length;
      gEmpty.die([gbEm]);
      flush(gEmpty);
      assert.strictEqual(gEmpty.P(0).lib.length, libBefore);
    }
  },
  {
    id: 'c24_021',
    name: 'Impossible Man: vuelo, copia conservando nombre, Rebatir al rival, salida de combate CR 506.4 y reversión EOT',
    fn() {
      // 1) Copia legendaria propia sin morir por regla de leyendas y revierte al final del turno
      const g = duel();
      const im = addPerm(g, 0, 'c24_021');
      assert(g.kw(im, 'flying'));
      const em = addPerm(g, 0, 'c24_015');
      addLands(g, 0, 'mtg_island', 3);
      assert(g.useAbility(0, im, 0, em.uid));
      flush(g);
      assert.strictEqual(im.id, 'c24_015');
      assert.strictEqual(im.cpName24, 'Impossible Man');
      assert(g.P(0).field.some(c => c.uid === im.uid) && g.P(0).field.some(c => c.uid === em.uid));
      g.endTurn(0);
      assert.strictEqual(g.find(im.uid).id, 'c24_021');

      // 2) Copia tierra mientras ataca -> sale del combate (CR 506.4)
      const gAtk = duel();
      const imAtk = addPerm(gAtk, 0, 'c24_021');
      const land = addLands(gAtk, 0, 'mtg_island', 4)[0];
      assert(gAtk.declareAttackers(0, [imAtk.uid]));
      assert(gAtk.useAbility(0, imAtk, 0, land.uid));
      flush(gAtk);
      assert(!gAtk.isCreature(imAtk) && !(gAtk.s.attackers || []).includes(imAtk.uid), 'CR 506.4: al dejar de ser criatura sale del combate');

      // 3) Al hacer objetivo a permanente rival con Rebatir, contrarresta si no paga o resuelve si paga
      const gW = duel();
      const imW = addPerm(gW, 0, 'c24_021');
      const oppW = addPerm(gW, 1, 'l61_aux_ward');
      addLands(gW, 0, 'mtg_island', 3); // justo para activar {2}{U}, sin {2} para Ward
      assert(gW.useAbility(0, imW, 0, oppW.uid));
      flush(gW);
      assert(gW.s.pending && /Rebatir|Ward/i.test(gW.s.pending.title), 'Debe disparar Rebatir al hacer objetivo a permanente rival');
      pick(gW, ch => ch.value === false); // declinar pagar Ward
      flush(gW);
      assert.strictEqual(imW.id, 'c24_021', 'Debe contrarrestarse sin pagar Rebatir');
    }
  },
  {
    id: 'c24_022',
    name: 'Improvisation Capstone: exilia hasta MV>=4, lanza gratis y Paradigma al inicio de la siguiente main 1',
    fn() {
      const g = duel(['c24_022']);
      addLands(g, 0, 'mtg_mountain', 7);
      g.P(0).lib.unshift(mkCard('c24_017', 0), mkCard('c24_018', 0)); // MV 2 + 3 = 5 >= 4
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      while (g.s.pending) { pick(g, 0); flush(g); }
      assert(g.P(0).exile.some(c => c.id === 'c24_022'));
      g.endTurn(0);
      g.endTurn(1); // nueva main 1 de P0
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_paradigm');
      pick(g, ch => ch.value === false);
      flush(g);

      // Si es contrarrestado, no va al exilio ni otorga Paradigma
      const gC = duel(['c24_022']);
      const ic = gC.P(0).hand[0];
      gC.sendSpellAway({ pl: 0, card: ic, targets: [] }, true);
      assert(gC.P(0).grave.some(c => c.uid === ic.uid) && !gC.P(0).cpParadigms);
    }
  },
  {
    id: 'c24_027',
    name: 'Lady Octopus, Inspired Inventor: ingenio solo 1.º y 2.º robo, lanza artefacto <= ingenio gratis a velocidad de instantáneo',
    fn() {
      const g = duel(['c24_017', 'c24_018']); // MV 2 y MV 3
      const lo = addPerm(g, 0, 'c24_027');
      g.draw(0, 3);
      flush(g);
      assert.strictEqual(lo.avCounters.ingenuity, 2, 'Solo 1.º y 2.º robo dan ingenio');
      g.endTurn(0); // turno rival
      assert(g.useAbility(0, lo, 0));
      flush(g);
      assert.strictEqual(g.s.pending.choices.filter(c => c.id).length, 1, 'Solo debe ofrecer Etherium Sculptor (MV 2 <= 2)');
      pick(g, 0);
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c24_017'));
    }
  },
  {
    id: 'c24_028',
    name: 'Metalwork Colossus: descuento por artefactos no criatura y volver del cementerio sacrificando 2 artefactos',
    fn() {
      const g = duel();
      addPerm(g, 0, 'c24_029'); // MV 3 no criatura
      addPerm(g, 0, 'c24_020'); // MV 4 no criatura
      addPerm(g, 0, 'c24_018'); // MV 3 criatura (-1 de Inspector, 0 de no-criatura)
      assert.strictEqual(g.spellCost(0, C.c24_028, { zone: 'hand', targets: [] }).g, 3);

      const mcGr = mkCard('c24_028', 0);
      g.P(0).grave.push(mcGr);
      g.endTurn(0); // velocidad de instantáneo en turno rival
      const abs = g.b2GraveAbilities(0, mcGr.uid);
      assert.strictEqual(abs.length, 1);
      assert(g.b2UseGrave(0, mcGr.uid, abs[0].k));
      pick(g, 0);
      pick(g, 0);
      flush(g);
      assert(g.P(0).hand.some(c => c.uid === mcGr.uid));
    }
  },
  {
    id: 'c24_029',
    name: 'Mirage Mirror: filtro de 4 tipos, Rebatir al copiar rival, copia de criatura y reversión EOT',
    fn() {
      const g = duel();
      const mm = addPerm(g, 0, 'c24_029');
      const pw = addPerm(g, 0, 'l61_aux_pw');
      const oppW = addPerm(g, 1, 'l61_aux_ward');
      const land = addLands(g, 0, 'mtg_island', 4)[0];
      const ab = g.abilities(mm)[0];
      const tgs = g.abilityTargets(mm, ab);
      assert(!tgs.includes(pw.uid), 'No debe poder hacer objetivo a planeswalker');
      assert(tgs.includes(mm.uid) && tgs.includes(land.uid) && tgs.includes(oppW.uid));

      // Rebatir al hacer objetivo a permanente rival
      assert(g.useAbility(0, mm, 0, oppW.uid));
      flush(g);
      assert(g.s.pending && /Rebatir|Ward/i.test(g.s.pending.title), 'Debe disparar Rebatir');
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === true); // pagar {2} de Ward
      flush(gR);
      assert.strictEqual(gR.find(mm.uid).id, 'l61_aux_ward');
      gR.endTurn(0);
      assert.strictEqual(gR.find(mm.uid).id, 'c24_029', 'Revierte en la limpieza');

      // También copia criatura (pasa a ser criatura), encantamiento o tierra y revierte en limpieza
      const mm2 = gR.find(mm.uid);
      const fi = addPerm(gR, 0, 'c24_018');
      addLands(gR, 0, 'mtg_island', 2);
      gR.endTurn(1);
      assert(gR.useAbility(0, mm2, 0, fi.uid));
      flush(gR);
      assert(gR.isCreature(mm2) && mm2.id === 'c24_018');
      gR.endTurn(0);
      assert.strictEqual(gR.find(mm.uid).id, 'c24_029');
      assert(!gR.isCreature(gR.find(mm.uid)));
    }
  },
  {
    id: 'c24_031',
    name: 'Moonlit Meditation: reemplaza primer lote de fichas (incl. copyAttacking) por copias del permanente encantado y SBA',
    fn() {
      // 1) Legalidad, reemplazo estándar y límite de 1 vez por turno
      const g = duel(['c24_031']);
      const fi = addPerm(g, 0, 'c24_018');
      const land = addLands(g, 0, 'mtg_island', 3)[0];
      const opp = addPerm(g, 1, 'c24_018');
      const legals = g.legal(0, C.c24_031, 0, []);
      assert(legals.includes(fi.uid) && !legals.includes(land.uid) && !legals.includes(opp.uid));
      assert(g.play(0, g.P(0).hand[0].uid, [fi.uid]));
      flush(g);
      g.enter(0, mkCard('c24_032', 0), {});
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'cp24_moon');
      pick(g, 0);
      flush(g);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24_018' && c.token).length, 4);
      assert.strictEqual(g.P(0).field.filter(c => c.id === 'c24t_myr11').length, 0);
      // 2.º lote mismo turno no reemplaza
      g.enter(0, mkCard('c24_032', 0), {});
      flush(g);
      assert(!g.s.pending && g.P(0).field.filter(c => c.id === 'c24t_myr11').length === 4);

      // 2) Reemplaza también copyAttacking (Living Laser al atacar con descarte)
      const g2 = duel(['c24_031', 'mtg_mountain']);
      const fi2 = addPerm(g2, 0, 'c24_018');
      addLands(g2, 0, 'mtg_island', 3);
      assert(g2.play(0, g2.P(0).hand[0].uid, [fi2.uid]));
      flush(g2);
      const ll = addPerm(g2, 0, 'c1_051');
      assert(g2.discard(0, g2.P(0).hand[0].uid, true));
      assert(g2.declareAttackers(0, [ll.uid]));
      flush(g2);
      assert(g2.s.pending && g2.s.pending.action.kind === 'cp24_moon', 'Moonlit Meditation debe ofrecer reemplazar copyAttacking');
      pick(g2, 0);
      flush(g2);
      assert.strictEqual(g2.P(0).field.filter(c => c.id === 'c24_018' && c.token).length, 1);
      g2.declareBlockers(1, {});
      g2.combatDamage();

      // 3) SBA si el permanente encantado deja de ser criatura/artefacto
      land.cpCreatureTurn = g2.s.turn;
      const aura2 = g2.enter(0, mkCard('c24_031', 0), {});
      aura2.attached = { uid: land.uid, instance: land.instance };
      g2.endTurn(0);
      assert(!g2.P(0).field.some(c => c.uid === aura2.uid));
    }
  },
  {
    id: 'c24_032',
    name: 'Myr Battlesphere: ETB 4 Myr 1/1, girar X al atacar para +X/+0 y X daños aun si Battlesphere deja el campo',
    fn() {
      const g = duel();
      const mb = g.enter(0, mkCard('c24_032', 0), {});
      mb.sick = false;
      flush(g);
      const myrs = g.P(0).field.filter(c => c.id === 'c24t_myr11');
      assert.strictEqual(myrs.length, 4);
      assert(myrs.every(m => g.stats(m).p === 1 && g.stats(m).t === 1 && g.permanentType(m, 'artifact') && g.hasType(m, 'Myr')));
      assert(g.declareAttackers(0, [mb.uid]));
      flush(g);
      // Aunque Battlesphere muera antes de resolver el disparador, girar X Myr no debe fallar y debe hacer X daños
      g.die([mb]);
      pick(g, 0);
      pick(g, 0);
      pick(g, ch => ch.value === null);
      flush(g);
      assert.strictEqual(g.P(1).life, 38, 'Debe hacer 2 daños al jugador defensor aunque Battlesphere haya muerto');
      assert.strictEqual(myrs.filter(m => m.tapped).length, 2);

      // Caso normal en campo: +X/+0 EOT y X daños
      const g2 = duel();
      const mb2 = g2.enter(0, mkCard('c24_032', 0), {});
      mb2.sick = false;
      flush(g2);
      assert(g2.declareAttackers(0, [mb2.uid]));
      flush(g2);
      pick(g2, 0); pick(g2, 0); pick(g2, 0);
      pick(g2, ch => ch.value === null);
      flush(g2);
      assert.strictEqual(g2.stats(mb2).p, 7);
      assert.strictEqual(g2.P(1).life, 37);
    }
  },
  {
    id: 'c24_035',
    name: 'Planet Killer: vuelo, indestructible, mustattack y +1/+1 por cada tierra del jugador dañado en combate',
    fn() {
      const g = duel();
      const pk = addPerm(g, 0, 'c24_035');
      addLands(g, 0, 'mtg_island', 1);
      addLands(g, 1, 'mtg_mountain', 3);
      assert(g.kw(pk, 'flying') && g.kw(pk, 'indestructible') && g.kw(pk, 'mustattack'));
      assert(g.declareAttackers(0, []));
      assert((g.s.attackers || []).includes(pk.uid));
      g.declareBlockers(1, {});
      g.combatDamage();
      flush(g);
      assert.strictEqual(pk.counters, 3, 'Debe ganar +1/+1 por cada tierra del jugador dañado (3)');
      assert.strictEqual(g.stats(pk).p, 12);
      g.damageToPlayer(1, 4, 0, pk); // daño no de combate no dispara
      flush(g);
      assert.strictEqual(pk.counters, 3);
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
    console.log('PASS 061 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 061 completado:', passed, 'pruebas');
}

module.exports = TESTS;
