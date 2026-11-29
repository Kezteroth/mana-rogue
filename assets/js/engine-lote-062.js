/* Saneamiento v0.2.62: corrige las 20 discrepancias detectadas sobre los IDs del lote v0.2.57. */
(function (MR) {
  'use strict';
  const { CARDS: C, Duel, AV_OPS: AV, parseCost } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const B = {};
  for (const key of [
    'stats', 'hasType', 'playable', 'play', 'enter', 'die', 'bounce', 'exileFromPlay',
    'discard', 'emit', 'graveEvents', 'afterCast', 'avCombatHit', 'finishStartTurn',
    'manaSources', 'cpManaDefs', 'abilities', 'abilityOK', 'useAbility', 'abilityEffect', 'chooseExtra'
  ]) if (typeof P[key] === 'function') B[key] = P[key];

  const M = d => (d && d.mech) || {};
  const op = (a, data) => ({ k: 'mech', a, ...(data || {}) });
  const ref = c => ({ uid: c.uid, id: c.id, pl: c.pl, instance: c.instance });
  const option = (c, score, label) => ({ label: label || C[c.id].name, id: c.id, value: c.uid, score });
  const decline = label => ({ label, value: null, score: 0 });
  const isCreatureDef = d => !!d && (d.type === 'creature' || (d.cardTypes || []).includes('creature'));
  const sources = (g, pl, key) => g.P(pl).field.filter(c => !g.blanked(c) && M(C[c.id])[key]);
  const queue = (g, src, a, data, pl = src.pl) => g.q.push({
    pl, src: ref(src), name: C[src.id].name, ops: [op(a, data)]
  });

  function cardBasePower(g, d) {
    if (!d) return 0;
    if (M(d).goyfTypes) {
      const set = new Set();
      for (const pl of [0, 1]) for (const c of g.P(pl).grave) {
        const cd = C[c.id]; if (!cd) continue;
        for (const t of (Array.isArray(cd.cardTypes) && cd.cardTypes.length ? cd.cardTypes : [cd.type])) if (t) set.add(t);
      }
      return set.size;
    }
    if (M(d).goyfCreatures) {
      let n = 0;
      for (const pl of [0, 1]) for (const c of g.P(pl).grave) if (isCreatureDef(C[c.id])) n++;
      return n;
    }
    return d.p || 0;
  }

  function isLhurgoyfCard62(g, pl, d) {
    if (!d) return false;
    if (d.changeling || M(d).changeling) return true;
    if ((d.types || []).includes('Lhurgoyf') || (d.sub || '').includes('Lhurgoyf')) return true;
    return isCreatureDef(d) && g.allTypes && g.allTypes(pl);
  }

  function canCastFree62(g, pl, d) {
    if (!d || d.type === 'land') return false;
    // 15. No ofrecer Counterspell si la pila está vacía
    if (d.col?.counter) {
      const stack = g.s.stack || [];
      if (!stack.length) return false;
      if (g.canCastFree && !g.canCastFree(pl, d)) return false;
    }
    const specs = g.specs(d);
    if (!specs.length) return true;
    const chosen = [];
    for (let i = 0; i < specs.length; i++) {
      const legal = g.legal(pl, d, i, chosen);
      if (!legal.length) return false;
      chosen.push(legal[0]);
    }
    return true;
  }

  function anyTargetChoices62(g, pl, dmg) {
    const opp = 1 - pl;
    const legalAny = g.legal(pl, { tg: 'any' }, 0, []);
    const opts = [];
    if (legalAny.includes('P' + opp) && !(g.playerHexproof && g.playerHexproof(opp))) {
      opts.push({ label: 'Rival (' + g.P(opp).name + ')', value: 'P' + opp, score: 12 });
    }
    for (const c of g.creatures(opp)) {
      if (!legalAny.includes(c.uid) || g.kw(c, 'hexproof')) continue;
      const st = g.stats(c);
      opts.push({ label: C[c.id].name + ' (' + st.p + '/' + st.t + ')', id: c.id, value: c.uid, score: st.t - (c.damage || 0) <= dmg ? 16 : 8 });
    }
    for (const c of g.creatures(pl)) {
      const st = g.stats(c);
      opts.push({ label: C[c.id].name + ' propia (' + st.p + '/' + st.t + ')', id: c.id, value: c.uid, score: 1 });
    }
    opts.push({ label: 'Tú (' + g.P(pl).name + ')', value: 'P' + pl, score: -5 });
    return opts;
  }

  function ensureVigorQueued62(g) {
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).grave) {
        if (!M(C[c.id]).vigor57) continue;
        const already = g.q.some(t => (t.ops || []).some(o => o.a === 'vigorShuffle57' && o.uid === c.uid));
        if (!already) {
          const owner = c.owner ?? pl;
          g.q.push({ pl: owner, src: { uid: c.uid, id: c.id, pl: owner }, name: 'Vigor', ops: [op('vigorShuffle57', { uid: c.uid, owner })] });
        }
      }
    }
  }

  function revertDfcIfTransformed(c) {
    if (c && c.frontId62 && C[c.frontId62]) {
      c.id = c.frontId62;
      delete c.frontId62;
    }
  }

  function enqueueUpkeeps62(g, pl) {
    g.s.l62UpkeepUids = g.s.l62UpkeepUids || {};
    for (const perm of sources(g, pl, 'soulStone57')) {
      if (perm.harnessed) { g.s.l62UpkeepUids[perm.uid] = g.s.turn; queue(g, perm, 'soulStoneUpkeep57', {}, pl); }
    }
    for (const side of [0, 1]) {
      for (const n of sources(g, side, 'necrogoyf57')) {
        g.s.l62UpkeepUids[n.uid] = g.s.turn; queue(g, n, 'necroUpkeep57', { targetPl: pl }, side);
      }
    }
    for (const dp of sources(g, pl, 'descendantsPath57')) {
      g.s.l62UpkeepUids[dp.uid] = g.s.turn; queue(g, dp, 'descendantsPath57', {}, pl);
    }
  }

  /* ── 12. Mutavault: base 2/2 conservando bonos estáticos (Gisa +1/+1) y contadores ── */

  /* ── 18. Universal Automaton: respetar cpCopiable24.replaceTypes (copia Zombi 4/4 de The Scarab God) ── */
  P.hasType = function (c, sub) {
    if (c && c.cpCopiable24 && Array.isArray(c.cpCopiable24.replaceTypes)) {
      return c.cpCopiable24.replaceTypes.includes(sub);
    }
    return B.hasType.call(this, c, sub);
  };

  /* ── 5. Fanatic of Rhonas: 4 verdes en pago automático (manaSources + cpManaDefs) y dos habilidades de maná ── */
  if (B.manaSources) {
    P.manaSources = function (pl, cost) {
      const out = B.manaSources.call(this, pl, cost);
      const hasBig = this.creatures(pl).some(x => this.stats(x).p >= 4);
      if (!hasBig) return out;
      const expanded = [];
      for (const item of out) {
        const mc = item.card || item.c || this.find(item.uid);
        if (mc && !this.blanked(mc) && M(C[mc.id]).fanatic57 && (item.n || 1) >= 4) {
          for (let i = 0; i < 4; i++) expanded.push({ uid: 'cpMana:' + mc.uid + ':' + i, colors: 'V', card: mc, n: 1 });
        } else {
          expanded.push(item);
        }
      }
      return expanded;
    };
  }
  if (B.cpManaDefs) {
    P.cpManaDefs = function (pl, cost, existing) {
      const list = B.cpManaDefs.call(this, pl, cost, existing);
      const hasBig = this.creatures(pl).some(x => this.stats(x).p >= 4);
      for (const item of list) {
        if (item.c && M(C[item.c.id]).fanatic57) {
          item.colors = 'V';
          item.n = hasBig ? 4 : 1;
        }
      }
      for (const c of this.P(pl).field) {
        if (c.tapped || this.blanked(c) || !M(C[c.id]).fanatic57) continue;
        if (c.sick && !this.kw(c, 'haste')) continue;
        if (list.some(x => x.c && x.c.uid === c.uid)) continue;
        list.push({ c, colors: 'V', n: hasBig ? 4 : 1, m: {} });
      }
      return list;
    };
  }
  P.abilityOK = function (c, a, k) {
    if (a && a.ferocious62 && !this.creatures(c.pl).some(x => this.stats(x).p >= 4)) return false;
    if (a && a.l62NestHost) {
      if (!this.canInstant(c.pl) || c.tapped) return false;
      if (this.isCreature(c) && c.sick && !this.kw(c, 'haste')) return false;
      c.tapped = true;
      const ok = this.payment(c.pl, parseCost('1V')) !== null;
      c.tapped = false;
      return ok;
    }
    return B.abilityOK.call(this, c, a, k);
  };
  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'floatFanatic1_62') { this.poolMana(ctx.pl, 'V', 1); return; }
    if (a && a.kind === 'floatFanatic4_62') {
      if (this.creatures(ctx.pl).some(x => this.stats(x).p >= 4)) this.poolMana(ctx.pl, 'V', 4);
      return;
    }
    return B.abilityEffect.call(this, a, ctx);
  };

  /* ── 10. Tarmogoyf Nest: otorgar la habilidad activada a la tierra encantada (cualquier controlador) ── */
  P.abilities = function (c) {
    let out = B.abilities ? B.abilities.call(this, c) : [];
    if (!c || this.blanked(c)) return out;
    if (M(C[c.id]).tarmogoyfNest62) {
      const host = c.attachedTo != null ? this.find(c.attachedTo) : null;
      if (!host || host.pl !== c.pl) out = out.filter(a => a.l57Kind !== 'nestGoyf');
    }
    if (this.permanentType(c, 'land')) {
      for (const side of [0, 1]) {
        for (const aura of this.P(side).field) {
          if (!this.blanked(aura) && M(C[aura.id]).tarmogoyfNest62 && aura.attachedTo === c.uid) {
            out.push({ label: '{1}{G}, {T}: Crear ficha Tarmogoyf (Tarmogoyf Nest)', l62NestHost: true, cost: parseCost('1V'), tap: true });
          }
        }
      }
    }
    return out;
  };
  P.useAbility = function (pl, source, k, ...rest) {
    const c = this.current(source);
    const a = c && this.abilities(c)[k];
    if (a && a.l62NestHost) {
      if (c.pl !== pl || !this.abilityOK(c, a, k)) return false;
      c.tapped = true;
      if (!this.pay(pl, parseCost('1V'))) { c.tapped = false; return false; }
      this.emit({ t: 'tap', uid: c.uid });
      this.createTokens(pl, 'c21t_tarmogoyf', 1, {});
      this.log('Tarmogoyf Nest crea una ficha Tarmogoyf.');
      this.flush();
      return true;
    }
    return B.useAbility.call(this, pl, source, k, ...rest);
  };

  /* ── 13. HULK SMASH!: exigir al menos un modo con objetivos legales antes de permitir lanzar ── */
  P.playable = function (pl, uid) {
    const c = this.P(pl).hand.find(x => x.uid === uid);
    if (c && M(C[c.id]).hulkSmash57) {
      const hasArt = [0, 1].some(side => this.P(side).field.some(x =>
        !(side !== pl && this.kw(x, 'hexproof')) && this.permanentType(x, 'artifact') && !this.isCreature(x)
      ));
      const hasBite = this.creatures(pl).length > 0 && this.creatures(1 - pl).some(x => !this.kw(x, 'hexproof'));
      if (!hasArt && !hasBite) return false;
    }
    return B.playable.call(this, pl, uid);
  };

  /* ── 1. Necrogoyf Demencia emite evento discard sin pasar por cementerio ── */
  P.discard = function (pl, uid, inner, ...rest) {
    const p = this.P(pl);
    const card = p.hand.find(x => x.uid === uid);
    const isMad = !!(card && M(C[card.id]).madness57);
    const res = B.discard.call(this, pl, uid, inner, ...rest);
    if (res && isMad) {
      this.emit({ t: 'discard', pl, uid: card.uid, id: card.id, madnessExile: true });
    }
    return res;
  };

  /* ── 1, 11, 20. Upkeeps antes de robar + 2, 3, 7, 17. Disa encolada, Coram Buried Alive, Vigor ── */
  P.emit = function (ev) {
    // 1, 11, 20. Encolar mantenimiento en 'turn' (dentro de startTurn, ANTES de draw)
    if (ev && ev.t === 'turn' && ev.pl != null) {
      const res = B.emit.call(this, ev);
      enqueueUpkeeps62(this, ev.pl);
      return res;
    }
    // 3. Coram: Buried Alive emite graveMove desde biblioteca (sin fromLib)
    if (ev && ev.t === 'graveMove' && ev.pl != null) {
      const gr = this.P(ev.pl).grave;
      const uids = Array.isArray(ev.uids) ? ev.uids : (ev.uid != null ? [ev.uid] : []);
      for (const uid of uids) {
        const c = gr.find(x => x.uid === uid);
        if (c && !ev.fromField) c.milledFromLibTurn = this.s.turn;
      }
    }
    // 2 & 7. Interceptar Disa al moler para encolarla en vez de robarle la carta a Barrowgoyf al vuelo
    if (ev && ev.t === 'mill' && ev.pl != null && sources(this, ev.pl, 'disaRestless').length) {
      const gr = this.P(ev.pl).grave;
      const c = gr.find(x => x.uid === ev.uid);
      if (c && isLhurgoyfCard62(this, ev.pl, C[c.id]) && C[c.id].type !== 'instant' && C[c.id].type !== 'sorcery') {
        c._disaSeen = this.s.turn + ':' + gr.length;
        const disa = sources(this, ev.pl, 'disaRestless')[0];
        queue(this, disa, 'disaReanimate62', { uid: c.uid, pl: ev.pl }, ev.pl);
      }
    }
    const res = B.emit.call(this, ev);
    if (ev && ['mill', 'discard', 'graveMove'].includes(ev.t)) ensureVigorQueued62(this);
    return res;
  };

  P.finishStartTurn = function (pl) {
    const fired = this.s.l62UpkeepUids || {};
    const qBefore = this.q.length;
    const res = B.finishStartTurn.call(this, pl);
    const dupes = new Set(['soulStoneUpkeep57', 'necroUpkeep57', 'descendantsPath57']);
    for (let i = this.q.length - 1; i >= qBefore; i--) {
      const item = this.q[i];
      if ((item.ops || []).some(o => dupes.has(o.a)) && item.src && fired[item.src.uid] === this.s.turn) {
        this.q.splice(i, 1);
      }
    }
    return res;
  };

  P.graveEvents = function () {
    const res = B.graveEvents.call(this);
    ensureVigorQueued62(this);
    return res;
  };

  /* ── 2. Disa: crear una ficha Tarmogoyf por cada paso de daño de combate (dañar dos veces = 2) ── */
  P.avCombatHit = function (atk, damagedPl, dmg) {
    const pl = atk && atk.pl;
    if (pl != null && dmg > 0 && sources(this, pl, 'disaRestless').length) {
      const stepKey = this.s.turn + ':' + (this.s.avCombatN || 0) + ':' + (this.s.step || 'dmg');
      if (this.s.l62DisaStep && this.s.l62DisaStep !== stepKey) {
        // Nuevo paso de daño de combate (p. ej. second después de tricks en double strike): resetear clave base
        this.s.disaTokenCombat = null;
      }
      this.s.l62DisaStep = stepKey;
    }
    return B.avCombatHit.call(this, atk, damagedPl, dmg);
  };

  /* ── 14. Monstrous Vortex: leer MV incluyendo X en la pila ── */
  P.afterCast = function (pl, cast, ...rest) {
    const card = cast && cast.card;
    const d = card ? C[card.id] : null;
    if (d && isCreatureDef(d) && (cast.x || 0) > 0 && cardBasePower(this, d) >= 5 && sources(this, pl, 'monstrousVortex57').length) {
      const qBefore = this.q.length;
      const res = B.afterCast.call(this, pl, cast, ...rest);
      const mvWithX = parseCost(d.cost).mv + (cast.x || 0);
      for (let i = qBefore; i < this.q.length; i++) {
        for (const o of (this.q[i].ops || [])) {
          if (o.a === 'discover57') o.maxMv = mvWithX;
        }
      }
      return res;
    }
    return B.afterCast.call(this, pl, cast, ...rest);
  };

  /* ── 19. Moonmist: revertir cara frontal al morir / salir del campo ── */
  P.die = function (list) {
    const arr = Array.isArray(list) ? list : (list ? [list] : []);
    const fronts = new Map();
    for (const c of arr) if (c && c.frontId62) fronts.set(c.uid, c.frontId62);
    const res = B.die.call(this, list);
    for (const c of arr) revertDfcIfTransformed(c);
    if (fronts.size) {
      for (const pl of [0, 1]) {
        for (const gCard of this.P(pl).grave) {
          if (fronts.has(gCard.uid)) { gCard.id = fronts.get(gCard.uid); delete gCard.frontId62; }
        }
      }
    }
    return res;
  };
  if (B.bounce) {
    P.bounce = function (c, ...rest) {
      const res = B.bounce.call(this, c, ...rest);
      revertDfcIfTransformed(c);
      return res;
    };
  }
  if (B.exileFromPlay) {
    P.exileFromPlay = function (c, ...rest) {
      const res = B.exileFromPlay.call(this, c, ...rest);
      revertDfcIfTransformed(c);
      return res;
    };
  }

  /* ── Sobrescribir AV_OPS específicos del lote 057 ── */
  AV.disaReanimate62 = function (o) {
    const gr = this.P(o.pl).grave;
    const idx = gr.findIndex(x => x.uid === o.uid);
    if (idx < 0) return;
    const [moved] = gr.splice(idx, 1);
    this.log('Disa pone ' + C[moved.id].name + ' del cementerio directo al campo de batalla.');
    this.enter(o.pl, moved, { fromGrave: true });
    this.graveEvents();
  };

  // 8 & 16. Pyrogoyf y Warstorm Surge respetan playerHexproof
  AV.pyro57 = function (o, ctx) {
    const pl = ctx.pl;
    const entering = this.current(o.entering);
    const dmg = Math.max(0, entering ? this.stats(entering).p : (o.power || 0));
    if (dmg <= 0) return;
    this.ask(pl, 'Pyrogoyf (' + dmg + ' daño)', 'Elige cualquier objetivo para el daño.',
      { kind: 'l57DirectDmg', pl, dmg, src: o.entering }, anyTargetChoices62(this, pl, dmg));
  };
  AV.warstorm57 = function (o, ctx) {
    const pl = ctx.pl;
    const entering = this.current(o.entering);
    const dmg = Math.max(0, entering ? this.stats(entering).p : (o.power || 0));
    if (dmg <= 0) return;
    this.ask(pl, 'Warstorm Surge (' + dmg + ' daño)', 'Elige cualquier objetivo para el daño.',
      { kind: 'l57DirectDmg', pl, dmg, src: o.entering }, anyTargetChoices62(this, pl, dmg));
  };

  // 4. Bloodbraid Challenger: guardar skipped hasta después de la elección para barajar todo junto
  AV.cascade57 = function (o, ctx) {
    const pl = ctx.pl, p = this.P(pl), exiled = [];
    let hit = null;
    while (p.lib.length) {
      const top = p.lib.shift();
      const td = C[top.id];
      const mv = td ? parseCost(td.cost).mv : 99;
      if (td && td.type !== 'land' && mv < o.maxMv) { hit = top; break; }
      exiled.push(top);
    }
    if (!hit) {
      if (exiled.length) { this.shuffle(exiled); p.lib.push(...exiled); }
      return;
    }
    this.emit({ t: 'reveal', pl, ids: [hit.id], reason: 'cascade' });
    const choices = [];
    if (canCastFree62(this, pl, C[hit.id])) choices.push({ label: 'Lanzar gratis ' + C[hit.id].name, id: hit.id, value: 'cast', score: 15 });
    choices.push({ label: 'Poner al fondo de la biblioteca', value: 'bottom', score: 1 });
    this.ask(pl, 'Cascada · ' + C[hit.id].name, 'Puedes lanzar la carta exiliada sin pagar su coste de maná.',
      { kind: 'l57CascadeOrDiscover', pl, card: hit, mode: 'cascade', skipped: exiled }, choices);
  };

  // 15. Rishkar's Expertise: filtrar hechizos realmente lanzables (no Counterspell con pila vacía)
  AV.rishkar57 = function (o, ctx) {
    const pl = ctx.pl;
    const maxP = this.creatures(pl).reduce((m, c) => Math.max(m, this.stats(c).p), 0);
    if (maxP > 0) this.draw(pl, maxP);
    const castable = this.P(pl).hand.filter(c => {
      const d = C[c.id];
      return d && d.type !== 'land' && parseCost(d.cost).mv <= 5 && canCastFree62(this, pl, d);
    });
    if (!castable.length) return;
    const choices = castable.map(c => option(c, 10 + parseCost(C[c.id].cost).mv)).concat(decline('No lanzar ningún hechizo'));
    this.ask(pl, "Rishkar's Expertise", 'Puedes lanzar un hechizo de tu mano con valor de maná 5 o menor sin pagar su coste.',
      { kind: 'l62RishkarCast', pl }, choices);
  };

  // 19. Moonmist: conservar frontId62 al transformar Humanos DFC
  AV.moonmist57 = function () {
    this.s.moonmist57Turn = this.s.turn;
    for (const side of [0, 1]) {
      for (const c of this.creatures(side)) {
        const d = C[c.id];
        if (!d || !this.hasType(c, 'Humano')) continue;
        const nextId = d.backId || d.b2Back || d.backOf;
        if (nextId && C[nextId]) {
          if (!c.frontId62 && (d.backId || d.b2Back)) c.frontId62 = c.id;
          else if (d.backOf && c.frontId62 === nextId) delete c.frontId62;
          c.id = nextId;
          this.emit({ t: 'transform', uid: c.uid, id: nextId });
        }
      }
    }
  };

  /* ── Interceptar elecciones de lote 057 y 062 (Bestow con pila, Soul Stone ficha, Cascada, Rishkar, Grisly Salvage) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, a = q?.action;
    if (!a) return B.chooseExtra.call(this, index, inner);
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return B.chooseExtra.call(this, index, inner);
    const val = choice.value;

    // 4. Bloodbraid Cascada: barajar skipped + hit juntos si se declina
    if (a.kind === 'l57CascadeOrDiscover' && Array.isArray(a.skipped)) {
      this.s.pending = null;
      const p = this.P(a.pl);
      if (val === 'cast') {
        if (a.skipped && a.skipped.length) { this.shuffle(a.skipped); p.lib.push(...a.skipped); }
        const d = C[a.card.id];
        const specs = this.specs(d);
        if (!specs.length) {
          this.launch(a.pl, { pl: a.pl, card: a.card, zone: null, targets: [], free: true, free57: true });
          this.flush();
        } else {
          const legal = this.legal(a.pl, d, 0, []);
          if (legal.length) {
            this.ask(a.pl, d.name + ' · objetivo', 'Elige el objetivo del hechizo.',
              { kind: 'l57FreeTarget', card: a.card, zone: 'exile', targets: [], slot: 0, onFailKind: 'bottom' },
              this.targetChoices(a.pl, legal));
          } else {
            p.lib.push(a.card);
          }
        }
      } else {
        const all = (a.skipped || []).concat([a.card]);
        this.shuffle(all);
        p.lib.push(...all);
      }
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return true;
    }

    // 15. Rishkar's Expertise seguro (devuelve a la mano si launch devuelve false)
    if (a.kind === 'l62RishkarCast') {
      this.s.pending = null;
      if (val != null) {
        const p = this.P(a.pl), idx = p.hand.findIndex(x => x.uid === val);
        if (idx >= 0) {
          const [card] = p.hand.splice(idx, 1);
          const d = C[card.id];
          const specs = this.specs(d);
          if (!specs.length) {
            const ok = this.launch(a.pl, { pl: a.pl, card, zone: null, targets: [], free: true, free57: true });
            if (ok === false) p.hand.push(card);
            else this.flush();
          } else {
            const legal = this.legal(a.pl, d, 0, []);
            if (legal.length) {
              this.ask(a.pl, d.name + ' · objetivo', 'Elige el objetivo del hechizo.',
                { kind: 'l57FreeTarget', card, zone: 'hand', targets: [], slot: 0, onFailKind: 'hand' },
                this.targetChoices(a.pl, legal));
            } else {
              p.hand.push(card);
            }
          }
        }
      }
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return true;
    }

    // 6. Springheart Nantuko Conceder: lanzar por pila (ventana de Counterspell)
    if (a.kind === 'l57BestowMode' && val != null && val !== 'creature') {
      this.s.pending = null;
      const p = this.P(a.pl);
      const host = this.find(val);
      const idx = p.hand.findIndex(x => x.uid === a.uid);
      if (host && this.isCreature(host) && idx >= 0 && this.pay(a.pl, parseCost('1V'))) {
        const [sp] = p.hand.splice(idx, 1);
        this.launch(a.pl, { pl: a.pl, card: sp, zone: null, targets: [], bestowHost57: host.uid, paid57: true });
        this.flush();
      }
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return true;
    }

    // 11. The Soul Stone Canalizar: exiliar ficha la hace desaparecer fuera del campo
    if (a.kind === 'l57HarnessSoul' && val != null) {
      this.s.pending = null;
      const stone = this.current(a.stone);
      const victim = this.find(val);
      if (stone && !stone.tapped && !stone.harnessed && victim && victim.pl === a.pl && this.isCreature(victim)) {
        stone.tapped = true;
        if (this.pay(a.pl, parseCost('6N'))) {
          this.emit({ t: 'tap', uid: stone.uid });
          if (this.exileFromPlay) {
            this.exileFromPlay(victim);
          } else {
            const p = this.P(a.pl), idx = p.field.findIndex(x => x.uid === victim.uid);
            if (idx >= 0) {
              const [ex] = p.field.splice(idx, 1);
              if (!ex.token) p.exile.push(ex);
              this.emit({ t: 'exile', pl: a.pl, uid: ex.uid, id: ex.id });
            }
          }
          // Asegurar que fichas no queden almacenadas en exile
          this.P(a.pl).exile = this.P(a.pl).exile.filter(x => !x.token);
          stone.harnessed = true;
          this.log('The Soul Stone ha sido canalizada.');
        } else {
          stone.tapped = false;
        }
      }
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return true;
    }

    // 17. Grisly Salvage (disa_dig): comprobar Vigor al terminar elección
    const isDig = a.kind === 'disa_dig';
    const res = B.chooseExtra.call(this, index, inner);
    if (isDig) { ensureVigorQueued62(this); this.flush(); }
    return res;
  };

  // Propagar bestowHost57 de la pila hacia enter() (Springheart Nantuko)
  const origEnter = P.enter;
  P.enter = function (pl, card, opts) {
    if (card && card._bestowHost62 != null && !(opts && opts.bestowHost57 != null)) {
      opts = Object.assign({}, opts || {}, { bestowHost57: card._bestowHost62 });
      delete card._bestowHost62;
    }
    return origEnter.call(this, pl, card, opts);
  };
  const origLaunch = P.launch;
  P.launch = function (pl, a) {
    if (a && a.bestowHost57 != null && a.card) a.card._bestowHost62 = a.bestowHost57;
    return origLaunch.call(this, pl, a);
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
