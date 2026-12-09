import type {Illustration} from './domain.ts';

export type IntakeDeviceType = 'console' | 'smartphone' | 'tablet' | 'accessory';
export interface IntakeModel {id: string; brand: string; model: string; family: string; illustration: Illustration; deviceType?: IntakeDeviceType;}
export const intakeDeviceType = (model: Pick<IntakeModel, 'deviceType'> | undefined): IntakeDeviceType => model?.deviceType || 'console';
export const isCustomIntakeModel = (modelId: string): boolean => ['other', 'other-phone', 'other-tablet', 'other-accessory'].includes(modelId);
/** Stable identifiers keep the public form and both server implementations on the same catalogue. */
export const INTAKE_MODELS: readonly IntakeModel[] = [
  {id:'ps5',brand:'Sony',model:'PlayStation 5',family:'PlayStation',illustration:'playstation'},
  {id:'ps5-digital',brand:'Sony',model:'PlayStation 5 Digital Edition',family:'PlayStation',illustration:'playstation'},
  {id:'ps5-slim',brand:'Sony',model:'PlayStation 5 Slim',family:'PlayStation',illustration:'playstation'},
  {id:'ps5-pro',brand:'Sony',model:'PlayStation 5 Pro',family:'PlayStation',illustration:'playstation'},
  {id:'ps4',brand:'Sony',model:'PlayStation 4',family:'PlayStation',illustration:'playstation'},
  {id:'ps4-slim',brand:'Sony',model:'PlayStation 4 Slim',family:'PlayStation',illustration:'playstation'},
  {id:'ps4-pro',brand:'Sony',model:'PlayStation 4 Pro',family:'PlayStation',illustration:'playstation'},
  {id:'ps3',brand:'Sony',model:'PlayStation 3',family:'PlayStation',illustration:'playstation'},
  {id:'ps2',brand:'Sony',model:'PlayStation 2',family:'PlayStation',illustration:'playstation'},
  {id:'ps1',brand:'Sony',model:'PlayStation',family:'PlayStation',illustration:'playstation'},
  {id:'psp',brand:'Sony',model:'PSP',family:'Consoles portables',illustration:'playstation'},
  {id:'ps-vita',brand:'Sony',model:'PS Vita',family:'Consoles portables',illustration:'playstation'},
  {id:'switch-2',brand:'Nintendo',model:'Switch 2',family:'Nintendo Switch',illustration:'switch'},
  {id:'switch',brand:'Nintendo',model:'Switch',family:'Nintendo Switch',illustration:'switch'},
  {id:'switch-oled',brand:'Nintendo',model:'Switch OLED',family:'Nintendo Switch',illustration:'switch'},
  {id:'switch-lite',brand:'Nintendo',model:'Switch Lite',family:'Nintendo Switch',illustration:'switch'},
  {id:'xbox-series',brand:'Microsoft',model:'Xbox Series',family:'Xbox',illustration:'playstation'},
  {id:'xbox-series-x',brand:'Microsoft',model:'Xbox Series X',family:'Xbox',illustration:'playstation'},
  {id:'xbox-series-s',brand:'Microsoft',model:'Xbox Series S',family:'Xbox',illustration:'playstation'},
  {id:'xbox-one',brand:'Microsoft',model:'Xbox One',family:'Xbox',illustration:'playstation'},
  {id:'xbox-one-s',brand:'Microsoft',model:'Xbox One S',family:'Xbox',illustration:'playstation'},
  {id:'xbox-one-x',brand:'Microsoft',model:'Xbox One X',family:'Xbox',illustration:'playstation'},
  {id:'xbox-360',brand:'Microsoft',model:'Xbox 360',family:'Xbox',illustration:'playstation'},
  {id:'wii-u',brand:'Nintendo',model:'Wii U',family:'Nintendo',illustration:'snes'},
  {id:'wii',brand:'Nintendo',model:'Wii',family:'Nintendo',illustration:'snes'},
  {id:'3ds',brand:'Nintendo',model:'Nintendo 3DS / New 3DS',family:'Consoles portables',illustration:'gameboy'},
  {id:'3ds-xl',brand:'Nintendo',model:'Nintendo 3DS XL / New 3DS XL',family:'Consoles portables',illustration:'gameboy'},
  {id:'2ds',brand:'Nintendo',model:'Nintendo 2DS / New 2DS XL',family:'Consoles portables',illustration:'gameboy'},
  {id:'ds',brand:'Nintendo',model:'Nintendo DS / DS Lite / DSi',family:'Consoles portables',illustration:'gameboy'},
  {id:'game-boy',brand:'Nintendo',model:'Game Boy / Game Boy Color',family:'Consoles rétro',illustration:'gameboy'},
  {id:'game-boy-advance',brand:'Nintendo',model:'Game Boy Advance / Advance SP',family:'Consoles rétro',illustration:'gameboy'},
  {id:'nes',brand:'Nintendo',model:'NES',family:'Consoles rétro',illustration:'snes'},
  {id:'snes',brand:'Nintendo',model:'Super Nintendo',family:'Consoles rétro',illustration:'snes'},
  {id:'n64',brand:'Nintendo',model:'Nintendo 64',family:'Consoles rétro',illustration:'snes'},
  {id:'gamecube',brand:'Nintendo',model:'GameCube',family:'Consoles rétro',illustration:'snes'},
  {id:'megadrive',brand:'Sega',model:'Mega Drive',family:'Consoles rétro',illustration:'megadrive'},
  {id:'dreamcast',brand:'Sega',model:'Dreamcast',family:'Consoles rétro',illustration:'dreamcast'},
  {id:'game-gear',brand:'Sega',model:'Game Gear',family:'Consoles rétro',illustration:'gamegear'},
  {id:'other',brand:'Autre',model:'Autre console',family:'Autre',illustration:'gameboy'},
  {"id":"iphone-17","brand":"Apple","model":"iPhone 17","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-17-pro","brand":"Apple","model":"iPhone 17 Pro","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-17-pro-max","brand":"Apple","model":"iPhone 17 Pro Max","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-16","brand":"Apple","model":"iPhone 16","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-16-plus","brand":"Apple","model":"iPhone 16 Plus","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-16-pro","brand":"Apple","model":"iPhone 16 Pro","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-16-pro-max","brand":"Apple","model":"iPhone 16 Pro Max","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-16e","brand":"Apple","model":"iPhone 16e","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-15","brand":"Apple","model":"iPhone 15","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-15-plus","brand":"Apple","model":"iPhone 15 Plus","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-15-pro","brand":"Apple","model":"iPhone 15 Pro","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-15-pro-max","brand":"Apple","model":"iPhone 15 Pro Max","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-14","brand":"Apple","model":"iPhone 14","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-14-plus","brand":"Apple","model":"iPhone 14 Plus","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-14-pro","brand":"Apple","model":"iPhone 14 Pro","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-14-pro-max","brand":"Apple","model":"iPhone 14 Pro Max","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-13","brand":"Apple","model":"iPhone 13","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-13-mini","brand":"Apple","model":"iPhone 13 mini","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-13-pro","brand":"Apple","model":"iPhone 13 Pro","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-13-pro-max","brand":"Apple","model":"iPhone 13 Pro Max","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-12","brand":"Apple","model":"iPhone 12","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-12-pro","brand":"Apple","model":"iPhone 12 Pro","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-12-pro-max","brand":"Apple","model":"iPhone 12 Pro Max","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-11","brand":"Apple","model":"iPhone 11","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"iphone-se-2022","brand":"Apple","model":"iPhone SE (2022)","family":"iPhone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-s25","brand":"Samsung","model":"Galaxy S25","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-s25-ultra","brand":"Samsung","model":"Galaxy S25 Ultra","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-s24","brand":"Samsung","model":"Galaxy S24","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-s24-ultra","brand":"Samsung","model":"Galaxy S24 Ultra","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-s23","brand":"Samsung","model":"Galaxy S23","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-a56","brand":"Samsung","model":"Galaxy A56","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-a55","brand":"Samsung","model":"Galaxy A55","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-a54","brand":"Samsung","model":"Galaxy A54","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-z-flip6","brand":"Samsung","model":"Galaxy Z Flip6","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"galaxy-z-fold6","brand":"Samsung","model":"Galaxy Z Fold6","family":"Samsung Galaxy","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"pixel-9","brand":"Google","model":"Pixel 9","family":"Google Pixel","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"pixel-9-pro","brand":"Google","model":"Pixel 9 Pro","family":"Google Pixel","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"pixel-8","brand":"Google","model":"Pixel 8","family":"Google Pixel","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"pixel-8-pro","brand":"Google","model":"Pixel 8 Pro","family":"Google Pixel","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"pixel-7a","brand":"Google","model":"Pixel 7a","family":"Google Pixel","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"redmi-note-14","brand":"Xiaomi","model":"Redmi Note 14","family":"Xiaomi","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"redmi-note-13","brand":"Xiaomi","model":"Redmi Note 13","family":"Xiaomi","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"xiaomi-14","brand":"Xiaomi","model":"Xiaomi 14","family":"Xiaomi","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"moto-g84","brand":"Motorola","model":"Moto G84","family":"Motorola","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"edge-50","brand":"Motorola","model":"Edge 50","family":"Motorola","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"other-phone","brand":"Autre","model":"Autre téléphone","family":"Smartphone","illustration":"gameboy","deviceType":"smartphone"},
  {"id":"ipad","brand":"Apple","model":"iPad","family":"iPad","illustration":"gameboy","deviceType":"tablet"},
  {"id":"ipad-air","brand":"Apple","model":"iPad Air","family":"iPad","illustration":"gameboy","deviceType":"tablet"},
  {"id":"ipad-pro","brand":"Apple","model":"iPad Pro","family":"iPad","illustration":"gameboy","deviceType":"tablet"},
  {"id":"ipad-mini","brand":"Apple","model":"iPad mini","family":"iPad","illustration":"gameboy","deviceType":"tablet"},
  {"id":"galaxy-tab-s","brand":"Samsung","model":"Galaxy Tab S","family":"Samsung Galaxy Tab","illustration":"gameboy","deviceType":"tablet"},
  {"id":"galaxy-tab-a","brand":"Samsung","model":"Galaxy Tab A","family":"Samsung Galaxy Tab","illustration":"gameboy","deviceType":"tablet"},
  {"id":"lenovo-tab","brand":"Lenovo","model":"Lenovo Tab","family":"Lenovo","illustration":"gameboy","deviceType":"tablet"},
  {"id":"xiaomi-pad","brand":"Xiaomi","model":"Xiaomi Pad","family":"Xiaomi","illustration":"gameboy","deviceType":"tablet"},
  {"id":"redmi-pad","brand":"Xiaomi","model":"Redmi Pad","family":"Xiaomi","illustration":"gameboy","deviceType":"tablet"},
  {"id":"other-tablet","brand":"Autre","model":"Autre tablette","family":"Tablette","illustration":"gameboy","deviceType":"tablet"},
  {"id":"dualsense","brand":"Sony","model":"DualSense PS5","family":"PlayStation","illustration":"playstation","deviceType":"accessory"},
  {"id":"dualsense-edge","brand":"Sony","model":"DualSense Edge PS5","family":"PlayStation","illustration":"playstation","deviceType":"accessory"},
  {"id":"xbox-series-controller","brand":"Microsoft","model":"Manette Xbox Series","family":"Xbox","illustration":"playstation","deviceType":"accessory"},
  {"id":"switch-2-pro-controller","brand":"Nintendo","model":"Manette Pro Nintendo Switch 2","family":"Nintendo Switch","illustration":"playstation","deviceType":"accessory"},
  {"id":"joy-con-2","brand":"Nintendo","model":"Joy-Con 2","family":"Nintendo Switch","illustration":"playstation","deviceType":"accessory"},
  {"id":"switch-pro-controller","brand":"Nintendo","model":"Manette Pro Nintendo Switch","family":"Nintendo Switch","illustration":"playstation","deviceType":"accessory"},
  {"id":"joy-con","brand":"Nintendo","model":"Joy-Con Nintendo Switch","family":"Nintendo Switch","illustration":"playstation","deviceType":"accessory"},
  {"id":"dualshock-4","brand":"Sony","model":"DualShock 4 PS4","family":"PlayStation","illustration":"playstation","deviceType":"accessory"},
  {"id":"xbox-elite-series-2","brand":"Microsoft","model":"Xbox Elite Series 2","family":"Xbox","illustration":"playstation","deviceType":"accessory"},
  {"id":"xbox-one-controller","brand":"Microsoft","model":"Manette Xbox One","family":"Xbox","illustration":"playstation","deviceType":"accessory"},
  {"id":"other-accessory","brand":"Autre","model":"Autre accessoire","family":"Accessoire","illustration":"playstation","deviceType":"accessory"},
];

export interface IntakeModelGroup extends IntakeModel {modelIds: readonly string[];}
const modelVariants: Readonly<Record<string, readonly string[]>> = {
  ps5: ['ps5', 'ps5-digital', 'ps5-slim', 'ps5-pro'],
  ps4: ['ps4', 'ps4-slim', 'ps4-pro'],
  switch: ['switch', 'switch-oled', 'switch-lite'],
  'xbox-series': ['xbox-series', 'xbox-series-x', 'xbox-series-s'],
  'xbox-one': ['xbox-one', 'xbox-one-s', 'xbox-one-x'],
  '3ds': ['3ds', '3ds-xl'],
};
const generalModelNames: Readonly<Record<string, string>> = {
  '3ds': '3DS', '2ds': '2DS', ds: 'DS',
  'game-boy': 'Game Boy', 'game-boy-advance': 'Game Boy Advance',
};
const variantIds = new Set(Object.entries(modelVariants).flatMap(([general, ids]) => ids.filter(id => id !== general)));
/** Recognition comes first; exact variants remain optional on the fault step. */
export const INTAKE_MODEL_GROUPS: readonly IntakeModelGroup[] = INTAKE_MODELS
  .filter(model => !variantIds.has(model.id))
  .map(model => ({...model, model: generalModelNames[model.id] || model.model, modelIds: modelVariants[model.id] || [model.id]}));
export const intakeModelGroup = (modelId: string): IntakeModelGroup | undefined => INTAKE_MODEL_GROUPS.find(group => group.modelIds.includes(modelId));

const STARTUP='La console ne s’allume plus';
const DIGITAL_MODELS=new Set(['ps5-digital','ps5-pro','xbox-series-s']);
const RETRO_CARTRIDGES=new Set(['nes','snes','n64','megadrive']);
const OLD_HANDHELDS=new Set(['game-boy','game-boy-advance','game-gear']);
/** Suggestions describe reported symptoms; they never imply an established diagnosis or quote. */
export function faultSuggestions(modelId: string): string[] {
  const model=INTAKE_MODELS.find(model=>model.id===modelId);
  if(!model)return [];
  if(model.deviceType==='smartphone')return ['Le téléphone ne s’allume plus','Écran ou vitre cassés','La batterie se décharge trop vite','Le téléphone ne charge plus','Boutons défectueux','Haut-parleur ou microphone défectueux','Appareil photo défectueux','Problème de réseau ou de connexion'];
  if(model.deviceType==='tablet')return ['La tablette ne s’allume plus','Écran ou vitre cassés','Écran tactile défectueux','La batterie se décharge trop vite','La tablette ne charge plus','Boutons défectueux','Haut-parleur ou microphone défectueux','Problème de Wi-Fi ou de Bluetooth'];
  if(model.deviceType==='accessory')return ['L’accessoire ne s’allume plus','Joystick qui bouge seul (drift)','Bouton ou gâchette défectueux','La batterie ne charge plus','Connexion Bluetooth ou USB défectueuse','Port ou câble endommagé','Coque endommagée'];
  if(modelId.startsWith('switch'))return [STARTUP,'La console ne charge plus / problème USB-C','Écran cassé ou affichage défectueux','Joystick qui bouge seul (drift)','Boutons ou commandes défectueux','Les jeux sur cartouche ne sont plus lus','Surchauffe ou console bruyante',...(modelId==='switch-lite'?[]:['Aucune image sur le téléviseur / problème de dock'])];
  if(['ds','3ds','3ds-xl','2ds'].includes(modelId))return [STARTUP,'La batterie ne charge plus','Écran cassé ou affichage défectueux','Écran tactile défectueux','Boutons ou joystick défectueux','Les jeux sur cartouche ne sont plus lus','Charnière ou coque endommagée'];
  if(OLD_HANDHELDS.has(modelId))return [STARTUP,'Écran ou rétroéclairage défectueux','Absence de son / son défectueux','Boutons défectueux','Les jeux sur cartouche ne sont plus lus','Batterie ou contacts d’alimentation défectueux'];
  if(['psp','ps-vita'].includes(modelId))return [STARTUP,'La batterie ne charge plus','Écran cassé ou affichage défectueux','Joystick ou boutons défectueux','Les jeux ne sont plus lus','Absence de son / son défectueux'];
  if(RETRO_CARTRIDGES.has(modelId))return [STARTUP,'Aucune image / affichage défectueux','Les jeux sur cartouche ne sont plus lus','Absence de son / son défectueux','Connecteur manette défectueux','La console s’éteint toute seule'];
  if(['ps1','ps2','gamecube','dreamcast','wii','wii-u'].includes(modelId))return [STARTUP,'Aucune image / affichage défectueux','Les disques ne sont plus lus','Absence de son / son défectueux','Commandes ou connecteurs défectueux','La console s’éteint toute seule'];
  if(modelId==='other')return [STARTUP,'La console ne charge plus','Aucune image / écran défectueux','Les jeux ne sont plus lus','Commandes défectueuses','Absence de son / son défectueux','Surchauffe ou arrêt inattendu'];
  return [STARTUP,'Aucune image / port HDMI endommagé','Surchauffe ou console bruyante','La console s’éteint toute seule',...(DIGITAL_MODELS.has(modelId)?[]:['Les disques ne sont plus lus']),'Connexion Wi-Fi ou réseau défectueuse','Erreur système / démarrage bloqué'];
}
