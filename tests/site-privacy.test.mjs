import test from 'node:test';
import assert from 'node:assert/strict';
import {trackingConfiguration,createConsent,parseConsent,trackingPage,consentCookieNames,CONSENT_DURATION,privateDocumentTarget} from '../src/site-privacy-policy.mjs';
import {createSiteTracking,clearTrackingCookies} from '../src/site-tracking.mjs';
import {build} from 'esbuild';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';

const at=Date.UTC(2026,11,1),origin='https://reparapid.example';
test('Tracking identifiers are optional and strict public values, never arbitrary script URLs',()=>{
  assert.deepEqual(trackingConfiguration({PUBLIC_SITE_ORIGIN:origin}),{origin,ga4Id:'',clarityId:''});
  assert.deepEqual(trackingConfiguration({PUBLIC_SITE_ORIGIN:origin,PUBLIC_GA4_ID:'G-TEST123456',PUBLIC_CLARITY_ID:'test123456'}),{origin,ga4Id:'G-TEST123456',clarityId:'test123456'});
  for(const env of [{PUBLIC_GA4_ID:'https://evil.example/x.js'},{PUBLIC_CLARITY_ID:'x\" onload=alert(1)'},{PUBLIC_GA4_ID:'secret-value'},{PUBLIC_SITE_ORIGIN:'https://user:pass@example.com'},{PUBLIC_SITE_ORIGIN:'http://example.com'},{PUBLIC_SITE_ORIGIN:'https://example.com/path'}])assert.throws(()=>trackingConfiguration({PUBLIC_SITE_ORIGIN:origin,...env}));
});
test('Consent records explicit independent choices for 180 days',()=>{
  const consent=createConsent({analytics:true,movement:false},at);
  assert.equal(consent.expiresAt,at+CONSENT_DURATION);assert.equal(CONSENT_DURATION,180*86400000);
  assert.deepEqual(parseConsent(JSON.stringify(consent),at+1),consent);
  assert.equal(parseConsent(JSON.stringify(consent),consent.expiresAt),null);
  assert.equal(parseConsent(JSON.stringify(consent),at-120000),null);
  assert.deepEqual(parseConsent(JSON.stringify(createConsent({analytics:false,movement:false},at)),at).analytics,false);
});
test('Missing, corrupt, stale or forged consent never grants tracking',()=>{
  const valid=createConsent({analytics:true,movement:true},at);
  for(const raw of [null,'','{',JSON.stringify(true),JSON.stringify([]),JSON.stringify({...valid,version:0}),JSON.stringify({...valid,analytics:'true'}),JSON.stringify({...valid,expiresAt:at+10*CONSENT_DURATION}),JSON.stringify({...valid,unknown:true})])assert.equal(parseConsent(raw,at),null);
  assert.throws(()=>createConsent({analytics:true,movement:'yes'},at));
});
test('Public tracking uses known pages and emits canonical paths without hashes or parameters',()=>{
  for(const url of [origin+'/',origin+'/#/accueil',origin+'/#/accueil?section=rp-contact',origin+'/#rp-how',origin+'/guides/',origin+'/guides/ps5-bruit-ventilateur-nettoyage/',origin+'/consoles/sony/']){
    const page=trackingPage(url,origin);assert.ok(page,url);assert.ok(!page.url.includes('#')&&!page.url.includes('?'));
  }
  assert.equal(trackingPage(origin+'/index.html#/accueil',origin).url,origin+'/');
});
test('Forms, accounts, backoffice, identifiers, private fragments and unknown pages are excluded',()=>{
  for(const path of ['/#/demande-reparation?modele=ps5','/#/espace-client','/#/connexion','/#/dashboard','/#/repairs/SECRET_CUSTOMER','/#/bank-transfers','/?email=private@example.invalid','/#/accueil?email=private@example.invalid','/guides/?q=PRIVATE','/guides/#/espace-client','/guides/inconnu/','/api/client/portal','/politique-de-cookies-ue/'])assert.equal(trackingPage(origin+path,origin),null,path);
  assert.equal(trackingPage('https://other.example/',origin),null);
  assert.equal(trackingPage('http://reparapid.example/',origin),null);
});
test('Cookie withdrawal targets only analytics cookies and preserves login cookies',()=>{
  const cookies='_ga=123; _ga_TEST=abc; _clck=abc; _clsk=abc; __Host-clinique_session=SECRET; autre=ok';
  assert.deepEqual(consentCookieNames(cookies),['_ga','_ga_TEST','_clck','_clsk']);
});

const config={origin,ga4Id:'G-TEST123456',clarityId:'test123456'};
function trackingFixture(page=trackingPage(origin+'/',origin),configuration=config){
  const scripts=[],attributes=[],deletions=[];
  const win={location:{origin}};
  const doc={head:{append:script=>scripts.push(script)},createElement:()=>({remove(){this.removed=true;}}),documentElement:{setAttribute:(...args)=>attributes.push(args)}};
  Object.defineProperty(doc,'cookie',{get:()=> '_ga=test; _clck=test; __Host-clinique_session=SYNTHETIC',set:value=>deletions.push(value)});
  return {win,doc,scripts,attributes,deletions,tracking:createSiteTracking(win,doc,configuration,page)};
}
test('No provider script, queue or cookie operation before consent, on refusal, or on excluded pages',()=>{
  for(const record of [null,createConsent({analytics:false,movement:false},at)]){
    const f=trackingFixture();f.tracking.apply(record);
    assert.equal(f.scripts.length,0);assert.equal(f.win.gtag,undefined);assert.equal(f.win.clarity,undefined);assert.deepEqual(f.deletions,[]);
  }
  for(const f of [trackingFixture(null),trackingFixture(undefined,{origin,ga4Id:'',clarityId:''})]){
    f.tracking.apply(createConsent({analytics:true,movement:true},at));assert.equal(f.scripts.length,0);
  }
  const foreign=trackingFixture();foreign.win.location.origin='https://unconfigured.example';
  foreign.tracking.apply(createConsent({analytics:true,movement:true},at));assert.equal(foreign.scripts.length,0);
});
test('Independent opt-ins load each provider once and send public canonical metadata with advertising denied',()=>{
  const f=trackingFixture();
  f.tracking.apply({analytics:true,movement:false});
  assert.deepEqual(f.scripts.map(script=>script.src),['https://www.googletagmanager.com/gtag/js?id=G-TEST123456']);
  assert.equal(f.win.clarity,undefined);
  const calls=f.win.dataLayer.map(args=>[...args]),options=calls.find(args=>args[0]==='config')[2];
  assert.equal(options.page_location,origin+'/');assert.equal(options.page_referrer,'');assert.equal(options.allow_google_signals,false);
  assert.equal(options.allow_ad_personalization_signals,false);assert.equal(options.send_page_view,false);
  assert.equal(options.cookie_expires,180*86400);assert.equal(options.cookie_update,false);assert.equal(options.cookie_domain,'none');
  assert.equal(calls.find(args=>args[0]==='consent'&&args[1]==='default')[2].analytics_storage,'denied');
  const grant=calls.find(args=>args[0]==='consent'&&args[1]==='update')[2];
  for(const key of ['ad_storage','ad_user_data','ad_personalization'])assert.equal(grant[key],'denied');
  assert.equal(grant.analytics_storage,'granted');
  assert.equal(calls.filter(args=>args[0]==='event').length,1);
  f.tracking.apply({analytics:true,movement:true});f.tracking.apply({analytics:true,movement:true});
  assert.equal(f.scripts.length,2);assert.equal(f.scripts[1].src,'https://www.clarity.ms/tag/test123456');
  assert.deepEqual([...f.win.clarity.q[0]],['consentv2',{ad_Storage:'denied',analytics_Storage:'granted'}]);
  assert.deepEqual(f.attributes,[['data-clarity-mask','true']]);
  for(const script of f.scripts){assert.equal(script.async,true);assert.equal(script.referrerPolicy,'no-referrer');}
  const movementOnly=trackingFixture();movementOnly.tracking.apply({analytics:false,movement:true});
  assert.equal(movementOnly.win.gtag,undefined);assert.equal(movementOnly.scripts.length,1);
});
test('Revocation disables Google, denies Clarity, removes scripts and requires a fresh document',()=>{
  const f=trackingFixture();f.tracking.apply({analytics:true,movement:true});
  assert.equal(f.tracking.apply({analytics:false,movement:true}),true);
  assert.equal(f.win['ga-disable-'+config.ga4Id],true);assert.ok(f.scripts.every(script=>script.removed));
  assert.equal(f.win.dataLayer.at(-1)[2].analytics_storage,'denied');
  assert.deepEqual([...f.win.clarity.q.at(-1)],['consentv2',{ad_Storage:'denied',analytics_Storage:'denied'}]);
  f.tracking.apply({analytics:true,movement:true});assert.equal(f.scripts.length,2,'stopped document cannot start tracking again');
  clearTrackingCookies(f.doc,'sub.reparapid.example');
  assert.equal(f.deletions.length,6);assert.ok(f.deletions.every(cookie=>!cookie.includes('clinique_session')));
});
test('Privacy boundaries force a document change and preserve the intended form path',()=>{
  assert.equal(privateDocumentTarget(origin+'/#/demande-reparation?modele=ps5'),origin+'/index.html#/demande-reparation?modele=ps5');
  assert.equal(privateDocumentTarget(origin+'/index.html#/espace-client'),origin+'/#/espace-client');
});

let bootstrap;
async function navigationFixture(href){
  bootstrap??=build({absWorkingDir:fileURLToPath(new URL('../',import.meta.url)),entryPoints:['src/site-consent.js'],bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{__SITE_TRACKING_CONFIG__:JSON.stringify(config)}}).then(result=>result.outputFiles[0].text);
  const listeners=new Map(),scripts=[],replacements=[];
  const location=new URL(href);location.replace=next=>replacements.push(next);
  const document={readyState:'loading',hidden:false,addEventListener(){},documentElement:{dataset:{},setAttribute(){}},head:{append:script=>scripts.push(script)},createElement:()=>({remove(){}})};
  const window={location,addEventListener(type,fn,capture){const list=listeners.get(type)||[];list.push({fn,capture});listeners.set(type,list);}};
  const record=JSON.stringify(createConsent({analytics:true,movement:true}));
  vm.runInNewContext(await bootstrap,{window,document,location,URL,URLSearchParams,Element:class{},localStorage:{getItem:()=>record},setTimeout:()=>0,clearTimeout(){},Event,Date});
  return {window,document,location,scripts,replacements,fire(type){let stopped=false;for(const {fn,capture} of listeners.get(type)||[]){assert.equal(capture,true);fn({stopImmediatePropagation(){stopped=true;}});if(stopped)break;}return stopped;}};
}
test('The head bootstrap blocks private rendering before later SPA listeners, including browser history',async()=>{
  for(const event of ['hashchange','popstate']){
    const f=await navigationFixture(origin+'/#/accueil');let rendered=false;
    f.window.addEventListener(event,()=>{rendered=true;},true);
    f.location.hash='#/espace-client';
    assert.equal(f.fire(event),true);assert.equal(rendered,false);
    assert.equal(f.document.documentElement.dataset.rpPrivacyReload,'1');
    assert.deepEqual(f.replacements,[origin+'/index.html#/espace-client']);assert.equal(f.scripts.length,0);
  }
});
test('Private-first documents reload before returning to public pages; public anchors keep their page',async()=>{
  const privateFirst=await navigationFixture(origin+'/#/espace-client');privateFirst.location.hash='#/accueil';
  assert.equal(privateFirst.fire('hashchange'),true);assert.equal(privateFirst.replacements.length,1);
  const publicOnly=await navigationFixture(origin+'/#/accueil');publicOnly.location.hash='#rp-contact';
  assert.equal(publicOnly.fire('hashchange'),false);assert.equal(publicOnly.replacements.length,0);
});

let routeBundle;
async function renderedRoute(hash,reloading=false){
  routeBundle??=(async()=>{
    const root=fileURLToPath(new URL('../',import.meta.url));
    const source=await readFile(new URL('../src/main.tsx',import.meta.url),'utf8');
    const components={'./App':'export function App(){};export function ErrorBoundary(){};',
      './auth':'export function AuthGate(){};','./client-portal':'export function ClientPortal(){};',
      './public-home':'export function PublicHome(){};','./repair-intake':'export function RepairIntake(){};',
      './legal-pages':'export function LegalPage(){};',
      'react-dom/client':'export const createRoot=()=>({render(){}});',
      react:'export default {createElement(type,props,...children){return {type:type.name,props,children};}};export const useState=value=>[value,()=>{}];export const useEffect=()=>{};'};
    const result=await build({absWorkingDir:root,stdin:{contents:source+'\nexport {RouteGate};',resolveDir:root+'/src',loader:'tsx'},
      bundle:true,write:false,format:'iife',globalName:'routeFixture',jsx:'transform',loader:{'.css':'empty'},
      plugins:[{name:'isolate-page-components',setup(plugin){
        plugin.onResolve({filter:/^(react|react-dom\/client|\.\/(App|auth|client-portal|public-home|repair-intake|legal-pages))$/},args=>({path:args.path,namespace:'pages'}));
        plugin.onLoad({filter:/.*/,namespace:'pages'},args=>({contents:components[args.path],loader:'js'}));
      }}]});
    return result.outputFiles[0].text;
  })();
  const context={window:{location:{hash}},document:{getElementById:()=>({}),documentElement:{dataset:reloading?{rpPrivacyReload:'1'}:{}}}};
  vm.runInNewContext(await routeBundle,context);
  return context.routeFixture.RouteGate();
}
test('Every root fragment eligible for tracking renders the public home, never an authenticated page',async()=>{
  for(const hash of ['','#','#/accueil','#rp-main','#rp-how','#rp-contact','#rp-social','#rp-reviews','#/accueil?section=rp-contact']){
    assert.ok(trackingPage(origin+'/'+hash,origin),hash);
    assert.equal((await renderedRoute(hash)).type,'PublicHome',hash||'root');
  }
});
test('Private route components remain excluded, and a privacy reload suppresses rendering',async()=>{
  for(const [hash,component] of [['#/connexion','AuthGate'],['#/dashboard','AuthGate'],['#/espace-client','ClientPortal'],['#/demande-reparation','RepairIntake'],['#rp-how-unknown','AuthGate']]){
    assert.equal(trackingPage(origin+'/'+hash,origin),null);
    assert.equal((await renderedRoute(hash)).type,component);
  }
  assert.equal(await renderedRoute('#/espace-client',true),null);
});
