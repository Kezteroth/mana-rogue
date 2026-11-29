/* C6 (Capitán América) y C7 (Nick Fury): Teamwork, Power-up ampliado, Sagas, Escudo, Modificadas y Héroes. */
(function(MR){'use strict';
const {Duel,CARDS:C,AV_OPS:AV,parseCost}=MR,P=Duel.prototype,F=d=>MR.fxData(d),copy=x=>JSON.parse(JSON.stringify(x));
const B={};
for(const k of [
  'stats','kw','kws','hurt','die','enter','leave','afterCast','emit','avCombatHit','damageToPlayer',
  'finishStartTurn','chooseExtra','playable','mainPlayable','play','launch','canInstant','canBlock',
  'abilities','abilityCost','abilityOK','useAbility','addCounters','manaSources','payment','pay',
  'draw','spellCost','blanked','hexproof','start','beginCombat'
])B[k]=P[k];

const op=(a,o)=>Object.assign({k:'mech',a},o||{}),src=(g,c)=>c.src&&(g.current(c.src)||c.src);
const sources=(g,pl,key)=>g.P(pl).field.filter(c=>F(C[c.id])[key]&&!c._h34Blanked).map(c=>({c,d:C[c.id]}));
const named=(c,k)=>(c&&c.avCounters&&c.avCounters[k])||0;
const isHero=(g,c)=>!!c&&g.isCreature(c)&&g.hasType(c,'Héroe');
if(C.c6_020&&C.c6_020.mech)delete C.c6_020.mech.on;
const isModified=(g,c)=>{
  if(!c||!g.isCreature(c))return false;
  if((c.counters||0)>0)return true;
  if(Object.values(c.avCounters||{}).some(v=>v>0))return true;
  if((c.kwCounters||[]).length>0)return true;
  return g.P(c.pl).field.some(a=>a.attached&&a.attached.uid===c.uid&&(g.hasType(a,'Equipo')||g.hasType(a,'Aura')));
};
const queue=(g,pl,s,ops,it)=>g.q.push({pl,src:s,ops,name:C[s.id].name,it});
const none={label:'No hacerlo',value:null,score:0};

/* Helper: seleccionar criaturas enderezadas para Teamwork N */
function teamworkPlan(g,pl,need){
  const avail=g.creatures(pl).filter(c=>!c.tapped).sort((a,b)=>g.stats(a).p-g.stats(b).p);
  const chosen=[];let sum=0;
  for(const c of avail){const pw=Math.max(0,g.stats(c).p);if(pw<=0)continue;chosen.push(c);sum+=pw;if(sum>=need)return chosen;}
  return null;
}

/* Helper: disparar efecto al girarse una criatura durante el turno propio */
function onCreatureTapped(g,c,forTeamwork){
  if(!c||!g.isCreature(c))return;
  const pl=c.pl;
  if(forTeamwork&&F(C[c.id]).mariaHill34){
    g.addCounters(c,1);g.draw(pl,1);
  }
  if(g.s.active===pl&&c.h34FirstTapTurn!==g.s.turn){
    c.h34FirstTapTurn=g.s.turn;
    if(sources(g,pl,'capLivingLegend34').length){
      c.tapped=false;g.emit({t:'untap',uid:c.uid});
    }
  }
  if(F(C[c.id]).hawkeyeArrows34&&g.current(c)){
    queue(g,pl,c,[op('h34HawkeyeArrows')]);
  }
}

/* Contadores de escudo: previenen destrucción o daño */
P.hurt=function(c,n,dt,pl,source){
  if(c&&n>0&&F(C[c.id]).preventAllSelfDmg34)return 0;
  if(c&&n>0&&named(c,'shield')>0){
    c.avCounters.shield=Math.max(0,c.avCounters.shield-1);
    this.emit({t:'shield_block',uid:c.uid,n});
    this.log(C[c.id].name+' absorbe el daño con su contador de escudo.');
    return 0;
  }
  if(c&&n>1&&isHero(this,c)&&sources(this,c.pl,'hyperionShield34').length)n=1;
  const dealt=B.hurt.call(this,c,n,dt,pl,source);
  if(c&&dealt>0&&this.current(c)){
    if(F(C[c.id]).pantherReflect34)queue(this,c.pl,c,[op('h34PantherReflect',{n:dealt})]);
    if(F(C[c.id]).herculesDamage34&&c.h34HercTurn!==this.s.turn){c.h34HercTurn=this.s.turn;this.addCounters(c,dealt);}
    for(const s of sources(this,c.pl,'sheHulkReflect34'))if(s.c.h34SheHulkTurn!==this.s.turn){
      s.c.h34SheHulkTurn=this.s.turn;queue(this,c.pl,s.c,[op('h34PantherReflect',{n:dealt})]);
    }
  }
  return dealt;
};

P.damageToPlayer=function(pl,n,from,source){
  if(n>1&&sources(this,pl,'hyperionShield34').length)n=1;
  return B.damageToPlayer.call(this,pl,n,from,source);
};

P.die=function(list){
  const saved=[],rest=[];
  for(const c of (list||[])){
    if(c&&this.current(c)&&named(c,'shield')>0&&!c._h34Sacrificed){
      c.avCounters.shield=Math.max(0,c.avCounters.shield-1);
      c.damage=0;
      this.emit({t:'shield_block',uid:c.uid});
      this.log(C[c.id].name+' evita ser destruido removiendo un contador de escudo.');
      saved.push(c);
    } else rest.push(c);
  }
  if(!rest.length)return;
  const deadInfo=rest.map(c=>({uid:c.uid,owner:c.owner==null?c.pl:c.owner,pl:c.pl}));
  const r=B.die.call(this,rest);
  for(const info of deadInfo){
    const p=this.P(info.owner);
    const inGrave=p.grave.find(x=>x.uid===info.uid);
    if(inGrave)inGrave.h34GraveTurn=this.s.turn;
  }
  return r;
};

/* Antimaleficio por Captain America Super-Soldier y Kid Loki */
const fieldHas=(g,pl,key,fn)=>g.P(pl).field.some(x=>F(C[x.id])[key]&&(!fn||fn(x)));
P.hexproof=function(c){
  if(B.hexproof&&B.hexproof.call(this,c))return true;
  if(!c)return false;
  if(isHero(this,c)&&fieldHas(this,c.pl,'capShieldHexproof34',x=>x.uid!==c.uid&&named(x,'shield')>0))return true;
  if(c.h34CounterTurn===this.s.turn&&fieldHas(this,c.pl,'kidLokiHex34'))return true;
  return false;
};
P.kw=function(c,k){
  if(k==='hexproof'&&c){
    if(isHero(this,c)&&fieldHas(this,c.pl,'capShieldHexproof34',x=>x.uid!==c.uid&&named(x,'shield')>0))return true;
    if(c.h34CounterTurn===this.s.turn&&fieldHas(this,c.pl,'kidLokiHex34'))return true;
  }
  if(k==='unblockable'&&c&&F(C[c.id]).statureUnblock34&&this.stats(c).p<=1)return true;
  return B.kw.call(this,c,k);
};

P.canBlock=function(blk,atk){
  if(blk&&atk){
    if(F(C[atk.id]).antManEvade34&&this.stats(blk).p>this.stats(atk).p)return false;
    if(F(C[atk.id]).statureUnblock34&&this.stats(atk).p<=1)return false;
  }
  return B.canBlock.call(this,blk,atk);
};

/* Pérdida de habilidades por The Wondrous Wasp */
P.blanked=function(c){
  if(this._h34BlankedGuard)return false;
  this._h34BlankedGuard=true;
  try{
    if(B.blanked&&B.blanked.call(this,c))return true;
    if(!c)return false;
    for(const pl of [0,1]){
      for(const perm of this.P(pl).field)if(perm.h34WaspTarget&&perm.h34WaspTarget.uid===c.uid&&perm.h34WaspTarget.instance===c.instance&&F(C[perm.id]).waspSting34)return true;
    }
    return false;
  }finally{this._h34BlankedGuard=false;}
};

/* Estadísticas dinámicas: Door of Destinies */
P.stats=function(c){
  const s=B.stats.call(this,c);
  if(!c||!this.isCreature(c))return s;
  for(const perm of this.P(c.pl).field)if(F(C[perm.id]).doorDestinies34){
    const ch=named(perm,'charge');
    if(ch>0&&perm.chosenType&&this.hasType(c,perm.chosenType)){s.p+=ch;s.t+=ch;}
  }
  return s;
};

/* Contadores +1/+1: Shang-Chi duplicador, Invisible Woman, Kid Loki, Shang-Chi 10 rings */
P.addCounters=function(c,n){
  if(!c||!n||n<=0)return B.addCounters.call(this,c,n);
  const dbl=sources(this,c.pl,'doubleCounters34').length;
  if(dbl>0&&this.isCreature(c))n*=Math.pow(2,dbl);
  const before=c.counters||0;
  const out=B.addCounters.call(this,c,n);
  c.h34CounterTurn=this.s.turn;
  if(isHero(this,c)){
    for(const s of sources(this,c.pl,'sueStorm34'))if(s.c.uid!==c.uid&&s.c.h34SueTurn!==this.s.turn){
      s.c.h34SueTurn=this.s.turn;
      this.createTokens(c.pl,'c7t_wall04',1);
    }
  }
  if(F(C[c.id]).shangChiRings34&&before<10&&(c.counters||0)>=10){
    this.draw(c.pl,5);this.gain(c.pl,5);
    this.log('¡Shang-Chi alcanza 10 contadores: robas 5 cartas y ganas 5 vidas!');
  }
  return out;
};

/* Flash condicional: Blur of Heroism, Captain Mar-Vell, Quicksilver Speedster, Quantum Reduction (Teamwork 2) */
P.canInstant=function(pl){
  if(sources(this,1-pl,'silenceOppTurn34').length&&this.s.active===1-pl)return false;
  return B.canInstant.call(this,pl);
};
P.playable=function(pl,uid){
  if(sources(this,1-pl,'silenceOppTurn34').length&&this.s.active===1-pl)return false;
  const c=this.P(pl).hand.find(x=>x.uid===uid);
  if(c){
    const d=C[c.id],f=F(d);
    const hasHeroFlash=MR.hasSubtype(d,'Héroe')&&sources(this,pl,'heroFlash34').length>0;
    const hasMarVell=sources(this,pl,'marVellFlash34').length>0&&this.s.h34OppCastTurn===this.s.turn&&this.s.h34OppCastPl===1-pl;
    const hasSpeedster=sources(this,pl,'speedsterFlash34').some(s=>s.c.tapped);
    const hasTwFlash=f.teamworkFlash34&&teamworkPlan(this,pl,f.teamwork34||2);
    if((hasHeroFlash||hasMarVell||hasSpeedster||hasTwFlash)&&!(d.kw||[]).includes('flash')&&d.type!=='instant'&&d.type!=='land'&&this.canInstant(pl)){
      const orig=d.kw;d.kw=(orig||[]).concat('flash');
      let ok=false;try{ok=B.playable.call(this,pl,uid);}finally{d.kw=orig;}
      return ok;
    }
  }
  return B.playable.call(this,pl,uid);
};

/* Descuento de Herald's Horn (Avengers Monitoring Station) */
P.spellCost=function(pl,d,opt){
  const cost=B.spellCost.call(this,pl,d,opt);
  if(d&&d.type==='creature'){
    for(const s of sources(this,pl,'heraldsHorn34'))if(s.c.chosenType&&MR.hasSubtype(d,s.c.chosenType)){
      cost.g=Math.max(0,cost.g-1);
    }
  }
  return cost;
};

/* Chromatic Lantern + Quinjet Technician + Shang-Chi Master of Kung Fu + Avengers Tower */
P.hasLanternMana=function(pl){return sources(this,pl,'chromatic34').length>0;};
P.manaSources=function(pl,opt){
  const list=B.manaSources.call(this,pl,opt)||[];
  if(this.hasLanternMana(pl)){
    for(const s of list){
      const c=s.card;
      if(c&&c.uid===s.uid&&C[c.id].type==='land'){
        s.colors=[...new Set(s.colors+'SMNFV')].join('');
      }
    }
  }
  return list;
};

/* Entradas al campo: Captain America Team Leader, Marvel Boy, Nighthawk, Hawkeye Trick Shot, Mister Fantastic, Sagas, Jane Foster */
P.enter=function(pl,card,opt){
  const c=B.enter.call(this,pl,card,opt);
  if(!c)return c;
  const d=C[c.id],f=F(d);
  if(f.saga34){
    this.cpCounter(c,'lore',1);
    queue(this,pl,c,[op('h34SagaChapter',{saga:f.saga34,ch:1})]);
  }
  if(f.doorDestinies34&&!c.chosenType){
    queue(this,pl,c,[op('h34DoorChooseType')]);
  }
  if(isHero(this,c)){
    this.s.h34HeroEntered=this.s.h34HeroEntered||{};this.s.h34HeroEntered[pl]=this.s.turn;
    for(const s of sources(this,pl,'capTeamLeader34'))if(s.c.uid!==c.uid){
      if(!c.tkw.includes('vigilance'))c.tkw.push('vigilance');
      if(!c.tkw.includes('haste'))c.tkw.push('haste');
      this.addCounters(c,1);this.addCounters(s.c,1);
    }
    for(const s of sources(this,pl,'nighthawk34'))queue(this,pl,s.c,[op('h34NighthawkBuff')]);
    for(const s of sources(this,pl,'hawkeyeTrickShot34'))queue(this,pl,s.c,[op('h34TrickShot')]);
  }
  if(this.isCreature(c)){
    for(const s of sources(this,pl,'marvelBoy34'))if(s.c.uid!==c.uid)this.addCounters(s.c,1);
    if(!card._doorChargedTurn||card._doorChargedTurn!==this.s.turn){
      for(const s of sources(this,pl,'doorDestinies34'))if(s.c.chosenType&&this.hasType(c,s.c.chosenType)){
        this.cpCounter(s.c,'charge',1);
      }
    }
  }
  if(c.token){
    for(const s of sources(this,pl,'reedTokenDraw34'))if(s.c.h34ReedTurn!==this.s.turn){
      s.c.h34ReedTurn=this.s.turn;this.draw(pl,1);
    }
  }
  if(this.hasType(c,'Equipo')){
    for(const s of sources(this,pl,'janeThor34'))this.draw(pl,1);
  }
  return c;
};

/* Salida de Civil War devuelve criaturas robadas */
P.leave=function(c){
  if(c&&c.h34Stolen&&c.h34Stolen.length){
    for(const ref of c.h34Stolen){
      const t=this.current(ref);
      if(t&&t.pl!==t.owner){
        const cur=this.P(t.pl).field,idx=cur.findIndex(x=>x.uid===t.uid);
        if(idx>=0){cur.splice(idx,1);t.pl=t.owner;this.P(t.owner).field.push(t);}
      }
    }
    c.h34Stolen=[];
  }
  return B.leave?B.leave.call(this,c):undefined;
};

/* Lanzamiento con Teamwork N */
function teamworkPick(g,pl,a,picked=[]){
  const d=C[a.card.id],need=F(d).teamwork34;
  const selected=picked.map(ref=>g.current(ref)).filter(c=>c&&c.pl===pl&&!c.tapped);
  const total=selected.reduce((n,c)=>n+g.stats(c).p,0);
  const available=g.creatures(pl).filter(c=>!c.tapped&&!selected.includes(c));
  const choices=available.map(c=>({label:'Girar '+C[c.id].name+' ('+g.stats(c).p+')',
    id:c.id,value:{uid:c.uid,instance:c.instance},score:Math.max(-4,g.stats(c).p)}));
  let canPay=false;
  if(total>=need){
    for(const c of selected)c.tapped=true;
    try{canPay=g.payment(pl,g.spellCost(pl,d,a))!==null;}finally{for(const c of selected)c.tapped=false;}
  }
  choices.push({label:'Confirmar Teamwork',value:'confirm',disabled:!canPay,score:25},
    {label:'Lanzar sin Teamwork',value:'skip',score:0});
  g.ask(pl,d.name+' · Teamwork '+need,'Elige criaturas enderezadas. Fuerza elegida: '+total+'.',
    {kind:'h34_teamwork_pick',a:copy(a),picked},choices);
}
P.h34TeamworkTap=function(c){onCreatureTapped(this,c,true);};
P.launch=function(pl,a){
  const d=C[a.card.id],f=F(d);
  if(f.teamwork34&&!a._twChecked){
    const plan=teamworkPlan(this,pl,f.teamwork34);
    if(plan&&plan.length){
      if(f.counterTax34){teamworkPick(this,pl,a);return true;}
      const names=plan.map(x=>C[x.id].name).join(', ');
      this.ask(pl,d.name+' · Teamwork '+f.teamwork34,'¿Girar '+names+' para activar Teamwork?',{
        kind:'h34_teamwork',pl,a:copy(a),uids:plan.map(x=>x.uid)
      },[
        {label:'Usar Teamwork (girar '+names+')',value:true,score:25},
        {label:'Lanzar sin Teamwork',value:false,score:5}
      ]);
      return true;
    }
  }
  if(a.teamwork)this.s.h34LastTeamwork=a.card.uid;return B.launch.call(this,pl,a);
};

P.afterCast=function(pl,a){
  B.afterCast.call(this,pl,a);
  this.s.h34OppCastTurn=this.s.turn;this.s.h34OppCastPl=pl;
  const d=C[a.card.id];
  if(d&&d.type==='creature'){
    let doorHit=false;
    for(const s of sources(this,pl,'doorDestinies34'))if(s.c.chosenType&&MR.hasSubtype(d,s.c.chosenType)){
      this.cpCounter(s.c,'charge',1);doorHit=true;
    }
    if(doorHit&&a.card)a.card._doorChargedTurn=this.s.turn;
  }
};

/* Robo de cartas: Black Widow, King T'Challa, Iron Man Armored Avenger, Shang-Chi Ten Rings */
P.draw=function(pl,n){
  const before=this.P(pl).hand.length;
  const res=B.draw.call(this,pl,n);
  const gained=Math.max(0,this.P(pl).hand.length-before);
  if(gained>0){
    const key='h34Draws_'+pl;
    const prev=this.s[key+'_turn']===this.s.turn?(this.s[key]||0):0;
    const now=prev+gained;
    this.s[key+'_turn']=this.s.turn;this.s[key]=now;
    for(let k=0;k<gained;k++){
      for(const s of sources(this,pl,'shangChiRings34'))this.addCounters(s.c,1);
      for(const s of sources(this,pl,'ironManDrawCounter34'))queue(this,pl,s.c,[op('h34IronManCounter')]);
    }
    if(prev<2&&now>=2){
      for(const s of sources(this,1-pl,'blackWidow34')){this.addCounters(s.c,1);this.draw(1-pl,1);}
      for(const p2 of [0,1])for(const s of sources(this,p2,'tchallaDraw34'))if(!this._h34TchallaLock){
        this._h34TchallaLock=true;try{this.draw(p2,1);}finally{this._h34TchallaLock=false;}
      }
    }
  }
  return res;
};

/* Inicio de turno: Sagas (II y III), Giant-Man maná en Main 1, Quicksilver mano inicial */
P.start=function(){
  const res=B.start?B.start.call(this):undefined;
  for(const pl of [0,1]){
    const p=this.P(pl),qs=p.hand.find(c=>F(C[c.id]).openingHand34);
    if(qs){
      const idx=p.hand.indexOf(qs);p.hand.splice(idx,1);
      this.enter(pl,qs,{});
      this.log(C[qs.id].name+' comienza la partida directamente en el campo de batalla.');
    }
  }
  return res;
};

P.finishStartTurn=function(pl){
  B.finishStartTurn.call(this,pl);
  if(this.s.phase==='main1'&&this.s.active===pl){
    for(const s of sources(this,pl,'giantManMana34'))if(s.c.h34GmTurn!==this.s.turn){
      s.c.h34GmTurn=this.s.turn;
      const cnt=this.creatures(pl).filter(c=>this.stats(c).p>=4).length;
      if(cnt>0)queue(this,pl,s.c,[op('addMana',{colors:'V'.repeat(cnt)})]);
    }
    for(const s of sources(this,pl,'saga34'))if(s.c.h34SagaTurn!==this.s.turn){
      s.c.h34SagaTurn=this.s.turn;
      const next=named(s.c,'lore')+1;
      this.cpCounter(s.c,'lore',1);
      queue(this,pl,s.c,[op('h34SagaChapter',{saga:F(s.d).saga34,ch:next})]);
    }
    this.flush();
  }
};

/* Eventos de combate: ataque solitario, Avengers Assemble, Daredevil, Director Nick Fury, Cosmic Cube, Champions from Beyond, Cap's Shield, War Machine, Iron Man Armored */
P.emit=function(e){
  const r=B.emit.call(this,e);
  if(e.t==='attack'){
    const cs=(e.uids||[]).map(u=>this.find(u)).filter(Boolean);
    if(cs.length){
      const pl=cs[0].pl;
      if(cs.some(c=>isHero(this,c))){this.s.h34HeroAttacked=this.s.h34HeroAttacked||{};this.s.h34HeroAttacked[pl]=this.s.turn;}
      for(const c of cs)if(c.tapped)onCreatureTapped(this,c,false);
      if(cs.length===1){
        const solo=cs[0];
        for(const s of sources(this,pl,'attackAlone34')){
          const cfg=F(s.d).attackAlone34;
          if(cfg.p||cfg.t)this.op({k:'pump',w:'t',p:cfg.p||0,t:cfg.t||0}, {pl,src:s.c,targets:[solo.uid]});
          for(const kw of (cfg.kw||[]))if(!solo.tkw.includes(kw))solo.tkw.push(kw);
        }
        if(F(C[solo.id]).selfAttackAlone34){
          const cfg=F(C[solo.id]).selfAttackAlone34;
          this.op({k:'pump',w:'self',p:cfg.p||0,t:cfg.t||0,kw:cfg.kw||[]},{pl,src:solo,targets:[]});
        }
      }
      for(const s of sources(this,pl,'directorFury34'))queue(this,pl,s.c,[op('lookTake',{n:4,f:{sub:'Héroe'}})]);
      for(const s of sources(this,pl,'daredevil34'))queue(this,pl,s.c,[op('h34Daredevil')]);
      for(const s of sources(this,pl,'cosmicCube34')){
        const maxP=Math.max(0,...cs.map(c=>this.stats(c).p));
        queue(this,pl,s.c,[op('h34CosmicCube',{maxP})]);
      }
      for(const s of sources(this,pl,'championsBeyond34')){
        if(cs.length>=4)queue(this,pl,s.c,[op('scry',{n:2}),{k:'draw',n:1}]);
        if(cs.length>=8)for(const a of cs)this.op({k:'pump',w:'t',p:4,t:4},{pl,src:s.c,targets:[a.uid]});
      }
      for(const s of sources(this,pl,'capShieldTap34'))if(s.c.attached&&cs.some(x=>x.uid===s.c.attached.uid)){
        queue(this,pl,s.c,[op('h34TapOpp')]);
      }
      for(const s of sources(this,pl,'ironManModifiedFly34'))if(cs.some(x=>x.uid===s.c.uid)){
        for(const a of cs)if(a.uid!==s.c.uid&&isModified(this,a)&&!a.tkw.includes('flying'))a.tkw.push('flying');
      }
    }
  }
  return r;
};

/* Daño de combate a jugador: Ant-Man Tesoros, The Thing Ben Grimm */
P.avCombatHit=function(c,def,n){
  B.avCombatHit.call(this,c,def,n);
  if(!c||n<=0)return;
  if(F(C[c.id]).antManTreasure34)this.createTokens(c.pl,'ct_treasure',n);
  if(isHero(this,c)){
    for(const s of sources(this,c.pl,'benGrimm34'))if(s.c.h34BenTurn!==this.s.turn){
      s.c.h34BenTurn=this.s.turn;this.addCounters(s.c,2);
    }
  }
};

/* Paso final: Avengers Assemble! y retorno de S.H.I.E.L.D. Flying Car */
MR.END_STAGES=MR.END_STAGES||[];
MR.END_STAGES.push({
  id:'heroes034_end',order:58,
  run(pl){
    const g=this;
    for(const s of sources(g,pl,'avengersAssemble34')){
      const hit=(g.s.h34HeroAttacked&&g.s.h34HeroAttacked[pl]===g.s.turn)||(g.s.h34HeroEntered&&g.s.h34HeroEntered[pl]===g.s.turn);
      if(hit)g.draw(pl,1);
    }
    const delayed=g.s.h34EndReturn||[];
    if(delayed.length){
      g.s.h34EndReturn=[];
      for(const ref of delayed){
        const p=g.P(ref.owner),idx=p.exile.findIndex(x=>x.uid===ref.uid);
        if(idx>=0){const card=p.exile.splice(idx,1)[0];g.enter(ref.owner,card,{});}
      }
    }
  }
});

/* Power-up 034 + Ability Haste (Shang-Chi Master of Kung Fu) */
P.abilities=function(c){
  const list=B.abilities.call(this,c);
  const f=c&&F(C[c.id]);
  if(f&&f.powerup34){
    const pu=f.powerup34;
    list.push({label:pu.label||'Power-up',cost:pu.cost,powerup34:pu,powerup:true});
  }
  return list;
};

P.abilityCost=function(c,a){
  if(a&&a.powerup34){
    const pl=c.pl;
    if(sources(this,pl,'freePowerup34').length&&this.s.h34FreePuTurn!==this.s.turn&&this.s.active===pl&&!a.powerup34.x){
      return {g:0,c:[],fromHand:false};
    }
    let cost=parseCost(a.powerup34.cost||'');
    cost.fromHand=false;
    if(c.enteredTurn===this.s.turn){
      const pc=parseCost(C[c.id].cost);
      cost.g=Math.max(0,cost.g-pc.g);
      for(const col of pc.c){const idx=cost.c.indexOf(col);if(idx>=0)cost.c.splice(idx,1);}
    }
    return cost;
  }
  return B.abilityCost.call(this,c,a);
};

P.abilityOK=function(c,a,k){
  if(a&&a.powerup34){
    if(c.h34PuUsed)return false;
    if(!this.canInstant(c.pl))return false;
    const cost=this.abilityCost(c,a);
    return this.payment(c.pl,cost)!==null;
  }
  if(a&&a.tap&&c&&this.isCreature(c)&&c.sick&&!this.kw(c,'haste')&&sources(this,c.pl,'abilityHaste34').length){
    const orig=c.sick;c.sick=false;
    let ok=false;try{ok=B.abilityOK.call(this,c,a,k);}finally{c.sick=orig;}
    return ok;
  }
  return B.abilityOK.call(this,c,a,k);
};

P.useAbility=function(pl,source,k,...rest){
  const c=this.current(source),a=c&&this.abilities(c)[k];
  if(c&&a&&a.powerup34){
    if(!this.abilityOK(c,a,k))return false;
    const pu=a.powerup34;
    const isFree=sources(this,pl,'freePowerup34').length&&this.s.h34FreePuTurn!==this.s.turn&&this.s.active===pl&&!pu.x;
    const cost=this.abilityCost(c,a);
    if(!this.pay(pl,cost))return false;
    if(isFree)this.s.h34FreePuTurn=this.s.turn;
    c.h34PuUsed=true;
    for(const s of sources(this,pl,'marvelBoy34'))this.addCounters(s.c,1);
    if(pu.x){
      let extra=0;
      while(extra<6&&this.payment(pl,{g:1,c:[]})!==null){if(!this.pay(pl,{g:1,c:[]}))break;extra++;}
      if(extra>0)this.addCounters(c,extra);
    } else if(pu.n){
      this.addCounters(c,pu.n);
    }
    if(pu.kwCounter&&this.addKwCounter)this.addKwCounter(c,pu.kwCounter);
    else if(pu.kwCounter&&!c.tkw.includes(pu.kwCounter))c.tkw.push(pu.kwCounter);
    if(pu.tempKw)for(const kw of pu.tempKw)if(!c.tkw.includes(kw))c.tkw.push(kw);
    if(pu.teamPump)for(const ally of this.creatures(pl))if(ally.uid!==c.uid)this.op({k:'pump',w:'t',p:pu.teamPump[0],t:pu.teamPump[1]},{pl,src:c,targets:[ally.uid]});
    if(pu.token)this.createTokens(pl,pu.token,1);
    if(pu.drawFerocious){const n=this.creatures(pl).filter(x=>this.stats(x).p>=4).length;if(n>0)this.draw(pl,n);}
    if(pu.ping){const foe=this.creatures(1-pl)[0];if(foe)this.hurt(foe,pu.ping,false,pl,c);else this.damageToPlayer(1-pl,pu.ping,pl,c);}
    if(pu.ironFistDmg){
      let rem=pu.ironFistDmg;
      for(const foe of this.creatures(1-pl)){if(rem<=0)break;const need=Math.min(rem,Math.max(1,this.stats(foe).t-(foe.damage||0)));this.hurt(foe,need,false,pl,c);rem-=need;}
      if(rem>0)this.damageToPlayer(1-pl,rem,pl,c);
    }
    if(pu.impulse){
      const p=this.P(pl),top=p.lib.shift();
      if(top){top.playPl=pl;top.playUntil=this.s.turn+2;p.exile.push(top);this.emit({t:'exile',pl,uid:top.uid,id:top.id});}
    }
    if(pu.nickFuryDeploy){
      const p=this.P(pl),top=p.lib.splice(0,7);
      const valid=top.filter(x=>{const d=C[x.id];return MR.hasSubtype(d,'Héroe')||MR.hasSubtype(d,'Equipo')||MR.hasSubtype(d,'Vehículo');});
      if(valid.length){
        const best=valid.sort((a1,b1)=>parseCost(C[b1.id].cost).mv-parseCost(C[a1.id].cost).mv)[0];
        const rest=top.filter(x=>x.uid!==best.uid);this.shuffle(rest);p.lib.push(...rest);
        const entered=this.enter(pl,best,{});
        if(entered&&C[entered.id+'__b']&&this.transform)this.transform(entered);
      } else {this.shuffle(top);p.lib.push(...top);}
    }
    this.flush();
    return true;
  }
  const origSick=c&&c.sick;
  if(c&&a&&a.tap&&origSick&&sources(this,pl,'abilityHaste34').length)c.sick=false;
  const out=B.useAbility.call(this,pl,source,k,...rest);
  if(c&&a&&a.tap&&out)onCreatureTapped(this,c,false);
  return out;
};

/* Elecciones personalizadas */
P.chooseExtra=function(index,inner){
  const q=this.s.pending;
  if(!q||q.type!=='choice'||!String(q.action&&q.action.kind).startsWith('h34_'))return B.chooseExtra.call(this,index,inner);
  const ch=q.choices[index];if(!ch||ch.disabled)return false;
  const a=q.action,v=ch.value,pl=q.pl;
  this.s.pending=null;
  if(a.kind==='h34_door_type'){
    const perm=this.find(a.src);
    if(perm&&v){perm.chosenType=v;this.log(`${C[perm.id].name}: tipo elegido — ${v}.`);}
  } else if(a.kind==='h34_trickshot'){
    const s=a.src?this.find(a.src):null,n=a.n||1;
    if(v&&v.kind==='perm'){const t=this.find(v.uid);if(t)this.hurt(t,n,false,pl,s);}
    else if(v&&v.kind==='player'){this.damageToPlayer(v.pl,n,pl,s);}
  } else if(a.kind==='h34_teamwork_pick'){
    if(v!=='confirm'&&v!=='skip'){teamworkPick(this,pl,a.a,[...a.picked,v]);return true;}
    const cast=a.a;cast._twChecked=true;
    if(v==='confirm'){cast.teamwork=true;cast.teamworkRefs=a.picked;}
    this.launch(pl,cast);
  } else if(a.kind==='h34_teamwork'){
    const cast=a.a;cast._twChecked=true;
    if(v){
      cast.teamwork=true;
      this.s.h34LastTeamwork=cast.card.uid;
      for(const uid of a.uids){
        const c=this.find(uid);
        if(c&&!c.tapped){c.tapped=true;this.emit({t:'tap',uid:c.uid});onCreatureTapped(this,c,true);}
      }
    }
    B.launch.call(this,pl,cast);
  } else if(a.kind==='h34_pick_card'){
    const Ppl=this.P(pl),top=a.cards||[];
    if(v){
      const chosen=top.find(x=>x.uid===v);
      const rest=top.filter(x=>x.uid!==v);
      this.shuffle(rest);Ppl.lib.push(...rest);
      if(chosen){if(a.to==='field')this.enter(pl,chosen,{});else Ppl.hand.push(chosen);}
    } else {this.shuffle(top);Ppl.lib.push(...top);}
  } else if(a.kind==='h34_austere'){
    const modes=v||[];
    for(const m of modes){
      const kill=[];
      for(const Ppl of this.s.players)for(const c of Ppl.field){
        const d=C[c.id],mv=parseCost(d.cost).mv||0;
        if(m==='art'&&this.permanentType(c,'artifact'))kill.push(c);
        else if(m==='ench'&&this.permanentType(c,'enchantment'))kill.push(c);
        else if(m==='small'&&this.isCreature(c)&&mv<=3)kill.push(c);
        else if(m==='big'&&this.isCreature(c)&&mv>=4)kill.push(c);
      }
      if(kill.length)this.die(kill);
    }
  } else if(a.kind==='h34_palisade'){
    const keep=v||'Héroe';
    for(const side of [0,1]){
      const list=this.creatures(side).filter(c=>!this.hasType(c,keep));
      for(const c of list)this.bounce(c);
    }
  } else if(a.kind==='h34_kunlun'){
    if(v==='discard'){
      const h=this.P(pl).hand;
      if(h.length){
        const landExcess=this.lands(pl).length>=5?8:0;
        const opts=h.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'?landExcess:0)-(parseCost(C[c.id].cost).mv||0)}));
        this.ask(pl,"K'un-Lun Warrior · descartar",'Elige qué carta descartar para robar 1 carta.',{kind:'h34_discard_draw',src:a.src},opts.concat([{label:'Cancelar',value:null,score:-5}]));
        return true;
      }
    } else if(v==='sac'){
      const arts=this.P(pl).field.filter(x=>this.permanentType(x,'artifact'));
      if(arts.length===1){arts[0]._h34Sacrificed=true;this.die([arts[0]]);this.draw(pl,1);}
      else if(arts.length>1){
        const opts=arts.map(c=>({label:'Sacrificar '+C[c.id].name,id:c.id,value:c.uid,score:c.token?8:-(parseCost(C[c.id].cost).mv||0)}));
        this.ask(pl,"K'un-Lun Warrior · sacrificar",'Elige qué artefacto sacrificar para robar 1 carta.',{kind:'h34_sac_draw'},opts.concat([{label:'Cancelar',value:null,score:-5}]));
        return true;
      }
    }
  } else if(a.kind==='h34_discard_draw'){
    if(v!=null){
      const h=this.P(pl).hand,ix=h.findIndex(x=>x.uid===v);
      if(ix>=0){
        const disc=h.splice(ix,1)[0];
        this.P(pl).grave.push(disc);
        this.emit({t:'discard',pl,uid:disc.uid,id:disc.id});
        this.log(this.who(pl)+' descarta '+C[disc.id].name+' y roba 1 carta.');
        this.draw(pl,1);
      }
    }
  } else if(a.kind==='h34_sac_draw'){
    if(v!=null){
      const art=this.P(pl).field.find(x=>x.uid===v);
      if(art){art._h34Sacrificed=true;this.die([art]);this.draw(pl,1);}
    }
  } else if(a.kind==='h34_contract'){
    const me=a.src&&this.find(a.src);
    if(v==='sac'){
      const arts=this.P(pl).field.filter(x=>this.permanentType(x,'artifact'));
      const art=arts.find(x=>this.isTreasure&&this.isTreasure(x))||arts[0];
      if(art){art._h34Sacrificed=true;this.die([art]);if(me)this.op({k:'pump',w:'self',p:2,t:0},{pl,src:me,targets:[]});}
    } else if(v==='discard'){
      const h=this.P(pl).hand;
      if(h.length){
        const landExcess=this.lands(pl).length>=5?8:0;
        const opts=h.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'?landExcess:0)-(parseCost(C[c.id].cost).mv||0)}));
        this.ask(pl,'Contract Hero · descartar','Elige qué carta descartar para darle +2/+0.',{kind:'h34_discard_pump',src:a.src},opts.concat([{label:'Cancelar',value:null,score:-5}]));
        return true;
      }
    }
  } else if(a.kind==='h34_discard_pump'){
    if(v!=null){
      const h=this.P(pl).hand,ix=h.findIndex(x=>x.uid===v);
      if(ix>=0){
        const disc=h.splice(ix,1)[0];
        this.P(pl).grave.push(disc);
        this.emit({t:'discard',pl,uid:disc.uid,id:disc.id});
        this.log(this.who(pl)+' descarta '+C[disc.id].name+'.');
        const me=a.src&&this.find(a.src);
        if(me)this.op({k:'pump',w:'self',p:2,t:0},{pl,src:me,targets:[]});
      }
    }
  } else if(a.kind==='h34_daredevil'){
    if(v){
      const p=this.P(pl),ix=p.lib.findIndex(x=>x.uid===a.cardUid);
      const top=ix>=0?p.lib.splice(ix,1)[0]:p.lib.shift();
      if(top){
        top.playPl=pl;top.playUntil=this.s.turn;p.exile=p.exile||[];p.exile.push(top);
        this.emit({t:'exile',pl,uid:top.uid,id:top.id});
        this.log('Daredevil exilia '+C[top.id].name+' (jugable este turno).');
        const me=a.src&&this.find(a.src);
        if(me&&MR.hasSubtype(C[top.id],'Héroe'))this.op({k:'pump',w:'self',p:2,t:1},{pl,src:me,targets:[]});
      }
    }
  } else if(a.kind==='h34_hawkeye'){
    const me=a.src&&this.find(a.src);
    if(v&&me&&this.payment(pl,{g:1,c:[]})!==null&&this.pay(pl,{g:1,c:[]})){
      if(v==='explosive'){
        this.damageToPlayer(1-pl,2,pl,me);
      } else if(v==='net'){
        const foe=this.creatures(1-pl).find(c=>!c.tapped);
        if(foe){foe.tapped=true;this.emit({t:'tap',uid:foe.uid});this.log('Hawkeye gira '+C[foe.id].name+'.');}
      } else if(v==='boomerang'){
        const h=this.P(pl).hand;
        if(h.length){
          const landExcess=this.lands(pl).length>=5?8:0;
          const opts=h.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:(C[c.id].type==='land'?landExcess:0)-(parseCost(C[c.id].cost).mv||0)}));
          this.ask(pl,'Hawkeye · Flecha bumerán','Elige qué carta descartar para robar 1 carta.',{kind:'h34_discard_draw',src:a.src},opts);
          return true;
        }
      }
    }
  }
  if(!inner)this.continueAfterChoice();
  return true;
};

/* Operaciones AV_OPS para todas las cartas C6 y C7 */
Object.assign(AV,{
  h34CounterOtherHeroes(o,ctx){const g=this;const s=src(g,ctx);for(const c of g.creatures(ctx.pl))if(!s||c.uid!==s.uid)if(isHero(g,c))g.addCounters(c,1);},
  h34BuckyLook(o,ctx){const g=this;
    const p=g.P(ctx.pl),top=p.lib.splice(0,4);
    const valid=top.filter(x=>{const d=C[x.id];return MR.hasSubtype(d,'Equipo')||MR.hasSubtype(d,'Héroe')||MR.hasSubtype(d,'Soldado');});
    if(!valid.length){g.shuffle(top);p.lib.push(...top);return;}
    g.ask(ctx.pl,'Bucky Barnes · elegir carta','Pon en tu mano un Equipo, Héroe o Soldado.',{kind:'h34_pick_card',cards:top,to:'hand'},
      valid.map(x=>({label:C[x.id].name,id:x.id,value:x.uid,score:parseCost(C[x.id].cost).mv+4})).concat([none]));
  },
  h34Unbowed(o,ctx){const g=this;
    for(const c of g.creatures(ctx.pl))if(g.hasType(c,'Soldado')||g.hasType(c,'Héroe'))if(!c.tkw.includes('indestructible'))c.tkw.push('indestructible');
  },
  h34WingsBuff(o,ctx){const g=this;
    const s=src(g,ctx);if(!s)return;const x=Math.max(0,g.stats(s).t);if(!x)return;
    for(const c of g.creatures(ctx.pl))if(c.uid!==s.uid&&isHero(g,c))g.op({k:'pump',w:'t',p:x,t:x},{pl:ctx.pl,src:s,targets:[c.uid]});
  },
  h34ChampionsEtb(o,ctx){const g=this;const n=ctx.x||0;if(n>0)g.createTokens(ctx.pl,'c6t_hero11',n);},
  h34Crossover(o,ctx){const g=this;
    const p=g.P(ctx.pl);
    for(let i=0;i<2;i++){const c=p.lib.shift();if(c){c.playPl=ctx.pl;c.playUntil=g.s.turn+2;p.exile.push(c);g.emit({t:'exile',pl:ctx.pl,uid:c.uid,id:c.id});}}
    if(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid))g.createTokens(ctx.pl,'ct_treasure',1);
  },
  h34Daredevil(o,ctx){const g=this;
    const p=g.P(ctx.pl),s=src(g,ctx),top=p.lib[0];if(!top)return;
    const td=C[top.id],hero=MR.hasSubtype(td,'Héroe');
    const desc='Carta superior: '+td.name+'. ¿Exiliarla para poder jugarla este turno?'+(hero?' Como es Héroe, Daredevil obtiene +2/+1 hasta fin de turno.':'');
    g.ask(ctx.pl,'Daredevil · Sentido de radar',desc,{kind:'h34_daredevil',src:s&&s.uid,cardUid:top.uid},[
      {label:'Exiliar '+td.name+' (jugable este turno)',id:top.id,value:true,score:hero?9:6},
      {label:'Dejar en el tope',value:false,score:1}
    ]);
  },
  h34DestroyEvil(o,ctx){const g=this;
    const opp=1-ctx.pl;
    const big=g.creatures(opp).find(c=>g.stats(c).t>=4);
    if(big){g.die([big]);return;}
    const ench=g.P(opp).field.find(c=>g.permanentType(c,'enchantment'));
    if(ench)g.die([ench]);
  },
  h34HawkeyeArrows(o,ctx){const g=this;
    const s=src(g,ctx);if(!s||g.payment(ctx.pl,{g:1,c:[]})===null)return;
    const choices=[{label:'Flecha explosiva ({1}): 2 daños al rival',value:'explosive',score:6}];
    if(g.creatures(1-ctx.pl).some(c=>!c.tapped))choices.push({label:'Flecha red ({1}): girar criatura rival',value:'net',score:5});
    if(g.P(ctx.pl).hand.length)choices.push({label:'Flecha bumerán ({1}): elegir descarte y robar 1',value:'boomerang',score:4});
    choices.push(none);
    g.ask(ctx.pl,'Hawkeye · Flechas tácticas','¿Pagar {1} para disparar una flecha?',{kind:'h34_hawkeye',src:s.uid},choices);
  },
  h34DoorChooseType(o,ctx){const g=this;
    const s=src(g,ctx);if(!s||s.chosenType)return;
    const counts={};
    const scan=list=>{for(const x of list||[]){const d=C[x.id];if(!d||d.type!=='creature')continue;const ts=Array.isArray(d.types)&&d.types.length?d.types:(d.sub?String(d.sub).split(/\s+/):[]);for(const t of ts)if(t&&t.length>1)counts[t]=(counts[t]||0)+1;}};
    scan(g.P(ctx.pl).field);scan(g.P(ctx.pl).hand);scan(g.P(ctx.pl).lib);
    for(const t of ['Héroe','Humano','Soldado','Dinosaurio','Gato','Zombi','Dragón','Elfo','Enano','Vampiro','Trasgo','Robot','Elemental','Villano'])if(!(t in counts))counts[t]=0;
    const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,12);
    const choices=sorted.map(([t,n])=>({label:n>0?`${t} (${n} en mazo/campo)`:t,value:t,score:10+n*4}));
    g.ask(ctx.pl,'Door of Destinies · Elegir tipo','Elige un tipo de criatura para Door of Destinies:',{kind:'h34_door_type',src:s.uid},choices);
  },
  h34TrickShot(o,ctx){const g=this;
    const s=src(g,ctx),n=g.creatures(ctx.pl).filter(c=>isHero(g,c)).length;if(!n)return;
    const opp=1-ctx.pl,choices=[];
    for(const foe of g.creatures(opp)){
      if(g.hexproof&&g.hexproof(foe,ctx.pl))continue;
      const st=g.stats(foe),kills=(foe.damage+n)>=st.t;
      choices.push({label:`${C[foe.id].name} (${st.p}/${st.t}) · ${n} daño`,id:foe.id,value:{kind:'perm',uid:foe.uid},score:(kills?25:10)+st.p*2});
    }
    choices.push({label:`${g.who(opp)} (Jugador · ${g.P(opp).life} vidas) · ${n} daño`,value:{kind:'player',pl:opp},score:g.P(opp).life<=n?100:12});
    for(const own of g.creatures(ctx.pl)){
      const st=g.stats(own);
      choices.push({label:`Tu ${C[own.id].name} (${st.p}/${st.t}) · ${n} daño`,id:own.id,value:{kind:'perm',uid:own.uid},score:-10});
    }
    g.ask(ctx.pl,'Hawkeye · Disparo certero',`Elige cualquier objetivo para hacerle ${n} punto${n===1?'':'s'} de daño:`,{kind:'h34_trickshot',src:s?s.uid:null,n},choices);
  },
  h34GainIfOtherHero(o,ctx){const g=this;
    const s=src(g,ctx);
    if(g.creatures(ctx.pl).some(c=>isHero(g,c)&&(!s||c.uid!==s.uid)))g.gain(ctx.pl,o.n||2);
  },
  h34HeroicTeamwork(o,ctx){const g=this;
    const t=g.find(ctx.targets[0]);
    if(t)g.op({k:'pump',w:'t',p:2,t:1},{pl:ctx.pl,src:ctx.src,targets:[t.uid]});
    const other=g.creatures(ctx.pl).find(c=>!t||c.uid!==t.uid);
    if(other)g.op({k:'pump',w:'t',p:2,t:1},{pl:ctx.pl,src:ctx.src,targets:[other.uid]});
    if(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid))g.draw(ctx.pl,1);
  },
  h34HulkSmash(o,ctx){const g=this;
    const opp=1-ctx.pl;
    const art=g.P(opp).field.find(c=>g.permanentType(c,'artifact')&&!g.isCreature(c));
    const mine=g.creatures(ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    const foe=g.creatures(opp).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid)){
      if(art)g.die([art]);
      if(mine&&foe)g.hurt(foe,g.stats(mine).p,false,ctx.pl,mine);
    } else if(mine&&foe){
      g.hurt(foe,g.stats(mine).p,false,ctx.pl,mine);
    } else if(art){
      g.die([art]);
    }
  },
  h34IronManCounter(o,ctx){const g=this;
    const best=g.creatures(ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(best)g.addCounters(best,1);
  },
  h34KunLun(o,ctx){const g=this;
    const choices=[];
    if(g.P(ctx.pl).hand.length)choices.push({label:'Descartar 1 y robar 1',value:'discard',score:6});
    if(g.P(ctx.pl).field.some(x=>g.permanentType(x,'artifact')))choices.push({label:'Sacrificar artefacto y robar 1',value:'sac',score:4});
    if(!choices.length)return;
    choices.push(none);
    g.ask(ctx.pl,"K'un-Lun Warrior",'¿Sacrificar un artefacto o descartar para robar?',{kind:'h34_kunlun'},choices);
  },
  h34MethodsMighty(o,ctx){const g=this;
    const opp=1-ctx.pl;
    const art=g.P(opp).field.find(c=>g.permanentType(c,'artifact'));if(art)g.die([art]);
    const tap=g.creatures(opp).find(c=>c.tapped);if(tap)g.die([tap]);
    for(const c of g.creatures(ctx.pl))g.addCounters(c,1);
  },
  h34MurdockCrusade(o,ctx){const g=this;
    const opp=1-ctx.pl;
    const bigC=g.creatures(opp).find(c=>g.stats(c).t>=4);
    const bigE=g.P(opp).field.find(c=>g.permanentType(c,'enchantment')&&(parseCost(C[c.id].cost).mv||0)>=4);
    const ex=c=>{if(!c)return;if(g.exilePerm)g.exilePerm(c);else{const f=g.P(c.pl).field,i=f.indexOf(c);if(i>=0)g.P(c.owner==null?c.pl:c.owner).exile.push(f.splice(i,1)[0]);}};
    if(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid)){ex(bigC);ex(bigE);}else if(bigC)ex(bigC);else ex(bigE);
  },
  h34NightNurse(o,ctx){const g=this;
    const p=g.P(ctx.pl),idx=p.grave.findIndex(x=>x.h34GraveTurn===g.s.turn&&C[x.id].type!=='instant'&&C[x.id].type!=='sorcery');
    if(idx>=0)p.hand.push(p.grave.splice(idx,1)[0]);
  },
  h34NighthawkBuff(o,ctx){const g=this;
    const best=g.creatures(ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(best)g.op({k:'pump',w:'t',p:1,t:1},{pl:ctx.pl,src:ctx.src,targets:[best.uid]});
  },
  h34RepulsorBlast(o,ctx){const g=this;
    const t=g.find(ctx.targets[0]);if(!t)return;
    const ctrl=t.pl;g.hurt(t,5,false,ctx.pl,ctx.src);
    if(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid))g.damageToPlayer(ctrl,2,ctx.pl,ctx.src);
  },
  h34Swords(o,ctx){const g=this;
    const t=g.find(ctx.targets[0]);if(!t)return;
    const ctrl=t.pl,pw=Math.max(0,g.stats(t).p);
    g.exileFromPlay(t);
    if(pw>0)g.gain(ctrl,pw);
  },
  h34TeamTactics(o,ctx){const g=this;
    const t=g.find(ctx.targets[0]);if(!t)return;
    const kws=(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid))?['double','trample']:['double'];
    g.op({k:'pump',w:'t',p:0,t:0,kw:kws},{pl:ctx.pl,src:ctx.src,targets:[t.uid]});
  },
  h34JaneBlink(o,ctx){const g=this;
    const cand=g.P(ctx.pl).field.find(c=>!c.token&&(g.isCreature(c)||g.permanentType(c,'artifact'))&&(!ctx.src||c.uid!==ctx.src.uid));
    if(!cand)return;
    const owner=cand.owner==null?cand.pl:cand.owner,f=g.P(cand.pl).field,i=f.indexOf(cand);
    if(i>=0){const card=f.splice(i,1)[0];const back=g.enter(owner,card,{tapped:true});if(back)back.tapped=true;}
  },
  h34WaspEnter(o,ctx){const g=this;
    const s=src(g,ctx),foe=g.creatures(1-ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(!s||!foe)return;
    foe.tapped=true;g.emit({t:'tap',uid:foe.uid});
    s.h34WaspTarget={uid:foe.uid,instance:foe.instance};
  },
  h34WarMachine(o,ctx){const g=this;
    for(const uid of (g.s.attackers||[])){
      const c=g.find(uid);
      if(c&&c.pl===ctx.pl&&isModified(g,c)&&!c.tkw.includes('double'))c.tkw.push('double');
    }
  },
  h34WeSayNay(o,ctx){const g=this;
    const stack=g.s.stack||[],top=stack[stack.length-1];
    if(!top)return;
    const tax=(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid))?4:2;
    if(g.payment(top.pl,{g:tax,c:[]})!==null&&g.pay(top.pl,{g:tax,c:[]})){
      g.log('El rival paga {'+tax+'} para evitar We Say Thee Nay!');return;
    }
    stack.pop();g.P(top.pl).grave.push(top.card);
    g.log('We Say Thee Nay! contrarresta '+C[top.card.id].name+'.');
  },
  h34TapOpp(o,ctx){const g=this;
    const foe=g.creatures(1-ctx.pl).find(c=>!c.tapped);
    if(foe){foe.tapped=true;g.emit({t:'tap',uid:foe.uid});}
  },
  h34SagaChapter(o,ctx){const g=this;
    const s=src(g,ctx),pl=ctx.pl;if(!s)return;
    if(o.saga==='originAvengers'){
      if(o.ch===1)g.op({k:'mech',a:'scry',n:2},ctx);
      else if(o.ch===2){
        const p=g.P(pl),idx=p.hand.findIndex(c=>MR.hasSubtype(C[c.id],'Héroe')&&(parseCost(C[c.id].cost).mv||0)<=3);
        if(idx>=0)g.enter(pl,p.hand.splice(idx,1)[0],{});else g.draw(pl,1);
      } else if(o.ch===3){
        for(const c of g.creatures(pl))g.addCounters(c,1);
        s._h34Sacrificed=true;if(g.sacrifice)g.sacrifice([s]);else g.die([s]);
      }
    } else if(o.saga==='civilWar'){
      if(o.ch===1){
        const opp=1-pl,cands=g.creatures(opp).sort((a,b)=>(parseCost(C[a.id].cost).mv||0)-(parseCost(C[b.id].cost).mv||0));
        let mvSum=0;s.h34Stolen=[];
        for(const t of cands){
          const mv=parseCost(C[t.id].cost).mv||0;
          if(s.h34Stolen.length<2&&mvSum+mv<=6){
            const of=g.P(opp).field,i=of.indexOf(t);
            if(i>=0){of.splice(i,1);t.owner=t.owner==null?opp:t.owner;t.pl=pl;g.P(pl).field.push(t);s.h34Stolen.push({uid:t.uid,instance:t.instance});mvSum+=mv;}
          }
        }
      } else if(o.ch===2){
        for(const c of g.creatures(pl))g.op({k:'pump',w:'t',p:1,t:1,kw:['vigilance']},{pl,src:s,targets:[c.uid]});
      } else if(o.ch===3){
        const mine=g.creatures(pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
        const foe=g.creatures(1-pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
        if(mine&&foe){const mp=g.stats(mine).p,fp=g.stats(foe).p;g.hurt(foe,mp,false,pl,mine);g.hurt(mine,fp,false,1-pl,foe);}
        s._h34Sacrificed=true;if(g.sacrifice)g.sacrifice([s]);else g.die([s]);
      }
    }
  },
  h34AustereCommand(o,ctx){const g=this;
    g.ask(ctx.pl,'Austere Command','Elige dos modos para destruir permanentes.',{kind:'h34_austere'},[
      {label:'Criaturas coste 4+ y artefactos',value:['big','art'],score:12},
      {label:'Criaturas coste 3- y encantamientos',value:['small','ench'],score:10},
      {label:'Todas las criaturas (3- y 4+)',value:['small','big'],score:14},
      {label:'Artefactos y encantamientos',value:['art','ench'],score:8}
    ]);
  },
  h34HeraldsUpkeep(o,ctx){const g=this;
    const s=src(g,ctx),p=g.P(ctx.pl);if(!s||!s.chosenType||!p.lib.length)return;
    const top=p.lib[0];
    if(C[top.id].type==='creature'&&MR.hasSubtype(C[top.id],s.chosenType))p.hand.push(p.lib.shift());
  },
  h34Quinjet(o,ctx){const g=this;
    const p=g.P(ctx.pl);
    const hIdx=p.hand.findIndex(c=>C[c.id].type==='creature'&&MR.hasSubtype(C[c.id],'Héroe'));
    if(hIdx>=0){g.enter(ctx.pl,p.hand.splice(hIdx,1)[0],{});return;}
    const gIdx=p.grave.findIndex(c=>C[c.id].type==='creature'&&MR.hasSubtype(C[c.id],'Héroe'));
    if(gIdx>=0)p.hand.push(p.grave.splice(gIdx,1)[0]);
  },
  h34PantherReflect(o,ctx){const g=this;
    const s=src(g,ctx),n=o.n||1;
    const foe=g.creatures(1-ctx.pl).find(c=>!s||c.uid!==s.uid);
    if(foe)g.hurt(foe,n,false,ctx.pl,s);else g.damageToPlayer(1-ctx.pl,n,ctx.pl,s);
  },
  h34ContractAttack(o,ctx){const g=this;
    const s=src(g,ctx);if(!s)return;
    const choices=[];
    if(g.P(ctx.pl).field.some(c=>g.permanentType(c,'artifact')))choices.push({label:'Sacrificar artefacto: +2/+0',value:'sac',score:5});
    if(g.P(ctx.pl).hand.length)choices.push({label:'Elegir carta y descartar: +2/+0',value:'discard',score:3});
    if(!choices.length)return;
    choices.push(none);
    g.ask(ctx.pl,'Contract Hero','¿Sacrificar un artefacto o descartar 1 carta para ganar +2/+0?',{kind:'h34_contract',src:s.uid},choices);
  },
  h34CosmicCube(o,ctx){const g=this;
    const p=g.P(ctx.pl),top=p.lib.splice(0,6);
    const valid=top.filter(c=>C[c.id].type!=='land'&&(parseCost(C[c.id].cost).mv||0)<=(o.maxP||0));
    if(!valid.length){g.shuffle(top);p.lib.push(...top);return;}
    const best=valid.sort((a,b)=>parseCost(C[b.id].cost).mv-parseCost(C[a.id].cost).mv)[0];
    const rest=top.filter(c=>c.uid!==best.uid);g.shuffle(rest);p.lib.push(...rest);
    if(C[best.id].type==='creature'||C[best.id].type==='artifact'||C[best.id].type==='enchantment')g.enter(ctx.pl,best,{});
    else p.hand.push(best);
  },
  h34EchoCopy(o,ctx){const g=this;
    const ally=g.creatures(ctx.pl).find(c=>!ctx.src||c.uid!==ctx.src.uid);
    if(ally)g.addCounters(ally,1);
    g.draw(ctx.pl,1);
  },
  h34HelicarrierStrike(o,ctx){const g=this;
    const t=g.find(ctx.targets[0]);if(!t)return;
    g.hurt(t,(ctx.teamwork||(ctx.src&&g.s.h34LastTeamwork===ctx.src.uid))?4:2,false,ctx.pl,ctx.src);
  },
  h34Multiversal(o,ctx){const g=this;
    const list=g.creatures(ctx.pl).filter(c=>!c.token);
    for(const orig of list){
      const copyCard=g.mk(orig.id);copyCard.token=true;copyCard.notLegendary=true;
      g.enter(ctx.pl,copyCard,{token:true});
    }
  },
  h34RaisePalisade(o,ctx){const g=this;
    g.ask(ctx.pl,'Raise Repulsor Shields','Elige un tipo de criatura que permanece en el campo.',{kind:'h34_palisade'},[
      {label:'Héroe',value:'Héroe',score:20},
      {label:'Humano',value:'Humano',score:12},
      {label:'Soldado',value:'Soldado',score:8}
    ]);
  },
  h34SlowBlink(o,ctx){const g=this;
    const ally=g.creatures(ctx.pl)[0];if(!ally)return;
    const owner=ally.owner==null?ally.pl:ally.owner,f=g.P(ally.pl).field,i=f.indexOf(ally);
    if(i>=0){
      const card=f.splice(i,1)[0];g.P(owner).exile.push(card);
      g.s.h34EndReturn=g.s.h34EndReturn||[];g.s.h34EndReturn.push({uid:card.uid,owner});
    }
  },
  h34ScarletWitch(o,ctx){const g=this;
    const p=g.P(ctx.pl),top=p.lib.splice(0,2);
    const valid=top.filter(c=>MR.hasSubtype(C[c.id],'Héroe')||(C[c.id].type!=='creature'&&C[c.id].type!=='land'));
    for(const c of top)p.exile.push(c);
    if(valid.length){
      const pick=valid[0],idx=p.exile.indexOf(pick);
      if(idx>=0){
        p.exile.splice(idx,1);
        if(C[pick.id].type==='creature'||C[pick.id].type==='artifact'||C[pick.id].type==='enchantment')g.enter(ctx.pl,pick,{});
        else p.hand.push(pick);
      }
    }
  },
  h34SilverSableEtb(o,ctx){const g=this;
    const s=src(g,ctx),other=g.creatures(ctx.pl).find(c=>!s||c.uid!==s.uid);
    if(other)g.addCounters(other,1);
  },
  h34SilverSableAtk(o,ctx){const g=this;
    const mod=g.creatures(ctx.pl).find(c=>isModified(g,c));
    if(mod&&!mod.tkw.includes('lifelink'))mod.tkw.push('lifelink');
  },
  h34WestCoast(o,ctx){const g=this;
    const x=ctx.x||0;
    if(x>0)g.draw(ctx.pl,x);
    if(x>=5){
      const p=g.P(ctx.pl),idx=p.hand.findIndex(c=>MR.hasSubtype(C[c.id],'Héroe'));
      if(idx>=0)g.enter(ctx.pl,p.hand.splice(idx,1)[0],{});
    }
  }
});
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
