import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const compiled=await build({entryPoints:['src/marketing-dashboard.tsx'],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react-dom'],loader:{'.css':'empty'},logLevel:'silent'});
const imported={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),imported,imported.exports);
const {MarketingContent}=imported.exports;
const summary={version:1,scope:'public-site',origin:'https://reparapid.example.invalid',content:{indexablePages:145,guides:120,guideCatalogs:3,servicePages:21,discoveryLinks:132},resources:{sitemap:'https://reparapid.example.invalid/sitemap.xml',robots:'https://reparapid.example.invalid/robots.txt',llms:'https://reparapid.example.invalid/llms.txt'},integrations:{ga4:{configured:true,measurementId:'G-ABCDEF1234'},clarity:{configured:true,projectId:'abc123'}},measurements:{trafficAvailable:false,searchPerformanceAvailable:false}};
const props={data:{repairs:[],consoles:[],clients:[{name:'PRIVATE CUSTOMER',email:'private@example.invalid'}]},summary,days:30,onPeriod(){},now:Date.parse('2026-12-04T12:00:00Z')};
test('dashboard distinguishes first-party requests, technical coverage and external provider reports',()=>{
 const html=renderToStaticMarkup(React.createElement(MarketingContent,props));
 assert.match(html,/Aucune demande du site/);assert.match(html,/145/);assert.match(html,/120/);assert.match(html,/ne sont pas importées/);assert.match(html,/Balise configurée/);
 assert.match(html,/https:\/\/analytics.google.com\/analytics\/web\//);assert.match(html,/https:\/\/clarity.microsoft.com\/projects\/view\/abc123\/dashboard/);
 assert.doesNotMatch(html,/<script|<iframe|PRIVATE CUSTOMER|private@example.invalid|Score SEO|100 %/);
 const links=html.match(/<a\b[^>]*target="_blank"[^>]*>/g)||[];assert.ok(links.length>=5);assert.ok(links.every(link=>link.includes('rel="noopener noreferrer"')));
});
test('missing technical summary retains request reporting without false configured claims',()=>{
 const html=renderToStaticMarkup(React.createElement(MarketingContent,{...props,summary:null}));
 assert.match(html,/Du site à l’atelier/);assert.doesNotMatch(html,/Balise configurée|145|132/);
 assert.match(html,/aria-pressed="true"[^>]*>30 jours/);assert.match(html,/aria-label="Nombre de nouvelles demandes du site par semaine"/);
});
