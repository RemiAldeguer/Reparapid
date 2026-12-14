// Grille tarifaire publique : une seule source pour la page du site et les écrans du magasin.
// Source : « GRILLE TARIFAIRE REPARAPID JANVIER 2027 » transmise par Maxxi Games.
// Montants TTC en euros. Toute modification de prix se fait ici, puis le site est republié.

export const PRICE_GRID_EDITION = 'Janvier 2027';
export const PRICE_GRID_UPDATED_DATE = '2026-12-14';

// Phrases reprises de la grille du magasin. À faire valider avant publication :
// la garantie d'un an doit figurer dans les CGV (garantie commerciale) et le
// montant du diagnostic doit correspondre à la politique d'envoi retenue.
export const PRICE_GRID_GUARANTEE = 'Toutes nos réparations sont garanties 1 an.';
export const PRICE_GRID_QUOTE_NOTE = 'Sur devis : un envoi est nécessaire pour un diagnostic détaillé, facturé 19,99 € si la console n’est pas réparable ou si le devis est refusé.';
export const PRICE_GRID_REQUEST_NOTE = 'Sur demande : les prix du marché 2026-2027 des disques et SSD ne sont pas stables.';

const fixed = (label, price, extra = {}) => ({label, mode: 'fixed', price, ...extra});
const from = (label, price, extra = {}) => ({label, mode: 'from', price, ...extra});
const request = (label, extra = {}) => ({label, mode: 'request', ...extra});
const quote = (label = 'Autre réparation', extra = {}) => ({label, mode: 'quote', ...extra});

const PS5_CLEANING = 'Dépoussiérage complet des grilles du dissipateur, du bloc ventilateur et du bloc d’alimentation, désoxydation des dissipateurs thermiques (bloc radiateur et CPU).';
const XBOX_CLEANING = 'Dépoussiérage complet des grilles du dissipateur, du bloc ventilateur et du bloc d’alimentation.';
const PAIR = 'Nous remplaçons toujours la paire.';

const groups = [
  {
    id: 'ps5', title: 'PlayStation 5', shortTitle: 'PS5',
    devices: [
      {id: 'ps5', name: 'PS5', art: {brand: 'Sony', model: 'PlayStation 5'}, intakeModel: 'ps5', lines: [
        fixed('Remplacement du port HDMI', 129.99),
        fixed('Nettoyage complet + métal liquide', 99.99, {detail: PS5_CLEANING}),
        fixed('Remplacement de l’alimentation', 99.99),
        fixed('Remplacement du bloc optique', 89.99),
        request('SSD 1 To, 2 To ou 4 To'),
        quote(),
      ]},
      {id: 'dualsense', name: 'DualSense', art: {brand: 'Sony', model: 'DualSense PS5'}, intakeModel: 'dualsense', lines: [
        fixed('Sticks analogiques classiques', 29.99, {unit: 'la paire', detail: PAIR}),
        fixed('Sticks analogiques Hall Effect TMR', 39.99, {unit: 'la paire', detail: PAIR}),
        from('Autre réparation', 35, {detail: 'Port de charge, module…'}),
      ]},
      {id: 'dualsense-edge', name: 'DualSense Edge', art: {brand: 'Sony', model: 'DualSense Edge PS5'}, intakeModel: 'dualsense-edge', lines: [
        fixed('Stick analogique classique', 29.99, {unit: 'la pièce', detail: 'Pièce neuve officielle.'}),
        fixed('Reconditionnement des sticks classiques', 39.99, {unit: 'la paire'}),
        fixed('Stick analogique Hall Effect TMR', 49.99, {unit: 'la pièce', detail: 'Le module et le stick Hall Effect TMR.'}),
        fixed('Reconditionnement des sticks Hall Effect TMR', 49.99, {unit: 'la paire'}),
        from('Autre réparation', 39.99, {detail: 'Port de charge, module…'}),
      ]},
    ],
  },
  {
    id: 'ps4', title: 'PlayStation 4', shortTitle: 'PS4',
    devices: [
      {id: 'ps4', name: 'PS4', art: {brand: 'Sony', model: 'PlayStation 4'}, intakeModel: 'ps4', lines: [
        fixed('Remplacement du port HDMI', 59.99),
        fixed('Nettoyage + pâte thermique PS4 Fat ou Slim', 49.99),
        fixed('Nettoyage + pâte thermique PS4 Pro', 69.99),
        fixed('Remplacement de l’alimentation', 79.99),
        fixed('Remplacement du bloc optique', 79.99),
        request('Disque dur 500 Go ou 1 To'),
        quote(),
      ]},
      {id: 'dualshock-4', name: 'DualShock 4', art: {brand: 'Sony', model: 'DualShock 4 PS4'}, intakeModel: 'dualshock-4', lines: [
        fixed('Sticks analogiques classiques', 29.99, {unit: 'la paire', detail: PAIR}),
        from('Autre réparation', 29.99, {detail: 'Port de charge, touches…'}),
      ]},
    ],
  },
  {
    id: 'xbox', title: 'Xbox', shortTitle: 'Xbox',
    devices: [
      {id: 'xbox-series-x', name: 'Xbox Series X', art: {brand: 'Microsoft', model: 'Xbox Series X'}, intakeModel: 'xbox-series-x', lines: [
        fixed('Remplacement du port HDMI', 129.99),
        fixed('Nettoyage complet + pâte thermique', 99.99, {detail: XBOX_CLEANING}),
        fixed('Remplacement de l’alimentation', 149.99),
        fixed('Remplacement du bloc optique', 79.99),
        quote(),
      ]},
      {id: 'xbox-series-s', name: 'Xbox Series S', art: {brand: 'Microsoft', model: 'Xbox Series S'}, intakeModel: 'xbox-series-s', lines: [
        fixed('Remplacement du port HDMI', 89.99),
        fixed('Nettoyage complet + pâte thermique', 69.99, {detail: XBOX_CLEANING}),
        fixed('Remplacement de l’alimentation', 149.99),
        quote(),
      ]},
      {id: 'xbox-one', name: 'Xbox One Fat ou Slim', art: {brand: 'Microsoft', model: 'Xbox One'}, intakeModel: 'xbox-one', lines: [
        fixed('Remplacement du port HDMI', 59.99),
        fixed('Nettoyage complet + pâte thermique', 49.99, {detail: XBOX_CLEANING}),
        fixed('Remplacement de l’alimentation', 79.99),
        fixed('Remplacement du bloc optique', 49.99),
        quote(),
      ]},
      {id: 'xbox-series-controller', name: 'Manette Xbox Series', art: {brand: 'Microsoft', model: 'Manette Xbox Series'}, intakeModel: 'xbox-series-controller', lines: [
        fixed('Sticks analogiques', 29.99, {unit: 'la paire', detail: PAIR}),
        from('Autre réparation', 35, {detail: 'Port de charge, module…'}),
      ]},
      {id: 'xbox-one-controller', name: 'Manette Xbox One', art: {brand: 'Microsoft', model: 'Manette Xbox One'}, intakeModel: 'xbox-one-controller', lines: [
        fixed('Stick analogique classique', 29.99, {unit: 'la pièce'}),
        from('Autre réparation', 29.99, {detail: 'Port de charge, touches…'}),
      ]},
    ],
  },
  {
    id: 'switch', title: 'Nintendo Switch', shortTitle: 'Switch',
    devices: [
      {id: 'switch', name: 'Switch 1re génération', art: {brand: 'Nintendo', model: 'Switch'}, intakeModel: 'switch', lines: [
        fixed('Port de charge', 69.99),
        fixed('Lecteur de cartes de jeu', 59.99),
        fixed('Écran', 69.99),
        fixed('Batterie', 49.99),
        fixed('Rails de la console', 39.99, {unit: 'la paire'}),
        fixed('Lecteur de carte microSD', 29.99),
        quote(),
      ]},
      {id: 'switch-lite', name: 'Switch Lite', art: {brand: 'Nintendo', model: 'Switch Lite'}, intakeModel: 'switch-lite', lines: [
        fixed('Port de charge', 69.99),
        fixed('Lecteur de cartes de jeu', 59.99),
        fixed('Écran', 69.99),
        fixed('Batterie', 49.99),
        fixed('Lecteur de carte microSD', 29.99),
        quote(),
      ]},
      {id: 'switch-oled', name: 'Switch OLED', art: {brand: 'Nintendo', model: 'Switch OLED'}, intakeModel: 'switch-oled', lines: [
        fixed('Port de charge', 69.99),
        fixed('Lecteur de cartes de jeu', 69.99),
        fixed('Écran OLED', 149.99),
        fixed('Batterie', 49.99),
        fixed('Rails de la console', 49.99, {unit: 'la paire'}),
        quote(),
      ]},
      {id: 'joy-con', name: 'Joy-Con', art: {brand: 'Nintendo', model: 'Joy-Con Nintendo Switch'}, intakeModel: 'joy-con', lines: [
        from('Réparation', 20, {detail: 'Rail, drift…'}),
      ]},
      {id: 'switch-2', name: 'Switch 2', art: {brand: 'Nintendo', model: 'Switch 2'}, intakeModel: 'switch-2', lines: [quote('Réparation')]},
      {id: 'joy-con-2', name: 'Joy-Con 2', art: {brand: 'Nintendo', model: 'Joy-Con 2'}, intakeModel: 'joy-con-2', lines: [quote('Réparation')]},
    ],
  },
];

const deepFreeze = value => {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
};

export const priceGridGroups = deepFreeze(groups);

const gridPath = '/grille-tarifaire/';
export const priceGridPage = Object.freeze({
  pathname: gridPath,
  filename: gridPath.slice(1) + 'index.html',
  title: 'Grille tarifaire des réparations de consoles et manettes',
  description: 'Les prix TTC de RépaRapid · Maxxi Games pour réparer votre PS5, PS4, Xbox, Nintendo Switch et vos manettes : port HDMI, nettoyage, alimentation, sticks, écran, batterie.',
  publishedAt: PRICE_GRID_UPDATED_DATE,
  lastmod: PRICE_GRID_UPDATED_DATE,
});

// Pages plein écran pour les télévisions du magasin : jamais indexées ni listées dans le plan du site.
export const priceGridScreens = deepFreeze(groups.map(group => {
  const pathname = `${gridPath}ecran/${group.id}/`;
  return {groupId: group.id, pathname, filename: pathname.slice(1) + 'index.html', title: `Tarifs ${group.title} – écran du magasin`};
}));

export function priceGridAmount(price) {
  return new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(price) ? 0 : 2}).format(price).replace(/ /g, ' ');
}

export function priceGridLinePrice(line) {
  if (line.mode === 'fixed') return priceGridAmount(line.price);
  if (line.mode === 'from') return 'À partir de ' + priceGridAmount(line.price);
  if (line.mode === 'request') return 'Sur demande';
  return 'Sur devis';
}

export function validatePriceGrid(models = []) {
  const ids = new Set();
  for (const group of priceGridGroups) {
    if (!/^[a-z0-9-]+$/.test(group.id) || !group.title || !group.devices.length) throw Error('Groupe de la grille tarifaire invalide.');
    for (const device of group.devices) {
      if (ids.has(device.id)) throw Error('Appareil en double dans la grille tarifaire : ' + device.id);
      ids.add(device.id);
      if (models.length && !models.includes(device.intakeModel)) throw Error('Modèle de demande inconnu : ' + device.intakeModel);
      if (!device.lines.length) throw Error('Appareil sans tarif : ' + device.id);
      for (const line of device.lines) {
        if (!line.label || !['fixed', 'from', 'request', 'quote'].includes(line.mode)) throw Error('Ligne de tarif invalide : ' + device.id);
        const priced = line.mode === 'fixed' || line.mode === 'from';
        if (priced !== (typeof line.price === 'number')) throw Error('Montant de tarif incohérent : ' + device.id);
        if (priced && (!Number.isFinite(line.price) || line.price <= 0 || Number(line.price.toFixed(2)) !== line.price)) throw Error('Montant de tarif invalide : ' + device.id);
      }
    }
  }
  return ids.size;
}
