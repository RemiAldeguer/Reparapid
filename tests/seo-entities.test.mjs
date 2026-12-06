import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadGuideRenderer, loadLegacyRenderer} from '../scripts/generate-repair-guides.mjs';
import {publicHomeStructuredData} from '../src/site-identity.mjs';
import {GUIDE_ORIGIN, guidePublishedDate} from '../src/repair-guides-manifest.mjs';
import {repairByMailPage, repairByMailSummary} from '../src/repair-services-manifest.mjs';

const graphFrom = html => JSON.parse(/<script type="application\/ld\+json">([^]*?)<\/script>/.exec(html)[1])['@graph'];
const workshopId = GUIDE_ORIGIN + '/#atelier', websiteId = GUIDE_ORIGIN + '/#site';

function assertWorkshop(graph) {
  const expected = publicHomeStructuredData()['@graph'].find(item => item['@id'] === workshopId);
  assert.equal(graph.filter(item => item['@id'] === workshopId).length, 1);
  assert.deepEqual(graph.find(item => item['@id'] === workshopId), expected);
  const website = graph.find(item => item['@id'] === websiteId);
  assert.equal(website['@type'], 'WebSite');
  assert.deepEqual(website.publisher, {'@id': workshopId});
  for (const entity of graph) {
    assert.notEqual(entity['@type'], 'Person', 'no invented named author');
    assert.equal(entity.aggregateRating, undefined, 'no invented aggregate rating');
    assert.equal(entity.review, undefined, 'no invented review');
  }
}

test('Legacy public pages resolve their workshop and website to the same factual identity as home', async () => {
  const renderer = await loadLegacyRenderer();
  for (const pathname of ['/a-propos/', '/consoles/sony/', '/accueil/smartphones/']) {
    const html = renderer.renderLegacyDocument({pathname, stylesheets: []});
    const graph = graphFrom(html);
    assertWorkshop(graph);
    const page = graph.find(item => item['@id'] === GUIDE_ORIGIN + pathname + '#page');
    assert.deepEqual(page.about, {'@id': workshopId});
    assert.deepEqual(page.isPartOf, {'@id': websiteId});
    if (pathname === '/accueil/smartphones/') {
      assert.equal(page.mentions, undefined);
      assert.ok(!html.includes(repairByMailSummary));
    } else {
      const service = graph.find(item => item['@id'] === page.mentions['@id']);
      assert.equal(service.url, GUIDE_ORIGIN + repairByMailPage.pathname);
      assert.ok(html.split('</head>')[1].includes(repairByMailSummary));
      assert.ok(html.includes('href="' + repairByMailPage.pathname + '"'));
    }
  }
});

test('Console and smartphone articles resolve publisher and organizational author without changing publication dates', async () => {
  const renderer = await loadGuideRenderer();
  for (const slug of ['ps5-bruit-ventilateur-nettoyage', 'iphone-11-remplacer-batterie']) {
    const graph = graphFrom(renderer.renderGuideDocument({slug, stylesheets: []}));
    assertWorkshop(graph);
    const article = graph.find(item => item['@type'] === 'Article');
    assert.deepEqual(article.author, {'@id': workshopId});
    assert.deepEqual(article.publisher, {'@id': workshopId});
    assert.deepEqual(article.isPartOf, {'@id': websiteId});
    assert.equal(article.datePublished, guidePublishedDate(slug));
    assert.equal(article.dateModified, undefined, 'publishing the schema does not invent an editorial update');
    assert.equal(article.mainEntityOfPage, GUIDE_ORIGIN + '/guides/' + slug + '/');
  }
});

test('Guide collections use the shared publisher and workshop with canonical public URLs', async () => {
  const renderer = await loadGuideRenderer();
  for (const collection of [undefined, 'consoles', 'smartphones']) {
    const graph = graphFrom(renderer.renderGuideDocument({collection, stylesheets: []}));
    assertWorkshop(graph);
    const page = graph.find(item => item['@type'] === 'CollectionPage');
    assert.deepEqual(page.isPartOf, {'@id': websiteId});
    assert.deepEqual(page.about, {'@id': workshopId});
    assert.ok(page.mainEntity.itemListElement.every(item => item.url.startsWith(GUIDE_ORIGIN + '/guides/')));
  }
});
