import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as guides from '../src/repair-guides-manifest.mjs';
import {consoleGuideSlugs} from '../src/repair-guide-slugs-consoles.mjs';
import {iphoneGuideSlugs} from '../src/repair-guide-slugs-iphone.mjs';
import {androidGuideSlugs} from '../src/repair-guide-slugs-android.mjs';

test('publication dates retain the 24 original guides and the documented 96-guide expansion',()=>{
  const expanded=new Set([...consoleGuideSlugs,...iphoneGuideSlugs,...androidGuideSlugs]);
  assert.equal(expanded.size,96);
  const recent=new Set(guides.guideManifest.filter(page=>page.publishedAt==='2026-12-05').map(page=>page.slug));
  assert.equal(recent.size,48);
  const originals=guides.guideManifest.filter(page=>!expanded.has(page.slug)&&!recent.has(page.slug));
  assert.equal(originals.length,24);
  for(const page of guides.guideManifest){
    const expected=recent.has(page.slug)?'2026-12-05':expanded.has(page.slug)?'2026-10-14':'2026-10-13';
    assert.equal(page.publishedAt,expected,page.slug);
    assert.equal(guides.guidePublishedDate(page.slug),expected,page.slug);
  }
  assert.equal(guides.guidePublishedDate('ps5-bruit-ventilateur-nettoyage'),'2026-10-13');
  assert.equal(guides.guidePublishedDate(iphoneGuideSlugs[0]),'2026-10-14');
});

test('catalog updates reflect their actual expanded collection without inventing a build-time date',()=>{
  assert.equal(guides.GUIDE_PUBLISHED_DATE,'2026-10-13','legacy constant stays compatible');
  assert.equal(guides.guideCatalog.lastmod,'2026-12-05');
  assert.equal(guides.guideCollections.find(page=>page.collection==='consoles').lastmod,'2026-12-05');
  assert.equal(guides.guideCollections.find(page=>page.collection==='smartphones').lastmod,'2026-10-14');
  for(const slug of ['',null,'not-a-published-guide','../ps5-bruit-ventilateur-nettoyage'])assert.throws(()=>guides.guidePublishedDate(slug),/Tutoriel inconnu/);
  assert.ok(guides.guideManifest.every(page=>Object.isFrozen(page)));
});
