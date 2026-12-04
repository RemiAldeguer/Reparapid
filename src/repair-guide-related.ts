import type {RepairGuide} from './repair-guides-types';

type GuideIdentity=Pick<RepairGuide,'slug'|'family'|'model'>;
// Slugs encode the device followed by the actual operation or symptom. Keep
// variants (11 Pro, 12 mini, Series X/S, left/right Joy-Con) in the model key.
const subjectStart=/-(?:bruit|disque|ecran|carte|jeu|jeux|ne|pas|joystick|remplacement|remplacer|circle|bouton|boutons|alimentation|aucun|surchauffe|voyants|bloque|bloquee|sauvegarde|manuellement|installer|ejecter|module|embouts|port|piles|pile|charge|recharge|autonomie|microphone|ecouteur|face-id|camera|commande|usb|wifi|connexion|redemarrage|alerte|humidite|haut-parleur|s-pen|stockage|son|barre)(?:-|$)/;
const normalized=(value:string)=>value.normalize('NFKC').toLocaleLowerCase('fr').replace(/\s+/g,' ').trim();
function modelKey(guide:GuideIdentity){
 const index=guide.slug.search(subjectStart);
 return index>0?guide.slug.slice(0,index):normalized(guide.model);
}
const storageTopic=/(?:^|-)(?:stockage|ssd|microsd|memoire|sauvegarde|donnees|disque-dur)(?:-|$)/;
const opticalTopic=/(?:^|-)(?:jeu|jeux|cartouche|lecture|disque(?!-dur(?:-|$)))(?:-|$)/;
const accessory=/(?:joy-con|dualshock|dualsense|controller|manette|wii-remote|wii-u-gamepad|vmu|barre-capteur)/;
function compatible(a:GuideIdentity,b:GuideIdentity){
 if(accessory.test(a.slug)!==accessory.test(b.slug))return false;
 const aStorage=storageTopic.test(a.slug),bStorage=storageTopic.test(b.slug);
 const aOptical=opticalTopic.test(a.slug),bOptical=opticalTopic.test(b.slug);
 return !((aStorage&&!aOptical&&bOptical&&!bStorage)||(bStorage&&!bOptical&&aOptical&&!aStorage));
}
const topics=[
 /(?:^|-)(?:charge|recharge|alimentation|usb|batterie|piles?|autonomie)(?:-|$)/,
 /(?:^|-)(?:ecran|image|video|hdmi|tactile|vitre)(?:-|$)/,
 /(?:^|-)(?:boutons?|joystick|sticks?|manette|controleur|drift|circle|pad|zl|zr|l1|r1|volume|commande|pointeur|pen)(?:-|$)/,
 storageTopic,
 /(?:^|-)(?:wifi|connexion|transfert|bluetooth)(?:-|$)/,
 /(?:^|-)(?:son|haut-parleur|microphone|ecouteur)(?:-|$)/,
 /(?:^|-)(?:camera|photos)(?:-|$)/,
 /(?:^|-)(?:surchauffe|ventilateur|bruit|nettoyage|poussiere)(?:-|$)/,
 /(?:^|-)(?:demarre|demarrage|sallume|bloquee?|redemarrage|voyants?)(?:-|$)/,
 opticalTopic,
];

/** Same-model reading first, then related symptoms, with a circular stable tie-break. */
export function relatedRepairGuides<T extends GuideIdentity>(guide:T,catalog:readonly T[],limit=3):T[]{
 if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError('Nombre de guides liés invalide.');
 const seen=new Set<string>();
 const family=catalog.filter(item=>{
  if(item.family!==guide.family||seen.has(item.slug))return false;
  seen.add(item.slug);return true;
 });
 const current=family.findIndex(item=>item.slug===guide.slug),key=modelKey(guide);
 const subjects=topics.filter(topic=>topic.test(guide.slug));
 return family.map((item,index)=>({item,sameModel:modelKey(item)===key?1:0,
  topic:subjects.filter(subject=>subject.test(item.slug)).length,
  distance:current<0?index:(index-current+family.length)%family.length}))
  .filter(({item})=>item.slug!==guide.slug&&compatible(guide,item))
  .sort((a,b)=>b.sameModel-a.sameModel||b.topic-a.topic||a.distance-b.distance)
  .slice(0,limit).map(({item})=>item);
}
