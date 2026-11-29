/* Mana Rogue — arranque y puente con la app Android (botón atrás, guardado al pausar). */
(function (MR) {
  'use strict';
  const { UI, App } = MR;
  UI.fast = /[?&]fast=1/.test(location.search);
  // Velocidad global: multiplica la duración de esperas y animaciones (1 = original, 1.5 = 50 % más lenta).
  try { const q = /[?&]speed=([\d.]+)/.exec(location.search), v = q ? parseFloat(q[1]) : 1; if (v >= 0.25 && v <= 4) UI.speed = v; } catch (e) { /* sin almacenamiento */ }            // pruebas automáticas: animaciones casi instantáneas
  // Las animaciones y transiciones de CSS también se ajustan: se les baja el playbackRate al iniciarse.
  UI.syncCssSpeed = () => {
    if (!document.getAnimations) return;
    const rate = UI.fast ? 20 : (1 / UI.speed);
    for (const a of document.getAnimations()) {
      if (a.animationName || a.transitionProperty) {
        try { if (Math.abs(a.playbackRate - rate) > 0.01) a.playbackRate = rate; } catch (e) {}
      }
    }
  };
  const slowCss = e => {
    if (UI.fast || !document.getAnimations) return;
    const rate = 1 / UI.speed;
    const t = e.target;
    const list = t?.getAnimations ? t.getAnimations() : [];
    for (const a of list) {
      if (a.animationName || a.transitionProperty) {
        try { if (Math.abs(a.playbackRate - rate) > 0.01) a.playbackRate = rate; } catch (err) {}
      }
    }
  };
  for (const ev of ['animationstart', 'transitionrun']) document.addEventListener(ev, slowCss, true);
  UI.syncCssSpeed();
  try { UI.sfx.on = localStorage.getItem('mana-rogue-sound') !== '0'; } catch (e) { /* sin almacenamiento */ }
  UI.init();
  // El contenido se valida al arrancar: un error de datos se ve enseguida en vez de fallar a mitad de un duelo.
  const problems = MR.validate();
  if (problems.length) { console.error('Mana Rogue: contenido con errores\n' + problems.join('\n')); setTimeout(() => UI.modal(`<div class="eyebrow">Contenido con errores</div><h2>${problems.length} problema${problems.length > 1 ? 's' : ''}</h2><div class="log">${problems.map(p => `<p>${UI.esc(p)}</p>`).join('')}</div>`), 50); }
  const splash = document.querySelector('.startup-splash img');
  if (!UI.fast && splash?.decode) {
    Promise.race([splash.decode().catch(() => {}), UI.wait(350)])
      .then(() => UI.wait(220)).then(() => {
        if (splash.isConnected) UI.home();
      });
  } else {
    UI.home();
  }

  window.MRSave = () => App.save();
  window.MRBack = function () {
    const ov = document.getElementById('overlay');
    if (!ov.hidden) { if (!UI.modalSticky) UI.closeModal(); return; }
    if (document.getElementById('deck')) return UI.actions.deckDone();
    if (document.getElementById('duel')) return UI.actions.duelMenu();
    if (document.querySelector('.mapscreen,.reward')) return UI.actions.runMenu();
    if (document.querySelector('.run-summary[data-history]')) return UI.actions.hallOfFame();
    if (!document.querySelector('.home')) UI.actions.home();
  };
  window.addEventListener('pagehide', () => App.save());
  document.addEventListener('visibilitychange', () => { if (document.hidden) App.save(); });
})(window.MR);
