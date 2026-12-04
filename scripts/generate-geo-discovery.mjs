import {constants} from 'node:fs';
import {lstat, open} from 'node:fs/promises';
import path from 'node:path';
import {guideCatalog, guideCollections, guideManifest, GUIDE_ORIGIN} from '../src/repair-guides-manifest.mjs';
import {legacyPages} from '../src/legacy-site-manifest.mjs';
import {resolvePublicSiteOrigin} from '../src/public-site-origin.mjs';

const services = [
  ['/a-propos/', 'L’atelier Maxxi Games', 'Présentation de l’atelier et coordonnées du magasin au Kremlin-Bicêtre.'],
  ['/consoles/', 'Réparation de consoles', 'Familles de consoles et prise en charge.'],
  ['/accueil/smartphones/', 'Smartphones', 'Informations sur la prise en charge des smartphones.'],
  ['/tablettes/', 'Tablettes', 'Informations sur la prise en charge des tablettes.'],
  ['/consoles/nintendo/', 'Consoles Nintendo', 'Informations de réparation pour les consoles Nintendo.'],
  ['/consoles/sony/', 'Consoles PlayStation', 'Informations de réparation pour les consoles Sony.'],
  ['/consoles/microsoft/', 'Consoles Xbox', 'Informations de réparation pour les consoles Microsoft.'],
  ['/consoles/contact-consoles-retro/', 'Consoles rétro', 'Informations de réparation pour les consoles anciennes.'],
];
const guideLabel = slug => slug.replaceAll('-', ' ').replace(/\b(ps[1-5]|psp|gba|nes|hdmi|usb|oled)\b/g, value => value.toUpperCase())
  .replace(/\biphone\b/g, 'iPhone').replace(/\bxbox\b/g, 'Xbox').replace(/\bswitch\b/g, 'Switch');

/** Build-time public link index only. origin is the same HTTPS origin as the sitemap. */
export async function generateGeoDiscovery(root, {origin = GUIDE_ORIGIN} = {}) {
  origin = resolvePublicSiteOrigin(origin);
  if (new URL(origin).hostname.endsWith('.workers.dev')) throw new Error('L’index public doit utiliser le domaine canonique du site.');
  const directory = path.resolve(root), info = await lstat(directory);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('L’index public exige un dossier sans lien symbolique.');
  const publicPaths = new Set(['/', ...legacyPages.map(page => page.pathname), guideCatalog.pathname,
    ...guideCollections.map(page => page.pathname), ...guideManifest.map(page => page.pathname)]);
  let links = 0;
  const link = (pathname, label, description = '') => {
    if (!publicPaths.has(pathname)) throw new Error('Page absente du catalogue public.');
    links++;
    return `- [${label}](${origin}${pathname})${description ? ': ' + description : ''}`;
  };
  const text = [
    '# Réparapid', '',
    '> Réparapid est le service de réparation de consoles et smartphones de Maxxi Games au Kremlin-Bicêtre.', '',
    'Cet index complémentaire rassemble les pages publiques du site et les tutoriels. Les modalités de prise en charge et le montant d’une réparation sont précisés par l’atelier après diagnostic.', '',
    '## Atelier, services et contact', '',
    link('/', 'Accueil et contact', 'Choix de la console, parcours de réparation et coordonnées du magasin.'),
    ...services.map(([pathname, label, description]) => link(pathname, label, description)), '',
    '## Catalogues de tutoriels', '',
    link(guideCatalog.pathname, 'Tous les tutoriels', 'Vérifications, exemples de pannes et précautions avant une intervention.'),
    ...guideCollections.map(page => link(page.pathname, page.collection === 'consoles' ? 'Tutoriels consoles' : 'Tutoriels smartphones')), '',
    '## Guides pratiques', '',
    ...guideManifest.map(page => link(page.pathname, guideLabel(page.slug))), '',
  ].join('\n');
  // Do not follow an existing output link, even when called outside the main build guard.
  let file;
  try {
    file = await open(path.join(directory, 'llms.txt'), constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW, 0o644);
    await file.writeFile(text, 'utf8');
  } catch (error) {
    if (error.code === 'ELOOP') throw new Error('Lien symbolique interdit pour l’index public.');
    throw error;
  } finally {
    await file?.close();
  }
  return {filename: 'llms.txt', links};
}
