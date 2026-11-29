/* Ayudas para escribir reglas de cartas (cualquier sobre). Producen operaciones del vocabulario común {k:'mech', a:…},
 * que interpretan js/engine-mecanicas.js y js/engine-efectos.js. Uso en un archivo de reglas:
 *   const {T,tgt,tok,tr,choose,token}=MR.reglas;
 *   b3_azul_05:{kw:['flying'], mech:{kicker:{cost:'1U'}}, etb:[{k:'draw',n:1,if:'kicked'}]}
 *   b3_rojo_02:{mech:{on:[{when:'attacks', ops:[tgt('opp',[{k:'dmg',n:1,w:'t'}])]}]}}            */
(function(MR){'use strict';
const T=(a,o)=>Object.assign({k:'mech',a},o||{});
MR.reglas={
  T,                                                             // operación genérica: T('scry',{n:2})
  tgt:(tg,then,o)=>T('target',Object.assign({tg,then},o||{})),   // elegir objetivo y aplicarle «then»
  tok:(id,n)=>({k:'token',id,n:n||1}),                           // crear fichas
  tr:n=>T('treasure',{n:n||1}),                                  // crear Tesoros
  choose:(options,o)=>T('choose',Object.assign({options},o||{})),// elegir entre opciones [{label, ops}]
  token:MR.add.token                                             // definir una ficha nueva
};
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
