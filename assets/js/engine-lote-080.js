/* Reglas de motor para el Lote v0.2.80 (primeras 25 cartas de C12: Thorin).
 * Estado 100 % serializable en JSON y compatibilidad con partidas guardadas. */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const F = d => (MR.fxData ? MR.fxData(d) : (d && (d.mech || d.b2)) || {});

  const HOOKS = [
    'legal', 'stats', 'noUntap', 'abilityTargets', 'abilityCost', 'abilityOK', 'useAbility',
    'sba', 'afterCast', 'resolve', 'enter', 'die', 'declareAttackers', 'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  function isBlanked80(g, c) {
    return !!(c && g.blanked && g.blanked(c));
  }

  function isEquipCard80(d) {
    return !!(d && (MR.hasSubtype(d, 'Equipo') || MR.hasSubtype(d, 'Equipment') || (d.mech && d.mech.equip) || (d.b2 && d.b2.equip) || (d.b1 && d.b1.equip) || (d.col && d.col.equip)));
  }

  function isAuraCard80(d) {
    return !!(d && (MR.hasSubtype(d, 'Aura') || (d.mech && d.mech.aura) || (d.b2 && d.b2.aura) || (d.b1 && d.b1.auraStats) || (d.col && d.col.aura)));
  }

  function isVehicleCard80(d) {
    return !!(d && (MR.hasSubtype(d, 'Vehículo') || MR.hasSubtype(d, 'Vehicle') || (d.mech && d.mech.crew != null) || (d.col && d.col.crew != null)));
  }

  function isEnchantedOrEquipped80(g, c) {
    if (!c) return false;
    for (const p of g.s.players) {
      for (const perm of p.field) {
        if (perm.attached && perm.attached.uid === c.uid && (!perm.attached.instance || perm.attached.instance === c.instance)) {
          const pd = C[perm.id];
          if (isEquipCard80(pd) || isAuraCard80(pd)) return true;
        }
        if (perm.bestowedOn && perm.bestowedOn.uid === c.uid && (!perm.bestowedOn.instance || perm.bestowedOn.instance === c.instance)) {
          return true;
        }
      }
    }
    return false;
  }

  function updateEnduringStory80(g, pl) {
    const p = g.P(pl);
    if (!p || p.l80EnduringStory) return !!p && !!p.l80EnduringStory;
    const hasStoriedSource = p.field.some(x => F(C[x.id]).l80Storied && !isBlanked80(g, x));
    if (!hasStoriedSource) return false;
    const storiedCount = p.field.filter(x => {
      const d = C[x.id];
      return g.permanentType(x, 'artifact') || (d && d.legendary && !x.notLegendary) || (d && (MR.hasSubtype(d, 'Saga') || (d.types || []).includes('Saga')));
    }).length;
    if (storiedCount >= 3) {
      p.l80EnduringStory = true;
      g.log(g.who(pl) + ' consigue una historia perdurable (Storied).');
      return true;
    }
    return false;
  }

  function isDwarfTriggerSource80(g, pl, src) {
    if (!src) return false;
    const live = src.uid != null ? g.find(src.uid) : null;
    if (live) {
      return live.pl === pl && g.hasType(live, 'Enano');
    }
    if (src.l80IsDwarf && (src.pl == null || src.pl === pl)) return true;
    const d = src.id && C[src.id];
    if (!d) return false;
    return (src.pl == null || src.pl === pl) && (g.cardHasType ? g.cardHasType(pl, d, 'Enano') : MR.hasSubtype(d, 'Enano'));
  }

  function cloneQueueItem80(item) {
    const out = Object.assign({}, item, {
      l80BifurCopy: true,
      ops: item.ops ? JSON.parse(JSON.stringify(item.ops)) : []
    });
    if (item.targets) out.targets = item.targets.slice();
    if (item.it) out.it = JSON.parse(JSON.stringify(item.it));
    if (item.src) out.src = Object.assign({}, item.src);
    return out;
  }

  function doubleDwarfTriggers80(g, qBefore) {
    if (!g.q || g.q.length <= qBefore) return;
    const added = g.q.slice(qBefore);
    const extras = [];
    for (const item of added) {
      if (!item || item.l80BifurCopy || !item.src || item.pl == null) continue;
      updateEnduringStory80(g, item.pl);
      if (!g.P(item.pl).l80EnduringStory) continue;
      if (!isDwarfTriggerSource80(g, item.pl, item.src)) continue;
      const bifurs = g.P(item.pl).field.filter(c => F(C[c.id]).l80Bifur && !isBlanked80(g, c)).length;
      for (let k = 0; k < bifurs; k++) {
        extras.push(cloneQueueItem80(item));
      }
    }
    if (extras.length) g.q.push(...extras);
  }

  function fireStormKilnCopy80(g, pl, count) {
    if (!(count > 0)) return;
    const qBefore = g.q.length;
    const artists = g.P(pl).field.filter(c => c.id === 'b1_soc_255' && !isBlanked80(g, c));
    for (const sk of artists) {
      for (let i = 0; i < count; i++) {
        g.q.push({
          pl,
          src: { uid: sk.uid, id: sk.id, instance: sk.instance, pl },
          ops: [{ k: 'token', id: 'ct_treasure', n: 1 }],
          name: C[sk.id].name
        });
      }
    }
    doubleDwarfTriggers80(g, qBefore);
  }

  function hasActiveBruenor80(g, pl) {
    const p = g.P(pl);
    if (!p || p.l80BruenorEquipTurn === g.s.turn) return false;
    return p.field.some(x => F(C[x.id]).l80Bruenor && !isBlanked80(g, x));
  }

  /* ── 1. Objetivo 'own_artifact_creature' (Concerted Care // Bofur) ── */
  P.legal = function (pl, d, slot, chosen) {
    const raw = this.specs(d)[slot];
    const sp = typeof raw === 'string' ? { s: raw } : raw;
    if (sp && sp.s === 'own_artifact_creature') {
      return this.P(pl).field
        .filter(c => (this.permanentType(c, 'artifact') || this.isCreature(c)) && !this.kw(c, 'shroud'))
        .map(c => c.uid);
    }
    return B.legal.apply(this, arguments);
  };

  /* ── 2. Bruenor Battlehammer: +2/+0 por cada Equipo anexado (respeta blanked) ── */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c || !this.isCreature(c)) return s;
    const bruenors = this.P(c.pl).field.filter(p => F(C[p.id]).l80Bruenor && !isBlanked80(this, p)).length;
    if (bruenors > 0) {
      const att = this.attachedTo ? this.attachedTo(c) : [];
      const eqCnt = att.filter(a => isEquipCard80(C[a.id])).length;
      if (eqCnt > 0) s.p += eqCnt * 2 * bruenors;
    }
    return s;
  };

  /* ── 3. Bombur, Gentle Dreamer: no se endereza sin historia perdurable (respeta blanked) ── */
  P.noUntap = function (c) {
    if (c && C[c.id] && F(C[c.id]).l80Bombur && !isBlanked80(this, c)) {
      if (!updateEnduringStory80(this, c.pl)) return true;
    }
    return B.noUntap ? B.noUntap.apply(this, arguments) : false;
  };

  /* ── 4. Iron Hills (objetivo Enano + blanked), Dwarven Mauler (blanked) y Bruenor (primer equipar {0}) ── */
  P.abilityTargets = function (c, a) {
    if (c && a && a.l80IronHills) {
      return this.creatures(c.pl)
        .filter(x => this.hasType(x, 'Enano') && !this.kw(x, 'shroud'))
        .map(x => x.uid);
    }
    return B.abilityTargets.apply(this, arguments);
  };

  P.abilityCost = function (c, a) {
    const cost = B.abilityCost.apply(this, arguments);
    if (!c || !a || !a.mechEquip) return cost;
    if (this._equipTarget != null) {
      const t = this.find(this._equipTarget);
      if (t && isBlanked80(this, t)) {
        const rawRed = (C[t.id] && ((C[t.id].mech && C[t.id].mech.equipReduction) || (C[t.id].b1 && C[t.id].b1.equipReduction))) || 0;
        if (rawRed > 0) {
          const maxG = (a.cost && a.cost.g) != null ? a.cost.g : cost.g + rawRed;
          cost.g = Math.min(maxG, cost.g + rawRed);
        }
      }
    }
    if (hasActiveBruenor80(this, c.pl)) {
      cost.g = 0;
      cost.c = [];
    }
    return cost;
  };

  P.abilityOK = function (c, a, k) {
    if (c && a && a.l80IronHills && isBlanked80(this, c)) return false;
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k, target) {
    const c = this.current(ref);
    const a = c && this.abilities(c)[k];
    const bruenorFreeNow = !!(c && a && a.mechEquip && target != null && hasActiveBruenor80(this, pl));
    const ok = B.useAbility.apply(this, arguments);
    if (ok && bruenorFreeNow && !this.s.pending) {
      this.P(pl).l80BruenorEquipTurn = this.s.turn;
    }
    return ok;
  };

  /* ── 5. SBA: actualiza estado Storied de ambos jugadores ── */
  P.sba = function () {
    updateEnduringStory80(this, 0);
    updateEnduringStory80(this, 1);
    return B.sba.apply(this, arguments);
  };

  /* ── 6. afterCast: Sram (solo Aura/Equipo/Vehículo en cola) + duplicación de Bifur ── */
  P.afterCast = function (pl, a) {
    const qBefore = this.q.length;
    B.afterCast.apply(this, arguments);
    if (a && a.card && !a.l79Copy && !a.b2copy) {
      const d = C[a.card.id];
      if (d && (isAuraCard80(d) || isEquipCard80(d) || isVehicleCard80(d))) {
        for (const s of this.P(pl).field) {
          if (s.uid !== a.card.uid && F(C[s.id]).l80Sram && !isBlanked80(this, s)) {
            this.q.push({ pl, src: s, ops: [{ k: 'draw', n: 1 }], name: C[s.id].name });
          }
        }
      }
    }
    doubleDwarfTriggers80(this, qBefore);
  };

  /* ── 7. resolve: Storm-Kiln Artist Magecraft también dispara al copiar instantáneos/conjuros ── */
  P.resolve = function (t) {
    const copyN = (t && t.spell && t.src && t.src.b2copies) ? t.src.b2copies : 0;
    const isInstSorc = !!(t && t.src && C[t.src.id] && ['instant', 'sorcery'].includes(C[t.src.id].type));
    const r = B.resolve.apply(this, arguments);
    if (copyN > 0 && isInstSorc) {
      fireStormKilnCopy80(this, t.pl, copyN);
    }
    return r;
  };

  /* ── 8. enter: Storied, Giott (Enano/Equipo), Masterwork of Ingenuity, duplicación Bifur ── */
  P.enter = function (pl, card, opt) {
    const qBefore = this.q.length;
    const c = B.enter.apply(this, arguments);
    if (!c) return c;

    updateEnduringStory80(this, pl);
    const d = C[c.id];

    // Giott, King of the Dwarves (al entrar Giott, otro Enano o un Equipo propio)
    if ((this.isCreature(c) && this.hasType(c, 'Enano')) || isEquipCard80(d)) {
      for (const gtt of this.P(pl).field) {
        if (F(C[gtt.id]).l80Giott && !isBlanked80(this, gtt)) {
          this.q.push({ pl, src: gtt, ops: [{ k: 'mech', a: 'l80GiottRummage' }], name: C[gtt.id].name });
        }
      }
    }

    // Masterwork of Ingenuity: entra opcionalmente como copia de cualquier Equipo en campo
    if (F(d).l80Masterwork && !(opt && opt.l80MasterworkDone)) {
      const eqs = this.P(0).field.concat(this.P(1).field).filter(x => x.uid !== c.uid && isEquipCard80(C[x.id]));
      if (eqs.length > 0) {
        this.q.unshift({
          pl,
          src: c,
          ops: [{ k: 'mech', a: 'l80MasterworkChoose', srcUid: c.uid }],
          name: d.name
        });
      }
    }

    doubleDwarfTriggers80(this, qBefore);
    return c;
  };

  /* ── 9. die: Gimli, Counter of Kills (1 daño al controlador de cada criatura rival que muere) + Bifur ── */
  P.die = function (list) {
    const dying = (list || []).filter(c => this.current(c) && this.isCreature(c)).map(c => ({ uid: c.uid, pl: c.pl }));
    const gimlis = [];
    for (const side of [0, 1]) {
      for (const gm of this.P(side).field) {
        if (F(C[gm.id]).l80GimliCounter && !isBlanked80(this, gm)) {
          gimlis.push({
            pl: side,
            lki: {
              uid: gm.uid,
              id: gm.id,
              instance: gm.instance,
              pl: side,
              l80IsDwarf: true,
              dt: this.kw(gm, 'deathtouch'),
              lifelink: this.kw(gm, 'lifelink')
            }
          });
        }
      }
    }
    const qBefore = this.q.length;
    const r = B.die.apply(this, arguments);
    for (const dead of dying) {
      for (const gm of gimlis) {
        if (dead.pl !== gm.pl) {
          this.q.push({
            pl: gm.pl,
            src: gm.lki,
            ops: [{ k: 'mech', a: 'l80GimliPing', targetPl: dead.pl, lki: gm.lki }],
            name: 'Gimli, Counter of Kills'
          });
        }
      }
    }
    doubleDwarfTriggers80(this, qBefore);
    return r;
  };

  /* ── 10. declareAttackers: Reyav, Bifur, Sword of the Animist + duplicación Bifur ── */
  P.declareAttackers = function (pl, uids) {
    const qBefore = this.q.length;
    const r = B.declareAttackers.apply(this, arguments);
    if (!r) return r;
    const atks = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    if (!atks.length) return r;

    const reyavs = this.P(pl).field.filter(x => F(C[x.id]).l80Reyav && !isBlanked80(this, x));
    if (reyavs.length > 0) {
      for (const a of atks) {
        if (!isEnchantedOrEquipped80(this, a)) continue;
        for (const rv of reyavs) {
          this.q.push({
            pl,
            src: rv,
            ops: [{ k: 'mech', a: 'l80ReyavDouble', targetUid: a.uid }],
            name: C[rv.id].name
          });
        }
      }
    }

    for (const b of atks) {
      if (F(C[b.id]).l80Bifur && !isBlanked80(this, b)) {
        this.q.push({
          pl,
          src: b,
          ops: [{ k: 'mech', a: 'l80BifurCounter' }],
          name: C[b.id].name
        });
      }
    }

    for (const sw of this.P(pl).field) {
      if (!F(C[sw.id]).l80SwordAnimist || isBlanked80(this, sw) || !sw.attached) continue;
      const host = this.current(sw.attached);
      if (host && atks.some(a => a.uid === host.uid)) {
        this.q.push({
          pl,
          src: sw,
          ops: [{ k: 'mech', a: 'l80SwordAnimistTrigger' }],
          name: C[sw.id].name
        });
      }
    }

    doubleDwarfTriggers80(this, qBefore);
    if (this.q.length > qBefore) this.flush();
    return r;
  };

  /* ── 11. Operaciones AV_OPS / P.op ── */
  const OPS80 = {
    l80OpenArmory(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const cands = p.lib.filter(c => C[c.id] && (isEquipCard80(C[c.id]) || isAuraCard80(C[c.id])));
      if (!cands.length) {
        if (g.shuffle) g.shuffle(p.lib);
        return;
      }
      if (pl !== 0 || g.P(0).ai) {
        const best = cands.slice().sort((a, b) => (MR.parseCost ? (MR.parseCost(C[b.id].cost || '').mv || 0) : 0) - (MR.parseCost ? (MR.parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        const ix = p.lib.findIndex(x => x.uid === best.uid);
        if (ix >= 0) {
          const picked = p.lib.splice(ix, 1)[0];
          g.emit({ t: 'reveal', pl, ids: [picked.id], reason: 'Open the Armory' });
          p.hand.push(picked);
        }
        if (g.shuffle) g.shuffle(p.lib);
        g.log('Open the Armory revela y busca ' + C[best.id].name + '.');
        return;
      }
      g.ask(
        0,
        'Open the Armory',
        'Puedes buscar un Aura o Equipo en tu biblioteca, revelarlo y ponerlo en tu mano.',
        { kind: 'l80_open_armory', pl },
        cands.map(c => ({
          label: C[c.id].name + ' (' + (C[c.id].cost || '0') + ')',
          id: c.id,
          value: c.uid,
          score: 10
        })).concat([{ label: 'No encontrar · barajar', value: null, score: 0 }])
      );
    },

    l80ReyavDouble(o, ctx) {
      const g = this, t = g.find(o.targetUid);
      if (t && !t.tkw.includes('double')) t.tkw.push('double');
    },

    l80GimlisFury(o, ctx) {
      const g = this, t = g.find((ctx.targets || [])[0]);
      if (!t) return;
      g.op({ k: 'pump', w: 't', p: 3, t: 2 }, { pl: ctx.pl, src: ctx.src, targets: [t.uid] });
      if (C[t.id] && C[t.id].legendary && !t.notLegendary && !t.tkw.includes('trample')) {
        t.tkw.push('trample');
      }
    },

    l80GimliPing(o, ctx) {
      const g = this, pl = ctx.pl;
      const lki = o.lki || {};
      const src = (lki.uid != null && g.find(lki.uid)) || lki;
      const ll = !!(src && (g.find(src.uid) ? g.kw(src, 'lifelink') : lki.lifelink));
      const dealt = g.damageToPlayer(o.targetPl, 1, pl, src) || 0;
      if (ll && dealt > 0) g.gain(pl, dealt);
    },

    l80GiottRummage(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      if (!p.hand.length) return;
      if (pl !== 0 || g.P(0).ai) {
        const sorted = p.hand.slice().sort((a, b) => (MR.parseCost ? (MR.parseCost(C[a.id].cost || '').mv || 0) : 0) - (MR.parseCost ? (MR.parseCost(C[b.id].cost || '').mv || 0) : 0));
        const pick = sorted[0];
        if (pick && g.discard(pl, pick.uid, true)) g.draw(pl, 1);
        return;
      }
      g.ask(
        0,
        'Giott, King of the Dwarves',
        '¿Descartar una carta para robar una carta?',
        { kind: 'l80_giott_rummage', pl },
        p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: 3 }))
          .concat([{ label: 'No descartar', value: null, score: 1 }])
      );
    },

    l80GliderEtb(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked80(g, src)) return;
      const cands = g.creatures(pl).filter(c => !g.kw(c, 'shroud'));
      if (!cands.length) return;
      if (pl !== 0 || g.P(0).ai || cands.length === 1) {
        const best = cands.slice().sort((a, b) => g.stats(b).p - g.stats(a).p)[0];
        src.attached = { uid: best.uid, instance: best.instance };
        return;
      }
      g.ask(
        0,
        C[src.id].name,
        'Elige una criatura objetivo que controlas para anexarle ' + C[src.id].name + '.',
        { kind: 'l80_attach_own', pl, srcUid: src.uid },
        cands.map(c => ({
          label: C[c.id].name + ' (' + g.stats(c).p + '/' + g.stats(c).t + ')',
          id: c.id,
          value: c.uid,
          score: g.stats(c).p
        }))
      );
    },

    l80BifurCounter(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked80(g, src)) return;
      const cands = g.creatures(pl).concat(g.creatures(1 - pl)).filter(c => {
        if (g.kw(c, 'shroud')) return false;
        if (c.pl !== pl && (g.kw(c, 'hexproof') || (g.hexproof && g.hexproof(c)))) return false;
        return true;
      });
      if (!cands.length) return;
      if (pl !== 0 || g.P(0).ai) {
        const best = cands.filter(c => c.pl === pl).sort((a, b) => g.stats(b).p - g.stats(a).p)[0] || cands[0];
        if (best.pl !== pl && g.offerWard && g.wardFor && g.wardFor(pl, best.uid)) {
          g.offerWard(pl, best.uid, {
            kind: 'queuedOps',
            paid: [{ pl, src: ctx.src, ops: [{ k: 'mech', a: 'l80BifurCounterDeal', targetUid: best.uid }], name: 'Bifur, Melodic Rider' }],
            declined: []
          });
        } else {
          g.addCounters(best, 1);
        }
        return;
      }
      g.ask(
        0,
        'Bifur, Melodic Rider',
        'Pon un contador +1/+1 sobre la criatura objetivo.',
        { kind: 'l80_bifur_ctr', pl, src: ctx.src },
        cands.map(c => ({
          label: C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)') + ' ' + g.stats(c).p + '/' + g.stats(c).t,
          id: c.id,
          value: c.uid,
          score: c.pl === pl ? 10 + g.stats(c).p : -5
        }))
      );
    },

    l80BifurCounterDeal(o, ctx) {
      const g = this, t = g.find(o.targetUid);
      if (t) g.addCounters(t, 1);
    },

    l80IronHillsCtr(o, ctx) {
      const g = this, t = g.find((ctx.targets || [])[0]);
      if (t && g.hasType(t, 'Enano')) g.addCounters(t, 2);
    },

    l80ConcertedCare(o, ctx) {
      const g = this, t = g.find((ctx.targets || [])[0]);
      if (!t || t.pl !== ctx.pl) return;
      if (!t.tkw.includes('hexproof')) t.tkw.push('hexproof');
      if (!t.tkw.includes('indestructible')) t.tkw.push('indestructible');
    },

    l80RaggedSpearEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl), src = ctx.src && g.find(ctx.src.uid);
      if ((src && isBlanked80(g, src)) || !p.hand.length) return;
      if (pl !== 0 || g.P(0).ai) {
        const sorted = p.hand.slice().sort((a, b) => (MR.parseCost ? (MR.parseCost(C[a.id].cost || '').mv || 0) : 0) - (MR.parseCost ? (MR.parseCost(C[b.id].cost || '').mv || 0) : 0));
        const pick = sorted[0];
        if (pick && g.discard(pl, pick.uid, true)) g.draw(pl, 2);
        return;
      }
      g.ask(
        0,
        'Ragged Short Spear',
        '¿Descartar una carta para robar dos cartas?',
        { kind: 'l80_ragged_spear', pl },
        p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name + ' -> robar 2', id: c.id, value: c.uid, score: 5 }))
          .concat([{ label: 'No descartar', value: null, score: 1 }])
      );
    },

    l80SwordAnimistTrigger(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked80(g, src)) return;
      const zone = g.basicSearchZone ? g.basicSearchZone(pl) : g.P(pl).lib;
      const basics = zone.filter(c => C[c.id] && C[c.id].basic);
      if (!basics.length) {
        if (g.shuffle) g.shuffle(zone);
        return;
      }
      if (pl !== 0 || g.P(0).ai) {
        const need = g.colorNeeds ? g.colorNeeds(pl) : {};
        const sorted = basics.slice().sort((a, b) => (need[C[b.id].el] || 0) - (need[C[a.id].el] || 0));
        const pick = sorted[0];
        const ix = zone.indexOf(pick);
        if (ix >= 0) {
          zone.splice(ix, 1);
          g.enter(pl, pick, { tapped: true });
        }
        if (g.shuffle) g.shuffle(zone);
        return;
      }
      const seen = new Set();
      const choices = [];
      for (const c of basics) {
        if (seen.has(c.id)) continue;
        seen.add(c.id);
        choices.push({ label: 'Buscar ' + C[c.id].name + ' (entra girada)', id: c.id, value: c.uid, score: 8 });
      }
      choices.push({ label: 'No buscar · barajar', value: null, score: 0 });
      g.ask(
        0,
        'Sword of the Animist',
        'Puedes buscar una carta de tierra básica en tu biblioteca y ponerla en el campo girada.',
        { kind: 'l80_animist_ramp', pl },
        choices
      );
    },

    l80MasterworkChoose(o, ctx) {
      const g = this, pl = ctx.pl, src = g.find(o.srcUid);
      if (!src) return;
      const eqs = g.P(0).field.concat(g.P(1).field).filter(x => x.uid !== src.uid && isEquipCard80(C[x.id]));
      if (!eqs.length) return;
      if (pl !== 0 || g.P(0).ai) {
        const best = eqs.slice().sort((a, b) => (MR.parseCost ? (MR.parseCost(C[b.id].cost || '').mv || 0) : 0) - (MR.parseCost ? (MR.parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        applyMasterworkCopy80(g, pl, src, best);
        return;
      }
      g.ask(
        0,
        'Masterwork of Ingenuity',
        'Puedes hacer que Masterwork of Ingenuity entre como copia de cualquier Equipo en el campo.',
        { kind: 'l80_masterwork_copy', pl, srcUid: src.uid },
        eqs.map(x => ({
          label: 'Copiar ' + C[x.id].name + (x.pl === pl ? ' (tuyo)' : ' (rival)'),
          id: x.id,
          value: x.uid,
          score: 10 + (MR.parseCost ? (MR.parseCost(C[x.id].cost || '').mv || 0) : 0)
        })).concat([{ label: 'No copiar', value: null, score: 0 }])
      );
    }
  };

  function applyMasterworkCopy80(g, pl, src, target) {
    if (!src || !target || !C[target.id]) return;
    src.originalCardId = 'mox41_masterwork_of_ingenuity';
    src.id = target.id;
    const td = C[target.id];
    const qBefore = g.q.length;
    if (Array.isArray(td.etb) && td.etb.length) {
      g.q.push({ pl, src, ops: td.etb, name: td.name });
    }
    const co = F(td);
    if (Array.isArray(co.on)) {
      for (const t of co.on) {
        if (t.when === 'enter') g.q.push({ pl, src, ops: t.ops, name: td.name });
      }
    }
    g.log('Masterwork of Ingenuity entra como copia de ' + td.name + '.');
    doubleDwarfTriggers80(g, qBefore);
  }

  Object.assign(AV, OPS80);

  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && o.a === 'l79MirrorwingResolve') {
      const stackBefore = (this.s.stack || []).length;
      const res = B.op.apply(this, arguments);
      const added = (this.s.stack || []).length - stackBefore;
      if (added > 0 && o.caster != null) {
        fireStormKilnCopy80(this, o.caster, added);
      }
      return res;
    }
    if (o && o.k === 'mech' && OPS80[o.a]) {
      return OPS80[o.a].call(this, o, ctx);
    }
    return B.op.apply(this, arguments);
  };

  /* ── 12. P.chooseExtra: decisiones serializables l80_* ── */
  P.chooseExtra = function (idx, inner) {
    const q = this.s.pending;
    const a = q && q.action;
    if (!a || !String(a.kind || '').startsWith('l80_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices && q.choices[idx];
    if (!ch || ch.disabled) return false;
    const pl = a.pl != null ? a.pl : q.pl;
    const v = ch.value;
    this.s.pending = null;

    if (a.kind === 'l80_open_armory') {
      const p = this.P(pl);
      if (v != null) {
        const ix = p.lib.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const picked = p.lib.splice(ix, 1)[0];
          this.emit({ t: 'reveal', pl, ids: [picked.id], reason: 'Open the Armory' });
          p.hand.push(picked);
        }
      }
      if (this.shuffle) this.shuffle(p.lib);
    } else if (a.kind === 'l80_giott_rummage' && v != null) {
      if (this.discard(pl, v, true)) this.draw(pl, 1);
    } else if (a.kind === 'l80_attach_own' && v != null) {
      const src = this.find(a.srcUid), t = this.find(v);
      if (src && t) src.attached = { uid: t.uid, instance: t.instance };
    } else if (a.kind === 'l80_bifur_ctr' && v != null) {
      const t = this.find(v);
      if (t) {
        if (t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
          this.offerWard(pl, v, {
            kind: 'queuedOps',
            paid: [{ pl, src: a.src, ops: [{ k: 'mech', a: 'l80BifurCounterDeal', targetUid: v }], name: 'Bifur, Melodic Rider' }],
            declined: []
          });
        } else {
          this.addCounters(t, 1);
        }
      }
    } else if (a.kind === 'l80_ragged_spear' && v != null) {
      if (this.discard(pl, v, true)) this.draw(pl, 2);
    } else if (a.kind === 'l80_animist_ramp') {
      const zone = this.basicSearchZone ? this.basicSearchZone(pl) : this.P(pl).lib;
      if (v != null) {
        const ix = zone.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const pick = zone.splice(ix, 1)[0];
          this.enter(pl, pick, { tapped: true });
        }
      }
      if (this.shuffle) this.shuffle(zone);
    } else if (a.kind === 'l80_masterwork_copy' && v != null) {
      const src = this.find(a.srcUid), target = this.find(v);
      if (src && target) applyMasterworkCopy80(this, pl, src, target);
    }

    if (!this.s.pending && !inner) this.continueAfterChoice();
    return true;
  };

  /* ── 13. Pre-registro de la cara Aventura de Bofur para restaurar partidas y validar catálogo ── */
  if (C.mox41_c12_bofur_reliable_guardian && P.advCard) {
    const advId = P.advCard.call({}, 'mox41_c12_bofur_reliable_guardian');
    if (C[advId]) {
      C[advId].name = 'Concerted Care';
      C[advId].displayName = 'Concerted Care';
    }
  }
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
