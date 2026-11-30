'use strict';
/* Nunca te toca de rival tu propio personaje (de test_characters_024). Recorre todos los jugables con 2 semillas
 * y los 3 actos. Lento (~2 s por personaje y semilla): va en npm test, no en validar.cjs. */
const assert=require('node:assert/strict'),M=require('./load.cjs'),{Run}=M;
(()=>{const seen=new Set();for(const h of Object.keys(M.STARTERS))for(let seed=1;seed<=2;seed++){const r=Run.create(h,seed);for(let act=0;act<3;act++)for(const n of Run.genMap(r,act).nodes)if(['duel','elite'].includes(n.type)){Run.ensureRoutes(r,n,M.ACTS[act]);for(const route of n.routes){assert.notEqual(route.foe,h);seen.add(route.foe);}}}for(const h of ['ironman','ultron','davinci'])assert(seen.has(h),h+' aparece como rival');})();
console.log('PASS rivales: ningún jugable se enfrenta a sí mismo ('+Object.keys(M.STARTERS).length+' personajes, 2 semillas, 3 actos)');
