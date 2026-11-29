/* C5: decisiones guardables, enfurecer, luchas y contadores saurios. */
(function(MR){'use strict';
const {Duel,CARDS:C,AV_OPS:AV,mech}=MR,P=Duel.prototype,F=d=>MR.fxData(d),copy=x=>JSON.parse(JSON.stringify(x));
const B={};for(const k of ['hurt','enter','die','afterCast','emit','avCombatHit','strike','stats','creatureTypes','filterMatch','canAttack','canBlock','abilities','abilityCost','abilityOK','useAbility','pay','finishStartTurn','chooseExtra','playable','mainPlayable','play','canExternal','castExternal','castGrave','canCastFree','relicMatch','cpCounter'])B[k]=P[k];
const op=(a,o)=>Object.assign({k:'mech',a},o||{}),src=(g,c)=>c.src&&(g.current(c.src)||c.src);
const sources=(g,pl,key)=>g.fxSources(pl).filter(s=>F(s.d)[key]);
const named=(c,k)=>(c.avCounters||{})[k]||0,dino=(g,c)=>g.isCreature(c)&&g.hasType(c,'Dinosaurio');
const none={label:'No hacerlo',value:null,score:0};
const options=(g,cs)=>cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:MR.parseCost(C[c.id].cost).mv+2}));
const ask=(g,pl,title,a,cs)=>cs.length&&g.ask(pl,title,'Elige una opción.',Object.assign({},a,{kind:'c5_'+a.kind}),cs);
const queue=(g,pl,s,ops,it)=>g.q.push({pl,src:s,ops,name:C[s.id].name,it});
const state=(g,c)=>Object.assign(g.b2Ctx(c),{src:c.src?copy(c.src):null,it:c.it?copy(c.it):null});

/* Prevención final, después de duplicadores de daño; no elimina la fuente ni los disparos. */
P.replaceCreatureDamage=function(c,n){return n>1&&dino(this,c)&&sources(this,c.pl,'temple26').some(s=>s.c.uid!==c.uid)?1:n;};
P.hurt=function(c,n,dt,pl,source){const snap=c&&copy(c),repeat=c?1+sources(this,c.pl,'wayta26').length:1,watches=c&&dino(this,c)?sources(this,c.pl,'wrathfulDino26'):[];
 const before=this.q.length,dealt=B.hurt.call(this,c,n,dt,pl,source);if(c&&dealt>0){const legacy=this.q.slice(before).filter(t=>t.pl===c.pl);for(let i=1;i<repeat;i++)for(const t of legacy)this.q.push(copy(t));const own=F(C[c.id]).enrage26||[];for(let i=0;i<repeat;i++){if(own.length)queue(this,c.pl,snap,own);for(const w of watches)queue(this,c.pl,snap,[op('c5Retaliate',{n:dealt,watch:w.c.uid})]);}}return dealt;};
P.stats=function(c){const s=B.stats.call(this,c);if(!c)return s;if(named(c,'saurian')>0){const b=c.cpBaseTurn&&c.cpBaseTurn.turn===this.s.turn?c.cpBaseTurn:c.cpBase24||C[c.id];s.p+=5-(b.p||0);s.t+=5-(b.t||0);}
 if(dino(this,c))for(const x of sources(this,c.pl,'dinoAnthem26'))if(x.c.uid!==c.uid){s.p+=F(x.d).dinoAnthem26.p||0;s.t+=F(x.d).dinoAnthem26.t||0;}return s;};
P.relicMatch=function(f,c){if(c&&named(c,'saurian')>0&&f){if(f.color&&f.color!=='V'||f.colorless)return false;f=Object.assign({},f);delete f.color;delete f.colorless;}return B.relicMatch.call(this,f,c);};
P.creatureTypes=function(c){return named(c,'saurian')>0?['Dinosaurio']:B.creatureTypes.call(this,c);};
P.filterMatch=function(f,d,pl,c){if(c&&named(c,'saurian')>0)d=Object.assign({},d,{el:'V',types:['Dinosaurio'],sub:'Dinosaurio'});return B.filterMatch.call(this,f,d,pl,c);};
P.canAttack=function(c){return !!c&&(!F(C[c.id]).cityCreature26||this.P(c.pl).cityBlessing)&&B.canAttack.call(this,c);};
P.canBlock=function(c,a){return !!c&&(!F(C[c.id]).cityCreature26||this.P(c.pl).cityBlessing)&&B.canBlock.call(this,c,a);};
P.enter=function(pl,card,opt){const hand=!!card.c5FromHand26;delete card.c5FromHand26;const c=B.enter.call(this,pl,card,opt);if(!c)return c;c.c5FromHand26=hand;
 if(F(C[c.id]).sunfrill26)c.c5Imitator26=true;
 if(this.isCreature(c))for(const s of sources(this,pl,'verdant26'))queue(this,pl,s.c,[op('c5GainToughness')],{uid:c.uid,instance:c.instance,id:c.id,t:this.stats(c).t});return c;};
P.die=function(list){const eggs=(list||[]).filter(c=>this.current(c)&&this.hasType(c,'Huevo')).map(c=>({uid:c.uid,pl:c.pl,owner:c.owner==null?c.pl:c.owner,token:c.token})),watch=[0,1].map(pl=>sources(this,pl,'eggHatch26'));const r=B.die.call(this,list);
 for(const e of eggs)if(!this.find(e.uid)&&(e.token||this.P(e.owner).grave.some(c=>c.uid===e.uid)))for(const s of watch[e.pl])queue(this,e.pl,s.c,[op('c5Hatch')]);return r;};
P.afterCast=function(pl,a){a.card.c5FromHand26=a.zone==='hand';B.afterCast.call(this,pl,a);const d=C[a.card.id];if(d.type==='creature')for(const s of sources(this,pl,'bestiary26'))queue(this,pl,s.c,[op('payOptional',{label:"Lifecrafter's Bestiary · robar una carta",cost:'G',then:[{k:'draw',n:1}]})]);
 if(MR.hasCardType(d,'artifact'))for(const s of sources(this,pl,'poetic26'))if(s.c.c5PoeticTurn!==this.s.turn){s.c.c5PoeticTurn=this.s.turn;queue(this,pl,s.c,[op('c5Tokens',{token:'dino31',n:1})]);}};
P.emit=function(e){const r=B.emit.call(this,e);if(e.t==='attack'){const cs=(e.uids||[]).map(u=>this.find(u)).filter(Boolean);for(const pl of [0,1]){const ds=cs.filter(c=>c.pl===pl&&dino(this,c));if(ds.length)for(const s of sources(this,pl,'poetic26'))queue(this,pl,s.c,[op('treasure',{n:ds.length})]);}
 for(const c of cs)if(c.c5Imitator26||F(C[c.id]).sunfrill26)queue(this,c.pl,c,[op('c5Imitate')]);}return r;};
P.strike=function(...args){this.s.c5StrikeN=(this.s.c5StrikeN||0)+1;return B.strike.apply(this,args);};
P.avCombatHit=function(c,def,n){B.avCombatHit.call(this,c,def,n);if(n<=0)return;if(F(C[c.id]).gishath26)queue(this,c.pl,c,[op('c5Gishath',{n})]);
 if(this.kw(c,'trample'))for(const w of sources(this,c.pl,'quartzwood26')){const key=[this.s.turn,this.s.avCombatN||0,this.s.c5StrikeN||0,c.pl,def,w.c.uid].join(':'),groups=this.s.c5Quartz||(this.s.c5Quartz={});if(!groups[key]){groups[key]={n:0};queue(this,c.pl,w.c,[op('c5Quartz',{key})]);}groups[key].n+=n;}};
P.finishStartTurn=function(pl){B.finishStartTurn.call(this,pl);if(this.s.phase==='main1'&&this.s.active===pl){for(const s of sources(this,pl,'firstMainMana26'))if(s.c.c5ManaTurn!==this.s.turn){s.c.c5ManaTurn=this.s.turn;queue(this,pl,s.c,[op('addMana',{colors:F(s.d).firstMainMana26})]);}this.flush();}};

/* Tierra adicional: contador por turno compartido para mano, exilio y cementerio. */
P.c5LandCount=function(pl){const p=this.P(pl);return p.c5LandTurn===this.s.turn?p.c5Lands||0:p.landPlayed?1:0;};
P.c5LandWindow=function(pl,fn,execute){if(this._c5LandWindow)return fn();const p=this.P(pl),count=this.c5LandCount(pl),max=1+sources(this,pl,'extraLand26').length+(p.extraLandTurn===this.s.turn?(p.extraLandBonus||0):0);if(count>=max)return false;const before=p.landPlayed;p.landPlayed=false;this._c5LandWindow=true;let ok;try{ok=fn();}finally{this._c5LandWindow=false;p.landPlayed=before||p.landPlayed;}if(ok&&execute){p.landPlayed=true;p.c5LandTurn=this.s.turn;p.c5Lands=count+1;}return ok;};
for(const k of ['playable','mainPlayable','play'])P[k]=function(pl,uid,...args){const c=this.P(pl).hand.find(c=>c.uid===uid);if(c&&C[c.id].type==='land')return this.c5LandWindow(pl,()=>B[k].call(this,pl,uid,...args),k==='play');return B[k].call(this,pl,uid,...args);};
for(const k of ['canExternal','castExternal','castGrave'])P[k]=function(pl,uid,zone,...args){const p=this.P(pl),list=k==='castGrave'?p.grave:zone==='library'?p.lib:p.exile,c=list.find(c=>c.uid===uid);if(c&&C[c.id].type==='land')return this.c5LandWindow(pl,()=>B[k].call(this,pl,uid,zone,...args),k!=='canExternal');return B[k].call(this,pl,uid,zone,...args);};

/* Coste adicional de Thunderherd: revelar un Dinosaurio o pagar un maná. */
const migrationReveal = (game, pl, self) => game.P(pl).hand.filter(c =>
  c.uid !== self && game.cardHasType(pl, C[c.id], 'Dinosaurio'));
P.canCastFree = function(pl, card) {
  if (F(card).migration26 && !migrationReveal(this, pl).length
      && this.payment(pl, { g: 1, c: [] }) === null) return false;
  return B.canCastFree.call(this, pl, card);
};
mech.define('migration26', {
  order: 44,
  read: d => F(d).migration26,
  extra(pl) {
    const cast = this._mechCast;
    return cast?.c5MigrationPay || !migrationReveal(this, pl, cast?.card?.uid).length ? 1 : 0;
  },
  cost(pl, d, cast, result) {
    if (cast.free && (cast.c5MigrationPay || !migrationReveal(this, pl, cast.card?.uid).length)) result.g++;
  },
  step(pl, cast, mechanics, card) {
    if (!mechanics.migration26 || cast.c5MigrationChosen || cast.zone === 'copy') return;
    const dinos = migrationReveal(this, pl, cast.card.uid);
    if (!dinos.length) {
      cast.c5MigrationChosen = true;
      cast.c5MigrationPay = true;
      return;
    }
    const cost = this.spellCost(pl, card, { ...cast, c5MigrationPay: true });
    const choices = options(this, dinos).map(choice => ({ ...choice, score: 5 }));
    choices.push({ label: 'Pagar un maná adicional', value: null, score: 0, disabled: this.payment(pl, cost) === null });
    this.ask(pl, 'Thunderherd Migration · coste adicional', 'Revela un Dinosaurio o paga un maná más.',
      { kind: 'mech', m: 'migration26', a: cast }, choices);
    return true;
  },
  choose(pl, action, value) {
    const cast = action.a;
    if (!F(C[cast.card.id]).migration26) return;
    cast.c5MigrationChosen = true;
    cast.c5MigrationPay = value == null;
    const revealed = this.P(pl).hand.find(c => c.uid === value);
    if (revealed) this.emit({ t: 'reveal', pl, ids: [revealed.id], reason: 'Thunderherd Migration' });
  }
});
P.abilityCost=function(c,a){const out=B.abilityCost.call(this,c,a);if(dino(this,c))out.dinosaurMana=true;return out;};
P.abilities=function(c){const as=B.abilities.call(this,c);if(this._c5Wayta&&this._c5Wayta.uid===c.uid)return as.map(a=>a.c5Wayta?Object.assign({},a,{cost:{g:this._c5Wayta.own?0:2,c:['V']},ops:[op('c5Fight',{u:this._c5Wayta.u,v:this._c5Wayta.v})]}):a);return as;};
P.c5FightScore=function(a,b){const ap=Math.max(0,this.stats(a).p),bp=Math.max(0,this.stats(b).p),da=this.replaceCreatureDamage(a,bp),db=this.replaceCreatureDamage(b,ap),dead=(x,n)=>!this.kw(x,'indestructible')&&(this.stats(x).t-x.damage<=n),val=x=>MR.parseCost(C[x.id].cost).mv+3;let score=0;for(const [x,n]of [[a,da],[b,db]]){if(x.pl===a.pl){if(n>0&&(F(C[x.id]).enrage26||[]).length)score+=6;if(n>0&&dino(this,x)&&sources(this,x.pl,'wrathfulDino26').length)score+=6;if(dead(x,n)){score-=val(x);if(this.hasType(x,'Huevo')&&sources(this,x.pl,'eggHatch26').length)score+=15;}}else if(dead(x,n))score+=val(x)+3;}return score;};
P.c5WaytaChoices=function(c,first){const pl=c.pl,legal=this.legal(pl,{tg:'c'},0,[]),own=legal.map(u=>this.find(u)).filter(x=>x.pl===pl),good=(a,b)=>a.uid!==b.uid&&this.payment(pl,{g:b.pl===pl?0:2,c:['V']})!==null&&(!this.P(pl).ai||this.c5FightScore(a,b)>0);if(first==null)return own.filter(a=>legal.some(u=>good(a,this.find(u))));const a=this.find(first);return a?legal.map(u=>this.find(u)).filter(b=>good(a,b)):[];};
P.abilityOK=function(c,a,k){if(a.c5Wayta&&!this.c5WaytaChoices(c,null).length)return false;if(a.c5NeedGrave&&!this.P(c.pl).grave.some(x=>C[x.id].type==='creature'&&this.cardHasType(c.pl,C[x.id],'Dinosaurio')))return false;return B.abilityOK.call(this,c,a,k);};
P.pay=function(pl,cost){const ok=B.pay.call(this,pl,cost);if(ok&&this._c5Activation)this._c5Activation.paid=true;return ok;};
P.useAbility=function(pl,ref,k,...args){const c=this.current(ref),a=c&&this.abilities(c)[k];if(a&&a.c5Wayta&&!this._c5Wayta){if(!this.abilityOK(c,a,k))return false;ask(this,pl,'Wayta · primera criatura propia',{kind:'wayta1',ref:{uid:c.uid,instance:c.instance},k},options(this,this.c5WaytaChoices(c,null)));return true;}
 const before=this._c5Activation,record=c&&{c:copy(c),paid:false,mana:a&&(a.kind==='mana'||(a.ops||[]).length&&(a.ops||[]).every(o=>['addMana','mana','pool'].includes(o.a)))};this._c5Activation=record;let ok;try{ok=B.useAbility.call(this,pl,ref,k,...args);}finally{this._c5Activation=before;}
 if(ok&&record&&record.paid&&!record.mana&&(this.isCreature(record.c)||C[record.c.id].type==='land')){for(const s of sources(this,1-pl,'runic26'))queue(this,1-pl,s.c,[op('c5MayDraw')]);this.flush();}return ok;};

/* Operaciones: los selectores guardan cartas, referencias y continuaciones en s.pending. */
AV.c5Target=function(o,c,pl,s){let list=this.legal(pl,{tg:o.tg},0,[]);if(o.f)list=list.filter(u=>{const x=this.find(u);return x&&this.filterMatch(o.f,C[x.id],pl,x);});if(o.notSelf&&s)list=list.filter(u=>u!==s.uid);if(list.length)ask(this,pl,'Elegir objetivo',{kind:'target',c:state(this,c),then:o.then||[]},this.targetChoices(pl,list,!!o.beneficial).concat(o.optional?[none]:[]));};
P.c5Fight=function(a,b){if(!a||!b||a.uid===b.uid||!this.current(a)||!this.current(b))return;const pa=Math.max(0,this.stats(a).p),pb=Math.max(0,this.stats(b).p);this.emit({t:'strikes',hits:[{from:a.uid,to:b.uid,n:pa},{from:b.uid,to:a.uid,n:pb}]});const x=this.hurt(b,pa,this.kw(a,'deathtouch'),a.pl,a)||0,y=this.hurt(a,pb,this.kw(b,'deathtouch'),b.pl,b)||0;if(this.kw(a,'lifelink'))this.gain(a.pl,x);if(this.kw(b,'lifelink'))this.gain(b.pl,y);};
AV.c5Fight=function(o,c){this.c5Fight(this.find(o.u),this.find(o.v));};
AV.c5FightSelf=function(o,c,pl,s){if(!s||!this.current(s))return;const list=this.legal(pl,{tg:'opp'},0,[]);if(list.length)ask(this,pl,'Apex Altisaur · luchar opcionalmente',{kind:'apex',ref:{uid:s.uid,instance:s.instance}},this.targetChoices(pl,list,false).concat([none]));};
AV.c5OtherCounters=function(o,c,pl,s){for(const x of this.creatures(pl))if(!s||x.uid!==s.uid)this.addCounters(x,1);};
AV.c5Damage=function(o,c,pl,s,t){const n=o.n||0,u=(c.targets||[])[0];if(t){const dealt=this.hurt(t,n,s&&this.kw(s,'deathtouch'),pl,s)||0;if(s&&this.kw(s,'lifelink'))this.gain(pl,dealt);}else if(typeof u==='string'&&/^P[01]$/.test(u)){const dealt=this.damageToPlayer(+u.slice(1),n,pl,s)||0;if(s&&this.kw(s,'lifelink'))this.gain(pl,dealt);}};
AV.c5DamageOthers=function(o,c,pl,s){for(const x of this.s.players.flatMap(p=>p.field).filter(x=>this.isCreature(x)&&(!s||x.uid!==s.uid)))this.hurt(x,o.n,false,pl,s);};
AV.c5Destroy=function(o,c,pl,s,t){if(t&&!this.kw(t,'indestructible'))this.die([t]);};
AV.c5ExileLinked=function(o,c,pl,s,t){if(s&&this.current(s)&&t)this.exilePermanent(t,s);};
AV.c5Retaliate=function(o,c,pl){const list=this.legal(pl,{tg:'any'},0,[]).filter(u=>typeof u==='string'||!dino(this,this.find(u)));if(list.length)ask(this,pl,'Represalia de Dinosaurio · '+o.n+' de daño',{kind:'target',c:state(this,c),then:[op('c5Damage',{n:o.n})]},this.targetChoices(pl,list,false));};
AV.c5ReturnDino=function(o,c,pl){const list=this.P(pl).grave.filter(x=>C[x.id].type==='creature'&&this.cardHasType(pl,C[x.id],'Dinosaurio'));if(list.length)ask(this,pl,'Recuperar Dinosaurio',{kind:'return'},options(this,list));};
AV.c5Haste=function(o,c,pl,s,t){if(t)t.tkw=[...new Set((t.tkw||[]).concat('haste'))];};
AV.c5MayDraw=function(o,c,pl){ask(this,pl,'Runic Armasaur · robar una carta',{kind:'draw'},[{label:'Robar una carta',value:true,score:this.P(pl).lib.length>2?5:-1},{label:'No robar',value:false,score:0}]);};
AV.c5Basic=function(o,c,pl){this.c5BasicAsk(pl,{n:o.n||1,to:o.to||'field'});};
P.c5BasicAsk=function(pl,a){const zone=this.basicSearchZone?this.basicSearchZone(pl):this.P(pl).lib;const basics=zone.filter(c=>C[c.id].basic);if(a.n<=0||!basics.length){this.shuffle(zone);return;}const need=this.colorNeeds(pl);ask(this,pl,'Buscar tierra básica',{kind:'basic',a},options(this,basics).map(x=>Object.assign(x,{score:5+(need[C[x.id].el]||0)})).concat([none]));};
AV.c5Commune=function(o,c,pl){const cards=this.P(pl).lib.splice(0,5),good=cards.filter(x=>C[x.id].type==='land'||this.cardHasType(pl,C[x.id],'Dinosaurio'));if(!good.length){this.P(pl).lib.push(...cards);return;}ask(this,pl,'Commune with Dinosaurs · una carta a la mano',{kind:'commune',cards},options(this,good).concat([none]));};
AV.c5Hatch=function(o,c,pl){const p=this.P(pl),rest=[];let found;while(p.lib.length){const x=p.lib.shift();if(C[x.id].type==='creature'){found=x;break;}rest.push(x);}this.emit({t:'reveal',pl,ids:rest.concat(found?[found]:[]).map(c=>c.id)});this.shuffle(rest);p.lib.push(...rest);if(found)this.enter(pl,found,{});};
AV.c5Scavenge=function(o,c,pl){const cs=this.s.players.flatMap((p,owner)=>p.grave.map(x=>({x,owner})));if(cs.length)ask(this,pl,'Deathgorge Scavenger · exiliar del cementerio',{kind:'scavenge',ref:c.src&&{uid:c.src.uid,instance:c.src.instance}},cs.map(({x,owner})=>({label:C[x.id].name+(owner===pl?' (tuyo)':' (rival)'),id:x.id,value:{uid:x.uid,owner},score:C[x.id].type==='creature'?5:3})).concat([none]));};
AV.c5Etali=function(o,c,pl){const cards=[];for(let owner=0;owner<2;owner++){const x=this.P(owner).lib.shift();if(x){x.owner=x.owner==null?owner:x.owner;this.P(pl).exile.push(x);cards.push(x);this.emit({t:'exile',pl,uid:x.uid,id:x.id});}}this.cpFreePick(pl,{uids:cards.map(x=>x.uid),left:cards.length,zone:'exile'});};
AV.c5Tokens=function(o,c,pl){this.createTokens(pl,MR.C5.tokens[o.token],o.n||1);};
AV.c5GainToughness=function(o,c,pl){const x=c.it&&this.current(c.it);this.gain(pl,Math.max(0,x?this.stats(x).t:c.it&&c.it.t||0));};
AV.c5Wakening=function(o,c,pl,s){if(s&&s.cpWasCast24&&s.c5FromHand26)this.die(this.s.players.flatMap(p=>p.field).filter(x=>this.isCreature(x)&&!dino(this,x)&&!this.kw(x,'indestructible')));};
AV.c5Zacama=function(o,c,pl,s){if(s&&s.cpWasCast24)for(const x of this.lands(pl)){x.tapped=false;this.emit({t:'untap',uid:x.uid});}};
AV.c5DeathDamage=function(o,c,pl,s){const n=c.it&&c.it.p||s&&this.current(s)&&this.stats(s).p||0;if(n>0)this.damageToPlayer(1-pl,n,pl,s);};
AV.c5Gishath=function(o,c,pl){const cards=this.P(pl).lib.splice(0,o.n);if(cards.length)this.emit({t:'reveal',pl,ids:cards.map(c=>c.id)});this.c5GishathAsk(pl,{cards});};
P.c5GishathAsk=function(pl,a){const ds=a.cards.filter(c=>C[c.id].type==='creature'&&this.cardHasType(pl,C[c.id],'Dinosaurio'));if(!ds.length){this.shuffle(a.cards);this.P(pl).lib.push(...a.cards);return;}ask(this,pl,'Gishath · poner Dinosaurios en el campo',{kind:'gishath',a},options(this,ds).concat([none]));};
AV.c5Quartz=function(o,c,pl){const n=(this.s.c5Quartz||{})[o.key]?.n||0;if(!n)return;delete this.s.c5Quartz[o.key];const id=MR.C5.tokens.dinobeast;if(this.fxSources(pl).some(s=>(F(s.d).static||{}).angelTokens))this.createTokens(pl,id,1);else this.cpMake(pl,id,1,{base:{p:n,t:n},copiable:true},true);};
AV.c5Imitate=function(o,c,pl,s){if(!s||!this.current(s))return;const ds=this.creatures(pl).filter(x=>x.uid!==s.uid&&dino(this,x)&&!this.kw(x,'shroud'));if(ds.length)ask(this,pl,'Sunfrill Imitator · copiar Dinosaurio',{kind:'imitate',ref:{uid:s.uid,instance:s.instance}},options(this,ds).concat([none]));};
AV.c5Sauron=function(o,c,pl,s){const ds=this.legal(pl,{tg:'c'},0,[]).map(u=>this.find(u)).filter(x=>!s||x.uid!==s.uid),score=x=>{const t=this.stats(x);return x.pl===pl?10-t.p-t.t:t.p+t.t-10;},best=ds.length?Math.max(...ds.map(score)):0;ask(this,pl,'Sauron · elegir un modo',{kind:'sauron',c:state(this,c)},[{label:'Ganar 3 vidas',value:'life',score:4},{label:'Transformar otra criatura en Dinosaurio verde 5/5',value:'dino',score:best>3?7:0,disabled:!ds.length}]);};

P.chooseExtra=function(index,inner){const q=this.s.pending;if(!q||q.type!=='choice'||!String(q.action.kind).startsWith('c5_'))return B.chooseExtra.call(this,index,inner);const ch=q.choices[index];if(!ch||ch.disabled)return false;const a=q.action,v=ch.value,pl=q.pl,p=this.P(pl);this.s.pending=null;
 switch(a.kind.slice(3)){
 case 'target':if(v!=null)this.b2Continue(a.c,a.then,[v]);break;
 case 'apex':if(v!=null)this.c5Fight(this.current(a.ref),this.find(v));break;
 case 'return':{const k=p.grave.findIndex(c=>c.uid===v);if(k>=0)p.hand.push(p.grave.splice(k,1)[0]);break;}
 case 'draw':if(v)this.draw(pl,1);break;
 case 'basic':{const zone=this.basicSearchZone?this.basicSearchZone(pl):p.lib;if(v==null){this.shuffle(zone);break;}const k=zone.findIndex(c=>c.uid===v&&C[c.id].basic);if(k>=0){const card=zone.splice(k,1)[0];if(a.a.to==='hand')p.hand.push(card);else this.enter(pl,card,{tapped:true});}a.a.n--;this.c5BasicAsk(pl,a.a);break;}
 case 'commune':{const k=a.cards.findIndex(c=>c.uid===v);if(k>=0)p.hand.push(a.cards.splice(k,1)[0]);p.lib.push(...a.cards);break;}
 case 'scavenge':{if(v==null)break;const g=this.P(v.owner),k=g.grave.findIndex(c=>c.uid===v.uid);if(k<0)break;const x=g.grave.splice(k,1)[0];g.exile.push(x);this.emit({t:'exile',pl:v.owner,uid:x.uid,id:x.id});if(C[x.id].type==='creature')this.gain(pl,2);else{const s=this.current(a.ref);if(s){s.tp++;s.tt++;}}break;}
 case 'gishath':{if(v==null){this.shuffle(a.a.cards);p.lib.push(...a.a.cards);break;}const k=a.a.cards.findIndex(c=>c.uid===v);if(k>=0)this.enter(pl,a.a.cards.splice(k,1)[0],{});this.c5GishathAsk(pl,a.a);break;}
 case 'imitate':{const s=this.current(a.ref),t=this.find(v);if(s&&t&&t.pl===pl&&dino(this,t)){this.cpBecome(s,t,false,true,false);s.c5Imitator26=true;s.cpName24='Sunfrill Imitator';}break;}
 case 'sauron':if(v==='life')this.gain(pl,3);else{const s=a.c.src,cs=this.legal(pl,{tg:'c'},0,[]).map(u=>this.find(u)).filter(x=>!s||x.uid!==s.uid);ask(this,pl,'Contador saurio · otra criatura',{kind:'saurian'},options(this,cs).map(x=>{const c=this.find(x.value),t=this.stats(c);return Object.assign(x,{score:c.pl===pl?10-t.p-t.t:t.p+t.t-10});}));}break;
 case 'saurian':{const t=this.find(v);if(t)this.cpCounter(t,'saurian',1);break;}
 case 'wayta1':{const s=this.current(a.ref);if(s)ask(this,pl,'Wayta · segunda criatura',{kind:'wayta2',ref:a.ref,k:a.k,u:v},options(this,this.c5WaytaChoices(s,v)));break;}
 case 'wayta2':{const s=this.current(a.ref),first=this.find(a.u),second=this.find(v);if(s&&first&&second&&first.uid!==second.uid&&first.pl===pl){this._c5Wayta={uid:s.uid,u:first.uid,v:second.uid,own:second.pl===pl};try{this.useAbility(pl,a.ref,a.k);}finally{delete this._c5Wayta;}}break;}
 }
 this.flush();return true;};
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
