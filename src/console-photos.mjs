/**
 * Real console photos, served from public/ as console-<name>.webp (800 × 550) and console-<name>-320.webp.
 * They come from Wikimedia Commons, cut out, lit and framed alike for this site. This list declares the
 * public files; the credits below are shown in the legal notice, as their Creative Commons licences require.
 */
export const consolePhotoNames = Object.freeze([
  'ps5', 'ps5-digital', 'ps5-slim', 'ps5-pro', 'ps4', 'ps4-slim', 'ps4-pro', 'ps3', 'ps2', 'ps1', 'psp', 'vita', 'switch', 'switch-2', 'switch-oled',
  'switch-lite', 'switch-lite-jaune', 'switch-lite-corail', 'switch-lite-bleu', 'xbox-series', 'xbox-series-x', 'xbox-series-s', 'xbox-one',
  'xbox-one-s', 'xbox-one-x', 'xbox-360', 'xbox-360-s', 'wii-u', 'wii', 'gamecube', 'n64', 'snes', 'nes', '2ds', '2ds-xl', '3ds', '3ds-xl', 'ds',
  'ds-original', 'dsi', 'gameboy', 'gameboy-pocket', 'gameboy-color', 'advance', 'advance-sp', 'megadrive', 'dreamcast', 'gamegear', 'saturn',
  'steam-deck', 'other',
]);
export const consolePhotoFiles = Object.freeze(consolePhotoNames.flatMap(name => [`/console-${name}.webp`, `/console-${name}-320.webp`]));

/** Every other photo is in the public domain or under CC0: Evan-Amos, Gunnar.offel (Dreamcast), Howardcorn33 (PS5) and LBDCOM12 (New 2DS XL). */
export const consolePhotoCredits = Object.freeze([
  {subject: 'PlayStation 5 Digital Edition', author: 'Wfrmsf', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:PS5DigitalEdition.png'},
  {subject: 'PlayStation 5 Slim', author: 'Toukai1017', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:PS5_Stand.jpg'},
  {subject: 'PlayStation 5 Pro', author: 'BeatEmUps', licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0/', source: 'https://commons.wikimedia.org/wiki/File:PlayStation_5_Pro_no_disc_drive.jpg'},
  {subject: 'PlayStation 4 Slim', author: 'ITEagle Europe – Sebastiaan Broekhoven', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Sony_PlayStation_4_Slim_CUH-22xx_-_front_three-quarter_view.jpg'},
  {subject: 'Nintendo Switch 2', author: 'PantheraLeo1359531', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Nintendo_Switch_2_20250605_HOF4687_RAW-Export.png'},
  {subject: 'Nintendo Switch OLED', author: 'PantheraLeo1359531', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Nintendo_Switch_%E2%80%93_OLED-Modell-Konsole_20230506_HOF01643_RAW-Export.png'},
  {subject: 'Nintendo Switch Lite', author: 'GerdeeX', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Nintendo_Switch_Lite_representation.png'},
  {subject: 'Xbox Series X et Series S', author: 'Newfiebluejay', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Xbox_Series_X_and_S_with_controllers_(transparent_background)_(cropped).png'},
  {subject: 'Xbox Series X', author: 'Der. Bellemer', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Xbox_Series_X_2_(transparent_background).png'},
  {subject: 'Xbox Series S', author: 'AsmodeanUnderscore', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Xbox_Series_S_with_controller_(transparent_background).png'},
  {subject: 'Wii U', author: 'Takimata, version de Tokyoship', licence: 'CC BY-SA 3.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Wii_U_Console_and_Gamepad.png'},
  {subject: 'Super Nintendo', author: 'JCD1981NL, version d’Aurora Romes', licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Wikipedia_SNES_PAL.png'},
  {subject: 'Nintendo DSi', author: 'Evan-Amos', licence: 'CC BY-SA 3.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Nintendo-DSi-Bl-Open.jpg'},
  {subject: 'Steam Deck', author: 'Liam Dawe / GamingOnLinux, version de VulcanSphere', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Steam_Deck_(front).png'},
]);
