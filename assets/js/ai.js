/* Mana Rogue — IA del rival.
 * Devuelve acciones de una en una (AI.next) para que la interfaz pueda animarlas con pausas;
 * AI.playTurn las encadena sin interfaz (simulaciones y pruebas).
 */
(function (MR) {
  'use strict';
  const { CARDS, parseCost } = MR;
  const mvOf = d => parseCost(d.cost).mv;

  const AI = {
    val(g, c) { const d = CARDS[c.id]; if (!d) return 0; if (d.type !== 'creature') return 3 + mvOf(d); const s = g.stats(c); return 2 + s.p * 2 + s.t + (d.kw ? d.kw.length * 2 : 0) + (c.token ? 0 : mvOf(d)); },

    wantsMulligan(g, i) {
      if (g.s.rush) return false;
      const h = g.P(i).hand, lands = h.filter(c => CARDS[c.id] && CARDS[c.id].type === 'land').length;
      return lands < 2 || lands > h.length - 2;
    },

    /* Valor de una lista de operaciones con unos objetivos dados. */
    opsValue(g, i, ops, tg, main) {
      const opp = 1 - i, me = g.P(i), foe = g.P(opp);
      let v = 0, bonus = 0;
      const killVal = (c, n) => { const s = g.stats(c); return s.t - c.damage <= n ? 10 + AI.val(g, c) : 1; };
      const perm = x => (typeof x === 'number' ? g.find(x) : null);
      for (const o of ops || []) {
        const t = perm(tg[0]);
        switch (o.k) {
          case 'dmg':
            if (o.w === 't') {
              if (typeof tg[0] === 'string') v += +tg[0][1] === opp ? (foe.life <= o.n ? 1000 : o.n * (foe.life <= 8 ? 4 : 2.2)) : -100;
              else if (t) v += t.pl === opp ? killVal(t, o.n) : -60;
            } else if (o.w === 'opps') { for (const c of g.creatures(opp)) v += killVal(c, o.n) - 3; }
            else if (o.w === 'opp') v += foe.life <= o.n ? 1000 : o.n * 2.5;
            else v += 4;
            break;
          case 'destroy': if (t) v += t.pl === opp ? 12 + AI.val(g, t) : -60; break;
          case 'bounce':
            if (o.w === 't') { if (t) v += t.pl === opp ? (t.token ? 8 + AI.val(g, t) : 3 + mvOf(CARDS[t.id]) * 2 + t.counters * 4) : -30; }
            else { const cs = g.creatures(opp); v += cs.length >= 2 ? cs.length * 5 : -5; }
            break;
          case 'pump':
            if (o.w === 'opps') { for (const c of g.creatures(opp)) v += g.stats(c).t - c.damage <= -o.t ? 8 + AI.val(g, c) : 1; v -= 6; }
            else if (o.w === 'own') { const n = g.attackersAvail(i).length + (o.kw && o.kw.includes('haste') ? g.creatures(i).filter(c => c.sick && !c.tapped).length : 0); v += main === 'main1' && n >= 2 ? n * 5 : -5; }
            else v += t && t.pl === i ? -2 : -40;       // los trucos se guardan para el combate
            break;
          case 'ctr':
            if (o.w === 't') { if (t) { v += t.pl === i ? 5 + o.n * 2 : -40; bonus = o.n; } }
            else v += g.creatures(i).length * 3;
            break;
          case 'token': { const d = CARDS[o.id]; v += o.n * (4 + d.p * 2 + d.t); break; }
          case 'draw': v += 6 * (o.n || 1); break;
          case 'lose': v -= o.w === 'opp' ? -o.n * 2.5 : (me.life <= o.n + 3 ? 200 : o.n * 1.5); break;
          case 'drain': v += foe.life <= o.n ? 1000 : o.n * 3; break;
          case 'gain': v += o.n * (me.life < 10 ? 1.5 : 0.6); break;
          case 'discard': v += foe.hand.length ? 6 : 0; break;
          case 'mill': v += 1; break;
          case 'fight': {
            const a = perm(tg[0]), b = perm(tg[1]); if (!a || !b) { v -= 50; break; }
            const sa = g.stats(a), sb = g.stats(b);
            const kills = sa.p + bonus >= sb.t - b.damage || g.kw(a, 'deathtouch'), dies = sb.p >= sa.t + bonus - a.damage || g.kw(b, 'deathtouch');
            v += (kills ? 10 + AI.val(g, b) : 0) - (dies ? AI.val(g, a) : 0) - (kills ? 0 : 8);
            break;
          }
          case 'raise': { const c = me.grave.find(x => x.uid === tg[0]); v += c ? 7 + mvOf(CARDS[c.id]) : -10; break; }
          case 'reanim': { const c = me.grave.find(x => x.uid === tg[0]); if (c) { const d = CARDS[c.id]; v += 10 + d.p * 2 + d.t + mvOf(d); } else v -= 10; break; }
          case 'look': case 'ancestry': case 'pantlaza': case 'discover': v += 7; break;
          case 'basic_search': v += g.lands(i).length < 5 ? 9 : 3; break;
          case 'exile_link': if (t) v += t.pl === opp ? 12 + AI.val(g, t) : -60; break;
          case 'itzquinth': v += g.creatures(opp).length ? 6 : 0; break;
          case 'ramp': v += g.lands(i).length < 6 && (g.basicSearchZone ? g.basicSearchZone(i) : me.lib).some(c => CARDS[c.id].basic) ? 11 : 1; break;
          case 'tap':
            if (o.w === 't') { if (t) v += t.pl === opp && !t.tapped && main === 'main1' && g.attackersAvail(i).length ? 3 + g.stats(t).t : -3; }
            else v += g.creatures(opp).filter(c => !c.tapped).length * 4;
            break;
          case 'b1': v += o.a==='stroke'||o.a==='hell_pay'?t?(t.pl===opp?10+AI.val(g,t):-60):0:o.a==='persist'?12:o.a==='tail_swipe'?8:7; break;
          case 'col': v += o.a === 'aetherize' ? (g.s.attackers.length ? 15 : -50) : 7; break;
          case 'edict': v += g.creatures(opp).length ? 14 : 0; break;
        }
      }
      return v;
    },

    /* Mejor forma de jugar una carta de la mano: { uid, targets, sc } o null. */
    evalPlay(g, i, card, main) {
      const d = CARDS[card.id];
      if (!g.playable(i, card.uid)) return null;
      if (d.type === 'land') {
        const need = g.colorNeeds(i); let sc = 1000;
        for (const e of d.el) sc += (need[e] || 0) * 10;
        if (d.tapped) sc -= 2;
        return { uid: card.uid, targets: [], sc };
      }
      const sp = g.specs(d); let cands = [[]];
      if (sp.length) {
        const t0 = g.legal(i, d, 0, []);
        if (t0.length) { cands = []; const t0Cap = sp[1] ? t0.slice(0, 10) : t0; for (const a of t0Cap) { if (sp[1]) for (const b of g.legal(i, d, 1, [a]).slice(0, 10)) cands.push([a, b]); else cands.push([a]); } }
        else if (!g.optionalTargets(d)) return null;
      }
      const xMech = (MR.mech && MR.mech.of(d).x) || (d.mech && d.mech.x) || (d.b2 && d.b2.x) || ((d.col || {}).x) || (String(d.cost || '').includes('X') ? true : null);
      const xTimes = (xMech && typeof xMech === 'object' && xMech.times) || 1;
      let best = null;
      for (const tg of cands) {
        let maxX = 0;
        if (xMech) {
          const cap = Math.floor(g.manaSources(i, { g: 0, c: [] }).length / xTimes);
          for (let x = cap; x >= 1; x--) {
            if (g.payment(i, g.spellCost(i, d, { card, zone: 'hand', targets: tg, x })) !== null) { maxX = x; break; }
          }
          if (maxX <= 0) continue;
        } else {
          if (g.payment(i, g.costOf(d, tg)) === null) continue;
        }
        let sc;
        if (d.type === 'creature') sc = 20 + mvOf(d) * 3 + d.p + d.t + maxX * 2 + Math.max(0, AI.opsValue(g, i, d.etb, tg, main));
        else if ((d.type === 'enchantment' || d.type === 'artifact')) sc = 18 + mvOf(d) * 3 + maxX * 2;
        else sc = AI.opsValue(g, i, d.fx, tg, main) + maxX * 2;
        if (!best || sc > best.sc) best = { uid: card.uid, targets: tg, sc };
      }
      if (best && d.type === 'creature' && sp.length && best.targets.length && AI.opsValue(g, i, d.etb, best.targets, main) < 0) best.targets = [];
      return best;
    },
    bestPlay(g, i) {
      let best = null;
      for (const card of g.P(i).hand) { const e = AI.evalPlay(g, i, card, g.s.phase); if (e && e.sc > 2 && (!best || e.sc > best.sc)) best = e; }
      return best;
    },

    duel(g, a, b) {       // resultado de a (atacante) contra b (bloqueadora)
      const sa = g.stats(a), sb = g.stats(b);
      let kills = sa.p >= sb.t - b.damage || (sa.p > 0 && g.kw(a, 'deathtouch'));
      let dies = sb.p >= sa.t - a.damage || (sb.p > 0 && g.kw(b, 'deathtouch'));
      if (g.kw(a, 'first') && !g.kw(b, 'first') && kills) dies = false;
      if (g.kw(b, 'first') && !g.kw(a, 'first') && dies) kills = false;
      return { kills, dies };
    },

    chooseAttack(g, i) {
      const me = g.attackersAvail(i), opp = 1 - i, foe = g.P(opp);
      if (!me.length) return [];
      const blockers = g.creatures(opp).filter(b => !b.tapped && !g.kw(b, 'decay'));
      const pw = c => Math.max(0, g.stats(c).p);
      const evades = a => !blockers.some(b => g.canBlock(b, a));
      // ¿Hay letal aunque bloquee lo mejor posible?
      const blockable = me.filter(a => !evades(a)).map(pw).sort((x, y) => y - x);
      const through = me.reduce((n, a) => n + pw(a), 0) - blockable.slice(0, blockers.length).reduce((n, x) => n + x, 0);
      if (through >= foe.life) return me.map(c => c.uid);
      let out = [];
      for (const a of me) {
        if (pw(a) <= 0) continue;
        if (g.kw(a, 'decay') || evades(a)) { out.push(a); continue; }
        const bl = blockers.filter(b => g.canBlock(b, a));
        let ok = true;
        for (const b of bl) { const r = AI.duel(g, a, b); if (r.dies && (!r.kills || AI.val(g, a) > AI.val(g, b) + 2)) { ok = false; break; } }
        if (ok) out.push(a);
      }
      // Si el contraataque sería letal, conserva defensores.
      const threat = g.creatures(opp).reduce((n, c) => n + pw(c), 0);
      if (threat >= g.P(i).life) {
        const stay = g.creatures(i).filter(c => !c.tapped && !g.kw(c, 'decay') && (!out.includes(c) || g.kw(c, 'vigilance'))).length;
        let needKeep = Math.max(0, Math.min(g.creatures(opp).length, 2) - stay);
        out.sort((a, b) => g.stats(a).t - g.stats(b).t);
        while (needKeep-- > 0 && out.length) out.pop();
      }
      return out.map(c => c.uid);
    },

    chooseBlocks(g, i) {
      const atk = g.s.attackers.map(u => g.find(u)).filter(Boolean), map = {};
      let avail = g.creatures(i).filter(b => !b.tapped && !g.kw(b, 'decay'));
      const pw = c => Math.max(0, g.stats(c).p), life = g.P(i).life;
      const order = atk.slice().sort((a, b) => pw(b) - pw(a));
      let incoming = atk.reduce((n, a) => n + pw(a), 0);
      const take = (a, bs) => { map[a.uid] = bs.map(b => b.uid); avail = avail.filter(x => !bs.includes(x)); incoming -= g.kw(a, 'trample') ? Math.min(pw(a), bs.reduce((n, b) => n + g.stats(b).t, 0)) : pw(a); };
      for (const a of order) {
        if (g.kw(a, 'menace')) continue;
        if (g.kw(a, 'menace')) continue;
        let best = null, bs = 0;
        for (const b of avail.filter(b => g.canBlock(b, a))) {
          const r = AI.duel(g, a, b); let sc = 0;
          if (r.kills && !r.dies) sc = 0; else if (!r.kills && r.dies) sc = 100 + AI.val(g, a);       // nota: duel(a,b) → kills = a mata a b
          else if (!r.kills && !r.dies) sc = 50;
          else if (r.kills && r.dies && AI.val(g, a) >= AI.val(g, b)) sc = 30 + AI.val(g, a) - AI.val(g, b);
          if (sc > bs) { bs = sc; best = b; }
        }
        if (best) take(a, [best]);
      }
      if (incoming >= life) for (const a of order) {
        if (incoming < life) break;
        if (map[a.uid]) continue;
        const cand = avail.filter(b => g.canBlock(b, a)).sort((x, y) => AI.val(g, x) - AI.val(g, y));
        const need = g.kw(a, 'menace') ? 2 : 1;
        if (cand.length >= need) take(a, cand.slice(0, need));
      }
      return map;
    },

    /* Truco de combate tras declarar bloqueadores: como mucho un instantáneo que cambie un resultado. */
    trick(g, i) {
      const s = g.s; if (s.phase !== 'combat' || s.step !== 'tricks') return null;
      const opp = 1 - i, attacking = s.active === i;
      const pairs = [];
      for (const au of s.attackers) { const a = g.find(au); if (!a) continue; const bs = (s.blocks[au] || []).map(u => g.find(u)).filter(Boolean); pairs.push({ a, bs }); }
      let best = null;
      for (const card of g.P(i).hand) {
        const d = CARDS[card.id]; if (d.type !== 'instant' || !g.playable(i, card.uid)) continue;
        const o = (d.fx || [])[0]; if (!o) continue;
        for (const { a, bs } of pairs) {
          const mine = attacking ? [a] : bs, theirs = attacking ? bs : [a];
          if (o.k === 'pump' && o.w === 't') {
            for (const m of mine) {
              const sm = g.stats(m);
              if (attacking && !bs.length && !s.blocked[a.uid]) { if (sm.p + (o.p || 0) >= g.P(opp).life && sm.p < g.P(opp).life) best = { uid: card.uid, targets: [m.uid], sc: 1000 }; continue; }
              const foe = theirs[0]; if (!foe) continue;
              const sf = g.stats(foe);
              const before = { kills: sm.p >= sf.t - foe.damage, dies: sf.p >= sm.t - m.damage };
              const after = { kills: sm.p + (o.p || 0) >= sf.t - foe.damage, dies: sf.p >= sm.t + (o.t || 0) - m.damage };
              if (o.kw && o.kw.includes('first') && after.kills && !g.kw(foe, 'first')) after.dies = false;
              const gainV = (after.kills && !before.kills ? AI.val(g, foe) : 0) + (before.dies && !after.dies ? AI.val(g, m) : 0);
              if (gainV > 4 && (!best || gainV > best.sc)) best = { uid: card.uid, targets: [m.uid], sc: gainV };
            }
          } else if (o.k === 'dmg' && o.w === 't') {
            for (const f of theirs) {
              const sf = g.stats(f), m = mine[0];
              if (sf.t - f.damage > o.n || !g.legal(i, d, 0, []).includes(f.uid)) continue;
              const wouldDie = m && (sf.p >= g.stats(m).t - m.damage);
              const sc = AI.val(g, f) + (wouldDie ? AI.val(g, m) : 0);
              if (!best || sc > best.sc) best = { uid: card.uid, targets: [f.uid], sc };
            }
          }
        }
      }
      return best;
    },

    /* Siguiente acción del turno propio. */
    next(g, i) {
      const s = g.s;
      if (s.winner !== null || s.pending || s.active !== i) return null;
      if (s.phase === 'main1' || s.phase === 'main2') {
        const p = AI.bestPlay(g, i);
        if (p && CARDS[g.P(i).hand.find(c => c.uid === p.uid)?.id]?.type === 'land') return { type: 'play', uid: p.uid, targets: p.targets };
        if (g.canPlayRushLand && g.canPlayRushLand(i)) return { type: 'rushLand' };
        if (p) return { type: 'play', uid: p.uid, targets: p.targets };
        const grave = g.P(i).grave.find(c => g.canCastGrave && g.canCastGrave(i,c.uid));
        if(grave)return {type:'grave',uid:grave.uid};
        if(g.canExternal){for(const zone of ['library','exile']){const list=zone==='library'?g.P(i).lib.slice(0,1):g.P(i).exile;const c=list.find(c=>g.canExternal(i,c.uid,zone));if(c)return {type:'external',zone,uid:c.uid};}}
        const cycle = g.P(i).hand.find(c => g.canCycle && g.canCycle(i,c.uid));
        if(cycle)return {type:'cycle',uid:cycle.uid};
        if (g._aiActTurn !== s.turn || g._aiActPl !== i) { g._aiActTurn = s.turn; g._aiActPl = i; g._aiActCounts = {}; g._aiSkipUids = {}; }
        const ability = g.P(i).field.find(c => {
          if (g.blanked && g.blanked(c)) return false;
          if (!g.canActivate || !g.canActivate(c.uid)) return false;
          if (g._aiSkipUids && g._aiSkipUids['ab:' + c.uid]) return false;
          if ((g._aiActCounts && g._aiActCounts[c.uid] || 0) >= 2) return false;
          if (MR.mech && MR.mech.of(CARDS[c.id]).equip && c.attached && (!g.current || g.current(c.attached))) return false;
          if (CARDS[c.id].activated === 'grimgrin' && !(c.tapped && !c.sick && s.phase === 'main1')) return false;
          return true;
        });
        if (ability) return { type: 'ability', uid: ability.uid };
        return s.phase === 'main1' ? { type: 'attack', uids: AI.chooseAttack(g, i) } : { type: 'end' };
      }
      return null;
    },
    apply(g, i, a) {
      if (a.type === 'rushLand') return g.playRushLand(i);
      if (a.type === 'play') return g.play(i, a.uid, a.targets);
      if (a.type === 'external') return g.castExternal(i,a.uid,a.zone);
      if (a.type === 'grave') return g.castGrave(i,a.uid);
      if (a.type === 'cycle') return g.cycle(i,a.uid);
      if (a.type === 'ability') {
        g._aiActCounts = g._aiActCounts || {};
        g._aiActCounts[a.uid] = (g._aiActCounts[a.uid] || 0) + 1;
        const ok = g.activate(i, a.uid);
        if (!ok) { g._aiSkipUids = g._aiSkipUids || {}; g._aiSkipUids['ab:' + a.uid] = true; }
        return ok;
      }
      if (a.type === 'attack') return g.declareAttackers(i, a.uids);
      if (a.type === 'end') return g.endTurn(i);
      return false;
    },

    /* Sin interfaz: juega la partida entera entre dos IA (para pruebas y balance). */
    simulate(g, maxTurns) {
      const steps = { n: 0 };
      if (g.s.phase === 'mulligan') { for (let i = 0; i < 2; i++) if (AI.wantsMulligan(g, i)) g.mulligan(i); g.keep(); }
      while (g.s.winner === null && g.s.turn <= (maxTurns || 80)) {
        if (++steps.n > 5000) throw new Error('La simulación no avanza: fase ' + g.s.phase + '/' + g.s.step);
        g.takeFx();
        const s = g.s, i = s.active;
        if (s.pending) { if (!g.autoChoose()) throw new Error('Decisión pendiente sin salida'); continue; }
        if (s.phase === 'combat') {
          if(s.step==='attack'){if(!g.declareAttackers(i,AI.chooseAttack(g,i)))throw new Error('No se declaran atacantes');continue;}
          if (s.step === 'block') { if (!g.declareBlockers(1 - i, AI.chooseBlocks(g, 1 - i))) throw new Error('Bloqueo ilegal de la IA'); continue; }
          if (s.step === 'tricks') { let t = AI.trick(g, i); if (t && g.play(i, t.uid, t.targets)) continue; t = AI.trick(g, 1 - i); if (t && g.play(1 - i, t.uid, t.targets)) continue; }
          if (!g.combatDamage()) throw new Error('El combate no avanza');
          continue;
        }
        if (s.phase === 'discard') { const h = g.P(i).hand; g.discard(i, h[h.length - 1].uid); continue; }
        const a = AI.next(g, i);
        if (!a || !AI.apply(g, i, a)) throw new Error('Acción ilegal de la IA: ' + JSON.stringify(a) + ' en ' + s.phase);
      }
      return g.s.winner;
    }
  };

  MR.AI = AI;
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
