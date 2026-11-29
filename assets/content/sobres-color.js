/* Sobres monocolor (v0.2.35): reúnen la variedad de cada color proveniente de TODOS los sobres C (C1–C19).
 * Se construyen después de cargar todos los sobres C y la reestructuración v0.2.35.
 * Aperturas: 8 cartas distintas, 5 comunes + 2 poco comunes + 1 rara o mítica (mítica 0,5). */
(function(MR){'use strict';
const {CARDS:C,PACKS}=MR;
const SOBRES_C=Object.values(PACKS).filter(p=>p&&(p.personal||p.type==='character'||/^c\d+$/i.test(p.id)));
const COLORES=[['S','Blanco','🤍'],['M','Azul','💧'],['N','Negro','💀'],['F','Rojo','🔥'],['V','Verde','🌳']];

// Recolectar cartas únicas de todos los sobres C preservando su rareza más representativa
const pool=new Set();
const rarMap={};
const RANK={C:1,U:2,R:3,M:4};
for(const pk of SOBRES_C){
  const l=MR.packLists(pk);
  const all=l.common.concat(l.rare);
  for(const id of all){
    if(!C[id]||C[id].basic||C[id].token)continue;
    pool.add(id);
    const pr=pk.rarities&&pk.rarities[id];
    if(pr&&(!rarMap[id]||RANK[pr]>RANK[rarMap[id]]))rarMap[id]=pr;
  }
}

for(const [el,nombre,g] of COLORES){
  const ids=[...pool].filter(id=>{
    const d=C[id];
    if(!d||d.basic||d.token)return false;
    if(d.el===el)return true;
    // Incluir cartas de ese color cuya identidad de coste sea únicamente ese color
    const cols=[...new Set((MR.parseCost(d.cost||'').c||[]))];
    return cols.length===1&&cols[0]===el;
  });
  const rarities={};
  const common=[],rare=[];
  for(const id of ids){
    const r=rarMap[id]||(C[id].r===3?'R':C[id].r===2?'U':'C');
    rarities[id]=r;
    if(r==='R'||r==='M')rare.push(id);else common.push(id);
  }
  MR.add.pack('pk_mono_'+el,{
    name:nombre,
    sub:'Sobre monocolor · variedad '+nombre.toLowerCase()+' de todos los sobres C · 8 por apertura',
    g,el,manaIcon:el,size:8,price: (MR.ECONOMY && MR.ECONOMY.packPrice) || 28,mono:true,
    slots:[['common',5],['uncommon',2],['premium',1]],
    mythicWeight:0.5,
    b1Printings:ids,
    rarities,
    common,
    rare
  });
}
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
