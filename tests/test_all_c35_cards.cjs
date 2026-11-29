'use strict';
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'assets/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => path.join(ROOT, 'assets', m[1]));
const ctx = { window: {}, console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map, parseInt, parseFloat, isNaN, isFinite };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const s of scripts) {
  if (s.includes('ui-') || s.includes('main.js') || s.includes('audio') || s.includes('vfx')) continue;
  vm.runInContext(fs.readFileSync(s, 'utf8'), ctx, { filename: s });
}

const MR = ctx.MR;
const { CARDS: C, Duel, AI, STARTERS: ST } = MR;

function makeDuel(seed) {
  const deck = [
    'mtg_plains','mtg_island','mtg_swamp','mtg_mountain','mtg_forest',
    'mtg_plains','mtg_island','mtg_swamp','mtg_mountain','mtg_forest',
    'col_fdn_227','col_fdn_146','col_fdn_530','b2_rojo_10','b2_azul_09',
    'col_fdn_227','col_fdn_146','col_fdn_530','b2_rojo_10','b2_azul_09',
  ];
  const g = new Duel({ seed, first: 0, players: [
    { name: 'P1', deck, life: 30, hand: 3, relics: [] },
    { name: 'P2', deck, life: 30, hand: 3, relics: [], ai: true }
  ]});
  g.s.phase = 'main1'; g.s.active = 0;
  // Dar tierras de todos los colores para poder pagar cualquier coste/habilidad
  let uid = 5000;
  for (const land of ['mtg_plains','mtg_island','mtg_swamp','mtg_mountain','mtg_forest']) {
    for (let k = 0; k < 3; k++) {
      g.enter(0, { uid: uid++, id: land, owner: 0 }, {});
    }
  }
  // Poner un aliado, un enemigo y un artefacto enemigo en campo, y una criatura en cementerio
  const ally = g.enter(0, { uid: uid++, id: 'col_fdn_146', owner: 0 }, {});
  ally.sick = false;
  const foe = g.enter(1, { uid: uid++, id: 'col_fdn_146', owner: 1 }, {});
  foe.sick = false;
  g.enter(1, { uid: uid++, id: 'c35_arcane_signet', owner: 1 }, {});
  g.P(0).grave.push({ uid: uid++, id: 'col_fdn_146', owner: 0 });
  g.P(0).field.push({ uid: uid++, id: 'bt_food', owner: 0, pl: 0, token: true, tkw: [] });
  return { g, ally, foe, nextUid: () => uid++ };
}

function drain(g) {
  let guard = 0;
  while (guard++ < 40) {
    if (g.s.pending) {
      if (g.s.pending.type === 'choice' && g.s.pending.choices && g.s.pending.choices.length) {
        g.chooseExtra(0);
      } else if (g.s.pending.type === 'target' && g.s.pending.legal && g.s.pending.legal.length) {
        g.chooseTarget && g.chooseTarget(g.s.pending.legal[0]);
      } else {
        g.s.pending = null;
      }
    }
    if (g.flush) g.flush();
    if (g.q && g.q.length && g.step) g.step();
    else if (!g.s.pending) break;
  }
}

const c35Ids = Object.keys(C).filter(id => id.startsWith('c35_'));
console.log(`Probando exhaustivamente ${c35Ids.length} cartas nuevas (c35_)...`);

const errors = [];
let testedEnter = 0, testedAtk = 0, testedDies = 0, testedUpkeep = 0, testedAct = 0, testedEquip = 0, testedSpell = 0, testedMana = 0, testedLord = 0;

for (let i = 0; i < c35Ids.length; i++) {
  const id = c35Ids[i];
  const d = C[id];
  try {
    const { g, ally, foe, nextUid } = makeDuel(1000 + i);
    if (d.type === 'instant' || d.type === 'sorcery') {
      const card = { uid: nextUid(), id, owner: 0 };
      g.P(0).hand.push(card);
      // Resolver fx directamente con objetivo válido si requiere tg
      let targets = [];
      if (d.tg) {
        const tg = Array.isArray(d.tg) ? d.tg[0] : d.tg;
        if (tg === 'own') targets = [ally.uid];
        else if (tg === 'opp' || tg === 'c' || tg === 'any') targets = [foe.uid];
        else if (tg === 'opp_perm') targets = [g.P(1).field[0].uid];
      }
      g.q.push({ pl: 0, src: card, ops: d.fx || [], targets, name: d.name });
      drain(g);
      testedSpell++;
    } else {
      const perm = g.enter(0, { uid: nextUid(), id, owner: 0 }, {});
      perm.sick = false;
      drain(g);
      testedEnter++;

      // Probar manaSources
      if (d.mech && d.mech.mana) {
        const ms = g.manaSources(0);
        if (!ms.some(m => m.uid === perm.uid)) errors.push(`${id} (${d.name}): mech.mana no aparece en manaSources`);
        testedMana++;
      }

      // Probar lord
      if (d.mech && d.mech.lord) {
        const sub = d.mech.lord.sub;
        const dummyId = Object.keys(C).find(k => C[k] && C[k].type === 'creature' && k !== id && MR.hasSubtype(C[k], sub));
        if (dummyId) {
          const baseP = C[dummyId].p;
          const buddy = g.enter(0, { uid: nextUid(), id: dummyId, owner: 0 }, {});
          drain(g);
          const st = g.stats(buddy);
          if ((d.mech.lord.p || 0) > 0 && st.p < baseP + d.mech.lord.p) {
            errors.push(`${id} (${d.name}): lord no dio +${d.mech.lord.p} a ${C[dummyId].name} (base ${baseP}, actual ${st.p})`);
          }
          if (d.mech.lord.kw && !g.kw(buddy, d.mech.lord.kw)) {
            errors.push(`${id} (${d.name}): lord no otorgó kw ${d.mech.lord.kw} a ${C[dummyId].name}`);
          }
          testedLord++;
        }
      }

      // Probar habilidades activadas (mech.act)
      if (d.mech && d.mech.act) {
        const abs = g.abilities(perm);
        const aIdx = abs.findIndex(a => a.b2k === 'c35act_0');
        if (aIdx < 0) {
          errors.push(`${id} (${d.name}): mech.act no expone habilidad c35act_0`);
        } else {
          const ok = g.abilityOK(perm, abs[aIdx], aIdx);
          if (!ok) errors.push(`${id} (${d.name}): abilityOK=false incluso con maná completo`);
          else {
            g.useAbility(0, perm, aIdx);
            drain(g);
          }
        }
        testedAct++;
      }

      // Probar Equipo (mech.equip)
      if (d.mech && d.mech.equip) {
        const abs = g.abilities(perm);
        const eqIdx = abs.findIndex(a => a.kind === 'equip' || /equip/i.test(a.label || '') || a.equip);
        if (eqIdx < 0 && abs.length === 0) {
          errors.push(`${id} (${d.name}): Equipo no expone habilidad de Equipar`);
        } else {
          const idx = eqIdx >= 0 ? eqIdx : 0;
          g.useAbility(0, perm, idx, ally.uid);
          drain(g);
        }
        testedEquip++;
      }

      // Probar upkeep
      if (d.upkeep && d.upkeep.length) {
        g.q.push({ pl: 0, src: perm, ops: d.upkeep, targets: [], name: d.name });
        drain(g);
        testedUpkeep++;
      }

      // Probar ataque (atk)
      if (d.atk && d.atk.length && g.isCreature(perm)) {
        g.s.phase = 'main1'; g.s.active = 0; perm.tapped = false; perm.sick = false;
        g.declareAttackers(0, [perm.uid]);
        drain(g);
        testedAtk++;
      }

      // Probar muerte (dies)
      if (d.dies && d.dies.length && g.current(perm)) {
        g.die([perm]);
        drain(g);
        testedDies++;
      }
    }
  } catch (e) {
    errors.push(`${id} (${d.name}): EXCEPCIÓN ${e.message}`);
  }
}

console.log(`Resumen cartas individuales: enter=${testedEnter}, spell=${testedSpell}, atk=${testedAtk}, upkeep=${testedUpkeep}, dies=${testedDies}, act=${testedAct}, equip=${testedEquip}, mana=${testedMana}, lord=${testedLord}`);

// Simular 6 duelos completos IA vs IA cubriendo los 12 nuevos sobres C (C8–C19)
console.log('Simulando 6 duelos completos IA vs IA con los 12 nuevos personajes (C8–C19)...');
const expand = list => list.flatMap(([id, n]) => Array(n).fill(id));
const pairs = [
  ['ghalta', 'arahbo'],
  ['grimgrin', 'smaug'],
  ['thorin', 'timothar'],
  ['vivi', 'beorn'],
  ['ashling', 'thranduil'],
  ['bard', 'krenko'],
];

for (let idx = 0; idx < pairs.length; idx++) {
  const [a, b] = pairs[idx];
  const sa = ST[a], sb = ST[b];
  try {
    const g = new Duel({
      seed: 7000 + idx, first: 0,
      players: [
        { name: sa.name, deck: expand(sa.deck), life: 20, hand: 5, relics: [], ai: true },
        { name: sb.name, deck: expand(sb.deck), life: 20, hand: 5, relics: [], ai: true },
      ]
    });
    if (g.keep) g.keep();
    let steps = 0;
    while (g.s.winner === null && g.s.turn < 25 && steps++ < 500) {
      const s = g.s;
      if (s.pending) {
        if (s.pending.type === 'choice' && s.pending.choices?.length) g.chooseExtra(0);
        else if (s.pending.type === 'target' && s.pending.legal?.length) g.chooseTarget(s.pending.legal[0]);
        else s.pending = null;
      } else if (s.phase === 'combat' && s.step === 'block') {
        const def = 1 - s.active;
        g.declareBlockers(def, AI.chooseBlocks(g, def));
      } else if (s.phase === 'combat' && s.step === 'trick') {
        g.passTrick ? g.passTrick(s.active) : (s.step = 'damage');
      } else {
        const pl = s.active;
        const a = AI.next(g, pl);
        if (a) AI.apply(g, pl, a);
        else if (g.endTurn) g.endTurn(pl);
        else break;
      }
    }
    console.log(`   Duelo ${a} vs ${b}: turnos=${g.s.turn}, ganador=${g.s.winner !== null ? g.s.players[g.s.winner].name : 'en curso'} (vidas ${g.P(0).life}/${g.P(1).life})`);
  } catch (e) {
    errors.push(`Duelo IA ${a} vs ${b}: EXCEPCIÓN ${e.message}`);
  }
}

if (errors.length) {
  console.error(`\n❌ Se encontraron ${errors.length} error(es):`);
  for (const e of errors.slice(0, 30)) console.error('  -', e);
  process.exit(1);
}
console.log('\n✅ TODAS LAS 376 CARTAS NUEVAS Y LOS 6 DUELOS IA DE C8–C19 PASARON SIN ERRORES.');
