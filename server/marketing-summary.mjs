import {guideCatalog,guideCollections,guideManifest} from '../src/repair-guides-manifest.mjs';
import {repairServiceDocuments} from '../src/repair-services-manifest.mjs';
import {legacyPages} from '../src/legacy-site-manifest.mjs';
import {discoveryServices} from '../src/geo-discovery-manifest.mjs';
import {trackingConfiguration} from '../src/site-privacy-policy.mjs';
import {resolvePublicSiteOrigin} from '../src/public-site-origin.mjs';

export const MARKETING_SCRIPT_ID='reparapid-marketing-summary';
export const MARKETING_HTML_MAX_BYTES=2*1024*1024;
export class MarketingSummaryError extends Error {constructor(){super('La synthèse marketing de cette version est indisponible.');this.status=503;}}
const requireValue=ok=>{if(!ok)throw new MarketingSummaryError();};
function exact(value,keys){requireValue(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));}
const integer=value=>Number.isSafeInteger(value)&&value>=0&&value<=1000000;

export function buildMarketingSummary(environment={}){
 const tracking=trackingConfiguration(environment),catalogs=[guideCatalog,...guideCollections];
 return validateMarketingSummary({version:1,scope:'public-site',origin:tracking.origin,
  content:{indexablePages:1+guideManifest.length+catalogs.length+legacyPages.length+repairServiceDocuments.length,guides:guideManifest.length,guideCatalogs:catalogs.length,servicePages:legacyPages.length+repairServiceDocuments.length,discoveryLinks:1+discoveryServices.length+catalogs.length+guideManifest.length+repairServiceDocuments.length},
  resources:{sitemap:tracking.origin+'/sitemap.xml',robots:tracking.origin+'/robots.txt',llms:tracking.origin+'/llms.txt'},
  integrations:{ga4:{configured:Boolean(tracking.ga4Id),measurementId:tracking.ga4Id},clarity:{configured:Boolean(tracking.clarityId),projectId:tracking.clarityId}},
  measurements:{trafficAvailable:false,searchPerformanceAvailable:false}});
}
export function validateMarketingSummary(value,expectedOrigin){
 try{
  exact(value,['version','scope','origin','content','resources','integrations','measurements']);
  requireValue(value.version===1&&value.scope==='public-site'&&typeof value.origin==='string'&&resolvePublicSiteOrigin(value.origin)===value.origin&&(!expectedOrigin||value.origin===expectedOrigin));
  exact(value.content,['indexablePages','guides','guideCatalogs','servicePages','discoveryLinks']);
  const c=value.content;requireValue(Object.values(c).every(integer)&&c.indexablePages===1+c.guides+c.guideCatalogs+c.servicePages&&c.discoveryLinks<=c.indexablePages);
  exact(value.resources,['sitemap','robots','llms']);for(const [key,pathname]of [['sitemap','/sitemap.xml'],['robots','/robots.txt'],['llms','/llms.txt']])requireValue(value.resources[key]===value.origin+pathname);
  exact(value.integrations,['ga4','clarity']);exact(value.integrations.ga4,['configured','measurementId']);exact(value.integrations.clarity,['configured','projectId']);
  const ga=value.integrations.ga4,clarity=value.integrations.clarity;
  requireValue(typeof ga.configured==='boolean'&&typeof ga.measurementId==='string'&&(!ga.measurementId||/^G-[A-Z0-9]{6,20}$/.test(ga.measurementId))&&ga.configured===Boolean(ga.measurementId));
  requireValue(typeof clarity.configured==='boolean'&&typeof clarity.projectId==='string'&&(!clarity.projectId||/^[a-z0-9]{6,24}$/.test(clarity.projectId))&&clarity.configured===Boolean(clarity.projectId));
  exact(value.measurements,['trafficAvailable','searchPerformanceAvailable']);requireValue(value.measurements.trafficAvailable===false&&value.measurements.searchPerformanceAvailable===false);
  return value;
 }catch{throw new MarketingSummaryError();}
}
const scripts=()=>/<script\b[^>]*\bid=["']reparapid-marketing-summary["'][^>]*>[\s\S]*?<\/script\s*>/gi;
export function withMarketingSummary(html,value){
 validateMarketingSummary(value);requireValue(typeof html==='string'&&/<\/head>/i.test(html));
 const clean=html.replace(scripts(),'');
 const json=JSON.stringify(value).replaceAll('<','\\u003c');
 return clean.replace(/<\/head>/i,()=>`<script id="${MARKETING_SCRIPT_ID}" type="application/json">${json}</script></head>`);
}
export function readMarketingSummary(html,expectedOrigin){
 try{
  requireValue(typeof html==='string'&&new TextEncoder().encode(html).length<=MARKETING_HTML_MAX_BYTES);
  const found=[...html.matchAll(scripts())];requireValue(found.length===1);
  const body=/^<script id="reparapid-marketing-summary" type="application\/json">([\s\S]*)<\/script>$/.exec(found[0][0]);
  requireValue(body&&new TextEncoder().encode(body[1]).length<=65536);
  return validateMarketingSummary(JSON.parse(body[1]),expectedOrigin);
 }catch{throw new MarketingSummaryError();}
}
