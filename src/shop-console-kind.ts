export type ShopConsoleItem = {brand: string; model: string; variant?: string};
const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Shared classification for the storefront and workshop's product pictures. */
export function shopConsoleKind(item: ShopConsoleItem): string {
  // Tutorials add details after « · » and list compatible versions: « PS5, PS5 Slim et PS5 Pro · … » shows the first one named.
  const name = normalized(item.model).split(' · ')[0];
  if (/xbox series/.test(name)) {
    const x = /\bx\b/.test(name), s = /\bs\b/.test(name);
    return x === s ? 'xbox-series' : x ? 'xbox-series-x' : 'xbox-series-s';
  }
  const first = kindOf(name.split(/,|\/| et | ou /)[0]);
  return first !== 'other' ? first : kindOf(normalized(item.model));
}

/** Name of the real photo to show; they are listed with their authors in console-photos.mjs. */
export function shopConsolePhoto(item: ShopConsoleItem): string {
  const kind = shopConsoleKind(item), variant = normalized(item.variant || '');
  if (kind === 'switch-lite') return /jaune|yellow/.test(variant) ? 'switch-lite-jaune' : /corail|rose|coral|pink/.test(variant) ? 'switch-lite-corail' : /bleu|blue/.test(variant) ? 'switch-lite-bleu' : kind;
  return kind;
}

function kindOf(model: string): string {
  if (/steam\s*deck/.test(model)) return 'steam-deck';
  if (/playstation\s*5|ps\s*5/.test(model)) return /\bpro\b/.test(model) ? 'ps5-pro' : /\bslim\b/.test(model) ? 'ps5-slim' : /\bdigital\b/.test(model) ? 'ps5-digital' : 'ps5';
  if (/playstation\s*4|ps\s*4/.test(model)) return /\bpro\b/.test(model) ? 'ps4-pro' : /\bslim\b/.test(model) ? 'ps4-slim' : 'ps4';
  if (/playstation\s*3|ps\s*3/.test(model)) return 'ps3';
  if (/playstation\s*2|ps\s*2/.test(model)) return 'ps2';
  if (/vita/.test(model)) return 'vita';
  if (/psp|playstation portable/.test(model)) return 'psp';
  if (/playstation|ps\s*1/.test(model)) return 'ps1';
  if (/switch/.test(model)) return /lite/.test(model) ? 'switch-lite' : /oled/.test(model) ? 'switch-oled' : /switch\s*2/.test(model) ? 'switch-2' : 'switch';
  if (/xbox/.test(model)) return /series\s*s\b/.test(model) ? 'xbox-series-s' : /series/.test(model) ? 'xbox-series-x' : /360\s*s\b/.test(model) ? 'xbox-360-s' : /360/.test(model) ? 'xbox-360' : /one\s*s\b/.test(model) ? 'xbox-one-s' : /one\s*x\b/.test(model) ? 'xbox-one-x' : 'xbox-one';
  if (/wii\s*u/.test(model)) return 'wii-u';
  if (/wii/.test(model)) return 'wii';
  if (/game\s*cube/.test(model)) return 'gamecube';
  if (/nintendo\s*64|n64/.test(model)) return 'n64';
  if (/super nintendo|snes|super famicom/.test(model)) return 'snes';
  if (/\bnes\b|nintendo entertainment/.test(model)) return 'nes';
  if (/2ds/.test(model)) return /new 2ds|2ds xl/.test(model) ? '2ds-xl' : '2ds';
  if (/3ds/.test(model)) return /xl/.test(model) ? '3ds-xl' : '3ds';
  if (/\bdsi\b/.test(model)) return 'dsi';
  if (/\bds\b/.test(model)) return /originale?\b/.test(model) ? 'ds-original' : 'ds';
  if (/game boy advance|gba/.test(model)) return /(?:advance|gba)\s*sp/.test(model) ? 'advance-sp' : 'advance';
  if (/game\s*boy/.test(model)) return /color/.test(model) ? 'gameboy-color' : /pocket/.test(model) ? 'gameboy-pocket' : 'gameboy';
  if (/mega\s*drive|genesis/.test(model)) return 'megadrive';
  if (/dreamcast/.test(model)) return 'dreamcast';
  if (/game\s*gear/.test(model)) return 'gamegear';
  if (/saturn/.test(model)) return 'saturn';
  return 'other';
}
