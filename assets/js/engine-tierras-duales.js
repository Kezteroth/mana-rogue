/* Reglas de Tierras Dobles 2.0: Checklands, Painlands y Shocklands. */
(function (MR) {
  'use strict';
  const { Duel, CARDS } = MR;
  if (!Duel) return;
  const P = Duel.prototype;
  const origEnter = P.enter;
  const origPay = P.pay;
  const origChooseExtra = P.chooseExtra;
  const EL_LAND_TYPE = { S: 'Plains', M: 'Island', N: 'Swamp', F: 'Mountain', V: 'Forest' };

  function landHasTypes(perm, wanted) {
    const d = CARDS[perm.id];
    if (!d || d.type !== 'land') return false;
    if (Array.isArray(d.landTypes) && d.landTypes.some(t => wanted.includes(t))) return true;
    if (d.basic && d.el && wanted.includes(EL_LAND_TYPE[d.el])) return true;
    return false;
  }

  P.enter = function (pl, card, opt) {
    opt = Object.assign({}, opt || {});
    const d = CARDS[card.id];
    const forcedTapped = !!opt.tapped;
    if (d && d.dualKind === 'check' && Array.isArray(d.tappedUnlessTypes) && !forcedTapped) {
      const own = this.P(pl).field;
      const ok = own.some(p => landHasTypes(p, d.tappedUnlessTypes));
      opt.tapped = !ok;
    }
    if (d && d.shockLand20 && !forcedTapped) {
      opt.tapped = true;
    }
    const c = origEnter.call(this, pl, card, opt);
    if (!c || !d) return c;
    if (d.shockLand20 && !forcedTapped) {
      const p = this.P(pl);
      if (p.life > 2) {
        const aiPay = p.ai && p.life >= 10 && p.hand.some(h => CARDS[h.id] && CARDS[h.id].type !== 'land');
        const choices = [
          { label: 'Pagar 2 vidas (entra enderezada)', value: true, score: aiPay ? 20 : 2 },
          { label: 'No pagar (entra girada)', value: false, score: aiPay ? 5 : 15 }
        ];
        if (typeof this.ask === 'function') {
          this.ask(pl, `Shockland · ${d.name}`, '¿Pagar 2 vidas para que entre enderezada?', { kind: 'dl_shock', uid: c.uid }, choices);
        }
      }
    }
    return c;
  };

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (q && q.type === 'choice' && q.action && q.action.kind === 'dl_shock') {
      const ch = q.choices[index];
      if (!ch || ch.disabled) return false;
      const a = q.action, pl = q.pl;
      this.s.pending = null;
      const c = this.find(a.uid);
      if (ch.value && c) {
        this.hit(pl, 2);
        c.tapped = false;
        this.log(`${this.who(pl)} paga 2 vidas: ${CARDS[c.id].name} entra enderezada.`);
        this.emit({ t: 'untap', uid: c.uid });
      } else if (c) {
        this.log(`${CARDS[c.id].name} entra girada.`);
      }
      this.flush();
      return true;
    }
    return origChooseExtra.call(this, index, inner);
  };

  /* Painlands: pierdes 1 vida solo si la tierra se usa para pagar un maná de color del coste. */
  P.pay = function (pl, costObj) {
    const plan = this.payment(pl, costObj);
    const painUsed = [];
    if (plan && !this.hasLanternMana?.(pl)) {
      for (let k = 0; k < costObj.c.length; k++) {
        const uid = plan[k];
        if (typeof uid !== 'number' || [].concat(costObj.c[k]).includes('C')) continue;
        const perm = this.find(uid);
        if (perm && CARDS[perm.id].painLand20) painUsed.push(perm);
      }
    }
    const ok = origPay.call(this, pl, costObj);
    if (ok && painUsed.length) {
      for (const source of painUsed) this.damageToPlayer(pl, 1, pl, source);
      this.log(`${this.who(pl)} pierde ${painUsed.length} vida${painUsed.length > 1 ? 's' : ''} por painland.`);
    }
    return ok;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
