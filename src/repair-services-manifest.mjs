import {priceGridAmount, priceGridGroups, priceGridPage} from './price-grid-manifest.mjs';
import {blogArticles} from './blog-manifest.mjs';

// Canonical service destinations. Article bodies stay out of the public app bundle.
export const SERVICE_PUBLISHED_DATE = '2026-12-04';
export const POSTAL_REPAIR_UPDATED_DATE = '2026-12-06';
// Prix, dépôt au magasin et titres revus sur les pages par console, par marque et par téléphone.
export const LOCAL_REPAIR_UPDATED_DATE = '2026-12-21';
export const repairByMailSummary = 'RépaRapid répare vos consoles de jeux vidéo avec un service de prise en charge par envoi postal accessible partout en France. Envoyez votre console depuis chez vous, sans avoir besoin de vous déplacer au Kremlin-Bicêtre.';

const postalPath = '/reparation-console-envoi-postal/';
export const repairByMailPage = Object.freeze({
  pathname: postalPath,
  filename: postalPath.slice(1) + 'index.html',
  title: 'Réparation de console par envoi postal partout en France',
  description: 'Envoyez votre PlayStation, Xbox ou Nintendo Switch à RépaRapid · Maxxi Games. Demande en ligne, fiche d’envoi, devis après diagnostic et retour de la console réparée.',
  publishedAt: POSTAL_REPAIR_UPDATED_DATE,
  lastmod: POSTAL_REPAIR_UPDATED_DATE,
});

const models=[
 ['ps5','PlayStation 5','Sony','PlayStation','/consoles/sony/','ps5','HDMI, démarrage et ventilation','ps5-bruit-ventilateur-nettoyage','ps5-installer-ssd-m2'],
 ['switch-2','Nintendo Switch 2','Nintendo','Nintendo','/consoles/nintendo/','switch-2','charge, station et commandes'],
 ['xbox-series','Xbox Series X et S','Microsoft','Xbox','/consoles/microsoft/','xbox-series','image, démarrage et ventilation','xbox-series-x-aucun-signal-hdmi','xbox-series-s-surchauffe'],
 ['ps4','PlayStation 4','Sony','PlayStation','/consoles/sony/','ps4','lecture des disques, démarrage et chauffe','ps4-disque-non-reconnu','ps4-ejecter-disque-manuellement','ps4-remplacer-disque-dur'],
 ['switch','Nintendo Switch','Nintendo','Nintendo','/consoles/nintendo/','switch','charge, image et lecture des jeux','switch-ne-sallume-plus','switch-oled-pas-image-tv','switch-carte-jeu-non-reconnue'],
 ['xbox-one','Xbox One','Microsoft','Xbox','/consoles/microsoft/','xbox-one','alimentation, HDMI et lecture','xbox-one-alimentation-demarrage','xbox-one-s-ejecter-disque-manuellement'],
];
// Appareils de la grille tarifaire présentés sur chaque page de console.
const priceDevices = {
  ps5: ['ps5', 'dualsense', 'dualsense-edge'], 'switch-2': ['switch-2', 'joy-con-2'],
  'xbox-series': ['xbox-series-x', 'xbox-series-s', 'xbox-series-controller'], ps4: ['ps4', 'dualshock-4'],
  switch: ['switch', 'switch-lite', 'switch-oled', 'joy-con'], 'xbox-one': ['xbox-one', 'xbox-one-controller'],
};
export function servicePriceDevices(modelId) {
  const devices = priceGridGroups.flatMap(group => group.devices);
  return priceDevices[modelId].map(id => {
    const device = devices.find(item => item.id === id);
    if (!device) throw Error('Appareil absent de la grille tarifaire : ' + id);
    return device;
  });
}
function servicePriceSummary(modelId) {
  const line = servicePriceDevices(modelId)[0].lines.find(item => item.mode === 'fixed');
  return line ? `${line.label} à ${priceGridAmount(line.price)}, garantie 1 an.` : 'Devis avant toute intervention, garantie 1 an.';
}

export const servicePages = Object.freeze(models.map(([modelId, model, brand, family, parent, slug, topics, ...guides]) => {
  const pathname = parent + slug + '/';
  const shortName = model.replace(/^PlayStation (\d)$/, 'PS$1');
  return Object.freeze({
    modelId, model, brand, family, parent, topics, pathname,
    filename: pathname.slice(1) + 'index.html',
    title: `Réparation ${shortName} au Kremlin-Bicêtre ou par envoi postal`,
    description: `Réparation ${shortName} au magasin ou par colis, partout en France. ${servicePriceSummary(modelId)} Aucuns frais de diagnostic.`,
    guideSlugs: Object.freeze(guides),
    publishedAt: SERVICE_PUBLISHED_DATE,
    lastmod: LOCAL_REPAIR_UPDATED_DATE,
  });
}));

// Blog articles are generated, packaged and listed in the sitemap like the other static documents.
export const repairServiceDocuments = Object.freeze([...servicePages, repairByMailPage, priceGridPage, ...blogArticles]);

export function serviceForGuide(guide){
 if(!['Nintendo','PlayStation','Xbox'].includes(guide.family))return undefined;
 const slug=guide.slug;
 const id=/^ps5-|^dualsense-/.test(slug)?'ps5':/^ps4-|^dualshock-4-/.test(slug)?'ps4':/^switch-2-/.test(slug)?'switch-2':/^switch-|^joy-con-/.test(slug)?'switch':/^xbox-series-/.test(slug)?'xbox-series':/^xbox-one-/.test(slug)?'xbox-one':undefined;
 return servicePages.find(p=>p.modelId===id);
}
