import {priceGridAmount, priceGridGroups, priceGridLinePrice, type PriceGridDevice, type PriceGridLine} from './price-grid-manifest.mjs';

// Grid prices shown while a client describes a fault. They always come from the
// price grid itself, and only for the devices the grid names.
const devices: readonly PriceGridDevice[] = priceGridGroups.flatMap(group => group.devices);
const GRID_IDS: Readonly<Record<string, readonly string[]>> = {
  ps5: ['ps5'], 'ps5-digital': ['ps5'], 'ps5-slim': ['ps5'],
  ps4: ['ps4'], 'ps4-slim': ['ps4'], 'ps4-pro': ['ps4'],
  'xbox-series-x': ['xbox-series-x'], 'xbox-series-s': ['xbox-series-s'],
  'xbox-one': ['xbox-one'], 'xbox-one-s': ['xbox-one'],
  switch: ['switch'], 'switch-oled': ['switch-oled'], 'switch-lite': ['switch-lite'],
};
/** Devices a client may own as long as the exact version is unknown. */
const UNKNOWN_VERSION: Readonly<Record<string, readonly string[]>> = {
  switch: ['switch', 'switch-oled', 'switch-lite'], 'xbox-series': ['xbox-series-x', 'xbox-series-s'],
};
const FAULT_LINES: readonly (readonly [string, RegExp])[] = [
  ['Aucune image / port HDMI endommagé', /port HDMI/],
  ['Surchauffe ou console bruyante', /^Nettoyage/],
  ['Les disques ne sont plus lus', /bloc optique/],
  ['La console ne s’allume plus', /alimentation/],
  ['La console ne charge plus / problème USB-C', /^Port de charge/],
  ['Écran cassé ou affichage défectueux', /^Écran/],
  ['Les jeux sur cartouche ne sont plus lus', /^Lecteur de cartes de jeu/],
  ['Joystick qui bouge seul (drift)', /^(?:Sticks? analogique|Réparation$)/],
  ['Bouton ou gâchette défectueux', /^(?:Autre réparation|Réparation)$/],
  ['Port ou câble endommagé', /^(?:Autre réparation|Réparation)$/],
];

function gridDevices(modelId: string, exact: boolean) {
  const ids = (!exact && UNKNOWN_VERSION[modelId]) || GRID_IDS[modelId];
  return devices.filter(device => ids ? ids.includes(device.id) : device.intakeModel === modelId);
}
export type FaultPrice = {fault: string; label: string; price: string};

/** Price of the intervention that usually answers a fault, or null when the grid gives none. */
export function faultPrice(modelId: string, fault: string, exact: boolean): FaultPrice | null {
  const pattern = FAULT_LINES.find(([name]) => name === fault)?.[1];
  if (!pattern) return null;
  const isPro = modelId === 'ps4-pro';
  const lines = gridDevices(modelId, exact).flatMap(device => device.lines).filter(line => pattern.test(line.label) && typeof line.price === 'number'
    && (!exact || !line.label.includes('PS4') || line.label.includes('Pro') === isPro));
  if (!lines.length) return null;
  const amounts = lines.map(line => line.price as number), low = Math.min(...amounts), high = Math.max(...amounts);
  const units = new Set(lines.map(line => line.unit || ''));
  const amount = lines.some(line => line.mode === 'from') ? 'À partir de ' + priceGridAmount(low) : low === high ? priceGridAmount(low) : `De ${priceGridAmount(low)} à ${priceGridAmount(high)}`;
  return {fault, label: lines.length === 1 ? lines[0].label : lines[0].label.replace(/ (?:PS4 .*|classiques?|OLED|Hall .*)$/, ''), price: amount + (units.size === 1 && lines[0].unit ? ' ' + lines[0].unit : '')};
}

const slug = (label: string) => label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Link from a line of the grid to a request that already names this repair. */
export const gridRequestHref = (device: PriceGridDevice, line?: PriceGridLine) =>
  '/#/demande-reparation?modele=' + device.intakeModel + (line ? '&intervention=' + slug(line.label) : '');
export type GridChoice = {modelId: string; label: string; price: string; description: string};
/** Only a line of the grid is accepted: the link can never inject text of its own. */
export function gridChoice(query: URLSearchParams): GridChoice | null {
  const modelId = query.get('modele') || '', wanted = query.get('intervention');
  const device = wanted ? devices.find(item => item.intakeModel === modelId) : undefined;
  const line = device?.lines.find(item => slug(item.label) === wanted);
  if (!line || line.mode === 'quote' || line.label === 'Autre réparation' || line.label === 'Réparation') return null;
  return {modelId, label: line.label, price: priceGridLinePrice(line) + (line.unit ? ' ' + line.unit : ''), description: `Réparation souhaitée : ${line.label}.`};
}
