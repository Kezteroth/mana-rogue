/* Reglas de motor para el Lote v0.2.64 (cierre C3 50/50 + 2 primeras cartas de C4) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};

  const HOOKS = [
    'stats', 'kw', 'isCreature', 'abilityOK', 'abilityTargets', 'useAbility',
    'b2Run', 'manaSources', 'cpManaDefs', 'afterCast', 'die', 'abilityEffect',
    'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const OLD_DOUBLE_ALL = AV.cpDoubleAllCounters;
  const OLD_CHOOSE_TYPE = AV.cpChooseType;

  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});
  const clone = x => JSON.parse(JSON.stringify(x));
  const named = (c, k) => (c && c.avCounters && c.avCounters[k]) || 0;

  function ref64(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function totalCounters64(c) {
    if (!c) return 0;
    return Object.values(c.avCounters || {}).reduce((a, n) => a + Math.max(0, n), Math.abs(c.counters || 0))
      + Math.max(0, c.stun || 0)
      + Math.max(0, c.shield || 0);
  }

  function removeOneCounter64(g, c, kind) {
    if (!c) return false;
    if (kind === '+1') {
      if (!(c.counters > 0)) return false;
      g.addCounters(c, -1);
      return true;
    }
    if (kind === '-1') {
      if (!(c.counters < 0)) return false;
      g.addCounters(c, 1);
      return true;
    }
    if (kind === 'stun') {
      if (!(c.stun > 0)) return false;
      c.stun -= 1;
      g.emit({ t: 'ctr', uid: c.uid, n: 0, kind: 'stun', amount: -1 });
      return true;
    }
    if (kind === 'shield') {
      if (!(c.shield > 0)) return false;
      c.shield -= 1;
      g.emit({ t: 'ctr', uid: c.uid, n: 0, kind: 'shield', amount: -1 });
      return true;
    }
    if (named(c, kind) > 0) {
      return g.cpRemove(c, kind, 1);
    }
    return false;
  }

  const NON_CREATURE_TYPES = new Set([
    'Vehículo', 'Vehicle', 'Equipo', 'Equipment', 'Nave', 'Spacecraft',
    'Tesoro', 'Treasure', 'Pista', 'Clue', 'Comida', 'Food', 'Vibranium',
    'Aura', 'Saga', 'Fondo', 'Maldición', 'Locación', 'Tierra',
    'Llanura', 'Isla', 'Pantano', 'Montaña', 'Bosque', 'Desierto',
    'Fortificación', 'Reliquia', 'Piedra de poder', 'Sangre', 'Mapa',
    'Chatarra', 'Incubadora', 'Rol', 'Clase', 'Caso', 'Habitación',
    'Atracción', 'Artilugio'
  ]);

  /* ── 1. Chief Miles O'Brien (c24_056) ──
   * Dobla también contadores de aturdimiento (stun) y escudo (shield), además de +1/+1 y avCounters. */
  AV.cpDoubleAllCounters = function (o, c, pl, s, t) {
    if (OLD_DOUBLE_ALL) OLD_DOUBLE_ALL.apply(this, arguments);
    if (!t) return;
    const cur = this.find(t.uid);
    if (!cur) return;
    const mult = 2 ** this.seasons(cur.pl, 'doubleCounters');
    if (cur.stun > 0) {
      const add = cur.stun * mult;
      cur.stun += add;
      this.emit({ t: 'ctr', uid: cur.uid, n: 0, kind: 'stun', amount: add });
    }
    if (cur.shield > 0) {
      const add = cur.shield * mult;
      cur.shield += add;
      this.emit({ t: 'ctr', uid: cur.uid, n: 0, kind: 'shield', amount: add });
    }
  };

  /* ── 2. Dynamite Diver (c24_060) ──
   * cpCrewValue respeta blanked; el disparo al morir respeta Rebatir. */
  P.cpCrewValue = function (c) {
    if (!c) return 0;
    const bonus = (!this.blanked(c) && (F(C[c.id]).crewPower24 || 0)) || 0;
    return Math.max(0, this.stats(c).p + bonus);
  };

  AV.l64DiverTarget = function (o, ctx, pl, s) {
    const list = this.legal(pl, { tg: 'any' }, 0, []);
    if (!list.length) return;
    this.ask(
      pl,
      'Dynamite Diver · objetivo',
      'Elige cualquier objetivo (1 daño).',
      { kind: 'l64_diver_target', pl, srcRef: ref64(s) },
      this.targetChoices(pl, list, false)
    );
  };

  /* ── 8. Sky Cycle (c24_070) ──
   * Disparo ETB opcional hasta una criatura objetivo con soporte de Rebatir. */
  AV.l64SkyCycleTarget = function (o, ctx, pl, s) {
    const list = this.legal(pl, { tg: 'c' }, 0, []);
    if (!list.length) return;
    this.ask(
      pl,
      'Sky Cycle · objetivo',
      'Puedes elegir una criatura objetivo (daño igual al doble de Vehículos que controlas).',
      { kind: 'l64_sky_target', pl, srcRef: ref64(s) },
      this.targetChoices(pl, list, false).concat([{ label: 'No elegir objetivo', value: null, score: 0 }])
    );
  };

  /* ── 3, 12, 14, 15, 19. Stats, Keywords e isCreature ──
   * - Gavel of the Righteous cuenta stun/shield para +1/+1 y dañar dos veces 4+.
   * - War Balloon / Class-4 Tactical Cube / Synthesizer Labship pierden la animación estática por contadores si están blanked.
   * - Cyberdrive Awakener no otorga volar a artefactos que no son criatura. */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c) return s;
    for (const eq of this.attachedTo(c)) {
      if (F(C[eq.id]).gavel24 && !this.blanked(eq)) {
        const extra = Math.max(0, eq.stun || 0) + Math.max(0, eq.shield || 0);
        if (extra > 0) {
          s.p += extra;
          s.t += extra;
        }
      }
    }
    return s;
  };

  P.kw = function (c, k) {
    if (c && !this.blanked(c)) {
      if (k === 'double' && this.attachedTo(c).some(x => F(C[x.id]).gavel24 && !this.blanked(x) && totalCounters64(x) >= 4)) {
        return true;
      }
      if (k === 'flying' && !this.isCreature(c) && this.permanentType(c, 'artifact')) {
        const saved = [];
        for (const s of this.sources(c.pl)) {
          if (s.d && s.d.b1 && s.d.b1.artifactFlying && s.c && s.c.uid !== c.uid) {
            saved.push(s.d.b1);
            s.d.b1.artifactFlying = false;
          }
        }
        try {
          return B.kw.apply(this, arguments);
        } finally {
          for (const b of saved) b.artifactFlying = true;
        }
      }
    }
    return B.kw.apply(this, arguments);
  };

  P.isCreature = function (c) {
    if (c && this.blanked(c)) {
      const f = F(C[c.id]);
      if (f.station24 || f.fireCreature24) {
        if (
          c.cpCreature24 ||
          c.animated ||
          c.cpCrewTurn === this.s.turn ||
          c.cpCreatureTurn === this.s.turn ||
          (this._cpEntering24 && this._cpEntering24.uid === c.uid && this._cpEntering24.mods && this._cpEntering24.mods.creature)
        ) {
          return true;
        }
        if (MR.hasCardType(C[c.id], 'creature') || (c.cpCardTypes || []).includes('creature')) {
          return true;
        }
        return false;
      }
    }
    return B.isCreature.apply(this, arguments);
  };

  /* ── 3, 4, 6, 13. Habilidades activadas: Worn Powerstone (blanked), Gavel, Golem Foundry y Rimefire Torque ── */
  P.abilityOK = function (c, a, k) {
    if (!c || !a) return B.abilityOK.apply(this, arguments);
    if (this.blanked(c) && a.kind === 'b1') return false;
    if (a.b2k === 2402 && F(C[c.id]).gavel24) {
      if (this.blanked(c) || !this.canAct(c.pl) || totalCounters64(c) < 1) return false;
      return this.abilityTargets(c, a).length > 0;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k, target) {
    const c = this.current(ref);
    const as = c ? this.abilities(c) : [];
    const a = as[k];

    /* Gavel (Equipar quitando 1 contador): el contador es coste al activar (no se duplica al copiar con Camera). */
    if (c && a && a.b2k === 2402 && F(C[c.id]).gavel24) {
      if (!this.abilityOK(c, a, k)) return false;
      const legalTargets = this.abilityTargets(c, a);
      if (target == null || !legalTargets.includes(target)) return false;

      const kinds = [];
      for (const ck of Object.keys(c.avCounters || {})) {
        if (named(c, ck) > 0) kinds.push({ label: 'Quitar contador de ' + ck, value: ck, score: 2 });
      }
      if (c.counters) {
        kinds.push({ label: 'Quitar un contador ' + (c.counters > 0 ? '+1/+1' : '−1/−1'), value: c.counters > 0 ? '+1' : '-1', score: 1 });
      }
      if (c.stun > 0) kinds.push({ label: 'Quitar un contador stun', value: 'stun', score: 1 });
      if (c.shield > 0) kinds.push({ label: 'Quitar un contador shield', value: 'shield', score: 1 });
      if (!kinds.length) return false;

      if (kinds.length === 1) {
        removeOneCounter64(this, c, kinds[0].value);
        c.b2abilityUses = c.b2abilityUses || {};
        c.b2abilityUses[2402] = (c.b2abilityUses[2402] || 0) + 1;
        this.log(this.who(pl) + ' activa ' + C[c.id].name + '.');
        const ctxExtras = { abilityIndex: 2402, uses: c.b2abilityUses[2402], cpActivated24: true };
        this.b2Run(pl, c, [{ k: 'mech', a: 'attach' }], [target], 0, ctxExtras);
        this.flush();
        return true;
      }

      this.ask(
        pl,
        'Pagar equipar',
        'Elige qué contador quitar de ' + C[c.id].name + '.',
        { kind: 'l64_gavel_cost', pl, ref: ref64(c), target },
        kinds
      );
      return true;
    }

    /* Golem Foundry y Rimefire Torque: quitar 3 contadores de carga es coste de activación (antes de Camera). */
    if (c && a && a.costRemoveCharge64 > 0) {
      if (named(c, 'charge') < a.costRemoveCharge64 || !this.abilityOK(c, a, k)) return false;
      const prevCost = this._l64PendingChargeCost;
      this._l64PendingChargeCost = { uid: c.uid, n: a.costRemoveCharge64 };
      try {
        return B.useAbility.apply(this, arguments);
      } finally {
        this._l64PendingChargeCost = prevCost;
      }
    }

    return B.useAbility.apply(this, arguments);
  };

  P.b2Run = function (pl, c, ops, targets, x, extra) {
    if (this._l64PendingChargeCost && c && this._l64PendingChargeCost.uid === c.uid) {
      const pending = this._l64PendingChargeCost;
      this._l64PendingChargeCost = null;
      const cur = this.current(c) || this.find(c.uid);
      if (cur && !this.cpRemove(cur, 'charge', pending.n)) return;
    }
    return B.b2Run.apply(this, arguments);
  };

  /* ── 5 & 10. Peter Parker's Camera (sin auto-girarse) y Vibranium (solo artefactos y habilidades) ── */
  P.manaSources = function (pl, cost) {
    const out = B.manaSources.apply(this, arguments);
    if (this._l64CameraSkipUid != null) {
      return out.filter(s => !(s && s.card && s.card.uid === this._l64CameraSkipUid));
    }
    return out;
  };

  P.cpManaDefs = function (pl, cost, existing) {
    const out = B.cpManaDefs.apply(this, arguments);
    const d = cost && cost.spellId && C[cost.spellId];
    if (d && !MR.hasCardType(d, 'artifact')) return out;

    const have = new Set(out.map(x => x && x.c && x.c.uid).filter(Boolean));
    for (const c of this.P(pl).field) {
      if (c.tapped || this.blanked(c) || have.has(c.uid)) continue;
      if (this.isCreature(c) && c.sick && !this.kw(c, 'haste')) continue;
      const m = F(C[c.id]).deviceMana;
      if (!m || m.for !== 'artifactSpell') continue;
      const count = m.n === 'charge' ? named(c, 'charge') : m.n || 1;
      if (count > 0) {
        out.push({ c, m: Object.assign({}, m), colors: m.colors || 'C', n: count });
      }
    }
    return out;
  };

  /* ── 6. Rimefire Torque ──
   * Elegir SOLO tipos de criatura; acumular múltiples activaciones en el mismo turno. */
  AV.cpChooseType = function (o, c, pl, s) {
    if (!s) return;
    const base = ['Robot', 'Artífice', 'Humano', 'Myr', 'Borg', 'Tóptero', 'Goblin', 'Constructo', 'Mutante', 'Ninja', 'Tortuga'];
    const p = this.P(pl);
    const zoneTypes = [p.lib, p.hand, p.field, p.grave].flat().flatMap(x => {
      const xd = C[x.id];
      if (!xd || !MR.hasCardType(xd, 'creature')) return [];
      return (xd.types || []).concat(x.extraTypes || []).filter(t => !NON_CREATURE_TYPES.has(t));
    });
    const names = [...new Set(base.concat(zoneTypes))];
    if (MR.CP24 && MR.CP24.ask) {
      MR.CP24.ask(
        this,
        pl,
        'Elegir tipo de criatura',
        { kind: 'type', uid: s.uid },
        names.map(t => ({
          label: t,
          value: t,
          score: p.lib.filter(card => this.cardHasType(pl, C[card.id], t)).length +
                 p.hand.filter(card => this.cardHasType(pl, C[card.id], t)).length
        }))
      );
    } else if (OLD_CHOOSE_TYPE) {
      return OLD_CHOOSE_TYPE.apply(this, arguments);
    }
  };

  AV.cpCopyNext = function (o, c, pl) {
    const p = this.P(pl);
    p.cpNextSpellCopyCount = (p.cpNextSpellCopy === this.s.turn ? (p.cpNextSpellCopyCount || 1) : 0) + 1;
    p.cpNextSpellCopy = this.s.turn;
    this.log('Se copiará tu próximo instantáneo o conjuro de este turno (×' + p.cpNextSpellCopyCount + ').');
  };

  P.afterCast = function (pl, a) {
    const p = this.P(pl);
    const isSpell = a && a.card && C[a.card.id] && ['instant', 'sorcery'].includes(C[a.card.id].type);
    const copies = isSpell && p.cpNextSpellCopy === this.s.turn && !a.b2copy
      ? Math.max(1, p.cpNextSpellCopyCount || 1)
      : 0;

    if (copies > 1) {
      delete p.cpNextSpellCopy;
      delete p.cpNextSpellCopyCount;
      B.afterCast.apply(this, arguments);
      const created = [];
      for (let i = 0; i < copies; i++) {
        const cp = Object.assign({}, clone(a), {
          card: this.mk(a.card.id),
          pl,
          zone: 'copy',
          b2copy: true,
          cpDemonstrate: false,
          wards: [],
          priorityPassed: false
        });
        if (a.xPaid != null) {
          cp.xPaid = a.xPaid;
          cp.card.xPaid = a.xPaid;
        }
        this.s.stack.push(cp);
        created.push(cp);
        this.log('Se crea una copia de ' + C[a.card.id].name + '.');
      }
      if (created.length && a.targets && a.targets.length) {
        if (created.length > 1) {
          this.s.l64PendingCopyTargets = {
            pl,
            uids: created.slice(1).map(cp => cp.card.uid)
          };
        }
        this.cpSpellCopyTargets(pl, created[0], 0);
      }
      return;
    }

    if (copies === 1) delete p.cpNextSpellCopyCount;
    return B.afterCast.apply(this, arguments);
  };

  /* ── 25. Donatello, Mutant Mechanic (c24_082) ──
   * Dispara también cuando muere una ficha artefacto con contadores o un artefacto con solo stun/shield. */
  P.die = function (list) {
    const qBefore = this.q.length;
    const look = [0, 1].map(pl => this.fxSources(pl).filter(s => F(s.d).moveCountersOnDeath24));
    const info = (list || []).filter(c => this.current(c)).map(c => ({
      uid: c.uid,
      id: c.id,
      instance: c.instance,
      pl: c.pl,
      owner: c.owner == null ? c.pl : c.owner,
      token: !!c.token,
      artifact: this.permanentType(c, 'artifact'),
      counters: c.counters || 0,
      avCounters: clone(c.avCounters || {}),
      stun: c.stun || 0,
      shield: c.shield || 0
    }));

    const r = B.die.apply(this, arguments);

    for (const trig of this.q.slice(qBefore)) {
      if (trig && trig.it && trig.ops && trig.ops.some(op => op && op.a === 'cpTransferCounters')) {
        const x = info.find(y => y.uid === trig.it.uid && y.instance === trig.it.instance);
        if (x) {
          trig.it.stun = x.stun;
          trig.it.shield = x.shield;
        }
      }
    }

    for (const x of info) {
      if (!x.artifact || this.current(x)) continue;
      const hasLegacy = x.counters !== 0 || Object.values(x.avCounters).some(n => n > 0);
      const hasExtra = x.stun > 0 || x.shield > 0;
      if (!hasLegacy && !hasExtra) continue;

      if (x.token) {
        const exiledInstead = this.P(x.owner).exile.some(e => e.uid === x.uid);
        if (!exiledInstead) {
          for (const s of look[x.pl]) {
            this.q.push({ pl: x.pl, src: s.c, ops: [{ k: 'mech', a: 'cpTransferCounters' }], name: C[s.c.id].name, it: x });
          }
        }
      } else if (!hasLegacy && hasExtra && this.P(x.owner).grave.some(c => c.uid === x.uid)) {
        for (const s of look[x.pl]) {
          this.q.push({ pl: x.pl, src: s.c, ops: [{ k: 'mech', a: 'cpTransferCounters' }], name: C[s.c.id].name, it: x });
        }
      }
    }

    return r;
  };

  /* ── Callback tras Rebatir ── */
  function runAfterWard64(g, sub, pl, srcRef, t) {
    if (!t) return;
    const sCur = srcRef && (g.current(srcRef) || g.find(srcRef.uid) || srcRef);
    const deathtouch = !!(sCur && C[sCur.id] && sCur.pl != null && g.kw(sCur, 'deathtouch'));
    if (sub === 'diverDmg') {
      g.hurt(t, 1, deathtouch, pl, srcRef);
    } else if (sub === 'skyCycleDmg') {
      const n = 2 * g.P(pl).field.filter(x => g.hasType(x, 'Vehículo')).length;
      if (n > 0) g.hurt(t, n, deathtouch, pl, srcRef);
    }
  }

  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'l64AfterWard') {
      const t = a.targetRef && (this.current(a.targetRef) || this.find(a.targetRef.uid));
      runAfterWard64(this, a.sub, ctx.pl, a.srcRef || ctx.src, t);
      return;
    }
    return B.abilityEffect.apply(this, arguments);
  };

  /* ── Elecciones pendientes L64 + Cámara / Donatello / Rimefire ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action) return B.chooseExtra.apply(this, arguments);
    const kind = String(q.action.kind || '');

    /* Transferir stun / shield en Donatello */
    if (kind === 'cp24_transfer') {
      const ch = q.choices[index];
      if (!ch || ch.disabled) return false;
      const v = ch.value;
      const it = q.action.it || {};
      const ok = B.chooseExtra.call(this, index, true);
      if (ok && v != null) {
        const dest = this.find(v);
        if (dest) {
          if (it.stun > 0) {
            dest.stun = (dest.stun || 0) + it.stun;
            this.emit({ t: 'ctr', uid: dest.uid, n: 0, kind: 'stun', amount: it.stun });
          }
          if (it.shield > 0) {
            dest.shield = (dest.shield || 0) + it.shield;
            this.emit({ t: 'ctr', uid: dest.uid, n: 0, kind: 'shield', amount: it.shield });
          }
        }
      }
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return ok;
    }

    /* Peter Parker's Camera: impide auto-girarse y permite elegir nuevo objetivo aunque la fuente ya salió del campo */
    if (kind === 'cp24_camera') {
      const ch = q.choices[index];
      if (!ch || ch.disabled) return false;
      const v = ch.value;
      if (v != null) {
        const a = q.action;
        const pl = q.pl;
        const camera = this.find(v);
        this.s.pending = null;
        a.t.cpCameraPassed = true;
        a.t.cpActivated24 = false;
        this.q.unshift(a.t);
        if (camera && !camera.tapped && named(camera, 'film') > 0) {
          let paid = false;
          this._l64CameraSkipUid = camera.uid;
          try {
            paid = this.pay(pl, { g: 2, c: [] });
          } finally {
            this._l64CameraSkipUid = null;
          }
          if (paid) {
            camera.tapped = true;
            this.emit({ t: 'tap', uid: camera.uid });
            this.cpRemove(camera, 'film', 1);
            const cp = clone(a.t);
            cp.announced = true;
            cp.name = (cp.name || 'Habilidad') + ' · copia';
            const srcCard = cp.src && (this.find(cp.src.uid) || (cp.src.id ? { uid: cp.src.uid, id: cp.src.id, pl } : null));
            const ab = srcCard && F(C[srcCard.id]).abilities && F(C[srcCard.id]).abilities[cp.abilityIndex];
            if (ab && ab.target && cp.targets && cp.targets.length === 1) {
              const list = this.abilityTargets(srcCard, Object.assign({ kind: 'b2' }, ab));
              if (list.length) {
                this.ask(
                  pl,
                  'Objetivo de la habilidad copiada',
                  'Elige un nuevo objetivo o mantén el actual.',
                  { kind: 'cp24_cameraTarget', t: cp },
                  [{ label: 'Mantener objetivo', value: null, score: 1 }].concat(
                    this.targetChoices(pl, list, ab.target === 'own' || ab.target === 'own_artifact')
                  )
                );
                return true;
              }
            }
            this.q.unshift(cp);
          }
        }
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return true;
      }
      return B.chooseExtra.apply(this, arguments);
    }

    /* Rimefire Torque con múltiples copias pendientes de elegir objetivos */
    if (kind === 'cp24_spellCopyTarget') {
      const ok = B.chooseExtra.call(this, index, true);
      if (ok && !this.s.pending && this.s.l64PendingCopyTargets && this.s.l64PendingCopyTargets.uids.length) {
        const pending = this.s.l64PendingCopyTargets;
        while (pending.uids.length) {
          const nextUid = pending.uids.shift();
          const nextSpell = this.s.stack.find(x => x.card && x.card.uid === nextUid);
          if (nextSpell && nextSpell.targets && nextSpell.targets.length) {
            this.cpSpellCopyTargets(pending.pl, nextSpell, 0);
            if (!pending.uids.length) delete this.s.l64PendingCopyTargets;
            return true;
          }
        }
        delete this.s.l64PendingCopyTargets;
      }
      if (ok && !inner && !this.s.pending) this.continueAfterChoice();
      return ok;
    }

    if (!kind.startsWith('l64_')) return B.chooseExtra.apply(this, arguments);

    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = a.pl;
    this.s.pending = null;

    if (kind === 'l64_diver_target' && v != null) {
      this.crime(pl, [v]);
      if (typeof v === 'string') {
        this.damageToPlayer(+v[1], 1, pl, a.srcRef);
      } else {
        const t = this.find(v);
        if (t) {
          if (t.pl !== pl && this.offerWard) {
            if (this.offerWard(pl, t.uid, {
              kind: 'ability',
              a: { kind: 'l64AfterWard', sub: 'diverDmg', targetRef: ref64(t), srcRef: a.srcRef || null },
              ctx: { pl, src: a.srcRef || null, targets: [t.uid] }
            })) return true;
          }
          runAfterWard64(this, 'diverDmg', pl, a.srcRef, t);
        }
      }
    } else if (kind === 'l64_sky_target' && v != null) {
      this.crime(pl, [v]);
      const t = this.find(v);
      if (t) {
        if (t.pl !== pl && this.offerWard) {
          if (this.offerWard(pl, t.uid, {
            kind: 'ability',
            a: { kind: 'l64AfterWard', sub: 'skyCycleDmg', targetRef: ref64(t), srcRef: a.srcRef || null },
            ctx: { pl, src: a.srcRef || null, targets: [t.uid] }
          })) return true;
        }
        runAfterWard64(this, 'skyCycleDmg', pl, a.srcRef, t);
      }
    } else if (kind === 'l64_gavel_cost') {
      const cur = a.ref && (this.current(a.ref) || this.find(a.ref.uid));
      if (cur && removeOneCounter64(this, cur, v)) {
        cur.b2abilityUses = cur.b2abilityUses || {};
        cur.b2abilityUses[2402] = (cur.b2abilityUses[2402] || 0) + 1;
        this.log(this.who(pl) + ' activa ' + C[cur.id].name + '.');
        this.b2Run(pl, cur, [{ k: 'mech', a: 'attach' }], [a.target], 0, {
          abilityIndex: 2402,
          uses: cur.b2abilityUses[2402],
          cpActivated24: true
        });
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    this.flush();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
