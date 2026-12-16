/* El inventario de la Expedición muestra las reliquias ordenadas por efecto.
 * No cambia el orden interno del motor ni el visor del rival. */
(function (MR) {
  'use strict';
  const { App, UI, Run } = MR;
  UI.actions.runRelics = () => {
    if (!App.run) return;
    const groups = Run.lootRelicGroups(App.run.relics);
    UI.showRelics(groups.length ? groups : [{title:'Tus reliquias',ids:[]}]);
  };
})(window.MR);
