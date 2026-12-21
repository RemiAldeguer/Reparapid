import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repairByMailPage, repairByMailSummary, servicePages, serviceForGuide, servicePriceDevices} from '../src/repair-services-manifest.mjs';
import {priceGridLinePrice} from '../src/price-grid-manifest.mjs';
import {GUIDE_ORIGIN} from '../src/repair-guides-manifest.mjs';
import {loadServiceRenderer} from '../scripts/generate-repair-guides.mjs';
import {publicConsoleRepairService} from '../src/site-identity.mjs';

const renderer = loadServiceRenderer();
const graphFrom = html => JSON.parse(/<script type="application\/ld\+json">([^]*?)<\/script>/.exec(html)[1])['@graph'];
const expected=['ps5','switch-2','xbox-series','ps4','switch','xbox-one'];
test('six service destinations match real intake families and contextual guides never cross models',()=>{
 assert.deepEqual(servicePages.map(p=>p.modelId),expected);
 assert.equal(new Set(servicePages.map(p=>p.pathname)).size,6);
 assert.equal(serviceForGuide({slug:'ps5-bruit-ventilateur-nettoyage',model:'PlayStation 5',family:'PlayStation'}).modelId,'ps5');
 assert.equal(serviceForGuide({slug:'switch-oled-pas-image-tv',model:'Nintendo Switch OLED',family:'Nintendo'}).modelId,'switch');
 assert.equal(serviceForGuide({slug:'xbox-one-alimentation-demarrage',model:'Xbox One',family:'Xbox'}).modelId,'xbox-one');
 assert.equal(serviceForGuide({slug:'iphone-11-remplacer-batterie',model:'iPhone 11',family:'iPhone'}),undefined);
});
test('each service is a substantive visible page with canonical, exact-model CTA and resolved identity',async()=>{
 const {renderServiceDocument} = await renderer;
 for(const page of servicePages){
  const html=renderServiceDocument({pathname:page.pathname,stylesheets:['/assets/index-abcd1234.css']});
  assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.match(html,new RegExp('canonical" href="https://reparapid.fr'+page.pathname));
  assert.ok(html.includes('/#/demande-reparation?modele='+page.modelId));assert.ok(html.includes('30 bis, avenue de Fontainebleau'));
  assert.ok(html.includes('Le Kremlin-Bicêtre'));assert.ok(html.includes('Sources constructeur'));assert.ok(html.includes('Questions fréquentes'));
  assert.ok(html.includes('<h1>' + page.title + '</h1>'));
  assert.ok(html.split('</head>')[1].includes(repairByMailSummary));
  const hero=html.slice(html.indexOf('<h1>'),html.indexOf('id="prix"'));
  for(const text of ['avis Google','Aucuns frais de diagnostic','garantie 1 an'])assert.ok(hero.includes(text),text);
  assert.ok(hero.indexOf('rl-primary')<hero.indexOf('rl-postal-summary'),'the request button comes before the postal explanation');
  assert.ok(html.includes('class="rl-sticky-call" href="tel:+33158468251"'));
  assert.ok(html.includes('href="'+repairByMailPage.pathname+'"'));
  const graph=graphFrom(html);
  const service=graph.find(e=>e['@type']==='Service');
  const {hasOfferCatalog,...identity}=service;
  assert.deepEqual(identity,publicConsoleRepairService(page));
  // Every price on the page comes from the shop price grid, in the visible table and in the structured data.
  const lines=servicePriceDevices(page.modelId).flatMap(device=>device.lines),priced=lines.filter(line=>line.mode==='fixed'||line.mode==='from');
  for(const line of lines)assert.ok(html.includes('<td>'+priceGridLinePrice(line)+'</td>'),page.modelId+' '+line.label);
  assert.equal(hasOfferCatalog?.itemListElement.length||0,priced.length);
  assert.ok(page.description.length<=165,page.description);assert.ok(html.includes('7 jours sur 7'));
  assert.equal(service.provider['@id'],GUIDE_ORIGIN+'/#atelier');
  const document=graph.find(e=>e['@type']==='WebPage');
  assert.equal(document.datePublished,'2026-12-04');
  assert.equal(document.dateModified,page.lastmod);
  assert.ok(graph.some(e=>e['@type']==='BreadcrumbList'));assert.ok(graph.some(e=>e['@type']==='LocalBusiness'));
  assert.doesNotMatch(html,/aggregateRating|certifi[eé] par|réparation garantie en|<iframe|onerror=/i);
 }
 assert.throws(()=>renderServiceDocument({pathname:'/not-a-service/',stylesheets:[]}));
});

test('the postal service page answers customer questions in HTML and links back to each canonical console page', async () => {
  const {renderServiceDocument} = await renderer;
  const html = renderServiceDocument({pathname: repairByMailPage.pathname, stylesheets: []});
  const body = html.split('</head>')[1];
  assert.ok(html.includes('<title>' + repairByMailPage.title + ' – RépaRapid</title>'));
  assert.ok(html.includes('rel="canonical" href="' + GUIDE_ORIGIN + repairByMailPage.pathname + '"'));
  assert.equal((body.match(/<h1\b/g) || []).length, 1);
  for (const text of [repairByMailSummary, 'Le Kremlin-Bicêtre', '30 bis, avenue de Fontainebleau', 'conservez le talon',
    'réglez le transport aller', 'devis dans votre espace client après le diagnostic', 'incluse sans frais supplémentaires',
    'Les éventuels frais de retour sont indiqués dans votre dossier', 'une offre de rachat pour pièces']) assert.ok(body.includes(text), text);
  assert.match(body, /href="\/#\/demande-reparation"/);
  assert.doesNotMatch(body, /<script\b|<form\b/);
  for (const page of servicePages) assert.ok(body.includes('href="' + page.pathname + '"'));
  const graph = graphFrom(html);
  const service = graph.find(node => node['@type'] === 'Service');
  assert.deepEqual(service, publicConsoleRepairService());
  assert.equal(graph.find(node => node['@type'] === 'WebPage').mainEntity['@id'], service['@id']);
});
