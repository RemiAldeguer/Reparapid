import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:"export {relatedRepairGuides} from './src/repair-guide-related';export {repairGuides} from './src/repair-guides-content';",resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false,logLevel:'silent'});
const imported={exports:{}};new Function('module','exports',result.outputFiles[0].text)(imported,imported.exports);
const {relatedRepairGuides,repairGuides}=imported.exports;
const item=(slug,model,family='PlayStation')=>({slug,model,family});
test('related guides prefer the precise model before another model with a similar fault',()=>{
 const current=item('ps5-bruit-ventilateur-nettoyage','PS5 et variantes');
 const same=item('ps5-installer-ssd-m2','PS5 · référence à vérifier');
 const other=item('ps4-bruit-ventilateur-nettoyage','PS4');
 const foreign=item('ps5-remplacer-batterie','PS5','Nintendo');
 assert.deepEqual(relatedRepairGuides(current,[current,other,foreign,same],1),[same]);
 const iphone=item('iphone-11-remplacer-batterie','iPhone 11 standard');
 const sibling=item('iphone-11-microphone','iPhone 11 et variantes');
 assert.deepEqual(relatedRepairGuides(iphone,[iphone,item('iphone-11-pro-boutons-volume','iPhone 11 Pro'),sibling],1),[sibling]);
});
test('fault topics come from explicit slugs and stable circular ties distribute navigation',()=>{
 const current=item('ps5-charge-usb-c','PS5');
 const charging=item('ps3-remplacer-batterie','PS3');
 assert.deepEqual(relatedRepairGuides(current,[current,item('ps4-ecran-noir','PS4'),charging],1),[charging]);
 const family=['alpha','beta','gamma','delta','epsilon'].map((slug,i)=>item(slug,'Model '+i));
 assert.deepEqual(relatedRepairGuides(family[3],family).map(g=>g.slug),['epsilon','alpha','beta']);
 const noisy=family.map(g=>({...g,title:'PS5 réparation charge image',description:'Charge console Google SEO réparation'}));
 assert.deepEqual(relatedRepairGuides(noisy[3],noisy).map(g=>g.slug),['epsilon','alpha','beta']);
 assert.deepEqual(relatedRepairGuides(family[0],[family[0],family[1],family[1]],10),[family[1]]);
 assert.deepEqual(relatedRepairGuides(family[0],family,0),[]);
 assert.throws(()=>relatedRepairGuides(family[0],family,-1),RangeError);
});
test('optical-disc troubleshooting never recommends hard-drive work',()=>{
 const bySlug=slug=>repairGuides.find(guide=>guide.slug===slug);
 const optical=relatedRepairGuides(bySlug('ps4-disque-non-reconnu'),repairGuides);
 assert.equal(optical[0]?.slug,'ps4-ejecter-disque-manuellement');
 assert.ok(!optical.some(guide=>guide.slug==='ps4-remplacer-disque-dur'));
});
test('console power troubleshooting excludes controller and accessory batteries',()=>{
 const bySlug=slug=>repairGuides.find(guide=>guide.slug===slug);
 const power=relatedRepairGuides(bySlug('xbox-one-alimentation-demarrage'),repairGuides);
 assert.ok(!power.some(guide=>guide.slug==='xbox-manette-series-piles-charge'));
 assert.ok(power.every(guide=>!/(?:manette|controller|elite)/.test(guide.slug)));
});
test('the expanded 168-guide catalogue keeps valid same-family links with broader destination coverage',()=>{
 assert.equal(repairGuides.length,168);
 const previous=new Set(),next=new Set();
 const frozen=repairGuides.map(g=>Object.freeze({...g}));Object.freeze(frozen);
 for(const guide of frozen){
  const old=frozen.filter(g=>g.family===guide.family&&g.slug!==guide.slug).slice(0,3);old.forEach(g=>previous.add(g.slug));
  const selected=relatedRepairGuides(guide,frozen);selected.forEach(g=>next.add(g.slug));
  assert.ok(selected.length>0&&selected.length<=Math.min(3,frozen.filter(g=>g.family===guide.family).length-1),'fewer related links are allowed when another device or operation is incompatible');
  assert.equal(new Set(selected.map(g=>g.slug)).size,selected.length);
  assert.ok(selected.every(g=>g.family===guide.family&&g.slug!==guide.slug&&frozen.includes(g)));
  assert.deepEqual(relatedRepairGuides(guide,frozen),selected);
 }
 assert.ok(next.size>previous.size,`${previous.size} former destinations, ${next.size} new destinations`);
});
