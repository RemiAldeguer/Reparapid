// Whether a client lives close enough to drop the device off at the shop
// (Le Kremlin-Bicêtre, 94). Only the département is read; the result, never
// the postal code, is kept for the client portal of this tab.
export type ShopProximity = 'near' | 'region';

const NEAR = new Set(['75', '92', '93', '94']);
const REGION = new Set(['77', '78', '91', '95']);
const STORAGE_KEY = 'reparapid-proximite-boutique';

export function shopProximity(postalCode: string): ShopProximity | null {
  const code = postalCode.replace(/\s/g, '');
  if (!/^\d{5}$/.test(code)) return null;
  const department = code.slice(0, 2);
  return NEAR.has(department) ? 'near' : REGION.has(department) ? 'region' : null;
}

export function rememberShopProximity(repairId: string, proximity: ShopProximity | null) {
  if (!proximity) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}') as Record<string, ShopProximity>;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({...saved, [repairId]: proximity}));
  } catch { /* storage unavailable: the portal shows both options as usual */ }
}

export function recalledShopProximity(repairId: string): ShopProximity | null {
  try {
    const value = (JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}') as Record<string, unknown>)[repairId];
    return value === 'near' || value === 'region' ? value : null;
  } catch { return null; }
}

export function shopProximityHint(proximity: ShopProximity) {
  return proximity === 'near'
    ? 'Vous êtes tout près du magasin : vous pourrez déposer votre appareil en boutique au Kremlin-Bicêtre, sans carton ni frais d’envoi.'
    : 'Vous êtes en Île-de-France : le dépôt en boutique au Kremlin-Bicêtre (métro 7) vous évite le colis et les frais d’envoi.';
}

// The way chosen in the form, kept for this tab so the portal shows it first.
const HANDOFF_KEY = 'reparapid-remise';
export function rememberHandoff(repairId: string, handoff: 'shop' | 'parcel') {
  try {
    const saved = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || '{}') as Record<string, string>;
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({...saved, [repairId]: handoff}));
  } catch { /* storage unavailable: the portal shows both options as usual */ }
}
export function recalledHandoff(repairId: string): 'shop' | 'parcel' | null {
  try {
    const value = (JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || '{}') as Record<string, unknown>)[repairId];
    return value === 'shop' || value === 'parcel' ? value : null;
  } catch { return null; }
}
