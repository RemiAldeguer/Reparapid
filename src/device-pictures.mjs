/** Phones and tablets are RépaRapid's own illustrations; controllers are real photos, credited in the legal notice. */
const iphones = ['17', '17-pro', '17-pro-max', '16', '16-plus', '16-pro', '16-pro-max', '16e', '15', '15-plus', '15-pro', '15-pro-max',
  '14', '14-plus', '14-pro', '14-pro-max', '13', '13-mini', '13-pro', '13-pro-max', '12', '12-mini', '12-pro', '12-pro-max',
  '11', '11-pro', '11-pro-max', 'xr', 'x', 'xs', 'xs-max', '8', '8-plus', '7', '7-plus', 'se-2020', 'se-2022'];
const galaxies = ['s25ultra', 's24ultra', 's25', 's24', 's23', 'a56', 'a55', 'a54', 's22', 's21', 's20', 's10', 'a52', 'a14', 'note20', 'flip6', 'flip4', 'fold6'];
const pixels = ['9', '9pro', '8', '8pro', '8a', '7', '7pro', '7a', '6', '6pro', '6a', '5', '4a'];
const tablets = ['ipad', 'ipad-air', 'ipad-pro', 'ipad-mini', 'galaxy-tab-s', 'galaxy-tab-a', 'lenovo', 'xiaomi-pad', 'redmi-pad', 'other'];

export const phonePictureNames = Object.freeze([
  ...iphones.map(name => `iphone-${name}`), ...galaxies.map(name => `galaxy-${name}`), ...pixels.map(name => `pixel-${name}`),
  'xiaomi-14', 'xiaomi-13', 'redmi-note14', 'redmi-note13', 'redmi-note11', 'redmi-note10', 'poco',
  'moto-g84', 'moto-g54', 'moto-power', 'moto-edge', 'phone-other',
]);
export const tabletPictureNames = Object.freeze(tablets.map(name => `tablet-${name}`));
export const controllerPictureNames = Object.freeze([
  'dualsense', 'dualsense-edge', 'dualshock-4', 'dualshock-3', 'xbox-series', 'xbox-one', 'xbox-elite-2', 'xbox-360',
  'switch-pro', 'switch-2-pro', 'joy-con', 'joy-con-2', 'other-accessory',
]);
export const devicePictureNames = Object.freeze([...phonePictureNames, ...tabletPictureNames, ...controllerPictureNames]);
export const devicePictureFiles = Object.freeze(devicePictureNames.flatMap(name => [`/device-${name}.webp`, `/device-${name}-320.webp`]));

/** The other controller photos are in the public domain or under CC0: Evan-Amos (DualShock 3 and 4, Xbox 360, Switch Pro) and Sonson2 (DualSense Edge). */
export const controllerPhotoCredits = Object.freeze([
  {subject: 'Manette DualSense', author: 'Sonson2', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:DualSense_Controller_Chroma_Pearl.jpg'},
  {subject: 'Manette Xbox Series', author: 'Der. Bellemer', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Xbox_Wireless_Controller_Carbon_Black.jpg'},
  {subject: 'Manette Xbox One', author: 'AlexZade', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Xbox_Wireless_Controllers_(Xbox_Series_X_Blue_Controller,_Xbox_One_X_Black_Controller).jpg'},
  {subject: 'Manette Xbox Elite Series 2', author: 'mliu92', licence: 'CC BY-SA 2.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', source: 'https://commons.wikimedia.org/wiki/File:Xbox_One_Elite_Wireless_Controller_Series_2_(Model_1797).jpg'},
  {subject: 'Manette Switch 2 Pro', author: 'Kyu3a', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Nintendo_Switch_2_Pro_Controller.jpg'},
  {subject: 'Joy-Con', author: 'Kyu3a', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Joy-Con_white_and_black_model.jpg'},
  {subject: 'Joy-Con 2', author: 'Crisco 1492', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Nintendo_Switch_2_Joy-Con_2_Blue_and_Orange_(transparent_background).png'},
]);
