import {test} from 'node:test';
import assert from 'node:assert/strict';
import {servicePages,serviceForGuide} from '../src/repair-services-manifest.mjs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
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
 const bundle=await build({entryPoints:['src/repair-services.tsx'],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react-dom/server'],loader:{'.css':'empty'},logLevel:'silent'});
 const module={exports:{}};new Function('require','module','exports',bundle.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
 module.exports.validateServiceContent();
 for(const page of servicePages){
  const html=module.exports.renderServiceDocument({pathname:page.pathname,stylesheets:['/assets/index-abcd1234.css']});
  assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.match(html,new RegExp('canonical" href="https://reparapid.fr'+page.pathname));
  assert.ok(html.includes('/#/demande-reparation?modele='+page.modelId));assert.ok(html.includes('30 bis, avenue de Fontainebleau'));
  assert.ok(html.includes('Le Kremlin-Bicêtre'));assert.ok(html.includes('Sources constructeur'));assert.ok(html.includes('Questions fréquentes'));
  const graph=JSON.parse(/<script type="application\/ld\+json">([^]*?)<\/script>/.exec(html)[1])['@graph'];
  assert.equal(graph.find(e=>e['@type']==='Service').provider['@id'],'https://reparapid.fr/#atelier');
  assert.ok(graph.some(e=>e['@type']==='BreadcrumbList'));assert.ok(graph.some(e=>e['@type']==='LocalBusiness'));
  assert.doesNotMatch(html,/aggregateRating|certifi[eé] par|réparation garantie en|<iframe|onerror=/i);
 }
 assert.throws(()=>module.exports.renderServiceDocument({pathname:'/not-a-service/',stylesheets:[]}));
});
