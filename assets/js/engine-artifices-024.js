/* C2/C3/C4: reglas compartidas de artefactos. Las decisiones y permisos viven en s (JSON).
 * Se carga antes de engine-causas.js para conservar las animaciones de salida existentes. */
(function(MR){'use strict';
const {Duel,CARDS:C,mech,parseCost}=MR,P=Duel.prototype,AV=MR.AV_OPS;
const F=d=>MR.fxData(d),clone=x=>JSON.parse(JSON.stringify(x)),mv=id=>parseCost(C[id].cost).mv;
const B={};for(const k of ['enter','die','draw','afterCast','abilities','abilityOK','abilityTargets','useAbility','b2Run','b2Left','manaSources','payment','pay','resolve','chooseExtra','isCreature','permanentType','stats','kw','filterMatch','avCombatHit','finishStartTurn','cleanup','sba','checkLife','finish','addCounters','gravePermission','b2GraveAbilities','canExternal','castExternal','playable','mainPlayable','sendSpellAway'])B[k]=P[k];
const op=(a,x)=>Object.assign({k:'mech',a},x||{});
const sources=(g,pl,key)=>g.fxSources(pl).filter(s=>F(s.d)[key]);
const src=(g,ctx)=>ctx.src&&(g.current(ctx.src)||ctx.src);
const options=(g,cs,bonus)=>cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)+(bonus||0)}));
const done=(g,pl,c,ops,it)=>g.q.push({pl,src:c,ops,name:c&&C[c.id]?C[c.id].name:'Artefactos',it});
const count=c=>Object.values(c.avCounters||{}).reduce((a,n)=>a+Math.max(0,n),Math.abs(c.counters||0));
const named=(c,k)=>(c&&c.avCounters&&c.avCounters[k])||0;
const art=(g,c)=>g.permanentType(c,'artifact');
const num=(g,n,ctx,def)=>n==null?def:typeof n==='number'?n:g.b2N(n,ctx);
const cardArt=d=>MR.hasCardType(d,'artifact');
const all= g=>g.s.players.flatMap(p=>p.field);
P.cpCounter=function(c,k,n){if(!c||!this.current(c)||!(n>0))return;if(k==='charge'&&art(this,c))n=(n+sources(this,c.pl,'extraCharge24').length)*Math.pow(2,sources(this,c.pl,'doubleCharges24').length);n*=2**this.seasons(c.pl,'doubleCounters');c.avCounters=c.avCounters||{};c.avCounters[k]=(c.avCounters[k]||0)+n;this.emit({t:'ctr',uid:c.uid,n:0,kind:k,amount:n});};
P.cpRemove=function(c,k,n){if(!c||named(c,k)<n)return false;c.avCounters[k]-=n;this.emit({t:'ctr',uid:c.uid,n:0,kind:k,amount:-n});return true;};
P.cpMatch=function(c,f,pl){return !f||this.filterMatch(f,C[c.id],pl,c.pl==null?null:c);};
P.filterMatch=function(f,d,pl,c){if(f&&f.token&&!c)return false;if(f&&f.attacking&&!(c&&(this.s.attackers||[]).includes(c.uid)))return false;return B.filterMatch.call(this,f,d,pl,c);};

/* Estáticas de tipos, fuerza, protecciones y animación de Vehículos/Naves. */
P.isCreature=function(c){if(c){const f=F(C[c.id]),mods=this._cpEntering24&&this._cpEntering24.uid===c.uid?this._cpEntering24.mods:null;if(c.cpCreature24||mods&&mods.creature||c.cpCrewTurn===this.s.turn||c.cpCreatureTurn===this.s.turn||(f.station24&&named(c,'charge')>=f.station24)||(f.fireCreature24&&named(c,'fire')>=f.fireCreature24))return true;}return B.isCreature.call(this,c);};
P.permanentType=function(c,t){if(!c)return false;if(t==='creature')return this.isCreature(c);return ((c.cpCardTypes||[]).includes(t)||(this._cpEntering24&&this._cpEntering24.uid===c.uid&&(this._cpEntering24.mods.cardTypes||[]).includes(t))||B.permanentType.call(this,c,t));};
P.stats=function(c){const s=B.stats.call(this,c);if(!c)return s;const d=C[c.id],f=F(d),em=this._cpEntering24&&this._cpEntering24.uid===c.uid?this._cpEntering24.mods:null;
 const base=c.cpBaseTurn&&c.cpBaseTurn.turn===this.s.turn?c.cpBaseTurn:c.cpBase24||em&&em.base;
 if(base){s.p+=base.p-(d.p||0);s.t+=base.t-(d.t||0);}
 if(f.deviceArtifactPower&&!this.blanked(c))s.p+=this.P(c.pl).field.filter(x=>x.uid!==c.uid&&art(this,x)).length;
 if(this.isCreature(c)&&art(this,c))for(const x of sources(this,c.pl,'stationAnthem24'))if(named(x.c,'charge')>=F(x.d).station24){s.p++;s.t++;}
 for(const eq of this.attachedTo(c))if(F(C[eq.id]).gavel24){s.p+=count(eq);s.t+=count(eq);}
 return s;};
P.kw=function(c,k){if(c&&!this.blanked(c)){if((c.cpKw24||[]).includes(k))return true;
  if(k==='hexproof'&&art(this,c)&&sources(this,c.pl,'artifactHexproof24').length)return true;
  const f=F(C[c.id]);if(f.station24&&named(c,'charge')>=f.station24&&(f.stationKw24||[]).includes(k))return true;
  if(k==='flying'&&this.isCreature(c)&&art(this,c)&&sources(this,c.pl,'stationFlyingTeam24').some(s=>named(s.c,'charge')>=F(s.d).station24))return true;
  if(k==='double'&&this.attachedTo(c).some(x=>F(C[x.id]).gavel24&&count(x)>=4))return true;
 }return B.kw.call(this,c,k);};
P.addCounters=function(c,n){if(n<0&&this.isCreature(c)&&sources(this,c.pl,'noMinusCounters24').length)return;return B.addCounters.call(this,c,n);};
const protectedPlayer=(g,pl)=>sources(g,pl,'cantLose24').length>0;
P.checkLife=function(){if(this.s.winner!==null)return;const dead=[0,1].filter(pl=>this.P(pl).life<=0&&!protectedPlayer(this,pl));if(dead.length===2)return this.finish(2,'Ambos jugadores han caído.');if(dead.length)return this.finish(1-dead[0],'Las vidas del rival llegaron a 0.');};
P.finish=function(w,why){if((w===0||w===1)&&protectedPlayer(this,1-w))return;return B.finish.call(this,w,why);};
const oldWin=AV.winGame;AV.winGame=function(o,ctx,pl){if(!protectedPlayer(this,1-pl))return oldWin.call(this,o,ctx,pl);};
P.sba=function(){B.sba.call(this);if(this.s.pending||this.s.winner!==null)return;for(const pl of [0,1])if(!protectedPlayer(this,1-pl)&&sources(this,pl,'reactorWin24').some(s=>named(s.c,'charge')>=20)){AV.winGame.call(this,{}, {pl},pl);return;}};

/* Reducción por maná total de artefactos no criatura e improvisar. */
mech.define('noncreatureArtifactDiscount24',{read:d=>F(d).noncreatureArtifactDiscount24,
 discount(pl){return this.P(pl).field.filter(c=>art(this,c)&&!this.isCreature(c)).reduce((n,c)=>n+mv(c.id),0);}});
P.cpManaDefs=function(pl,cost,existing){const out=[],available=existing||B.manaSources.call(this,pl,cost||{g:0,c:[]}),have=new Set(available.filter(x=>!x.card||!F(C[x.card.id]).deviceMana).map(x=>x.card&&x.card.uid));
 for(const c of this.P(pl).field){if(c.tapped||this.blanked(c)||have.has(c.uid)||this.isCreature(c)&&c.sick&&!this.kw(c,'haste'))continue;
  const f=F(C[c.id]);let m=f.deviceMana&&Object.assign({},f.deviceMana);
  if(!m&&this.isCreature(c)&&art(this,c)&&sources(this,pl,'artifactManaGrant').length)m={colors:'C',for:'artifactOrAbility'};
  if(!m&&art(this,c)&&sources(this,pl,'nonHandArtifactMana24').length)m={colors:'M',for:'nonhand'};
  if(!m)continue;let colors=m.colors||'C';const d=cost&&cost.spellId&&C[cost.spellId];
  if(m.for==='artifactOrAbility'&&!(d&&cardArt(d)||cost&&cost.b2src&&cardArt(C[cost.b2src])))continue;
  if(m.for==='nonhand'&&!(cost&&cost.isSpell&&cost.cast&&cost.cast.zone!=='hand'))continue;
  if(m.for==='artifactSpell'&&!(d&&cardArt(d)))continue;
  if(m.artifactColors&&d&&cardArt(d))colors+=m.artifactColors;
  if(m.artifactConditionalColors&&this.P(pl).life>0&&this.P(pl).field.some(x=>art(this,x)))colors+=m.artifactConditionalColors;
  const n=m.n==='charge'?named(c,'charge'):m.n||1;if(n>0)out.push({c,m,colors,n});
 }return out;};
P.manaSources=function(pl,cost){cost=cost||{g:0,c:[]};const raw=B.manaSources.call(this,pl,cost),out=raw.filter(x=>!x.card||!F(C[x.card.id]).deviceMana);if(this._cpSkipMana24)return out;
 if(this.P(pl).field.some(c=>{const f=F(C[c.id]);return f.deviceMana||f.artifactManaGrant||f.nonHandArtifactMana24;}))for(const x of this.cpManaDefs(pl,cost,raw)){const assigned=this._cpManaColors24&&this._cpManaColors24[x.c.uid];for(let k=0;k<x.n;k++)out.push({uid:'cpMana:'+x.c.uid+':'+k,colors:assigned||x.colors,card:x.c});}
 if(cost.spellId&&F(C[cost.spellId]).improvise24){const have=new Set(out.map(x=>x.card&&x.card.uid));for(const c of this.P(pl).field)if(!c.tapped&&art(this,c)&&!have.has(c.uid))out.push({uid:'cpImprovise:'+c.uid,colors:'C',card:c});}
 return out;};
P.payment=function(pl,cost){if(this._cpManaColors24||this._cpSkipMana24||!this.P(pl).field.some(c=>!c.tapped&&F(C[c.id]).deviceMana&&F(C[c.id]).deviceMana.singleColor&&named(c,'charge')>1))return B.payment.call(this,pl,cost);const groups=this.cpManaDefs(pl,cost).filter(x=>x.m.singleColor&&x.n>1);
 if(!groups.length)return B.payment.call(this,pl,cost);const wanted=[...new Set((cost.c||[]).flatMap(x=>Array.isArray(x)?x:[x]).filter(e=>e!=='C'))];if(!wanted.length)wanted.push('M');let plan=null,chosen=null;
 const walk=(i,colors)=>{if(i===groups.length){this._cpManaColors24=colors;try{plan=B.payment.call(this,pl,cost);}finally{this._cpManaColors24=null;}if(plan){chosen=Object.assign({},colors);return true;}return false;}for(const e of wanted)if(walk(i+1,Object.assign({},colors,{[groups[i].c.uid]:e})))return true;return false;};walk(0,{});this._cpPaymentColors24=chosen;return plan;};
P.pay=function(pl,cost){const plan=this.payment(pl,cost);if(plan===null)return false;const defs=this.cpManaDefs(pl,cost),colors=this._cpPaymentColors24||{},special=plan.map((u,k)=>({u,k})).filter(x=>typeof x.u==='string'&&/^cp(Mana|Improvise):/.test(x.u));if(!special.length)return B.pay.call(this,pl,cost);
 const reduced=Object.assign({},cost,{c:cost.c.slice(),cast:cost.cast});for(const x of special.slice().sort((a,b)=>b.k-a.k))if(x.k<cost.c.length)reduced.c.splice(x.k,1);else reduced.g--;
 let ok;this._cpSkipMana24=true;try{ok=B.pay.call(this,pl,reduced);}finally{this._cpSkipMana24=false;}if(!ok)return false;
 for(const uid of [...new Set(special.map(x=>+x.u.split(':')[1]))]){const c=this.find(uid);if(!c)continue;const used=special.filter(x=>+x.u.split(':')[1]===uid),x=defs.find(d=>d.c.uid===uid);c.tapped=true;this.emit({t:'tap',uid});if(!x)continue;
  const chosen=colors[uid]||(x.m.singleColor?x.colors[0]:null);let usedColor=chosen;
  for(const a of used)if(a.k<cost.c.length){const es=[].concat(cost.c[a.k]);usedColor=chosen||es.find(e=>x.colors.includes(e));}
  usedColor=usedColor||x.colors[0];if(x.m.pain&&usedColor!=='C')this.damageToPlayer(pl,1,pl,c);
  if(x.n>used.length){const pool=this.P(pl).manaPool||(this.P(pl).manaPool={});pool[usedColor]=(pool[usedColor]||0)+x.n-used.length;}
 }return true;};

/* Costes alternativos y mecánicas de lanzamiento. */
mech.define('multikicker24',{order:21,read:d=>F(d).multikicker24,
 step(pl,a,m,d){if(!m.multikicker24||a.cpKicks!=null||a.free)return;const choices=[];for(let n=0;n<=Math.floor(this.manaSources(pl,{g:0,c:[]}).length/m.multikicker24);n++)if(this.payment(pl,this.spellCost(pl,d,Object.assign({},a,{cpKicks:n})))!==null)choices.push({label:'Estímulos: '+n,value:n,score:n});this.ask(pl,'Multiestímulo','Paga dos manás por contador de carga.',{kind:'mech',m:'multikicker24',a},choices);return true;},
 choose(pl,x,v){x.a.cpKicks=v;x.a.card.cpKicks=v;},cost(pl,d,a,out,m){out.g+=(a.cpKicks||0)*m;}});
mech.define('demonstrate24',{order:44,read:d=>F(d).demonstrate24,
 step(pl,a,m,d){if(!m.demonstrate24||a.cpDemonstrate!=null||a.zone==='copy')return;this.ask(pl,'Demostrar','Puedes copiar el hechizo; si lo haces, el rival también recibe una copia.',{kind:'mech',m:'demonstrate24',a},[{label:'Copiar para ambos',value:true,score:4},{label:'Solo mi hechizo',value:false,score:3}]);return true;},choose(pl,x,v){x.a.cpDemonstrate=v;}});
P.cpUnblocked=function(pl){return (this.s.attackers||[]).map(u=>this.find(u)).filter(c=>c&&c.pl===pl&&!((this.s.blocks||{})[c.uid]||[]).length);};
mech.define('sneak24',{order:45,read:d=>F(d).sneak24,
 face:{label:m=>'Sneak · '+m,cost:(pl,d,a,m)=>mech.cost(m),available(pl,c,m,zone){return !!m&&zone==='hand'&&this.s.active===pl&&this.s.phase==='combat'&&['blocks','tricks'].includes(this.s.step);},ok(pl,c,m){return this.cpUnblocked(pl).length>0&&this.payment(pl,this.spellCost(pl,C[c.id],{zone:'hand',face:'sneak24'}))!==null;}},
 step(pl,a){if(a.face!=='sneak24'||a.cpSneakReturn!=null)return;const cs=this.cpUnblocked(pl);if(!cs.length)return false;this.ask(pl,'Sneak: coste adicional','Devuelve a la mano un atacante tuyo no bloqueado.',{kind:'mech',m:'sneak24',a},options(this,cs).map(c=>Object.assign(c,{score:-c.score})));return true;},choose(pl,x,v){x.a.cpSneakReturn=v;}});
const PA=P.payAdditional;P.payAdditional=function(pl,a){if(a.face==='sneak24'&&!this.cpUnblocked(pl).some(c=>c.uid===a.cpSneakReturn))return false;if(!PA.call(this,pl,a))return false;if(a.face==='sneak24'){this.bounce(this.find(a.cpSneakReturn));a.card.cpSneakCast=true;}return true;};
P.afterCast=function(pl,a){a.card.cpWasCast24=true;B.afterCast.call(this,pl,a);
 if(a.cpDemonstrate){for(const who of [pl,1-pl]){const cp=Object.assign({},clone(a),{card:this.mk(a.card.id),pl:who,zone:'copy',b2copy:true,cpDemonstrate:false,wards:[],priorityPassed:false});this.s.stack.push(cp);}}
 if(['instant','sorcery'].includes(C[a.card.id].type)&&this.P(pl).cpNextSpellCopy===this.s.turn&&!a.b2copy){delete this.P(pl).cpNextSpellCopy;const cp=Object.assign({},clone(a),{card:this.mk(a.card.id),pl,zone:'copy',b2copy:true,cpDemonstrate:false,wards:[],priorityPassed:false});this.s.stack.push(cp);this.log('Se crea una copia de '+C[a.card.id].name+'.');if(cp.targets.length)this.cpSpellCopyTargets(pl,cp,0);}
 if(a.cpUseTop24)this.P(pl).cpTopTurn=this.s.turn;
};

/* Entrada, salida, contadores de carga y habilidades que miran los artefactos. */
P.enter=function(pl,card,opt){opt=Object.assign({},opt||{});const flags={x:card.xPaid,kicks:card.cpKicks||0,sneak:card.cpSneakCast,cast:card.cpWasCast24};delete card.cpSneakCast;delete card.cpWasCast24;
 const previous=this._cpEntering24;if(opt.cpMods)this._cpEntering24={uid:card.uid,mods:opt.cpMods};const before=this.q.length;let c;try{c=B.enter.call(this,pl,card,opt);}finally{this._cpEntering24=previous;}if(!c)return c;
 this.cpApplyMods(c,opt.cpMods||{});c.cpWasCast24=!!flags.cast;const f=F(C[c.id]);if(flags.sneak){c.tapped=true;c.sick=false;if(this.s.phase==='combat')this.s.attackers.push(c.uid);}
 if(f.initialCharge24)this.cpCounter(c,'charge',f.initialCharge24==='x'?flags.x||0:flags.kicks);
 for(const [kind,n]of Object.entries(f.initialCounters24||{}))this.cpCounter(c,kind,n);
 if(f.station24){const n=sources(this,pl,'spacecraftCharges24').reduce((n,s)=>n+F(s.d).spacecraftCharges24,0);if(n)this.cpCounter(c,'charge',n);}
 if(art(this,c))(this.s.cpArtifactEntered||(this.s.cpArtifactEntered={}))[pl]=this.s.turn;
 for(const s of sources(this,pl,'rimefire24'))if(s.c.cpChosenType&&this.hasType(c,s.c.cpChosenType))done(this,pl,s.c,[op('cpCounter',{kind:'charge',n:1})]);
 if(this.isCreature(c))for(const s of sources(this,pl,'rapid24'))if(s.c.uid!==c.uid){if((c.cpBase24?c.cpBase24.p:C[c.id].p)===1)done(this,pl,s.c,[op('cpGrantIt',{kw:'haste'})],{uid:c.uid,id:c.id});if(!flags.cast)done(this,pl,s.c,[{k:'ctr',n:1,w:'self'},{k:'pump',w:'self',p:0,t:0,kw:['unblockable']}]);}
 if(art(this,c)||this.isCreature(c)){const n=sources(this,pl,'panharmonicon24').length;if(n){const additions=this.q.slice(before).filter(t=>t.pl===pl&&!t.relic&&t.src&&this.find(t.src.uid));const factor=this.isCreature(c)&&this.hasType(c,'Mago')&&this.fxSources(pl).some(s=>(F(s.d).static||{}).wizardEcho)?2:1;for(let k=0;k<n;k++)for(const t of additions.slice(0,Math.ceil(additions.length/factor)))this.q.push(clone(t));}}
 return c;};
P.cpApplyMods=function(c,m){if(!c)return;if(m.copiable)c.cpCopiable24=clone(m);if(m.base)c.cpBase24=clone(m.base);if(m.creature)c.cpCreature24=true;if(m.types)c.extraTypes=[...new Set((c.extraTypes||[]).concat(m.types))];if(m.cardTypes)c.cpCardTypes=[...new Set((c.cpCardTypes||[]).concat(m.cardTypes))];if(m.kw)c.cpKw24=[...new Set((c.cpKw24||[]).concat(m.kw))];if(m.notLegendary)c.notLegendary=true;};
P.b2Left=function(c,pl){const f=F(C[c.id]);if(!c.cpLeftInstance24||c.cpLeftInstance24!==c.instance){c.cpLeftInstance24=c.instance;for(const t of f.on||[])if(t.when==='leaves')done(this,pl,{uid:c.uid,id:c.id,instance:c.instance},t.ops);}return B.b2Left.call(this,c,pl);};
P.die=function(list){const q=this.q.length,look=[0,1].map(pl=>sources(this,pl,'moveCountersOnDeath24')),info=(list||[]).filter(c=>this.current(c)).map(c=>({uid:c.uid,id:c.id,instance:c.instance,pl:c.pl,owner:c.owner==null?c.pl:c.owner,artifact:art(this,c),counters:c.counters||0,avCounters:clone(c.avCounters||{}),base:c.cpBase24}));const r=B.die.call(this,list);
 for(const t of this.q.slice(q)){const x=info.find(x=>t.src&&t.src.uid===x.uid);if(x)t.src=Object.assign({},t.src,{counters:x.counters,avCounters:x.avCounters});}
 for(const x of info)if(x.artifact&&!this.current(x)&&this.P(x.owner).grave.some(c=>c.uid===x.uid)&&(x.counters!==0||Object.values(x.avCounters).some(n=>n>0)))for(const s of look[x.pl])done(this,x.pl,s.c,[op('cpTransferCounters')],x);
 return r;};
P.avCombatHit=function(c,pl,n){B.avCombatHit.call(this,c,pl,n);for(const t of F(C[c.id]).on||[])if(t.when==='hit')done(this,c.pl,c,t.ops,{uid:c.uid,id:c.id});};
P.draw=function(pl,n){for(let k=0;k<(n||1);k++){const before=this.P(pl).hand.length;B.draw.call(this,pl,1);const gained=Math.max(0,this.P(pl).hand.length-before);for(let j=0;j<gained;j++){const m=this.s.cpDraws||(this.s.cpDraws={}),key=pl+':'+this.s.turn;m[key]=(m[key]||0)+1;for(const s of sources(this,pl,'deviceDrawCounter')){const f=F(s.d).deviceDrawCounter;if(m[key]<=f.max)done(this,pl,s.c,[op('cpCounter',{kind:f.kind,n:1})]);}}}};
P.finishStartTurn=function(pl){if(this.s.cpUntapTurn!==this.s.turn){this.s.cpUntapTurn=this.s.turn;if(sources(this,1-pl,'unwinding24').length)for(const c of this.P(1-pl).field)if(art(this,c)){if(c.stun>0){c.stun--;continue;}c.tapped=false;this.emit({t:'untap',uid:c.uid});}}
 B.finishStartTurn.call(this,pl);if(this.s.phase==='main1'&&this.s.winner===null&&this.s.cpParadigmTurn!==this.s.turn){this.s.cpParadigmTurn=this.s.turn;for(const id of Object.values(this.P(pl).cpParadigms||{}))done(this,pl,{id},[op('cpParadigm',{id})]);this.flush();}};
P.cleanup=function(pl){for(const c of all(this))if(c.cpRestore24){const s=c.cpRestore24;for(const k of ['id','originalCardId','notLegendary','cpBase24','cpCreature24','cpCardTypes','extraTypes','cpKw24','cpCopiable24','cpName24']){if(s[k]===undefined)delete c[k];else c[k]=s[k];}delete c.cpRestore24;delete c.cpBaseTurn;}return B.cleanup.call(this,pl);};
P.sendSpellAway=function(a,countered){const f=F(C[a.card.id]);if(f.paradigm24&&!countered&&!a.b2copy){const p=this.P(a.pl);p.exile.push(a.card);(p.cpParadigms||(p.cpParadigms={}))[C[a.card.id].name]=a.card.id;this.emit({t:'exile',pl:a.pl,uid:a.card.uid,id:a.card.id});return;}return B.sendSpellAway.call(this,a,countered);};

/* Permisos de mano, cementerio y biblioteca; los bots usan la misma validación. */
P.gravePermission=function(pl,c){return (this.P(pl).cpGravePermit||{})[c.uid]===this.s.turn||B.gravePermission.call(this,pl,c);};
P.canExternal=function(pl,uid,zone){if(zone!=='library')return B.canExternal.call(this,pl,uid,zone);const c=this.P(pl).lib[0],ss=sources(this,pl,'topArtifacts24');if(!c||c.uid!==uid||!cardArt(C[c.id])||!ss.some(s=>F(s.d).topArtifacts24==='any'||this.s.active===pl&&this.P(pl).cpTopTurn!==this.s.turn))return B.canExternal.call(this,pl,uid,zone);
 const d=C[c.id];if(!(d.type==='instant'||(d.kw||[]).includes('flash')||sources(this,pl,'artifactFlash24').length?this.canInstant(pl):this.canAct(pl)))return false;return this.payment(pl,this.spellCost(pl,d,{zone:'library',card:c,targets:[]}))!==null;};
P.castExternal=function(pl,uid,zone){if(zone==='library'&&sources(this,pl,'topArtifacts24').length&&this.canExternal(pl,uid,zone)){const c=this.P(pl).lib[0];return this.launch(pl,{card:c,zone,targets:[],cpUseTop24:true});}return B.castExternal.call(this,pl,uid,zone);};
P.mainPlayable=function(pl,uid){const c=this.P(pl).hand.find(c=>c.uid===uid);if(c&&cardArt(C[c.id])&&sources(this,pl,'artifactFlash24').length){const d=C[c.id],kw=d.kw;d.kw=(kw||[]).concat('flash');try{return B.mainPlayable.call(this,pl,uid);}finally{d.kw=kw;}}return B.mainPlayable.call(this,pl,uid);};
P.b2GraveAbilities=function(pl,uid){return B.b2GraveAbilities.call(this,pl,uid).filter(x=>x.a.need24!=='twoArtifacts'||this.P(pl).field.filter(c=>art(this,c)).length>=2);};

/* Las implementaciones de operaciones, elecciones y copias siguen debajo. */
MR.CP24={named,count,op,options};

MR.END_STAGES.push({id:'cp-saheeli-draw',order:1,run:function(){for(const p of this.s.players)for(const c of p.field.slice())if(c.cpDrawOnSac&&c.b2sacEnd!=null&&c.b2sacEnd<=this.s.turn){delete c.cpDrawOnSac;this.sacrifice([c]);this.draw(c.pl,1);}}});
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);

(function(MR){'use strict';
const {Duel,CARDS:C,mech,parseCost}=MR,P=Duel.prototype,AV=MR.AV_OPS,{named,count,op,options}=MR.CP24;
const F=d=>MR.fxData(d),clone=x=>JSON.parse(JSON.stringify(x)),mv=id=>parseCost(C[id].cost).mv;
const src=(g,c)=>c.src&&(g.current(c.src)||c.src),art=(g,c)=>g.permanentType(c,'artifact');
const sources=(g,pl,k)=>g.fxSources(pl).filter(s=>F(s.d)[k]);
const bc=(g,c)=>Object.assign(g.b2Ctx(c),{src:c.src?clone(c.src):null});
const ask=(g,pl,title,a,cs,text)=>{if(!cs.length)return false;g.ask(pl,title,text||'Elige una opción.',Object.assign({},a,{kind:a.kind.startsWith('cp24_')?a.kind:'cp24_'+a.kind}),cs);return true;};
const none={label:'No hacerlo',value:null,score:0};
const n=(g,x,c,d)=>x==null?d:typeof x==='number'?x:g.b2N(x,c);
const fields=g=>g.s.players.flatMap(p=>p.field);
const cardArt=d=>MR.hasCardType(d,'artifact');
const matchCard=(g,pl,c,f)=>g.filterMatch(f,C[c.id],pl,c.pl==null?null:c);
const B={};for(const k of ['abilities','abilityOK','abilityTargets','useAbility','b2Run','resolve','chooseExtra','createTokens','copyTokens','legal'])B[k]=P[k];

/* Tripular y estacionar se ofrecen como habilidades en el detalle del permanente. */
P.abilities=function(c){const out=B.abilities.call(this,c),f=F(C[c.id]);
 if(f.crew24)out.push({kind:'b2',b2k:2400,label:'Tripular '+f.crew24,cost:{g:0,c:[]},ops:[op('cpCrew',{n:f.crew24})],cpCrew:true});
 if(f.station24)out.push({kind:'b2',b2k:2401,label:'Estacionar · '+named(c,'charge')+'/'+f.station24+' cargas',cost:{g:0,c:[]},ops:[op('cpStation')],sorcery:true,cpStation:true});
 if(f.gavel24)out.push({kind:'b2',b2k:2402,label:'Equipar quitando un contador',cost:{g:0,c:[]},target:'own',sorcery:true,need24:'anyCounter',ops:[op('cpRemoveAnyCounter'),op('attach')]});
 if(f.camera24)out.push({kind:'b2',b2k:2403,label:'2, girar, quitar película: copiar una habilidad (se ofrece al activarla/dispararla)',cost:{g:2,c:[]},need24:'cameraWindow',ops:[]});
 return out;};
P.abilityTargets=function(c,a){let list=B.abilityTargets.call(this,c,a);if(a.filter24)list=list.filter(u=>{const x=this.find(u);return x&&matchCard(this,c.pl,x,a.filter24);});return list;};
P.cpCrewValue=function(c){return Math.max(0,this.stats(c).p)+(F(C[c.id]).crewPower24||0);};
P.abilityOK=function(c,a,k){const pl=c.pl,f=F(C[c.id]),arts=this.P(pl).field.filter(x=>art(this,x));
 if(a.cpCrew&&(this.creatures(pl).filter(x=>x.uid!==c.uid&&!x.tapped).reduce((n,x)=>n+this.cpCrewValue(x),0)<f.crew24||this.P(pl).ai&&c.cpCrewTurn===this.s.turn))return false;
 if(a.cpStation&&(!this.creatures(pl).some(x=>x.uid!==c.uid&&!x.tapped&&this.stats(x).p>0)||this.P(pl).ai&&named(c,'charge')>=f.station24))return false;
 const need=a.need24;
 if(need==='tapped'&&!c.tapped||need==='artifactGrave'&&!this.P(pl).grave.some(x=>cardArt(C[x.id]))||need==='twoArtifacts'&&arts.length<2||need==='charge3'&&named(c,'charge')<3||need==='anyCounter'&&count(c)<1||need==='cameraWindow')return false;
 if(need==='artifactCounters2'&&arts.reduce((n,x)=>n+Math.max(0,x.counters||0),0)<2)return false;
 if(need==='creatureHand'&&!this.P(pl).hand.some(x=>C[x.id].type==='creature'))return false;
 if(need==='ladyHand'&&!this.P(pl).hand.some(x=>(cardArt(C[x.id]))&&mv(x.id)<=named(c,'ingenuity')))return false;
 if(this.P(pl).ai&&C[c.id].characterSets&&!a.tap&&!a.cpStation&&!a.cpCrew&&(c.cpAIUses||{})[k]===this.s.turn)return false;
 return B.abilityOK.call(this,c,a,k);};
P.useAbility=function(pl,ref,k,...rest){const old=this._cpActivating24;this._cpActivating24=true;let ok;try{ok=B.useAbility.call(this,pl,ref,k,...rest);}finally{this._cpActivating24=old;}const c=this.current(ref);if(ok&&c&&this.P(pl).ai)(c.cpAIUses||(c.cpAIUses={}))[k]=this.s.turn;return ok;};
P.b2Run=function(pl,c,ops,targets,x,extra){if(this._cpActivating24)extra=Object.assign({},extra,{cpActivated24:true});return B.b2Run.call(this,pl,c,ops,targets,x,extra);};
P.legal=function(pl,d,k,chosen){let list=B.legal.call(this,pl,d,k,chosen);const spec=this.specs(d)[k];if(spec&&spec.cpFilter)list=list.filter(u=>{const c=this.find(u);return c&&matchCard(this,pl,c,spec.cpFilter);});return list;};

/* Reemplazos de fichas: se pregunta antes de resolver el efecto y se aplica al lote completo. */
const makesTokens=ops=>(ops||[]).some(o=>o.k==='token'||o.k==='necro_copy'||
  o.k==='revision'&&['destroyAndToken','exileAndToken','populate52','harvest52','giant52','earthbend52','kreat52','pack52','horn52'].includes(o.a)||
  o.k==='mech'&&['cpTokens','cpCopy','copyToken','copyPermanentSpell','tokens','token','treasure','food','offspringTok'].includes(o.a));
P.cpMoonAuras=function(pl){return sources(this,pl,'moonlit24').filter(s=>s.c.cpFirstTokenTurn!==this.s.turn&&s.c.attached&&this.current(s.c.attached));};
P.resolve=function(t){const pl=t.pl,moon=this.cpMoonAuras(pl);
 if(!this._cpTokenChoice24&&moon.length&&makesTokens(t.ops)&&!t.cpTokenDecided){ask(this,pl,'Moonlit Meditation',{kind:'moon',t:clone(t)},moon.map(s=>({label:'Crear copias de '+C[this.current(s.c.attached).id].name,value:s.c.uid,id:this.current(s.c.attached).id,score:mv(this.current(s.c.attached).id)+2})).concat([{label:'Crear las fichas originales',value:null,score:3}]),'Primer lote de fichas del turno: puedes reemplazarlo por copias del permanente encantado.');return;}
 if((!t.spell&&!t.announced||t.cpActivated24)&&!t.cpCameraPassed&&t.src){const cams=sources(this,pl,'camera24').filter(s=>s.c.uid!==t.src.uid&&!s.c.tapped&&named(s.c,'film')>0&&this.payment(pl,{g:2,c:[]})!==null);if(cams.length){const useful=(t.ops||[]).some(o=>o.k==='draw'||o.k==='ctr'||o.k==='token'||/Copy|Tokens|Counter|Loot|Vision/.test(o.a||''));ask(this,pl,"Peter Parker's Camera",{kind:'camera',t:clone(t)},cams.map(s=>({label:'Pagar 2, girar y quitar película para copiar',id:s.d.id,value:s.c.uid,score:useful?8:1})).concat([{label:'Resolver sin copiar',value:null,score:3}]));return;}}
 const previous=this._cpTokenChoice24;if(t.cpTokenDecided)this._cpTokenChoice24={aura:t.cpTokenAura};try{return B.resolve.call(this,t);}finally{this._cpTokenChoice24=previous;}
};
P.cpTokenReplacement=function(pl,id,n,opt){const original=id,moons=this.cpMoonAuras(pl),policy=this._cpTokenChoice24;let replacement=null;
 for(const s of moons)s.c.cpFirstTokenTurn=this.s.turn;
 if(policy&&policy.aura&&moons.some(s=>s.c.uid===policy.aura)){const aura=this.find(policy.aura),target=aura&&aura.attached&&this.current(aura.attached);if(target)replacement={id:target.id,mods:target.cpCopiable24||{notLegendary:target.notLegendary}};}
 if(replacement)return Object.assign({id:replacement.id,n,copy:true,mods:replacement.mods},opt||{});
 if((cardArt(C[original]))&&sources(this,pl,'dragonTokens24').length)return {id:MR.CP024_TOKENS.dragon,n,copy:false,replaced:true};
 return Object.assign({id,n},opt||{});
};
P.createTokens=function(pl,id,n,options){if(this._cpTokenRaw24)return B.createTokens.call(this,pl,id,n,options);const r=this.cpTokenReplacement(pl,id,n);this._cpTokenRaw24=true;try{if(r.copy)return this.cpCopyRaw(pl,r.id,n,r.mods,options);return B.createTokens.call(this,pl,r.id,n,options);}finally{this._cpTokenRaw24=false;}};
P.cpCopyRaw=function(pl,id,n,mods,options){const made=[],total=this.countTokens(pl,id,n);for(let k=0;k<total;k++)made.push(this.enter(pl,this.mk(id),{...options,token:true,doubled:true,chooseEtb:true,cpMods:mods||{}}));this.completeBatch(made);return made;};
P.copyTokens=function(pl,target,n){if(this._cpTokenRaw24)return this.cpCopyRaw(pl,target.id,n,target.cpCopiable24);const r=this.cpTokenReplacement(pl,target.id,n,{copy:true});this._cpTokenRaw24=true;try{return r.replaced?B.createTokens.call(this,pl,r.id,n):this.cpCopyRaw(pl,r.id,n,r.mods||(r.id===target.id?target.cpCopiable24:undefined));}finally{this._cpTokenRaw24=false;}};
P.cpMake=function(pl,id,n,mods,copy){if(!(n>0))return[];const r=this.cpTokenReplacement(pl,id,n,{copy:!!copy}),made=[];this._cpTokenRaw24=true;try{made.push(...(r.replaced?B.createTokens.call(this,pl,r.id,n):r.copy?this.cpCopyRaw(pl,r.id,n,r.mods||mods):B.createTokens.call(this,pl,r.id,n)));}finally{this._cpTokenRaw24=false;}return made;};

/* Operaciones de contadores, objetivos y búsqueda. */
AV.cpCounter=function(o,c,pl,s,t){const who=o.w==='t'?t:o.w==='it'?c.it&&this.find(c.it.uid):s;this.cpCounter(who,o.kind,n(this,o.n,c,1));};
AV.cpRemoveCounter=function(o,c,pl,s){this.cpRemove(s,o.kind,o.n||1);};
AV.cpOptionalCounter=function(o,c,pl,s){if(s)ask(this,pl,'Añadir contador',{kind:'counter',ref:{uid:s.uid,instance:s.instance},o},[{label:'Poner contador de '+o.kind,value:true,score:5},{label:'No ponerlo',value:false,score:0}]);};
AV.cpRemoveAnyCounter=function(o,c,pl,s){if(!s)return;const cs=Object.keys(s.avCounters||{}).filter(k=>named(s,k)>0).map(k=>({label:'Quitar '+k,value:k,score:2}));if(s.counters)cs.push({label:'Quitar un contador '+(s.counters>0?'+1/+1':'−1/−1'),value:s.counters>0?'+1':'-1',score:1});if(cs.length)ask(this,pl,'Pagar equipar',{kind:'removeAny',uid:s.uid},cs);};
AV.cpDoubleAllCounters=function(o,c,pl,s,t){if(!t)return;if(t.counters)this.addCounters(t,t.counters);for(const [k,v]of Object.entries(t.avCounters||{}))if(v>0)this.cpCounter(t,k,v);};
AV.cpTransferCounters=function(o,c,pl){const cs=this.P(pl).field.filter(x=>art(this,x)||this.isCreature(x));ask(this,pl,'Transferir contadores',{kind:'transfer',it:c.it},options(this,cs,1).concat([none]));};
AV.cpProliferate=function(o,c,pl){for(const p of this.s.players)for(const x of p.field){if(x.pl===pl&&x.counters>0)this.addCounters(x,1);if(x.pl!==pl&&x.counters<0)this.addCounters(x,-1);if(x.pl===pl)for(const [k,v]of Object.entries(x.avCounters||{}))if(v>0)this.cpCounter(x,k,1);}};
AV.cpTarget=function(o,c,pl,s){let list=this.legal(pl,{tg:o.tg},0,[]).filter(u=>{const x=this.find(u);return x&&(!o.notSelf||!s||x.uid!==s.uid)&&matchCard(this,pl,x,o.f);});if(!list.length)return;ask(this,pl,'Elegir objetivo',{kind:'target',c:bc(this,c),then:o.then},this.targetChoices(pl,list,o.tg==='ownPerm').concat(o.optional?[none]:[]));};
P.cpSearch=function(pl,o,c){const p=this.P(pl),zones=o.zones||['lib'],cs=zones.flatMap(z=>p[z]).filter(x=>(!o.f||matchCard(this,pl,x,o.f))&&(!o.artifact||cardArt(C[x.id]))&&(o.min==null||mv(x.id)>=o.min)&&(o.max==null||mv(x.id)<=o.max)&&(o.exact==null||mv(x.id)===o.exact));if(!cs.length){if(zones.includes('lib'))this.shuffle(p.lib);return;}ask(this,pl,o.title||'Buscar carta',{kind:'search',o,c:bc(this,c)},options(this,cs,1).concat([none]),o.hint);};
AV.cpSearch=function(o,c,pl){this.cpSearch(pl,o,c);};
AV.cpVision=function(o,c,pl){this.cpSearch(pl,{f:{type:'creature'},artifact:true,max:c.x||0,to:'field',counters:c.x||0,haste:(c.x||0)>=4,zones:['lib','grave']},c);};
AV.cpPutHand=function(o,c,pl,s){const cs=this.P(pl).hand.filter(x=>matchCard(this,pl,x,o.f));ask(this,pl,'Poner desde la mano',{kind:'putHand',o,ref:s&&{uid:s.uid,instance:s.instance}},options(this,cs,3).concat([none]));};
AV.cpLady=function(o,c,pl,s){const cs=this.P(pl).hand.filter(x=>(cardArt(C[x.id]))&&mv(x.id)<=named(s,'ingenuity'));this.cpFreePick(pl,{uids:cs.map(c=>c.uid),zone:'hand',left:1,rest:'keep'});};
AV.cpEmry=function(o,c,pl){const cs=this.P(pl).grave.filter(x=>cardArt(C[x.id]));ask(this,pl,'Emry · permiso de lanzamiento',{kind:'emry'},options(this,cs,1));};
AV.cpColossusReturn=function(o,c,pl){const cs=this.P(pl).field.filter(x=>art(this,x));if(cs.length<2)return;ask(this,pl,'Sacrificar dos artefactos',{kind:'colossus',uid:c.src.uid,picks:[]},options(this,cs).map(x=>Object.assign(x,{score:-x.score})));};
AV.cpUntapSelf=function(o,c,pl,s){if(s){s.tapped=false;this.emit({t:'untap',uid:s.uid});}};
AV.cpHighestArtifactDraw=function(o,c,pl){const own=this.P(pl).field.filter(x=>art(this,x)),other=this.P(1-pl).field.filter(x=>art(this,x));if(own.length&&Math.max(...own.map(x=>mv(x.id)))>=Math.max(-1,...other.map(x=>mv(x.id))))this.draw(pl,1);};
AV.cpIfArtifactEntered=function(o,c,pl){if((this.s.cpArtifactEntered||{})[pl]===this.s.turn)this.b2Continue(bc(this,c),o.then);};
AV.cpCountersPerOppLand=function(o,c,pl,s){if(s)this.addCounters(s,this.lands(1-pl).length);};
AV.cpGrantIt=function(o,c){const x=c.it&&this.find(c.it.uid);if(x)x.tkw=[...new Set((x.tkw||[]).concat(o.kw))];};

/* Fichas, copias y animación. */
AV.cpTokens=function(o,c,pl){this.cpMake(pl,MR.CP024_TOKENS[o.token]||o.id,n(this,o.n,c,1),null,false).forEach(x=>{if(o.tapped)x.tapped=true;});};
P.cpCopyEffect=function(pl,target,o){if(!target)return[];const mods={};if(o.base)mods.base=o.base;if(o.creature)mods.creature=true;if(o.artifact)mods.cardTypes=['artifact'];if(o.types)mods.types=o.types;if(o.kw)mods.kw=o.kw;if(o.notLegendary)mods.notLegendary=true;
 if(o.leonardo)Object.assign(mods,{base:{p:0,t:2},creature:true,cardTypes:['artifact'],types:['Tóptero'],kw:['flying'],copiable:true});
 const made=this.cpMake(pl,target.id,o.n||1,mods,true);for(const x of made){if(o.ultron&&!this.isCreature(x))this.cpApplyMods(x,{base:{p:2,t:2},creature:true,types:['Robot','Villano']});if(o.haste)x.tkw=[...new Set((x.tkw||[]).concat('haste'))];if(o.sacEnd)x.b2sacEnd=this.s.turn;if(o.drawOnSac)x.cpDrawOnSac=true;if(o.tapped)x.tapped=true;}return made;};
AV.cpCopy=function(o,c,pl,s,t){if(o.oncePerTurn&&s&&s.cpCopyTurn===this.s.turn)return;const target=o.w==='it'?c.it:o.w==='self'?s:t;if(!target)return;if(o.optional){ask(this,pl,'Copiar artefacto',{kind:'copy',o,c:bc(this,c),target:{id:target.id,uid:target.uid}},[{label:'Crear una copia',value:true,score:5+mv(target.id)},{label:'No copiar',value:false,score:0}]);return;}if(o.oncePerTurn&&s)s.cpCopyTurn=this.s.turn;this.cpCopyEffect(pl,target,o);};
P.cpBecome=function(c,t,temporary,keepName,notLegendary){if(!c||!t||c.uid===t.uid)return;if(temporary&&!c.cpRestore24){c.cpRestore24={};for(const k of ['id','originalCardId','notLegendary','cpBase24','cpCreature24','cpCardTypes','extraTypes','cpKw24','cpCopiable24','cpName24'])if(c[k]!==undefined)c.cpRestore24[k]=clone(c[k]);}const name=C[c.id].name,old=c.originalCardId||c.id;c.id=t.id;c.originalCardId=old;if(keepName)c.cpName24=name;c.notLegendary=!!notLegendary||!!t.notLegendary;if(t.cpCopiable24)this.cpApplyMods(c,t.cpCopiable24);this.emit({t:'transform',uid:c.uid,id:c.id});};
AV.cpBecome=function(o,c,pl,s,t){if(s&&t)this.cpBecome(s,t,true,o.keepName,false);};
AV.cpShuri=function(o,c,pl){const cs=this.P(pl).field.filter(x=>art(this,x));ask(this,pl,'Shuri · artefacto que cambiará',{kind:'shuri',first:null},options(this,cs,1));};
AV.cpBrudiclad=function(o,c,pl){const cs=this.P(pl).field.filter(x=>x.token);if(cs.length)ask(this,pl,'Brudiclad · elegir una ficha',{kind:'brudiclad'},options(this,cs,2).concat([none]));};
AV.cpTokenHaste=function(o,c,pl){for(const x of this.creatures(pl))if(x.token)x.tkw=[...new Set((x.tkw||[]).concat('haste'))];};
AV.cpThopterBase=function(o,c,pl){for(const x of this.creatures(pl))if(this.hasType(x,'Tóptero'))x.cpBaseTurn={turn:this.s.turn,p:this.P(pl).hand.length,t:this.P(pl).hand.length};};
AV.cpAnimateVehicles=function(o,c,pl){for(const x of this.P(pl).field)if(this.hasType(x,'Vehículo'))x.cpCreatureTurn=this.s.turn;};
AV.cpDonatello=function(o,c,pl,s,t){if(!t)return;if(!this.isCreature(t)){t.cpCreature24=true;t.cpBase24={p:0,t:0};t.extraTypes=[...new Set((t.extraTypes||[]).concat('Robot'))];}this.addCounters(t,3);};
AV.cpSpiderCounters=function(o,c,pl){for(const x of this.P(pl).field)if(art(this,x)&&this.isCreature(x)||this.hasType(x,'Vehículo'))this.addCounters(x,1);};
AV.cpSpiderDraw=function(o,c,pl){const cs=this.P(pl).field.filter(x=>art(this,x)&&x.counters>0);ask(this,pl,'Quitar dos contadores +1/+1',{kind:'spider',left:2},options(this,cs,1));};
AV.cpLabship=function(o,c,pl,s){if(!s||named(s,'charge')<2)return;AV.cpTarget.call(this,{tg:'ownPerm',notSelf:true,f:{type:'artifact'},optional:true,then:[op('cpAnimateLab')]},c,pl,s);};
AV.cpAnimateLab=function(o,c,pl,s,t){if(t){t.cpCreatureTurn=this.s.turn;t.cpBaseTurn={turn:this.s.turn,p:2,t:2};t.tkw=[...new Set((t.tkw||[]).concat('flying'))];}};
AV.cpVehicleDamage=function(o,c,pl,s,t){if(t)this.hurt(t,2*this.P(pl).field.filter(x=>this.hasType(x,'Vehículo')).length,false,pl,c.src);};

/* Tripular, estacionar, Myr y los tutores de Iron Man. */
P.cpCrewAsk=function(pl,a){const cs=this.creatures(pl).filter(c=>c.uid!==a.uid&&!c.tapped&&!a.picks.includes(c.uid));ask(this,pl,'Tripular · faltan '+Math.max(0,a.goal-a.total)+' de fuerza',Object.assign({kind:'crew'},a),options(this,cs).map(x=>Object.assign(x,{score:100/(1+x.score)})).concat(a.picks.length?[]:[none]));};
AV.cpCrew=function(o,c,pl,s){if(s)this.cpCrewAsk(pl,{uid:s.uid,instance:s.instance,goal:o.n,total:0,picks:[]});};
AV.cpStation=function(o,c,pl,s){if(!s)return;const cs=this.creatures(pl).filter(c=>c.uid!==s.uid&&!c.tapped);ask(this,pl,'Estacionar · girar otra criatura',{kind:'station',uid:s.uid,instance:s.instance},options(this,cs).map(x=>Object.assign(x,{score:this.stats(this.find(x.value)).p})).concat([none]));};
AV.cpBattlesphere=function(o,c,pl,s){if(!s)return;const cs=this.creatures(pl).filter(x=>!x.tapped&&this.hasType(x,'Myr'));if(cs.length)ask(this,pl,'Girar Myr para potenciar y hacer daño',{kind:'battle',uid:s.uid,picks:[]},options(this,cs,1).concat([{label:'Terminar',value:null,score:0}]));};
AV.cpIronTutor=function(o,c,pl){const cs=this.P(pl).field.filter(x=>art(this,x)&&!this.isCreature(x));if(cs.length)ask(this,pl,'Iron Man · sacrificar un artefacto no criatura',{kind:'iron',c:bc(this,c)},options(this,cs).map(x=>Object.assign(x,{score:5-x.score})).concat([none]));};
AV.cpChooseType=function(o,c,pl,s){if(!s)return;const names=[...new Set(['Robot','Artífice','Humano','Myr','Borg','Tóptero'].concat(this.P(pl).lib.flatMap(x=>C[x.id].types||[])))];ask(this,pl,'Elegir tipo de criatura',{kind:'type',uid:s.uid},names.map(t=>({label:t,value:t,score:this.P(pl).lib.filter(c=>this.cardHasType(pl,C[c.id],t)).length})));};
AV.cpLandReveal=function(o,c,pl){const p=this.P(pl),rest=[];let found=null;while(p.lib.length){const card=p.lib.shift();if(C[card.id].type==='land'){found=card;break;}rest.push(card);}if(!found&&this.s.rush&&Array.isArray(p.landLib)&&p.landLib.length){found=p.landLib.shift();this.shuffle(p.landLib);}this.emit({t:'reveal',pl,ids:rest.concat(found?[found]:[]).map(c=>c.id)});this.shuffle(rest);p.lib.push(...rest);if(found)this.enter(pl,found,{tapped:true});};
AV.cpBarrel=function(o,c,pl){const p=this.P(pl),cards=p.lib.splice(0,13),cre=cards.filter(x=>C[x.id].type==='creature');this.emit({t:'reveal',pl,ids:cards.map(c=>c.id)});const picked=cre.length?cre[Math.floor(this.random()*cre.length)]:null,rest=cards.filter(x=>x!==picked);this.shuffle(rest);p.lib.push(...rest);if(picked)this.enter(pl,picked,{});};

/* Robo/descarte, con las recompensas específicas de Leonardo y Teo. */
P.cpDiscardPrompt=function(pl,a){const cs=this.P(pl).hand;if(cs.length)ask(this,pl,'Descartar una carta',Object.assign({kind:'discard'},a),options(this,cs).map(x=>Object.assign(x,{score:C[x.id].type==='land'?5:-x.score})));};
AV.cpLoot=function(o,c,pl){this.draw(pl,o.n||1);if(this.s.winner===null)this.cpDiscardPrompt(pl,{mode:o.mode||'plain',c:bc(this,c)});};
AV.cpOptionalLoot=function(o,c,pl){if(o.drawFirst===false){if(this.P(pl).hand.length)ask(this,pl,'Descartar para robar',{kind:'optionalDiscard'},options(this,this.P(pl).hand).map(x=>Object.assign(x,{score:C[x.id].type==='land'?5:0})).concat([none]));return;}ask(this,pl,'Riddlesmith',{kind:'optionalLoot',c:bc(this,c)},[{label:'Robar y descartar',value:true,score:5},{label:'No robar',value:false,score:0}]);};
AV.cpDiscardThirst=function(o,c,pl){this.cpDiscardPrompt(pl,{mode:'thirst',c:bc(this,c)});};

/* Jugar gratis: secuencias guardables para no interrumpir una decisión ni perder cartas. */
P.cpFreePick=function(pl,a){if(a.left<=0)return this.cpFreeFinish(pl,a);const zone=a.zone||'exile',list=this.P(pl)[zone].filter(c=>a.uids.includes(c.uid)&&C[c.id].type!=='land'&&(!this.specs(C[c.id]).length||this.optionalTargets(C[c.id])||this.legal(pl,C[c.id],0,[]).length));if(!list.length)return this.cpFreeFinish(pl,a);ask(this,pl,'Lanzar sin pagar el coste',{kind:'free',a},options(this,list,2).concat([{label:'Terminar sin lanzar más',value:null,score:0}]));};
P.cpFreeFinish=function(pl,a){if(a.rest==='hand'){const p=this.P(pl),cs=p[a.zone||'exile'].filter(c=>a.uids.includes(c.uid));p[a.zone||'exile']=p[a.zone||'exile'].filter(c=>!a.uids.includes(c.uid));for(const c of cs){delete c.faceDown;p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'exile'});}}};
AV.cpFreeContinue=function(o,c,pl){this.cpFreePick(pl,o.seq);};
AV.cpRevealFree=function(o,c,pl){const p=this.P(pl);if(o.shuffle)this.shuffle(p.lib);const rest=[];let found=null;while(p.lib.length){const x=p.lib.shift();if(C[x.id].type!=='land'){found=x;break;}rest.push(x);}this.shuffle(rest);p.lib.push(...rest);if(found){p.exile.push(found);this.emit({t:'exile',pl,uid:found.uid,id:found.id});this.cpFreePick(pl,{uids:[found.uid],left:1,zone:'exile'});}};
AV.cpThresholdExile=function(o,c,pl){const p=this.P(pl),cards=[];let total=0;while(p.lib.length&&total<o.n){const x=p.lib.shift();cards.push(x);total+=mv(x.id);}p.exile.push(...cards);this.emit({t:'reveal',pl,ids:cards.map(c=>c.id)});this.cpFreePick(pl,{uids:cards.map(c=>c.uid),left:cards.length,zone:'exile'});};
AV.cpDanceStart=function(o,c,pl){this.shuffle(this.P(pl).lib);this.cpDanceAsk(pl,{uids:[],total:0});};
P.cpDanceAsk=function(pl,a){if(!this.P(pl).lib.length||a.total>13){if(a.total<=13)this.cpFreePick(pl,{uids:a.uids,left:a.uids.length,zone:'exile'});return;}ask(this,pl,'Dance with Calamity · valor acumulado '+a.total,{kind:'dance',a},[{label:'Exiliar otra carta',value:true,score:a.total<8?6:0},{label:'Parar y lanzar las cartas',value:false,score:a.total<8?1:5}]);};
AV.cpPiles=function(o,c,pl){const p=this.P(pl),A=p.lib.splice(0,4),D=p.lib.splice(0,4);for(const x of A)x.faceDown=true;p.exile.push(...A,...D);ask(this,1-pl,'Elige el montón que irá al cementerio',{kind:'piles',owner:pl,A:A.map(c=>c.uid),B:D.map(c=>c.uid)},[{label:'Montón A · '+A.length+' cartas boca abajo',value:'A',score:2},{label:'Montón B · '+D.map(c=>C[c.id].name).join(', '),value:'B',score:D.reduce((n,c)=>n+mv(c.id),0)/Math.max(1,D.length)}]);};
AV.cpParadigm=function(o,c,pl){ask(this,pl,'Paradigma',{kind:'paradigm',id:o.id},[{label:'Lanzar una copia gratis',value:true,id:o.id,score:5},{label:'No lanzar',value:false,score:0}]);};

/* Las elecciones se resuelven en la siguiente sección. */
MR.CP24.ask=ask;
AV.cpCopyNext=function(o,c,pl){this.P(pl).cpNextSpellCopy=this.s.turn;this.log('Se copiará tu próximo instantáneo o conjuro de este turno.');};
P.cpSpellCopyTargets=function(pl,spell,slot){const d=C[spell.card.id],tg=d.col&&d.col.modes?d.col.modes[spell.mode].target:d.tg;const list=this.legal(pl,{tg},slot,spell.targets.slice(0,slot));if(!list.length)return;ask(this,pl,'Objetivo de la copia de '+d.name,{kind:'spellCopyTarget',uid:spell.card.uid,slot},this.targetChoices(pl,list,false));};
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);

(function(MR){'use strict';
const {Duel,CARDS:C}=MR,P=Duel.prototype,{op,options,named,ask}=MR.CP24;
const F=d=>MR.fxData(d),clone=x=>JSON.parse(JSON.stringify(x)),mv=id=>MR.parseCost(C[id].cost).mv;
const art=(g,c)=>g.permanentType(c,'artifact'),none={label:'No hacerlo',value:null,score:0};
const B=P.chooseExtra;
P.cpBattleFinish=function(pl,a){let n=0;for(const uid of a.picks){const x=this.find(uid);if(x&&!x.tapped&&x.pl===pl&&this.hasType(x,'Myr')){x.tapped=true;this.emit({t:'tap',uid});n++;}}const c=this.find(a.uid);if(c)c.tp+=n;if(n){this.damageToPlayer(1-pl,n,pl,c||{id:a.id,pl});if(c&&this.kw(c,'lifelink'))this.gain(pl,n);}};
P.chooseExtra=function(k,inner){const q=this.s.pending;if(!q||q.type!=='choice'||!q.action||!q.action.kind.startsWith('cp24_'))return B.call(this,k,inner);const ch=q.choices[k];if(!ch||ch.disabled)return false;const a=q.action,v=ch.value,pl=q.pl,p=this.P(pl);this.s.pending=null;
 switch(a.kind.slice(5)){
 case 'counter':{const c=this.current(a.ref);if(v&&c)this.cpCounter(c,a.o.kind,a.o.n||1);break;}
 case 'removeAny':{const c=this.find(a.uid);if(c){if(v==='+1')this.addCounters(c,-1);else if(v==='-1')this.addCounters(c,1);else this.cpRemove(c,v,1);}break;}
 case 'target':if(v!=null)this.b2Continue(a.c,a.then,[v]);break;
 case 'transfer':{const c=this.find(v);if(c){if(a.it.counters)this.addCounters(c,a.it.counters);for(const [kind,n]of Object.entries(a.it.avCounters||{}))if(n>0)this.cpCounter(c,kind,n);}break;}
 case 'search':{const o=a.o;if(v!=null){for(const z of o.zones||['lib']){const ix=p[z].findIndex(x=>x.uid===v);if(ix<0)continue;const card=p[z].splice(ix,1)[0];this.emit({t:'reveal',pl,ids:[card.id],reason:'search'});if(o.to==='field'){const c=this.enter(pl,card,{tapped:!!o.tapped,counters:o.counters||0});if(c&&o.haste)c.tkw=[...new Set((c.tkw||[]).concat('haste'))];}else{p.hand.push(card);this.emit({t:'draw',pl,uid:card.uid,id:card.id,from:z});}break;}}if((o.zones||['lib']).includes('lib'))this.shuffle(p.lib);break;}
 case 'putHand':{const ix=p.hand.findIndex(x=>x.uid===v);if(ix>=0){const c=this.enter(pl,p.hand.splice(ix,1)[0],{}),host=a.ref&&this.current(a.ref);if(c&&host&&a.o.attachSelf&&(C[c.id].types||[]).some(t=>t==='Equipo'||t==='Equipment'))c.attached={uid:host.uid,instance:host.instance};}break;}
 case 'emry':if(p.grave.some(c=>c.uid===v))(p.cpGravePermit||(p.cpGravePermit={}))[v]=this.s.turn;break;
 case 'colossus':{if(v==null)break;a.picks.push(v);if(a.picks.length<2){const cs=p.field.filter(x=>art(this,x)&&!a.picks.includes(x.uid));if(cs.length){ask(this,pl,'Sacrificar el segundo artefacto',Object.assign({},a,{kind:'colossus'}),options(this,cs).map(c=>Object.assign(c,{score:-c.score})));return true;}}const cs=a.picks.map(u=>this.find(u)).filter(x=>x&&x.pl===pl&&art(this,x));if(cs.length===2){this.sacrifice(cs);const ix=p.grave.findIndex(x=>x.uid===a.uid);if(ix>=0){const c=p.grave.splice(ix,1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});}}break;}
 case 'copy':{if(v){const source=a.c.src&&(this.current(a.c.src)||a.c.src);if(a.o.oncePerTurn&&source){if(source.cpCopyTurn===this.s.turn)break;source.cpCopyTurn=this.s.turn;}this.cpCopyEffect(pl,a.target,a.o);}break;}
 case 'shuri':{if(a.first==null){const cs=p.field.filter(x=>art(this,x)&&x.uid!==v);ask(this,pl,'Shuri · artefacto que servirá de modelo',{kind:'shuri',first:v},options(this,cs,1));return true;}const c=this.find(a.first),t=this.find(v);if(c&&t)this.cpBecome(c,t,true,false,true);break;}
 case 'brudiclad':{const t=this.find(v);if(t&&t.token){const snapshot=clone(t);for(const c of p.field)if(c.token&&c.uid!==t.uid)this.cpBecome(c,snapshot,false,false,snapshot.notLegendary);}break;}
 case 'spider':{const c=this.find(v);if(c&&art(this,c)&&c.counters>0){this.addCounters(c,-1);a.left--;if(a.left>0){ask(this,pl,'Quitar otro contador +1/+1',{kind:'spider',left:a.left},options(this,p.field.filter(c=>art(this,c)&&c.counters>0),1));return true;}this.draw(pl,1);}break;}
 case 'crew':{if(v==null)break;a.picks.push(v);const target=this.current({uid:a.uid,instance:a.instance});if(!target)break;const picks=a.picks.map(u=>this.find(u)).filter(c=>c&&c.pl===pl&&!c.tapped&&c.uid!==a.uid);a.total=picks.reduce((n,c)=>n+this.cpCrewValue(c),0);if(a.total<a.goal){this.cpCrewAsk(pl,a);return true;}for(const c of picks){c.tapped=true;this.emit({t:'tap',uid:c.uid});}target.cpCrewTurn=this.s.turn;this.emit({t:'crew',uid:target.uid,by:picks.map(c=>c.uid)});break;}
 case 'station':{const ship=this.current({uid:a.uid,instance:a.instance}),c=this.find(v);if(ship&&c&&c.uid!==ship.uid&&c.pl===pl&&!c.tapped){const power=Math.max(0,this.stats(c).p);c.tapped=true;this.emit({t:'tap',uid:c.uid});this.cpCounter(ship,'charge',power);}break;}
 case 'battle':{if(v!=null)a.picks.push(v);const cs=this.creatures(pl).filter(x=>!x.tapped&&this.hasType(x,'Myr')&&!a.picks.includes(x.uid));if(v!=null&&cs.length){ask(this,pl,'Girar más Myr o terminar',{kind:'battle',uid:a.uid,picks:a.picks},options(this,cs,1).concat([{label:'Terminar',value:null,score:0}]));return true;}this.cpBattleFinish(pl,a);break;}
 case 'iron':{
  const c=this.find(v);
  if(c&&c.pl===pl&&art(this,c)&&!this.isCreature(c)){
   const exact=mv(C[c.id].backOf||c.id)+1;
   this.sacrifice([c]);
   this.cpSearch(pl,{f:{type:'artifact'},exact,to:'field',tapped:true,title:'Iron Man · valor de maná '+exact,hint:'Elige un artefacto de ese valor. Entra girado.'},a.c);
  }
  break;
 }
 case 'type':{const c=this.find(a.uid);if(c)c.cpChosenType=v;break;}
 case 'discard':{const card=p.hand.find(c=>c.uid===v);if(!card)break;const isArtifact=MR.hasCardType(C[card.id],'artifact'),isLand=C[card.id].type==='land';this.discard(pl,v,true);
  if(a.mode==='leonardo'&&isArtifact){const ix=p.grave.findIndex(c=>c.uid===v);if(ix>=0){p.exile.push(p.grave.splice(ix,1)[0]);this.emit({t:'exile',pl,uid:v,id:card.id});this.cpCopyEffect(pl,card,{leonardo:true});}}
  if(a.mode==='teo'&&!isLand)this.b2Continue(a.c,[op('target',{tg:'own',then:[{k:'ctr',n:1,w:'t'}]})]);
  if(a.mode==='thirst'&&!isArtifact&&p.hand.length){this.cpDiscardPrompt(pl,{mode:'thirstSecond',c:a.c});return true;}break;}
 case 'optionalLoot':if(v)MR.AV_OPS.cpLoot.call(this,{},a.c,pl);break;
 case 'optionalDiscard':if(v!=null&&this.discard(pl,v,true))this.draw(pl,1);break;
 case 'free':{if(v==null){this.cpFreeFinish(pl,a.a);break;}const zone=a.a.zone||'exile',card=p[zone].find(c=>c.uid===v);if(!card)break;delete card.faceDown;const next=Object.assign({},a.a,{uids:a.a.uids.filter(u=>u!==v),left:a.a.left-1});this.q.unshift({pl,ops:[op('cpFreeContinue',{seq:next})],name:'Continuar selección'});this.launch(pl,{card,zone,targets:[],free:true,via:'un efecto'});break;}
 case 'dance':{if(!v){this.cpFreePick(pl,{uids:a.a.uids,left:a.a.uids.length,zone:'exile'});break;}const c=p.lib.shift();if(c){p.exile.push(c);this.emit({t:'exile',pl,uid:c.uid,id:c.id});a.a.uids.push(c.uid);a.a.total+=mv(c.id);}this.cpDanceAsk(pl,a.a);break;}
 case 'piles':{const owner=a.owner,pp=this.P(owner),grave=v==='A'?a.A:a.B,keep=v==='A'?a.B:a.A;const cards=pp.exile.filter(c=>grave.includes(c.uid));pp.exile=pp.exile.filter(c=>!grave.includes(c.uid));for(const c of cards){delete c.faceDown;pp.grave.push(c);}for(const c of pp.exile)if(keep.includes(c.uid))delete c.faceDown;this.emit({t:'mill',pl:owner,ids:cards.map(c=>c.id)});this.cpFreePick(owner,{uids:keep,left:1,zone:'exile',rest:'hand'});break;}
 case 'paradigm':if(v)this.launch(pl,{card:this.mk(a.id),pl,zone:'copy',targets:[],free:true,b2copy:true,via:'paradigma'});break;
 case 'moon':{a.t.cpTokenDecided=true;a.t.cpTokenAura=v;this.q.unshift(a.t);break;}
 case 'camera':{a.t.cpCameraPassed=true;a.t.cpActivated24=false;this.q.unshift(a.t);const camera=this.find(v);if(camera&&!camera.tapped&&named(camera,'film')>0&&this.pay(pl,{g:2,c:[]})){camera.tapped=true;this.emit({t:'tap',uid:camera.uid});this.cpRemove(camera,'film',1);const cp=clone(a.t);cp.announced=true;cp.name=(cp.name||'Habilidad')+' · copia';const source=cp.src&&this.find(cp.src.uid),ab=source&&F(C[source.id]).abilities&&F(C[source.id]).abilities[cp.abilityIndex];if(ab&&ab.target&&cp.targets&&cp.targets.length===1){const list=this.abilityTargets(source,Object.assign({kind:'b2'},ab));ask(this,pl,'Objetivo de la habilidad copiada',{kind:'cameraTarget',t:cp},[{label:'Mantener objetivo',value:null,score:1}].concat(this.targetChoices(pl,list,ab.target==='own'||ab.target==='own_artifact')));return true;}this.q.unshift(cp);}break;}
 case 'cameraTarget':if(v!=null)a.t.targets=[v];this.q.unshift(a.t);break;
 case 'spellCopyTarget':{const spell=this.s.stack.find(x=>x.card.uid===a.uid);if(spell){spell.targets[a.slot]=v;if(a.slot+1<spell.targets.length){this.cpSpellCopyTargets(pl,spell,a.slot+1);return true;}}break;}
 }
 if(!inner)this.continueAfterChoice();return true;
};
/* Una consulta de adivinar/vigilar termina antes de ofrecer Planetarium. */
const CE=P.chooseExtra;P.chooseExtra=function(k,inner){const q=this.s.pending;if(q&&q.type==='choice'&&q.action&&q.action.kind==='b2_scry'&&q.action.i===q.action.cards.length-1){const pl=q.pl,ok=CE.call(this,k,true);if(ok){for(const s of this.fxSources(pl).filter(s=>F(s.d).planetarium24&&s.c.cpPlanetariumTurn!==this.s.turn)){s.c.cpPlanetariumTurn=this.s.turn;this.q.push({pl,src:s.c,ops:[op('cpPlanetariumTop')],name:s.d.name});}if(!inner)this.continueAfterChoice();}return ok;}return CE.call(this,k,inner);};
MR.AV_OPS.cpPlanetariumTop=function(o,c,pl){const card=this.P(pl).lib[0];if(!card||C[card.id].type==='land')return;ask(this,pl,'Planetarium · carta superior',{kind:'planetarium',uid:card.uid},[{label:'Lanzar gratis '+C[card.id].name,id:card.id,value:true,score:5+mv(card.id)},{label:'No lanzar',value:false,score:0}]);};
const LAST=P.chooseExtra;P.chooseExtra=function(k,inner){const q=this.s.pending;if(q&&q.type==='choice'&&q.action.kind==='cp24_planetarium'){const ch=q.choices[k];if(!ch||ch.disabled)return false;this.s.pending=null;const card=this.P(q.pl).lib[0];if(ch.value&&card&&card.uid===q.action.uid)this.launch(q.pl,{card,zone:'library',targets:[],free:true,via:'Planetarium'});if(!inner)this.continueAfterChoice();return true;}return LAST.call(this,k,inner);};
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
