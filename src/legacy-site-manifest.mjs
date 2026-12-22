// Public service URLs recovered from the original WordPress site on 2026-11-22.
// Keep their spelling: external links may already point to these paths.
import {LOCAL_REPAIR_UPDATED_DATE, POSTAL_REPAIR_UPDATED_DATE} from './repair-services-manifest.mjs';
import {BLOG_INDEX_PATH, BLOG_UPDATED_DATE} from './blog-manifest.mjs';

export const LEGACY_PUBLISHED_DATE = '2026-11-22';
const paths = [
  '/consoles/',
  '/consoles/nintendo/',
  '/consoles/sony/',
  '/consoles/microsoft/',
  '/consoles/contact-consoles-retro/',
  '/accueil/smartphones/',
  '/accueil/smartphones/smartphone-apple/',
  '/accueil/smartphones/samsung/',
  '/accueil/smartphones/xiaomi/',
  '/accueil/smartphones/huawei/',
  '/accueil/smartphones/oneplus/',
  '/accueil/smartphones/google/',
  '/accueil/smartphones/oppo/',
  '/accueil/smartphones/vivo/',
  '/accueil/smartphones/realme/',
  '/accueil/smartphones/blackview/',
  '/tablettes/',
  '/a-propos/',
  '/maxxi-games/',
  '/don-de-console/',
  '/accueil/blog/',
  '/petit-apercu/',
  '/politique-de-cookies-ue/',
];
export const legacyPages = Object.freeze(paths.map(pathname => Object.freeze({
  pathname,
  filename: pathname.slice(1) + 'index.html',
  ...(pathname === '/politique-de-cookies-ue/' ? {lastmod: '2026-12-04'} : {}),
  ...(pathname === '/maxxi-games/' ? {lastmod: '2026-12-08'} : {}),
  ...(pathname === '/don-de-console/' ? {lastmod: '2026-12-22'} : {}),
  ...(pathname === BLOG_INDEX_PATH ? {lastmod: BLOG_UPDATED_DATE} : {}),
  ...(pathname.startsWith('/consoles/') || pathname === '/a-propos/' ? {lastmod: POSTAL_REPAIR_UPDATED_DATE} : {}),
  ...(pathname === '/consoles/' ? {lastmod: '2026-12-19'} : {}),
  ...(/^\/consoles\/[^/]+\/$|^\/accueil\/smartphones\/|^\/tablettes\/$/.test(pathname) ? {lastmod: LOCAL_REPAIR_UPDATED_DATE} : {}),
})));
export const legacyRedirects = Object.freeze([
  ['/accueil/', '/'],
  ['/consoles/contact-consoles-nintendo/', '/consoles/nintendo/'],
  ['/consoles/contact-consoles-sony/', '/consoles/sony/'],
  ['/consoles/contact-consoles-xbox/', '/consoles/microsoft/'],
  ['/bonjour-tout-le-monde/', '/accueil/blog/'],
  ['/category/informations-generales/', '/accueil/blog/'],
  ['/category/latelier/', '/accueil/blog/'],
  ['/category/non-classe/', '/accueil/blog/'],
  ['/2023/02/17/', '/accueil/blog/'],
  ['/2023/05/31/', '/accueil/blog/'],
  // Adresses que l’on tape de mémoire.
  ['/contact/', '/#/accueil?section=rp-contact'],
  ['/tarifs/', '/grille-tarifaire/'],
  ['/blog/', '/accueil/blog/'],
  ['/sitemap_index.xml', '/sitemap.xml'],
  ['/page-sitemap.xml', '/sitemap.xml'],
  ['/post-sitemap.xml', '/sitemap.xml'],
  ['/category-sitemap.xml', '/sitemap.xml'],
  ['/sitemap-1.xml', '/sitemap.xml'],
  ['/image-sitemap-1.xml', '/sitemap.xml'],
  ['/video-sitemap-1.xml', '/sitemap.xml'],
  ['/news-sitemap.xml', '/sitemap.xml'],
].map(([from, to]) => Object.freeze({from, to})));
