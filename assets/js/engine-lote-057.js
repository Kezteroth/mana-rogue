/* Reglas auditadas en la v0.2.57 (12 cartas restantes de C21 · Disa + 13 cartas de C22 · Hulk). */
(function (MR) {
  'use strict';
  const { CARDS: C, Duel, AV_OPS: AV, parseCost } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const B = {};
  for (const key of [
    'stats', 'spellCost', 'isCreature', 'permanentType', 'hasType', 'creatureTypes', 'legal', 'play',
    'enter', 'die', 'discard', 'mill', 'emit', 'sendSpellAway', 'afterCast', 'avCombatHit',
    'declare', 'declareAttackers', 'finishStartTurn', 'finishEndStep', 'sba', 'hurt', 'damageToPlayer',
    'manaSources', 'gravePermission', 'canCastGrave', 'castGrave', 'abilities', 'abilityOK',
    'useAbility', 'abilityEffect', 'chooseExtra'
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

  function mill57(g, pl, n) {
    const p = g.P(pl), out = [];
    for (let i = 0; i < n; i++) {
      const hasMain = p.lib.length > 0;
      const hasLand = g.s.rush && Array.isArray(p.landLib) && p.landLib.length > 0;
      if (!hasMain && !hasLand) break;
      const fromLand = hasLand && (!hasMain || g.random() < 0.5);
      const card = fromLand ? p.landLib.shift() : p.lib.shift();
      card.milledFromLibTurn = g.s.turn;
      p.grave.push(card);
      out.push(card);
      g.emit({ t: 'mill', pl, uid: card.uid, id: card.id });
      checkVigorGrave(g, pl, card);
    }
    return out;
  }
  function cardTypesInAllGraves(g) {
    const set = new Set();
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).grave) {
        const d = C[c.id];
        if (!d) continue;
        const cts = Array.isArray(d.cardTypes) && d.cardTypes.length ? d.cardTypes : [d.type];
        for (const t of cts) if (t) set.add(t);
      }
    }
    return set.size;
  }
  function creaturesInAllGraves(g) {
    let n = 0;
    for (const pl of [0, 1]) for (const c of g.P(pl).grave) if (isCreatureDef(C[c.id])) n++;
    return n;
  }
  function cardBasePower(g, d) {
    if (!d) return 0;
    if (M(d).goyfTypes) return cardTypesInAllGraves(g);
    if (M(d).goyfCreatures) return creaturesInAllGraves(g);
    return d.p || 0;
  }
  function maxPowerInAllGraves(g) {
    let best = 0;
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).grave) {
        const d = C[c.id];
        if (!isCreatureDef(d)) continue;
        const p = cardBasePower(g, d);
        if (p > best) best = p;
      }
    }
    return best;
  }
  function isLhurgoyfCard57(g, pl, d) {
    if (!d) return false;
    if (d.changeling || M(d).changeling) return true;
    if ((d.types || []).includes('Lhurgoyf') || (d.sub || '').includes('Lhurgoyf')) return true;
    return isCreatureDef(d) && g.allTypes && g.allTypes(pl);
  }
  function isWolfOrWerewolf(g, c) {
    if (!c) return false;
    return g.hasType(c, 'Lobo') || g.hasType(c, 'Licántropo') || g.hasType(c, 'Wolf') || g.hasType(c, 'Werewolf');
  }
  function sharesCreatureType57(g, d, pl) {
    if (!isCreatureDef(d)) return false;
    const own = g.creatures(pl);
    if (!own.length) return false;
    if (d.changeling || M(d).changeling || (g.allTypes && g.allTypes(pl))) return true;
    const subs = d.types || [];
    for (const c of own) {
      if (C[c.id]?.changeling || M(C[c.id]).changeling) return true;
      for (const s of subs) if (g.hasType(c, s)) return true;
    }
    return false;
  }
  function canCastFreeNow(g, pl, d) {
    if (!d || d.type === 'land') return false;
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
  function beginCastFree(g, pl, card, zone, onFail) {
    const d = C[card.id];
    const specs = g.specs(d);
    if (!specs.length) {
      g.launch(pl, { pl, card, zone: null, targets: [], free: true, free57: true });
      g.flush();
      return;
    }
    askFreeTarget(g, pl, { kind: 'l57FreeTarget', card, zone, targets: [], slot: 0, onFailKind: onFail ? onFail.kind : null });
  }
  function askFreeTarget(g, pl, action) {
    const d = C[action.card.id];
    const legal = g.legal(pl, d, action.slot, action.targets);
    if (!legal.length) {
      if (action.onFailKind === 'bottom') g.P(pl).lib.push(action.card);
      else if (action.onFailKind === 'hand') g.P(pl).hand.push(action.card);
      return;
    }
    const choices = g.targetChoices(pl, legal);
    g.ask(pl, d.name + ' · objetivo', 'Elige el objetivo del hechizo.', action, choices);
  }

  function anyTargetChoices(g, pl, dmg) {
    const opp = 1 - pl;
    const opts = [{ label: 'Rival (' + g.P(opp).name + ')', value: 'P' + opp, score: 12 }];
    for (const c of g.creatures(opp)) {
      if (g.kw(c, 'hexproof')) continue;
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

  function dealDamageFromSource(g, pl, srcRef, dmg, targetVal) {
    if (dmg <= 0 || targetVal == null) return;
    const src = srcRef ? (g.current(srcRef) || srcRef) : null;
    const hasDT = !!(src && g.current(src) && g.kw(src, 'deathtouch'));
    const hasLL = !!(src && g.current(src) && g.kw(src, 'lifelink'));
    let dealt = 0;
    if (typeof targetVal === 'string' && targetVal.startsWith('P')) {
      dealt = g.damageToPlayer(+targetVal[1], dmg, pl, src) || 0;
    } else {
      const t = g.find(targetVal);
      if (!t || (t.pl !== pl && g.kw(t, 'hexproof'))) return;
      dealt = g.hurt(t, dmg, hasDT, pl, src) || 0;
      g.sba();
    }
    if (hasLL && dealt > 0) g.gain(pl, dealt);
  }

  function checkVigorGrave(g, pl, card) {
    if (!card || !M(C[card.id]).vigor57) return;
    const owner = card.owner ?? pl;
    if (!g.P(owner).grave.some(x => x.uid === card.uid)) return;
    g.q.push({
      pl: owner, src: { uid: card.uid, id: card.id, pl: owner },
      name: 'Vigor', ops: [op('vigorShuffle57', { uid: card.uid, owner })]
    });
  }

  /* ───────── Mutavault 57 + Springheart Nantuko Bestow (tipos, isCreature, stats) ───────── */
  P.isCreature = function (c) {
    if (c && c.bestowedTo != null) return false;
    if (c && c.mutavaultTurn57 === this.s.turn) return true;
    return B.isCreature.call(this, c);
  };
  P.permanentType = function (c, type) {
    if (c && c.bestowedTo != null) {
      if (type === 'creature') return false;
      if (type === 'enchantment') return true;
    }
    if (c && c.mutavaultTurn57 === this.s.turn && (type === 'creature' || type === 'land')) return true;
    return B.permanentType.call(this, c, type);
  };
  P.hasType = function (c, sub) {
    if (c && c.mutavaultTurn57 === this.s.turn && !this.blanked(c)) return true;
    if (c && C[c.id]?.changeling && !this.blanked(c)) return true;
    return B.hasType.call(this, c, sub);
  };
  P.creatureTypes = function (c) {
    if (c && c.mutavaultTurn57 === this.s.turn && !this.blanked(c)) {
      const all = this.creatureTypes(this.mk('c22_universal_automaton'));
      return all.length ? all : ['Cambiaformas', 'Lhurgoyf'];
    }
    return B.creatureTypes.call(this, c);
  };
  P.stats = function (c) {
    const st = B.stats.call(this, c);
    if (!c) return st;
    const d = C[c.id];
    if (c.mutavaultTurn57 === this.s.turn) {
      st.p += 2;
      st.t += 2;
    }
    if (d && M(d).coram57 && !this.blanked(c)) {
      st.p += maxPowerInAllGraves(this);
    }
    // Bestow +1/+1 de Springheart Nantuko
    if (this.isCreature(c)) {
      for (const side of [0, 1]) {
        for (const a of this.P(side).field) {
          if (a.bestowedTo === c.uid && !this.blanked(a) && M(C[a.id]).springheart57) {
            st.p += 1;
            st.t += 1;
          }
        }
      }
    }
    return st;
  };

  P.spellCost = function (pl, d, a) {
    if (a && (a.free57 || a.paid57)) return { g: 0, c: [] };
    return B.spellCost.call(this, pl, d, a);
  };

  /* ───────── Objetivos especiales: 'land' para Tarmogoyf Nest ───────── */
  P.legal = function (pl, d, slot, chosen) {
    const raw = this.specs(d)[slot];
    const sp = typeof raw === 'string' ? raw : raw?.s;
    if (sp === 'land') {
      const out = [];
      for (const side of [0, 1]) {
        for (const c of this.lands(side)) {
          if (side !== pl && this.kw(c, 'hexproof')) continue;
          if (!chosen || !chosen.includes(c.uid)) out.push(c.uid);
        }
      }
      return out;
    }
    return B.legal.call(this, pl, d, slot, chosen);
  };

  /* ───────── Springheart Nantuko: Conceder {1}{G} al lanzar desde mano ───────── */
  P.play = function (pl, uid, targets, ...rest) {
    const p = this.P(pl);
    const card = p.hand.find(x => x.uid === uid);
    const d = card && C[card.id];
    if (d && M(d).springheart57 && (!targets || !targets.length) && !this._l57BypassBestow) {
      const legalHosts = this.legal(pl, { tg: 'c' }, 0, []);
      if (legalHosts.length && this.canAct(pl) && this.payment(pl, parseCost('1V')) !== null) {
        const choices = [{ label: 'Lanzar como criatura 1/1 ({1}{G})', value: 'creature', score: 6 }];
        for (const huid of legalHosts) {
          const h = this.find(huid);
          if (h) choices.push({ label: 'Conceder ({1}{G}) a ' + C[h.id].name, id: h.id, value: huid, score: h.pl === pl ? 12 : 1 });
        }
        choices.push(decline('Cancelar'));
        this.ask(pl, 'Springheart Nantuko · Conceder', 'Elige lanzar como criatura o conceder como Aura (+1/+1).', { kind: 'l57BestowMode', pl, uid }, choices);
        return true;
      }
    }
    return B.play.call(this, pl, uid, targets, ...rest);
  };

  /* ───────── Maná: Fanatic of Rhonas (+ ficha) y The Soul Stone ───────── */
  P.manaSources = function (pl, cost) {
    const out = B.manaSources.call(this, pl, cost || { g: 0, c: [] });
    const hasBig = this.creatures(pl).some(x => this.stats(x).p >= 4);
    for (const m of out) {
      const mc = m.card || m.c || this.find(m.uid);
      if (mc && !this.blanked(mc) && M(C[mc.id]).fanatic57) {
        m.colors = 'V';
        m.n = hasBig ? 4 : 1;
      }
    }
    for (const c of this.P(pl).field) {
      if (c.tapped || this.blanked(c)) continue;
      if (out.some(x => x.uid === c.uid)) continue;
      const m = M(C[c.id]);
      if (m.soulStone57) out.push({ uid: c.uid, colors: 'N', card: c });
      else if (m.mutavault57 && (!this.isCreature(c) || !c.sick || this.kw(c, 'haste'))) out.push({ uid: c.uid, colors: 'C', card: c });
      else if (m.fanatic57 && (!c.sick || this.kw(c, 'haste'))) out.push({ uid: c.uid, colors: 'V', card: c, n: hasBig ? 4 : 1 });
    }
    return out;
  };
  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'floatFanatic57') {
      const n = this.creatures(ctx.pl).some(x => this.stats(x).p >= 4) ? 4 : 1;
      this.poolMana(ctx.pl, 'V', n);
      return;
    }
    return B.abilityEffect.call(this, a, ctx);
  };

  /* ───────── Habilidades activadas: Tarmogoyf Nest, The Soul Stone, Mutavault ───────── */
  P.abilities = function (c) {
    const out = B.abilities ? B.abilities.call(this, c) : [];
    if (!c || this.blanked(c)) return out;
    const m = M(C[c.id]);
    if (m.tarmogoyfNest57) out.push({ label: '{1}{G}, girar tierra encantada: Crear ficha Tarmogoyf', l57Kind: 'nestGoyf', cost: parseCost('1V') });
    if (m.soulStone57 && !c.harnessed) out.push({ label: '{6}{B}, {T}, exiliar criatura: Canalizar La Gema del Alma', l57Kind: 'harnessSoul', cost: parseCost('6N'), tap: true });
    if (m.mutavault57) out.push({ label: '{1}: Convertir Mutavault en criatura 2/2 con todos los tipos', l57Kind: 'mutavaultAnim', cost: parseCost('1') });
    return out;
  };
  P.abilityOK = function (c, a, k) {
    if (!a || !a.l57Kind) return B.abilityOK.call(this, c, a, k);
    if (!this.canInstant(c.pl)) return false;
    if (a.tap && c.tapped) return false;
    if (a.l57Kind === 'nestGoyf') {
      const host = c.attachedTo != null ? this.find(c.attachedTo) : null;
      if (!host || host.pl !== c.pl || host.tapped || !this.P(c.pl).field.some(f => f.uid === host.uid)) return false;
      if (this.isCreature(host) && host.sick && !this.kw(host, 'haste')) return false;
      host.tapped = true;
      const ok = this.payment(c.pl, a.cost) !== null;
      host.tapped = false;
      return ok;
    }
    if (a.l57Kind === 'harnessSoul') {
      if (!this.creatures(c.pl).length) return false;
      c.tapped = true;
      const ok = this.payment(c.pl, a.cost) !== null;
      c.tapped = false;
      return ok;
    }
    if (a.l57Kind === 'mutavaultAnim') {
      return this.payment(c.pl, a.cost) !== null;
    }
    return true;
  };
  P.useAbility = function (pl, source, k, ...rest) {
    const c = this.current(source);
    const a = c && this.abilities(c)[k];
    if (!a || !a.l57Kind) return B.useAbility.call(this, pl, source, k, ...rest);
    if (c.pl !== pl || !this.abilityOK(c, a, k)) return false;
    if (a.l57Kind === 'nestGoyf') {
      const host = this.find(c.attachedTo);
      if (!host || host.tapped) return false;
      host.tapped = true;
      if (!this.pay(pl, a.cost)) { host.tapped = false; return false; }
      this.emit({ t: 'tap', uid: host.uid });
      this.createTokens(pl, 'c21t_tarmogoyf', 1, {});
      this.log('Tarmogoyf Nest crea una ficha Tarmogoyf.');
      this.flush();
      return true;
    }
    if (a.l57Kind === 'mutavaultAnim') {
      if (!this.pay(pl, a.cost)) return false;
      c.mutavaultTurn57 = this.s.turn;
      this.log('Mutavault se convierte en criatura 2/2 con todos los tipos hasta fin de turno.');
      this.flush();
      return true;
    }
    if (a.l57Kind === 'harnessSoul') {
      const creas = this.creatures(pl);
      const choices = creas.map(x => option(x, -(this.stats(x).p || 0))).concat(decline('Cancelar'));
      this.ask(pl, 'The Soul Stone · Canalizar', 'Elige una criatura que controlas para exiliar (coste: {6}{B}, {T}, exiliar).',
        { kind: 'l57HarnessSoul', pl, stone: ref(c) }, choices);
      return true;
    }
    return false;
  };

  /* ───────── ETB: Pyrogoyf, Warstorm Surge, Springheart Nantuko Landfall, Tarmogoyf Nest ───────── */
  P.enter = function (pl, card, opts) {
    const res = B.enter.call(this, pl, card, opts);
    const perm = this.find(card.uid);
    if (!perm) return res;
    const d = C[perm.id];
    if (!d) return res;

    // Bestow target attachment
    if (opts && opts.bestowHost57 != null) {
      const host = this.find(opts.bestowHost57);
      if (host && this.isCreature(host)) perm.bestowedTo = host.uid;
    }

    // Tarmogoyf Nest attachment
    if (M(d).tarmogoyfNest57) {
      const targetUid = opts && opts.targets && opts.targets[0];
      const host = targetUid != null ? this.find(targetUid) : null;
      if (host && this.permanentType(host, 'land')) {
        perm.attachedTo = host.uid;
      } else {
        const myLands = this.lands(pl).concat(this.lands(1 - pl));
        if (!myLands.length) {
          this.die([perm]);
        } else if (myLands.length === 1) {
          perm.attachedTo = myLands[0].uid;
        } else {
          const choices = myLands.map(l => option(l, l.pl === pl ? 10 : 1, C[l.id].name + (l.tapped ? ' (girada)' : '')));
          this.ask(pl, 'Tarmogoyf Nest · Encantar tierra', 'Elige una tierra para encantar.', { kind: 'l57NestEnchant', uid: perm.uid, pl }, choices);
        }
      }
    }

    // Pyrogoyf: cualquier Lhurgoyf que entre bajo tu control
    if (this.isCreature(perm) && this.hasType(perm, 'Lhurgoyf')) {
      const power = this.stats(perm).p;
      for (const pyro of sources(this, pl, 'pyrogoyf57')) {
        queue(this, pyro, 'pyro57', { entering: ref(perm), power });
      }
    }

    // Warstorm Surge: cualquier criatura que entre bajo tu control
    if (this.isCreature(perm)) {
      const power = this.stats(perm).p;
      for (const ws of sources(this, pl, 'warstorm57')) {
        queue(this, ws, 'warstorm57', { entering: ref(perm), power });
      }
    }

    // Springheart Nantuko: Aterrizaje
    if (this.permanentType(perm, 'land')) {
      for (const nk of sources(this, pl, 'springheart57')) {
        queue(this, nk, 'springheartLandfall57', { nk: ref(nk) });
      }
    }
    return res;
  };

  /* ───────── SBA: Springheart Nantuko deja de ser Aura si sale su criatura; Tarmogoyf Nest cae si sale la tierra ───────── */
  P.sba = function () {
    B.sba.call(this);
    let changed = false;
    for (const pl of [0, 1]) {
      for (const c of this.P(pl).field.slice()) {
        if (c.bestowedTo != null) {
          const host = this.find(c.bestowedTo);
          if (!host || !this.isCreature(host)) {
            delete c.bestowedTo;
            this.log(C[c.id].name + ' vuelve a ser una criatura encantamiento.');
            changed = true;
          }
        }
        if (M(C[c.id]).tarmogoyfNest57) {
          const pending = this.s.pending?.action?.kind === 'l57NestEnchant' && this.s.pending.action.uid === c.uid;
          if (pending) continue;
          const host = c.attachedTo != null ? this.find(c.attachedTo) : null;
          if (!host || !this.permanentType(host, 'land')) {
            this.die([c]);
            changed = true;
          }
        }
      }
    }
    if (changed) B.sba.call(this);
  };

  /* ───────── Cementerio: Madness (Necrogoyf), Vigor shuffle, Disa contrarrestado, Coram mill, Paradigm exilio ───────── */
  P.discard = function (pl, uid, inner, ...rest) {
    const p = this.P(pl);
    const idx = p.hand.findIndex(x => x.uid === uid);
    const card = idx >= 0 ? p.hand[idx] : null;
    if (card && M(C[card.id]).madness57) {
      if (!inner && (this.s.phase !== 'discard' || this.s.active !== pl)) return false;
      const [ex] = p.hand.splice(idx, 1);
      p.exile.push(ex);
      this.emit({ t: 'exile', pl, uid: ex.uid, id: ex.id });
      const costStr = M(C[ex.id]).madness57;
      if (this.payment(pl, parseCost(costStr)) !== null) {
        this.q.push({ pl, src: { uid: ex.uid, id: ex.id, pl }, name: C[ex.id].name + ' · Demencia', ops: [op('madnessAsk57', { uid: ex.uid, cost: costStr })] });
      } else {
        const ei = p.exile.findIndex(x => x.uid === ex.uid);
        if (ei >= 0) {
          const [toG] = p.exile.splice(ei, 1);
          p.grave.push(toG);
          this.emit({ t: 'graveMove', pl, uids: [toG.uid], ids: [toG.id] });
        }
      }
      return true;
    }
    const res = B.discard.call(this, pl, uid, inner, ...rest);
    if (res && card) checkVigorGrave(this, pl, card);
    return res;
  };

  P.mill = function (pl, n) {
    if (B.mill) {
      const before = this.P(pl).grave.length;
      const res = B.mill.call(this, pl, n);
      for (const card of this.P(pl).grave.slice(before)) {
        card.milledFromLibTurn = this.s.turn;
        checkVigorGrave(this, pl, card);
      }
      return res;
    }
    return mill57(this, pl, n);
  };

  P.die = function (list) {
    const arr = Array.isArray(list) ? list : (list ? [list] : []);
    const vigors = arr.filter(c => c && !c.token && M(C[c.id]).vigor57 && this.current(c));
    const res = B.die.call(this, list);
    for (const v of vigors) checkVigorGrave(this, v.owner ?? v.pl, v);
    for (const side of [0, 1]) for (const perm of this.P(side).field) {
      if (perm.bestowedTo != null && !this.find(perm.bestowedTo)) delete perm.bestowedTo;
    }
    return res;
  };

  P.emit = function (ev) {
    const res = B.emit.call(this, ev);
    if (ev && (ev.t === 'mill' || ev.t === 'graveMove') && ev.pl != null) {
      const gr = this.P(ev.pl).grave;
      const uids = Array.isArray(ev.uids) ? ev.uids : (ev.uid != null ? [ev.uid] : []);
      for (const uid of uids) {
        const c = gr.find(x => x.uid === uid);
        if (!c) continue;
        if (ev.t === 'mill' || ev.fromLib) c.milledFromLibTurn = this.s.turn;
        checkVigorGrave(this, ev.pl, c);
      }
    }
    return res;
  };

  P.sendSpellAway = function (cast, countered) {
    const card = cast && cast.card;
    const pl = cast && cast.pl;
    // Paradigm (Germination Practicum): exiliar al resolver si no es copia
    if (card && !countered && !cast.isCopy57 && M(C[card.id]).paradigm57) {
      const owner = card.owner ?? pl;
      this.P(owner).exile.push(card);
      this.emit({ t: 'exile', pl: owner, uid: card.uid, id: card.id });
      this.s.paradigm57 = this.s.paradigm57 || {};
      this.s.paradigm57[pl] = true;
      return;
    }
    if (cast && cast.isCopy57) return;
    const res = B.sendSpellAway.call(this, cast, countered);
    if (card && countered) {
      const owner = card.owner ?? pl;
      const gr = this.P(owner).grave;
      const idx = gr.findIndex(x => x.uid === card.uid);
      if (idx >= 0) {
        const d = C[card.id];
        const isPerm = d && d.type !== 'instant' && d.type !== 'sorcery';
        if (isPerm && isLhurgoyfCard57(this, owner, d) && sources(this, owner, 'disa57').length) {
          const [moved] = gr.splice(idx, 1);
          this.log('Disa pone ' + d.name + ' del cementerio directo al campo de batalla.');
          this.enter(owner, moved, { fromGrave: true });
        } else {
          checkVigorGrave(this, owner, card);
        }
      }
    }
    return res;
  };

  /* ───────── Combate: Moonmist prevención, Disa por instancia, Barrowgoyf opcional, Coram ataque ───────── */
  P.hurt = function (c, n, dt, fromPl, src) {
    if (this._b2Combat && this.s.moonmist57Turn === this.s.turn && src && this.isCreature(src) && !isWolfOrWerewolf(this, src)) {
      return 0;
    }
    return B.hurt.call(this, c, n, dt, fromPl, src);
  };
  P.damageToPlayer = function (pl, n, fromPl, src, combat) {
    if ((combat || this._b2Combat) && this.s.moonmist57Turn === this.s.turn && src && this.isCreature(src) && !isWolfOrWerewolf(this, src)) {
      return 0;
    }
    return B.damageToPlayer.call(this, pl, n, fromPl, src, combat);
  };
  P.avCombatHit = function (atk, damagedPl, dmg) {
    const res = B.avCombatHit.call(this, atk, damagedPl, dmg);
    const pl = atk && atk.pl;
    if (pl != null && dmg > 0) {
      // Disa extra copies (base handles first; ensure additional Disas also trigger once per combat step)
      const disas = sources(this, pl, 'disa57');
      if (disas.length > 1) {
        const key = this.s.turn + ':' + (this.s.avCombatN || 0);
        this.s.disaExtra57 = this.s.disaExtra57 || {};
        for (const dPerm of disas.slice(1)) {
          const dk = dPerm.uid + ':' + key;
          if (!this.s.disaExtra57[dk]) {
            this.s.disaExtra57[dk] = true;
            this.createTokens(pl, 'c21t_tarmogoyf', 1, {});
          }
        }
      }
      // Barrowgoyf: moler opcional
      if (atk && !this.blanked(atk) && M(C[atk.id]).barrowgoyf57) {
        queue(this, atk, 'barrowgoyf57', { dmg });
      }
    }
    return res;
  };
  if (B.declareAttackers) {
    P.declareAttackers = function (pl, uids) {
      const res = B.declareAttackers.call(this, pl, uids);
      if (!res) return res;
      const atks = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
      for (const a of atks) {
        if (!this.blanked(a) && M(C[a.id]).coram57) {
          this.mill(0, 1);
          this.mill(1, 1);
        }
      }
      return res;
    };
  }

  /* ───────── Lanzamiento: Bloodbraid Cascada, Monstrous Vortex Descubrir X ───────── */
  P.afterCast = function (pl, cast, ...rest) {
    const res = B.afterCast.call(this, pl, cast, ...rest);
    const card = cast && cast.card;
    const d = card ? C[card.id] : cast;
    if (!d) return res;
    if (M(d).cascade57) {
      queue(this, { uid: card.uid, id: card.id, pl }, 'cascade57', { maxMv: M(d).cascade57 }, pl);
    }
    if (isCreatureDef(d)) {
      const pwr = cardBasePower(this, d);
      if (pwr >= 5) {
        const mv = parseCost(d.cost).mv;
        for (const v of sources(this, pl, 'monstrousVortex57')) {
          queue(this, v, 'discover57', { maxMv: mv });
        }
      }
    }
    return res;
  };

  /* ───────── Cementerio: Coram (1 tierra + 1 hechizo, ambos cementerios) y Bloodbraid Escapar ───────── */
  function coramCanUse(g, pl, card) {
    if (g.s.active !== pl || !card || card.milledFromLibTurn !== g.s.turn) return false;
    if (!sources(g, pl, 'coram57').length) return false;
    const isLand = C[card.id]?.type === 'land';
    return isLand ? g.s.coramLandTurn57 !== g.s.turn : g.s.coramSpellTurn57 !== g.s.turn;
  }
  P.gravePermission = function (pl, card) {
    if (B.gravePermission && B.gravePermission.call(this, pl, card)) return true;
    const d = card && C[card.id];
    if (!d) return false;
    if (M(d).escape57 && this.P(pl).grave.length >= M(d).escape57.exile + 1) return true;
    if (coramCanUse(this, pl, card)) return true;
    return false;
  };
  P.canCastGrave = function (pl, uid) {
    if (B.canCastGrave && B.canCastGrave.call(this, pl, uid)) return true;
    // Permitir cartas del cementerio rival con Coram
    const oppCard = this.P(1 - pl).grave.find(x => x.uid === uid);
    if (!oppCard || !coramCanUse(this, pl, oppCard)) return false;
    const d = C[oppCard.id];
    if (d.type === 'land') return this.canAct(pl) && !this.P(pl).landPlayed;
    return this.canAct(pl) && this.payment(pl, this.spellCost(pl, d)) !== null;
  };
  P.castGrave = function (pl, uid, targets) {
    const p = this.P(pl);
    let fromPl = pl;
    let card = p.grave.find(x => x.uid === uid);
    if (!card) {
      card = this.P(1 - pl).grave.find(x => x.uid === uid);
      if (card) fromPl = 1 - pl;
    }
    if (!card) return B.castGrave.call(this, pl, uid, targets);
    const d = C[card.id];

    // Escape de Bloodbraid Challenger: elegir 3 otras cartas para exiliar antes de pagar
    if (fromPl === pl && M(d).escape57) {
      const esc = M(d).escape57;
      const others = p.grave.filter(x => x.uid !== uid);
      if (others.length >= esc.exile && this.canAct(pl) && this.payment(pl, parseCost(esc.cost)) !== null) {
        pickEscape57(this, pl, { kind: 'l57Escape', pl, uid, cost: esc.cost, need: esc.exile, picks: [] });
        return true;
      }
      return false;
    }

    // Coram: jugar tierra o lanzar hechizo desde propio o rival si vino de biblioteca este turno
    if (coramCanUse(this, pl, card)) {
      const gr = this.P(fromPl).grave;
      if (d.type === 'land') {
        if (!this.canAct(pl) || p.landPlayed) return false;
        const idx = gr.findIndex(x => x.uid === uid);
        if (idx < 0) return false;
        const [land] = gr.splice(idx, 1);
        p.landPlayed = true;
        this.s.coramLandTurn57 = this.s.turn;
        this.emit({ t: 'cast', pl, uid: land.uid, id: land.id, land: true });
        this.enter(pl, land, { fromGrave: true });
        this.graveEvents();
        this.flush();
        return true;
      }
      if (!this.canAct(pl)) return false;
      const cost = this.spellCost(pl, d);
      if (!this.pay(pl, cost)) return false;
      const idx = gr.findIndex(x => x.uid === uid);
      if (idx < 0) return false;
      const [sp] = gr.splice(idx, 1);
      this.s.coramSpellTurn57 = this.s.turn;
      this.graveEvents();
      this.launch(pl, { pl, card: sp, zone: null, targets: targets || [], paid57: true });
      this.flush();
      return true;
    }

    return B.castGrave.call(this, pl, uid, targets);
  };
  function pickEscape57(g, pl, action) {
    const others = g.P(pl).grave.filter(x => x.uid !== action.uid && !action.picks.includes(x.uid));
    const choices = others.map(x => option(x, 5)).concat(decline('Cancelar'));
    g.ask(pl, 'Escapar · ' + C[g.P(pl).grave.find(x => x.uid === action.uid).id].name,
      'Elige 3 otras cartas de tu cementerio para exiliar (' + action.picks.length + '/' + action.need + ').', action, choices);
  }

  /* ───────── Mantenimiento / Inicio de turno y Fin de turno ───────── */
  P.finishStartTurn = function (pl) {
    const res = B.finishStartTurn.call(this, pl);
    // The Soul Stone canalizada
    for (const perm of sources(this, pl, 'soulStone57')) {
      if (perm.harnessed) queue(this, perm, 'soulStoneUpkeep57', {}, pl);
    }
    // Necrogoyf (en cualquier lado)
    for (const side of [0, 1]) {
      for (const n of sources(this, side, 'necrogoyf57')) {
        queue(this, n, 'necroUpkeep57', { targetPl: pl }, side);
      }
    }
    // Descendants' Path
    for (const dp of sources(this, pl, 'descendantsPath57')) {
      queue(this, dp, 'descendantsPath57', {}, pl);
    }
    // Paradigm (Germination Practicum)
    if (this.s.paradigm57 && this.s.paradigm57[pl]) {
      this.q.push({
        pl, src: { uid: 0, id: 'c22_germination_practicum', pl },
        name: 'Germination Practicum · Paradigma', ops: [op('paradigm57Ask', {})]
      });
    }
    return res;
  };
  P.finishEndStep = function (pl) {
    for (const c of this.P(pl).exile) {
      if (c.escape57Turn != null && c.escape57Turn < this.s.turn) {
        c.playUntil = this.s.turn;
        c.playableUntilTurn = this.s.turn;
        delete c.escape57Turn;
      }
    }
    return B.finishEndStep.call(this, pl);
  };

  /* ───────── AV_OPS del lote 057 ───────── */
  Object.assign(AV, {
    necroUpkeep57(o) {
      const pl = o.targetPl;
      const h = this.P(pl).hand;
      if (!h.length) return;
      const choices = h.map(x => option(x, -parseCost(C[x.id].cost).mv));
      this.ask(pl, 'Necrogoyf', 'Descarta una carta al comienzo de tu mantenimiento.', { kind: 'l57Discard', pl }, choices);
    },
    madnessAsk57(o, ctx) {
      const pl = ctx.pl, p = this.P(pl);
      const card = p.exile.find(x => x.uid === o.uid);
      if (!card) return;
      const canPay = this.payment(pl, parseCost(o.cost)) !== null;
      const choices = [];
      if (canPay) choices.push({ label: 'Lanzar por Demencia (' + o.cost + ')', value: 'cast', score: 14 });
      choices.push({ label: 'Enviar al cementerio', value: 'grave', score: 2 });
      this.ask(pl, C[card.id].name + ' · Demencia', 'Puedes lanzar la carta exiliada por su coste de demencia o enviarla al cementerio.',
        { kind: 'l57Madness', pl, uid: card.uid, cost: o.cost }, choices);
    },
    soulStoneUpkeep57(o, ctx) {
      const pl = ctx.pl;
      const creas = this.P(pl).grave.filter(x => isCreatureDef(C[x.id]));
      if (!creas.length) return;
      const choices = creas.map(x => option(x, 12 + (C[x.id].p || 0)));
      this.ask(pl, 'The Soul Stone · ∞', 'Elige una carta de criatura de tu cementerio para devolver al campo.', { kind: 'l57SoulReanimate', pl }, choices);
    },
    springheartLandfall57(o, ctx) {
      const pl = ctx.pl;
      const nk = this.current(o.nk);
      const host = nk && nk.bestowedTo != null ? this.find(nk.bestowedTo) : null;
      if (host && host.pl === pl && this.isCreature(host) && this.payment(pl, parseCost('1V')) !== null) {
        this.ask(pl, 'Springheart Nantuko · Aterrizaje', 'Puedes pagar {1}{G} para crear una copia ficha de ' + C[host.id].name + '.',
          { kind: 'l57NantukoLandfall', pl, host: ref(host) }, [
            { label: 'Pagar {1}{G}: Copia de ' + C[host.id].name, value: 'copy', score: 15 },
            { label: 'Crear Insecto verde 1/1', value: 'insect', score: 6 }
          ]);
        return;
      }
      this.createTokens(pl, 'c21t_insect', 1, {});
    },
    barrowgoyf57(o, ctx) {
      const pl = ctx.pl;
      this.ask(pl, 'Barrowgoyf', 'Puedes moler ' + o.dmg + ' carta(s) y devolver una criatura de entre ellas a tu mano.',
        { kind: 'l57BarrowMill', pl, dmg: o.dmg }, [
          { label: 'Moler ' + o.dmg + ' carta(s)', value: true, score: 10 },
          decline('No moler')
        ]);
    },
    pyro57(o, ctx) {
      const pl = ctx.pl;
      const entering = this.current(o.entering);
      const dmg = Math.max(0, entering ? this.stats(entering).p : (o.power || 0));
      if (dmg <= 0) return;
      this.ask(pl, 'Pyrogoyf (' + dmg + ' daño)', 'Elige cualquier objetivo para el daño.',
        { kind: 'l57DirectDmg', pl, dmg, src: o.entering }, anyTargetChoices(this, pl, dmg));
    },
    warstorm57(o, ctx) {
      const pl = ctx.pl;
      const entering = this.current(o.entering);
      const dmg = Math.max(0, entering ? this.stats(entering).p : (o.power || 0));
      if (dmg <= 0) return;
      this.ask(pl, 'Warstorm Surge (' + dmg + ' daño)', 'Elige cualquier objetivo para el daño.',
        { kind: 'l57DirectDmg', pl, dmg, src: o.entering }, anyTargetChoices(this, pl, dmg));
    },
    cascade57(o, ctx) {
      const pl = ctx.pl, p = this.P(pl), exiled = [];
      let hit = null;
      while (p.lib.length) {
        const top = p.lib.shift();
        const td = C[top.id];
        const mv = td ? parseCost(td.cost).mv : 99;
        if (td && td.type !== 'land' && mv < o.maxMv) { hit = top; break; }
        exiled.push(top);
      }
      if (exiled.length) { this.shuffle(exiled); p.lib.push(...exiled); }
      if (!hit) return;
      this.emit({ t: 'reveal', pl, ids: [hit.id], reason: 'cascade' });
      const choices = [];
      if (canCastFreeNow(this, pl, C[hit.id])) choices.push({ label: 'Lanzar gratis ' + C[hit.id].name, id: hit.id, value: 'cast', score: 15 });
      choices.push({ label: 'Poner al fondo de la biblioteca', value: 'bottom', score: 1 });
      this.ask(pl, 'Cascada · ' + C[hit.id].name, 'Puedes lanzar la carta exiliada sin pagar su coste de maná.',
        { kind: 'l57CascadeOrDiscover', pl, card: hit, mode: 'cascade' }, choices);
    },
    discover57(o, ctx) {
      const pl = ctx.pl, p = this.P(pl), exiled = [];
      let hit = null;
      while (p.lib.length) {
        const top = p.lib.shift();
        const td = C[top.id];
        const mv = td ? parseCost(td.cost).mv : 99;
        if (td && td.type !== 'land' && mv <= o.maxMv) { hit = top; break; }
        exiled.push(top);
      }
      if (exiled.length) { this.shuffle(exiled); p.lib.push(...exiled); }
      if (!hit) return;
      this.emit({ t: 'reveal', pl, ids: [hit.id], reason: 'discover' });
      const choices = [];
      if (canCastFreeNow(this, pl, C[hit.id])) choices.push({ label: 'Lanzar gratis ' + C[hit.id].name, id: hit.id, value: 'cast', score: 15 });
      choices.push({ label: 'Poner en tu mano', id: hit.id, value: 'hand', score: 8 });
      this.ask(pl, 'Descubrir ' + o.maxMv + ' · ' + C[hit.id].name, 'Lanza la carta sin pagar su coste o ponla en tu mano.',
        { kind: 'l57CascadeOrDiscover', pl, card: hit, mode: 'discover' }, choices);
    },
    rishkar57(o, ctx) {
      const pl = ctx.pl;
      const maxP = this.creatures(pl).reduce((m, c) => Math.max(m, this.stats(c).p), 0);
      if (maxP > 0) this.draw(pl, maxP);
      const castable = this.P(pl).hand.filter(c => {
        const d = C[c.id];
        return d && d.type !== 'land' && parseCost(d.cost).mv <= 5 && canCastFreeNow(this, pl, d);
      });
      if (!castable.length) return;
      const choices = castable.map(c => option(c, 10 + parseCost(C[c.id].cost).mv)).concat(decline('No lanzar ningún hechizo'));
      this.ask(pl, "Rishkar's Expertise", 'Puedes lanzar un hechizo de tu mano con valor de maná 5 o menor sin pagar su coste.',
        { kind: 'l57RishkarCast', pl }, choices);
    },
    vigorShuffle57(o) {
      const p = this.P(o.owner);
      const idx = p.grave.findIndex(x => x.uid === o.uid);
      if (idx < 0) return;
      const [v] = p.grave.splice(idx, 1);
      p.lib.push(v);
      this.shuffle(p.lib);
      this.graveEvents();
      this.log('Vigor se baraja en la biblioteca de su propietario.');
    },
    hulkSmash57(o, ctx) {
      const pl = ctx.pl;
      const both = !!(ctx.teamwork || (ctx.src && this.s.h34LastTeamwork === ctx.src.uid));
      const arts = [];
      for (const side of [0, 1]) {
        for (const c of this.P(side).field) {
          if (side !== pl && this.kw(c, 'hexproof')) continue;
          if (this.permanentType(c, 'artifact') && !this.isCreature(c)) arts.push(c);
        }
      }
      const ownCreas = this.creatures(pl);
      const oppCreas = this.creatures(1 - pl).filter(c => !(this.kw(c, 'hexproof')));
      const canArt = arts.length > 0;
      const canBite = ownCreas.length > 0 && oppCreas.length > 0;
      if (both) {
        if (canArt) {
          this.ask(pl, 'HULK SMASH! · Artefacto', 'Elige un artefacto que no sea criatura para destruir.',
            { kind: 'l57HulkArt', pl, thenBite: canBite }, arts.map(c => option(c, c.pl !== pl ? 14 : 1)));
        } else if (canBite) {
          askHulkBiteOwn(this, pl);
        }
        return;
      }
      const choices = [];
      if (canArt) choices.push({ label: 'Destruir artefacto que no sea criatura', value: 'art', score: 10 });
      if (canBite) choices.push({ label: 'Criatura tuya hace daño igual a su fuerza a criatura rival', value: 'bite', score: 12 });
      if (!choices.length) return;
      if (choices.length === 1) {
        if (choices[0].value === 'art') this.ask(pl, 'HULK SMASH! · Artefacto', 'Elige un artefacto que no sea criatura para destruir.', { kind: 'l57HulkArt', pl, thenBite: false }, arts.map(c => option(c, c.pl !== pl ? 14 : 1)));
        else askHulkBiteOwn(this, pl);
        return;
      }
      this.ask(pl, 'HULK SMASH!', 'Elige un modo.', { kind: 'l57HulkMode', pl }, choices);
    },
    moonmist57() {
      this.s.moonmist57Turn = this.s.turn;
      for (const side of [0, 1]) {
        for (const c of this.creatures(side)) {
          const d = C[c.id];
          if (!d || !this.hasType(c, 'Humano')) continue;
          const nextId = d.backId || d.b2Back || d.backOf;
          if (nextId && C[nextId]) {
            c.id = nextId;
            this.emit({ t: 'transform', uid: c.uid, id: nextId });
          }
        }
      }
    },
    descendantsPath57(o, ctx) {
      const pl = ctx.pl, p = this.P(pl);
      if (!p.lib.length) return;
      const top = p.lib.shift();
      this.emit({ t: 'reveal', pl, ids: [top.id], reason: 'descendantsPath' });
      if (sharesCreatureType57(this, C[top.id], pl) && canCastFreeNow(this, pl, C[top.id])) {
        this.ask(pl, "Descendants' Path", 'Puedes lanzar ' + C[top.id].name + ' sin pagar su coste de maná.',
          { kind: 'l57CascadeOrDiscover', pl, card: top, mode: 'cascade' }, [
            { label: 'Lanzar gratis ' + C[top.id].name, id: top.id, value: 'cast', score: 15 },
            { label: 'Poner al fondo de la biblioteca', value: 'bottom', score: 1 }
          ]);
        return;
      }
      p.lib.push(top);
    },
    colossalCollision57(o, ctx) {
      const own = this.find(ctx.targets?.[0]);
      const foe = this.find(ctx.targets?.[1]);
      if (!own || own.pl !== ctx.pl || !this.isCreature(own)) return;
      this.addCounters(own, 1);
      if (!foe || foe.pl === ctx.pl || !this.isCreature(foe) || (this.kw(foe, 'hexproof'))) return;
      const dmg = Math.max(0, this.stats(own).p);
      if (dmg <= 0) return;
      const dealt = this.hurt(foe, dmg, this.kw(own, 'deathtouch'), ctx.pl, own) || 0;
      if (this.kw(own, 'lifelink') && dealt > 0) this.gain(ctx.pl, dealt);
      this.sba();
    },
    escapeWilds57(o, ctx) {
      const pl = ctx.pl, p = this.P(pl);
      const ex = p.lib.splice(0, 5);
      for (const c of ex) {
        c.playPl = pl;
        c.escape57Turn = this.s.turn;
        c.playUntil = Number.MAX_SAFE_INTEGER;
        c.playableUntilTurn = c.playUntil;
        p.exile.push(c);
        this.emit({ t: 'exile', pl, uid: c.uid, id: c.id });
      }
      if (p.extraLandTurn !== this.s.turn) { p.extraLandTurn = this.s.turn; p.extraLandBonus = 0; }
      p.extraLandBonus += 1;
    },
    germination57(o, ctx) {
      for (const c of this.creatures(ctx.pl)) this.addCounters(c, 2);
    },
    paradigm57Ask(o, ctx) {
      const pl = ctx.pl;
      this.ask(pl, 'Germination Practicum · Paradigma', 'Puedes lanzar una copia de Germination Practicum sin pagar su coste.',
        { kind: 'l57Paradigm', pl }, [
          { label: 'Lanzar copia (+2/+2 en contadores a tus criaturas)', value: true, score: 15 },
          decline('No lanzar copia')
        ]);
    }
  });

  function askHulkBiteOwn(g, pl) {
    const ownCreas = g.creatures(pl);
    const oppCreas = g.creatures(1 - pl).filter(c => !(g.kw(c, 'hexproof')));
    if (!ownCreas.length || !oppCreas.length) return;
    g.ask(pl, 'HULK SMASH! · Tu criatura', 'Elige la criatura que controlas que hará daño.',
      { kind: 'l57HulkBiteOwn', pl }, ownCreas.map(c => option(c, 10 + g.stats(c).p)));
  }

  /* ───────── Resolución de elecciones JSON-serializables (l57*) ───────── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, a = q?.action;
    if (!a?.kind?.startsWith('l57')) return B.chooseExtra.call(this, index, inner);
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    this.s.pending = null;
    const pl = q.pl, val = choice.value;

    switch (a.kind) {
      case 'l57Discard':
        if (val != null) this.discard(a.pl, val, true);
        break;
      case 'l57Madness': {
        const p = this.P(a.pl), idx = p.exile.findIndex(x => x.uid === a.uid);
        if (idx < 0) break;
        const [card] = p.exile.splice(idx, 1);
        if (val === 'cast' && this.pay(a.pl, parseCost(a.cost))) {
          this.launch(a.pl, { pl: a.pl, card, zone: null, targets: [], paid57: true });
          this.flush();
        } else {
          p.grave.push(card);
          this.emit({ t: 'graveMove', pl: a.pl, uids: [card.uid], ids: [card.id] });
        }
        break;
      }
      case 'l57BestowMode': {
        if (val == null) break;
        const p = this.P(a.pl);
        const card = p.hand.find(x => x.uid === a.uid);
        if (!card) break;
        if (val === 'creature') {
          this._l57BypassBestow = true;
          try { B.play.call(this, a.pl, a.uid, []); } finally { this._l57BypassBestow = false; }
        } else {
          const host = this.find(val);
          if (!host || !this.isCreature(host)) break;
          if (!this.pay(a.pl, parseCost('1V'))) break;
          const idx = p.hand.findIndex(x => x.uid === a.uid);
          if (idx < 0) break;
          const [sp] = p.hand.splice(idx, 1);
          this.emit({ t: 'cast', pl: a.pl, uid: sp.uid, id: sp.id });
          this.enter(a.pl, sp, { bestowHost57: host.uid });
        }
        break;
      }
      case 'l57NantukoLandfall': {
        const host = this.current(a.host);
        if (val === 'copy' && host && host.pl === a.pl && this.pay(a.pl, parseCost('1V'))) {
          if (this.cpMake) this.cpMake(a.pl, host.id, 1, host.cpCopiable24, true);
          else this.createTokens(a.pl, host.id, 1, {});
        } else {
          this.createTokens(a.pl, 'c21t_insect', 1, {});
        }
        break;
      }
      case 'l57BarrowMill': {
        if (!val) break;
        const before = this.P(a.pl).grave.length;
        this.mill(a.pl, a.dmg);
        const milled = this.P(a.pl).grave.slice(before);
        const creas = milled.filter(x => isCreatureDef(C[x.id]));
        if (creas.length) {
          const opts = creas.map(x => option(x, 10 + (C[x.id].p || 0))).concat(decline('No devolver ninguna'));
          this.ask(a.pl, 'Barrowgoyf', 'Puedes devolver una de las criaturas molidas a tu mano.', { kind: 'l57BarrowPick', pl: a.pl }, opts);
        }
        break;
      }
      case 'l57BarrowPick': {
        if (val != null) {
          const p = this.P(a.pl), idx = p.grave.findIndex(x => x.uid === val);
          if (idx >= 0) {
            const [c] = p.grave.splice(idx, 1);
            p.hand.push(c);
            this.emit({ t: 'draw', pl: a.pl, uid: c.uid, id: c.id, from: 'grave' });
            this.graveEvents();
          }
        }
        break;
      }
      case 'l57DirectDmg': {
        const apply = () => dealDamageFromSource(this, a.pl, a.src, a.dmg, val);
        if (typeof val === 'number' && this.offerWard) {
          const paidOps = [{ pl: a.pl, src: a.src, name: 'Daño directo', ops: [op('applyDirect57', { src: a.src, dmg: a.dmg, targetVal: val })] }];
          if (!this.offerWard(a.pl, val, { kind: 'queuedOps', paid: paidOps, declined: [] })) apply();
        } else {
          apply();
        }
        break;
      }
      case 'l57NestEnchant': {
        const nest = this.find(a.uid), land = val != null ? this.find(val) : null;
        if (nest) {
          if (land && this.permanentType(land, 'land')) nest.attachedTo = land.uid;
          else this.die([nest]);
        }
        break;
      }
      case 'l57HarnessSoul': {
        if (val == null) break;
        const stone = this.current(a.stone);
        const victim = this.find(val);
        if (!stone || stone.tapped || stone.harnessed || !victim || victim.pl !== a.pl || !this.isCreature(victim)) break;
        stone.tapped = true;
        if (!this.pay(a.pl, parseCost('6N'))) { stone.tapped = false; break; }
        this.emit({ t: 'tap', uid: stone.uid });
        const p = this.P(a.pl), idx = p.field.findIndex(x => x.uid === victim.uid);
        if (idx >= 0) {
          const [ex] = p.field.splice(idx, 1);
          p.exile.push(ex);
          this.emit({ t: 'exile', pl: a.pl, uid: ex.uid, id: ex.id });
        }
        stone.harnessed = true;
        this.log('The Soul Stone ha sido canalizada.');
        break;
      }
      case 'l57SoulReanimate': {
        if (val != null) {
          const p = this.P(a.pl), idx = p.grave.findIndex(x => x.uid === val);
          if (idx >= 0) {
            const [c] = p.grave.splice(idx, 1);
            this.enter(a.pl, c, { fromGrave: true });
            this.graveEvents();
          }
        }
        break;
      }
      case 'l57Escape': {
        if (val == null) break;
        const p = this.P(a.pl);
        if (a.picks.includes(val) || !p.grave.some(x => x.uid === val && x.uid !== a.uid)) break;
        a.picks.push(val);
        if (a.picks.length < a.need) { pickEscape57(this, a.pl, a); break; }
        const cardIdx = p.grave.findIndex(x => x.uid === a.uid);
        if (cardIdx < 0 || !this.pay(a.pl, parseCost(a.cost))) break;
        for (const exUid of a.picks) {
          const ei = p.grave.findIndex(x => x.uid === exUid);
          if (ei >= 0) {
            const [ex] = p.grave.splice(ei, 1);
            p.exile.push(ex);
            this.emit({ t: 'exile', pl: a.pl, uid: ex.uid, id: ex.id });
          }
        }
        const ci = p.grave.findIndex(x => x.uid === a.uid);
        const [sp] = p.grave.splice(ci, 1);
        this.graveEvents();
        this.launch(a.pl, { pl: a.pl, card: sp, zone: null, targets: [], paid57: true });
        this.flush();
        break;
      }
      case 'l57CascadeOrDiscover': {
        if (val === 'cast') {
          beginCastFree(this, a.pl, a.card, 'exile', { kind: a.mode === 'discover' ? 'hand' : 'bottom' });
        } else if (val === 'hand') {
          this.P(a.pl).hand.push(a.card);
          this.emit({ t: 'draw', pl: a.pl, uid: a.card.uid, id: a.card.id, from: 'exile' });
        } else {
          this.P(a.pl).lib.push(a.card);
        }
        break;
      }
      case 'l57FreeTarget': {
        a.targets.push(val);
        const d = C[a.card.id];
        if (a.slot + 1 < this.specs(d).length) {
          askFreeTarget(this, pl, { ...a, slot: a.slot + 1 });
        } else {
          this.launch(pl, { pl, card: a.card, zone: null, targets: a.targets, free: true, free57: true });
          this.flush();
        }
        break;
      }
      case 'l57RishkarCast': {
        if (val == null) break;
        const p = this.P(a.pl), idx = p.hand.findIndex(x => x.uid === val);
        if (idx < 0) break;
        const [card] = p.hand.splice(idx, 1);
        beginCastFree(this, a.pl, card, 'hand', { kind: 'hand' });
        break;
      }
      case 'l57HulkMode': {
        if (val === 'art') {
          const arts = [];
          for (const side of [0, 1]) for (const c of this.P(side).field) {
            if (side !== a.pl && this.kw(c, 'hexproof')) continue;
            if (this.permanentType(c, 'artifact') && !this.isCreature(c)) arts.push(c);
          }
          if (arts.length) this.ask(a.pl, 'HULK SMASH! · Artefacto', 'Elige un artefacto que no sea criatura para destruir.',
            { kind: 'l57HulkArt', pl: a.pl, thenBite: false }, arts.map(c => option(c, c.pl !== a.pl ? 14 : 1)));
        } else if (val === 'bite') {
          askHulkBiteOwn(this, a.pl);
        }
        break;
      }
      case 'l57HulkArt': {
        const art = this.find(val);
        if (art && this.permanentType(art, 'artifact') && !this.isCreature(art)) {
          if (this.destroy) this.destroy(art, false);
          else if (!this.kw(art, 'indestructible')) this.die([art]);
        }
        if (a.thenBite) askHulkBiteOwn(this, a.pl);
        break;
      }
      case 'l57HulkBiteOwn': {
        const own = this.find(val);
        const oppCreas = this.creatures(1 - a.pl).filter(c => !(this.kw(c, 'hexproof')));
        if (!own || !oppCreas.length) break;
        this.ask(a.pl, 'HULK SMASH! · Criatura rival', 'Elige la criatura rival objetivo.',
          { kind: 'l57HulkBiteOpp', pl: a.pl, ownUid: own.uid }, oppCreas.map(c => option(c, 10 + this.stats(c).p)));
        break;
      }
      case 'l57HulkBiteOpp': {
        const own = this.find(a.ownUid), foe = this.find(val);
        if (own && foe) {
          const dmg = Math.max(0, this.stats(own).p);
          if (dmg > 0) {
            const dealt = this.hurt(foe, dmg, this.kw(own, 'deathtouch'), a.pl, own) || 0;
            if (this.kw(own, 'lifelink') && dealt > 0) this.gain(a.pl, dealt);
            this.sba();
          }
        }
        break;
      }
      case 'l57Paradigm': {
        if (!val) break;
        const copy = this.mk('c22_germination_practicum');
        this.launch(a.pl, { pl: a.pl, card: copy, zone: null, targets: [], free: true, free57: true, isCopy57: true });
        this.flush();
        break;
      }
    }
    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };

  AV.applyDirect57 = function (o, ctx) {
    dealDamageFromSource(this, ctx.pl, o.src, o.dmg, o.targetVal);
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
