// Canonical service destinations. Article bodies stay out of the public app bundle.
export const SERVICE_PUBLISHED_DATE='2026-12-04';
const models=[
 ['ps5','PlayStation 5','Sony','PlayStation','/consoles/sony/','ps5','HDMI, démarrage et ventilation','ps5-bruit-ventilateur-nettoyage','ps5-installer-ssd-m2'],
 ['switch-2','Nintendo Switch 2','Nintendo','Nintendo','/consoles/nintendo/','switch-2','charge, station et commandes'],
 ['xbox-series','Xbox Series X et S','Microsoft','Xbox','/consoles/microsoft/','xbox-series','image, démarrage et ventilation','xbox-series-x-aucun-signal-hdmi','xbox-series-s-surchauffe'],
 ['ps4','PlayStation 4','Sony','PlayStation','/consoles/sony/','ps4','lecture des disques, démarrage et chauffe','ps4-disque-non-reconnu','ps4-ejecter-disque-manuellement','ps4-remplacer-disque-dur'],
 ['switch','Nintendo Switch','Nintendo','Nintendo','/consoles/nintendo/','switch','charge, image et lecture des jeux','switch-ne-sallume-plus','switch-oled-pas-image-tv','switch-carte-jeu-non-reconnue'],
 ['xbox-one','Xbox One','Microsoft','Xbox','/consoles/microsoft/','xbox-one','alimentation, HDMI et lecture','xbox-one-alimentation-demarrage','xbox-one-s-ejecter-disque-manuellement'],
];
export const servicePages=Object.freeze(models.map(([modelId,model,brand,family,parent,slug,topics,...guides])=>Object.freeze({modelId,model,brand,family,parent,pathname:parent+slug+'/',filename:(parent+slug+'/index.html').slice(1),title:`Réparation ${model} au Kremlin-Bicêtre`,description:`${model} : ${topics}. Vérifications utiles et diagnostic chez Réparapid · Maxxi Games au Kremlin-Bicêtre, avec devis avant intervention.`,guideSlugs:Object.freeze(guides),publishedAt:SERVICE_PUBLISHED_DATE})));
export function serviceForGuide(guide){
 if(!['Nintendo','PlayStation','Xbox'].includes(guide.family))return undefined;
 const slug=guide.slug;
 const id=/^ps5-|^dualsense-/.test(slug)?'ps5':/^ps4-|^dualshock-4-/.test(slug)?'ps4':/^switch-2-/.test(slug)?'switch-2':/^switch-|^joy-con-/.test(slug)?'switch':/^xbox-series-/.test(slug)?'xbox-series':/^xbox-one-/.test(slug)?'xbox-one':undefined;
 return servicePages.find(p=>p.modelId===id);
}
