import {sonyModernGuideSlugs} from './repair-guide-slugs-modern-sony.mjs';
import {nintendoModernGuideSlugs} from './repair-guide-slugs-modern-nintendo.mjs';
import {xboxDeckModernGuideSlugs} from './repair-guide-slugs-modern-xbox-deck.mjs';
import {consoleGuideSlugs} from './repair-guide-slugs-consoles.mjs';
import {iphoneGuideSlugs} from './repair-guide-slugs-iphone.mjs';
import {androidGuideSlugs} from './repair-guide-slugs-android.mjs';
import {PUBLIC_SITE_ORIGIN} from './public-site-origin.mjs';
// Public URLs only. Article text is never bundled into the API Worker.
export const GUIDE_ORIGIN = PUBLIC_SITE_ORIGIN;
// First publication of the original 24 guides. The expanded batch was added
// separately on 14 October; rebuilding the site does not change either date.
export const GUIDE_PUBLISHED_DATE = '2026-10-13';
const slugs = [
  'ps5-bruit-ventilateur-nettoyage',
  'ps4-disque-non-reconnu',
  'ps3-ecran-noir-sortie-video',
  'ps2-carte-memoire-sauvegarde',
  'ps1-jeu-saute-lecture-disque',
  'switch-ne-sallume-plus',
  'switch-oled-pas-image-tv',
  'switch-lite-joystick-gauche-drift',
  'ds-lite-remplacement-batterie',
  '3ds-circle-pad-calibration',
  'game-boy-cartouche-ne-demarre-pas',
  'gba-boutons-membrane',
  'xbox-one-alimentation-demarrage',
  'xbox-series-x-aucun-signal-hdmi',
  'xbox-series-s-surchauffe',
  'xbox-360-voyants-rouges',
  'psp-3000-remplacement-batterie',
  'ps-vita-bloquee-redemarrage',
  'dreamcast-jeux-non-lus',
  'game-gear-ecran-son-diagnostic',
  'mega-drive-manette-port-controleur',
  'super-nintendo-sauvegarde-disparait',
  'nes-voyant-clignotant-cartouche',
  'steam-deck-bloque-charge-redemarrage',
];
const originalSlugs = new Set(slugs);
export const RECENT_GUIDE_PUBLISHED_DATE = '2026-12-05';
const recentSlugs = [...sonyModernGuideSlugs, ...nintendoModernGuideSlugs, ...xboxDeckModernGuideSlugs];
const recent = new Set(recentSlugs);
export const guideManifest = Object.freeze([...slugs, ...consoleGuideSlugs, ...iphoneGuideSlugs, ...androidGuideSlugs, ...recentSlugs].map(slug => Object.freeze({
  slug,
  pathname: `/guides/${slug}/`,
  filename: `guides/${slug}/index.html`,
  publishedAt: recent.has(slug) ? RECENT_GUIDE_PUBLISHED_DATE : originalSlugs.has(slug) ? GUIDE_PUBLISHED_DATE : '2026-10-14',
})));
const publicationDates = new Map(guideManifest.map(page => [page.slug, page.publishedAt]));
export function guidePublishedDate(slug) {
  const date = publicationDates.get(slug);
  if (!date) throw new Error('Tutoriel inconnu.');
  return date;
}
export const guideCatalog = Object.freeze({pathname: '/guides/', filename: 'guides/index.html', lastmod: RECENT_GUIDE_PUBLISHED_DATE});

export const guideCollections = Object.freeze([
  Object.freeze({collection: 'consoles', pathname: '/guides/consoles/', filename: 'guides/consoles/index.html', lastmod: RECENT_GUIDE_PUBLISHED_DATE}),
  Object.freeze({collection: 'smartphones', pathname: '/guides/smartphones/', filename: 'guides/smartphones/index.html', lastmod: '2026-10-14'}),
]);
