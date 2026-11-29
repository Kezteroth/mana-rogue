/* ═══ Reglas avanzadas genéricas (introducidas con B3, válidas para cualquier sobre) ═══
 * Se carga después de engine-efectos.js. Todo por datos en d.mech (o d.b2) y estado JSON (guardar/cargar).
 *
 * DISPARADORES nuevos  mech.on:[{when, f, ops, once, level, mine, any}]
 *   gainLife      ganas vidas (it.n = cantidad; un disparo por evento)
 *   sacrifice     sacrificas un permanente (any:true: cualquier jugador; f filtra lo sacrificado; it = sacrificado)
 *   permEnter     entra un permanente tuyo que cumple f (artefacto, tierra, ficha…; other:true excluye este)
 *   eachUpkeep    al comienzo de cada mantenimiento (también los ajenos) · yourUpkeep: solo el tuyo
 *   firstMain     al comienzo de tu primera fase principal
 *   tapped        este permanente se gira (por coste, ataque o efecto)
 *   allyHitPlayer una criatura tuya que cumple f hace daño de combate a un jugador (group:true = una vez por grupo)
 *   targetOpp     haces objetivo a un oponente o a algo suyo con un hechizo o habilidad
 *   once:true limita a una vez por turno y fuente; level:n exige nivel de Clase n.
 * ESTÁTICAS nuevas  mech.static:{…}
 *   pt:{p,t}              fuerza/resistencia = cantidad (ver CANTIDADES)
 *   anthems:[{f,p,t,kw,other,level}]   bonificaciones a tus criaturas que cumplen f
 *   notCreatureUnless:{devotion:'FV', n:7}       no es criatura mientras la devoción sea menor
 *   drawDouble · skipDraw · exileOppDying · deathTriggersTwice · doubleWizardDamage · oppNoCastYourTurn ·
 *   sorceriesAsInstants · creatureSpellsUncounterable · enterChoice · artifactsManaInstSorc · tokenManaBonus
 * CANTIDADES (n, p, t…): las de engine-efectos y además {devotion:'S'}, {oppGrave:true}, {allGraveCreatures:true},
 *   {ownGraveCreatures:true}, {ownGraveInstSorc:true}, {instSorcGraveExile:true}, {artifacts:true}, {xHalf:true},
 *   {bloods:true}, {wizards:true}, {zombies:true}, {creatures:true}, {lifeGainedTurn:true}, {selfPower:true}, {itMv:true}
 * CONDICIONES (if): gainedLife, oppDamaged, controlArtifact, speed4, level2, level3, handNotEmpty, isMainPhase
 * OPERACIONES {k:'mech', a:…}: tokens (id, n, tapped, attacking, haste, counters, sacAtEnd), proliferate, returnAtEnd,
 *   blink, extraCombat, untapAll, untapLands, winGame, tempt, speed, addMana, transform, enterTransformed,
 *   distribute, revealUntilLand, revealUntilCreatures, impulseFrom, twoPiles, lookCreaturePut, returnLands,
 *   graveToHand, reanimAny, exileGraveThen, millElse, payOptional, splitHalf, drawDiscard, copyTarget, lifeEqual…
 * MANÁ HÍBRIDO: coste '2[MN]' (cards.js/parseCost); el pago acepta cualquiera de los dos colores.
 * CARAS: transform (back de dos caras: d.back → carta <id>__b), faceDown (boca abajo 2/2 con rebatir y volteo).
 */
(function(MR){'use strict';
const {Duel,CARDS:C,parseCost}=MR,P=Duel.prototype,mech=MR.mech,fx=d=>MR.fxData(d),copy=x=>JSON.parse(JSON.stringify(x));
const B={};for(const k of ['legal','addCounters','spellCost','cleanup','op','b2N','b2If','enter','die','gain','draw','stats','kw','isCreature','emit','damageToPlayer','hurt','hit','endTurn','endCombat','finishStartTurn','startTurn','playable','counterOptions','manaSources','pay','clearMana','sacrifice','afterCast','canBlock','abilities','useAbility','chooseExtra','wardFor','blanked'])B[k]=P[k];
const st=d=>fx(d).static||{};
const mv=id=>parseCost(C[id].cost).mv;
const OWN=(g,pl)=>g.fxSources(pl);
const levelOK=(s,t)=>!t.level||((s.c&&s.c.b2level)||1)>=t.level;

/* ── utilidades de disparo ── */
P.avOnce=function(s,i){const k=(s.c?s.c.uid:s.d.id)+':'+i,m=this.s.avOnce||(this.s.avOnce={});if(m[k]===this.s.turn)return false;m[k]=this.s.turn;return true;};
const triggerIndex = new WeakMap();
function eachTrigger(d, when, visit) {
  const on = fx(d).on;
  if (!on || !on.length) return;
  let index = triggerIndex.get(on);
  if (!index || index.length !== on.length) {
    const byEvent = new Map();
    on.forEach((trigger, i) => {
      if (!byEvent.has(trigger.when)) byEvent.set(trigger.when, []);
      byEvent.get(trigger.when).push(i);
    });
    index = { length: on.length, byEvent };
    triggerIndex.set(on, index);
  }
  // Se conserva el índice original para avOnce y los disparos agrupados en guardados.
  for (const i of index.byEvent.get(when) || []) visit(on[i], i);
}
P.avFire=function(side,when,test,extra){for(const s of OWN(this,side))eachTrigger(s.d,when,(t,i)=>{if(!levelOK(s,t))return;if(test&&!test(s,t))return;if(t.once&&!this.avOnce(s,i))return;this.q.push(Object.assign({pl:side,src:s.c,ops:t.ops,name:s.d.name},extra?extra(s,t):{}));});};

/* ── cantidades y condiciones ── */
P.devotion=function(pl,colors){let n=0;for(const c of this.P(pl).field){if(c.faceDown)continue;for(const e of parseCost(this.copiableDefinition ? this.copiableDefinition(c).cost : C[c.id].cost).c){const opts=Array.isArray(e)?e:[e];if(opts.some(x=>colors.includes(x)))n++;}}return n;};
const isIS=d=>d.type==='instant'||d.type==='sorcery';
P.b2N=function(n,ctx){if(!n||typeof n!=='object')return B.b2N.call(this,n,ctx);const pl=ctx.pl,src=ctx.src&&(this.find(ctx.src.uid)||ctx.src);
  if(n.devotion)return this.devotion(pl,n.devotion);
  if(n.oppGrave)return this.P(1-pl).grave.length;
  if(n.allGraveCreatures)return this.s.players.reduce((a,p)=>a+p.grave.filter(c=>C[c.id].type==='creature').length,0);
  if(n.ownGraveCreatures)return this.P(pl).grave.filter(c=>C[c.id].type==='creature').length;
  if(n.ownGraveInstSorc)return this.P(pl).grave.filter(c=>isIS(C[c.id])).length;
  if(n.instSorcGraveExile)return this.P(pl).grave.concat(this.s.players.flatMap(p=>(p.exile||[]).filter(c=>(c.owner==null?this.s.players.indexOf(p):c.owner)===pl))).filter(c=>isIS(C[c.id])).length;
  if(n.artifacts)return this.P(pl).field.filter(c=>this.permanentType(c,'artifact')).length;
  if(n.xHalf)return Math.floor((ctx.x||(src&&src.xPaid)||0)/2);
  if(n.bloods)return this.P(pl).field.filter(c=>c.id==='b3t_blood').length;
  if(n.wizards)return this.creatures(pl).filter(c=>this.hasType(c,'Mago')).length;
  if(n.zombies)return this.creatures(pl).filter(c=>this.hasType(c,'Zombi')).length;
  if(n.creatures)return this.creatures(pl).length;
  if(n.lifeGainedTurn)return ((this.s.avGained||{})[pl+':'+this.s.turn])||0;
  if(n.selfPower)return src&&this.find(src.uid)?Math.max(0,this.stats(this.find(src.uid)).p):(ctx.it&&ctx.it.p)||0;
  if(n.itPower)return (ctx.it&&ctx.it.p)||0;
  if(n.itMv)return ctx.it?mv(ctx.it.id):0;
  if(n.itToughness)return (ctx.it&&ctx.it.t)||0;
  if(n.double)return 2*this.b2N(n.double,ctx);
  if(n.neg)return -this.b2N(n.neg,ctx);
  if(n.itN)return (ctx.it&&ctx.it.n)||0;
  if(n.lastSacPower)return (this.s.avLastSac&&this.s.avLastSac.p)||0;
  if(n.oppGraveInstSorc)return this.P(1-pl).grave.filter(c=>isIS(C[c.id])).length;
  return B.b2N.call(this,n,ctx);};
P.b2If=function(cond,ctx){const pl=ctx.pl,src=ctx.src&&this.find(ctx.src.uid);
  switch(cond){
  case 'gainedLife':return ((this.s.avGained||{})[pl+':'+this.s.turn]||0)>0;
  case 'oppDamaged':return !!((this.s.avDamaged||{})[(1-pl)+':'+this.s.turn]);
  case 'controlArtifact':return this.P(pl).field.some(c=>this.permanentType(c,'artifact'));
  case 'speed4':return (this.P(pl).speed||0)>=4;
  case 'level2':return !!src&&(src.b2level||1)>=2;
  case 'level3':return !!src&&(src.b2level||1)>=3;
  case 'handNotEmpty':return this.P(pl).hand.length>0;
  case 'isMainPhase':return this.s.phase==='main1'||this.s.phase==='main2';
  case 'fourWizards':return this.creatures(pl).filter(c=>this.hasType(c,'Mago')).length>=4;
  case 'growth20':return !!src&&(src.avGrowth||0)>=20;
  case 'itCreature':return !!ctx.it&&C[ctx.it.id].type==='creature';
  case 'itTreasure':return !!ctx.it&&(ctx.it.id===mech.tokens.treasure);
  case 'notAttackedThisTurn':return !!src&&src.avAttackTurn!==this.s.turn;
  case 'lastSacTreasure':return !!(this.s.avLastSac&&this.s.avLastSac.treasure&&this.s.avLastSac.turn===this.s.turn);
  case 'training':{const me=src;if(!me)return false;const p0=this.stats(me).p;return (this.s.attackers||[]).some(u=>u!==me.uid&&this.find(u)&&this.stats(this.find(u)).p>p0);}
  case 'fromHand':return ctx.zone==='hand'||ctx.zone==null&&!ctx.flashback;
  case 'notFromHand':return !(ctx.zone==='hand'||ctx.zone==null&&!ctx.flashback);
  }
  return B.b2If.call(this,cond,ctx);};

/* ── estadísticas, tipos y palabras clave ── */
P.stats=function(c){const s=B.stats.call(this,c),d=C[c.id];if(!d)return s;
  const own=st(d);if(own.pt&&!this.blanked(c)){const ctx={pl:c.pl,src:c};if(own.pt.p!=null)s.p+=this.b2N(own.pt.p,ctx)-(d.p||0);if(own.pt.t!=null)s.t+=this.b2N(own.pt.t,ctx)-(d.t||0);}
  if(this.isCreature(c))for(const src of OWN(this,c.pl))for(const a of st(src.d).anthems||[]){if(a.opp)continue;if(a.other&&src.c.uid===c.uid)continue;if(a.level&&(src.c.b2level||1)<a.level)continue;if(a.f&&!this.filterMatch(a.f,d,c.pl,c))continue;s.p+=a.p||0;s.t+=a.t||0;}
  return s;};
P.kw=function(c,k){if(!c)return B.kw.call(this,c,k);
  if((c.permKw||[]).includes(k))return true;
  if(this.isCreature(c)&&!this.blanked(c))for(const src of OWN(this,c.pl))for(const a of st(src.d).anthems||[]){if(a.opp||!a.kw||!a.kw.includes(k))continue;if(a.other&&src.c.uid===c.uid)continue;if(a.level&&(src.c.b2level||1)<a.level)continue;if(a.f&&!this.filterMatch(a.f,C[c.id],c.pl,c))continue;return true;}
  return B.kw.call(this,c,k);};
P.isCreature=function(c){if(c){const n=st(C[c.id]||{}).notCreatureUnless;if(n&&this.devotion(c.pl,n.devotion)<n.n)return false;}return B.isCreature.call(this,c);};

/* ── vidas, daño, robo ── */
P.gain=function(pl,n){const before=this.P(pl).life;const r=B.gain.call(this,pl,n);const got=this.P(pl).life-before;if(got>0){const k=pl+':'+this.s.turn,m=this.s.avGained||(this.s.avGained={});m[k]=(m[k]||0)+got;this.avFire(pl,'gainLife',null,()=>({it:{n:got}}));}return r;};
P.damageToPlayer=function(pl,n,from,source){const r=B.damageToPlayer.call(this,pl,n,from,source);if(r>0){(this.s.avDamaged||(this.s.avDamaged={}))[pl+':'+this.s.turn]=true;this.avSpeed(pl);
    if(this._b2Combat&&source&&source.uid!=null){const atk=this.find(source.uid)||source;this.avCombatHit(atk,pl,r);}}return r;};
P.hit=function(i,n){const r=B.hit.call(this,i,n);if(n>0)this.avSpeed(i);return r;};
P.hurt=function(c,n,dt,pl,source){if(n>0&&source&&this.avWizardDouble(source))n*=2;return B.hurt.call(this,c,n,dt,pl,source);};
P.avWizardDouble=function(source){const s=this.find(source.uid)||source;if(!s||!C[s.id]||!MR.hasSubtype(C[s.id],'Mago')&&!(this.find(s.uid)&&this.hasType(this.find(s.uid),'Mago')))return false;return OWN(this,s.pl).some(x=>st(x.d).doubleWizardDamage);};
P.avCombatHit=function(atk,pl,n){const key=(this.s.avHitTurn===this.s.turn+':'+(this.s.avCombatN||0))?null:(this.s.avHitTurn=this.s.turn+':'+(this.s.avCombatN||0),this.s.avHitGroups={});
  for(const s of OWN(this,atk.pl)){eachTrigger(s.d,'allyHitPlayer',(t,i)=>{if(!levelOK(s,t))return;if(t.f&&!this.filterMatch(t.f,C[atk.id],atk.pl,atk))return;if(t.f&&t.f.boosted&&!(this.stats(atk).p>(C[atk.id].p||0)))return;
    if(t.group){const g=this.s.avHitGroups||(this.s.avHitGroups={}),k=s.c.uid+':'+i+':'+pl;if(g[k])return;g[k]=true;}this.q.push({pl:atk.pl,src:s.c,ops:t.ops,it:{uid:atk.uid,id:atk.id},name:s.d.name});});}
  /* tentación nivel 4 y Tesoros por daño de combate (Rojo 03) */
  const tp=this.P(atk.pl).tempt;if(tp&&tp.level>=4&&tp.bearer===atk.uid)this.q.push({pl:atk.pl,src:{uid:atk.uid,id:atk.id},ops:[{k:'lose',n:3,w:'opp'}],name:'Tentación'});
  const tr=this.P(atk.pl).avTreasureHits;if(tr&&tr.turn===this.s.turn&&tr.opp===pl)for(const t of this.makeTokens(atk.pl,'treasure',1))t.tapped=true;};
P.draw=function(pl,n){n=n||1;const p=this.P(pl);
  if(this._avStepDraw===pl&&!this._avStepDrawDone){this._avStepDrawDone=true;if(OWN(this,pl).some(s=>st(s.d).skipDraw)){this.log(this.who(pl)+' omite su paso de robar.');return;}const r=B.draw.call(this,pl,1);if(n>1)this.draw(pl,n-1);return r;}
  if(OWN(this,pl).some(s=>st(s.d).drawDouble))n*=2;
  for(let k=0;k<n;k++){if(p.avSkipDraw>0){p.avSkipDraw--;this.log(this.who(pl)+' no roba (dragó).');continue;}B.draw.call(this,pl,1);if(this.s.winner!==null)return;const key=pl+':'+this.s.turn,m=this.s.avDraws||(this.s.avDraws={});m[key]=(m[key]||0)+1;
    if(m[key]===3){this.avFire(pl,'thirdDraw');for(const c of p.grave.slice())if((fx(C[c.id]).on||[]).some(t=>t.when==='thirdDrawFromGrave')){p.grave=p.grave.filter(x=>x!==c);this.enter(pl,c,{tapped:true});this.log(C[c.id].name+' vuelve al campo girada.');}}}};
P.finishStartTurn=function(i){if(this.s.avUpkeep!==this.s.turn){this.s.avUpkeep=this.s.turn;
    for(const side of [i,1-i])this.avFire(side,'eachUpkeep');this.avFire(i,'yourUpkeep');
    this.flush();if(this.s.winner!==null)return;if(this.s.pending){this.s.resume='turnDraw';return;}}
  this._avStepDraw=i;this._avStepDrawDone=false;try{B.finishStartTurn.call(this,i);}finally{this._avStepDraw=null;}
  if(this.s.winner===null&&this.s.avFirstMain!==this.s.turn){this.s.avFirstMain=this.s.turn;this.avFire(i,'firstMain');this.flush();}};

/* ── entrar, morir, sacrificar, girar ── */
P.enter=function(pl,card,opt){opt=Object.assign({},opt||{});const d=C[card.id];const ec=fx(d).enterCounters;if(ec&&(!ec.if||this.b2If(ec.if,{pl})))opt.counters=(opt.counters||0)+(typeof ec==='number'?ec:ec.n);const c=B.enter.call(this,pl,card,opt);if(!c)return c;
  if(C[c.id].faceDownOf){c.faceDown=true;c.originalCardId=C[c.id].faceDownOf;}
  this.avFire(pl,'permEnter',(s,t)=>(!t.other||s.c.uid!==c.uid)&&(!t.f||this.filterMatch(t.f,C[c.id],pl,c)),()=>({it:{uid:c.uid,id:c.id}}));
  if(d.type==='creature'&&!c.token&&!opt.b2noTriggers)for(const s of OWN(this,pl))if(st(s.d).enterChoice&&s.c.uid!==c.uid)this.q.push({pl,src:c,ops:[{k:'mech',a:'choose',options:[{label:'Un contador +1/+1',ops:[{k:'ctr',n:1,w:'self'}],score:6},{label:'Prisa permanente',ops:[{k:'mech',a:'permKw',kw:'haste'}],score:5}]}],name:s.d.name});
  if(st(d).speedStart&&!(this.P(pl).speed>0)){this.P(pl).speed=1;this.log(this.who(pl)+' inicia su velocidad en 1.');}
  return c;};
P.die=function(list){list=(list||[]).filter(c=>this.current(c));if(!list.length)return B.die.call(this,list);
  const info=list.map(c=>({c,pl:c.pl,id:c.id,p:this.stats(c).p,t:this.stats(c).t,creature:this.isCreature(c),token:!!c.token,owner:c.owner==null?c.pl:c.owner,exileGrave:!!C[c.id].exileInsteadOfGrave}));
  const qBefore=this.q.length;B.die.call(this,list);
  for(const x of info){/* B: exiliar en vez de ir al cementerio · ExileOppDying (Ángel) */
    const toExile=x.exileGrave||(x.creature&&!x.token&&OWN(this,1-x.pl).some(s=>st(s.d).exileOppDying));
    if(toExile){const g=this.P(x.owner).grave,k=g.findIndex(y=>y.uid===x.c.uid);if(k>=0){const card=g.splice(k,1)[0];this.P(x.owner).exile.push(card);this.emit({t:'exile',pl:x.owner,uid:card.uid,id:card.id});}}}
  /* habilidades que dependen de la última fuerza: guardadas en it */
  for(const t of this.q.slice(qBefore)){const x=info.find(y=>t.src&&y.c.uid===t.src.uid);if(x&&!t.it)t.it={uid:x.c.uid,id:x.id,p:x.p,t:x.t};}
  /* Consejero (B/N 10): las habilidades disparadas por muertes de tus permanentes se disparan otra vez */
  for(const side of [0,1])if(OWN(this,side).some(s=>st(s.d).deathTriggersTwice)&&info.some(x=>x.creature)){const add=this.q.slice(qBefore).filter(t=>t.pl===side&&t.src&&(this.find(t.src.uid)||info.some(x=>x.c.uid===t.src.uid&&x.pl===side)));for(const t of add)this.q.push(Object.assign({},t));}};
P.sacrifice=function(list){const info=(list||[]).filter(c=>this.current(c)).map(c=>({uid:c.uid,id:c.id,pl:c.pl,p:this.stats(c).p,token:!!c.token,treasure:this.isTreasure(c)}));if(info.length)this.s.avLastSac=Object.assign({turn:this.s.turn},info[info.length-1]);B.sacrifice.call(this,list);
  for(const x of info)for(const side of [0,1])this.avFire(side,'sacrifice',(s,t)=>(t.any||side===x.pl)&&(!t.other||s.c.uid!==x.uid)&&(!t.f||this.filterMatch(t.f,C[x.id],x.pl,null)),()=>({it:x}));};
P.emit=function(e){const r=B.emit.call(this,e);
  if(e.t==='tap'){const c=this.find(e.uid);if(c)this.avTapped(c);}
  if(e.t==='attack'){for(const u of e.uids||[]){const c=this.find(u);if(!c)continue;eachTrigger(C[c.id],'firstAttack',(t,i)=>{if(this.avOnce({c,d:C[c.id]},i))this.q.push({pl:c.pl,src:c,ops:t.ops,name:C[c.id].name});});c.avAttackTurn=this.s.turn;if(c.tapped&&!this.kw(c,'vigilance'))this.avTapped(c);
      const tp=this.P(c.pl).tempt;if(tp&&tp.bearer===c.uid&&tp.level>=2)this.q.push({pl:c.pl,src:c,ops:[{k:'mech',a:'drawDiscard'}],name:'Tentación'});}}
  if(e.t==='blocks'){for(const [au,bs] of Object.entries(e.map||{})){const a=this.find(+au);if(!a)continue;const tp=this.P(a.pl).tempt;if(tp&&tp.level>=3&&tp.bearer===a.uid){const m=this.s.avTemptDoom||(this.s.avTemptDoom=[]);for(const b of bs)m.push(b);}}}
  return r;};
P.avTapped=function(c){(fx(C[c.id]).on||[]).forEach((t,i)=>{if(t.when!=='tapped')return;this.q.push({pl:c.pl,src:c,ops:t.ops,name:C[c.id].name});});};
P.endCombat=function(){const doom=(this.s.avTemptDoom||[]).map(u=>this.find(u)).filter(Boolean);this.s.avTemptDoom=[];if(doom.length){this.sacrifice(doom);this.flush();}
  const r=B.endCombat.call(this);this.s.avCombatN=(this.s.avCombatN||0)+1;
  if(this.s.winner===null&&(this.s.avExtraCombats||0)>0&&!this.s.pending){this.s.avExtraCombats--;this.s.phase='main1';this.log('Fase de combate adicional.');if(!this.beginCombat(this.s.active))this.s.phase='main2';}
  return r;};
MR.END_STAGES.push({id:'advanced-end',order:20,run:function(i){
  /* vuelven a la mano las cartas marcadas «al comienzo del próximo paso final» */
  const back=(this.s.avReturn||[]).filter(r=>r.turn<this.s.turn||r.now);if(back.length){this.s.avReturn=(this.s.avReturn||[]).filter(r=>!back.includes(r));for(const r of back){const p=this.P(r.owner);for(const zone of ['grave','exile']){const k=(p[zone]||[]).findIndex(x=>x.uid===r.uid);if(k>=0){const card=p[zone].splice(k,1)[0];p.hand.push(card);this.emit({t:'draw',pl:r.owner,uid:card.uid,id:card.id,from:zone});this.log(C[card.id].name+' vuelve a la mano.');break;}}}}
  for(const side of [i,1-i])this.avFire(side,'anyEnd',(s,t)=>!t.mine||side===i);
}});
P.startTurn=function(pl){this.s.avExtraCombats=0;return B.startTurn.call(this,pl);};
P.clearMana=function(){
 const kept=this.s.players.map(p=>{
   if(p.keepPool!==this.s.turn)return {};
   const pool=p.manaPool||{}, tags=p.retainedMana||pool;
   return Object.fromEntries(Object.entries(tags).map(([color,n])=>[color,Math.min(n,pool[color]||0)]).filter(([,n])=>n>0));
 });
 B.clearMana.call(this);
 this.s.players.forEach((p,k)=>{p.manaPool=kept[k];if(p.keepPool===this.s.turn)p.retainedMana={...kept[k]};});
};

/* ── velocidad ── */
P.avSpeed=function(lost){const pl=1-lost;if(this.s.active!==pl)return;const p=this.P(pl);if(!(p.speed>0)||p.speed>=4||p.speedTurn===this.s.turn)return;p.speed++;p.speedTurn=this.s.turn;this.log(this.who(pl)+' sube su velocidad a '+p.speed+'.');};

/* ── lanzar: objetivos rivales, conjuros como instantáneos, nadie lanza en tu turno, criaturas incontrarrestables ── */
P.afterCast=function(pl,a){B.afterCast.call(this,pl,a);const dd=C[a.card.id];for(const t of fx(dd).on||[])if(t.when==='castSelf')this.q.push({pl,src:{uid:a.card.uid,id:a.card.id},ops:t.ops,x:a.x||0,name:dd.name});const nd=this.P(pl).avNextDiscount;if(nd&&isIS(dd)&&nd.turn===this.s.turn)delete this.P(pl).avNextDiscount;if((a.targets||[]).some(u=>u==='P'+(1-pl)||(this.find(u)&&this.find(u).pl!==pl)||this.P(1-pl).grave.some(c=>c.uid===u)))this.avFire(pl,'targetOpp');};
P.useAbility=function(pl,ref,k,target,...rest){const r=B.useAbility.call(this,pl,ref,k,target,...rest);if(r&&target!=null&&(target==='P'+(1-pl)||(this.find(target)&&this.find(target).pl!==pl))){this.avFire(pl,'targetOpp');this.flush();}return r;};
P.playable=function(i,uid){if(this.s.active!==i&&OWN(this,this.s.active).some(s=>st(s.d).oppNoCastYourTurn))return false;const c=this.P(i).hand.find(x=>x.uid===uid);
  if(c&&C[c.id].type==='sorcery'&&!this.canAct(i)&&this.canInstant(i)&&OWN(this,i).some(s=>st(s.d).sorceriesAsInstants)){const d=C[c.id],had=d.kw;d.kw=(had||[]).concat('flash');try{return B.playable.call(this,i,uid);}finally{d.kw=had;}}
  return B.playable.call(this,i,uid);};
P.counterOptions=function(pl,top){if(this.s.active!==pl&&OWN(this,this.s.active).some(s=>st(s.d).oppNoCastYourTurn))return [];if(C[top.card.id].type==='creature'&&OWN(this,top.pl).some(s=>st(s.d).creatureSpellsUncounterable))return [];return B.counterOptions.call(this,pl,top);};

/* ── maná: artefactos de cualquier color para instantáneos/conjuros (Anciano Dragón) y maná extra de fichas artefacto ── */
P.manaSources=function(pl,costObj){const out=B.manaSources.call(this,pl,costObj||{g:0,c:[]});const d=costObj&&costObj.spellId&&C[costObj.spellId];
  if(d&&isIS(d)&&OWN(this,pl).some(s=>st(s.d).artifactsManaInstSorc)){const have=new Set(out.map(x=>x.uid));for(const c of this.P(pl).field)if(!c.tapped&&!have.has(c.uid)&&this.permanentType(c,'artifact')&&!(this.isCreature(c)&&c.sick&&!this.kw(c,'haste'))&&!this.blanked(c))out.push({uid:c.uid,colors:'SMNFV',card:c});}
  return out;};
P.pay=function(pl,costObj){const plan=this.payment(pl,costObj);const used=plan?plan.filter(u=>typeof u==='number').map(u=>this.find(u)).filter(Boolean):[];const tokens=used.filter(c=>c.token&&this.permanentType(c,'artifact')).map(c=>({c,colors:(this.manaSources(pl,{g:0,c:[]}).find(x=>x.uid===c.uid)||{colors:'SMNFV'}).colors}));
  const r=B.pay.call(this,pl,costObj);if(r&&tokens.length&&OWN(this,pl).some(s=>st(s.d).tokenManaBonus)){const pool=this.P(pl).manaPool||(this.P(pl).manaPool={});for(const t of tokens){const e=t.colors[0];pool[e]=(pool[e]||0)+1;}this.log('Maná adicional de fichas artefacto.');}
  return r;};

/* ── tentación: nivel 1 no bloqueable por criaturas de mayor fuerza ── */
P.canBlock=function(b,a){if(a){const tp=this.P(a.pl).tempt;if(tp&&tp.bearer===a.uid&&tp.level>=1&&this.stats(b).p>this.stats(a).p)return false;}return B.canBlock.call(this,b,a);};

/* ── boca abajo: habilidad para darle la vuelta ── */
P.abilities=function(c){const out=B.abilities.call(this,c);if(c&&c.faceDown){const m=mech.of(C[c.originalCardId]).faceDown;if(m)return [{kind:'b2',label:'Poner boca arriba · '+m.upLabel,cost:mech.cost(m.up),ops:[{k:'mech',a:'faceUp'}],turnUp:true}];}return out;};

/* ═══ Operaciones ═══ */
const AV={},T2=(a,o)=>Object.assign({k:'mech',a},o||{});
P.op=function(o,ctx){if(o&&o.k==='mech'&&AV[o.a]){if(o.if&&!this.b2If(o.if,ctx))return;return AV[o.a].call(this,o,ctx,ctx.pl,ctx.src&&(this.find(ctx.src.uid)||null),this.find((ctx.targets||[])[0]));}return B.op.call(this,o,ctx);};
const N=(g,n,ctx,def)=>n==null?def:typeof n==='number'?n:g.b2N(n,ctx);
const run=(g,ctx,ops,targets)=>{if(ops&&ops.length)g.b2Run(ctx.pl,ctx.src&&(g.find(ctx.src.uid)||ctx.src),ops,targets==null?ctx.targets:targets,ctx.x,{it:ctx.it,kicked:ctx.kicked});};
AV.tokens=function(o,ctx,pl){const n=N(this,o.n,ctx,1);if(n<=0)return;const made=this.createTokens(pl,o.id,n)||[];const k=N(this,o.counters,ctx,0);
  for(const t of made){if(o.tapped)t.tapped=true;if(o.haste)t.tkw=(t.tkw||[]).concat('haste');if(k)this.addCounters(t,k);if(o.sacAtEnd)t.b2sacEnd=this.s.turn;if(o.attacking&&this.s.phase==='combat'&&this.s.attackers){this.s.attackers.push(t.uid);t.tapped=true;}}};
AV.proliferate=function(o,ctx,pl){let n=0;for(const p of this.s.players)for(const c of p.field){if(c.pl===pl&&(c.counters||0)>0){this.addCounters(c,1);n++;}else if(c.pl!==pl&&(c.counters||0)<0){this.addCounters(c,-1);n++;}if(c.pl===pl&&(c.avGrowth||0)>0){c.avGrowth++;n++;}if(c.pl===pl&&c.avCounters)for(const k of Object.keys(c.avCounters))if(c.avCounters[k]>0){c.avCounters[k]++;n++;}}
  this.log(this.who(pl)+' prolifera ('+n+').');};
AV.returnAtEnd=function(o,ctx,pl){const who=o.w==='self'?ctx.src:ctx.it;if(!who)return;const card=C[who.id];if(!card)return;const owner=this.s.players.findIndex(p=>p.grave.concat(p.exile||[]).some(x=>x.uid===who.uid));if(owner<0)return;(this.s.avReturn||(this.s.avReturn=[])).push({uid:who.uid,owner,turn:this.s.turn,now:true});this.log(card.name+' volverá a la mano en el próximo paso final.');};
AV.blink=function(o,ctx,pl,src,t){if(!t||t.token)return;const owner=t.owner==null?t.pl:t.owner;this.P(t.pl).field=this.P(t.pl).field.filter(x=>x.uid!==t.uid);this.leaveCombat(t.uid);if(this.b2Left)this.b2Left(t,t.pl);const back=this.enter(owner,{uid:t.uid,id:t.originalCardId||t.id,owner},{});if(back&&o.counters)this.addCounters(back,o.counters);this.flush();};
AV.extraCombat=function(o,ctx,pl){if(this.s.active!==pl)return;if(o.combatOnly&&this.s.phase!=='combat'){if(o.untap)for(const c of this.creatures(pl)){c.tapped=false;this.emit({t:'untap',uid:c.uid});}return;}if(o.untap)for(const c of this.creatures(pl)){c.tapped=false;this.emit({t:'untap',uid:c.uid});}if(this.s.phase==='combat'||this.s.phase==='main1'||o.afterMain){this.s.avExtraCombats=(this.s.avExtraCombats||0)+1;this.log('Habrá una fase de combate adicional.');}if(o.afterMain&&this.s.phase==='main2'){this.s.avExtraCombats--;this.s.phase='main1';this.log('Se añade un combate y otra fase principal.');}};
AV.untapAll=function(o,ctx,pl){const list=o.which==='attacked'?this.s.players.flatMap(p=>p.field).filter(c=>c.avAttackTurn===this.s.turn):this.creatures(pl);for(const c of list){c.tapped=false;this.emit({t:'untap',uid:c.uid});}};
AV.untapLands=function(o,ctx,pl){for(const c of this.lands(pl)){c.tapped=false;this.emit({t:'untap',uid:c.uid});}};
AV.winGame=function(o,ctx,pl){if(this.s.winner!==null)return;this.log(this.who(pl)+' gana la partida.');this.s.winner=pl;this.emit({t:'win',pl});};
AV.speed=function(o,ctx,pl){const p=this.P(pl);if(!(p.speed>0))p.speed=1;};
AV.addMana=function(o,ctx,pl){
 const p=this.P(pl),pool=p.manaPool||(p.manaPool={});
 if(o.keep){
   p.retainedMana ||= {};
   p.keepPool=this.s.turn;
   for(const e of o.colors)p.retainedMana[e]=(p.retainedMana[e]||0)+1;
 }
 for(const e of o.colors)pool[e]=(pool[e]||0)+1;
 this.log(this.who(pl)+' agrega '+o.colors+'.');
};
AV.permKw=function(o,ctx,pl,src){const c=o.w==='t'?this.find((ctx.targets||[])[0]):src;if(c)c.permKw=[...new Set((c.permKw||[]).concat(o.kw))];};
AV.drawDiscard=function(o,ctx,pl){this.draw(pl,o.n||1);if(this.s.winner===null&&this.P(pl).hand.length){const then=(o.d||1)>1?[T2('drawDiscardRest',{d:(o.d||1)-1})].concat(o.then||[]):(o.then||[]);this.ask(pl,'Descartar','Descarta una carta.',{kind:'av_discard',c:this.b2Ctx(ctx),then,ifNonland:o.ifNonland||[]},this.P(pl).hand.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'&&this.lands(pl).length>=5?8:0)-mv(c.id)})));}};
AV.transform=function(o,ctx,pl,src){const me=o.w==='t'?this.find((ctx.targets||[])[0]):src;if(!me)return;const front=me.originalCardId||me.id,back=front+'__b';if(!C[back]||me.id===back)return;me.originalCardId=front;me.id=back;this.log(C[front].name+' se transforma.');this.emit({t:'transform',uid:me.uid,id:back});};
AV.enterTransformed=function(o,ctx,pl){const g=this.P(pl).grave,k=g.findIndex(x=>x.uid===(ctx.src&&ctx.src.uid));if(k<0)return;const card=g.splice(k,1)[0],back=card.id+'__b';const c=this.enter(pl,{uid:card.uid,id:C[back]?back:card.id,owner:pl},{});if(c&&C[back]){c.originalCardId=card.id;}this.log(C[card.id].name+' vuelve transformada.');};
AV.faceUp=function(o,ctx,pl,src){if(!src||!src.faceDown)return;src.faceDown=false;src.id=src.originalCardId;delete src.originalCardId;const m=mech.of(C[src.id]).faceDown||{};this.log(C[src.id].name+' se pone boca arriba.');if(m.onUp)run(this,Object.assign({},ctx,{src}),m.onUp,[]);};
AV.tempt=function(o,ctx,pl){const p=this.P(pl),tp=p.tempt||(p.tempt={level:0,bearer:null});tp.level=Math.min(4,tp.level+1);this.log('La tentación de '+this.who(pl)+' llega al nivel '+tp.level+'.');const cs=this.creatures(pl);
  if(cs.length)this.ask(pl,'Tentación · portadora','Elige la criatura que porta la tentación (nivel '+tp.level+').',{kind:'av_tempt'},cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:this.stats(c).p+(c.uid===tp.bearer?1:0)})));};
AV.distribute=function(o,ctx,pl,src){const n=N(this,o.n,ctx,0);if(n<=0)return;this.avDistribute(pl,{left:n,src:src&&src.uid});};
P.avDistribute=function(pl,a){const list=this.s.players.flatMap(p=>this.creatures(p===this.P(pl)?pl:1-pl)).filter(c=>c.uid!==a.src);if(!list.length||a.left<=0)return;this.ask(pl,'Repartir contadores','Quedan '+a.left+' contadores +1/+1 por repartir.',{kind:'av_dist',a},list.map(c=>({label:C[c.id].name+(c.pl===pl?'':' (rival)'),id:c.id,value:c.uid,score:c.pl===pl?5+this.stats(c).p:-5})).concat([{label:'Terminar',value:null,score:0}]));};
AV.revealUntilLand=function(o,ctx,pl){const i=o.w==='self'?pl:1-pl,p=this.P(i),got=[],cap=this.s.rush?4:999;while(p.lib.length&&got.length<cap){const c=p.lib.shift();got.push(c);if(C[c.id].type==='land')break;}p.grave.push(...got);if(got.length)this.emit({t:'mill',pl:i,ids:got.map(c=>c.id)});};
AV.revealUntilCreatures=function(o,ctx,pl){const n=N(this,o.n,ctx,0),p=this.P(pl),cre=[],rest=[];while(p.lib.length&&cre.length<n){const c=p.lib.shift();(C[c.id].type==='creature'?cre:rest).push(c);}p.grave.push(...cre);this.shuffle(rest);p.lib.push(...rest);if(cre.length)this.emit({t:'mill',pl,ids:cre.map(c=>c.id)});};
AV.impulseFrom=function(o,ctx,pl){const i=o.w==='self'?pl:1-pl,n=N(this,o.n,ctx,1),p=this.P(i);for(let k=0;k<n&&p.lib.length;k++){const c=p.lib.shift();c.playPl=pl;c.playUntil=this.s.turn+2;c.owner=c.owner==null?i:c.owner;p.exile=p.exile||[];p.exile.push(c);this.emit({t:'exile',pl:i,uid:c.uid,id:c.id});}this.log(this.who(pl)+' exilia '+n+' carta(s) que puede jugar.');};
AV.twoPiles=function(o,ctx,pl){const p=this.P(pl),cards=p.lib.splice(0,o.n||4);if(!cards.length)return;const val=c=>mv(c.id)+(C[c.id].type==='land'?-1:0);const sorted=cards.slice().sort((a,b)=>val(b)-val(a));const A=[sorted[0]],Bp=sorted.slice(1);
  this.emit({t:'reveal',pl,ids:cards.map(c=>c.id),reason:'piles'});this.ask(pl,'Dos montones','El oponente separó: A = '+A.map(c=>C[c.id].name).join(', ')+' · B = '+(Bp.map(c=>C[c.id].name).join(', ')||'nada')+'. El elegido va a tu mano y el otro al cementerio.',{kind:'av_piles',A,B:Bp,then:o.then||[],c:this.b2Ctx(ctx)},[{label:'Montón A ('+A.length+')',value:'A',score:A.reduce((s,c)=>s+val(c),0)},{label:'Montón B ('+Bp.length+')',value:'B',score:Bp.reduce((s,c)=>s+val(c),0)}]);};
AV.lookCreaturePut=function(o,ctx,pl){const p=this.P(pl),cards=p.lib.splice(0,o.n||6);if(!cards.length)return;this.emit({t:'reveal',pl,ids:cards.map(c=>c.id),reason:'look'});const ch=[];cards.forEach((c,k)=>{if(C[c.id].type!=='creature')return;if(mv(c.id)<=(o.maxMv||2))ch.push({label:'Al campo con prisa · '+C[c.id].name,id:c.id,value:{k,field:true},score:mv(c.id)+5});ch.push({label:'A la mano · '+C[c.id].name,id:c.id,value:{k,field:false},score:mv(c.id)+1});});
  ch.push({label:'Ninguna',value:null,score:0});this.ask(pl,'Mira seis','Puedes revelar una criatura.',{kind:'av_lookput',cards},ch);};
AV.returnLands=function(o,ctx,pl){const p=this.P(pl),ls=p.grave.filter(c=>C[c.id].type==='land');p.grave=p.grave.filter(c=>C[c.id].type!=='land');for(const l of ls)this.enter(pl,l,{tapped:true});};
AV.graveToHand=function(o,ctx,pl){const p=this.P(pl),list=p.grave.filter(c=>!o.f||this.filterMatch(o.f,C[c.id],pl));if(!list.length)return;this.ask(pl,'Recuperar','Elige hasta '+(o.n||1)+' carta(s) de tu cementerio.',{kind:'av_g2h',left:o.n||1,f:o.f||null,field:o.field||null},list.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})).concat([{label:'Terminar',value:null,score:0}]));};
AV.reanimAny=function(o,ctx,pl){const list=this.s.players.flatMap((p,i)=>p.grave.filter(c=>C[c.id].type==='creature').map(c=>({c,i})));if(!list.length)return;this.ask(pl,'Reanimar','Elige una carta de criatura de cualquier cementerio para ponerla bajo tu control.',{kind:'av_reanim'},list.map(x=>({label:C[x.c.id].name+(x.i===pl?'':' (rival)'),id:x.c.id,value:x.c.uid,score:mv(x.c.id)})));};
AV.exileGraveThen=function(o,ctx,pl){const list=this.s.players.flatMap((p,i)=>p.grave.filter(c=>!o.f||this.filterMatch(o.f,C[c.id],i)).map(c=>({c,i})));if(!list.length){if(o.always)run(this,ctx,o.always,[]);return;}this.ask(pl,'Exiliar del cementerio','Elige una carta de un cementerio.',{kind:'av_exg',c:this.b2Ctx(ctx),o},list.map(x=>({label:C[x.c.id].name+(x.i===pl?'':' (rival)'),id:x.c.id,value:x.c.uid,score:(x.i===pl?0:5)+(C[x.c.id].type==='creature'?3:0)})).concat(o.optional?[{label:'Ninguna',value:null,score:0}]:[]));};
AV.millElse=function(o,ctx,pl){const p=this.P(pl),cards=this.millCards?this.millCards(pl,o.n||3):p.lib.splice(0,o.n||3);if(!this.millCards){p.grave.push(...cards);if(cards.length)this.emit({t:'mill',pl,ids:cards.map(c=>c.id)});}const ok=cards.filter(c=>this.filterMatch(o.f,C[c.id],pl));if(!ok.length){run(this,ctx,o.else||[],[]);return;}this.ask(pl,'Recuperar','Puedes llevar a tu mano una de las cartas molidas.',{kind:'av_millelse',c:this.b2Ctx(ctx),o},ok.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)+3})).concat([{label:'Ninguna',value:null,score:1}]));};
AV.payOptional=function(o,ctx,pl){const k=mech.cost(o.cost);if(this.payment(pl,k)===null)return;this.ask(pl,o.label||'Pagar','¿Pagar '+mech.costText(k)+'?',{kind:'av_pay',c:this.b2Ctx(ctx),o},[{label:'Pagar '+mech.costText(k),value:true,score:o.score||5},{label:'No pagar',value:false,score:1}]);};
AV.copyTarget=function(o,ctx,pl,src,t){const ts=(ctx.targets||[]).map(u=>this.find(u)).filter(Boolean);const n=N(this,o.n,ctx,1);for(const x of ts){const made=this.copyTokens(pl,{id:x.originalCardId||x.id},n)||[];if(o.zombie)for(const m of made){m.extraTypes=['Zombi'];m.baseUntil=null;m.avBase={p:4,t:4};}}};
AV.zombieCopy=function(o,ctx,pl){const list=this.s.players.flatMap((p,i)=>p.grave.filter(c=>C[c.id].type==='creature').map(c=>({c,i})));if(!list.length)return;this.ask(pl,'Exiliar y copiar','Elige una carta de criatura de un cementerio.',{kind:'av_zcopy'},list.map(x=>({label:C[x.c.id].name+(x.i===pl?'':' (rival)'),id:x.c.id,value:x.c.uid,score:mv(x.c.id)})));};
AV.growth=function(o,ctx,pl,src){if(src)src.avGrowth=(src.avGrowth||0)+N(this,o.n,ctx,1);};
AV.invasion=function(o,ctx,pl,src){if(src){src.avCounters=src.avCounters||{};src.avCounters[o.kind]=(src.avCounters[o.kind]||0)+(o.n||1);}};
AV.kindTokens=function(o,ctx,pl,src){const n=src&&src.avCounters?(src.avCounters[o.kind]||0):0;AV.tokens.call(this,Object.assign({},o,{n:o.perCounter?n:(o.n||1),counters:o.counterPer?n:o.counters}),ctx,pl);};
AV.exileFromGraveCost=function(o,ctx,pl,src,t){const p=this.P(pl),n=t?Math.min(p.grave.length,Math.max(1,this.stats(t).t)):0;if(!t||!n)return;const take=p.grave.splice(0,n);p.exile.push(...take);t.tp-=n;t.tt-=n;this.emit({t:'pump',uid:t.uid,p:-n,tt:-n});this.log('Exilia '+n+' cartas del cementerio: −'+n+'/−'+n+'.');};
AV.becomeCopyOf=function(o,ctx,pl,src,t){if(!src||!t)return;src.avBorrow={id:t.originalCardId||t.id,until:this.s.turn+2};this.log(C[src.id].name+' copia '+C[t.id].name+' hasta tu próximo turno.');};
AV.lifeFromToughness=function(o,ctx,pl,src,t){if(t)this.gain(pl,Math.max(0,this.stats(t).t));};
AV.reanimTarget=function(o,ctx,pl){const g=this.P(pl).grave.filter(c=>C[c.id].type==='creature');if(!g.length)return;this.ask(pl,'Reanimar','Elige una criatura de tu cementerio.',{kind:'av_reanimown',gain:!!o.gain},g.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})));};
MR.AV_OPS=AV;

/* ═══ Decisiones ═══ */
P.chooseExtra=function(index,inner){const q=this.s.pending;if(!q||q.type!=='choice'||!String(q.action.kind).startsWith('av_'))return B.chooseExtra.call(this,index,inner);const ch=q.choices[index];if(!ch||ch.disabled)return false;
  const a=q.action,v=ch.value,pl=q.pl,p=this.P(pl);this.s.pending=null;
  switch(a.kind){
  case 'av_discard':{if(v==null)break;const k=p.hand.findIndex(c=>c.uid===v);if(k>=0){const c=p.hand.splice(k,1)[0];p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});if(C[c.id].type!=='land')this.b2Continue(a.c,a.ifNonland,[]);}this.b2Continue(a.c,a.then,[]);break;}
  case 'av_tempt':{const tp=p.tempt;tp.bearer=v;const c=this.find(v);if(c)this.log(C[c.id].name+' porta la tentación.');break;}
  case 'av_dist':{if(v==null)break;const c=this.find(v);if(c)this.addCounters(c,1);a.a.left--;this.avDistribute(pl,a.a);break;}
  case 'av_piles':{const take=v==='A'?a.A:a.B,rest=v==='A'?a.B:a.A;for(const c of take){p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id});}p.grave.push(...rest);this.b2Continue(a.c,a.then,[]);break;}
  case 'av_lookput':{let took=null;if(v){took=a.cards.splice(v.k,1)[0];if(v.field){const c=this.enter(pl,took,{});if(c)c.tkw=(c.tkw||[]).concat('haste');}else{p.hand.push(took);this.emit({t:'draw',pl,uid:took.uid,id:took.id});}}this.shuffle(a.cards);p.lib.push(...a.cards);break;}
  case 'av_g2h':{if(v==null)break;const k=p.grave.findIndex(c=>c.uid===v);if(k<0)break;const c=p.grave.splice(k,1)[0];
    if(a.field&&mv(c.id)<=a.field.maxMv&&C[c.id].type==='creature'){this.enter(pl,c,{});a.field=null;}else{p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});}
    a.left--;if(a.left>0){const list=p.grave.filter(x=>!a.f||this.filterMatch(a.f,C[x.id],pl));if(list.length){this.ask(pl,'Recuperar','Puedes elegir otra.',a,list.map(x=>({label:C[x.id].name+(a.field&&mv(x.id)<=a.field.maxMv?' (puede ir al campo)':''),id:x.id,value:x.uid,score:mv(x.id)})).concat([{label:'Terminar',value:null,score:0}]));return true;}}break;}
  case 'av_reanim':{for(const pp of this.s.players){const k=pp.grave.findIndex(c=>c.uid===v);if(k>=0){const c=pp.grave.splice(k,1)[0];this.enter(pl,c,{});break;}}break;}
  case 'av_reanimown':{const k=p.grave.findIndex(c=>c.uid===v);if(k>=0){const c=p.grave.splice(k,1)[0];const e=this.enter(pl,c,{});if(e&&a.gain)this.gain(pl,Math.max(0,this.stats(e).t));}break;}
  case 'av_exg':{let card=null,from=null;if(v!=null)for(let i=0;i<2;i++){const k=this.P(i).grave.findIndex(c=>c.uid===v);if(k>=0){card=this.P(i).grave.splice(k,1)[0];from=i;this.P(i).exile.push(card);this.emit({t:'exile',pl:i,uid:card.uid,id:card.id});break;}}
    if(card){if(a.o.link){const me=a.c.src&&this.find(a.c.src.uid);if(me)(me.avExiled||(me.avExiled=[])).push(card.id);}if(C[card.id].type==='creature')this.b2Continue(a.c,a.o.ifCreature||[],[]);this.b2Continue(a.c,a.o.then||[],[]);}
    this.b2Continue(a.c,a.o.always||[],[]);break;}
  case 'av_millelse':{if(v==null){this.b2Continue(a.c,a.o.else||[],[]);break;}const k=p.grave.findIndex(c=>c.uid===v);if(k>=0){const c=p.grave.splice(k,1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});}break;}
  case 'av_pay':{if(v&&this.pay(pl,mech.cost(a.o.cost)))this.b2Continue(a.c,a.o.then||[],null);else this.b2Continue(a.c,a.o.else||[],null);break;}
  case 'av_zcopy':{for(let i=0;i<2;i++){const k=this.P(i).grave.findIndex(c=>c.uid===v);if(k>=0){const card=this.P(i).grave.splice(k,1)[0];this.P(i).exile.push(card);const made=this.copyTokens(pl,{id:card.id},1)||[];for(const m of made){m.extraTypes=['Zombi'];m.avBase={p:4,t:4};}break;}}break;}
  }
  this.flush();if(!inner)this.continueAfterChoice();return true;};

/* Base 4/4 de las copias Zombi (Dios A/N 12). */
const S2=P.stats;P.stats=function(c){const s=S2.call(this,c);if(c&&c.avBase){const d=C[c.id];s.p+=c.avBase.p-(d.p||0);s.t+=c.avBase.t-(d.t||0);}return s;};

/* Copia hasta tu próximo turno (A/V 01): toma prestadas las habilidades y el maná del permanente copiado. */
const AB=P.abilities;P.abilities=function(c){const out=AB.call(this,c);if(c&&c.avBorrow&&c.avBorrow.until>this.s.turn){const d=C[c.avBorrow.id];for(const a of (fx(d).abilities||[]))out.push(Object.assign({kind:'b2',b2k:900+out.length},copy(a),{cost:mech.cost(a.cost||'')}));for(const a of ((d.col||{}).abilities||[]))out.push(copy(a));}return out;};
const MS=P.manaSources;P.manaSources=function(pl,costObj){const out=MS.call(this,pl,costObj);for(const c of this.P(pl).field){if(!c.avBorrow||c.avBorrow.until<=this.s.turn||c.tapped||(c.sick&&this.isCreature(c)&&!this.kw(c,'haste')))continue;const d=C[c.avBorrow.id];if(d.type==='land'&&d.el&&!out.some(x=>x.uid===c.uid))out.push({uid:c.uid,colors:d.el,card:c});}return out;};

/* objetivos genéricos: cualquier permanente (perm) y tus permanentes (ownPerm), con filtro f opcional */
P.legal=function(pl,d,slot,chosen){const raw=this.specs(d)[slot],sp=typeof raw==='string'?{s:raw}:raw;if(sp&&(sp.s==='perm'||sp.s==='ownPerm')){let l=(sp.s==='ownPerm'?this.P(pl).field:this.s.players.flatMap(p=>p.field)).filter(c=>sp.attachment||c.pl===pl||!this.kw(c,'hexproof'));if(sp.f)l=l.filter(c=>this.filterMatch(sp.f,C[c.id],c.pl,c));return l.map(c=>c.uid).filter(u=>!(chosen||[]).includes(u));}return B.legal.call(this,pl,d,slot,chosen);};
/* contadores +1/+1 recibidos: disparador gotCounters (it.n = cantidad) */
P.addCounters=function(c,n){const before=c.counters||0;const r=B.addCounters.call(this,c,n);const got=(c.counters||0)-before;if(got>0&&this.isCreature(c)&&this.current(c))this.avFire(c.pl,'gotCounters',null,()=>({it:{uid:c.uid,id:c.id,n:got}}));return r;};
/* el próximo instantáneo o conjuro de este turno cuesta X menos */
P.spellCost=function(pl,d,a){const out=B.spellCost.call(this,pl,d,a);const nd=this.P(pl).avNextDiscount;if(nd&&nd.turn===this.s.turn&&isIS(d)&&!a.free)out.g=Math.max(0,out.g-nd.n);return out;};
/* copias hasta fin de turno: vuelven a su carta */
P.cleanup=function(i){for(const p of this.s.players)for(const c of p.field)if(c.avRevertId){c.id=c.avRevertId;delete c.avRevertId;if(c.originalCardId===c.id)delete c.originalCardId;}return B.cleanup.call(this,i);};
/* conversión de cantidades dinámicas antes de cualquier operación {k:'mech'|'b2'} */
const OP2=P.op;P.op=function(o,ctx){if(o&&(o.k==='mech'||o.k==='b2')&&o.n!=null&&typeof o.n!=='number')o=Object.assign({},o,{n:this.b2N(o.n,ctx)});return OP2.call(this,o,ctx);};
AV.drawDiscardRest=function(o,ctx,pl){AV.drawDiscard.call(this,{n:0,d:o.d},ctx,pl);};
/* luchar: elige una criatura propia y otra que no controlas */
AV.fightPick=function(o,ctx,pl){const own=this.creatures(pl),opp=this.creatures(1-pl).filter(c=>!this.kw(c,'hexproof'));if(!own.length||!opp.length)return;this.ask(pl,'Luchar','Elige tu criatura.',{kind:'av_fight1'},own.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:this.stats(c).p})));};
AV.drawN=function(o,ctx,pl){const n=N(this,o.n,ctx,1);if(n>0)this.draw(pl,n);};
AV.ctrEach=function(o,ctx,pl){for(const c of this.creatures(pl))if(!o.f||this.filterMatch(o.f,C[c.id],pl,c))this.addCounters(c,o.n||1);};
AV.selfToHand=function(o,ctx,pl){const p=this.P(pl),k=p.grave.findIndex(x=>x.uid===(ctx.src&&ctx.src.uid));if(k<0)return;const c=p.grave.splice(k,1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});};
AV.untapSelf=function(o,ctx,pl,src){if(src&&src.tapped){src.tapped=false;this.emit({t:'untap',uid:src.uid});}};
AV.exileT=function(o,ctx,pl,src,t){if(t)this.exileFromPlay(t);};
AV.discardOwn=function(o,ctx,pl){const p=this.P(pl),list=p.hand.filter(c=>!o.f||this.filterMatch(o.f,C[c.id],pl));if(!list.length){if(o.always)this.b2Continue(this.b2Ctx(ctx),o.then||[],null);return;}this.ask(pl,'Descartar',o.optional?'Puedes descartar una carta.':'Descarta una carta.',{kind:'av_discard',c:this.b2Ctx(ctx),then:o.then||[],ifNonland:[]},list.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'&&this.lands(pl).length>=5?6:1)-mv(c.id)})).concat(o.optional?[{label:'No descartar',value:null,score:0}]:[]));};
AV.lookKeep=function(o,ctx,pl){const p=this.P(pl),cards=p.lib.splice(0,o.n||3);if(!cards.length)return;this.emit({t:'reveal',pl,ids:cards.map(c=>c.id),reason:'look'});this.ask(pl,'Mira '+cards.length,'Una a tu mano; el resto al cementerio.',{kind:'av_lookkeep',cards},cards.map((c,k)=>({label:'A la mano · '+C[c.id].name,id:c.id,value:k,score:mv(c.id)+(C[c.id].type==='land'&&this.lands(pl).length<5?6:0)})));};
AV.dredge=function(o,ctx,pl){const p=this.P(pl);const avail=p.lib.length+(this.s.rush&&Array.isArray(p.landLib)?p.landLib.length:0);if(avail<(o.n||3))return;const k=p.grave.findIndex(x=>x.uid===(ctx.src&&ctx.src.uid));if(k<0)return;if(this.millCards)this.millCards(pl,o.n||3);else{const cs=p.lib.splice(0,o.n||3);p.grave.push(...cs);this.emit({t:'mill',pl,ids:cs.map(c=>c.id)});}const c=p.grave.splice(p.grave.findIndex(x=>x.uid===ctx.src.uid),1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});p.avSkipDraw=(p.avSkipDraw||0)+1;this.log(this.who(pl)+' draga: no robará la próxima carta.');};
AV.foretell=function(o,ctx,pl){const p=this.P(pl),k=p.grave.findIndex(x=>x.uid===(ctx.src&&ctx.src.uid));if(k<0)return;const c=p.grave.splice(k,1)[0];c.playPl=pl;c.playUntil=1e9;c.playFrom=this.s.turn+1;c.foretoldCost=o.cost;c.faceDownExile=true;p.exile.push(c);this.emit({t:'exile',pl,uid:c.uid,id:c.id});this.log(this.who(pl)+' exilia una carta boca abajo.');};
AV.treasureHits=function(o,ctx,pl){this.P(pl).avTreasureHits={turn:this.s.turn,opp:1-pl};};
AV.nextSpellDiscount=function(o,ctx,pl){this.P(pl).avNextDiscount={turn:this.s.turn,n:N(this,o.n,ctx,1)};};
AV.copyExiled=function(o,ctx,pl,src){if(!src||!(src.avExiled||[]).length)return;const id=src.avExiled.filter(x=>C[x].type==='creature').pop();if(!id)return;src.avRevertId=src.avRevertId||src.id;src.originalCardId=src.originalCardId||src.id;src.id=id;this.log('Se convierte en una copia de '+C[id].name+' hasta el final del turno.');};
AV.edictType=function(o,ctx,pl){const i=o.w==='self'?pl:1-pl,list=this.P(i).field.filter(c=>this.permanentType(c,o.type));if(!list.length)return;this.sacrifice([list.sort((a,b)=>mv(a.id)-mv(b.id))[0]]);};
AV.preventSpellDmg=function(o,ctx,pl){this.P(pl).avPreventSpell=this.s.turn;this.log('Este turno se previene el daño de instantáneos y conjuros a '+this.who(pl)+'.');};
AV.amassOrc=function(o,ctx,pl){const n=N(this,o.n,ctx,0);let army=this.creatures(pl).find(c=>this.hasType(c,'Ejército'));if(!army)army=(this.createTokens(pl,'b3t_army_orc',1)||[])[0];if(army){if(n)this.addCounters(army,n);army.extraTypes=[...new Set((army.extraTypes||[]).concat('Orco'))];}};
const CE=P.chooseExtra;P.chooseExtra=function(index,inner){const q=this.s.pending;if(q&&q.type==='choice'&&(q.action.kind==='av_fight1'||q.action.kind==='av_fight2')){const ch=q.choices[index];if(!ch)return false;const pl=q.pl;this.s.pending=null;
    if(q.action.kind==='av_fight1'){const mine=ch.value,opp=this.creatures(1-pl).filter(c=>!this.kw(c,'hexproof'));this.ask(pl,'Luchar','Elige la criatura rival.',{kind:'av_fight2',mine},opp.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:-this.stats(c).t})));return true;}
    const a=this.find(q.action.mine),b=this.find(ch.value);if(a&&b){const pa=Math.max(0,this.stats(a).p),pb=Math.max(0,this.stats(b).p);this.emit({t:'strikes',hits:[{from:a.uid,to:b.uid,n:pa},{from:b.uid,to:a.uid,n:pb}]});this.hurt(b,pa,this.kw(a,'deathtouch'),pl,a);this.hurt(a,pb,this.kw(b,'deathtouch'),b.pl,b);}this.flush();return true;}if(q&&q.type==='choice'&&q.action.kind==='av_lookkeep'){const ch=q.choices[index];if(!ch)return false;const p=this.P(q.pl);this.s.pending=null;const took=q.action.cards.splice(ch.value,1)[0];p.hand.push(took);this.emit({t:'draw',pl:q.pl,uid:took.uid,id:took.id});p.grave.push(...q.action.cards);this.flush();return true;}return CE.call(this,index,inner);};
/* daño de instantáneos y conjuros prevenido este turno (Blanco Verde 03) */
const HT=P.hurt,DP=P.damageToPlayer;
P.damageToPlayer=function(pl,n,from,source){if(this.P(pl).avPreventSpell===this.s.turn&&source&&C[source.id]&&isIS(C[source.id]))return 0;return DP.call(this,pl,n,from,source);};
P.hurt=function(c,n,dt,pl,source){if(c&&this.P(c.pl).avPreventSpell===this.s.turn&&source&&C[source.id]&&isIS(C[source.id]))return 0;return HT.call(this,c,n,dt,pl,source);};

/* cartas predichas: se pueden lanzar desde el exilio por su coste reducido a partir del turno indicado */
const CX=P.canExternal;P.canExternal=function(pl,uid,zone){if(zone==='exile'){const c=(this.P(pl).exile||[]).find(x=>x.uid===uid);if(c&&c.foretoldCost){if(c.playPl!==pl||(c.playFrom!=null&&c.playFrom>this.s.turn))return false;const d=C[c.id];if(!(d.type==='instant'||(d.kw||[]).includes('flash')?this.canInstant(pl):this.canAct(pl)))return false;return this.payment(pl,this.spellCost(pl,d,{zone:'exile',card:c,targets:[]}))!==null;}}return CX.call(this,pl,uid,zone);};
/* ═══ Mecánicas genéricas introducidas con C1 ═══
 * Disparadores nuevos: discard (descartas; f filtra la carta; batch:true una vez por evento), connives (una criatura tuya
 * confabula; it = ella), creatureDies (muere una criatura; any:true de cualquier jugador; other; it con su última fuerza),
 * castFromGrave, castNotFromHand, landNotFromHand, abilityTarget (una habilidad tuya hace objetivo), commanderGrave (desde
 * el cementerio: tu comandante entra o ataca).
 * Datos: mech.discardCast:{cost} (lanzar desde el cementerio si se descartó este turno), mech.saga:[[ops]…],
 * mech.plan:{at, ops} (umbral de contadores de plan), mech.static:{conniveExtraDraw, graveSpellDiscount, graveCastAll,
 * miracle0, handMax, selfKwIf:[{kw,f}]} y anthems con opp:true (afectan a las criaturas rivales).
 * Contadores de finalidad (c.finality): la criatura se exilia en lugar de morir. */
const TODAY=g=>g.s.turn;
const discKey=(g,pl)=>pl+':'+TODAY(g);
P.avDiscardedThisTurn=function(pl,uid){const d=(this.s.avDiscUids||{})[discKey(this,pl)]||[];return uid==null?d.length>0:d.includes(uid);};
const EM2=P.emit;P.emit=function(e){const r=EM2.call(this,e);
  if(e.t==='discard'&&e.pl!=null){const pl=e.pl,k=discKey(this,pl),m=this.s.avDiscUids||(this.s.avDiscUids={});(m[k]=m[k]||[]).push(e.uid);const d=C[e.id],land=d&&d.type==='land';
    /* permiso de lanzar desde el cementerio si se descartó este turno */
    const own=fx(d).discardCast,all=OWN(this,pl).some(s=>st(s.d).graveCastAll)&&!land;
    if(own||all||(d&&fx(d).landFromGrave)){const p=this.P(pl);p.gravePermissions=p.gravePermissions||{};p.gravePermissions[e.uid]={turn:TODAY(this),flashback:false,cost:own?own.cost:null,land:!!fx(d).landFromGrave};}
    for(const s of OWN(this,pl))eachTrigger(s.d,'discard',(t,i)=>{if(!levelOK(s,t))return;if(t.f&&!this.filterMatch(t.f,d,pl))return;if(t.batch&&this.q.some(x=>x.avBatch===s.c.uid+':'+i))return;if(t.once&&!this.avOnce(s,i))return;this.q.push({pl,src:s.c,ops:t.ops,it:{uid:e.uid,id:e.id,land},name:s.d.name,avBatch:t.batch?s.c.uid+':'+i:undefined});});}
  return r;};
/* confabular: roba (y una carta adicional si una fuente lo indica), descarta; si no era tierra, contador +1/+1 */
AV.connive=function(o,ctx,pl,src,t){const who=o.w==='t'?t:o.w==='it'?(ctx.it&&this.find(ctx.it.uid)):src;if(!who||!this.current(who))return;const extra=OWN(this,who.pl).filter(s=>st(s.d).conniveExtraDraw).length?1:0;
  this.draw(who.pl,1+extra);if(this.s.winner!==null)return;const p=this.P(who.pl);if(!p.hand.length){this.avConnived(who);return;}
  this.ask(who.pl,C[who.id].name+' confabula','Descarta una carta. Si no es tierra, recibe un contador +1/+1.',{kind:'av_connive',uid:who.uid},p.hand.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'&&this.lands(who.pl).length>=5?6:0)-mv(c.id)+(C[c.id].type!=='land'?2:0)})));};
P.avConnived=function(c){this.avFire(c.pl,'connives',null,()=>({it:{uid:c.uid,id:c.id}}));};
AV.rummage=function(o,ctx,pl){const p=this.P(pl);if(!p.hand.length)return;this.ask(pl,'Descartar para robar','Puedes descartar una carta; si lo haces, robas una.',{kind:'av_rummage',draw:o.draw==null?1:o.draw,then:o.then||[],c:this.b2Ctx(ctx)},p.hand.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'&&this.lands(pl).length>=5?6:1)-mv(c.id)})).concat(o.mandatory?[]:[{label:'No descartar',value:null,score:2}]));};
AV.discardRandom=function(o,ctx,pl){const p=this.P(pl);if(!p.hand.length)return;const c=p.hand.splice(Math.floor(this.random()*p.hand.length),1)[0];p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});};
AV.discardHandDraw=function(o,ctx,pl){const p=this.P(pl);for(const c of p.hand.splice(0)){p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});}this.draw(pl,o.n||7);};
AV.drawPerDiscards=function(o,ctx,pl){const n=((this.s.avDiscUids||{})[discKey(this,pl)]||[]).length;if(n>0)this.draw(pl,n);};
AV.drawUpTo=function(o,ctx,pl){const n=(o.n||8)-this.P(pl).hand.length;if(n>0)this.draw(pl,n);};
/* Saga y Plan */
AV.plan=function(o,ctx,pl,src){if(!src||!this.current(src))return;const m=mech.of(C[src.id]).plan||fx(C[src.id]).plan;src.avCounters=src.avCounters||{};const before=src.avCounters.plan||0;src.avCounters.plan=before+(o.n||1);this.log(C[src.id].name+': '+src.avCounters.plan+' contador(es) de plan.');
  if(m&&before<m.at&&src.avCounters.plan>=m.at){const info={uid:src.uid,id:src.id};this.sacrifice([src]);if(!this.find(src.uid))this.q.push({pl,src:info,ops:m.ops,name:C[info.id].name+' · plan cumplido'});}};
P.avSagaChapter=function(c){const ch=fx(C[c.id]).saga;if(!ch)return;c.avCounters=c.avCounters||{};const n=(c.avCounters.chapter||0)+1;c.avCounters.chapter=n;if(!ch[n-1])return;const ops=ch[n-1].concat(n>=ch.length?[{k:'mech',a:'sagaEnd'}]:[]);this.q.push({pl:c.pl,src:c,ops,name:C[c.id].name+' · capítulo '+['','I','II','III','IV'][n]});};
AV.sagaEnd=function(o,ctx,pl,src){if(src&&this.current(src))this.sacrifice([src]);};
/* reanimar con opciones: filtro, contadores, finalidad, girada y atacando, debe atacar y se sacrifica al hacer daño */
AV.reanimate=function(o,ctx,pl){const g=this.P(pl).grave.filter(c=>C[c.id].type==='creature'&&(!o.f||this.filterMatch(o.f,C[c.id],pl)));if(!g.length)return;this.ask(pl,'Reanimar','Elige una criatura de tu cementerio.',{kind:'av_reanim2',o},g.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})));};
AV.searchToHand=function(o,ctx,pl){const p=this.P(pl),list=p.lib.filter(c=>!o.f||this.filterMatch(o.f,C[c.id],pl));if(!list.length){this.shuffle(p.lib);this.b2Continue(this.b2Ctx(ctx),o.then||[],null);return;}const pick=o.f&&o.f.basic?(()=>{const need=this.colorNeeds(pl);return list.slice().sort((a,b)=>(need[C[b.id].el]||0)-(need[C[a.id].el]||0))[0];})():null;
  if(pick){p.lib=p.lib.filter(x=>x!==pick);p.hand.push(pick);this.emit({t:'draw',pl,uid:pick.uid,id:pick.id});this.shuffle(p.lib);this.b2Continue(this.b2Ctx(ctx),o.then||[],null);return;}
  this.ask(pl,'Buscar','Elige una carta de tu biblioteca para tu mano.',{kind:'av_search',then:o.then||[],c:this.b2Ctx(ctx)},[...new Map(list.map(c=>[c.id,c])).values()].slice(0,40).map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})));};
/* exiliar y lanzar gratis (Planes de C1) */
AV.castFreeFrom=function(o,ctx,pl){const i=o.from==='oppTop'?1-pl:pl,p=this.P(i),cards=p.lib.splice(0,o.n||4);if(!cards.length)return;for(const c of cards){c.owner=c.owner==null?i:c.owner;}this.P(pl).exile.push(...cards);this.emit({t:'reveal',pl:i,ids:cards.map(c=>c.id),reason:'exile'});this.avCastFree(pl,{uids:cards.map(c=>c.uid),left:o.max||1,restToHand:!!o.restToHand});};
P.avCastFree=function(pl,a){const p=this.P(pl),list=p.exile.filter(c=>a.uids.includes(c.uid)&&C[c.id].type!=='land');if(a.left<=0||!list.length){if(a.restToHand)for(const c of p.exile.filter(c=>a.uids.includes(c.uid))){p.exile=p.exile.filter(x=>x!==c);p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id});}return;}
  this.ask(pl,'Lanzar gratis','Puedes lanzar sin pagar su coste de maná (quedan '+a.left+').',{kind:'av_castfree',a},list.map(c=>({label:'Lanzar '+C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)+1})).concat([{label:'Terminar',value:null,score:0}]));};
/* suspender: exilia hasta una carta que no sea tierra, con dos contadores de tiempo */
AV.suspendTop=function(o,ctx,pl){const p=this.P(pl),got=[];let card=null;while(p.lib.length){const c=p.lib.shift();if(C[c.id].type!=='land'){card=c;break;}got.push(c);}p.exile.push(...got);if(card){card.avTime=o.n||2;card.owner=card.owner==null?pl:card.owner;p.exile.push(card);this.log(C[card.id].name+' queda suspendida ('+card.avTime+').');}};
const FST=P.finishStartTurn;P.finishStartTurn=function(i){if(this.s.avSuspend!==this.s.turn){this.s.avSuspend=this.s.turn;const p=this.P(i);for(const c of (p.exile||[]).filter(x=>x.avTime>0)){c.avTime--;if(c.avTime===0){delete c.avTime;this.q.push({pl:i,src:{uid:c.uid,id:c.id},ops:[{k:'mech',a:'castSuspended',uid:c.uid}],name:C[c.id].name+' · suspender'});}}}return FST.call(this,i);};
AV.castSuspended=function(o,ctx,pl){const p=this.P(pl),c=p.exile.find(x=>x.uid===o.uid);if(!c)return;const d=C[c.id];if(d.type==='creature')c.avHasteOnEnter=true;this.launch(pl,{card:c,zone:'exile',free:true,targets:[]});};
/* robar el control hasta fin de turno (enderezar, prisa, tipo adicional) */
AV.stealEot=function(o,ctx,pl,src,t){if(!t||t.pl===pl)return;const from=t.pl;this.P(from).field=this.P(from).field.filter(x=>x!==t);this.leaveCombat(t.uid);t.pl=pl;t.tapped=false;t.sick=false;this.P(pl).field.push(t);t.tkw=(t.tkw||[]).concat('haste');if(o.type)t.extraTypes=[...new Set((t.extraTypes||[]).concat(o.type))];(this.s.avStealBack||(this.s.avStealBack=[])).push({uid:t.uid,pl:from,type:o.type||null});this.emit({t:'control',pl,uid:t.uid,id:t.id});this.log(this.who(pl)+' gana el control de '+C[t.id].name+' hasta fin de turno.');};
AV.edictNontoken=function(o,ctx,pl){const cs=this.creatures(1-pl).filter(c=>!c.token);if(!cs.length)return;this.sacrifice([cs.slice().sort((a,b)=>(this.stats(a).p+this.stats(a).t)-(this.stats(b).p+this.stats(b).t))[0]]);};
AV.oppSacArtifactTreasure=function(o,ctx,pl){const arts=this.P(1-pl).field.filter(c=>this.permanentType(c,'artifact'));if(arts.length)this.sacrifice([arts.sort((a,b)=>mv(a.id)-mv(b.id))[0]]);this.makeTokens(pl,'treasure',1);};
/* copias de fichas atacando: no legendarias, con tipos extra, exiliadas o sacrificadas al próximo paso final */
AV.copyAttacking=function(o,ctx,pl,src,t){const base=o.w==='t'?t:src;if(!base)return;const n=this.b2N(o.n==null?1:o.n,ctx);if(n<=0)return;const made=this.copyTokens(pl,{id:base.originalCardId||base.id},n)||[];for(const m of made){m.notLegendary=true;m.tapped=true;if(o.types)m.extraTypes=[...new Set((m.extraTypes||[]).concat(o.types))];if(this.s.phase==='combat'&&this.s.attackers)this.s.attackers.push(m.uid);if(o.exileAtEnd)m.avExileEnd=this.s.turn;else m.b2sacEnd=this.s.turn;}};
/* volver del cementerio con prisa y exiliar al final (C1 092) */
AV.returnHasteExile=function(o,ctx,pl){const p=this.P(pl),k=p.grave.findIndex(x=>x.uid===(ctx.src&&ctx.src.uid));if(k<0)return;const card=p.grave.splice(k,1)[0];const c=this.enter(pl,card,{});if(c){c.tkw=(c.tkw||[]).concat('haste');c.avExileEnd=this.s.turn;c.avExileOnLeave=true;}};
AV.landFromGrave=function(o,ctx,pl){const p=this.P(pl),k=p.grave.findIndex(x=>x.uid===(ctx.src&&ctx.src.uid));if(k<0||p.landPlayed)return;const card=p.grave.splice(k,1)[0];p.landPlayed=true;this.enter(pl,card,{fromGrave:true});this.avFire(pl,'landNotFromHand');};
AV.heroReturn=function(o,ctx,pl){if(!ctx.it||ctx.it.token)return;for(let i=0;i<2;i++){const g=this.P(i).grave,k=g.findIndex(x=>x.uid===ctx.it.uid);if(k<0)continue;const card=g.splice(k,1)[0];const c=this.enter(i,card,{});if(c){c.finality=true;c.extraTypes=[...new Set((c.extraTypes||[]).concat('Héroe'))];this.log(C[c.id].name+' vuelve con un contador de finalidad.');}break;}};
AV.mindslave=function(o,ctx,pl){this.P(1-pl).avControlledTurn=true;this.log(this.who(1-pl)+' perderá su próximo turno bajo tu control (sin atacar ni lanzar hechizos).');};
AV.copyArtifactAbility=function(o,ctx,pl){this.P(pl).avCopyArtifact=this.s.turn;this.log('La próxima habilidad de un artefacto tuyo este turno se copia.');};
AV.castGraveFiltered=function(o,ctx,pl,src){const me=src&&this.current(src);const max=me?this.stats(me).p:0;const list=this.P(pl).grave.filter(c=>isIS(C[c.id])&&mv(c.id)<=max);if(!list.length)return;this.ask(pl,'Lanzar desde el cementerio','Puedes lanzar un instantáneo o conjuro pagando su coste; luego se exilia.',{kind:'av_castgrave',src:me&&me.uid},list.map(c=>({label:'Lanzar '+C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)+1})).concat([{label:'No lanzar',value:null,score:0}]));};
/* pagar o no (con ganancia de opciones): elige opción y paga en la resolución */
const CE2=P.chooseExtra;P.chooseExtra=function(index,inner){const q=this.s.pending;if(!q||q.type!=='choice'||!['av_connive','av_rummage','av_reanim2','av_search','av_castfree','av_castgrave'].includes(q.action.kind))return CE2.call(this,index,inner);const ch=q.choices[index];if(!ch||ch.disabled)return false;
  const a=q.action,v=ch.value,pl=q.pl,p=this.P(pl);this.s.pending=null;
  switch(a.kind){
  case 'av_connive':{const k=p.hand.findIndex(c=>c.uid===v);const who=this.find(a.uid);if(k>=0){const c=p.hand.splice(k,1)[0];p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});if(C[c.id].type!=='land'&&who)this.addCounters(who,1);}if(who)this.avConnived(who);break;}
  case 'av_rummage':{if(v==null)break;const k=p.hand.findIndex(c=>c.uid===v);if(k>=0){const c=p.hand.splice(k,1)[0];p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});if(a.draw)this.draw(pl,a.draw);this.b2Continue(a.c,a.then,[]);}break;}
  case 'av_reanim2':{const k=p.grave.findIndex(c=>c.uid===v);if(k<0)break;const card=p.grave.splice(k,1)[0],o=a.o;const c=this.enter(pl,card,{counters:o.counters||0});if(!c)break;if(o.finality)c.finality=true;if(o.mustAttack){c.permKw=[...new Set((c.permKw||[]).concat('mustattack'))];c.avSacOnHit=true;}
    if(o.attacking&&this.s.phase==='combat'&&this.s.attackers){c.tapped=true;this.s.attackers.push(c.uid);}break;}
  case 'av_search':{const k=p.lib.findIndex(c=>c.uid===v);if(k>=0){const c=p.lib.splice(k,1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id});}this.shuffle(p.lib);this.b2Continue(a.c,a.then,[]);break;}
  case 'av_castfree':{if(v==null){a.a.left=0;this.avCastFree(pl,a.a);break;}const c=p.exile.find(x=>x.uid===v);if(c){a.a.uids=a.a.uids.filter(u=>u!==v);this.launch(pl,{card:c,zone:'exile',free:true,targets:[],via:'un Plan'});}a.a.left--;if(!this.s.pending)this.avCastFree(pl,a.a);break;}
  case 'av_castgrave':{if(v==null)break;const c=p.grave.find(x=>x.uid===v);if(c){c.avExileAfter=true;const ok=this.launch(pl,{card:c,zone:'grave',targets:[]});if(ok&&a.src){const me=this.find(a.src);if(me)this.addCounters(me,1);}}break;}
  }
  /* 042-lote2-endstep */this.flush();if(!inner&&!this.s.pending&&this.continueAfterChoice)this.continueAfterChoice();return true;};
/* exiliar en lugar de ir al cementerio tras resolver (C1 006, 038) */
const SSA=P.sendSpellAway;P.sendSpellAway=function(a,countered){const d=C[a.card.id];if(a.card.avExileAfter||fx(d).exileAfterResolve){delete a.card.avExileAfter;const owner=this.P(a.card.owner==null?a.pl:a.card.owner);owner.exile.push(a.card);this.emit({t:'exile',pl:a.pl,uid:a.card.uid,id:a.card.id});return;}return SSA.call(this,a,countered);};

/* morir: finalidad (exilio sin muerte), fichas vinculadas, disparador creatureDies con la última fuerza, conteo del turno */
const DIE2=P.die;P.die=function(list){list=(list||[]).filter(c=>this.current(c));const fin=list.filter(c=>c.finality||c.avExileOnLeave);for(const c of fin){this.exileFromPlay(c);this.log(C[c.id].name+' se exilia (finalidad).');}list=list.filter(c=>!fin.includes(c));
  const info=list.map(c=>({uid:c.uid,id:c.id,pl:c.pl,p:this.stats(c).p,creature:this.isCreature(c),token:!!c.token,villain:this.hasType(c,'Villano')}));
  const look=[0,1].map(side=>OWN(this,side));/* «mirar atrás»: una fuente que muere a la vez también ve esas muertes */
  const r=DIE2.call(this,list);const dead=info.filter(x=>x.creature);if(dead.length){const m=this.s.avDeaths||(this.s.avDeaths={});m[TODAY(this)]=(m[TODAY(this)]||0)+dead.length;}
  for(const x of dead)for(const side of [0,1])for(const s of look[side])eachTrigger(s.d,'creatureDies',(t,i)=>{if(!t.any&&x.pl!==side)return;if(t.other&&s.c.uid===x.uid)return;if(t.nontoken&&x.token)return;if(t.f&&!this.filterMatch(t.f,C[x.id],x.pl,null))return;if(t.villain&&!x.villain)return;if(t.once&&!this.avOnce(s,i))return;this.q.push({pl:side,src:s.c,ops:t.ops,it:x,name:s.d.name});});
  /* fichas vinculadas a una fuente que abandona el campo */
  const gone=info.map(x=>x.uid).concat(fin.map(c=>c.uid));const linked=this.s.players.flatMap(p=>p.field).filter(c=>c.avLinkedTo!=null&&gone.includes(c.avLinkedTo));for(const c of linked)this.exileFromPlay(c);
  return r;};
AV.tokensLinked=function(o,ctx,pl,src){const n=this.b2N(o.n==null?1:o.n,ctx);if(n<=0)return;for(const t of (this.createTokens(pl,o.id,n)||[]))if(src)t.avLinkedTo=src.uid;};
/* paso final: exiliar copias temporales, devolver controles robados */
MR.END_STAGES.push({id:'advanced-exile',order:10,run:function(i){const doomed=this.s.players.flatMap(p=>p.field).filter(c=>c.avExileEnd!=null&&c.avExileEnd<=this.s.turn);for(const c of doomed)this.exileFromPlay(c);}});
const HL=P.handLimit;P.handLimit=function(i){const base=HL.call(this,i),limits=OWN(this,i).map(s=>st(s.d).handMax).filter(Boolean);return limits.length?Math.max(base,...limits):base;};
const CL2=P.cleanup;P.cleanup=function(i){for(const b of (this.s.avStealBack||[])){const c=this.find(b.uid);if(!c)continue;this.P(c.pl).field=this.P(c.pl).field.filter(x=>x!==c);c.pl=b.pl;this.P(b.pl).field.push(c);if(b.type)c.extraTypes=(c.extraTypes||[]).filter(t=>t!==b.type);this.emit({t:'control',pl:b.pl,uid:c.uid,id:c.id});}this.s.avStealBack=[];return CL2.call(this,i);};

/* entrar: Saga, suspender con prisa, tierras desde el cementerio, comandante en el campo */
const EN2=P.enter;P.enter=function(pl,card,opt){opt=opt||{};const haste=card.avHasteOnEnter;delete card.avHasteOnEnter;const c=EN2.call(this,pl,card,opt);if(!c)return c;const d=C[c.id];
  if(haste)c.permKw=[...new Set((c.permKw||[]).concat('haste'))];
  if(opt.fromGrave&&fx(d).loseIfFromGrave)this.hit(pl,fx(d).loseIfFromGrave);
  if(fx(d).saga)this.avSagaChapter(c);
  if(d.backOf&&!c.originalCardId)c.originalCardId=d.backOf;
  if(this.P(pl).commander&&c.id===this.P(pl).commander)this.avCommander(pl);
  return c;};
P.avCommander=function(pl){for(const c of this.P(pl).grave.slice())for(const t of fx(C[c.id]).on||[])if(t.when==='commanderGrave')this.q.push({pl,src:{uid:c.uid,id:c.id},ops:t.ops,name:C[c.id].name});};
const FM=P.finishStartTurn;P.finishStartTurn=function(i){const was=this.s.avFirstMain;const r=FM.call(this,i);if(was!==this.s.turn&&this.s.avFirstMain===this.s.turn&&this.s.winner===null){for(const c of this.P(i).field.slice())if(fx(C[c.id]).saga)this.avSagaChapter(c);this.flush();}return r;};
/* atacar: comandante atacando; sacrificar tras hacer daño (C1 009) */
const EM3=P.emit;P.emit=function(e){const r=EM3.call(this,e);if(e.t==='attack'){for(const u of e.uids||[]){const c=this.find(u);if(c&&this.P(c.pl).commander&&c.id===this.P(c.pl).commander)this.avCommander(c.pl);}}return r;};
const CH2=P.avCombatHit;P.avCombatHit=function(atk,pl,n){CH2.call(this,atk,pl,n);if(atk.avSacOnHit&&this.current(atk))this.q.push({pl:atk.pl,src:atk,ops:[{k:'mech',a:'sacSelf'}],name:C[atk.id].name});};
/* lanzar: desde el cementerio (permiso por descarte, coste alternativo, descuento) y disparadores asociados */
const SC2=P.spellCost;P.spellCost=function(pl,d,a){a=a||{};if(a.zone==='grave'&&a.card){const perm=((this.P(pl).gravePermissions||{})[a.card.uid])||{};if(perm.cost){const out=SC2.call(this,pl,Object.assign({},d,{cost:mech.cost(perm.cost).g+mech.cost(perm.cost).c.map(x=>Array.isArray(x)?'['+x.join('')+']':x).join('')}),a);return this.avGraveDiscount(pl,out);}return this.avGraveDiscount(pl,SC2.call(this,pl,d,a));}return SC2.call(this,pl,d,a);};
P.avGraveDiscount=function(pl,out){const n=OWN(this,pl).reduce((s,x)=>s+(st(x.d).graveSpellDiscount||0),0);out.g=Math.max(0,out.g-n);return out;};
/* 042-lote2-swarm */const GP=P.gravePermission;P.gravePermission=function(i,c){if(GP.call(this,i,c))return true;if(c&&C[c.id]&&this.avDiscardedThisTurn(i,c.uid)){if(fx(C[c.id]).discardCast)return true;if(C[c.id].type!=='land'&&OWN(this,i).some(s=>st(s.d).graveCastAll))return true;}return false;};
const CG=P.castGrave;P.castGrave=function(i,uid){const p=this.P(i),c=p.grave.find(x=>x.uid===uid);if(c&&C[c.id].type==='land'){if(!this.canAct(i)||p.landPlayed)return false;const perm=((p.gravePermissions||{})[uid])||{};if(perm.turn===this.s.turn&&perm.land){this.op({k:'mech',a:'landFromGrave'},{pl:i,src:{uid,id:c.id},targets:[]});this.flush();return true;}if(this.gravePermission&&this.gravePermission(i,c)){const k=p.grave.findIndex(x=>x.uid===uid);if(k>=0){const land=p.grave.splice(k,1)[0];p.landPlayed=true;if(p.field.some(x=>!this.blanked(x)&&(C[x.id].mech||{}).coramUndertaker))this.s.coramCastTurn=this.s.turn;this.emit({t:'cast',pl:i,uid:land.uid,id:land.id,land:true});this.enter(i,land,{});this.flush();return true;}}return false;}return CG.call(this,i,uid);};
const AC2=P.afterCast;P.afterCast=function(pl,a){AC2.call(this,pl,a);if(a.zone&&a.zone!=='hand'&&a.zone!=='copy'){this.avFire(pl,'castNotFromHand');if(a.zone==='grave')this.avFire(pl,'castFromGrave');}};
/* objetivos de habilidades propias */
const UA2=P.useAbility;P.useAbility=function(pl,ref,k,target,...rest){const r=UA2.call(this,pl,ref,k,target,...rest);if(r&&target!=null){this.avFire(pl,'abilityTarget',(s,t)=>true);this.flush();}return r;};
/* milagro 0: la primera carta robada de cada turno puede lanzarse gratis */
const DR2=P.draw;P.draw=function(pl,n){const p=this.P(pl),before=p.hand.length,key='m'+pl+':'+this.s.turn,m=this.s.avFirstDraw||(this.s.avFirstDraw={});const first=!m[key];const r=DR2.call(this,pl,n);
  if(first&&p.hand.length>before){m[key]=true;const c=p.hand[before];if(c&&C[c.id].type!=='land'&&OWN(this,pl).some(s=>st(s.d).miracle0))this.q.push({pl,src:{uid:c.uid,id:c.id},ops:[{k:'mech',a:'miracle',uid:c.uid}],name:'Milagro'});}return r;};
AV.miracle=function(o,ctx,pl){const p=this.P(pl),c=p.hand.find(x=>x.uid===o.uid);if(!c)return;this.ask(pl,'Milagro','¿Lanzar '+C[c.id].name+' por 0?',{kind:'av_miracle',uid:c.uid},[{label:'Lanzarla gratis',value:true,score:5+mv(c.id)},{label:'No',value:false,score:0}]);};
const CE3=P.chooseExtra;P.chooseExtra=function(index,inner){const q=this.s.pending;if(q&&q.type==='choice'&&q.action.kind==='av_miracle'){const ch=q.choices[index];if(!ch)return false;this.s.pending=null;if(ch.value){const c=this.P(q.pl).hand.find(x=>x.uid===q.action.uid);if(c)this.launch(q.pl,{card:c,zone:'hand',free:true,targets:[],via:'milagro'});}this.flush();return true;}return CE3.call(this,index,inner);};
/* turno controlado (C1 014): el rival no lanza hechizos ni ataca en su próximo turno */
const ST2=P.startTurn;P.startTurn=function(pl){const p=this.P(pl);if(p.avControlledTurn){delete p.avControlledTurn;p.avControlled=this.s.turn+1;}return ST2.call(this,pl);};
const PL2=P.playable;P.playable=function(i,uid){if(this.P(i).avControlled===this.s.turn)return false;return PL2.call(this,i,uid);};
const CA2=P.canAttack;P.canAttack=function(c){if(this.P(c.pl).avControlled===this.s.turn)return false;return CA2.call(this,c);};
/* estáticas: palabra clave condicional propia y anthems sobre criaturas rivales */
const KW2=P.kw;P.kw=function(c,k){if(c&&!this.blanked(c)){for(const x of st(C[c.id]).selfKwIf||[])if(x.kw===k&&this.P(c.pl).field.some(o=>o.uid!==c.uid&&this.filterMatch(x.f,C[o.id],c.pl,o)))return true;
    if(c.avBorrow&&c.avBorrow.until>this.s.turn&&(C[c.avBorrow.id].kw||[]).includes(k))return true;}return KW2.call(this,c,k);};
const SS2=P.stats;P.stats=function(c){const s=SS2.call(this,c);if(!c)return s;if(this.isCreature(c))for(const src of OWN(this,1-c.pl))for(const a of st(src.d).anthems||[])if(a.opp&&(!a.f||this.filterMatch(a.f,C[c.id],c.pl,c))){s.p+=a.p||0;s.t+=a.t||0;}
  if(c.avBorrow&&c.avBorrow.until>this.s.turn&&C[c.avBorrow.id].type==='creature'){const d=C[c.id],b=C[c.avBorrow.id];s.p+=(b.p||0)-(d.p||0);s.t+=(b.t||0)-(d.t||0);}return s;};
/* cantidades y condiciones de C1 */
const N2=P.b2N;P.b2N=function(n,ctx){if(n&&typeof n==='object'){if(n.discardsTurn)return ((this.s.avDiscUids||{})[discKey(this,ctx.pl)]||[]).length;if(n.deathsTurn)return (this.s.avDeaths||{})[TODAY(this)]||0;if(n.oppArtifacts)return this.P(1-ctx.pl).field.filter(c=>this.permanentType(c,'artifact')).length;
  if(n.nontokenVillains)return this.creatures(ctx.pl).filter(c=>!c.token&&this.hasType(c,'Villano')).length;if(n.opponents)return 1;}return N2.call(this,n,ctx);};
const IF2=P.b2If;P.b2If=function(cond,ctx){const pl=ctx.pl,src=ctx.src&&this.find(ctx.src.uid);switch(cond){
  case 'twoCreaturesGrave':return this.P(pl).grave.filter(c=>C[c.id].type==='creature').length>=2;case 'notTwoCreaturesGrave':return !this.b2If('twoCreaturesGrave',ctx);
  case 'discardedThisTurn':return this.avDiscardedThisTurn(pl);case 'creatureDiedTurn':return !!(this.s.avDeaths||{})[TODAY(this)];
  case 'enteredThisTurn':return !!src&&src.enteredTurn===this.s.turn;case 'notEnteredThisTurn':return !src||src.enteredTurn!==this.s.turn;
  case 'itVillain':return !!ctx.it&&(ctx.it.villain||MR.hasSubtype(C[ctx.it.id],'Villano'));case 'itLand':return !!ctx.it&&C[ctx.it.id].type==='land';case 'itNonland':return !!ctx.it&&C[ctx.it.id].type!=='land';
  case 'myTurn':return this.s.active===pl;
  case 'unblockedAttacker':return this.s.phase==='combat'&&this.s.step==='tricks'&&this.s.active===pl&&(this.s.attackers||[]).some(u=>!((this.s.blocks||{})[u]||[]).length);
  case 'untappedVillain':return this.creatures(pl).some(c=>!c.tapped&&this.hasType(c,'Villano'));}return IF2.call(this,cond,ctx);};
AV.dmgEach=function(o,ctx,pl){for(const c of this.creatures(0).concat(this.creatures(1)))if(!o.f||this.filterMatch(o.f,C[c.id],c.pl,c))this.hurt(c,o.n||1,false,pl,ctx.src);};
AV.dmgController=function(o,ctx,pl){const u=(ctx.targets||[])[0];let who=null;for(let i=0;i<2;i++)if(this.P(i).field.some(c=>c.uid===u)||this.P(i).grave.some(c=>c.uid===u))who=i;if(who==null)who=1-pl;if(this.damageToPlayer)this.damageToPlayer(who,o.n||2,pl,ctx.src);else this.hit(who,o.n||2);};
AV.pumpEach=function(o,ctx,pl,src){for(const c of this.creatures(pl))if((!o.other||!src||c.uid!==src.uid)&&(!o.f||this.filterMatch(o.f,C[c.id],pl,c))){c.tp+=o.p||0;c.tt+=o.t||0;for(const k of o.kw||[])if(!c.tkw.includes(k))c.tkw.push(k);}};
AV.teamwork=function(o,ctx,pl){const cs=this.creatures(pl).filter(c=>!c.tapped).sort((a,b)=>this.stats(b).p-this.stats(a).p);let tot=0;const use=[];for(const c of cs){if(tot>=4)break;use.push(c);tot+=Math.max(0,this.stats(c).p);}
  if(tot>=4){for(const c of use){c.tapped=true;this.emit({t:'tap',uid:c.uid});}this.log('Trabajo en equipo: gira '+use.length+' criatura(s).');this.b2Continue(this.b2Ctx(ctx),o.then||[],null);}else this.b2Continue(this.b2Ctx(ctx),o.else||[],null);};
/* 042-lote2-tapv */AV.tapVillain=function(o,ctx,pl){const cs=this.creatures(pl).filter(c=>!c.tapped&&this.hasType(c,'Villano'));if(!cs.length)return;this.ask(pl,'Girar un Villano','Elige un Villano tuyo enderezado para girarlo como coste.',{kind:'av_tapv',c:this.b2Ctx(ctx),then:o.then||[]},cs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:-this.stats(c).p})).concat([{label:'Cancelar',value:null,score:-1000}]));};
AV.ninjutsu=function(o,ctx,pl){const s=this.s,p=this.P(pl),me=p.hand.find(x=>x.uid===(ctx.src&&ctx.src.uid));const un=(s.attackers||[]).map(u=>this.find(u)).filter(c=>c&&c.pl===pl&&!((s.blocks||{})[c.uid]||[]).length);if(!me||!un.length)return;
  this.ask(pl,'Ninjutsu','Devuelve a la mano un atacante tuyo no bloqueado.',{kind:'av_ninja',me:me.uid},un.map(c=>({label:'Devolver '+C[c.id].name,id:c.id,value:c.uid,score:-this.stats(c).p})));};
const CE4=P.chooseExtra;P.chooseExtra=function(index,inner){const q=this.s.pending;if(q&&q.type==='choice'&&(q.action.kind==='av_tapv'||q.action.kind==='av_ninja')){const ch=q.choices[index];if(!ch)return false;const pl=q.pl,p=this.P(pl);this.s.pending=null;
    if(q.action.kind==='av_tapv'){if(ch.value!=null){const c=this.find(ch.value);if(c&&!c.tapped&&this.hasType(c,'Villano')){c.tapped=true;this.emit({t:'tap',uid:c.uid});const srcObj=q.action.c&&q.action.c.src?this.find(q.action.c.src.uid):null;this.q.push({pl,src:srcObj,ops:q.action.then||[],name:(srcObj&&C[srcObj.id]?C[srcObj.id].name:'Habilidad')});}}}
    else{const atk=this.find(ch.value),k=p.hand.findIndex(x=>x.uid===q.action.me);if(atk&&k>=0){this.s.attackers=this.s.attackers.filter(u=>u!==atk.uid);this.bounce(atk);const card=p.hand.splice(k,1)[0];const c=this.enter(pl,card,{});if(c){c.tapped=true;this.s.attackers.push(c.uid);this.log(C[c.id].name+' entra girada y atacando.');}}}
    this.flush();return true;}return CE4.call(this,index,inner);};

/* Exiliar un permanente del campo (finalidad, fichas vinculadas, copias temporales…): la carta física va al exilio de su
 * propietario con su cara normal; las fichas desaparecen. No es una muerte. */
P.exileFromPlay=function(c){if(!c||!this.current(c))return;const p=this.P(c.pl);p.field=p.field.filter(x=>x.uid!==c.uid);this.leaveCombat(c.uid);if(this.b2Left)this.b2Left(c,c.pl);
  if(!c.token){const owner=c.owner==null?c.pl:c.owner;this.P(owner).exile.push({uid:c.uid,id:c.originalCardId||c.id,owner});}this.emit({t:'exile',uid:c.uid,id:c.id,pl:c.pl});};
/* ═══ Reliquias (catálogo relic25) ═══
 * relicGrant concede la carta auxiliar de una reliquia al empezar cada combate (en el campo, sin lanzarla, o en la mano tras
 * los mulligans). anthem de una reliquia: bonificación continua a tus criaturas según color, incoloro o valor de maná.
 * Estáticas de las cartas auxiliares: winOnEmptyDraw, angelTokens, graveWatch; aura.animateDead. */
const RELICS=MR.RELICS;
AV.relicGrant=function(o,ctx,pl){const card=this.mk(o.card);card.relicGrant=true;if(o.zone==='hand'){this.P(pl).hand.push(card);this.log(this.who(pl)+' recibe '+C[o.card].name+' en la mano por una reliquia.');return;}const c=this.enter(pl,card,{});if(c){c.relicGrant=true;this.log(C[o.card].name+' entra en el campo por una reliquia.');}};
AV.doublePT=function(o,ctx,pl){for(const c of this.creatures(pl)){const st0=this.stats(c);c.tp+=st0.p;c.tt+=st0.t;this.emit({t:'pump',uid:c.uid,p:st0.p,tt:st0.t});}};
AV.chargeDraw=function(o,ctx,pl,src){const me=src||(ctx.src&&{avCounters:{charge:(ctx.src.avCharge||0)}});let n=1;if(src){src.avCounters=src.avCounters||{};src.avCounters.charge=(src.avCounters.charge||0)+1;n=src.avCounters.charge;}this.draw(pl,n);};
AV.exileGainPower=function(o,ctx,pl,src,t){if(!t||!this.current(t))return;const p=Math.max(0,this.stats(t).p),who=t.pl;if(p)this.gain(who,p);this.exileFromPlay(t);};
P.relicMatch=function(f,c){const d=C[c.id];if(!f)return true;if(f.color&&!(d.el||'').includes(f.color))return false;if(f.colorless&&(d.el||'')!=='')return false;const v=MR.mv(c.id);if(f.mvMax!=null&&v>f.mvMax)return false;if(f.mvMin!=null&&v<f.mvMin)return false;return true;};
const SS3=P.stats;P.stats=function(c){const s=SS3.call(this,c);if(c&&this.current(c)&&this.isCreature(c))for(const r of this.P(c.pl).relics||[]){const a=RELICS[r]&&RELICS[r].anthem;if(a&&this.relicMatch(a.f,c)){s.p+=a.p||0;s.t+=a.t||0;}}return s;};
/* ganar al robar con la biblioteca vacía (carta auxiliar 010) */
const DR3=P.draw;P.draw=function(pl,n){n=n||1;for(let k=0;k<n;k++){if(this.s.winner!==null)return;if(!this.P(pl).lib.length&&OWN(this,pl).some(s=>st(s.d).winOnEmptyDraw)){this.log(this.who(pl)+' intenta robar con la biblioteca vacía y gana el encuentro.');AV.winGame.call(this,{},{pl},pl);return;}DR3.call(this,pl,1);}};
/* fichas de criatura sustituidas por Ángeles 4/4 (carta auxiliar 015) · Aura que reanima (012) */
const EN3=P.enter;P.enter=function(pl,card,opt){opt=opt||{};if(opt.token&&card&&C[card.id]&&C[card.id].type==='creature'&&card.id!=='relic25_angel'&&OWN(this,pl).some(s=>st(s.d).angelTokens))card.id='relic25_angel';
  const c=EN3.call(this,pl,card,opt);if(!c)return c;const au=(mech.of(C[c.id]).aura)||{};
  if(au.animateDead){const u=(opt.targets||[])[0];let found=null;for(let i=0;i<2&&!found;i++){const g=this.P(i).grave,k=g.findIndex(x=>x.uid===u&&C[x.id].type==='creature');if(k>=0){found=g.splice(k,1)[0];if(found.owner==null)found.owner=i;}}
    if(found){const cr=this.enter(pl,found,{});if(cr){c.attached={uid:cr.uid,instance:cr.instance};c.avAnimated=cr.uid;this.log(C[cr.id].name+' vuelve al campo bajo el control de '+this.who(pl)+'.');}}
    else if(this.current(c)){this.log(C[c.id].name+' no encuentra su objetivo en el cementerio y va al cementerio.');this.die([c]);}}
  return c;};
const leaveLinked=function(gone){for(const x of gone)if(x.avAnimated!=null){const cr=this.find(x.avAnimated);if(cr)this.sacrifice([cr]);}};
const DIE3=P.die;P.die=function(list){list=(list||[]).filter(c=>this.current(c));const anim=list.filter(c=>c.avAnimated!=null).map(c=>({avAnimated:c.avAnimated}));const prev=this._avDying;this._avDying=new Set(list.map(c=>c.uid));let r;try{r=DIE3.call(this,list);}finally{this._avDying=prev;}leaveLinked.call(this,anim);return r;};
const BO3=P.bounce;P.bounce=function(c){const anim=c&&c.avAnimated!=null?[{avAnimated:c.avAnimated}]:[];const r=BO3.call(this,c);leaveLinked.call(this,anim);return r;};
const EX3=P.exileFromPlay;P.exileFromPlay=function(c){const anim=c&&c.avAnimated!=null?[{avAnimated:c.avAnimated}]:[];EX3.call(this,c);leaveLinked.call(this,anim);};
/* objetivo: carta de criatura en cualquier cementerio */
const LG3=P.legal;P.legal=function(pl,d,slot,chosen){const raw=this.specs(d)[slot],sp=typeof raw==='string'?{s:raw}:raw;if(sp&&sp.s==='graveAny')return this.s.players.flatMap(p=>p.grave.filter(c=>C[c.id].type==='creature').map(c=>c.uid));return LG3.call(this,pl,d,slot,chosen);};
/* vigilancia de cementerios (carta auxiliar 013): cartas de criatura que llegan a un cementerio sin morir y que salen del tuyo */
P.avGraveSnapshot=function(){return this.s.players.map(p=>p.grave.filter(c=>C[c.id].type==='creature').map(c=>c.uid));};
const EM4=P.emit;P.emit=function(e){const r=EM4.call(this,e);if(this._avWatching)return r;const watchers=[];for(const i of [0,1])for(const s of OWN(this,i))if(st(s.d).graveWatch)watchers.push({i,s});
  if(!watchers.length){this.s.avGraveSnap=null;return r;}const now=this.avGraveSnapshot(),prev=this.s.avGraveSnap;this.s.avGraveSnap=now;if(!prev)return r;
  this._avWatching=true;try{const dying=this._avDying||new Set();for(const i of [0,1]){const added=now[i].filter(u=>!prev[i].includes(u)&&!dying.has(u)),removed=prev[i].filter(u=>!now[i].includes(u));
      for(const w of watchers){const n=added.length+(w.i===i?removed.length:0);for(let k=0;k<n;k++)this.q.push({pl:w.i,src:w.s.c,ops:[{k:'dmg',n:1,w:'opp'}],name:w.s.d.name});}}}finally{this._avWatching=false;}return r;};

const END_CHOICE=P.chooseExtra;P.chooseExtra=function(index,inner){const ok=END_CHOICE.call(this,index,inner);if(ok&&!inner&&this.s.endStep&&!this.s.pending&&this.s.winner===null)this.continueAfterChoice();return ok;};
MR.AVANZADO=true;
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
