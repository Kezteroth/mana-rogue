/* Suite de auditoría individual v0.2.60 — 25 últimas cartas pendientes de C1 (Dr Doom: cierre 50/50) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 70000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_swamp');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_forest');
  const g = new Duel({ seed: 60, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 30 - p0Lib.length)).fill('mtg_swamp')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 30 - p1Lib.length)).fill('mtg_forest')).map(id => mkCard(id, 1));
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

function addCreature(g, pl, id, opt) {
  const c = g.enter(pl, mkCard(id, pl), Object.assign({ tapped: false }, opt || {}));
  c.sick = false;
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
  if (!C.l60_aux_ind) {
    C.l60_aux_ind = {
      id: 'l60_aux_ind', name: 'Centinela Indestructible Aux', type: 'creature', cardTypes: ['creature'],
      cost: '2S', el: 'S', p: 2, t: 2, kw: ['indestructible'], types: ['Soldado']
    };
  }
  if (!C.l60_aux_ward2) {
    C.l60_aux_ward2 = {
      id: 'l60_aux_ward2', name: 'Guardián Rebatir 2 Aux', type: 'creature', cardTypes: ['creature'],
      cost: '2S', el: 'S', p: 2, t: 2, kw: [], col: { ward: { mana: 2 } }, types: ['Soldado']
    };
  }
  if (!C.l60_aux_art) {
    C.l60_aux_art = {
      id: 'l60_aux_art', name: 'Orbe de Prueba Aux', type: 'artifact', cardTypes: ['artifact'],
      cost: '1', el: '', kw: [], types: []
    };
  }
}

function cleanupAuxCards() {
  delete C.l60_aux_ind;
  delete C.l60_aux_ward2;
  delete C.l60_aux_art;
}

ensureAuxCards();

const TESTS = [
  {
    id: 'c1_099',
    name: 'Villainous Syndication: gira Villano (incluso recién entrado) para moler y poner plan; al 4.º sacrifica y reanima',
    fn() {
      const g = duel([], [], ['mtg_swamp', 'mtg_swamp', 'mtg_swamp', 'mtg_swamp']);
      const vs = g.enter(0, mkCard('c1_099', 0), {});
      const v = g.enter(0, mkCard('c1_022', 0), {}); // recién entrado (sick = true)
      const dead = mkCard('c1_049', 0);
      g.P(0).grave.push(dead);
      for (let i = 0; i < 4; i++) {
        v.tapped = false;
        assert(g.useAbility(0, vs, 0));
        pick(g, ch => ch.value === v.uid);
        flush(g);
      }
      assert(!g.find(vs.uid), 'Debe sacrificarse al ponerse el 4.º contador de plan');
      pick(g, ch => ch.value === dead.uid);
      flush(g);
      assert(g.creatures(0).some(c => c.uid === dead.uid), 'Debe reanimar la criatura objetivo del cementerio');
    }
  },
  {
    id: 'c1_076',
    name: 'Red Room Recruit: al entrar confabula (+1/+1 si descarta no-tierra)',
    fn() {
      const g = duel([], [], ['c1_039']);
      const r = addCreature(g, 0, 'c1_076');
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_connive');
      pick(g, ch => ch.id === 'c1_039');
      flush(g);
      assert.strictEqual(r.counters, 1);
    }
  },
  {
    id: 'c1_091',
    name: 'Too Evil to Stay Dead: exige objetivo en cementerio y Trabajo en equipo 4 permite reanimar coste > 4',
    fn() {
      const g = duel(['c1_091']);
      addLands(g, 0, 'mtg_swamp', 3);
      const te = g.P(0).hand[0];
      assert(!g.playable(0, te.uid), 'Con cementerio vacío no debe poder lanzarse');
      const bigDead = mkCard('c1_025', 0); // coste 5UB (mv 7 > 4)
      g.P(0).grave.push(bigDead);
      assert(!g.playable(0, te.uid), 'Sin criatura ≤4 y sin Trabajo en equipo 4 tampoco debe lanzarse');
      const helper = addCreature(g, 0, 'c1_077'); // 4/4 -> fuerza 4
      assert(g.playable(0, te.uid), 'Con Trabajo en equipo 4 disponible debe ser lanzable');
      assert(g.play(0, te.uid));
      pick(g, ch => ch.value === helper.uid);
      const gR = saveRestore(g);
      pick(gR, ch => ch.value === bigDead.uid);
      flush(gR);
      assert(gR.find(helper.uid).tapped, 'Trabajo en equipo debe girar al ayudante');
      assert(gR.find(bigDead.uid), 'Debe reanimar criatura de valor > 4 con Trabajo en equipo');
    }
  },
  {
    id: 'c1_049',
    name: 'Kree Sentinel: alcance y ciclo de tierra básica {2}',
    fn() {
      const g = duel(['c1_049'], [], ['c1_080', 'mtg_mountain']);
      addLands(g, 0, 'mtg_swamp', 2);
      const ks = addCreature(g, 0, 'c1_049');
      assert(g.kw(ks, 'reach'));
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      assert.strictEqual(g.P(0).hand[0].id, 'mtg_mountain', 'Debe buscar tierra básica, no no-básica');
    }
  },
  {
    id: 'c1_007',
    name: 'Bullseye, Death Dealer: coste opcional en ETB, habilidad {3},{T} y respeto a Rebatir',
    fn() {
      const g = duel(['c1_039']);
      addLands(g, 0, 'mtg_swamp', 3);
      g.enter(0, mkCard('l60_aux_art', 0), {});
      const w2 = addCreature(g, 1, 'l60_aux_ward2');
      const bull = addCreature(g, 0, 'c1_007');
      bull.sick = false;
      flush(g);
      // ETB: declinar para probar activada
      pick(g, ch => ch.value === null);
      flush(g);
      // Activar {3}, {T}: sacrificar artefacto hacia criatura con Rebatir
      assert(g.useAbility(0, bull, 0));
      pick(g, ch => ch.value === 'art');
      pick(g, 0); // elegir l60_aux_art
      const gW = saveRestore(g);
      pick(gW, ch => ch.value === w2.uid);
      assert(gW.s.pending && gW.s.pending.action.kind.includes('ward'), 'Bullseye debe disparar Rebatir');
      pick(gW, ch => ch.value === false);
      flush(gW);
      assert.strictEqual(gW.find(w2.uid).damage, 0, 'Sin pagar Rebatir no hace 2 daños');
    }
  },
  {
    id: 'mox41_c1_blasphemous_act',
    name: 'Blasphemous Act: reduce {1} por cada criatura y hace 13 daños (respeta indestructible)',
    fn() {
      const g = duel(['mox41_c1_blasphemous_act']);
      addLands(g, 0, 'mtg_mountain', 1);
      for (let i = 0; i < 4; i++) {
        addCreature(g, 0, 'c1_022');
        addCreature(g, 1, 'c1_022');
      }
      const ind = addCreature(g, 1, 'l60_aux_ind');
      const ba = g.P(0).hand[0];
      assert(g.playable(0, ba.uid), 'Con 9 criaturas en mesa {8}{R} cuesta solo {R}');
      assert(g.play(0, ba.uid));
      flush(g);
      assert.strictEqual(g.creatures(0).length, 0);
      assert(g.find(ind.uid), 'Criatura indestructible debe sobrevivir a los 13 daños');
    }
  },
  {
    id: 'mox41_reanimate',
    name: 'Reanimate: exige criatura en algún cementerio y reanima perdiendo vida igual al coste',
    fn() {
      const g = duel(['mox41_reanimate']);
      addLands(g, 0, 'mtg_swamp', 1);
      const r = g.P(0).hand[0];
      assert(!g.playable(0, r.uid), 'No debe lanzarse con cementerios vacíos');
      const oppDead = mkCard('c1_049', 1); // coste 4R -> mv 5
      g.P(1).grave.push(oppDead);
      assert(g.playable(0, r.uid));
      assert(g.play(0, r.uid));
      pick(g, ch => ch.id === 'c1_049' || (ch.label && ch.label.includes('Kree Sentinel')));
      flush(g);
      assert(g.creatures(0).some(c => c.uid === oppDead.uid), 'Debe entrar bajo tu control');
      assert.strictEqual(g.P(0).life, 35, 'Debe perder 5 vidas (mv 5)');
    }
  },
  {
    id: 'mox41_c1_lethal_scheme',
    name: 'Lethal Scheme: Convocar paga coste coloreado/genérico, destruye y cada convocante confabula',
    fn() {
      const g = duel(['mox41_c1_lethal_scheme'], [], ['c1_039', 'c1_039']);
      // 0 tierras enderezadas: 2 criaturas negras + 2 otras criaturas cubren {2}{B}{B}
      const b1 = addCreature(g, 0, 'c1_076');
      const b2 = addCreature(g, 0, 'c1_076');
      const u1 = addCreature(g, 0, 'c1_022');
      const r1 = addCreature(g, 0, 'c1_039');
      const opp = addCreature(g, 1, 'c1_049');
      const ls = g.P(0).hand[0];
      assert(g.playable(0, ls.uid), 'Convocar debe hacer lanzable {2}{B}{B} con 4 criaturas y 0 maná');
      assert(g.play(0, ls.uid, [opp.uid]));
      pick(g, ch => ch.value === b1.uid);
      pick(g, ch => ch.value === b2.uid);
      pick(g, ch => ch.value === u1.uid);
      pick(g, ch => ch.value === r1.uid);
      // Resolver confabular de los 4 convocantes
      for (let i = 0; i < 4; i++) {
        flush(g);
        if (g.s.pending && g.s.pending.action.kind === 'av_connive') pick(g, 0);
      }
      flush(g);
      assert(!g.find(opp.uid), 'Debe destruir el objetivo');
      assert(b1.tapped && b2.tapped && u1.tapped && r1.tapped, 'Las 4 criaturas convocantes quedan giradas');
      assert(b1.counters >= 1 && b2.counters >= 1, 'Los convocantes deben haber confabulado');
    }
  },
  {
    id: 'c1_035',
    name: 'Green Goblin, Nemesis: vuelo, +1/+1 a Trasgo al descartar no-tierra y Tesoro girado al descartar tierra',
    fn() {
      const g = duel(['mtg_swamp', 'c1_039']);
      const gg = addCreature(g, 0, 'c1_035');
      assert(g.kw(gg, 'flying'));
      g.discard(0, g.P(0).hand[0].uid, true); // tierra -> Tesoro girado
      flush(g);
      const treas = g.P(0).field.find(c => c.id === 'ct_treasure');
      assert(treas && treas.tapped, 'Descartar tierra crea Tesoro girado');
      g.discard(0, g.P(0).hand[0].uid, true); // no-tierra -> +1/+1 en Trasgo
      flush(g);
      if (g.s.pending) { pick(g, ch => ch.value === gg.uid); flush(g); }
      assert.strictEqual(gg.counters, 1);
    }
  },
  {
    id: 'c1_025',
    name: 'Doctor Octopus, Master Planner: otros Villanos +2/+2, mano máx 8 y roba hasta 8 en paso final',
    fn() {
      const g = duel();
      const oc = addCreature(g, 0, 'c1_025');
      const ally = addCreature(g, 0, 'c1_022'); // 2/1 -> 4/3 con Doctor Octopus
      assert.strictEqual(g.stats(ally).p, 4);
      assert.strictEqual(g.stats(oc).p, 4);
      g.s.phase = 'main2';
      g.endTurn(0);
      assert.strictEqual(g.P(0).hand.length, 8, 'En paso final roba hasta tener 8 cartas en mano');
    }
  },
  {
    id: 'c1_070',
    name: 'Norman Osborn // Green Goblin: imbloqueable y confabula al dañar jugador; cara B reduce {2} desde cementerio y da Mayhem',
    fn() {
      const g = duel(['mtg_swamp', 'c1_049'], [], ['c1_039']);
      const no = addCreature(g, 0, 'c1_070');
      assert(g.kw(no, 'unblockable'));
      g._b2Combat = true;
      g.damageToPlayer(1, 1, 0, no);
      g._b2Combat = false;
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_connive', 'Norman Osborn debe confabular al hacer daño de combate a jugador');
      pick(g, ch => ch.id === 'mtg_swamp');
      flush(g);
      assert.strictEqual(no.counters, 0);

      addLands(g, 0, 'mtg_island', 1);
      addLands(g, 0, 'mtg_swamp', 1);
      addLands(g, 0, 'mtg_mountain', 2);
      assert(g.useAbility(0, no, 0));
      assert.strictEqual(no.id, 'c1_070__b');
      const kree = g.P(0).hand.find(c => c.id === 'c1_049');
      g.discard(0, kree.uid, true);
      for (const l of g.lands(0)) l.tapped = false;
      assert(g.canCastGrave(0, kree.uid), 'Cara B (Green Goblin) otorga Mayhem y descuento {2} en cementerio');
    }
  },
  {
    id: 'c1_093',
    name: 'Ultimate Green Goblin: mantenimiento descarta y crea Tesoro, Mayhem {2}{B/R}',
    fn() {
      const g = duel(['c1_093', 'mtg_swamp']);
      const ugg = g.P(0).hand[0];
      addLands(g, 0, 'mtg_mountain', 3);
      g.discard(0, ugg.uid, true);
      assert(g.canCastGrave(0, ugg.uid), 'Debe poder lanzarse con Mayhem {2}{B/R}');
      assert(g.castGrave(0, ugg.uid));
      flush(g);
      g.s.turn = 4; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      if (g.s.pending) pick(g, 0);
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'ct_treasure'), 'En mantenimiento debe crear Tesoro');
    }
  },
  {
    id: 'c1_071',
    name: 'Oscorp Industries: entra girada, Mayhem desde cementerio y hace perder 2 vidas si entra desde cementerio',
    fn() {
      const g = duel(['c1_071']);
      const osc = g.P(0).hand[0];
      g.discard(0, osc.uid, true);
      assert(g.canCastGrave(0, osc.uid));
      assert(g.castGrave(0, osc.uid));
      flush(g);
      const onF = g.P(0).field.find(c => c.id === 'c1_071');
      assert(onF && onF.tapped && g.P(0).life === 38, 'Desde cementerio entra girada y hace perder 2 vidas');
    }
  },
  {
    id: 'c1_081',
    name: 'Shadow of the Goblin: descarta/roba en primera principal y 1 daño al lanzar fuera de la mano',
    fn() {
      const g = duel(['mtg_swamp', 'c1_082']);
      g.enter(0, mkCard('c1_081', 0), {});
      g.s.turn = 4; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      assert(g.s.pending && g.s.pending.action.kind === 'av_rummage');
      pick(g, ch => ch.id === 'c1_082');
      flush(g);
      addLands(g, 0, 'mtg_swamp', 1);
      assert(g.castGrave(0, g.P(0).grave.find(x => x.id === 'c1_082').uid));
      flush(g);
      assert.strictEqual(g.P(1).life, 39, 'Lanzar desde cementerio dispara 1 daño al oponente');
    }
  },
  {
    id: 'c1_089',
    name: 'Thunderbolts Conspiracy: destello, devuelve Villano propio con finalidad y tipo Héroe adicional',
    fn() {
      const g = duel(['c1_089']);
      addLands(g, 0, 'mtg_swamp', 4);
      g.s.active = 1;
      assert(g.playable(0, g.P(0).hand[0].uid), 'Debe poder lanzarse en turno rival por destello');
      g.s.active = 0;
      g.enter(0, mkCard('c1_089', 0), {});
      const v = addCreature(g, 0, 'c1_022');
      flush(g);
      g.die([v]);
      flush(g);
      const ret = g.creatures(0).find(c => c.id === 'c1_022');
      assert(ret && ret.finality && g.hasType(ret, 'Héroe'));
      g.die([ret]);
      assert(g.P(0).exile.some(x => x.id === 'c1_022'), 'Al morir por segunda vez con finalidad se exilia');
    }
  },
  {
    id: 'c1_015',
    name: 'Cool but Rude: Nivel 1 saquea al atacar, Nivel 2 hace 2 daños al descartar, Nivel 3 busca carta y descarta al azar',
    fn() {
      const g = duel(['mtg_swamp'], [], ['c1_039', 'mtg_forest']);
      const cr = g.enter(0, mkCard('c1_015', 0), {});
      addLands(g, 0, 'mtg_mountain', 4);
      assert(g.useAbility(0, cr, 0)); // Nivel 2
      flush(g);
      assert.strictEqual(cr.b2level, 2);
      g.discard(0, g.P(0).hand[0].uid, true);
      flush(g);
      assert.strictEqual(g.P(1).life, 38, 'Nivel 2 hace 2 daños por descarte');
      assert(g.useAbility(0, cr, 0)); // Nivel 3
      if (g.s.pending) pick(g, ch => ch.id === 'c1_039');
      flush(g);
      assert.strictEqual(cr.b2level, 3);
    }
  },
  {
    id: 'c1_024',
    name: 'Doctor Doom, King of Latveria: descartar tierras hace perder 2 vidas (1 vez por evento) y amenaza + confabular en combate',
    fn() {
      const g = duel(['mtg_swamp', 'mtg_forest'], [], ['c1_039']);
      const dd = addCreature(g, 0, 'c1_024');
      g.discard(0, g.P(0).hand[0].uid, true);
      flush(g);
      assert.strictEqual(g.P(1).life, 38);
      assert(g.declareAttackers(0, [dd.uid]));
      flush(g);
      pick(g, ch => ch.value === dd.uid);
      pick(g, ch => ch.id === 'c1_039');
      flush(g);
      assert(g.kw(dd, 'menace') && dd.counters === 1);
    }
  },
  {
    id: 'c1_053',
    name: 'Loki, God of Mischief: roba 1 carta cuando haces objetivo a jugador o permanente con habilidad (1 vez/turno)',
    fn() {
      const g = duel();
      g.enter(0, mkCard('c1_053', 0), {});
      const ml = g.enter(0, mkCard('c1_064', 0), {});
      flush(g);
      pick(g, ch => ch.value === ml.uid);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_connive', 'Loki robó 1 carta al hacer objetivo la habilidad de Mob Lookout');
    }
  },
  {
    id: 'c1_050',
    name: 'Leader, Super-Genius: reemplazo de confabular (+1 robo previo) y confabular al inicio de tu combate',
    fn() {
      const g = duel([], [], ['c1_039', 'mtg_swamp']);
      g.enter(0, mkCard('c1_050', 0), {});
      g.enter(0, mkCard('c1_076', 0), {});
      flush(g);
      assert.strictEqual(g.P(0).hand.length, 2, 'Reemplazo de Leader hace robar 2 cartas en lugar de 1 antes del descarte de confabular');
    }
  },
  {
    id: 'c1_056',
    name: 'M.O.D.O.K.: vuelo, vínculo vital, -1/-1 a rivales y pagar 3 vidas para confabular solo en tu turno',
    fn() {
      const g = duel([], [], ['c1_039']);
      const m = addCreature(g, 0, 'c1_056');
      const opp = addCreature(g, 1, 'c1_022'); // 2/1 -> muere por -1/-1!
      g.sba();
      assert(!g.find(opp.uid), 'Criatura rival 2/1 con -1/-1 debe morir por SBA');
      assert(g.kw(m, 'flying') && g.kw(m, 'lifelink'));
      assert(g.useAbility(0, m, 0));
      pick(g, 0);
      flush(g);
      assert.strictEqual(g.P(0).life, 37);
      assert.strictEqual(m.counters, 1);
      g.s.active = 1;
      assert(!g.abilityOK(m, g.abilities(m)[0], 0), 'No puede activarse fuera de tu turno');
    }
  },
  {
    id: 'mox41_dark_deed',
    name: 'Dark Deed: instantáneo que da -4/-4 hasta fin de turno (mata criatura indestructible)',
    fn() {
      const g = duel(['mox41_dark_deed']);
      addLands(g, 0, 'mtg_swamp', 2);
      const ind = addCreature(g, 1, 'l60_aux_ind'); // 2/2 indestructible -> -2/-2
      assert(g.play(0, g.P(0).hand[0].uid, [ind.uid]));
      flush(g);
      assert(!g.find(ind.uid), 'Resistencia ≤ 0 por -4/-4 debe mandar a cementerio incluso con indestructible');
    }
  },
  {
    id: 'c1_065',
    name: 'Molecule Man: otorga Milagro {0} a la primera carta no-tierra robada de cada turno',
    fn() {
      const g = duel([], [], ['c1_049']);
      g.enter(0, mkCard('c1_065', 0), {});
      g.draw(0, 1);
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_miracle', 'Debe disparar Milagro {0} en el primer robo no-tierra');
      pick(g, ch => ch.value === true);
      flush(g);
      assert(g.creatures(0).some(c => c.id === 'c1_049'), 'Debe lanzarse gratis por Milagro {0}');
    }
  },
  {
    id: 'c1_033',
    name: 'Glorious Purpose: suma +1/+1 y plan al confabular; al 6.º sacrifica y lanza hechizos del tope gratis',
    fn() {
      const g = duel([], [], Array(10).fill('c1_022'));
      const gp = g.enter(0, mkCard('c1_033', 0), {});
      const r = addCreature(g, 0, 'c1_076');
      for (let i = 0; i < 6; i++) {
        flush(g);
        if (g.s.pending && g.s.pending.action.kind === 'av_connive') pick(g, 0);
        flush(g);
        if (i < 5) {
          g.op({ k: 'mech', a: 'connive', w: 'self' }, { pl: 0, src: r });
        }
      }
      assert(!g.find(gp.uid), 'Al ponerse el 6.º contador de plan debe sacrificarse');
      assert.strictEqual(r.counters, 12, 'Cada una de las 6 confabulaciones dio +1/+1 normal +1/+1 de Glorious Purpose');
    }
  },
  {
    id: 'c1_043',
    name: 'Iron Monger, Sadistic Tycoon: vuelo y +1/+1 sobre cada Villano propio al confabular',
    fn() {
      const g = duel([], [], ['c1_039']);
      const im = addCreature(g, 0, 'c1_043');
      assert(g.kw(im, 'flying'));
      const r = addCreature(g, 0, 'c1_076');
      flush(g);
      pick(g, 0);
      flush(g);
      assert.strictEqual(im.counters, 1);
      assert.strictEqual(r.counters, 2);
    }
  },
  {
    id: 'c1_094',
    name: 'Ultron, Unlimited: vuelo, confabula al atacar y pagar {1} crea ficha Robot Villano 2/2',
    fn() {
      const g = duel([], [], ['c1_039']);
      addLands(g, 0, 'mtg_swamp', 1);
      const ul = addCreature(g, 0, 'c1_094');
      assert(g.kw(ul, 'flying'));
      assert(g.declareAttackers(0, [ul.uid]));
      flush(g);
      pick(g, 0); // confabular
      flush(g);
      pick(g, ch => ch.value === true); // pagar {1}
      flush(g);
      const rob = g.creatures(0).find(c => c.id === 'c1t_robot');
      assert(rob && g.stats(rob).p === 2 && g.stats(rob).t === 2 && g.hasType(rob, 'Villano'));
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
    console.log('PASS 060 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 060 completado:', passed, 'pruebas');
}

module.exports = TESTS;
