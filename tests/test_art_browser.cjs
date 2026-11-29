/* Integración visual real en Chromium: sobres, reliquias, cartas y reanudación de retratos. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const shots = process.argv[2]; if (shots) fs.mkdirSync(shots, { recursive: true });
  await page.goto('file://' + path.resolve(__dirname, '../assets/index.html') + '?fast=1');
  const decoded = async selector => {
    await page.waitForFunction(s => [...document.querySelectorAll(s)].every(i => i.complete && i.naturalWidth > 0), selector);
  };
  await page.waitForSelector('.home');
  for (const id of ['pk_coleccion', 'pk_b2', 'pk_b3', 'c1']) {
    await page.click(`[data-a="packInfo:${id}"]`);
    await decoded('#overlay img');
    assert.equal(await page.locator('#overlay .pack-cover').count(), 1, id);
    assert.equal(await page.locator('#overlay .pending').count(), 0, id);
    if (shots && id === 'pk_b2') await page.screenshot({ path: path.join(shots, 'b2.png') });
    await page.click('#overlay [data-a="closeModal"]');
  }
  await page.click('[data-a="newRun"]');
  await page.click('[data-a="slotNew:0"]');
  await decoded('.path img');
  for (const id of ['pantlaza', 'grimgrin', 'doom']) {
    assert((await page.locator(`[data-a^="starter:${id}:"] img`).getAttribute('src')).includes('portraits/'));
  }
  if (shots) await page.screenshot({ path: path.join(shots, 'personajes.png'), fullPage: true });
  await page.evaluate(() => MR.UI.home());
  for (let i = 1; i <= 25; i++) {
    const id = 'relic25_' + String(i).padStart(3, '0');
    await page.evaluate(id => MR.UI.actions.relicInfo(id), id);
    await decoded('#overlay img');
    assert.equal(await page.locator('#overlay .relic-art').count(), 1, id);
    assert.equal(await page.locator('#overlay .card-face').count(), i <= 15 ? 1 : 0, id);
    if (shots && i === 8) await page.screenshot({ path: path.join(shots, 'reliquia.png') });
    await page.click('#overlay [data-a="closeModal"]');
  }
  const examples = await page.evaluate(() => Object.values(MR.CARDS).filter(c => ['Vivi Ornitier', 'Smaug the Magnificent', 'Doctor Doom, King of Latveria', 'Green Goblin'].includes(c.name)).map(c => c.id));
  assert(examples.length >= 4);
  for (const id of examples) {
    await page.evaluate(id => MR.UI.detail(id), id);
    await decoded('#overlay img');
    assert((await page.locator('#overlay .card-face').getAttribute('src')).endsWith('.webp'));
    await page.click('#overlay [data-a="closeModal"]');
  }
  await page.click('[data-a="practice"]');
  await page.click('[data-a="starter:doom:1"]');
  await page.click('[data-a="begin:doom:1"]');
  await page.waitForSelector('#duel'); await decoded('#duel img');
  assert((await page.locator('#av0 img').getAttribute('src')).endsWith('portraits/doom.webp'));
  const restored = await page.evaluate(() => {
    MR.App.save();
    const book = JSON.parse(localStorage.getItem('mana-rogue-expediciones-v1'));
    const sv = book.slots[0];
    const cards = sv.duel.players[0].hand.map(c => c.id);
    sv.duel.players[0].img = '';
    localStorage.setItem('mana-rogue-expediciones-v1', JSON.stringify(book));
    MR.UI.home(); MR.UI.actions.resume();
    return { img: MR.App.duel.P(0).img, before: cards, after: MR.App.duel.P(0).hand.map(c => c.id) };
  });
  assert(restored.img.endsWith('portraits/doom.webp')); assert.deepEqual(restored.before, restored.after);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS CHROMIUM: 4 sobres, 25 reliquias y sus cartas, 3 retratos, cartas oficiales y reanudación sin pérdidas.');
})().catch(e => { console.error(e.stack); process.exit(1); });
