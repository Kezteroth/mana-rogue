/* Espacio de nombres compartido. En el navegador es window.MR; en Node, un módulo. */
(function () {
  'use strict';
  var MR = { VERSION: '0.2.100' };   // versión visible; debe coincidir con package.json
  if (typeof module === 'object' && module.exports) module.exports = MR;
  else window.MR = MR;
})();
