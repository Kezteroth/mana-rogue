/* Sobre B3: reglas de las 160 cartas por rulesKey (b3_color_NN). Separadas de la presentación (content/b3.js).
 * Vocabulario: GUIA-INCORPORACION.md §23-25 y las cabeceras de js/engine-mecanicas.js, js/engine-efectos.js y
 * js/engine-avanzado.js. Costes de habilidades: números y W U B R G; [WB] es un símbolo híbrido.
 * Las aproximaciones están listadas en B3-ESTADO.md. */
(function(MR){'use strict';
const {T,tgt,tok,tr,choose}=MR.reglas;
const tk=(id,n,o)=>T('tokens',Object.assign({id,n:n==null?1:n},o||{}));
const on=(when,ops,o)=>Object.assign({when,ops},o||{});
const gain=n=>({k:'gain',n:n||1}),lose=n=>({k:'lose',n:n||1,w:'opp'}),drain=n=>({k:'drain',n:n||1}),draw=n=>({k:'draw',n:n||1});
const ctrSelf=n=>({k:'ctr',n:n||1,w:'self'}),dmgOpp=n=>({k:'dmg',n,w:'opp'});
const IS={type:['instant','sorcery']};
const land={tapped:true,etb:[gain(1)]};

/* ── fichas de B3 con habilidades (las simples se definen solas desde B3-FICHAS.txt) ── */
const ficha=(id,name,type,el,p,t,extra)=>{const d=MR.add.card(id,name,type,'',Object.assign({r:0,token:true,g:'◇',el,p,t,kw:[]},extra||{}));Object.assign(d,{set:'B3',imageKey:'b3/tokens/'+id,faceImage:'art/cards/b3/tokens/'+id+'.svg',img:'art/cards/b3/tokens/'+id+'.svg',faceKind:'placeholder'});return d;};
ficha('b3t_gnome','Gnomo','creature','',1,1,{cardTypes:['artifact','creature'],types:['Gnomo'],sub:'Gnomo',tx:'Artefacto criatura.'});
ficha('b3t_thopter','Tóptero','creature','',1,1,{cardTypes:['artifact','creature'],types:['Tóptero'],sub:'Tóptero',kw:['flying'],tx:'Vuela.'});
ficha('b3t_artsoldier','Soldado','creature','',1,1,{cardTypes:['artifact','creature'],types:['Soldado'],sub:'Soldado',tx:'Artefacto criatura.'});
ficha('b3t_pest','Peste','creature','NV',1,1,{types:['Peste'],sub:'Peste',tx:'Al morir, ganas 1 vida.',dies:[gain(1)]});
ficha('b3t_imp','Diablillo','creature','F',2,2,{types:['Diablillo'],sub:'Diablillo',tx:'Al morir, hace 2 daños a cada oponente.',dies:[dmgOpp(2)]});
ficha('b3t_mage','Mago','creature','N',0,1,{types:['Mago'],sub:'Mago',tx:'Cuando lanzas un hechizo que no sea criatura, hace 1 daño a cada oponente.',mech:{on:[on('cast',[dmgOpp(1)],{f:{notType:'creature'}})]}});
ficha('b3t_trainee','Humano Soldado','creature','VS',1,1,{types:['Humano','Soldado'],sub:'Humano',tx:'Entrenamiento.',mech:{on:[on('attacks',[Object.assign(ctrSelf(1),{if:'training'})])]}});
ficha('b3t_meteor','Meteorito','artifact','',undefined,undefined,{types:['Meteorito'],tx:'Al entrar, hace 2 daños a cualquier objetivo. Girar: un maná de cualquier color.',etb:[tgt('any',[{k:'dmg',n:2,w:'t'}])],mech:{mana:{colors:'any'}}});
ficha('b3t_mutagen','Mutágeno','artifact','',undefined,undefined,{types:['Mutágeno'],tx:'1, girar y sacrificar: un contador +1/+1 en una criatura objetivo. Solo como conjuro.',mech:{abilities:[{label:'1, girar, sacrificar: un contador +1/+1',cost:'1',tap:true,sacSelf:true,sorcery:true,target:'c',beneficial:true,ops:[{k:'ctr',n:1,w:'t'}]}]}});
ficha('b3t_blood','Sangre','artifact','',undefined,undefined,{types:['Sangre'],tx:'1, girar, descartar una carta y sacrificar: roba una carta.',mech:{abilities:[{label:'1, girar, descartar y sacrificar: roba una carta',cost:'1',tap:true,sacSelf:true,ops:[T('discardOwn',{then:[draw(1)]})]}]}});
ficha('b3t_army_orc','Ejército Orco','creature','N',0,0,{types:['Ejército','Orco'],sub:'Ejército',tx:'Ejército.'});

MR.B3_RULES={
  /* ── Azul Verde ── */
  b3_azul_verde_01:{kw:['vigilance'],mech:{on:[on('firstMain',[tgt('perm',[T('becomeCopyOf')],{filter:{type:['artifact','enchantment','land'],notSub:'Aura'},optional:true,notSelf:true})])]}},
  b3_azul_verde_02:{col:{ward:{mana:2}},st:{doubleTokens:true}},
  b3_azul_verde_03:{mech:{on:[on('allyHitPlayer',[draw(1)],{f:{counters:true}})]}},
  b3_azul_verde_04:{mech:{x:{counters:false,times:3}},fx:[T('targets',{tg:'perm',n:'X',beneficial:true,then:[T('copyTarget',{n:'X'})]})]},
  b3_azul_verde_05:{kw:['flying','trample'],mech:{on:[on('castSelf',[{k:'gain',n:{xHalf:true}},T('drawN',{n:{xHalf:true}})])]}},
  b3_azul_verde_06:{kw:['reach'],mech:{abilities:[{label:'1GU: parpadea otra criatura propia con un contador +1/+1',cost:'1GU',sorcery:true,target:'own',notSelf:true,beneficial:true,ops:[T('blink',{counters:1})]}]}},
  b3_azul_verde_07:{kw:['flying'],etb:[tgt('own',[{k:'ctr',n:1,w:'t'}],{beneficial:true})],mech:{abilities:[{label:'3GU: prolifera',cost:'3GU',ops:[T('proliferate')]}]}},
  b3_azul_verde_08:{etb:[draw(1)]},
  b3_azul_verde_09:{mech:{abilities:[{label:'1GU: un contador +1/+1 en una criatura propia',cost:'1GU',target:'own',beneficial:true,ops:[{k:'ctr',n:1,w:'t'}]}],on:[on('gotCounters',[T('growth',{n:{itN:true}})]),on('yourUpkeep',[T('winGame',{if:'growth20'})])]}},
  b3_azul_verde_10:{etb:[tok('b3t_mutagen')]},
  b3_azul_verde_11:land,

  /* ── Verde ── */
  b3_verde_01:{etb:[{k:'mill',n:3}],mech:{abilities:[{label:'3G, sacrificar: devuelve tus tierras del cementerio giradas',cost:'3G',sacSelf:true,ops:[T('returnLands')]}]}},
  b3_verde_02:{etb:[T('drawN',{n:{withCounters:true}})]},
  b3_verde_03:{etb:[T('millElse',{n:3,f:{type:'land'},else:[ctrSelf(1)]})]},
  b3_verde_04:{mech:{on:[on('yourUpkeep',[Object.assign(draw(1),{if:'power4'})])]}},
  b3_verde_05:{mech:{on:[on('allyEnter',[gain(1)]),on('anyEnter',[gain(1)])]}},
  b3_verde_06:{mech:{on:[on('permEnter',[T('proliferate')],{f:{type:'land'}})]}},
  b3_verde_07:{mech:{abilities:[{label:'Sacrificar: busca una tierra básica (entra girada)',cost:'',sacSelf:true,ops:[{k:'ramp'}]}]}},
  b3_verde_08:{etb:[draw(1)],mech:{hand:{cost:'2',label:'Predecir · 2: exíliala boca abajo; en un turno posterior lánzala por 1G',myTurn:true,ops:[T('foretell',{cost:'1V'})]}}},
  b3_verde_09:{mech:{abilities:[{label:'G: exilia una carta de un cementerio',cost:'G',ops:[T('exileGraveThen',{ifCreature:[ctrSelf(1),gain(1)]})]}]}},

  /* ── Rojo Verde ── */
  b3_rojo_verde_01:{mech:{on:[on('yourCombat',[T('kindTokens',{id:'b3t_alien',kind:'invasion',counterPer:true}),T('invasion',{kind:'invasion'})])]}},
  b3_rojo_verde_02:{fx:[T('lookCreaturePut',{n:6,maxMv:2})]},
  b3_rojo_verde_03:{kw:['reach','first'],mech:{on:[on('yourCombat',[tgt('own',[{k:'ctr',n:{selfPower:true},w:'t'},{k:'pump',w:'t',p:0,t:0,kw:['haste']}],{notSelf:true,beneficial:true})])]}},
  b3_rojo_verde_04:{mech:{static:{creatureSpellsUncounterable:true,enterChoice:true}}},
  b3_rojo_verde_05:{etb:[tk('b3t_meteor',1,{tapped:true})],mech:{on:[on('attacks',[tk('b3t_meteor',1,{tapped:true})])],static:{tokenManaBonus:true}}},
  b3_rojo_verde_06:land,
  b3_rojo_verde_07:{kw:['flying'],mech:{on:[on('attacks',[T('addMana',{colors:'FFFVVV',keep:true})])]}},
  b3_rojo_verde_08:{kw:['trample'],mech:{enterCounters:{n:2,if:'oppDamaged'}}},
  b3_rojo_verde_09:{mech:{mana:{colors:'any',sac:true}}},
  b3_rojo_verde_10:{kw:['indestructible'],mech:{static:{notCreatureUnless:{devotion:'FV',n:7}},on:[on('yourCombat',[tgt('own',[{k:'pump',w:'t',p:{power:true},t:{power:true},kw:['haste']}],{notSelf:true,beneficial:true})])]}},

  /* ── Blanco Rojo ── */
  b3_blanco_rojo_01:{mech:{on:[on('attackWith',[ctrSelf(1),tk('b3t_gnome',{counters:true},{tapped:true,attacking:true})],{f:{notSub:'Gnomo'}})]}},
  b3_blanco_rojo_02:{mech:{on:[on('attacks',[{k:'dmg',n:{count:{maxPower:2}},w:'opp'},{k:'gain',n:{count:{maxPower:2}}}])]}},
  b3_blanco_rojo_03:{mech:{on:[on('yourUpkeep',[T('invasion',{kind:'reunion'}),T('kindTokens',{id:'b3t_soldier_rw',kind:'reunion',perCounter:true})])]}},
  b3_blanco_rojo_04:{kw:['flying','vigilance','haste'],mech:{on:[on('firstAttack',[T('extraCombat',{untap:true})])]}},
  b3_blanco_rojo_05:{mech:{modes:[{label:'4 daños a un jugador',tg:'player',ops:[{k:'dmg',n:4,w:'t'}],score:6},{label:'Tus permanentes ganan indestructible hasta fin de turno',ops:[{k:'pump',w:'own',p:0,t:0,kw:['indestructible']}],score:3},{label:'Una criatura gana dañar dos veces',tg:'c',ops:[{k:'pump',w:'t',p:0,t:0,kw:['double']}],score:4}]}},
  b3_blanco_rojo_06:{mech:{modes:[{label:'Tus criaturas obtienen +2/+0',ops:[{k:'pump',w:'own',p:2,t:0}],score:5},{label:'Una criatura: +2/+0, primer golpe y un contador +1/+1',tg:'c',ops:[{k:'pump',w:'t',p:2,t:0,kw:['first']},{k:'ctr',n:1,w:'t'}],score:5}]}},
  b3_blanco_rojo_07:{kw:['vigilance'],mech:{faceDown:{cost:'3',up:'[FS][FS]',upLabel:'{R/W}{R/W}',onUp:[tk('b3t_dog',2,{tapped:true})]}}},
  b3_blanco_rojo_08:{mech:{modes:[{label:'Crea dos Trasgos 1/1',ops:[tok('b3t_goblin',2)],score:5},{label:'+X/+X a una criatura (X = tus criaturas)',tg:'c',ops:[{k:'pump',w:'t',p:{creatures:true},t:{creatures:true}}],score:4}]}},
  b3_blanco_rojo_09:{fx:[tok('bt_soldier',2),{k:'pump',w:'own',p:1,t:1,kw:['haste']}]},
  b3_blanco_rojo_10:{kw:['flying','haste']},
  b3_blanco_rojo_11:land,

  /* ── Blanco ── */
  b3_blanco_01:{kw:['flying','lifelink'],mech:{on:[on('gainLife',[{k:'ctr',n:1,w:'own'}])]}},
  b3_blanco_02:{mech:{on:[on('permEnter',[draw(1)],{f:{token:true},once:true})],static:{anthems:[{f:{token:true},p:2,t:2,level:3}]},abilities:[
    {level:2,label:'Nivel 2 · W: copia una ficha propia',cost:'W',sorcery:true,ops:[T('level',{n:2}),tgt('ownPerm',[T('copyToken')],{filter:{token:true},optional:true,beneficial:true})]},
    {level:3,label:'Nivel 3 · 3W: tus fichas de criatura +2/+2',cost:'3W',sorcery:true,ops:[T('level',{n:3})]}]}},
  b3_blanco_03:{mech:{static:{lifegainBonus:1},on:[on('gainLife',[tgt('c',[{k:'ctr',n:1,w:'t'}],{beneficial:true})],{level:2})],abilities:[
    {level:2,label:'Nivel 2 · 3W: al ganar vidas, un contador +1/+1',cost:'3W',sorcery:true,ops:[T('level',{n:2})]},
    {level:3,label:'Nivel 3 · 4W: reanima una criatura y gana su resistencia',cost:'4W',sorcery:true,ops:[T('level',{n:3}),T('reanimTarget',{gain:true})]}]}},
  b3_blanco_04:{mech:{on:[on('gainLife',[T('payOptional',{cost:'2',label:'Robar',then:[draw(1)]})])],abilities:[{label:'3W: Soldado 1/1 con vínculo vital',cost:'3W',ops:[tok('b3t_soldier_ll')]}]}},
  b3_blanco_05:{mech:{static:{pt:{t:{devotion:'S'}}},on:[on('allyEnter',[gain(1)]),on('allyDies',[gain(1)])]}},
  b3_blanco_06:{dies:[tok('b3t_spirit')]},
  b3_blanco_07:{etb:[T('lookTake',{n:4,f:{type:'artifact'}})],mech:{on:[on('permEnter',[ctrSelf(1)],{f:{type:'artifact'},once:true})]}},
  b3_blanco_08:{mech:{static:{anthems:[{f:{token:true},p:1,t:1,kw:['vigilance']}]}}},
  b3_blanco_09:{mech:{on:[on('allyEnter',[gain(1)])],abilities:[{zone:'grave',label:'Desde el cementerio · 1W: vuelve transformada',cost:'1W',sorcery:true,ops:[T('enterTransformed')]}]},
    back:{kw:['flying'],exileInsteadOfGrave:true,tx:'Vuela. Cuando otra criatura propia sale del campo, ganas 1 vida. Si fuera a ir a un cementerio, se exilia.',mech:{on:[on('allyDies',[gain(1)])]}}},
  b3_blanco_10:{fx:[tok('bt_soldier',2)]},
  b3_blanco_11:{etb:[tok('bt_clue')]},

  /* ── Blanco Verde ── */
  b3_blanco_verde_01:land,
  b3_blanco_verde_02:{st:{counterBonus:1},dies:[{k:'gain',n:{itPower:true}}]},
  b3_blanco_verde_03:{mech:{modes:(()=>{const A={l:'Previene el daño de instantáneos y conjuros este turno',ops:[T('preventSpellDmg')]},B={l:'El oponente sacrifica un encantamiento',ops:[T('edictType',{type:'enchantment'})]},Cc={l:'Un contador +1/+1 en una criatura',ops:[{k:'ctr',n:1,w:'t'}],tg:'c'},D={l:'Tu criatura lucha contra otra que no controlas',ops:[T('fightPick')]};
    return [[A,B],[A,Cc],[A,D],[B,Cc],[B,D],[Cc,D]].map(([x,y])=>({label:x.l+' + '+y.l,tg:x.tg||y.tg,ops:x.ops.concat(y.ops),score:(x===Cc||y===Cc?2:0)+(x===D||y===D?3:0)+(x===B||y===B?1:0)}));})()},fx:[T('mode')]},
  b3_blanco_verde_04:{kw:['vigilance'],etb:[T('targets',{tg:'own',n:2,then:[{k:'ctr',n:1,w:'t'}]})]},
  b3_blanco_verde_05:{kw:['vigilance'],mech:{enterCounters:3}},
  b3_blanco_verde_06:{mech:{on:[on('allyEnter',[T('ctrIt',{n:1})])]}},
  b3_blanco_verde_07:{etb:[tok('b3t_rabbit',2)]},
  b3_blanco_verde_08:{mech:{static:{oppNoCastYourTurn:true},on:[on('allyHitPlayer',[draw(1)],{f:{boosted:true},group:true})]}},
  b3_blanco_verde_09:{kw:['lifelink'],mech:{on:[on('eachEnd',[T('distribute',{n:{lifeGainedTurn:true},if:'gainedLife'})])]}},
  b3_blanco_verde_10:{mech:{on:[on('attacks',[Object.assign(ctrSelf(1),{if:'training'})]),on('cast',[tok('b3t_trainee')],{f:{type:'creature'}})]}},

  /* ── Blanco Azul ── */
  b3_blanco_azul_01:{mech:{mana:{colors:'SM'}}},
  b3_blanco_azul_02:{kw:['reach','vigilance'],st:{doubleTokens:true},mech:{static:{drawDouble:true}}},
  b3_blanco_azul_03:{etb:[T('drawDiscard',{ifNonland:[tok('b2t_soldier')]})],mech:{flashIf:{sub:'Humano'},static:{anthems:[{other:true,p:1,t:1}]},on:[on('attacks',[T('drawDiscard',{ifNonland:[tok('b2t_soldier')]})])]}},
  b3_blanco_azul_04:{kw:['flying'],mech:{on:[on('attacks',[tgt('perm',[T('untap')],{filter:{type:['artifact','creature']},optional:true,beneficial:true})])]}},
  b3_blanco_azul_05:{mech:{abilities:[{label:'1WU, girar: recupera un artefacto o encantamiento de tu cementerio',cost:'1WU',tap:true,ops:[T('graveToHand',{n:1,f:{type:['artifact','enchantment']}})]}]}},
  b3_blanco_azul_06:{mech:{static:{pt:{p:{artifacts:true}},speedStart:true},on:[on('cast',[T('payOptional',{if:'speed4',cost:'1',label:'Copiar el hechizo de artefacto',then:[T('copyPermanentSpell')]})],{f:{type:'artifact'}})]}},
  b3_blanco_azul_07:{kw:['vigilance'],etb:[T('drawDiscard',{ifNonland:[tok('b2t_soldier')]})]},
  b3_blanco_azul_08:{mech:{on:[on('permEnter',[ctrSelf(1)],{f:{type:'artifact'}}),on('attacks',[tgt('opp',[{k:'tap',w:'t'}])])]}},
  b3_blanco_azul_09:land,
  b3_blanco_azul_10:{tg:'c',fx:[T('flicker')]},
  b3_blanco_azul_11:{mech:{discount:[{per:'artifacts'}]},fx:[draw(3),gain(3)]},

  /* ── Blanco Negro ── */
  b3_blanco_negro_01:{mech:{abilities:[{label:'Sacrificar otra criatura o artefacto: un contador +1/+1',cost:'',sac:{f:'artifact_creature',n:1},ops:[ctrSelf(1)]}]}},
  b3_blanco_negro_02:{kw:['lifelink'],mech:{abilities:[{zone:'grave',label:'Desde el cementerio · 2{W/B}: vuelve a tu mano',cost:'2[SN]',ops:[T('selfToHand')]}]}},
  b3_blanco_negro_03:{mech:{on:[on('allyEnter',[lose(1)])]}},
  b3_blanco_negro_04:{dies:[drain(1)],mech:{on:[on('allyDies',[drain(1)])]}},
  b3_blanco_negro_05:{kw:['lifelink','menace']},
  b3_blanco_negro_06:{kw:['lifelink'],dies:[tk('b3t_vampire',{itPower:true})],mech:{on:[on('anyDies',[ctrSelf(1)])]}},
  b3_blanco_negro_07:{kw:['flying','lifelink'],mech:{static:{exileOppDying:true},on:[on('allyDies',[T('returnAtEnd')],{f:{nontoken:true}})]}},
  b3_blanco_negro_08:{dies:[tok('b3t_ally')]},
  b3_blanco_negro_09:land,
  b3_blanco_negro_10:{mech:{static:{deathTriggersTwice:true,anthems:[{f:{token:true},kw:['vigilance','lifelink']}]}}},
  b3_blanco_negro_11:{mech:{abilities:[{label:'Sacrificar tres criaturas blancas: exilia una criatura',cost:'',sac:{f:{color:'S'},n:3},target:'c',ops:[T('exileT')]}],on:[on('allyDies',[tok('b3t_spirit')],{f:{color:'N'}})]}},

  /* ── Negro ── */
  b3_negro_01:{fx:[choose([{label:'Sacrificar un artefacto, encantamiento o ficha: una de valor 4 o menos puede ir al campo',tg:'ownPerm',score:6,ops:[tgt('ownPerm',[T('sacT'),T('graveToHand',{n:2,f:{type:'creature'},field:{maxMv:4}})],{filter:{or:[{type:'artifact'},{type:'enchantment'},{token:true}]}})]},{label:'No sacrificar: hasta dos criaturas a la mano',score:4,ops:[T('graveToHand',{n:2,f:{type:'creature'}})]}])]},
  b3_negro_02:{etb:[tok('b2t_soldier')],mech:{on:[on('allyDies',[drain(1)])]}},
  b3_negro_03:{mech:{add:[{sac:'creature'}]},fx:[draw(2)]},
  b3_negro_04:{kw:['flying'],etb:[{k:'mill',n:2}],dies:[{k:'mill',n:2}]},
  b3_negro_05:{mech:{add:[{sac:'artifact_creature'}]},fx:[draw(2),tr(1)]},
  b3_negro_06:{dies:[{k:'dmg',n:1,w:'you'},draw(1)],mech:{on:[on('allyDies',[{k:'dmg',n:1,w:'you'},draw(1)],{f:{nontoken:true}})]}},
  b3_negro_07:{kw:['deathtouch'],etb:[{k:'mill',n:2},gain(2)]},
  b3_negro_08:{dies:[choose([{label:'−1/−1 a una criatura rival',tg:'opp',score:6,ops:[tgt('opp',[{k:'pump',w:'t',p:-1,t:-1}])]},{label:'Crear un Tesoro',score:4,ops:[tr(1)]}])]},
  b3_negro_09:{dies:[drain(1)],mech:{on:[on('allyDies',[drain(1)])]}},

  /* ── Negro Verde ── */
  b3_negro_verde_01:{kw:['flying'],mech:{on:[on('eachUpkeep',[tok('b3t_pest')])],abilities:[{label:'Pagar 10 vidas: endereza tus tierras (una vez por turno)',cost:'',payLife:10,oncePerTurn:true,ops:[T('untapLands')]}]}},
  b3_negro_verde_02:{mech:{on:[on('gainLife',[T('ctrEach',{f:{sub:['Peste','Murciélago','Insecto','Serpiente','Araña']}})])]}},
  b3_negro_verde_03:{etb:[gain(1)],mech:{on:[on('allyEnter',[gain(1)])]}},
  b3_negro_verde_04:{mech:{on:[on('gainLife',[lose(1)])],abilities:[{label:'1, sacrificar otra criatura: +X/+0 (X = su fuerza)',cost:'1',sac:{f:'creature',n:1},ops:[{k:'pump',w:'self',p:{lastSacPower:true},t:0}]}]}},
  b3_negro_verde_05:{etb:[tk('b3t_insect',{ownGraveCreatures:true})],mech:{abilities:[{label:'BG, sacrificar otra criatura: ganas 1 vida y robas 1',cost:'BG',sac:{f:'creature',n:1},ops:[gain(1),draw(1)]}]}},
  b3_negro_verde_06:land,
  b3_negro_verde_07:{mech:{x:{counters:false},static:{pt:{p:{ownGraveCreatures:true},t:{ownGraveCreatures:true}}},on:[on('castSelf',[T('revealUntilCreatures',{n:'X'})])]}},
  b3_negro_verde_08:{kw:['trample'],mech:{on:[on('gainLife',[ctrSelf(1)])]}},
  b3_negro_verde_09:{kw:['reach','deathtouch'],mech:{on:[on('anyDies',[lose(1)])]}},
  b3_negro_verde_10:{mech:{abilities:[{label:'Sacrificar: un contador +1/+1 en una criatura',cost:'',sacSelf:true,target:'c',beneficial:true,ops:[{k:'ctr',n:1,w:'t'}]},{zone:'grave',label:'Dragar 3: muele tres y vuelve a tu mano (pierdes tu próximo robo)',cost:'',ops:[T('dredge',{n:3})]}]}},
  b3_negro_verde_11:{mech:{modes:[{label:'Sacrificar un permanente y robar dos',score:4,ops:[tgt('ownPerm',[T('sacT'),draw(2)],{optional:true})]},{label:'Ganar 5 vidas',score:3,ops:[gain(5)]},{label:'Destruir un permanente no tierra de valor 2 o menos',tg:{s:'perm',f:{notType:'land',maxMv:2}},score:6,ops:[{k:'destroy',w:'t'}]}]}},

  /* ── Negro Rojo ── */
  b3_negro_rojo_01:land,
  b3_negro_rojo_02:{etb:[tok('b3t_blood')],mech:{abilities:[{label:'Girar y sacrificar: −X/−X (X = 2 × tus Sangres)',cost:'',tap:true,sacSelf:true,sorcery:true,target:'c',ops:[{k:'pump',w:'t',p:{neg:{double:{bloods:true}}},t:{neg:{double:{bloods:true}}}}]}]}},
  b3_negro_rojo_03:{kw:['flying'],dies:[T('payOptional',{cost:'1[NF]',label:'Daño igual a su última fuerza',then:[{k:'dmg',n:{itPower:true},w:'opp'}]})],mech:{abilities:[{label:'Sacrificar otra criatura o artefacto: un contador +1/+1',cost:'',sorcery:true,sac:{f:'artifact_creature',n:1},ops:[ctrSelf(1),{k:'pump',w:'self',p:0,t:0,kw:['lifelink'],if:'lastSacTreasure'}]}]}},
  b3_negro_rojo_04:{dies:[tgt('any',[{k:'dmg',n:1,w:'t'}])]},
  b3_negro_rojo_05:{kw:['flying'],mech:{on:[on('tapped',[T('exileGraveThen',{optional:true,always:[ctrSelf(1)]})])],abilities:[{label:'Sacrificar otra criatura: indestructible y se gira',cost:'',sac:{f:'creature',n:1},ops:[{k:'pump',w:'self',p:0,t:0,kw:['indestructible']},{k:'tap',w:'self'}]}]}},
  b3_negro_rojo_06:{mech:{on:[on('cast',[tok('b3t_imp')],{f:IS})]}},
  b3_negro_rojo_07:{dies:[tgt('any',[{k:'dmg',n:{itPower:true},w:'t'}])],mech:{on:[on('sacrifice',[ctrSelf(1)])]}},
  b3_negro_rojo_08:{mech:{on:[on('yourEnd',[tk('b3t_mage',1,{tapped:true}),T('transform',{if:'fourWizards'})])]},back:{tx:'Duplica el daño que harían tus Magos.',mech:{static:{doubleWizardDamage:true}}}},
  b3_negro_rojo_09:{mech:{on:[on('yourCombat',[tk('b3t_klingon',1,{sacAtEnd:true})])],abilities:[{label:'2, sacrificar otra criatura o artefacto: escruta 1',cost:'2',sac:{f:'artifact_creature',n:1},ops:[T('surveil',{n:1})]}]}},
  b3_negro_rojo_10:{mech:{on:[on('sacrifice',[tgt('any',[{k:'dmg',n:1,w:'t'}])],{any:true})]}},
  b3_negro_rojo_11:{kw:['haste']},
  b3_negro_rojo_12:{kw:['flying','trample'],mech:{on:[on('sacrifice',[T('impulseFrom',{n:{itMv:true}})],{other:true,f:{type:'creature'}})],abilities:[{label:'Sacrificar otra criatura: indestructible y se gira (una vez por turno)',cost:'',sac:{f:'creature',n:1},oncePerTurn:true,ops:[{k:'pump',w:'self',p:0,t:0,kw:['indestructible']},{k:'tap',w:'self'}]}]}},

  /* ── Azul ── */
  b3_azul_01:{etb:[T('lookTake',{n:3,f:IS})]},
  b3_azul_02:{fx:[T('surveil',{n:1,then:[draw(1)]})]},
  b3_azul_03:{fx:[draw(1),tok('bt_clue')]},
  b3_azul_04:{mech:{on:[on('targetOpp',[{k:'mill',n:3,w:'opp'}],{once:true})]}},
  b3_azul_05:{mech:{on:[on('cast',[tok('b3t_thopter')],{f:{type:'artifact'}})]}},
  b3_azul_06:{mech:{on:[on('cast',[T('proliferate')],{f:{notType:'creature'}})]}},
  b3_azul_07:{b1:{copyAsEnter:{types:['artifact','enchantment']}}},
  b3_azul_08:{fx:[T('lookTake',{n:2})]},
  b3_azul_09:{mech:{on:[on('yourUpkeep',[tk('b3t_thopter',1,{if:'controlArtifact'})]),on('allyHitPlayer',[draw(1)],{f:{type:'artifact'},group:true})]}},
  b3_azul_10:{fx:[{k:'mill',n:2,w:'opp'},draw(1)]},

  /* ── Azul Negro ── */
  b3_azul_negro_01:{mech:{static:{pt:{p:{oppGrave:true},t:{oppGrave:true}}},on:[on('cast',[T('revealUntilLand')])]}},
  b3_azul_negro_02:{mech:{static:{pt:{p:{allGraveCreatures:true},t:{allGraveCreatures:true}}},adventure:{cost:'1U',label:'Aventura · 1U (conjuro): el oponente muele cuatro',sorcery:true,ops:[{k:'mill',n:4,w:'opp'}]}}},
  b3_azul_negro_03:land,
  b3_azul_negro_04:{fx:[{k:'mill',n:2},{k:'mill',n:2,w:'opp'},T('reanimAny')]},
  b3_azul_negro_05:{mech:{on:[on('attacks',[T('exileGraveThen',{link:true,always:[tok('bt_clue')]})]),on('sacrifice',[T('copyExiled')],{f:{sub:'Pista'}})]}},
  b3_azul_negro_06:{mech:{static:{graveBonus:{n:7,p:3,t:0}},abilities:[{label:'2{U/B}: escruta 1',cost:'2[MN]',ops:[T('surveil',{n:1})]}]}},
  b3_azul_negro_07:{fx:[T('surveil',{n:2,then:[draw(2),{k:'dmg',n:2,w:'you'}]})]},
  b3_azul_negro_08:{fx:[T('twoPiles',{n:4,then:[T('tempt')]})]},
  b3_azul_negro_09:{kw:['flying'],mech:{on:[on('thirdDrawFromGrave',[])]}},
  b3_azul_negro_10:{mech:{static:{skipDraw:true},on:[on('yourUpkeep',[T('lookKeep',{n:3})])],abilities:[{label:'B, girar, exiliar X cartas de tu cementerio: −X/−X',cost:'B',tap:true,target:'c',ops:[T('exileFromGraveCost')]}]}},
  b3_azul_negro_11:{etb:[{k:'mill',n:3,w:'opp'},T('amassOrc',{n:{oppGraveInstSorc:true}})]},
  b3_azul_negro_12:{dies:[T('returnAtEnd',{w:'self'})],mech:{on:[on('yourUpkeep',[lose({zombies:true}),T('scry',{n:{zombies:true}})])],abilities:[{label:'2UB: exilia una criatura de un cementerio y crea una copia Zombi 4/4',cost:'2UB',ops:[T('zombieCopy')]}]}},

  /* ── Azul Rojo ── */
  b3_azul_rojo_01:{kw:['flying'],etb:[draw(1)],mech:{static:{pt:{p:{instSorcGraveExile:true}}}}},
  b3_azul_rojo_02:{kw:['flying'],mech:{static:{pt:{p:{ownGraveInstSorc:true}}}}},
  b3_azul_rojo_03:{kw:['flying'],etb:[tr(1)],mech:{static:{artifactsManaInstSorc:true}}},
  b3_azul_rojo_04:{mech:{reduce:[{f:IS,n:1}]}},
  b3_azul_rojo_05:{kw:['flying','haste'],mech:{static:{sorceriesAsInstants:true}}},
  b3_azul_rojo_06:{mech:{modes:[{label:'2 daños a una criatura',tg:'c',ops:[{k:'dmg',n:2,w:'t'}],score:6},{label:'Roba dos y descarta dos',ops:[T('drawDiscard',{n:2,d:2})],score:4}]}},
  b3_azul_rojo_07:{kw:['flying','haste'],mech:{abilities:[{label:'Girar: tu próximo instantáneo o conjuro cuesta X menos (X = tus Magos)',cost:'',tap:true,ops:[T('nextSpellDiscount',{n:{wizards:true}})]}]}},
  b3_azul_rojo_08:land,
  b3_azul_rojo_09:{mech:{on:[on('cast',[tok('b3t_artsoldier')],{f:{notType:'creature'}})]}},
  b3_azul_rojo_10:{tg:'any',fx:[{k:'dmg',n:'X',w:'t'},T('drawDiscard',{n:2})]},
  b3_azul_rojo_11:{col:{flashback:{g:1,c:[['M','F'],['M','F']]}},mech:{add:[{discard:1,zone:'grave'}]},fx:[Object.assign(draw(1),{if:'fromHand'}),Object.assign(draw(2),{if:'notFromHand'})]},
  b3_azul_rojo_12:{mech:{mana:{colors:'MF',n:'power',tap:false,myTurn:true,oncePerTurn:true},on:[on('cast',[ctrSelf(1),dmgOpp(1)],{f:{notType:'creature'}})]}},

  /* ── Rojo ── */
  b3_rojo_01:{mech:{add:[{sac:'artifact',orDiscard:true}]},fx:[draw(2)]},
  b3_rojo_02:{fx:[tok('b3t_goblin',2)]},
  b3_rojo_03:{fx:[T('payOptional',{cost:'2R',label:'Endereza tus criaturas y combate adicional',score:5,then:[T('untapAll'),T('extraCombat',{combatOnly:true}),T('payOptional',{cost:'2',label:'+1/+0 y primer golpe',then:[{k:'pump',w:'own',p:1,t:0,kw:['first']},T('payOptional',{cost:'R',label:'Tesoros por daño de combate',then:[T('treasureHits')]})],else:[T('payOptional',{cost:'R',label:'Tesoros por daño de combate',then:[T('treasureHits')]})]})],
    else:[T('payOptional',{cost:'2',label:'+1/+0 y primer golpe',then:[{k:'pump',w:'own',p:1,t:0,kw:['first']},T('payOptional',{cost:'R',label:'Tesoros por daño de combate',then:[T('treasureHits')]})],else:[T('payOptional',{cost:'R',label:'Tesoros por daño de combate',then:[T('treasureHits')]})]})]})]},
  b3_rojo_04:{mech:{on:[on('cast',[dmgOpp(2)],{f:IS})]}},
  b3_rojo_05:{mech:{on:[on('allyEnter',[dmgOpp(1)])]}},
  b3_rojo_06:{fx:[T('impulse',{n:2,until:'nextTurn'})]},
  b3_rojo_07:{kw:['first','haste'],mech:{abilities:[{label:'2R, sacrificar: roba y crea un Tesoro',cost:'2R',sacSelf:true,ops:[draw(1),tr(1)]}]}},
  b3_rojo_08:{fx:[T('untapAll',{which:'attacked'}),T('extraCombat',{afterMain:true})]},
  b3_rojo_09:{mech:{static:{anthems:[{kw:['haste']},{f:{legendary:true},p:1}]}}},
  b3_rojo_10:{kw:['defender'],mech:{abilities:[{label:'Girar: 1 daño a cada oponente',cost:'',tap:true,ops:[dmgOpp(1)]}],on:[on('cast',[T('untapSelf')],{f:IS})]}},
};
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
