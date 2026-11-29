const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.NODE_REPL_NODE_MODULE_DIRS
  ? path.join(process.env.NODE_REPL_NODE_MODULE_DIRS, 'playwright') : 'playwright');

const prefix = 'mana-rogue-expediciones-v2:';
const oldKey = 'mana-rogue-expediciones-v1';
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../assets/index.html')));
url.search = '?fast=1';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url.href);
    await page.evaluate(oldKey => {
      const { Duel, Run } = MR;
      const scenario = (seed) => {
        const g = new Duel({seed,players:[{name:'Doom',deck:Array(40).fill('mtg_swamp')},{name:'Rival',deck:Array(40).fill('mtg_island'),ai:true}]});
        g.keep(); g.s.active=0; g.s.phase='main2';
        return g;
      };
      const expedition = seed => ({ contentVersion: MR.CONTENT_VERSION, dinosaurRoster26:true, run: Run.create('doom', seed), duel: scenario(seed).s });
      localStorage.setItem(oldKey, JSON.stringify({slots:[expedition(23),expedition(37),null],lastSlot:0,practice:null,hall:[{id:'historica'}]}));
    }, oldKey);
    await page.reload();
    const migrated = await page.evaluate(({prefix,oldKey}) => {
      const {App,Duel}=MR;
      const old=App.load(0);
      App.slot=0; App.run=old.run; App.duel=Duel.restore(old.duel);
      const ok=App.save();
      return {ok, removed:localStorage.getItem(oldKey)===null, other:App.load(1).run.seed,
        historical:JSON.parse(localStorage.getItem(prefix+'meta')).hall[0].id};
    }, {prefix,oldKey});
    assert.equal(migrated.ok,true); assert.equal(migrated.removed,true); assert.equal(migrated.historical,'historica');
    const writes = await page.evaluate(prefix => {
      const {App}=MR, original=Storage.prototype.setItem, touched=[];
      Storage.prototype.setItem = function(k,v){touched.push(k);return original.call(this,k,v);};
      try {
        // Confabular real, pendiente al guardar y al restaurar.
        const g=App.duel;
        g.P(0).hand=[];
        const c=g.enter(0,g.mk('c1_079'));
        const d=g.enter(1,g.mk('c1_002'));
        g.die([d]);g.flush();
        const fodder=g.mk('c1_093');g.P(0).hand.push(fodder);
        g.endTurn(0);
        const target=g.s.pending.choices.findIndex(o=>o.value===c.uid);
        g.choose(target);
        App.save();
        App.save();
        return {touched,pending:App.duel.s.pending?.action?.kind, fodder:fodder.uid};
      } finally {Storage.prototype.setItem=original;}
    }, prefix);
    assert.deepEqual(writes.touched,[prefix+'slot:0']); assert.equal(writes.pending,'av_connive');
    await page.reload();
    const restored=await page.evaluate(() => {
      const { App, Duel, UI }=MR;
      const saved=App.load(0);
      App.slot=0; App.run=saved.run; App.duel=Duel.restore(saved.duel);
      UI.startDuel(App.duel,{onSave:App.save});
      return { kind:App.duel.s.pending.action.kind, options:App.duel.s.pending.choices.map(o=>o.value) };
    });
    assert.equal(restored.kind,'av_connive'); assert(restored.options.includes(writes.fodder));
    await page.locator(`button[data-a="pick:${restored.options.indexOf(writes.fodder)}"]`).click();
    await page.waitForFunction(()=>MR.App.duel.s.turn>=3&&!MR.App.duel.s.endStep&&!MR.UI.duelState().busy);
    assert.equal(await page.evaluate(()=>MR.App.duel.creatures(0).find(c=>c.id==='c1_079').counters),1);
    const actionCompleted=await page.evaluate(async () => {
      const { perf,UI,App }=MR;
      perf.toggle();
      return UI.duelAct(()=>{App.duel.gain(0,1);return true;});
    });
    await page.waitForFunction(()=>MR.perf.report().frames.n>0);
    const measurements=await page.evaluate(() => {
      MR.perf.toggle();
      return MR.perf.report();
    });
    assert.equal(actionCompleted,true);
    assert(measurements.render.n>0); assert(measurements.frames.n>0);
    assert.equal(measurements.geometry.p95,0);
    const tokens = await page.evaluate(async () => {
      const {UI,App,CARDS}=MR;
      const token=Object.values(CARDS).find(c=>c.token && c.type==='creature' && c.p===1 && c.t===1);
      const sounds=[], play=UI.sfx.play;
      UI.sfx.play=key=>sounds.push(key);
      try {
        const ok=await UI.duelAct(()=>{
          for(let i=0;i<12;i++) App.duel.enter(0,App.duel.mk(token.id),{token:true,summon:true});
          App.duel.flush(); return true;
        });
        return {ok, count:App.duel.creatures(0).filter(c=>c.id===token.id).length,
          summons:sounds.filter(s=>s==='summon').length, puffs:document.querySelectorAll('#fx img[src$="token_puff.webp"]').length,
          pile:[...document.querySelectorAll('#crea0 .perm')].some(n=>n.textContent.includes('×12'))};
      } finally {UI.sfx.play=play;}
    });
    assert.deepEqual(tokens,{ok:true,count:12,summons:1,puffs:1,pile:true});
    const journal = await page.evaluate(prefix => {
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k===prefix+'slot:0') throw new Error('interrupción simulada'); return original.call(this,k,v);};
      try { return { ok:MR.App.clear(), persisted:!!localStorage.getItem(prefix+'journal') }; }
      finally {Storage.prototype.setItem=original;}
    },prefix);
    assert.deepEqual(journal,{ok:true,persisted:true});
    await page.reload();
    assert(await page.evaluate(({prefix,other})=>MR.App.load(0)===null && MR.App.load(1).run.seed===other && !localStorage.getItem(prefix+'journal'),{prefix,other:migrated.other}));
    assert.deepEqual(errors,[]);
    console.log('OK migración, escritura exclusiva de ranura, omisión de escritura duplicada, selector tras recarga, confabular, recuperación de diario, telemetría, movimiento nulo y lote de fichas');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
