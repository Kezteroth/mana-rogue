/* Sucesora de test_heroes_034 (v0.2.73). Adaptado: portadas de C6/C7 en .webp y la jerarquía de rarezas 16/20/10/4
 * sustituida por la rareza de sobre actual (rarezas-personalizadas.js, fijada con el simulador). Retirada la regla de
 * rarezas por nivel de mazo (las listas se reescribieron en mazos-rivales-rush-041.js, 0.2.41). */
/* Pruebas de C6 (Capitán América) y C7 (Nick Fury): sobres, rarezas, inicio de expedición, mecánicas y simulación IA. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('./load.cjs');
const { CARDS: C, PACKS, CHARACTERS, STARTERS, Duel, Run, AI } = M;

const id = name => {
  const k = Object.keys(C).find(x => C[x].name === name && !C[x].backOf && !C[x].token);
  assert(k, 'Carta no encontrada: ' + name);
  return k;
};
const lab = (seed = 34) => {
  const d = Array(20).fill('mtg_plains');
  const g = new Duel({ seed, players: [{ name: 'Yo', deck: d }, { name: 'Rival', deck: d, ai: true }] });
  g.keep();
  for (const land of ['mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_island', 'mtg_island', 'mtg_mountain', 'mtg_mountain', 'mtg_forest', 'mtg_forest', 'mtg_swamp']) {
    g.enter(0, g.mk(land), {});
  }
  g.P(0).hand = [];
  g.P(1).hand = [];
  g.flush();
  return g;
};
const put = (g, name, pl = 0) => { const c = g.mk(id(name)); g.enter(pl, c, {}); g.flush(); return g.find(c.uid); };
const give = (g, name, pl = 0) => { const c = g.mk(id(name)); g.P(pl).hand.push(c); return c; };
const drain = g => { for (let n = 0; n < 20 && g.s.pending; n++) g.choose(0); g.flush(); };

test('21+ personajes, 9+ jugables, retratos nuevos (incluyendo Dr Doom) y listas 20/25/30 válidas', () => {
  /* 042-fase4-heroes */ assert(Object.keys(CHARACTERS).length >= 21);
  assert(Object.keys(STARTERS).length >= 9);
  for (const p of ['art/portraits/capitanamerica.webp', 'art/portraits/nickfury.webp', 'art/portraits/doom.webp', 'art/packs/c6.webp', 'art/packs/c7.webp']) {
    assert(fs.statSync(path.join(__dirname, '../assets', p)).size > 10000, 'Falta imagen: ' + p);
  }
  for (const cid of ['capitanamerica', 'nickfury']) {
    const ch = CHARACTERS[cid];
    assert(ch.playable);
    assert.deepEqual(ch.tiers.map(t => M.expand(t).length), [20, 25, 30]);
    assert.deepEqual(ch.tierLife, [10, 20, 20]);
    // La regla de rarezas por nivel (nivel 3 solo raras/míticas) dejó de aplicarse al reescribir las listas en mazos-rivales-rush-041.js (0.2.41).
  }
});

test('C6 y C7: 50 cartas únicas cada uno, rarezas de sobre actuales, aperturas equilibradas e inicio 2 propios + 1 B al azar', () => {
  for (const [pid, charId] of [['c6', 'capitanamerica'], ['c7', 'nickfury']]) {
    const p = PACKS[pid], ls = M.packLists(p), all = ls.common.concat(ls.rare);
    assert.equal(all.length, 50);
    assert.equal(new Set(all.map(k => C[k].name)).size, 50);
    const counts = { C: 0, U: 0, R: 0, M: 0 };
    for (const k of all) {
      const r = M.packRarity(p, k);
      counts[r.mythic ? 'M' : { 1: 'C', 2: 'U', 3: 'R' }[r.r]]++;
      assert(fs.existsSync(path.join(__dirname, '../assets', C[k].faceImage)), 'Falta cara: ' + k);
    }
    // rarezas de sobre actuales (rarezas-personalizadas.js, simulador): todas presentes y coherentes con p.rarities
    const want = { C: 0, U: 0, R: 0, M: 0 }; for (const k of all) want[(p.rarities || {})[k] || (C[k].mythic ? 'M' : { 1: 'C', 2: 'U', 3: 'R' }[C[k].r])]++;
    assert.deepEqual(counts, want); for (const r of ['C', 'U', 'R', 'M']) assert(counts[r] > 0, pid + ' sin ' + r);
    const mw = p.mythicWeight == null ? 0.5 : p.mythicWeight; // misma fórmula de la ranura superior
    assert.ok(Math.abs(Run.packOdds(pid).mythic - mw * counts.M / (counts.R + mw * counts.M)) < 1e-9);

    const run = Run.create(charId, 340);
    const packs = run.reveal.filter(x => !x.star);
    assert.equal(packs.length, 3);
    assert.equal(packs.filter(x => x.pack === pid).length, 2);
    assert(packs[2] && PACKS[packs[2].pack]);
    assert.equal(run.deck.length, 1);
    const starId = run.col.find(x => x.k === run.deck[0]).id;
    assert(M.packRarity(p, starId).mythic);

    for (let n = 0; n < 100; n++) {
      const pulled = Run.openPack(run, pid);
      assert.equal(pulled.length, 8);
      assert.equal(new Set(pulled).size, 8);
      const prem = pulled.filter(k => Run.tierOf(k, p) === 'premium').length;
      assert(prem === 1 || prem === 2);
      assert.equal(pulled.filter(k => Run.tierOf(k, p) === 'common').length, 6 - prem);
      assert.equal(pulled.filter(k => Run.tierOf(k, p) === 'uncommon').length, 2);
    }
  }
});

test('Captain America Team Leader y Super-Soldier (contador de escudo + antimaleficio)', () => {
  const g = lab();
  const cap = put(g, 'Captain America, Team Leader');
  const hero = put(g, 'Agent Maria Hill');
  assert.equal(cap.counters, 1);
  assert.equal(hero.counters, 1);
  assert(g.kw(hero, 'haste') && g.kw(hero, 'vigilance'));

  const ss = put(g, 'Captain America, Super-Soldier');
  assert.equal(ss.avCounters.shield, 1);
  assert(g.kw(hero, 'hexproof'));
  const dealt = g.hurt(ss, 5, false, 1, null);
  assert.equal(dealt, 0);
  assert.equal(ss.avCounters.shield, 0);
  assert(g.find(ss.uid));
});

test('Teamwork activa bonificación de Helicarrier Strike y dispara Agent Maria Hill', () => {
  const g = lab();
  const maria = put(g, 'Agent Maria Hill');
  const foe = put(g, 'Hercules, Prince of Power', 1);
  const strike = give(g, 'Helicarrier Strike');
  // Helicarrier Strike (c7_019, v0.2.74) exige criatura atacante o bloqueadora según Oracle.
  g.s.phase = 'combat';
  g.s.attackers = [foe.uid];
  assert(g.play(0, strike.uid, [foe.uid]));
  assert.equal(g.s.pending.action.kind, 'h34_teamwork');
  g.choose(0);
  drain(g);
  assert.equal(maria.counters, 1);
  assert.equal(g.P(0).hand.length, 1);
  assert(!g.find(foe.uid));
});

test('Advancing the Spirit hace gratis el primer Power-up y Nick Fury despliega Héroe de las 7 superiores', () => {
  const g = lab();
  put(g, 'Advancing the Spirit');
  const fury = put(g, 'Nick Fury, Agent of S.H.I.E.L.D.');
  const marvel = g.mk(id("Captain Marvel, Earth's Protector"));
  g.P(0).lib.unshift(marvel);
  const k = g.abilities(fury).findIndex(a => a.powerup34);
  assert(k >= 0);
  const cost = g.abilityCost(fury, g.abilities(fury)[k]);
  assert.equal(cost.g, 0);
  assert.equal(cost.c.length, 0);
  assert(g.useAbility(0, fury, k));
  drain(g);
  assert.equal(fury.counters, 2);
  assert(g.find(marvel.uid));
});

test('Saga Origin of the Avengers progresa I -> II -> III y se sacrifica al completar', () => {
  const g = lab();
  const saga = put(g, 'Origin of the Avengers');
  drain(g);
  assert.equal(saga.avCounters.lore, 1);
  g.s.turn += 2;
  g.s.active = 0; g.s.phase = 'main1';
  g.finishStartTurn(0); drain(g);
  assert.equal(saga.avCounters.lore, 2);
  g.s.turn += 2;
  g.s.active = 0; g.s.phase = 'main1';
  g.finishStartTurn(0); drain(g);
  assert(!g.find(saga.uid));
});

test('Jennifer Walters y King T\'Challa se transforman y Shang-Chi duplica contadores', () => {
  const g = lab();
  const jen = put(g, 'Jennifer Walters / The Sensational She-Hulk');
  assert(!g.canInstant(1));
  const tk = g.abilities(jen).findIndex(a => /transformar/i.test(a.label));
  assert(g.useAbility(0, jen, tk));
  drain(g);
  assert.equal(g.find(jen.uid).id, 'c7_026__b');

  const mentor = put(g, 'Shang-Chi, Martial Mentor');
  g.addCounters(mentor, 2);
  assert.equal(mentor.counters, 4);
});

test('Simulación de IA entre Capitán América y Nick Fury en los 3 niveles sin bloqueos', () => {
  for (let tier = 0; tier < 3; tier++) {
    const d0 = M.expand(CHARACTERS.capitanamerica.tiers[tier]);
    const d1 = M.expand(CHARACTERS.nickfury.tiers[tier]);
    const g = new Duel({ seed: 100 + tier, players: [
      { name: 'Capitán América', deck: d0, ai: true },
      { name: 'Nick Fury', deck: d1, ai: true }
    ] });
    AI.simulate(g, 160);
    assert(g.s.turn >= 1, 'Simulación fallida en tier ' + tier);
  }
});
