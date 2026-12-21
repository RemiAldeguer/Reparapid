import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {guideCatalog, guideManifest, guideCollections, GUIDE_ORIGIN} from '../src/repair-guides-manifest.mjs';
import {repairServiceDocuments} from '../src/repair-services-manifest.mjs';
import {priceGridScreens} from '../src/price-grid-manifest.mjs';
import {homePageMetadata} from '../src/site-identity.mjs';
import {legacyPages, LEGACY_PUBLISHED_DATE} from '../src/legacy-site-manifest.mjs';
import {publicAsset} from '../server/public-assets.mjs';
import {verifyPublicAssets} from './verify-public-assets.mjs';
import {trackingConfiguration} from '../src/site-privacy-policy.mjs';
import {buildMarketingSummary,withMarketingSummary} from '../server/marketing-summary.mjs';
import {generateGeoDiscovery} from './generate-geo-discovery.mjs';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const xmlEscape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

async function loadRenderer(entryPoint, validateContent) {
  // This renderer is a build-time tool. Its bundle and dependencies are never
  // written to dist or sent to visitors of an article.
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'reparapid-guide-renderer-'));
  const filename = path.join(temporary, 'renderer.cjs');
  try {
    await build({
      absWorkingDir: projectRoot,
      entryPoints: [entryPoint],
      outfile: filename,
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: 'node22',
      jsx: 'automatic',
      loader: {'.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl'},
      define: {'process.env.NODE_ENV': '"production"', 'process.env.PUBLIC_SITE_ORIGIN': JSON.stringify(GUIDE_ORIGIN)},
      logLevel: 'silent',
    });
    const imported = await import(pathToFileURL(filename).href);
    const renderer = imported.default;
    if (validateContent) renderer[validateContent]();
    return renderer;
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
}

export const loadGuideRenderer = () => loadRenderer('src/repair-guides.tsx', 'validateGuideContent');
export const loadLegacyRenderer = () => loadRenderer('src/legacy-site-pages.tsx', 'validateLegacyContent');
export const loadServiceRenderer = () => loadRenderer('src/repair-services.tsx', 'validateServiceContent');
export const loadPublicHomeRenderer = () => loadRenderer('src/public-home-document.tsx');

export function guideStylesheets(indexHtml) {
  const stylesheets = [];
  for (const link of indexHtml.match(/<link\b[^>]*>/gi) || []) {
    if (!/\brel=["']stylesheet["']/i.test(link)) continue;
    const href = /\bhref=["']([^"']+)["']/i.exec(link)?.[1];
    if (!href) throw new Error('Feuille de style du build invalide.');
    const url = new URL(href, GUIDE_ORIGIN + '/');
    const asset = publicAsset(url.pathname);
    if (url.origin !== GUIDE_ORIGIN || url.search || url.hash || asset?.contentType !== 'text/css; charset=utf-8') throw new Error('Feuille de style du build non autorisée.');
    if(!/^\/assets\/site-consent-[a-f0-9]{8}\.css$/.test(url.pathname))stylesheets.push(url.pathname);
  }
  if (!stylesheets.length) throw new Error('Le build doit contenir une feuille de style pour les tutoriels.');
  return [...new Set(stylesheets)];
}

export function guideSitemap() {
  const pages = [
    {pathname: '/', lastmod: homePageMetadata.lastmod},
    ...[guideCatalog, ...guideCollections].map(page => ({pathname: page.pathname, lastmod: page.lastmod})),
    ...guideManifest.map(page=>({pathname:page.pathname,lastmod:page.publishedAt})),
    ...legacyPages.map(page => ({pathname: page.pathname, lastmod: page.lastmod || LEGACY_PUBLISHED_DATE})),
    ...repairServiceDocuments,
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(page => `  <url><loc>${xmlEscape(GUIDE_ORIGIN + page.pathname)}</loc>${page.lastmod ? `<lastmod>${page.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
}

export function withSiteConsent(html,privacy){
  if(!/<head(?:\s[^>]*)?>/i.test(html))throw new Error('Document public sans en-tête HTML.');
  const clean=html
    .replace(/<script\b[^>]*\bsrc=["']\/assets\/site-consent-[a-f0-9]{8}\.js["'][^>]*>\s*<\/script>/gi,'')
    .replace(/<link\b[^>]*\bhref=["']\/assets\/site-consent-[a-f0-9]{8}\.css["'][^>]*>/gi,'');
  return clean.replace(/<head(?:\s[^>]*)?>/i,head=>`${head}<script src="${privacy.script}"></script><link rel="stylesheet" href="${privacy.stylesheet}">`);
}

async function buildSiteConsent(root){
  const config=trackingConfiguration(process.env);
  const result=await build({
    absWorkingDir:projectRoot,entryPoints:['src/site-consent.js'],bundle:true,write:false,
    outdir:'privacy',format:'iife',platform:'browser',target:'es2020',minify:true,logLevel:'silent',
    define:{__SITE_TRACKING_CONFIG__:JSON.stringify(config),'process.env.PUBLIC_SITE_ORIGIN':JSON.stringify(config.origin)},
  });
  const assets={};
  for(const output of result.outputFiles){
    const extension=path.extname(output.path);
    if(!['.js','.css'].includes(extension))throw new Error('Asset de consentement inattendu.');
    const filename=`site-consent-${createHash('sha256').update(output.contents).digest('hex').slice(0,8)}${extension}`;
    await writeFile(path.join(root,'assets',filename),output.contents);
    assets[extension==='.js'?'script':'stylesheet']='/assets/'+filename;
  }
  if(!assets.script||!assets.stylesheet)throw new Error('Panneau de consentement incomplet.');
  return assets;
}

export async function generateRepairGuides(distPath = path.join(projectRoot, 'dist')) {
  const root = path.resolve(distPath);
  // Check before writing, including known directories/files from an earlier
  // render, so a symlink can never redirect generated output outside the build.
  const existing = await verifyPublicAssets(root);
  const indexHtml=await readFile(path.join(root,'index.html'),'utf8');
  const stylesheets = guideStylesheets(indexHtml);
  for (const stylesheet of stylesheets) if (!existing.includes(stylesheet.slice(1))) throw new Error(`Feuille de style absente du build : ${stylesheet}`);
  const [renderer, legacyRenderer, homeRenderer, serviceRenderer] = await Promise.all([loadGuideRenderer(), loadLegacyRenderer(), loadPublicHomeRenderer(), loadServiceRenderer()]);
  const search = await build({absWorkingDir: projectRoot, entryPoints: ['src/guide-catalog-search.ts'], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', minify: true, logLevel: 'silent'});
  const searchCode = search.outputFiles[0].contents;
  const searchFilename = `guide-search-${createHash('sha256').update(searchCode).digest('hex').slice(0, 8)}.js`;
  await mkdir(path.join(root, 'assets'), {recursive: true});
  const privacy=await buildSiteConsent(root);
  await writeFile(path.join(root,'index.html'),withSiteConsent(withMarketingSummary(homeRenderer.renderPublicHomeDocument({indexHtml}),buildMarketingSummary(process.env)),privacy),'utf8');
  await writeFile(path.join(root, 'assets', searchFilename), searchCode);
  const scripts = ['/assets/' + searchFilename];
  for (const page of [guideCatalog, ...guideCollections, ...guideManifest]) {
    const filename = path.join(root, page.filename);
    await mkdir(path.dirname(filename), {recursive: true});
    await writeFile(filename, withSiteConsent(renderer.renderGuideDocument({slug: page.slug, collection: page.collection, stylesheets, scripts}),privacy), 'utf8');
  }
  for (const page of legacyPages) {
    const filename = path.join(root, page.filename);
    await mkdir(path.dirname(filename), {recursive: true});
    await writeFile(filename, withSiteConsent(legacyRenderer.renderLegacyDocument({pathname: page.pathname, stylesheets}),privacy), 'utf8');
  }
  for (const page of repairServiceDocuments) {
    const filename = path.join(root, page.filename);
    await mkdir(path.dirname(filename), {recursive: true});
    await writeFile(filename, withSiteConsent(serviceRenderer.renderServiceDocument({pathname: page.pathname, stylesheets}), privacy), 'utf8');
  }
  // Shop TV screens: no consent banner (nothing is tracked there) and never in the sitemap.
  for (const screen of priceGridScreens) {
    const filename = path.join(root, screen.filename);
    await mkdir(path.dirname(filename), {recursive: true});
    await writeFile(filename, serviceRenderer.renderPriceGridScreen({pathname: screen.pathname, stylesheets}), 'utf8');
  }
  await writeFile(path.join(root, '404.html'), legacyRenderer.renderNotFoundDocument({stylesheets}), 'utf8');
  await writeFile(path.join(root, 'sitemap.xml'), guideSitemap(), 'utf8');
  await writeFile(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${GUIDE_ORIGIN}/sitemap.xml\n`, 'utf8');
  const discovery = await generateGeoDiscovery(root, {origin: GUIDE_ORIGIN});
  await verifyPublicAssets(root, {guides: true});
  return {pages: guideManifest.length + guideCollections.length + 1 + legacyPages.length + repairServiceDocuments.length + priceGridScreens.length, stylesheets, scripts, privacy, discovery};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length > 2) throw new Error('Argument invalide.');
    const result = await generateRepairGuides();
    console.log(`Pages publiques générées : ${result.pages} pages HTML complètes, robots.txt et sitemap.xml.`);
  } catch (error) {
    console.error(`Génération des pages publiques refusée. ${error.message}`);
    process.exitCode = 1;
  }
}
