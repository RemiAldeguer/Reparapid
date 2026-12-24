import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as generators from '../scripts/generate-repair-guides.mjs';
import {GUIDE_ORIGIN} from '../src/repair-guides-manifest.mjs';
import {repairByMailPage, repairByMailSummary} from '../src/repair-services-manifest.mjs';

const template = '<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Ancien titre</title><meta name="description" content="Ancienne description"><link rel="canonical" href="https://example.invalid/"><meta property="og:url" content="https://example.invalid/"><link rel="stylesheet" href="/assets/index-Abcd1234.css"><script type="module" crossorigin src="/assets/index-Abcd1234.js"></script></head><body><div id="root"></div><noscript><main><h1>Ancien accueil de secours</h1></main></noscript></body></html>';
let loading;
const renderer = () => loading ??= generators.loadPublicHomeRenderer();
const structuredData = html => JSON.parse(/<script id="rp-home-identity" type="application\/ld\+json">([\s\S]+?)<\/script>/.exec(html)?.[1] || 'null');

test('homepage HTML contains the real visible service and workshop without JavaScript or API access', async () => {
  const {renderPublicHomeDocument} = await renderer();
  const previousFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = () => {requests++; throw new Error('No network during public prerender');};
  let html;
  try {html = renderPublicHomeDocument({indexHtml: template});} finally {globalThis.fetch = previousFetch;}
  assert.equal(requests, 0);
  assert.match(html, /<h1>Une seconde vie<br\/>pour votre <em>console\.<\/em><\/h1>/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  const postalLink = /<a class="rp-hero-postal" href="([^"]+)">([\s\S]*?)<\/a>/.exec(html);
  assert.equal(postalLink?.[1], repairByMailPage.pathname);
  assert.equal(postalLink?.[2].replace(/<[^>]+>/g, '').replaceAll('\u00a0', ' '), 'Réparation de consoles par envoi postal : Partout en France');
  assert.ok(html.split('</head>')[1].includes(repairByMailSummary));
  assert.ok(html.indexOf('class="rp-hero-postal"') < html.indexOf('class="rp-home-picker"'));
  for (const text of ['Maxxi Games', 'Réparation de consoles', '30 bis, avenue de Fontainebleau', '94270', 'Le Kremlin-Bicêtre', '01 58 46 82 51', 'contact@reparapid.fr', 'Comment ça marche ?', 'Nos engagements.', '7 jours sur 7']) assert.ok(html.includes(text), text);
  for (const href of ['/guides/', '/consoles/', '/accueil/smartphones/', '/a-propos/']) assert.ok(html.includes(`href="${href}"`), href);
  assert.ok(!html.includes('rp-home-guide'), 'tutorials stay in the menu and footer, not in a homepage section');
  assert.equal((html.match(/<img src="\/maxxi-video-[a-z0-9-]+\.jpg"/g) || []).length, 4, 'video covers are served from this site');
  assert.doesNotMatch(html, /tiktokcdn|<iframe/);
  assert.ok(!html.includes('rp-bench'), 'no workshop photo mosaic');
  assert.ok(!html.includes('rp-shop-service'), 'the shop section keeps the photo and the presentation only');
  assert.doesNotMatch(html, /type="search"|Rechercher une console/, 'consoles are chosen from the pictures, without a search bar');
  assert.match(html, /value="ps5"/);
  for (const label of ['Console','Accessoire','Téléphone / Tablette']) assert.ok(html.includes(`>${label}</span>`));
  for (const label of ['Téléphone','Tablette']) assert.ok(!html.includes(`>${label}</span>`), 'phones and tablets share one tab');
  const choices = [...html.matchAll(/<input[^>]*type="radio"[^>]*value="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(choices.slice(0,4), ['ps5','switch-2','xbox-series','switch']);
  assert.ok(!choices.includes('iphone-16') && !choices.includes('dualsense'), 'the default view stays on consoles');
  assert.ok(html.includes('href="/assets/index-Abcd1234.css"'));
  assert.ok(html.includes('src="/assets/index-Abcd1234.js"'));
  assert.doesNotMatch(html, /<noscript\b|Ancien accueil de secours|csrfToken|passwordHash|type="password"|\/api\//);
});

test('homepage metadata and entity graph describe the visible workshop with canonical public identifiers', async () => {
  const html = (await renderer()).renderPublicHomeDocument({indexHtml: template});
  assert.ok(html.includes(`rel="canonical" href="${GUIDE_ORIGIN}/"`));
  assert.ok(html.includes(`property="og:url" content="${GUIDE_ORIGIN}/"`));
  assert.ok(html.includes(`property="og:image" content="${GUIDE_ORIGIN}/maxxi-games-devanture.jpg"`));
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
  assert.equal((html.match(/<title>/g) || []).length, 1);
  assert.doesNotMatch(html, /example\.invalid|Ancien titre|Ancienne description/);
  const graph = structuredData(html)['@graph'];
  const business = graph.find(item => item['@type'] === 'LocalBusiness');
  assert.equal(business['@id'], GUIDE_ORIGIN + '/#atelier');
  assert.equal(business.name, 'RépaRapid');
  assert.equal(business.hasMap, 'https://maps.google.com/?cid=1748739119809606083', 'the RépaRapid Google profile, not the homonym in Maine-et-Loire');
  assert.ok(business.sameAs.includes(business.hasMap));
  assert.equal(business.parentOrganization.name, 'Maxxi Games');
  assert.equal(business.parentOrganization.hasMap, 'https://g.page/MaxxiGamesKB');
  assert.equal(business.legalName, 'VESTY GAMES 3');
  assert.equal(business.telephone, '+33158468251');
  assert.equal(business.email, 'contact@reparapid.fr');
  assert.equal(business.logo, GUIDE_ORIGIN + '/reparapid-logo-original.webp');
  assert.deepEqual(business.address, {'@type': 'PostalAddress', streetAddress: '30 bis, avenue de Fontainebleau', postalCode: '94270', addressLocality: 'Le Kremlin-Bicêtre', addressCountry: 'FR'});
  assert.equal(business.openingHoursSpecification.opens, '10:00');
  assert.equal(business.openingHoursSpecification.closes, '20:00');
  assert.deepEqual(business.openingHoursSpecification.dayOfWeek, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => 'https://schema.org/' + day));
  for (const url of business.sameAs) assert.ok(html.includes(`href="${url}"`), 'each social profile is also visible');
  assert.equal(graph.find(item => item['@type'] === 'WebSite').publisher['@id'], business['@id']);
  assert.deepEqual(graph.find(item => item['@type'] === 'WebSite').alternateName, ['Réparapid', 'RépaRapid Le Kremlin-Bicêtre'], 'the site name variants help Google pick the brand as site name');
  assert.equal(graph.find(item => item['@type'] === 'WebPage').about['@id'], business['@id']);
  const service = graph.find(item => item['@type'] === 'Service');
  assert.equal(service.provider['@id'], business['@id']);
  assert.equal(service.url, GUIDE_ORIGIN + repairByMailPage.pathname);
  assert.deepEqual(service.areaServed, {'@type': 'Country', name: 'France'});
  assert.equal(service.availableChannel.name, 'Envoi postal');
  assert.equal(service.availableChannel.serviceUrl, service.url);
  assert.equal(graph.find(item => item['@type'] === 'WebPage').mainEntity['@id'], service['@id']);
  assert.doesNotMatch(JSON.stringify(graph), /aggregateRating|ratingValue|"@type":"Person"|priceRange|foundingDate/);
});

test('homepage rendering is repeatable and refuses to replace unknown application content', async () => {
  const {renderPublicHomeDocument} = await renderer();
  const once = renderPublicHomeDocument({indexHtml: template});
  assert.equal(renderPublicHomeDocument({indexHtml: once}), once);
  assert.equal((once.match(/id="root"/g) || []).length, 1);
  assert.equal((once.match(/id="rp-home-identity"/g) || []).length, 1);
  assert.throws(() => renderPublicHomeDocument({indexHtml: template.replace('<div id="root"></div>', '<div id="root"><p>SYNTHETIC_PRIVATE_DOSSIER</p></div>')}), /conteneur public/i);
  assert.throws(() => renderPublicHomeDocument({indexHtml: '<html><body></body></html>'}), /en-tête|conteneur public/i);
});

test('static forms cannot submit personal information into a URL before JavaScript takes over', async () => {
  const html = (await renderer()).renderPublicHomeDocument({indexHtml: template});
  const contact = /<form class="rp-contact-form"[\s\S]*?<\/form>/.exec(html)[0];
  const controls = [...contact.matchAll(/<(?:input|textarea)\b[^>]*\bname="([^"]+)"[^>]*>/g)];
  assert.equal(controls.length, 4);
  for (const [tag, name] of controls) assert.match(tag, /\bdisabled(?:=|\s|>)/, name);
  assert.match(contact, /<button\b[^>]*\bdisabled=/);
  const picker = /<section class="rp-home-picker"[\s\S]*?<\/section>/.exec(html)[0];
  assert.doesNotMatch(picker, /type="search"/);
  assert.match(picker, /<fieldset\b[^>]*\bdisabled=/);
  assert.doesNotMatch(picker, /type="submit"|Choisir la panne/);
  assert.ok(html.includes('Activez JavaScript'));
  assert.ok(html.includes('href="mailto:contact%40reparapid.fr"'));
});
