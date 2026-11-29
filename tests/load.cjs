/* Carga en Node el mismo contenido que la app: lee los <script> de assets/index.html en su orden.
 * Así index.html es la única lista de archivos que hay que mantener. Los ui-*.js y main.js se omiten. */
const fs = require('fs'), path = require('path');
const assets = path.join(__dirname, '../assets');
const html = fs.readFileSync(path.join(assets, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/\/(ui-[\w-]+|main)\.js$/.test(f));
for (const f of files) require(path.join(assets, f));
module.exports = require(path.join(assets, 'js/ns.js'));
module.exports.loadedFiles = files;
