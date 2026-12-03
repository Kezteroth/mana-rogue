/* v0.2.89 — Motor de soporte para cartas nuevas de C2 (Storm), C3 (Iron Man) y C4 (Da Vinci).
 * 100 % serializable en JSON (sobrevive a Duel.restore(JSON.parse(JSON.stringify(g.s)))). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const AV = (MR.AV_OPS = MR.AV_OPS || {});

  const B = {
    b2Run: P.b2Run,
    avCombatHit: P.avCombatHit,
    afterCast: P.afterCast,
    die: P.die
  };

  function makeToken(g, pl, id, n, extra) {
    const def = C[id];
    if (!def) return;
    const count = Math.max(0, n | 0);
    if (!count) return;
    if (typeof g.createTokens === 'function') {
      g.createTokens(pl, id, count, extra || {});
    } else if (typeof g.b2Run === 'function') {
      g.b2Run({ k: 'token', id, n: count }, { pl });
    }
  }

  function resolveTokenId(preferred, fallbacks) {
    for (const id of [preferred].concat(fallbacks || [])) {
      if (C[id]) return id;
    }
    return null;
  }

  // Storm, Force of Nature: al dañar en combate a un jugador, el próximo instantáneo o conjuro este turno gana Tormenta
  if (typeof B.avCombatHit === 'function') {
    P.avCombatHit = function (c, targetPl, dmg) {
      const res = B.avCombatHit.apply(this, arguments);
      if (c && dmg > 0 && !this.blanked(c)) {
        const d = C[c.id];
        if (d && d.mech && d.mech.c89StormForce) {
          this.s.c89StormGrants = this.s.c89StormGrants || {};
          this.s.c89StormGrants[c.pl] = {
            turn: this.s.turn,
            count: ((this.s.c89StormGrants[c.pl] && this.s.c89StormGrants[c.pl].turn === this.s.turn)
              ? this.s.c89StormGrants[c.pl].count : 0) + 1
          };
        }
      }
      return res;
    };
  }

  // Copias de hechizos (Storm, Force of Nature / Double Vision / Thousand-Year Storm / Reverberate / Repeated Reverberation)
  if (typeof B.afterCast === 'function') {
    P.afterCast = function (pl, cast) {
      const res = B.afterCast.apply(this, arguments);
      if (!cast || cast.isCopy) return res;
      const d = C[cast.id];
      if (!d || (d.type !== 'instant' && d.type !== 'sorcery')) return res;

      let copies = 0;

      // 1. Permisos temporales de copia (Reverberate, Repeated Reverberation, Storm King's Thunder)
      if (this.s.c89NextSpellCopies && this.s.c89NextSpellCopies[pl] && this.s.c89NextSpellCopies[pl].turn === this.s.turn) {
        copies += this.s.c89NextSpellCopies[pl].n || 0;
        delete this.s.c89NextSpellCopies[pl];
      }

      // 2. Storm, Force of Nature: otorga Tormenta al siguiente instantáneo/conjuro del turno
      if (this.s.c89StormGrants && this.s.c89StormGrants[pl] && this.s.c89StormGrants[pl].turn === this.s.turn) {
        const grants = this.s.c89StormGrants[pl].count || 0;
        const priorSpells = Math.max(0, ((this.s.spellsCastTurn || 1) - 1));
        copies += grants * priorSpells;
        delete this.s.c89StormGrants[pl];
      }

      // 3. Double Vision (primer instantáneo o conjuro del turno)
      const pField = this.P(pl).field || [];
      const dvCount = pField.filter(c => !this.blanked(c) && C[c.id] && C[c.id].mech && C[c.id].mech.c89DoubleVision).length;
      if (dvCount > 0) {
        this.s.c89DoubleVisionTurn = this.s.c89DoubleVisionTurn || {};
        if (this.s.c89DoubleVisionTurn[pl] !== this.s.turn) {
          this.s.c89DoubleVisionTurn[pl] = this.s.turn;
          copies += dvCount;
        }
      }

      // 4. Thousand-Year Storm
      const tysCount = pField.filter(c => !this.blanked(c) && C[c.id] && C[c.id].mech && C[c.id].mech.c89ThousandYearStorm).length;
      if (tysCount > 0) {
        this.s.c89InstSorcTurn = this.s.c89InstSorcTurn || {};
        const prev = (this.s.c89InstSorcTurn[pl] && this.s.c89InstSorcTurn[pl].turn === this.s.turn)
          ? this.s.c89InstSorcTurn[pl].n : 0;
        copies += tysCount * prev;
        this.s.c89InstSorcTurn[pl] = { turn: this.s.turn, n: prev + 1 };
      }

      if (copies > 0 && Array.isArray(d.fx) && d.fx.length) {
        this.emit && this.emit({ t: 'storm', pl, count: copies, cardId: cast.id });
        for (let i = 0; i < copies; i++) {
          this.q.push({
            pl,
            src: cast,
            ops: d.fx.slice(),
            name: d.name + ' (copia)',
            t: cast.t,
            t2: cast.t2,
            x: cast.x,
            isCopy: true
          });
        }
      }
      return res;
    };
  }

  // Marionette Apprentice: cuando otra criatura o artefacto propio va al cementerio, cada oponente pierde 1 vida
  if (typeof B.die === 'function') {
    P.die = function (list) {
      const arr = Array.isArray(list) ? list : (list ? [list] : []);
      const dying = arr
        .filter(c => c && c.id && C[c.id] && c.pl != null && (this.isCreature(c) || this.permanentType(c, 'artifact')))
        .map(c => ({ uid: c.uid, ownerPl: c.pl }));
      const res = B.die.apply(this, arguments);
      for (const item of dying) {
        const marionettes = (this.P(item.ownerPl).field || []).filter(
          x => x.uid !== item.uid && !this.blanked(x) && C[x.id] && C[x.id].mech && C[x.id].mech.c89Marionette
        );
        if (marionettes.length) {
          const opp = 1 - item.ownerPl;
          if (typeof this.lose === 'function') this.lose(opp, marionettes.length);
          else {
            this.P(opp).life -= marionettes.length;
            this.emit && this.emit({ t: 'life', pl: opp, n: -marionettes.length });
          }
        }
      }
      return res;
    };
  }

  // Operaciones AV_OPS de los nuevos hechizos y habilidades
  AV.c89CreateTreasure = function (g, op, ctx) {
    const tid = resolveTokenId('ct_treasure', ['b2t_treasure', 't_treasure']);
    if (tid) makeToken(g, ctx.pl, tid, op.n || 1);
  };

  AV.c89CreateServo = function (g, op, ctx) {
    const tid = resolveTokenId('b2t_thopter', ['b2t_soldier', 'b2t_human', 'ct_treasure']);
    if (tid) makeToken(g, ctx.pl, tid, op.n || 1);
  };

  AV.c89BrassBounty = function (g, op, ctx) {
    const lands = (g.P(ctx.pl).field || []).filter(c => g.permanentType(c, 'land')).length;
    const tid = resolveTokenId('ct_treasure', ['b2t_treasure', 't_treasure']);
    if (tid && lands > 0) makeToken(g, ctx.pl, tid, lands);
  };

  AV.c89CopyNextSpell = function (g, op, ctx) {
    const n = op.n === 'X' ? Math.max(1, ctx.x || 1) : (op.n || 1);
    g.s.c89NextSpellCopies = g.s.c89NextSpellCopies || {};
    const prev = (g.s.c89NextSpellCopies[ctx.pl] && g.s.c89NextSpellCopies[ctx.pl].turn === g.s.turn)
      ? g.s.c89NextSpellCopies[ctx.pl].n : 0;
    g.s.c89NextSpellCopies[ctx.pl] = { turn: g.s.turn, n: prev + n };
  };

  AV.c89CacklingCounterpart = function (g, op, ctx) {
    const target = ctx.t && g.current ? g.current(ctx.t) : ctx.t;
    if (!target || !C[target.id]) return;
    makeToken(g, ctx.pl, target.id, 1, { copyOf: target.id });
  };

  AV.c89RiteOfReplication = function (g, op, ctx) {
    const target = ctx.t && g.current ? g.current(ctx.t) : ctx.t;
    if (!target || !C[target.id]) return;
    const n = (ctx.kicked || (ctx.src && ctx.src.kicked)) ? 5 : 1;
    makeToken(g, ctx.pl, target.id, n, { copyOf: target.id });
  };

  AV.c89CrackleWithPower = function (g, op, ctx) {
    const x = Math.max(1, ctx.x || 1);
    const dmg = 5 * x;
    const target = ctx.t && g.current ? g.current(ctx.t) : ctx.t;
    if (target && target.uid) {
      g.hurt && g.hurt(target, dmg, false, ctx.pl, ctx.src);
    } else {
      g.damageToPlayer && g.damageToPlayer(1 - ctx.pl, dmg, ctx.pl, ctx.src);
    }
  };

  AV.c89NoxiousGearhulk = function (g, op, ctx) {
    const target = ctx.t && g.current ? g.current(ctx.t) : ctx.t;
    if (!target || !target.uid) return;
    const st = g.stats ? g.stats(target) : { t: (C[target.id] && C[target.id].t) || 0 };
    if (typeof g.destroyPermanents === 'function') g.destroyPermanents([target], ctx.src);
    else if (typeof g.die === 'function') g.die(target, 'destroy');
    if (st.t > 0 && g.gainLife) g.gainLife(ctx.pl, st.t);
  };

  AV.c89ExtraCombat = function (g, op, ctx) {
    const n = op.n || 1;
    g.s.extraCombats = (g.s.extraCombats || 0) + n;
    for (const c of (g.P(ctx.pl).field || [])) {
      if (g.isCreature(c)) c.tapped = false;
    }
  };

  AV.c89TripleDamage = function (g, op, ctx) {
    g.s.c89TripleDamageTurn = { pl: ctx.pl, turn: g.s.turn };
  };

  AV.c89GenesisUltimatum = function (g, op, ctx) {
    const p = g.P(ctx.pl);
    for (let i = 0; i < 5; i++) {
      if (!p.lib.length) break;
      const top = p.lib.shift();
      const d = C[top.id];
      if (d && d.type !== 'instant' && d.type !== 'sorcery' && typeof g.enter === 'function') {
        p.field.push(top);
        top.pl = ctx.pl;
        g.enter(top);
      } else {
        p.hand.push(top);
      }
    }
  };

  AV.c89SurgeToVictory = function (g, op, ctx) {
    const p = g.P(ctx.pl);
    const idx = p.grave.findIndex(c => C[c.id] && (C[c.id].type === 'instant' || C[c.id].type === 'sorcery'));
    if (idx < 0) return;
    const chosen = p.grave.splice(idx, 1)[0];
    p.exile.push(chosen);
    const mvVal = MR.mv ? MR.mv(C[chosen.id]) : 2;
    for (const c of p.field) {
      if (g.isCreature(c)) {
        c.tp = (c.tp || 0) + mvVal;
      }
    }
  };

  AV.c89KuldothaRebirth = function (g, op, ctx) {
    const p = g.P(ctx.pl);
    const art = p.field.find(c => g.permanentType(c, 'artifact'));
    if (art && typeof g.sacrifice === 'function') g.sacrifice(ctx.pl, art);
    const tid = resolveTokenId('b1t_goblin', ['b2t_goblin', 'b2t_soldier', 'b2t_human']);
    if (tid) makeToken(g, ctx.pl, tid, 3);
  };

  AV.c89GleefulDemolition = function (g, op, ctx) {
    const target = ctx.t && g.current ? g.current(ctx.t) : ctx.t;
    if (!target) return;
    const own = target.pl === ctx.pl;
    if (typeof g.destroyPermanents === 'function') g.destroyPermanents([target], ctx.src);
    else if (typeof g.die === 'function') g.die(target, 'destroy');
    if (own) {
      const tid = resolveTokenId('b1t_goblin', ['b2t_goblin', 'b2t_soldier', 'b2t_human']);
      if (tid) makeToken(g, ctx.pl, tid, 3);
    }
  };

  AV.c89TransformSelf = function (g, op, ctx) {
    const self = ctx.src && g.current ? g.current(ctx.src) : ctx.src;
    if (!self || !op.to || !C[op.to]) return;
    self.id = op.to;
    self.transformed = true;
    g.emit && g.emit({ t: 'transform', uid: self.uid, to: op.to });
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
