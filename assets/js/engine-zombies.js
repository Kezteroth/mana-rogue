/* Extensión del demo Dimir. Decisiones y referencias de permanentes se guardan como JSON.
 * Las habilidades se resuelven en las ventanas del prototipo; no es una pila universal de Magic. */
(function(MR){'use strict';
 const {Duel,CARDS:C,hasSubtype,parseCost}=MR,P=Duel.prototype;
 const base={die:P.die,enter:P.enter,hurt:P.hurt,extraOp:P.extraOp,choose:P.chooseExtra,canActivate:P.canActivate,activate:P.activate,pay:P.pay,endCombat:P.endCombat,attack:P.declareAttackers,blocks:P.declareBlockers};
 const zombie=c=>c&&MR.hasSubtype(C[c.id],'Zombi');
 P.zombies=function(i){return this.creatures(i).filter(c=>this.hasType?this.hasType(c,'Zombi'):zombie(c));};
 P.enter=function(i,card,opt){
   opt=Object.assign({},opt);const d=C[card.id];
   if(d.horde) opt.counters=(opt.counters||0)+this.zombies(i).length+this.P(i).grave.filter(c=>this.cardHasType?this.cardHasType(i,C[c.id],'Zombi'):zombie(c)).length;
   return base.enter.call(this,i,card,opt);
 };
 // Se captura la habilidad antes de las muertes simultáneas; las fichas no regresan desde el cementerio.
 P.die=function(list){
   const triggers=list.filter(c=>this.current(c)&&C[c.id].type==='creature'&&this.kw(c,'undying')&&!(C[c.id].dies||[]).some(o=>o.k==='undying'));
   base.die.call(this,list);
   for(const c of triggers)this.q.push({pl:c.pl,src:c,ops:[{k:'undying'}],name:C[c.id].name+' · resiliencia'});
 };
 P.hurt=function(c,n,dt){
   if(n>0&&C[c.id].horde){ if(c.counters>0)this.addCounters(c,-1);this.emit({t:'prevent',uid:c.uid,n});this.log('Unbreathing Horde previene '+n+' daños y retira un contador si tiene.');return 0; }
   return base.hurt.call(this,c,n,dt);
 };
 P.manaColors=function(c){const d=C[c.id];if(d.dinosaurMana)return 'SMNFV';if(d.tainted&&!this.lands(c.pl).some(l=>(C[l.id].landTypes||[]).includes('Swamp')))return '';return d.el;};
 P.pay=function(i,cost){
   const pay=this.payment(i,cost);if(pay===null)return false;
   // Las primeras fuentes pagan los símbolos de color; el resto paga genérico con maná incoloro cuando es posible.
   let pain=0;pay.forEach((uid,k)=>{const c=this.find(uid);c.tapped=true;this.emit({t:'tap',uid});if(k<cost.c.length&&C[c.id].painland)pain++;});
   if(pain){this.hit(i,pain);this.log('Underground River te hace '+pain+' daño al producir maná de color.');}return true;
 };
 P.secondMainTriggers=function(){
   const s=this.s;if(s.phase!=='main2'||s.winner!==null||s.secondMainTurn===s.turn)return;
   s.secondMainTurn=s.turn;
   if(s.zombieCombatTurn===s.turn)for(const c of this.creatures(s.active))if(C[c.id].monarch)this.q.push({pl:s.active,src:c,ops:[{k:'monarch_return'}],name:C[c.id].name});
   this.flush();
 };
 P.endCombat=function(){base.endCombat.call(this);this.secondMainTriggers();};
 P.declareAttackers=function(i,uids){const out=base.attack.call(this,i,uids);if(out)this.secondMainTriggers();return out;};
 P.declareBlockers=function(i,map){
   const out=base.blocks.call(this,i,map);if(!out)return out;
   for(const u of Object.keys(this.s.blocks)){
     const c=this.find(+u);if(!c)continue;
     const n=(C[c.id].afflict||0)+((this.hasType?this.hasType(c,'Zombi'):zombie(c))?this.creatures(c.pl).filter(x=>C[x.id].monarch&&x.uid!==c.uid).length*3:0);
     if(n)this.q.push({pl:c.pl,src:c,ops:[{k:'lose',w:'opp',n}],name:'Afligir '+n});
   }
   this.flush();return true;
 };
 P.extraOp=function(o,ctx){
   const pl=ctx.pl,p=this.P(pl),src=this.current(ctx.src);
   if(o.k==='archghoul'){
     if(!p.lib.length)return;
     const c=p.lib[0],choices=[];
     if(this.cardHasType?this.cardHasType(pl,C[c.id],'Zombi'):zombie(c))choices.push({label:'Revelar y poner en mi mano',id:c.id,value:'hand',score:10});
     choices.push({label:'Poner en mi cementerio',id:c.id,value:'mill',score:(this.cardHasType?this.cardHasType(pl,C[c.id],'Zombi'):zombie(c))?2:C[c.id].type==='land'&&this.lands(pl).length<5?-2:2},{label:'Dejar encima de la biblioteca',id:c.id,value:'keep',score:1});
     this.ask(pl,'Archghoul of Thraben','Mira la primera carta. Puedes tomarla si es Zombi, dejarla arriba o ponerla en el cementerio.',{kind:'archghoul',uid:c.uid},choices);return;
   }
   if(o.k==='undying'){
     const old=ctx.src;if(!old||old.token||old.counters>0)return;
     const k=p.grave.findIndex(c=>c.uid===old.uid);if(k>=0)this.enter(pl,p.grave.splice(k,1)[0],{counters:1,fromGrave:true});return;
   }
   if(o.k==='endless_ranks'){
     const n=Math.floor(this.zombies(pl).length/2);for(let k=0;k<n;k++)this.enter(pl,this.mk('bt_zombie'),{token:true});return;
   }
   if(o.k==='necro_copy'){
     // Copia valores impresos, nunca contadores, daño, giro ni la condición de ficha del original.
     if(ctx.it)this.enter(pl,this.mk(ctx.it.id),{token:true});return;
   }
   if(o.k==='grimgrin_attack'){
     const cs=this.legal(pl,{tg:'opp'},0,[]).map(uid=>this.find(uid)).filter(Boolean);if(!cs.length)return;
     this.ask(pl,'Grimgrin · al atacar','Destruye una criatura del defensor; después Grimgrin recibe un contador +1/+1.',{kind:'grim_attack',source:ctx.src},cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:MR.AI?MR.AI.val(this,c):this.stats(c).p})));return;
   }
   if(o.k==='monarch_return'){
     this.op({k:'mill',n:3,w:'you'},ctx);
     const cs=p.grave.filter(c=>C[c.id].type==='creature');if(!cs.length)return;
     this.ask(pl,'Lost Monarch of Ifnir','Un Zombi hizo daño de combate a un jugador este turno. Has molido tres; puedes recuperar una criatura.',{kind:'monarch_return'},cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:5+parseCost(C[c.id].cost).mv})).concat([{label:'No recuperar',value:null,score:0}]));return;
   }
   return base.extraOp.call(this,o,ctx);
 };
 P.graveCreatures=function(){const out=[];for(let i=0;i<2;i++)for(const c of this.P(i).grave)if(C[c.id].type==='creature')out.push({c,owner:i});return out;};
 P.canActivate=function(uid){
   const c=this.find(uid);if(!c)return false;const d=C[c.id];
   if(d.activated==='grimgrin')return this.canInstant(c.pl)&&this.creatures(c.pl).some(x=>x.uid!==uid);
   if(d.activated==='reaper')return this.canInstant(c.pl)&&!c.tapped&&(!c.sick||this.kw(c,'haste'))&&this.payment(c.pl,{g:2,c:['N']})!==null&&this.graveCreatures().length>0;
   return base.canActivate.call(this,uid);
 };
 P.activate=function(pl,uid){
   const c=this.find(uid);if(!c||c.pl!==pl||!this.canActivate(uid))return false;
   const d=C[c.id];
   if(d.activated==='grimgrin'){
     const cs=this.creatures(pl).filter(x=>x.uid!==uid);
     this.ask(pl,'Grimgrin · sacrificar','Sacrifica otra criatura para enderezar a Grimgrin y ponerle un contador +1/+1.',{kind:'grim_sac',source:{uid,instance:c.instance}},cs.map(x=>({label:'Sacrificar '+C[x.id].name,id:x.id,value:x.uid,score:(c.tapped?50:0)+(x.token?20:0)+(this.kw(x,'undying')&&!x.counters?18:0)-(MR.AI?MR.AI.val(this,x):this.stats(x).p)})).concat([{label:'Cancelar',value:null,score:-10000}]));return true;
   }
   if(d.activated==='reaper'){
     this.ask(pl,'Cemetery Reaper · exiliar','Paga {2}{N} y gira el Segador: exilia una criatura de cualquier cementerio y crea un Zombi 2/2.',{kind:'reaper',source:{uid,instance:c.instance}},this.graveCreatures().map(x=>({label:C[x.c.id].name+' · '+(x.owner===pl?'tu cementerio':'cementerio rival'),id:x.c.id,value:x.c.uid,score:x.owner===pl?1:10})).concat([{label:'Cancelar',value:null,score:-10000}]));return true;
   }
   return base.activate.call(this,pl,uid);
 };
 P.chooseExtra=function(index,inner){
   const q=this.s.pending;if(!q||q.type!=='choice'||!Number.isInteger(index)||!q.choices[index]||q.choices[index].disabled)return false;
   const a=q.action,pl=q.pl,p=this.P(pl),value=q.choices[index].value;
   if(!['archghoul','grim_attack','grim_sac','reaper','monarch_return'].includes(a.kind))return base.choose.call(this,index,inner);
   this.s.pending=null;
   if(a.kind==='archghoul'){
     const c=p.lib[0];if(c&&c.uid===a.uid){if(value==='hand'&&(this.cardHasType?this.cardHasType(pl,C[c.id],'Zombi'):zombie(c))){p.hand.push(p.lib.shift());this.emit({t:'reveal',pl,ids:[c.id]});this.emit({t:'draw',pl,id:c.id,uid:c.uid});}else if(value==='mill'){p.grave.push(p.lib.shift());this.emit({t:'mill',pl,id:c.id,uid:c.uid});}}
   }else if(a.kind==='monarch_return'){
     const k=p.grave.findIndex(c=>c.uid===value&&C[c.id].type==='creature');if(k>=0){const c=p.grave.splice(k,1)[0];p.hand.push(c);this.emit({t:'draw',pl,id:c.id,uid:c.uid,from:'grave'});}
   }else if(a.kind==='grim_attack'){
     const target=this.find(value);if(target&&this.legal(pl,{tg:'opp'},0,[]).includes(value)){this.crime(pl,[value]);const ability={kind:'grimDestroy55'};const ctx={pl,src:a.source,targets:[value]};if(!this.offerWard(pl,value,{kind:'ability',a:ability,ctx}))this.abilityEffect(ability,ctx);}
   }else if(a.kind==='grim_sac'&&value!=null){
     const src=this.current(a.source),victim=this.find(value);if(src&&victim&&victim.pl===pl&&victim.uid!==src.uid){this.sacrifice([victim]);if(this.current(a.source)){src.tapped=false;this.emit({t:'untap',uid:src.uid});this.addCounters(src,1);}}
   }else if(a.kind==='reaper'&&value!=null){
     const src=this.current(a.source),x=this.graveCreatures().find(x=>x.c.uid===value);
     if(src&&x&&!src.tapped&&(!src.sick||this.kw(src,'haste'))&&this.pay(pl,{g:2,c:['N']})){
       src.tapped=true;this.emit({t:'tap',uid:src.uid});const owner=this.P(x.owner);owner.grave=owner.grave.filter(c=>c.uid!==value);owner.exile.push({uid:value,id:x.c.id,owner:x.owner});this.emit({t:'exile',pl:x.owner,uid:value,id:x.c.id});this.enter(pl,this.mk('bt_zombie'),{token:true});
     }
   }
   if(!inner)this.continueAfterChoice();return true;
 };
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
