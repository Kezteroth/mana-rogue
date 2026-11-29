/* v0.2.35: Motor de mecánicas especiales para los 12 nuevos sobres C (C8–C19). */
(function(MR){'use strict';
const {Duel,CARDS:C,AV_OPS:AV,parseCost}=MR,P=Duel.prototype,F=d=>MR.fxData(d);
const B={};
for(const k of [
  'createTokens','copyTokens','cpMake','beginCombat','spellCost','enter','die','afterCast','stats','kw',
  'manaSources','gain','lose','abilities','abilityOK','useAbility','gravePermission','chooseExtra','emit','endTurn','damageToPlayer','hurt'
])B[k]=P[k];

const fieldWith=(g,pl,key)=>g.P(pl).field.filter(c=>F(C[c.id])[key]);
const isEquipCard=d=>!!(d&&(MR.hasSubtype(d,'Equipo')||MR.hasSubtype(d,'Equipment')||(d.mech&&d.mech.equip)));
const hasStoried=(g,pl)=>g.P(pl).field.filter(x=>g.permanentType(x,'artifact')||(C[x.id]&&(C[x.id].legendary||MR.hasSubtype(C[x.id],'Saga')))).length>=3;

/* 1. Multiplicadores de tokens (Ojer Taq x3, Mondrak / Elspeth / Anointed Procession x2) + Peregrin Took (+1 Comida) */
P.createTokens=function(pl,id,n,opt){
  const count=n??1;
  if(count>0&&!this._c35MirrormindGuard){
    const mm=fieldWith(this,pl,'mirrormindCrown').find(eq=>eq.attached&&eq.c35MmTurn!==this.s.turn&&this.current(eq.attached));
    if(mm){
      const host=this.current(mm.attached);
      mm.c35MmTurn=this.s.turn;
      this._c35MirrormindGuard=true;
      try{
        this.log('Mirrormind Crown crea '+count+' copia(s) de '+C[host.id].name+'.');
        return B.createTokens.call(this,pl,host.id,count,opt);
      }finally{this._c35MirrormindGuard=false;}
    }
  }
  const created=B.createTokens.call(this,pl,id,count,opt);
  if(id!=='mox41_tok_frog11'&&count>0&&!this._c35QuinaGuard&&fieldWith(this,pl,'quina35').length){
    this._c35QuinaGuard=true;
    try{B.createTokens.call(this,pl,'mox41_tok_frog11',fieldWith(this,pl,'quina35').length);}finally{this._c35QuinaGuard=false;}
  }
  if (created.length && !this._harvestBatch52) this.addPeregrinFood52(pl);
  return created;
};
P.addPeregrinFood52 = function (pl) {
  const count = this.sources(pl).filter(s => s.c && F(s.d).peregrin35).length;
  if (count) B.createTokens.call(this, pl, 'bt_food', count);
};
P.copyTokens = function (pl, target, n) {
  const made = B.copyTokens.call(this, pl, target, n);
  if (made.length && !this._harvestBatch52) this.addPeregrinFood52(pl);
  return made;
};
P.cpMake = function (pl, id, n, mods, copy) {
  const made = B.cpMake.call(this, pl, id, n, mods, copy);
  if (made.length && !this._harvestBatch52) this.addPeregrinFood52(pl);
  return made;
};

/* 2. Sting, the Glinting Dagger: al comienzo de cada combate, endereza la criatura equipada */
P.beginCombat=function(player){
  const r=B.beginCombat.call(this,player);
  if(!r)return r;
  for(const pl of [0,1]){
    for(const eq of fieldWith(this,pl,'stingUntap35')){
      if(eq.attached){
        const host=this.current(eq.attached);
        if(host&&host.tapped){
          host.tapped=false;
          this.emit({t:'untap',uid:host.uid});
          this.log('Sting, the Glinting Dagger endereza a '+C[host.id].name+'.');
        }
      }
    }
  }
  const actPl=this.s.active;
  for(const sey of fieldWith(this,actPl,'seymour35')){
    const pw=Math.max(0,this.stats(sey).p);
    const other=this.creatures(actPl).filter(x=>x.uid!==sey.uid).sort((a,b)=>this.stats(b).p-this.stats(a).p)[0];
    if(pw>0&&other){this.addCounters(other,pw);this.log('Maester Seymour pone '+pw+' contador(es) +1/+1 sobre '+C[other.id].name+'.');}
  }
    for(const rio of fieldWith(this,actPl,'rionya35')){
    const others=this.creatures(actPl).filter(x=>x.uid!==rio.uid);
    if(others.length){
      const best=others.slice().sort((a,b)=>this.stats(b).p-this.stats(a).p)[0];
      const cnt=Math.min(6,1+((this.s.c35InstSorcTurn&&this.s.c35InstSorcTurn[this.s.turn+':'+actPl])||0));
      const made=this.createTokens(actPl,best.id,cnt);
      for(const m of (made||[])){if(!m.tkw.includes('haste'))m.tkw.push('haste');m.c35ExileEnd=true;}
      this.log('Rionya crea '+cnt+' copia(s) con prisa de '+C[best.id].name+'.');
    }
  }
  for(const gogo of fieldWith(this,actPl,'gogoMime37')){
    const other=this.creatures(actPl).filter(x=>x.uid!==gogo.uid).sort((a,b)=>this.stats(b).p-this.stats(a).p)[0];
    if(other){
      const diff=Math.max(0,this.stats(other).p-this.stats(gogo).p);
      this.op({k:'pump',w:'t',p:diff+2,t:0,kw:['haste']},{pl:actPl,src:gogo,targets:[gogo.uid]});
      this.op({k:'pump',w:'t',p:2,t:0,kw:['haste']},{pl:actPl,src:gogo,targets:[other.uid]});
    }
  }
  return r;
};

/* 3. Reductores de coste (Nogi, Dragonlord's Servant, Semblance Anvil, Medallions, Rooftop Storm, Great Henge, Blasphemous Act, Otters/Electromancer) */
P.spellCost=function(pl,d,opt){
  const cost=B.spellCost.call(this,pl,d,opt);
  if(!d)return cost;
  const f=F(d);
  let red=0;
  for(const perm of this.P(pl).field){
    const pf=F(C[perm.id]);
    if(pf.tribeDiscount35&&d.type==='creature'&&MR.hasSubtype(d,pf.tribeDiscount35.sub))red+=pf.tribeDiscount35.n||1;
    if(pf.creatureDiscount35&&d.type==='creature')red+=pf.creatureDiscount35;
    if(pf.radagastFirstCr2&&d.type==='creature'&&this.P(pl).c35CrCastTurn!==this.s.turn)red+=2;
    if(pf.animar35&&d.type==='creature')red+=(perm.counters||0);
    if(pf.spellDiscount35&&(d.type==='instant'||d.type==='sorcery'))red+=pf.spellDiscount35;
    if(pf.rooftop35&&d.type==='creature'&&MR.hasSubtype(d,'Zombi'))red+=4;
    if(pf.medallion35&&(d.cost||'').includes(pf.medallion35))red+=1;
    if(pf.redCreatureDiscount35&&d.type==='creature'&&(d.el||'').includes('F'))red+=pf.redCreatureDiscount35;
  }
  if(f.greatHenge35){
    const maxP=this.creatures(pl).reduce((m,c)=>Math.max(m,this.stats(c).p),0);
    red+=maxP;
  }
  if(f.blasphemous35){
    red+=this.creatures(0).length+this.creatures(1).length;
  }
  if(f.cavernHoard35){
    red+=this.P(1-pl).field.filter(x=>this.permanentType(x,'artifact')).length;
  }
  if(f.otterDiscount35&&this.creatures(pl).some(c=>this.hasType(c,'Nutria'))){
    red+=f.otterDiscount35;
  }
  if(f.affinitySub){
    red+=this.creatures(pl).filter(c=>this.hasType(c,f.affinitySub)).length;
  }
  if(f.tappedDiscount3&&opt&&opt.targets&&opt.targets[0]!=null){
    const tc=this.find(opt.targets[0]);
    if(tc&&tc.tapped)red+=f.tappedDiscount3;
  }
  if(f.convokeC1||(d.type==='creature'&&fieldWith(this,pl,'eirduConvoke35').length)){
    const unt=this.creatures(pl).filter(c=>!c.tapped);
    const used=new Set();
    if(cost.c&&cost.c.length){
      const nextC=[];
      for(const sym of cost.c){
        const match=unt.find(c=>!used.has(c.uid)&&(C[c.id].el||'').includes(sym));
        if(match){used.add(match.uid);}
        else nextC.push(sym);
      }
      cost.c=nextC;
    }
    red+=(unt.length-used.size);
  }
  if(red>0)cost.g=Math.max(0,cost.g-red);
  return cost;
};

/* 4. Disparadores de entrada (Garruk's Uprising, Tribute to the World Tree, Caretaker's Talent, Vaultborn, Risen Reef, Necroduality, Terror of the Peaks, Impact Tremors, Authority, Soul Warden, Surrak, Marwyn) */
P.enter=function(pl,card,opt){
  const c=B.enter.call(this,pl,card,opt);
  if(!c)return c;
  const isCr=this.isCreature(c);
  if(isCr){
    const st=this.stats(c);
    // Authority of the Consuls (rival)
    for(const s of fieldWith(this,1-pl,'authority35')){
      c.tapped=true;this.gain(1-pl,1);
    }
    // Soul Warden / Hinterland Sanctifier / Guide of Souls
    for(const s of fieldWith(this,pl,'soulWarden35'))if(s.uid!==c.uid)this.gain(pl,1);
    // Surrak and Goreclaw
    for(const s of fieldWith(this,pl,'surrak35'))if(s.uid!==c.uid){
      this.addCounters(c,1);if(!c.tkw.includes('haste'))c.tkw.push('haste');
    }
    // Garruk's Uprising & Vaultborn Tyrant & Great Henge
    if(st.p>=4){
      for(const s of fieldWith(this,pl,'garrukUprising35'))this.draw(pl,1);
      for(const s of fieldWith(this,pl,'vaultborn35'))if(s.uid!==c.uid){this.gain(pl,3);this.draw(pl,1);}
    }
    for(const s of fieldWith(this,pl,'greatHenge35')){this.addCounters(c,1);this.draw(pl,1);}
    // Tribute to the World Tree
    for(const s of fieldWith(this,pl,'tributeTree35')){
      if(st.p>=3)this.draw(pl,1);else this.addCounters(c,2);
    }
    // Terror of the Peaks & Impact Tremors
    for(const s of fieldWith(this,pl,'terrorPeaks35'))if(s.uid!==c.uid&&st.p>0)this.damageToPlayer(1-pl,st.p,pl,s);
    for(const s of fieldWith(this,pl,'warstormSurge35'))if(st.p>0)this.damageToPlayer(1-pl,st.p,pl,c);
    if(!c.token&&!this._c35FlameGuard&&fieldWith(this,pl,'flameshadow35').length&&this.payment(pl,{g:0,c:['F']})!==null){
      this.q.push({pl,src:fieldWith(this,pl,'flameshadow35')[0],ops:[{k:'mech',a:'mox41FlameshadowAsk',targetUid:c.uid}],name:'Flameshadow Conjuring'});
    }
    if(this.hasType(c,'Dragón')){
      for(const bd of fieldWith(this,pl,'breachingDragonstorm35').slice()){
        this.bounce(bd);this.log('Breaching Dragonstorm vuelve a tu mano al entrar un Dragón.');
      }
      const spits=this.P(pl).grave.filter(x=>x.id==='mox41_c11_spit_flame');
      if(spits.length&&this.payment(pl,{g:0,c:['F']})!==null){
        this.q.push({pl,src:c,ops:[{k:'mech',a:'mox41SpitFlameAsk',spitUid:spits[0].uid}],name:'Spit Flame'});
      }
    }
    for(const s of fieldWith(this,pl,'impactTremors35'))if(s.uid!==c.uid)this.damageToPlayer(1-pl,F(C[s.id]).impactTremors35||1,pl,s);
    // Risen Reef / Soul of the Harvest
    for(const s of fieldWith(this,pl,'risenReef35'))if(s.uid!==c.uid&&(this.hasType(c,'Elemental')||C[s.id].name==='Soul of the Harvest'))this.draw(pl,1);
    // Marwyn
    if(this.hasType(c,'Elfo'))for(const s of fieldWith(this,pl,'marwyn35'))if(s.uid!==c.uid)this.addCounters(s,1);
    // Foundry Street Denizen (otra criatura roja entra -> +1/+0)
    if((C[c.id].el||'').includes('F')){
      for(const fd of fieldWith(this,pl,'foundryDenizen35'))if(fd.uid!==c.uid)this.op({k:'pump',w:'t',p:1,t:0},{pl,src:fd,targets:[fd.uid]});
    }
    // Dawn-Blessed Pennant (entra Trasgo -> +1 vida)
    if(this.hasType(c,'Trasgo')){
      for(const dp of fieldWith(this,pl,'pennantGoblin35'))this.gain(pl,1);
    }
        // Tocasia's Welcome (criatura con MV <= 3 entra, roba 1, 1/turno)
    if((parseCost((C[c.id]&&C[c.id].cost)||'').mv||0)<=3){
      for(const tw of fieldWith(this,pl,'tocasiaWelcome35')){
        if(tw.c35TocTurn!==this.s.turn){tw.c35TocTurn=this.s.turn;this.draw(pl,1);}
      }
    }
        // Honored Dreyleader (otra Ardilla entra)
    if(this.hasType(c,'Ardilla')){
      for(const dr of fieldWith(this,pl,'dreyleader35'))if(dr.uid!==c.uid)this.addCounters(dr,1);
    }
        // Giott, King of the Dwarves (otro Enano o Giott) & Kíli (otro Enano)
    if(this.hasType(c,'Enano')){
      for(const gtt of fieldWith(this,pl,'giott35')){
        if(this.P(pl).hand.length)this.q.push({pl,src:gtt,ops:[{k:'mech',a:'mox41HazoretRummage'}],name:C[gtt.id].name});
      }
      for(const kl of fieldWith(this,pl,'kiliDrawOnce')){
        if(kl.uid!==c.uid&&kl.c35KiliTurn!==this.s.turn){kl.c35KiliTurn=this.s.turn;this.draw(pl,1);}
      }
    }
    // Necroduality (Zombi no ficha)
    if(!c.token&&this.hasType(c,'Zombi')&&!this._c35NecroGuard){
      const necs=fieldWith(this,pl,'necroduality35');
      if(necs.length){
        this._c35NecroGuard=true;
        try{this.createTokens(pl,'bt_zombie',necs.length);}finally{this._c35NecroGuard=false;}
      }
    }
  }
  // Caretaker's Talent (una vez por turno al entrar un token)
  if(c.token){
    for(const s of fieldWith(this,pl,'caretaker35'))if(s.c35CareTurn!==this.s.turn){
      s.c35CareTurn=this.s.turn;this.draw(pl,1);
    }
    for(const s of fieldWith(this,pl,'spiritcallPrep')){
      if(!s.prepared){s.prepared=true;this.log(C[s.id].name+' queda preparado.');}
    }
  }
  // Giott & Kíli al entrar un Equipo
  if(isEquipCard(C[c.id])){
    for(const gtt of fieldWith(this,pl,'giott35')){
      if(this.P(pl).hand.length)this.q.push({pl,src:gtt,ops:[{k:'mech',a:'mox41HazoretRummage'}],name:C[gtt.id].name});
    }
    for(const kl of fieldWith(this,pl,'kiliDrawOnce')){
      if(kl.c35KiliTurn!==this.s.turn){kl.c35KiliTurn=this.s.turn;this.draw(pl,1);}
    }
  }
  // Honored Dreyleader (Comida entra)
  if(c.id==='bt_food'||(C[c.id]&&(C[c.id].sub||'').includes('Comida'))){
    for(const dr of fieldWith(this,pl,'dreyleader35'))if(dr.uid!==c.uid)this.addCounters(dr,1);
  }
    // The Lonely Mountain: entra enderezada si controlas un Equipo
  if(F(C[c.id]).lonelyMountain35&&this.P(pl).field.some(x=>isEquipCard(C[x.id]))){
    c.tapped=false;
  }
  // Landfall (Omnath, Felidar Retreat)
  if(C[c.id].type==='land'){
    for(const s of fieldWith(this,pl,'landfallTok35'))this.createTokens(pl,F(C[s.id]).landfallTok35,1);
    for(const bw of fieldWith(this,pl,'boughside35'))this.op({k:'pump',w:'t',p:2,t:2},{pl,src:bw,targets:[bw.uid]});
    for(const sh of fieldWith(this,pl,'shoopuf35')){const bc=this.creatures(pl).sort((a,b)=>this.stats(b).p-this.stats(a).p)[0];if(bc)this.addCounters(bc,1);}
    for(const s of fieldWith(this,pl,'felidarRetreat35')){
      this.q.push({pl,src:s,ops:[{k:'mech',a:'mox41FelidarLandfall'}],name:C[s.id].name});
    }
  }
  // Yarok & Twinflame Travelers: disparan ETB una vez adicional
  if(C[c.id]&&C[c.id].etb&&C[c.id].etb.length&&!this._c35DoubleEtbGuard){
    const extraY=fieldWith(this,pl,'yarok35').length;
    const extraT=this.hasType(c,'Elemental')?fieldWith(this,pl,'twinflameTravelers35').filter(x=>x.uid!==c.uid).length:0;
    const extra=extraY+extraT;
    if(extra>0){
      this._c35DoubleEtbGuard=true;
      try{
        for(let k=0;k<extra;k++)this.q.push({pl,src:c,ops:C[c.id].etb,name:C[c.id].name});
      }finally{this._c35DoubleEtbGuard=false;}
    }
  }
    // Prized Amalgam: si una criatura entra desde tu cementerio (o lanzada desde cementerio)
  if(isCr&&(opt&&(opt.fromGrave||opt.zone==='grave')||this._c35FromGravePl===pl)){
    const ams=this.P(pl).grave.filter(x=>F(C[x.id]).prizedAmalgam35);
    if(ams.length){
      this.s.c35AmalgamPending=this.s.c35AmalgamPending||{};
      const arr=this.s.c35AmalgamPending[pl]||(this.s.c35AmalgamPending[pl]=[]);
      for(const am of ams)if(!arr.includes(am.uid))arr.push(am.uid);
    }
  }
  return c;
};

/* 5. Disparadores de muerte (Wilhelt, Blood Artist, Vein Ripper, Pashalik Mons) */
P.die=function(list){
  const dying=(list||[]).filter(Boolean);
  const r=B.die.call(this,list);
  for(const d of dying){
    if(d&&C[d.id]&&(d.id==='bt_food'||(C[d.id].sub||'').includes('Comida'))){
      for(const ucm of fieldWith(this,d.pl,'unluckyCabbage35').slice()){
        const f=this.P(d.pl).field,ix=f.findIndex(x=>x.uid===ucm.uid);
        if(ix>=0){
          this.op({k:'ramp',n:1,tapped:true},{pl:d.pl,src:ucm,targets:[]});
          const [rem]=f.splice(ix,1);
          this.P(d.pl).lib.push({uid:rem.uid,id:rem.id,owner:rem.owner==null?d.pl:rem.owner});
          this.log('Unlucky Cabbage Merchant busca una tierra básica y va al fondo de tu biblioteca.');
        }
      }
    }
    if(!d||!C[d.id]||C[d.id].type!=='creature')continue;
    this.s.c35LeftTurn=this.s.c35LeftTurn||{};
    const lkey=this.s.turn+':'+d.pl;
    this.s.c35LeftTurn[lkey]=(this.s.c35LeftTurn[lkey]||0)+1;
    this.s.c35DiedTurn=this.s.c35DiedTurn||{};
    this.s.c35DiedTurn[this.s.turn]=(this.s.c35DiedTurn[this.s.turn]||0)+1;
    // Finality counter: exile from graveyard instead
    if(d.c35Finality){
      const gr=this.P(d.pl).grave,gix=gr.findIndex(x=>x.uid===d.uid);
      if(gix>=0){this.P(d.pl).exile.push(gr.splice(gix,1)[0]);this.emit({t:'exile',uid:d.uid});}
    }
    // Persist (Dusk Legion Sergeant): return with -1/-1 counter if no -1/-1 counters
    else if(d.c35PersistTurn===this.s.turn&&!d.token&&(d.counters||0)>=0){
      const gr=this.P(d.pl).grave,gix=gr.findIndex(x=>x.uid===d.uid);
      if(gix>=0){
        const ret=this.enter(d.pl,gr.splice(gix,1)[0],{fromGrave:true});
        if(ret){ret.counters=(ret.counters||0)-1;this.emit({t:'ctr',uid:ret.uid,n:-1});if(this.sba)this.sba();}
      }
    }
    // Yahenni: opponent creature dies -> +1/+1
    for(const yh of fieldWith(this,1-d.pl,'yahenni35'))this.addCounters(yh,1);
    // Vraan: other own creature dies (once/turn) -> drain 2
    for(const vr of fieldWith(this,d.pl,'vraan35')){
      if(vr.uid!==d.uid&&vr.c35VraanTurn!==this.s.turn){vr.c35VraanTurn=this.s.turn;this.lose(1-d.pl,2);this.gain(d.pl,2);}
    }
    // Arnyn: own creature with power or toughness <= 1 dies -> drain 2
    const dp=(C[d.id]&&C[d.id].p)||0,dt=(C[d.id]&&C[d.id].t)||0;
    if((dp+(d.counters||0))<=1||(dt+(d.counters||0))<=1){
      for(const ar of fieldWith(this,d.pl,'arnyn35')){this.lose(1-d.pl,2);this.gain(d.pl,2);}
    }
    for(const pl of [0,1]){
      for(const s of fieldWith(this,pl,'bloodArtist35')){this.lose(1-pl,1);this.gain(pl,1);}
      for(const s of fieldWith(this,pl,'veinRipper35')){this.lose(1-pl,2);this.gain(pl,2);}
    }
    if(this.hasType(d,'Zombi')&&!d.token){
      for(const s of fieldWith(this,d.pl,'wilhelt35'))if(s.uid!==d.uid)this.createTokens(d.pl,'bt_zombie',1);
    }
    if(this.hasType(d,'Trasgo')){
      for(const s of fieldWith(this,d.pl,'pashalik35'))this.damageToPlayer(1-d.pl,1,d.pl,s);
    }
    if(!d.token){
      for(const s of fieldWith(this,d.pl,'skullspore35'))this.createTokens(d.pl,'c35t_dino33',1);
      for(const pl of [0,1]){
        for(const gp of fieldWith(this,pl,'ghoulishProc35')){
          if(gp.c35GpTurn!==this.s.turn){gp.c35GpTurn=this.s.turn;this.createTokens(pl,'bt_zombie',1);}
        }
      }
    }
  }
  return r;
};

/* 6. Disparadores al lanzar hechizos (Up the Beanstalk, Spellslinger Izzet, Birgi, Geralf, Earth King/Magda ataque) */
P.afterCast=function(pl,a,ctx){
  const preCard=a&&(a.card||a),preD=preCard&&C[preCard.id];
  const preIsSpell=!!(preD&&(preD.type==='instant'||preD.type==='sorcery'));
  const veyrans=preIsSpell?fieldWith(this,pl,'veyranDouble35').length:0;
  const qStart=(this.q&&this.q.length)||0;
  const r=B.afterCast.call(this,pl,a,ctx);
  const card=a&&(a.card||a);
  if(!card||!C[card.id])return r;
  const d=C[card.id],mv=parseCost(d.cost).mv||0;
  if(veyrans>0&&this.q&&this.q.length>qStart){
    const added=this.q.slice(qStart);
    for(const item of added){
      if(item&&item.pl===pl&&item.src&&item.src.uid!=null&&this.find(item.src.uid)){
        for(let vk=0;vk<veyrans;vk++){
          const dup=Object.assign({},item);
          if(Array.isArray(item.ops))dup.ops=item.ops.slice();
          if(Array.isArray(item.targets))dup.targets=item.targets.slice();
          this.q.push(dup);
        }
      }
    }
  }
  const spellReps=1+veyrans;
  if(d.type==='creature'){
    for(const an of fieldWith(this,pl,'animar35'))if(an.uid!==card.uid)this.addCounters(an,1);
    if(F(d).cascadeN){
      for(let ci=0;ci<F(d).cascadeN;ci++)this.q.push({pl,src:card,ops:[{k:'mech',a:'mox41Cascade',maxMv:mv-1}],name:d.name+' (Cascada)'});
    }this.P(pl).c35CrCastTurn=this.s.turn;if(a&&a.zone==='grave'){const ams=this.P(pl).grave.filter(x=>F(C[x.id]).prizedAmalgam35);if(ams.length){this.s.c35AmalgamPending=this.s.c35AmalgamPending||{};const arr=this.s.c35AmalgamPending[pl]||(this.s.c35AmalgamPending[pl]=[]);for(const am of ams)if(!arr.includes(am.uid))arr.push(am.uid);}}}
  const isSpell=d.type==='instant'||d.type==='sorcery';
  const isNonCr=d.type!=='creature'&&d.type!=='land';
  const isOtter=MR.hasSubtype(d,'Nutria');
  this.s.c35SpellsTurn=this.s.c35SpellsTurn||{};
  const key=this.s.turn+':'+pl;
  this.s.c35SpellsTurn[key]=(this.s.c35SpellsTurn[key]||0)+1;
  for(let rep=0;rep<spellReps;rep++){
    for(const inc of fieldWith(this,pl,'increment35')){
      if(inc.uid!==card.uid){
        const ist=this.stats(inc);
        if(mv>ist.p||mv>ist.t)this.addCounters(inc,1);
      }
    }
    if(mv>=5){
      for(const s of fieldWith(this,pl,'beanstalk35'))this.draw(pl,1);
    }
    for(const s of fieldWith(this,pl,'birgi35')){
      const pool=this.P(pl).manaPool||(this.P(pl).manaPool={});pool.F=(pool.F||0)+1;
    }
  }
  if(a&&a.targets&&a.targets.some(t=>t==='P'+(1-pl)||(typeof t==='number'&&this.find(t)&&this.find(t).pl!==pl))){
    for(const vd of fieldWith(this,pl,'vadmir35')){
      if(vd.c35VadTurn!==this.s.turn){vd.c35VadTurn=this.s.turn;this.addCounters(vd,1);}
    }
  }
  if(d.type==='creature'&&this.P(pl).hand.length){
    for(const s of fieldWith(this,pl,'hazoretMonument35')){
      this.q.push({pl,src:s,ops:[{k:'mech',a:'mox41HazoretRummage'}],name:"Hazoret's Monument"});
    }
  }
  if(d.type==='artifact'||d.type==='enchantment'){
    for(const s of fieldWith(this,pl,'sram35'))if(s.uid!==card.uid)this.draw(pl,1);
  }
  if(isNonCr){
    for(const cm of fieldWith(this,1-pl,'cabbageMerchant35'))this.createTokens(1-pl,'bt_food',1);
    this.s.c35NonCrTurn=this.s.c35NonCrTurn||{};
    this.s.c35NonCrTurn[key]=(this.s.c35NonCrTurn[key]||0)+1;
    if(this.s.c35NonCrTurn[key]===1){
      for(const s of fieldWith(this,pl,'harnesser35')){
        if(s.uid!==card.uid&&this.P(pl).lib.length){
          for(let rep=0;rep<spellReps;rep++)this.q.push({pl,src:s,ops:[{k:'mech',a:'c35HarnesserAsk'}],name:C[s.id].name});
        }
      }
    }
    for(let rep=0;rep<spellReps;rep++){
      for(const s of fieldWith(this,pl,'spellBurn35'))if(s.uid!==card.uid)this.damageToPlayer(1-pl,F(C[s.id]).spellBurn35||1,pl,s);
      for(const s of fieldWith(this,pl,'spellSelfCtr35'))if(s.uid!==card.uid)this.addCounters(s,1);
      for(const s of fieldWith(this,pl,'spellPump35')){
        for(const cr of this.creatures(pl))this.op({k:'pump',w:'t',p:1,t:1},{pl,src:s,targets:[cr.uid]});
      }
      for(const pr of fieldWith(this,pl,'prowess35'))this.op({k:'pump',w:'t',p:1,t:1},{pl,src:pr,targets:[pr.uid]});
    }
  }
  if(isNonCr||isOtter){
    for(const s of fieldWith(this,pl,'spellDrawOnce35')){
      if(s.uid===card.uid)continue;
      const needNonCr=!F(C[s.id]).otterTrigger35;
      if(needNonCr&&!isNonCr)continue;
      if(s.c35DrawTurn!==this.s.turn){
        s.c35DrawTurn=this.s.turn;
        this.draw(pl,1);
        this.log(C[s.id].name+' dispara y te da una carta.');
      }
    }
  }
  if(isSpell){
    this.s.c35InstSorcTurn=this.s.c35InstSorcTurn||{};
    this.s.c35InstSorcTurn[key]=(this.s.c35InstSorcTurn[key]||0)+1;
    for(let rep=0;rep<spellReps;rep++){
      for(const vy of fieldWith(this,pl,'veyranPump35'))this.op({k:'pump',w:'t',p:1,t:1},{pl,src:vy,targets:[vy.uid]});
      for(const ae of fieldWith(this,pl,'archmageEmeritus35'))this.draw(pl,1);
      for(const cp of fieldWith(this,pl,'calderaPyremaw35')){
        this.addCounters(cp,1);
        const pw=Math.max(0,this.stats(cp).p);
        if(pw>0)this.damageToPlayer(1-pl,pw,pl,cp);
      }
      for(const el of fieldWith(this,pl,'electro35')){
        const pool=this.P(pl).manaPool||(this.P(pl).manaPool={});pool.F=(pool.F||0)+1;
      }
      for(const pp of fieldWith(this,pl,'prismariPianist35')){
        this.createTokens(pl,'b2t_elemental',mv>=5?3:1);
      }
      for(const ms of fieldWith(this,pl,'museSeeker35')){
        this.draw(pl,1);
        if(mv<5&&this.P(pl).hand.length){
          if(pl===0&&!this.P(0).ai)this.askDiscard(0,{kind:'discard_only'});
          else{const dc=this.P(pl).hand.pop();if(dc){this.P(pl).grave.push(dc);this.emit({t:'discard',pl,uid:dc.uid,id:dc.id});}}
        }
      }
      for(const s of fieldWith(this,pl,'spellTok35'))this.createTokens(pl,F(C[s.id]).spellTok35,1);
      for(const s of fieldWith(this,pl,'stormsplitter51')){
        if(this.blanked(s))continue;
        this.q.push({pl,src:s,ops:[{k:'revision',a:'stormsplitter'}],name:C[s.id].name,announced:false});
      }
      for(const s of fieldWith(this,pl,'spellDrawDmg35')){
        this.draw(pl,1);this.damageToPlayer(1-pl,F(C[s.id]).spellDrawDmg35||1,pl,s);
      }
    }
    if(a&&a.zone==='hand'&&fieldWith(this,pl,'gale35').length){
      const otherType=d.type==='instant'?'sorcery':'instant';
      const perm=this.P(pl).gravePermissions||(this.P(pl).gravePermissions={});
      for(const gc of this.P(pl).grave){
        if(C[gc.id]&&C[gc.id].type===otherType)perm[gc.uid]={turn:this.s.turn,flashback:true};
      }
    }
  }
  if(MR.hasSubtype(d,'Zombi')||this.s.c35SpellsTurn[key]===2){
    for(let rep=0;rep<(isSpell?spellReps:1);rep++){
      for(const s of fieldWith(this,pl,'geralf35'))if(s.uid!==card.uid)this.createTokens(pl,'bt_zombie',1);
    }
  }
  return r;
};

/* 7. Estadísticas y palabras clave (Coat of Arms, Intangible Virtue para fichas) */
P.stats=function(c){
  const s=B.stats.call(this,c);
  if(!c||!this.isCreature(c))return s;
  for(const perm of this.P(c.pl).field){
    const pf=F(C[perm.id]);
    if(pf.nettlecyst35&&perm.attached&&perm.attached.uid===c.uid){
      const cnt=this.P(c.pl).field.filter(x=>this.permanentType(x,'artifact')||this.permanentType(x,'enchantment')).length;
      s.p+=cnt;s.t+=cnt;
    }
    if(pf.thorinArtTokLord&&perm.uid!==c.uid&&this.hasType(c,'Enano')){
      const atoks=this.P(c.pl).field.filter(x=>x.token&&this.permanentType(x,'artifact')).length;
      s.p+=atoks;
    }
    if(pf.filiStoriedAnthem&&hasStoried(this,c.pl)){s.p+=1;s.t+=1;}
    if(pf.bruenorEquip35){
      const eqCnt=this.P(c.pl).field.filter(x=>x.attached&&x.attached.uid===c.uid&&isEquipCard(C[x.id])).length;
      s.p+=eqCnt*2;
    }
    if(pf.unexpectedParty35&&perm.c35ChosenType&&this.hasType(c,perm.c35ChosenType)){s.p+=2;s.t+=2;}

        if(pf.spiderHamLord&&perm.uid!==c.uid){
      const animals=['Araña','Jabalí','Murciélago','Oso','Ave','Gato','Perro','Rana','Chacal','Lagarto','Ratón','Nutria','Conejo','Mapache','Rata','Ardilla','Tortuga','Turtle','Lobo'];
      if(animals.some(a=>this.hasType(c,a))){s.p+=1;s.t+=1;}
    }
        if(pf.lordAll&&this.hasType(c,pf.lordAll.sub)){s.p+=pf.lordAll.p||0;s.t+=pf.lordAll.t||0;}
        if(pf.lord&&perm.uid!==c.uid&&this.hasType(c,pf.lord.sub)){
      s.p+=pf.lord.p||0;s.t+=pf.lord.t||0;
    }
    if(pf.static){
      if(pf.static.allOwnP)s.p+=pf.static.allOwnP;
      if(pf.static.allOwnT)s.t+=pf.static.allOwnT;
    }
  }
  if(c.c35BasePT){
    s.p=Math.max(0,s.p-(C[c.id].p||0)+c.c35BasePT.p);
    s.t=Math.max(0,s.t-(C[c.id].t||0)+c.c35BasePT.t);
  }
    if(F(C[c.id]).minasGarrison35){
    s.p=Math.max(0,s.p-(C[c.id].p||0)+this.P(c.pl).hand.length);
  }
    if(F(C[c.id]).desertWereWorm35){
    const mts=this.lands(c.pl).filter(l=>(C[l.id].el||'').includes('F')||/montaña|mountain/i.test(C[l.id].name||'')).length;
    s.p+=mts*2;
  }
    if(F(C[c.id]).adelinePower){
    s.p=Math.max(0,s.p-(C[c.id].p||0)+this.creatures(c.pl).length);
  }
  if(c.token){
    for(const perm of fieldWith(this,c.pl,'tokenLord35')){
      const tl=F(C[perm.id]).tokenLord35;s.p+=tl.p||0;s.t+=tl.t||0;
    }
    if(this.s.active===c.pl){
      for(const perm of fieldWith(this,c.pl,'pravaYourTurn')){s.p+=1;s.t+=4;}
    }
    for(const perm of fieldWith(this,c.pl,'caretaker35')){
      if((perm.c35Level||1)>=3){s.p+=2;s.t+=2;}
    }
  }
  if(fieldWith(this,0,'coatOfArms35').length||fieldWith(this,1,'coatOfArms35').length){
    const subs=(C[c.id].sub||'').split(/\s+/).filter(Boolean);
    if(subs.length){
      let bonus=0;
      for(const pl of [0,1])for(const o of this.creatures(pl))if(o.uid!==c.uid){
        if(subs.some(sb=>this.hasType(o,sb)))bonus++;
      }
      s.p+=bonus;s.t+=bonus;
    }
  }
  for(const gpl of [0,1])for(const gp of fieldWith(this,gpl,'gauntletColor35')){
    const col=gp.c35ChosenColor||'F';
    if((C[c.id].el||'').includes(col)){s.p+=1;s.t+=1;}
  }
  return s;
};
P.kw=function(c,k){
  if(c&&this.isCreature(c)){
    if(c.token&&k==='vigilance'&&fieldWith(this,c.pl,'tokenLord35').some(x=>(F(C[x.id]).tokenLord35||{}).kw==='vigilance'))return true;
    for(const perm of this.P(c.pl).field){
      const pf=F(C[perm.id]);
      if(pf.lordAll&&pf.lordAll.kw===k&&this.hasType(c,pf.lordAll.sub))return true;
      if(pf.zombieTokensFlying&&k==='flying'&&c.token&&this.hasType(c,'Zombi'))return true;
    if(F(C[c.id]).vadmir35&&(c.counters||0)>=4&&(k==='menace'||k==='lifelink'))return true;
    if(F(C[c.id]).dainCompanyLifelink&&k==='lifelink'&&this.creatures(c.pl).some(x=>x.uid!==c.uid&&this.hasType(x,'Enano')))return true;
      if(pf.lord&&pf.lord.kw===k&&perm.uid!==c.uid&&this.hasType(c,pf.lord.sub))return true;
      if(pf.static&&pf.static.allOwnKw===k)return true;
    }
  }
  return B.kw.call(this,c,k);
};

/* 8. Maná de criaturas (Elven Chorus) */
P.manaSources=function(pl,opt){
  const list=B.manaSources.call(this,pl,opt)||[];
  const seenMana=new Set(list.map(x=>x.uid));
  for(const c of this.P(pl).field){
    const pf=F(C[c.id]);
    if(typeof pf.mana==='string'&&pf.mana&&!c.tapped&&(!this.isCreature(c)||!c.sick||this.kw(c,'haste'))){
      const amt=pf.mana==='SMNFV'?1:Math.max(1,pf.mana.length);
      const colors=pf.mana==='SMNFV'?'SMNFV':[...new Set(pf.mana.split(''))].join('');
      const finalAmt=(pf.fanaticRhonas35&&this.creatures(pl).some(x=>this.stats(x).p>=4))?4:amt;
      const existing=list.find(x=>x.uid===c.uid);
      if(existing){ if(finalAmt>1) existing.n=finalAmt; }
      else { list.push({uid:c.uid,c,colors,n:finalAmt}); seenMana.add(c.uid); }
    }
  }
  const gauntlets=fieldWith(this,0,'gauntletColor35').concat(fieldWith(this,1,'gauntletColor35'));
  if(gauntlets.length){
    for(const m of list){
      const mc=m.c||this.find(m.uid);
      if(!mc||!C[mc.id]||C[mc.id].type!=='land')continue;
      const isBasic=!!C[mc.id].basic||/^mtg_(plains|island|swamp|mountain|forest)$/i.test(mc.id);
      if(!isBasic)continue;
      for(const gp of gauntlets){
        const col=gp.c35ChosenColor||'F';
        if((C[mc.id].el||'').includes(col))m.n=(m.n||1)+1;
      }
    }
  }
    for(const wlt of fieldWith(this,pl,'whiteLotusTile35')){
    if(!wlt.tapped){
      const counts={};
      for(const cr of this.creatures(pl)){
        const subs=(C[cr.id].types&&C[cr.id].types.length?C[cr.id].types:(C[cr.id].sub||'').split(/\s+/)).filter(Boolean);
        for(const sb of subs)counts[sb]=(counts[sb]||0)+1;
      }
      const mx=Object.values(counts).reduce((a,b)=>Math.max(a,b),0);
      if(mx>0){const ex=list.find(x=>x.uid===wlt.uid);if(ex){ex.colors='SMNFV';ex.n=mx;}else list.push({uid:wlt.uid,c:wlt,colors:'SMNFV',n:mx});}
    }
  }
    for(const ea of fieldWith(this,pl,'elvishArchdruid35')){
    if(!ea.tapped&&(!ea.sick||this.kw(ea,'haste'))){
      const elves=this.creatures(pl).filter(x=>this.hasType(x,'Elfo')).length;
      if(elves>0){const ex=list.find(x=>x.uid===ea.uid);if(ex){ex.colors='V';ex.n=elves;}else list.push({uid:ea.uid,c:ea,colors:'V',n:elves});}
    }
  }
  for(const pm of fieldWith(this,pl,'powerManaV35')){
    if(!pm.tapped&&(!pm.sick||this.kw(pm,'haste'))){
      const pw=Math.max(1,this.stats(pm).p);
      const ex=list.find(x=>x.uid===pm.uid);if(ex){ex.colors='V';ex.n=pw;}else list.push({uid:pm.uid,c:pm,colors:'V',n:pw});
    }
  }
    for(const ld of fieldWith(this,pl,'leafkinDruid35')){
    if(!ld.tapped&&(!ld.sick||this.kw(ld,'haste'))&&this.creatures(pl).length>=4){
      const ex=list.find(x=>x.uid===ld.uid);if(ex)ex.n=2;else list.push({uid:ld.uid,c:ld,colors:'V',n:2});
    }
  }
  for(const la of fieldWith(this,pl,'leafkinAvenger35')){
    if(!la.tapped&&(!la.sick||this.kw(la,'haste'))){
      const big=this.creatures(pl).filter(x=>this.stats(x).p>=4).length;
      if(big>0){const ex=list.find(x=>x.uid===la.uid);if(ex){ex.colors='V';ex.n=big;}else list.push({uid:la.uid,c:la,colors:'V',n:big});}
    }
  }
    if(fieldWith(this,pl,'jaheiraTokensMana').length){
    const seen=new Set(list.map(x=>x.uid));
    for(const c of this.P(pl).field)if(c.token&&!c.tapped&&(!this.isCreature(c)||!c.sick||this.kw(c,'haste'))&&!seen.has(c.uid)){
      list.push({uid:c.uid,c,colors:'V',n:1});seen.add(c.uid);
    }
  }
  if(fieldWith(this,pl,'springleafParade35').length){
    const seen=new Set(list.map(x=>x.uid));
    for(const c of this.creatures(pl))if(c.token&&!c.tapped&&(!c.sick||this.kw(c,'haste'))&&!seen.has(c.uid)){
      list.push({uid:c.uid,c,colors:'SMNFV',n:1});seen.add(c.uid);
    }
  }
  if(fieldWith(this,pl,'ninjaPizza35').length){
    const seen=new Set(list.map(x=>x.uid));
    for(const c of this.P(pl).field)if((c.id==='bt_food'||(C[c.id]&&(C[c.id].sub||'').includes('Comida')))&&!c.tapped&&!seen.has(c.uid)){
      list.push({uid:c.uid,c,colors:'SMNFV',n:1,sac:true});seen.add(c.uid);
    }
  }
    if(fieldWith(this,pl,'elvenChorus35').length){
    const seen=new Set(list.map(x=>x.uid));
    for(const c of this.creatures(pl))if(!c.tapped&&(!c.sick||this.kw(c,'haste'))&&!seen.has(c.uid)){
      list.push({uid:c.uid,c,colors:'SMNFV'});
    }
  }
  return list;
};

/* 9. Sinergias de vidas (Vito, Bloodletter of Aclazotz, Bloodthirsty Conqueror) */
P.gain=function(pl,n){
  const r=B.gain.call(this,pl,n);
  if(n>0&&!this._c35LifeGuard&&fieldWith(this,pl,'vito35').length){
    this._c35LifeGuard=true;
    try{this.lose(1-pl,n);}finally{this._c35LifeGuard=false;}
  }
  if(n>0){
    this.s.c35LifeGainedTurn=this.s.c35LifeGainedTurn||{};
    const lgk=this.s.turn+':'+pl;
    this.s.c35LifeGainedTurn[lgk]=(this.s.c35LifeGainedTurn[lgk]||0)+n;
    if(!this._c35LifeGuard){
      const bps=fieldWith(this,pl,'blightPriest35');
      if(bps.length){this._c35LifeGuard=true;try{this.lose(1-pl,bps.length);}finally{this._c35LifeGuard=false;}}
    }
    for(const hf of fieldWith(this,pl,'heroicFeast35')){
      const cs=this.creatures(pl).slice(0,n);
      for(const cr of cs)this.addCounters(cr,1);
    }
        if(this.s.c35LifeGainedTurn[lgk]>=2){
      for(const st of fieldWith(this,pl,'silvertongue35'))if(!st.prepared){st.prepared=true;this.log('Scheming Silvertongue queda preparado.');}
    }
  }
  if(n>0&&this.s.active===pl&&this.s.c35LifeGainedTurn[this.s.turn+':'+pl]===n){
    for(const s of fieldWith(this,pl,'catCollector35')){
      if(this.blanked(s))continue;
      if(s.c35CatColTurn!==this.s.turn){
        s.c35CatColTurn=this.s.turn;
        this.createTokens(pl,'ct_cat',1);
      }
    }
  }
  return r;
};
P.lose=function(pl,n){
  let amt=n||0;
  if(amt>0&&this.s.active===1-pl&&fieldWith(this,1-pl,'bloodletter35').length)amt*=2;
  let r;
  if(typeof B.lose==='function'){
    r=B.lose.call(this,pl,amt);
  } else if(amt>0){
    const p=this.P(pl);p.life-=amt;
    this.emit({t:'life',pl,d:-amt,life:p.life});
    if(this.sba)this.sba();
  }
  if(amt>0&&!this._c35LifeGuard&&fieldWith(this,1-pl,'conqueror35').length){
    this._c35LifeGuard=true;
    try{this.gain(1-pl,amt);}finally{this._c35LifeGuard=false;}
  }
  return r;
};

/* 10. Agatha's Soul Cauldron: las criaturas con contadores +1/+1 heredan habilidades activadas de criaturas exiliadas */
P.abilities=function(c){
  const list=(B.abilities.call(this,c)||[]).slice();
  if(!c)return list;
  const cf=F(C[c.id]);
  if(cf.act&&Array.isArray(cf.act)){
    cf.act.forEach((act,idx)=>{
      const pc=parseCost(act.cost==='0'?'':(act.cost||''));list.push(Object.assign({},act,{kind:'b2',b2k:'c35act_'+idx,cost:{g:pc.g||0,c:pc.c||[]},label:act.label||C[c.id].name}));
    });
  }
  if(cf.marvin35&&!this._c35MarvinGuard){
    this._c35MarvinGuard=true;
    try{
      for(const ally of this.creatures(c.pl)){
        if(ally.uid===c.uid||C[ally.id].name===C[c.id].name)continue;
        for(const ab of (this.abilities(ally)||[]))list.push(Object.assign({},ab,{label:(ab.label||C[ally.id].name)+' (Marvin)'}));
      }
    }finally{this._c35MarvinGuard=false;}
  }
    if(!this.isCreature(c)||(c.counters||0)<=0)return list;
  const cauldrons=fieldWith(this,c.pl,'cauldron35');
  if(!cauldrons.length)return list;
  for(const caul of cauldrons){
    for(const exId of (caul.c35Exiled||[])){
      const ed=C[exId],ef=ed&&F(ed);
      if(!ef||!ef.act)continue;
      ef.act.forEach((act,idx)=>{
        const pc=parseCost(act.cost==='0'?'':(act.cost||''));list.push(Object.assign({},act,{kind:'b2',b2k:'caul_'+exId+'_'+idx,cost:{g:pc.g||0,c:pc.c||[]},label:(act.label||C[exId].name+' (Caldero)')}));
      });
    }
  }
  return list;
};

const B_abilityCost=P.abilityCost;
P.abilityCost=function(c,a){
  const cost=B_abilityCost?B_abilityCost.call(this,c,a):{g:0,c:[]};
  if(c&&c.token&&this.permanentType(c,'artifact')&&fieldWith(this,c.pl,'mutagenDiscount35').length){
    cost.g=Math.max(0,(cost.g||0)-fieldWith(this,c.pl,'mutagenDiscount35').length);
  }
    if(a&&a.c35EquipDiscount&&c){
    const eqN=this.P(c.pl).field.filter(x=>isEquipCard(C[x.id])).length;
    cost.g=Math.max(0,(cost.g||0)-eqN);
  }
  return cost;
};
P.abilityOK=function(c,a,k){
  if(a&&c){
    const pl=c.pl;
    if(a.c35LevelReq!=null&&(c.c35Level||1)!==a.c35LevelReq)return false;
    if(a.c35NeedFood&&!this.P(pl).field.some(x=>x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida'))))return false;
    if(a.c35NeedGrave&&![0,1].some(p=>this.P(p).grave.some(x=>C[x.id]&&C[x.id].type==='creature')))return false;
    if(a.c35NeedCreature&&!this.creatures(pl).length)return false;
    if(a.c35NeedOwnGraveCr&&!this.P(pl).grave.some(x=>C[x.id]&&C[x.id].type==='creature'))return false;
    if(a.c35NeedOtherCr&&!this.creatures(pl).some(x=>x.uid!==c.uid))return false;
    if(a.c35Need3Zombies&&this.creatures(pl).filter(x=>!x.tapped&&this.hasType(x,'Zombi')).length<3)return false;
    if(a.c35NeedHand&&!this.P(pl).hand.length)return false;
    if(a.c35OncePerTurn&&c.c35OptTurn===this.s.turn)return false;
    if(a.c35NeedLife1&&this.P(pl).life<=1)return false;
    if(a.c35NeedIncub3&&(c.c35Incub||0)<3)return false;
    if(a.c35NeedFrog&&!this.creatures(pl).some(x=>this.hasType(x,'Rana')))return false;
    if(a.c35Need2Foods&&this.P(pl).field.filter(x=>!x.tapped&&(x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida')))).length<2)return false;
    if(a.c35NeedGraveLand&&!this.P(pl).grave.some(x=>C[x.id]&&C[x.id].type==='land'))return false;
    if(a.c35NotMonstrous&&c.c35Monstrous)return false;
    if(a.c35Need3Foods&&this.P(pl).field.filter(x=>x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida'))).length<3)return false;
  }
  return B.abilityOK.call(this,c,a,k);
};

/* 11. Disparadores de ataque de tablero (The Earth King, Magda Brazen Outlaw) */
const origDeclareAttackers=P.declareAttackers;
if(origDeclareAttackers){
  P.declareAttackers=function(pl,uids){
    const r=origDeclareAttackers.call(this,pl,uids);
    const atks=(uids||[]).map(u=>this.find(u)).filter(Boolean);
    if(atks.some(c=>this.stats(c).p>=4)){
      for(const s of fieldWith(this,pl,'earthKing35'))this.op({k:'ramp',n:1,tapped:true},{pl,src:s,targets:[]});
    }
    const dwarfAtks=atks.filter(c=>this.hasType(c,'Enano')).length;
    if(dwarfAtks>0){
      for(const s of fieldWith(this,pl,'dwarfTreasure35'))this.createTokens(pl,'ct_treasure',dwarfAtks);
    }
    if(atks.length>0){
      for(const s of fieldWith(this,pl,'adelineAttack'))this.createTokens(pl,'b2t_human',1);
    }
    const totAtkP=atks.reduce((acc,c)=>acc+Math.max(0,this.stats(c).p),0);
    if(totAtkP>=12){
      for(const w of fieldWith(this,pl,'desertWereWorm35')){
        if(w.c35WormTurn!==this.s.turn){
          w.c35WormTurn=this.s.turn;
          if(AV.extraCombat)AV.extraCombat.call(this,{untap:true},{pl,src:w},pl);
        }
      }
    }
    const vampAtks=atks.filter(c=>this.hasType(c,'Vampiro')).length;
    if(vampAtks>0){
      for(const ss of fieldWith(this,pl,'sanctumSeeker35')){this.lose(1-pl,vampAtks);this.gain(pl,vampAtks);}
    }
    if(atks.length>0){
      for(const mc of fieldWith(this,pl,'michelangelo35')){
        if(mc.c35MichTurn!==this.s.turn){
          mc.c35MichTurn=this.s.turn;
          this.createTokens(pl,'bt_food',1);
          this.q.push({pl,src:mc,ops:[{k:'mech',a:'mox41EtbCounterAny'}],name:'Michelangelo, the Heart'});
        }
      }
    }
        if(atks.length>0){
      if(atks.length>=2&&atks.some(c=>F(C[c.id]).sokka35))this.draw(pl,1);
      const rbCnt=fieldWith(this,pl,'raidBombard35').length;
      if(rbCnt>0){
        const p2=atks.filter(c=>this.stats(c).p<=2).length;
        if(p2>0)this.damageToPlayer(1-pl,p2*rbCnt,pl,fieldWith(this,pl,'raidBombard35')[0]);
      }
      const cvCnt=fieldWith(this,pl,'cavalcade35').length;
      if(cvCnt>0){
        const p1=atks.filter(c=>this.stats(c).p<=1).length;
        if(p1>0)this.damageToPlayer(1-pl,p1*cvCnt,pl,fieldWith(this,pl,'cavalcade35')[0]);
      }
      const saCnt=fieldWith(this,pl,'sharedAnimosity35').length;
      if(saCnt>0&&atks.length>=2){
        for(const a of atks){
          const subs=(C[a.id].types&&C[a.id].types.length?C[a.id].types:(C[a.id].sub||'').split(/\s+/)).filter(Boolean);
          const shared=atks.filter(o=>o.uid!==a.uid&&subs.some(sb=>this.hasType(o,sb))).length;
          if(shared>0)this.op({k:'pump',w:'t',p:shared*saCnt,t:0},{pl,src:a,targets:[a.uid]});
        }
      }
            for(const ea of atks.filter(c=>F(C[c.id]).emeritusAbund35)){
        if(this.lands(pl).length>=8&&!ea.prepared){ea.prepared=true;this.log('Emeritus of Abundance queda preparado.');}
      }
            for(const st of fieldWith(this,pl,'stensian35')){
        const best=atks[0];
        if(best&&!best.tkw.includes('deathtouch'))best.tkw.push('deathtouch');
        if(!st.prepared){st.prepared=true;this.log('Stensian Sanguinist queda preparado.');}
      }
    }
        for(const sw of fieldWith(this,pl,'swordAnimist35')){
      if(sw.attached&&atks.some(a=>a.uid===sw.attached.uid)){
        this.op({k:'ramp',n:1,tapped:true},{pl,src:sw,targets:[]});
      }
    }
        for(const sc of atks.filter(c=>F(C[c.id]).scourgeThrone35)){
      if(this.P(1-pl).life>=this.P(pl).life){
        this.addCounters(sc,1);
        if(sc.c35ScourgeTurn!==this.s.turn){
          sc.c35ScourgeTurn=this.s.turn;
          if(AV.extraCombat)AV.extraCombat.call(this,{untap:true},{pl,src:sc},pl);
        }
      }
    }
    if(atks.length&&fieldWith(this,pl,'teferiVeil37').length){
      for(const a of atks){if(!a.tkw.includes('hexproof'))a.tkw.push('hexproof');if(!a.tkw.includes('indestructible'))a.tkw.push('indestructible');}
    }
    if(atks.length){
      for(const fa of fieldWith(this,pl,'firebenderAsc37')){
        fa.c37Quest=(fa.c37Quest||0)+1;
        if(fa.c37Quest>=4)for(const a of atks)this.op({k:'pump',w:'t',p:2,t:0},{pl,src:fa,targets:[a.uid]});
      }
    }
    for(const eq of this.P(pl).field){
      const ef=F(C[eq.id]);
      if(ef.eqAttackTok&&eq.attached&&atks.some(a=>a.uid===eq.attached.uid)){
        const made=this.createTokens(pl,ef.eqAttackTok,ef.eqAttackN||1);
        const host=this.find(eq.attached.uid);
        if(ef.eqAttackTappedIfLegendary&&host&&C[host.id]&&C[host.id].legendary){for(const m of (made||[])){m.tapped=true;if(this.s.attackers&&!this.s.attackers.includes(m.uid))this.s.attackers.push(m.uid);}}
      }
    }
    return r;
  };
}

/* 12. Operaciones AV_OPS para todas las cartas nuevas C8–C19 */
Object.assign(AV,{
  c35GhaltaStampede(o,ctx){const g=this;
    const p=g.P(ctx.pl),creatures=[];
    for(let i=p.hand.length-1;i>=0;i--)if(C[p.hand[i].id]&&C[p.hand[i].id].type==='creature')creatures.push(p.hand.splice(i,1)[0]);
    for(const cr of creatures)g.enter(ctx.pl,cr,{});
    if(creatures.length)g.log('¡Ghalta, Stampede Tyrant pone '+creatures.length+' criaturas en el campo!');
  },
  c35KrenkoTap(o,ctx){const g=this;
    const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Trasgo')).length;
    if(n>0)g.createTokens(ctx.pl,'ct_goblin',n);
  },
  c35CauldronTap(o,ctx){const g=this;
    const s=ctx.src&&g.find(ctx.src.uid);if(!s)return;
    s.c35Exiled=s.c35Exiled||[];
    let picked=null;
    for(const pl of [ctx.pl,1-ctx.pl]){
      const gr=g.P(pl).grave;
      const ix=gr.findIndex(x=>C[x.id]&&C[x.id].type==='creature');
      if(ix>=0){picked=gr.splice(ix,1)[0];g.P(pl).exile.push(picked);break;}
    }
    if(picked){
      s.c35Exiled.push(picked.id);
      const ally=g.creatures(ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
      if(ally)g.addCounters(ally,1);
      g.log("Agatha's Soul Cauldron exilia "+C[picked.id].name+" y pone un contador +1/+1.");
    }
  },
  c35HalsinBear(o,ctx){const g=this;
    const food=g.P(ctx.pl).field.find(c=>c.id==='bt_food'||(C[c.id].sub||'').includes('Comida'));
    if(food){g.die([food]);g.createTokens(ctx.pl,'c35t_bear44',1);g.log('Halsin transforma Comida en un Oso 4/4.');}
  },
  c35KindredSummons(o,ctx){const g=this;
    const p=g.P(ctx.pl),sub=o.sub||'Elemental';
    let found=0;
    for(let i=0;i<p.lib.length&&found<2;){
      const card=p.lib[i];
      if(C[card.id]&&C[card.id].type==='creature'&&MR.hasSubtype(C[card.id],sub)){
        p.lib.splice(i,1);g.enter(ctx.pl,card,{});found++;
      }else i++;
    }
    g.shuffle(p.lib);
    if(found)g.log('Kindred Summons convoca '+found+' '+sub+'(es) al campo.');
  },
  c35NogiAttack(o,ctx){const g=this;
    const s=ctx.src&&g.find(ctx.src.uid);
    if(s&&g.creatures(ctx.pl).filter(c=>g.hasType(c,'Dragón')).length>=3){
      g.op({k:'pump',w:'self',p:2,t:2,kw:'flying'},{pl:ctx.pl,src:s,targets:[]});
    }
  },
  mox41ExtraLand(o,ctx){const g=this,p=g.P(ctx.pl);
    if(p.extraLandTurn!==g.s.turn){p.extraLandTurn=g.s.turn;p.extraLandBonus=0;}
    p.extraLandBonus+=Math.max(1,o.n||1);
    g.log(g.who(ctx.pl)+' puede jugar una tierra adicional este turno.');
  },
  mox41Reanimate(o,ctx){const g=this,pl=ctx.pl;
    const cands=[];
    for(const owner of [pl,1-pl]){
      for(const c of g.P(owner).grave){
        const d=C[c.id];
        if(d&&(d.type==='creature'||(d.cardTypes||[]).includes('creature'))){
          const mv=parseCost(d.cost).mv||0;
          cands.push({c,owner,mv});
        }
      }
    }
    if(!cands.length)return;
    if(pl===0&&!g.P(0).ai){
      const opts=cands.map(x=>({
        label:`${C[x.c.id].name} (${x.owner===pl?'tu cementerio':'cementerio rival'} · -${x.mv} vida)`,
        id:x.c.id,value:{uid:x.c.uid,owner:x.owner},score:10+x.mv
      }));
      g.ask(0,'Reanimate','Elige una criatura de cualquier cementerio para devolver al campo bajo tu control (pierdes vida igual a su coste de maná).',{kind:'c35_mox41_reanimate',pl:0},opts);
      return;
    }
    cands.sort((a,b)=>b.mv-a.mv);
    const pick=cands[0],gr=g.P(pick.owner).grave,idx=gr.findIndex(x=>x.uid===pick.c.uid);
    if(idx>=0){const [card]=gr.splice(idx,1);card.owner=pick.owner;g.enter(pl,card,{});if(pick.mv>0)g.hit(pl,pick.mv);g.log('Reanimate devuelve a '+C[card.id].name+' (-'+pick.mv+' vidas).');}
  },
  mox41SuspendGrave(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const cands=p.grave.filter(c=>C[c.id]&&C[c.id].type!=='land');
    if(!cands.length)return;
    const n=o.n||2;
    if(pl===0&&!p.ai){
      const opts=cands.map(c=>({label:`${C[c.id].name} (suspender ${n})`,id:c.id,value:c.uid,score:8+(parseCost(C[c.id].cost).mv||0)}));
      opts.push({label:'No exiliar',value:null,score:-5});
      g.ask(0,"Doom's Time Platform","Elige una carta que no sea tierra de tu cementerio para exiliarla con 2 contadores de tiempo (suspender).",{kind:'c35_mox41_suspend',pl:0,n},opts);
      return;
    }
    cands.sort((a,b)=>(parseCost(C[b.id].cost).mv||0)-(parseCost(C[a.id].cost).mv||0));
    const pick=cands[0],idx=p.grave.findIndex(x=>x.uid===pick.uid);
    if(idx>=0){const [card]=p.grave.splice(idx,1);card.avTime=n;card.owner=card.owner==null?pl:card.owner;p.exile.push(card);g.emit({t:'exile',uid:card.uid});g.log(C[card.id].name+' queda suspendida ('+n+') por Doom\'s Time Platform.');}
  },
  mox41LethalScheme(o,ctx){const g=this,pl=ctx.pl;
    const convokers=g.creatures(pl).filter(c=>!c.tapped).slice(0,4);
    for(const cr of convokers){
      cr.tapped=true;g.emit({t:'tap',uid:cr.uid});
      if(AV.connive)AV.connive.call(g,{k:'mech',a:'connive',w:'t'},{pl,src:cr,targets:[cr.uid]},pl,cr,cr);
    }
  },
  mox41PumpPerLand(o,ctx){const g=this;
    const s=ctx.src&&g.find(ctx.src.uid);if(!s)return;
    const n=g.lands(ctx.pl).length;
    if(n>0)g.op({k:'pump',w:'self',p:n,t:n},{pl:ctx.pl,src:s,targets:[]});
  },
  mox41EntishRestoration(o,ctx){const g=this,pl=ctx.pl;
    const ls=g.lands(pl);
    if(ls.length){const sac=ls.find(l=>l.tapped)||ls[0];g.die([sac]);}
    const ferocious=g.creatures(pl).some(c=>g.stats(c).p>=4);
    const cnt=ferocious?3:2;
    const zone=g.basicSearchZone?g.basicSearchZone(pl):g.P(pl).lib;
    for(let k=0;k<cnt;k++){
      const idx=zone.findIndex(c=>C[c.id]&&C[c.id].basic);
      if(idx<0)break;
      const [land]=zone.splice(idx,1);
      g.enter(pl,land,{tapped:true});
    }
    g.shuffle(zone);
  },
  mox41Bite(o,ctx){const g=this;
    const tgs=ctx.targets||[];
    const mine=g.find(tgs[0]);if(!mine)return;
    const foe=g.find(tgs[1])||g.creatures(1-ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(!foe)return;
    const dmg=Math.max(0,g.stats(mine).p);if(dmg<=0)return;
    g.emit({t:'strikes',hits:[{from:mine.uid,to:foe.uid,n:dmg}]});
    const dealt=g.hurt(foe,dmg,g.kw(mine,'deathtouch'),ctx.pl,mine)||0;
    if(g.kw(mine,'lifelink')&&dealt>0)g.gain(ctx.pl,dealt);
  },
  mox41ExileGraveDraw(o,ctx){const g=this;
    for(const side of [1-ctx.pl,ctx.pl]){
      const gr=g.P(side).grave;
      if(gr.length){const c=gr.pop();g.P(side).exile.push(c);g.emit({t:'exile',uid:c.uid});break;}
    }
    g.draw(ctx.pl,1);
  },
  mox41RamThrough(o,ctx){const g=this;
    const tgs=ctx.targets||[];
    const mine=g.find(tgs[0]);if(!mine)return;
    const foe=g.find(tgs[1])||g.creatures(1-ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(!foe)return;
    const dmg=Math.max(0,g.stats(mine).p);
    if(dmg<=0)return;
    const hasTrample=g.kw(mine,'trample'),hasDT=g.kw(mine,'deathtouch');
    const lethal=hasDT?1:Math.max(0,g.stats(foe).t-(foe.damage||0));
    const toFoe=hasTrample?Math.min(dmg,lethal):dmg;
    const excess=hasTrample?Math.max(0,dmg-lethal):0;
    const hits=[{from:mine.uid,to:foe.uid,n:toFoe}];
    if(excess>0)hits.push({from:mine.uid,to:null,pl:1-ctx.pl,n:excess});
    g.emit({t:'strikes',hits});
    let dealt=0;
    if(toFoe>0)dealt+=(g.hurt(foe,toFoe,hasDT,ctx.pl,mine)||0);
    if(excess>0)dealt+=(g.damageToPlayer?g.damageToPlayer(1-ctx.pl,excess,ctx.pl,mine):(g.hit(1-ctx.pl,excess),excess));
    if(g.kw(mine,'lifelink')&&dealt>0)g.gain(ctx.pl,dealt);
  },
  mox41BindToLife(o,ctx){const g=this,p=g.P(ctx.pl);
    const milled=g.millCards?g.millCards(ctx.pl,7):p.lib.splice(0,7);
    if(!g.millCards&&milled.length){p.grave.push(...milled);g.emit({t:'mill',pl:ctx.pl,ids:milled.map(c=>c.id)});}
    const cands=milled.filter(c=>C[c.id]&&C[c.id].type==='creature');
    if(!cands.length)return;
    cands.sort((a,b)=>parseCost(C[b.id].cost).mv-parseCost(C[a.id].cost).mv);
    const chosen=cands[0];
    const idx=p.grave.findIndex(x=>x.uid===chosen.uid);
    if(idx>=0){const card=p.grave.splice(idx,1)[0];g.enter(ctx.pl,card,{fromGrave:true});g.log('Bind to Life pone en el campo a '+C[card.id].name+'.');}
  },
  mox41PathToExile(o,ctx){const g=this;
    const t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;
    const f=g.P(ownerPl).field,ix=f.findIndex(x=>x.uid===t.uid);
    if(ix>=0){
      const [rem]=f.splice(ix,1);
      g.P(rem.owner==null?ownerPl:rem.owner).exile.push({uid:rem.uid,id:rem.id,owner:rem.owner==null?ownerPl:rem.owner});
      g.emit({t:'exile',uid:rem.uid});
      g.log('Path to Exile exilia a '+C[rem.id].name+'.');
    }
    g.op({k:'ramp',n:1,tapped:true},{pl:ownerPl,src:ctx.src,targets:[]});
  },
  mox41Populate(o,ctx){const g=this,pl=ctx.pl;
    const toks=g.creatures(pl).filter(c=>c.token&&C[c.id]);
    if(!toks.length)return;
    const byId=new Map();
    for(const t of toks)if(!byId.has(t.id))byId.set(t.id,t);
    const uniq=[...byId.values()];
    if(uniq.length===1||pl!==0||g.P(0).ai){
      const best=uniq.sort((a,b)=>(g.stats(b).p+g.stats(b).t)-(g.stats(a).p+g.stats(a).t))[0];
      g.createTokens(pl,best.id,1);
      g.log('Poblar crea una copia de '+C[best.id].name+'.');
      return;
    }
    g.ask(0,'Poblar','Elige una ficha de criatura que controlas para crear una copia.',{kind:'c35_mox41_populate',pl},
      uniq.map(t=>({label:C[t.id].name+' ('+g.stats(t).p+'/'+g.stats(t).t+')',id:t.id,value:t.id,score:g.stats(t).p+g.stats(t).t})));
  },
  mox41DuskDawn(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(ctx.zone==='grave'){
      const ret=[];
      for(let i=p.grave.length-1;i>=0;i--){
        const c=p.grave[i],d=C[c.id];
        if(d&&d.type==='creature'&&(d.p||0)<=2){ret.push(p.grave.splice(i,1)[0]);}
      }
      for(const c of ret)p.hand.push(c);
      g.log('Dawn devuelve '+ret.length+' criatura(s) con fuerza 2 o menos de tu cementerio a tu mano.');
      return;
    }
    const big=g.creatures(0).concat(g.creatures(1)).filter(c=>g.stats(c).p>=3);
    if(big.length)g.die(big);
    g.log('Dusk destruye '+big.length+' criatura(s) con fuerza 3 o mayor.');
  },
  mox41HourOfReckoning(o,ctx){const g=this;
    const nt=g.creatures(0).concat(g.creatures(1)).filter(c=>!c.token);
    if(nt.length)g.die(nt);
    g.log('Hour of Reckoning destruye '+nt.length+' criatura(s) que no son ficha.');
  },
  mox41GenerousGift(o,ctx){const g=this;
    const t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;
    g.die([t]);
    g.createTokens(ownerPl,'mox41_tok_elephant',1);
  },
  mox41StrokeOfMidnight(o,ctx){const g=this;
    const t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;
    g.die([t]);
    g.createTokens(ownerPl,'b2t_human',1);
  },
  mox41GetLost(o,ctx){const g=this;
    const t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;
    g.die([t]);
    g.createTokens(ownerPl,'mox41_tok_map',2);
  },
  mox41MapExplore(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const t=g.find((ctx.targets||[])[0])||g.creatures(pl)[0];
    if(!p.lib.length)return;
    const top=p.lib[0],td=C[top.id];
    if(td&&td.type==='land'){
      p.hand.push(p.lib.shift());
      g.log('Explorar (Mapa): pones '+td.name+' en tu mano.');
    }else{
      if(t)g.addCounters(t,1);
      g.log('Explorar (Mapa): '+C[t?t.id:top.id].name+' obtiene un contador +1/+1.');
    }
  },
  mox41KutzilFlanker(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const leftN=(g.s.c35LeftTurn&&g.s.c35LeftTurn[g.s.turn+':'+pl])||0;
    const oppG=g.P(1-pl).grave.length;
    if(pl!==0||g.P(0).ai){
      if(leftN>=2&&src)g.addCounters(src,leftN);
      else{g.gain(pl,2);if(g.scry)g.scry(pl,2);}
      return;
    }
    g.ask(0,"Kutzil's Flanker",'Elige un modo al entrar:',{kind:'c35_mox41_kutzil',pl,srcUid:src&&src.uid,leftN},[
      {label:'Poner '+leftN+' contador(es) +1/+1 sobre él (criaturas que salieron este turno)',value:'ctr',score:leftN*4},
      {label:'Ganar 2 vidas y adivinar 2',value:'life',score:6},
      {label:'Exiliar el cementerio rival ('+oppG+' cartas)',value:'exile_opp',score:oppG>=3?7:2}
    ]);
  },
  mox41EtbCounterAny(o,ctx){const g=this,pl=ctx.pl;
    const all=g.creatures(pl).concat(g.creatures(1-pl));
    if(!all.length)return;
    if(pl!==0||g.P(0).ai){
      const best=g.creatures(pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0]||all[0];
      g.addCounters(best,1);return;
    }
    g.ask(0,(ctx.src&&C[ctx.src.id]&&C[ctx.src.id].name)||'Contador +1/+1','Elige una criatura para ponerle un contador +1/+1.',{kind:'c35_mox41_ctr_any',pl},
      all.map(c=>({label:C[c.id].name+(c.pl===pl?' (tuya)':' (rival)')+' '+g.stats(c).p+'/'+g.stats(c).t,id:c.id,value:c.uid,score:c.pl===pl?10+g.stats(c).p:-5})));
  },
  mox41CoeurlTap(o,ctx){const g=this;
    const t=g.find((ctx.targets||[])[0]);
    if(t&&!t.tapped){t.tapped=true;g.emit({t:'tap',uid:t.uid});g.log('Coeurl gira a '+C[t.id].name+'.');}
  },
  mox41SallyEtb(o,ctx){const g=this,pl=ctx.pl;
    const n=g.creatures(pl).filter(c=>!c.token).length;
    if(n>0)g.createTokens(pl,'mox41_tok_mutant',n);
  },
  mox41FelidarLandfall(o,ctx){const g=this,pl=ctx.pl;
    const ownC=g.creatures(pl);
    if(pl!==0||g.P(0).ai){
      if(ownC.length>=2){for(const c of ownC){g.addCounters(c,1);if(!c.tkw.includes('vigilance'))c.tkw.push('vigilance');}}
      else g.createTokens(pl,'bt_catbeast',1);
      return;
    }
    g.ask(0,'Felidar Retreat (Aterrizaje)','Elige un modo:',{kind:'c35_mox41_felidar',pl},[
      {label:'Crear ficha Gato Bestia 2/2',value:'tok',score:6},
      {label:'Contador +1/+1 y vigilancia a tus criaturas ('+ownC.length+')',value:'pump',score:ownC.length*4}
    ]);
  },
  mox41JazalPump(o,ctx){const g=this,pl=ctx.pl;
    const atks=(g.s.attackers||[]).map(u=>g.find(u)).filter(c=>c&&c.pl===pl);
    const n=atks.length;
    if(n>0){
      for(const c of atks)g.op({k:'pump',w:'t',p:n,t:n},{pl,src:ctx.src,targets:[c.uid]});
      g.log('Jazal Goldmane da +'+n+'/+'+n+' a '+n+' criatura(s) atacante(s).');
    }
  },
  mox41Scrollboost(o,ctx){const g=this,pl=ctx.pl;
    const all=g.creatures(pl).concat(g.creatures(1-pl));
    if(!all.length)return;
    if(pl!==0||g.P(0).ai){
      const picks=g.creatures(pl).sort((a,b)=>g.stats(b).p-g.stats(a).p).slice(0,2);
      for(const c of picks)g.op({k:'pump',w:'t',p:2,t:2},{pl,src:ctx.src,targets:[c.uid]});
      return;
    }
    g.ask(0,'Scrollboost (1/2)','Elige la primera criatura (+2/+2 hasta el final del turno).',{kind:'c35_mox41_scroll1',pl},
      all.map(c=>({label:C[c.id].name+(c.pl===pl?' (tuya)':' (rival)'),id:c.id,value:c.uid,score:c.pl===pl?10:-5})));
  },
  mox41CarrionSac(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid),t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    if(src&&g.find(src.uid)&&t.uid!==src.uid)g.addCounters(src,1);
  },
  mox41GrayMerchant(o,ctx){const g=this,pl=ctx.pl;
    let dev=0;
    for(const perm of g.P(pl).field){
      const cost=(C[perm.id]&&C[perm.id].cost)||'';
      for(const ch of cost)if(ch==='N')dev++;
    }
    if(dev>0){g.lose(1-pl,dev);g.gain(pl,dev);g.log('Gray Merchant of Asphodel drena '+dev+' vida(s) (devoción a negro).');}
  },
  mox41Fleshbag(o,ctx){const g=this,pl=ctx.pl;
    // Rival (AI o P1) sacrifica su criatura más débil
    const opp=1-pl,oppCs=g.creatures(opp);
    if(oppCs.length){
      const weak=oppCs.slice().sort((a,b)=>(g.stats(a).p+g.stats(a).t)-(g.stats(b).p+g.stats(b).t))[0];
      (g.sacrifice?g.sacrifice([weak]):g.die([weak]));
    }
    const ownCs=g.creatures(pl);
    if(!ownCs.length)return;
    if(pl!==0||g.P(0).ai||ownCs.length===1){
      const weak=ownCs.slice().sort((a,b)=>(g.stats(a).p+g.stats(a).t)-(g.stats(b).p+g.stats(b).t))[0];
      (g.sacrifice?g.sacrifice([weak]):g.die([weak]));
      return;
    }
    g.ask(0,'Fleshbag Marauder','Elige una criatura que controlas para sacrificar.',{kind:'c35_mox41_fleshbag',pl},
      ownCs.map(c=>({label:C[c.id].name+' ('+g.stats(c).p+'/'+g.stats(c).t+')',id:c.id,value:c.uid,score:-(g.stats(c).p+g.stats(c).t)})));
  },
  mox41RapidHybrid(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;g.die([t]);g.createTokens(ownerPl,'mox41_tok_frog_lizard',1);
  },
  mox41CompellingDeterrence(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;
    g.bounce(t);
    if(g.creatures(pl).some(c=>g.hasType(c,'Zombi'))&&g.P(ownerPl).hand.length){
      if(ownerPl===0&&!g.P(0).ai)g.askDiscard(0,{kind:'discard_only'});
      else{const p=g.P(ownerPl),dc=p.hand.pop();if(dc){p.grave.push(dc);g.emit({t:'discard',pl:ownerPl,uid:dc.uid,id:dc.id});g.log('Compelling Deterrence hace descartar '+C[dc.id].name+'.');}}
    }
  },
  mox41AmassZombies(o,ctx){const g=this,pl=ctx.pl,n=o.n||2;
    let army=g.creatures(pl).find(c=>g.hasType(c,'Ejército')||c.id==='mox41_tok_zombie_army');
    if(!army){const made=g.createTokens(pl,'mox41_tok_zombie_army',1);army=made&&made[0];}
    if(army)g.addCounters(army,n);
  },
  mox41GrafHarvest(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const crs=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature');
    if(!crs.length)return;
    if(pl!==0||g.P(0).ai||crs.length===1){
      const ix=p.grave.findIndex(x=>x.uid===crs[0].uid);
      if(ix>=0){const [ex]=p.grave.splice(ix,1);p.exile.push(ex);g.emit({t:'exile',uid:ex.uid});}
      g.createTokens(pl,'bt_zombie',1);return;
    }
    g.ask(0,'Graf Harvest','Elige una carta de criatura de tu cementerio para exiliar y crear un Zombi 2/2.',{kind:'c35_mox41_graf',pl},
      crs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:5})));
  },
  mox41PlagueBelcherEtb(o,ctx){const g=this,pl=ctx.pl;
    const ownCs=g.creatures(pl);if(!ownCs.length)return;
    if(pl!==0||g.P(0).ai||ownCs.length===1){
      const pick=ownCs.slice().sort((a,b)=>(g.stats(a).t)-(g.stats(b).t))[0];
      pick.counters=(pick.counters||0)-2;g.emit({t:'ctr',uid:pick.uid,n:-2});if(g.sba)g.sba();
      return;
    }
    g.ask(0,'Plague Belcher','Elige una criatura que controlas para ponerle dos contadores -1/-1.',{kind:'c35_mox41_belcher',pl},
      ownCs.map(c=>({label:C[c.id].name+' ('+g.stats(c).p+'/'+g.stats(c).t+')',id:c.id,value:c.uid,score:c.token?10:-(g.stats(c).p+g.stats(c).t)})));
  },
  mox41GhoulcallerGisa(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const others=g.creatures(pl).filter(c=>!src||c.uid!==src.uid);if(!others.length)return;
    if(pl!==0||g.P(0).ai||others.length===1){
      const best=others.slice().sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
      const x=Math.max(0,g.stats(best).p);
      (g.sacrifice?g.sacrifice([best]):g.die([best]));
      if(x>0)g.createTokens(pl,'bt_zombie',x);
      return;
    }
    g.ask(0,'Ghoulcaller Gisa','Elige otra criatura para sacrificar y crear X Zombis 2/2 (X = su fuerza).',{kind:'c35_mox41_gisa',pl},
      others.map(c=>({label:C[c.id].name+' ('+g.stats(c).p+'/'+g.stats(c).t+') -> '+Math.max(0,g.stats(c).p)+' Zombis',id:c.id,value:c.uid,score:g.stats(c).p})));
  },
  mox41EndlessRanks(o,ctx){const g=this,pl=ctx.pl;
    const z=g.creatures(pl).filter(c=>g.hasType(c,'Zombi')).length;
    const x=Math.floor(z/2);
    if(x>0)g.createTokens(pl,'bt_zombie',x);
  },
  mox41FeedTheSwarm(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);if(!t)return;
    const mv=parseCost((C[t.id]&&C[t.id].cost)||'').mv||0;
    g.die([t]);
    if(mv>0)g.lose(pl,mv);
  },
  mox41OverchargedAmalgam(o,ctx){const g=this,pl=ctx.pl;
    const stack=g.s.stack||[],ownCs=g.creatures(pl);
    if(!ownCs.length)return;
    if(pl!==0||g.P(0).ai){
      if(stack.length){
        const sac=ownCs.slice().sort((a,b)=>(g.stats(a).p+g.stats(a).t)-(g.stats(b).p+g.stats(b).t))[0];
        (g.sacrifice?g.sacrifice([sac]):g.die([sac]));
        const top=stack.pop();if(top)g.sendSpellAway(top,true);
      }
      return;
    }
    const topName=stack.length?C[stack[stack.length-1].card.id].name:'ningún hechizo en pila';
    g.ask(0,'Overcharged Amalgam (Explotar)','Puedes sacrificar una criatura para contrarrestar: '+topName,{kind:'c35_mox41_amalgam',pl},
      ownCs.map(c=>({label:'Sacrificar '+C[c.id].name,id:c.id,value:c.uid,score:stack.length?10:-5}))
      .concat([{label:'No sacrificar',value:null,score:stack.length?0:10}]));
  },
  mox41CurseclothEmbalm(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const crs=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature'&&g.payment(pl,parseCost(C[x.id].cost||''))!==null);
    if(!crs.length)return;
    if(pl!==0||g.P(0).ai){
      const best=crs.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv)[0];
      if(g.pay(pl,parseCost(C[best.id].cost||''))){
        const ix=p.grave.findIndex(x=>x.uid===best.uid);
        if(ix>=0){const [ex]=p.grave.splice(ix,1);p.exile.push(ex);g.emit({t:'exile',uid:ex.uid});}
        const made=g.createTokens(pl,best.id,1);if(made&&made[0])made[0].extraTypes=(made[0].extraTypes||[]).concat(['Zombi']);
      }
      return;
    }
    g.ask(0,'Cursecloth Wrappings (Embalsamar)','Elige una criatura de tu cementerio para exiliar, pagar su coste y crear una copia ficha Zombi.',{kind:'c35_mox41_embalm',pl},
      crs.map(c=>({label:C[c.id].name+' ('+(C[c.id].cost||'0')+')',id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv}))
      .concat([{label:'Cancelar',value:null,score:-10}]));
  },
  mox41ProphetScarab(o,ctx){const g=this,pl=ctx.pl;
    const bfZ=g.creatures(pl).filter(c=>g.hasType(c,'Zombi')).length;
    const grZ=g.P(pl).grave.filter(c=>g.cardHasType(pl,C[c.id],'Zombi')).length;
    const n=Math.max(bfZ,grZ);
    if(n>0)g.draw(pl,n);
  },
  mox41CryptbreakerTok(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(!p.hand.length)return;
    if(pl===0&&!g.P(0).ai){g.askDiscard(0,{kind:'discard_only'});}
    else{const dc=p.hand.pop();if(dc){p.grave.push(dc);g.emit({t:'discard',pl,uid:dc.uid,id:dc.id});}}
    g.createTokens(pl,'bt_zombie',1);
  },
  mox41CryptbreakerDraw(o,ctx){const g=this,pl=ctx.pl;
    const untZ=g.creatures(pl).filter(c=>!c.tapped&&g.hasType(c,'Zombi'));
    if(untZ.length<3)return;
    for(const z of untZ.slice(0,3)){z.tapped=true;g.emit({t:'tap',uid:z.uid});}
    g.draw(pl,1);g.lose(pl,1);
  },
  mox41DmgNonFlying(o,ctx){const g=this;
    const dmg=(o.useX?(ctx.x||0):(o.n||3));
    if(dmg<=0)return;
    for(const pl of [0,1])for(const c of g.creatures(pl).slice()){
      if(!g.kw(c,'flying'))g.hurt(c,dmg,false,ctx.pl,ctx.src);
    }
  },
  mox41SubTremors(o,ctx){const g=this,x=ctx.x||0;
    if(x>0){
      for(const pl of [0,1])for(const c of g.creatures(pl).slice()){
        if(!g.kw(c,'flying'))g.hurt(c,x,false,ctx.pl,ctx.src);
      }
    }
    if(x>=4){
      const arts=g.P(0).field.concat(g.P(1).field).filter(c=>g.permanentType(c,'artifact'));
      if(arts.length)g.die(arts);
    }
    if(x>=8)g.createTokens(ctx.pl,'mox41_tok_lizard88',1);
  },
  mox41HellkiteSteal(o,ctx){const g=this,pl=ctx.pl,opp=1-pl;
    const arts=g.P(opp).field.filter(c=>g.permanentType(c,'artifact'));
    for(const a of arts){
      const ix=g.P(opp).field.findIndex(x=>x.uid===a.uid);
      if(ix>=0){g.P(opp).field.splice(ix,1);a.pl=pl;g.P(pl).field.push(a);}
    }
    if(arts.length)g.log('Hellkite Tyrant roba '+arts.length+' artefacto(s) del rival.');
  },
  mox41HellkiteWin(o,ctx){const g=this,pl=ctx.pl;
    const n=g.P(pl).field.filter(c=>g.permanentType(c,'artifact')).length;
    if(n>=20){g.s.winner=pl;g.log('¡Hellkite Tyrant gana la partida con '+n+' artefactos!');}
  },
  mox41SiegeEtb(o,ctx){const g=this,opp=1-ctx.pl;
    const walls=g.creatures(opp).filter(c=>g.hasType(c,'Muro')||g.hasType(c,'Wall'));
    if(walls.length)g.die(walls);
  },
  mox41SiegeAtk(o,ctx){const g=this,opp=1-ctx.pl;
    const hasWall=g.creatures(opp).some(c=>g.hasType(c,'Muro')||g.hasType(c,'Wall'));
    if(!hasWall){
      for(const c of g.creatures(opp).slice())if(!g.kw(c,'flying'))g.hurt(c,2,false,ctx.pl,ctx.src);
    }
  },
  mox41HazoretRummage(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(!p.hand.length)return;
    if(pl!==0||g.P(0).ai){
      const dc=p.hand.pop();if(dc){p.grave.push(dc);g.emit({t:'discard',pl,uid:dc.uid,id:dc.id});g.draw(pl,1);}
      return;
    }
    g.ask(0,"Hazoret's Monument",'¿Descartar una carta para robar una carta?',{kind:'c35_mox41_hazoret',pl},
      p.hand.map(c=>({label:'Descartar '+C[c.id].name,id:c.id,value:c.uid,score:3}))
      .concat([{label:'No descartar',value:null,score:2}]));
  },
  mox41FlameshadowAsk(o,ctx){const g=this,pl=ctx.pl,t=g.find(o.targetUid);
    if(!t||g.payment(pl,{g:0,c:['F']})===null)return;
    if(pl!==0||g.P(0).ai){
      if(g.pay(pl,{g:0,c:['F']})){
        g._c35FlameGuard=true;
        try{const made=g.createTokens(pl,t.id,1);if(made&&made[0]){if(!made[0].tkw.includes('haste'))made[0].tkw.push('haste');made[0].c35ExileEnd=true;}}finally{g._c35FlameGuard=false;}
      }
      return;
    }
    g.ask(0,'Flameshadow Conjuring','¿Pagar {F} para crear una copia ficha de '+C[t.id].name+' con prisa (se exilia al final del turno)?',{kind:'c35_mox41_flameshadow',pl,targetId:t.id},[
      {label:'Pagar {F} · crear copia con prisa',value:true,score:9},
      {label:'No pagar',value:false,score:1}
    ]);
  },
  mox41SpitFlameAsk(o,ctx){const g=this,pl=ctx.pl;
    if(g.payment(pl,{g:0,c:['F']})===null)return;
    const gr=g.P(pl).grave;if(!gr.some(x=>x.uid===o.spitUid))return;
    if(pl!==0||g.P(0).ai){
      if(g.pay(pl,{g:0,c:['F']})){
        const ix=gr.findIndex(x=>x.uid===o.spitUid);
        if(ix>=0)g.P(pl).hand.push(gr.splice(ix,1)[0]);
      }
      return;
    }
    g.ask(0,'Spit Flame','Un Dragón entró bajo tu control. ¿Pagar {F} para devolver Spit Flame del cementerio a tu mano?',{kind:'c35_mox41_spit',pl,spitUid:o.spitUid},[
      {label:'Pagar {F} · devolver Spit Flame',value:true,score:8},
      {label:'No pagar',value:false,score:1}
    ]);
  },
  mox41BreachingEtb(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const skipped=[];let hit=null;
    while(p.lib.length){
      const top=p.lib.shift();
      if(C[top.id]&&C[top.id].type!=='land'){hit=top;break;}
      skipped.push(top);
    }
    for(const s of skipped)p.lib.push(s);
    if(!hit)return;
    const mv=parseCost(C[hit.id].cost||'').mv||0;
    if(mv<=8&&!C[hit.id].tg){
      g.launch(pl,{card:hit,zone:'free',targets:[],free:true,via:'Breaching Dragonstorm'});
    }else{
      p.hand.push(hit);
      g.log('Breaching Dragonstorm pone '+C[hit.id].name+' en tu mano.');
    }
  },
  mox41RanShawEtb(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const cnt=g.P(pl).grave.filter(x=>C[x.id]&&(MR.hasSubtype(C[x.id],'Dragón')||MR.hasSubtype(C[x.id],'Lección')||MR.hasSubtype(C[x.id],'Lesson'))).length;
    if(cnt>=3&&src){
      const made=g.createTokens(pl,src.id,1);
      if(made&&made[0])made[0].nonLegendary=true;
      g.log('Ran and Shaw crea una copia ficha no legendaria.');
    }
  },
  mox41DragonPump(o,ctx){const g=this,pl=ctx.pl;
    for(const c of g.creatures(pl))if(g.hasType(c,'Dragón'))g.op({k:'pump',w:'t',p:o.p||2,t:o.t||0},{pl,src:ctx.src,targets:[c.uid]});
  },
  mox41ChaosWarp(o,ctx){return this.op({k:'tribal',a:'chaosWarp'},ctx);},
  mox41CavernTreasures(o,ctx){const g=this,pl=ctx.pl;
    const n=g.P(1-pl).field.filter(x=>g.permanentType(x,'artifact')).length;
    if(n>0)g.createTokens(pl,'ct_treasure',n);
  },
  mox41OpenArmory(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const cands=p.lib.filter(c=>C[c.id]&&(isEquipCard(C[c.id])||MR.hasSubtype(C[c.id],'Aura')||(C[c.id].mech&&C[c.id].mech.aura)));
    if(!cands.length)return;
    if(pl!==0||g.P(0).ai){
      const pick=cands.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv)[0];
      const ix=p.lib.findIndex(x=>x.uid===pick.uid);
      if(ix>=0){p.hand.push(p.lib.splice(ix,1)[0]);if(g.shuffle)g.shuffle(p.lib);g.log('Open the Armory busca '+C[pick.id].name+'.');}
      return;
    }
    g.ask(0,'Open the Armory','Elige un Equipo o Aura de tu biblioteca para poner en tu mano.',{kind:'c35_mox41_armory',pl},
      cands.map(c=>({label:C[c.id].name+' ('+(C[c.id].cost||'0')+')',id:c.id,value:c.uid,score:10})));
  },
  mox41UnbreakableFormation(o,ctx){const g=this,pl=ctx.pl;
    const isAddendum=g.s.active===pl&&(g.s.phase==='main1'||g.s.phase==='main2');
    for(const c of g.creatures(pl)){
      if(!c.tkw.includes('indestructible'))c.tkw.push('indestructible');
      if(isAddendum){
        g.addCounters(c,1);
        if(!c.tkw.includes('vigilance'))c.tkw.push('vigilance');
      }
    }
  },
  mox41LivingWeapon(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const made=g.createTokens(pl,o.tok||'mox41_tok_germ',1);
    if(src&&made&&made[0])src.attached={uid:made[0].uid,instance:made[0].instance};
  },
  mox41EtbAttachOwn(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    const cands=g.creatures(pl).filter(c=>!o.sub||g.hasType(c,o.sub));
    if(!cands.length)return;
    if(pl!==0||g.P(0).ai||cands.length===1){
      const best=cands.slice().sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
      src.attached={uid:best.uid,instance:best.instance};
      return;
    }
    g.ask(0,C[src.id].name,'Elige una criatura para anexar este Equipo al entrar.',{kind:'c35_mox41_attach',pl,srcUid:src.uid},
      cands.map(c=>({label:C[c.id].name+' ('+g.stats(c).p+'/'+g.stats(c).t+')',id:c.id,value:c.uid,score:g.stats(c).p})));
  },
  mox41Masterwork(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    const eqs=g.P(0).field.concat(g.P(1).field).filter(x=>x.uid!==src.uid&&isEquipCard(C[x.id]));
    if(!eqs.length)return;
    const best=eqs.slice().sort((a,b)=>(parseCost(C[b.id].cost||'').mv||0)-(parseCost(C[a.id].cost||'').mv||0))[0];
    src.id=best.id;
    g.log('Masterwork of Ingenuity entra como copia de '+C[best.id].name+'.');
  },
  mox41UnfinishedBusiness(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const crs=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature');
    if(!crs.length)return;
    const attachEqs=(ent)=>{
      const eqs=p.grave.filter(x=>C[x.id]&&(isEquipCard(C[x.id])||MR.hasSubtype(C[x.id],'Aura'))).slice(0,2);
      for(const eq of eqs){
        const ix=p.grave.findIndex(x=>x.uid===eq.uid);
        if(ix>=0){const entEq=g.enter(pl,p.grave.splice(ix,1)[0],{fromGrave:true});if(entEq&&ent)entEq.attached={uid:ent.uid,instance:ent.instance};}
      }
    };
    if(pl!==0||g.P(0).ai||crs.length===1){
      const best=crs.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv)[0];
      const ix=p.grave.findIndex(x=>x.uid===best.uid);
      if(ix>=0){const ent=g.enter(pl,p.grave.splice(ix,1)[0],{fromGrave:true});attachEqs(ent);}
      return;
    }
    g.ask(0,'Unfinished Business','Elige una criatura de tu cementerio para devolver al campo (con hasta 2 Equipos/Auras de tu cementerio anexados).',{kind:'c35_mox41_unfin',pl},
      crs.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})));
  },
  mox41DainCompanyEtb(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const top4=p.lib.splice(0,Math.min(4,p.lib.length));
    const hits=top4.filter(c=>C[c.id]&&(MR.hasSubtype(C[c.id],'Enano')||isEquipCard(C[c.id])));
    if(!hits.length){for(const c of top4)p.lib.push(c);return;}
    const pick=hits[0];
    p.hand.push(pick);
    for(const c of top4)if(c.uid!==pick.uid)p.lib.push(c);
    g.log("Dáin's Company revela y pone en tu mano a "+C[pick.id].name+'.');
  },
  mox41IronHillsCtr(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);
    if(t&&g.hasType(t,'Enano'))g.addCounters(t,2);
    else if(t)g.addCounters(t,2);
  },
  mox41RaggedSpearEtb(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(!p.hand.length)return;
    if(pl!==0||g.P(0).ai){
      const dc=p.hand.pop();if(dc){p.grave.push(dc);g.emit({t:'discard',pl,uid:dc.uid,id:dc.id});g.draw(pl,2);}
      return;
    }
    g.ask(0,'Ragged Short Spear','¿Descartar una carta para robar dos cartas?',{kind:'c35_mox41_ragged',pl},
      p.hand.map(c=>({label:'Descartar '+C[c.id].name+' -> robar 2',id:c.id,value:c.uid,score:5}))
      .concat([{label:'No descartar',value:null,score:1}]));
  },
  mox41UnexpectedPartyEtb(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    src.c35ChosenType='Enano';
    g.log('An Unexpected Party elige el tipo Enano (+2/+2 a tus Enanos).');
  },
  mox41AtTheDoor(o,ctx){const g=this,pl=ctx.pl,n=Math.max(1,ctx.x||2);
    g.createTokens(pl,'mox41_tok_dwarf22',n);
  },
  mox41BloodlineNecro(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const cands=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature'&&(MR.hasSubtype(C[x.id],'Vampiro')||MR.hasSubtype(C[x.id],'Hechicero')));
    if(!cands.length)return;
    if(pl!==0||g.P(0).ai||cands.length===1){
      const best=cands.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv)[0];
      const ix=p.grave.findIndex(x=>x.uid===best.uid);
      if(ix>=0)g.enter(pl,p.grave.splice(ix,1)[0],{fromGrave:true});
      return;
    }
    g.ask(0,'Bloodline Necromancer','Elige un Vampiro o Hechicero de tu cementerio para devolver al campo.',{kind:'c35_mox41_bnecro',pl},
      cands.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})).concat([{label:'No devolver',value:null,score:-5}]));
  },
  mox41VisceraSac(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    if(g.scry)g.scry(ctx.pl,1);
  },
  mox41IndulgentSac(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    for(const c of g.creatures(pl))if(g.hasType(c,'Vampiro'))g.addCounters(c,1);
  },
  mox41YahenniSac(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const others=g.creatures(pl).filter(c=>!src||c.uid!==src.uid);if(!others.length)return;
    if(pl!==0||g.P(0).ai||others.length===1){
      const weak=others.slice().sort((a,b)=>(g.stats(a).p+g.stats(a).t)-(g.stats(b).p+g.stats(b).t))[0];
      (g.sacrifice?g.sacrifice([weak]):g.die([weak]));
      if(src&&!src.tkw.includes('indestructible'))src.tkw.push('indestructible');
      return;
    }
    g.ask(0,'Yahenni','Elige otra criatura para sacrificar y darle indestructible a Yahenni.',{kind:'c35_mox41_yahenni',pl,srcUid:src&&src.uid},
      others.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:-(g.stats(c).p+g.stats(c).t)})));
  },
  mox41VampRitesSac(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    g.gain(pl,1);g.draw(pl,1);
  },
  mox41HauntingVoyage(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const vamps=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature'&&MR.hasSubtype(C[x.id],'Vampiro'));
    const picks=vamps.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv).slice(0,2);
    for(const v of picks){
      const ix=p.grave.findIndex(x=>x.uid===v.uid);
      if(ix>=0)g.enter(pl,p.grave.splice(ix,1)[0],{fromGrave:true});
    }
    g.log('Haunting Voyage devuelve '+picks.length+' Vampiro(s) al campo.');
  },
  mox41CutthroatPump(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src||g.P(pl).life<=1)return;
    src.c35OptTurn=g.s.turn;
    g.lose(pl,1);
    g.op({k:'pump',w:'t',p:1,t:0},{pl,src,targets:[src.uid]});
  },
  mox41QueensBay(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const vamps=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature'&&MR.hasSubtype(C[x.id],'Vampiro'));
    if(!vamps.length)return;
    const rev=(uid)=>{
      const ix=p.grave.findIndex(x=>x.uid===uid);
      if(ix<0)return;
      const card=p.grave.splice(ix,1)[0],mv=parseCost(C[card.id].cost||'').mv||0;
      const ent=g.enter(pl,card,{fromGrave:true});
      if(ent)ent.c35Finality=true;
      if(mv>0)g.lose(pl,mv);
      g.log("Queen's Bay Paladin devuelve a "+C[card.id].name+' (contador de finalidad, -'+mv+' vidas).');
    };
    if(pl!==0||g.P(0).ai||vamps.length===1){
      const best=vamps.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv)[0];
      rev(best.uid);return;
    }
    g.ask(0,"Queen's Bay Paladin",'Elige un Vampiro de tu cementerio para devolver con contador de finalidad (pierdes vida igual a su coste).',{kind:'c35_mox41_qbay',pl},
      vamps.map(c=>({label:C[c.id].name+' (-'+(parseCost(C[c.id].cost||'').mv||0)+' vidas)',id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})).concat([{label:'No devolver',value:null,score:-5}]));
  },
  mox41DuskSergeantPersist(o,ctx){const g=this,pl=ctx.pl;
    for(const c of g.creatures(pl))if(!c.token&&g.hasType(c,'Vampiro'))c.c35PersistTurn=g.s.turn;
    g.log('Dusk Legion Sergeant otorga persistir a tus Vampiros no ficha hasta el final del turno.');
  },
  mox41Exsanguinate(o,ctx){const g=this,pl=ctx.pl,x=ctx.x||0;
    if(x>0){g.lose(1-pl,x);g.gain(pl,x);}
  },
  mox41DemonicTutor(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(!p.lib.length)return;
    if(pl!==0||g.P(0).ai){
      const best=p.lib.slice().sort((a,b)=>(C[b.id].type!=='land'?10:0)+parseCost(C[b.id].cost||'').mv-((C[a.id].type!=='land'?10:0)+parseCost(C[a.id].cost||'').mv))[0];
      const ix=p.lib.findIndex(x=>x.uid===best.uid);
      if(ix>=0){p.hand.push(p.lib.splice(ix,1)[0]);if(g.shuffle)g.shuffle(p.lib);}
      return;
    }
    const byId=new Map();for(const c of p.lib)if(!byId.has(c.id))byId.set(c.id,c);
    g.ask(0,'Demonic Tutor','Elige cualquier carta de tu biblioteca para poner en tu mano.',{kind:'c35_mox41_dtutor',pl},
      [...byId.values()].map(c=>({label:C[c.id].name+' ('+(C[c.id].cost||'Tierra')+')',id:c.id,value:c.uid,score:5})));
  },
  mox41Brainstorm(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    g.draw(pl,3);
    if(pl!==0||g.P(0).ai){
      for(let i=0;i<2&&p.hand.length;i++)p.lib.unshift(p.hand.pop());
      return;
    }
    if(p.hand.length){
      g.ask(0,'Brainstorm (1/2)','Elige la primera carta de tu mano para poner en el tope de tu biblioteca.',{kind:'c35_mox41_bs1',pl},
        p.hand.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:1})));
    }
  },
  mox41FranticSearch(o,ctx){const g=this,pl=ctx.pl;
    g.draw(pl,2);
    for(let i=0;i<2;i++){
      if(pl===0&&!g.P(0).ai&&g.P(0).hand.length)g.q.push({pl:0,src:ctx.src,ops:[{k:'mech',a:'c35Discard'}],name:'Frantic Search'});
      else if(g.P(pl).hand.length){const dc=g.P(pl).hand.pop();g.P(pl).grave.push(dc);g.emit({t:'discard',pl,uid:dc.uid,id:dc.id});}
    }
    let unt=0;
    for(const l of g.lands(pl))if(l.tapped&&unt<3){l.tapped=false;g.emit({t:'untap',uid:l.uid});unt++;}
  },
  mox41MizzixMastery(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const cands=p.grave.filter(x=>C[x.id]&&(C[x.id].type==='instant'||C[x.id].type==='sorcery'));
    if(!cands.length)return;
    const castCopy=(uid)=>{
      const ix=p.grave.findIndex(x=>x.uid===uid);
      if(ix<0)return;
      const [ex]=p.grave.splice(ix,1);p.exile.push(ex);g.emit({t:'exile',uid:ex.uid});
      g.launch(pl,{card:g.mk(ex.id),zone:'copy',targets:[],free:true,via:"Mizzix's Mastery"});
    };
    if(pl!==0||g.P(0).ai||cands.length===1){
      const best=cands.slice().sort((a,b)=>parseCost(C[b.id].cost||'').mv-parseCost(C[a.id].cost||'').mv)[0];
      castCopy(best.uid);return;
    }
    g.ask(0,"Mizzix's Mastery",'Elige un instantáneo o conjuro de tu cementerio para exiliar y lanzar copia gratis.',{kind:'c35_mox41_mizzix',pl},
      cands.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})));
  },
  mox41SleightOfHand(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const top2=p.lib.splice(0,Math.min(2,p.lib.length));
    if(!top2.length)return;
    if(top2.length===1||pl!==0||g.P(0).ai){
      p.hand.push(top2[0]);if(top2[1])p.lib.push(top2[1]);return;
    }
    g.ask(0,'Sleight of Hand','Elige cuál de las 2 cartas poner en tu mano (la otra va al fondo).',{kind:'c35_mox41_sleight',pl,cards:top2},
      top2.map((c,i)=>({label:C[c.id].name,id:c.id,value:i,score:5})));
  },
  mox41HazeOfRage(o,ctx){const g=this,pl=ctx.pl;
    const n=Math.max(1,(g.s.c35SpellsTurn&&g.s.c35SpellsTurn[g.s.turn+':'+pl])||1);
    for(const c of g.creatures(pl))g.op({k:'pump',w:'t',p:n,t:0},{pl,src:ctx.src,targets:[c.uid]});
    g.log('Haze of Rage (Tormenta x'+n+'): tus criaturas obtienen +'+n+'/+0.');
  },
  mox41EmptyWarrens(o,ctx){const g=this,pl=ctx.pl;
    const n=Math.max(1,(g.s.c35SpellsTurn&&g.s.c35SpellsTurn[g.s.turn+':'+pl])||1);
    g.createTokens(pl,'ct_goblin',Math.min(24,n*2));
    g.log('Empty the Warrens (Tormenta x'+n+'): crea '+Math.min(24,n*2)+' Trasgos 1/1.');
  },
  mox41Resculpt(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl,f=g.P(ownerPl).field,ix=f.findIndex(x=>x.uid===t.uid);
    if(ix>=0){
      const [rem]=f.splice(ix,1);
      g.P(rem.owner==null?ownerPl:rem.owner).exile.push({uid:rem.uid,id:rem.id,owner:rem.owner==null?ownerPl:rem.owner});
      g.emit({t:'exile',uid:rem.uid});
    }
    g.createTokens(ownerPl,'mox41_tok_elem44',1);
  },
  mox41DrakeIncubate(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    const amt=Math.max(1,g.stats(src).p);
    src.c35Incub=(src.c35Incub||0)+amt;
    g.log('Drake Hatcher recibe '+amt+' contador(es) de incubación (total: '+src.c35Incub+').');
  },
  mox41DrakeHatch(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid);
    if(!src||(src.c35Incub||0)<3)return;
    src.c35Incub-=3;
    g.createTokens(ctx.pl,'mox41_tok_drake22',1);
  },
  mox41WillJeskai(o,ctx){const g=this,pl=ctx.pl;
    const hasLeg=g.creatures(pl).some(c=>C[c.id]&&C[c.id].legendary);
    const doWheel=()=>{
      for(const pp of [0,1]){
        const p=g.P(pp);
        while(p.hand.length){const dc=p.hand.pop();p.grave.push(dc);g.emit({t:'discard',pl:pp,uid:dc.uid,id:dc.id});}
        g.draw(pp,5);
      }
    };
    const doFlashback=()=>{
      const perm=g.P(pl).gravePermissions||(g.P(pl).gravePermissions={});
      for(const gc of g.P(pl).grave){
        if(C[gc.id]&&(C[gc.id].type==='instant'||C[gc.id].type==='sorcery'))perm[gc.uid]={turn:g.s.turn,flashback:true};
      }
      g.log('Will of the Jeskai otorga retrospectiva a tus instantáneos y conjuros en cementerio.');
    };
    if(hasLeg){doWheel();doFlashback();return;}
    if(pl!==0||g.P(0).ai){doFlashback();return;}
    g.ask(0,'Will of the Jeskai','Elige un modo:',{kind:'c35_mox41_jeskai',pl},[
      {label:'Descartar mano y robar 5 (cada jugador)',value:'wheel',score:6},
      {label:'Retrospectiva a tus instantáneos/conjuros en cementerio',value:'fb',score:8}
    ]);
  },
  mox41FireMagic(o,ctx){const g=this,pl=ctx.pl;
    const dealAll=n=>{for(const pp of [0,1])for(const c of g.creatures(pp).slice())g.hurt(c,n,false,pl,ctx.src);};
    if(pl!==0||g.P(0).ai){
      if(g.payment(pl,{g:2,c:[]})!==null&&g.pay(pl,{g:2,c:[]}))dealAll(2);
      else dealAll(1);
      return;
    }
    const can2=g.payment(pl,{g:2,c:[]})!==null,can5=g.payment(pl,{g:5,c:[]})!==null;
    g.ask(0,'Fire Magic','Elige el nivel de Fire Magic:',{kind:'c35_mox41_firemagic',pl,src:ctx.src},[
      {label:'Fire ({0}) · 1 daño a cada criatura',value:1,score:5},
      {label:'Fira (+{2}) · 2 daños a cada criatura',value:2,disabled:!can2,score:7},
      {label:'Firaga (+{5}) · 3 daños a cada criatura',value:3,disabled:!can5,score:9}
    ]);
  },
  mox41SurveilDraw(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(g.scry)g.scry(pl,2);
    g.draw(pl,1);
  },
  mox41PrismariPing(o,ctx){const g=this,pl=ctx.pl;
    const foes=g.creatures(1-pl).slice(0,2);
    if(foes.length)for(const f of foes)g.hurt(f,1,false,pl,ctx.src);
    else g.damageToPlayer(1-pl,1,pl,ctx.src);
  },
  mox41GrantFlashback(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const cands=p.grave.filter(x=>C[x.id]&&(C[x.id].type==='instant'||C[x.id].type==='sorcery'));
    if(!cands.length)return;
    const grant=uid=>{const perm=p.gravePermissions||(p.gravePermissions={});perm[uid]={turn:g.s.turn,flashback:true};};
    if(pl!==0||g.P(0).ai||cands.length===1){grant(cands[0].uid);return;}
    g.ask(0,'Flashback','Elige un instantáneo o conjuro de tu cementerio para darle retrospectiva hasta el final del turno.',{kind:'c35_mox41_grantfb',pl},
      cands.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})));
  },
  mox41GiantOpp(o,ctx){const g=this,pl=ctx.pl;
    const foods=g.P(pl).field.filter(x=>x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida')));
    if(foods.length<2){g.createTokens(pl,'bt_food',3);return;}
    if(pl!==0||g.P(0).ai){
      (g.sacrifice?g.sacrifice(foods.slice(0,2)):g.die(foods.slice(0,2)));
      g.createTokens(pl,'mox41_tok_giant77',1);return;
    }
    g.ask(0,'Giant Opportunity','Tienes '+foods.length+' Comidas. ¿Sacrificar 2 Comidas para crear un Gigante 7/7?',{kind:'c35_mox41_giantopp',pl},[
      {label:'Sacrificar 2 Comidas · Gigante 7/7',value:'giant',score:9},
      {label:'Crear 3 fichas de Comida',value:'foods',score:5}
    ]);
  },
  mox41SecondHarvest(o,ctx){const g=this,pl=ctx.pl;
    const toks=g.P(pl).field.filter(c=>c.token&&C[c.id]).slice(0,12);
    for(const t of toks)g.createTokens(pl,t.id,1);
    g.log('Second Harvest duplica '+toks.length+' ficha(s).');
  },
  mox41DreyleaderEtb(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    const cnt=g.P(pl).field.filter(x=>x.uid!==src.uid&&(g.hasType(x,'Ardilla')||x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida')))).length;
    if(cnt>0)g.addCounters(src,cnt);
  },
  mox41QuinaSac(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const frog=g.creatures(pl).find(x=>g.hasType(x,'Rana'));
    if(!frog)return;
    (g.sacrifice?g.sacrifice([frog]):g.die([frog]));
    if(src)g.addCounters(src,1);
  },
  mox41CabbageMana(o,ctx){const g=this,pl=ctx.pl;
    const foods=g.P(pl).field.filter(x=>!x.tapped&&(x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida'))));
    if(foods.length<2)return;
    for(const f of foods.slice(0,2)){f.tapped=true;g.emit({t:'tap',uid:f.uid});}
    const pool=g.P(pl).manaPool||(g.P(pl).manaPool={});pool.V=(pool.V||0)+1;
    g.log('The Cabbage Merchant gira 2 Comidas y agrega {V}.');
  },
  mox41BumiFeast(o,ctx){const g=this,pl=ctx.pl;
    g.createTokens(pl,'bt_food',1);
    const fcnt=g.P(pl).field.filter(x=>x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida'))).length;
    const x=fcnt*2;
    if(x>0){
      const made=g.createTokens(pl,'mox41_tok_earthbend',1);
      if(made&&made[0]){g.addCounters(made[0],x);if(!made[0].tkw.includes('haste'))made[0].tkw.push('haste');}
      g.log("Bumi's Feast Lecture hace Earthbend "+x+" (Elemental "+x+"/"+x+" con prisa).");
    }
  },
  mox41SpringleafEtb(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const x=(src&&src.xPaid)||ctx.x||0;
    if(x>0)g.createTokens(pl,'mox41_tok_shapeshifter',x);
  },
  mox41MutagenManEtb(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const x=(src&&src.xPaid)||ctx.x||0;
    if(x>0)g.createTokens(pl,'mox41_tok_mutagen',x);
  },
  mox41MutagenCtr(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);
    if(t)g.addCounters(t,1);
  },
  mox41PeregrinDraw(o,ctx){const g=this,pl=ctx.pl;
    const foods=g.P(pl).field.filter(x=>x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida')));
    if(foods.length<3)return;
    (g.sacrifice?g.sacrifice(foods.slice(0,3)):g.die(foods.slice(0,3)));
    g.draw(pl,1);
  },
  mox41Cascade(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl),maxMv=o.maxMv!=null?o.maxMv:7;
    const skipped=[];let hit=null;
    while(p.lib.length){
      const top=p.lib.shift(),td=C[top.id];
      if(td&&td.type!=='land'&&(parseCost(td.cost||'').mv||0)<=maxMv&&!td.tg){hit=top;break;}
      skipped.push(top);
    }
    for(const s of skipped)p.lib.push(s);
    if(hit)g.launch(pl,{card:hit,zone:'free',targets:[],free:true,via:'Cascada'});
  },
  mox41BounceNonland(o,ctx){return this.op({k:'tribal',a:'permanentChoice',effect:'bounce',tg:'nonland_perm'},ctx);},
  mox41AshnodSac(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    const pool=g.P(pl).manaPool||(g.P(pl).manaPool={});pool.C=(pool.C||0)+2;
    g.log("Ashnod's Altar agrega {2}.");
  },
  mox41DestroyArtifact(o,ctx){return this.op({k:'tribal',a:'permanentChoice',effect:'destroy',tg:'artifact'},ctx);},
  mox41DestroyEnchant(o,ctx){return this.op({k:'tribal',a:'permanentChoice',effect:'destroy',tg:'enchantment'},ctx);},
  mox41LeafkinBurn(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid);
    if(src){const p=Math.max(0,g.stats(src).p);if(p>0)g.damageToPlayer(1-ctx.pl,p,ctx.pl,src);}
  },
  mox41CavFlamePump(o,ctx){const g=this,pl=ctx.pl;
    for(const c of g.creatures(pl))g.op({k:'pump',w:'t',p:1,t:0,kw:['haste']},{pl,src:ctx.src,targets:[c.uid]});
  },
  mox41CavFlameDies(o,ctx){const g=this,pl=ctx.pl;
    const lands=g.P(pl).grave.filter(c=>C[c.id]&&C[c.id].type==='land').length;
    if(lands>0)g.damageToPlayer(1-pl,lands,pl,ctx.src);
  },
  mox41CavThornsEtb(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const top5=p.lib.splice(0,Math.min(5,p.lib.length));
    const lix=top5.findIndex(c=>C[c.id]&&C[c.id].type==='land');
    if(lix>=0){const [land]=top5.splice(lix,1);g.enter(pl,land,{});}
    for(const c of top5)p.grave.push(c);
  },
  mox41CavThornsDies(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const others=p.grave.filter(x=>!ctx.src||x.uid!==ctx.src.uid);
    if(!others.length)return;
    const best=others.slice().sort((a,b)=>(parseCost(C[b.id].cost||'').mv||0)-(parseCost(C[a.id].cost||'').mv||0))[0];
    const ix=p.grave.findIndex(x=>x.uid===best.uid);
    if(ix>=0)p.lib.unshift(p.grave.splice(ix,1)[0]);
  },
  mox41BaneOfProgress(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid);
    const all=g.P(0).field.concat(g.P(1).field).filter(c=>(!src||c.uid!==src.uid)&&(g.permanentType(c,'artifact')||g.permanentType(c,'enchantment')));
    if(all.length){g.die(all);if(src)g.addCounters(src,all.length);}
  },
  mox41GreaterGood(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    const pw=Math.max(0,g.stats(t).p);
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    if(pw>0)g.draw(pl,pw);
    for(let i=0;i<3;i++){
      if(pl===0&&!g.P(0).ai&&g.P(0).hand.length)g.q.push({pl:0,src:ctx.src,ops:[{k:'mech',a:'c35Discard'}],name:'Greater Good'});
      else if(g.P(pl).hand.length){const dc=g.P(pl).hand.pop();g.P(pl).grave.push(dc);g.emit({t:'discard',pl,uid:dc.uid,id:dc.id});}
    }
  },
  mox41Regrowth(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const cands=p.grave.filter(x=>!ctx.src||x.uid!==ctx.src.uid);
    if(!cands.length)return;
    if(pl!==0||g.P(0).ai||cands.length===1){
      const best=cands.slice().sort((a,b)=>(parseCost(C[b.id].cost||'').mv||0)-(parseCost(C[a.id].cost||'').mv||0))[0];
      const ix=p.grave.findIndex(x=>x.uid===best.uid);
      if(ix>=0)p.hand.push(p.grave.splice(ix,1)[0]);
      return;
    }
    g.ask(0,'Recuperar del cementerio','Elige una carta de tu cementerio para devolver a tu mano.',{kind:'c35_mox41_regrowth',pl},
      cands.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})).concat([{label:'No devolver',value:null,score:-5}]));
  },
  mox41OppDiscard(o,ctx){const g=this,opp=1-ctx.pl,p=g.P(opp),n=o.n||2;
    for(let i=0;i<n&&p.hand.length;i++){const dc=p.hand.pop();p.grave.push(dc);g.emit({t:'discard',pl:opp,uid:dc.uid,id:dc.id});}
  },
  mox41Nevermaker(o,ctx){return this.op({k:'tribal',a:'permanentChoice',effect:'top',tg:'nonland_perm'},ctx);},
  mox41TyrantDiscord(o,ctx){const g=this,opp=1-ctx.pl,p=g.P(opp);
    for(let step=0;step<12&&p.field.length;step++){
      const pick=p.field[Math.floor(Math.random()*p.field.length)];
      const isLand=C[pick.id]&&C[pick.id].type==='land';
      (g.sacrifice?g.sacrifice([pick]):g.die([pick]));
      if(isLand)break;
    }
  },
  mox41GriefEtb(o,ctx){const g=this,pl=ctx.pl,opp=1-pl,p=g.P(opp);
    const nonlands=p.hand.filter(c=>C[c.id]&&C[c.id].type!=='land');
    if(!nonlands.length)return;
    if(pl!==0||g.P(0).ai||nonlands.length===1){
      const best=nonlands.slice().sort((a,b)=>(parseCost(C[b.id].cost||'').mv||0)-(parseCost(C[a.id].cost||'').mv||0))[0];
      const ix=p.hand.findIndex(x=>x.uid===best.uid);
      if(ix>=0){const [dc]=p.hand.splice(ix,1);p.grave.push(dc);g.emit({t:'discard',pl:opp,uid:dc.uid,id:dc.id});}
      return;
    }
    g.ask(0,'Grief','Elige una carta no tierra de la mano rival para que la descarte.',{kind:'c35_mox41_grief',pl,opp},
      nonlands.map(c=>({label:C[c.id].name+' ('+(C[c.id].cost||'0')+')',id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv})));
  },
  mox41FuryEtb(o,ctx){const g=this,pl=ctx.pl,opp=1-pl;
    let rem=4;
    const foes=g.creatures(opp).slice().sort((a,b)=>g.stats(a).t-g.stats(b).t);
    for(const f of foes){
      if(rem<=0)break;
      const need=Math.min(rem,Math.max(1,g.stats(f).t-(f.dmg||0)));
      g.hurt(f,need,false,pl,ctx.src);rem-=need;
    }
  },
  mox41EarthCult(o,ctx){const g=this,pl=ctx.pl,opp=1-pl;
    const roll=1+Math.floor(Math.random()*20);
    const sacWeak=pp=>{const f=g.P(pp).field;if(f.length)(g.sacrifice?g.sacrifice([f[0]]):g.die([f[0]]));};
    if(roll<=9){sacWeak(pl);sacWeak(opp);}
    else if(roll<=19){sacWeak(opp);}
    else{sacWeak(opp);sacWeak(opp);}
    g.log('Earth-Cult Elemental tira d20 = '+roll+'.');
  },
  mox41TitanIndustry(o,ctx){const g=this,pl=ctx.pl;
    const oppAE=g.P(1-pl).field.find(c=>g.permanentType(c,'artifact')||g.permanentType(c,'enchantment'));
    if(oppAE)g.die([oppAE]);
    else g.gain(pl,5);
    g.createTokens(pl,'mox41_tok_rhino44',1);
  },
  mox41Annihilator(o,ctx){return this.op({k:'tribal',a:'annihilator'},ctx);},
  mox41Hivespine(o,ctx){const g=this,pl=ctx.pl,opp=1-pl;
    const oppAE=g.P(opp).field.find(c=>g.permanentType(c,'artifact')||g.permanentType(c,'enchantment'));
    if(oppAE)g.die([oppAE]);
    else if(ctx.src&&g.find(ctx.src.uid))g.addCounters(g.find(ctx.src.uid),1);
  },
  mox41Shinestriker(o,ctx){const g=this,pl=ctx.pl;
    const cols=new Set();
    for(const perm of g.P(pl).field){
      const el=(C[perm.id]&&C[perm.id].el)||'';
      for(const ch of el)if('SMNFV'.includes(ch))cols.add(ch);
    }
    if(cols.size>0)g.draw(pl,cols.size);
  },
  mox41Subterfuge(o,ctx){const g=this,pl=ctx.pl;
    const best=g.creatures(pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(best&&!best.tkw.includes('flying'))best.tkw.push('flying');
  },
  mox41Sunderflock(o,ctx){const g=this;
    for(const pl of [0,1])for(const c of g.creatures(pl).slice()){
      if(!g.hasType(c,'Elemental'))g.bounce(c);
    }
  },
  mox41KulrathEtb(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(!p.lib.length)return;
    const top=p.lib.shift();
    top.playPl=pl;top.playUntil=g.s.turn+2;top.owner=top.owner==null?pl:top.owner;
    p.exile=p.exile||[];p.exile.push(top);g.emit({t:'exile',pl,uid:top.uid,id:top.id});
    g.log('Kulrath Zealot exilia '+C[top.id].name+' (jugable hasta el final de tu próximo turno).');
  },
  mox41TyvarStand(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]),x=ctx.x||0;
    if(!t)return;
    g.op({k:'pump',w:'t',p:x,t:x,kw:['hexproof','indestructible']},{pl:ctx.pl,src:ctx.src,targets:[t.uid]});
  },
  mox41SeymourMonstrous(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src||src.c35Monstrous)return;
    src.c35Monstrous=true;
    const total=g.creatures(pl).reduce((s,c)=>s+Math.max(0,c.counters||0),0);
    if(total>0)g.addCounters(src,total);
  },
  mox41ShoopufAnimate(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    src.animated={p:7,t:7,sub:'Bestia'};
    g.log('Ride the Shoopuf se convierte en una Bestia 7/7.');
  },
  mox41VinebredAtk(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const other=g.creatures(pl).filter(c=>(!src||c.uid!==src.uid)&&g.hasType(c,'Elfo')).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(other)g.op({k:'pump',w:'t',p:2,t:1},{pl,src,targets:[other.uid]});
  },
  mox41GalionAtk(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    const gs=g.stats(src);
    const other=g.creatures(pl).filter(c=>c.uid!==src.uid).sort((a,b)=>g.stats(a).p-g.stats(b).p)[0];
    if(other){
      const os=g.stats(other);
      const dp=Math.max(0,gs.p-os.p),dt=Math.max(0,gs.t-os.t);
      if(dp>0||dt>0)g.op({k:'pump',w:'t',p:dp,t:dt},{pl,src,targets:[other.uid]});
    }
  },
  mox41BoughsideEtb(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const top4=p.lib.splice(0,Math.min(4,p.lib.length));
    const hit=top4.find(c=>C[c.id]&&['creature','artifact','enchantment','land'].includes(C[c.id].type));
    if(hit){p.hand.push(hit);for(const c of top4)if(c.uid!==hit.uid)p.lib.push(c);g.log('Boughside Wanderers revela '+C[hit.id].name+'.');}
    else for(const c of top4)p.lib.push(c);
  },
  mox41MarwynLand(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const ix=p.grave.findIndex(x=>C[x.id]&&C[x.id].type==='land');
    if(ix>=0)p.hand.push(p.grave.splice(ix,1)[0]);
  },
  mox41MartialCoup(o,ctx){const g=this,pl=ctx.pl,x=ctx.x||0;
    if(x>=5){const all=g.creatures(0).concat(g.creatures(1));if(all.length)g.die(all);}
    if(x>0)g.createTokens(pl,'b2t_soldier',Math.min(24,x));
  },
  mox41Aetherize(o,ctx){const g=this;
    const atks=(g.s.attackers||[]).map(u=>g.find(u)).filter(Boolean);
    for(const a of atks)g.bounce(a);
    g.log('Aetherize devuelve '+atks.length+' atacante(s) a la mano.');
  },
  mox41HeroBladehold(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    const made=g.createTokens(pl,'b2t_soldier',2);
    for(const m of (made||[])){m.tapped=true;if(g.s.attackers&&!g.s.attackers.includes(m.uid))g.s.attackers.push(m.uid);}
    for(const u of (g.s.attackers||[])){
      const c=g.find(u);if(c&&c.pl===pl&&(!src||c.uid!==src.uid))g.op({k:'pump',w:'t',p:1,t:0},{pl,src,targets:[c.uid]});
    }
  },
  mox41SecureWastes(o,ctx){const g=this,x=ctx.x||0;
    if(x>0)g.createTokens(ctx.pl,'b2t_soldier',Math.min(24,x));
  },
  mox41GrandCrescendo(o,ctx){const g=this,pl=ctx.pl,x=ctx.x||0;
    if(x>0)g.createTokens(pl,'b2t_soldier',Math.min(24,x));
    for(const c of g.creatures(pl))if(!c.tkw.includes('indestructible'))c.tkw.push('indestructible');
  },
  mox41WhiteSunTwilight(o,ctx){const g=this,pl=ctx.pl,x=ctx.x||0;
    if(x>0)g.gain(pl,x);
    if(x>=5){const all=g.creatures(0).concat(g.creatures(1));if(all.length)g.die(all);}
    if(x>0)g.createTokens(pl,'mox41_tok_mite11',Math.min(24,x));
  },
  mox41DawnNewAgeEtb(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(src){src.c35Hope=g.creatures(pl).length;g.log('Dawn of a New Age entra con '+src.c35Hope+' contador(es) de esperanza.');}
  },
  mox41BoromirHope(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const top6=p.lib.splice(0,Math.min(6,p.lib.length));
    const hit=top6.find(c=>C[c.id]&&(MR.hasSubtype(C[c.id],'Humano')||C[c.id].type==='artifact'));
    if(hit){p.hand.push(hit);for(const c of top6)if(c.uid!==hit.uid)p.lib.push(c);g.log("Boromir, Gondor's Hope revela "+C[hit.id].name+'.');}
    else for(const c of top6)p.lib.push(c);
  },
  mox41MinasGarrisonAtk(o,ctx){const g=this,pl=ctx.pl;
    const untH=g.creatures(pl).filter(c=>!c.tapped&&g.hasType(c,'Humano'));
    if(!untH.length)return;
    for(const h of untH){h.tapped=true;g.emit({t:'tap',uid:h.uid});}
    g.draw(pl,untH.length);
    g.log('Minas Tirith Garrison gira '+untH.length+' Humano(s) y roba '+untH.length+'.');
  },
  mox41Mobilize(o,ctx){const g=this,pl=ctx.pl,n=o.n||2;
    const made=g.createTokens(pl,'b2t_soldier',n);
    for(const m of (made||[])){m.tapped=true;m.c35ExileEnd=true;if(g.s.attackers&&!g.s.attackers.includes(m.uid))g.s.attackers.push(m.uid);}
  },
  mox41KataraWaterbend(o,ctx){const g=this,pl=ctx.pl;
    for(const c of g.creatures(pl)){
      const st=g.stats(c);
      const dp=Math.max(0,5-st.p),dt=Math.max(0,5-st.t);
      if(dp>0||dt>0)g.op({k:'pump',w:'t',p:dp,t:dt},{pl,src:ctx.src,targets:[c.uid]});
    }
    g.log('Katara hace que tus criaturas tengan fuerza/resistencia base 5/5 hasta el final del turno.');
  },
  mox41Erode(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl;g.die([t]);
    g.op({k:'ramp',n:1,tapped:true},{pl:ownerPl,src:ctx.src,targets:[]});
  },
  mox41Rejoinder(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);
    if(t){t.tapped=!t.tapped;g.emit({t:t.tapped?'tap':'untap',uid:t.uid});}
    g.draw(ctx.pl,1);
  },
  mox41BrashFight(o,ctx){const g=this,src=ctx.src&&g.find(ctx.src.uid),t=g.find((ctx.targets||[])[0]);
    if(!src||!t)return;
    const sp=Math.max(0,g.stats(src).p),tp=Math.max(0,g.stats(t).p);
    if(sp>0)g.hurt(t,sp,false,ctx.pl,src);
    if(tp>0)g.hurt(src,tp,false,t.pl,t);
  },
  mox41GoblinWarStrike(o,ctx){
    const target=ctx.targets[0],pl=ctx.pl;
    if(!/^P[01]$/.test(target))return;
    const n=this.P(pl).field.filter(c=>this.hasType(c,'Trasgo')).length;
    if(n)this.damageToPlayer(Number(target[1]),n,pl,ctx.src);
  },
  mox41MassiveRaid(o,ctx){const g=this,pl=ctx.pl,n=g.creatures(pl).length;
    if(n<=0)return;
    const t=(ctx.targets||[])[0];
    if(typeof t==='string'&&t.startsWith('P'))g.damageToPlayer(Number(t.slice(1)),n,pl,ctx.src);
    else{const c=g.find(t);if(c)g.hurt(c,n,false,pl,ctx.src);}
  },
  mox41GoblinRecruiter(o,ctx){return this.op({k:'tribal',a:'recruiter'},ctx);},
  mox41GoblinPumpHaste(o,ctx){const g=this,pl=ctx.pl;
    for(const c of g.creatures(pl))if(g.hasType(c,'Trasgo'))g.op({k:'pump',w:'t',p:1,t:0,kw:['haste']},{pl,src:ctx.src,targets:[c.uid]});
  },
  mox41TeamHaste(o,ctx){const g=this,pl=ctx.pl;
    for(const c of g.creatures(pl))if(!c.tkw.includes('haste'))c.tkw.push('haste');
  },
  mox41UntapLegendary(o,ctx){const g=this,pl=ctx.pl;
    const leg=g.creatures(pl).find(c=>c.tapped&&C[c.id]&&C[c.id].legendary);
    if(leg){leg.tapped=false;g.emit({t:'untap',uid:leg.uid});}
  },
  mox41PennantSac(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const ix=p.grave.findIndex(x=>C[x.id]&&MR.hasSubtype(C[x.id],'Trasgo'));
    if(ix>=0)p.hand.push(p.grave.splice(ix,1)[0]);
  },
  mox41SkirkSac(o,ctx){const g=this,pl=ctx.pl,t=g.find((ctx.targets||[])[0]);
    if(!t)return;
    (g.sacrifice?g.sacrifice([t]):g.die([t]));
    const pool=g.P(pl).manaPool||(g.P(pl).manaPool={});pool.F=(pool.F||0)+1;
  },
  mox41GauntletColor(o,ctx){const g=this,pl=ctx.pl,src=ctx.src&&g.find(ctx.src.uid);
    if(!src)return;
    const cols=[['S','Blanco'],['M','Azul'],['N','Negro'],['F','Rojo'],['V','Verde']];
    const counts={S:0,M:0,N:0,F:0,V:0};
    for(const x of g.P(pl).field.concat(g.P(pl).hand)){
      const el=(C[x.id]&&C[x.id].el)||'';
      for(const ch of el)if(counts[ch]!=null)counts[ch]++;
    }
    const bestCol=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][0]||'F';
    if(pl!==0||g.P(0).ai){
      src.c35ChosenColor=bestCol;
      g.log('Gauntlet of Power elige '+cols.find(x=>x[0]===bestCol)[1]+'.');
      return;
    }
    g.ask(0,'Gauntlet of Power','Elige un color (+1/+1 a las criaturas de ese color y +1 maná a tierras básicas de ese color):',{kind:'c35_mox41_gauntlet',pl,srcUid:src.uid},
      cols.map(([code,label])=>({label:label+' ('+counts[code]+' cartas tuyas)',value:code,score:counts[code]})));
  },
  mox41KindredDominance(o,ctx){const g=this,pl=ctx.pl;
    const counts={};
    for(const cr of g.creatures(pl)){
      const subs=(C[cr.id].types&&C[cr.id].types.length?C[cr.id].types:(C[cr.id].sub||'').split(/\s+/)).filter(Boolean);
      for(const sb of subs)counts[sb]=(counts[sb]||0)+1;
    }
    const entries=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
    const wipe=type=>{
      const victims=g.creatures(0).concat(g.creatures(1)).filter(c=>!type||!g.hasType(c,type));
      if(victims.length)g.die(victims);
      g.log('Kindred Dominance ('+(type||'ningún tipo')+'): destruye '+victims.length+' criatura(s).');
    };
    if(!entries.length){wipe(null);return;}
    if(entries.length===1||pl!==0||g.P(0).ai){wipe(entries[0][0]);return;}
    g.ask(0,'Kindred Dominance','Elige un tipo de criatura (se destruirán todas las demás criaturas):',{kind:'c35_mox41_kindred',pl},
      entries.map(([sb,cnt])=>({label:sb+' ('+cnt+' tuyas)',value:sb,score:cnt})));
  },
  mox41SawInHalf(o,ctx){const g=this,t=g.find((ctx.targets||[])[0]);if(!t)return;
    const ownerPl=t.pl,st=g.stats(t),hp=Math.max(1,Math.ceil(st.p/2)),ht=Math.max(1,Math.ceil(st.t/2)),tid=t.id;
    g.die([t]);
    const made=g.createTokens(ownerPl,tid,2);
    for(const m of (made||[]))m.c35BasePT={p:hp,t:ht};
    g.log('Saw in Half divide a '+C[tid].name+' en dos copias '+hp+'/'+ht+'.');
  },
  mox41SlayerBots(o,ctx){const g=this,opp=1-ctx.pl;
    const foe=g.creatures(opp).filter(c=>!c.tapped).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0]||g.creatures(opp)[0];
    if(foe){foe.tapped=true;foe.stun=(foe.stun||0)+1;g.emit({t:'tap',uid:foe.uid});g.log('Alchemax Slayer-Bots gira y aturde a '+C[foe.id].name+'.');}
  },
  mox41StitchTogether(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    const crs=p.grave.filter(x=>C[x.id]&&C[x.id].type==='creature');
    if(!crs.length)return;
    const thresh=p.grave.length>=7;
    if(pl!==0||g.P(0).ai||crs.length===1){
      const best=crs.slice().sort((a,b)=>(parseCost(C[b.id].cost||'').mv||0)-(parseCost(C[a.id].cost||'').mv||0))[0];
      const ix=p.grave.findIndex(x=>x.uid===best.uid);
      if(ix>=0){
        const [card]=p.grave.splice(ix,1);
        if(thresh){g.enter(pl,card,{fromGrave:true});g.log('Stitch Together (Umbral): devuelve a '+C[card.id].name+' al campo.');}
        else{p.hand.push(card);g.log('Stitch Together devuelve a '+C[card.id].name+' a tu mano.');}
      }
      return;
    }
    g.ask(0,'Stitch Together',thresh?'Umbral activo (7+ cartas): elige una criatura de tu cementerio para devolver al campo.':'Elige una criatura de tu cementerio para devolver a tu mano.',{kind:'c35_mox41_stitch',pl,thresh},
      crs.map(c=>({label:C[c.id].name+' ('+(C[c.id].cost||'0')+')',id:c.id,value:c.uid,score:parseCost(C[c.id].cost||'').mv||0})));
  },
  mox41DeadbridgeUpkeep(o,ctx){const g=this,pl=ctx.pl,p=g.P(pl);
    if(!p.grave.length)return;
    const ix=Math.floor(g.random()*p.grave.length);
    const [card]=p.grave.splice(ix,1);
    if(C[card.id]&&C[card.id].type==='creature'){
      g.enter(pl,card,{fromGrave:true});
      g.log('Deadbridge Chant devuelve a '+C[card.id].name+' del cementerio al campo.');
    }else{
      p.hand.push(card);
      g.emit({t:'draw',pl,id:card.id,uid:card.uid,from:'grave'});
      g.log('Deadbridge Chant devuelve '+C[card.id].name+' a tu mano.');
    }
  },
  mox41RaisePalisade(o,ctx){const g=this,pl=ctx.pl;
    const counts={};
    for(const cr of g.creatures(pl)){
      const subs=(C[cr.id].types&&C[cr.id].types.length?C[cr.id].types:(C[cr.id].sub||'').split(/\s+/)).filter(Boolean);
      for(const sb of subs)counts[sb]=(counts[sb]||0)+1;
    }
    const entries=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
    const bounceOthers=type=>{
      const victims=g.creatures(0).concat(g.creatures(1)).filter(c=>!type||!g.hasType(c,type));
      for(const v of victims)g.bounce(v);
      g.log('Raise the Palisade ('+(type||'ningún tipo')+'): devuelve '+victims.length+' criatura(s) a la mano.');
    };
    if(!entries.length){bounceOthers(null);return;}
    if(entries.length===1||pl!==0||g.P(0).ai){bounceOthers(entries[0][0]);return;}
    g.ask(0,'Raise the Palisade','Elige un tipo de criatura (se devolverán a la mano todas las demás criaturas):',{kind:'c35_mox41_palisade',pl},
      entries.map(([sb,cnt])=>({label:sb+' ('+cnt+' tuyas)',value:sb,score:cnt})));
  },
  c35Bite(o,ctx){const g=this;
    const mine=g.find((ctx.targets||[])[0]);if(!mine)return;
    const foe=g.creatures(1-ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(foe)g.hurt(foe,Math.max(0,g.stats(mine).p),false,ctx.pl,mine);
  },
  c35BiteBest(o,ctx){const g=this;
    const mine=g.creatures(ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    const foe=g.creatures(1-ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];
    if(mine&&foe)g.hurt(foe,Math.max(0,g.stats(mine).p),false,ctx.pl,mine);
  },
  c35HexTurn(o,ctx){const g=this;const t=g.find((ctx.targets||[])[0]);if(t&&!t.tkw.includes('hexproof'))t.tkw.push('hexproof');},
  c35OppBeast(o,ctx){const g=this;g.createTokens(1-ctx.pl,'ct_beast',1);},
  c35FerociousDraw(o,ctx){const g=this;if(g.creatures(ctx.pl).some(c=>g.stats(c).p>=4))g.draw(ctx.pl,1);},
  c35TeamProtect(o,ctx){const g=this;for(const c of g.creatures(ctx.pl)){if(!c.tkw.includes('indestructible'))c.tkw.push('indestructible');if(!c.tkw.includes('hexproof'))c.tkw.push('hexproof');}},
  c35AkromaWill(o,ctx){const g=this;for(const c of g.creatures(ctx.pl))for(const kw of ['flying','vigilance','first','lifelink','indestructible'])if(!c.tkw.includes(kw))c.tkw.push(kw);},
  c35DrawMaxPower(o,ctx){const g=this;const m=Math.min(5,g.creatures(ctx.pl).reduce((a,c)=>Math.max(a,g.stats(c).p),0));if(m>0)g.draw(ctx.pl,m);},
  c35Craterhoof(o,ctx){const g=this;const n=g.creatures(ctx.pl).length;for(const c of g.creatures(ctx.pl))g.op({k:'pump',w:'t',p:n,t:n,kw:'trample'},{pl:ctx.pl,src:ctx.src,targets:[c.uid]});},
  c35Stampede(o,ctx){const g=this;const m=g.creatures(ctx.pl).reduce((a,c)=>Math.max(a,g.stats(c).p),0);for(const c of g.creatures(ctx.pl))g.op({k:'pump',w:'t',p:m,t:m,kw:'trample'},{pl:ctx.pl,src:ctx.src,targets:[c.uid]});},
  c35TeamPump(o,ctx){const g=this;for(const c of g.creatures(ctx.pl))g.op({k:'pump',w:'t',p:o.p||1,t:o.t||1},{pl:ctx.pl,src:ctx.src,targets:[c.uid]});},
  c35BuffTwo(o,ctx){const g=this;for(const c of g.creatures(ctx.pl).slice(0,2))g.addCounters(c,1);},
  c35AddMana(o,ctx){const g=this;const pool=g.P(ctx.pl).manaPool||(g.P(ctx.pl).manaPool={});for(const ch of (o.colors||''))pool[ch]=(pool[ch]||0)+1;},
  c35Discard(o,ctx){const g=this;if(g.s.winner===null&&g.P(ctx.pl).hand.length)g.askDiscard(ctx.pl,{kind:'discard_only'});},
  c35MassDebuff(o,ctx){const g=this;const n=o.n||3;for(const pl of [0,1])for(const c of g.creatures(pl))g.op({k:'pump',w:'t',p:-n,t:-n},{pl:ctx.pl,src:ctx.src,targets:[c.uid]});},
  c35MassDebuffOpp(o,ctx){const g=this;const n=o.n||4;for(const c of g.creatures(1-ctx.pl))if(!g.hasType(c,'Vampiro'))g.op({k:'pump',w:'t',p:-n,t:-n},{pl:ctx.pl,src:ctx.src,targets:[c.uid]});},
  c35Reanimate(o,ctx){const g=this;const gr=g.P(ctx.pl).grave,ix=gr.findIndex(x=>C[x.id]&&C[x.id].type==='creature');if(ix>=0)g.enter(ctx.pl,gr.splice(ix,1)[0],{});},
  c35MassDmg(o,ctx){const g=this;const n=o.n||13;for(const pl of [0,1])for(const c of g.creatures(pl).slice())g.hurt(c,n,false,ctx.pl,ctx.src);},
  c35OppMassDmg(o,ctx){const g=this;const n=o.n||4;for(const c of g.creatures(1-ctx.pl).slice())g.hurt(c,n,false,ctx.pl,ctx.src);},
  c35HitFoe(o,ctx){const g=this;const foe=g.creatures(1-ctx.pl)[0];if(foe)g.hurt(foe,o.n||2,false,ctx.pl,ctx.src);else g.damageToPlayer(1-ctx.pl,o.n||2,ctx.pl,ctx.src);},
  c35ScarabUpkeep(o,ctx){const g=this;const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Zombi')).length;if(n>0){g.lose(1-ctx.pl,n);g.op({k:'scry',n:Math.min(n,3)},ctx);}},
  c35DragonBurn(o,ctx){const g=this;const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Dragón')).length;if(n>0)g.damageToPlayer(1-ctx.pl,n,ctx.pl,ctx.src);},
  c35ElemBurn(o,ctx){const g=this;const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Elemental')).length;if(n>0)g.damageToPlayer(1-ctx.pl,n,ctx.pl,ctx.src);},
  c35DwarfBurn(o,ctx){const g=this;const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Enano')).length;if(n>0)g.damageToPlayer(1-ctx.pl,n,ctx.pl,ctx.src);},
  c35GoblinBurn(o,ctx){const g=this;const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Trasgo')).length;if(n>0)g.damageToPlayer(1-ctx.pl,n,ctx.pl,ctx.src);},
  c35OutcastDragon(o,ctx){const g=this;if(g.lands(ctx.pl).length>=6)g.createTokens(ctx.pl,'c35t_dragon55',1);},
  c35VampDrain(o,ctx){const g=this;const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Vampiro')).length;if(n>0){g.lose(1-ctx.pl,n);g.gain(ctx.pl,n);}},
  c35VampDraw(o,ctx){const g=this;const n=Math.min(4,g.creatures(ctx.pl).filter(c=>g.hasType(c,'Vampiro')).length);if(n>0){g.draw(ctx.pl,n);g.lose(ctx.pl,n);}},
  c35KillOppAndBuff(o,ctx){const g=this;const foe=g.creatures(1-ctx.pl)[0];if(foe)g.die([foe]);for(const c of g.creatures(ctx.pl))if(!o.sub||g.hasType(c,o.sub))g.addCounters(c,1);},
  c35KillOpp(o,ctx){const g=this;const foe=g.creatures(1-ctx.pl)[0];if(foe)g.die([foe]);},
  c35KillOppPerm(o,ctx){const g=this;const perm=g.P(1-ctx.pl).field.find(c=>g.permanentType(c,'artifact')||g.permanentType(c,'enchantment'));if(perm)g.die([perm]);},
  c35Grapeshot(o,ctx){const g=this;const n=(g.s.c35SpellsTurn&&g.s.c35SpellsTurn[g.s.turn+':'+ctx.pl])||1;g.damageToPlayer(1-ctx.pl,Math.max(1,n),ctx.pl,ctx.src);},
  c35FoodDraw(o,ctx){const g=this;if(g.P(ctx.pl).field.some(c=>c.id==='bt_food'||(C[c.id].sub||'').includes('Comida')))g.draw(ctx.pl,1);},
  c35UntapLands(o,ctx){const g=this;for(const l of g.lands(ctx.pl))l.tapped=false;},
  c35TapFoe(o,ctx){const g=this;const foe=g.creatures(1-ctx.pl).find(c=>!c.tapped);if(foe){foe.tapped=true;g.emit({t:'tap',uid:foe.uid});}},
  c35HornGondor(o,ctx){const g=this;const n=Math.max(1,Math.min(4,g.creatures(ctx.pl).filter(c=>g.hasType(c,'Humano')).length));g.createTokens(ctx.pl,'b2t_soldier',n);},
  c35Wrath(o,ctx){const g=this;const all=g.creatures(0).concat(g.creatures(1));if(all.length)g.die(all);},
  c35ThrabenCharm(o,ctx){const g=this;const n=g.creatures(ctx.pl).length*2,foe=g.creatures(1-ctx.pl)[0];if(foe&&n>0)g.hurt(foe,n,false,ctx.pl,ctx.src);},
  c35MuxusPump(o,ctx){const g=this;const s=ctx.src&&g.find(ctx.src.uid);const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Trasgo')&&(!s||c.uid!==s.uid)).length;if(s&&n>0)g.op({k:'pump',w:'self',p:n,t:n},{pl:ctx.pl,src:s,targets:[]});},
  c35KingpinTok(o,ctx){const g=this;const s=ctx.src&&g.find(ctx.src.uid);if(s)g.createTokens(ctx.pl,'ct_goblin',Math.max(1,g.stats(s).p));},
  c35Piledriver(o,ctx){const g=this;const s=ctx.src&&g.find(ctx.src.uid);const n=g.creatures(ctx.pl).filter(c=>g.hasType(c,'Trasgo')&&(!s||c.uid!==s.uid)).length;if(s&&n>0)g.op({k:'pump',w:'self',p:n*2,t:0},{pl:ctx.pl,src:s,targets:[]});},
  c35UntapOwn(o,ctx){const g=this;const tapped=g.creatures(ctx.pl).find(c=>c.tapped);if(tapped){tapped.tapped=false;g.emit({t:'untap',uid:tapped.uid});}},
  c35Scry(o,ctx){const g=this;if(g.scry)g.scry(ctx.pl,o.n||1);},
  c35CaretakerLvl2(o,ctx){const g=this;
    const s=ctx.src&&g.find(ctx.src.uid);
    if(s){s.c35Level=Math.max(s.c35Level||1,2);g.log("Caretaker's Talent sube a Nivel 2.");}
    const toks=g.P(ctx.pl).field.filter(c=>c.token&&C[c.id]);
    const best=toks.sort((a,b)=>(g.isCreature(b)?g.stats(b).p:0)-(g.isCreature(a)?g.stats(a).p:0))[0];
    if(best)g.createTokens(ctx.pl,best.id,1);
    else g.createTokens(ctx.pl,'ct_cat',1);
  },
  c35CaretakerLvl3(o,ctx){const g=this;
    const s=ctx.src&&g.find(ctx.src.uid);
    if(s){s.c35Level=3;g.log("Caretaker's Talent sube a Nivel 3: tus fichas de criatura obtienen +2/+2.");}
  },
  c35BombardSac(o,ctx){/* 042-bombard-any */const g=this;
    const mine=g.creatures(ctx.pl).sort((a,b)=>g.stats(a).p-g.stats(b).p)[0];
    if(!mine)return;
    (g.sacrifice?g.sacrifice([mine]):g.die([mine]));
    const tid=(ctx.targets||[])[0];
    if(tid==='p0'||tid==='p1'){g.damageToPlayer(tid==='p0'?0:1,1,ctx.pl,ctx.src);return;}
    if(tid!=null){const tc=g.find(tid);if(tc){g.hurt(tc,1,false,ctx.pl,ctx.src);return;}}
    const foe=g.creatures(1-ctx.pl).find(c=>g.stats(c).t<=1);
    if(foe)g.hurt(foe,1,false,ctx.pl,ctx.src);
    else g.damageToPlayer(1-ctx.pl,1,ctx.pl,ctx.src);
  },
  c35GoblinMana(o,ctx){
    const pl=ctx.pl,d=ctx.src&&C[ctx.src.id];
    const n=(o.scope??(d?.id.endsWith('battle_hymn')?'creatures':'allGoblins'))==='creatures'
      ? this.creatures(pl).length
      : this.s.players.flatMap(p=>p.field).filter(c=>this.hasType(c,'Trasgo')).length;
    if(n)this.poolMana(pl,'F',n);
  },
  c35DoubleBest(o,ctx){const g=this;const best=g.creatures(ctx.pl).sort((a,b)=>g.stats(b).p-g.stats(a).p)[0];if(best){const p=Math.max(1,g.stats(best).p);g.op({k:'pump',w:'t',p,t:0},{pl:ctx.pl,src:ctx.src,targets:[best.uid]});}},
  c35HarnesserAsk(o,ctx){const g=this;
    const p=g.P(ctx.pl);if(!p.lib.length)return;
    const nm=(ctx.src&&C[ctx.src.id]&&C[ctx.src.id].name)||'Harnesser of Storms';
    g.ask(ctx.pl,nm,'¿Quieres exiliar la carta superior de tu biblioteca? Podrás jugarla hasta el final de este turno.',{kind:'c35_harnesser_exile',src:ctx.src&&ctx.src.uid},[
      {label:'Exiliar la carta superior',value:true,score:6},
      {label:'No exiliar',value:false,score:1}
    ]);
  },
});

P.chooseExtra=function(idx,inner){
  const _q35=this.s.pending,_a35=_q35&&_q35.action;
  if(_a35&&['c35_mox41_populate','c35_mox41_kutzil','c35_mox41_ctr_any','c35_mox41_felidar','c35_mox41_scroll1','c35_mox41_scroll2'].includes(_a35.kind)){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl;
    if(_a35.kind==='c35_mox41_populate'&&_v){
      this.createTokens(pl,_v,1);this.log('Poblar crea una copia de '+C[_v].name+'.');
    }else if(_a35.kind==='c35_mox41_kutzil'){
      const src=_a35.srcUid!=null?this.find(_a35.srcUid):null;
      if(_v==='ctr'&&src&&_a35.leftN>0)this.addCounters(src,_a35.leftN);
      else if(_v==='life'){this.gain(pl,2);if(this.scry)this.scry(pl,2);}
      else if(_v==='exile_opp'){const opp=this.P(1-pl);while(opp.grave.length)opp.exile.push(opp.grave.pop());this.log("Kutzil's Flanker exilia el cementerio rival.");}
    }else if(_a35.kind==='c35_mox41_ctr_any'&&_v!=null){
      const t=this.find(_v);if(t)this.addCounters(t,1);
    }else if(_a35.kind==='c35_mox41_felidar'){
      if(_v==='tok')this.createTokens(pl,'bt_catbeast',1);
      else if(_v==='pump')for(const c of this.creatures(pl)){this.addCounters(c,1);if(!c.tkw.includes('vigilance'))c.tkw.push('vigilance');}
    }else if(_a35.kind==='c35_mox41_scroll1'&&_v!=null){
      const t1=this.find(_v);
      if(t1)this.op({k:'pump',w:'t',p:2,t:2},{pl,targets:[t1.uid]});
      const rest=this.creatures(pl).concat(this.creatures(1-pl)).filter(c=>c.uid!==_v);
      if(rest.length){
        this.ask(0,'Scrollboost (2/2)','Elige una segunda criatura (opcional) para +2/+2.',{kind:'c35_mox41_scroll2',pl},
          rest.map(c=>({label:C[c.id].name+(c.pl===pl?' (tuya)':' (rival)'),id:c.id,value:c.uid,score:c.pl===pl?10:-5}))
          .concat([{label:'Ninguna más',value:null,score:0}]));
        return true;
      }
    }else if(_a35.kind==='c35_mox41_scroll2'&&_v!=null){
      const t2=this.find(_v);
      if(t2)this.op({k:'pump',w:'t',p:2,t:2},{pl,targets:[t2.uid]});
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&['c35_mox41_fleshbag','c35_mox41_graf','c35_mox41_belcher','c35_mox41_gisa','c35_mox41_amalgam','c35_mox41_embalm','c35_mox41_lazotep'].includes(_a35.kind)){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl,p=this.P(pl);
    if(_a35.kind==='c35_mox41_fleshbag'&&_v!=null){
      const t=this.find(_v);if(t)(this.sacrifice?this.sacrifice([t]):this.die([t]));
    }else if(_a35.kind==='c35_mox41_graf'&&_v!=null){
      const ix=p.grave.findIndex(x=>x.uid===_v);
      if(ix>=0){const [ex]=p.grave.splice(ix,1);p.exile.push(ex);this.emit({t:'exile',uid:ex.uid});}
      this.createTokens(pl,'bt_zombie',1);
    }else if(_a35.kind==='c35_mox41_belcher'&&_v!=null){
      const t=this.find(_v);if(t){t.counters=(t.counters||0)-2;this.emit({t:'ctr',uid:t.uid,n:-2});if(this.sba)this.sba();}
    }else if(_a35.kind==='c35_mox41_gisa'&&_v!=null){
      const t=this.find(_v);
      if(t){const x=Math.max(0,this.stats(t).p);(this.sacrifice?this.sacrifice([t]):this.die([t]));if(x>0)this.createTokens(pl,'bt_zombie',x);}
    }else if(_a35.kind==='c35_mox41_amalgam'&&_v!=null){
      const t=this.find(_v);if(t)(this.sacrifice?this.sacrifice([t]):this.die([t]));
      const stack=this.s.stack||[];if(stack.length){const top=stack.pop();this.sendSpellAway(top,true);}
    }else if(_a35.kind==='c35_mox41_embalm'&&_v!=null){
      const ix=p.grave.findIndex(x=>x.uid===_v);
      if(ix>=0&&this.pay(pl,parseCost(C[p.grave[ix].id].cost||''))){
        const [ex]=p.grave.splice(ix,1);p.exile.push(ex);this.emit({t:'exile',uid:ex.uid});
        const made=this.createTokens(pl,ex.id,1);if(made&&made[0])made[0].extraTypes=(made[0].extraTypes||[]).concat(['Zombi']);
      }
    }else if(_a35.kind==='c35_mox41_lazotep'&&_v===true){
      if(this.pay(pl,{g:1,c:[]}))AV.mox41AmassZombies.call(this,{n:2},{pl});
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&['c35_mox41_hazoret','c35_mox41_flameshadow','c35_mox41_spit'].includes(_a35.kind)){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl,p=this.P(pl);
    if(_a35.kind==='c35_mox41_hazoret'&&_v!=null){
      const ix=p.hand.findIndex(x=>x.uid===_v);
      if(ix>=0){const [dc]=p.hand.splice(ix,1);p.grave.push(dc);this.emit({t:'discard',pl,uid:dc.uid,id:dc.id});this.draw(pl,1);}
    }else if(_a35.kind==='c35_mox41_flameshadow'&&_v===true){
      if(this.pay(pl,{g:0,c:['F']})){
        this._c35FlameGuard=true;
        try{const made=this.createTokens(pl,_a35.targetId,1);if(made&&made[0]){if(!made[0].tkw.includes('haste'))made[0].tkw.push('haste');made[0].c35ExileEnd=true;}}finally{this._c35FlameGuard=false;}
      }
    }else if(_a35.kind==='c35_mox41_spit'&&_v===true){
      if(this.pay(pl,{g:0,c:['F']})){
        const ix=p.grave.findIndex(x=>x.uid===_a35.spitUid);
        if(ix>=0)p.hand.push(p.grave.splice(ix,1)[0]);
      }
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&['c35_mox41_armory','c35_mox41_attach','c35_mox41_unfin','c35_mox41_ragged'].includes(_a35.kind)){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl,p=this.P(pl);
    if(_a35.kind==='c35_mox41_armory'&&_v!=null){
      const ix=p.lib.findIndex(x=>x.uid===_v);
      if(ix>=0){p.hand.push(p.lib.splice(ix,1)[0]);if(this.shuffle)this.shuffle(p.lib);}
    }else if(_a35.kind==='c35_mox41_attach'&&_v!=null){
      const src=this.find(_a35.srcUid),t=this.find(_v);
      if(src&&t)src.attached={uid:t.uid,instance:t.instance};
    }else if(_a35.kind==='c35_mox41_unfin'&&_v!=null){
      const ix=p.grave.findIndex(x=>x.uid===_v);
      if(ix>=0){
        const ent=this.enter(pl,p.grave.splice(ix,1)[0],{fromGrave:true});
        const eqs=p.grave.filter(x=>C[x.id]&&(isEquipCard(C[x.id])||MR.hasSubtype(C[x.id],'Aura'))).slice(0,2);
        for(const eq of eqs){
          const exi=p.grave.findIndex(x=>x.uid===eq.uid);
          if(exi>=0){const entEq=this.enter(pl,p.grave.splice(exi,1)[0],{fromGrave:true});if(entEq&&ent)entEq.attached={uid:ent.uid,instance:ent.instance};}
        }
      }
    }else if(_a35.kind==='c35_mox41_ragged'&&_v!=null){
      const ix=p.hand.findIndex(x=>x.uid===_v);
      if(ix>=0){const [dc]=p.hand.splice(ix,1);p.grave.push(dc);this.emit({t:'discard',pl,uid:dc.uid,id:dc.id});this.draw(pl,2);}
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&['c35_mox41_bnecro','c35_mox41_yahenni','c35_mox41_qbay','c35_mox41_dtutor'].includes(_a35.kind)){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl,p=this.P(pl);
    if(_a35.kind==='c35_mox41_bnecro'&&_v!=null){
      const ix=p.grave.findIndex(x=>x.uid===_v);if(ix>=0)this.enter(pl,p.grave.splice(ix,1)[0],{fromGrave:true});
    }else if(_a35.kind==='c35_mox41_yahenni'&&_v!=null){
      const t=this.find(_v),src=_a35.srcUid!=null?this.find(_a35.srcUid):null;
      if(t)(this.sacrifice?this.sacrifice([t]):this.die([t]));
      if(src&&!src.tkw.includes('indestructible'))src.tkw.push('indestructible');
    }else if(_a35.kind==='c35_mox41_qbay'&&_v!=null){
      const ix=p.grave.findIndex(x=>x.uid===_v);
      if(ix>=0){
        const card=p.grave.splice(ix,1)[0],mv=parseCost(C[card.id].cost||'').mv||0;
        const ent=this.enter(pl,card,{fromGrave:true});if(ent)ent.c35Finality=true;
        if(mv>0)this.lose(pl,mv);
      }
    }else if(_a35.kind==='c35_mox41_dtutor'&&_v!=null){
      const ix=p.lib.findIndex(x=>x.uid===_v);
      if(ix>=0){p.hand.push(p.lib.splice(ix,1)[0]);if(this.shuffle)this.shuffle(p.lib);}
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&['c35_mox41_bs1','c35_mox41_bs2','c35_mox41_mizzix','c35_mox41_sleight','c35_mox41_jeskai','c35_mox41_firemagic','c35_mox41_grantfb'].includes(_a35.kind)){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl,p=this.P(pl);
    if(_a35.kind==='c35_mox41_bs1'&&_v!=null){
      const ix=p.hand.findIndex(x=>x.uid===_v);if(ix>=0)p.lib.unshift(p.hand.splice(ix,1)[0]);
      if(p.hand.length){
        this.ask(0,'Brainstorm (2/2)','Elige la segunda carta para poner en el tope de tu biblioteca.',{kind:'c35_mox41_bs2',pl},
          p.hand.map(c=>({label:C[c.id].name,id:c.id,value:c.uid,score:1})));
        return true;
      }
    }else if(_a35.kind==='c35_mox41_bs2'&&_v!=null){
      const ix=p.hand.findIndex(x=>x.uid===_v);if(ix>=0)p.lib.unshift(p.hand.splice(ix,1)[0]);
    }else if(_a35.kind==='c35_mox41_mizzix'&&_v!=null){
      const ix=p.grave.findIndex(x=>x.uid===_v);
      if(ix>=0){const [ex]=p.grave.splice(ix,1);p.exile.push(ex);this.emit({t:'exile',uid:ex.uid});this.launch(pl,{card:this.mk(ex.id),zone:'copy',targets:[],free:true,via:"Mizzix's Mastery"});}
    }else if(_a35.kind==='c35_mox41_sleight'&&_a35.cards){
      const cards=_a35.cards;p.hand.push(cards[_v]);const other=cards[1-_v];if(other)p.lib.push(other);
    }else if(_a35.kind==='c35_mox41_jeskai'){
      if(_v==='wheel'){for(const pp of [0,1]){const plp=this.P(pp);while(plp.hand.length){const dc=plp.hand.pop();plp.grave.push(dc);this.emit({t:'discard',pl:pp,uid:dc.uid,id:dc.id});}this.draw(pp,5);}}
      else{const perm=p.gravePermissions||(p.gravePermissions={});for(const gc of p.grave)if(C[gc.id]&&(C[gc.id].type==='instant'||C[gc.id].type==='sorcery'))perm[gc.uid]={turn:this.s.turn,flashback:true};}
    }else if(_a35.kind==='c35_mox41_firemagic'){
      const extraCost=_v===3?5:_v===2?2:0;
      if(!extraCost||this.pay(pl,{g:extraCost,c:[]})){
        for(const pp of [0,1])for(const c of this.creatures(pp).slice())this.hurt(c,_v,false,pl,_a35.src);
      }
    }else if(_a35.kind==='c35_mox41_grantfb'&&_v!=null){
      const perm=p.gravePermissions||(p.gravePermissions={});perm[_v]={turn:this.s.turn,flashback:true};
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&_a35.kind==='c35_mox41_giantopp'){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl;
    if(_v==='giant'){
      const foods=this.P(pl).field.filter(x=>x.id==='bt_food'||(C[x.id]&&(C[x.id].sub||'').includes('Comida')));
      if(foods.length>=2){(this.sacrifice?this.sacrifice(foods.slice(0,2)):this.die(foods.slice(0,2)));this.createTokens(pl,'mox41_tok_giant77',1);}
    }else this.createTokens(pl,'bt_food',3);
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&(_a35.kind==='c35_mox41_regrowth'||_a35.kind==='c35_mox41_grief')){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl;
    if(_a35.kind==='c35_mox41_regrowth'&&_v!=null){
      const p=this.P(pl),ix=p.grave.findIndex(x=>x.uid===_v);if(ix>=0)p.hand.push(p.grave.splice(ix,1)[0]);
    }else if(_a35.kind==='c35_mox41_grief'&&_v!=null){
      const op=this.P(_a35.opp),ix=op.hand.findIndex(x=>x.uid===_v);
      if(ix>=0){const [dc]=op.hand.splice(ix,1);op.grave.push(dc);this.emit({t:'discard',pl:_a35.opp,uid:dc.uid,id:dc.id});}
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&_a35.kind==='c35_mox41_gauntlet'){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const src=this.find(_a35.srcUid);
    if(src){src.c35ChosenColor=_ch.value;this.log('Gauntlet of Power elige '+_ch.label+'.');}
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&_a35.kind==='c35_mox41_kindred'){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const type=_ch.value;
    const victims=this.creatures(0).concat(this.creatures(1)).filter(c=>!type||!this.hasType(c,type));
    if(victims.length)this.die(victims);
    this.log('Kindred Dominance ('+type+'): destruye '+victims.length+' criatura(s).');
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&_a35.kind==='c35_mox41_stitch'){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value,pl=_a35.pl,p=this.P(pl);
    const ix=p.grave.findIndex(x=>x.uid===_v);
    if(ix>=0){
      const [card]=p.grave.splice(ix,1);
      if(_a35.thresh){this.enter(pl,card,{fromGrave:true});this.log('Stitch Together (Umbral): devuelve a '+C[card.id].name+' al campo.');}
      else{p.hand.push(card);this.log('Stitch Together devuelve a '+C[card.id].name+' a tu mano.');}
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&_a35.kind==='c35_mox41_palisade'){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const type=_ch.value;
    const victims=this.creatures(0).concat(this.creatures(1)).filter(c=>!type||!this.hasType(c,type));
    for(const v of victims)this.bounce(v);
    this.log('Raise the Palisade ('+type+'): devuelve '+victims.length+' criatura(s) a la mano.');
    if(!inner)this.continueAfterChoice();
    return true;
  }
  if(_a35&&(_a35.kind==='c35_mox41_reanimate'||_a35.kind==='c35_mox41_suspend')){
    const _ch=_q35.choices&&_q35.choices[idx];
    if(!_ch||_ch.disabled)return false;
    this.s.pending=null;
    const _v=_ch.value;
    if(_a35.kind==='c35_mox41_reanimate'&&_v&&_v.uid!=null){
      const gr=this.P(_v.owner).grave,gi=gr.findIndex(x=>x.uid===_v.uid);
      if(gi>=0){
        const [card]=gr.splice(gi,1);
        const mv=parseCost(C[card.id].cost).mv||0;
        card.owner=_v.owner;
        this.enter(_a35.pl,card,{fromGrave:true});
        if(mv>0)this.hit(_a35.pl,mv);
        this.log('Reanimate devuelve a '+C[card.id].name+' (-'+mv+' vidas).');
      }
      this.flush();return true;
    }
    if(_a35.kind==='c35_mox41_suspend'){
      if(_v!=null){
        const p=this.P(_a35.pl),gi=p.grave.findIndex(x=>x.uid===_v);
        if(gi>=0){
          const [card]=p.grave.splice(gi,1);
          card.avTime=_a35.n||2;card.owner=card.owner==null?_a35.pl:card.owner;
          p.exile.push(card);this.emit({t:'exile',uid:card.uid});
          this.log(C[card.id].name+' queda suspendida ('+card.avTime+') por Doom\'s Time Platform.');
        }
      }
      this.flush();return true;
    }
  }

  const q=this.s.pending;
  if(q&&q.type==='choice'&&q.action&&q.action.kind==='c35_harnesser_exile'){
    const opt=q.choices&&q.choices[idx];
    if(!opt||opt.disabled)return false;
    const pl=q.pl;
    this.s.pending=null;
    if(opt.value===true){
      const p=this.P(pl);
      if(p.lib.length){
        const top=p.lib.shift();
        top.playPl=pl;
        top.playUntil=this.s.turn;
        top.owner=top.owner==null?pl:top.owner;
        p.exile=p.exile||[];
        p.exile.push(top);
        this.emit({t:'exile',pl,uid:top.uid,id:top.id});
        this.log('Harnesser of Storms exilia '+C[top.id].name+' (jugable hasta el final del turno).');
      }
    }
    if(!inner)this.continueAfterChoice();
    return true;
  }
  return B.chooseExtra?B.chooseExtra.call(this,idx,inner):false;
};

P.gravePermission=function(pl,c){
  if(c&&C[c.id]&&F(C[c.id]).oathsworn35&&this.s.c35LifeGainedTurn&&(this.s.c35LifeGainedTurn[this.s.turn+':'+pl]||0)>0){
    return {kind:'oathsworn35',label:'Lanzar desde el cementerio (ganaste vida)'};
  }
  if(c&&C[c.id]&&F(C[c.id]).gravecrawler35&&this.creatures(pl).some(x=>this.hasType(x,'Zombi'))){
    return {kind:'gravecrawler35',label:'Lanzar desde el cementerio'};
  }
  return B.gravePermission?B.gravePermission.call(this,pl,c):null;
};


P.emit=function(ev){
  const r=B.emit?B.emit.call(this,ev):undefined;
  if(ev&&ev.t==='discard'&&ev.pl!=null&&!this._c35LazotepGuard){
    const pl=ev.pl,chs=fieldWith(this,pl,'lazotepChancellor');
    if(chs.length&&this.payment(pl,{g:1,c:[]})!==null){
      this._c35LazotepGuard=true;
      try{
        if(pl!==0||this.P(0).ai){
          if(this.pay(pl,{g:1,c:[]}))AV.mox41AmassZombies.call(this,{n:2},{pl});
        }else if(!this.s.pending){
          this.ask(0,'Lazotep Chancellor','Descartaste una carta. ¿Pagar {1} para Enrolar Zombis 2?',{kind:'c35_mox41_lazotep',pl},[
            {label:'Pagar {1} · Enrolar Zombis 2',value:true,score:8},
            {label:'No pagar',value:false,score:1}
          ]);
        }
      }finally{this._c35LazotepGuard=false;}
    }
  }
  return r;
};

P.endTurn=function(i){
  for(const pl of [0,1]){
    const exList=this.P(pl).field.filter(c=>c.c35ExileEnd);
    for(const c of exList){
      const f=this.P(pl).field,ix=f.findIndex(x=>x.uid===c.uid);
      if(ix>=0){f.splice(ix,1);this.emit({t:'exile',uid:c.uid});}
    }
  }
  // Dawn of a New Age (your end step)
  for(const dn of fieldWith(this,this.s.active,'dawnNewAge35').slice()){
    if((dn.c35Hope||0)>0){
      dn.c35Hope--;this.draw(this.s.active,1);
      if(dn.c35Hope<=0){(this.sacrifice?this.sacrifice([dn]):this.die([dn]));this.gain(this.s.active,4);}
    }
  }
  // Keeper of the Accord (opponent's end step)
  const oppAct=1-this.s.active;
  for(const ka of fieldWith(this,oppAct,'keeperAccord35')){
    if(this.creatures(this.s.active).length>this.creatures(oppAct).length)this.createTokens(oppAct,'b2t_soldier',1);
    if(this.lands(this.s.active).length>this.lands(oppAct).length)this.op({k:'ramp',n:1,tapped:true},{pl:oppAct,src:ka,targets:[]});
  }
    for(const np of fieldWith(this,this.s.active,'ninjaPizza35'))this.createTokens(this.s.active,'bt_food',1);
    const diedNow=(this.s.c35DiedTurn&&this.s.c35DiedTurn[this.s.turn])||0;
  if(diedNow>=2){
    for(const em of fieldWith(this,this.s.active,'emeritus35'))if(!em.prepared){em.prepared=true;this.log('Emeritus of Woe queda preparado.');}
  }
  if(diedNow>=3){
    for(const pl of [0,1])for(const br of fieldWith(this,pl,'recollector35'))if(!br.prepared){br.prepared=true;this.log('Bloodline Recollector queda preparado.');}
  }
    if(this.s.c35AmalgamPending){
    for(const pl of [0,1]){
      const uids=this.s.c35AmalgamPending[pl];
      if(!uids||!uids.length)continue;
      this.s.c35AmalgamPending[pl]=[];
      const gr=this.P(pl).grave;
      for(const uid of uids){
        const ix=gr.findIndex(x=>x.uid===uid);
        if(ix>=0){
          const [am]=gr.splice(ix,1);
          const ent=this.enter(pl,am,{fromGrave:true});
          if(ent){ent.tapped=true;this.log('Prized Amalgam regresa del cementerio girado.');}
        }
      }
    }
  }
  return B.endTurn?B.endTurn.call(this,i):false;
};


P.damageToPlayer=function(targetPl,n,fromPl,src){
  const r=B.damageToPlayer?B.damageToPlayer.call(this,targetPl,n,fromPl,src):undefined;
  if(n>0&&fromPl!=null&&targetPl===1-fromPl&&!this._c35ThorGuard){
    const thors=fieldWith(this,fromPl,'thorMidgard35');
    if(thors.length){
      this._c35ThorGuard=true;
      try{
        const p=this.P(fromPl),cnt=Math.min(4,n,p.lib.length);
        for(let i=0;i<cnt;i++){
          const top=p.lib.shift();
          top.playPl=fromPl;top.playUntil=this.s.turn;top.owner=top.owner==null?fromPl:top.owner;
          p.exile=p.exile||[];p.exile.push(top);this.emit({t:'exile',pl:fromPl,uid:top.uid,id:top.id});
        }
        if(cnt>0)this.log('Thor, Guardian of Midgard exilia '+cnt+' carta(s) jugables este turno.');
      }finally{this._c35ThorGuard=false;}
    }
  }
  return r;
};


P.hurt=function(c,n,combat,fromPl,src){
  if(c&&n>0&&this.isCreature(c)&&F(C[c.id]).brashTaunter35){
    this.damageToPlayer(1-c.pl,n,c.pl,c);
  }
  if(c&&n>0&&this.isCreature(c)&&fieldWith(this,c.pl,'vigor35').some(v=>v.uid!==c.uid)){
    this.addCounters(c,n);
    this.log('Vigor previene '+n+' daño a '+C[c.id].name+' y le pone +'+n+'/+'+n+'.');
    return;
  }
  return B.hurt?B.hurt.call(this,c,n,combat,fromPl,src):undefined;
};

})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
