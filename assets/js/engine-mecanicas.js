/* ═══ Intérprete genérico de mecánicas recurrentes ═══
 *
 * Las mecánicas que se repiten entre sobres se definen UNA sola vez aquí, con MR.mech.define(nombre, spec), y
 * todas las capas (colección, B1, B2 y los sobres futuros) pasan por ellas. Así dos mecánicas de sobres distintos
 * interactúan bien: un descuento B1 se suma al de una fuente B2, un contador de arrollar B1 es el mismo que el B2,
 * un equipo de la colección y uno de B2 se anexan, mueven y caen por la misma regla, etc.
 *
 * Las cartas declaran sus mecánicas por datos. El formato recomendado para cartas nuevas es d.mech:
 *   x          true | {counters:true}        coste X; con counters la criatura entra con X contadores +1/+1
 *   kicker     {cost:'1U', label, text}      estímulo opcional → a.kicked, permanente.kicked, ctx.kicked
 *   discount   [{per, if, n}]                reducción propia: per = filtro | 'artifacts' | 'attackers' | 'noncombat'
 *                                            (afinidad = {per:'artifacts'} o {per:{sub:'Elfo'}}); if = filtro
 *   reduce     [{f, n, chosenType}]          estando en el campo, reduce los hechizos propios que cumplan f
 *   surcharge  {sub, n}                      paga n más salvo que controles o reveles ese tipo
 *   add        [{sac, orMana} | {discard:1} | {exileLinked:filtro}]   costes adicionales obligatorios
 *   adventure  {cost, label, tg, ops, counter, maxMv}   cara de aventura (misma carta física)
 *   bestow     {cost, label, kw, p, t}       otorgar: Aura sobre criatura propia; da +1/+1 por contador y sus kw
 *   alt        {cost, label, exileGraveCreature}         coste alternativo
 *   evoke      {cost}                        evocar: se sacrifica al entrar
 *   grantEvoke {f, cost}                     las cartas propias que cumplan f pueden evocarse
 *   hand       {cost, label, tg, ops, x}     habilidad desde la mano (descartarla es el coste)
 *   flashIf    filtro                        se puede lanzar como instantáneo si controlas una criatura así
 *   equip      {cost, p, t, kw, loseFlying, dynamic, flash}   equipo · equipReduction: n (en la criatura)
 *   aura       {p, t, kw, base:{p,t}, blank, ownArtifactOnly}  aura anexada al objetivo del hechizo
 * Los campos heredados (d.col, d.b1, d.b2: x, kicker, affinity, extraSac, equip, aura, auraStats, adventure…) se
 * normalizan a este mismo formato con MR.mech.of(d); no hace falta reescribir las cartas antiguas.
 *
 * Contadores: c.counters es con signo (+1/+1 positivos, -1/-1 negativos: se anulan entre sí). Los contadores con
 * palabra clave (arrollar, vuelo…) viven en c.counterKw y se añaden con this.addKwCounter(c, kw).
 * Fichas útiles: MR.mech.tokens {treasure, food}; this.isTreasure(c), this.isFood(c), this.makeTokens(pl, 'treasure', n).
 * Filtros (filterMatch): type, sub, legendary, color, token, nontoken, kw, minPower, maxToughness, maxMv, counters,
 * notSub, noAbilities, or.
 *
 * Una spec puede aportar: read(d) normalizador · order · step(pl,a,m,d) paso de lanzamiento (true = preguntó,
 * false = no se puede) · choose(pl,action,v) respuesta a su pregunta · face {label, available, ok, cost, force}
 * · cost(pl,d,a,out,m) · discount(pl,d,m) · reduce(pl,d,m,src) · extra(pl,d,m) · blocked(pl,d,c,m) · preEnter
 * · enter · hostStats(host,att,s,m) · hostKw(host,att,k,m) (true concede, false niega) · abilities(c,list,m) · sba(c,m).
 * Las preguntas usan action {kind:'mech', m:nombre, …}: son JSON y sobreviven a guardar/cargar.
 */
(function(MR){'use strict';
const {Duel,CARDS:C,parseCost}=MR,P=Duel.prototype;
const B={};for(const k of ['launch','playable','spellCost','costOf','enter','stats','kw','abilities','abilityCost','abilityOK','abilityTargets','useAbility','sba','chooseExtra','blanked','isCreature','counterOptions','sendSpellAway','op'])B[k]=P[k];
const COLOR={W:'S',U:'M',B:'N',R:'F',G:'V'};
const toCost=s=>{if(s==null||s==='')return {g:0,c:[]};if(typeof s==='number')return {g:s,c:[]};if(typeof s==='object')return {g:s.g||0,c:(s.c||[]).slice()};const pc=parseCost(String(s).replace(/[WUBRG]/g,m=>COLOR[m]));return {g:pc.g,c:pc.c};};
const costText=c=>'{'+((c.g||!c.c.length)?c.g:'')+c.c.join('')+'}';
const mv=MR.mv;
const REG=[],BY={},cache=new Map();
const mech=MR.mech={list:REG,
  define(name,spec){spec.name=name;if(spec.order==null)spec.order=50;const old=REG.findIndex(s=>s.name===name);if(old>=0)REG.splice(old,1);REG.push(spec);REG.sort((a,b)=>a.order-b.order);BY[name]=spec;cache.clear();return spec;},
  get:name=>BY[name],
  of(d){if(!d)return {};const hit=cache.get(d.id);if(hit&&hit.d===d)return hit.m;const m={};for(const s of REG){if(!s.read)continue;const v=s.read(d);if(v!=null&&v!==false)m[s.name]=v;}cache.set(d.id,{d,m});return m;},
  reset(){cache.clear();},
  cost:toCost,costText,
  tokens:{treasure:'ct_treasure',food:'bt_food'}};
/* lee el campo canónico d.mech[k] o, si no está, el primero de los espacios heredados que lo tenga */
const field=(d,k,...spaces)=>{if(d.mech&&d.mech[k]!=null)return d.mech[k];for(const s of spaces){const o=d[s];if(o&&o[k]!=null)return o[k];}return null;};
const st=d=>(d.b2&&d.b2.static)||{};

/* ── filtros genéricos sobre definiciones o permanentes ── */
P.cardTypesOf=function(d,perm){return perm?this.creatureTypes(perm).concat(C[perm.id].types||[]):(d.types||[d.sub]).filter(Boolean);};
P.filterMatch=function(f,d,pl,perm){if(!f)return true;const types=this.cardTypesOf(d,perm),has=t=>types.includes(t)||(this.cardHasType&&this.cardHasType(pl,d,t));
  const hasType=t=>perm?this.permanentType(perm,t):MR.hasCardType(d,t);
  if(f.type&&![].concat(f.type).some(hasType))return false;
  if(f.creature&&perm&&!this.isCreature(perm))return false;
  if(f.notColor&&(d.el||'').includes(f.notColor))return false;
  if(f.basic&&!d.basic)return false;
  if(f.notType&&[].concat(f.notType).some(hasType))return false;
  if(f.sub&&![].concat(f.sub).some(has))return false;
  if(f.legendary&&!d.legendary)return false;
  if(f.color&&!(d.el||'').includes(f.color))return false;
  if(f.nontoken&&perm&&perm.token)return false;
  if(f.token&&!(perm&&perm.token))return false;
  if(f.noAbilities&&(d.tx||d.oracle||'').replace(/^Sin habilidades\.?$/,'').trim())return false;
  if(f.kw&&!(perm?this.kw(perm,f.kw):(d.kw||[]).includes(f.kw)))return false;
  if(f.maxPower!=null&&(perm?this.stats(perm).p:(d.p||0))>f.maxPower)return false;
  if(f.minPower!=null&&(perm?this.stats(perm).p:(d.p||0))<f.minPower)return false;
  if(f.maxToughness!=null&&(perm?this.stats(perm).t:(d.t||0))>f.maxToughness)return false;
  if(f.maxMv!=null&&mv(d.id)>f.maxMv)return false;
  if(f.counters&&!(perm&&perm.counters>0))return false;
  if(f.notSub&&[].concat(f.notSub).some(has))return false;
  if(f.or)return f.or.some(g=>this.filterMatch(g,d,pl,perm));
  return true;};
/* cuenta las criaturas propias (o permanentes, si el filtro pide type) que cumplen el filtro */
P.countMatching=function(pl,f){return this.P(pl).field.filter(c=>(f.type?true:this.isCreature(c))&&this.filterMatch(f,C[c.id],pl,c)).length;};
P.sacOK=function(f,x,pl){if(f==='artifact')return this.permanentType(x,'artifact');if(f==='permanent')return true;if(f==='food')return this.isFood(x);if(f==='treasure')return this.isTreasure(x);if(f==='creature')return this.isCreature(x);if(f==='artifact_creature')return this.isCreature(x)||this.permanentType(x,'artifact');return this.isCreature(x)&&this.filterMatch(f,C[x.id],pl,x);};
P.sacrifice=function(list){const prev=this._sacrificing;this._sacrificing=true;try{this.die(list);}finally{this._sacrificing=prev;}};
P.attachedTo=function(c){if(!c)return [];return this.s.players.flatMap(p=>p.field).filter(a=>a.attached&&a.attached.uid===c.uid&&(!a.attached.instance||a.attached.instance===c.instance)&&!this.blanked(a));};

/* ── fichas útiles: Tesoro y Comida ── */
P.isTreasure=function(c){const d=c&&C[c.id];return !!d&&(d.id===mech.tokens.treasure||!!(d.col||{}).treasure||(d.types||[]).includes('Treasure'));};
P.isFood=function(c){const d=c&&C[c.id];return !!d&&(d.id===mech.tokens.food||(d.types||[]).includes('Comida'));};
P.makeTokens=function(pl,what,n,o){const id=mech.tokens[what]||what,made=this.createTokens(pl,id,n==null?1:n)||[];if(o&&o.tapped)for(const t of made)t.tapped=true;return made;};
/* ── contadores con palabra clave (arrollar, vuelo…): permanentes y compartidos por todos los sobres ── */
P.addKwCounter=function(c,k){if(!c)return;c.counterKw=[...new Set((c.counterKw||[]).concat(k))];this.emit({t:'ctr',uid:c.uid,n:0,kw:k});};
P.op=function(o,ctx){if(!o||o.k!=='mech')return B.op.call(this,o,ctx);const pl=ctx.pl,src=ctx.src&&(this.find(ctx.src.uid)||null),t=this.find((ctx.targets||[])[0]);
  switch(o.a){
  case 'treasure':case 'food':this.makeTokens(pl,o.a,typeof o.n==='number'?o.n:1,o);break;
  case 'kwCounter':{const who=o.w==='self'?src:t;if(who)this.addKwCounter(who,o.kw);break;}
  case 'evokeSac':{const c=this.current(ctx.src);if(c?.pl===pl)this.sacrifice([c]);break;}case 'offspringTok': {
    const card = C[o.cardId]; if (!card) break;
    if (card.offspringTokenId) this.createTokens(pl, card.offspringTokenId, 1);
    else {
      const tok = this.enter(pl, this.mk(o.cardId), { token: true, summon: true });
      tok.c35BasePT = { p: 1, t: 1 }; tok.offspringToken = true;
    }
    this.log(card.name + ' (Descendencia) crea una copia ficha 1/1.');
    break;
  }}};

/* ═══ Registro de mecánicas ═══ */

/* X: elige X al lanzar; suma X al coste genérico; con counters la criatura entra con X contadores. */
mech.define('x',{order:20,
  read:d=>{if(d.mech&&d.mech.x)return d.mech.x===true?{counters:d.type==='creature'}:d.mech.x;if(d.b2&&d.b2.x)return {counters:!d.b2.noXCounters};if((d.col||{}).x)return {counters:false};return null;},
  step(pl,a,m,d){if(!m.x||a.x!=null||a.free||a.zone==='copy')return;const choices=[];for(let x=0;x<=Math.floor(this.manaSources(pl,{g:0,c:[]}).length/(m.x.times||1));x++)if(this.payment(pl,this.spellCost(pl,d,Object.assign({},a,{x})))!==null)choices.push({label:'X = '+x,value:x,score:x});if(!choices.length)return false;this.ask(pl,d.name+' · elige X','X determina el efecto y el coste genérico.',{kind:'mech',m:'x',a},choices);return true;},
  choose(pl,act,v){act.a.x=v;},
  cost(pl,d,a,out,m){if(a.x&&!a.free)out.g+=a.x*(m.times||1);},
  preEnter(pl,card,opt,m,d){if(card.xPaid!=null&&m.counters&&d.type==='creature')opt.counters=(opt.counters||0)+card.xPaid;},
  enter(pl,c,card){if(card.xPaid!=null){const v=card.xPaid;delete card.xPaid;c.xPaid=v;}}});

/* Estímulo (kicker): coste adicional opcional. */
mech.define('kicker',{order:30,
  read:d=>{const k=field(d,'kicker','b2');if(k&&typeof k==='object')return {cost:toCost(k.cost),label:k.label||'Estímulo '+k.cost,text:k.text||'Coste adicional opcional.'};if((d.col||{}).kicker)return {cost:{g:5,c:[]},label:'estímulo {5}',text:'Puedes pagar cinco manás adicionales para crear cinco copias.'};return null;},
  step(pl,a,m,d){if(!m.kicker||a.kicked!=null||a.zone==='copy')return;const k=m.kicker,can=this.payment(pl,this.spellCost(pl,d,Object.assign({},a,{kicked:true,x:a.x||0})))!==null;this.ask(pl,d.name+' · '+k.label,k.text,{kind:'mech',m:'kicker',a},[{label:'Pagar '+k.label,value:true,disabled:!can,score:can?10:-1},{label:'No pagarlo',value:false,score:0}]);return true;},
  choose(pl,act,v){act.a.kicked=!!v;},
  cost(pl,d,a,out,m){if(a.kicked){out.g+=m.cost.g;out.c=out.c.concat(m.cost.c);}},
  enter(pl,c,card){if(card.kicked){delete card.kicked;c.kicked=true;}}});

/* Descendencia (offspring): coste adicional opcional; si no alcanza el maná, se omite automáticamente y se juega normal. */
mech.define('offspring',{order:31,
  read:d=>{const o=field(d,'offspring');if(!o)return null;const raw=typeof o==='object'?(o.cost!=null?o.cost:2):o===true?2:o;const c=toCost(raw);return {cost:c,label:(typeof o==='object'&&o.label)||('Descendencia '+costText(c)),text:(typeof o==='object'&&o.text)||'Si pagas el coste adicional, al entrar crea una copia ficha 1/1.'};},
  step(pl,a,m,d){if(!m.offspring||a.offspring!=null||a.zone==='copy')return;const o=m.offspring,can=this.payment(pl,this.spellCost(pl,d,Object.assign({},a,{offspring:true,x:a.x||0})))!==null;if(!can){a.offspring=false;return;}this.ask(pl,d.name+' · '+o.label,o.text,{kind:'mech',m:'offspring',a},[{label:'Pagar '+o.label+' (crear ficha 1/1)',value:true,score:12},{label:'Jugar normal',value:false,score:0}]);return true;},
  choose(pl,act,v){act.a.offspring=!!v;},
  cost(pl,d,a,out,m){if(a.offspring){out.g+=m.cost.g;out.c=out.c.concat(m.cost.c);}},
  enter(pl,c,card){if(card.offspringPaid){delete card.offspringPaid;c.offspringPaid=true;if(!c.token){this.q.push({pl,src:c,ops:[{k:'mech',a:'offspringTok',cardId:c.id}],name:C[c.id].name+' · Descendencia'});}}}});

/* Descuentos propios: afinidad, por atacantes, por tipo controlado, por daño no de combate. */
mech.define('discount',{
  read:d=>{const out=[];const b1=d.b1||{};
    for(const r of (d.mech&&d.mech.discount)||[])out.push(r);
    if(b1.affinity)out.push({per:b1.affinity==='artifact'?'artifacts':{sub:b1.affinity},n:1});
    if(b1.attackerDiscount)out.push({per:'attackers',n:1});
    for(const r of (d.b2&&d.b2.discount)||[]){if(r.self===false)continue;if(r.ifControl)out.push({if:{sub:r.ifControl},n:r.n});if(r.perControl)out.push({per:r.perControl,n:r.n||1});if(r.perNoncombat)out.push({per:'noncombat',n:r.n||1});}
    return out.length?out:null;},
  discount(pl,d,list){let off=0;for(const r of list){if(r.if&&!this.countMatching(pl,r.if))continue;const n=r.n==null?1:r.n;
      if(r.per==null){off+=n;continue;}
      const k=r.per==='deathsTurn'?((this.s.avDeaths||{})[this.s.turn]||0):r.per==='artifacts'?this.P(pl).field.filter(c=>this.permanentType(c,'artifact')).length:r.per==='attackers'?(this.s.attackers||[]).length:r.per==='noncombat'?(((this.s.b2Noncombat||{})[1-pl]||{})[this.s.turn]||0):this.countMatching(pl,r.per);
      off+=k*(r.per==='noncombat'?1:n);}return off;}});

/* Reducciones desde el campo: «los hechizos de Trasgo que lanzas cuestan 1 menos», etc. */
mech.define('reduce',{
  read:d=>{const out=((d.mech&&d.mech.reduce)||[]).slice(),b1=d.b1||{};
    for(const r of (d.b2&&d.b2.discount)||[])if(r.self===false&&r.f)out.push({f:r.f,n:r.n});
    if(b1.goblinDiscount)out.push({f:{sub:'Trasgo'},n:1});
    if(b1.auraEquipmentDiscount)out.push({f:{sub:['Aura','Equipment']},n:1});
    if(b1.chooseType==='incubator')out.push({chosenType:true,f:{type:'creature'},n:2});
    return out.length?out:null;},
  reduce(pl,d,list,src){let off=0;for(const r of list){if(r.chosenType){if(!(src.c&&src.c.chosenType&&this.filterMatch(r.f,d,pl)&&this.cardHasType(pl,d,src.c.chosenType)))continue;}else if(!r.f||!this.filterMatch(r.f,d,pl))continue;off+=r.n;}return off;}});

/* Recargo: paga más salvo que controles o reveles un tipo. */
mech.define('surcharge',{
  read:d=>field(d,'surcharge')||(d.b2&&d.b2.extraUnless)||null,
  extra(pl,d,r){const a=this._mechCast,self=a&&a.card?a.card.uid:this._castingUid;if(this.creatures(pl).some(c=>this.hasType(c,r.sub))||this.P(pl).hand.some(c=>c.uid!==self&&MR.hasSubtype(C[c.id],r.sub)))return 0;return r.n;}});

/* Lanzar como instantáneo si controlas cierta criatura. */
mech.define('flashIf',{read:d=>field(d,'flashIf')||(st(d).flashIfFaerie?{sub:'Hada'}:null)});

/* ── caras alternativas: el jugador elige cómo lanzar la carta ── */
mech.define('faces',{order:10,
  step(pl,a,m,d){if(a.free||a.zone==='copy'||a.face!=null)return;if(a.zone!=='hand'&&a.zone!=='exile'){a.face='main';return;}
    for(const s of REG)if(s.face&&s.face.force&&m[s.name]&&s.face.force.call(this,pl,a,m[s.name],d)){a.face=s.name;return;}
    const faces=this.castFaces(pl,a.card,a.zone);if(faces.length<2){a.face='main';return;}
    const choices=faces.map(f=>({label:f.label,value:f.face,disabled:f.face==='main'?!(a.zone==='hand'?this.mainPlayable(pl,a.card.uid):true):!this.faceOK(pl,a.card,f.face,a.zone),score:f.face==='main'?10:f.face==='adventure'?8:5}));
    const open=choices.filter(c=>!c.disabled);if(!open.length)return false;if(open.length===1){a.face=open[0].value;return;}
    this.ask(pl,d.name+' · cómo lanzarla','Elige la forma de lanzar esta carta.',{kind:'mech',m:'faces',a},choices);return true;},
  choose(pl,act,v){act.a.face=v;}});
P.castFaces=function(pl,c,zone){const d=C[c.id],m=mech.of(d),out=[{face:'main',label:'Lanzar '+d.name+(zone==='exile'&&c.onAdventure?' (criatura)':'')}];if(zone==='exile'&&c.onAdventure)return out;
  for(const s of REG){if(!s.face)continue;const ok=s.face.available?s.face.available.call(this,pl,c,m[s.name],zone,d):(!!m[s.name]&&zone==='hand');if(ok)out.push({face:s.name,label:s.face.label.call(this,m[s.name],d,pl)});}return out;};
P.faceOK=function(pl,c,f,zone){const s=BY[f];if(!s||!s.face)return false;return !!s.face.ok.call(this,pl,c,mech.of(C[c.id])[f],zone,C[c.id]);};
P.mainPlayable=function(i,uid){const prev=this._castingUid;this._castingUid=uid;try{return this.mainPlayableNow(i,uid);}finally{this._castingUid=prev;}};
P.mainPlayableNow=function(i,uid){if(B.playable.call(this,i,uid))return true;const c=this.P(i).hand.find(x=>x.uid===uid);if(!c)return false;const d=C[c.id],m=mech.of(d);
  return !!(m.flashIf&&this.canInstant(i)&&this.creatures(i).some(x=>this.filterMatch(m.flashIf,C[x.id],i,x))&&this.payment(i,this.spellCost(i,d,{zone:'hand',targets:[]}))!==null);};

/* Aventura: instantáneo con el que la carta se va al exilio; después se lanza la criatura desde allí. */
mech.define('adventure',{order:12,
  read:d=>field(d,'adventure','b2'),
  face:{label:m=>m.label,
    ok(pl,c,m,zone,d){if(m.counter){const top=(this.s.stack||[]).slice(-1)[0];if(!top||top.pl===pl||(m.maxMv!=null&&mv(top.card.id)>m.maxMv))return false;}else if(!(m.sorcery?this.canAct(pl):this.canInstant(pl)))return false;if(m.tg&&!this.legal(pl,{tg:m.tg},0,[]).length&&!m.optional)return false;return this.payment(pl,this.spellCost(pl,C[this.advCard(d.id)],{zone,targets:[]}))!==null;},
    force(pl,a,m){const top=(this.s.stack||[]).slice(-1)[0];return a.zone==='hand'&&m.counter&&!!top&&top.pl!==pl;}},
  step(pl,a,m,d){if(a.face!=='adventure'||d.adventureOf)return;const b=Object.assign({},a,{card:Object.assign({},a.card,{id:this.advCard(a.card.id)}),face:'adventure'});return B.launch.call(this,pl,b);}});
P.advCard=function(id){const fid=id+'__adv';if(!C[fid]){const d=C[id],ad=mech.of(d).adventure,k=toCost(ad.cost);MR.add.card(fid,d.name+' · '+ad.label,ad.sorcery?'sorcery':'instant',(k.g||'')+k.c.join(''),{g:d.g,el:d.el,r:0,tx:ad.label,tg:ad.tg,fx:ad.ops||[],adventureOf:id,b2Face:true,col:ad.counter?{counter:'any'}:undefined,token:false,displayName:d.displayName,imageKey:d.imageKey,faceImage:d.faceImage,img:d.img,faceKind:d.faceKind});C[fid].collectibleOverride=false;}return fid;};
P.b2AdvCard=P.advCard;
P.sendSpellAway=function(a,countered){const d=C[a.card.id],adv=d&&d.adventureOf;if(d&&d.backOf){const owner=this.P(a.card.owner==null?a.pl:a.card.owner);owner.grave.push(Object.assign({},a.card,{id:d.backOf}));return;}if(d&&d.faceDownOf){const owner=this.P(a.card.owner==null?a.pl:a.card.owner);owner.grave.push({uid:a.card.uid,id:d.faceDownOf,owner:a.card.owner});return;}if(!adv)return B.sendSpellAway.call(this,a,countered);
  const owner=this.P(a.card.owner==null?a.pl:a.card.owner),card={uid:a.card.uid,id:adv,owner:a.card.owner};if(countered){owner.grave.push(card);return;}
  card.onAdventure=true;card.playPl=a.pl;card.playUntil=1e9;owner.exile=owner.exile||[];owner.exile.push(card);this.emit({t:'exile',pl:a.pl,uid:card.uid,id:adv});this.log(C[adv].name+' se va de aventura: puedes lanzar la criatura desde el exilio.');};
P.counterOptions=function(pl,top){const out=B.counterOptions.call(this,pl,top);
  for(const c of this.P(pl).hand){const ad=mech.of(C[c.id]).adventure;if(ad&&ad.counter&&(ad.maxMv==null||mv(top.card.id)<=ad.maxMv)&&this.payment(pl,toCost(ad.cost))!==null)out.push(Object.assign({},c,{id:c.id,counterZone:'hand',adventure:true}));}
  return out;};

/* Boca abajo (disfraz): se lanza por su coste como criatura incolora 2/2 con rebatir 2 y sin habilidades; luego se le da
 * la vuelta pagando up (habilidad «Poner boca arriba») y se aplican onUp. La carta física es la misma. */
mech.define('faceDown',{order:12,
  read:d=>field(d,'faceDown'),
  face:{label:m=>'Boca abajo por '+costText(toCost(m.cost))+' (2/2 incolora con rebatir 2)',ok(pl,c,m){return this.canAct(pl)&&this.payment(pl,toCost(m.cost))!==null;}},
  step(pl,a,m,d){if(a.face!=='faceDown')return;const fid=this.faceDownCard(a.card.id);return B.launch.call(this,pl,Object.assign({},a,{card:Object.assign({},a.card,{id:fid}),face:'faceDown'}));}});
P.faceDownCard=function(id){const fid=id+'__fd';if(!C[fid]){const d=C[id],m=mech.of(d).faceDown,k=toCost(m.cost);MR.add.card(fid,'Criatura boca abajo','creature',(k.g||'')+k.c.join(''),{g:'❔',el:'',r:0,p:2,t:2,kw:[],tx:'Boca abajo: 2/2 incolora con rebatir 2. Ponla boca arriba por '+(m.upLabel||'su coste')+'.',col:{ward:{mana:2}},faceDownOf:id,b2Face:true,token:false,faceImage:d.faceImage,img:d.img,faceKind:'placeholder'});C[fid].collectibleOverride=false;}return fid;};

/* Carta modal de dos caras: desde la mano se puede lanzar su cara B por su propio coste (d.back.modal). */
mech.define('modalBack',{order:12,
  read:d=>d.back&&d.back.modal?{cost:d.back.cost||''}:null,
  face:{label:(m,d)=>'Lanzar la cara B ('+C[d.id+'__b'].name+')',ok(pl,c,m,zone,d){const b=C[d.id+'__b'];if(!b)return false;return this.canAct(pl)&&this.payment(pl,this.spellCost(pl,b,{zone,targets:[]}))!==null;}},
  step(pl,a,m,d){if(a.face!=='modalBack')return;return B.launch.call(this,pl,Object.assign({},a,{card:Object.assign({},a.card,{id:a.card.id+'__b'}),face:'modalBack'}));}});

/* Otorgar: se lanza como Aura sobre una criatura propia; si esa criatura se va, vuelve a ser criatura. */
mech.define('bestow',{order:12,
  read:d=>{const b=field(d,'bestow','b2');return b?Object.assign({kw:d.kw||[]},b):null;},
  face:{label:m=>m.label,ok(pl,c,m,zone,d){return this.canAct(pl)&&this.creatures(pl).length>0&&this.payment(pl,this.spellCost(pl,d,{zone,targets:[],face:'bestow',x:0}))!==null;},cost:(pl,d,a,m)=>toCost(m.cost)},
  step(pl,a,m,d){if(a.face!=='bestow'||a.bestowOn!=null)return;const list=this.creatures(pl).map(c=>c.uid);this.ask(pl,d.name+' · otorgar','Elige la criatura propia que encantará.',{kind:'mech',m:'bestow',a},this.targetChoices(pl,list,true));return true;},
  choose(pl,act,v){act.a.bestowOn=v;act.a.card.bestowOn=v;},
  enter(pl,c,card){if(card.bestowOn!=null){const h=this.find(card.bestowOn);c.bestowedOn={uid:card.bestowOn,instance:h&&h.instance};delete card.bestowOn;}},
  sba(c){if(c.bestowedOn&&!this.current(c.bestowedOn)){delete c.bestowedOn;this.log(C[c.id].name+' deja de estar anexada y vuelve a ser una criatura.');}}});

/* Coste alternativo (opcionalmente exiliando una criatura del cementerio). */
mech.define('alt',{order:45,
  read:d=>field(d,'alt','b2'),
  face:{label:m=>m.label,ok(pl,c,m,zone,d){if(m.exileGraveCreature&&!this.P(pl).grave.some(x=>C[x.id].type==='creature'))return false;return this.canAct(pl)&&this.payment(pl,this.spellCost(pl,d,{zone,targets:[],face:'alt'}))!==null;},cost:(pl,d,a,m)=>toCost(m.cost)},
  step(pl,a,m,d){if(a.face!=='alt'||!(m.alt||{}).exileGraveCreature||a.altExiled!=null)return;const list=this.P(pl).grave.filter(x=>C[x.id].type==='creature');this.ask(pl,d.name+' · coste alternativo','Exilia una carta de criatura de tu cementerio.',{kind:'mech',m:'alt',a},list.map(x=>({label:'Exiliar '+C[x.id].name,id:x.id,value:x.uid,score:-mv(x.id)})));return true;},
  choose(pl,act,v){act.a.altExiled=v;}});

/* Evocar: coste reducido y se sacrifica al entrar. Propio (evoke) o concedido por otra carta (grantEvoke). */
mech.define('grantEvoke',{read:d=>field(d,'grantEvoke')||(st(d).evokeElementals?{f:{sub:'Elemental',type:['creature','artifact','enchantment']},cost:'4'}:null)});
mech.define('evoke',{order:13,
  read:d=>field(d,'evoke')||null,
  face:{label:()=>'Evocar: pagar el coste reducido y sacrificarla al entrar',
    available(pl,c,m,zone,d){if(zone!=='hand'||d.type==='land')return false;return !!this.evokeCost(pl,c);},
    ok(pl,c,m,zone,d){return this.canAct(pl)&&this.payment(pl,this.spellCost(pl,d,{card:c,zone,face:'evoke',targets:[]}))!==null;},
    cost(pl,d,a){return this.evokeCost(pl,a.card)||{g:0,c:[]};}},
  step(pl,a,m,d){
    const color=m.evoke?.exileColor;
    if(a.face!=='evoke'||!color||a.evokePitch!=null)return;
    const options=this.evokePitchCards(pl,a.card,color);
    if(!options.length)return false;
    this.ask(pl,d.name+' · Evocar','Elige otra carta del color indicado para exiliarla como coste.',
      {kind:'mech',m:'evoke',a},options.map(c=>({label:'Exiliar '+C[c.id].name,id:c.id,value:c.uid,score:10-mv(c.id)})));
    return true;
  },
  choose(pl,act,uid){act.a.evokePitch=uid;},
  enter(pl,c,card,opt,m,d){
    const evoked=opt.evoked??card.evoked;
    delete card.evoked;
    if(!evoked)return;
    const sacrifice={k:'mech',a:'evokeSac'};
    const own=m?.orderEtb&&d.etb&&this.q.find(t=>t.src===c&&t.ops===d.etb);
    if(own)own.ops=[{k:'tribal',a:'evokeOrder',etb:d.etb,sacrifice}];
    else this.q.push({pl,src:c,ops:[sacrifice],name:d.name+' · Evocar'});
  }});
P.evokePitchCards=function(pl,card,color){return this.P(pl).hand.filter(c=>c.uid!==card.uid&&(C[c.id].el||'').includes(color)&&C[c.id].type!=='land');};
P.evokeCost=function(pl,c){const d=C[c.id],m=mech.of(d);if(m.evoke?.exileColor)return this.evokePitchCards(pl,c,m.evoke.exileColor).length?toCost('0'):null;if(m.evoke)return toCost(m.evoke.cost);for(const s of this.sources(pl)){if(!s.c||s.c.uid===c.uid)continue;const g=mech.of(s.d).grantEvoke;if(g&&this.filterMatch(g.f,d,pl))return toCost(g.cost);}return null;};
/* El texto del evocado concedido muestra el coste real. */
BY.evoke.face.label=function(m,d,pl){if(m?.exileColor)return 'Evocar · exiliar otra carta '+(m.exileColor==='F'?'roja':'negra');const c=this.P(pl).hand.find(x=>x.id===d.id);const k=c&&this.evokeCost(pl,c);return 'Evocar · '+(k?costText(k):'{4}')+' y sacrificarla al entrar';};

/* Habilidad desde la mano: se descarta como coste y produce un efecto. */
mech.define('hand',{order:12,
  read:d=>field(d,'hand','b2'),
  face:{label:m=>m.label,ok(pl,c,m){const k=toCost(m.cost);if(m.myTurn&&this.s.active!==pl)return false;if(m.cond&&!this.b2If(m.cond,{pl,targets:[]}))return false;return this.canInstant(pl)&&this.payment(pl,k)!==null&&(!m.tg||this.legal(pl,{tg:m.tg},0,[]).length>0);}},
  step(pl,a){if(a.face!=='hand')return;return this.handAbility(pl,a);},
  choose(pl,act,v){if(act.step==='x')act.a.x=v;else act.a.targets=[v];return this.handAbility(pl,act.a);}});
P.handAbility=function(pl,a){const d=C[a.card.id],h=mech.of(d).hand;
  if(h.x&&a.x==null){const choices=[];for(let x=0;x<=this.manaSources(pl,{g:0,c:[]}).length;x++){const k=toCost(h.cost);k.g+=x;if(this.payment(pl,k)!==null)choices.push({label:'X = '+x,value:x,score:x});}this.ask(pl,d.name+' · elige X','',{kind:'mech',m:'hand',step:'x',a},choices);return true;}
  if(h.tg&&!a.targets.length){const list=this.legal(pl,{tg:h.tg},0,[]);this.ask(pl,d.name+' · objetivo','Elige un objetivo.',{kind:'mech',m:'hand',step:'target',a},this.targetChoices(pl,list,h.tg==='own'||h.beneficial));return true;}
  const k=toCost(h.cost);k.g+=a.x||0;if(!this.pay(pl,k))return false;const p=this.P(pl),ix=p.hand.findIndex(x=>x.uid===a.card.uid);if(ix<0)return false;const card=h.noDiscard?p.hand[ix]:p.hand.splice(ix,1)[0];if(!h.noDiscard){p.grave.push(card);this.emit({t:'discard',pl,uid:card.uid,id:card.id});}this.log(this.who(pl)+' usa '+d.name+' desde la mano.');
  this.resolve({pl,src:{uid:card.uid,id:card.id},ops:h.ops,targets:a.targets,x:a.x||0,spell:true,announced:true});this.flush();return true;};

/* Costes adicionales obligatorios: sacrificar, descartar, exiliar vinculado (vuelve al salir la fuente); orMana
 * permite pagar maná en lugar de sacrificar. Se eligen al lanzar y se pagan junto al maná. */
mech.define('add',{order:40,
  read:d=>{const out=[];const own=d.mech&&d.mech.add;for(const r of own?[].concat(own):[])out.push(r);const b=d.b2&&d.b2.add;
    if(b){if(b.sac)out.push({sac:b.sac});if(b.discard)out.push({discard:b.discard});if(b.exileElemental)out.push({exileLinked:{sub:'Elemental'}});}
    if((d.col||{}).extraSac)out.push({sac:'artifact_creature',orMana:4});return out.length?out:null;},
  options(pl,r,a){const self=a&&a.card&&a.card.uid;
    if(r.sac&&r.orDiscard)return this.P(pl).field.filter(x=>this.sacOK(r.sac,x,pl)).map(x=>({label:'Sacrificar '+C[x.id].name,id:x.id,value:{u:x.uid,m:'sac'},score:(x.token?20:0)+10})).concat(this.P(pl).hand.filter(x=>x.uid!==self).map(x=>({label:'Descartar '+C[x.id].name,id:x.id,value:{u:x.uid,m:'discard'},score:-mv(x.id)})));
    if(r.sac)return this.P(pl).field.filter(x=>this.sacOK(r.sac,x,pl)).map(x=>({label:'Sacrificar '+C[x.id].name,id:x.id,value:x.uid,mode:'sac',score:(x.token?20:0)+10-(MR.AI?MR.AI.val(this,x):this.stats(x).p)}));
    if(r.discard)return this.P(pl).hand.filter(x=>x.uid!==self).map(x=>({label:'Descartar '+C[x.id].name,id:x.id,value:x.uid,mode:'discard',score:-mv(x.id)-(C[x.id].type==='land'&&this.lands(pl).length>4?-5:0)}));
    if(r.exileLinked)return this.P(pl).field.filter(x=>this.isCreature(x)&&this.filterMatch(r.exileLinked,C[x.id],pl,x)).concat(this.P(pl).hand.filter(x=>x.uid!==self&&this.filterMatch(r.exileLinked,C[x.id],pl))).map(x=>({label:'Exiliar '+C[x.id].name+(this.find(x.uid)?' (campo)':' (mano)'),id:x.id,value:x.uid,mode:'exile',score:x.token?10:-(C[x.id].p||0)}));
    return [];},
  blocked(pl,d,c,reqs){for(const r of reqs){if(r.zone&&r.zone!=='hand')continue;const n=r.discard||1;if(this.mechAdd(pl,r,{card:c}).length>=n)continue;if(r.orMana&&this.payment(pl,this.spellCost(pl,d,{zone:'hand',targets:[],addCosts:[{mode:'mana',n:r.orMana}]}))!==null)continue;return true;}return false;},
  step(pl,a,m,d){const reqs=m.add&&m.add.filter(r=>!r.zone||r.zone===a.zone);if(!reqs||!reqs.length)return;a.addCosts=a.addCosts||[];if(a.addCosts.length>=reqs.length)return;const r=reqs[a.addCosts.length],cs=this.mechAdd(pl,r,a);
    if(r.orMana){const can=this.payment(pl,this.spellCost(pl,d,Object.assign({},a,{addCosts:a.addCosts.concat([{mode:'mana',n:r.orMana}])})))!==null;cs.push({label:'Pagar {'+r.orMana+'} adicionales',value:'mana',mode:'mana',disabled:!can,score:0});}
    if(!cs.some(c=>!c.disabled))return false;
    this.ask(pl,d.name+' · coste adicional',r.sac?(r.orMana?'Sacrifica un artefacto o criatura, o paga '+r.orMana+' manás.':'Sacrifica '+(r.sac==='creature'?'una criatura':'un permanente válido')+'.'):r.discard?'Descarta una carta.':'Exilia una carta propia del campo o de la mano. Vuelve a la mano cuando esta carta salga del campo.',{kind:'mech',m:'add',a,req:a.addCosts.length},cs);return true;},
  choose(pl,act,v){const r=mech.of(C[act.a.card.id]).add.filter(x=>!x.zone||x.zone===act.a.zone)[act.req];act.a.addCosts.push(v==='mana'?{mode:'mana',n:r.orMana}:v&&typeof v==='object'?{mode:v.m,uid:v.u}:{mode:r.sac?'sac':r.discard?'discard':'exile',uid:v});},
  cost(pl,d,a,out){for(const x of a.addCosts||[]){if(x.mode==='mana')out.g+=x.n;if(x.mode==='sac')out.reserveSac=x.uid;}}});
P.mechAdd=function(pl,r,a){return BY.add.options.call(this,pl,r,a);};
/* Se llama justo después de pagar el maná del hechizo: aplica los costes adicionales elegidos. */
P.payAdditional=function(pl,a){const p=this.P(pl);
  for(const x of a.addCosts||[]){
    if(x.mode==='sac'){const v=this.find(x.uid);if(!v||v.pl!==pl)return false;this.sacrifice([v]);}
    else if(x.mode==='discard'){const ix=p.hand.findIndex(c=>c.uid===x.uid);if(ix>=0){const c=p.hand.splice(ix,1)[0];p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});}}
    else if(x.mode==='exile'){const f=this.find(x.uid);let card=null;if(f){card={uid:f.uid,id:f.originalCardId||f.id,owner:f.owner==null?f.pl:f.owner};this.P(f.pl).field=this.P(f.pl).field.filter(y=>y!==f);this.leaveCombat(f.uid);if(this.b2Left)this.b2Left(f,f.pl);}else{const ix=p.hand.findIndex(c=>c.uid===x.uid);if(ix>=0)card=p.hand.splice(ix,1)[0];}if(card){card.b2link=a.card.uid;p.exile.push(card);this.emit({t:'exile',pl,uid:card.uid,id:card.id});}}}
  if(a.altExiled!=null){const ix=p.grave.findIndex(c=>c.uid===a.altExiled);if(ix>=0){const c=p.grave.splice(ix,1)[0];p.exile.push(c);this.emit({t:'exile',pl,uid:c.uid,id:c.id});}}
  return true;};

/* Marca final: el X pagado y el estímulo viajan con la carta hasta el permanente. */
mech.define('castFlags',{order:90,always:true,step(pl,a){if(a.x!=null)a.card.xPaid=a.x;if(a.kicked)a.card.kicked=true;if(a.offspring)a.card.offspringPaid=true;}});

/* ── Equipos ── */
mech.define('equip',{
  read:d=>{let e=field(d,'equip','b2','b1');if(e==null&&(d.col||{}).equip)e=true;if(!e)return null;if(e===true)return {cost:{g:3,c:[]},p:2,t:0,kw:[]};return Object.assign({},e,{cost:toCost(e.cost==null?3:e.cost),kw:e.kw||[]});},
  abilities(c,list,m){list.push({kind:'equip',label:'Equipar · '+costText(m.cost),cost:m.cost,target:'own',sorcery:!m.flash,mechEquip:true});},
  hostStats(h,a,s,m){let n=0;if(m.dynamic==='dwarfEquipment')n=this.P(a.pl).field.filter(x=>this.hasType(x,'Enano')||(C[x.id].types||[]).some(t=>t==='Equipment'||t==='Vehicle')).length;s.p+=(m.p||0)+n;s.t+=(m.t||0)+n;},
  hostKw(h,a,k,m){if(k==='flying'&&m.loseFlying)return false;if(m.kw.includes(k))return true;},
  sba(a){if(!a.attached)return;const h=this.current(a.attached);if(this.isCreature(a)||!h||!this.isCreature(h))delete a.attached;}});
mech.define('equipReduction',{read:d=>field(d,'equipReduction','b1')});

/* ── Auras: se anexan al objetivo del hechizo; si pierden el objetivo van al cementerio ── */
mech.define('aura',{
  read:d=>{const col=(d.col||{}).aura,b2=d.b2&&d.b2.aura,own=d.mech&&d.mech.aura,b1=(d.b1||{}).auraStats;if(!col&&!b2&&!own&&!b1)return null;
    return Object.assign({kw:[]},b1?{p:b1.p,t:b1.t}:{},b2||{},own||{},col==='grasp'?{blank:true}:{},col==='b1_production'?{ownArtifactOnly:true}:{});},
  enter(pl,c,card,opt){const t=this.find((opt.targets||[])[0]);if(t)c.attached={uid:t.uid,instance:t.instance};},
  hostStats(h,a,s,m){s.p+=m.p||0;s.t+=m.t||0;if(m.base){const d=C[h.id];s.p+=m.base.p-(d.p||0);s.t+=m.base.t-(d.t||0);}},
  hostKw(h,a,k,m){if((m.kw||[]).includes(k))return true;},
  sba(a,m){const h=a.attached&&this.current(a.attached);if(!h){this.die([a]);return;}if(m.ownArtifactOnly&&(!this.permanentType(h,'artifact')||h.pl!==a.pl))this.die([a]);}});

/* ═══ Integración con el motor ═══ */
P.launch=function(pl,a){const d=C[a.card.id];if(!d)return B.launch.call(this,pl,a);a.pl=pl;const m=mech.of(d);
  for(const s of REG){if(!s.step)continue;const r=s.step.call(this,pl,a,m,d);if(r===true||r===false)return r;}
  return B.launch.call(this,pl,a);};
P.chooseExtra=function(index,inner){const q=this.s.pending;if(!q||q.type!=='choice'||q.action.kind!=='mech')return B.chooseExtra.call(this,index,inner);const ch=q.choices[index];if(!Number.isInteger(index)||!ch||ch.disabled)return false;
  const act=q.action,s=BY[act.m];this.s.pending=null;const r=s.choose.call(this,q.pl,act,ch.value);if(r!==undefined)return r!==false;this.launch(q.pl,act.a);return true;};
/* _castingUid: la carta que se comprueba no cuenta como «revelada» ni como otra carta de la mano. */
P.playable=function(i,uid){const prev=this._castingUid;this._castingUid=uid;try{return this.mechPlayable(i,uid);}finally{this._castingUid=prev;}};
P.mechPlayable=function(i,uid){const c=this.P(i).hand.find(x=>x.uid===uid);if(!c)return false;const d=C[c.id];if(d.type==='land')return B.playable.call(this,i,uid);const m=mech.of(d);
  for(const s of REG)if(s.blocked&&m[s.name]&&s.blocked.call(this,i,d,c,m[s.name]))return false;
  if(this.mainPlayable(i,uid))return true;return this.castFaces(i,c,'hand').some(f=>f.face!=='main'&&this.faceOK(i,c,f.face,'hand'));};
P.costMods=function(pl,d){const m=mech.of(d);let off=0,extra=0;for(const s of REG){if(!m[s.name])continue;if(s.discount)off+=s.discount.call(this,pl,d,m[s.name])||0;if(s.extra)extra+=s.extra.call(this,pl,d,m[s.name])||0;}
  for(const src of this.sources(pl)){const sm=mech.of(src.d);for(const s of REG)if(s.reduce&&sm[s.name])off+=s.reduce.call(this,pl,d,sm[s.name],src)||0;}return {off,extra};};
/* costOf aplica las reducciones al coste impreso; dentro de spellCost se aplican al final, sobre el total con X,
 * estímulo y costes adicionales (así la afinidad también reduce lo que añade el X). */
P.costOf=function(d,targets){const out=B.costOf.call(this,d,targets);if(this._mechInSpell)return out;const pl=this._costPl!=null?this._costPl:this._b1CostPl!=null?this._b1CostPl:this.s.active,r=this.costMods(pl,d);out.g=Math.max(0,out.g+r.extra-r.off);return out;};
P.spellCost=function(pl,d,a){a=a||{};const prevA=this._mechCast,prevPl=this._costPl,prevIn=this._mechInSpell;this._mechCast=a;this._costPl=pl;try{const m=mech.of(d),fs=a.face&&a.face!=='main'&&BY[a.face]&&BY[a.face].face;let out;
    this._mechInSpell=true;try{out=a.card&&a.card.foretoldCost&&a.zone==='exile'?toCost(a.card.foretoldCost):fs&&fs.cost?fs.cost.call(this,pl,d,a,m[a.face]):B.spellCost.call(this,pl,d,a);}finally{this._mechInSpell=prevIn;}
    for(const s of REG)if(s.cost&&m[s.name])s.cost.call(this,pl,d,a,out,m[s.name]);
    if(!a.free){const r=this.costMods(pl,d);out.g=Math.max(0,out.g+r.extra-r.off);}
    out.spellId=d.id;out.isSpell=true;Object.defineProperty(out,'cast',{value:a,enumerable:false,configurable:true});return out;}finally{this._mechCast=prevA;this._costPl=prevPl;}};
P.enter=function(pl,card,opt){opt=Object.assign({},opt);const d=C[card.id],m=mech.of(d);
  for(const s of REG)if(s.preEnter&&m[s.name])s.preEnter.call(this,pl,card,opt,m[s.name],d);
  const c=B.enter.call(this,pl,card,opt);
  for(const s of REG)if(s.enter&&(m[s.name]||(s.name==='bestow'&&card.bestowOn!=null)||(s.name==='evoke'&&(opt.evoked||card.evoked))||(s.name==='kicker'&&card.kicked)||(s.name==='offspring'&&card.offspringPaid)||(s.name==='x'&&card.xPaid!=null)))s.enter.call(this,pl,c,card,opt,m[s.name],d);
  return c;};
P.isCreature=function(c){if(c&&c.bestowedOn)return false;return B.isCreature.call(this,c);};
P.blanked=function(c){if(B.blanked.call(this,c))return true;return !!c&&this.s.players.some(p=>p.field.some(a=>a.attached&&a.attached.uid===c.uid&&(!a.attached.instance||a.attached.instance===c.instance)&&(mech.of(C[a.id]).aura||{}).blank));};
P.stats=function(c){const s=B.stats.call(this,c);
  for(const a of this.attachedTo(c)){const m=mech.of(C[a.id]);for(const sp of REG)if(sp.hostStats&&m[sp.name])sp.hostStats.call(this,c,a,s,m[sp.name]);}
  for(const a of this.s.players.flatMap(p=>p.field))if(a.bestowedOn&&a.bestowedOn.uid===c.uid){const b=mech.of(C[a.id]).bestow||{};s.p+=(a.counters||0)+(b.p||0);s.t+=(a.counters||0)+(b.t||0);}
  return s;};
P.kw=function(c,k){if(!c||this.blanked(c))return B.kw.call(this,c,k);const att=this.attachedTo(c);let grant=false;
  for(const a of att){const m=mech.of(C[a.id]);for(const sp of REG){if(!sp.hostKw||!m[sp.name])continue;const r=sp.hostKw.call(this,c,a,k,m[sp.name]);if(r===false)return false;if(r===true)grant=true;}}
  if(grant||(c.counterKw||[]).includes(k))return true;
  for(const a of this.s.players.flatMap(p=>p.field))if(a.bestowedOn&&a.bestowedOn.uid===c.uid&&((mech.of(C[a.id]).bestow||{}).kw||[]).includes(k))return true;
  return B.kw.call(this,c,k);};
P.abilities=function(c){const out=B.abilities.call(this,c),m=mech.of(C[c.id]);for(const s of REG)if(s.abilities&&m[s.name])s.abilities.call(this,c,out,m[s.name]);return out;};
/* Equipar solo ofrece criaturas propias para las que el coste (con equipReduction) se puede pagar. */
P.abilityTargets=function(c,a){const list=B.abilityTargets.call(this,c,a);if(!a.mechEquip)return list;return list.filter(u=>{if(u===c.uid)return false;const prior=this._equipTarget;this._equipTarget=u;try{return this.payment(c.pl,this.abilityCost(c,a))!==null;}finally{this._equipTarget=prior;}});};
P.abilityCost=function(c,a){const cost=B.abilityCost.call(this,c,a);if(a.mechEquip&&this._equipTarget!=null){const t=this.find(this._equipTarget);if(t)cost.g=Math.max(0,cost.g-(mech.of(C[t.id]).equipReduction||0));}return cost;};
P.abilityOK=function(c,a,k){if(!a.mechEquip)return B.abilityOK.call(this,c,a,k);if(this.blanked(c)||(a.sorcery?!this.canAct(c.pl):!this.canInstant(c.pl)))return false;return this.abilityTargets(c,a).length>0;};
P.useAbility=function(pl,ref,k,target,...rest){const prior=this._equipTarget;this._equipTarget=target;try{return B.useAbility.call(this,pl,ref,k,target,...rest);}finally{this._equipTarget=prior;}};
P.sba=function(){for(const p of this.s.players)for(const a of p.field.slice()){if(!this.current(a))continue;const m=mech.of(C[a.id]);for(const s of REG)if(s.sba&&(m[s.name]||(s.name==='bestow'&&a.bestowedOn)))s.sba.call(this,a,m[s.name]);}return B.sba.call(this);};
MR.MECH=true;
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
