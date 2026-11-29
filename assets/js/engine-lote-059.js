/* Reglas de motor para el Lote v0.2.59 (8 últimas de C22 + 17 primeras de C1) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};

  const HOOKS = [
    'enter', 'die', 'emit', 'hurt', 'damageToPlayer',
    'spellCost', 'playable', 'play', 'launch', 'afterCast', 'sendSpellAway', 'canCastGrave',
    'abilityOK', 'useAbility', 'declareAttackers', 'endCombat',
    'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  function ref59(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function mech(c) {
    return (c && C[c.id] && C[c.id].mech) || {};
  }

  function isArtifact59(g, c) {
    if (!c) return false;
    if (typeof g.permanentType === 'function' && g.permanentType(c, 'artifact')) return true;
    const d = C[c.id] || {};
    return d.type === 'artifact' || (Array.isArray(d.cardTypes) && d.cardTypes.includes('artifact')) || (Array.isArray(d.types) && d.types.includes('Artefacto'));
  }

  function askTargetWithWard(g, pl, uid, afterAction, srcRef) {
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

  /* ── 1. Reglas de zona/lanzamiento (World War Hulk Ch1, Prison Break, Earth's Mightiest) ── */
  P.spellCost = function (pl, d, ctx) {
    const cardDef = (typeof d === 'string' ? C[d] : d) || {};
    const fw = this.s.l59FreeRG;
    if (fw && fw.turn === this.s.turn && fw.pl === pl && cardDef.type === 'creature' && /[FV]/.test(cardDef.el || '')) {
      return { g: 0, c: [] };
    }
    return B.spellCost.apply(this, arguments);
  };

  P.playable = function (pl, uid) {
    const p = this.P(pl);
    const card = (p.hand || []).find(x => x.uid === uid);
    if (card && mech(card).prisonBreak59) {
      if (!p.grave.some(x => x.uid !== uid && C[x.id] && C[x.id].type === 'creature')) return false;
    }
    return B.playable.apply(this, arguments);
  };

  P.canCastGrave = function (pl, uid) {
    const p = this.P(pl);
    const card = (p.grave || []).find(x => x.uid === uid);
    if (card && mech(card).prisonBreak59) {
      if (!p.grave.some(x => x.uid !== uid && C[x.id] && C[x.id].type === 'creature')) return false;
    }
    return B.canCastGrave.apply(this, arguments);
  };

  P.play = function (pl, uid, targets) {
    const p = this.P(pl);
    const card = (p.hand || []).find(x => x.uid === uid);
    if (card && mech(card).emh59 && !this.s._l59EmhCostSkip && this.playable(pl, uid)) {
      const untapped = this.creatures(pl).filter(c => !c.tapped);
      const sumP = untapped.reduce((s, c) => s + Math.max(0, this.stats(c).p), 0);
      if (sumP >= 5) {
        const choices = untapped.map(c => ({
          label: 'Girar ' + C[c.id].name + ' (F:' + Math.max(0, this.stats(c).p) + ')',
          id: c.id,
          value: c.uid,
          score: 6
        }));
        choices.push({ label: 'Lanzar sin Trabajo en equipo', value: 'none', score: 2 });
        choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
        this.ask(pl, C[card.id].name + ' · Trabajo en equipo 5', 'Opcional: gira criaturas que controles con fuerza total ≥ 5 (llevas 0/5).', {
          kind: 'l59_emh_teamwork',
          pl,
          uid,
          targets: targets || [],
          picked: [],
          power: 0
        }, choices);
        return true;
      }
    }
    return B.play.apply(this, arguments);
  };

  P.afterCast = function (pl, a) {
    const r = B.afterCast.apply(this, arguments);
    const d = a && a.card && C[a.card.id];
    const fw = this.s.l59FreeRG;
    if (fw && fw.turn === this.s.turn && fw.pl === pl && d && d.type === 'creature' && /[FV]/.test(d.el || '')) {
      delete this.s.l59FreeRG;
    }
    return r;
  };

  P.sendSpellAway = function (a, countered) {
    if (a && a.card) delete a.card._l59TeamworkPaid;
    return B.sendSpellAway.apply(this, arguments);
  };

  /* ── 2. Habilidades activadas (Bruce Banner Draw X / Transform, Wolverine Regenerar) ── */
  P.abilityOK = function (c, a, k) {
    if (a && a.l59Sorcery) {
      if (this.s.active !== c.pl || !['main1', 'main2'].includes(this.s.phase) || (this.s.stack && this.s.stack.length)) {
        return false;
      }
    }
    if (a && a.kind === 'l59BruceDrawX') {
      if (c.tapped || c.sick || this.blanked(c)) return false;
    }
    if (a && a.kind === 'l59BruceTransform') {
      if (this.blanked(c) || c.id !== 'c22_bruce_banner') return false;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.find(source && source.uid != null ? source.uid : source);
    if (!c) return B.useAbility.apply(this, arguments);
    const a = this.abilities(c)[k];
    if (!a) return B.useAbility.apply(this, arguments);

    if (a.kind === 'l59BruceDrawX') {
      if (!this.abilityOK(c, a, k)) return false;
      let maxX = 0;
      for (let x = 1; x <= 20; x++) {
        if (this.payment(pl, { g: 2 * x, c: [] }) !== null) maxX = x;
        else break;
      }
      const choices = [];
      for (let x = maxX; x >= 0; x--) {
        choices.push({ label: 'X = ' + x + ' (pagar {' + (2 * x) + '}, robar ' + x + ')', value: x, score: x === maxX ? 8 : x });
      }
      choices.push({ label: 'Cancelar', value: null, score: -5 });
      this.ask(pl, C[c.id].name, 'Elige X para {X}{X}, {T}: Roba X cartas.', {
        kind: 'l59_bruce_draw_x',
        pl,
        source: ref59(c)
      }, choices);
      return true;
    }

    if (a.kind === 'l59BruceTransform') {
      if (!this.abilityOK(c, a, k)) return false;
      const costObj = this.abilityCost(c, a);
      if (this.payment(pl, costObj) === null || !this.pay(pl, costObj)) return false;
      c.id = 'c22_bruce_banner__b';
      this.emit({ t: 'transform', uid: c.uid, id: c.id });
      this.log(C[c.id].name + ' entra transformado.');
      return true;
    }

    if (a.kind === 'l59WolvRegen') {
      if (!this.abilityOK(c, a, k)) return false;
      const costObj = this.abilityCost(c, a);
      if (this.payment(pl, costObj) === null || !this.pay(pl, costObj)) return false;
      c.l59RegenShields = (c.l59RegenShields || 0) + 1;
      c.l59RegenTurn = this.s.turn;
      this.log(C[c.id].name + ' gana un escudo de regeneración este turno.');
      return true;
    }

    return B.useAbility.apply(this, arguments);
  };

  /* ── 3. Combate, Daño, Enrage, Unnatural Growth, Regeneración, Eventos ── */
  P.declareAttackers = function (pl, uids) {
    // Unnatural Growth: dispara al inicio de CADA combate (propio o ajeno, incluidos combates extras)
    let ugQueued = false;
    for (const side of [0, 1]) {
      for (const ug of (this.P(side).field || [])) {
        if (mech(ug).unnaturalGrowth59 && !this.blanked(ug)) {
          this.q.push({
            pl: side,
            src: ref59(ug),
            name: C[ug.id].name,
            ops: [{ k: 'mech', a: 'l59UnnaturalGrowth' }]
          });
          ugQueued = true;
        }
      }
    }
    if (ugQueued) this.flush();

    const r = B.declareAttackers.apply(this, arguments);
    if (!r) return r;

    // Hulk, Brutal Brawler: al atacar encola +1/+1 en cada otra criatura que controles
    let hbbQueued = false;
    for (const atkUid of (this.s.attackers || [])) {
      const a = this.find(atkUid);
      if (a && a.pl === pl && mech(a).hulkBrutal59 && !this.blanked(a)) {
        this.q.push({
          pl,
          src: ref59(a),
          name: C[a.id].name,
          ops: [{ k: 'mech', a: 'l59HulkBrutal', uid: a.uid }]
        });
        hbbQueued = true;
      }
    }
    if (hbbQueued) this.flush();
    return r;
  };

  P.endCombat = function () {
    const r = B.endCombat.apply(this, arguments);
    if (this.s.winner === null && (this.s.l59ExtraCombat || 0) > 0 && this.s.phase === 'main2') {
      this.s.l59ExtraCombat -= 1;
      this.s.phase = 'main1';
      this.emit({ t: 'phase', p: 'main1' });
      this.log('Fase de combate adicional disponible (The Incredible Hulk).');
    }
    return r;
  };

  P.hurt = function (c, n, dt, fromPl, src) {
    const args = Array.prototype.slice.call(arguments);
    if (src && n > 0 && this.find(src.uid) && mech(src).wolvDouble59 && !this.blanked(src)) {
      args[1] = n * 2;
    }
    const dealt = B.hurt.apply(this, args);
    if (dealt > 0) {
      if (src && c && src.uid !== c.uid && this.isCreature(c) && mech(src).wolvDouble59) {
        this.s.l59WolvHitCreat = this.s.l59WolvHitCreat || {};
        this.s.l59WolvHitCreat[src.uid] = this.s.turn;
      }
      if (c && this.find(c.uid) && mech(c).hulkEnrage59 && !this.blanked(c)) {
        this.q.push({
          pl: c.pl,
          src: ref59(c),
          name: C[c.id].name,
          ops: [{ k: 'mech', a: 'l59HulkEnrage', uid: c.uid }]
        });
      }
    }
    return dealt;
  };

  P.damageToPlayer = function (pl, n, fromPl, src) {
    const args = Array.prototype.slice.call(arguments);
    if (src && n > 0 && this.find(src.uid) && mech(src).wolvDouble59 && !this.blanked(src)) {
      args[1] = n * 2;
    }
    return B.damageToPlayer.apply(this, args);
  };

  P.die = function (list) {
    const incoming = (list || []).slice();
    const keepAlive = [];
    const reallyDie = [];
    for (const c of incoming) {
      if (c && (c.l59RegenShields || 0) > 0 && c.l59RegenTurn === this.s.turn && !this._sacrificing && this.stats(c).t > 0) {
        c.l59RegenShields -= 1;
        c.tapped = true;
        c.damage = 0;
        if (Array.isArray(this.s.attackers)) {
          this.s.attackers = this.s.attackers.filter(u => u !== c.uid);
        }
        if (this.s.blocks) {
          delete this.s.blocks[c.uid];
          for (const k of Object.keys(this.s.blocks)) {
            if (Array.isArray(this.s.blocks[k])) {
              this.s.blocks[k] = this.s.blocks[k].filter(u => u !== c.uid);
            }
          }
        }
        this.emit({ t: 'tap', uid: c.uid });
        this.log(C[c.id].name + ' se regenera: se gira, sale del combate y limpia su daño.');
        keepAlive.push(c);
      } else {
        reallyDie.push(c);
      }
    }
    if (!reallyDie.length && keepAlive.length) return [];
    return B.die.call(this, reallyDie);
  };

  P.enter = function (pl, card, opt) {
    const entered = B.enter.apply(this, arguments);
    if (entered && this.isCreature(entered) && this.hasType(entered, 'Villano')) {
      for (const bs of (this.P(pl).field || [])) {
        if (bs.uid !== entered.uid && mech(bs).baronStrucker59 && !this.blanked(bs) && bs.l59StruckerTurn !== this.s.turn) {
          this.q.push({
            pl,
            src: ref59(bs),
            name: C[bs.id].name,
            ops: [{ k: 'mech', a: 'l59StruckerOpt', bsUid: bs.uid, targetUid: entered.uid }]
          });
        }
      }
    }
    return entered;
  };

  P.emit = function (e) {
    const r = B.emit.apply(this, arguments);
    if (e && e.t === 'discard' && e.pl != null) {
      for (const fs of (this.P(e.pl).field || [])) {
        if (mech(fs).feastSanity59 && !this.blanked(fs)) {
          this.q.push({
            pl: e.pl,
            src: ref59(fs),
            name: C[fs.id].name,
            ops: [{ k: 'mech', a: 'l59FeastSanity', srcUid: fs.uid }]
          });
        }
      }
    }
    if (e && e.t === 'draw' && e.pl != null) {
      const key = this.s.turn + ':' + e.pl;
      this.s.l59DrawsTurn = this.s.l59DrawsTurn || {};
      const cnt = (this.s.l59DrawsTurn[key] || 0) + 1;
      this.s.l59DrawsTurn[key] = cnt;
      if (cnt === 2) {
        for (const rb of (this.P(e.pl).field || [])) {
          if (mech(rb).roxxon59 && !this.blanked(rb)) {
            this.q.push({
              pl: e.pl,
              src: ref59(rb),
              name: C[rb.id].name,
              ops: [{ k: 'mech', a: 'l59RoxxonDraw2', srcUid: rb.uid }]
            });
          }
        }
      }
    }
    return r;
  };

  /* Disparo de Wolverine, Best There Is al comienzo de CADA paso final */
  if (Array.isArray(MR.END_STAGES)) {
    MR.END_STAGES.push({
      id: 'wolv-best-end-59',
      order: 24,
      run: function () {
        const hitMap = this.s.l59WolvHitCreat || {};
        for (const side of [0, 1]) {
          for (const w of (this.P(side).field || []).slice()) {
            if (mech(w).wolvEnd59 && !this.blanked(w) && hitMap[w.uid] === this.s.turn) {
              this.addCounters(w, 1);
            }
          }
        }
      }
    });
  }

  /* ── 4. Operaciones L59 ── */
  const L59_OPS = {
    l59UnnaturalGrowth(o, ctx) {
      for (const c of this.creatures(ctx.pl)) {
        const st = this.stats(c);
        c.tp += st.p;
        c.tt += st.t;
        this.emit({ t: 'pump', uid: c.uid, p: st.p, tt: st.t });
      }
    },
    l59WwhCh1(o, ctx) {
      this.s.l59FreeRG = { turn: this.s.turn, pl: ctx.pl };
    },
    l59WwhCh2(o, ctx) {
      const list = this.legal(ctx.pl, { tg: 'own' }, 0, []);
      if (!list.length) return;
      if (list.length === 1) {
        const t = this.find(list[0]);
        if (t) this.addCounters(t, 3);
        return;
      }
      this.ask(ctx.pl, 'World War Hulk · II', 'Elige una criatura propia para poner tres contadores +1/+1.', {
        kind: 'l59_wwh_ch2',
        pl: ctx.pl
      }, this.targetChoices(ctx.pl, list, true));
    },
    l59WwhCh3(o, ctx) {
      const list = this.legal(ctx.pl, { tg: 'own' }, 0, []);
      if (!list.length) return;
      if (list.length === 1) {
        const t = this.find(list[0]);
        if (t) {
          const st = this.stats(t);
          t.tp += st.p;
          t.tt += st.t;
          if (!t.tkw.includes('trample')) t.tkw.push('trample');
          this.emit({ t: 'pump', uid: t.uid, p: st.p, tt: st.t });
        }
        return;
      }
      this.ask(ctx.pl, 'World War Hulk · III', 'Elige una criatura propia (duplica F/R y gana arrollar).', {
        kind: 'l59_wwh_ch3',
        pl: ctx.pl
      }, this.targetChoices(ctx.pl, list, true));
    },
    l59DestroyAllArtifacts() {
      const toDestroy = [];
      for (const side of [0, 1]) {
        for (const c of (this.P(side).field || []).slice()) {
          if (isArtifact59(this, c) && !this.kw(c, 'indestructible')) toDestroy.push(c);
        }
      }
      if (toDestroy.length) this.die(toDestroy);
    },
    l59HulkEnrage(o, ctx) {
      const h = this.find(o.uid);
      if (!h) return;
      this.addCounters(h, 1);
      if ((this.s.attackers || []).includes(h.uid)) {
        if (h.tapped) {
          h.tapped = false;
          this.emit({ t: 'untap', uid: h.uid });
        }
        this.s.l59ExtraCombat = (this.s.l59ExtraCombat || 0) + 1;
      }
    },
    l59HulkBrutal(o, ctx) {
      for (const c of this.creatures(ctx.pl)) {
        if (c.uid !== o.uid) this.addCounters(c, 1);
      }
    },
    l59EarthsMightiest(o, ctx) {
      const pl = ctx.pl;
      const p = this.P(pl);
      const rev = p.lib.splice(0, 8);
      for (const c of rev) this.emit({ t: 'reveal', pl, uid: c.uid, id: c.id });
      const creats = rev.filter(c => C[c.id] && C[c.id].type === 'creature');
      const tw = !!(ctx.src && ctx.src._l59TeamworkPaid);
      if (!creats.length) {
        if (rev.length) {
          p.grave.push(...rev);
          this.emit({ t: 'graveMove', pl, uids: rev.map(x => x.uid), ids: rev.map(x => x.id) });
        }
        return;
      }
      const choices = creats.map(c => ({
        label: 'Poner en campo · ' + C[c.id].name,
        id: c.id,
        value: c.uid,
        score: 8
      }));
      if (tw && creats.length > 1) {
        choices.unshift({ label: 'Poner todas las criaturas reveladas (' + creats.length + ')', value: 'all', score: 12 });
      }
      choices.push({ label: tw ? 'Terminar (resto al cementerio)' : 'No poner ninguna (todas al cementerio)', value: null, score: 0 });
      this.ask(pl, "Earth's Mightiest Heroes", tw ? 'Con Trabajo en equipo: elige qué cartas de criatura poner en el campo.' : 'Elige hasta una carta de criatura para poner en el campo.', {
        kind: 'l59_emh_pick',
        pl,
        tw,
        rev,
        picked: []
      }, choices);
    },
    l59FeastSanity(o, ctx) {
      const list = this.legal(ctx.pl, { tg: 'any' }, 0, []);
      if (!list.length) return;
      this.ask(ctx.pl, 'Feast of Sanity', 'Elige cualquier objetivo (1 de daño y ganas 1 vida).', {
        kind: 'l59_feast_target',
        pl: ctx.pl,
        src: ctx.src
      }, this.targetChoices(ctx.pl, list, false));
    },
    l59FeastApply(o, ctx) {
      const t = o.target;
      const fs = ctx.src && (this.find(ctx.src.uid) || ctx.src);
      if (typeof t === 'string' && t[0] === 'P') {
        this.damageToPlayer(+t[1], 1, ctx.pl, fs);
      } else {
        const c = this.find(t);
        if (c) this.hurt(c, 1, false, ctx.pl, fs);
      }
      this.gain(ctx.pl, 1);
    },
    l59StruckerOpt(o, ctx) {
      const bs = this.find(o.bsUid);
      const tgt = this.find(o.targetUid);
      if (!bs || !tgt || this.blanked(bs) || bs.l59StruckerTurn === this.s.turn) return;
      this.ask(ctx.pl, C[bs.id].name, '¿Hacer que ' + C[tgt.id].name + ' confabule? (solo una vez por turno)', {
        kind: 'l59_strucker_opt',
        pl: ctx.pl,
        bsUid: bs.uid,
        targetUid: tgt.uid
      }, [
        { label: 'Sí, confabular', value: true, score: 8 },
        { label: 'No', value: false, score: 0 }
      ]);
    },
    l59RoxxonDraw2(o, ctx) {
      const list = this.legal(ctx.pl, { tg: 'c' }, 0, []);
      if (!list.length) return;
      this.ask(ctx.pl, 'Roxxon Brutes', 'Segundo robo: elige criatura objetivo para poner +1/+1.', {
        kind: 'l59_roxxon_target',
        pl: ctx.pl,
        src: ctx.src
      }, this.targetChoices(ctx.pl, list, true));
    },
    l59RoxxonApply(o) {
      const c = this.find(o.target);
      if (c && this.isCreature(c)) this.addCounters(c, 1);
    }
  };

  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && L59_OPS[o.a]) {
      return L59_OPS[o.a].call(this, o, ctx);
    }
    return B.op.apply(this, arguments);
  };

  /* ── 5. Resolución de elecciones L59 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l59_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    switch (a.kind) {
      case 'l59_bruce_draw_x': {
        if (v != null) {
          const doc = this.current(a.source);
          if (doc && !doc.tapped) {
            const costObj = { g: 2 * v, c: [] };
            if (this.payment(pl, costObj) !== null && this.pay(pl, costObj)) {
              doc.tapped = true;
              this.emit({ t: 'tap', uid: doc.uid });
              if (v > 0) this.draw(pl, v);
            }
          }
        }
        break;
      }

      case 'l59_wwh_ch2': {
        const t = v != null && this.find(v);
        if (t) this.addCounters(t, 3);
        break;
      }

      case 'l59_wwh_ch3': {
        const t = v != null && this.find(v);
        if (t) {
          const st = this.stats(t);
          t.tp += st.p;
          t.tt += st.t;
          if (!t.tkw.includes('trample')) t.tkw.push('trample');
          this.emit({ t: 'pump', uid: t.uid, p: st.p, tt: st.t });
        }
        break;
      }

      case 'l59_emh_teamwork': {
        if (v === 'cancel') break;
        if (v === 'none') {
          this.s._l59EmhCostSkip = true;
          try { B.play.call(this, pl, a.uid, a.targets); }
          finally { delete this.s._l59EmhCostSkip; }
          break;
        }
        const picked = a.picked.concat(v);
        const newPow = a.power + Math.max(0, this.stats(this.find(v)).p);
        if (newPow >= 5) {
          for (const uid of picked) {
            const cr = this.find(uid);
            if (cr) { cr.tapped = true; this.emit({ t: 'tap', uid: cr.uid }); }
          }
          const card = (this.P(pl).hand || []).find(x => x.uid === a.uid);
          if (card) card._l59TeamworkPaid = true;
          this.s._l59EmhCostSkip = true;
          try { B.play.call(this, pl, a.uid, a.targets); }
          finally { delete this.s._l59EmhCostSkip; }
          break;
        }
        const rem = this.creatures(pl).filter(c => !c.tapped && !picked.includes(c.uid));
        const choices = rem.map(c => ({
          label: 'Girar ' + C[c.id].name + ' (F:' + Math.max(0, this.stats(c).p) + ')',
          id: c.id,
          value: c.uid,
          score: 6
        }));
        choices.push({ label: 'Cancelar (sin Trabajo en equipo)', value: 'none', score: 0 });
        this.ask(pl, "Earth's Mightiest Heroes · Trabajo en equipo 5", 'Fuerza acumulada: ' + newPow + '/5.', {
          kind: 'l59_emh_teamwork',
          pl,
          uid: a.uid,
          targets: a.targets,
          picked,
          power: newPow
        }, choices);
        return true;
      }

      case 'l59_emh_pick': {
        const p = this.P(pl);
        if (v === 'all') {
          for (const c of a.rev) {
            if (C[c.id] && C[c.id].type === 'creature' && !a.picked.includes(c.uid)) {
              a.picked.push(c.uid);
            }
          }
        } else if (v != null) {
          a.picked.push(v);
          if (a.tw) {
            const left = a.rev.filter(c => C[c.id] && C[c.id].type === 'creature' && !a.picked.includes(c.uid));
            if (left.length) {
              const choices = left.map(c => ({ label: 'Poner en campo · ' + C[c.id].name, id: c.id, value: c.uid, score: 8 }));
              if (left.length > 1) choices.unshift({ label: 'Poner todas las restantes (' + left.length + ')', value: 'all', score: 12 });
              choices.push({ label: 'Terminar (resto al cementerio)', value: null, score: 0 });
              this.ask(pl, "Earth's Mightiest Heroes", 'Puedes poner más criaturas de las reveladas.', a, choices);
              return true;
            }
          }
        }
        const rest = [];
        for (const card of a.rev) {
          if (a.picked.includes(card.uid)) this.enter(pl, card, {});
          else rest.push(card);
        }
        if (rest.length) {
          p.grave.push(...rest);
          this.emit({ t: 'graveMove', pl, uids: rest.map(x => x.uid), ids: rest.map(x => x.id) });
        }
        break;
      }

      case 'l59_feast_target': {
        if (typeof v === 'string' && v[0] === 'P') {
          if (+v[1] !== pl) this.crime(pl, [v]);
        } else {
          const t = this.find(v);
          if (t && t.pl !== pl) this.crime(pl, [v]);
        }
        askTargetWithWard(this, pl, v, { k: 'mech', a: 'l59FeastApply', target: v }, a.src);
        break;
      }

      case 'l59_strucker_opt': {
        if (v) {
          const bs = this.find(a.bsUid);
          const tgt = this.find(a.targetUid);
          if (bs && tgt && bs.l59StruckerTurn !== this.s.turn) {
            bs.l59StruckerTurn = this.s.turn;
            this.op({ k: 'mech', a: 'connive', w: 't' }, { pl, src: ref59(bs), targets: [tgt.uid] });
          }
        }
        break;
      }

      case 'l59_roxxon_target': {
        const t = this.find(v);
        if (t && t.pl !== pl) this.crime(pl, [v]);
        askTargetWithWard(this, pl, v, { k: 'mech', a: 'l59RoxxonApply', target: v }, a.src);
        break;
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
