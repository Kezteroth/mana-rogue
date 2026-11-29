/* ═══ Biblioteca genérica de efectos: disparadores, estáticas, habilidades, maná y operaciones ═══
 * Sirve a cualquier carta de cualquier sobre. Los datos se escriben en d.mech (recomendado) o en d.b2 (B2, heredado);
 * ambos se combinan (MR.fxData). Costes, caras, equipos, auras, fichas y contadores: js/engine-mecanicas.js.
 * Todo el estado es JSON (guardar/cargar) y todas las decisiones pasan por ask().
 *
 * DISPARADORES  on:[{when, f, ops, …}]  (f = filtro de engine-mecanicas: type, sub, legendary, kw, minPower…)
 *   De la propia carta:  enter (entra) · dies (muere) · attacks (ataca) · blocks (bloquea)
 *   De tu lado:          allyEnter (entra otra criatura tuya; other:false incluye esta) · allyDies · youAttack (atacas;
 *                        it.n = atacantes) · attackWith (atacas con una criatura f) · cast (lanzas un hechizo f; any:true
 *                        cualquiera, oppTurn:true en turno rival, notSelf) · draw · secondDraw (opp:true del rival) ·
 *                        yourCombat · yourEnd (ifLeft, ifDied) · countersOnOther · sacElemental · noncombatToOpp
 *   De todos:            anyEnter · anyDies (once:true una vez por turno) · eachCombat · eachEnd (ifDied) · oppEnd
 *   También siguen valiendo los campos clásicos del motor: etb, dies, atk, hit, upkeep, end, allyEtb, allyDies, onCast.
 * ESTÁTICAS  static:{…}: lifegainBonus · fear · ratFear · onlyBlockFlyers · hexproofUntapped · counterCanAttack ·
 *   uncounterable · noMaxHand · lifeBonus{life,p,t} · graveBonus{n,p,t} · startLifeBonus{over,p,t} · selfPower{f} ·
 *   trampleWhileCounters · grantKw{kw,f} · flyerAnthem · noAbilityBonus · extraCounterOthers · angelExtra ·
 *   wizardEcho · copyFaerieWizard · evokeElementals · flashIfFaerie
 * HABILIDADES  abilities:[{label, cost, tap, sacSelf, sac:{f,n}, removeCounter, goldCounter, payLife, sorcery, target,
 *   ops, zone:'grave', exileSelf, anyPlayer, cond, level, oncePerTurn, x}]
 * MANÁ  mana:{colors, n, for:{spellTypes, sub, abilitySub, chosenType, creatureAbility}, tap, sac, haste, condTwo}
 * MODOS  modes:[{label, tg, ops, score}]
 * OPERACIONES {k:'mech', a:…} (también {k:'b2', a:…}): target/targets (con then/after), choose, scry, surveil, loot,
 *   treasure, food, token, attach, untap, tapOrUntap, bite, fightPair, fightSelf, pumpIt, ctrIt, dmgIt, hasteIt,
 *   flicker, steal, reanimOpp, copyToken, copyNext, copyStackSpell, copyPermanentSpell, searchEquip, cultivate,
 *   lookTake, millTake, revealPut, putFromHand, amass, keepTwo, doubleCounters, destroyMv, setBase, addType,
 *   trampleCounter, kwCounter, impulse, gold, level, counterIt, oppDraw, exileGraveCard, sacSelf, sacT, mode…
 *   Condiciones (if): kicked, notKicked, treasureSpent, creatureDied, notDied, power4, controlKnight, modeA…
 *   Cantidades dinámicas (n): 'X', {count:filtro}, {counters:true}, {power:true}, {treasures:true}, {attackers:true}…
 */
(function(MR){'use strict';
const {Duel,CARDS:C,parseCost}=MR,P=Duel.prototype,copy=x=>JSON.parse(JSON.stringify(x)),cfg=d=>MR.fxData(d);
const B={};for(const k of ['launch','playable','spellCost','costOf','enter','die','stats','kw','canBlock','canAttack','abilities','abilityCost','abilityOK','useAbility','abilityEffect','manaSources','pay','afterCast','emit','chooseExtra','sendSpellAway','counterOptions','op','draw','gain','addCounters','startTurn','endTurn','beginCombat','cleanup','damageToPlayer','isCreature','sba','legal','canActivate','activate','hurt','discard'])B[k]=P[k];
const COLOR={W:'S',U:'M',B:'N',R:'F',G:'V'};
const cost=s=>{const pc=parseCost(String(s||'').replace(/[WUBRG]/g,m=>COLOR[m]));return {g:pc.g,c:pc.c};};
const mv=id=>parseCost(C[id].cost).mv;
/* Datos de efectos de una carta: d.b2 (heredado) + d.mech (recomendado), combinados y en caché. */
const FX=new Map();MR.fxData=d=>{if(!d)return {};if(!d.mech)return d.b2||{};const hit=FX.get(d.id);if(hit&&hit.d===d)return hit.v;const v=Object.assign({},d.b2||{},d.mech);FX.set(d.id,{d,v});return v;};
const isB2=d=>!!(d&&(d.b2||d.mech));
MR.b2Cost=cost;

/* ── filtros, costes y caras: viven en engine-mecanicas.js (intérprete genérico). Aquí solo alias. ── */
P.b2MatchCard=function(f,d,pl,perm){return this.filterMatch(f,d,pl,perm);};
P.b2Count=function(pl,f){return this.countMatching(pl,f);};
P.b2SacOK=function(f,x,pl){return this.sacOK(f,x,pl);};
P.b2Sources=function(pl){return this.sources(pl).filter(s=>s.c&&isB2(s.d));};
P.fxSources=P.b2Sources;
P.sendSpellAway=function(a,countered){const d=C[a.card.id];if(cfg(d).copyFlag||a.b2copy)return;return B.sendSpellAway.call(this,a,countered);};
P.counterOptions=function(pl,top){if((cfg(C[top.card.id]).static||{}).uncounterable)return [];return B.counterOptions.call(this,pl,top).filter(c=>!c.counterZone||!cfg(C[c.id]).b2counterOnlyCreature||C[top.card.id].type==='creature');};

/* ── entrar al campo: Ángeles, Magos, disparadores de entrada (X, estímulo, evocar y otorgar: engine-mecanicas.js) ── */
P.enter=function(pl,card,opt){opt=Object.assign({},opt);const d=C[card.id],co=cfg(d);
  if(d.type==='creature')for(const s of this.b2Sources(pl)){const st=cfg(s.d).static||{};if(st.angelExtra&&this.b2MatchCard({sub:'Ángel'},d,pl)&&s.c.uid!==card.uid)opt.counters=(opt.counters||0)+this.creatures(pl).filter(x=>this.hasType(x,'Ángel')).length;}
  const qBefore=this.q.length,c=B.enter.call(this,pl,card,opt);
  if(card.b2haste){c.tkw=(c.tkw||[]).concat('haste');delete card.b2haste;}if(card.b2treasure){c.b2treasure=true;delete card.b2treasure;}
  if(this.isCreature(c)&&!opt.b2noTriggers){for(const s of this.b2Sources(pl))for(const t of cfg(s.d).on||[]){if(t.when!=='allyEnter'||(t.other!==false&&s.c.uid===c.uid))continue;if(!this.b2MatchCard(t.f,C[c.id],pl,c))continue;this.q.push({pl,src:s.c,it:c,ops:t.ops,name:s.d.name});}
    for(const s of this.b2Sources(1-pl))for(const t of cfg(s.d).on||[])if(t.when==='anyEnter'&&this.b2MatchCard(t.f,C[c.id],pl,c))this.q.push({pl:1-pl,src:s.c,it:c,ops:t.ops,name:s.d.name});}
  /* disparador propio «enter» (equivale al campo clásico etb) */
  if(!opt.b2noTriggers)for(const t of cfg(d).on||[])if(t.when==='enter')this.q.push({pl,src:c,ops:t.ops,name:d.name});
  /* Azul 23: las entradas de Magos propios disparan una vez más. */
  if(this.isCreature(c)&&this.hasType(c,'Mago')&&this.b2Sources(pl).some(s=>(cfg(s.d).static||{}).wizardEcho)){const added=this.q.slice(qBefore).filter(t=>t.pl===pl);for(const t of added)this.q.push(copy(Object.assign({},t,{src:t.src,it:t.it})));}
  return c;};
P.isCreature=function(c){if(c&&c.b2class)return false;return B.isCreature.call(this,c);};

/* ── estadísticas y palabras clave ── */
P.stats=function(c){const d=C[c.id],co=cfg(d),s=B.stats.call(this,c);if(!this.blanked(c)){const st=co.static||{};
    if(st.lifeBonus&&this.P(c.pl).life>=st.lifeBonus.life){s.p+=st.lifeBonus.p;s.t+=st.lifeBonus.t;}
    if(st.graveBonus&&this.P(c.pl).grave.length>=st.graveBonus.n){s.p+=st.graveBonus.p;s.t+=st.graveBonus.t;}
    if(st.selfPower)s.p+=this.b2Count(c.pl,st.selfPower.f)-(st.selfPower.excludeSelf?1:0);}
  for(const src of this.b2Sources(c.pl)){const st=cfg(src.d).static||{};if(st.startLifeBonus&&this.P(c.pl).life>=(this.P(c.pl).life0||20)+st.startLifeBonus.over&&this.isCreature(c)){s.p+=st.startLifeBonus.p;s.t+=st.startLifeBonus.t;}
    if(st.noAbilityBonus&&this.isCreature(c)&&this.b2MatchCard({noAbilities:true},C[c.id],c.pl,c)){s.p+=1;s.t+=1;}
    if(st.flyerAnthem&&this.isCreature(c)&&this.kw(c,'flying')){s.p+=1;s.t+=1;}}
  return s;};
P.kw=function(c,k){if(this.blanked(c))return B.kw.call(this,c,k);const d=C[c.id],st=cfg(d).static||{};
  if(k==='hexproof'&&st.hexproofUntapped&&!c.tapped)return true;
  if(k==='trample'&&st.trampleWhileCounters&&(c.counters||0)>=st.trampleWhileCounters)return true;
  if(k==='fear'&&(st.fear||this.s.players.some((p,i)=>this.b2Sources(i).some(s=>(cfg(s.d).static||{}).ratFear))&&this.hasType(c,'Rata')))return true;
  for(const s of this.b2Sources(c.pl)){const sc=cfg(s.d).static||{};if(sc.grantKw&&s.c.uid!==c.uid&&sc.grantKw.kw.includes(k)&&this.b2MatchCard(sc.grantKw.f,C[c.id],c.pl,c))return true;}
  return B.kw.call(this,c,k);};
P.canBlock=function(b,a){if(!B.canBlock.call(this,b,a))return false;if(a&&this.kw(a,'fear')&&!((C[b.id].el||'').includes('N')||this.permanentType(b,'artifact')))return false;if((cfg(C[b.id]).static||{}).onlyBlockFlyers&&a&&!this.kw(a,'flying'))return false;return true;};
P.canAttack=function(c){const st=cfg(C[c.id]).static||{};if(st.counterCanAttack&&(c.counters||0)>0&&!c.tapped&&(!c.sick||this.kw(c,'haste'))){const had=c.tkw||[];c.tkw=had.filter(k=>k!=='defender');try{return true;}finally{c.tkw=had;}}return B.canAttack.call(this,c);};
P.kw=(function(prev){return function(c,k){if(k==='defender'){const st=cfg(C[c.id]).static||{};if(st.counterCanAttack&&(c.counters||0)>0)return false;}return prev.call(this,c,k);};})(P.kw);

/* ── vidas ── */
P.gain=function(pl,n){if(n>0){for(const s of this.b2Sources(pl))n+=((cfg(s.d).static||{}).lifegainBonus||0);}return B.gain.call(this,pl,n);};

/* ── contadores: G16 (otra criatura recibe contadores) y G28 (+1 adicional) ── */
P.addCounters=function(c,n){if(n>0&&this.isCreature(c))for(const s of this.b2Sources(c.pl)){const st=cfg(s.d).static||{};if(st.extraCounterOthers&&s.c.uid!==c.uid)n+=1;}
  const r=B.addCounters.call(this,c,n);if(n>0&&this.isCreature(c))for(const s of this.b2Sources(c.pl))for(const t of cfg(s.d).on||[])if(t.when==='countersOnOther'&&s.c.uid!==c.uid&&!this.hasType(c,'Hidra'))this.q.push({pl:c.pl,src:s.c,ops:t.ops,name:s.d.name});return r;};

/* ── robar: segundo robo del turno ── */
P.draw=function(pl,n){for(let k=0;k<(n||1);k++){const before=this.P(pl).hand.length;B.draw.call(this,pl,1);if(this.s.winner!==null)return;if(this.P(pl).hand.length>before){const cnt=this.s.b2Draws||(this.s.b2Draws={});const key=pl+':'+this.s.turn;cnt[key]=(cnt[key]||0)+1;
      for(const side of [0,1])for(const s of this.b2Sources(side))for(const t of cfg(s.d).on||[]){if(t.when==='draw'&&side===pl&&t.mine!==false)this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});if(t.when==='secondDraw'&&cnt[key]===2&&((t.opp&&side!==pl)||(!t.opp&&side===pl)))this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});}}}};

/* ── daño no de combate a oponentes (R27) ── */
P.combatDamage=(function(prev){return function(){this._b2Combat=true;try{return prev.apply(this,arguments);}finally{this._b2Combat=false;}};})(P.combatDamage);
P.damageToPlayer=function(pl,n,from,source){const r=B.damageToPlayer.call(this,pl,n,from,source);if(from!=null&&from!==pl&&r>0&&!this._b2Combat){const m=this.s.b2Noncombat||(this.s.b2Noncombat={});m[pl]=m[pl]||{};m[pl][this.s.turn]=(m[pl][this.s.turn]||0)+r;for(const s of this.b2Sources(from))for(const t of cfg(s.d).on||[])if(t.when==='noncombatToOpp')this.q.push({pl:from,src:s.c,ops:[{k:'b2',a:'target',tg:'opp',optional:true,then:[{k:'dmg',n:r,w:'t'}]}],name:s.d.name});}return r;};
P.emit=function(e){const r=B.emit.call(this,e);
  if(e.t==='attack'){const pl=e.pl,atk=(e.uids||[]).map(u=>this.find(u)).filter(Boolean);
    for(const c of atk)for(const t of cfg(C[c.id]).on||[])if(t.when==='attacks')this.q.push({pl,src:c,ops:t.ops,name:C[c.id].name});
    for(const s of this.b2Sources(pl))for(const t of cfg(s.d).on||[]){if(t.when==='youAttack')this.q.push({pl,src:s.c,ops:t.ops,name:s.d.name,it:{n:atk.length}});if(t.when==='attackWith'&&atk.some(c=>this.b2MatchCard(t.f,C[c.id],pl,c)))this.q.push({pl,src:s.c,ops:t.ops,name:s.d.name});}
    for(const c of this.P(pl).grave.slice()){const g=cfg(C[c.id]).graveAttack;if(g&&atk.some(x=>this.hasType(x,g.sub))&&this.P(pl).grave.length>=g.minGrave)this.q.push({pl,src:{uid:c.uid,id:c.id},ops:[{k:'b2',a:'graveAttack'}],name:C[c.id].name});}}
  if(e.t==='blocks')for(const [au,bs] of Object.entries(e.map||{}))for(const bu of bs){const b=this.find(bu);if(b)for(const t of cfg(C[b.id]).on||[])if(t.when==='blocks')this.q.push({pl:b.pl,src:b,ops:t.ops,name:C[b.id].name});}
  return r;};
P.hurt=function(c,n,dt,pl,source){return B.hurt.call(this,c,n,dt,pl,source);};

/* ── muertes y salidas del campo ── */
P.die=function(list){list=list.filter(c=>this.current(c));const turn=this.s.turn,info=list.map(c=>({c,pl:c.pl,creature:this.isCreature(c),types:this.isCreature(c)?this.creatureTypes(c):[],token:!!c.token,sac:!!this._sacrificing}));
  const exileInstead=this.s.b2ExileDying&&this.s.b2ExileDying.turn===turn?this.s.b2ExileDying.pl:null;
  B.die.call(this,list);
  /* disparador propio «dies» (equivale al campo clásico dies) */
  for(const x of info)if(x.creature||C[x.c.id].type!=='creature')for(const t of cfg(C[x.c.id]).on||[])if(t.when==='dies'&&(!t.nontoken||!x.token))this.q.push({pl:x.pl,src:{uid:x.c.uid,id:x.c.id},ops:t.ops,name:C[x.c.id].name});
  for(const x of info){if(!x.creature)continue;(this.s.b2Died||(this.s.b2Died={}))[turn]=true;
    if(exileInstead!=null&&x.pl===exileInstead&&!x.token){const g=this.P(x.pl).grave,k=g.findIndex(y=>y.uid===x.c.uid);if(k>=0){const card=g.splice(k,1)[0];this.P(card.owner==null?x.pl:card.owner).exile.push(card);this.emit({t:'exile',pl:x.pl,uid:card.uid,id:card.id});}}}
  for(const x of info)this.b2Left(x.c,x.pl);
  if(info.some(x=>x.creature))for(const side of [0,1])for(const s of this.b2Sources(side))for(const t of cfg(s.d).on||[]){
    if(t.when==='anyDies'&&info.some(x=>x.creature&&x.c.uid!==s.c.uid)){const key='b2once:'+s.c.uid;if(t.once){if(this.s[key]===turn)continue;this.s[key]=turn;}this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});}
    if(t.when==='allyDies')for(const x of info.filter(x=>x.creature&&x.pl===side&&x.c.uid!==s.c.uid&&(!t.f||!t.f.nontoken||!x.token)&&this.b2MatchCard(t.f,C[x.c.id],side,null)))this.q.push({pl:side,src:s.c,ops:t.ops,it:{uid:x.c.uid,id:x.c.id},name:s.d.name});
    if(t.when==='sacElemental')for(const x of info.filter(x=>x.sac&&x.pl===side&&!x.token&&x.types.includes('Elemental')))this.q.push({pl:side,src:s.c,it:{uid:x.c.uid,id:x.c.id},ops:t.ops,name:s.d.name});}
  /* R26: la carta vinculada vuelve a la mano cuando sale la fuente. */
  for(const x of info)this.b2ReturnLinked(x.c);};
P.b2Left=function(c,pl){(this.s.b2LeftTurn||(this.s.b2LeftTurn={}))[pl]=this.s.turn;if(this.isCreature(c)||C[c.id].type==='creature')for(const s of this.b2Sources(pl))if(s.c.b2mode==='B'&&cfg(s.d).modesPerm)this.q.push({pl,src:s.c,ops:[{k:'b2',a:'target',tg:'any',then:[{k:'dmg',n:1,w:'t'}]}],name:s.d.name});
  for(const s of this.b2Sources(pl))if(s.c.uid===c.uid)return;};
P.b2ReturnLinked=function(c){for(let i=0;i<2;i++){const p=this.P(i),back=(p.exile||[]).filter(x=>x.b2link!=null&&x.b2link===c.uid);if(!back.length)continue;p.exile=p.exile.filter(x=>!back.includes(x));for(const x of back){delete x.b2link;p.hand.push(x);this.emit({t:'draw',pl:i,uid:x.uid,id:x.id,from:'exile'});}}};
P.bounce=(function(prev){return function(c){const pl=c.pl;const r=prev.call(this,c);this.b2Left(c,pl);this.b2ReturnLinked(c);return r;};})(P.bounce);
P.b2Sacrifice=function(list){this.sacrifice(list);};

/* ── turnos: mantenimiento, combate, paso final ── */
P.startTurn=function(pl){const r=B.startTurn.call(this,pl);return r;};
P.beginCombat=function(pl){const ok=B.beginCombat.call(this,pl);if(!ok)return ok;for(const side of [pl,1-pl])for(const s of this.b2Sources(side))for(const t of cfg(s.d).on||[]){if(t.when==='yourCombat'&&side===pl)this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});if(t.when==='eachCombat')this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});}this.flush();return ok;};
/* Declarar atacantes directamente desde main1 también abre el combate: así los disparos «al comienzo del combate»
   (yourCombat / eachCombat) se resuelven antes de atacar, igual que al pulsar «Ir a combate». */
P.combatStartTriggers=function(pl){for(const side of [pl,1-pl])for(const s of this.b2Sources(side))for(const t of cfg(s.d).on||[])if(t.when==='eachCombat'||(t.when==='yourCombat'&&side===pl))return true;return false;};
const DA0=P.declareAttackers;P.declareAttackers=function(pl,uids){if(this.s.phase==='main1'&&this.s.beganCombat!==this.s.turn&&this.canAct(pl)&&this.combatStartTriggers(pl)){if(!this.beginCombat(pl))return false;if(this.s.pending||this.s.winner!==null)return true;}return DA0.call(this,pl,uids);};
MR.END_STAGES.push({id:'generic-end',order:30,run:function(i){const died=!!(this.s.b2Died||{})[this.s.turn],left=(this.s.b2LeftTurn||{})[i]===this.s.turn;
  for(const side of [i,1-i])for(const s of this.b2Sources(side))for(const t of cfg(s.d).on||[]){
    if(t.when==='eachEnd'&&(!t.ifDied||died))this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});
    if(t.when==='yourEnd'&&side===i&&(!t.ifLeft||left)&&(!t.ifDied||died))this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});
    if(t.when==='oppEnd'&&side!==i)this.q.push({pl:side,src:s.c,ops:t.ops,name:s.d.name});}
  /* fichas o criaturas marcadas para sacrificarse en el próximo paso final */
  const doomed=[];for(const p of this.s.players)for(const c of p.field)if(c.b2sacEnd!=null&&c.b2sacEnd<=this.s.turn)doomed.push(c);
  for(const c of doomed){if(c.b2keepCost&&cfg(C[c.id])){this.q.push({pl:c.pl,src:c,ops:[{k:'b2',a:'keepOrSac',cost:c.b2keepCost}],name:'Fin de turno'});continue;}this.b2Sacrifice([c]);}
  /* parpadeo: vuelven al principio del próximo paso final */
  for(let k=0;k<2;k++){const p=this.P(k),back=(p.exile||[]).filter(x=>x.b2return!=null&&x.b2return<=this.s.turn);if(back.length){p.exile=p.exile.filter(x=>!back.includes(x));for(const x of back){delete x.b2return;this.enter(x.owner==null?k:x.owner,this.mk(x.id),{});}}}
}});
const HL=P.handLimit;P.handLimit=function(i){return this.b2Sources(i).some(s=>(cfg(s.d).static||{}).noMaxHand)?Infinity:HL.call(this,i);};
P.cleanup=function(i){for(const p of this.s.players)for(const c of p.field){delete c.b2abilityUses;}return B.cleanup.call(this,i);};

/* ── lanzar hechizos: disparadores por lanzamiento ── */
P.afterCast=function(pl,a){B.afterCast.call(this,pl,a);const d=C[a.card.id];if(cfg(d).b2Face&&!['instant','sorcery'].includes(d.type))return;
  for(const side of [0,1])for(const s of this.b2Sources(side))for(const t of cfg(s.d).on||[]){
    if(t.when==='cast'&&((t.any&&true)||side===pl)&&(!t.oppTurn||this.s.active!==pl)&&this.b2MatchCard(t.f,d,pl)){if(t.notSelf&&s.c.uid===a.card.uid)continue;this.q.push({pl:side,src:s.c,it:{uid:a.card.uid,id:a.card.id,spell:a},ops:t.ops,name:s.d.name});}}
  /* A29: copia los hechizos de permanente Hada o Mago */
  for(const s of this.b2Sources(pl))if((cfg(s.d).static||{}).copyFaerieWizard&&(d.type==='creature'||d.type==='enchantment'||d.type==='artifact')&&this.b2MatchCard({sub:['Hada','Mago']},d,pl)&&!a.b2copied)this.q.push({pl,src:s.c,it:{uid:a.card.uid,id:a.card.id},ops:[{k:'b2',a:'copyPermanentSpell'}],name:s.d.name});
  /* A30 y A32: copiar instantáneos y conjuros */
  if(['instant','sorcery'].includes(d.type)&&!a.b2copy){const p=this.P(pl);if(p.b2copyNext&&p.b2copyNext.turn===this.s.turn&&mv(d.id)<=p.b2copyNext.maxMv){const n=p.b2copyNext.n;delete p.b2copyNext;a.card.b2copies=(a.card.b2copies||0)+n;this.log(d.name+' se copiará '+n+' vez/veces.');}}
  /* R03: se pagó con un Tesoro · R05: prisa */
};
/* Las copias de instantáneos/conjuros: al resolver el hechizo original, sus efectos se resuelven una vez más por copia. */
P.resolve=(function(prev){return function(t){prev.call(this,t);const n=t.spell&&t.src&&t.src.b2copies;if(n){delete t.src.b2copies;for(let k=0;k<n;k++){this.log('Se resuelve una copia de '+C[t.src.id].name+'.');prev.call(this,Object.assign({},t));}}};})(P.resolve);

P.blanked=(function(prev){return function(c){if(c&&c.b2blankTurn===this.s.turn)return true;return prev.call(this,c);};})(P.blanked);
/* anexos (equipos, auras, otorgar): engine-mecanicas.js */
P.legal=function(pl,d,slot,chosen){const raw=this.specs(d)[slot],sp=typeof raw==='string'?{s:raw}:raw;if(!sp)return [];let list;
  if(sp.s==='artifact')list=this.s.players.flatMap(p=>p.field).filter(c=>this.permanentType(c,'artifact')).map(c=>c.uid);
  else if(sp.s==='enchantmentAny')list=this.s.players.flatMap(p=>p.field).filter(c=>this.permanentType(c,'enchantment')).map(c=>c.uid);
  else if(sp.s==='ownArtifactCreature')list=this.P(pl).field.filter(c=>this.isCreature(c)||this.permanentType(c,'artifact')).map(c=>c.uid);
  else if(sp.s==='ownSpell')list=(this.s.stack||[]).filter(a=>a.pl===pl&&['instant','sorcery'].includes(C[a.card.id].type)).map(a=>a.card.uid);
  else list=B.legal.call(this,pl,d,slot,chosen);
  return list.filter(u=>{if(typeof u!=='number')return !sp.oppOnly||u==='P'+(1-pl);const c=this.find(u);if(!c)return true;if(sp.oppOnly&&c.pl===pl)return false;if(sp.ownOnly&&c.pl!==pl)return false;if(sp.minT!=null&&this.stats(c).t<sp.minT)return false;if(sp.nonartifact&&this.permanentType(c,'artifact'))return false;if(sp.f&&!this.b2MatchCard(sp.f,C[c.id],c.pl,c))return false;if(sp.notSelfOf&&c.uid===sp.notSelfOf)return false;return true;});};
MR.B2=true;
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);

/* ═══ Parte 2: maná, habilidades activadas, operaciones y decisiones ═══ */
(function(MR){'use strict';
const {Duel,CARDS:C,parseCost}=MR,P=Duel.prototype,copy=x=>JSON.parse(JSON.stringify(x)),cfg=d=>MR.fxData(d),cost=MR.b2Cost,mv=id=>parseCost(C[id].cost).mv;
const B={};for(const k of ['manaSources','pay','abilities','abilityCost','abilityOK','useAbility','abilityEffect','chooseExtra','op','canActivate','abilityTargets'])B[k]=P[k];
const isB2=d=>!!(d&&(d.b2||d.mech));

/* ── maná: fuentes de B2 (girar, dos manás, sacrificio) con restricciones ── */
function tribalRestriction(card) {
  return [].concat(cfg(C[card.id]).mana || []).find(m => m?.for?.chosenType)?.for;
}
P.tribalManaAllowed = function (pl, type, creatureAbility, costObj) {
  if (!type) return false;
  if (costObj.spellId) {
    const card = C[costObj.spellId], face = costObj.cast?.face;
    return !['bestow', 'faceDown', 'adventure', 'hand'].includes(face) &&
      MR.hasCardType(card, 'creature') && this.cardHasType(pl, card, type);
  }
  if (!creatureAbility || !costObj.b2src) return false;
  const source = this.find(costObj.b2uid);
  if (source) return this.isCreature(source) && this.hasType(source, type);
  const card = C[costObj.b2src];
  return MR.hasCardType(card, 'creature') && this.cardHasType(pl, card, type);
};
P.b2ManaAllowed=function(m,costObj,pl,source){
  if(!m.for)return true;
  const f=m.for;
  if(f.chosenType)return this.tribalManaAllowed(pl,source.chosenType,f.creatureAbility,costObj);
  if(costObj.spellId){const d=C[costObj.spellId];if(f.spellTypes&&f.spellTypes.some(t=>MR.hasCardType(d,t)))return true;if(f.sub&&this.b2MatchCard({sub:f.sub},d,pl))return true;return false;}
  if(costObj.b2src&&f.abilitySub)return this.b2MatchCard({sub:f.abilitySub},C[costObj.b2src],pl);
  return false;
};
const floatColors = P.floatLandColors, floatLand = P.floatLand;
P.floatLandColors = function (pl, uid) {
  const colors = floatColors.call(this, pl, uid), land = this.find(uid);
  if (colors.length && land.chosenType && tribalRestriction(land) && !this.blanked(land)) return [...new Set(colors.concat([...MR.ELS]))];
  return colors;
};
P.floatLand = function (pl, uid, color) {
  const land = this.find(uid), rule = land && tribalRestriction(land);
  if (!rule || color === 'C' || this.hasLanternMana?.(pl)) return floatLand.call(this, pl, uid, color);
  if (!this.floatLandColors(pl, uid).includes(color)) return false;
  const p = this.P(pl);
  land.tapped = true;
  this.emit({ t: 'tap', uid });
  (p.tribalMana ||= []).push({ uid: this.s.n++, color, type: land.chosenType, creatureAbility: !!rule.creatureAbility });
  this.emit({ t: 'mana', pl, color, n: 1 });
  this.flush();
  return true;
};
P.manaSources=function(pl,costObj){const out=B.manaSources.call(this,pl,costObj||{g:0,c:[]});costObj=costObj||{};
  for(const m of this.P(pl).tribalMana||[]){
    if(this.tribalManaAllowed(pl,m.type,m.creatureAbility,costObj))out.push({uid:'pool:'+m.color+':tribal-'+m.uid,colors:m.color,restricted:true});
  }
  /* Un permanente con varias opciones de maná sencillas (p. ej. «C, o N/F con dolor») es UNA fuente:
     se fusionan sus colores para que el planificador no lo gire dos veces. */
  for(const c of this.P(pl).field){const simple=[];for(const m of [].concat(cfg(C[c.id]).mana||[])){if(!m||c.tapped||this.blanked(c))continue;if(m.myTurn&&this.s.active!==pl)continue;if(m.oncePerTurn&&c.avManaTurn===this.s.turn)continue;if(m.tap!==false&&this.isCreature(c)&&c.sick&&!this.kw(c,'haste'))continue;if(!this.b2ManaAllowed(m,costObj,pl,c))continue;
    const colors=m.colors==='any'?'SMNFV':m.colors;let n=m.n==='power'?Math.max(0,this.stats(c).p):(m.n||1);if(n<=0)continue;if(m.condTwo&&this.creatures(pl).some(x=>this.stats(x).p>=4))n=2;
    if(n===1&&!m.sac){simple.push({m,colors});continue;}
    for(let k=0;k<n;k++)out.push({uid:'b2m:'+c.uid+':'+k,colors,card:c,def:m});}
    if(!simple.length||out.some(x=>x.card===c&&x.def))continue;
    const colors=[...new Set(simple.map(x=>x.colors).join(''))].join('');
    if(!simple.some(x=>x.m.pain)){
      const existing=out.find(x=>x.uid===c.uid);
      if(existing)existing.colors=[...new Set(existing.colors+colors)].join('');
      else out.push({uid:c.uid,colors,card:c});
    }
    else out.push({uid:'b2m:'+c.uid+':0',colors,card:c,def:simple.find(x=>x.m.pain).m,safe:simple.filter(x=>!x.m.pain).map(x=>x.colors).join('')});}
  return out;};
P.pay=function(pl,costObj){const plan=this.payment(pl,costObj);if(plan===null)return false;const mine=plan.map((u,k)=>({u,k})).filter(x=>typeof x.u==='string'&&x.u.startsWith('b2m:'));
  const used=plan.map(u=>typeof u==='number'?this.find(u):null).filter(Boolean);
  const cast=costObj.cast;if(cast&&cast.card&&costObj.isSpell){if(used.some(c=>this.isTreasure(c)))cast.card.b2treasure=true;}
  if(!mine.length)return B.pay.call(this,pl,costObj);
  const srcs=[...new Set(mine.map(x=>+x.u.split(':')[1]))],reduced=Object.assign({},costObj,{c:costObj.c.slice(),cast:costObj.cast});
  const nc=costObj.c.length,dropC=mine.filter(x=>x.k<nc).map(x=>x.k).sort((a,b)=>b-a);for(const k of dropC)reduced.c.splice(k,1);reduced.g-=mine.filter(x=>x.k>=nc).length;
  for(const uid of srcs){const c=this.find(uid),defs=[].concat(cfg(C[c.id]).mana||[]),m=defs.find(x=>x.sac||x.n||x.pain)||defs[0];if(m.pain){const safe=[].concat(cfg(C[c.id]).mana||[]).filter(x=>!x.pain).map(x=>x.colors==='any'?'SMNFV':x.colors).join('');if(mine.some(x=>+x.u.split(':')[1]===uid&&x.k<(costObj.c||[]).length&&!safe.includes(costObj.c[x.k])))this.hit(pl,1);}if(m.oncePerTurn)c.avManaTurn=this.s.turn;if(m.tap!==false){c.tapped=true;this.emit({t:'tap',uid});}if(m.haste&&cast&&cast.card&&costObj.spellId&&C[costObj.spellId].type==='creature')cast.card.b2haste=true;if(m.sac)this.b2Sacrifice([c]);}
  if(reduced.g<=0&&!reduced.c.length)return true;return B.pay.call(this,pl,reduced);};

/* ── habilidades activadas genéricas ── */
P.abilities=function(c){const out=B.abilities.call(this,c),d=C[c.id],co=cfg(d);if(!isB2(d))return out;
  (co.abilities||[]).forEach((a,k)=>{if(a.zone)return;if(a.level!=null&&(c.b2level||1)!==a.level-1)return;out.push(Object.assign({kind:'b2',b2k:k,cost:cost(a.cost||'')},copy(a),{cost:cost(a.cost||'')}));});
  return out;};
P.abilityCost=function(c,a){const out=a.kind==='b2'?copy(a.cost):B.abilityCost.call(this,c,a);if(a.kind==='b2'&&a.x)out.g+=this._b2AbilityX||0;out.b2src=c.id;out.b2uid=c.uid;return out;};
P.abilityTargets=function(c,a){if(a.kind!=='b2')return B.abilityTargets.call(this,c,a);if(!a.target)return[];const l=this.legal(c.pl,{tg:a.target},0,[]);return a.notSelf?l.filter(u=>u!==c.uid):l;};
P.b2CostOK=function(c,a,pl){if(a.sacSelf===true&&!this.current(c)&&!a.zone)return false;if(a.sac){const list=this.P(pl).field.filter(x=>x.uid!==c.uid&&this.b2SacOK(a.sac.f||'creature',x,pl)||(a.sac.f==='artifact_creature'&&x.uid!==c.uid&&this.permanentType(x,'artifact'))||(a.sac.f&&a.sac.f.sub&&x.uid!==c.uid&&this.hasType(x,a.sac.f.sub)&&a.sac.allowSelf));if(list.length<(a.sac.n||1))return false;}
  if(a.removeCounter&&(c.counters||0)<a.removeCounter)return false;if(a.goldCounter&&!(c.b2gold>0))return false;if(a.payLife&&this.P(pl).life<=a.payLife)return false;
  if(a.cond==='power3'&&this.stats(c).p<3)return false;if(a.cond==='myTurn'&&this.s.active!==pl)return false;if(a.cond==='sevenGrave'&&this.P(pl).grave.length<7)return false;if(a.cond==='threeRats'&&this.creatures(pl).filter(x=>this.hasType(x,'Rata')).length<3)return false;
  if(a.oncePerTurn&&(c.b2abilityUses||{})[a.b2k])return false;if(a.oncePerObject&&(c.avObjUses||{})[a.objKey||a.b2k])return false;if(a.ifCond&&!this.b2If(a.ifCond,{pl,src:c,x:0,targets:[]}))return false;if(a.discard&&this.P(pl).hand.length<a.discard)return false;if(a.myTurn&&this.s.active!==pl)return false;return true;};
P.abilityOK=function(c,a,k){if(a.kind!=='b2')return B.abilityOK.call(this,c,a,k);const pl=a.anyPlayer&&this._b2Activator!=null?this._b2Activator:c.pl;
  if(a.tap&&(c.tapped||(this.isCreature(c)&&c.sick&&!this.kw(c,'haste'))))return false;if(a.sorcery?!this.canAct(pl):!this.canInstant(pl))return false;if(!this.b2CostOK(c,a,pl))return false;
  if(a.target&&!this.abilityTargets(c,a).length&&!a.optional)return false;
  return this.payment(pl,this.abilityCost(c,a))!==null;};
P.useAbility=function(pl,ref,k,target,...rest){const c=this.current(ref),a=c&&this.abilities(c)[k];if(!c||!a||a.kind!=="b2")return B.useAbility.call(this,pl,ref,k,target,...rest);
  if(!this.abilityOK(c,a,k))return false;
  if(a.target&&target==null){const list=this.abilityTargets(c,a);if(list.length){this.ask(pl,C[c.id].name+' · objetivo','Elige un objetivo para la habilidad.',{kind:'col_ability_target',source:ref,k},this.targetChoices(pl,list,a.target==='own'||a.beneficial));return true;}}
  if(a.sac&&!this._b2SacPaid){const list=this.P(pl).field.filter(x=>x.uid!==c.uid&&(this.b2SacOK(a.sac.f||'creature',x,pl)||(a.sac.f==='artifact_creature'&&this.permanentType(x,'artifact'))));this.ask(pl,C[c.id].name+' · coste','Elige qué sacrificar ('+(a.sac.n||1)+').',{kind:'b2_ability_sac',ref,k,target,picks:[],n:a.sac.n||1},list.map(x=>({label:'Sacrificar '+C[x.id].name,id:x.id,value:x.uid,score:(x.token?20:0)-(MR.AI?MR.AI.val(this,x):1)})));return true;}
  const picks=this._b2SacPaid||[];delete this._b2SacPaid;
  if(!this.pay(pl,this.abilityCost(c,a)))return false;
  if(a.tap){c.tapped=true;this.emit({t:'tap',uid:c.uid});}if(a.payLife)this.hit(pl,a.payLife);if(a.removeCounter)this.addCounters(c,-a.removeCounter);if(a.goldCounter)c.b2gold--;
  (c.b2abilityUses||(c.b2abilityUses={}))[a.b2k]=((c.b2abilityUses||{})[a.b2k]||0)+1;if(a.oncePerObject)(c.avObjUses||(c.avObjUses={}))[a.objKey||a.b2k]=true;
  if(picks.length)this.b2Sacrifice(picks.map(u=>this.find(u)).filter(Boolean));
  const src={uid:c.uid,id:c.id,instance:c.instance,pl:c.pl};if(a.sacSelf)this.b2Sacrifice([c]);
  this.log(this.who(pl)+' activa '+C[c.id].name+'.');
  const twice=this.P(pl).avCopyArtifact===this.s.turn&&this.permanentType(c,'artifact')&&!a.zone;if(twice){delete this.P(pl).avCopyArtifact;this.log('Se copia la habilidad de '+C[c.id].name+'.');}
  const targets=target==null?[]:[target],extra={abilityIndex:a.b2k,uses:c.b2abilityUses[a.b2k]};
  if(targets.length)this.crime(pl,targets);
  for(let r=0;r<(twice?2:1);r++)if(!this.queueB2Response55?.(pl,src,a,targets,extra))this.b2Run(pl,this.current(src)||src,a.ops||[],targets,0,extra);
  this.flush();return true;};
P.canActivate=function(uid){const c=this.find(uid);if(c&&isB2(C[c.id])){const as=this.abilities(c);if(as.some((a,k)=>this.abilityOK(c,a,k)))return true;}return B.canActivate.call(this,uid);};

/* Habilidades desde el cementerio (Verde 01, Negro 04, Negro 29). */
P.b2GraveAbilities=function(pl,uid){const c=this.P(pl).grave.find(x=>x.uid===uid);if(!c)return[];return (cfg(C[c.id]).abilities||[]).map((a,k)=>({a,k})).filter(x=>x.a.zone==='grave').filter(x=>(x.a.sorcery?this.canAct(pl):this.canInstant(pl))&&this.payment(pl,Object.assign(cost(x.a.cost),{b2src:c.id}))!==null);};
P.b2UseGrave=function(pl,uid,k){const c=this.P(pl).grave.find(x=>x.uid===uid),a=c&&(cfg(C[c.id]).abilities||[])[k];if(!a||!this.b2GraveAbilities(pl,uid).some(x=>x.k===k))return false;if(!this.pay(pl,Object.assign(cost(a.cost),{b2src:c.id})))return false;
  const g=this.P(pl).grave,ix=g.findIndex(x=>x.uid===uid);if(a.exileSelf){const card=g.splice(ix,1)[0];this.P(pl).exile.push(card);this.emit({t:'exile',pl,uid:card.uid,id:card.id});}
  this.log(this.who(pl)+' usa '+C[c.id].name+' desde el cementerio.');this.b2Run(pl,{uid:c.uid,id:c.id,zone:'grave'},a.ops,[],0);this.flush();return true;};

/* ── ejecutar operaciones con contexto ── */
P.b2Run=function(pl,src,ops,targets,x,extra){this.resolve(Object.assign({pl,src,ops,targets:targets||[],x:x||0,spell:true,announced:true},extra||{}));};
P.b2N=function(n,ctx){if(n==='X')return ctx.x||(ctx.src&&ctx.src.xPaid)||0;if(n&&typeof n==='object'){if(n.count)return this.b2Count(n.pl==='opp'?1-ctx.pl:ctx.pl,n.count);if(n.counters)return (this.current(ctx.src)||ctx.src||{}).counters||0;if(n.power){const c=this.find((ctx.targets||[])[0])||this.current(ctx.src);return c?Math.max(0,this.stats(c).p):0;}if(n.treasures)return this.P(ctx.pl).field.filter(c=>this.isTreasure(c)).length;if(n.toughnessIt){const c=ctx.it&&(this.find(ctx.it.uid)||ctx.it);return c&&this.find(c.uid)?Math.max(0,this.stats(this.find(c.uid)).t):0;}if(n.attackers)return (ctx.it&&ctx.it.n)||0;if(n.legendary)return this.creatures(ctx.pl).filter(c=>C[c.id].legendary).length;if(n.withCounters)return this.creatures(ctx.pl).filter(c=>c.counters>0).length;}return n;};
P.op=function(o,ctx){if(o&&(o.k==='b2'||(o.k==='mech'&&o.a!=='kwCounter'&&o.a!=='offspringTok')))return this.b2op(o,ctx);if(o&&o.n!=null&&typeof o.n!=='number'){o=Object.assign({},o,{n:this.b2N(o.n,ctx)});}if(o&&o.k==='pump'&&(typeof o.p==='object'||typeof o.t==='object'||o.p==='X')){o=Object.assign({},o,{p:this.b2N(o.p,ctx),t:this.b2N(o.t,ctx)});}if(o&&o.if&&!this.b2If(o.if,ctx))return;return B.op.call(this,o,ctx);};
P.b2If=function(cond,ctx){const pl=ctx.pl;if(cond==='kicked')return !!(ctx.kicked||(ctx.src&&(ctx.src.kicked||(this.find(ctx.src.uid)||{}).kicked)));if(cond==='notKicked')return !this.b2If('kicked',ctx);if(cond==='controlKnight')return this.creatures(pl).some(c=>c.uid!==(ctx.src&&ctx.src.uid)&&this.hasType(c,'Caballero'));if(cond==='creatureDied')return !!(this.s.b2Died||{})[this.s.turn];if(cond==='treasureSpent')return !!(ctx.src&&(this.find(ctx.src.uid)||ctx.src).b2treasure);if(cond==='power4')return this.creatures(pl).some(c=>this.stats(c).p>=4);if(cond==='threeBears')return this.creatures(pl).filter(c=>this.hasType(c,'Oso')).length>=3;if(cond==='notDied')return !(this.s.b2Died||{})[this.s.turn];if(cond==='modeA'){const me=ctx.src&&this.find(ctx.src.uid);return !!me&&me.b2mode==='A';}if(cond==='targetBear'){const t=this.find((ctx.targets||[])[0]);return !!t&&this.hasType(t,'Oso');}return true;};
P.b2Ask=function(pl,title,text,action,choices){if(!choices.length)return false;this.ask(pl,title,text,action,choices);return true;};
P.b2Ctx=function(ctx){const s=ctx.src;return {pl:ctx.pl,src:s?{uid:s.uid,id:s.id,instance:s.instance,xPaid:s.xPaid,kicked:s.kicked,b2treasure:s.b2treasure}:null,targets:(ctx.targets||[]).slice(),x:ctx.x||0,it:ctx.it?copy(ctx.it):null,kicked:!!ctx.kicked};};
P.b2Continue=function(c,ops,targets){if(!ops||!ops.length)return;this.b2Run(c.pl,c.src&&(this.find(c.src.uid)||c.src),ops,targets==null?c.targets:targets,c.x,{it:c.it,kicked:c.kicked});};
P.b2op=function(o,ctx){const pl=ctx.pl,p=this.P(pl),src=ctx.src&&(this.find(ctx.src.uid)||ctx.src),t=this.find((ctx.targets||[])[0]),it=ctx.it&&this.find(ctx.it.uid),name=src?C[src.id].name:'Efecto',bc=this.b2Ctx(ctx);
  if(o.if&&!this.b2If(o.if,ctx))return;
  switch(o.a){
  case 'target':case 'targets':{let list=this.legal(pl,{tg:o.tg},0,[]);if(o.notSelf&&src)list=list.filter(u=>u!==src.uid);if(o.filter)list=list.filter(u=>{const c=this.find(u);if(c)return this.b2MatchCard(o.filter,C[c.id],c.pl,c);const g=this.P(pl).grave.find(x=>x.uid===u);return !!g&&this.b2MatchCard(o.filter,C[g.id],pl,null);});
    if(!list.length){if(o.optional||o.a==='targets')return this.b2Continue(bc,o.after||[],[]);return;}
    const own=o.tg==='own'||o.beneficial,choices=this.targetChoices(pl,list,own);if(o.optional||o.a==='targets')choices.push({label:o.a==='targets'?'Terminar':'No elegir objetivo',value:null,score:o.a==='targets'?0.5:-5});
    this.ask(pl,name+' · objetivo',o.text||(o.a==='targets'?'Elige hasta '+o.n+' objetivos distintos.':'Elige un objetivo.'),{kind:'b2_target',c:bc,o,picked:[]},choices);return;}
  case 'choose':{const opts=o.options.map((x,k)=>({label:x.label,value:k,disabled:x.tg?!this.legal(pl,{tg:x.tg},0,[]).length:x.need==='creatureOther'?!this.creatures(pl).some(c=>!src||c.uid!==src.uid):false,score:x.score||5}));if(o.optional)opts.push({label:'No hacerlo',value:-1,score:0});this.ask(pl,name+' · elige',o.text||'Elige un modo.',{kind:'b2_choose',c:bc,o},opts);return;}
  case 'scry':case 'surveil':{const cards=p.lib.splice(0,o.n);if(!cards.length)return this.b2Continue(bc,o.then);this.emit({t:'reveal',pl,ids:cards.map(c=>c.id),reason:o.a});this.b2AskScry(pl,{kind:'b2_scry',c:bc,o,cards,top:[],i:0});return;}
  case 'treasure':this.makeTokens(pl,'treasure',this.b2N(o.n==null?1:o.n,ctx));return;
  case 'food':this.makeTokens(pl,'food',this.b2N(o.n==null?1:o.n,ctx));return;
  case 'token':{const made=this.createTokens(o.opp?1-pl:pl,o.id,this.b2N(o.n||1,ctx))||[];if(o.haste)for(const c of made)c.tkw=(c.tkw||[]).concat('haste');if(o.sacEnd)for(const c of made)c.b2sacEnd=this.s.turn;return;}
  case 'attach':{const eq=src&&this.find(src.uid),target=t;if(eq&&target&&target.pl===eq.pl&&this.isCreature(target))eq.attached={uid:target.uid,instance:target.instance};return;}
  case 'untap':{const c=o.w==='it'?it:t;if(c){c.tapped=false;this.emit({t:'untap',uid:c.uid});}return;}
  case 'tapOrUntap':{if(!t)return;this.ask(pl,name,'¿Girar o enderezar '+C[t.id].name+'?',{kind:'b2_tapuntap',uid:t.uid},[{label:'Girar',value:'tap',score:t.pl!==pl?10:0},{label:'Enderezar',value:'untap',score:t.pl===pl?10:0}]);return;}
  case 'bite':{const a=this.find(ctx.targets[0]),b=this.find(ctx.targets[1]);if(a&&b){const n=Math.max(0,this.stats(a).p);this.emit({t:'strikes',hits:[{from:a.uid,to:b.uid,n}]});this.hurt(b,n,this.kw(a,'deathtouch'),pl,a);if(this.kw(a,'lifelink'))this.gain(pl,n);}return;}
  case 'pumpIt':{if(it){it.tp+=o.p||0;it.tt+=o.t||0;for(const k of o.kw||[])if(!it.tkw.includes(k))it.tkw.push(k);this.emit({t:'pump',uid:it.uid,p:o.p||0,tt:o.t||0});}return;}
  case 'ctrIt':{if(it)this.addCounters(it,o.n||1);return;}
  case 'dmgIt':{if(it&&src){}return;}
  case 'grantCountered':{for(const c of this.creatures(pl).filter(c=>c.counters>0))for(const k of o.kw)if(!c.tkw.includes(k))c.tkw.push(k);return;}
  case 'flicker':{if(!t)return;const owner=t.owner==null?t.pl:t.owner;this.P(t.pl).field=this.P(t.pl).field.filter(x=>x.uid!==t.uid);this.leaveCombat(t.uid);this.b2Left(t,t.pl);if(!t.token){this.P(owner).exile.push({uid:t.uid,id:t.originalCardId||t.id,owner,b2return:this.s.turn});}this.emit({t:'exile',pl:t.pl,uid:t.uid,id:t.id});this.log(C[t.id].name+' se exilia hasta el próximo paso final.');return;}
  case 'steal':{if(!t||t.pl===pl)return;this.P(t.pl).field=this.P(t.pl).field.filter(x=>x!==t);this.leaveCombat(t.uid);t.pl=pl;t.sick=true;this.P(pl).field.push(t);this.emit({t:'control',pl,uid:t.uid,id:t.id});this.log(this.who(pl)+' gana el control de '+C[t.id].name+'.');return;}
  case 'reanimOpp':{const g=this.P(1-pl).grave.filter(c=>C[c.id].type==='creature');if(!g.length)return;this.ask(pl,name,'Elige una criatura del cementerio del defensor para ponerla en el campo bajo tu control.',{kind:'b2_reanim_opp',c:bc},g.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)+(C[c.id].p||0)})).concat([{label:'No hacerlo',value:null,score:-1}]));return;}
  case 'copyToken':{const target=o.w==='self'?(src&&this.find(src.uid))||(src&&{id:src.id}):o.w==='it'?(it||ctx.it):t;if(!target)return;const made=this.copyTokens(pl,{id:target.originalCardId||target.id},1)||[];for(const c of made){if(o.haste)c.tkw=(c.tkw||[]).concat('haste');if(o.sacEnd)c.b2sacEnd=this.s.turn;if(o.keepCost)c.b2keepCost=o.keepCost;if(o.mustAttack)c.tkw=(c.tkw||[]).concat('mustattack');}return;}
  case 'searchEquip':{const list=p.lib.filter(c=>(C[c.id].types||[]).includes('Equipment')||(C[c.id].types||[]).includes('Equipo'));if(!list.length){this.shuffle(p.lib);return;}this.ask(pl,name,'Busca un Equipo y ponlo en el campo.',{kind:'b2_search_equip',c:bc},list.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})).concat([{label:'No encontrar',value:null,score:-1}]));return;}
  case 'cultivate':{const zone=this.basicSearchZone?this.basicSearchZone(pl):p.lib;const basics=zone.filter(c=>C[c.id].basic);if(!basics.length){this.shuffle(zone);return;}const pick=k=>{const need=this.colorNeeds(pl);basics.sort((a,b)=>(need[C[b.id].el]||0)-(need[C[a.id].el]||0));return basics.shift();};const one=pick();const i1=zone.indexOf(one);if(i1>=0)zone.splice(i1,1);this.enter(pl,one,{tapped:true});const two=basics.length?pick():null;if(two){const i2=zone.indexOf(two);if(i2>=0)zone.splice(i2,1);p.hand.push(two);this.emit({t:'draw',pl,uid:two.uid,id:two.id});}this.shuffle(zone);this.log(this.who(pl)+' busca dos tierras básicas.');return;}
  case 'lookTake':{const n=this.b2N(o.n,ctx),cards=p.lib.splice(0,n);if(!cards.length)return;this.emit({t:'reveal',pl,ids:cards.map(c=>c.id),reason:'look'});const ok=cards.map(c=>this.b2MatchCard(o.f,C[c.id],pl));this.ask(pl,name+' · mira '+cards.length,o.text||'Puedes tomar una carta válida. El resto va al fondo en orden aleatorio.',{kind:'b2_look',c:bc,cards,o,battlefield:!!o.battlefield},cards.map((c,k)=>({label:(o.battlefield?'Poner en el campo · ':'Tomar ')+C[c.id].name,id:c.id,value:k,disabled:!ok[k],score:mv(c.id)+1})).concat([{label:'No tomar ninguna',value:-1,score:0}]));return;}
  case 'amass':{let army=this.creatures(pl).find(c=>this.hasType(c,'Ejército')||(C[c.id].types||[]).includes('Army'));if(!army){const made=this.createTokens(pl,'bt_army',1)||[];army=made[0]||this.creatures(pl).find(c=>c.id==='bt_army');}if(army){this.addCounters(army,o.n||1);army.extraTypes=[...new Set((army.extraTypes||[]).concat(o.type||'Zombi'))];}return;}
  case 'keepTwo':{const opp=1-pl,cs=this.creatures(opp).slice().sort((a,b)=>(MR.AI?MR.AI.val(this,b)-MR.AI.val(this,a):this.stats(b).p-this.stats(a).p));const doomed=cs.slice(2);if(doomed.length){this.log(this.who(opp)+' conserva dos criaturas y sacrifica el resto.');this.b2Sacrifice(doomed);}return;}
  case 'doubleCounters':{const c=o.w==='t'?t:src&&this.find(src.uid);if(c&&c.counters>0)this.addCounters(c,c.counters);return;}
  case 'destroyMv':{let budget=this.b2N(o.n,ctx);const list=this.P(1-pl).field.filter(c=>this.permanentType(c,'artifact')||this.permanentType(c,'enchantment')).sort((a,b)=>mv(b.id)-mv(a.id));const kill=[];for(const c of list)if(mv(c.id)<=budget){kill.push(c);budget-=mv(c.id);}if(kill.length)this.die(kill.filter(c=>!this.kw(c,'indestructible')));return;}
  case 'revealPut':{const n=this.b2N(o.n,ctx),cards=p.lib.splice(0,n);if(!cards.length)return;this.emit({t:'reveal',pl,ids:cards.map(c=>c.id)});const ok=cards.filter(c=>C[c.id].type!=='land'&&['creature','artifact','enchantment'].includes(C[c.id].type)&&mv(c.id)<=n);this.ask(pl,name+' · revela '+n,'Puedes poner en el campo un permanente que no sea tierra con valor de maná '+n+' o menos. El resto se baraja.',{kind:'b2_reveal_put',c:bc,cards},ok.map(c=>({label:'Poner '+C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})).concat([{label:'No poner ninguno',value:null,score:0}]));return;}
  case 'setBase':{const me=src&&this.find(src.uid);if(t&&me){const s=this.stats(me);t.baseUntil={p:s.p-(me.counters||0)-(me.tp||0),t:s.t-(me.counters||0)-(me.tt||0)};}return;}
  case 'addType':{if(t)t.extraTypes=[...new Set((t.extraTypes||[]).concat(o.type))];return;}
  case 'trampleCounter':{if(t){this.addKwCounter(t,'trample');}return;}
  case 'impulse':{const n=o.n||1;for(let k=0;k<n&&p.lib.length;k++){const c=p.lib.shift();c.playPl=pl;c.playUntil=this.s.turn+(o.until==='nextTurn'?2:0);p.exile=p.exile||[];p.exile.push(c);this.emit({t:'exile',pl,uid:c.uid,id:c.id});this.log(this.who(pl)+' exilia '+C[c.id].name+': puede jugarla '+(o.until==='nextTurn'?'hasta el final de su próximo turno.':'este turno.'));}return;}
  case 'gold':{const me=src&&this.find(src.uid);if(me){me.b2gold=(me.b2gold||0)+1;this.emit({t:'ctr',uid:me.uid,n:0});}return;}
  case 'level':{const me=src&&this.find(src.uid);if(me){me.b2level=o.n;this.log(C[me.id].name+' sube al nivel '+o.n+'.');}return;}
  case 'graveAttack':{const card=p.grave.find(x=>x.uid===ctx.src.uid);if(!card)return;const can=this.payment(pl,cost('2B'))!==null;this.ask(pl,C[card.id].name+' · desde el cementerio','Puedes pagar {2}{N} para devolverla al campo girada y atacando.',{kind:'b2_grave_attack',uid:card.uid},[{label:'Pagar y devolverla atacando',value:true,disabled:!can,score:8},{label:'No',value:false,score:0}]);return;}
  case 'keepOrSac':{const me=src&&this.find(src.uid);if(!me)return;const can=this.payment(pl,cost(o.cost))!==null;this.ask(pl,C[me.id].name+' · paso final','Paga '+o.cost+' o sacrifícala.',{kind:'b2_keep_or_sac',uid:me.uid,cost:o.cost},[{label:'Pagar '+o.cost,value:true,disabled:!can,score:can?5:-1},{label:'Sacrificarla',value:false,score:1}]);return;}
  case 'copyPermanentSpell':{if(ctx.it)this.copyTokens(pl,{id:ctx.it.id},1);return;}
  case 'copyNext':{p.b2copyNext={turn:this.s.turn,maxMv:o.maxMv,n:this.b2If('kicked',ctx)?2:1};this.log(this.who(pl)+' copiará su próximo instantáneo o conjuro de valor 2 o menos este turno.');return;}
  case 'copyStackSpell':{const top=(this.s.stack||[]).slice().reverse().find(x=>x.pl===pl&&['instant','sorcery'].includes(C[x.card.id].type));if(top){top.card.b2copies=(top.card.b2copies||0)+1;this.log('Se copiará '+C[top.card.id].name+'.');}return;}
  case 'oppSacForCounter':{const opp=1-pl,cs=this.creatures(opp);const me=src&&this.find(src.uid);if(!me||!cs.length)return;if(this.P(opp).ai){const tok=cs.filter(c=>c.token).sort((a,b)=>this.stats(a).p-this.stats(b).p)[0];if(tok){this.b2Sacrifice([tok]);me.tapped=true;this.addCounters(me,1);}return;}this.ask(opp,C[me.id].name,'Puedes sacrificar una criatura: si lo haces, '+C[me.id].name+' se gira y recibe un contador +1/+1.',{kind:'b2_opp_sac',uid:me.uid},cs.map(c=>({label:'Sacrificar '+C[c.id].name,id:c.id,value:c.uid,score:-5})).concat([{label:'No sacrificar',value:null,score:0}]));return;}
  case 'returnAttacking':{const me=src&&this.find(src.uid);if(!me)return;const g=p.grave.filter(c=>C[c.id].type==='creature'&&MR.hasSubtype(C[c.id],o.sub)&&(C[c.id].t||0)<this.stats(me).t);if(!g.length)return;this.ask(pl,C[me.id].name,'Devuelve un '+o.sub+' girado y atacando; se sacrifica en el próximo paso final.',{kind:'b2_return_attacking',c:bc},g.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:C[c.id].p||0})).concat([{label:'No',value:null,score:-1}]));return;}
  case 'putFromHand':{const h=p.hand.filter(c=>C[c.id].type==='creature'&&MR.hasSubtype(C[c.id],o.sub));if(!h.length)return;this.ask(pl,name,'Pon un '+o.sub+' de tu mano en el campo con prisa. Se sacrifica en el próximo paso final.',{kind:'b2_put_hand',c:bc},h.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:C[c.id].p||0})).concat([{label:'No',value:null,score:-1}]));return;}
  case 'treasureDouble':{const tr=p.field.filter(c=>this.isTreasure(c)),atk=this.s.attackers.map(u=>this.find(u)).filter(c=>c&&c.pl===pl);const max=Math.min(tr.length,atk.length);if(!max)return;const choices=[];for(let n=0;n<=max;n++)choices.push({label:n?'Sacrificar '+n+' Tesoro'+(n>1?'s':''):'No sacrificar',value:n,score:n?n*3:0.1});this.ask(pl,name,'Cada Tesoro sacrificado da dañar dos veces a una criatura atacante.',{kind:'b2_treasure_double'},choices);return;}
  case 'ratsTrigger':{return;}
  case 'thirdResolution':{const me=src&&this.find(src.uid);if(!me)return;const key='b2r21:'+me.uid;const n=this.s[key]&&this.s[key].turn===this.s.turn?this.s[key].n+1:1;this.s[key]={turn:this.s.turn,n};if(n===3){p.manaPool=p.manaPool||{};p.manaPool.F=(p.manaPool.F||0)+4;this.log(name+': agregas cuatro manás rojos.');}return;}
  case 'millReturnRats':{const cards=this.millCards?this.millCards(pl,4):p.lib.splice(0,4);if(!this.millCards){p.grave.push(...cards);if(cards.length)this.emit({t:'mill',pl,ids:cards.map(c=>c.id)});}const rats=p.grave.filter(c=>C[c.id].type==='creature'&&MR.hasSubtype(C[c.id],'Rata')&&c.uid!==(src&&src.uid));if(!rats.length)return;this.ask(pl,name,'Recupera hasta dos Ratas de tu cementerio.',{kind:'b2_rats',picked:[]},rats.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:C[c.id].p||1})).concat([{label:'Terminar',value:null,score:0}]));return;}
  case 'askMill4':{this.ask(pl,name,'¿Mueles cuatro cartas para recuperar hasta dos Ratas?',{kind:'b2_yesno',c:bc,yes:[{k:'b2',a:'millReturnRats'}]},[{label:'Moler 4 y recuperar Ratas',value:true,score:p.lib.length>12?5:-1},{label:'No',value:false,score:0}]);return;}
  case 'payLifeSurveil':return;
  case 'loot':{this.draw(pl,1);if(this.s.winner===null)this.askDiscard(pl,{kind:'discard_only'});return;}
  case 'lootCounter':{this.draw(pl,1);if(this.s.winner!==null)return;const h=p.hand;if(!h.length)return;this.ask(pl,name,'Descarta una carta; después pon un contador +1/+1 sobre un Hada propia.',{kind:'b2_loot_counter',c:bc},h.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:-mv(c.id)})));return;}
  case 'gainPerIt':{if(it)this.gain(pl,Math.max(0,this.stats(it).t));else if(ctx.it&&ctx.it.lastStats)this.gain(pl,ctx.it.lastStats.t);return;}
  case 'hasteIt':{if(it&&!it.tkw.includes('haste'))it.tkw.push('haste');return;}
  case 'counterIt':{if(it)this.addCounters(it,o.n||1);return;}
  case 'tapPlayer':{for(const c of this.creatures(1-pl)){c.tapped=true;c.stun=1;this.emit({t:'tap',uid:c.uid});}return;}
  case 'blankEot':{if(t){t.b2blankTurn=this.s.turn;t.tapped=true;this.emit({t:'tap',uid:t.uid});}return;}
  case 'exileGraveCard':{const list=this.P(1-pl).grave.concat(this.P(pl).grave);if(!list.length)return;this.ask(pl,name,'Exilia una carta de un cementerio.',{kind:'b2_exile_grave'},list.map(c=>({label:C[c.id].name+(this.P(1-pl).grave.includes(c)?' (rival)':' (tuyo)'),id:c.id,value:c.uid,score:this.P(1-pl).grave.includes(c)?mv(c.id)+5:-5})).concat(o.optional?[{label:'No exiliar',value:null,score:0}]:[]));return;}
  case 'attachFromZones':{const list=p.hand.concat(p.grave).filter(c=>(C[c.id].types||[]).some(x=>x==='Aura'||x==='Equipment'||x==='Equipo'));const me=src&&this.find(src.uid);if(!list.length||!me)return;this.ask(pl,name,'Puedes poner un Aura o Equipo de tu mano o cementerio anexado a esta criatura.',{kind:'b2_attach_from',uid:me.uid},list.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})).concat([{label:'No',value:null,score:0}]));return;}
  case 'elementalEnterDmg':{if(it){const n=Math.max(0,this.stats(it).p);if(n)this.damageToPlayer(1-pl,n,pl,it);}return;}
  case 'dragonDmg':{const n=this.creatures(pl).filter(c=>this.hasType(c,'Dragón')).length;return this.b2op({k:'b2',a:'target',tg:'any',then:[{k:'dmg',n,w:'t'}]},ctx);}
  case 'treasureDmg':{const n=p.field.filter(c=>this.isTreasure(c)).length;if(!n)return;return this.b2op({k:'b2',a:'target',tg:'any',then:[{k:'dmg',n,w:'t'}]},ctx);}
  case 'artifactPump':{if(t&&src){const n=mv(t.id);const me=this.find(src.uid);if(!this.kw(t,'indestructible'))this.die([t]);if(me){me.tp+=n;this.emit({t:'pump',uid:me.uid,p:n,tt:0});}}return;}
  case 'oppPump':{if(t){t.tp+=o.p||0;t.tt+=o.t||0;this.emit({t:'pump',uid:t.uid,p:o.p||0,tt:o.t||0});}return;}
  case 'bearCounters':{return;}
  case 'counterNoop':return;
  case 'markChosen':{const me=src&&this.find(src.uid);if(me&&t)me.b2chosen={uid:t.uid,instance:t.instance};return;}
  case 'chosenKw':{const c=src&&src.b2chosen&&this.current(src.b2chosen);if(c)for(const k of o.kw)if(!c.tkw.includes(k))c.tkw.push(k);return;}
  case 'pumpTypeEot':{const n=o.pX?this.b2N(o.pX,ctx):0;for(const c of this.creatures(pl)){if(!this.hasType(c,o.sub))continue;if(o.other&&src&&c.uid===src.uid)continue;c.tp+=(o.p||0)+n;c.tt+=(o.t||0)+n;for(const k of o.kw||[])if(!c.tkw.includes(k))c.tkw.push(k);if((o.p||0)+n||(o.t||0)+n)this.emit({t:'pump',uid:c.uid,p:(o.p||0)+n,tt:(o.t||0)+n});}return;}
  case 'pumpPower4':{for(const c of this.creatures(pl).filter(c=>this.stats(c).p>=4)){c.tp+=1;c.tt+=1;if(!c.tkw.includes('trample'))c.tkw.push('trample');this.emit({t:'pump',uid:c.uid,p:1,tt:1});}return;}
  case 'setMode':{const me=src&&this.find(src.uid);if(me){me.b2mode=o.m;this.log(C[me.id].name+': modo '+o.m+'.');}return;}
  case 'sacSelf':{const me=src&&this.find(src.uid);if(me)this.b2Sacrifice([me]);return;}
  case 'sacT':{if(t)this.b2Sacrifice([t]);return;}
  case 'returnSelfTapped':{const g=p.grave,ix=g.findIndex(c=>c.uid===ctx.src.uid);if(ix>=0)this.enter(pl,g.splice(ix,1)[0],{tapped:true});return;}
  case 'loseMv':{if(t)this.hit(pl,mv(t.originalCardId||t.id));return;}
  case 'exileDyingOpp':{this.s.b2ExileDying={turn:this.s.turn,pl:1-pl};return;}
  case 'fightPair':{const a=this.find(ctx.targets[1]),b=this.find(ctx.targets[0]);if(a&&b){const pa=Math.max(0,this.stats(a).p),pb=Math.max(0,this.stats(b).p);this.emit({t:'strikes',hits:[{from:a.uid,to:b.uid,n:pa},{from:b.uid,to:a.uid,n:pb}]});this.hurt(b,pa,this.kw(a,'deathtouch'),pl,a);this.hurt(a,pb,this.kw(b,'deathtouch'),1-pl,b);}return;}
  case 'fightSelf':{const a=src&&this.find(src.uid);if(a&&t){const pa=Math.max(0,this.stats(a).p),pb=Math.max(0,this.stats(t).p);this.emit({t:'strikes',hits:[{from:a.uid,to:t.uid,n:pa},{from:t.uid,to:a.uid,n:pb}]});this.hurt(t,pa,this.kw(a,'deathtouch'),pl,a);this.hurt(a,pb,this.kw(t,'deathtouch'),1-pl,t);}return;}
  case 'millTake':{const cards=this.millCards?this.millCards(pl,o.n):p.lib.splice(0,o.n);if(!this.millCards){p.grave.push(...cards);if(cards.length)this.emit({t:'mill',pl,ids:cards.map(c=>c.id)});}const ok=cards.filter(c=>this.b2MatchCard(o.f,C[c.id],pl));if(!ok.length)return;this.ask(pl,name,'Lleva a tu mano una de las cartas molidas.',{kind:'b2_mill_take'},ok.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:mv(c.id)})).concat([{label:'Ninguna',value:null,score:0}]));return;}
  case 'classDraw':{const me=src&&this.find(src.uid);if(!me||(me.b2level||1)<3)return;return this.b2op({k:'b2',a:'target',tg:'own',beneficial:true,then:[{k:'ctr',n:1,w:'t'}]},ctx);}
  case 'oppDraw':{this.draw(1-pl,1);return;}
  case 'evokeSac':{const me=src&&this.find(src.uid);if(me)this.b2Sacrifice([me]);return;}
  case 'mode':{const m=cfg(C[ctx.src.id]).modes[ctx.mode||0];if(m)for(const op of m.ops)this.op(op,ctx);return;}
  default:this.log('Operación B2 desconocida: '+o.a);}
};
P.b2AskScry=function(pl,a){const card=a.cards[a.i],d=C[card.id],surveil=a.o.a==='surveil';const sc=d.type==='land'?(this.lands(pl).length<5?6:-2):mv(card.id)<=this.lands(pl).length+1?5:1;
  this.ask(pl,(surveil?'Vigilar ':'Adivinar ')+a.cards.length+' · '+(a.i+1)+'/'+a.cards.length,surveil?'Deja la carta arriba o ponla en tu cementerio.':'Deja la carta arriba o ponla en el fondo.',a,[{label:'Dejar arriba · '+d.name,id:card.id,value:'top',score:sc},{label:(surveil?'Al cementerio · ':'Al fondo · ')+d.name,id:card.id,value:'away',score:3}]);};

/* ── decisiones de B2 ── */
P.chooseExtra=function(index,inner){const q=this.s.pending;if(!q||q.type!=='choice'||!String(q.action.kind).startsWith('b2_'))return B.chooseExtra.call(this,index,inner);const ch=q.choices[index];if(!ch||ch.disabled)return false;
  const a=q.action,v=ch.value,pl=q.pl,p=this.P(pl);this.s.pending=null;let ok=true;
  switch(a.kind){
  case 'b2_mill_take':{if(v!=null){const ix=p.grave.findIndex(c=>c.uid===v);if(ix>=0){const c=p.grave.splice(ix,1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});}}break;}
  case 'b2_ability_sac':{a.picks.push(v);if(a.picks.length<a.n){const c=this.current(a.ref);const list=this.P(pl).field.filter(x=>c&&x.uid!==c.uid&&!a.picks.includes(x.uid)&&this.isCreature(x));this.ask(pl,'Coste',a.picks.length+'/'+a.n,a,list.map(x=>({label:'Sacrificar '+C[x.id].name,id:x.id,value:x.uid,score:(x.token?20:0)})));return true;}this._b2SacPaid=a.picks;ok=this.useAbility(pl,a.ref,a.k,a.target);break;}
  case 'b2_target':{const o=a.o;if(o.a==='targets'){if(v!=null){a.picked.push(v);if(a.picked.length<o.n){let list=this.legal(pl,{tg:o.tg},0,[]).filter(u=>!a.picked.includes(u));if(o.notSelf&&a.c.src)list=list.filter(u=>u!==a.c.src.uid);if(list.length){const cs=this.targetChoices(pl,list,o.tg==='own'||o.beneficial);cs.push({label:'Terminar',value:null,score:0.5});this.ask(pl,'Objetivos','Elegidos '+a.picked.length+' de '+o.n+'.',a,cs);return true;}}}this.crime(pl,a.picked);for(const u of a.picked)this.b2Continue(a.c,o.then,[u]);this.b2Continue(a.c,o.after||[]);break;}
    if(v==null)this.b2Continue(a.c,o.after||[],[]);else{this.crime(pl,[v]);this.b2Continue(a.c,o.then,[v].concat(o.keepTargets?a.c.targets:[]));}break;}
  case 'b2_choose':{if(v===-1)break;const x=a.o.options[v];if(x.tg)this.b2Continue(a.c,[{k:'b2',a:'target',tg:x.tg,then:x.ops,optional:x.optional,filter:x.filter}]);else this.b2Continue(a.c,x.ops);break;}
  case 'b2_scry':{if(v==='top')a.top.push(a.cards[a.i]);else if(a.o.a==='surveil'){p.grave.push(a.cards[a.i]);this.emit({t:'mill',pl,ids:[a.cards[a.i].id]});}else{p.lib.push(a.cards[a.i]);this.emit({t:'tobottom',pl,id:a.cards[a.i].id,uid:a.cards[a.i].uid});}a.i++;if(a.i<a.cards.length){this.b2AskScry(pl,a);return true;}p.lib.unshift(...a.top);this.b2Continue(a.c,a.o.then);break;}
  case 'b2_look':{const k=v;let took=null;if(k>=0){took=a.cards.splice(k,1)[0];if(a.battlefield)this.enter(pl,took,{});else{p.hand.push(took);this.emit({t:'draw',pl,uid:took.uid,id:took.id});}}this.shuffle(a.cards);p.lib.push(...a.cards);break;}
  case 'b2_reveal_put':{const k=a.cards.findIndex(c=>c.uid===v);if(k>=0)this.enter(pl,a.cards.splice(k,1)[0],{});p.lib.push(...a.cards);this.shuffle(p.lib);break;}
  case 'b2_tapuntap':{const c=this.find(a.uid);if(c){c.tapped=v==='tap';this.emit({t:v==='tap'?'tap':'untap',uid:c.uid});}break;}
  case 'b2_reanim_opp':{if(v!=null){const g=this.P(1-pl).grave,ix=g.findIndex(c=>c.uid===v);if(ix>=0){const card=g.splice(ix,1)[0];card.owner=1-pl;this.enter(pl,card,{});}}break;}
  case 'b2_search_equip':{if(v!=null){const ix=p.lib.findIndex(c=>c.uid===v);if(ix>=0)this.enter(pl,p.lib.splice(ix,1)[0],{});}this.shuffle(p.lib);break;}
  case 'b2_grave_attack':{if(v&&this.pay(pl,cost('2B'))){const ix=p.grave.findIndex(c=>c.uid===a.uid);if(ix>=0){const c=this.enter(pl,p.grave.splice(ix,1)[0],{tapped:true});c.sick=false;if(this.s.phase==='combat'){this.s.attackers.push(c.uid);this.emit({t:'attack',pl,uids:[c.uid]});}}}break;}
  case 'b2_keep_or_sac':{const c=this.find(a.uid);if(c){if(v&&this.pay(pl,cost(a.cost))){delete c.b2sacEnd;delete c.b2keepCost;}else this.b2Sacrifice([c]);}break;}
  case 'b2_opp_sac':{const me=this.find(a.uid),x=v!=null&&this.find(v);if(x&&me){this.b2Sacrifice([x]);me.tapped=true;this.addCounters(me,1);}break;}
  case 'b2_return_attacking':{if(v!=null){const ix=p.grave.findIndex(c=>c.uid===v);if(ix>=0){const c=this.enter(pl,p.grave.splice(ix,1)[0],{tapped:true});c.sick=false;c.b2sacEnd=this.s.turn;if(this.s.phase==='combat'){this.s.attackers.push(c.uid);}}}break;}
  case 'b2_put_hand':{if(v!=null){const ix=p.hand.findIndex(c=>c.uid===v);if(ix>=0){const c=this.enter(pl,p.hand.splice(ix,1)[0],{});c.tkw=(c.tkw||[]).concat('haste');c.b2sacEnd=this.s.turn;}}break;}
  case 'b2_treasure_double':{const tr=p.field.filter(c=>this.isTreasure(c)).slice(0,v);if(tr.length){this.b2Sacrifice(tr);const atk=this.s.attackers.map(u=>this.find(u)).filter(c=>c&&c.pl===pl).sort((x,y)=>this.stats(y).p-this.stats(x).p).slice(0,v);for(const c of atk)if(!c.tkw.includes('double'))c.tkw.push('double');}break;}
  case 'b2_rats':{if(v!=null){a.picked.push(v);const ix=p.grave.findIndex(c=>c.uid===v);if(ix>=0){const c=p.grave.splice(ix,1)[0];p.hand.push(c);this.emit({t:'draw',pl,uid:c.uid,id:c.id,from:'grave'});}if(a.picked.length<2){const rats=p.grave.filter(c=>C[c.id].type==='creature'&&MR.hasSubtype(C[c.id],'Rata'));if(rats.length){this.ask(pl,'Recupera Ratas','1 de 2.',a,rats.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:1})).concat([{label:'Terminar',value:null,score:0}]));return true;}}}break;}
  case 'b2_yesno':{if(v)this.b2Continue(a.c,a.yes);break;}
  case 'b2_loot_counter':{const ix=p.hand.findIndex(c=>c.uid===v);if(ix>=0){const c=p.hand.splice(ix,1)[0];p.grave.push(c);this.emit({t:'discard',pl,uid:c.uid,id:c.id});this.b2Continue(a.c,[{k:'b2',a:'target',tg:'own',filter:{sub:'Hada'},then:[{k:'ctr',n:1,w:'t'}]}]);}break;}
  case 'b2_exile_grave':{if(v!=null)for(let k=0;k<2;k++){const g=this.P(k).grave,ix=g.findIndex(c=>c.uid===v);if(ix>=0){const c=g.splice(ix,1)[0];this.P(k).exile.push(c);this.emit({t:'exile',pl:k,uid:c.uid,id:c.id});}}break;}
  case 'b2_attach_from':{if(v!=null){for(const z of ['hand','grave']){const ix=p[z].findIndex(c=>c.uid===v);if(ix>=0){const card=p[z].splice(ix,1)[0];const c=this.enter(pl,card,{});const me=this.find(a.uid);if(me&&c)c.attached={uid:me.uid,instance:me.instance};break;}}}break;}
  }
  if(!inner)this.continueAfterChoice();return ok!==false;};
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
