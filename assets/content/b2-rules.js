/* Sobre B2: reglas de las 160 cartas, indexadas por rulesKey (b2_color_NN). Separadas de la presentación
 * (displayName, imageKey en content/b2.js): cambiar nombres o imágenes no toca este archivo.
 * Las interpretan js/engine-mecanicas.js y js/engine-efectos.js (ver sus cabeceras). Fichas de B2 al principio.
 * Costes de las habilidades en notación de la especificación: W U B R G y números (se traducen a S M N F V).
 */
(function(MR){'use strict';
const {T,tgt,tok,tr,choose}=MR.reglas;

/* ── fichas de B2 ── */
const token=MR.add.token;
token('b2t_knight','Caballero','S','Caballero',2,2,'🛡️',['vigilance']);
token('b2t_human','Humano','S','Humano',1,1,'🧑');
token('b2t_soldier','Humano Soldado','S','Humano',1,1,'🗡️');MR.CARDS.b2t_soldier.types=['Humano','Soldado'];
token('b2t_elemental','Elemental','F','Elemental',1,1,'🔥');
token('b2t_rat_nb','Rata','N','Rata',1,1,'🐀',['cantblock']);MR.CARDS.b2t_rat_nb.tx='No puede bloquear.';
token('b2t_rat','Rata','N','Rata',1,1,'🐀');
token('b2t_mercenary','Mercenario','F','Mercenario',1,1,'🪓');
Object.assign(MR.CARDS.b2t_mercenary,{b2Member:true,tx:'Girar: una criatura propia objetivo obtiene +1/+0 hasta fin de turno. Solo como conjuro.',b2:{abilities:[{label:'Girar: +1/+0 a una criatura propia',cost:'',tap:true,sorcery:true,target:'own',ops:[{k:'pump',w:'t',p:1,t:0}]}]}});
token('b2t_bear','Oso','V','Oso',2,2,'🐻');
token('b2t_dragon','Dragón','F','Dragón',5,5,'🐉',['flying']);
token('b2t_bird_illusion','Ave Ilusión','M','Ave',1,1,'🐦',['flying']);MR.CARDS.b2t_bird_illusion.types=['Ave','Ilusión'];
token('b2t_bird','Ave','S','Ave',1,1,'🕊️',['flying']);
token('b2t_army','Ejército Zombi','N','Ejército',0,0,'🧟');MR.CARDS.b2t_army.types=['Ejército','Zombi'];
for(const id of Object.keys(MR.CARDS))if(id.startsWith('b2t_'))Object.assign(MR.CARDS[id],{imageKey:'b2/tokens/'+id,b2Token:true,faceImage:'art/cards/b2/tokens/'+id+'.svg',img:'art/cards/b2/tokens/'+id+'.svg',faceKind:'placeholder'});

const R=MR.B2_RULES={
/* ═════ BLANCO ═════ */
b2_blanco_02:{kw:['vigilance'],etb:[tok('b2t_knight')]},
b2_blanco_03:{kw:['flying'],b2:{adventure:{cost:'1W',label:'Aventura · 1W: gira hasta dos criaturas',ops:[T('targets',{tg:'c',n:2,then:[{k:'tap',w:'t'}]})]}}},
b2_blanco_05:{kw:['first']},
b2_blanco_06:{kw:['flying'],etb:[{k:'gain',n:1},{k:'draw',n:1}]},
b2_blanco_07:{kw:['flying'],etb:[{k:'pump',w:'own',p:1,t:1,kw:['vigilance']}]},
b2_blanco_08:{kw:['flying'],b2:{alt:{cost:'1W',label:'Coste alternativo · 1W y exiliar una criatura de tu cementerio',exileGraveCreature:true}}},
b2_blanco_09:{tg:'c',col:{aura:'b2'},b2:{aura:{kw:['defender','cantblock']}}},
b2_blanco_10:{tg:'c',fx:[{k:'ctr',n:1,w:'t'},{k:'pump',w:'t',p:0,t:0,kw:['lifelink','indestructible']}]},
b2_blanco_11:{kw:['flash'],b2:{equip:{p:0,t:2,kw:['vigilance'],cost:'3'}},etb:[tgt('own',[T('attach')],{filter:{sub:'Caballero'},optional:true,beneficial:true})]},
b2_blanco_12:{kw:['flying'],b2:{on:[{when:'allyEnter',f:{sub:'Ángel'},ops:[{k:'ctr',n:1,w:'self'}]}]}},
b2_blanco_13:{kw:['flying'],b2:{static:{lifegainBonus:1,lifeBonus:{life:25,p:2,t:2}}}},
b2_blanco_14:{kw:['flying'],etb:[T('targets',{tg:'c',n:2,notSelf:true,beneficial:true,then:[{k:'ctr',n:1,w:'t'}]})]},
b2_blanco_15:{b2:{discount:[{self:false,f:{sub:'Ángel'},n:2}]}},
b2_blanco_16:{etb:[tgt('own',[T('markChosen')],{notSelf:true,optional:true,beneficial:true})],b2:{abilities:[{label:'Sacrificarla: la criatura elegida gana indestructible',cost:'',sacSelf:true,ops:[T('chosenKw',{kw:['indestructible']})]}]}},
b2_blanco_17:{kw:['first'],b2:{static:{lifegainBonus:1},abilities:[{label:'1W: +1/+1 hasta fin de turno',cost:'1W',ops:[{k:'pump',w:'self',p:1,t:1}]}]}},
b2_blanco_18:{kw:['first'],atk:[{k:'pump',w:'ownOther',p:1,t:1}]},
b2_blanco_19:{b2:{on:[{when:'allyEnter',f:{sub:'Caballero'},ops:[{k:'pump',w:'self',p:1,t:1,kw:['vigilance']}]}]}},
b2_blanco_20:{etb:[tok('b2t_soldier')],b2:{abilities:[{label:'4WW, sacrificarla: busca un Equipo y ponlo en el campo',cost:'4WW',sacSelf:true,ops:[T('searchEquip')]}]}},
b2_blanco_21:{etb:[tgt({s:'nonland',oppOnly:true},[{k:'exile_link',w:'t'}])]},
b2_blanco_22:{b2:{modes:[{label:'Indestructible hasta fin de turno',tg:'c',score:4,ops:[{k:'pump',w:'t',p:0,t:0,kw:['indestructible']}]},{label:'Destruir una criatura con resistencia 4 o más',tg:{s:'c',minT:4,oppOnly:true},score:9,ops:[{k:'destroy',w:'t'}]}]}},
b2_blanco_23:{kw:['flying','vigilance'],b2:{static:{angelExtra:true},mana:{colors:'S',for:{sub:'Ángel'}}}},
b2_blanco_24:{kw:['flying'],b2:{on:[{when:'allyEnter',f:{sub:['Ángel','Clérigo']},ops:[T('gainPerIt')]}],static:{startLifeBonus:{over:7,p:2,t:2}}}},
b2_blanco_25:{kw:['flying'],etb:[tgt('ownArtifactCreature',[T('flicker')],{notSelf:true,optional:true,beneficial:true})]},
b2_blanco_26:{b2:{on:[{when:'cast',f:{sub:'Caballero'},ops:[tok('b2t_human')]}]}},
b2_blanco_27:{etb:[T('lookTake',{if:'controlKnight',n:5,f:{or:[{sub:'Caballero'},{sub:'Aura'},{sub:'Equipo'},{sub:'Equipment'},{type:'artifact',legendary:true}]}})]},
b2_blanco_28:{st:{anthem:{f:{sub:'Caballero',other:true},p:1,t:1}},b2:{abilities:[{label:'3WW: tus Caballeros ganan dañar dos veces',cost:'3WW',ops:[T('pumpTypeEot',{sub:'Caballero',kw:['double']})]}]}},
b2_blanco_29:{kw:['first','vigilance','lifelink'],etb:[T('attachFromZones')]},
b2_blanco_30:{b2:{equip:{p:2,t:2,kw:['flying','first'],cost:'2WW'}},etb:[tgt('own',[T('attach')],{optional:true,beneficial:true})]},
b2_blanco_31:{kw:['flying','first','lifelink'],st:{anthem:{f:{sub:'Ángel',other:true},p:1,t:1,kw:['lifelink']}}},
b2_blanco_32:{b1:{affinity:'Caballero'},st:{anthem:{f:{},p:1,t:1}},b2:{on:[{when:'cast',f:{legendary:true},ops:[tok('b2t_knight')]}],abilities:[{label:'3W, girar: crea un Caballero 2/2 con vigilancia',cost:'3W',tap:true,ops:[tok('b2t_knight')]}]}},

/* ═════ ROJO ═════ */
b2_rojo_01:{b2:{mana:{colors:'F',n:2,sac:true,tap:false}}},
b2_rojo_02:{etb:[tr()],dies:[tr()]},
b2_rojo_03:{etb:[{k:'pump',w:'self',p:0,t:0,kw:['first','haste'],if:'treasureSpent'}]},
b2_rojo_04:{kw:['flying','cantblock'],b2:{adventure:{cost:'1R',label:'Aventura · 1R: crea un Tesoro',ops:[tr()]}}},
b2_rojo_05:{b2:{mana:{colors:'C',n:2,sac:true,haste:true}}},
b2_rojo_06:{b2:{mana:{colors:'any',n:2,for:{sub:'Elemental',abilitySub:'Elemental'}}}},
b2_rojo_07:{b2:{discount:[{self:false,f:{sub:['Elemental','Guerrero']},n:1}],hand:{cost:'1R',label:'Desde la mano · 1R, descartarla: un contador +1/+1',tg:'c',beneficial:true,ops:[{k:'ctr',n:1,w:'t'}]}}},
b2_rojo_08:{atk:[{k:'dmg',n:1,w:'opp'}]},
b2_rojo_09:{b2:{abilities:[{label:'Girar: 1 daño al rival',cost:'',tap:true,ops:[{k:'dmg',n:1,w:'opp'}]}]}},
b2_rojo_10:{tg:'any',fx:[{k:'dmg',n:2,w:'t'}]},
b2_rojo_11:{b2:{add:{discard:1}},fx:[{k:'draw',n:2},tr()]},
b2_rojo_12:{b2:{on:[{when:'allyEnter',f:{kw:'flying'},ops:[T('hasteIt')]},{when:'allyEnter',f:{sub:'Dragón'},ops:[T('dragonDmg')]}]}},
b2_rojo_13:{kw:['flying'],etb:[tr()],b2:{on:[{when:'allyEnter',f:{sub:'Dragón'},ops:[tr()]}]}},
b2_rojo_14:{etb:[tr()],b2:{on:[{when:'youAttack',ops:[T('treasureDouble')]}]}},
b2_rojo_15:{kw:['flying'],etb:[tr(2)]},
b2_rojo_16:{b2:{mana:{colors:'any',n:2,for:{sub:'Elemental',abilitySub:'Elemental'}}}},
b2_rojo_17:{st:{anthem:{f:{sub:'Elemental',other:true},p:1,t:1}},b2:{abilities:[{label:'1R, girar: pon un Elemental de tu mano con prisa',cost:'1R',tap:true,ops:[T('putFromHand',{sub:'Elemental'})]}]}},
b2_rojo_18:{dies:[tgt('grave_spell',[{k:'raise'}],{optional:true})]},
b2_rojo_19:{etb:[tok('b2t_elemental',2),T('pumpTypeEot',{sub:'Elemental',kw:['haste']})]},
b2_rojo_20:{b2:{modes:[{label:'3 daños a una criatura',tg:'c',score:8,ops:[{k:'dmg',n:3,w:'t'}]},{label:'Destruir un artefacto',tg:'artifact',score:6,ops:[{k:'destroy',w:'t'}]}]}},
b2_rojo_21:{b2:{extraUnless:{sub:'Elemental',n:2},abilities:[{label:'R: una criatura propia gana arrollar',cost:'R',target:'own',beneficial:true,ops:[{k:'pump',w:'t',p:0,t:0,kw:['trample']},T('thirdResolution')]}]}},
b2_rojo_22:{kw:['flying'],b2:{on:[{when:'allyEnter',f:{sub:'Dragón',nontoken:true},ops:[tok('b2t_dragon')]}],abilities:[{label:'1R: tus Dragones +1/+0',cost:'1R',ops:[T('pumpTypeEot',{sub:'Dragón',p:1})]}]}},
b2_rojo_23:{b2:{mana:{colors:'any',for:{sub:'Dragón',abilitySub:'Dragón'}},abilities:[{label:'R, girar, sacrificarlo: mira siete y toma un Dragón',cost:'R',tap:true,sacSelf:true,ops:[T('lookTake',{n:7,f:{sub:'Dragón'}})]}]}},
b2_rojo_24:{b2:{mana:{colors:'any'},on:[{when:'allyEnter',f:{sub:'Dragón'},ops:[T('gold')]}],abilities:[{label:'Girar y retirar un contador de oro: roba una carta',cost:'',tap:true,goldCounter:true,ops:[{k:'draw',n:1}]}]}},
b2_rojo_25:{kw:['flying'],b2:{abilities:[{label:'3R: destruye un artefacto y obtiene +X/+0',cost:'3R',target:'artifact',ops:[T('artifactPump')]}]}},
b2_rojo_26:{b2:{add:{exileElemental:true},on:[{when:'allyEnter',f:{sub:'Elemental'},ops:[T('elementalEnterDmg')]}]}},
b2_rojo_27:{kw:['trample'],b2:{discount:[{perNoncombat:true,n:1}],on:[{when:'noncombatToOpp'}]}},
b2_rojo_28:{kw:['haste'],atk:[T('returnAttacking',{sub:'Elemental'})]},
b2_rojo_29:{etb:[choose([{label:'Modo A: en tu mantenimiento exilias la carta superior y puedes jugarla ese turno',ops:[T('setMode',{m:'A'})]},{label:'Modo B: cuando una criatura propia sale del campo, 1 daño a cualquier objetivo',ops:[T('setMode',{m:'B'})]}])],upkeep:[T('impulse',{n:1,if:'modeA'})],b2:{modesPerm:true}},
b2_rojo_30:{kw:['flying','haste'],atk:[T('treasureDmg')],upkeep:[tr()]},
b2_rojo_31:{b2:{static:{evokeElementals:true},on:[{when:'sacElemental',ops:[T('copyToken',{w:'it',haste:true,sacEnd:true,keepCost:'WUBRG'})]}]}},
b2_rojo_32:{kw:['flying','trample'],dies:[choose([{label:'Crear tres Tesoros',score:6,ops:[tr(3)]},{label:'Exiliar las dos primeras cartas y jugarlas hasta el final de tu próximo turno',score:5,ops:[T('impulse',{n:2,until:'nextTurn'})]}])]},

/* ═════ NEGRO ═════ */
b2_negro_01:{kw:['deathtouch'],b2:{abilities:[{label:'5B: cada oponente pierde 2 vidas',cost:'5B',ops:[{k:'lose',n:2,w:'opp'}]}]}},
b2_negro_02:{dies:[tok('b2t_mercenary')]},
b2_negro_03:{dies:[tr()]},
b2_negro_04:{b2:{abilities:[{zone:'grave',label:'4B: devolverla al campo girada',cost:'4B',ops:[T('returnSelfTapped')]}]}},
b2_negro_05:{etb:[tok('b2t_rat_nb')],b2:{on:[{when:'allyDies',ops:[{k:'ctr',n:1,w:'self'}]}]}},
b2_negro_06:{b2:{abilities:[{label:'3, girar, sacrificar otra criatura o artefacto: roba una carta',cost:'3',tap:true,sac:{f:'artifact_creature'},ops:[{k:'draw',n:1}]}]}},
b2_negro_07:{etb:[{k:'drain',n:2}]},
b2_negro_08:{tg:'c',fx:[{k:'destroy',w:'t'}]},
b2_negro_09:{tg:'c',fx:[{k:'pump',w:'t',p:-1,t:-1,if:'notDied'},{k:'pump',w:'t',p:-13,t:-13,if:'creatureDied'}]},
b2_negro_10:{b2:{add:{sac:'creature'}},fx:[{k:'draw',n:2}]},
b2_negro_11:{tg:{s:'nonland',oppOnly:true,f:{type:['creature','enchantment']}},fx:[T('loseMv'),{k:'destroy',w:'t'}]},
b2_negro_12:{etb:[choose([{label:'Crear una Rata 1/1 que no puede bloquear',score:6,ops:[tok('b2t_rat_nb')]},{label:'Sacrificar otra criatura: adivina 2 y roba una carta',need:'creatureOther',score:2,ops:[tgt('own',[T('sacT'),T('scry',{n:2,then:[{k:'draw',n:1}]})],{notSelf:true})]},{label:'Tus criaturas ganan amenaza',score:3,ops:[{k:'pump',w:'own',p:0,t:0,kw:['menace']}]}])]},
b2_negro_13:{etb:[{k:'mill',n:2,w:'opp'}],dies:[tgt('opp',[{k:'pump',w:'t',p:-1,t:-1}],{optional:true})]},
b2_negro_14:{b2:{static:{selfPower:{f:{sub:'Rata'},excludeSelf:true}},graveAttack:{sub:'Rata',minGrave:7}}},
b2_negro_15:{kw:['flying'],b2:{on:[{when:'eachEnd',ifDied:true,ops:[T('food')]}],abilities:[{label:'2B, sacrificar otra criatura o artefacto: +2/+2',cost:'2B',sac:{f:'artifact_creature'},ops:[{k:'pump',w:'self',p:2,t:2}]}]}},
b2_negro_16:{kw:['defender','menace'],b2:{static:{counterCanAttack:true},abilities:[{label:'5B: dos contadores +1/+1',cost:'5B',ops:[{k:'ctr',n:2,w:'self'}]}]}},
b2_negro_17:{kw:['lifelink'],etb:[tgt('own',[{k:'ctr',n:-1,w:'t'}])]},
b2_negro_18:{kw:['flying','trample'],b2:{add:{sac:'creature'}},etb:[{k:'edict'}]},
b2_negro_19:{kw:['flying'],b2:{on:[{when:'yourEnd',ifLeft:true,ops:[{k:'lose',n:3,w:'opp'}]}]}},
b2_negro_20:{tg:{s:'c',nonartifact:true},fx:[{k:'destroy',w:'t'}]},
b2_negro_21:{fx:[T('exileDyingOpp'),{k:'pump',w:'all',p:-2,t:-2}]},
b2_negro_22:{b2:{on:[{when:'anyDies',once:true,ops:[{k:'draw',n:1}]}]}},
b2_negro_23:{b2:{static:{grantKw:{f:{sub:'Rata'},kw:['menace']}},abilities:[{label:'1B, girar: crea una Rata 1/1',cost:'1B',tap:true,ops:[tok('b2t_rat')]},{label:'2BB, girar, sacrificar tres Ratas: gana el control de una criatura',cost:'2BB',tap:true,sac:{f:{sub:'Rata'},n:3},target:'opp',ops:[T('steal')]}]}},
b2_negro_24:{b2:{on:[{when:'allyEnter',f:{sub:'Rata'},ops:[T('exileGraveCard',{optional:true})]},{when:'yourCombat',ops:[tok('b2t_rat_nb')]}]}},
b2_negro_25:{b2:{static:{ratFear:true},abilities:[{label:'Girar, sacrificar una Rata: crea tantas Ratas como controles',cost:'',tap:true,sac:{f:{sub:'Rata'},n:1},ops:[{k:'token',id:'b2t_rat',n:{count:{sub:'Rata'}}}]}]}},
b2_negro_26:{kw:['flying'],b2:{on:[{when:'oppEnd',ops:[T('keepTwo')]}]}},
b2_negro_27:{kw:['flying','trample'],b2:{add:{sac:'creature'}}},
b2_negro_28:{kw:['flying'],b2:{on:[{when:'eachCombat',ops:[T('oppSacForCounter')]}]}},
b2_negro_29:{atk:[T('reanimOpp')],b2:{abilities:[{zone:'grave',sorcery:true,exileSelf:true,label:'6BB, exiliarla: crea una copia con prisa que debe atacar',cost:'6BB',ops:[T('copyToken',{w:'self',haste:true,sacEnd:true,mustAttack:true})]}]}},
b2_negro_30:{kw:['flying'],upkeep:[{k:'draw',n:1},{k:'lose',n:1}]},
b2_negro_31:{atk:[T('pumpTypeEot',{sub:'Rata',other:true,pX:{count:{sub:'Rata'}}})],b2:{on:[{when:'blocks',ops:[T('pumpTypeEot',{sub:'Rata',other:true,pX:{count:{sub:'Rata'}}})]},{when:'yourEnd',ops:[T('askMill4')]}]}},
b2_negro_32:{kw:['flying','trample'],b2:{abilities:[{label:'Pagar 2 vidas: vigilar 2',cost:'',payLife:2,ops:[T('surveil',{n:2})]}]}},

/* ═════ VERDE ═════ */
b2_verde_01:{b2:{abilities:[{zone:'grave',sorcery:true,exileSelf:true,label:'3GG, exiliarla: crea dos Osos 2/2',cost:'3GG',ops:[tok('b2t_bear',2)]}]}},
b2_verde_02:{kw:['flash'],etb:[tgt('own',[T('untap'),{k:'ctr',n:1,w:'t',if:'targetBear'}],{notSelf:true,optional:true,beneficial:true})]},
b2_verde_04:{b2:{mana:{colors:'V'},static:{graveBonus:{n:7,p:3,t:3}}}},
b2_verde_05:{kw:['trample'],etb:[{k:'draw',n:1}]},
b2_verde_07:{kw:['reach','trample'],b2:{bestow:{cost:'GG',label:'Otorgar · XGG: Aura sobre una criatura propia'}}},
b2_verde_08:{b2:{mana:{colors:'any',condTwo:true}}},
b2_verde_09:{tg:['own','opp'],fx:[T('bite')]},
b2_verde_10:{tg:'c',fx:[{k:'pump',w:'t',p:3,t:3}]},
b2_verde_11:{b2:{modes:[{label:'Destruir un artefacto',tg:'artifact',score:6,ops:[{k:'destroy',w:'t'}]},{label:'Destruir un encantamiento',tg:'enchantmentAny',score:6,ops:[{k:'destroy',w:'t'}]},{label:'Exiliar una carta de un cementerio',score:1,ops:[T('exileGraveCard')]}]}},
b2_verde_12:{kw:['reach','vigilance','trample'],col:{ward:{mana:2}},b2:{static:{uncounterable:true}}},
b2_verde_13:{b2:{discount:[{self:false,f:{type:'creature',minPower:4},n:2}]},atk:[T('pumpPower4')]},
b2_verde_14:{etb:[T('food',{n:{legendary:true}})],b2:{abilities:[{label:'2G, sacrificar una Comida: dos contadores +1/+1 y arrollar',cost:'2G',sac:{f:'food',n:1},ops:[{k:'ctr',n:2,w:'self'},{k:'pump',w:'self',p:0,t:0,kw:['trample']}]}]}},
b2_verde_15:{atk:[tgt('own',[T('setBase')],{filter:{sub:'Humano'},optional:true,beneficial:true})]},
b2_verde_16:{b2:{on:[{when:'countersOnOther',ops:[{k:'ctr',n:1,w:'self'}]}]}},
b2_verde_17:{kw:['reach'],b2:{hand:{cost:'GG',x:true,label:'Desde la mano · XGG, descartarla: X contadores sobre una criatura',tg:'c',beneficial:true,ops:[{k:'ctr',n:'X',w:'t'}]}}},
b2_verde_18:{b2:{abilities:[{label:'Pagar 3: un contador +1/+1',cost:'3',ops:[{k:'ctr',n:1,w:'self'}]}]}},
b2_verde_19:{fx:[T('cultivate')]},
b2_verde_20:{etb:[{k:'draw',n:1,if:'power4'}],b2:{static:{grantKw:{f:{},kw:['trample']}},on:[{when:'allyEnter',f:{minPower:4},ops:[{k:'draw',n:1}]}]}},
b2_verde_21:{tg:'c',col:{aura:'grasp'},b2:{aura:{base:{p:3,t:3}}},etb:[{k:'draw',n:1}]},
b2_verde_22:{fx:[{k:'draw',n:{withCounters:true}},T('grantCountered',{kw:['indestructible']})]},
b2_verde_23:{b2:{on:[{when:'allyEnter',f:{sub:'Oso'},ops:[choose([{label:'Dos contadores +1/+1 sobre un Oso propio',tg:{s:'own',f:{sub:'Oso'}},score:6,ops:[{k:'ctr',n:2,w:'t'}]},{label:'Un Oso propio lucha con una criatura rival',tg:{s:'own',f:{sub:'Oso'}},score:5,ops:[tgt('opp',[T('fightPair')],{keepTargets:true})]}])]}]}},
b2_verde_24:{etb:[tgt('grave',[{k:'raise'}],{filter:{noAbilities:true},optional:true})],atk:[tgt('grave',[{k:'raise'}],{filter:{noAbilities:true},optional:true})],b2:{static:{noAbilityBonus:true}}},
b2_verde_25:{kw:['trample'],b2:{static:{grantKw:{f:{},kw:['trample']}},on:[{when:'allyEnter',f:{nontoken:true},ops:[T('counterIt',{n:1}),T('hasteIt')]}]}},
b2_verde_26:{kw:['vigilance','trample'],etb:[T('destroyMv',{n:'X'})]},
b2_verde_27:{etb:[T('revealPut',{n:'X'})]},
b2_verde_28:{b2:{static:{extraCounterOthers:true},abilities:[{label:'Girar y retirar un contador: un contador sobre otra criatura propia',cost:'',tap:true,removeCounter:1,target:'own',beneficial:true,ops:[{k:'ctr',n:1,w:'t'}]}]}},
b2_verde_29:{kw:['trample'],b2:{on:[{when:'cast',any:true,ops:[{k:'ctr',n:1,w:'self'}]}]}},
b2_verde_30:{kw:['trample'],etb:[choose([{label:'Duplicar sus contadores +1/+1',score:5,ops:[T('doubleCounters')]},{label:'Luchar con una criatura rival',tg:'opp',score:6,ops:[T('fightSelf')]}])]},
b2_verde_31:{kw:['trample'],st:{anthem:{f:{sub:'Oso',other:true},p:2,t:2}},b2:{on:[{when:'yourCombat',ops:[tgt('own',[T('trampleCounter'),T('addType',{type:'Oso'}),{k:'draw',n:2,if:'threeBears'}],{optional:true,beneficial:true,after:[{k:'draw',n:2,if:'threeBears'}]})]}]}},
b2_verde_32:{upkeep:[T('doubleCounters')],b2:{static:{trampleWhileCounters:10}}},

/* ═════ AZUL ═════ */
b2_azul_01:{etb:[T('scry',{n:2})]},
b2_azul_02:{b2:{mana:{colors:'C',for:{spellTypes:['instant','sorcery']}}}},
b2_azul_03:{b2:{discount:[{ifControl:'Mago',n:1}]},etb:[tgt('opp',[{k:'bounce',w:'t'}])]},
b2_azul_04:{kw:['flying'],etb:[T('amass',{n:1,type:'Zombi'})]},
b2_azul_05:{kw:['flying'],etb:[T('scry',{n:2})]},
b2_azul_06:{kw:['flash','flying'],etb:[tgt('opp',[{k:'pump',w:'t',p:-2,t:0}])]},
b2_azul_07:{kw:['flash','flying'],etb:[tgt('c',[T('tapOrUntap')])]},
b2_azul_08:{kw:['flying'],etb:[{k:'draw',n:1}]},
b2_azul_09:{fx:[T('scry',{n:1,then:[{k:'draw',n:1}]})]},
b2_azul_10:{tg:'nonland',fx:[{k:'bounce',w:'t'},{k:'draw',n:1,if:'kicked'}],b2:{kicker:{cost:'1U',label:'Estímulo 1U: roba una carta'}}},
b2_azul_11:{col:{counter:'creature'},fx:[T('counterNoop')]},
b2_azul_12:{b2:{on:[{when:'cast',f:{type:['instant','sorcery']},ops:[tok('b2t_bird_illusion')]}]}},
b2_azul_13:{kw:['flash'],etb:[tgt('opp',[T('blankEot')])]},
b2_azul_14:{b2:{static:{noMaxHand:true},abilities:[{level:2,label:'Nivel 2 · 2U: roba dos cartas',cost:'2U',sorcery:true,ops:[T('level',{n:2}),{k:'draw',n:2}]},{level:3,label:'Nivel 3 · 4U: cada robo pone un contador +1/+1',cost:'4U',sorcery:true,ops:[T('level',{n:3})]}],on:[{when:'draw',ops:[T('classDraw')]}]}},
b2_azul_15:{kw:['flash','flying'],b2:{on:[{when:'secondDraw',ops:[{k:'ctr',n:1,w:'self'}]}]}},
b2_azul_16:{kw:['flying'],b2:{on:[{when:'cast',oppTurn:true,ops:[T('surveil',{n:2})]}]}},
b2_azul_17:{kw:['flying'],b2:{static:{hexproofUntapped:true,flashIfFaerie:true}}},
b2_azul_18:{kw:['flying'],b2:{adventure:{cost:'2U',label:'Aventura · 2U: contrarresta un hechizo de valor 3 o menos',counter:true,maxMv:3,ops:[]}}},
b2_azul_19:{kw:['flying','vigilance'],b2:{adventure:{cost:'1U',label:'Aventura · 1U: muele cuatro y toma un instantáneo, conjuro o Hada',ops:[T('millTake',{n:4,f:{or:[{type:['instant','sorcery']},{sub:'Hada'}]}})]}}},
b2_azul_20:{col:{counter:'any'},fx:[T('counterNoop')],b2:{discount:[{ifControl:'Mago',n:1}]}},
b2_azul_21:{b2:{static:{flyerAnthem:true}}},
b2_azul_22:{fx:[T('tapPlayer')]},
b2_azul_23:{b2:{static:{wizardEcho:true}}},
b2_azul_24:{etb:[choose([{label:'Crear un Ave blanca 1/1 con vuelo',score:5,ops:[tok('b2t_bird')]},{label:'Devolver otro permanente que no sea tierra a la mano',tg:{s:'nonland',oppOnly:true},score:6,ops:[{k:'bounce',w:'t'}]},{label:'Robar una carta',score:4,ops:[{k:'draw',n:1}]}])]},
b2_azul_25:{b2:{on:[{when:'cast',f:{type:['instant','sorcery']},ops:[{k:'draw',n:1}]}]}},
b2_azul_26:{kw:['flash','flying'],b2:{on:[{when:'secondDraw',opp:true,ops:[{k:'draw',n:1}]}],abilities:[{label:'3U: cada jugador roba una carta',cost:'3U',ops:[{k:'draw',n:1},T('oppDraw')]}]}},
b2_azul_27:{kw:['flying'],b2:{on:[{when:'attackWith',f:{sub:'Hada'},ops:[T('lootCounter')]}]}},
b2_azul_28:{etb:[{k:'draw',n:'X'}],b2:{on:[{when:'cast',f:{color:'M'},ops:[tgt({s:'nonland',oppOnly:true},[{k:'tap',w:'t'}],{optional:true})]}]}},
b2_azul_29:{kw:['flying'],col:{ward:{mana:2}},b2:{static:{copyFaerieWizard:true}}},
b2_azul_30:{etb:[T('copyNext',{maxMv:2})],b2:{kicker:{cost:'4U',label:'Coste adicional 4U: dos copias'}}},
b2_azul_31:{kw:['flash','flying'],b2:{static:{onlyBlockFlyers:true},adventure:{cost:'1U',label:'Aventura · 1U: devuelve un permanente rival que no sea tierra',tg:{s:'nonland',oppOnly:true},ops:[{k:'bounce',w:'t'}]}}},
b2_azul_32:{kw:['vigilance'],onCast:{ops:[{k:'pump',w:'self',p:1,t:1}]},b2:{abilities:[{label:'Girar: roba y después descarta',cost:'',tap:true,ops:[T('loot')]},{label:'2, girar: copia tu próximo instantáneo o conjuro de este turno',cost:'2',tap:true,cond:'power3',ops:[T('copyNext',{maxMv:99})]}]}}
};
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
