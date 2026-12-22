/** Chooses the picture of a phone, a tablet or a controller. The files are declared in device-pictures.mjs. */
export type PicturedDevice = {brand: string; model: string};

/** Tablets share brands with phones, so they are recognised before any phone family. */
const tabletModel = /\b(?:ipad|galaxy\s*tab|lenovo\s*tab|xiaomi\s*pad|redmi\s*pad|tablette)\b/i;

function tabletPicture(model: string): string {
  if (/ipad/i.test(model)) return /\bair\b/i.test(model) ? 'ipad-air' : /\bpro\b/i.test(model) ? 'ipad-pro' : /\bmini\b/i.test(model) ? 'ipad-mini' : 'ipad';
  if (/galaxy/i.test(model)) return /\btab\s*a/i.test(model) ? 'galaxy-tab-a' : 'galaxy-tab-s';
  return /lenovo/i.test(model) ? 'lenovo' : /redmi/i.test(model) ? 'redmi-pad' : /xiaomi/i.test(model) ? 'xiaomi-pad' : 'other';
}

function iphonePicture(model: string): string {
  // A guide can name several devices or exclusions. Illustrate the first named device.
  const key = /\biphone\s+(1[1-7]e?|[78]|xs|xr|x|se)\b(?:\s+(pro max|pro|plus|mini|max)\b)?/i.exec(model);
  if (!key) return '17-pro';
  if (key[1].toLowerCase() === 'se') return /2020|deuxième|2e/i.test(model) ? 'se-2020' : 'se-2022';
  return [key[1], key[2]].filter(Boolean).join('-').toLowerCase().replace(' ', '-');
}

const galaxies = ['s25ultra', 's24ultra', 's25', 's24', 's23', 'a56', 'a55', 'a54', 's22', 's21', 's20', 's10', 'a52', 'a14', 'note20'];
function galaxyPicture(model: string): string {
  if (/fold/i.test(model)) return 'fold6';
  if (/flip/i.test(model)) return /flip\s*4/i.test(model) ? 'flip4' : 'flip6';
  const name = model.toLowerCase().split(/[,·]/, 1)[0].replace(/\s+/g, '');
  return galaxies.find(key => name.includes(key)) || 's24ultra';
}

const pixels = ['9', '9pro', '8', '8pro', '8a', '7', '7pro', '7a', '6', '6pro', '6a', '5', '4a'];
function pixelPicture(model: string): string {
  const match = /pixel\s*(\d+)(a)?(?:\s+(pro))?/i.exec(model);
  const key = match ? (match[1] + (match[2] || match[3] || '')).toLowerCase() : '9';
  return pixels.includes(key) ? key : '9';
}

function xiaomiPicture(model: string): string {
  if (/poco/i.test(model)) return 'poco';
  const note = /note\s*(1[0134])\b/i.exec(model);
  return note ? `redmi-note${note[1]}` : /xiaomi\s*13/i.test(model) ? 'xiaomi-13' : 'xiaomi-14';
}

function controllerPicture(brand: string, model: string): string | undefined {
  if (/joy.con/i.test(model)) return /joy.con\s*2/i.test(model) ? 'joy-con-2' : 'joy-con';
  if (/dualsense/i.test(model)) return /edge/i.test(model) ? 'dualsense-edge' : 'dualsense';
  if (/dualshock/i.test(model)) return /dualshock\s*3/i.test(model) ? 'dualshock-3' : 'dualshock-4';
  if (/autre accessoire/i.test(model)) return 'other-accessory';
  // The console photos of the Wii, the Wii U and the Mega Drive already show their own controllers.
  if (/wii|mega drive|genesis/i.test(model) || !/controller|manette|xbox elite/i.test(model)) return undefined;
  if (/elite/i.test(model)) return 'xbox-elite-2';
  if (/xbox\s*one/i.test(model)) return 'xbox-one';
  if (/xbox\s*360/i.test(model)) return 'xbox-360';
  if (/nintendo|switch/i.test(`${brand} ${model}`)) return /switch\s*2/i.test(model) ? 'switch-2-pro' : 'switch-pro';
  return 'xbox-series';
}

/** Name of the picture to show, or undefined when the device is a console. */
export function devicePicture({brand, model}: PicturedDevice): string | undefined {
  if (tabletModel.test(model)) return `tablet-${tabletPicture(model)}`;
  if (/autre téléphone/i.test(model)) return 'phone-other';
  if (/iphone/i.test(model) || brand === 'Apple') return `iphone-${iphonePicture(model)}`;
  if (/galaxy/i.test(model) || brand === 'Samsung') return `galaxy-${galaxyPicture(model)}`;
  if (/pixel/i.test(model) || brand === 'Google') return `pixel-${pixelPicture(model)}`;
  if (/\b(?:xiaomi|redmi|poco)\b/i.test(model) || brand === 'Xiaomi') return xiaomiPicture(model);
  if (/\b(?:motorola|moto\s*g\w*|edge\s+50)\b/i.test(model) || brand === 'Motorola')
    return /edge/i.test(model) ? 'moto-edge' : /g\s*54/i.test(model) ? 'moto-g54' : /power/i.test(model) ? 'moto-power' : 'moto-g84';
  return controllerPicture(brand, model);
}
