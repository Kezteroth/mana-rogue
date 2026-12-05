/* Mana Rogue v0.2.96 — habilidades y dados en primer plano.
 *
 * Antes, una habilidad disparada o activada solo hacía temblar la carta (o un texto pequeño junto al avatar si
 * era una reliquia) y los dados no se veían. Ahora, antes de que el tablero cambie, cada habilidad se anuncia en
 * el centro de la pantalla: la carta (o la reliquia) que la usa, quién la usa y qué ha pasado (daño, vida, cartas,
 * fichas, muertes…). Las tiradas de dado muestran el d20 girando, el número y lo que significa.
 *
 * Se engancha a UI.fx070.playPreSync (ui-duel.js → animate(), justo antes de sincronizar el tablero).
 * Se puede saltar tocando el panel; con UI.fast no se muestra.
 * Funciones puras exportadas para las pruebas: UI.abilityFx096 = { segments, summarize, sourceOf }.
 */
(function (MR) {
  'use strict';
  const UI = (MR.UI = MR.UI || {});
  const C = MR.CARDS || {};
  const RELICS = MR.RELICS || {};
  const esc = s => (UI.esc ? UI.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x])));

  const HEADS = new Set(['trig', 'ability', 'roll']);
  const STOPS = new Set(['cast', 'turn', 'phase', 'attack', 'blocks', 'strikes', 'over', 'mull']);
  const MAX_FULL = 3;     // paneles completos por lote; el resto va en una lista
  const MAX_LINES = 4;

  /* ── Agrupar el lote de eventos ─────────────────────────────────────────────────────────── */
  // Cada segmento empieza en una habilidad (trig / ability) o una tirada y recoge lo que pasa a continuación
  // hasta la siguiente habilidad, un hechizo o un cambio de fase.
  function segments(fx) {
    const out = [];
    let cur = null;
    for (const e of fx || []) {
      if (!e || !e.t) continue;
      if (HEADS.has(e.t)) {
        // Una tirada (o el disparo de la propia habilidad) justo después de anunciarla, antes de ningún resultado,
        // pertenece al mismo segmento.
        // (El pago gira tierras antes del disparo: eso no separa la habilidad activada de su propio disparo.)
        if (cur && ((e.t === 'roll' && !cur.results.length) || (e.t === 'trig' && cur.head.t === 'ability' && e.uid != null && e.uid === cur.head.uid))) {
          if (e.t === 'roll') cur.roll = e;
          continue;
        }
        cur = { head: e, roll: e.t === 'roll' ? e : null, results: [] };
        out.push(cur);
        continue;
      }
      if (STOPS.has(e.t)) { cur = null; continue; }
      if (cur) cur.results.push(e);
    }
    // uid → id de todo el lote: una ficha que muere ya no está en ninguna zona, pero su evento lo dice.
    const ids = {};
    for (const e of fx || []) if (e && e.uid != null && e.id) ids[e.uid] = e.id;
    for (const sg of out) sg.ids = ids;
    return out;
  }

  /* ── Nombre de una carta o ficha a partir de lo que se sabe ──────────────────────────────── */
  let nameIndex = null;
  function idByName(name) {
    if (!name) return null;
    if (!nameIndex) {
      nameIndex = new Map();
      for (const id of Object.keys(C)) { const n = C[id] && C[id].name; if (n && !nameIndex.has(n)) nameIndex.set(n, id); }
    }
    return nameIndex.get(name) || null;
  }
  function findAnywhere(g, uid) {
    if (!g || uid == null) return null;
    try { const c = g.find && g.find(uid); if (c) return c; } catch (e) { /* uid fuera del campo */ }
    const s = g.s; if (!s || !Array.isArray(s.players)) return null;
    for (const p of s.players) for (const z of ['field', 'hand', 'grave', 'exile', 'lib', 'landLib']) {
      const arr = p && p[z]; if (!Array.isArray(arr)) continue;
      const c = arr.find(x => x && x.uid === uid); if (c) return c;
    }
    return null;
  }
  let batchIds = null;
  function cardName(g, uid, id) {
    const c = id || (batchIds && batchIds[uid]) ? null : findAnywhere(g, uid);
    const cid = id || (batchIds && batchIds[uid]) || (c && c.id);
    return (cid && C[cid] && C[cid].name) || 'una carta';
  }
  function whoName(g, pl) {
    if (pl === 0) return 'Tú';
    try { return (g && g.P && g.P(1) && g.P(1).name) || 'Rival'; } catch (e) { return 'Rival'; }
  }

  /* Fuente del segmento: carta (id) o reliquia, y el nombre de la habilidad. */
  function sourceOf(seg, g) {
    const h = seg.head;
    if (h.relic && RELICS[h.relic]) return { relic: RELICS[h.relic], name: h.name || RELICS[h.relic].name, title: RELICS[h.relic].name };
    let id = h.id || null;
    if (!id && h.uid != null) { const c = findAnywhere(g, h.uid); if (c) id = c.id; }
    if (!id) id = idByName(h.name);
    const title = (id && C[id] && C[id].name) || h.name || 'Habilidad';
    let name = h.t === 'ability' ? (h.name || 'Habilidad') : h.t === 'roll' ? 'Tirada de dado' : 'Habilidad disparada';
    if (h.t === 'trig' && h.name && h.name !== title) name = h.name;
    return { id, name, title };
  }

  /* ── Resumen legible de lo que ha pasado ────────────────────────────────────────────────── */
  function summarize(seg, g) {
    batchIds = seg.ids || null;
    const lines = [];
    const add = (k, s) => { if (s && !lines.some(l => l.s === s)) lines.push({ k, s }); };
    const groups = { dmg: new Map(), life: new Map(), draw: new Map(), mill: new Map(), discard: new Map(), poison: new Map() };
    const bump = (m, key, n) => m.set(key, (m.get(key) || 0) + n);
    for (const e of seg.results) {
      switch (e.t) {
        case 'dmg': bump(groups.dmg, e.uid, e.n || 0); break;
        case 'life': bump(groups.life, e.pl, e.n || 0); break;
        case 'draw': bump(groups.draw, e.pl, 1); break;
        case 'mill': bump(groups.mill, e.pl, (e.ids || []).length || 1); break;
        case 'discard': bump(groups.discard, e.pl, 1); break;
        case 'poison': bump(groups.poison, e.pl, e.n || 1); break;
        case 'enter': add('enter', (e.token ? 'Crea la ficha ' : 'Entra ') + cardName(g, e.uid, e.id)); break;
        case 'die': add('die', cardName(g, e.uid, e.id) + ' muere'); break;
        case 'exile': add('exile', cardName(g, e.uid, e.id) + ' se exilia'); break;
        case 'bounce': add('bounce', cardName(g, e.uid, e.id) + ' vuelve a la mano'); break;
        case 'pump': {
          const p = e.p || 0, t = e.tt || 0;
          if (p || t) add('pump', `${cardName(g, e.uid)} ${p >= 0 ? '+' : ''}${p}/${t >= 0 ? '+' : ''}${t}`);
          break;
        }
        case 'ctr': if (e.n) add('ctr', `${cardName(g, e.uid)}: ${e.n > 0 ? '+' : ''}${e.n} contador${Math.abs(e.n) === 1 ? '' : 'es'}`); break;
        case 'attach': add('attach', `${cardName(g, e.uid, e.id)} se equipa a ${cardName(g, e.to, e.toId)}`); break;
        case 'tap': { const c = findAnywhere(g, e.uid); if (c && C[c.id] && C[c.id].type === 'creature') add('tap', cardName(g, e.uid) + ' se gira'); break; }
        case 'untap': { const c = findAnywhere(g, e.uid); if (c && C[c.id] && C[c.id].type !== 'land') add('untap', cardName(g, e.uid) + ' se endereza'); break; }
        case 'counter': case 'countered': add('counter', 'Contrarresta ' + cardName(g, e.uid, e.id)); break;
        case 'control': add('control', 'Toma el control de ' + cardName(g, e.uid, e.id)); break;
        case 'transform': add('transform', cardName(g, e.uid, e.id) + ' se transforma'); break;
        case 'reanimate': add('reanimate', cardName(g, e.uid, e.id) + ' vuelve del cementerio'); break;
        default: break;
      }
    }
    const pre = [];
    for (const [uid, n] of groups.dmg) if (n > 0) pre.push({ k: 'dmg', s: `${n} de daño a ${cardName(g, uid)}` });
    for (const [pl, n] of groups.life) if (n) pre.push({ k: n > 0 ? 'gain' : 'lose', s: `${pl === 0 ? 'Tú' : whoName(g, pl)}: ${n > 0 ? '+' : ''}${n} vida${Math.abs(n) === 1 ? '' : 's'}` });
    for (const [pl, n] of groups.draw) pre.push({ k: 'draw', s: `${pl === 0 ? 'Robas' : whoName(g, pl) + ' roba'} ${n} carta${n === 1 ? '' : 's'}` });
    for (const [pl, n] of groups.mill) pre.push({ k: 'mill', s: `${n} carta${n === 1 ? '' : 's'} de ${pl === 0 ? 'tu biblioteca' : 'la biblioteca rival'} al cementerio` });
    for (const [pl, n] of groups.discard) pre.push({ k: 'discard', s: `${pl === 0 ? 'Descartas' : whoName(g, pl) + ' descarta'} ${n} carta${n === 1 ? '' : 's'}` });
    for (const [pl, n] of groups.poison) pre.push({ k: 'poison', s: `${pl === 0 ? 'Recibes' : whoName(g, pl) + ' recibe'} ${n} veneno` });
    const all = pre.concat(lines);
    // La habilidad deja una decisión a medias (p. ej. elegir qué sacrificar): se dice en vez de «Se resuelve».
    if (seg.pending) all.push({ k: 'choice', s: seg.pending });
    if (all.length > MAX_LINES) {
      const rest = all.length - (MAX_LINES - 1);
      return all.slice(0, MAX_LINES - 1).concat({ k: 'more', s: `y ${rest} efecto${rest === 1 ? '' : 's'} más` });
    }
    return all;
  }

  /* ── Presentación ───────────────────────────────────────────────────────────────────────── */
  const ICON = { dmg: '✸', gain: '✚', lose: '−', draw: '🂠', mill: '⤓', discard: '✖', poison: '☠', enter: '✦', die: '☠', exile: '⊘', bounce: '↩', pump: '⇧', ctr: '◆', attach: '⚔', tap: '↻', untap: '↺', counter: '⊗', control: '⇄', transform: '⟳', reanimate: '✧', more: '…', choice: '☛' };
  const animOf = (n, kf, o) => (n && n.animate ? n.animate(kf, o) : { finished: Promise.resolve() });
  const pwait = (ms, nodes) => (UI.present && UI.present.wait ? UI.present.wait(ms, { nodes }) : new Promise(r => setTimeout(r, Math.round(ms * (UI.tf ? UI.tf() : 1)))));
  const inDuel = () => typeof document !== 'undefined' && !!document.getElementById('duel');
  const layer = () => (typeof document !== 'undefined' ? document.getElementById('fx') : null);

  function sourceHTML(src) {
    if (src.relic) return `<div class="hab96-relic">${UI.relicIcon ? UI.relicIcon(src.relic) : esc(src.relic.g || '✦')}</div>`;
    if (src.id && UI.cardHTML) return UI.cardHTML(src.id, { cls: 'hab96-card' });
    return '<div class="hab96-relic"><span>✦</span></div>';
  }
  function linesHTML(lines) {
    if (!lines.length) return '<li class="hab96-r hab96-r-none">Se resuelve</li>';
    return lines.map(l => `<li class="hab96-r hab96-r-${l.k}"><i>${ICON[l.k] || '•'}</i>${esc(l.s)}</li>`).join('');
  }

  async function showDice(box, roll) {
    const face = box.querySelector('.hab96-die b');
    const die = box.querySelector('.hab96-die');
    if (!face || !die) return;
    const sides = roll.sides || 20;
    // Números de relleno mientras gira: solo decoración, no afectan al azar del duelo.
    let k = 0;
    const spinMs = Math.max(0, Math.round(720 * (UI.tf ? UI.tf() : 1)));
    animOf(die, [{ transform: 'rotate(0) scale(.7)' }, { transform: 'rotate(540deg) scale(1.08)', offset: 0.85 }, { transform: 'rotate(720deg) scale(1)' }], { duration: spinMs || 1, easing: 'cubic-bezier(.3,.6,.3,1)' });
    if (spinMs > 0) {
      await new Promise(res => {
        const t0 = Date.now();
        const tick = () => {
          if (Date.now() - t0 >= spinMs || !inDuel()) return res();
          face.textContent = String(1 + ((roll.n * 7 + (k += 11)) % sides));
          setTimeout(tick, 55);
        };
        tick();
      });
    }
    face.textContent = String(roll.n);
    die.classList.add('landed');
    const out = box.querySelector('.hab96-outcome');
    if (out) out.classList.add('on');
    if (UI.sfx && UI.sfx.play) try { UI.sfx.play('tap'); } catch (e) { /* sin audio */ }
  }

  async function presentOne(seg, g) {
    const fx = layer(); if (!fx) return;
    const src = sourceOf(seg, g), h = seg.head, pl = h.pl === 1 ? 1 : 0, human = pl === 0;
    const roll = seg.roll;
    const lines = summarize(seg, g);
    const dim = document.createElement('div'); dim.className = 'cast-dim hab96-dim ' + (human ? 'you' : 'foe');
    const box = document.createElement('div');
    box.className = 'hab96 ' + (human ? 'you' : 'foe') + (roll ? ' with-roll' : '');
    const kind = h.t === 'ability' ? (h.kind === 'equip' ? 'Equipar' : 'Habilidad activada') : roll && h.t === 'roll' ? 'Tirada de dado' : src.relic ? 'Reliquia' : 'Habilidad disparada';
    box.innerHTML = `<div class="hab96-src">${sourceHTML(src)}</div>
      <div class="hab96-body">
        <small>${esc(kind)} · ${esc(human ? 'Tú' : whoName(g, 1))}</small>
        <b>${esc(src.title)}</b>
        ${src.name && src.name !== src.title && src.name !== kind ? `<em>${esc(src.name)}</em>` : ''}
        ${roll ? `<div class="hab96-roll"><div class="hab96-die"><b>?</b><span>d${roll.sides || 20}</span></div>
          <div class="hab96-outcome"><strong>${esc(roll.outcome || '')}</strong>${(roll.ranges || []).length ? `<span>${roll.ranges.map(esc).join(' · ')}</span>` : ''}</div></div>` : ''}
        <ul class="hab96-res">${linesHTML(lines)}</ul>
      </div>`;
    fx.appendChild(dim); fx.appendChild(box);
    animOf(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, fill: 'forwards' });
    await animOf(box, [{ opacity: 0, transform: 'translate(-50%, -50%) scale(.82)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'forwards' }).finished;
    if (roll && inDuel()) await showDice(box, roll);
    if (inDuel()) await pwait((roll ? 900 : human ? 760 : 1250) + lines.length * 120, [box, dim]);
    const fade = [animOf(box, [{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%, -56%) scale(.96)' }], { duration: 160, fill: 'forwards' }).finished,
      animOf(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished];
    await Promise.all(fade).catch(() => {});
    box.remove(); dim.remove();
  }

  async function presentList(segs, g) {
    const fx = layer(); if (!fx || !segs.length) return;
    const box = document.createElement('div');
    box.className = 'hab96 hab96-list ' + (segs[0].head.pl === 1 ? 'foe' : 'you');
    box.innerHTML = `<div class="hab96-body"><small>Además se resuelven</small><ul class="hab96-res">${segs.slice(0, 6).map(sg => {
      const src = sourceOf(sg, g), res = summarize(sg, g)[0];
      return `<li><i>${sg.head.pl === 1 ? '◆' : '◇'}</i><span><b>${esc(src.title)}</b>${res ? ' — ' + esc(res.s) : ''}</span></li>`;
    }).join('')}${segs.length > 6 ? `<li class="hab96-r hab96-r-more"><i>…</i>y ${segs.length - 6} más</li>` : ''}</ul></div>`;
    fx.appendChild(box);
    await animOf(box, [{ opacity: 0, transform: 'translate(-50%, -50%) scale(.9)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 160, fill: 'forwards' }).finished;
    if (inDuel()) await pwait(900 + Math.min(6, segs.length) * 140, [box]);
    await animOf(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).finished.catch(() => {});
    box.remove();
  }

  async function present(fx, g) {
    if (UI.fast || typeof document === 'undefined' || !layer()) return;
    const segs = segments(fx);
    if (!segs.length) return;
    const q = g && g.s && g.s.pending;
    if (q) {
      const last = segs[segs.length - 1];
      last.pending = q.pl === 0 ? (q.text || 'Tienes que elegir') : whoName(g, 1) + ' está eligiendo';
    }
    for (const seg of segs.slice(0, MAX_FULL)) {
      if (!inDuel()) return;
      await presentOne(seg, g);
    }
    if (segs.length > MAX_FULL && inDuel()) await presentList(segs.slice(MAX_FULL), g);
  }

  function install() {
    const host = UI.fx070;
    if (!host || host._hab096) return !!host;
    const prev = host.playPreSync;
    host.playPreSync = async function (fx, g, ctx) {
      try { await present(fx, g); } catch (e) { if (typeof console !== 'undefined') console.warn('habilidades-096', e); }
      if (typeof prev === 'function') return prev.apply(this, arguments);
    };
    host._hab096 = true;
    return true;
  }
  install();

  UI.abilityFx096 = { segments, summarize, sourceOf, present, install };
})(typeof window !== 'undefined' ? (window.MR = window.MR || {}) : require('./ns.js'));
