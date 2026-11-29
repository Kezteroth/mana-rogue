/* Sobre de personaje C1 (Dr Doom, carta de personaje c1_024): reglas de las 100 cartas por rulesKey.
 * Vocabulario: GUIA-INCORPORACION.md §23-26 y las cabeceras de js/engine-mecanicas.js, js/engine-efectos.js y
 * js/engine-avanzado.js. Las aproximaciones están listadas en C1-ESTADO.md. */
(function(MR){'use strict';
const {T,tgt,tok,tr,choose}=MR.reglas;
const tk=(id,n,o)=>T('tokens',Object.assign({id,n:n==null?1:n},o||{}));
const on=(when,ops,o)=>Object.assign({when,ops},o||{});
const gain=n=>({k:'gain',n:n||1}),drain=n=>({k:'drain',n:n||1}),draw=n=>({k:'draw',n:n||1});
const ctrSelf=n=>({k:'ctr',n:n||1,w:'self'}),dmgOpp=n=>({k:'dmg',n,w:'opp'}),lose=n=>({k:'lose',n,w:'opp'});
const V='c1t_villain',villain=(n,o)=>tk(V,n,o),connive=w=>T('connive',w?{w}:{});
const VIL={sub:'Villano'},IS={type:['instant','sorcery']};
const dc=cost=>({discardCast:{cost}});
const basicSearch={cost:'2',label:'Desde la mano · 2, descartarla: busca una tierra básica',ops:[T('searchToHand',{f:{basic:true}})]};
const sacOrDiscard=then=>choose([{label:'Sacrificar un artefacto',tg:'ownPerm',score:4,ops:[tgt('ownPerm',[T('sacT')].concat(then),{filter:{type:'artifact'}})]},{label:'Descartar una carta que no sea tierra',score:5,ops:[T('discardOwn',{f:{notType:'land'},then})]}],{optional:true});

/* ── fichas de C1 con tipos de artefacto (las simples se definen solas desde C1-FICHAS.txt) ── */
const ficha=(id,name,p,t,extra)=>{const d=MR.add.card(id,name,'creature','',Object.assign({r:0,token:true,g:'◇',el:'',p,t,kw:[],cardTypes:['artifact','creature'],types:['Robot','Villano'],sub:'Robot'},extra||{}));Object.assign(d,{set:'C1',imageKey:'c1/tokens/'+id,faceImage:'art/cards/c1/tokens/'+id+'.svg',img:'art/cards/c1/tokens/'+id+'.svg',faceKind:'placeholder'});return d;};
ficha('c1t_robot03','Ficha C1-Robot-03',3,3,{tx:'Artefacto criatura — Robot Villano.'});
ficha('c1t_robot','Robot',2,2,{tx:'Artefacto criatura — Robot Villano.'});

MR.C1_RULES={
  c1_001:{kw:['menace','trample'],mech:dc('4R')},
  c1_002:{dies:[villain()]},
  c1_003:{mech:{abilities:[{label:'3, girar: crea un Villano girado (2 criaturas en tu cementerio)',cost:'3',tap:true,ifCond:'twoCreaturesGrave',ops:[villain(1,{tapped:true})]}]}},
  c1_004:{mech:{saga:[[villain(2)],[T('dmgEach',{n:2,f:{notSub:'Villano'}}),dmgOpp(2)],[tk('ct_treasure',{count:{sub:'Villano'}})]]}},
  c1_005:{mech:{reduce:[{f:VIL,n:1}],on:[on('allyEnter',[connive('it')],{f:VIL,once:true})]}},
  c1_006:{mech:{discount:[{per:'deathsTurn',n:1}],exileAfterResolve:true},fx:[T('discardHandDraw',{n:8}),dmgOpp(8)]},
  c1_007:{etb:[sacOrDiscard([tgt('any',[{k:'dmg',n:2,w:'t'}])])],mech:{abilities:[{label:'3, girar y sacrificar un artefacto o descartar: 2 daños',cost:'3',tap:true,ops:[sacOrDiscard([tgt('any',[{k:'dmg',n:2,w:'t'}])])]}]}},
  c1_008:{mech:{on:[on('castFromGrave',[tgt('any',[{k:'dmg',n:2,w:'t'}])])]}},
  c1_009:{kw:['trample'],etb:[T('reanimate',{f:{maxMv:3},mustAttack:true})],mech:dc('BR')},
  c1_010:{b1:{copyAsEnter:{types:['creature'],own:true}},mech:dc('2U')},
  c1_011:{kw:['lifelink'],mech:{on:[on('gainLife',[T('ctrEach',{f:VIL})])]}},
  c1_012:{mech:{abilities:[{label:'2, girar: roba, descarta y crea un Tesoro',cost:'2',tap:true,ops:[T('drawDiscard',{then:[tr(1)]})]}]}},
  c1_013:{dies:[tr(1)]},
  c1_014:{mech:{on:[on('secondDraw',[villain(),T('plan')])],plan:{at:7,ops:[T('mindslave')]}}},
  c1_015:{mech:{on:[on('youAttack',[T('rummage')]),on('discard',[dmgOpp(2)],{level:2})],abilities:[
    {level:2,label:'Nivel 2 · 1R: cada descarte hace 2 daños a cada oponente',cost:'1R',sorcery:true,ops:[T('level',{n:2})]},
    {level:3,label:'Nivel 3 · 1R: busca cualquier carta y descarta una al azar',cost:'1R',sorcery:true,ops:[T('level',{n:3}),T('searchToHand',{then:[T('discardRandom')]})]}]}},
  c1_016:{etb:[villain()],mech:{on:[on('creatureDies',[dmgOpp(1),gain(1)],{f:VIL})]}},
  c1_017:{mech:{on:[on('attackWith',[villain()],{f:{sub:'Villano',nontoken:true}})]}},
  c1_018:{kw:['deathtouch'],mech:{on:[on('allyEnter',[ctrSelf(1),dmgOpp(2)],{f:VIL,once:true})]}},
  c1_019:{mech:{abilities:[{label:'2, girar: roba, descarta y crea un Tesoro',cost:'2',tap:true,ops:[T('drawDiscard',{then:[tr(1)]})]}]}},
  c1_020:{col:{counter:'any'},fx:[T('counterNoop')],mech:{hand:basicSearch}},
  c1_021:{mech:{static:{graveBonus:{n:8,p:4,t:3},selfKwIf:[{kw:'hexproof',f:{sub:'Villano',creature:true}}]}}},
  c1_022:{kw:['flash'],mech:{on:[on('attacks',[connive()])]}},
  c1_023:{etb:[tk('c1t_robot03',2)],mech:{static:{selfKwIf:[{kw:'indestructible',f:{or:[{type:'artifact',creature:true},{sub:'Plan'}]}}]},on:[on('yourEnd',[draw(1),{k:'lose',n:1}])]}},
  c1_024:{mech:{on:[on('discard',[lose(2)],{f:{type:'land'},batch:true}),on('yourCombat',[tgt('own',[{k:'pump',w:'t',p:0,t:0,kw:['menace']},connive('t')],{filter:VIL,beneficial:true})])]}},
  c1_025:{mech:{static:{anthems:[{f:VIL,other:true,p:2,t:2}],handMax:8},on:[on('yourEnd',[T('drawUpTo',{n:8})])]}},
  c1_026:{tg:{s:'c',f:{notColor:'N'}},fx:[{k:'destroy',w:'t'}]},
  c1_027:{mech:{on:[on('allyEnter',[drain(1),T('plan')],{f:VIL})],plan:{at:5,ops:[T('castFreeFrom',{from:'oppTop',n:5,max:2})]}}},
  c1_028:{etb:[tgt('opp',[{k:'destroy',w:'t'}],{filter:{maxPower:3},optional:true})],mech:{hand:{cost:'1BB',label:'Ninjutsu · 1BB: devuelve un atacante no bloqueado y entra girada y atacando',noDiscard:true,cond:'unblockedAttacker',ops:[T('ninjutsu')]}}},
  c1_029:{fx:[villain(1)],mech:{on:[on('commanderGrave',[T('payOptional',{cost:'1B',label:'Devolver a la mano',then:[T('selfToHand')]})])]}},
  c1_030:{mech:{on:[on('discard',[tgt('any',[{k:'dmg',n:1,w:'t'}]),gain(1)])]}},
  c1_031:{kw:['flying'],mech:{on:[on('allyEnter',[ctrSelf(1)],{f:VIL,once:true})]}},
  c1_032:{kw:['flash','unblockable']},
  c1_033:{mech:{on:[on('connives',[T('ctrIt',{n:1}),T('plan')])],plan:{at:6,ops:[T('castFreeFrom',{from:'ownTop',n:4,max:99,restToHand:true})]}}},
  c1_034:{kw:['flying','menace'],mech:Object.assign(dc('3BB'),{on:[on('yourCombat',[T('discardOwn',{optional:true,then:[{k:'discard',n:1}]})])]})},
  c1_035:{kw:['flying'],mech:{on:[on('discard',[tgt('own',[{k:'ctr',n:1,w:'t'}],{filter:{sub:'Trasgo'},beneficial:true})],{f:{notType:'land'}}),on('discard',[tk('ct_treasure',1,{tapped:true})],{f:{type:'land'}})]}},
  c1_036:{kw:['flying','deathtouch'],mech:{on:[on('attacks',[T('discardOwn',{then:[T('drawPerDiscards')],always:true})])]}},
  c1_037:{mech:{on:[on('attacks',[T('payOptional',{cost:'3B',label:'Reanimar atacando con finalidad',then:[T('reanimate',{finality:true,attacking:true})]})])]}},
  c1_038:{mech:{on:[on('attacks',[T('castGraveFiltered')])]}},
  c1_039:{kw:['flying','haste'],mech:{on:[on('discard',[{k:'pump',w:'self',p:2,t:0}])]}},
  c1_040:{mech:{on:[on('permEnter',[dmgOpp(1)],{other:true,f:{or:[{sub:'Villano'},{type:'artifact'}]}})]}},
  c1_041:{etb:[villain(1,{tapped:true,if:'twoCreaturesGrave'}),{k:'mill',n:2,if:'notTwoCreaturesGrave'}]},
  c1_042:{mech:{abilities:[{label:'Descartar una carta: +1/+0 y amenaza hasta fin de turno',cost:'',sorcery:true,discard:1,ops:[T('discardOwn',{then:[{k:'pump',w:'self',p:1,t:0,kw:['menace']}]})]}]}},
  c1_043:{kw:['flying'],mech:{on:[on('connives',[T('ctrEach',{f:VIL})])]}},
  c1_044:{kw:['flying'],etb:[T('suspendTop',{n:2})],mech:{on:[on('attacks',[T('suspendTop',{n:2})])]}},
  c1_045:{mech:{on:[on('attacks',[connive()]),on('secondDraw',[drain(1)])]}},
  c1_046:{kw:['trample'],hit:[T('oppSacArtifactTreasure')],mech:{on:[on('attacks',[{k:'pump',w:'self',p:{oppArtifacts:true},t:0}])]}},
  c1_047:{kw:['menace'],mech:{on:[on('sacrifice',[tr(2)],{f:{type:'creature'},once:true})]}},
  c1_048:{kw:['lifelink'],mech:{abilities:[{label:'2B, sacrificar un artefacto o criatura: roba una carta',cost:'2B',sac:{f:'artifact_creature',n:1},ops:[draw(1)]}]}},
  c1_049:{kw:['reach'],mech:{hand:basicSearch}},
  c1_050:{mech:{static:{conniveExtraDraw:true},on:[on('yourCombat',[tgt('own',[connive('t')],{beneficial:true})])]}},
  c1_051:{kw:['haste'],mech:{on:[on('attacks',[T('copyAttacking',{n:{discardsTurn:true},exileAtEnd:true})])]}},
  c1_052:{dies:[draw(1)],mech:{static:{selfPower:{f:{sub:'Ilusión'},excludeSelf:true}}}},
  c1_053:{mech:{on:[on('abilityTarget',[draw(1)],{once:true})]}},
  c1_054:{mech:{on:[on('attacks',[tgt('own',[T('copyAttacking',{w:'t',types:['Ilusión']})],{filter:VIL,notSelf:true,beneficial:true})]),on('allyHitPlayer',[draw(1)],{f:VIL,group:true})]}},
  c1_055:{etb:[tgt('c',[T('stealEot',{type:'Villano'})])],mech:{mana:{colors:'any'}}},
  c1_056:{kw:['flying','lifelink'],mech:{static:{anthems:[{opp:true,p:-1,t:-1}]},abilities:[{label:'Pagar 3 vidas (tu turno): confabula',cost:'',payLife:3,myTurn:true,ops:[connive()]}]}},
  c1_057:{kw:['flying'],mech:{on:[on('secondDraw',[T('edictNontoken')])]}},
  c1_058:{mech:{on:[on('cast',[villain()],{f:VIL})]}},
  c1_059:{etb:[connive()],mech:{on:[on('secondDraw',[villain()])]}},
  c1_060:{etb:[T('exileGraveThen',{optional:true,always:[tgt('own',[connive('t')],{beneficial:true})]})]},
  c1_061:{kw:['lifelink'],mech:{abilities:[{label:'3B: 1 daño a cada oponente',cost:'3B',ops:[dmgOpp(1)]}]}},
  c1_062:{tg:'c',mech:{add:[{sac:'creature',orDiscard:true}]},fx:[{k:'destroy',w:'t'},T('dmgController',{n:2})]},
  c1_063:{dies:[villain()],mech:{on:[on('creatureDies',[villain()],{any:true,other:true,nontoken:true})]}},
  c1_064:{etb:[tgt('own',[connive('t')],{beneficial:true})]},
  c1_065:{mech:{static:{miracle0:true}}},
  c1_066:{etb:[T('tokensLinked',{id:'c1t_illusion',n:{nontokenVillains:true}})]},
  c1_067:{mech:{on:[on('yourEnd',[tk('c1t_illusion',1,{if:'discardedThisTurn'})])]}},
  c1_068:{kw:['flying','vigilance'],mech:{on:[on('attacks',[{k:'mill',n:1}])]}},
  c1_069:{kw:['deathtouch'],mech:{abilities:[
    {label:'2 (entró este turno): cada oponente descarta y un contador +1/+1 · una vez',cost:'2',ifCond:'enteredThisTurn',oncePerObject:true,objKey:'mejora',ops:[{k:'discard',n:1},ctrSelf(1)]},
    {label:'4B: cada oponente descarta y un contador +1/+1 · una vez',cost:'4B',ifCond:'notEnteredThisTurn',oncePerObject:true,objKey:'mejora',ops:[{k:'discard',n:1},ctrSelf(1)]}]}},
  c1_070:{kw:['unblockable'],hit:[connive()],mech:{abilities:[{label:'1UBR: transforma esta carta en su cara B',cost:'1UBR',sorcery:true,ops:[T('transform')]}]},
    back:{kw:['flying','menace'],tx:'Vuelo y amenaza. Tus hechizos lanzados desde el cementerio cuestan dos menos. Puedes lanzar tus cartas que no sean tierra descartadas este turno desde el cementerio.',mech:{static:{graveSpellDiscount:2,graveCastAll:true}}}},
  c1_071:{tapped:true,mech:{loseIfFromGrave:2,landFromGrave:true}},
  c1_072:{fx:[T('reanimate',{counters:1})],mech:dc('3B')},
  c1_073:{kw:['menace'],mech:{on:[on('allyEnter',[connive()],{f:VIL})]}},
  c1_074:{kw:['haste'],mech:dc('2R')},
  c1_075:{kw:['unblockable'],col:{ward:{mana:2}},mech:{on:[on('secondDraw',[tok('c1t_ape')])]}},
  c1_076:{etb:[connive()]},
  c1_077:{kw:['menace'],mech:{hand:basicSearch,on:[on('secondDraw',[tgt('c',[{k:'ctr',n:1,w:'t'}],{beneficial:true})])]}},
  c1_078:{mech:{abilities:[{label:'Pagar 2 vidas (tu turno, una vez): la próxima habilidad de un artefacto tuyo se copia',cost:'',payLife:2,myTurn:true,oncePerTurn:true,ops:[T('copyArtifactAbility')]}]}},
  c1_079:{kw:['deathtouch'],mech:{on:[on('yourEnd',[tgt('own',[connive('t')],{beneficial:true,if:'creatureDiedTurn'})])]}},
  c1_080:{b1:{chooseType:'deckLand'},mech:{mana:[{colors:'C'},{colors:'any',for:{chosenType:true,creatureAbility:true}}]}},
  c1_081:{mech:{on:[on('firstMain',[T('rummage',{mandatory:true})]),on('castNotFromHand',[dmgOpp(1)]),on('landNotFromHand',[dmgOpp(1)])]}},
  c1_082:{kw:['flash','flying'],mech:dc('B')},
  c1_083:{dies:[drain(2)]},
  c1_084:{mech:{mana:[{colors:'C'},{colors:'MN',pain:true}]}},
  c1_085:{mech:{mana:[{colors:'C'},{colors:'NF',pain:true}]}},
  c1_086:{mech:{on:[on('firstMain',[tgt('c',[T('becomeCopyOf')],{optional:true,notSelf:true})])]}},
  c1_087:{mech:{static:{anthems:[{f:VIL,other:true,p:2,t:1}]},hand:{cost:'1B',label:'Desde la mano · 1B, descartarla: busca un encantamiento Plan',ops:[T('searchToHand',{f:{sub:'Plan'}})]}}},
  c1_088:{kw:['flying','haste'],mech:Object.assign(dc('3UR'),{static:{anthems:[{f:VIL,other:true,p:2,t:2,kw:['flying','haste']}]}})},
  c1_089:{kw:['flash'],mech:{on:[on('creatureDies',[T('heroReturn')],{f:VIL,nontoken:true})]}},
  c1_090:{etb:[T('graveToHand',{n:1,f:VIL})],mech:{reduce:[{f:VIL,n:1}]}},
  c1_091:{fx:[choose([{label:'Trabajo en equipo: gira criaturas con fuerza total 4 o más y reanima cualquier criatura',score:6,ops:[T('teamwork',{then:[T('reanimate')],else:[T('reanimate',{f:{maxMv:4}})]})]},{label:'Reanima una criatura de valor 4 o menos',score:4,ops:[T('reanimate',{f:{maxMv:4}})]}])]},
  c1_092:{kw:['flying','menace','trample'],etb:[tgt('opp',[{k:'dmg',n:3,w:'t'}],{optional:true})],mech:{abilities:[{zone:'grave',label:'Desde el cementerio · 7: vuelve con prisa (se exilia al final del turno)',cost:'7',sorcery:true,ops:[T('returnHasteExile')]}]}},
  c1_093:{mech:Object.assign(dc('2[NF]'),{on:[on('yourUpkeep',[T('discardOwn',{then:[tr(1)],always:true})])]})},
  c1_094:{kw:['flying'],mech:{on:[on('attacks',[connive()]),on('connives',[T('payOptional',{cost:'1',label:'Crear un Robot 2/2',then:[tok('c1t_robot')]})])]}},
  c1_095:{b1:{chooseType:'deckLand'},mech:{mana:[{colors:'C'},{colors:'any',for:{chosenType:true}}]}},
  c1_096:{kw:['menace'],mech:{on:[on('creatureDies',[ctrSelf(1),Object.assign(draw(1),{if:'itVillain'})],{any:true,other:true})]}},
  c1_097:{kw:['deathtouch'],etb:[{k:'mill',n:2}]},
  c1_098:{mech:{mana:[{colors:'C'},{colors:'any',for:{sub:'Villano',abilitySub:'Villano'}}],abilities:[{label:'3, girar: un Villano tuyo confabula',cost:'3',tap:true,sorcery:true,target:'own',beneficial:true,ops:[connive('t')]}]}},
  c1_099:{mech:{plan:{at:4,ops:[T('reanimate')]},abilities:[{label:'Gira un Villano tuyo: muele 1 y un contador de plan',cost:'',sorcery:true,ifCond:'untappedVillain',ops:[T('tapVillain',{then:[{k:'mill',n:1},T('plan')]})]}]}},
  c1_100:{kw:['flying'],mech:{on:[on('attacks',[T('pumpEach',{f:VIL,other:true,kw:['flying']})])]}},
};
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
