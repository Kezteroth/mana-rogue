/* Reglas de motor para el Lote v0.2.60 (25 últimas cartas pendientes de C1: Dr Doom) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};

  const HOOKS = [
    'spellCost', 'playable', 'play', 'sendSpellAway',
    'abilityOK', 'useAbility', 'damageToPlayer',
    'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  function ref60(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function mech(c) {
    return (c && C[c.id] && C[c.id].mech) || {};
  }

  function isArtifact60(g, c) {
    if (!c) return false;
    if (typeof g.permanentType === 'function' && g.permanentType(c, 'artifact')) return true;
    const d = C[c.id] || {};
    return d.type === 'artifact' || (Array.isArray(d.cardTypes) && d.cardTypes.includes('artifact')) || (Array.isArray(d.types) && d.types.includes('Artefacto'));
  }

  function cardMv60(d) {
    if (!d || !d.cost) return 0;
    if (MR.parseCost) return MR.parseCost(d.cost).mv || 0;
    return 0;
  }

  function cardColors60(g, c) {
    if (!c) return [];
    const d = C[c.id] || {};
    const str = (c.el != null ? c.el : d.el) || '';
    const out = [];
    for (const ch of ['S', 'M', 'N', 'F', 'V']) {
      if (str.includes(ch)) out.push(ch);
    }
    return out;
  }

  function cloneCostObj(cst) {
    return {
      g: (cst && cst.g) || 0,
      c: Array.isArray(cst && cst.c) ? cst.c.map(x => Array.isArray(x) ? x.slice() : x) : [],
      x: !!(cst && cst.x)
    };
  }

  function reduceCostByCreature(g, costObj, creat) {
    const out = cloneCostObj(costObj);
    const cols = cardColors60(g, creat);
    // Preferir pagar símbolo de color coincidente; si no, reducir genérico
    for (const col of cols) {
      const ix = out.c.findIndex(p => p === col || (Array.isArray(p) && p.includes(col)));
      if (ix >= 0) {
        out.c.splice(ix, 1);
        return out;
      }
    }
    if (out.g > 0) out.g -= 1;
    return out;
  }

  function canPayWithRemainingConvoke(g, pl, baseCost, convokedUids) {
    let rem = cloneCostObj(baseCost);
    for (const uid of convokedUids) {
      const cr = g.find(uid);
      if (cr) rem = reduceCostByCreature(g, rem, cr);
    }
    if (g.payment(pl, rem) !== null) return true;
    // Simular todas las criaturas enderezadas disponibles ordenadas (coloreadas negras primero)
    const avail = g.creatures(pl).filter(c => !c.tapped && !convokedUids.includes(c.uid));
    avail.sort((a, b) => (cardColors60(g, b).includes('N') ? 1 : 0) - (cardColors60(g, a).includes('N') ? 1 : 0));
    for (const cr of avail) {
      rem = reduceCostByCreature(g, rem, cr);
      if (g.payment(pl, rem) !== null) return true;
    }
    return false;
  }

  function remainingCostAfterConvoke(g, baseCost, convokedUids) {
    let rem = cloneCostObj(baseCost);
    for (const uid of convokedUids) {
      const cr = g.find(uid);
      if (cr) rem = reduceCostByCreature(g, rem, cr);
    }
    return rem;
  }

  function bullseyeHasCost(g, pl) {
    const p = g.P(pl);
    const hasArt = (p.field || []).some(x => isArtifact60(g, x));
    const hasNonland = (p.hand || []).some(h => C[h.id] && C[h.id].type !== 'land');
    return hasArt || hasNonland;
  }

  function askTargetWithWard60(g, pl, uid, afterAction, srcRef) {
    const t = g.find(uid);
    const needsWard = t && t.pl !== pl && typeof uid === 'number' && g.wardFor && g.wardFor(pl, uid);
    if (!needsWard) {
      g.op(afterAction, { pl, src: srcRef || null, targets: [uid] });
      return;
    }
    if (!g.offerWard(pl, uid, {
      kind: 'ability',
      a: { kind: 'l58WardBatch', ops: [afterAction] },
      ctx: { pl, src: srcRef || null, targets: [uid] }
    })) {
      g.op(afterAction, { pl, src: srcRef || null, targets: [uid] });
    }
  }

  /* ── 1. Costes y permisos de lanzamiento (Too Evil, Reanimate, Lethal Scheme) ── */
  P.spellCost = function (pl, d, ctx) {
    const id = typeof d === 'string' ? d : (d && d.id);
    if (this.s._l60LethalFreeCheck && id === 'mox41_c1_lethal_scheme') {
      return { g: 0, c: [] };
    }
    if (this.s._l60LethalCost && id === 'mox41_c1_lethal_scheme') {
      return cloneCostObj(this.s._l60LethalCost);
    }
    return B.spellCost.apply(this, arguments);
  };

  P.playable = function (pl, uid) {
    const p = this.P(pl);
    const card = (p.hand || []).find(x => x.uid === uid);
    if (card) {
      const m = mech(card);
      if (m.tooEvil60) {
        const graveCreats = (p.grave || []).filter(x => C[x.id] && C[x.id].type === 'creature');
        if (!graveCreats.length) return false;
        const hasMv4 = graveCreats.some(x => cardMv60(C[x.id]) <= 4);
        const sumP = this.creatures(pl).filter(c => !c.tapped).reduce((s, c) => s + Math.max(0, this.stats(c).p), 0);
        if (!hasMv4 && !card._l60TeTw && sumP < 4) return false;
      }
      if (m.reanimate60) {
        const anyDead = this.P(0).grave.concat(this.P(1).grave).some(x => C[x.id] && C[x.id].type === 'creature');
        if (!anyDead) return false;
      }
      if (m.lethalScheme60) {
        if (!this.legal(pl, { tg: 'c' }, 0, []).length) return false;
        const fullCost = this.spellCost(pl, C[card.id], { zone: 'hand', card });
        if (!canPayWithRemainingConvoke(this, pl, fullCost, [])) return false;
        this.s._l60LethalFreeCheck = true;
        let ok = false;
        try { ok = B.playable.call(this, pl, uid); }
        finally { delete this.s._l60LethalFreeCheck; }
        return ok;
      }
    }
    return B.playable.apply(this, arguments);
  };

  P.play = function (pl, uid, targets) {
    const p = this.P(pl);
    const card = (p.hand || []).find(x => x.uid === uid);
    if (card) {
      const m = mech(card);
      if (m.tooEvil60 && !this.s._l60TeSkip && this.playable(pl, uid)) {
        const untapped = this.creatures(pl).filter(c => !c.tapped);
        const sumP = untapped.reduce((s, c) => s + Math.max(0, this.stats(c).p), 0);
        const hasMv4 = (p.grave || []).some(x => C[x.id] && C[x.id].type === 'creature' && cardMv60(C[x.id]) <= 4);
        if (sumP >= 4) {
          const choices = untapped.map(c => ({
            label: 'Girar ' + C[c.id].name + ' (F:' + Math.max(0, this.stats(c).p) + ')',
            id: c.id,
            value: c.uid,
            score: 8
          }));
          choices.push({ label: 'Sin Trabajo en equipo (solo valor ≤ 4)', value: 'none', disabled: !hasMv4, score: 2 });
          choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
          this.ask(pl, C[card.id].name + ' · Trabajo en equipo 4', 'Opcional: gira criaturas con fuerza total ≥ 4 para reanimar cualquier criatura.', {
            kind: 'l60_te_tw',
            pl,
            uid,
            targets: targets || [],
            picked: [],
            power: 0,
            hasMv4
          }, choices);
          return true;
        }
      }

      if (m.lethalScheme60 && !this.s._l60LethalSkip && this.playable(pl, uid)) {
        const untapped = this.creatures(pl).filter(c => !c.tapped);
        const baseCost = this.spellCost(pl, C[card.id], { zone: 'hand', card });
        if (untapped.length > 0) {
          const canManaNow = this.payment(pl, baseCost) !== null;
          const choices = untapped.map(c => ({
            label: 'Convocar · girar ' + C[c.id].name + (cardColors60(this, c).includes('N') ? ' ({B} o {1})' : ' ({1})'),
            id: c.id,
            value: c.uid,
            score: 8
          }));
          if (canManaNow) choices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 3 });
          choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
          this.ask(pl, C[card.id].name + ' · Convocar', 'Gira criaturas para ayudar a pagar {2}{B}{B}; cada convocante confabulará.', {
            kind: 'l60_lethal_convoke',
            pl,
            uid,
            targets: targets || [],
            picked: [],
            baseCost
          }, choices);
          return true;
        }
      }
    }
    return B.play.apply(this, arguments);
  };

  P.sendSpellAway = function (a, countered) {
    if (a && a.card) {
      delete a.card._l60TeTw;
      delete a.card._l60ConvokedUids;
    }
    return B.sendSpellAway.apply(this, arguments);
  };

  /* ── 2. Bullseye habilidad activada y Norman Osborn combate ── */
  P.abilityOK = function (c, a, k) {
    if (a && a.kind === 'l60BullseyeAct') {
      if (c.tapped || c.sick || this.blanked(c)) return false;
      if (!bullseyeHasCost(this, c.pl)) return false;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.find(source && source.uid != null ? source.uid : source);
    if (!c) return B.useAbility.apply(this, arguments);
    const a = this.abilities(c)[k];
    if (a && a.kind === 'l60BullseyeAct') {
      if (!this.abilityOK(c, a, k)) return false;
      const costObj = this.abilityCost(c, a);
      if (this.payment(pl, costObj) === null) return false;
      const p = this.P(pl);
      const arts = (p.field || []).filter(x => isArtifact60(this, x));
      const nonlands = (p.hand || []).filter(h => C[h.id] && C[h.id].type !== 'land');
      const choices = [];
      if (arts.length) choices.push({ label: 'Sacrificar un artefacto', value: 'art', score: 6 });
      if (nonlands.length) choices.push({ label: 'Descartar carta que no sea tierra', value: 'disc', score: 5 });
      choices.push({ label: 'Cancelar', value: null, score: -5 });
      this.ask(pl, C[c.id].name, 'Elige el coste adicional para hacer 2 daños a cualquier objetivo.', {
        kind: 'l60_bull_mode',
        pl,
        src: ref60(c),
        isAct: true,
        costStr: a.cost || '3'
      }, choices);
      return true;
    }
    return B.useAbility.apply(this, arguments);
  };

  P.damageToPlayer = function (pl, n, fromPl, src) {
    const r = B.damageToPlayer.apply(this, arguments);
    if (this._b2Combat && n > 0 && src && this.find(src.uid) && src.id === 'c1_070' && mech(src).norman60 && !this.blanked(src)) {
      this.q.push({
        pl: src.pl,
        src: ref60(src),
        name: C[src.id].name,
        ops: [{ k: 'mech', a: 'connive' }]
      });
    }
    return r;
  };

  /* ── 3. Operaciones L60 ── */
  const L60_OPS = {
    l60TooEvil(o, ctx) {
      const pl = ctx.pl;
      const p = this.P(pl);
      const tw = !!(ctx.src && ctx.src._l60TeTw);
      const list = (p.grave || []).filter(x => C[x.id] && C[x.id].type === 'creature' && (tw || cardMv60(C[x.id]) <= 4));
      if (!list.length) return;
      this.ask(pl, 'Too Evil to Stay Dead', 'Elige una carta de criatura de tu cementerio para devolverla al campo.', {
        kind: 'l60_te_reanim',
        pl
      }, list.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: cardMv60(C[x.id]) + 5 })));
    },
    l60BullseyeEtb(o, ctx) {
      const pl = ctx.pl;
      if (!bullseyeHasCost(this, pl)) return;
      const p = this.P(pl);
      const arts = (p.field || []).filter(x => isArtifact60(this, x));
      const nonlands = (p.hand || []).filter(h => C[h.id] && C[h.id].type !== 'land');
      const choices = [];
      if (arts.length) choices.push({ label: 'Sacrificar un artefacto', value: 'art', score: 6 });
      if (nonlands.length) choices.push({ label: 'Descartar carta que no sea tierra', value: 'disc', score: 5 });
      choices.push({ label: 'No hacerlo', value: null, score: 0 });
      this.ask(pl, 'Bullseye, Death Dealer', 'Puedes sacrificar un artefacto o descartar una carta que no sea tierra para hacer 2 daños.', {
        kind: 'l60_bull_mode',
        pl,
        src: ctx.src,
        isAct: false
      }, choices);
    },
    l60BullseyeDmg(o, ctx) {
      const t = o.target;
      const src = ctx.src && (this.find(ctx.src.uid) || ctx.src);
      if (typeof t === 'string' && t[0] === 'P') {
        this.damageToPlayer(+t[1], 2, ctx.pl, src);
      } else {
        const c = this.find(t);
        if (c) this.hurt(c, 2, false, ctx.pl, src);
      }
    },
    l60LethalScheme(o, ctx) {
      const pl = ctx.pl;
      const uid = ctx.targets && ctx.targets[0];
      const t = uid != null && this.find(uid);
      if (t && !this.kw(t, 'indestructible')) this.die([t]);
      const convoked = (ctx.src && ctx.src._l60ConvokedUids) || [];
      for (const cuid of convoked) {
        const cr = this.find(cuid);
        if (cr && this.isCreature(cr)) {
          this.q.push({
            pl,
            src: ref60(cr),
            name: C[cr.id].name,
            ops: [{ k: 'mech', a: 'connive' }]
          });
        }
      }
    }
  };

  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && L60_OPS[o.a]) {
      return L60_OPS[o.a].call(this, o, ctx);
    }
    return B.op.apply(this, arguments);
  };

  /* ── 4. Elecciones L60 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l60_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    switch (a.kind) {
      case 'l60_te_tw': {
        if (v === 'cancel') break;
        if (v === 'none') {
          this.s._l60TeSkip = true;
          try { B.play.call(this, pl, a.uid, a.targets); }
          finally { delete this.s._l60TeSkip; }
          break;
        }
        const picked = a.picked.concat(v);
        const cr = this.find(v);
        const newPow = a.power + (cr ? Math.max(0, this.stats(cr).p) : 0);
        if (newPow >= 4) {
          for (const u of picked) {
            const c = this.find(u);
            if (c) { c.tapped = true; this.emit({ t: 'tap', uid: c.uid }); }
          }
          const card = (this.P(pl).hand || []).find(x => x.uid === a.uid);
          if (card) card._l60TeTw = true;
          this.s._l60TeSkip = true;
          try { B.play.call(this, pl, a.uid, a.targets); }
          finally { delete this.s._l60TeSkip; }
          break;
        }
        const rem = this.creatures(pl).filter(c => !c.tapped && !picked.includes(c.uid));
        const choices = rem.map(c => ({
          label: 'Girar ' + C[c.id].name + ' (F:' + Math.max(0, this.stats(c).p) + ')',
          id: c.id,
          value: c.uid,
          score: 8
        }));
        choices.push({ label: 'Cancelar (sin Trabajo en equipo)', value: 'none', disabled: !a.hasMv4, score: 0 });
        this.ask(pl, 'Too Evil to Stay Dead · Trabajo en equipo 4', 'Fuerza acumulada: ' + newPow + '/4.', {
          kind: 'l60_te_tw',
          pl,
          uid: a.uid,
          targets: a.targets,
          picked,
          power: newPow,
          hasMv4: a.hasMv4
        }, choices);
        return true;
      }

      case 'l60_te_reanim': {
        const p = this.P(pl);
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.grave.splice(ix, 1)[0];
          this.enter(pl, card, {});
        }
        break;
      }

      case 'l60_bull_mode': {
        if (v == null) break;
        const p = this.P(pl);
        if (v === 'art') {
          const arts = (p.field || []).filter(x => isArtifact60(this, x));
          if (!arts.length) break;
          const choices = arts.map(x => ({ label: 'Sacrificar ' + C[x.id].name, id: x.id, value: x.uid, score: 5 }));
          choices.push({ label: a.isAct ? 'Cancelar' : 'No hacerlo', value: null, score: -5 });
          this.ask(pl, 'Bullseye · Sacrificar artefacto', 'Elige el artefacto a sacrificar.', {
            kind: 'l60_bull_cost',
            pl,
            src: a.src,
            isAct: a.isAct,
            costStr: a.costStr,
            mode: 'art'
          }, choices);
          return true;
        }
        if (v === 'disc') {
          const nonlands = (p.hand || []).filter(h => C[h.id] && C[h.id].type !== 'land');
          if (!nonlands.length) break;
          const choices = nonlands.map(h => ({ label: 'Descartar ' + C[h.id].name, id: h.id, value: h.uid, score: 5 }));
          choices.push({ label: a.isAct ? 'Cancelar' : 'No hacerlo', value: null, score: -5 });
          this.ask(pl, 'Bullseye · Descartar carta', 'Elige una carta que no sea tierra para descartar.', {
            kind: 'l60_bull_cost',
            pl,
            src: a.src,
            isAct: a.isAct,
            costStr: a.costStr,
            mode: 'disc'
          }, choices);
          return true;
        }
        break;
      }

      case 'l60_bull_cost': {
        if (v == null) break;
        if (a.isAct) {
          const bull = this.current(a.src);
          if (!bull || bull.tapped) break;
          const costObj = MR.parseCost ? MR.parseCost(a.costStr || '3') : { g: 3, c: [] };
          if (this.payment(pl, costObj) === null || !this.pay(pl, costObj)) break;
          bull.tapped = true;
          this.emit({ t: 'tap', uid: bull.uid });
        }
        if (a.mode === 'art') {
          const perm = this.find(v);
          if (!perm) break;
          this.sacrifice([perm]);
        } else {
          this.discard(pl, v, true);
        }
        const tgs = this.legal(pl, { tg: 'any' }, 0, []);
        if (tgs.length) {
          this.ask(pl, 'Bullseye · 2 daños', 'Elige cualquier objetivo para hacerle 2 daños.', {
            kind: 'l60_bull_target',
            pl,
            src: a.src
          }, this.targetChoices(pl, tgs, false));
          return true;
        }
        break;
      }

      case 'l60_bull_target': {
        if (typeof v === 'string' && v[0] === 'P') {
          if (+v[1] !== pl) this.crime(pl, [v]);
        } else {
          const t = this.find(v);
          if (t && t.pl !== pl) this.crime(pl, [v]);
        }
        askTargetWithWard60(this, pl, v, { k: 'mech', a: 'l60BullseyeDmg', target: v }, a.src);
        break;
      }

      case 'l60_lethal_convoke': {
        if (v === 'cancel') break;
        const doLaunch = pickedList => {
          const card = (this.P(pl).hand || []).find(x => x.uid === a.uid);
          if (!card) return;
          for (const u of pickedList) {
            const c = this.find(u);
            if (c) { c.tapped = true; this.emit({ t: 'tap', uid: c.uid }); }
          }
          card._l60ConvokedUids = pickedList.slice();
          const remCost = remainingCostAfterConvoke(this, a.baseCost, pickedList);
          this.s._l60LethalCost = remCost;
          this.s._l60LethalSkip = true;
          try { B.play.call(this, pl, a.uid, a.targets); }
          finally {
            delete this.s._l60LethalCost;
            delete this.s._l60LethalSkip;
          }
        };
        if (v === 'launch') {
          doLaunch(a.picked);
          break;
        }
        const picked = a.picked.concat(v);
        const remAfter = remainingCostAfterConvoke(this, a.baseCost, picked);
        if (remAfter.g === 0 && remAfter.c.length === 0) {
          doLaunch(picked);
          break;
        }
        const canManaNow = this.payment(pl, remAfter) !== null;
        const remCreats = this.creatures(pl).filter(c => !c.tapped && !picked.includes(c.uid));
        if (!remCreats.length) {
          if (canManaNow) doLaunch(picked);
          break;
        }
        const choices = remCreats.map(c => ({
          label: 'Convocar · girar ' + C[c.id].name + (cardColors60(this, c).includes('N') ? ' ({B} o {1})' : ' ({1})'),
          id: c.id,
          value: c.uid,
          score: 8
        }));
        if (canManaNow) choices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 5 });
        choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
        this.ask(pl, 'Lethal Scheme · Convocar', 'Coste restante: {' + remAfter.g + '}' + (remAfter.c.length ? ' + ' + remAfter.c.join('') : '') + '.', {
          kind: 'l60_lethal_convoke',
          pl,
          uid: a.uid,
          targets: a.targets,
          picked,
          baseCost: a.baseCost
        }, choices);
        return true;
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
