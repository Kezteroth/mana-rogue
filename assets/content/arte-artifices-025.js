/* Solo presentación: perfiles y sobres C2/C3/C4. No altera cartas, mazos ni probabilidades. */
(function(MR){'use strict';
const art={"version":"0.2.25","characters":{"ironman":{"img":"art/portraits/ironman.jpg"},"ultron":{"img":"art/portraits/ultron.jpg"},"davinci":{"img":"art/portraits/davinci.png"}},"packs":{"c2":{"img":"art/packs/c2.webp","coverImage":"art/packs/c2.webp"},"c3":{"img":"art/packs/c3.webp","coverImage":"art/packs/c3.webp"},"c4":{"img":"art/packs/c4.webp","coverImage":"art/packs/c4.webp"}},"cover_references":{"c2":["Darksteel Angel","Improvisation Capstone"],"c3":["Chrome Dome","Vibranium Mining Mech"],"c4":["Leonardo da Vinci"]},"profile_sources":{"ironman":"Imagen aportada por el usuario; sin modificar.","ultron":"Imagen aportada por el usuario; sin modificar.","davinci":"Avatar generado y aprobado previamente."}};
for(const [id,p] of Object.entries(art.characters)){
 if(!MR.CHARACTERS[id])throw new Error('Personaje sin registro: '+id);
 Object.assign(MR.CHARACTERS[id],p);delete MR.CHARACTERS[id].avatarPending;
}
for(const [id,p] of Object.entries(art.packs)){
 if(!MR.PACKS[id])throw new Error('Sobre sin registro: '+id);
 Object.assign(MR.PACKS[id],p);
}
MR.ARTIFICES_ART=art;
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
