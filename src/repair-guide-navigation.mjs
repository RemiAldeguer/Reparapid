// Shared by rendered navigation and the tracking allowlist. No article text or
// visitor-provided fragment becomes part of this public navigation metadata.
export const guideMainId='rp-main';
export const guideSections=Object.freeze([
  ['comprendre','Comprendre la panne'],['symptomes','Les symptômes'],['materiel','Le matériel utile'],
  ['etapes','Les étapes'],['verifications','Vérifier le résultat'],['arreter','Quand s’arrêter'],
  ['exemples','Exemples concrets'],['questions','Questions fréquentes'],['sources','Sources et documentation'],
].map(([id,label])=>Object.freeze({id,label})));
export const guideFamilies=Object.freeze(Object.fromEntries(Object.entries({
  PlayStation:{brand:'Sony',label:'PlayStation',deviceType:'console'},
  Nintendo:{brand:'Nintendo',label:'Nintendo',deviceType:'console'},
  Xbox:{brand:'Microsoft',label:'Xbox',deviceType:'console'},
  Sega:{brand:'Sega',label:'Consoles Sega',deviceType:'console'},
  'Steam Deck':{brand:'Valve',label:'Steam Deck',deviceType:'console'},
  iPhone:{brand:'Apple',label:'iPhone',deviceType:'smartphone'},
  'Samsung Galaxy':{brand:'Samsung',label:'Samsung Galaxy',deviceType:'smartphone'},
  'Google Pixel':{brand:'Google',label:'Google Pixel',deviceType:'smartphone'},
  Xiaomi:{brand:'Xiaomi',label:'Xiaomi · Redmi · Poco',deviceType:'smartphone'},
  Motorola:{brand:'Motorola',label:'Motorola',deviceType:'smartphone'},
}).map(([family,value])=>[family,Object.freeze(value)])));
export const guideFamilyId=family=>family.toLowerCase().replaceAll(' ','-');
export function catalogGuideFamilies(collection){
  return Object.keys(guideFamilies).filter(family=>!collection||guideFamilies[family].deviceType===(collection==='smartphones'?'smartphone':'console'));
}
export function guidePageAnchorIds(page){
  return [guideMainId,...(page.slug?guideSections.map(section=>section.id):catalogGuideFamilies(page.collection).map(guideFamilyId))];
}
