/* Mana Rogue — contenido: tiendas bonus (el enfoque de género que eliges con cada desafío).
 * Guía para añadir o cambiar entradas: GUIA-INCORPORACION.md
 *
 * focus(id, { name, g, tx, f })   f = filtro de cartas. Todos los campos presentes deben cumplirse:
 *   type, sub, el, kw, r   valor o lista        op   operación (o lista) que la carta usa en algún efecto
 *   removal: true          es una respuesta     minMv / maxMv   coste total mínimo o máximo
 * Una tienda bonus se ofrece sola en cuanto existen 3 o más cartas que encajan: las tribus de abajo que aún
 * no tienen cartas quedan preparadas y se activan al incorporar criaturas con ese subtipo.
 */
(function (MR) {
  'use strict';
  const focus = MR.add.focus;

  /* ───────── Por función ───────── */
  focus('respuestas', { name: 'Respuestas', g: '🎯', tx: 'Cartas que destruyen, dañan o devuelven criaturas rivales.', f: { removal: true } });
  focus('aceleracion', { name: 'Aceleración', g: '🌱', tx: 'Tierras extra y maná antes de tiempo.', f: { op: ['ramp', 'basic_search'] } });
  focus('robo', { name: 'Robo de cartas', g: '📜', tx: 'Cartas que roban o buscan en tu biblioteca.', f: { op: ['draw', 'look'] } });
  focus('instantaneos', { name: 'Instantáneos', g: '⚡', tx: 'Trucos para lanzar en pleno combate.', f: { type: 'instant' } });
  focus('conjuros', { name: 'Conjuros', g: '🔮', tx: 'Hechizos de tu fase principal.', f: { type: 'sorcery' } });
  focus('encantamientos', { name: 'Encantamientos', g: '🕯️', tx: 'Permanentes con efectos duraderos.', f: { type: 'enchantment' } });
  focus('contadores', { name: 'Contadores', g: '➕', tx: 'Cartas que ponen contadores +1/+1.', f: { op: 'ctr' } });
  focus('fichas', { name: 'Enjambre', g: '🐾', tx: 'Cartas que crean fichas.', f: { op: 'token' } });
  focus('cementerio', { name: 'Cementerio', g: '⚰️', tx: 'Cartas que llenan o aprovechan el cementerio.', f: { op: ['mill', 'raise', 'reanim'] } });
  focus('colosos', { name: 'Colosos', g: '🗿', tx: 'Criaturas de coste 5 o más.', f: { type: 'creature', minMv: 5 } });
  focus('voladoras', { name: 'Voladoras', g: '🕊️', tx: 'Criaturas con Vuela.', f: { type: 'creature', kw: 'flying' } });
  focus('tierras', { name: 'Tierras', g: '🏞️', tx: 'Tierras de dos o más elementos.', f: { type: 'land' } });

  /* ───────── Por tribu (subtipo de criatura) ───────── */
  focus('dinosaurios', { name: 'Dinosaurios', g: '🦖', tx: 'Criaturas Dinosaurio.', f: { sub: 'Dinosaurio' } });
  focus('zombis', { name: 'Zombis', g: '🧟', tx: 'Criaturas Zombi.', f: { sub: 'Zombi' } });
  focus('soldados', { name: 'Soldados', g: '🛡️', tx: 'Criaturas Soldado.', f: { sub: 'Soldado' } });
  focus('magos', { name: 'Magos', g: '🧙', tx: 'Criaturas Mago.', f: { sub: 'Mago' } });
  focus('gatos', { name: 'Gatos', g: '🐈', tx: 'Criaturas Gato.', f: { sub: 'Gato' } });
  focus('guerreros', { name: 'Guerreros', g: '⚔️', tx: 'Criaturas Guerrero.', f: { sub: 'Guerrero' } });
  /* Preparadas: se activan solas cuando haya 3 o más criaturas con ese subtipo. */
  focus('dragones', { name: 'Dragones', g: '🐉', tx: 'Criaturas Dragón.', f: { sub: 'Dragón' } });
  focus('trasgos', { name: 'Trasgos', g: '👹', tx: 'Criaturas Trasgo.', f: { sub: 'Trasgo' } });
  focus('vampiros', { name: 'Vampiros', g: '🦇', tx: 'Criaturas Vampiro.', f: { sub: 'Vampiro' } });
  focus('elfos', { name: 'Elfos', g: '🧝', tx: 'Criaturas Elfo.', f: { sub: 'Elfo' } });
  focus('heroes', { name: 'Héroes', g: '🦸', tx: 'Criaturas Héroe.', f: { sub: 'Héroe' } });
  focus('villanos', { name: 'Villanos', g: '🦹', tx: 'Criaturas Villano.', f: { sub: 'Villano' } });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
