/* Modal de la última preparación: conserva las transiciones normales hacia el duelo. */
(function (MR) {
  'use strict';
  const { App, Run, UI, CARDS } = MR;
  const fight = UI.actions.fight;
  UI.actions.fight = function (id) {
    const offer = Run.alivioSmaug(App.run, id);
    if (!offer || (!offer.heal && !offer.card)) return fight.apply(this, arguments);
    const card = offer.card && CARDS[offer.card];
    UI.modal(`<div class="eyebrow">Acto I · Preparación</div><h2>La última fogata</h2>
      <p>Antes de enfrentar a Smaug, puedes elegir una sola ayuda gratuita.</p>
      <div class="menu">
      ${offer.heal ? `<button class="btn gold" data-a="alivioSmaug:${UI.esc(id)}:heal">Recuperar 1 aliento</button>` : ''}
      ${card ? `<button class="btn" data-a="alivioSmaug:${UI.esc(id)}:card">Añadir a la colección: ${UI.esc(card.name)}</button>` : ''}
      <button class="btn ghost" data-a="alivioSmaug:${UI.esc(id)}:skip">Seguir sin ayuda</button>
      <button class="btn ghost" data-a="closeModal">Volver al mapa</button></div>`);
  };

  UI.actions.alivioSmaug = (id, choice) => {
    const result = Run.takeAlivioSmaug(App.run, id, choice);
    if (!result) { UI.sfx.play('nope'); return UI.toast('Esa ayuda ya no está disponible.'); }
    UI.sfx.play('tap');
    App.save();
    if (choice !== 'card') return fight.call(UI.actions, id);
    const card = CARDS[result.card];
    UI.modal(`<div class="eyebrow">Ayuda elegida</div><h2>${UI.esc(card.name)}</h2>
      <p>La carta está en tu colección. Tu mazo no ha cambiado.</p>
      <div class="menu"><button class="btn gold" data-a="openDeck">Editar mazo</button>
      <button class="btn red" data-a="fight:${UI.esc(id)}">Al duelo</button></div>`);
  };
})(window.MR);
