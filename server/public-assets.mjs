import {guideCatalog, guideManifest, guideCollections} from '../src/repair-guides-manifest.mjs';
import {repairServiceDocuments} from '../src/repair-services-manifest.mjs';
import {priceGridScreens} from '../src/price-grid-manifest.mjs';
import {legacyPages, legacyRedirects} from '../src/legacy-site-manifest.mjs';
import {consolePhotoFiles} from '../src/console-photos.mjs';
import {devicePictureFiles} from '../src/device-pictures.mjs';

// Only the interface build is public. A file placed beside it must never become
// downloadable merely because its extension happens to be browser-readable.
const fixedAssets = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/reparapid-logo-original.webp', 'image/webp'],
  ['/maxxi-games-logo-original.png', 'image/png'],
  ['/maxxi-games-devanture.jpg', 'image/jpeg'],
  ['/maxxi-games-atelier.jpg', 'image/jpeg'],
  // Devanture agrandie pour le fond de l’accueil.
  ['/maxxi-games-devanture-large.jpg', 'image/jpeg'],
  // Miniatures des vidéos TikTok du magasin, hébergées ici pour ne rien demander à TikTok avant un clic.
  ['/maxxi-video-ps5-hdmi.jpg', 'image/jpeg'],
  ['/maxxi-video-dualsense-hall.jpg', 'image/jpeg'],
  ['/maxxi-video-switch-150.jpg', 'image/jpeg'],
  ['/maxxi-video-ps5-nettoyage.jpg', 'image/jpeg'],
  ['/favicon-reparapid.png', 'image/png'],
  ['/favicon.png', 'image/png'],
  // Adresses classiques des icônes : même image PNG, déclarée avec son vrai type.
  ['/favicon.ico', 'image/png'],
  ['/apple-touch-icon.png', 'image/png'],
  ['/logo-clinique-retro.svg', 'image/svg+xml'],
  // Vidéo « comment ça marche » de l’accueil, son affiche et ses sous-titres.
  ['/reparapid-comment-ca-marche.mp4', 'video/mp4'],
  ['/console-hs.webp', 'image/webp'],
  ['/console-seconde-vie.webp', 'image/webp'],
  ['/don-1-vider.webp', 'image/webp'],
  ['/don-2-deposer.webp', 'image/webp'],
  ['/don-3-suite.webp', 'image/webp'],
  ['/console-seconde-vie.mp4', 'video/mp4'],
  ['/reparapid-comment-ca-marche.webp', 'image/webp'],
  ['/reparapid-comment-ca-marche.vtt', 'text/vtt; charset=utf-8'],
  ['/fonts/oxanium.ttf', 'font/ttf'],
  ['/fonts/oxanium-OFL.txt', 'text/plain; charset=utf-8'],
  // Vraies photos des consoles, en deux tailles ; auteurs et licences dans les mentions légales.
  ...consolePhotoFiles.map(filename => [filename, 'image/webp']),
  // Téléphones et tablettes illustrés par RépaRapid, manettes photographiées.
  ...devicePictureFiles.map(filename => [filename, 'image/webp']),
]);
const bundledAsset = /^\/assets\/[A-Za-z0-9][A-Za-z0-9_-]*-[A-Za-z0-9_-]{8}\.(js|css)$/;
const publicPages = [guideCatalog, ...guideCollections, ...guideManifest, ...legacyPages, ...repairServiceDocuments, ...priceGridScreens];
const generatedAssets = new Map([
  ['/llms.txt', 'text/plain; charset=utf-8'],
  // Réponse aux adresses inconnues ; toujours servie avec le statut 404.
  ['/404.html', 'text/html; charset=utf-8'],
  ['/robots.txt', 'text/plain; charset=utf-8'],
  ['/sitemap.xml', 'application/xml; charset=utf-8'],
  ...publicPages.map(page => ['/' + page.filename, 'text/html; charset=utf-8']),
]);
const pageFiles = new Map(publicPages.map(page => [page.pathname, '/' + page.filename]));
const pageAliases = new Map([
  ...publicPages.flatMap(page => [
    [page.pathname.slice(0, -1), page.pathname],
    ['/' + page.filename, page.pathname],
  ]),
  ...legacyRedirects.flatMap(({from, to}) => from.endsWith('/')
    ? [[from, to], [from.slice(0, -1), to], [from + 'index.html', to]]
    : [[from, to]]),
]);

export const publicAssetDirectories = Object.freeze([...new Set(['assets', 'fonts', ...publicPages.flatMap(page => {
  const parts = page.filename.split('/').slice(0, -1);
  return parts.map((_part, index) => parts.slice(0, index + 1).join('/'));
})])]);
export const publicSourceDirectories = Object.freeze(['fonts']);
export const generatedPublicFiles = Object.freeze([...generatedAssets.keys()].map(name => name.slice(1)));

// Files copied from public/ are explicitly declared brand and shop assets only. Bundles are produced
// by Vite from source; a copied export must not impersonate a hashed bundle.
export function publicSourceAsset(pathname) {
  return pathname !== '/index.html' && fixedAssets.has(pathname) ? publicAsset(pathname) : null;
}

function publicPathname(requestTarget) {
  // Inspect the original target before URL parsing can normalize dot segments
  // or backslashes. Accept the origin-form target and absolute HTTP(S) URLs.
  const pathname = requestTarget.startsWith('/')
    ? requestTarget.split(/[?#]/, 1)[0]
    : /^https?:\/\/[^/?#]+(\/[^?#]*)?(?:[?#].*)?$/.exec(requestTarget)?.[1] ?? null;
  if (pathname === null) return null;
  // Validate escapes even for an unlisted path so malformed paths retain 400.
  // Encoded aliases (including a second decode, separator or dot) are refused.
  const decoded = decodeURIComponent(pathname);
  if (decoded !== pathname) return null;
  return pathname;
}

// Redirect only deliberate aliases of declared pages; never normalize unknown
// files, encoded paths or arbitrary HTML into a public document.
export function publicPageRedirect(requestTarget) {
  const pathname = publicPathname(requestTarget);
  return pathname === null ? null : pageAliases.get(pathname) ?? null;
}

export const NOT_FOUND_PAGE = '/404.html';
// Only a browser asking for a page gets the page; scripts, images and tools keep the short JSON error.
export const wantsNotFoundPage = accept => typeof accept === 'string' && accept.includes('text/html');

// Safari only plays a video through partial responses (RFC 9110, single range).
// null: header absent or ignored, full response; false: unsatisfiable (416).
export function byteRange(header, size) {
  const match = typeof header === 'string' ? /^bytes=(\d{0,15})-(\d{0,15})$/.exec(header.trim()) : null;
  if (!match || (match[1] === '' && match[2] === '')) return null;
  if (match[1] === '') { const length = Number(match[2]); return length === 0 || size === 0 ? false : [Math.max(0, size - length), size - 1]; }
  const start = Number(match[1]);
  if (match[2] !== '' && Number(match[2]) < start) return null;
  if (start >= size) return false;
  return [start, match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1)];
}

export function publicAsset(requestTarget) {
  const pathname = publicPathname(requestTarget);
  if (pathname === null) return null;
  const canonical = pathname === '/' ? '/index.html' : pageFiles.get(pathname) ?? pathname;
  const bundle = bundledAsset.exec(canonical);
  const contentType = fixedAssets.get(canonical) ?? generatedAssets.get(canonical) ?? (bundle && (bundle[1] === 'js'
    ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8'));
  return contentType ? {pathname: canonical, filename: canonical.slice(1), contentType} : null;
}
