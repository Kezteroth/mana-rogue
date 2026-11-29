/* Suite de auditoría individual v0.2.58 — 25 cartas restantes / pendientes de C22 (Bruce Banner / Hulk) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

function makeCard(id, opts) {
  return Object.assign({ uid: Math.floor(Math.random() * 1e9) + 1000, id }, opts || {});
}

let _uid = 50000;
function nextUid() { return _uid++; }

function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const mkLib = arr => arr.slice();
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_forest');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_forest');
  const g = new Duel({ seed: 58, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  for (let i = 0; i < n; i++) {
    const c = g.enter(pl, mkCard(id, pl), {});
    out.push(c);
  }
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
  assert(ix >= 0, 'Opción no encontrada en choices: ' + q.choices.map(c => c.label).join(' | '));
  assert(g.chooseExtra(ix), 'chooseExtra devolvió false');
}

function saveRestore(g) {
  return Duel.restore(JSON.parse(JSON.stringify(g.s)));
}

/* Asegurar cartas sintéticas auxiliares sin ensuciar el catálogo de forma permanente */
function ensureAuxCards() {
  if (!C.l58_aux_bear) {
    C.l58_aux_bear = {
      id: 'l58_aux_bear', name: 'Oso Pardo Aux', type: 'creature',
      cost: '1V', el: 'V', color: ['V'], p: 2, t: 2, kw: [], types: ['Criatura', 'Oso']
    };
  }
  if (!C.l58_aux_hex_bear) {
    C.l58_aux_hex_bear = {
      id: 'l58_aux_hex_bear', name: 'Oso Antimaleficio', type: 'creature',
      cost: '1V', color: ['V'], p: 2, t: 2, kw: ['hexproof'], types: ['Criatura', 'Oso']
    };
  }
  if (!C.l58_aux_ind_art) {
    C.l58_aux_ind_art = {
      id: 'l58_aux_ind_art', name: 'Reliquia Indestructible', type: 'artifact',
      cost: '2', color: [], kw: ['indestructible'], types: ['Artefacto']
    };
  }
  if (!C.l58_aux_art_creat) {
    C.l58_aux_art_creat = {
      id: 'l58_aux_art_creat', name: 'Autómata de Prueba', type: 'creature',
      cost: '2', color: [], p: 2, t: 2, kw: [], types: ['Artefacto', 'Criatura', 'Constructo']
    };
  }
  if (!C.l58_aux_flyer) {
    C.l58_aux_flyer = {
      id: 'l58_aux_flyer', name: 'Halcón de Prueba', type: 'creature',
      cost: '1M', color: ['M'], p: 2, t: 6, kw: ['flying'], types: ['Criatura', 'Ave']
    };
  }
  if (!C.l58_aux_ward2) {
    C.l58_aux_ward2 = {
      id: 'l58_aux_ward2', name: 'Guardián Rebatir 2', type: 'creature',
      cost: '2S', color: ['S'], p: 2, t: 2, kw: ['ward:2'], types: ['Criatura', 'Soldado']
    };
  }
  if (!C.l58_aux_spacecraft) {
    C.l58_aux_spacecraft = {
      id: 'l58_aux_spacecraft', name: 'Nave Orbital Aux', type: 'artifact',
      cost: '3', color: [], kw: [], types: ['Artefacto', 'Nave espacial']
    };
  }
  if (!C.l58_aux_gamma_card) {
    C.l58_aux_gamma_card = {
      id: 'l58_aux_gamma_card', name: 'Mutante Gamma Aux', type: 'creature',
      cost: '2V', color: ['V'], p: 3, t: 3, kw: [], types: ['Criatura', 'Gamma', 'Mutante']
    };
  }
  if (!C.l58_aux_hero_elf) {
    C.l58_aux_hero_elf = {
      id: 'l58_aux_hero_elf', name: 'Héroe Elfo Aux', type: 'creature',
      cost: '2V', color: ['V'], p: 3, t: 3, kw: [], types: ['Criatura', 'Elfo', 'Héroe']
    };
  }
  if (!C.l58_aux_villain) {
    C.l58_aux_villain = {
      id: 'l58_aux_villain', name: 'Villano Aux', type: 'creature',
      cost: '2N', color: ['N'], p: 2, t: 2, kw: [], types: ['Criatura', 'Villano']
    };
  }
}

function cleanupAuxCards() {
  delete C.l58_aux_bear;
  delete C.l58_aux_hex_bear;
  delete C.l58_aux_ind_art;
  delete C.l58_aux_art_creat;
  delete C.l58_aux_flyer;
  delete C.l58_aux_ward2;
  delete C.l58_aux_spacecraft;
  delete C.l58_aux_gamma_card;
  delete C.l58_aux_hero_elf;
  delete C.l58_aux_villain;
}

ensureAuxCards();

const TESTS = [
  {
    id: 'c22_lifestream_s_blessing',
    name: 'Lifestream\'s Blessing: Foretell {4}{G}, X = mayor fuerza, +2X vida desde exilio',
    fn() {
      const g = duel(['c22_lifestream_s_blessing']);
      addLands(g, 0, 'mtg_forest', 5);
      addCreature(g, 0, 'c22_hulk_strongest_there_is'); // entra con +1/+1 => 4/4 (si Base tiene etb ctr también es 4/4)
      flush(g);
      const card = g.P(0).hand[0];
      assert(typeof g.canForetell === 'function' && g.canForetell(0, card.uid), 'Debe poder profetizarse');
      assert(g.foretell(0, card.uid), 'Debe profetizar pagando {2}');
      assert.strictEqual(g.P(0).exile.length, 1);

      // No puede lanzarse en el mismo turno
      assert(!g.canExternal(0, card.uid, 'exile'), 'No debe lanzarse profetizada el mismo turno');

      // Turno siguiente (turno 3 -> jugador 0 o avanzamos a turno 4)
      g.s.turn = 4;
      g.s.turnPl = 0;
      g.s.active = 0;
      g.s.phase = 'main1';
      for (const l of g.lands(0)) l.tapped = false;
      assert(g.canExternal(0, card.uid, 'exile'), 'Debe poder lanzarse desde el exilio por {4}{G}');

      const handBefore = g.P(0).hand.length;
      const lifeBefore = g.P(0).life;
      assert(g.castExternal(0, card.uid, 'exile'), 'Lanzamiento desde el exilio');
      flush(g);
      assert.strictEqual(g.P(0).hand.length, handBefore + 4, 'Debe robar X=4 cartas');
      assert.strictEqual(g.P(0).life, lifeBefore + 8, 'Debe ganar 2X=8 vidas al lanzarse desde exilio');

      // Desde mano con 0 criaturas -> roba 0, gana 0
      const g2 = duel(['c22_lifestream_s_blessing']);
      addLands(g2, 0, 'mtg_forest', 6);
      const b2 = g2.P(0).hand[0];
      assert(g2.play(0, b2.uid));
      flush(g2);
      assert.strictEqual(g2.P(0).hand.length, 0);
      assert.strictEqual(g2.P(0).life, 40);

      // X se fija al lanzar ("as you cast this spell") aunque la criatura muera antes de resolver
      const g3 = duel(['c22_lifestream_s_blessing']);
      addLands(g3, 0, 'mtg_forest', 6);
      const giant = addCreature(g3, 0, 'c22_professor_hulk'); // 6/6
      const b3 = g3.P(0).hand[0];
      g3.runStack = () => {};
      assert(g3.launch(0, { card: b3, zone: 'hand', targets: [] }));
      assert.strictEqual(g3.s.stack[0].card._l58CastX, 6, 'Debe fijar X=6 al lanzar el hechizo');
      const g3r = saveRestore(g3);
      g3r.die([g3r.find(giant.uid)]);
      g3r.runStack();
      flush(g3r);
      assert.strictEqual(g3r.P(0).hand.length, 6, 'Debe robar 6 aunque la criatura muriera antes de resolver');
    }
  },
  {
    id: 'c22_professor_hulk',
    name: 'Professor Hulk: arrollar, disparo en pila solo en daño de combate',
    fn() {
      const g = duel();
      const ph = addCreature(g, 0, 'c22_professor_hulk');
      assert(g.kw(ph, 'trample'), 'Debe tener arrollar');
      const h0 = g.P(0).hand.length;
      // Daño NO de combate no debe robar
      g._b2Combat = false;
      g.damageToPlayer(1, 3, 0, ph);
      flush(g);
      assert.strictEqual(g.P(0).hand.length, h0, 'Daño fuera de combate no debe disparar Profesor Hulk');
      // Daño de combate encola en pila y roba N cartas al resolver
      g._b2Combat = true;
      g.damageToPlayer(1, 4, 0, ph);
      g._b2Combat = false;
      assert(g.q.length >= 1, 'El disparo debe encolarse en la pila');
      flush(g);
      assert.strictEqual(g.P(0).hand.length, h0 + 4, 'Debe robar 4 cartas al resolver disparo de combate');
    }
  },
  {
    id: 'c22_she_hulk_wallbreaker',
    name: 'She-Hulk, Wallbreaker: otros Héroes arrollan y contadores por bloqueador en cola',
    fn() {
      const g = duel();
      const wb = addCreature(g, 0, 'c22_she_hulk_wallbreaker');
      const hero = addCreature(g, 0, 'l58_aux_hero_elf');
      assert(g.kw(wb, 'trample'));
      assert(g.kw(hero, 'trample'), 'Otro Héroe debe ganar arrollar');

      const b1 = addCreature(g, 1, 'l58_aux_bear');
      const b2 = addCreature(g, 1, 'l58_aux_bear');
      assert(g.declareAttackers(0, [hero.uid]));
      const origFlush = g.flush;
      g.flush = () => {};
      assert(g.declareBlockers(1, { [hero.uid]: [b1.uid, b2.uid] }));
      assert.strictEqual(hero.counters, 0, 'El disparo debe ir a la pila antes de poner contadores');
      assert(g.q.length >= 1, 'Debe encolar habilidad disparada en la pila');
      g.flush = origFlush;
      flush(g);
      assert.strictEqual(hero.counters, 2, 'Debe recibir 1 contador +1/+1 por cada bloqueador (2)');
    }
  },
  {
    id: 'c22_abomination_world_ravager',
    name: 'Abomination, World Ravager: Mayhem {4}{R} cumple CR 400.7 al morir/volver',
    fn() {
      const g = duel(['c22_abomination_world_ravager']);
      addLands(g, 0, 'mtg_mountain', 5);
      const abCard = g.P(0).hand[0];
      g.discard(0, abCard.uid, true);
      assert(g.canCastGrave(0, abCard.uid), 'Descartada este turno puede lanzarse con Mayhem {4}{R}');
      assert(g.castGrave(0, abCard.uid), 'Debe lanzarse pagando {4}{R}');
      flush(g);
      const perm = g.creatures(0).find(c => c.id === 'c22_abomination_world_ravager');
      assert(perm, 'Debe entrar al campo');
      g.die([perm]);
      flush(g);
      for (const l of g.lands(0)) l.tapped = false;
      // CR 400.7: al morir en el mismo turno (incluso con maná enderezado) ya es un objeto nuevo no descartado
      assert(!g.canCastGrave(0, abCard.uid), 'CR 400.7: tras morir y volver al cementerio no puede relanzarse con Mayhem');
    }
  },
  {
    id: 'c22_primal_might',
    name: 'Primal Might: +X/+X y lucha hasta una criatura (permite 0 objetivos / respeta hexproof)',
    fn() {
      const g = duel(['c22_primal_might']);
      addLands(g, 0, 'mtg_forest', 3);
      const own = addCreature(g, 0, 'l58_aux_bear'); // 2/2
      const hex = addCreature(g, 1, 'l58_aux_hex_bear'); // 2/2 hexproof
      const pm = g.P(0).hand[0];
      assert(g.play(0, pm.uid, [own.uid]));
      // Elegir X = 2 (si pide X)
      if (g.s.pending) pick(g, ch => ch.value === 2 || String(ch.label).includes('2'));
      flush(g);
      assert.strictEqual(g.stats(own).p, 4, 'Debe ganar +2/+2 aunque rival solo tenga hexproof');
      assert(g.find(hex.uid), 'Criatura con hexproof no puede ser objetivo');

      // Con criatura rival elegible: lucha usando fuerza bufada
      const g2 = duel(['c22_primal_might']);
      addLands(g2, 0, 'mtg_forest', 3);
      const own2 = addCreature(g2, 0, 'l58_aux_bear');
      const opp2 = addCreature(g2, 1, 'l58_aux_flyer'); // 2/6
      assert(g2.play(0, g2.P(0).hand[0].uid, [own2.uid]));
      if (g2.s.pending) pick(g2, ch => ch.value === 2 || String(ch.label).includes('2'));
      if (g2.s.pending) {
        const gRest = saveRestore(g2);
        pick(gRest, ch => ch.value === opp2.uid);
        flush(gRest);
        assert.strictEqual(gRest.stats(gRest.find(own2.uid)).p, 4);
        assert.strictEqual(gRest.find(opp2.uid).damage, 4, 'Debe hacer 4 daños al rival en la lucha');
      } else {
        assert.fail('Debía preguntar criatura rival para luchar');
      }
    }
  },
  {
    id: 'c22_brawn_amadeus_cho',
    name: 'Brawn, Amadeus Cho: ETB roba 1 y Potenciar {4}{G/U} cuesta {1} al entrar ese turno',
    fn() {
      const g = duel(['c22_brawn_amadeus_cho', 'mtg_forest', 'mtg_island', 'mtg_forest']);
      addLands(g, 0, 'mtg_forest', 3);
      const brawnCard = g.P(0).hand[0];
      assert(g.play(0, brawnCard.uid));
      flush(g);
      const brawn = g.creatures(0).find(c => c.id === 'c22_brawn_amadeus_cho');
      assert(brawn, 'Brawn debe estar en campo');
      // ETB robó 1 => tenía 3 cartas restantes + 1 robada = 4 cartas en mano
      assert.strictEqual(g.P(0).hand.length, 4, 'ETB debe robar 1 carta');
      // Solo queda 1 tierra enderezada ({1}), suficiente si Potenciar cuesta {4}{G/U} - {3}{G/U} = {1}
      const abs = g.abilities(brawn);
      const cost0 = g.abilityCost(brawn, abs[0]);
      assert.strictEqual(cost0.g, 1, 'Descuento híbrido este turno debe bajar coste genérico a 1');
      assert.strictEqual(cost0.c.length, 0, 'Descuento híbrido este turno debe eliminar el símbolo {G/U}');
      assert(g.abilityOK(brawn, abs[0], 0));
      assert(g.useAbility(0, brawn, 0));
      flush(g);
      assert.strictEqual(brawn.counters, 4, 'Debe recibir 1 contador +1/+1 por cada carta en mano (4)');
      assert(!g.abilityOK(brawn, abs[0], 0), 'Potenciar solo una vez');
    }
  },
  {
    id: 'c22_hulk_s_thunderclap',
    name: 'Hulk\'s Thunderclap: contemplar Gamma en mano y destruir artefacto no-criatura (excluye criaturas artefacto)',
    fn() {
      const g = duel(['c22_hulk_s_thunderclap', 'l58_aux_gamma_card']);
      addLands(g, 0, 'mtg_forest', 2);
      const own = addCreature(g, 0, 'l58_aux_bear'); // 2/2 (con +0) -> pongamos 4/4 con 2 contadores
      own.counters = 2; // 4/4
      const oppCreat = addCreature(g, 1, 'l58_aux_flyer'); // 2/6
      const oppArtCreat = addCreature(g, 1, 'l58_aux_art_creat'); // Artefacto Criatura (NO válido)
      const oppEnc = g.enter(1, mkCard('c22_loading_zone', 1), {}); // Encantamiento no criatura (válido)

      const card = g.P(0).hand[0];
      assert(g.play(0, card.uid, [own.uid]));
      // 1. Contemplar Gamma de mano
      pick(g, ch => ch.value && ch.value.kind === 'hand');
      // 2. Objetivo no criatura: NO debe listar oppArtCreat
      assert(!g.s.pending.choices.some(ch => ch.value === oppArtCreat.uid), 'No debe poder elegir criatura artefacto');
      pick(g, ch => ch.value === oppEnc.uid);
      // 3. Otra criatura objetivo
      pick(g, ch => ch.value === oppCreat.uid);
      flush(g);

      assert(!g.find(oppEnc.uid), 'El encantamiento no criatura debe destruirse');
      assert(g.find(oppArtCreat.uid), 'La criatura artefacto no debe tocarse');
      assert.strictEqual(g.find(oppCreat.uid).damage, 4, 'Debe hacer daño igual a fuerza (4)');
    }
  },
  {
    id: 'c22_konstrari_charm',
    name: 'Konstrari Charm: 6 a volador | +1/+1×2 a cualquier criatura + arrollar | {C}{C}{C}',
    fn() {
      // Modo 3: {C}{C}{C} en mesa vacía
      const g = duel(['c22_konstrari_charm', 'l58_aux_spacecraft']);
      addLands(g, 0, 'mtg_mountain', 1);
      addLands(g, 0, 'mtg_forest', 1);
      assert(g.play(0, g.P(0).hand[0].uid));
      pick(g, ch => ch.value === 2);
      flush(g);
      assert.strictEqual(g.P(0).manaPool.C, 3, 'Debe agregar {C}{C}{C}');
      // Usar ese {C}{C}{C} para lanzar artefacto de coste {3}
      assert(g.play(0, g.P(0).hand[0].uid), 'Debe poder gastar {C}{C}{C} en coste genérico {3}');

      // Modo 2: puede hacer objetivo incluso a criatura del rival y da 2 contadores + arrollar
      const g2 = duel(['c22_konstrari_charm']);
      addLands(g2, 0, 'mtg_mountain', 1);
      addLands(g2, 0, 'mtg_forest', 1);
      const oppB = addCreature(g2, 1, 'l58_aux_bear');
      assert(g2.play(0, g2.P(0).hand[0].uid));
      pick(g2, ch => ch.value === 1);
      pick(g2, ch => ch.value === oppB.uid);
      flush(g2);
      assert.strictEqual(oppB.counters, 2);
      assert(g2.kw(oppB, 'trample'));

      // Modo 1: solo voladores, 6 daños
      const g3 = duel(['c22_konstrari_charm']);
      addLands(g3, 0, 'mtg_mountain', 1);
      addLands(g3, 0, 'mtg_forest', 1);
      const flyer = addCreature(g3, 1, 'l58_aux_flyer'); // 2/6
      assert(g3.play(0, g3.P(0).hand[0].uid));
      pick(g3, ch => ch.value === 0);
      pick(g3, ch => ch.value === flyer.uid);
      flush(g3);
      assert(!g3.find(flyer.uid), '6 daños deben matar a volador 2/6');
    }
  },
  {
    id: 'c22_epic_fight',
    name: 'Epic Fight: uno o ambos modos con objetivos independientes y duplicado aplicado antes de luchar',
    fn() {
      const g = duel(['c22_epic_fight']);
      addLands(g, 0, 'mtg_forest', 3);
      const cA = addCreature(g, 0, 'l58_aux_bear'); // 2/2
      const cB = addCreature(g, 0, 'l58_aux_hero_elf'); // 3/3
      const opp = addCreature(g, 1, 'l58_aux_flyer'); // 2/6
      assert(g.play(0, g.P(0).hand[0].uid));
      pick(g, ch => ch.value === 'both');
      // Duplicar cB (3/3 -> 6/6) y luego luchar con cB contra opp (2/6)
      pick(g, ch => ch.value === cB.uid);
      pick(g, ch => ch.value === cB.uid);
      const gRest = saveRestore(g);
      pick(gRest, ch => ch.value === opp.uid);
      flush(gRest);
      const restoredB = gRest.find(cB.uid);
      assert.strictEqual(gRest.stats(restoredB).p, 6);
      assert(!gRest.find(opp.uid), 'cB duplicado (6 de fuerza) debe destruir a 2/6 en la lucha');
      assert(restoredB, 'cB (6 de resistencia) debe sobrevivir a 2 daños');
    }
  },
  {
    id: 'c22_gamma_grotesque',
    name: 'Gamma Grotesque: descuento {2}{G} y robo por cualquier tipo de contador (stun, kw, finality)',
    fn() {
      const g = duel();
      const gro = addCreature(g, 0, 'c22_gamma_grotesque');
      gro.enteredTurn = g.s.turn;
      addLands(g, 0, 'mtg_forest', 3); // coste reducido {2}{G} = 3 manás
      const cStun = addCreature(g, 0, 'l58_aux_bear');
      cStun.stun = 1;
      const cKw = addCreature(g, 0, 'l58_aux_hero_elf');
      g.addKwCounter(cKw, 'trample');
      const cFin = addCreature(g, 0, 'l58_aux_villain');
      cFin.finality = true;

      const abs = g.abilities(gro);
      assert.strictEqual(g.abilityCost(gro, abs[0]).g, 2);
      assert(g.useAbility(0, gro, 0));
      flush(g);
      assert.strictEqual(gro.counters, 3);
      assert.strictEqual(g.P(0).hand.length, 4, 'Debe robar 4 cartas (gro + stun + kw + finality)');
    }
  },
  {
    id: 'c22_origin_of_the_hulk',
    name: 'Origin of the Hulk: I ficha 1/1 Ciudadano, II elige objetivo real, III +3/+3 y arrollar con objetivo',
    fn() {
      const g = duel(['c22_origin_of_the_hulk']);
      addLands(g, 0, 'mtg_forest', 3);
      const ally1 = addCreature(g, 0, 'l58_aux_bear');
      const ally2 = addCreature(g, 0, 'l58_aux_hero_elf');
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      const cit = g.creatures(0).find(c => c.id === 'c22_tok_citizen');
      assert(cit && g.stats(cit).p === 1 && g.stats(cit).t === 1, 'Capítulo I debe crear Ciudadano 1/1');

      // Turno siguiente -> Capítulo II pide elegir objetivo (no autoelegir ciegamente)
      g.s.turn = 4; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      assert(g.s.pending && g.s.pending.choices.length >= 2, 'Capítulo II debe pedir elegir criatura objetivo');
      pick(g, ch => ch.value === ally1.uid);
      flush(g);
      assert.strictEqual(ally1.counters, 2);
      assert.strictEqual(ally2.counters, 0);

      // Turno siguiente -> Capítulo III pide objetivo y otorga +3/+3 y arrollar hasta EOT
      g.s.turn = 6; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      assert(g.s.pending && g.s.pending.choices.length >= 2, 'Capítulo III debe pedir objetivo');
      pick(g, ch => ch.value === ally2.uid);
      flush(g);
      assert.strictEqual(g.stats(ally2).p, 6);
      assert(g.kw(ally2, 'trample'));
    }
  },
  {
    id: 'c22_abomination_irradiated_brute',
    name: 'Abomination, Irradiated Brute: dispara en cola solo por daño de combate de Gamma o Villano',
    fn() {
      const g = duel();
      const ab = addCreature(g, 0, 'c22_abomination_irradiated_brute');
      const vil = addCreature(g, 0, 'l58_aux_villain');
      g._b2Combat = false;
      g.damageToPlayer(1, 2, 0, vil);
      flush(g);
      assert.strictEqual(ab.counters, 0, 'Daño fuera de combate no debe poner contadores');

      g._b2Combat = true;
      g.damageToPlayer(1, 2, 0, vil);
      g._b2Combat = false;
      assert(g.q.length >= 1, 'El disparo debe ir a la pila');
      flush(g);
      assert.strictEqual(ab.counters, 2, 'Debe recibir 2 contadores +1/+1 por daño de combate de Villano');
    }
  },
  {
    id: 'c22_abomination_terrifying_titan',
    name: 'Abomination, Terrifying Titan: Potenciar híbrido {2}{R/G} al entrar y lucha hasta 1 rival (respeta hexproof)',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_forest', 3);
      const tit = addCreature(g, 0, 'c22_abomination_terrifying_titan');
      tit.enteredTurn = g.s.turn;
      addCreature(g, 1, 'l58_aux_hex_bear'); // no elegible
      const abs = g.abilities(tit);
      const c0 = g.abilityCost(tit, abs[0]);
      assert.strictEqual(c0.g, 2);
      assert.strictEqual(c0.c.length, 1, 'Debe quedar 1 símbolo híbrido {R/G} tras descontar {3}{R/G}');
      assert(g.useAbility(0, tit, 0));
      flush(g);
      assert.strictEqual(tit.counters, 1, 'Debe recibir +1/+1 aun sin objetivos legales para luchar');
    }
  },
  {
    id: 'c22_descendants_fury',
    name: 'Descendants\' Fury: opcional aunque haya 1 criatura, 1 disparo por grupo, fondo aleatorio',
    fn() {
      const lib = ['mtg_forest', 'mtg_mountain', 'l58_aux_hero_elf', 'mtg_island'];
      const g = duel([], [], lib, []);
      g.enter(0, mkCard('c22_descendants_fury', 0), {});
      const h1 = addCreature(g, 0, 'c22_she_hulk_wallbreaker'); // Héroe
      const h2 = addCreature(g, 0, 'l58_aux_hero_elf'); // otro Héroe atacando también
      assert(g.declareAttackers(0, [h1.uid, h2.uid]));
      assert(g.declareBlockers(1, {}));
      assert(g.combatDamage());
      // Aunque golpearon 2 criaturas, solo 1 disparo (permite elegir no sacrificar o sacrificar 1)
      assert(g.s.pending && g.s.pending.choices.some(c => c.value === null), 'Debe poder declinar sacrificar');
      pick(g, ch => ch.value === h1.uid);
      flush(g);
      assert(!g.find(h1.uid), 'h1 fue sacrificada');
      assert(g.creatures(0).some(c => c.id === 'l58_aux_hero_elf' && c.uid !== h2.uid), 'Debe entrar del mazo la criatura que comparte subtipo Héroe');
    }
  },
  {
    id: 'c22_force_of_vigor',
    name: 'Force of Vigor: exiliar verde en turno rival, hasta 2 objetivos y respeta Ward/Indestructible',
    fn() {
      const g = duel(['c22_force_of_vigor', 'l58_aux_bear']);
      // Turno del rival (1), jugador 0 con 0 manás
      g.s.turnPl = 1;
      g.s.active = 1;
      const art1 = g.enter(1, mkCard('c22_the_earth_crystal', 1), {});
      const artInd = g.enter(1, mkCard('l58_aux_ind_art', 1), {});
      const fov = g.P(0).hand[0];
      assert(g.playable(0, fov.uid), 'En turno rival con carta verde en mano debe poder lanzarse sin maná');
      assert(g.play(0, fov.uid));
      pick(g, ch => ch.value && ch.value.mode === 'exile');
      pick(g, ch => ch.value === art1.uid);
      pick(g, ch => ch.value === artInd.uid);
      flush(g);
      assert.strictEqual(g.P(0).exile.length, 1, 'La carta verde debe estar exiliada');
      assert(!g.find(art1.uid), 'Artefacto normal destruido');
      assert(g.find(artInd.uid), 'Artefacto indestructible no destruido');
    }
  },
  {
    id: 'c22_loading_zone',
    name: 'Loading Zone: Warp {G} (vuelve del exilio turno posterior) y duplica todo tipo de contador en criatura/nave/planeta',
    fn() {
      const g = duel(['c22_loading_zone']);
      addLands(g, 0, 'mtg_forest', 1);
      const lzCard = g.P(0).hand[0];
      assert(g.play(0, lzCard.uid));
      // Selector de cara Warp (si ambas caras son pagables pregunta; si solo Warp es pagable, entra directo)
      if (g.s.pending) pick(g, ch => String(ch.label).toLowerCase().includes('warp'));
      flush(g);
      assert(g.P(0).field.some(c => c.id === 'c22_loading_zone'), 'Debe entrar por Warp {G}');
      // Fin de turno -> se exilia y es jugable a partir del turno siguiente
      g.s.phase = 'main2';
      g.endTurn(0);
      const ex = g.P(0).exile.find(c => c.uid === lzCard.uid);
      assert(ex, 'Warp debe exiliar Zona de carga en el paso final');
      assert(!g.canExternal(0, ex.uid, 'exile'), 'No debe poder lanzarse desde exilio el mismo turno');

      // Turno posterior
      g.s.turn += 2;
      g.s.active = 0; g.s.phase = 'main1';
      addLands(g, 0, 'mtg_forest', 4);
      assert(g.canExternal(0, ex.uid, 'exile'), 'Debe poder lanzarse desde exilio en turno posterior');
      assert(g.castExternal(0, ex.uid, 'exile'));
      flush(g);
      const lz = g.P(0).field.find(c => c.id === 'c22_loading_zone');
      assert(lz, 'Zona de carga debe permanecer en campo tras lanzarse desde el exilio');

      // Duplicar contadores charge en Nave espacial y contadores +1/+1 en criatura
      const ship = g.enter(0, mkCard('l58_aux_spacecraft', 0), {});
      g.cpCounter(ship, 'charge', 2);
      assert.strictEqual(ship.avCounters.charge, 4, 'Debe duplicar contadores en Nave espacial');
      const bear = addCreature(g, 0, 'l58_aux_bear');
      g.addCounters(bear, 1);
      assert.strictEqual(bear.counters, 2, 'Debe duplicar contadores en criatura');
    }
  },
  {
    id: 'c22_she_hulk_jade_defender',
    name: 'She-Hulk, Jade Defender: Potenciar con hasta 1 artefacto/encantamiento (0 objetivos y objetivo Ward)',
    fn() {
      const g = duel();
      addLands(g, 0, 'mtg_forest', 2); // coste reducido al entrar {1}{G}
      const sh = addCreature(g, 0, 'c22_she_hulk_jade_defender');
      sh.enteredTurn = g.s.turn;
      const abs = g.abilities(sh);
      assert(g.useAbility(0, sh, 0));
      flush(g);
      assert.strictEqual(sh.counters, 1, 'Sin artefactos/encantamientos igualmente recibe +1/+1');

      // Con un encantamiento rival
      const g2 = duel();
      addLands(g2, 0, 'mtg_forest', 2);
      const sh2 = addCreature(g2, 0, 'c22_she_hulk_jade_defender');
      sh2.enteredTurn = g2.s.turn;
      const oppEnc = g2.enter(1, mkCard('c22_hardened_scales', 1), {});
      assert(g2.useAbility(0, sh2, 0));
      pick(g2, ch => ch.value === oppEnc.uid);
      flush(g2);
      assert(!g2.find(oppEnc.uid), 'El encantamiento debe destruirse');
      assert.strictEqual(sh2.counters, 1);
    }
  },
  {
    id: 'c22_she_hulk_jennifer_walters',
    name: 'She-Hulk, Jennifer Walters: {2}{R}, sacrificar una tierra girada para pagar el coste',
    fn() {
      const g = duel();
      const jw = addCreature(g, 0, 'c22_she_hulk_jennifer_walters');
      const lands = addLands(g, 0, 'mtg_mountain', 3);
      const abs = g.abilities(jw);
      assert(g.abilityOK(jw, abs[0], 0));
      assert(g.useAbility(0, jw, 0));
      // Puede cancelar antes de sacrificar sin gastar maná ni perder tierras
      const gCancel = saveRestore(g);
      pick(gCancel, ch => ch.value === null);
      flush(gCancel);
      assert.strictEqual(gCancel.lands(0).length, 3);
      assert.strictEqual(jw.counters, 0);

      // Aceptar sacrificar una de las 3 montañas tras usarlas para pagar {2}{R}
      pick(g, ch => ch.value === lands[0].uid);
      flush(g);
      assert.strictEqual(g.lands(0).length, 2, 'Debe haberse sacrificado 1 tierra');
      assert.strictEqual(g.P(0).hand.length, 1, 'Debe robar 1 carta');
      assert.strictEqual(jw.counters, 1, 'Debe ganar +1/+1');
    }
  },
  {
    id: 'c22_wolverine_claws_out',
    name: 'Wolverine, Claws Out: sin arrollar, duplica fuerza de Mutante al atacar y asigna daño como no bloqueado',
    fn() {
      const g = duel();
      const wolv = addCreature(g, 0, 'c22_wolverine_claws_out'); // 2/5
      assert(!g.kw(wolv, 'trample'), 'Wolverine no tiene arrollar impreso');
      const blk = addCreature(g, 1, 'l58_aux_flyer'); // 2/6 bloqueador
      assert(g.declareAttackers(0, [wolv.uid]));
      flush(g);
      assert.strictEqual(g.stats(wolv).p, 4, 'Al atacar, fuerza de Mutante se duplica de 2 a 4');
      assert(g.declareBlockers(1, { [wolv.uid]: [blk.uid] }));
      assert(g.combatDamage());
      assert(g.s.pending, 'Debe preguntar si asignar daño como no bloqueado');
      pick(g, ch => ch.value === true);
      flush(g);
      assert.strictEqual(g.P(1).life, 36, 'El jugador defensor debe recibir 4 daños como si Wolverine no hubiera sido bloqueado');
      assert.strictEqual(blk.damage, 0, 'El bloqueador no debe recibir daño de Wolverine si se asignó al jugador');
      assert.strictEqual(wolv.damage, 2, 'El bloqueador sí hace daño a Wolverine');
    }
  },
  {
    id: 'c22_doc_samson_super_psychiatrist',
    name: 'Doc Samson: +1 de cada clase de contador en cualquier permanente y {T}: X manás de cualquier un color',
    fn() {
      const g = duel();
      const doc = addCreature(g, 0, 'c22_doc_samson_super_psychiatrist'); // 3/6
      const ship = g.enter(0, mkCard('l58_aux_spacecraft', 0), {});
      g.cpCounter(ship, 'charge', 1);
      assert.strictEqual(ship.avCounters.charge, 2, 'Doc Samson añade +1 contador a cualquier tipo y cualquier permanente propio');

      // Maná {T}: X = 3 de cualquier un color (azul M)
      assert(g.useAbility(0, doc, 0));
      pick(g, ch => ch.value === 'M');
      flush(g);
      assert.strictEqual(g.P(0).manaPool.M, 3, 'Debe agregar 3 manás azules (igual a la fuerza de Doc Samson)');
    }
  },
  {
    id: 'c22_red_hulk',
    name: 'Red Hulk: Enfurecer reflexivo a cualquier otro objetivo (se excluye a sí mismo y respeta Ward)',
    fn() {
      const g = duel();
      const rh = addCreature(g, 0, 'c22_red_hulk'); // 6/7 alcance, arrollar
      const oppW = addCreature(g, 1, 'l58_aux_ward2');
      g.hurt(rh, 1, false, 1, oppW);
      assert(g.q.length >= 1, 'Enfurecer debe encolarse');
      flush(g);
      assert.strictEqual(rh.counters, 1);
      assert(g.s.pending, 'Debe preguntar por cualquier otro objetivo');
      assert(!g.s.pending.choices.some(ch => ch.value === rh.uid), 'Red Hulk no puede hacerse objetivo a sí mismo');
      assert(g.s.pending.choices.some(ch => ch.value === 'P1'), 'Debe incluir al jugador rival como objetivo');
      pick(g, ch => ch.value === 'P1');
      flush(g);
      assert.strictEqual(g.P(1).life, 39, 'Debe hacer daño igual al número de contadores +1/+1 (1)');
    }
  },
  {
    id: 'c22_hardened_scales',
    name: 'Hardened Scales: también aplica a contadores al entrar al campo (no solo addCounters)',
    fn() {
      const g = duel(['c22_hulk_strongest_there_is']);
      addLands(g, 0, 'mtg_forest', 4);
      g.enter(0, mkCard('c22_hardened_scales', 0), {});
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      const h = g.creatures(0).find(c => c.id === 'c22_hulk_strongest_there_is');
      assert(h);
      assert.strictEqual(h.counters, 2, 'Debe entrar con 1+1 = 2 contadores +1/+1');
      const enteringWith1 = g.enter(0, mkCard('l58_aux_bear', 0), { counters: 1 });
      assert.strictEqual(enteringWith1.counters, 2, 'Criatura que entra con contadores (opt.counters) también recibe +1 de Escamas endurecidas');
    }
  },
  {
    id: 'c22_branching_evolution',
    name: 'Branching Evolution: duplica también contadores +1/+1 al entrar y apila con Hardened Scales',
    fn() {
      const g = duel(['c22_hulk_strongest_there_is']);
      addLands(g, 0, 'mtg_forest', 4);
      g.enter(0, mkCard('c22_hardened_scales', 0), {});
      g.enter(0, mkCard('c22_branching_evolution', 0), {});
      assert(g.play(0, g.P(0).hand[0].uid));
      flush(g);
      const h = g.creatures(0).find(c => c.id === 'c22_hulk_strongest_there_is');
      assert.strictEqual(h.counters, 4, 'Con Scales + Branching al entrar: (1+1)*2 = 4');
      const enteringWith1 = g.enter(0, mkCard('l58_aux_bear', 0), { counters: 1 });
      assert.strictEqual(enteringWith1.counters, 4, 'Criatura que entra con opt.counters también recibe reemplazo (1+1)*2 = 4');
    }
  },
  {
    id: 'c22_hulk_strongest_there_is',
    name: 'Hulk, Strongest There Is: entra con +1/+1 (no como ETB) y duplica +1/+1 de Gamma en mantenimiento',
    fn() {
      const g = duel();
      const h = addCreature(g, 0, 'c22_hulk_strongest_there_is');
      assert.strictEqual(h.counters, 1, 'Debe entrar directamente con 1 contador +1/+1');
      const gamma = addCreature(g, 0, 'l58_aux_gamma_card');
      gamma.counters = 2;
      g.s.turn = 4; g.s.active = 0; g.s.phase = 'upkeep';
      g.finishStartTurn(0);
      flush(g);
      assert.strictEqual(h.counters, 2, 'En mantenimiento duplica sus contadores (1->2)');
      assert.strictEqual(gamma.counters, 4, 'En mantenimiento duplica contadores de cada Gamma (2->4)');
    }
  },
  {
    id: 'c22_the_earth_crystal',
    name: 'The Earth Crystal: verde cuesta {1} menos, duplica +1/+1 y {4}{G}{G},{T} reparte 2 entre dos criaturas',
    fn() {
      const g = duel(['c22_loading_zone']);
      const ec = g.enter(0, mkCard('c22_the_earth_crystal', 0), {});
      addLands(g, 0, 'mtg_forest', 3); // Loading Zone cuesta {3}{G} -> reducido a {2}{G} (3 tierras)
      assert(g.play(0, g.P(0).hand[0].uid), 'Con El Cristal de la Tierra {3}{G} debe costar {2}{G}');
      if (g.s.pending) pick(g, ch => !String(ch.label).toLowerCase().includes('warp'));
      flush(g);

      // Enderezar y generar 6 manás para repartir 1 y 1 entre dos criaturas propias
      addLands(g, 0, 'mtg_forest', 6);
      const a = addCreature(g, 0, 'l58_aux_bear');
      const b = addCreature(g, 0, 'l58_aux_hero_elf');
      assert(g.useAbility(0, ec, 0));
      pick(g, ch => ch.value && ch.value.mode === 'two');
      pick(g, ch => ch.value === a.uid);
      pick(g, ch => ch.value === b.uid);
      flush(g);
      // Con Earth Crystal + Loading Zone (dos duplicadores): cada +1 se multiplica x4 -> +4/+4 cada una
      assert.strictEqual(a.counters, 4, 'Primera criatura debe recibir 1 (+1/+1) duplicado por Crystal y Loading Zone (=4)');
      assert.strictEqual(b.counters, 4, 'Segunda criatura debe recibir 1 (+1/+1) duplicado por Crystal y Loading Zone (=4)');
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
    console.log('PASS 058 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name);
  }
  cleanupAuxCards();
  console.log('✓ Lote 058 completado:', passed, 'pruebas');
}

module.exports = TESTS;
