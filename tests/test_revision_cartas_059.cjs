/* Suite de auditoría individual v0.2.59 — 8 últimas cartas de C22 + 17 primeras pendientes de C1 */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 60000;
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
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_forest');
  const g = new Duel({ seed: 59, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 30 - p0Lib.length)).fill('mtg_forest')).map(id => mkCard(id, 0));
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
  if (!C.l59_aux_ind_art) {
    C.l59_aux_ind_art = {
      id: 'l59_aux_ind_art', name: 'Reliquia Indestructible Aux', type: 'artifact', cardTypes: ['artifact'],
      cost: '2', el: '', kw: ['indestructible'], types: []
    };
  }
  if (!C.l59_aux_ward2) {
    C.l59_aux_ward2 = {
      id: 'l59_aux_ward2', name: 'Guardián Rebatir 2 Aux', type: 'creature', cardTypes: ['creature'],
      cost: '2S', el: 'S', p: 2, t: 2, kw: [], col: { ward: { mana: 2 } }, types: ['Soldado']
    };
  }
  if (!C.l59_aux_red_sorc) {
    C.l59_aux_red_sorc = {
      id: 'l59_aux_red_sorc', name: 'Conjuro Rojo Aux', type: 'sorcery', cardTypes: ['sorcery'],
      cost: '1F', el: 'F', fx: []
    };
  }
}

function cleanupAuxCards() {
  delete C.l59_aux_ind_art;
  delete C.l59_aux_ward2;
  delete C.l59_aux_red_sorc;
}

ensureAuxCards();

const TESTS = [
  /* ── C22 (8 últimas cartas) ── */
  {
    id: 'c22_gratuitous_violence',
    name: 'Gratuitous Violence: duplica daño de tus criaturas, no de no-criaturas',
    fn() {
      const g = duel();
      const gv = g.enter(0, mkCard('c22_gratuitous_violence', 0), {});
      const own = addCreature(g, 0, 'c1_022'); // 2/1
      const opp = addCreature(g, 1, 'c22_professor_hulk'); // 6/6
      g.hurt(opp, 2, false, 0, own);
      assert.strictEqual(opp.damage, 4, 'Daño de criatura propia debe duplicarse (2->4)');
      g.damageToPlayer(1, 3, 0, own);
      assert.strictEqual(g.P(1).life, 34, 'Daño de criatura a jugador debe duplicarse (3->6)');
      g.hurt(opp, 1, false, 0, gv);
      assert.strictEqual(opp.damage, 5, 'Daño de fuente no criatura no debe duplicarse');
    }
  },
  {
    id: 'c22_unnatural_growth',
    name: 'Unnatural Growth: duplica F/R de tus criaturas al inicio de CADA combate (incluso rival)',
    fn() {
      const g = duel();
      g.enter(0, mkCard('c22_unnatural_growth', 0), {});
      const own = addCreature(g, 0, 'c1_022'); // 2/1
      const opp = addCreature(g, 1, 'c1_022');
      // Combate del rival (turno del jugador 1)
      g.s.active = 1;
      g.s.phase = 'main1';
      assert(g.declareAttackers(1, [opp.uid]));
      flush(g);
      assert.strictEqual(g.stats(own).p, 4, 'Debe duplicar fuerza incluso al inicio del combate del rival (2->4)');
      assert.strictEqual(g.stats(own).t, 2, 'Debe duplicar resistencia incluso en combate del rival (1->2)');
    }
  },
  {
    id: 'c22_world_war_hulk',
    name: 'World War Hulk: I criatura F/V gratis, II y III con selección real de objetivo propio',
    fn() {
      const g = duel(['c22_hulk_always_angry']);
      const a1 = addCreature(g, 0, 'c1_022');
      const a2 = addCreature(g, 0, 'c1_039');
      g.enter(0, mkCard('c22_world_war_hulk', 0), {});
      flush(g);
      const bigRed = g.P(0).hand[0];
      assert(g.playable(0, bigRed.uid), 'Capítulo I debe permitir lanzar criatura F/V sin pagar maná');
      assert(g.play(0, bigRed.uid));
      flush(g);

      // Capítulo II: pide objetivo entre múltiples criaturas propias
      g.s.turn = 4; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      assert(g.s.pending && g.s.pending.choices.length >= 2, 'Capítulo II debe pedir elegir criatura objetivo');
      pick(g, ch => ch.value === a1.uid);
      flush(g);
      assert.strictEqual(a1.counters, 3, 'Capítulo II debe poner 3 +1/+1 en el objetivo elegido');

      // Capítulo III: pide objetivo, duplica F/R y otorga arrollar hasta EOT
      g.s.turn = 6; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      assert(g.s.pending && g.s.pending.choices.length >= 2, 'Capítulo III debe pedir objetivo');
      pick(g, ch => ch.value === a2.uid);
      flush(g);
      assert.strictEqual(g.stats(a2).p, 2);
      assert(g.kw(a2, 'trample'));
    }
  },
  {
    id: 'c22_hulk_always_angry',
    name: 'Hulk, Always Angry: arrollar, ataca cada combate y destruye todos los artefactos salvo indestructibles',
    fn() {
      const g = duel();
      const ind = g.enter(1, mkCard('l59_aux_ind_art', 1), {});
      const art = g.enter(1, mkCard('c22_the_earth_crystal', 1), {});
      const h = addCreature(g, 0, 'c22_hulk_always_angry');
      flush(g);
      assert(g.kw(h, 'trample') && g.kw(h, 'mustattack'));
      assert(!g.find(art.uid), 'Artefacto normal debe destruirse al entrar Hulk');
      assert(g.find(ind.uid), 'Artefacto indestructible no debe destruirse');
    }
  },
  {
    id: 'c22_bruce_banner',
    name: 'Bruce Banner // The Incredible Hulk: {X}{X},{T} roba X, transformación DFC y Enrage con combate extra',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_forest', 4); // permite X = 2 (coste {4})
      const bb = addCreature(g, 0, 'c22_bruce_banner');
      assert(g.useAbility(0, bb, 0));
      pick(g, ch => ch.value === 2);
      flush(g);
      assert(bb.tapped && g.P(0).hand.length === 2, 'Bruce Banner {X}{X},{T} debe robar X=2 cartas');

      // Transformación pagando {2}{R}{R}{G}{G}
      bb.tapped = false;
      addLands(g, 0, 'mtg_mountain', 2);
      addLands(g, 0, 'mtg_forest', 4);
      assert(g.useAbility(0, bb, 1));
      flush(g);
      assert.strictEqual(bb.id, 'c22_bruce_banner__b');

      // Al atacar y recibir daño: +1/+1, se endereza y concede fase de combate adicional real
      assert(g.declareAttackers(0, [bb.uid]));
      assert(bb.tapped);
      g.hurt(bb, 2, false, 1, null);
      flush(g);
      assert.strictEqual(bb.counters, 1);
      assert(!bb.tapped, 'The Incredible Hulk debe enderezarse al enfurecer mientras ataca');
      assert(g.declareBlockers(1, {}));
      assert(g.combatDamage());
      assert.strictEqual(g.s.phase, 'main1', 'Debe volver a main1 para permitir la fase de combate adicional');
      assert(g.declareAttackers(0, [bb.uid]), 'Debe poder atacar en el combate adicional');
    }
  },
  {
    id: 'c22_wolverine_best_there_is',
    name: 'Wolverine, Best There Is: doble daño, regeneración quita de combate/daño y +1/+1 al paso final',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_forest', 2);
      const w = addCreature(g, 0, 'c22_wolverine_best_there_is'); // 2/2 -> inflige 4
      const blk = addCreature(g, 1, 'c22_hulk_brutal_brawler'); // 4/4
      assert(g.useAbility(0, w, 0), 'Debe activar {1}{G}: Regenerar');
      flush(g);
      assert(g.declareAttackers(0, [w.uid]));
      assert(g.declareBlockers(1, { [w.uid]: [blk.uid] }));
      assert(g.combatDamage());
      assert(g.find(w.uid), 'Wolverine debe sobrevivir tras regenerarse');
      assert(!g.find(blk.uid), 'El daño doble de Wolverine (4) debe destruir al bloqueador 4/4');
      assert(w.tapped && w.damage === 0, 'Regenerar debe dejarlo girado y sin daño');
      g.endTurn(0);
      assert.strictEqual(w.counters, 1, 'Al inicio del paso final gana +1/+1 tras dañar a otra criatura');
    }
  },
  {
    id: 'c22_hulk_brutal_brawler',
    name: 'Hulk, Brutal Brawler: ataca cada combate y encola disparo en pila poniendo +1/+1 en cada otra criatura',
    fn() {
      const g = duel();
      const h = addCreature(g, 0, 'c22_hulk_brutal_brawler');
      const ally = addCreature(g, 0, 'c1_022');
      const origFlush = g.flush;
      g.flush = () => {};
      assert(g.declareAttackers(0, [h.uid]));
      assert(g.q.length >= 1, 'El disparo de ataque debe encolarse en la pila');
      assert.strictEqual(ally.counters, 0);
      g.flush = origFlush;
      flush(g);
      assert.strictEqual(ally.counters, 1, 'Debe poner +1/+1 en cada otra criatura propia');
      assert.strictEqual(h.counters, 0, 'No debe ponerse contador a sí mismo');
    }
  },
  {
    id: 'c22_earth_s_mightiest_heroes',
    name: "Earth's Mightiest Heroes: Teamwork 5 opcional y selección de 1 vs varias criaturas reveladas",
    fn() {
      const lib = ['c1_022', 'c1_039', 'mtg_forest', 'mtg_forest', 'mtg_forest', 'mtg_forest', 'mtg_forest', 'mtg_forest'];
      const g = duel(['c22_earth_s_mightiest_heroes'], [], lib, []);
      addLands(g, 0, 'mtg_forest', 6);
      const big = addCreature(g, 0, 'c22_professor_hulk'); // F=6 >= 5
      assert(g.play(0, g.P(0).hand[0].uid));
      // Elegir girar big para Teamwork 5
      pick(g, ch => ch.value === big.uid);
      const gRest = saveRestore(g);
      // Con Teamwork: poner todas las criaturas reveladas (c1_022 y c1_039)
      pick(gRest, ch => ch.value === 'all');
      flush(gRest);
      assert(gRest.find(big.uid).tapped, 'Teamwork 5 debe girar la criatura');
      assert(gRest.creatures(0).some(c => c.id === 'c1_022'));
      assert(gRest.creatures(0).some(c => c.id === 'c1_039'));
    }
  },

  /* ── C1 (17 primeras cartas pendientes) ── */
  {
    id: 'c1_030',
    name: 'Feast of Sanity: al descartar hace 1 daño y gana 1 vida, respetando Rebatir',
    fn() {
      const g = duel(['mtg_swamp']);
      g.enter(0, mkCard('c1_030', 0), {});
      const w2 = addCreature(g, 1, 'l59_aux_ward2');
      const dCard = g.P(0).hand[0];
      g.discard(0, dCard.uid, true);
      flush(g);
      assert(g.s.pending);
      assert.strictEqual(g.P(0).life, 40, 'No debe ganar 1 vida antes de resolver el objetivo');
      const gDecline = saveRestore(g);
      pick(gDecline, ch => ch.value === w2.uid);
      assert(gDecline.s.pending && gDecline.s.pending.action.kind.includes('ward'), 'Debe disparar Rebatir');
      pick(gDecline, ch => ch.value === false);
      flush(gDecline);
      assert.strictEqual(gDecline.find(w2.uid).damage, 0);
      assert.strictEqual(gDecline.P(0).life, 40, 'Si se contrarresta por Rebatir, no gana 1 vida');

      pick(g, ch => ch.value === 'P1');
      flush(g);
      assert.strictEqual(g.P(1).life, 39);
      assert.strictEqual(g.P(0).life, 41);
    }
  },
  {
    id: 'c1_080',
    name: 'Secluded Courtyard: elige tipo al entrar y restringe maná de color a criatura o habilidad de fuente de ese tipo',
    fn() {
      const g = duel(['c1_039', 'l59_aux_red_sorc'], [], ['c1_022', 'c1_039']);
      const sc = g.enter(0, mkCard('c1_080', 0), {});
      flush(g);
      pick(g, ch => ch.value === 'Villano');
      assert.strictEqual(sc.chosenType, 'Villano');
      addLands(g, 0, 'mtg_swamp', 1);
      const hob = g.P(0).hand.find(c => c.id === 'c1_039');
      const sorc = g.P(0).hand.find(c => c.id === 'l59_aux_red_sorc');
      assert(g.playable(0, hob.uid), 'Debe pagar hechizo de criatura del tipo elegido (Villano)');
      assert(!g.playable(0, sorc.uid), 'No debe pagar conjuro rojo que no es criatura del tipo elegido');
    }
  },
  {
    id: 'c1_060',
    name: 'Mechanical Mobster: ETB exilia hasta 1 carta de cementerio y confabula aunque cementerios vacíos',
    fn() {
      const g = duel([], [], ['c1_039']);
      g.P(0).hand = [mkCard('mtg_swamp', 0)];
      const mm = g.enter(0, mkCard('c1_060', 0), {});
      flush(g);
      pick(g, ch => ch.value === mm.uid);
      assert(g.s.pending && g.s.pending.action.kind === 'av_connive', 'Debe confabular incluso con cementerios vacíos');
      pick(g, ch => ch.id === 'c1_039');
      flush(g);
      assert.strictEqual(mm.counters, 1, 'Descartar no-tierra al confabular pone +1/+1');
    }
  },
  {
    id: 'c1_022',
    name: "Doc Ock's Henchmen: destello y confabula cuando ataca",
    fn() {
      const g = duel(['c1_022'], [], ['c1_039']);
      addLands(g, 0, 'mtg_island', 3);
      g.s.active = 1;
      assert(g.playable(0, g.P(0).hand[0].uid), 'Debe poder lanzarse en turno rival gracias a destello');
      const dh = addCreature(g, 0, 'c1_022');
      g.s.active = 0; g.s.phase = 'main1';
      assert(g.declareAttackers(0, [dh.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_connive');
      pick(g, 0);
      flush(g);
      assert.strictEqual(dh.counters, 1);
    }
  },
  {
    id: 'c1_079',
    name: 'Scorpion, Seething Striker: toque mortal y confabula al paso final si murió una criatura este turno',
    fn() {
      const g = duel(['mtg_swamp'], [], ['c1_039']);
      const sc = addCreature(g, 0, 'c1_079');
      assert(g.kw(sc, 'deathtouch'));
      const opp = addCreature(g, 1, 'c1_022');
      g.die([opp]);
      flush(g);
      g.s.phase = 'main2';
      g.endTurn(0);
      assert(g.s.pending && g.s.pending.action.kind === 'b2_target');
      pick(g, ch => ch.value === sc.uid);
      pick(g, ch => ch.id === 'c1_039');
      flush(g);
      assert.strictEqual(sc.counters, 1);
    }
  },
  {
    id: 'c1_036',
    name: 'Green Goblin, Revenant: vuelo, toque mortal; al atacar descarta y roba por descartes del turno',
    fn() {
      const g = duel(['mtg_swamp', 'mtg_island']);
      const gg = addCreature(g, 0, 'c1_036');
      assert(g.kw(gg, 'flying') && g.kw(gg, 'deathtouch'));
      g.discard(0, g.P(0).hand[0].uid, true); // 1.er descarte del turno
      assert(g.declareAttackers(0, [gg.uid]));
      flush(g);
      pick(g, 0); // 2.º descarte al atacar
      flush(g);
      assert.strictEqual(g.P(0).hand.length, 2, 'Debe robar 2 cartas (por ambos descartes del turno)');
    }
  },
  {
    id: 'c1_073',
    name: 'Prowler, Clawed Thief: amenaza y confabula cuando entra otro Villano propio',
    fn() {
      const g = duel([], [], ['c1_039']);
      const pr = addCreature(g, 0, 'c1_073');
      assert(g.kw(pr, 'menace'));
      addCreature(g, 0, 'c1_022'); // otro Villano
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_connive');
      pick(g, 0);
      flush(g);
      assert.strictEqual(pr.counters, 1);
    }
  },
  {
    id: 'c1_010',
    name: 'Chameleon, Master of Disguise: entra como copia conservando excepción de nombre (no muere por regla de leyendas) y Mayhem {2}{U}',
    fn() {
      const g = duel(['c1_010']);
      addLands(g, 0, 'mtg_island', 3);
      const gg = addCreature(g, 0, 'c1_036'); // Legendario
      const ch = g.P(0).hand[0];
      g.discard(0, ch.uid, true);
      assert(g.canCastGrave(0, ch.uid), 'Mayhem {2}{U} debe estar disponible tras descartarlo');
      assert(g.castGrave(0, ch.uid));
      assert(g.s.pending && g.s.pending.action.kind === 'b1_cast_copy');
      pick(g, x => x.value && x.value.uid === gg.uid);
      flush(g);
      const twins = g.creatures(0);
      assert.strictEqual(twins.length, 2, 'Chameleon conserva su propio nombre así que ambos legendarios sobreviven');
    }
  },
  {
    id: 'c1_072',
    name: 'Prison Break: requiere criatura en cementerio, reanima con +1/+1 y Mayhem {3}{B}',
    fn() {
      const g = duel(['c1_072']);
      addLands(g, 0, 'mtg_swamp', 5);
      const pb = g.P(0).hand[0];
      assert(!g.playable(0, pb.uid), 'Sin criatura en el cementerio no debe poderse lanzar');
      const dead = mkCard('c1_022', 0);
      g.P(0).grave.push(dead);
      g.discard(0, pb.uid, true);
      assert(g.canCastGrave(0, pb.uid), 'Con criatura en cementerio y descartado, Mayhem {3}{B} funciona');
      assert(g.castGrave(0, pb.uid));
      pick(g, ch => ch.value === dead.uid);
      flush(g);
      const rev = g.find(dead.uid);
      assert(rev && rev.counters === 1, 'La criatura reanimada debe entrar con un contador +1/+1 adicional');
    }
  },
  {
    id: 'c1_064',
    name: 'Mob Lookout: ETB hace que una criatura propia objetivo (puede ser él mismo) confabule',
    fn() {
      const g = duel([], [], ['c1_039']);
      const ml = addCreature(g, 0, 'c1_064');
      flush(g);
      assert(g.s.pending);
      pick(g, ch => ch.value === ml.uid);
      pick(g, 0);
      flush(g);
      assert.strictEqual(ml.counters, 1);
    }
  },
  {
    id: 'c1_042',
    name: 'Inner Demons Gangsters: descartar da +1/+0 y amenaza hasta fin de turno, solo como conjuro',
    fn() {
      const g = duel(['mtg_swamp', 'mtg_forest']);
      const idg = addCreature(g, 0, 'c1_042');
      const abs = g.abilities(idg);
      assert(g.useAbility(0, idg, 0));
      pick(g, 0);
      flush(g);
      assert.strictEqual(g.stats(idg).p, 4);
      assert(g.kw(idg, 'menace'));
      g.s.active = 1;
      assert(!g.abilityOK(idg, abs[0], 0), 'No puede activarse en turno del rival (solo como conjuro)');
    }
  },
  {
    id: 'c1_082',
    name: 'Swarm, Being of Bees: destello, vuelo y Mayhem {B} utilizable en turno rival',
    fn() {
      const g = duel(['c1_082']);
      addLands(g, 0, 'mtg_swamp', 1);
      g.s.active = 1; g.s.phase = 'main1';
      const sw = g.P(0).hand[0];
      g.discard(0, sw.uid, true);
      assert(g.canCastGrave(0, sw.uid), 'Con Destello y descartada este turno puede lanzarse con Mayhem {B} en turno rival');
      assert(g.castGrave(0, sw.uid));
      flush(g);
      const onField = g.creatures(0).find(c => c.id === 'c1_082');
      assert(onField && g.kw(onField, 'flying') && g.kw(onField, 'flash'));
    }
  },
  {
    id: 'c1_039',
    name: 'Hobgoblin, Mantled Marauder: vuelo, prisa y +2/+0 por cada carta descartada',
    fn() {
      const g = duel(['mtg_swamp', 'mtg_forest']);
      const hob = g.enter(0, mkCard('c1_039', 0), {});
      assert(g.kw(hob, 'flying') && g.kw(hob, 'haste'));
      g.discard(0, g.P(0).hand[0].uid, true);
      g.discard(0, g.P(0).hand[0].uid, true);
      flush(g);
      assert.strictEqual(g.stats(hob).p, 5, 'Dos descartes deben dar +4/+0 (1 -> 5)');
    }
  },
  {
    id: 'c1_045',
    name: 'Kang, Temporal Tyrant: confabula al atacar y drena 1 al rival en tu 2.º robo de cualquier turno',
    fn() {
      const g = duel([], [], ['c1_039', 'mtg_forest']);
      const kang = addCreature(g, 0, 'c1_045');
      assert(g.declareAttackers(0, [kang.uid]));
      flush(g);
      pick(g, ch => ch.id === 'c1_039'); // confabula
      flush(g);
      assert.strictEqual(kang.counters, 1);
      g.draw(0, 1); // 2.º robo del turno (el primero fue el de confabular)
      flush(g);
      assert.strictEqual(g.P(1).life, 39);
      assert.strictEqual(g.P(0).life, 41);
    }
  },
  {
    id: 'c1_005',
    name: 'Baron Strucker, HYDRA Overlord: reduce {1} Villanos y confabular opcional (no obligatorio) 1/turno',
    fn() {
      const g = duel(['c1_022', 'c1_039'], [], ['c1_039', 'mtg_forest']);
      const bs = addCreature(g, 0, 'c1_005');
      addLands(g, 0, 'mtg_island', 2); // c1_022 cuesta {2}{U} -> reducido a {1}{U}
      const dh = g.P(0).hand[0];
      assert(g.playable(0, dh.uid), 'Debe reducir {1} el coste de hechizo Villano');
      assert(g.play(0, dh.uid));
      flush(g);
      assert(g.s.pending && g.s.pending.choices.some(ch => ch.value === false), 'Confabular de Baron Strucker debe ser opcional ("you may")');
      pick(g, ch => ch.value === false);
      flush(g);
      assert.strictEqual(bs.l59StruckerTurn, undefined, 'Al declinar no se consume aún el uso de una vez por turno');
      // Segundo Villano entra: sí confabula
      const v2 = addCreature(g, 0, 'c1_022');
      flush(g);
      pick(g, ch => ch.value === true);
      pick(g, 0);
      flush(g);
      assert.strictEqual(v2.counters, 1);
      // Tercer Villano el mismo turno: ya gastado
      addCreature(g, 0, 'c1_039');
      flush(g);
      assert(!g.s.pending, 'No debe volver a disparar ese mismo turno tras usarse');
    }
  },
  {
    id: 'c1_077',
    name: 'Roxxon Brutes: amenaza, ciclo de tierra básica {2} y 2.º robo con Rebatir',
    fn() {
      const g = duel(['c1_077'], [], ['c1_080', 'mtg_swamp']);
      addLands(g, 0, 'mtg_swamp', 2);
      const rbCard = g.P(0).hand[0];
      assert(g.play(0, rbCard.uid), 'Debe activar ciclo de tierra básica desde la mano por {2}');
      flush(g);
      assert.strictEqual(g.P(0).hand[0].id, 'mtg_swamp', 'Solo debe buscar tierra básica, no tierra no básica');

      const rb = addCreature(g, 0, 'c1_077');
      assert(g.kw(rb, 'menace'));
      const w2 = addCreature(g, 1, 'l59_aux_ward2');
      g.draw(0, 1); g.draw(0, 1); // 2.º robo
      flush(g);
      const gW = saveRestore(g);
      pick(gW, ch => ch.value === w2.uid);
      assert(gW.s.pending && gW.s.pending.action.kind.includes('ward'), 'Roxxon debe respetar Rebatir al elegir criatura rival');
      pick(gW, ch => ch.value === false);
      flush(gW);
      assert.strictEqual(gW.find(w2.uid).counters, 0);
    }
  },
  {
    id: 'c1_037',
    name: 'Grim Reaper, Lethal Legionnaire: al atacar permite pagar {3}{B} para reanimar girada y atacando con finalidad',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_swamp', 4);
      const gr = addCreature(g, 0, 'c1_037');
      const dead = mkCard('c1_022', 0);
      g.P(0).grave.push(dead);
      assert(g.declareAttackers(0, [gr.uid]));
      flush(g);
      assert(g.s.pending && g.s.pending.action.kind === 'av_pay');
      pick(g, ch => ch.value === true);
      pick(g, ch => ch.value === dead.uid);
      flush(g);
      const re = g.find(dead.uid);
      assert(re && re.tapped && re.finality && g.s.attackers.includes(re.uid), 'Debe volver girada, atacando y con contador de finalidad');
      g.die([re]);
      assert(g.P(0).exile.some(x => x.uid === re.uid), 'Con finalidad debe exiliarse al morir');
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
    console.log('PASS 059 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 059 completado:', passed, 'pruebas');
}

module.exports = TESTS;
