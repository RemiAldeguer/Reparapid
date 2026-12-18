import {resolvePublicSiteOrigin,DEFAULT_PUBLIC_SITE_ORIGIN} from './public-site-origin.mjs';
import {guideCatalog,guideCollections,guideManifest} from './repair-guides-manifest.mjs';
import {repairByMailPage, servicePages} from './repair-services-manifest.mjs';
import {legacyPages} from './legacy-site-manifest.mjs';
import {blogArticles} from './blog-manifest.mjs';
import {isPublicHomeRoute} from './public-home-route.mjs';
import {guidePageAnchorIds} from './repair-guide-navigation.mjs';

export const CONSENT_KEY='reparapid:cookie-choices:v1';
export const CONSENT_VERSION=1;
export const CONSENT_DURATION=180*24*60*60*1000;
const pages=new Map([
  ...[guideCatalog,...guideCollections,...guideManifest].map(page=>[page.pathname,new Set(['',...guidePageAnchorIds(page).map(id=>'#'+id)])]),
  ...legacyPages.map(page=>[page.pathname,new Set(['','#rl-main'])]),
  ...servicePages.map(page=>[page.pathname,new Set(['','#rl-main','#pannes','#service-faq'])]),
  [repairByMailPage.pathname, new Set(['', '#rl-main', '#preparer-envoi'])],
  ...blogArticles.map(page=>[page.pathname,new Set(['','#rl-main'])]),
]);

export function trackingConfiguration(env={}){
  const origin=resolvePublicSiteOrigin(env.PUBLIC_SITE_ORIGIN||DEFAULT_PUBLIC_SITE_ORIGIN);
  const ga4Id=env.PUBLIC_GA4_ID||'',clarityId=env.PUBLIC_CLARITY_ID||'';
  if(typeof ga4Id!=='string'||ga4Id&&!/^G-[A-Z0-9]{6,20}$/.test(ga4Id))throw Error('Identifiant Google Analytics 4 invalide.');
  if(typeof clarityId!=='string'||clarityId&&!/^[a-z0-9]{6,24}$/.test(clarityId))throw Error('Identifiant Microsoft Clarity invalide.');
  return {origin,ga4Id,clarityId};
}
export function createConsent(choices,now=Date.now()){
  if(!choices||typeof choices.analytics!=='boolean'||typeof choices.movement!=='boolean'||!Number.isSafeInteger(now)||now<0)throw Error('Choix de cookies invalide.');
  return {version:CONSENT_VERSION,analytics:choices.analytics,movement:choices.movement,updatedAt:now,expiresAt:now+CONSENT_DURATION};
}
export function parseConsent(raw,now=Date.now()){
  if(typeof raw!=='string'||raw.length>512)return null;
  try{
    const value=JSON.parse(raw),keys=['version','analytics','movement','updatedAt','expiresAt'];
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||Object.keys(value).some(key=>!keys.includes(key)))return null;
    if(value.version!==CONSENT_VERSION||typeof value.analytics!=='boolean'||typeof value.movement!=='boolean'
      ||!Number.isSafeInteger(value.updatedAt)||value.updatedAt<0||value.updatedAt>now+60000
      ||value.expiresAt!==value.updatedAt+CONSENT_DURATION||value.expiresAt<=now)return null;
    return value;
  }catch{return null;}
}
export function trackingPage(input,origin){
  let url;try{url=new URL(input);}catch{return null;}
  const local=url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  if(url.protocol!=='https:'&&!local||url.origin!==origin||url.username||url.password||url.search)return null;
  if(url.pathname==='/'||url.pathname==='/index.html'){
    let allowed=isPublicHomeRoute(url.hash)&&!url.hash.includes('?');
    if(url.hash.startsWith('#/accueil?')){
      const query=new URLSearchParams(url.hash.slice('#/accueil?'.length));
      allowed=[...query.keys()].length===1&&query.has('section')&&['rp-how','rp-contact','rp-social','rp-reviews'].includes(query.get('section'));
    }
    return allowed?{url:origin+'/',pathname:'/',title:'RépaRapid · Maxxi Games'}:null;
  }
  if(url.pathname==='/politique-de-cookies-ue/')return null;
  const page=pages.get(url.pathname);
  return page?.has(url.hash)?{url:origin+url.pathname,pathname:url.pathname,title:'RépaRapid · '+url.pathname}:null;
}
export function consentCookieNames(cookieHeader){
  return [...new Set(String(cookieHeader||'').split(';').map(part=>part.trim().split('=')[0]).filter(name=>/^_(?:ga(?:_[A-Za-z0-9]+)?|gid|gat(?:_[A-Za-z0-9]+)?|clck|clsk)$/.test(name)))];
}

// A changed fragment alone does not unload third-party listeners. Alternate the
// two existing entry URLs to guarantee a fresh document at a privacy boundary.
export function privateDocumentTarget(href){
  const url=new URL(href);
  if(url.pathname==='/')url.pathname='/index.html';
  else if(url.pathname==='/index.html')url.pathname='/';
  return url.href;
}
