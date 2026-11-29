/* Cartas de las listas revisadas por David (0.2.22).
 * Estado y decisiones serializables; reutiliza los costes, la cola y el paso final común. */
(function(MR){'use strict';
const {Duel,CARDS:C,mech}=MR,P=Duel.prototype,fx=d=>MR.fxData(d);
const B={};for(const k of ['op','chooseExtra','hurt','die','canAttack','avCombatHit','manaSources','pay','clearMana','enter','sendSpellAway','payAdditional'])B[k]=P[k];
const source=(g,ctx)=>ctx.src&&(g.find(ctx.src.uid)||ctx.src);
const op=(a,o)=>Object.assign({k:'mech',a},o||{});
const choices=(g,pl,cs)=>cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:MR.parseCost(C[c.id].cost).mv+1}));

/* Dragon's Fire: revelar/elegir es un coste adicional, no un objetivo; guarda la fuerza al lanzar. */
mech.define('dragonFire',{order:44,read:d=>(d.mech||{}).dragonFire,
 step(pl,a,m){if(!m.dragonFire||a.dragonChosen)return;const cs=this.creatures(pl).filter(c=>this.hasType(c,'Dragón')).concat(this.P(pl).hand.filter(c=>c.uid!==a.card.uid&&this.cardHasType(pl,C[c.id],'Dragón')));
  if(!cs.length){a.dragonChosen=true;return;}this.ask(pl,'Fuego de dragón','Puedes revelar un Dragón de tu mano o elegir uno de tu campo.',{kind:'mech',m:'dragonFire',a},cs.map(c=>({label:(this.find(c.uid)?'Elegir ':'Revelar ')+C[c.id].name,id:c.id,value:c.uid,score:this.find(c.uid)?this.stats(c).p:Number(C[c.id].p)||0})).concat([{label:'No elegir: 3 de daño',value:null,score:3}]));return true;},
 choose(pl,x,v){x.a.dragonChosen=true;const c=this.find(v)||this.P(pl).hand.find(c=>c.uid===v);x.a.card.dragonPower=c?(this.find(v)?this.stats(c).p:Number(C[c.id].p)||0):3;if(c&&!this.find(v))this.emit({t:'reveal',pl,ids:[c.id],reason:'Dragon\'s Fire'});}
});

/* Fury of the Horde: las dos cartas rojas se exilian al pagar, también si después se contrarresta. */
mech.define('exileTwoRed',{order:43,read:d=>(d.mech||{}).exileTwoRed,
 face:{label:()=> 'Exiliar dos cartas rojas de la mano',cost:()=>({g:0,c:[]}),
  ok(pl,c){return this.canAct(pl)&&this.P(pl).hand.filter(x=>x.uid!==c.uid&&(C[x.id].el||'').includes('F')).length>=2;}},
 step(pl,a){if(a.face!=='exileTwoRed')return;a.exileRed=a.exileRed||[];if(a.exileRed.length===2)return;const cs=this.P(pl).hand.filter(c=>c.uid!==a.card.uid&&!a.exileRed.includes(c.uid)&&(C[c.id].el||'').includes('F'));if(!cs.length)return false;this.ask(pl,'Coste alternativo','Exilia una carta roja ('+(a.exileRed.length+1)+'/2).',{kind:'mech',m:'exileTwoRed',a},choices(this,pl,cs).map(c=>Object.assign(c,{score:-c.score})));return true;},
 choose(pl,x,v){x.a.exileRed.push(v);}
});
P.payAdditional=function(pl,a){if(a.face==='exileTwoRed'){const ids=a.exileRed||[],h=this.P(pl).hand;if(ids.length!==2||new Set(ids).size!==2||ids.some(u=>!h.some(c=>c.uid===u&&u!==a.card.uid&&(C[c.id].el||'').includes('F'))))return false;}
 if(!B.payAdditional.call(this,pl,a))return false;for(const u of a.exileRed||[]){const h=this.P(pl).hand,c=h.splice(h.findIndex(c=>c.uid===u),1)[0];this.P(pl).exile.push(c);this.emit({t:'exile',pl,uid:c.uid,id:c.id});}return true;};

/* Warp tiene el mismo selector de caras; solo está disponible desde la mano. */
mech.define('warp',{order:89,read:d=>(d.mech||{}).warp,
 face:{label:m=>'Warp · '+m,cost:(pl,d,a,m)=>mech.cost(m),ok(pl,c,m){return this.canAct(pl)&&this.payment(pl,this.spellCost(pl,C[c.id],{zone:'hand',face:'warp'}))!==null;}},
 step(pl,a){if(a.face==='warp')a.card.warpCast=true;}
});
P.enter=function(pl,card,opt){const warped=card.warpCast;delete card.warpCast;const c=B.enter.call(this,pl,card,opt);if(c&&warped)c.warpEnd=this.s.turn;return c;};
MR.END_STAGES.push({id:'warp-end',order:23,run:function(){for(const p of this.s.players)for(const c of p.field.slice())if(c.warpEnd!=null&&c.warpEnd<=this.s.turn){const owner=c.owner==null?c.pl:c.owner;this.exileFromPlay(c);const ex=this.P(owner).exile.find(x=>x.uid===c.uid);if(ex){ex.playPl=owner;ex.playFrom=this.s.turn+1;ex.playUntil=1e9;}}}});

/* Un Augurio reutiliza la cara de hechizo, pero se baraja al resolver; no se va de Aventura. */
P.sendSpellAway=function(a,countered){const d=C[a.card.id],base=d&&d.adventureOf;if(base&&fx(C[base]).omen&&!countered){const owner=this.P(a.card.owner==null?a.pl:a.card.owner),c={uid:a.card.uid,id:base,owner:a.card.owner};owner.lib.push(c);this.shuffle(owner.lib);this.log(C[base].name+' se baraja en la biblioteca.');return;}return B.sendSpellAway.call(this,a,countered);};

/* Cuatro manás de Desolation: cualquier combinación, exclusivamente hechizos Dragón y hasta cambiar de fase. */
P.manaSources=function(pl,cost){const out=B.manaSources.call(this,pl,cost);if(!this._skipDragonPool&&cost&&cost.spellId&&C[cost.spellId]&&this.cardHasType(pl,C[cost.spellId],'Dragón'))for(let n=0;n<(this.P(pl).dragonPool||0);n++)out.unshift({uid:'dragonPool:'+n,colors:'SMNFV'});return out;};
P.pay=function(pl,cost){const plan=this.payment(pl,cost);if(plan===null)return false;const used=plan.map((uid,k)=>({uid,k})).filter(x=>typeof x.uid==='string'&&x.uid.startsWith('dragonPool:'));if(!used.length)return B.pay.call(this,pl,cost);
 const reduced=Object.assign({},cost,{c:cost.c.slice(),cast:cost.cast});for(const x of used.slice().sort((a,b)=>b.k-a.k))if(x.k<cost.c.length)reduced.c.splice(x.k,1);else reduced.g--;let ok;this._skipDragonPool=true;try{ok=B.pay.call(this,pl,reduced);}finally{this._skipDragonPool=false;}if(ok)this.P(pl).dragonPool-=used.length;return ok;};
P.clearMana=function(){for(const p of this.s.players)p.dragonPool=0;return B.clearMana.call(this);};

/* Un solo disparo por grupo de daño de combate; permite sacrificar cualquiera de quienes hicieron daño. */
P.avCombatHit=function(atk,def,n){B.avCombatHit.call(this,atk,def,n);const sources=this.fxSources(atk.pl).filter(s=>fx(s.d).descendantsFury);for(const s of sources){const key=[this.s.turn,this.s.avCombatN||0,this.s.step,s.c.uid,def].join(':');const groups=this.s.descendantGroups||(this.s.descendantGroups={});let g=groups[key];if(!g){g=groups[key]={uids:[]};this.q.push({pl:atk.pl,src:s.c,ops:[op('descendantsFury',{group:key})],name:s.d.name});}if(!g.uids.includes(atk.uid))g.uids.push(atk.uid);}};
P.die=function(list){const info=(list||[]).filter(c=>this.current(c)&&this.isCreature(c)&&!c.token).map(c=>({uid:c.uid,instance:c.instance,owner:c.owner==null?c.pl:c.owner}));const r=B.die.call(this,list);const n=info.filter(c=>!this.current(c)&&this.P(c.owner).grave.some(x=>x.uid===c.uid)).length;if(n){const k=this.s.turn,m=this.s.nontokenDeaths||(this.s.nontokenDeaths={});m[k]=(m[k]||0)+n;}return r;};
P.canAttack=function(c){return B.canAttack.call(this,c)&&(!(fx(C[c.id]).fourArtifactsAttack)||this.P(c.pl).field.filter(x=>this.permanentType(x,'artifact')).length>=4);};
P.hurt=function(c,n,dt,pl,src){const watches=c&&this.hasType(c,'Dragón')?this.fxSources(c.pl).filter(s=>fx(s.d).wrathfulDragon):[];const damaged=c&&{uid:c.uid,id:c.id,instance:c.instance,pl:c.pl,dt:this.kw(c,'deathtouch'),lifelink:this.kw(c,'lifelink')};const dealt=B.hurt.call(this,c,n,dt,pl,src);if(dealt>0)for(const w of watches)this.q.push({pl:c.pl,src:damaged,ops:[op('wrathfulDamage',{n:dealt})],name:w.d.name});return dealt;};

P.op=function(o,ctx){if(!o||o.k!=='mech')return B.op.call(this,o,ctx);const pl=ctx.pl,p=this.P(pl),src=source(this,ctx),t=this.find((ctx.targets||[])[0]),bc=this.b2Ctx(ctx);
 switch(o.a){
 case 'dragonFireDamage':if(t)this.hurt(t,ctx.src.dragonPower==null?3:Math.max(0,ctx.src.dragonPower),false,pl,ctx.src);return;
 case 'dragonMana':p.dragonPool=(p.dragonPool||0)+4;this.log('Agregas cuatro manás solo para lanzar Dragones.');return;
 case 'gadrakTreasures':{const n=(this.s.nontokenDeaths||{})[this.s.turn]||0;if(n>0)this.makeTokens(pl,'treasure',n);return;}
 case 'descendantsFury':{const group=(this.s.descendantGroups||{})[o.group];if(!group)return;const cs=group.uids.map(u=>this.find(u)).filter(c=>c&&c.pl===pl&&this.isCreature(c));if(!cs.length)return;this.ask(pl,'Furia de los descendientes','Puedes sacrificar una criatura que hizo daño de combate para buscar otra que comparta tipo.',{kind:'update022_fury',c:bc},choices(this,pl,cs).concat([{label:'No sacrificar',value:null,score:0}]));return;}
 case 'wrathfulDamage':{const targets=this.legal(pl,{tg:'any'},0,[]).filter(u=>typeof u==='string'||(this.find(u)&&!this.hasType(this.find(u),'Dragón')));if(!targets.length)return;bc.src=ctx.src;this.ask(pl,'Represalia del dragón','Elige un objetivo que no sea Dragón: '+o.n+' de daño.',{kind:'update022_wrath',c:bc,n:o.n},this.targetChoices(pl,targets,false));return;}
 case 'flushOut':{if(!p.hand.length)return;this.ask(pl,'Augurio: descartar y robar','Descarta una carta. Si lo haces, roba dos.',{kind:'update022_flush'},choices(this,pl,p.hand).map(c=>Object.assign(c,{score:-c.score})));return;}
 case 'sneakCreature':{const cs=p.hand.filter(c=>C[c.id].type==='creature');if(!cs.length)return;this.ask(pl,'Ataque furtivo','Puedes poner una criatura de tu mano en el campo con prisa. Se sacrificará en el próximo paso final.',{kind:'update022_sneak'},choices(this,pl,cs).concat([{label:'No poner ninguna',value:null,score:0}]));return;}
 case 'tremors':{const x=ctx.x||0;for(const c of this.creatures(0).concat(this.creatures(1)))if(!this.kw(c,'flying'))this.hurt(c,x,false,pl,ctx.src);if(x>=4)this.die(this.s.players.flatMap(p=>p.field).filter(c=>this.permanentType(c,'artifact')&&!this.kw(c,'indestructible')));if(x>=8)this.createTokens(pl,'upd022_lizard',1);return;}
 }
 return B.op.call(this,o,ctx);
};
P.chooseExtra=function(index,inner){const q=this.s.pending;if(!q||q.type!=='choice'||!q.action.kind.startsWith('update022_'))return B.chooseExtra.call(this,index,inner);const choice=q.choices[index];if(!choice||choice.disabled)return false;const a=q.action,v=choice.value,pl=q.pl,p=this.P(pl);this.s.pending=null;
 switch(a.kind){
 case 'update022_fury':{const c=this.find(v);if(!c)break;const types=this.creatureTypes(c).slice();this.sacrifice([c]);const rest=[];let found=null;while(p.lib.length){const card=p.lib.shift();rest.push(card);if(C[card.id].type==='creature'&&types.some(t=>this.cardHasType(pl,C[card.id],t))){found=rest.pop();break;}}this.emit({t:'reveal',pl,ids:rest.concat(found?[found]:[]).map(c=>c.id),reason:'Descendants\' Fury'});this.shuffle(rest);p.lib.push(...rest);if(found)this.enter(pl,found,{});break;}
 case 'update022_wrath':{const src=source(this,a.c),t=this.find(v),dt=src&&(this.find(src.uid)?this.kw(src,'deathtouch'):src.dt),ll=src&&(this.find(src.uid)?this.kw(src,'lifelink'):src.lifelink);let dealt=0;if(typeof v==='string')dealt=this.damageToPlayer(+v.slice(1),a.n,pl,src)||0;else if(t&&!this.hasType(t,'Dragón'))dealt=this.hurt(t,a.n,dt,pl,src)||0;if(ll&&dealt)this.gain(pl,dealt);break;}
 case 'update022_flush':{const c=p.hand.find(x=>x.uid===v);if(c&&this.discard(pl,v,true))this.draw(pl,2);break;}
 case 'update022_sneak':{const k=p.hand.findIndex(c=>c.uid===v);if(k>=0){const c=this.enter(pl,p.hand.splice(k,1)[0],{});if(c){c.tkw=(c.tkw||[]).concat('haste');c.b2sacEnd=this.s.turn;}}break;}
 }
 if(!inner)this.continueAfterChoice();return true;
};
/* Las caras de hechizo deben existir también al restaurar una decisión tras reiniciar la app. */
for(const [base,name]of [['upd022_hob_109','Spew Flame'],['upd022_tdm_124','Flush Out']]){
 const face=C[P.advCard.call({},base)];face.name=name;face.displayName=name;
}
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
