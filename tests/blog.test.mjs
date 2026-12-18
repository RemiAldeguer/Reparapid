import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blogArticles, BLOG_INDEX_PATH, BLOG_UPDATED_DATE} from '../src/blog-manifest.mjs';
import {repairServiceDocuments} from '../src/repair-services-manifest.mjs';
import {legacyPages} from '../src/legacy-site-manifest.mjs';
import {guideManifest, GUIDE_ORIGIN} from '../src/repair-guides-manifest.mjs';
import {priceGridGroups, priceGridAmount} from '../src/price-grid-manifest.mjs';
import {guideSitemap, loadLegacyRenderer, loadServiceRenderer} from '../scripts/generate-repair-guides.mjs';

const services = loadServiceRenderer(), legacy = loadLegacyRenderer();
const graphFrom = html => JSON.parse(/<script type="application\/ld\+json">([^]*?)<\/script>/.exec(html)[1])['@graph'];
const visibleText = html => html.replace(/<script[^]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/&#x27;/g, '’');

test('every article is a published document under the blog index, listed in the sitemap', () => {
  assert.ok(blogArticles.length >= 3);
  assert.ok(legacyPages.some(page => page.pathname === BLOG_INDEX_PATH && page.lastmod === BLOG_UPDATED_DATE));
  const xml = guideSitemap();
  for (const article of blogArticles) {
    assert.ok(article.pathname.startsWith(BLOG_INDEX_PATH) && article.pathname.endsWith('/'));
    assert.ok(repairServiceDocuments.includes(article));
    assert.ok(article.description.length <= 160, article.slug);
    assert.ok(xml.includes(`<loc>${GUIDE_ORIGIN}${article.pathname}</loc><lastmod>${article.lastmod}</lastmod>`));
  }
});

test('an article page has one title, a canonical address, a dated BlogPosting and only links that exist', async () => {
  const {renderServiceDocument} = await services;
  const known = new Set(['/', '/guides/', '/guides/consoles/', ...legacyPages.map(page => page.pathname), ...repairServiceDocuments.map(page => page.pathname), ...guideManifest.map(page => page.pathname)]);
  for (const article of blogArticles) {
    const html = renderServiceDocument({pathname: article.pathname, stylesheets: ['/assets/index-abcd1234.css']});
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(html.includes(`<title>${article.title} – RépaRapid</title>`.replaceAll('’', '’')));
    assert.ok(html.includes(`rel="canonical" href="${GUIDE_ORIGIN}${article.pathname}"`));
    assert.ok(html.includes('property="og:type" content="article"'));
    const graph = graphFrom(html), posting = graph.find(item => item['@type'] === 'BlogPosting');
    assert.equal(posting.url, GUIDE_ORIGIN + article.pathname);
    assert.equal(posting.datePublished, article.publishedAt);
    assert.equal(posting.author['@id'], graph.find(item => item['@type'] === 'LocalBusiness')['@id']);
    assert.deepEqual(graph.find(item => item['@type'] === 'BreadcrumbList').itemListElement.map(item => item.item), [GUIDE_ORIGIN + '/', GUIDE_ORIGIN + BLOG_INDEX_PATH, GUIDE_ORIGIN + article.pathname]);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    for (const [, href] of main.matchAll(/href="(\/[^"#]*)"/g)) assert.ok(known.has(href), `${article.slug} links to an unknown page: ${href}`);
    for (const [, href] of main.matchAll(/href="(https?:[^"]+)"/g)) assert.ok(href.startsWith('https://'), href);
    for (const other of blogArticles.filter(item => item !== article)) assert.ok(main.includes(`href="${other.pathname}"`));
    assert.ok(main.includes('href="/#/demande-reparation"'));
  }
});

test('a price quoted in an article is the price of the published grid', async () => {
  const {renderServiceDocument} = await services;
  const gridPrices = new Set(priceGridGroups.flatMap(group => group.devices.flatMap(device => device.lines.filter(line => line.price).map(line => priceGridAmount(line.price).replace(/\s/g, ' ')))));
  let quoted = 0;
  for (const article of blogArticles) {
    const text = visibleText(renderServiceDocument({pathname: article.pathname, stylesheets: []}));
    for (const [amount] of text.matchAll(/\d+(?:,\d{2})?\s€/g)) { quoted++; assert.ok(gridPrices.has(amount.replace(/\s/g, ' ')), `${article.slug}: ${amount} is not in the grid`); }
  }
  assert.ok(quoted >= 10);
});

test('the blog index presents every article before the tutorials', async () => {
  const {renderLegacyDocument} = await legacy;
  const html = renderLegacyDocument({pathname: BLOG_INDEX_PATH, stylesheets: []});
  for (const article of blogArticles) assert.ok(html.includes(`href="${article.pathname}"`));
  assert.ok(html.indexOf(blogArticles[0].pathname) < html.indexOf('/guides/'+'ps5-bruit-ventilateur-nettoyage'));
  const list = graphFrom(html).find(item => item['@type'] === 'CollectionPage').mainEntity.itemListElement;
  assert.deepEqual(list.slice(0, blogArticles.length).map(item => item.url), blogArticles.map(article => GUIDE_ORIGIN + article.pathname));
});
