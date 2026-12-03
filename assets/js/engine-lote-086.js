/* Reglas y resoluciones individuales v0.2.86 (cierre C17 Thranduil + 24 C18 Bard). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, AV_OPS: AV, parseCost } = MR;
  if (!Duel || !C || !AV) return;
  const P = Duel.prototype;
  const F = d => (MR.fxData ? MR.fxData(d) : ((d && d.mech) || {}));

  const HOOKS = [
    'launch', 'pay', 'payAdditional', 'playable', 'mainPlayableNow', 'advCard', 'runStack',
    'enter', 'die', 'bounce', 'exilePermanent', 'draw', 'emit',
    'afterCast', 'beginCombat', 'declareAttackers', 'declareBlockers',
    'canBlock', 'stats', 'kw', 'manaSources', 'abilities', 'abilityOK',
    'useAbility', 'chooseExtra', 'damageToPlayer', 'sba', 'canExternal', 'castExternal'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isElf = (g, c) => !!(c && C[c.id] && (c.pl != null && g.hasType ? g.hasType(c, 'Elfo') : MR.hasSubtype(C[c.id], 'Elfo')));
  const isLegendaryCrit = (g, c) => !!(c && C[c.id] && C[c.id].legendary && !c.notLegendary && g.isCreature(c));
  const isBasicPlains = d => !!(d && d.basic && (d.el === 'S' || (Array.isArray(d.landTypes) && d.landTypes.includes('Plains'))));
  const isPermCardType = d => !!(d && ['creature', 'artifact', 'enchantment', 'land'].includes(d.type));

  const REALM_TYPES = [
    'Elfo', 'Humano', 'Soldado', 'Caballero', 'Druida', 'Arquero', 'Oso',
    'Guerrero', 'Trasgo', 'Zombi', 'Dinosaurio', 'Elemental', 'Bestia', 'Dragón', 'Ángel'
  ];

  function allCreatureTypes86(g, pl) {
    const counts = {};
    const p = g.P(pl);
    const pool = p ? p.field.concat(p.hand || [], p.lib || [], p.grave || []) : [];
    for (const card of pool) {
      const d = card && C[card.id];
      if (!d || d.type !== 'creature') continue;
      for (const t of (d.types || [])) counts[t] = (counts[t] || 0) + 1;
    }
    for (const t of REALM_TYPES) if (counts[t] == null) counts[t] = 0;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([t, n]) => ({ label: `${t} (${n})`, value: t, score: n * 5 + (t === 'Elfo' || t === 'Humano' ? 2 : 0) }));
  }

  function countAllCounters86(c) {
    let sum = Math.abs(c.counters || 0) + (c.m11 || 0) + (c.shield || 0) + (c.stun || 0) + (c.finality ? 1 : 0);
    if (Array.isArray(c.counterKw)) sum += c.counterKw.length;
    if (c.c35Hope) sum += c.c35Hope;
    if (c.namedCounters && typeof c.namedCounters === 'object') {
      for (const v of Object.values(c.namedCounters)) sum += Math.max(0, v || 0);
    }
    return sum;
  }

  function returnChampionsExile86(g, leaving) {
    if (!leaving || !leaving.l86ChampExiled) return;
    const exInfo = leaving.l86ChampExiled;
    leaving.l86ChampExiled = null;
    if (!exInfo || exInfo.uid == null) return;
    const owner = g.P(exInfo.owner != null ? exInfo.owner : leaving.owner);
    if (!owner || !Array.isArray(owner.exile)) return;
    const ix = owner.exile.findIndex(x => x.uid === exInfo.uid);
    if (ix >= 0) {
      const card = owner.exile.splice(ix, 1)[0];
      delete card.l86ChampLink;
      owner.hand.push(card);
      g.emit({ t: 'draw', pl: owner === g.P(0) ? 0 : 1, uid: card.uid, id: card.id });
      g.log(`${C[leaving.id] ? C[leaving.id].name : 'Champions of the Perfect'} devuelve ${C[card.id] ? C[card.id].name : 'la carta exiliada'} a la mano de su propietario.`);
    }
  }

  function hasChampionCostCard86(g, pl, selfUid) {
    const p = g.P(pl);
    if (!p) return false;
    if (p.field.some(c => isElf(g, c))) return true;
    return p.hand.some(c => c.uid !== selfUid && C[c.id] && (g.cardHasType ? g.cardHasType(pl, C[c.id], 'Elfo') : MR.hasSubtype(C[c.id], 'Elfo')));
  }

  /* ── 1. Rastreo de maná gastado y coste adicional de Champions of the Perfect ── */
  P.playable = function (i, uid) {
    const c = this.P(i) && this.P(i).hand.find(x => x.uid === uid);
    if (c && F(C[c.id]).l86ChampionsPerfect && !hasChampionCostCard86(this, i, uid)) return false;
    return B.playable ? B.playable.apply(this, arguments) : false;
  };

  if (B.mainPlayableNow) {
    P.mainPlayableNow = function (i, uid) {
      const c = this.P(i) && this.P(i).hand.find(x => x.uid === uid);
      if (c && F(C[c.id]).l86ChampionsPerfect && !hasChampionCostCard86(this, i, uid)) return false;
      return B.mainPlayableNow.apply(this, arguments);
    };
  }

  P.launch = function (pl, a) {
    if (a && a.card && F(C[a.card.id]).l86ChampionsPerfect && !a.l86ChampPaid && !a.free && a.zone !== 'copy') {
      const p = this.P(pl);
      const choices = [];
      for (const fc of p.field) {
        if (!isElf(this, fc)) continue;
        choices.push({ label: `Exiliar ${C[fc.id].name} (en campo)`, id: fc.id, value: { kind: 'field', uid: fc.uid }, score: fc.token ? 20 : 5 });
      }
      for (const hc of p.hand) {
        if (hc.uid === a.card.uid) continue;
        const hd = C[hc.id];
        if (!hd || !(this.cardHasType ? this.cardHasType(pl, hd, 'Elfo') : MR.hasSubtype(hd, 'Elfo'))) continue;
        choices.push({ label: `Exiliar ${hd.name} (en mano)`, id: hc.id, value: { kind: 'hand', uid: hc.uid }, score: 10 });
      }
      if (!choices.length) return false;
      choices.push({ label: 'Cancelar', value: null, score: -100 });
      this.ask(pl, `${C[a.card.id].name} · Contemplar un Elfo`, 'Como coste adicional, elige un Elfo que controlas o de tu mano para exiliar.', {
        kind: 'l86_champions_exile', a: JSON.parse(JSON.stringify(a))
      }, choices);
      return true;
    }

    const prev = this._l86CurCast;
    this._l86CurCast = a;
    if (a && a.l86ManaSpent == null) a.l86ManaSpent = 0;
    try {
      return B.launch.apply(this, arguments);
    } finally {
      this._l86CurCast = prev;
    }
  };

  if (B.advCard) {
    P.advCard = function (id) {
      const fid = B.advCard.apply(this, arguments);
      if (id === 'c35_thranduil' && fid && C[fid]) {
        C[fid].cost = '1[VM][VM]';
      }
      return fid;
    };
  }

  if (B.runStack) {
    P.runStack = function () {
      if (!this.s.stackBusy && !this.s.pending && this.s.winner === null && (this.s.stack || []).length) {
        this.flush();
        if (!(this.s.stack || []).length || this.s.pending || this.s.winner !== null) return;
      }
      return B.runStack.apply(this, arguments);
    };
  }

  P.payAdditional = function (pl, a) {
    if (B.payAdditional && !B.payAdditional.apply(this, arguments)) return false;
    if (a && a.l86ChampPick) {
      const pick = a.l86ChampPick;
      const p = this.P(pl);
      if (pick.kind === 'field') {
        const fc = this.find(pick.uid);
        if (!fc || fc.pl !== pl) return false;
        const ownerPl = fc.owner == null ? fc.pl : fc.owner;
        this.P(fc.pl).field = this.P(fc.pl).field.filter(x => x !== fc);
        this.leaveCombat(fc.uid);
        if (!fc.token) {
          const card = { uid: fc.uid, id: fc.originalCardId || fc.id, owner: ownerPl };
          this.P(ownerPl).exile.push(card);
          this.emit({ t: 'exile', pl: ownerPl, uid: card.uid, id: card.id });
          a.card.l86ChampExiled = { uid: card.uid, owner: ownerPl };
        }
      } else if (pick.kind === 'hand') {
        const ix = p.hand.findIndex(c => c.uid === pick.uid);
        if (ix < 0) return false;
        const card = p.hand.splice(ix, 1)[0];
        const ownerPl = card.owner == null ? pl : card.owner;
        this.P(ownerPl).exile.push(card);
        this.emit({ t: 'exile', pl: ownerPl, uid: card.uid, id: card.id });
        a.card.l86ChampExiled = { uid: card.uid, owner: ownerPl };
      }
    }
    return true;
  };

  P.pay = function (pl, costObj) {
    const top = !this._l86PayDepth;
    this._l86PayDepth = (this._l86PayDepth || 0) + 1;
    let ok = false;
    try {
      ok = B.pay.apply(this, arguments);
      if (top && ok && this._l86CurCast && costObj) {
        const spent = (costObj.g || 0) + (Array.isArray(costObj.c) ? costObj.c.length : 0);
        this._l86CurCast.l86ManaSpent = (this._l86CurCast.l86ManaSpent || 0) + spent;
      }
      return ok;
    } finally {
      this._l86PayDepth--;
    }
  };

  /* ── 2. Robo: Knights of Dol Amroth (2.ª carta robada en el turno) ── */
  P.draw = function (i, n) {
    const p = this.P(i);
    const before = p && p.hand ? p.hand.length : 0;
    const r = B.draw.apply(this, arguments);
    if (!p || this.s.turn < 1 || !this.s.players) return r;
    const drawn = Math.max(0, (p.hand ? p.hand.length : 0) - before);
    if (drawn > 0) {
      const dt = this.s.l86DrawsTurn || (this.s.l86DrawsTurn = {});
      const key = `${this.s.turn}:${i}`;
      const prevCnt = dt[key] || 0;
      const nextCnt = prevCnt + drawn;
      dt[key] = nextCnt;
      if (prevCnt < 2 && nextCnt >= 2) {
        for (const kn of p.field) {
          if (F(C[kn.id]).l86SecondDrawCtr && !isBlanked(this, kn)) {
            this.q.push({ pl: i, src: kn, ops: [{ k: 'ctr', w: 'self', n: 1 }], name: C[kn.id].name });
          }
        }
      }
    }
    return r;
  };

  /* ── 3. ETB y salidas del campo ── */
  P.enter = function (pl, card, opt) {
    const perm = B.enter.apply(this, arguments);
    if (!perm) return perm;
    const d = C[perm.id];
    const f = F(d);

    if (card && card.l86ChampExiled) {
      perm.l86ChampExiled = card.l86ChampExiled;
      delete card.l86ChampExiled;
    }

    if (f.l86DawnNewAge && !isBlanked(this, perm)) {
      perm.c35Hope = this.creatures(pl).length;
    }

    if (f.l86Realmwalker && !isBlanked(this, perm) && !perm.chosenType) {
      this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l86ChooseType', field: 'l86_rw_type', title: 'Realmwalker · tipo de criatura' }], name: d.name });
    }
    if (f.l86PatchworkBanner && !isBlanked(this, perm) && !perm.chosenType) {
      this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l86ChooseType', field: 'l86_pb_type', title: 'Patchwork Banner · tipo de criatura' }], name: d.name });
    }

    const p = this.P(pl);
    if (this.isCreature(perm)) {
      const mv = parseCost((d && d.cost) || '').mv || 0;
      for (const s of p.field) {
        if (s.uid === perm.uid || isBlanked(this, s)) continue;
        const sf = F(C[s.id]);
        if (sf.l86VirulentEmissary) {
          this.q.push({ pl, src: s, ops: [{ k: 'gain', n: 1 }], name: C[s.id].name });
        }
        if (sf.l86MarwynNurturer && isElf(this, perm)) {
          this.q.push({ pl, src: s, ops: [{ k: 'ctr', w: 'self', n: 1 }], name: C[s.id].name });
        }
        if (sf.l86TocasiaWelcome && mv <= 3 && s.l86TocTurn !== this.s.turn) {
          s.l86TocTurn = this.s.turn;
          this.q.push({ pl, src: s, ops: [{ k: 'draw', n: 1 }], name: C[s.id].name });
        }
      }
    }

    if (this.permanentType(perm, 'land')) {
      for (const s of p.field) {
        if (isBlanked(this, s)) continue;
        const sf = F(C[s.id]);
        if (sf.l86ThranduilLandfall) {
          this.q.push({ pl, src: s, ops: [{ k: 'b2', a: 'token', id: 'token_elf_11_g', n: 1 }], name: C[s.id].name });
        }
        if (sf.l86BoughsideLandfall) {
          this.q.push({ pl, src: s, ops: [{ k: 'pump', w: 'self', p: 2, t: 2 }], name: C[s.id].name });
        }
      }
    }
    return perm;
  };

  P.die = function (list) {
    const snap = (list || []).map(c => this.current(c)).filter(Boolean).map(c => ({
      uid: c.uid,
      id: c.id,
      pl: c.pl,
      blanked: isBlanked(this, c),
      champExiled: c.l86ChampExiled || null
    }));
    const r = B.die.apply(this, arguments);
    for (const s of snap) {
      if (this.find(s.uid)) continue;
      if (s.champExiled) returnChampionsExile86(this, { id: s.id, l86ChampExiled: s.champExiled });
      if (!s.blanked && F(C[s.id]).l86LookoutRecruit) {
        this.q.push({ pl: s.pl, src: { uid: s.uid, id: s.id }, ops: [{ k: 'mech', a: 'l86LookoutRecruit' }], name: C[s.id].name });
      }
    }
    return r;
  };

  P.bounce = function (c) {
    const cur = this.current(c);
    const champ = cur && cur.l86ChampExiled ? { id: cur.id, l86ChampExiled: cur.l86ChampExiled } : null;
    const r = B.bounce.apply(this, arguments);
    if (cur && !this.find(cur.uid) && champ) returnChampionsExile86(this, champ);
    return r;
  };

  P.exilePermanent = function (c, src) {
    const cur = this.current(c);
    const champ = cur && cur.l86ChampExiled ? { id: cur.id, l86ChampExiled: cur.l86ChampExiled } : null;
    const r = B.exilePermanent.apply(this, arguments);
    if (cur && !this.find(cur.uid) && champ) returnChampionsExile86(this, champ);
    return r;
  };

  /* ── 4. Lanzamiento posterior: Topiary Lecturer, Legolas Master Archer, Boromir ── */
  P.afterCast = function (pl, a) {
    const r = B.afterCast.apply(this, arguments);
    if (!a || !a.card) return r;
    const spent = a.l86ManaSpent || 0;
    const p = this.P(pl);
    for (const c of p.field) {
      if (c.uid === a.card.uid || isBlanked(this, c)) continue;
      const cf = F(C[c.id]);
      if (cf.l86Increment) {
        const st = this.stats(c);
        if (spent > st.p || spent > st.t) {
          this.q.push({ pl, src: c, ops: [{ k: 'ctr', w: 'self', n: 1 }], name: C[c.id].name });
        }
      }
      if (cf.l86LegolasMaster && Array.isArray(a.targets)) {
        if (a.targets.includes(c.uid)) {
          this.q.push({ pl, src: c, ops: [{ k: 'ctr', w: 'self', n: 1 }], name: C[c.id].name });
        }
        const hitOppCrit = a.targets.some(u => {
          const tc = typeof u === 'number' ? this.find(u) : null;
          return tc && tc.pl !== pl && this.isCreature(tc);
        });
        if (hitOppCrit) {
          this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l86LegolasShoot' }], name: C[c.id].name });
        }
      }
    }

    if (spent === 0 && !a.b2copy) {
      const opp = 1 - pl;
      for (const bor of this.P(opp).field) {
        if (F(C[bor.id]).l86BoromirWarden && !isBlanked(this, bor)) {
          this.q.push({ pl: opp, src: bor, ops: [{ k: 'mech', a: 'l86BoromirCounter', spellUid: a.card.uid }], name: C[bor.id].name });
        }
      }
    }
    return r;
  };

  /* ── 5. Combate: Maester Seymour, Sokka, Emeritus, Andúril, Hero of Bladehold, Vinebred, Legolas Greenleaf ── */
  P.beginCombat = function (pl) {
    const ok = B.beginCombat.apply(this, arguments);
    if (!ok) return ok;
    for (const c of this.P(pl).field) {
      if (F(C[c.id]).l86Seymour && !isBlanked(this, c)) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l86SeymourCombat' }], name: C[c.id].name });
      }
    }
    this.flush();
    return ok;
  };

  P.emit = function (e) {
    const r = B.emit.apply(this, arguments);
    if (e && e.t === 'attack' && e.pl != null && Array.isArray(e.uids) && e.uids.length) {
      const pl = e.pl;
      const atks = e.uids.map(u => this.find(u)).filter(Boolean);
      const at = this.s.l86AttackedTurn || (this.s.l86AttackedTurn = {});
      at[this.s.turn] = pl;

      for (const a of atks) {
        const af = F(C[a.id]);
        if (af.l86Sokka && atks.length >= 2 && !isBlanked(this, a)) {
          this.q.push({ pl, src: a, ops: [{ k: 'draw', n: 1 }], name: C[a.id].name });
        }
        if (af.l86EmeritusAbund && !isBlanked(this, a) && this.lands(pl).length >= 8 && !a.prepared) {
          this.q.push({ pl, src: a, ops: [{ k: 'mech', a: 'l86EmeritusPrep' }], name: C[a.id].name });
        }
      }

      for (const eq of this.P(pl).field) {
        if (!F(C[eq.id]).l86Anduril || isBlanked(this, eq) || !eq.attached) continue;
        const host = this.find(eq.attached.uid);
        if (host && atks.some(x => x.uid === host.uid)) {
          this.q.push({ pl, src: eq, ops: [{ k: 'mech', a: 'l86AndurilAtk', hostUid: host.uid }], name: C[eq.id].name });
        }
      }
    }
    return r;
  };

  P.declareBlockers = function (i, map) {
    const s = this.s;
    if (s.phase === 'combat' && s.step === 'block' && i === 1 - s.active && !s.pending) {
      const blockedAtkOf = {};
      for (const [k, bs] of Object.entries(map || {})) {
        if (!Array.isArray(bs) || !bs.length) continue;
        for (const bu of bs) blockedAtkOf[bu] = +k;
      }
      for (const au of s.attackers || []) {
        const a = this.find(au);
        if (!a || !F(C[a.id]).l86MustBeBlocked || isBlanked(this, a)) continue;
        if ((map && map[au] && map[au].length)) continue;
        for (const b of this.creatures(i)) {
          if (b.tapped || this.kw(b, 'decay') || !this.canBlock(b, a)) continue;
          const prevAtkUid = blockedAtkOf[b.uid];
          const prevAtk = prevAtkUid != null ? this.find(prevAtkUid) : null;
          if (!prevAtk || !F(C[prevAtk.id]).l86MustBeBlocked || isBlanked(this, prevAtk)) {
            return false;
          }
        }
      }
    }
    return B.declareBlockers.apply(this, arguments);
  };

  P.canBlock = function (b, a) {
    if (!B.canBlock.apply(this, arguments)) return false;
    if (a && F(C[a.id]).l86LegolasGreenleaf && !isBlanked(this, a) && this.stats(b).p <= 2) return false;
    return true;
  };

  /* ── 6. Estadísticas, Hexproof de Marwyn, Fuentes de Maná y Top-deck de Realmwalker ── */
  P.stats = function (c) {
    const st = B.stats.apply(this, arguments);
    if (!c || c.pl == null || !this.isCreature(c)) return st;
    let bonus = 0;
    for (const p of this.s.players) {
      if (p !== this.P(c.pl)) continue;
      for (const b of p.field) {
        if (F(C[b.id]).l86PatchworkBanner && !isBlanked(this, b) && b.chosenType && this.hasType(c, b.chosenType)) {
          bonus++;
        }
      }
    }
    return bonus ? { p: st.p + bonus, t: st.t + bonus } : st;
  };

  P.kw = function (c, k) {
    if (k === 'hexproof' && c && c.pl != null && this.permanentType && this.permanentType(c, 'land')) {
      const p = this.P(c.pl);
      if (p && p.field.some(m => F(C[m.id]).l86MarwynPreserver && !isBlanked(this, m))) return true;
    }
    return B.kw.apply(this, arguments);
  };

  P.manaSources = function (pl, costObj) {
    let list = B.manaSources ? B.manaSources.apply(this, arguments) : [];
    if (!Array.isArray(list)) return list;
    list = list.slice();
    const p = this.P(pl);
    if (!p) return list;

    for (const c of p.field) {
      if (isBlanked(this, c) || c.tapped || (this.isCreature(c) && c.sick && !this.kw(c, 'haste'))) continue;
      const cf = F(C[c.id]);
      if (cf.l86ElvishArchdruid) {
        const elves = p.field.filter(x => this.hasType(x, 'Elfo')).length;
        if (elves > 0) {
          const ex = list.find(x => x.uid === c.uid);
          if (ex) { ex.colors = 'V'; ex.n = elves; }
          else list.push({ uid: c.uid, c, colors: 'V', n: elves });
        }
      }
      if (cf.l86PowerManaV) {
        const pw = this.stats(c).p;
        if (pw > 0) {
          const ex = list.find(x => x.uid === c.uid);
          if (ex) { ex.colors = 'V'; ex.n = pw; }
          else list.push({ uid: c.uid, c, colors: 'V', n: pw });
        }
      }
    }
    return list;
  };

  function realmwalkerCanCastTop86(g, pl, uid) {
    const p = g.P(pl);
    if (!p || !p.lib.length || p.lib[0].uid !== uid) return false;
    const card = p.lib[0], d = C[card.id];
    if (!d || d.type !== 'creature') return false;
    const matching = p.field.some(rw =>
      F(C[rw.id]).l86Realmwalker && !isBlanked(g, rw) && rw.chosenType &&
      (g.cardHasType ? g.cardHasType(pl, d, rw.chosenType) : MR.hasSubtype(d, rw.chosenType))
    );
    if (!matching) return false;
    const canTiming = (d.kw || []).includes('flash') ? g.canInstant(pl) : g.canAct(pl);
    if (!canTiming) return false;
    if (g.specs(d).length && !g.optionalTargets(d) && !g.legal(pl, d, 0, []).length) return false;
    return g.payment(pl, g.spellCost(pl, d, { zone: 'library', targets: [] })) !== null;
  }

  P.canExternal = function (pl, uid, zone) {
    if (B.canExternal && B.canExternal.apply(this, arguments)) return true;
    if (zone === 'library') return realmwalkerCanCastTop86(this, pl, uid);
    return false;
  };

  P.castExternal = function (pl, uid, zone) {
    if (B.canExternal && B.canExternal.apply(this, arguments)) return B.castExternal.apply(this, arguments);
    if (zone === 'library' && realmwalkerCanCastTop86(this, pl, uid)) {
      return this.launch(pl, { card: this.P(pl).lib[0], zone: 'library', targets: [] });
    }
    return false;
  };

  /* ── 7. Habilidades activadas (Marwyn Preserver, Maester Seymour, Lake-town, Boromir, guardas blanked) ── */
  P.abilities = function (c) {
    const list = (B.abilities ? B.abilities.apply(this, arguments) : []).slice();
    if (!c || !C[c.id]) return list;
    const f = F(C[c.id]);
    if (f.l86MarwynPreserver) {
      list.push({ kind: 'l86_marwyn_land', cost: { g: 2, c: [] }, label: '{2}: devolver tierra del cementerio a la mano' });
    }
    if (f.l86Seymour) {
      list.push({ kind: 'l86_seymour_monstrous', cost: { g: 3, c: ['V', 'V'] }, label: '{3}{V}{V}: Monstruosidad X' });
    }
    if (f.l86LakeTown) {
      list.push({ kind: 'l86_laketown', cost: { g: 2, c: ['S', 'M'] }, tap: true, sorcery: true, label: '{2}{S}{M}, {T}, sacrificar: +1/+1×2 a Humano' });
    }
    if (f.l86BoromirWarden) {
      list.push({ kind: 'l86_boromir_sac', cost: { g: 0, c: [] }, label: 'Sacrificar a Boromir: indestructible y El Anillo te tienta' });
    }
    return list;
  };

  P.abilityOK = function (c, a, k) {
    if (c && a) {
      const f = F(C[c.id]);
      if (isBlanked(this, c) && (f.l86BlankedAct || f.l86EmeritusAbund || f.l86PreparedGuard ||
          ['l86_marwyn_land', 'l86_seymour_monstrous', 'l86_laketown', 'l86_boromir_sac'].includes(a.kind))) {
        return false;
      }
      if (a.kind === 'prepared' && f.l86EmeritusAbund) {
        if (!this.P(c.pl).grave.length) return false;
      }
      if (a.kind === 'prepared' && f.l86PreparedGuard) {
        if (!this.legal(c.pl, { tg: 'c' }, 0, []).length) return false;
      }
      if (a.kind === 'l86_marwyn_land') {
        return this.canInstant(c.pl) && this.P(c.pl).grave.some(x => C[x.id] && C[x.id].type === 'land') &&
          this.payment(c.pl, a.cost) !== null;
      }
      if (a.kind === 'l86_seymour_monstrous') {
        return !c.l86Monstrous && this.canInstant(c.pl) && this.payment(c.pl, a.cost) !== null;
      }
      if (a.kind === 'l86_laketown') {
        const humans = this.legal(c.pl, { tg: 'own' }, 0, []).filter(u => {
          const t = this.find(u);
          return t && this.hasType(t, 'Humano');
        });
        return !c.tapped && this.canAct(c.pl) && humans.length > 0 && this.payment(c.pl, a.cost) !== null;
      }
      if (a.kind === 'l86_boromir_sac') {
        return this.canInstant(c.pl);
      }
    }
    return B.abilityOK ? B.abilityOK.apply(this, arguments) : false;
  };

  P.useAbility = function (pl, ref, k, target) {
    const c = typeof ref === 'number' ? this.find(ref) : this.current(ref);
    const list = c ? this.abilities(c) : [];
    const a = list[k];
    if (!c || !a || !this.abilityOK(c, a, k)) return B.useAbility.apply(this, arguments);

    if (a.kind === 'l86_marwyn_land') {
      if (!this.pay(pl, a.cost)) return false;
      const lands = this.P(pl).grave.filter(x => C[x.id] && C[x.id].type === 'land');
      this.ask(pl, 'Marwyn, the Preserver', 'Elige la carta de tierra del cementerio que pasará a tu mano.', { kind: 'l86_marwyn_grave_pick' },
        lands.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 10 }))
      );
      return true;
    }

    if (a.kind === 'l86_seymour_monstrous') {
      if (!this.pay(pl, a.cost)) return false;
      if (!c.l86Monstrous) {
        const x = this.creatures(pl).reduce((sum, cr) => sum + countAllCounters86(cr), 0);
        c.l86Monstrous = true;
        if (x > 0) this.addCounters(c, x);
      }
      this.flush();
      return true;
    }

    if (a.kind === 'l86_laketown') {
      if (!this.pay(pl, a.cost)) return false;
      c.tapped = true;
      this.emit({ t: 'tap', uid: c.uid });
      (this.sacrifice ? this.sacrifice([c]) : this.die([c]));
      const humans = this.legal(pl, { tg: 'own' }, 0, []).filter(u => {
        const t = this.find(u);
        return t && this.hasType(t, 'Humano');
      });
      if (humans.length) {
        this.ask(pl, 'Lake-town · objetivo', 'Elige el Humano objetivo que controlas para poner dos contadores +1/+1.', { kind: 'l86_laketown_tg' },
          humans.map(u => {
            const hc = this.find(u);
            return { label: C[hc.id].name, id: hc.id, value: hc.uid, score: 10 + this.stats(hc).p };
          })
        );
      }
      this.flush();
      return true;
    }

    if (a.kind === 'l86_boromir_sac') {
      (this.sacrifice ? this.sacrifice([c]) : this.die([c]));
      for (const cr of this.creatures(pl)) {
        cr.tkw = cr.tkw || [];
        if (!cr.tkw.includes('indestructible')) cr.tkw.push('indestructible');
      }
      if (AV.tempt) AV.tempt.call(this, {}, { pl, src: c, targets: [] }, pl);
      this.flush();
      return true;
    }

    return B.useAbility.apply(this, arguments);
  };

  /* ── 8. Toxico / Veneno (Ácaro Pirexiano) ── */
  P.damageToPlayer = function (targetPl, amt, fromPl, src) {
    const r = B.damageToPlayer.apply(this, arguments);
    if (this._b2Combat && r > 0 && src && C[src.id] && !isBlanked(this, src)) {
      const tox = F(C[src.id]).toxic || 0;
      if (tox > 0) {
        const tp = this.P(targetPl);
        tp.poison = (tp.poison || 0) + tox;
        this.emit({ t: 'poison', pl: targetPl, n: tox });
      }
    }
    return r;
  };

  P.sba = function () {
    const r = B.sba.apply(this, arguments);
    if (this.s.winner === null) {
      for (const pl of [0, 1]) {
        if ((this.P(pl).poison || 0) >= 10) {
          this.finish(1 - pl, 'Derrota por veneno (10 contadores).');
          break;
        }
      }
    }
    return r;
  };

  /* ── 9. Paso final: Faramir diferido, Keeper of the Accord y Dawn of a New Age ── */
  if (Array.isArray(MR.END_STAGES)) {
    MR.END_STAGES.push({
      id: 'l86-end',
      order: 15,
      run: function (i) {
        const attacked = !!(this.s.l86AttackedTurn && this.s.l86AttackedTurn[this.s.turn] === i);
        if (Array.isArray(this.s.l86FaramirDelayed)) {
          const rest = [];
          for (const d of this.s.l86FaramirDelayed) {
            if (d.targetOpp === i) {
              if (!attacked) this.draw(d.ownerPl, 1);
              else this.createTokens(d.ownerPl, 'b2t_soldier', 3);
            } else {
              rest.push(d);
            }
          }
          this.s.l86FaramirDelayed = rest;
        }

        for (const far of this.P(i).field) {
          if (F(C[far.id]).l86FaramirIthilien && !isBlanked(this, far)) {
            this.s.l86FaramirDelayed = this.s.l86FaramirDelayed || [];
            this.s.l86FaramirDelayed.push({ ownerPl: i, targetOpp: 1 - i });
          }
        }

        for (const dn of this.P(i).field.slice()) {
          if (!F(C[dn.id]).l86DawnNewAge || isBlanked(this, dn)) continue;
          if ((dn.c35Hope || 0) > 0) {
            dn.c35Hope--;
            this.draw(i, 1);
          }
          if ((dn.c35Hope || 0) <= 0) {
            (this.sacrifice ? this.sacrifice([dn]) : this.die([dn]));
            this.gain(i, 4);
          }
        }

        const opp = 1 - i;
        for (const ka of this.P(opp).field) {
          if (!F(C[ka.id]).l86KeeperAccord || isBlanked(this, ka)) continue;
          if (this.creatures(i).length > this.creatures(opp).length) {
            this.createTokens(opp, 'bt_soldier', 1);
          }
          if (this.lands(i).length > this.lands(opp).length) {
            this.q.push({ pl: opp, src: ka, ops: [{ k: 'mech', a: 'l86KeeperPlains' }], name: C[ka.id].name });
          }
        }
      }
    });
  }

  /* ── 10. Operaciones AV_OPS de efectos y triggers del lote 086 ── */
  Object.assign(AV, {
    l86ChooseType(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src)) return;
      g.ask(pl, o.title || C[src.id].name, 'Elige un tipo de criatura.', {
        kind: o.field || 'l86_rw_type', src: { uid: src.uid, instance: src.instance }
      }, allCreatureTypes86(g, pl));
    },

    l86VinebredAtk(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src)) return;
      const cands = g.legal(pl, { tg: 'own' }, 0, []).filter(u => {
        const c = g.find(u);
        return c && c.uid !== src.uid && isElf(g, c);
      });
      if (!cands.length) return;
      g.ask(pl, 'Vinebred Brawler · objetivo', 'Elige otro Elfo objetivo que controlas (+2/+1 hasta el final del turno).', {
        kind: 'l86_vinebred_tg', src: { uid: src.uid, instance: src.instance }
      }, cands.map(u => {
        const c = g.find(u);
        return { label: C[c.id].name, id: c.id, value: u, score: 10 + g.stats(c).p };
      }));
    },

    l86GalionAtk(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src)) return;
      const gs = g.stats(src);
      const cands = g.legal(pl, { tg: 'own' }, 0, []).filter(u => u !== src.uid);
      if (!cands.length) return;
      const choices = cands.map(u => {
        const c = g.find(u), os = g.stats(c);
        return {
          label: `${C[c.id].name} (${os.p}/${os.t} -> base ${gs.p}/${gs.t})`,
          id: c.id,
          value: u,
          score: (gs.p + gs.t) - (os.p + os.t)
        };
      });
      choices.push({ label: 'No elegir ninguna', value: null, score: 0 });
      g.ask(pl, 'Galion, Elvenking\'s Butler · objetivo', 'Elige hasta otra criatura objetivo que controlas.', {
        kind: 'l86_galion_tg', src: { uid: src.uid, instance: src.instance }
      }, choices);
    },

    l86SeymourCombat(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src)) return;
      const pw = Math.max(0, g.stats(src).p);
      const cands = g.legal(pl, { tg: 'own' }, 0, []).filter(u => u !== src.uid);
      if (!cands.length) return;
      g.ask(pl, 'Maester Seymour · objetivo', `Elige otra criatura objetivo que controlas (+${pw} contadores +1/+1).`, {
        kind: 'l86_seymour_tg', src: { uid: src.uid, instance: src.instance }
      }, cands.map(u => {
        const c = g.find(u);
        return { label: C[c.id].name, id: c.id, value: u, score: 10 + g.stats(c).p };
      }));
    },

    l86MirkwoodNurturerEtb(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src)) return;
      const cands = g.P(pl).field.filter(c => c.uid !== src.uid && !g.kw(c, 'shroud'));
      if (!cands.length) return;
      const choices = cands.map(c => ({
        label: `Devolver ${C[c.id].name}`,
        id: c.id,
        value: c.uid,
        score: C[c.id].type === 'creature' && (C[c.id].etb || []).length ? 8 : 2
      }));
      choices.push({ label: 'No devolver', value: null, score: 3 });
      g.ask(pl, 'Mirkwood Nurturer', 'Puedes devolver hasta otro permanente objetivo que controlas a la mano.', {
        kind: 'l86_mirkwood_nurturer', src: { uid: src.uid, instance: src.instance }
      }, choices);
    },

    l86SilvanRally(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const milled = g.millCards ? g.millCards(pl, 4) : p.lib.splice(0, 4);
      if (!g.millCards) {
        p.grave.push(...milled);
        g.emit({ t: 'mill', pl, ids: milled.map(x => x.id) });
      }
      const lands = milled.filter(c => C[c.id] && C[c.id].type === 'land');
      if (!lands.length) return;
      const choices = lands.map(c => ({ label: `Poner en mano · ${C[c.id].name}`, id: c.id, value: c.uid, score: 10 }));
      choices.push({ label: 'No elegir más tierras', value: null, score: 0 });
      g.ask(pl, 'Silvan Rally · tierras molidas (0/2)', 'Elige hasta dos cartas de tierra molidas para poner en tu mano.', {
        kind: 'l86_silvan_rally', candUids: lands.map(c => c.uid), picked: 0
      }, choices);
    },

    l86BoughsideEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const top4 = p.lib.splice(0, Math.min(4, p.lib.length));
      if (!top4.length) return;
      const perms = top4.filter(c => isPermCardType(C[c.id]));
      if (!perms.length) {
        g.shuffle(top4);
        p.lib.push(...top4);
        return;
      }
      g.s.l86TempLook = { pl, cards: top4.map(c => ({ uid: c.uid, card: c })) };
      const choices = perms.map(c => ({ label: `Revelar ${C[c.id].name}`, id: c.id, value: c.uid, score: 10 }));
      choices.push({ label: 'No revelar ninguna', value: null, score: 0 });
      g.ask(pl, 'Boughside Wanderers', 'Puedes revelar un permanente de las 4 superiores y ponerlo en tu mano.', {
        kind: 'l86_boughside_pick'
      }, choices);
    },

    l86LegolasShoot(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src)) return;
      const cands = g.legal(pl, { tg: 'c' }, 0, []);
      if (!cands.length) return;
      const choices = cands.map(u => {
        const c = g.find(u);
        return { label: C[c.id].name, id: c.id, value: u, score: c.pl !== pl ? 15 : -10 };
      });
      choices.push({ label: 'No hacer objetivo a ninguna', value: null, score: 0 });
      g.ask(pl, 'Legolas, Master Archer · objetivo', `Elige hasta una criatura objetivo (recibe ${Math.max(0, g.stats(src).p)} de daño).`, {
        kind: 'l86_legolas_tg', src: { uid: src.uid, instance: src.instance }
      }, choices);
    },

    l86Regrowth(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const cands = p.grave.slice();
      if (!cands.length) return;
      g.ask(pl, 'Regrowth', 'Elige la carta objetivo de tu cementerio para devolverla a tu mano.', { kind: 'l86_regrowth_pick' },
        cands.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: 10 }))
      );
    },

    l86ErrandRiderEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      g.draw(pl, 1);
      if (g.s.winner !== null) return;
      const hasLeg = g.creatures(pl).some(c => isLegendaryCrit(g, c));
      if (!hasLeg && p.hand.length) {
        g.ask(pl, 'Errand-Rider of Gondor', 'No controlas una criatura legendaria. Pon una carta de tu mano en el fondo de tu biblioteca.', { kind: 'l86_errand_bottom' },
          p.hand.map(c => ({ label: `Al fondo · ${C[c.id].name}`, id: c.id, value: c.uid, score: -parseCost(C[c.id].cost || '').mv }))
        );
      }
    },

    l86Rejoinder(o, ctx) {
      const g = this, pl = ctx.pl, t = g.find((ctx.targets || [])[0]);
      if (!t) {
        g.draw(pl, 1);
        return;
      }
      g.ask(pl, 'Rejoinder', `Elige si girar o enderezar a ${C[t.id].name}. Luego robas una carta.`, {
        kind: 'l86_rejoinder_mode', uid: t.uid
      }, [
        { label: `Girar a ${C[t.id].name}`, value: 'tap', score: t.pl !== pl && !t.tapped ? 15 : 2 },
        { label: `Enderezar a ${C[t.id].name}`, value: 'untap', score: t.pl === pl && t.tapped ? 15 : 2 },
        { label: 'No cambiar su estado', value: 'noop', score: 0 }
      ]);
    },

    l86LookoutRecruit(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      g.draw(pl, 1);
      if (g.s.winner !== null || !p.hand.length) return;
      g.ask(pl, 'Lake-town Lookout · Reclutar', 'Descarta una carta. Si no es tierra, creas un Humano Soldado 1/1.', { kind: 'l86_recruit_discard' },
        p.hand.map(c => ({ label: `Descartar · ${C[c.id].name}`, id: c.id, value: c.uid, score: C[c.id].type !== 'land' ? 10 : 2 }))
      );
    },

    l86WrathOfGod(o, ctx) {
      const g = this;
      const all = g.creatures(0).concat(g.creatures(1));
      if (all.length) g.destroyPermanents(all, true);
    },

    l86HeroBladehold(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (src && isBlanked(g, src)) return;
      const made = g.createTokens(pl, 'bt_soldier', 2) || [];
      g.s.attackers = g.s.attackers || [];
      for (const m of made) {
        m.tapped = true;
        if (!g.s.attackers.includes(m.uid)) g.s.attackers.push(m.uid);
      }
      for (const u of g.s.attackers) {
        const c = g.find(u);
        if (c && c.pl === pl && (!src || c.uid !== src.uid)) {
          g.op({ k: 'pump', w: 't', p: 1, t: 0 }, { pl, src, targets: [c.uid] });
        }
      }
    },

    l86AndurilAtk(o, ctx) {
      const g = this, pl = ctx.pl, eq = ctx.src && g.current(ctx.src);
      if (eq && isBlanked(g, eq)) return;
      const host = o.hostUid != null ? g.find(o.hostUid) : (eq && eq.attached ? g.find(eq.attached.uid) : null);
      const made = g.createTokens(pl, 'tok_spirit_11_w', 2) || [];
      const isLeg = !!(host && isLegendaryCrit(g, host));
      for (const m of made) {
        m.tapped = true;
        if (isLeg) {
          g.s.attackers = g.s.attackers || [];
          if (!g.s.attackers.includes(m.uid)) g.s.attackers.push(m.uid);
        }
      }
    },

    l86KeeperPlains(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const plains = p.lib.filter(c => isBasicPlains(C[c.id]));
      const choices = plains.map(c => ({ label: `Poner ${C[c.id].name} girada`, id: c.id, value: c.uid, score: 15 }));
      choices.push({ label: 'No buscar tierra', value: null, score: 0 });
      g.ask(pl, 'Keeper of the Accord', 'Puedes buscar una carta de Llanura básica, ponerla en el campo girada y barajar.', { kind: 'l86_keeper_plains' }, choices);
    },

    l86WhiteSunTwilight(o, ctx) {
      const g = this, pl = ctx.pl, x = Math.max(0, ctx.x || 0);
      if (x > 0) g.gain(pl, x);
      const made = x > 0 ? (g.createTokens(pl, 'mox41_tok_mite11', Math.min(24, x)) || []) : [];
      if (x >= 5) {
        const keep = new Set(made.map(m => m.uid));
        const others = g.creatures(0).concat(g.creatures(1)).filter(c => !keep.has(c.uid));
        if (others.length) g.destroyPermanents(others, false);
      }
    },

    l86BoromirCounter(o, ctx) {
      const g = this;
      const sp = (g.s.stack || []).find(s => s.card && s.card.uid === o.spellUid);
      if (sp) g.counterSpell(sp);
    },

    l86EmeritusPrep(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
      if (!src || isBlanked(g, src) || g.lands(pl).length < 8) return;
      src.prepared = true;
      g.log('Emeritus of Abundance queda preparado.');
    }
  });

  /* ── 11. Resolución de elecciones pendientes L86 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind || '').startsWith('l86_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices && q.choices[index];
    if (!Number.isInteger(index) || !ch || ch.disabled) return false;
    const a = q.action, v = ch.value, pl = q.pl, p = this.P(pl);
    this.s.pending = null;

    switch (a.kind) {
      case 'l86_champions_exile': {
        if (!v) break;
        const cast = a.a;
        cast.l86ChampPaid = true;
        cast.l86ChampPick = v;
        this.launch(pl, cast);
        return true;
      }
      case 'l86_rw_type':
      case 'l86_pb_type': {
        const src = a.src && this.current(a.src);
        if (src) src.chosenType = v;
        break;
      }
      case 'l86_vinebred_tg': {
        const t = v != null ? this.find(v) : null;
        if (t) this.op({ k: 'pump', w: 't', p: 2, t: 1 }, { pl, src: this.current(a.src), targets: [t.uid] });
        break;
      }
      case 'l86_galion_tg': {
        const src = a.src && this.current(a.src);
        const t = v != null ? this.find(v) : null;
        if (src && t) {
          const gs = this.stats(src);
          t.baseUntil = { p: gs.p, t: gs.t };
        }
        break;
      }
      case 'l86_seymour_tg': {
        const src = a.src && this.current(a.src);
        const t = v != null ? this.find(v) : null;
        if (src && t) {
          const pw = Math.max(0, this.stats(src).p);
          if (pw > 0) this.addCounters(t, pw);
        }
        break;
      }
      case 'l86_mirkwood_nurturer': {
        const src = a.src && this.current(a.src);
        const t = v != null ? this.find(v) : null;
        if (t && this.find(t.uid)) {
          this.bounce(t);
          if (!this.find(t.uid) && src && this.find(src.uid)) this.addCounters(src, 1);
        }
        break;
      }
      case 'l86_silvan_rally': {
        if (v != null) {
          const ix = p.grave.findIndex(c => c.uid === v);
          if (ix >= 0) {
            const card = p.grave.splice(ix, 1)[0];
            p.hand.push(card);
            this.emit({ t: 'draw', pl, uid: card.uid, id: card.id });
          }
          const picked = (a.picked || 0) + 1;
          const remUids = (a.candUids || []).filter(u => u !== v && p.grave.some(g => g.uid === u));
          if (picked < 2 && remUids.length) {
            const choices = remUids.map(u => {
              const card = p.grave.find(g => g.uid === u);
              return { label: `Poner en mano · ${C[card.id].name}`, id: card.id, value: u, score: 10 };
            });
            choices.push({ label: 'No elegir más tierras', value: null, score: 0 });
            this.ask(pl, `Silvan Rally · tierras molidas (${picked}/2)`, 'Puedes elegir una segunda tierra molida para tu mano.', {
              kind: 'l86_silvan_rally', candUids: remUids, picked
            }, choices);
            return true;
          }
        }
        break;
      }
      case 'l86_boughside_pick': {
        const box = this.s.l86TempLook;
        delete this.s.l86TempLook;
        if (box && Array.isArray(box.cards)) {
          const cards = box.cards.map(x => x.card);
          let chosen = null;
          if (v != null) {
            const ix = cards.findIndex(c => c.uid === v);
            if (ix >= 0) {
              chosen = cards.splice(ix, 1)[0];
              p.hand.push(chosen);
              this.emit({ t: 'reveal', pl, ids: [chosen.id] });
            }
          }
          this.shuffle(cards);
          p.lib.push(...cards);
        }
        break;
      }
      case 'l86_marwyn_grave_pick': {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.grave.splice(ix, 1)[0];
          p.hand.push(card);
          this.emit({ t: 'draw', pl, uid: card.uid, id: card.id });
        }
        break;
      }
      case 'l86_legolas_tg': {
        const src = a.src && this.current(a.src);
        const t = v != null ? this.find(v) : null;
        if (src && t) {
          const pw = Math.max(0, this.stats(src).p);
          if (pw > 0) this.hurt(t, pw, false, pl, src);
        }
        break;
      }
      case 'l86_regrowth_pick': {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.grave.splice(ix, 1)[0];
          p.hand.push(card);
          this.emit({ t: 'draw', pl, uid: card.uid, id: card.id });
        }
        break;
      }
      case 'l86_errand_bottom': {
        const ix = p.hand.findIndex(x => x.uid === v);
        if (ix >= 0) p.lib.push(p.hand.splice(ix, 1)[0]);
        break;
      }
      case 'l86_rejoinder_mode': {
        const t = a.uid != null ? this.find(a.uid) : null;
        if (t) {
          if (v === 'tap' && !t.tapped) { t.tapped = true; this.emit({ t: 'tap', uid: t.uid }); }
          else if (v === 'untap' && t.tapped) { t.tapped = false; this.emit({ t: 'untap', uid: t.uid }); }
        }
        this.draw(pl, 1);
        break;
      }
      case 'l86_laketown_tg': {
        const t = v != null ? this.find(v) : null;
        if (t) this.addCounters(t, 2);
        break;
      }
      case 'l86_recruit_discard': {
        const card = p.hand.find(x => x.uid === v);
        if (card) {
          const cid = card.id;
          if (this.discard(pl, card.uid, true) && C[cid] && C[cid].type !== 'land') {
            this.createTokens(pl, 'b2t_soldier', 1);
          }
        }
        break;
      }
      case 'l86_keeper_plains': {
        if (v != null) {
          const ix = p.lib.findIndex(x => x.uid === v);
          if (ix >= 0) this.enter(pl, p.lib.splice(ix, 1)[0], { tapped: true });
        }
        this.shuffle(p.lib);
        break;
      }
    }

    this.runStack();
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
