/* Reglas de motor para el Lote v0.2.58 (25 cartas de C22: Bruce Banner / Hulk) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};

  const HOOKS = [
    'addCounters', 'cpCounter', 'avSagaChapter', 'addKwCounter', 'enter',
    'spellCost', 'abilityCost', 'abilityOK', 'useAbility', 'abilityEffect',
    'manaSources', 'payment', 'pay', 'playable', 'play', 'launch', 'sendSpellAway',
    'discard', 'die', 'counterSpell', 'avDiscardedThisTurn',
    'kw', 'damageToPlayer', 'hurt', 'combatDamage', 'declareAttackers', 'declareBlockers',
    'finishStartTurn', 'continueAfterChoice', 'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  function ref58(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function isGreenDef(d) {
    if (!d) return false;
    return (typeof d.el === 'string' && d.el.includes('V')) ||
      (Array.isArray(d.color) && d.color.includes('V')) ||
      (typeof d.cost === 'string' && d.cost.includes('V'));
  }

  function mech(c) {
    return (c && C[c.id] && C[c.id].mech) || {};
  }

  function isCreatureLikeType(g, c) {
    if (!c) return false;
    return g.isCreature(c) ||
      g.hasType(c, 'Nave espacial') || g.hasType(c, 'Spacecraft') ||
      g.hasType(c, 'Planeta') || g.hasType(c, 'Planet');
  }

  function hasAnyCounter58(c) {
    if (!c) return false;
    if ((c.counters || 0) !== 0) return true;
    if ((c.stun || 0) > 0 || (c.m11 || 0) > 0 || (c.shield || 0) > 0 || !!c.finality) return true;
    if ((c.avGrowth || 0) > 0 || (c.b2gold || 0) > 0 || (c.b2level || 0) > 0) return true;
    if (Array.isArray(c.counterKw) && c.counterKw.length > 0) return true;
    if (Array.isArray(c.kwCounters) && c.kwCounters.length > 0) return true;
    if (c.avCounters && Object.values(c.avCounters).some(v => v > 0)) return true;
    return false;
  }

  function matchPip(a, b) {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      const sa = a.slice().sort().join(',');
      const sb = b.slice().sort().join(',');
      return sa === sb;
    }
    return false;
  }

  function parseCostStr(g, s) {
    if (!s) return { g: 0, c: [] };
    if (MR.parseCost) return MR.parseCost(s);
    if (MR.cost) return MR.cost(s);
    if (typeof g.cost === 'function') return g.cost(s);
    return { g: 0, c: [] };
  }

  function cloneCost(cst) {
    return {
      g: cst && cst.g ? cst.g : 0,
      c: Array.isArray(cst && cst.c) ? cst.c.map(x => Array.isArray(x) ? x.slice() : x) : [],
      x: !!(cst && cst.x)
    };
  }

  function subtractCost(base, red) {
    const out = cloneCost(base);
    out.g = Math.max(0, out.g - (red.g || 0));
    for (const pip of (red.c || [])) {
      const idx = out.c.findIndex(x => matchPip(x, pip));
      if (idx >= 0) out.c.splice(idx, 1);
    }
    return out;
  }

  function colorName(col) {
    switch (col) {
      case 'S': return 'Blanco ({W})';
      case 'M': return 'Azul ({U})';
      case 'N': return 'Negro ({B})';
      case 'F': return 'Rojo ({R})';
      case 'V': return 'Verde ({G})';
      default: return col;
    }
  }

  function canTargetPlayerOrCreature(g, pl, uid) {
    if (uid == null) return false;
    if (typeof uid === 'string' && uid[0] === 'P') return true;
    return g.legal(pl, { tg: 'any' }, 0, []).includes(uid);
  }

  /* ── 1. Reemplazo unificado de contadores (Scales, Doc Samson, Branching, Loading Zone, Earth Crystal) ── */
  P.modifyCounters58 = function (c, kind, n, ctrlPl) {
    if (!c || n <= 0) return n;
    const pl = ctrlPl != null ? ctrlPl : c.pl;
    if (pl == null || c.pl !== pl) return n;
    let out = n;
    const isPlus11 = kind === '+1/+1';
    const isCreat = this.isCreature(c);
    const isSpaceOrPlanetOrCreat = isCreatureLikeType(this, c);
    const field = this.P(pl).field || [];

    // Efectos aditivos (+1) primero
    for (const w of field) {
      if (c.uid && w.uid === c.uid) continue;
      if (this.blanked(w)) continue;
      const m = mech(w);
      if (m.scales58 && isPlus11 && isCreat) out += 1;
      if (m.docSamson58) out += 1;
    }
    // Efectos multiplicativos (x2) después
    for (const w of field) {
      if (c.uid && w.uid === c.uid) continue;
      if (this.blanked(w)) continue;
      const m = mech(w);
      if (m.branching58 && isPlus11 && isCreat) out *= 2;
      if (m.earthCrystal58 && isPlus11 && isCreat) out *= 2;
      if (m.loadingZone58 && isSpaceOrPlanetOrCreat) out *= 2;
    }
    return out;
  };

  P.addCounters = function (c, n) {
    if (!c || n <= 0) return B.addCounters ? B.addCounters.call(this, c, n) : undefined;
    const mod = this.modifyCounters58(c, '+1/+1', n, c.pl);
    return B.addCounters ? B.addCounters.call(this, c, mod) : undefined;
  };

  P.cpCounter = function (c, kind, n) {
    const mod = n > 0 ? this.modifyCounters58(c, kind || 'charge', n, c && c.pl) : n;
    if (B.cpCounter) return B.cpCounter.call(this, c, kind, mod);
    if (c && mod) {
      c.avCounters = c.avCounters || {};
      c.avCounters[kind] = (c.avCounters[kind] || 0) + mod;
    }
  };

  P.addKwCounter = function (c, k) {
    if (!c || !k) return B.addKwCounter ? B.addKwCounter.call(this, c, k) : undefined;
    const mod = this.modifyCounters58(c, 'kw:' + k, 1, c.pl);
    const r = B.addKwCounter ? B.addKwCounter.call(this, c, k) : undefined;
    if (mod > 1) {
      c.avCounters = c.avCounters || {};
      c.avCounters['kw:' + k] = (c.avCounters['kw:' + k] || 0) + (mod - 1);
    }
    return r;
  };

  P.avSagaChapter = function (c) {
    const ch = (C[c.id] && ((C[c.id].mech && C[c.id].mech.saga) || (C[c.id].fx && C[c.id].fx.saga))) || null;
    if (!ch) return B.avSagaChapter ? B.avSagaChapter.call(this, c) : undefined;
    const mod = this.modifyCounters58(c, 'chapter', 1, c.pl);
    if (mod <= 1) return B.avSagaChapter ? B.avSagaChapter.call(this, c) : undefined;
    c.avCounters = c.avCounters || {};
    const prev = c.avCounters.chapter || 0;
    c.avCounters.chapter = prev + mod;
    for (let step = prev + 1; step <= prev + mod; step++) {
      if (!ch[step - 1]) continue;
      const ops = ch[step - 1].concat(step >= ch.length ? [{ k: 'mech', a: 'sagaEnd' }] : []);
      this.q.push({
        pl: c.pl,
        src: c,
        ops,
        name: C[c.id].name + ' · capítulo ' + (['', 'I', 'II', 'III', 'IV'][step] || step)
      });
    }
  };

  P.enter = function (pl, card, opt) {
    opt = opt ? Object.assign({}, opt) : {};
    const m = (card && C[card.id] && C[card.id].mech) || {};
    let baseEnter = (opt.counters || 0) + (m.l58EnterCounters || 0);
    if (baseEnter > 0 && card) {
      const dummy = {
        uid: -1,
        id: card.id,
        pl,
        counters: 0,
        tp: 0,
        tt: 0,
        tkw: [],
        token: !!opt.token
      };
      opt.counters = this.modifyCounters58(dummy, '+1/+1', baseEnter, pl);
    }
    if (card) delete card._l58DiscardedObj;
    return B.enter.call(this, pl, card, opt);
  };

  /* ── 2. Mayhem / CR 400.7 seguimiento de objeto descartado ── */
  P.discard = function (pl, uid, inner) {
    const r = B.discard.call(this, pl, uid, inner);
    const g = this.P(pl).grave;
    const card = g && g.find(x => x.uid === uid);
    if (card) card._l58DiscardedObj = this.s.turn;
    return r;
  };

  P.avDiscardedThisTurn = function (pl, uid) {
    const baseOk = B.avDiscardedThisTurn ? B.avDiscardedThisTurn.call(this, pl, uid) : false;
    if (uid == null || !baseOk) return baseOk;
    const card = (this.P(pl).grave || []).find(x => x.uid === uid);
    if (!card) return false;
    // CR 400.7: si salió del cementerio y regresó sin haber sido descartado nuevamente este turno, ya es un objeto nuevo
    if (card._l58LeftGraveTurn != null && card._l58DiscardedObj !== this.s.turn) return false;
    return true;
  };

  P.die = function (list) {
    for (const c of (list || [])) {
      if (c) {
        delete c._l58DiscardedObj;
        c._l58LeftGraveTurn = this.s.turn;
      }
    }
    return B.die.apply(this, arguments);
  };

  P.counterSpell = function (a) {
    if (a && a.card) {
      delete a.card._l58DiscardedObj;
      a.card._l58LeftGraveTurn = this.s.turn;
    }
    return B.counterSpell.apply(this, arguments);
  };

  /* ── 3. Costes de hechizos (Earth Crystal, Force of Vigor alt, Mayhem) ── */
  P.spellCost = function (pl, d, ctx) {
    const id = typeof d === 'string' ? d : (d && d.id);
    const cardDef = (typeof d === 'string' ? C[d] : d) || {};
    if (ctx && ctx.card && this.s._l58FreeFovUid != null && ctx.card.uid === this.s._l58FreeFovUid) {
      return { g: 0, c: [] };
    }
    if (this.s._l58FreeFovId && id === this.s._l58FreeFovId) {
      return { g: 0, c: [] };
    }
    if (this.s._l58FreeCheckId && this.s._l58FreeCheckId === id) {
      return { g: 0, c: [] };
    }
    const out = B.spellCost.apply(this, arguments);
    if (!out) return out;

    // El Cristal de la Tierra: hechizos verdes cuestan {1} menos
    const isGreen = isGreenDef(cardDef);
    if (isGreen) {
      let disc = 0;
      for (const w of (this.P(pl).field || [])) {
        if (!this.blanked(w) && mech(w).greenDiscount58) {
          disc += mech(w).greenDiscount58;
        }
      }
      if (disc > 0) out.g = Math.max(0, (out.g || 0) - disc);
    }
    return out;
  };

  /* ── 4. Habilidades activadas (Power-up híbridos, Jennifer Walters, Doc Samson, Earth Crystal) ── */
  P.abilityCost = function (c, a) {
    if (a && a.l58BaseCost) {
      let out = parseCostStr(this, a.l58BaseCost);
      if (c.enteredTurn === this.s.turn && a.l58Discount) {
        out = subtractCost(out, parseCostStr(this, a.l58Discount));
      }
      // Aplicar también reducción genérica de otros permanentes (como Hulk, Gamma Goliath)
      let extraDisc = 0;
      for (const x of (this.P(c.pl).field || [])) {
        if (x.uid !== c.uid && !this.blanked(x) && mech(x).c22PowerupDiscount) {
          extraDisc += mech(x).c22PowerupDiscount;
        }
      }
      if (extraDisc > 0) out.g = Math.max(0, (out.g || 0) - extraDisc);
      return out;
    }
    return B.abilityCost.apply(this, arguments);
  };

  P.abilityOK = function (c, a, k) {
    if (a && a.l58Powerup) {
      if (c.colUsed && c.colUsed[k]) return false;
      if (a.l58Sorcery && (this.s.active !== c.pl || !['main1', 'main2'].includes(this.s.phase) || (this.s.stack && this.s.stack.length))) return false;
    }
    if (a && a.kind === 'l58JenniferSacLand') {
      if (this.lands(c.pl).length < 1) return false;
    }
    if (a && a.kind === 'l58DocSamsonMana') {
      if (c.tapped || c.sick || this.blanked(c)) return false;
      if (Math.max(0, this.stats(c).p) <= 0) return false;
    }
    if (a && a.kind === 'l58EarthCrystalDist') {
      if (this.legal(c.pl, { tg: 'own' }, 0, []).length < 1) return false;
    }
    return B.abilityOK.apply(this, arguments);
  };

  /* Doc Samson: integración como fuente de maná de cualquier un color (X = fuerza) */
  function docSamsonAmount(g, c) {
    if (!c || c.tapped || c.sick || g.blanked(c)) return 0;
    if (!mech(c).docSamson58) return 0;
    return Math.max(0, g.stats(c).p);
  }

  P.manaSources = function (pl) {
    const list = B.manaSources.apply(this, arguments);
    for (const c of (this.P(pl).field || [])) {
      const n = docSamsonAmount(this, c);
      if (n <= 0) continue;
      // Reemplazar entrada genérica si existiera
      const idx = list.findIndex(s => s.uid === c.uid);
      const entry = { uid: c.uid, colors: ['S', 'M', 'N', 'F', 'V'], amount: n, anyOneColor: true, l58Doc: true };
      if (idx >= 0) list[idx] = entry;
      else list.push(entry);
    }
    return list;
  };

  P.payment = function (pl, cost) {
    const res = B.payment.apply(this, arguments);
    if (res !== null) return res;
    // Evaluar si usando Doc Samson para un único color alcanza
    const docs = (this.P(pl).field || []).filter(c => docSamsonAmount(this, c) > 0);
    if (!docs.length) return null;
    for (const d of docs) {
      const amt = docSamsonAmount(this, d);
      for (const col of ['S', 'M', 'N', 'F', 'V']) {
        const rem = Object.assign(cloneCost(cost), {});
        for (const k of Object.keys(cost || {})) if (!(k in rem)) rem[k] = cost[k];
        let left = amt;
        // Pagar símbolos simples de col o híbridos que incluyan col
        for (let i = rem.c.length - 1; i >= 0 && left > 0; i--) {
          const p = rem.c[i];
          if (p === col || (Array.isArray(p) && p.includes(col))) {
            rem.c.splice(i, 1);
            left--;
          }
        }
        if (left > 0) rem.g = Math.max(0, rem.g - left);
        d.tapped = true;
        const sub = B.payment.call(this, pl, rem);
        d.tapped = false;
        if (sub !== null) return sub;
      }
    }
    return null;
  };

  P.pay = function (pl, cost) {
    if (B.payment.apply(this, arguments) !== null) return B.pay.apply(this, arguments);
    const docs = (this.P(pl).field || []).filter(c => docSamsonAmount(this, c) > 0);
    if (!docs.length) return B.pay.apply(this, arguments);
    for (const d of docs) {
      const amt = docSamsonAmount(this, d);
      // Elegir el color que más pips cubra
      let bestCol = 'V';
      let bestPips = -1;
      for (const col of ['S', 'M', 'N', 'F', 'V']) {
        const pips = (cost.c || []).filter(p => p === col || (Array.isArray(p) && p.includes(col))).length;
        if (pips > bestPips) { bestPips = pips; bestCol = col; }
      }
      const order = [bestCol].concat(['S', 'M', 'N', 'F', 'V'].filter(x => x !== bestCol));
      for (const col of order) {
        const rem = cloneCost(cost);
        for (const k of Object.keys(cost || {})) if (!(k in rem)) rem[k] = cost[k];
        let left = amt;
        for (let i = rem.c.length - 1; i >= 0 && left > 0; i--) {
          const p = rem.c[i];
          if (p === col || (Array.isArray(p) && p.includes(col))) {
            rem.c.splice(i, 1);
            left--;
          }
        }
        if (left > 0) rem.g = Math.max(0, rem.g - left);
        d.tapped = true;
        const canRest = B.payment.call(this, pl, rem) !== null;
        if (canRest) {
          this.emit({ t: 'tap', uid: d.uid });
          return B.pay.apply(this, arguments);
        }
        d.tapped = false;
      }
    }
    return B.pay.apply(this, arguments);
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.find(source && source.uid != null ? source.uid : source);
    if (!c) return B.useAbility.apply(this, arguments);
    const abs = this.abilities(c);
    const a = abs[k];
    if (!a) return B.useAbility.apply(this, arguments);

    if (a.kind === 'l58JenniferSacLand') {
      if (!this.abilityOK(c, a, k)) return false;
      const costObj = this.abilityCost(c, a);
      if (this.payment(pl, costObj) === null) return false;
      const lands = this.lands(pl);
      if (!lands.length) return false;
      const choices = lands.map(l => ({
        label: 'Sacrificar ' + C[l.id].name + (l.tapped ? ' (girada)' : ''),
        id: l.id,
        value: l.uid,
        score: l.tapped ? 8 : 4
      }));
      choices.push({ label: 'Cancelar', value: null, score: -1 });
      this.ask(pl, C[c.id].name, 'Elige una tierra para sacrificar (tras pagar {2}{R}).', {
        kind: 'l58_jennifer_sac',
        source: ref58(c),
        costStr: a.cost || '2F'
      }, choices);
      return true;
    }

    if (a.kind === 'l58DocSamsonMana') {
      if (!this.abilityOK(c, a, k)) return false;
      const amt = Math.max(0, this.stats(c).p);
      if (amt <= 0) return false;
      this.ask(pl, C[c.id].name, 'Elige un color para agregar ' + amt + ' manás.', {
        kind: 'l58_doc_mana',
        source: ref58(c),
        amt
      }, ['V', 'F', 'S', 'M', 'N'].map((col, idx) => ({
        label: colorName(col) + ' ×' + amt,
        value: col,
        score: 5 - idx
      })).concat([{ label: 'Cancelar', value: null, score: -1 }]));
      return true;
    }

    if (a.kind === 'l58EarthCrystalDist') {
      if (!this.abilityOK(c, a, k)) return false;
      const costObj = this.abilityCost(c, a);
      if (this.payment(pl, costObj) === null) return false;
      if (!this.pay(pl, costObj)) return false;
      if (a.tap) { c.tapped = true; this.emit({ t: 'tap', uid: c.uid }); }
      const ownCreatures = this.legal(pl, { tg: 'own' }, 0, []);
      if (!ownCreatures.length) return true;
      if (ownCreatures.length === 1) {
        const t1 = this.find(ownCreatures[0]);
        if (t1) this.addCounters(t1, 2);
        return true;
      }
      const choices = ownCreatures.map(uid => {
        const x = this.find(uid);
        return { label: 'Poner 2 contadores en ' + C[x.id].name, id: x.id, value: { mode: 'one', uid }, score: 4 };
      });
      choices.unshift({ label: 'Repartir 1 y 1 entre dos criaturas', value: { mode: 'two' }, score: 8 });
      this.ask(pl, C[c.id].name, 'Reparte dos contadores +1/+1 entre una o dos criaturas que controles.', {
        kind: 'l58_earth_dist',
        pl
      }, choices);
      return true;
    }

    if (a.l58Powerup) {
      if (!this.abilityOK(c, a, k)) return false;
      const costObj = this.abilityCost(c, a);
      if (this.payment(pl, costObj) === null) return false;
      if (!this.pay(pl, costObj)) return false;
      if (a.l58Once) { c.colUsed = c.colUsed || {}; c.colUsed[k] = true; }
      const ctx = { pl, src: ref58(c), targets: target == null ? [] : [target] };
      this.abilityEffect(a, ctx);
      return true;
    }

    return B.useAbility.apply(this, arguments);
  };

  P.abilityEffect = function (a, ctx) {
    if (!a || !a.kind || !String(a.kind).startsWith('l58')) {
      return B.abilityEffect.apply(this, arguments);
    }
    const pl = ctx.pl;
    const c = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
    switch (a.kind) {
      case 'l58BrawnPu': {
        if (!c) return;
        const n = this.P(pl).hand.length;
        if (n > 0) this.addCounters(c, n);
        return;
      }
      case 'l58GrotesquePu': {
        if (c) this.addCounters(c, 3);
        const count = this.creatures(pl).filter(hasAnyCounter58).length;
        if (count > 0) this.draw(pl, count);
        return;
      }
      case 'l58TitanPu': {
        if (!c) return;
        const oppList = this.legal(pl, { tg: 'opp' }, 0, []);
        if (!oppList.length) {
          this.addCounters(c, 1);
          return;
        }
        const choices = this.targetChoices(pl, oppList, false);
        choices.push({ label: 'No luchar (0 objetivos)', value: null, score: 1 });
        this.ask(pl, C[c.id].name, 'Elige hasta una criatura rival para luchar (después de recibir +1/+1).', {
          kind: 'l58_titan_pu',
          pl,
          src: ref58(c)
        }, choices);
        return;
      }
      case 'l58JadePu': {
        if (!c) return;
        const list = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []);
        if (!list.length) {
          this.addCounters(c, 1);
          return;
        }
        const choices = this.targetChoices(pl, list, false);
        choices.push({ label: 'No destruir (0 objetivos)', value: null, score: 1 });
        this.ask(pl, C[c.id].name, 'Elige hasta un artefacto o encantamiento objetivo para destruir.', {
          kind: 'l58_jade_pu',
          pl,
          src: ref58(c)
        }, choices);
        return;
      }
      case 'l58WardBatch': {
        for (const op of (a.ops || [])) {
          this.op(op, ctx);
        }
        return;
      }
    }
  };

  /* ── 5. Lanzamiento y chequeo de hechizos (Lifestream exile, Force of Vigor, Thunderclap, Epic Fight) ── */
  P.playable = function (pl, uid) {
    const p = this.P(pl);
    const card = (p.hand || []).find(x => x.uid === uid);
    if (card) {
      const m = (C[card.id] && C[card.id].mech) || {};
      if (m.forceVigor58 && this.s.active !== pl) {
        const hasGreen = p.hand.some(x => x.uid !== uid && isGreenDef(C[x.id]));
        if (hasGreen) {
          this.s._l58FreeCheckId = card.id;
          let ok = false;
          try { ok = B.playable.call(this, pl, uid); }
          finally { delete this.s._l58FreeCheckId; }
          if (ok) return true;
        }
      }
      if (m.thunderclap58) {
        const own = this.legal(pl, { tg: 'own' }, 0, []);
        const all = this.legal(pl, { tg: 'c' }, 0, []);
        const hasPair = own.some(u1 => all.some(u2 => u2 !== u1));
        if (!hasPair) return false;
      }
      if (m.epicFight58) {
        const m1 = this.legal(pl, { tg: 'c' }, 0, []).length > 0;
        const m2 = this.legal(pl, { tg: 'own' }, 0, []).length > 0 && this.legal(pl, { tg: 'opp' }, 0, []).length > 0;
        if (!m1 && !m2) return false;
      }
    }
    return B.playable.apply(this, arguments);
  };

  P.play = function (pl, uid, target) {
    const p = this.P(pl);
    const card = (p.hand || []).find(x => x.uid === uid);
    if (card && mech(card).forceVigor58 && this.s.active !== pl && this.s._l58ForceManaFov !== uid && this.s._l58FreeFovUid !== uid) {
      const greens = p.hand.filter(x => x.uid !== uid && isGreenDef(C[x.id]));
      if (greens.length > 0) {
        const canMana = this.payment(pl, this.spellCost(pl, C[card.id], { zone: 'hand' })) !== null;
        const choices = greens.map(g => ({
          label: 'Exiliar ' + C[g.id].name + ' en vez de pagar maná',
          id: g.id,
          value: { mode: 'exile', gid: g.uid },
          score: 8
        }));
        if (canMana) choices.push({ label: 'Pagar coste de maná ({2}{G}{G})', value: { mode: 'mana' }, score: 3 });
        choices.push({ label: 'Cancelar', value: { mode: 'cancel' }, score: -5 });
        this.ask(pl, C[card.id].name, 'No es tu turno: puedes exiliar una carta verde de tu mano en lugar de pagar su coste de maná.', {
          kind: 'l58_fov_cost',
          pl,
          uid,
          target
        }, choices);
        return true;
      }
    }
    return B.play.apply(this, arguments);
  };

  P.launch = function (pl, cast) {
    if (cast && cast.card) {
      if (cast.card.id === 'c22_lifestream_s_blessing') {
        const cs = this.creatures(pl);
        cast.card._l58CastX = cs.length ? Math.max(0, ...cs.map(c => Math.max(0, this.stats(c).p))) : 0;
      }
      if (cast.zone === 'exile' || cast.fromZone === 'exile' || cast.card.faceDownExile || cast.card.foretoldCost) {
        cast.card._l58CastFromExile = true;
      }
      if (cast.zone === 'grave') {
        delete cast.card._l58DiscardedObj;
        cast.card._l58LeftGraveTurn = this.s.turn;
      }
    }
    return B.launch.apply(this, arguments);
  };

  P.sendSpellAway = function (a, countered) {
    if (a && a.card) {
      delete a.card._l58CastFromExile;
      delete a.card._l58CastX;
    }
    return B.sendSpellAway.apply(this, arguments);
  };

  /* ── 6. Habilidades estáticas y disparadas de combate/daño/mantenimiento ── */
  P.kw = function (c, k) {
    const has = B.kw.call(this, c, k);
    if (has || k !== 'trample' || !c || c.pl == null) return has;
    if (!this.isCreature(c) || !this.hasType(c, 'Héroe')) return false;
    for (const w of (this.P(c.pl).field || [])) {
      if (w.uid !== c.uid && mech(w).wallbreaker58 && !this.blanked(w)) return true;
    }
    return false;
  };

  P.declareAttackers = function (pl, uids) {
    const r = B.declareAttackers.call(this, pl, uids);
    if (!r) return r;
    const wolvs = (this.P(pl).field || []).filter(w => mech(w).wolvAttack58 && !this.blanked(w));
    if (wolvs.length) {
      for (const atkUid of (this.s.attackers || [])) {
        const atk = this.find(atkUid);
        if (!atk || atk.pl !== pl || !this.hasType(atk, 'Mutante')) continue;
        for (const w of wolvs) {
          this.q.push({
            pl,
            src: ref58(w),
            name: C[w.id].name,
            ops: [{ k: 'l58', a: 'wolvPump58', uid: atk.uid }]
          });
        }
      }
      this.flush();
    }
    return r;
  };

  P.declareBlockers = function (pl, map) {
    const r = B.declareBlockers.call(this, pl, map);
    if (!r) return r;
    const atkPl = this.s.active;
    const wbs = (this.P(atkPl).field || []).filter(w => mech(w).wallbreaker58 && !this.blanked(w));
    if (wbs.length && this.s.blocks) {
      let queued = false;
      for (const [atkUidStr, blkUids] of Object.entries(this.s.blocks)) {
        const blkCount = Array.isArray(blkUids) ? blkUids.length : 0;
        if (!blkCount) continue;
        const atk = this.find(+atkUidStr);
        if (!atk || atk.pl !== atkPl || !this.hasType(atk, 'Héroe')) continue;
        for (const wb of wbs) {
          this.q.push({
            pl: atkPl,
            src: ref58(wb),
            name: C[wb.id].name,
            ops: [{ k: 'l58', a: 'wallbreakerBuff58', uid: atk.uid, n: blkCount }]
          });
          queued = true;
        }
      }
      if (queued) this.flush();
    }
    return r;
  };

  P.continueAfterChoice = function () {
    if (!this.s.pending && this.s.resume === 'l58CombatDamage') {
      this.s.resume = null;
      return this.combatDamage();
    }
    return B.continueAfterChoice.call(this);
  };

  P.combatDamage = function () {
    const stepTag = this.s.turn + ':' + (this.s.step || 'tricks');
    const blocks = this.s.blocks || {};
    // Comprobar si algún Wolverine bloqueado necesita decidir si asigna daño como no bloqueado
    for (const atkUid of (this.s.attackers || [])) {
      const atk = this.find(atkUid);
      if (!atk || !mech(atk).wolvUnblockedDmg58 || this.blanked(atk)) continue;
      const blk = blocks[atk.uid] || [];
      if (!blk.length) continue;
      const strikesThisStep = (this.s.step !== 'first') || this.kw(atk, 'first') || this.kw(atk, 'double');
      if (!strikesThisStep) continue;
      if (atk._l58WolvDmgTag === stepTag) continue;
      if (this.P(atk.pl).ai) {
        atk._l58WolvDmgTag = stepTag;
        const wP = Math.max(0, this.stats(atk).p);
        const oppLife = this.P(1 - atk.pl).life;
        const sumT = blk.reduce((s, u) => { const b = this.find(u); return s + (b ? Math.max(0, this.stats(b).t - (b.damage || 0)) : 0); }, 0);
        atk._l58WolvUnblocked = oppLife <= wP || sumT > wP;
      } else {
        this.ask(atk.pl, C[atk.id].name, '¿Asignar el daño de combate de ' + C[atk.id].name + ' como si no hubiera sido bloqueado?', {
          kind: 'l58_wolv_dmg',
          uid: atk.uid,
          tag: stepTag
        }, [
          { label: 'Al jugador defensor (como no bloqueado)', value: true, score: 8 },
          { label: 'A las criaturas bloqueadoras', value: false, score: 2 }
        ]);
        this.s.resume = 'l58CombatDamage';
        return true;
      }
    }

    this._l58InCombatDamage = true;
    this._l58CombatHits = {};
    this._l58WolvHitStep = {};
    let res;
    try {
      res = B.combatDamage.call(this);
    } finally {
      this._l58InCombatDamage = false;
      const hits = this._l58CombatHits;
      this._l58CombatHits = null;
      this._l58WolvHitStep = null;
      if (hits) {
        for (const fromPlStr of Object.keys(hits)) {
          const fromPl = +fromPlStr;
          const uids = hits[fromPlStr];
          if (!uids || !uids.length) continue;
          const dfList = (this.P(fromPl).field || []).filter(c => mech(c).descendantsFury58 && !this.blanked(c));
          for (const df of dfList) {
            this.q.push({
              pl: fromPl,
              src: ref58(df),
              name: C[df.id].name,
              ops: [{ k: 'l58', a: 'descendantsFury58', hitUids: uids.slice() }]
            });
          }
        }
        if (this.q.length && !this.s.pending) this.flush();
      }
    }
    return res;
  };

  P.damageToPlayer = function (pl, n, fromPl, src) {
    const r = B.damageToPlayer.apply(this, arguments);
    if (this._b2Combat && n > 0 && src) {
      const me = this.find(src.uid) || src;
      const atkPl = me.pl != null ? me.pl : fromPl;
      // Profesor Hulk
      if (mech(me).profHulk58 && !this.blanked(me)) {
        this.q.push({
          pl: atkPl,
          src: ref58(me),
          name: C[me.id].name,
          ops: [{ k: 'l58', a: 'profHulkDraw58', n }]
        });
      }
      // Abominación, bruto irradiado
      if (this.isCreature(me) && (this.hasType(me, 'Gamma') || this.hasType(me, 'Villano'))) {
        for (const ab of (this.creatures(atkPl) || [])) {
          if (mech(ab).abomIrradiated58 && !this.blanked(ab)) {
            this.q.push({
              pl: atkPl,
              src: ref58(ab),
              name: C[ab.id].name,
              ops: [{ k: 'l58', a: 'abomIrradiated58', uid: ab.uid, n }]
            });
          }
        }
      }
      // Furia de los descendientes (1 disparo por paso de daño de combate)
      if (me.uid != null && this.isCreature(me)) {
        if (this._l58InCombatDamage && this._l58CombatHits) {
          this._l58CombatHits[atkPl] = this._l58CombatHits[atkPl] || [];
          if (!this._l58CombatHits[atkPl].includes(me.uid)) this._l58CombatHits[atkPl].push(me.uid);
        } else {
          for (const df of (this.P(atkPl).field || [])) {
            if (mech(df).descendantsFury58 && !this.blanked(df)) {
              this.q.push({
                pl: atkPl,
                src: ref58(df),
                name: C[df.id].name,
                ops: [{ k: 'l58', a: 'descendantsFury58', hitUids: [me.uid] }]
              });
            }
          }
        }
      }
    }
    return r;
  };

  P.hurt = function (c, n, dt, fromPl, src) {
    // Redirección de Wolverine cuando está bloqueado y eligió asignar daño como no bloqueado
    if (this._l58InCombatDamage && this._b2Combat && src && c && mech(src).wolvUnblockedDmg58 && !this.blanked(src)) {
      const stepTag = this.s.turn + ':' + (this.s.step || 'tricks');
      const blks = (this.s.blocks && this.s.blocks[src.uid]) || [];
      if (src._l58WolvDmgTag === stepTag && src._l58WolvUnblocked && blks.includes(c.uid)) {
        if (!this._l58WolvHitStep[src.uid]) {
          this._l58WolvHitStep[src.uid] = true;
          const p = Math.max(0, this.stats(src).p);
          if (p > 0) this.damageToPlayer(1 - src.pl, p, src.pl, src);
        }
        return 0;
      }
    }

    const r = B.hurt.apply(this, arguments);
    if (r > 0 && c && this.find(c.uid) && mech(c).redHulk58 && !this.blanked(c)) {
      this.q.push({
        pl: c.pl,
        src: ref58(c),
        name: C[c.id].name,
        ops: [{ k: 'l58', a: 'redHulkEnrage58', uid: c.uid }]
      });
    }
    return r;
  };

  P.finishStartTurn = function (i) {
    if (this.s.l58UpkeepTurn !== this.s.turn) {
      this.s.l58UpkeepTurn = this.s.turn;
      const pl = this.s.active != null ? this.s.active : i;
      let queued = false;
      for (const c of (this.P(pl).field || [])) {
        if (mech(c).hulkStrongest58 && !this.blanked(c)) {
          this.q.push({
            pl,
            src: ref58(c),
            name: C[c.id].name,
            ops: [{ k: 'l58', a: 'hulkUpkeepDouble58' }]
          });
          queued = true;
        }
      }
      if (queued) {
        this.flush();
        if (this.s.winner !== null) return;
        if (this.s.pending) {
          this.s.resume = 'turnDraw';
          return;
        }
      }
    }
    return B.finishStartTurn.apply(this, arguments);
  };

  /* ── 7. Helpers de resolución con Ward multi-objetivo ── */
  function askSequentialWards(g, pl, wardTargets, afterOps, ctxSrc) {
    const remaining = wardTargets.filter(u => {
      if (typeof u !== 'number') return false;
      return !!g.wardFor(pl, u);
    });
    if (!remaining.length) {
      g.abilityEffect({ kind: 'l58WardBatch', ops: afterOps }, { pl, src: ctxSrc, targets: [] });
      return;
    }
    const uid = remaining.shift();
    const restOps = remaining.length
      ? [{ k: 'l58', a: 'continueWards58', remaining, afterOps }]
      : afterOps;
    if (!g.offerWard(pl, uid, {
      kind: 'ability',
      a: { kind: 'l58WardBatch', ops: restOps },
      ctx: { pl, src: ctxSrc, targets: [uid] }
    })) {
      g.abilityEffect({ kind: 'l58WardBatch', ops: restOps }, { pl, src: ctxSrc, targets: [] });
    }
  }

  /* ── 8. Operaciones L58 ── */
  const ALIAS_58 = {
    l58Lifestream: 'lifestream58',
    l58PrimalMight: 'primalMight58',
    l58Thunderclap: 'thunderclap58',
    l58Konstrari: 'konstrari58',
    l58EpicFight: 'epicFight58',
    l58OriginCh2: 'originHulkCh2_58',
    l58OriginCh3: 'originHulkCh3_58',
    l58ForceVigor: 'forceVigor58'
  };

  P.op = function (o, ctx) {
    if (!o) return B.op.apply(this, arguments);
    const is58 = o.k === 'l58' || (o.k === 'mech' && ALIAS_58[o.a]);
    if (!is58) return B.op.apply(this, arguments);
    const act = o.k === 'mech' ? ALIAS_58[o.a] : o.a;
    const pl = ctx.pl;
    const p = this.P(pl);
    const src = ctx.src;

    switch (act) {
      case 'continueWards58': {
        askSequentialWards(this, pl, o.remaining || [], o.afterOps || [], src);
        return;
      }

      case 'lifestream58': {
        const x = src && src._l58CastX != null
          ? src._l58CastX
          : (() => {
              const cs = this.creatures(pl);
              return cs.length ? Math.max(0, ...cs.map(c => Math.max(0, this.stats(c).p))) : 0;
            })();
        const fromExile = !!(src && src._l58CastFromExile);
        if (fromExile && x > 0) this.gain(pl, 2 * x);
        if (x > 0) this.draw(pl, x);
        return;
      }

      case 'profHulkDraw58': {
        if (o.n > 0) this.draw(pl, o.n);
        return;
      }

      case 'wallbreakerBuff58': {
        const atk = this.find(o.uid);
        if (atk && o.n > 0) this.addCounters(atk, o.n);
        return;
      }

      case 'abomIrradiated58': {
        const ab = this.find(o.uid);
        if (ab && o.n > 0) this.addCounters(ab, o.n);
        return;
      }

      case 'wolvPump58': {
        const atk = this.find(o.uid);
        if (atk && this.isCreature(atk)) {
          const dp = Math.max(0, this.stats(atk).p);
          if (dp > 0) {
            atk.tp += dp;
            this.emit({ t: 'pump', uid: atk.uid, p: dp, tt: 0 });
          }
        }
        return;
      }

      case 'hulkUpkeepDouble58': {
        for (const c of this.creatures(pl)) {
          if (this.hasType(c, 'Gamma') && (c.counters || 0) > 0) {
            this.addCounters(c, c.counters);
          }
        }
        return;
      }

      case 'primalMight58': {
        const ownUid = ctx.targets && ctx.targets[0];
        const a = ownUid != null && this.find(ownUid);
        if (!a || !this.isCreature(a) || a.pl !== pl) return;
        const x = Math.max(0, ctx.x || 0);
        const oppList = this.legal(pl, { tg: 'opp' }, 0, []);
        if (!oppList.length) {
          if (x > 0) { a.tp += x; a.tt += x; this.emit({ t: 'pump', uid: a.uid, p: x, tt: x }); }
          return;
        }
        const choices = this.targetChoices(pl, oppList, false);
        choices.push({ label: 'No luchar (0 objetivos)', value: null, score: 1 });
        this.ask(pl, 'Poderío primigenio', 'Elige hasta una criatura rival con la que luchar.', {
          kind: 'l58_primal_might',
          pl,
          src,
          ownUid: a.uid,
          x
        }, choices);
        return;
      }

      case 'primalMightApply58': {
        const a = this.find(o.ownUid);
        if (!a || !this.isCreature(a)) return;
        if (o.x > 0) { a.tp += o.x; a.tt += o.x; this.emit({ t: 'pump', uid: a.uid, p: o.x, tt: o.x }); }
        if (o.oppUid != null) {
          const b = this.find(o.oppUid);
          if (b && this.isCreature(b) && this.legal(pl, { tg: 'opp' }, 0, []).includes(b.uid)) {
            const pa = Math.max(0, this.stats(a).p);
            const pb = Math.max(0, this.stats(b).p);
            this.emit({ t: 'strikes', hits: [{ from: a.uid, to: b.uid, n: pa }, { from: b.uid, to: a.uid, n: pb }] });
            this.hurt(b, pa, this.kw(a, 'deathtouch'), pl, a);
            this.hurt(a, pb, this.kw(b, 'deathtouch'), b.pl, b);
          }
        }
        return;
      }

      case 'thunderclap58': {
        const c1Uid = ctx.targets && ctx.targets[0];
        const c1 = c1Uid != null && this.find(c1Uid);
        if (!c1 || !this.isCreature(c1) || c1.pl !== pl) return;
        const otherCreatures = this.legal(pl, { tg: 'c' }, 0, []).filter(u => u !== c1.uid);
        if (!otherCreatures.length) return;
        const beholdChoices = [];
        for (const f of (p.field || [])) {
          if (this.isCreature(f) && this.hasType(f, 'Gamma')) {
            beholdChoices.push({ label: 'Contemplar en campo · ' + C[f.id].name, id: f.id, value: { kind: 'field', uid: f.uid }, score: 8 });
          }
        }
        for (const h of (p.hand || [])) {
          if (this.hasType(Object.assign({ pl }, h), 'Gamma')) {
            beholdChoices.push({ label: 'Revelar de mano · ' + C[h.id].name, id: h.id, value: { kind: 'hand', uid: h.uid }, score: 7 });
          }
        }
        const nonCreatList = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []).filter(u => {
          const x = this.find(u);
          return x && !this.isCreature(x);
        });
        if (beholdChoices.length > 0 && nonCreatList.length > 0) {
          beholdChoices.push({ label: 'No contemplar un Gamma', value: null, score: 0 });
          this.ask(pl, 'Aplauso atronador de Hulk', '¿Contemplar una criatura Gamma para destruir también un artefacto o encantamiento que no sea criatura?', {
            kind: 'l58_tc_behold',
            pl,
            src,
            c1Uid: c1.uid
          }, beholdChoices);
          return;
        }
        this.ask(pl, 'Aplauso atronador de Hulk', 'Elige otra criatura objetivo para recibir el daño.', {
          kind: 'l58_tc_c2',
          pl,
          src,
          c1Uid: c1.uid,
          destUid: null
        }, this.targetChoices(pl, otherCreatures, false));
        return;
      }

      case 'thunderclapApply58': {
        const c1 = this.find(o.c1Uid);
        const c2 = this.find(o.c2Uid);
        if (c1 && this.isCreature(c1) && c2 && this.isCreature(c2)) {
          const dmg = Math.max(0, this.stats(c1).p);
          this.emit({ t: 'strikes', hits: [{ from: c1.uid, to: c2.uid, n: dmg }] });
          this.hurt(c2, dmg, this.kw(c1, 'deathtouch'), pl, c1);
        }
        if (o.destUid != null) {
          const dt = this.find(o.destUid);
          if (dt && !this.isCreature(dt) && !this.kw(dt, 'indestructible')) {
            this.die([dt]);
          }
        }
        return;
      }

      case 'konstrari58': {
        const flyers = this.legal(pl, { tg: 'c' }, 0, []).filter(u => {
          const x = this.find(u);
          return x && this.kw(x, 'flying');
        });
        const anyCreats = this.legal(pl, { tg: 'c' }, 0, []);
        this.ask(pl, 'Amuleto Konstrari', 'Elige un modo:', {
          kind: 'l58_konstrari_mode',
          pl,
          src
        }, [
          { label: '6 daños a criatura objetivo con volar', value: 0, disabled: flyers.length === 0, score: flyers.length ? 8 : -10 },
          { label: 'Dos +1/+1 y arrollar a criatura objetivo', value: 1, disabled: anyCreats.length === 0, score: anyCreats.length ? 7 : -10 },
          { label: 'Agregar {C}{C}{C}', value: 2, disabled: false, score: 4 }
        ]);
        return;
      }

      case 'konstrariApply58': {
        if (o.mode === 0) {
          const t = this.find(o.uid);
          if (t && this.isCreature(t) && this.kw(t, 'flying')) {
            this.hurt(t, 6, false, pl, src);
          }
        } else if (o.mode === 1) {
          const t = this.find(o.uid);
          if (t && this.isCreature(t)) {
            this.addCounters(t, 2);
            if (!t.tkw.includes('trample')) t.tkw.push('trample');
          }
        } else if (o.mode === 2) {
          p.manaPool = p.manaPool || {};
          p.manaPool.C = (p.manaPool.C || 0) + 3;
          this.emit({ t: 'mana', pl, pool: p.manaPool });
        }
        return;
      }

      case 'epicFight58': {
        const allCreats = this.legal(pl, { tg: 'c' }, 0, []);
        const ownCreats = this.legal(pl, { tg: 'own' }, 0, []);
        const oppCreats = this.legal(pl, { tg: 'opp' }, 0, []);
        const can1 = allCreats.length > 0;
        const can2 = ownCreats.length > 0 && oppCreats.length > 0;
        if (!can1 && !can2) return;
        this.ask(pl, 'Pelea épica', 'Elige uno o ambos modos:', {
          kind: 'l58_epic_mode',
          pl,
          src
        }, [
          { label: 'Ambos modos (duplicar F/R y luchar)', value: 'both', disabled: !(can1 && can2), score: (can1 && can2) ? 10 : -10 },
          { label: 'Duplicar fuerza y resistencia hasta fin de turno', value: 'm1', disabled: !can1, score: can1 ? 6 : -10 },
          { label: 'Criatura propia lucha con criatura rival', value: 'm2', disabled: !can2, score: can2 ? 7 : -10 }
        ]);
        return;
      }

      case 'epicFightApply58': {
        if (o.dblUid != null) {
          const t = this.find(o.dblUid);
          if (t && this.isCreature(t)) {
            const st = this.stats(t);
            t.tp += st.p;
            t.tt += st.t;
            this.emit({ t: 'pump', uid: t.uid, p: st.p, tt: st.t });
          }
        }
        if (o.fightOwn != null && o.fightOpp != null) {
          const a = this.find(o.fightOwn);
          const b = this.find(o.fightOpp);
          if (a && b && this.isCreature(a) && this.isCreature(b)) {
            const pa = Math.max(0, this.stats(a).p);
            const pb = Math.max(0, this.stats(b).p);
            this.emit({ t: 'strikes', hits: [{ from: a.uid, to: b.uid, n: pa }, { from: b.uid, to: a.uid, n: pb }] });
            this.hurt(b, pa, this.kw(a, 'deathtouch'), pl, a);
            this.hurt(a, pb, this.kw(b, 'deathtouch'), b.pl, b);
          }
        }
        return;
      }

      case 'originHulkCh2_58': {
        const list = this.legal(pl, { tg: 'own' }, 0, []);
        if (!list.length) return;
        if (list.length === 1) {
          const t = this.find(list[0]);
          if (t) this.addCounters(t, 2);
          return;
        }
        this.ask(pl, 'Origen de Hulk · II', 'Elige una criatura propia para poner dos contadores +1/+1.', {
          kind: 'l58_origin_ch2',
          pl
        }, this.targetChoices(pl, list, true));
        return;
      }

      case 'originHulkCh3_58': {
        const list = this.legal(pl, { tg: 'own' }, 0, []);
        if (!list.length) return;
        if (list.length === 1) {
          const t = this.find(list[0]);
          if (t) {
            t.tp += 3; t.tt += 3;
            if (!t.tkw.includes('trample')) t.tkw.push('trample');
            this.emit({ t: 'pump', uid: t.uid, p: 3, tt: 3 });
          }
          return;
        }
        this.ask(pl, 'Origen de Hulk · III', 'Elige una criatura propia (+3/+3 y arrollar hasta fin de turno).', {
          kind: 'l58_origin_ch3',
          pl
        }, this.targetChoices(pl, list, true));
        return;
      }

      case 'descendantsFury58': {
        const candidates = (o.hitUids || []).map(u => this.find(u)).filter(c => c && c.pl === pl);
        if (!candidates.length) return;
        const choices = candidates.map(c => ({
          label: 'Sacrificar ' + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: 5
        }));
        choices.push({ label: 'No sacrificar', value: null, score: 1 });
        this.ask(pl, 'Furia de los descendientes', 'Puedes sacrificar una criatura que hizo daño de combate para revelar hasta una que comparta tipo.', {
          kind: 'l58_descendants_sac',
          pl
        }, choices);
        return;
      }

      case 'forceVigor58': {
        const list = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []);
        if (!list.length) return;
        const choices = this.targetChoices(pl, list, false);
        choices.push({ label: 'Terminar (0 objetivos)', value: null, score: 0 });
        this.ask(pl, 'Fuerza del vigor', 'Elige hasta dos artefactos y/o encantamientos objetivo para destruir.', {
          kind: 'l58_fov_targets',
          pl,
          src,
          picked: []
        }, choices);
        return;
      }

      case 'forceVigorApply58': {
        for (const uid of (o.targets || [])) {
          const t = this.find(uid);
          if (t && !this.kw(t, 'indestructible')) this.die([t]);
        }
        return;
      }

      case 'redHulkEnrage58': {
        const rh = this.find(o.uid);
        if (!rh) return;
        const before = rh.counters || 0;
        this.addCounters(rh, 1);
        const after = rh.counters || 0;
        // "When you do" (disparo reflexivo): solo si se puso al menos un contador
        if (after <= before) return;
        const dmg = after;
        if (dmg <= 0) return;
        const list = this.legal(pl, { tg: 'any' }, 0, []).filter(u => u !== rh.uid);
        if (!list.length) return;
        this.ask(pl, C[rh.id].name + ' · Enfurecer', 'Elige cualquier otro objetivo para hacerle ' + dmg + ' de daño.', {
          kind: 'l58_red_hulk_dmg',
          pl,
          src: ref58(rh),
          dmg
        }, this.targetChoices(pl, list, false));
        return;
      }

      case 'redHulkDmgApply58': {
        const t = o.target;
        const rh = src && (this.find(src.uid) || src);
        if (typeof t === 'string' && t[0] === 'P') {
          this.damageToPlayer(+t[1], o.dmg, pl, rh);
        } else {
          const c = this.find(t);
          if (c) this.hurt(c, o.dmg, rh ? this.kw(rh, 'deathtouch') : false, pl, rh);
        }
        return;
      }

      case 'titanPuApply58': {
        const ab = this.find(o.abUid);
        if (!ab) return;
        this.addCounters(ab, 1);
        if (o.oppUid != null) {
          const b = this.find(o.oppUid);
          if (b && this.isCreature(b) && this.legal(pl, { tg: 'opp' }, 0, []).includes(b.uid)) {
            const pa = Math.max(0, this.stats(ab).p);
            const pb = Math.max(0, this.stats(b).p);
            this.emit({ t: 'strikes', hits: [{ from: ab.uid, to: b.uid, n: pa }, { from: b.uid, to: ab.uid, n: pb }] });
            this.hurt(b, pa, this.kw(ab, 'deathtouch'), pl, ab);
            this.hurt(ab, pb, this.kw(b, 'deathtouch'), b.pl, b);
          }
        }
        return;
      }

      case 'jadePuApply58': {
        if (o.destUid != null) {
          const dt = this.find(o.destUid);
          if (dt && !this.kw(dt, 'indestructible')) this.die([dt]);
        }
        const sh = this.find(o.shUid);
        if (sh) this.addCounters(sh, 1);
        return;
      }
    }
  };

  /* ── 9. Resolución de elecciones L58 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l58_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    switch (a.kind) {
      case 'l58_wolv_dmg': {
        const w = this.find(a.uid);
        if (w) {
          w._l58WolvDmgTag = a.tag;
          w._l58WolvUnblocked = !!v;
        }
        break;
      }

      case 'l58_jennifer_sac': {
        if (v != null) {
          const costObj = parseCostStr(this, a.costStr);
          if (this.payment(pl, costObj) !== null && this.pay(pl, costObj)) {
            const land = this.find(v);
            if (land) this.sacrifice([land]);
            this.draw(pl, 1);
            const sh = this.current(a.source);
            if (sh) this.addCounters(sh, 1);
          }
        }
        break;
      }

      case 'l58_doc_mana': {
        if (v != null) {
          const doc = this.current(a.source);
          if (doc && !doc.tapped) {
            doc.tapped = true;
            this.emit({ t: 'tap', uid: doc.uid });
            const p = this.P(pl);
            p.manaPool = p.manaPool || {};
            p.manaPool[v] = (p.manaPool[v] || 0) + a.amt;
            this.emit({ t: 'mana', pl, pool: p.manaPool });
          }
        }
        break;
      }

      case 'l58_earth_dist': {
        if (v && v.mode === 'one') {
          const t = this.find(v.uid);
          if (t) this.addCounters(t, 2);
        } else if (v && v.mode === 'two') {
          const list = this.legal(pl, { tg: 'own' }, 0, []);
          if (list.length) {
            this.ask(pl, 'El Cristal de la Tierra · 1.ª criatura', 'Elige la primera criatura (1 contador +1/+1).', {
              kind: 'l58_earth_dist_p1',
              pl
            }, this.targetChoices(pl, list, true));
            return true;
          }
        }
        break;
      }

      case 'l58_earth_dist_p1': {
        if (v != null) {
          const rest = this.legal(pl, { tg: 'own' }, 0, []).filter(u => u !== v);
          if (rest.length) {
            this.ask(pl, 'El Cristal de la Tierra · 2.ª criatura', 'Elige la segunda criatura (1 contador +1/+1).', {
              kind: 'l58_earth_dist_p2',
              pl,
              firstUid: v
            }, this.targetChoices(pl, rest, true));
            return true;
          }
          const t1 = this.find(v);
          if (t1) this.addCounters(t1, 2);
        }
        break;
      }

      case 'l58_earth_dist_p2': {
        const t1 = this.find(a.firstUid);
        const t2 = v != null && this.find(v);
        if (t1) this.addCounters(t1, 1);
        if (t2) this.addCounters(t2, 1);
        break;
      }

      case 'l58_fov_cost': {
        if (!v || v.mode === 'cancel') break;
        if (v.mode === 'exile') {
          const p = this.P(pl);
          const ix = p.hand.findIndex(x => x.uid === v.gid);
          const fovIx = p.hand.findIndex(x => x.uid === a.uid);
          if (ix < 0 || fovIx < 0 || ix === fovIx) break;
          const ex = p.hand[ix];
          const fovCard = p.hand[fovIx];
          p.hand = p.hand.filter(x => x.uid !== ex.uid && x.uid !== fovCard.uid);
          p.exile.push(ex);
          this.emit({ t: 'exile', pl, uid: ex.uid, id: ex.id });
          this.s._l58FreeFovId = fovCard.id;
          try {
            this.launch(pl, {
              card: fovCard,
              zone: null,
              targets: Array.isArray(a.target) ? a.target.slice() : []
            });
          } finally {
            delete this.s._l58FreeFovId;
          }
        } else if (v.mode === 'mana') {
          this.s._l58ForceManaFov = a.uid;
          try { B.play.call(this, pl, a.uid, a.target); }
          finally { delete this.s._l58ForceManaFov; }
        }
        break;
      }

      case 'l58_primal_might': {
        if (v == null) {
          this.op({ k: 'l58', a: 'primalMightApply58', ownUid: a.ownUid, oppUid: null, x: a.x }, { pl, src: a.src, targets: [] });
        } else {
          this.crime(pl, [v]);
          askSequentialWards(this, pl, [v], [{ k: 'l58', a: 'primalMightApply58', ownUid: a.ownUid, oppUid: v, x: a.x }], a.src);
        }
        break;
      }

      case 'l58_tc_behold': {
        if (v != null && v.kind === 'hand') {
          const hCard = (this.P(pl).hand || []).find(x => x.uid === v.uid);
          if (hCard) this.emit({ t: 'reveal', pl, uid: hCard.uid, id: hCard.id });
        }
        if (v != null) {
          const nonCreatList = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []).filter(u => {
            const x = this.find(u);
            return x && !this.isCreature(x);
          });
          if (nonCreatList.length) {
            this.ask(pl, 'Aplauso atronador de Hulk', 'Elige artefacto o encantamiento que no sea criatura para destruir.', {
              kind: 'l58_tc_dest',
              pl,
              src: a.src,
              c1Uid: a.c1Uid
            }, this.targetChoices(pl, nonCreatList, false));
            return true;
          }
        }
        const others = this.legal(pl, { tg: 'c' }, 0, []).filter(u => u !== a.c1Uid);
        if (others.length) {
          this.ask(pl, 'Aplauso atronador de Hulk', 'Elige otra criatura objetivo para recibir el daño.', {
            kind: 'l58_tc_c2',
            pl,
            src: a.src,
            c1Uid: a.c1Uid,
            destUid: null
          }, this.targetChoices(pl, others, false));
          return true;
        }
        break;
      }

      case 'l58_tc_dest': {
        const others = this.legal(pl, { tg: 'c' }, 0, []).filter(u => u !== a.c1Uid);
        if (others.length) {
          this.ask(pl, 'Aplauso atronador de Hulk', 'Elige otra criatura objetivo para recibir el daño.', {
            kind: 'l58_tc_c2',
            pl,
            src: a.src,
            c1Uid: a.c1Uid,
            destUid: v
          }, this.targetChoices(pl, others, false));
          return true;
        }
        break;
      }

      case 'l58_tc_c2': {
        const wTgs = [];
        if (v != null) {
          const c2 = this.find(v);
          if (c2 && c2.pl !== pl) wTgs.push(v);
          this.crime(pl, [v]);
        }
        if (a.destUid != null) {
          const dt = this.find(a.destUid);
          if (dt && dt.pl !== pl) wTgs.push(a.destUid);
          this.crime(pl, [a.destUid]);
        }
        askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'thunderclapApply58', c1Uid: a.c1Uid, c2Uid: v, destUid: a.destUid }], a.src);
        break;
      }

      case 'l58_konstrari_mode': {
        if (v === 2) {
          this.op({ k: 'l58', a: 'konstrariApply58', mode: 2 }, { pl, src: a.src, targets: [] });
          break;
        }
        const list = v === 0
          ? this.legal(pl, { tg: 'c' }, 0, []).filter(u => { const x = this.find(u); return x && this.kw(x, 'flying'); })
          : this.legal(pl, { tg: 'c' }, 0, []);
        if (list.length) {
          this.ask(pl, 'Amuleto Konstrari', v === 0 ? 'Elige criatura con volar.' : 'Elige criatura objetivo.', {
            kind: 'l58_konstrari_target',
            pl,
            src: a.src,
            mode: v
          }, this.targetChoices(pl, list, v === 1));
          return true;
        }
        break;
      }

      case 'l58_konstrari_target': {
        const t = this.find(v);
        const wTgs = t && t.pl !== pl ? [v] : [];
        if (t && t.pl !== pl) this.crime(pl, [v]);
        askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'konstrariApply58', mode: a.mode, uid: v }], a.src);
        break;
      }

      case 'l58_epic_mode': {
        if (v === 'm1' || v === 'both') {
          const allCreats = this.legal(pl, { tg: 'c' }, 0, []);
          this.ask(pl, 'Pelea épica · Modo 1', 'Elige criatura objetivo para duplicar F/R.', {
            kind: 'l58_epic_m1',
            pl,
            src: a.src,
            both: v === 'both'
          }, this.targetChoices(pl, allCreats, true));
          return true;
        }
        if (v === 'm2') {
          const ownCreats = this.legal(pl, { tg: 'own' }, 0, []);
          this.ask(pl, 'Pelea épica · Modo 2', 'Elige tu criatura luchadora.', {
            kind: 'l58_epic_f1',
            pl,
            src: a.src,
            dblUid: null
          }, this.targetChoices(pl, ownCreats, true));
          return true;
        }
        break;
      }

      case 'l58_epic_m1': {
        if (!a.both) {
          const t = this.find(v);
          const wTgs = t && t.pl !== pl ? [v] : [];
          if (t && t.pl !== pl) this.crime(pl, [v]);
          askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'epicFightApply58', dblUid: v }], a.src);
          break;
        }
        const ownCreats = this.legal(pl, { tg: 'own' }, 0, []);
        this.ask(pl, 'Pelea épica · Modo 2', 'Elige tu criatura luchadora.', {
          kind: 'l58_epic_f1',
          pl,
          src: a.src,
          dblUid: v
        }, this.targetChoices(pl, ownCreats, true));
        return true;
      }

      case 'l58_epic_f1': {
        const oppCreats = this.legal(pl, { tg: 'opp' }, 0, []);
        this.ask(pl, 'Pelea épica · Lucha', 'Elige la criatura rival con la que luchar.', {
          kind: 'l58_epic_f2',
          pl,
          src: a.src,
          dblUid: a.dblUid,
          fightOwn: v
        }, this.targetChoices(pl, oppCreats, false));
        return true;
      }

      case 'l58_epic_f2': {
        const wTgs = [];
        if (a.dblUid != null) {
          const dT = this.find(a.dblUid);
          if (dT && dT.pl !== pl) { wTgs.push(a.dblUid); this.crime(pl, [a.dblUid]); }
        }
        if (v != null && !wTgs.includes(v)) { wTgs.push(v); this.crime(pl, [v]); }
        askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'epicFightApply58', dblUid: a.dblUid, fightOwn: a.fightOwn, fightOpp: v }], a.src);
        break;
      }

      case 'l58_origin_ch2': {
        const t = v != null && this.find(v);
        if (t) this.addCounters(t, 2);
        break;
      }

      case 'l58_origin_ch3': {
        const t = v != null && this.find(v);
        if (t) {
          t.tp += 3; t.tt += 3;
          if (!t.tkw.includes('trample')) t.tkw.push('trample');
          this.emit({ t: 'pump', uid: t.uid, p: 3, tt: 3 });
        }
        break;
      }

      case 'l58_descendants_sac': {
        if (v == null) break;
        const sac = this.find(v);
        if (!sac || sac.pl !== pl) break;
        const sacTypes = this.creatureTypes(sac);
        this.sacrifice([sac]);
        const p = this.P(pl);
        const rest = [];
        let hit = null;
        while (p.lib.length > 0) {
          const top = p.lib.shift();
          this.emit({ t: 'reveal', pl, uid: top.uid, id: top.id });
          if (C[top.id] && C[top.id].type === 'creature' && sacTypes.length > 0 && this.creatureTypes(Object.assign({ pl }, top)).some(t => sacTypes.includes(t))) {
            hit = top;
            break;
          }
          rest.push(top);
        }
        if (hit) this.enter(pl, hit, {});
        if (rest.length) {
          this.shuffle(rest);
          p.lib.push(...rest);
        }
        break;
      }

      case 'l58_fov_targets': {
        if (v != null) {
          a.picked.push(v);
          if (a.picked.length < 2) {
            const rem = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []).filter(u => !a.picked.includes(u));
            if (rem.length) {
              const cs = this.targetChoices(pl, rem, false);
              cs.push({ label: 'Terminar', value: null, score: 0 });
              this.ask(pl, 'Fuerza del vigor', 'Elegido 1 de 2 objetivos.', a, cs);
              return true;
            }
          }
        }
        if (a.picked.length) {
          const wTgs = a.picked.filter(u => { const x = this.find(u); return x && x.pl !== pl; });
          this.crime(pl, wTgs);
          askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'forceVigorApply58', targets: a.picked.slice() }], a.src);
        }
        break;
      }

      case 'l58_red_hulk_dmg': {
        const isPl = typeof v === 'string' && v[0] === 'P';
        const c = !isPl && this.find(v);
        const wTgs = c && c.pl !== pl ? [v] : [];
        if (c && c.pl !== pl) this.crime(pl, [v]);
        else if (isPl && +v[1] !== pl) this.crime(pl, [v]);
        askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'redHulkDmgApply58', target: v, dmg: a.dmg }], a.src);
        break;
      }

      case 'l58_titan_pu': {
        const ab = this.current(a.src);
        if (!ab) break;
        if (v == null) {
          this.addCounters(ab, 1);
        } else {
          this.crime(pl, [v]);
          askSequentialWards(this, pl, [v], [{ k: 'l58', a: 'titanPuApply58', abUid: ab.uid, oppUid: v }], a.src);
        }
        break;
      }

      case 'l58_jade_pu': {
        const sh = this.current(a.src);
        if (!sh) break;
        if (v == null) {
          this.addCounters(sh, 1);
        } else {
          const dt = this.find(v);
          const wTgs = dt && dt.pl !== pl ? [v] : [];
          if (dt && dt.pl !== pl) this.crime(pl, [v]);
          askSequentialWards(this, pl, wTgs, [{ k: 'l58', a: 'jadePuApply58', shUid: sh.uid, destUid: v }], a.src);
        }
        break;
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
