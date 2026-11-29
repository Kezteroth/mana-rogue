/* Mana Rogue v0.2.70 — Selector de estilo de interfaz (6 temas: Bronce, Clásico, Obsidiana, Grimorio, Cristal y Basalto Rúnico) con placas ilustradas a medida. */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || { actions: {} };
  const esc = UI.esc || (s => String(s == null ? '' : s).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x])));

  const THEME_KEY = 'mana-rogue-ui-theme';

  const CUSTOM_PLATE_THEMES = new Set(['obsidian', 'grimoire', 'crystal', 'runic']);

  const THEMES = [
    {
      id: 'bronze',
      name: 'Bronce forjado',
      tag: 'Previo',
      desc: 'Placas de bronce martillado, marcos dorados y cintas clásicas de Tanda 2.'
    },
    {
      id: 'classic',
      name: 'Clásico original',
      tag: 'Previo',
      desc: 'El estilo oscuro limpio original del juego, sin placas metálicas.'
    },
    {
      id: 'obsidian',
      name: 'Obsidiana y Oro Astral',
      tag: 'Placas a medida',
      desc: 'Placas de obsidiana pulida, filigrana dorada fina y destellos zafiro en fases y menús.'
    },
    {
      id: 'grimoire',
      name: 'Grimorio y Lacre Carmesí',
      tag: 'Placas a medida',
      desc: 'Placas de cuero envejecido, filigrana antigua y cintas de lacre carmesí para combate.'
    },
    {
      id: 'crystal',
      name: 'Cristal de Maná',
      tag: 'Placas a medida',
      desc: 'Placas de cristal zafiro facetado, biseles de plata y brillo arcano translúcido.'
    },
    {
      id: 'runic',
      name: 'Basalto Rúnico',
      tag: 'Placas a medida',
      desc: 'Placas de piedra volcánica tallada con runas esmeralda grabadas en marcos y cintas.'
    }
  ];

  function validId(id) {
    return THEMES.some(t => t.id === id) ? id : 'bronze';
  }

  function plateSrc(kind, id) {
    const tid = validId(id || activeId);
    if (!CUSTOM_PLATE_THEMES.has(tid)) return null;
    if (typeof UI.art === 'function') {
      const fromArt = UI.art(`theme.${tid}.${kind}`);
      if (fromArt) return fromArt;
    }
    return `art/fx/themes/${tid}/${kind}.webp`;
  }

  function preloadThemePlates(id) {
    if (!CUSTOM_PLATE_THEMES.has(id)) return;
    if (typeof UI.preloadArt !== 'function') return;
    UI.preloadArt([
      `theme.${id}.frame_modal`,
      `theme.${id}.button_primary`,
      `theme.${id}.button_secondary`,
      `theme.${id}.phase_ribbon`
    ]);
  }

  let activeId = 'bronze';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) activeId = validId(saved);
  } catch (e) { /* sin almacenamiento */ }

  function applyTheme(id) {
    activeId = validId(id);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (root) {
        root.dataset.uiTheme = activeId;
        root.setAttribute('data-ui-theme', activeId);
        if (CUSTOM_PLATE_THEMES.has(activeId)) {
          root.style.setProperty('--theme-frame', `url('../art/fx/themes/${activeId}/frame_modal.webp')`);
          root.style.setProperty('--theme-btn-primary', `url('../art/fx/themes/${activeId}/button_primary.webp')`);
          root.style.setProperty('--theme-btn-secondary', `url('../art/fx/themes/${activeId}/button_secondary.webp')`);
          root.style.setProperty('--theme-ribbon', `url('../art/fx/themes/${activeId}/phase_ribbon.webp')`);
        } else {
          root.style.removeProperty('--theme-frame');
          root.style.removeProperty('--theme-btn-primary');
          root.style.removeProperty('--theme-btn-secondary');
          root.style.removeProperty('--theme-ribbon');
        }
      }
      if (document.body) {
        document.body.dataset.uiTheme = activeId;
        document.body.setAttribute('data-ui-theme', activeId);
      }
    }
    try { localStorage.setItem(THEME_KEY, activeId); } catch (e) { /* sin almacenamiento */ }
    preloadThemePlates(activeId);
    return current();
  }

  function current() {
    return THEMES.find(t => t.id === activeId) || THEMES[0];
  }

  // Aplicar al arrancar (y reforzar cuando exista document.body)
  applyTheme(activeId);
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => applyTheme(activeId), { once: true });
  }

  UI.themes = {
    LIST: THEMES,
    KEY: THEME_KEY,
    CUSTOM_PLATE_THEMES: [...CUSTOM_PLATE_THEMES],
    get: () => activeId,
    current,
    set: applyTheme,
    plate: plateSrc,
    preload: preloadThemePlates,
    label: () => current().name
  };

  function renderThemeModal() {
    const cur = current();
    const cards = THEMES.map(t => {
      const on = t.id === cur.id;
      const isCustom = CUSTOM_PLATE_THEMES.has(t.id);
      const ribPreview = isCustom ? plateSrc('phase_ribbon', t.id) : null;
      const btnPreview = isCustom ? plateSrc('button_primary', t.id) : null;
      return `<button class="theme-card${on ? ' active' : ''}" data-preview-theme="${t.id}" data-a="setUiTheme:${t.id}" aria-pressed="${on}">
        <div class="theme-swatch sw-${t.id}" aria-hidden="true">
          ${ribPreview ? `<img class="sw-plate-img" src="${ribPreview}" alt="">` : '<span class="sw-banner"></span><span class="sw-ribbon"></span>'}
          ${btnPreview ? `<img class="sw-plate-btn" src="${btnPreview}" alt="">` : '<span class="sw-btns"><i></i><b></b></span>'}
        </div>
        <div class="theme-meta">
          <div class="theme-head"><strong>${esc(t.name)}</strong><span class="theme-badge ${isCustom ? 'is-new' : ''}">${on ? 'Activo ✓' : esc(t.tag)}</span></div>
          <small>${esc(t.desc)}</small>
        </div>
      </button>`;
    }).join('');
    UI.modal(`<div class="theme-modal">
      <div class="eyebrow">Personalización</div>
      <h2>Estilo de interfaz</h2>
      <p class="mute">Cambia marcos, botones, banners de modo y cintas de fase al instante.</p>
      <div class="theme-grid">${cards}</div>
      <div class="menu"><button class="btn gold" data-a="closeThemeMenu">Listo</button></div>
    </div>`);
  }

  UI.actions.uiThemeMenu = () => {
    if (UI.sfx && UI.sfx.play) UI.sfx.play('tap');
    renderThemeModal();
  };

  UI.actions.setUiTheme = id => {
    applyTheme(id);
    if (UI.sfx && UI.sfx.play) UI.sfx.play('buff');
    const homeBtn = typeof document !== 'undefined' && document.querySelector('[data-a="uiThemeMenu"]');
    if (homeBtn) homeBtn.textContent = `Estilo de interfaz: ${current().name}`;
    renderThemeModal();
  };

  UI.actions.closeThemeMenu = () => {
    if (UI.closeModal) UI.closeModal();
    if (typeof document !== 'undefined' && document.querySelector('.home') && typeof UI.home === 'function') {
      UI.home();
    }
  };
})(typeof window !== 'undefined' ? (window.MR = window.MR || {}) : require('./ns.js'));
