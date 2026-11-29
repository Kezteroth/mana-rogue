/* Test-only synthetic pieces retained to isolate engine rules. Never loaded by the app,
 * production validator or roster tests; no synthetic assets ship in the APK. */
const MR = require('./load.cjs');
for (const c of require('./rules-fixtures.json')) MR.CARDS[c.id] = c;
MR.ruleFixtureIds = require('./rules-fixtures.json').map(c=>c.id);
module.exports = MR;
