/* Recuperar Metalwork Colossus es una acción del cementerio, no un lanzamiento. */
(function(MR){'use strict';const AI=MR.AI,B=AI.next,A=AI.apply;
AI.next=function(g,pl){const a=B.call(this,g,pl);if(a&&['attack','end'].includes(a.type))for(const c of g.P(pl).grave){const acts=g.b2GraveAbilities(pl,c.uid);const x=acts.find(x=>x.a.need24==='twoArtifacts');if(x)return {type:'cpGrave',uid:c.uid,k:x.k};}return a;};
AI.apply=function(g,pl,a){return a.type==='cpGrave'?g.b2UseGrave(pl,a.uid,a.k):A.call(this,g,pl,a);};
})(typeof module==='object'&&module.exports?require('./ns.js'):window.MR);
