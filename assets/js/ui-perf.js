/* Registro local y optativo para comparar sesiones en el mismo dispositivo. */
(function (MR) {
  'use strict';
  const limit = 360;
  const samples = { frames: [], ia: [], render: [], input: [], geometry: [] };
  let enabled = false, raf = 0, last = null, inputs = null, revision = 0;
  const now = () => performance.now();

  function sample(key, value) {
    if (!enabled || !Number.isFinite(value)) return;
    const list = samples[key];
    list.push(value);
    if (list.length > limit) list.shift();
  }

  function frame(time) {
    raf = 0;
    if (!enabled || document.hidden) return;
    if (last !== null) sample('frames', time - last);
    last = time;
    raf = requestAnimationFrame(frame);
  }

  function monitor() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = null;
    if (enabled && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function reset() {
    for (const list of Object.values(samples)) list.length = 0;
    inputs = null;
    revision++;
    monitor();
  }

  function describe(values) {
    const sorted = [...values].sort((a,b) => a - b);
    const p95 = sorted.length ? sorted[Math.ceil(sorted.length * .95) - 1] : null;
    return { n: sorted.length, p95: p95 == null ? null : Math.round(p95 * 10) / 10 };
  }

  MR.perf = {
    get enabled() { return enabled; },
    measure(key, fn) {
      if (!enabled) return fn();
      const start = now();
      try { return fn(); } finally { sample(key, now() - start); }
    },
    toggle() { enabled = !enabled; if (enabled) reset(); else { inputs = null; revision++; monitor(); } return enabled; },
    reset,
    geometry(n) { sample('geometry', n); },
    beginInput() {
      if (!enabled || inputs === null) return null;
      const input = inputs;
      inputs = null;
      return now() - input <= 1000 ? input : null;
    },
    paint(input) {
      if (!enabled || input === null || document.hidden) return;
      const run = revision;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (run === revision && !document.hidden) sample('input', now() - input);
      }));
    },
    report() {
      const report = Object.fromEntries(Object.entries(samples).map(([key, values]) => [key, describe(values)]));
      report.heapMiB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1024 ** 2 * 10) / 10 : null;
      return report;
    }
  };

  document.addEventListener('click', e => {
    if (!enabled || !e.isTrusted || !e.target.closest?.('#duel, #overlay')) return;
    const start = now();
    inputs = start;
    setTimeout(() => { if (inputs === start) inputs = null; }, 0);
  }, true);
  document.addEventListener('visibilitychange', () => { inputs = null; revision++; monitor(); });
})(window.MR);
