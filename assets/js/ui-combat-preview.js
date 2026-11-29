/* Mana Rogue · Entrega 2 (2.3): Previsión exacta de combate mediante clon del estado (ui-combat-preview.js)
 * 100% offline. Nunca muta g.s ni estado global. Presupuesto <= 15 ms con respaldo seguro. */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};

  function cloneDuel(g) {
    return MR.Duel.restore(JSON.parse(JSON.stringify(g.s)));
  }

  function runCombatToEnd(sim, def) {
    const beforeLife = [sim.P(0).life, sim.P(1).life];
    const beforeField = new Map();
    for (const pl of [0, 1]) {
      for (const c of sim.P(pl).field) beforeField.set(c.uid, { pl, dmg: c.damage || 0 });   // el motor guarda el daño en c.damage
    }

    let guard = 0;
    while (sim.s.phase === 'combat' && sim.s.winner === null && guard < 12) {
      guard++;
      if (sim.s.pending) { sim.autoChoose(); continue; }
      if (sim.s.step === 'tricks' || sim.s.step === 'second') {
        sim.combatDamage();
      } else if (sim.s.step === 'block') {
        sim.declareBlockers(def, {});
      } else if (sim.s.step === 'attack') {
        break;
      } else {
        if (typeof sim.endCombat === 'function') sim.endCombat();
        else break;
      }
    }
    sim.takeFx(); // descartar eventos del clon

    const alive = new Map();
    for (const pl of [0, 1]) {
      for (const c of sim.P(pl).field) alive.set(c.uid, c);
    }

    const creatures = {};
    for (const [uid, prev] of beforeField.entries()) {
      const now = alive.get(uid);
      if (!now) {
        creatures[uid] = { dies: true, survives: false, dmgTaken: null };
      } else {
        creatures[uid] = { dies: false, survives: true, dmgTaken: Math.max(0, (now.damage || 0) - prev.dmg) };
      }
    }

    const dmgToDef = Math.max(0, beforeLife[def] - sim.P(def).life);
    const atk = 1 - def;
    return {
      dmg: dmgToDef,
      defLifeAfter: sim.P(def).life,
      atkLifeAfter: sim.P(atk).life,
      atkLifeDelta: sim.P(atk).life - beforeLife[atk],
      defLifeDelta: sim.P(def).life - beforeLife[def],
      creatures
    };
  }

  function prepareAttackClone(g, attackers) {
    const sim = cloneDuel(g);
    const atk = sim.s.active;
    if (sim.s.phase === 'main1') {
      sim.beginCombat(atk);
      for (let k = 0; k < 6 && sim.s.pending; k++) sim.autoChoose();
    }
    if (sim.s.phase === 'combat' && sim.s.step === 'attack') {
      sim.declareAttackers(atk, attackers.slice());
      for (let k = 0; k < 6 && sim.s.pending; k++) sim.autoChoose();
    }
    return sim;
  }

  function preview(g, opts) {
    if (!g || !g.s || g.s.winner !== null || g.s.pending) return null;
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const { attackers, blocks } = opts || {};

    try {
      const s = g.s;
      const atkPl = s.active;
      const defPl = 1 - atkPl;

      // Caso A: ya estamos en combate con atacantes declarados (y opcionalmente bloqueos propuestos)
      if (s.phase === 'combat' && s.attackers && s.attackers.length) {
        const sim = cloneDuel(g);
        const effBlocks = blocks || s.blocks || {};
        if (sim.s.step === 'block') {
          sim.declareBlockers(defPl, effBlocks);
          for (let k = 0; k < 6 && sim.s.pending; k++) sim.autoChoose();
        }
        const res = runCombatToEnd(sim, defPl);
        const ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
        if (ms > 15) return { fallback: true, ms };
        return {
          def: defPl,
          dmg: res.dmg,
          unblocked: res,
          probable: null,
          creatures: res.creatures,
          preview: false,
          exact: true,
          approx: false,
          ms
        };
      }

      // Caso B: el jugador está seleccionando atacantes (main1 o combat/attack)
      const atkList = Array.isArray(attackers) ? attackers : [];
      if (!atkList.length) return null;

      // Escenario 1: si no bloquea
      const simUnblocked = prepareAttackClone(g, atkList);
      if (simUnblocked.s.phase === 'combat' && simUnblocked.s.step === 'block') {
        simUnblocked.declareBlockers(defPl, {});
      }
      const unblocked = runCombatToEnd(simUnblocked, defPl);

      // Escenario 2: bloqueo probable (AI.chooseBlocks sobre un clon aparte)
      let probable = null;
      if (MR.AI && typeof MR.AI.chooseBlocks === 'function') {
        const simProb = prepareAttackClone(g, atkList);
        if (simProb.s.phase === 'combat' && simProb.s.step === 'block') {
          const aiBlocks = MR.AI.chooseBlocks(simProb, defPl) || {};
          simProb.declareBlockers(defPl, aiBlocks);
          for (let k = 0; k < 6 && simProb.s.pending; k++) simProb.autoChoose();
        }
        probable = runCombatToEnd(simProb, defPl);
      }

      const ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
      if (ms > 15) return { fallback: true, ms };

      return {
        def: defPl,
        dmg: unblocked.dmg,
        unblocked,
        probable,
        creatures: (probable || unblocked).creatures,
        preview: true,
        exact: true,
        approx: false,
        ms
      };
    } catch (e) {
      return { fallback: true, error: String(e && e.message || e) };
    }
  }

  /* Respaldo para ui-hud.js incoming(): devuelve { def, dmg, preview, exact } o null si debe usar estimación */
  function incomingForHud(g, D) {
    if (!g || !g.s || g.s.winner !== null || g.s.pending) return null;
    const sel = (D && D.sel && D.sel.atk) || [];
    const blocks = (D && D.sel && D.sel.blocks && Object.keys(D.sel.blocks).length) ? D.sel.blocks : undefined;
    const res = preview(g, { attackers: sel, blocks });
    if (!res || res.fallback) return null;
    return res;
  }

  /* Pintar insignias ☠ / ✓ / -N en criaturas participantes (debounce 80 ms) */
  let debounceTimer = null;
  function clearBadges() {
    const duel = document.getElementById('duel');
    if (!duel) return;
    for (const b of duel.querySelectorAll('.cprev-badge')) b.remove();
  }

  function applyBadges(res) {
    clearBadges();
    const duel = document.getElementById('duel');
    if (!duel || !res || res.fallback || !res.creatures) return;
    for (const [uid, info] of Object.entries(res.creatures)) {
      const node = duel.querySelector(`[data-k="c${uid}"]`);
      if (!node) continue;
      if (!info.dies && !info.dmgTaken) continue;
      const b = document.createElement('span');
      b.className = 'cprev-badge ' + (info.dies ? 'dies' : 'survives');
      b.textContent = info.dies ? '☠' : (info.dmgTaken > 0 ? `✓ −${info.dmgTaken}` : '✓');
      node.appendChild(b);
    }
  }

  function scheduleSync(g, D) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const res = incomingForHud(g, D);
      applyBadges(res);
    }, 80);
  }

  UI.combatPreview = {
    preview,
    incomingForHud,
    scheduleSync,
    clearBadges
  };
})(window.MR = window.MR || {});
