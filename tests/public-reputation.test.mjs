import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const compiled=await build({entryPoints:['src/public-reputation.tsx'],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react-dom'],loader:{'.css':'empty'},logLevel:'silent'});
const imported={exports:{}};
new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),imported,imported.exports);
const render=source=>{
  const html=renderToStaticMarkup(React.createElement(imported.exports.PublicReputation,{source}));
  const decoded=html.replaceAll('&#x27;',"'").replaceAll('&quot;','"').replaceAll('&amp;','&');
  return {html,decoded,text:decoded.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')};
};
const {html,decoded,text}=render('maxxi');
const home=render('reparapid');
const reparapidGoogle='https://www.google.com/maps/search/?api=1&query=Reparapid%20Le%20Kremlin-Bicetre&query_place_id=ChIJIxKphttx5kcRw7EU2fbERBg';
const google='https://g.page/MaxxiGamesKB';
const gamepedia='https://www.gamepedia.fr/magasins-de-jeux-video/94043-le-kremlin-bicetre/cjhccaffbcfhddjhbij.htm';
const magasinTel='https://magasin.tel/f/maxxi-games-kb-jeux-videos-tcg-pokemon-one-piece-reparation-telephones-consoles-manettes-5589139/';

test('reputation shows one dated Google snapshot for the whole Maxxi Games shop',()=>{
  assert.match(html,/<section\b[^>]*id="rp-google-reviews"[^>]*aria-labelledby="rp-reviews-title"/);
  assert.match(text,/4,6\s*\/\s*5/);
  assert.equal((text.match(/427/g)||[]).length,1);
  assert.match(text,/427 avis Google/);
  assert.match(text,/vente et de réparation/);
  assert.match(html,/<time dateTime="2026-12-04">4 décembre 2026<\/time>/);
  assert.ok(html.includes('href="'+google+'"'));
});

test('excerpts preserve exactly the supplied words, authors and visit months',()=>{
  const quotes=[...decoded.matchAll(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/g)].map(match=>match[1].replace(/<[^>]+>/g,'').trim());
  assert.deepEqual(quotes,[
    'Merci au technicien, ma switch marche !!! Youpiii',
    "a fait un rapide diagnostic et l'a réparée",
    'Technicien qui connaît très bien son métier.',
  ]);
  for(const name of ['Roman Morliere','Frédéric H2P','azelina hideur'])assert.ok(text.includes(name),name);
  for(const [month,label] of [['2026-11','novembre 2026'],['2024-12','décembre 2024'],['2024-11','novembre 2024']]){
    assert.ok(html.includes('<time dateTime="'+month+'">'+label+'</time>'));
  }
  assert.equal((text.match(/Visité en/g)||[]).length,3);
  assert.equal((html.match(/aria-label="5 étoiles sur 5"/g)||[]).length,3);
  assert.match(text,/extraits d’avis cinq étoiles/);
  assert.doesNotMatch(text,/publié le|publiés le|l’a réparée/i);
});

test('directory links disclose that they repeat Google reviews without adding ratings',()=>{
  for(const url of [gamepedia,magasinTel])assert.ok(html.includes('href="'+url+'"'));
  assert.match(text,/Gamepedia et Magasin\.tel reprennent des avis Google/);
  assert.equal((text.match(/Avis Google repris/g)||[]).length,2);
  assert.equal((text.match(/Retrouver Maxxi Games/g)||[]).length,3);
  assert.equal((text.match(/4,6/g)||[]).length,1);
});

test('reputation is static accessible HTML without embedded third parties or review schema',()=>{
  for(const {html,text} of [render('maxxi'),home]){
  assert.doesNotMatch(html,/<(?:script|iframe|object|embed)\b|\b(?:src|srcset)="https?:|aggregateRating|ratingValue|reviewCount|schema\.org|application\/ld\+json/i);
  const links=(html.match(/<a\b[^>]*>/g)||[]).filter(link=>!link.includes('href="/maxxi-games/"'));
  assert.ok(links.length>=1);
  for(const link of links){
    assert.match(link,/target="_blank"/);
    assert.match(link,/rel="noopener noreferrer"/);
  }
  assert.doesNotMatch(text,/en direct|temps réel|avis vérifiés|profil vérifié|partenaire officiel/i);
  }
});

test('homepage shows the RépaRapid Google listing and links to the Maxxi Games page',()=>{
  assert.equal(render().html,home.html,'RépaRapid is the default source');
  assert.match(home.text,/AVIS GOOGLE · RÉPARAPID/);
  assert.match(home.text,/4,9\s*\/\s*5/);
  assert.match(home.text,/93 avis Google/);
  assert.match(home.html,/<time dateTime="2026-12-08">8 décembre 2026<\/time>/);
  assert.ok(home.html.includes('href="'+reparapidGoogle.replaceAll('&','&amp;')+'"'));
  assert.ok(!home.html.includes('g.page/MaxxiGamesKB'));
  const quotes=[...home.decoded.matchAll(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/g)].map(match=>match[1].trim());
  assert.deepEqual(quotes,[
    'manette réparé super rapidement et super service ! Je recommande !',
    'le service est excellent et rapide.',
    "le technicien qui était super sympa puisqu'il a pris son temps pour nous expliquer les démarches des réparations et les changements de pièce.",
  ]);
  for(const name of ['XevilHaxx','Farid','atef ben rhouma'])assert.ok(home.text.includes(name),name);
  assert.doesNotMatch(home.text,/Visité en|Gamepedia|Magasin\.tel|4,6/);
  assert.match(home.html,/<a class="rp-reputation-shop-link" href="\/maxxi-games\/">/);
  assert.match(home.text,/Voir les avis Maxxi Games/);
});
