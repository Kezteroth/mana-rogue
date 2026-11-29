/* Colección de David: operaciones declarativas, pila de contrahechizos y elecciones JSON.
 * Mantiene las ventanas de prioridad del prototipo; no pretende una pila universal de Magic. */
(function(MR){'use strict';
 const {Duel,CARDS:C,parseCost}=MR,P=Duel.prototype;
 const B={endTurn:P.endTurn,canInstant:P.canInstant,canCastFree:P.canCastFree,endCombat:P.endCombat,enter:P.enter,die:P.die,bounce:P.bounce,stats:P.stats,kw:P.kw,sources:P.sources,match:P.match,legal:P.legal,optional:P.optionalTargets,playable:P.playable,play:P.play,costOf:P.costOf,op:P.op,extra:P.extraOp,choose:P.chooseExtra,canActivate:P.canActivate,activate:P.activate,continue:P.continueAfterChoice,cleanup:P.cleanup,declare:P.declareAttackers,canBlock:P.canBlock,gain:P.gain,hurt:P.hurt,hit:P.hit,sba:P.sba,completeFree:P.completeFree};
 const cfg=d=>d.col||{},clone=o=>JSON.parse(JSON.stringify(o));
 const perm=d=>['creature','enchantment','artifact'].includes(d.type);
 P.isCreature=function(c){return !!c&&(C[c.id].type==='creature'||!!c.animated);};
 P.creatures=function(i){return this.P(i).field.filter(c=>this.isCreature(c));};
 P.creatureTypes=function(c){const d=C[c.id],types=(d.types||[d.sub]).filter(Boolean).slice();if(c.animatedBear&&!types.includes('Oso'))types.push('Oso');if(cfg(d).skyKnight&&c.counters>=3)types.push('Caballero');return types;};
 P.hasType=function(c,t){return this.creatureTypes(c).includes(t);};
 P.permanentType=function(c,t){if(t==='creature')return this.isCreature(c);return MR.hasCardType(C[c.id],t)||(t==='artifact'&&c.artifactUntil);};
 /* Las auras que anulan habilidades (blank) se resuelven en engine-mecanicas.js. */
 P.blanked=function(c){return false;};
 P.sources=function(i){return B.sources.call(this,i).filter(s=>!s.c||!this.blanked(s.c));};
 P.match=function(f,c,src){if(!f)return true;if(!this.isCreature(c))return false;if(f.sub&&!this.hasType(c,f.sub))return false;if(f.token!==undefined&&!!c.token!==f.token)return false;if(f.other&&src&&src.uid===c.uid)return false;if(f.attacking&&!this.s.attackers.includes(c.uid))return false;if(f.withCounters&&!(c.counters>0))return false;return true;};
 P.stats=function(c){
   const d=C[c.id],co=cfg(d),live=!this.blanked(c);let p=d.p||0,t=d.t||0;
   if(live&&co.dynamic==='lands')p=t=this.lands(c.pl).length;
   if(live&&co.dynamic==='merfolk')p=this.creatures(c.pl).filter(x=>this.hasType(x,'Tritón')).length;
   if(c.animatedBear&&!this.blanked(c))p=t=this.lands(c.pl).length;
   if(c.baseUntil){p=c.baseUntil.p;t=c.baseUntil.t;}
   p+=(c.counters||0)+(c.tp||0);t+=(c.counters||0)+(c.tt||0);
   if(live&&co.goblinPower)p+=2*this.creatures(c.pl).filter(x=>x.uid!==c.uid&&this.hasType(x,'Trasgo')).length;
   for(const s of this.sources(c.pl)){const a=s.d.st&&s.d.st.anthem;if(a&&this.match(a.f,c,s.c)){p+=a.p||0;t+=a.t||0;}}
   return {p,t};
 };
 P.kw=function(c,k){if(this.blanked(c))return false;const co=cfg(C[c.id]);if(k==='flying'&&co.skyKnight&&c.counters>=3)return true;if(k==='indestructible'&&this.sources(c.pl).some(s=>s.d.st&&s.d.st.allIndestructible))return true;return B.kw.call(this,c,k);};
 P.noUntap=function(c){return !!C[c.id].noUntap||this.blanked(c);};
 P.canBlock=function(b,a){return !!b&&!this.kw(b,'cantblock')&&B.canBlock.call(this,b,a);};
 P.optionalTargets=function(d){return !(MR.mech?MR.mech.of(d).aura:cfg(d).aura)&&B.optional.call(this,d);};
 P.legal=function(i,d,slot,chosen){
   const raw=this.specs(d)[slot],sp=typeof raw==='string'?{s:raw}:raw;let list=[];
   if(!sp)return list;
   if(sp.s==='player')list=['P'+(1-i),'P'+i];
   else if(sp.s==='grave_spell')list=this.P(i).grave.filter(c=>['instant','sorcery'].includes(C[c.id].type)).map(c=>c.uid);
   else if(sp.s==='creature_enchantment'){list=this.P(1-i).field.concat(this.P(i).field).filter(c=>this.isCreature(c)||this.permanentType(c,'enchantment')).map(c=>c.uid);}else if(sp.s==='c_pt4'){list=this.creatures(1-i).concat(this.creatures(i)).filter(c=>{const st=this.stats(c);return st.p>=4||st.t>=4;}).map(c=>c.uid);}else if(sp.s==='nonland_perm'){list=this.P(1-i).field.concat(this.P(i).field).filter(c=>C[c.id].type!=='land').map(c=>c.uid);}else if(sp.s==='c_nonenchant'){list=this.creatures(1-i).concat(this.creatures(i)).filter(c=>!this.permanentType(c,'enchantment')).map(c=>c.uid);}else if(sp.s==='artifact'){list=this.P(1-i).field.concat(this.P(i).field).filter(c=>this.permanentType(c,'artifact')).map(c=>c.uid);}else if(['artifact_enchantment','artifact_creature','artifact_creature_land'].includes(sp.s)){
     list=this.P(1-i).field.concat(this.P(i).field).filter(c=>sp.s==='artifact_enchantment'?(this.permanentType(c,'artifact')||this.permanentType(c,'enchantment')):this.permanentType(c,'artifact')||this.isCreature(c)||(sp.s==='artifact_creature_land'&&C[c.id].type==='land')).map(c=>c.uid);
   }else list=B.legal.call(this,i,d,slot,chosen);
   return list.filter(uid=>{if(typeof uid!=='number')return true;const c=this.find(uid);if(!c)return true;if(!sp.attachment&&c.pl!==i&&this.kw(c,'hexproof'))return false;if(sp.flying&&!this.kw(c,'flying'))return false;if(sp.notAttacking&&this.s.attackers.includes(uid))return false;if(sp.other&&chosen&&chosen.includes(uid))return false;return true;});
 };
 P.seasons=function(i,key){return this.sources(i).filter(s=>s.d.st&&s.d.st[key]).length;};
 P.primalVigors = function () {
   return this.seasons(0, 'primalVigor51') + this.seasons(1, 'primalVigor51');
 };
 P.countTokens = function (pl, id, count) {
   let total = count * 2 ** this.primalVigors();
   for (const s of this.sources(pl)) {
     const factor = MR.fxData(s.d).tokenMult35;
     if (factor && (factor !== 3 || C[id].type === 'creature')) total *= factor;
   }
   return Math.min(24, total) * 2 ** this.seasons(pl, 'doubleTokens');
 };
 P.enter=function(i,card,opt){
   opt=Object.assign({},opt);const d=C[card.id],n=this.seasons(i,'doubleCounters')+(d.type==='creature'?this.primalVigors():0);
   const entryCounters = opt.counters;
   if(n&&opt.counters){const h=cfg(d).horde||d.horde?this.creatures(i).filter(c=>this.hasType(c,'Zombi')).length+this.P(i).grave.filter(c=>(this.cardHasType?this.cardHasType(i,C[c.id],'Zombi'):MR.hasSubtype(C[c.id],'Zombi'))).length:0;opt.counters=((opt.counters||0)+h)*Math.pow(2,n)-h;}
   else if(n&&d.horde){const h=this.creatures(i).filter(c=>this.hasType(c,'Zombi')).length+this.P(i).grave.filter(c=>(this.cardHasType?this.cardHasType(i,C[c.id],'Zombi'):MR.hasSubtype(C[c.id],'Zombi'))).length;opt.counters=h*(Math.pow(2,n)-1);}
   const copies=opt.token&&!opt.doubled?this.countTokens(i,card.id,1):1;
   const c=B.enter.call(this,i,card,opt);for(const player of this.s.players)if(player.gravePermissions)delete player.gravePermissions[c.uid];c.owner=card.owner==null?i:card.owner;c.enteredTurn=this.s.turn;
   if(cfg(d).prepared&&!cfg(d).prepared.enterUnprepared)c.prepared=true;
   if(opt.chooseEtb)c.chooseEtb=true;
   if(d.type==='land')for(const s of this.sources(i))if(cfg(s.d).landfall)this.q.push({pl:i,src:s.c,it:c,ops:[{k:'col',a:cfg(s.d).landfall}],name:s.d.name});
   const made=[c];for(let k=1;k<copies;k++)made.push(this.enter(i,this.mk(card.id),Object.assign({},opt,{doubled:true,counters:entryCounters})));
   if(made.length>1)this.completeBatch(made);
   return c;
 };
 P.completeBatch=function(made){for(const c of made)if(this.isCreature(c))for(const s of this.sources(c.pl)){const a=s.d.allyEtb;if(!a||!s.c||s.c.uid===c.uid||!made.some(x=>x.uid===s.c.uid)||!this.match(a.f,c,s.c))continue;if(!this.q.some(t=>t.src&&t.src.uid===s.c.uid&&t.it&&t.it.uid===c.uid&&t.ops===a.ops))this.q.push({pl:c.pl,src:s.c,it:c,ops:a.ops,name:s.d.name});}};
 P.createTokens=function(i,id,n,options){const count=this.countTokens(i,id,n),made=[];for(let k=0;k<count;k++)made.push(this.enter(i,this.mk(id),{...options,token:true,doubled:true,chooseEtb:true}));this.completeBatch(made);return made;};
 P.copyTokens=function(i,target,n){const made=[];const count=this.countTokens(i,target.id,n);for(let k=0;k<count;k++)made.push(this.enter(i,this.mk(target.id),{token:true,doubled:true,chooseEtb:true}));this.completeBatch(made);return made;};
 P.addCounters=function(c,n){if(n>0){let bonus=0;for(const s of this.sources(c.pl))bonus+=s.d.st&&s.d.st.counterBonus||0;n=(n+bonus)*Math.pow(2,this.seasons(c.pl,'doubleCounters')+(this.isCreature(c)?this.primalVigors():0));}c.counters+=n;this.emit({t:'ctr',uid:c.uid,n});this.pts(c.pl,'ctr',n,c.uid);};
 P.gain=function(i,n){if(n<=0)return;B.gain.call(this,i,n);for(const s of this.sources(i))if(s.d.onGain)this.q.push({pl:i,src:s.c,ops:s.d.onGain,name:s.d.name});};
 P.draw=function(i,n){for(let k=0;k<(n||1);k++){const p=this.P(i);if(!p.lib.length){if(this.sources(i).some(s=>cfg(s.d).maniac))this.finish(i,'Laboratory Maniac sustituye el robo de una biblioteca vacía: victoria.');else this.finish(1-i,i===0?'Tu biblioteca se agotó.':'La biblioteca rival se agotó.');return;}const c=p.lib.shift();p.hand.push(c);this.emit({t:'draw',pl:i,uid:c.uid,id:c.id});for(const s of this.sources(i))if(s.d.onDraw)this.q.push({pl:i,src:s.c,ops:s.d.onDraw,name:s.d.name});}};
 P.damageFactor=function(sourcePl,targetPl){return sourcePl!=null&&sourcePl!==targetPl?Math.pow(2,this.sources(sourcePl).filter(s=>cfg(s.d).doubleDamage).length):1;};
 P.hurt=function(c,n,dt,sourcePl){return B.hurt.call(this,c,n*this.damageFactor(sourcePl,c.pl),dt);};
 P.damageToPlayer=function(i,n,sourcePl){n*=this.damageFactor(sourcePl,i);B.hit.call(this,i,n);return n;};
 P.op=function(o,ctx){if(o.k==='dmg'){const r=this.pick(o.w,ctx);for(const c of r.perms)this.hurt(c,o.n,false,ctx.pl);for(const i of r.players)this.damageToPlayer(i,o.n,ctx.pl);return;}if(o.k==='token'){this.createTokens(ctx.pl,o.id,o.n);return;}return B.op.call(this,o,ctx);};
 /* Equipos y auras (desanexar, caer sin objetivo) viven en engine-mecanicas.js. */
 P.sba=function(){B.sba.call(this);};
 P.cleanup=function(i){for(const p of this.s.players){p.manaPool={};delete p.tribalMana;delete p.retainedMana;delete p.keepPool;for(const c of p.field){if(c.baseUntil){delete c.baseUntil;delete c.artifactUntil;if(!c.animatedBear)delete c.animated;}}p.gravePermissions={};}return B.cleanup.call(this,i);};
 P.costOf=function(d,targets){const co=cfg(d),out=B.costOf.call(this,d,targets);if(d.hybridCost)out.c=clone(d.hybridCost);if(co.discount==='sum')out.g=Math.max(0,out.g-Math.max(0,this.creatures(this.s.active).reduce((n,c)=>n+this.stats(c).p,0)));if(co.discount==='max')out.g=Math.max(0,out.g-Math.max(0,...this.creatures(this.s.active).map(c=>this.stats(c).p)));out.fromHand=this._costZone!=='grave'&&this._costZone!=='copy';return out;};
 /* El plan conserva UIDs de fuentes. Los símbolos de pool se consumen antes de girar tierras. */
 P.manaSources=function(i,cost){
   const list=this.lands(i).filter(c=>!c.tapped).map(c=>({uid:c.uid,colors:(C[c.id].painland||C[c.id].painLand20||C[c.id].tainted?'C':'')+(this.manaColors(c)||'C'),card:c}));
   for(const c of this.P(i).field){const d=C[c.id],co=cfg(d);if(c.tapped||this.blanked(c)||(co.treasure&&cost.reserveSac===c.uid))continue;if(d.dinosaurMana&&cost.dinosaurMana&&(!c.sick||this.kw(c,'haste')))list.push({uid:c.uid,colors:'SMNFV',card:c});else if(co.mana&&(!this.isCreature(c)||!c.sick||this.kw(c,'haste'))&&!(co.noHandMana&&cost.fromHand))list.push({uid:c.uid,colors:co.mana,card:c});}
   for(const [color,num]of Object.entries(this.P(i).manaPool||{}))for(let k=0;k<num;k++)list.unshift({uid:'pool:'+color+':'+k,colors:color});
   return list;
 };
 P.payment = function (i, cost) {
   const need = cost.c || [];
   if (!cost.g && !need.length) return [];
   const list = this.manaSources(i, cost);
   if (list.length < cost.g + need.length) return null;
   const demand = {};
   let skipCastingCard = !cost.cast?.card && !!cost.spellId;
   for (const c of this.P(i).hand) {
     if (c.uid === cost.cast?.card?.uid) continue;
     if (skipCastingCard && c.id === cost.spellId) { skipCastingCard = false; continue; }
     const d = C[c.id];
     if (!d || d.type === 'land') continue;
     const printed = parseCost(d.cost);
     for (const symbol of d.hybridCost || printed.c) {
       const colors = [].concat(symbol).filter(color => color !== 'X');
       for (const color of colors) demand[color] = (demand[color] || 0) + 1 / colors.length;
     }
   }
   const ranked = (available, required) => {
     const supply = {};
     for (const src of available) for (const e of new Set(src.colors)) supply[e] = (supply[e] || 0) + 1;
     return available.filter(src => !required || required.some(e => src.colors.includes(e))).map(src => {
       if (typeof src.uid === 'string' && src.uid.startsWith('pool:')) return { src, rank: src.restricted ? -1200 : -1000 };
       const colors = [...new Set(src.colors)];
       const reserve = colors.reduce((sum, e) => sum + Math.min(12, (demand[e] || 0) / supply[e] ** 2), 0);
       const pain = required && src.card && (C[src.card.id].painland || C[src.card.id].painLand20) && !required.includes('C') && !this.hasLanternMana?.(i);
       return { src, rank: reserve + .14 * colors.length + (pain ? .8 : 0) };
     }).sort((a, b) => a.rank - b.rank).map(entry => entry.src);
   };
   const symbols = need.map(symbol => [].concat(symbol));
   // A first pick can reserve more valuable colors as long as the rest still
   // have a complete matching, including hybrid costs with shared sources.
   const canMatch = (remaining, start) => {
     const assigned = new Map();
     const augment = (k, visited) => {
       for (const src of remaining) {
         if (visited.has(src.uid) || !symbols[k].some(e => src.colors.includes(e))) continue;
         visited.add(src.uid);
         if (!assigned.has(src.uid) || augment(assigned.get(src.uid), visited)) {
           assigned.set(src.uid, k);
           return true;
         }
       }
       return false;
     };
     for (let k = start; k < symbols.length; k++) if (!augment(k, new Set())) return false;
     return true;
   };
   let remaining = list;
   const plan = [];
   for (let k = 0; k < symbols.length + cost.g; k++) {
     let next;
     const chosen = ranked(remaining, symbols[k]).find(src => {
       next = remaining.filter(option => option.uid !== src.uid);
       return canMatch(next, k + 1);
     });
     if (!chosen) return null;
     plan.push(chosen.uid);
     remaining = next;
   }
   return plan;
 };
 P.floatLandColors = function (pl, uid) {
   const land = this.find(uid);
   if (!land || land.pl !== pl || land.tapped || C[land.id].type !== 'land' || !this.canInstant(pl)) return [];
   const source = this.manaSources(pl, { g: 0, c: [] }).find(m => m.uid === uid);
   return source ? [...new Set(source.colors)] : [];
 };
 P.floatLand = function (pl, uid, color) {
   if (!this.floatLandColors(pl, uid).includes(color)) return false;
   const land = this.find(uid);
   land.tapped = true;
   this.emit({ t: 'tap', uid });
   this.poolMana(pl, color, 1);
   if (color !== 'C' && !this.hasLanternMana?.(pl) && (C[land.id].painland || C[land.id].painLand20 || MR.fxData(C[land.id]).deviceMana?.pain)) this.damageToPlayer(pl, 1, pl, land);
   this.flush();
   return true;
 };
 P.spendPoolMana = function (i, color) {
   const p = this.P(i);
   const keep = p.retainedMana;
   if (keep && p.manaPool[color] <= (keep[color] || 0)) keep[color]--;
   p.manaPool[color]--;
 };
 P.spendManaSource = function (i, uid) {
   const [, color, slot] = uid.split(':');
   if (slot?.startsWith('tribal-')) {
     const p = this.P(i), id = Number(slot.slice('tribal-'.length));
     p.tribalMana = p.tribalMana.filter(m => m.uid !== id);
   } else this.spendPoolMana(i, color);
 };
 P.pay=function(i,cost){const plan=this.payment(i,cost);if(plan===null)return false;let pain=0;plan.forEach((uid,k)=>{if(typeof uid==='string'){this.spendManaSource(i,uid);return;}const c=this.find(uid);c.tapped=true;this.emit({t:'tap',uid});if(k<(cost.c||[]).length&&C[c.id].painland&&!([].concat(cost.c[k]).includes('C'))&&!this.hasLanternMana?.(i))pain++;if(cfg(C[c.id]).treasure)(this.sacrifice?this.sacrifice([c]):this.die([c]));});if(pain)B.hit.call(this,i,pain);return true;};
 P.manaInfo=function(i){const free=this.manaSources(i,{g:0,c:[],dinosaurMana:true}).map(s=>s.colors).concat((this.P(i).tribalMana||[]).map(m=>m.color));return {free,total:Math.max(free.length,this.lands(i).length)};};
 P.poolMana=function(i,e,n){const p=this.P(i);p.manaPool=p.manaPool||{};p.manaPool[e]=(p.manaPool[e]||0)+(n||1);this.emit({t:'mana',pl:i,color:e,n:n||1});};
 P.targetChoices=function(pl,list,own){return list.map(uid=>{const c=this.find(uid)||this.P(pl).grave.find(c=>c.uid===uid);return {label:c?C[c.id].name:uid==='P'+pl?'Tú':'Rival',id:c&&c.id,value:uid,score:c?(c.pl==null?5+parseCost(C[c.id].cost).mv:c.pl===pl?(own?20+this.stats(c).p:-10):own?-10:20+(this.isCreature(c)?this.stats(c).p:3)):uid==='P'+pl?(own?10:-10):own?-10:20};});};
 P.askTarget=function(pl,title,spec,action,optional,own){const list=typeof spec==='string'?this.legal(pl,{tg:spec},0,[]):spec;const choices=this.targetChoices(pl,list,own);if(optional)choices.push({label:'No hacerlo',value:null,score:-10});if(!choices.length)return false;this.ask(pl,title,'Elige un objetivo.',Object.assign({kind:'col_target'},action),choices);return true;};
 P.wardFor=function(pl,target){const c=typeof target==='number'?this.find(target):null;return c&&c.pl!==pl&&!this.blanked(c)?cfg(C[c.id]).ward:null;};
 P.offerWard=function(pl,target,after){const ward=this.wardFor(pl,target);if(!ward)return false;const can=ward.life?this.P(pl).life>=ward.life:this.payment(pl,{g:ward.mana,c:[]})!==null;this.ask(pl,'Rebatir · '+C[this.find(target).id].name,ward.life?'Paga '+ward.life+' vidas o se contrarresta.':'Paga '+ward.mana+' manás o se contrarresta.',{kind:'col_ward',ward,after},[{label:'Pagar',value:true,disabled:!can,score:10},{label:'No pagar',value:false,score:0}]);return true;};
 /* Lanzamiento: las cartas esperan en una pila serializable si el rival puede contrarrestarlas. */
 P.spellCost=function(pl,d,a){this._costZone=a.zone||'hand';const cost=this.costOf(d,a.targets||[]);delete this._costZone;if(a.free){cost.g=0;cost.c=[];}if(a.zone==='grave'&&cfg(d).flashback){const fb=clone(cfg(d).flashback);fb.fromHand=false;return fb;}return cost;}; /* X, estímulo y costes adicionales: engine-mecanicas.js */
 P.gravePermission=function(i,c){return cfg(C[c.id]).flashback||((this.P(i).gravePermissions||{})[c.uid]||{}).turn===this.s.turn;};
 P.playable=function(i,uid){const c=this.P(i).hand.find(c=>c.uid===uid);if(!c)return false;const d=C[c.id];if(d.type==='land')return B.playable.call(this,i,uid);if(cfg(d).counter)return false;const timing=d.type==='instant'||(d.kw||[]).includes('flash');if(!(timing?this.canInstant(i):this.canAct(i)))return false;const a={zone:'hand',targets:[]};const targetable=this.specs(d).length&&!this.optionalTargets(d);const canPay=targetable?this.legal(i,d,0,[]).some(uid=>this.payment(i,this.spellCost(i,d,{zone:'hand',targets:[uid]}))!==null):this.payment(i,this.spellCost(i,d,a))!==null;if(!canPay)return false;if(cfg(d).modes&&!cfg(d).modes.some(m=>!m.target||this.canCastFree(i,{type:d.type,tg:m.target})))return false;const sp=this.specs(d);if(sp.length&&!this.optionalTargets(d)){/* todos los objetivos deben tener al menos una opción legal (p. ej. Savage Stomp necesita una criatura rival) */const chain=(k,chosen)=>k>=sp.length||this.legal(i,d,k,chosen).some(t=>chain(k+1,chosen.concat([t])));if(!chain(0,[]))return false;}return true;};
 P.play=function(i,uid,targets){const c=this.P(i).hand.find(c=>c.uid===uid);if(!c||!this.playable(i,uid))return false;const d=C[c.id];if(d.type==='land')return B.play.call(this,i,uid,targets);const sp=this.specs(d);for(let k=0;k<sp.length;k++){if((targets||[])[k]==null){if(this.optionalTargets(d))break;return false;}if(!this.legal(i,d,k,(targets||[]).slice(0,k)).includes(targets[k]))return false;}return this.launch(i,{card:c,zone:'hand',targets:(targets||[]).slice()});};
 P.castGrave=function(i,uid){const c=this.P(i).grave.find(c=>c.uid===uid);if(!c||!this.gravePermission(i,c)||!(C[c.id].type==='instant'||(C[c.id].kw||[]).includes('flash')?this.canInstant(i):this.canAct(i)))return false;return this.launch(i,{card:c,zone:'grave',targets:[]});};
 P.launch=function(pl,a){
   const d=C[a.card.id],co=cfg(d);a.pl=pl;
   /* X, estímulo y costes adicionales se preguntan antes, en engine-mecanicas.js */
   if(co.modes&&a.mode==null){this.ask(pl,d.name+' · modo','Elige un modo antes de hacer objetivos.',{kind:'col_cast_mode',a},co.modes.map((m,k)=>({label:m.label,value:k,disabled:m.target&&!this.canCastFree(pl,{type:d.type,tg:m.target}),score:m.score||5})));return true;}
   const target=co.modes?co.modes[a.mode].target:null,sp=target?this.specs({tg:target}):this.specs(d);
   if(sp.length>a.targets.length&&!this.optionalTargets(d)){const slot=a.targets.length;if(!this.askTarget(pl,d.name,this.legal(pl,{tg:sp},slot,a.targets),{kind:'col_cast_target',a},false,sp[slot]==='own'))return false;return true;}
   const zone=a.zone==='grave'?'grave':a.zone==='hand'?'hand':a.zone==='library'?'lib':a.zone==='exile'?'exile':null;
   const p=this.P(pl);
   if(zone&&!p[zone].some(c=>c.uid===a.card.uid))return false;
   const pitchColor=a.face==='evoke'&&MR.mech.of(d).evoke?.exileColor;
   const pitch=pitchColor&&this.evokePitchCards(pl,a.card,pitchColor).find(c=>c.uid===a.evokePitch);
   if(pitchColor&&!pitch)return false;
   if(co.counter){
     const stack=this.s.stack||[];
     const target=a.counterTarget==null?stack.at(-1):stack.find(s=>s.card.uid===a.counterTarget);
     if(!target||!counterMatches(co.counter,C[target.card.id]))return false;
     a.counterTarget=target.card.uid;
   }
   const team=a.teamworkRefs?.map(ref=>this.current(ref));
   if(team&&(team.some(c=>!c||c.pl!==pl||c.tapped||!this.isCreature(c))||team.reduce((n,c)=>n+this.stats(c).p,0)<d.mech.teamwork34))return false;
   if(team)for(const c of team)c.tapped=true;
   if(!this.pay(pl,this.spellCost(pl,d,a))){
     if(team)for(const c of team)c.tapped=false;
     return false;
   }
   if(this.payAdditional&&!this.payAdditional(pl,a)){
     if(team)for(const c of team)c.tapped=false;
     return false;
   }
   if(team)for(const c of team){this.emit({t:'tap',uid:c.uid});this.h34TeamworkTap?.(c);}
   if(zone){const list=p[zone],k=list.findIndex(c=>c.uid===a.card.uid);if(k<0)return false;list.splice(k,1);}
   if(pitch){
     p.hand.splice(p.hand.indexOf(pitch),1);
     const owner=pitch.owner??pl;
     this.P(owner).exile.push(pitch);
     this.emit({t:'exile',pl:owner,uid:pitch.uid,id:pitch.id});
   }
   a.card.owner=a.card.owner==null?pl:a.card.owner;
   a.flashback=a.zone==='grave'&&(!!co.flashback||((this.P(pl).gravePermissions||{})[a.card.uid]||{}).flashback);
   if(a.zone==='grave'&&this.P(pl).gravePermissions)delete this.P(pl).gravePermissions[a.card.uid];
   this.s.stack=this.s.stack||[];this.s.stack.push(a);this.emit({t:'cast',pl,uid:a.card.uid,id:a.card.id,targets:a.targets.slice(),free:!!a.free,via:a.free?(a.via||'un efecto'):null});this.log(this.who(pl)+' lanza '+d.name+(a.free?' gratis por '+(a.via||'un efecto'):'')+'.');this.pts(pl,d.type==='creature'?'summon':'spell',1,d.type==='creature'?a.card.uid:null);
   this.afterCast(pl,a);a.wards=[...new Set(a.targets.filter(uid=>this.wardFor(pl,uid)))];this.runStack();this.flush();return true;
 };
 P.afterCast=function(pl,a){const d=C[a.card.id];for(const s of this.sources(pl)){if(d.type!=='creature'&&s.d.onCast)this.q.push({pl,src:s.c,ops:s.d.onCast.ops,it:a.card,name:s.d.name});if(cfg(s.d).castUntap&&parseCost(d.cost).mv+(a.x||0)>=4){s.c.tapped=false;this.emit({t:'untap',uid:s.c.uid});}}};
 const counterMatches=(scope,target)=>{
   if(scope==='any')return true;
   const creature=MR.hasCardType(target,'creature');
   return scope==='creature'?creature:scope==='noncreature'&&!creature;
 };
 P.counterOptions=function(pl,top){const cards=this.P(pl).hand.map(c=>Object.assign({},c,{counterZone:'hand'})).concat(this.P(pl).grave.filter(c=>this.gravePermission(pl,c)).map(c=>Object.assign({},c,{counterZone:'grave'})));return cards.filter(c=>{const co=cfg(C[c.id]);return co.counter&&counterMatches(co.counter,C[top.card.id])&&this.payment(pl,this.spellCost(pl,C[c.id],{zone:c.counterZone||'hand',card:c,targets:[]}))!==null;});};
 P.sendSpellAway=function(a,countered){if(cfg(C[a.card.id]).ephemeral)return;const pl=a.card.owner??a.pl,owner=this.P(pl);if(a.flashback)owner.exile.push({uid:a.card.uid,id:a.card.id,owner:a.card.owner});else {owner.grave.push(a.card);this.emit({t:'graveMove',pl,uids:[a.card.uid],ids:[a.card.id]});}if(countered){this.emit({t:'counter',pl:a.pl,id:a.card.id,uid:a.card.uid});this.log(C[a.card.id].name+' es contrarrestado.');}};
 P.counterSpell=function(a){
   const index=(this.s.stack||[]).indexOf(a);if(index<0)return false;
   if(this.spellCannotBeCountered56?.(a)){this.log(C[a.card.id].name+' no puede ser contrarrestado.');return false;}
   this.sendSpellAway(this.s.stack.splice(index,1)[0],true);return true;
 };
 P.runStack=function(){
   if(this.s.stackBusy||this.s.pending||this.s.winner!==null)return;this.s.stackBusy=true;
   try{while((this.s.stack||[]).length&&!this.s.pending&&this.s.winner===null){
     this.flush();if(this.s.pending||this.s.winner!==null)break;
     const a=this.s.stack[this.s.stack.length-1];
     if(a.wards&&a.wards.length){const uid=a.wards.shift();if(this.offerWard(a.pl,uid,{kind:'stackWard',uid:a.card.uid}))break;continue;}
     if(!a.priorityPassed){
       const opp=1-a.pl,cs=this.counterOptions(opp,a);
       const respChoices=[];
       for(const c of cs)respChoices.push({label:'Contrarrestar con '+C[c.id].name,id:c.id,value:{kind:'counter',uid:c.uid,zone:c.counterZone||'hand'},score:12});
       if(opp===0&&!this.P(0).ai){
         const seenUid=new Set(cs.map(c=>c.uid));
         for(const c of this.P(0).hand){
           if(seenUid.has(c.uid))continue;
           const cd=C[c.id];if(!cd||cd.type==='land'||cfg(cd).counter)continue;
           const isFast=cd.type==='instant'||(cd.kw||[]).includes('flash');
           if(!isFast&&!this.playable(0,c.uid))continue;
           if(this.playable(0,c.uid)){
             respChoices.push({label:'Lanzar '+cd.name+(cd.type==='instant'?' (Instantáneo)':' (Destello)'),id:c.id,value:{kind:'spell',uid:c.uid,zone:'hand'},score:0});
           }
         }
         for(const perm of this.P(0).field){
           const abs=this.abilities(perm)||[];
           abs.forEach((ab,k)=>{
             if(!ab||ab.sorcery||ab.isMana)return;
             if(this.abilityOK(perm,ab,k)){
               respChoices.push({label:'Activar '+C[perm.id].name+': '+(ab.label||'Habilidad'),id:perm.id,value:{kind:'ability',uid:perm.uid,k},score:0});
             }
           });
         }
       }
       if(respChoices.length){
         respChoices.push({label:'Dejar resolver',value:null,score:0});
         this.ask(opp,'Responder a '+C[a.card.id].name,'El rival lanza '+C[a.card.id].name+'. Puedes responder antes de que se resuelva.',{kind:'col_counter_response',uid:a.card.uid},respChoices);
         break;
       }
     }
     this.s.stack.pop();
     const d=C[a.card.id];
     if(cfg(d).counter){
       const stack=this.s.stack;
       const target=a.counterTarget==null?stack.at(-1):stack.find(s=>s.card.uid===a.counterTarget);
       if(target&&counterMatches(cfg(d).counter,C[target.card.id])){
         const tax=d.mech?.counterTax34?.[a.teamwork?1:0];
          if(this.spellCannotBeCountered56?.(target))this.counterSpell(target);
          else if(tax){
           const cost={g:tax,c:[]};
           this.ask(target.pl,d.name,'Paga {'+tax+'} o se contrarrestará '+C[target.card.id].name+'.',
             {kind:'col_counter_tax',target:target.card.uid,tax},[
               {label:'Pagar {'+tax+'}',value:true,disabled:this.payment(target.pl,cost)===null,score:10},
               {label:'No pagar',value:false,score:0}
             ]);
          }else this.counterSpell(target);
       }
       this.sendSpellAway(a,false);
       continue;
     }
     const checkFn=d.mech?.partialResolve62?'some':'every';const valid=a.targets[checkFn]((uid,k)=>this.legal(a.pl,{tg:cfg(d).modes?cfg(d).modes[a.mode].target:d.tg},k,a.targets.slice(0,k)).includes(uid));
     if(a.targets.length&&!valid&&!this.optionalTargets(d)){this.sendSpellAway(a,true);continue;}
     if(perm(d)){if(this.deferB1Entry&&this.deferB1Entry(a))break;this.enter(a.pl,a.card,{targets:a.targets,copyTemplate:a.copyTemplate,evoked:a.face==='evoke',graveCaster55:a.zone==='grave'?a.pl:null});}else{const mOps=cfg(d).modes&&a.mode!=null&&cfg(d).modes[a.mode]&&cfg(d).modes[a.mode].ops;this.resolve({pl:a.pl,src:a.card,ops:mOps||d.fx||[],targets:a.targets,spell:true,x:a.x,kicked:a.kicked,mode:a.mode,zone:a.zone});this.sendSpellAway(a,false);}
     this.flush();
   }}finally{this.s.stackBusy=false;}
 };
 P.canCastFree=function(i,d){if(cfg(d).counter){const stack=this.s.stack||[];const top=stack[stack.length-1];return !!top&&counterMatches(cfg(d).counter,C[top.card.id]);}return B.canCastFree.call(this,i,d);};
 P.endCombat=function(){this.clearMana();return B.endCombat.call(this);};
 P.canCastGrave=function(i,uid){const c=this.P(i).grave.find(c=>c.uid===uid);if(!c||!this.gravePermission(i,c)||cfg(C[c.id]).counter)return false;const d=C[c.id];if(d.type==='land')return this.canAct(i)&&!this.P(i).landPlayed;const timing=d.type==='instant'||(d.kw||[]).includes('flash');if(!(timing?this.canInstant(i):this.canAct(i)))return false;const sp=this.specs(d);if(sp.length&&!this.optionalTargets(d)&&!this.legal(i,d,0,[]).length)return false;return this.payment(i,this.spellCost(i,d,{zone:'grave',card:c,targets:[]}))!==null;};
 P.completeFree=function(pl,a,cast){if(!cast)return B.completeFree.call(this,pl,a,false);this.shuffle(a.skipped);this.P(pl).lib.push(...a.skipped);return this.launch(pl,{card:a.card,zone:'free',targets:a.targets||[],free:true,x:0,via:a.mode==='discover'?'Descubrir '+a.n:a.mode==='path'?"Descendants' Path":null});};
 P.continueAfterChoice=function(){this.flush();if(this.s.pending||this.s.winner!==null)return;if((this.s.stack||[]).length){this.runStack();if(this.s.pending||(this.s.stack||[]).length)return;}return B.continue.call(this);};
 P.clearMana=function(){for(const p of this.s.players){p.manaPool={};delete p.tribalMana;}};
 P.beginCombat=function(pl){if(!this.canAct(pl)||this.s.phase!=='main1')return false;this.s.beganCombat=this.s.turn;this.s.phase='combat';this.s.step='attack';this.clearMana();for(const src of this.sources(pl))if(cfg(src.d).combat)this.q.push({pl,src:src.c,ops:[{k:'col',a:cfg(src.d).combat}],name:src.d.name});this.flush();this.emit({t:'phase',p:'combat'});return true;};
 P.canInstant=function(i){const st=this.s;if(st.winner!==null||st.pending)return false;return ['begin','main1','combat','main2','end'].includes(st.phase);};
 P.endTurn=function(i){if(this.canAct(i)&&this.s.phase==='main1'&&this.sources(i).some(src=>cfg(src.d).combat))return this.beginCombat(i);return B.endTurn.call(this,i);};
 P.declareAttackers=function(pl,uids){const selecting=this.s.phase==='combat'&&this.s.step==='attack'&&this.s.active===pl&&!this.s.pending;if(!selecting&&(!this.canAct(pl)||this.s.phase!=='main1'))return false;if(selecting){this.s.phase='main1';this.s.step=null;}
   if(this.s.beganCombat!==this.s.turn){this.s.beganCombat=this.s.turn;this.clearMana();for(const s of this.sources(pl))if(cfg(s.d).combat)this.q.push({pl,src:s.c,ops:[{k:'col',a:cfg(s.d).combat}],name:s.d.name});this.flush();if(this.s.pending)return false;}
   uids=[...new Set(uids.concat(this.attackersAvail(pl).filter(c=>this.kw(c,'mustattack')).map(c=>c.uid)))];
   const out=B.declare.call(this,pl,uids);if(out&&uids.length){this.s.attacked=this.s.attacked||{};this.s.attacked[pl]=this.s.turn;if(uids.some(uid=>{const c=this.find(uid);return c&&this.hasType(c,'Tritón');}))for(const s of this.sources(pl))if(cfg(s.d).merfolkAttack)this.q.push({pl,src:s.c,ops:[{k:'draw',n:1}],name:s.d.name});this.flush();}return out;
 };
 P.abilities=function(c){const co=cfg(C[c.id]),list=(co.abilities||[]).map(a=>clone(a));/* 042-no-soul-tether */if(co.prepared&&c.prepared&&typeof co.prepared==='object'&&co.prepared.spellId&&C[co.prepared.spellId]){const pr=co.prepared;list.push({label:pr.label||'Preparado · lanzar hechizo',kind:'prepared',cost:pr.cost||{g:0,c:[]},sorcery:!!pr.sorcery,spellId:pr.spellId});}return list;};
 P.abilityCost=function(c,a){const raw=a&&a.cost;let cost=typeof raw==='string'?parseCost(raw):clone(raw||{g:0,c:[]});cost.fromHand=false;if(a.powerup&&c.enteredTurn===this.s.turn){const pc=parseCost(C[c.id].cost);cost.g=Math.max(0,cost.g-pc.g);for(const color of pc.c){const k=cost.c.indexOf(color);if(k>=0)cost.c.splice(k,1);}}return cost;};
 P.abilityTargets=function(c,a){if(a.kind==='sac_other')return this.creatures(c.pl).filter(x=>x.uid!==c.uid).map(x=>x.uid);if(a.kind==='grant_zombie')return this.P(c.pl).grave.filter(x=>(this.cardHasType?this.cardHasType(c.pl,C[x.id],'Zombi'):MR.hasSubtype(C[x.id],'Zombi'))).map(x=>x.uid);if(a.kind==='prepared')return [];if(a.target)return this.legal(c.pl,{tg:a.target},0,[]).filter(uid=>!a.enteredOnly||this.find(uid).enteredTurn===this.s.turn);return [];};
 P.abilityOK=function(c,a,k){if(a.powerup&&(c.colUsed||{})[k])return false;if(a.tap&&(c.tapped||(this.isCreature(c)&&c.sick&&!this.kw(c,'haste'))))return false;if(a.sorcery?!this.canAct(c.pl):!this.canInstant(c.pl))return false;if(a.kind==='prepared'&&!c.prepared)return false;if((a.target||['sac_other','grant_zombie'].includes(a.kind))&&!this.abilityTargets(c,a).length)return false;return this.payment(c.pl,this.abilityCost(c,a))!==null;};
 P.canActivate=function(uid){const c=this.find(uid);if(!c||this.blanked(c))return false;const as=this.abilities(c);return as.some((a,k)=>this.abilityOK(c,a,k))||B.canActivate.call(this,uid);};
 P.activate=function(pl,uid){const c=this.find(uid);if(!c||c.pl!==pl||this.blanked(c))return false;const as=this.abilities(c);if(!as.length)return B.activate.call(this,pl,uid);if(!this.canActivate(uid))return false;this.ask(pl,C[c.id].name+' · habilidad','Elige una habilidad activada.',{kind:'col_ability',source:{uid,instance:c.instance}},as.map((a,k)=>({label:a.label,value:k,disabled:!this.abilityOK(c,a,k),score:10})).concat([{label:'Cancelar',value:null,score:-1000}]));return true;};
 P.useAbility=function(pl,source,k,target){const c=this.current(source),a=c&&this.abilities(c)[k];if(!c||!a||!this.abilityOK(c,a,k))return false;
   if((a.target||['sac_other','grant_zombie'].includes(a.kind))&&target==null){const list=this.abilityTargets(c,a);const cs=this.targetChoices(pl,list,a.kind==='equip'||a.target==='own'||a.beneficial);if(a.kind==='sac_other')for(const choice of cs){const v=this.find(choice.value);choice.score=(v.token?20:0)+(this.kw(v,'undying')&&!v.counters?30:0)-(MR.AI?MR.AI.val(this,v):this.stats(v).p);}
     this.ask(pl,C[c.id].name+' · objetivo','Elige un objetivo para la habilidad.',{kind:'col_ability_target',source,k},cs);return true;}
   if(a.kind==='prepared'){if(!a.spellId||!C[a.spellId])return false;c.prepared=false;return this.launch(pl,{card:this.mk(a.spellId),zone:'copy',targets:[]});}
   if(!this.pay(pl,this.abilityCost(c,a)))return false;if(a.tap){c.tapped=true;this.emit({t:'tap',uid:c.uid});}if(a.powerup){c.colUsed=c.colUsed||{};c.colUsed[k]=true;}if(a.sacSelf)(this.sacrifice?this.sacrifice([c]):this.die([c]));if(a.kind==='sac_other'){const v=this.find(target);if(v)(this.sacrifice?this.sacrifice([v]):this.die([v]));}
   const ctx={pl,src:c,targets:target==null?[]:[target],x:0};
   if(target!=null&&a.kind!=='sac_other'&&a.kind!=='grant_zombie'&&this.offerWard(pl,target,{kind:'ability',a,ctx}))return true;
   this.abilityEffect(a,ctx);return true;
 };
 P.abilityEffect=function(a,ctx){const pl=ctx.pl,c=this.current(ctx.src),target=this.find(ctx.targets[0]);
   if(a.kind==='powerup'){if(c)this.addCounters(c,a.n);if(a.token)this.createTokens(pl,a.token,1);}
   else if(a.kind==='flying'||a.kind==='unblockable'){if(target&&!target.tkw.includes(a.kind))target.tkw.push(a.kind);}
   else if(a.kind==='pump'){if(c)this.op({k:'pump',w:'self',p:1,t:0,kw:['menace']},ctx);}
   else if(a.kind==='sac_other'){if(c)this.addCounters(c,1);}
   else if(a.kind==='gain')this.gain(pl,1);
   else if(a.kind==='token')this.createTokens(pl,a.token,1);
   else if(a.kind==='loot'){this.draw(pl,1);if(this.s.winner===null)this.askDiscard(pl,{kind:'discard_only'});}
   else if(a.kind==='shuffle'){if(target)this.shufflePermanent(target);}
   else if(a.kind==='equip'){if(c&&target)c.attached={uid:target.uid,instance:target.instance};}
   else if(a.kind==='animate'){if(c){c.animated=true;c.animatedBear=true;}}
   else if(a.kind==='grant_zombie'){const perm=this.P(pl).gravePermissions||(this.P(pl).gravePermissions={});perm[ctx.targets[0]]={turn:this.s.turn,flashback:false};}
   else if(a.kind==='counter_entered'){if(target)this.addCounters(target,1);}
 };
 P.askDiscard=function(pl,after,optional){const h=this.P(pl).hand,choices=h.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:-(parseCost(C[c.id].cost).mv||1)}));if(optional)choices.push({label:'No descartar',value:null,score:-100});if(!choices.length)return false;this.ask(pl,'Descartar una carta','Elige una carta de tu mano.',{kind:'col_discard',after},choices);return true;};
 P.putPermanentInLibrary=function(c,onTop){
   const owner=c.owner??c.pl,p=this.P(owner);
   this.bounce(c);
   if(c.token)return owner;
   const k=p.hand.findIndex(x=>x.uid===c.uid);
   if(k>=0){const [card]=p.hand.splice(k,1);if(onTop)p.lib.unshift(card);else p.lib.push(card);}
   return owner;
 };
 P.shufflePermanent=function(c){const owner=this.putPermanentInLibrary(c,false);if(c.token)return;this.shuffle(this.P(owner).lib);this.emit({t:'shuffle',pl:owner});};
 P.performTarget=function(pl,effect,uid,ctx,data,warded){if(uid==null)return;if(!warded&&this.offerWard(pl,uid,{kind:'effect',pl,effect,uid,ctx,data}))return;const target=this.find(uid);data=data||{};
   if(effect==='destroy'){if(target&&!this.kw(target,'indestructible'))this.die([target]);if(data.gain)this.gain(pl,data.gain);}
   else if(effect==='damage'){if(target)this.hurt(target,data.n,false,pl);else if(typeof uid==='string')this.damageToPlayer(+uid[1],data.n,pl);}
   else if(effect==='copy'){if(target)this.copyTokens(pl,target,data.n||1);}
   else if(effect==='web'){if(target)this.exilePermanent(target,ctx.src);}
   else if(effect==='flashback'){const p=this.P(pl);p.gravePermissions=p.gravePermissions||{};p.gravePermissions[uid]={turn:this.s.turn,flashback:true};}
   else if(effect==='spider_save'){const src=this.current(ctx.src);if(src&&target){src.tapped=true;target.tkw.push('indestructible');this.emit({t:'tap',uid:src.uid});}}
   else if(effect==='land_counter'){if(target)this.addCounters(target,1);}
 };
 P.pickEffect=function(pl,title,spec,effect,ctx,data,optional,own){return this.askTarget(pl,title,spec,{kind:'col_effect_target',effect,ctx,data},optional,own);};
 P.extraOp=function(o,ctx){
   if(o.k==='exile_link'&&ctx.src&&ctx.src.chooseEtb&&ctx.targets[0]==null){ctx.src.chooseEtb=false;this.pickEffect(ctx.pl,C[ctx.src.id].name,'opp_perm','web',ctx,{},true);return;}
   if(o.k==='undying'&&ctx.src&&ctx.src.owner!=null&&ctx.src.owner!==ctx.pl){const c=ctx.src;if(c.token||c.counters>0)return;const p=this.P(c.owner),k=p.grave.findIndex(x=>x.uid===c.uid);if(k>=0)this.enter(c.owner,p.grave.splice(k,1)[0],{counters:1});return;}
   if(o.k!=='col')return B.extra.call(this,o,ctx);
   const pl=ctx.pl,p=this.P(pl),src=this.current(ctx.src),co=ctx.src?cfg(C[ctx.src.id]):{};
   switch(o.a){
     case 'web':this.pickEffect(pl,'Web Up','opp_perm','web',ctx);break;
     case 'aetherize':for(const uid of this.s.attackers.slice()){const c=this.find(uid);if(c)this.bounce(c);}break;
     case 'elf_elite':if(this.creatures(pl).some(c=>c.uid!==ctx.src.uid&&this.hasType(c,'Elfo')))this.createTokens(pl,'ct_elf',1);break;
     case 'torch_draw':if(this.creatures(pl).some(c=>c.uid!==ctx.src.uid&&this.hasType(c,'Héroe')))this.damageToPlayer(1-pl,1,pl);break;
     case 'namor_cast':{const n=(C[ctx.it.id].cost.match(/M/g)||[]).length;if(n)this.createTokens(pl,'ct_merfolk',n);break;}
     case 'q_from_attack':if(src)for(const c of this.creatures(pl))if(c.uid!==src.uid&&this.s.attackers.includes(c.uid)){c.tp+=Math.max(0,src.counters);this.emit({t:'pump',uid:c.uid,p:src.counters,tt:0});}break;
     case 'alien_combat':if(src){const made=this.createTokens(pl,'ct_alien',1);for(const c of made)if(src.invasionCounters)this.addCounters(c,src.invasionCounters);src.invasionCounters=(src.invasionCounters||0)+Math.pow(2,this.seasons(pl,'doubleCounters'));}break;
     case 'leonin_combat':if(src&&this.creatures(pl).length>=3){this.op({k:'pump',w:'self',p:1,t:1},ctx);this.gain(pl,1);}break;
     case 'raid_end':if((this.s.attacked||{})[pl]===this.s.turn)this.createTokens(pl,'ct_goblin',1);break;
     case 'koth_land':this.damageToPlayer(1-pl,1,pl);if((C[ctx.it.id].landTypes||[]).includes('Mountain'))this.poolMana(pl,'F',1);break;
     case 'beorn_land':this.pickEffect(pl,"Beorn's Hospitality",'own','land_counter',ctx,{},false,true);break;
     case 'craftwork':this.ask(pl,'Craftwork Crusher · elige dos modos','Elige el primer modo.',{kind:'col_craft',ctx,chosen:[]},[{label:'Hacer 4 daños a una criatura',value:'damage',disabled:!this.creatures(0).length&&!this.creatures(1).length,score:10},{label:'Crear Cadete 2/2',value:'cadet',score:8},{label:'Robar carta',value:'draw',score:7}]);break;
     case 'craft_mode':if(o.mode==='damage')this.pickEffect(pl,'Craftwork Crusher','c','damage',ctx,{n:4});else if(o.mode==='cadet')this.createTokens(pl,'ct_cadet',1);else this.draw(pl,1);break;
     case 'grasp':{const a=src&&src.attached&&this.current(src.attached);if(a){a.tapped=true;if(a.counters)this.addCounters(a,-a.counters);delete a.invasionCounters;this.emit({t:'tap',uid:a.uid});}break;}
     case 'goblin_negotiation':{const c=this.find(ctx.targets[0]);if(c){const lethal=Math.max(0,this.stats(c).t-c.damage),dealt=this.hurt(c,ctx.x,false,pl)||0;this.createTokens(pl,'ct_goblin',Math.max(0,dealt-lethal));}break;}
     case 'iron_man':{const c=this.find(ctx.targets[0]);if(c){c.baseUntil={p:4,t:4};c.animated=true;c.artifactUntil=true;c.tkw.push('flying');}this.draw(pl,1);break;}
     case 'midnight_tilling':{const cards=this.millCards?this.millCards(pl,4):p.lib.splice(0,4);if(!this.millCards){p.grave.push(...cards);this.emit({t:'mill',pl,ids:cards.map(c=>c.id)});}const cs=cards.filter(c=>!['instant','sorcery'].includes(C[c.id].type));if(cs.length)this.ask(pl,'Midnight Tilling','Puedes recuperar un permanente de las cuatro cartas molidas.',{kind:'col_recover'},cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:5+parseCost(C[c.id].cost).mv})).concat([{label:'No recuperar',value:null,score:0}]));break;}
     case 'rank_rat':this.askDiscard(1-pl,{kind:'discard_only'});break;
     case 'spear_rummage':this.askDiscard(pl,{kind:'draw_two'},true);break;
     case 'tether':this.askDiscard(pl,{kind:'tether_damage',ctx},true);break;
     case 'reclamation':this.pickEffect(pl,'Reclamation Sage','artifact_enchantment','destroy',ctx,{},true);break;
     case 'meteor':this.pickEffect(pl,'Meteor Golem','opp_perm','destroy',ctx);break;
     case 'volley':this.pickEffect(pl,'Volley Veteran','opp','damage',ctx,{n:this.creatures(pl).filter(c=>this.hasType(c,'Trasgo')).length});break;
     case 'copy':{const target=this.find(ctx.targets[0]);if(target)this.copyTokens(pl,target,ctx.kicked?5:1);break;}
     case 'rise':{const all=[];for(let owner=0;owner<2;owner++){const grave=this.P(owner).grave;for(let k=grave.length-1;k>=0;k--)if(C[grave[k].id].type==='creature'){const c=grave.splice(k,1)[0];c.owner=c.owner==null?owner:c.owner;all.push(c);}}const made=all.map(c=>this.enter(pl,c,{chooseEtb:true}));this.completeBatch(made);break;}
     case 'sign_blood':{const who=+String(ctx.targets[0])[1];this.draw(who,2);if(this.s.winner===null)this.hit(who,2);break;}
     case 'snapcaster':this.pickEffect(pl,'Snapcaster Mage','grave_spell','flashback',ctx);break;
     case 'spider_save':{const choices=this.creatures(pl).filter(c=>c.uid!==ctx.src.uid&&!this.s.attackers.includes(c.uid)).map(c=>c.uid);if(choices.length)this.pickEffect(pl,'Spider-Man · No One Dies!',choices,'spider_save',ctx,{},true,true);break;}
     case 'thorin_mode':if(ctx.mode===0)this.op({k:'pump',w:'own',p:2,t:1},ctx);else this.performTarget(pl,'destroy',ctx.targets[0],ctx,{gain:2},true);break;
     case 'warg_mode':if(ctx.mode===0)this.performTarget(pl,'destroy',ctx.targets[0],ctx,{},true);else{const c=this.find(ctx.targets[0]);if(c){this.addCounters(c,1);c.tkw.push('trample','hexproof');}}break;
     case 'soul_tether':this.createTokens(pl,'ct_heartwood',1);break;
   }
 };
 P.canCycle=function(pl,uid){const c=this.P(pl).hand.find(c=>c.uid===uid);return !!c&&cfg(C[c.id]).landcycle&&this.canInstant(pl)&&this.payment(pl,{g:2,c:[],fromHand:false})!==null;};
 P.cycle=function(pl,uid){if(!this.canCycle(pl,uid))return false;const p=this.P(pl),k=p.hand.findIndex(c=>c.uid===uid);this.pay(pl,{g:2,c:[],fromHand:false});const card=p.hand.splice(k,1)[0];p.grave.push(card);this.emit({t:'discard',pl,uid,id:card.id});const seen=new Set(),cs=[];for(const c of p.lib)if(C[c.id].basic&&!seen.has(c.id)){seen.add(c.id);cs.push({label:C[c.id].name,id:c.id,value:c.uid,score:5+(this.colorNeeds(pl)[C[c.id].el]||0)});}cs.push({label:'No encontrar · barajar',value:null,score:-1});this.ask(pl,'Ciclo de tierra básica','Busca una básica, revélala y ponla en tu mano. Después se baraja.',{kind:'col_cycle_search'},cs);return true;};
 P.chooseExtra=function(index,inner){
   const q=this.s.pending;if(!q||q.type!=='choice'||!(q.action.kind.startsWith('col_')||q.action.kind==='core_ramp_pick'))return B.choose.call(this,index,inner);
   if(!Number.isInteger(index)||!q.choices[index]||q.choices[index].disabled)return false;
   const a=q.action,v=q.choices[index].value,pl=q.pl,p=this.P(pl);this.s.pending=null;
   if(a.kind==='col_cast_x'){a.a.x=v;this.launch(pl,a.a);}
   else if(a.kind==='col_cast_kicker'){a.a.kicked=v;this.launch(pl,a.a);}
   else if(a.kind==='core_ramp_pick'){const zone=this.basicSearchZone(a.pl),idx=zone.findIndex(x=>x.id===v);if(idx>=0){const c=zone.splice(idx,1)[0];if(a.toHand){this.P(a.pl).hand.push(c);this.emit({t:'draw',pl:a.pl,uid:c.uid,id:c.id});}else this.enter(a.pl,c,{tapped:!a.untapped});this.shuffle(zone);}if(!inner)this.continueAfterChoice();return true;}
   if(a.kind==='col_cast_mode'){a.a.mode=v;a.a.targets=[];this.launch(pl,a.a);}
   else if(a.kind==='col_cast_target'){a.a.targets.push(v);this.launch(pl,a.a);}
   else if(a.kind==='col_cast_extra'){a.a.addCosts=[v==='mana'?{mode:'mana',n:4}:{mode:'sac',uid:v}];this.launch(pl,a.a);}
   else if(a.kind==='col_counter_response'){
   const top=(this.s.stack||[]).find(x=>x.card.uid===a.uid);
   if(top)top.priorityPassed=true;
   if(v!=null){
     if(typeof v==='number'){
       const card=p.hand.find(c=>c.uid===v)||p.grave.find(c=>c.uid===v);
       if(card)this.launch(pl,{card,zone:p.hand.some(c=>c.uid===v)?'hand':'grave',targets:[]});
     } else if(v.kind==='counter'){
       const card=p.hand.find(c=>c.uid===v.uid)||p.grave.find(c=>c.uid===v.uid);
       if(card)this.launch(pl,{card,zone:v.zone||'hand',targets:[]});
     } else if(v.kind==='spell'){
       const card=p.hand.find(c=>c.uid===v.uid);
       if(card){
         const cd=C[card.id],sp=this.specs(cd);
         if(sp.length){
           const legal=this.legal(pl,cd,0,[]);
           if(legal.length){
             const tChoices=legal.map(tu=>{
               if(typeof tu==='string'&&tu.startsWith('P')){const pi=+tu.slice(1);return {label:this.who(pi)+' ('+this.P(pi).life+' vidas)',value:tu,score:5};}
               const tc=this.find(tu);
               return {label:tc?C[tc.id].name:'Objetivo',id:tc?tc.id:undefined,value:tu,score:10};
             });
             tChoices.push({label:'Cancelar',value:null,score:-1});
             this.ask(pl,cd.name+' · Elegir objetivo','Elige el objetivo de '+cd.name+':',{kind:'col_resp_target',uid:card.uid},tChoices);
             return true;
           }
         }
         this.play(pl,card.uid,[]);
       }
     } else if(v.kind==='ability'){
       const perm=this.find(v.uid);
       const ab=perm&&(this.abilities(perm)||[])[v.k];
       if(perm&&ab){
         const tgs=this.abilityTargets?this.abilityTargets(perm,ab):[];
         if(ab.target&&tgs.length){
           const tChoices=tgs.map(tu=>{
             if(typeof tu==='string'&&tu.startsWith('P')){const pi=+tu.slice(1);return {label:this.who(pi),value:tu,score:5};}
             const tc=this.find(tu);
             return {label:tc?C[tc.id].name:'Objetivo',id:tc?tc.id:undefined,value:tu,score:10};
           });
           tChoices.push({label:'Cancelar',value:null,score:-1});
           this.ask(pl,C[perm.id].name+' · Elegir objetivo','Elige objetivo para '+(ab.label||'habilidad')+':',{kind:'col_resp_ab_target',uid:perm.uid,k:v.k},tChoices);
           return true;
         }
         this.useAbility(pl,perm,v.k);
       }
     }
   }
 }
  else if(a.kind==='col_counter_tax'){
    const stack=this.s.stack||[],index=stack.findIndex(s=>s.card.uid===a.target&&s.pl===pl);
     if(index>=0&&(!v||!this.pay(pl,{g:a.tax,c:[]})))this.counterSpell(stack[index]);
  }
 else if(a.kind==='col_resp_target'){if(v!=null)this.play(pl,a.uid,[v]);}
 else if(a.kind==='col_resp_ab_target'){if(v!=null){const perm=this.find(a.uid);if(perm)this.useAbility(pl,perm,a.k,v);}}
   else if(a.kind==='col_ward'){
     let paid=!!v;if(paid){if(a.ward.life){if(p.life<a.ward.life)paid=false;else this.hit(pl,a.ward.life);}else paid=this.pay(pl,{g:a.ward.mana,c:[],fromHand:false});}
      if(a.after.kind==='stackWard'){if(!paid)this.counterSpell((this.s.stack||[]).find(x=>x.card.uid===a.after.uid));}
     else if(paid&&a.after.kind==='ability')this.abilityEffect(a.after.a,a.after.ctx);
     else if(paid&&a.after.kind==='effect')this.performTarget(a.after.pl,a.after.effect,a.after.uid,a.after.ctx,a.after.data,true);
     else if(a.after.kind==='queuedOps')this.q.unshift(...(paid?a.after.paid:a.after.declined));
   }
   else if(a.kind==='col_ability'&&v!=null)this.useAbility(pl,a.source,v,null);
   else if(a.kind==='col_ability_target')this.useAbility(pl,a.source,a.k,v);
   else if(a.kind==='col_effect_target')this.performTarget(pl,a.effect,v,a.ctx,a.data,false);
   else if(a.kind==='col_discard'){
     if(v!=null){this.discard(pl,v,true);if(a.after.kind==='draw_two')this.draw(pl,2);else if(a.after.kind==='tether_damage')this.pickEffect(pl,'Tether Technician','any','damage',a.after.ctx,{n:2});}
   }
   else if(a.kind==='col_recover'){const k=p.grave.findIndex(c=>c.uid===v);if(k>=0){const card=p.grave.splice(k,1)[0];p.hand.push(card);this.emit({t:'draw',pl,uid:card.uid,id:card.id,from:'grave'});}}
   else if(a.kind==='col_craft'){
     a.chosen.push(v);if(a.chosen.length<2){const remaining=[['damage','Hacer 4 daños a una criatura'],['cadet','Crear Cadete 2/2'],['draw','Robar carta']].filter(x=>!a.chosen.includes(x[0]));this.ask(pl,'Craftwork Crusher · segundo modo','Elige un modo distinto.',a,remaining.map(([value,label])=>({value,label,score:value==='damage'?10:value==='cadet'?8:7,disabled:value==='damage'&&!this.creatures(0).length&&!this.creatures(1).length})));}
     else{const order=['damage','cadet','draw'];a.chosen.sort((a,b)=>order.indexOf(a)-order.indexOf(b));this.q.unshift({pl,src:a.ctx.src,ops:a.chosen.map(mode=>({k:'col',a:'craft_mode',mode})),name:'Craftwork Crusher'});}
   }
   else if(a.kind==='col_cycle_search'){const k=p.lib.findIndex(c=>c.uid===v);if(k>=0){const card=p.lib.splice(k,1)[0];p.hand.push(card);this.emit({t:'reveal',pl,ids:[card.id]});this.emit({t:'draw',pl,uid:card.uid,id:card.id});}this.shuffle(p.lib);}
   this.runStack();if(!inner)this.continueAfterChoice();return true;
 };
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
