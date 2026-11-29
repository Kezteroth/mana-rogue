/* Se conservan tres actos. El nivel del rival depende de encuentros ganados: 1,2,2,3,3 y luego 3. */
(function(MR){'use strict';
const rows=[['duel','duel','duel'],['duel','duel','treasure'],['duel','elite','rest'],['duel','duel','treasure'],['rest','duel','elite']];
for(const name of ['Acto I · Las Tierras Bajas','Acto II · El Paso Hundido','Acto III · La Cumbre del Ocaso'])MR.add.act({name,rows,foes:Object.keys(MR.FOES),elites:Object.keys(MR.FOES),eliteRelics:[]});
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
