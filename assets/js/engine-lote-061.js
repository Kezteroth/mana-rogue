/* Reglas de motor para el Lote v0.2.61 (cierre C1 50/50 + primeras 22 cartas de C2) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};

  const HOOKS = [
    'abilityCost', 'manaSources', 'cpManaDefs', 'afterCast', 'enter',
    'cpBecome', 'abilityEffect', 'resolve', 'cpBattleFinish', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const OLD_AV = {
    castSuspended: AV.castSuspended,
    cpBattlesphere: AV.cpBattlesphere
  };

  function ref61(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }

  function mv61(id) {
    const d = C[id];
    if (!d || !d.cost || !MR.parseCost) return 0;
    return MR.parseCost(d.cost).mv || 0;
  }

  function l61ExtraTokenOp(ops) {
    return (ops || []).some(o => o && o.k === 'mech' && (
      o.a === 'copyAttacking' || o.a === 'clue' || o.a === 'blood' || o.a === 'map' || o.a === 'junk'
    ));
  }

  /* ── 1. Doom's Time Platform (mox41_doom_s_time_platform) ──
   * Al atacar con carta no tierra en cementerio: objetivo obligatorio para todos los jugadores.
   * Al quitar el último contador de tiempo: "puedes" lanzarla gratis (CR 702.62a). */
  AV.mox41SuspendGrave = function (o, ctx) {
    const pl = ctx.pl;
    const p = this.P(pl);
    const cands = (p.grave || []).filter(c => C[c.id] && C[c.id].type !== 'land');
    if (!cands.length) return;
    const n = o.n || 2;
    const opts = cands.map(c => ({
      label: C[c.id].name + ' (suspender ' + n + ')',
      id: c.id,
      value: c.uid,
      score: 8 + mv61(c.id)
    }));
    this.ask(
      pl,
      "Doom's Time Platform",
      'Elige una carta que no sea tierra de tu cementerio para exiliarla con ' + n + ' contadores de tiempo (suspender).',
      { kind: 'l61_doom_suspend', pl, n },
      opts
    );
  };

  AV.castSuspended = function (o, ctx, pl) {
    const p = this.P(pl);
    const c = (p.exile || []).find(x => x.uid === o.uid);
    if (!c || !c.l61SuspendOptional) {
      if (OLD_AV.castSuspended) return OLD_AV.castSuspended.apply(this, arguments);
      return;
    }
    const d = C[c.id];
    if (!d) return;
    if (this.specs(d).length && !this.optionalTargets(d) && !this.legal(pl, d, 0, []).length) {
      delete c.l61SuspendOptional;
      this.log(d.name + ' permanece en el exilio por no tener objetivos legales.');
      return;
    }
    this.ask(
      pl,
      d.name + ' · suspender',
      'Se retiró el último contador de tiempo. ¿Lanzar ' + d.name + ' sin pagar su coste de maná?',
      { kind: 'l61_suspend_cast', pl, uid: c.uid },
      [
        { label: 'Lanzar ' + d.name + ' gratis', id: c.id, value: true, score: 10 + mv61(c.id) },
        { label: 'Dejar en el exilio', value: false, score: -2 }
      ]
    );
  };

  /* ── 2. Living Laser (c1_051) ──
   * Usa la identidad copiable actual (CR 707.2) en lugar de originalCardId,
   * pasa notLegendary desde la creación para no disparar regla de leyendas antes de limpiar,
   * y solo añade al ataque si la ficha resultante es criatura (CR 506.3b). */
  AV.copyAttacking = function (o, ctx, pl, src, t) {
    const base = o.w === 't' ? t : (src && (this.find(src.uid) || src));
    if (!base) return;
    const n = this.b2N(o.n == null ? 1 : o.n, ctx);
    if (!(n > 0)) return;
    const copyId = base.id;
    const mods = Object.assign({}, base.cpCopiable24 ? clone(base.cpCopiable24) : {}, { notLegendary: true });
    if (o.types) mods.types = [...new Set((mods.types || []).concat(o.types))];
    const made = this.cpMake
      ? this.cpMake(pl, copyId, n, mods, true)
      : (this.copyTokens(pl, { id: copyId }, n) || []);
    for (const m of made) {
      m.notLegendary = true;
      m.tapped = true;
      m.sick = false;
      if (o.types) m.extraTypes = [...new Set((m.extraTypes || []).concat(o.types))];
      if (this.s.phase === 'combat' && this.s.attackers && this.isCreature(m) && !this.s.attackers.includes(m.uid)) {
        this.s.attackers.push(m.uid);
      }
      if (o.exileAtEnd) m.avExileEnd = this.s.turn;
      else m.b2sacEnd = this.s.turn;
    }
  };

  /* ── 3. M.O.D.O.K., Evil Intellect (c1_057) ──
   * Pregunta al oponente objetivo qué criatura que no sea ficha sacrificar. */
  AV.edictNontoken = function (o, ctx, pl) {
    const opp = 1 - pl;
    if (this.playerHexproof && this.playerHexproof(opp)) return;
    if (this.crime) this.crime(pl, ['P' + opp]);
    const cs = this.creatures(opp).filter(c => !c.token);
    if (!cs.length) return;
    if (cs.length === 1) {
      this.sacrifice([cs[0]]);
      return;
    }
    this.ask(
      opp,
      'M.O.D.O.K. · sacrificar criatura',
      'Elige una criatura que no sea ficha para sacrificarla.',
      { kind: 'l61_edict_nontoken', opp },
      cs.map(c => ({
        label: 'Sacrificar ' + C[c.id].name,
        id: c.id,
        value: c.uid,
        score: -(this.stats(c).p + this.stats(c).t)
      }))
    );
  };

  /* ── 4 y 5. Ambulatory Reactor (c24_002) y Castle Doom (c24_006) ──
   * Evita que una habilidad con coste {T} use el maná de la propia fuente girándose (CR 118.10),
   * y reconoce habilidades de permanentes convertidos dinámicamente en artefacto (cpCardTypes). */
  P.abilityCost = function (c, a) {
    const out = B.abilityCost.apply(this, arguments);
    if (out && c && a && a.tap) out.l61TapUid = c.uid;
    return out;
  };

  P.cpManaDefs = function (pl, cost, existing) {
    let effCost = cost;
    if (cost && cost.b2uid != null && !(cost.b2src && MR.hasCardType(C[cost.b2src], 'artifact'))) {
      const srcPerm = this.find(cost.b2uid);
      if (srcPerm && this.permanentType(srcPerm, 'artifact')) {
        effCost = Object.assign({}, cost, { b2src: 'c24_029' });
      }
    }
    let defs = B.cpManaDefs.call(this, pl, effCost, existing);
    if (cost && cost.l61TapUid != null) {
      defs = defs.filter(x => !(x && x.c && x.c.uid === cost.l61TapUid));
    }
    return defs;
  };

  P.manaSources = function (pl, cost) {
    const list = B.manaSources.apply(this, arguments);
    if (cost && cost.l61TapUid != null) {
      return list.filter(x => !(x && (x.uid === cost.l61TapUid || (x.card && x.card.uid === cost.l61TapUid))));
    }
    return list;
  };

  /* ── 6. Emry, Lurker of the Loch (c24_015) ──
   * CR 400.7: al cambiar de zona (lanzarse desde el cementerio o entrar al campo),
   * se consume el permiso de cpGravePermit sobre ese uid. */
  P.afterCast = function (pl, a) {
    const r = B.afterCast.apply(this, arguments);
    if (a && a.card && a.zone === 'grave') {
      const permit = this.P(pl).cpGravePermit;
      if (permit && permit[a.card.uid] != null) delete permit[a.card.uid];
    }
    return r;
  };

  P.enter = function (pl, card, opt) {
    if (card && card.uid != null) {
      for (const p of this.s.players) {
        if (p.cpGravePermit && p.cpGravePermit[card.uid] != null) delete p.cpGravePermit[card.uid];
      }
    }
    return B.enter.apply(this, arguments);
  };

  /* ── 7 y 8. Impossible Man (c24_021) y Mirage Mirror (c24_029) ──
   * Respeta Rebatir (Ward) al copiar permanentes del oponente y retira del combate
   * al copiador si deja de ser criatura (CR 506.4). */
  P.cpBecome = function (c, t, temporary, keepName, notLegendary) {
    const r = B.cpBecome.apply(this, arguments);
    if (c && !this.isCreature(c) && this.leaveCombat) this.leaveCombat(c.uid);
    return r;
  };

  AV.cpBecome = function (o, c, pl, s, t) {
    if (!s || !t) return;
    if (t.pl !== pl && this.offerWard) {
      if (this.offerWard(pl, t.uid, {
        kind: 'ability',
        a: { kind: 'l61BecomeAfterWard', srcRef: ref61(s), targetRef: ref61(t), keepName: !!o.keepName },
        ctx: { pl, src: ref61(s), targets: [t.uid] }
      })) return;
    }
    this.cpBecome(s, t, true, !!o.keepName, false);
  };

  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'l61BecomeAfterWard') {
      const src = a.srcRef && (this.current(a.srcRef) || this.find(a.srcRef.uid));
      const tgt = a.targetRef && (this.current(a.targetRef) || this.find(a.targetRef.uid));
      if (src && tgt) this.cpBecome(src, tgt, true, !!a.keepName, false);
      return;
    }
    return B.abilityEffect.apply(this, arguments);
  };

  /* ── 9. Moonlit Meditation (c24_031) ──
   * Incluye copyAttacking y creadores adicionales en la ventana de reemplazo cp24_moon. */
  P.resolve = function (t) {
    if (t && !this._cpTokenChoice24 && !t.cpTokenDecided && l61ExtraTokenOp(t.ops)) {
      const pl = t.pl;
      const moon = this.cpMoonAuras ? this.cpMoonAuras(pl) : [];
      if (moon.length && MR.CP24 && MR.CP24.ask) {
        MR.CP24.ask(
          this,
          pl,
          'Moonlit Meditation',
          { kind: 'moon', t: clone(t) },
          moon.map(s => {
            const target = this.current(s.c.attached);
            return {
              label: 'Crear copias de ' + C[target.id].name,
              value: s.c.uid,
              id: target.id,
              score: mv61(target.id) + 2
            };
          }).concat([{ label: 'Crear las fichas originales', value: null, score: 3 }]),
          'Primer lote de fichas del turno: puedes reemplazarlo por copias del permanente encantado.'
        );
        return;
      }
    }
    return B.resolve.apply(this, arguments);
  };

  /* ── 10. Myr Battlesphere (c24_032) ──
   * Guarda el id de la fuente en la acción cp24_battle para que no falle si abandona el campo antes de resolver. */
  AV.cpBattlesphere = function (o, ctx, pl, s) {
    if (OLD_AV.cpBattlesphere) OLD_AV.cpBattlesphere.apply(this, arguments);
    if (this.s.pending && this.s.pending.action && this.s.pending.action.kind === 'cp24_battle' && s) {
      this.s.pending.action.id = s.id;
      this.s.pending.action.lifelink = !!this.kw(s, 'lifelink');
    }
  };

  P.cpBattleFinish = function (pl, a) {
    if (a && !a.id) a.id = 'c24_032';
    if (a && !this.find(a.uid)) {
      let n = 0;
      for (const uid of a.picks || []) {
        const x = this.find(uid);
        if (x && !x.tapped && x.pl === pl && this.hasType(x, 'Myr')) {
          x.tapped = true;
          this.emit({ t: 'tap', uid });
          n++;
        }
      }
      if (n) {
        this.damageToPlayer(1 - pl, n, pl, { uid: a.uid, id: a.id, pl });
        if (a.lifelink) this.gain(pl, n);
      }
      return;
    }
    return B.cpBattleFinish.apply(this, arguments);
  };

  /* ── Elecciones L61 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l61_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    this.s.pending = null;

    switch (a.kind) {
      case 'l61_doom_suspend': {
        if (v != null) {
          const p = this.P(a.pl);
          const ix = (p.grave || []).findIndex(x => x.uid === v);
          if (ix >= 0) {
            const card = p.grave.splice(ix, 1)[0];
            card.avTime = a.n || 2;
            card.l61SuspendOptional = true;
            card.owner = card.owner == null ? a.pl : card.owner;
            p.exile.push(card);
            this.emit({ t: 'exile', pl: a.pl, uid: card.uid, id: card.id });
            this.log(C[card.id].name + " queda suspendida (" + card.avTime + ") por Doom's Time Platform.");
          }
        }
        break;
      }

      case 'l61_suspend_cast': {
        const p = this.P(a.pl);
        const c = (p.exile || []).find(x => x.uid === a.uid);
        if (c) {
          delete c.l61SuspendOptional;
          if (v === true) {
            if (C[c.id] && C[c.id].type === 'creature') c.avHasteOnEnter = true;
            this.launch(a.pl, { card: c, zone: 'exile', free: true, targets: [] });
          } else {
            this.log(C[c.id].name + ' permanece en el exilio.');
          }
        }
        break;
      }

      case 'l61_edict_nontoken': {
        const c = v != null ? this.find(v) : null;
        if (c && c.pl === a.opp && !c.token) {
          this.sacrifice([c]);
        }
        break;
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    this.flush();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
