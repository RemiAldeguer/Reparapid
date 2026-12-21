import {CONSENT_KEY,createConsent,parseConsent,trackingPage,privateDocumentTarget} from './site-privacy-policy.mjs';
import {createSiteTracking,clearTrackingCookies} from './site-tracking.mjs';
import './site-consent.css';

const config=__SITE_TRACKING_CONFIG__;
const initialPage=trackingPage(location.href,config.origin);
const initialScope=Boolean(trackingPage(location.href,location.origin));
const available=location.origin===config.origin&&Boolean(config.ga4Id||config.clarityId);
const tracking=createSiteTracking(window,document,config,initialPage);
document.documentElement.setAttribute('data-clarity-mask','true');
let reloading=false,ui=null,expirationTimer;
function readChoice(){try{return parseConsent(localStorage.getItem(CONSENT_KEY));}catch{return null;}}
function reload(href=location.href){
  if(reloading)return;
  reloading=true;document.documentElement.dataset.rpPrivacyReload='1';
  tracking.stop();
  location.replace(privateDocumentTarget(href));
}
function checkBoundary(event){
  if(available&&Boolean(trackingPage(location.href,location.origin))!==initialScope){
    event.stopImmediatePropagation();reload();
  }
}
// Installed synchronously in the first script in <head>, before React and tags.
window.addEventListener('hashchange',checkBoundary,true);
window.addEventListener('popstate',checkBoundary,true);
window.addEventListener('click',event=>{
  if(!available||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
  if(!anchor||anchor.target&&anchor.target!=='_self'||anchor.hasAttribute('download'))return;
  const url=new URL(anchor.href,location.href);
  if(url.origin===location.origin&&Boolean(trackingPage(url.href,location.origin))!==initialScope){
    event.preventDefault();event.stopImmediatePropagation();reload(url.href);
  }
},true);
function synchronize(){
  if(reloading)return;
  const consent=readChoice();
  if(!consent)clearTrackingCookies(document,location.hostname);
  if(tracking.apply(consent)){
    clearTrackingCookies(document,location.hostname);reload();return;
  }
  clearTimeout(expirationTimer);
  if(consent)expirationTimer=setTimeout(synchronize,Math.min(consent.expiresAt-Date.now()+10,2147483647));
  ui?.refresh(consent);
}
window.addEventListener('storage',event=>{if(event.key===CONSENT_KEY||event.key===null)synchronize();});
window.addEventListener('pageshow',event=>{checkBoundary(event);synchronize();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkBoundary(new Event('visibilitychange'));synchronize();}});

function mount(){
  const host=document.createElement('div');host.className='rp-consent';host.setAttribute('data-clarity-mask','true');
  host.innerHTML=`
    <button class="rpc-reopen" type="button" aria-haspopup="dialog"><span aria-hidden="true">◒</span> <b>Cookies</b></button>
    <section class="rpc-banner" aria-labelledby="rpc-banner-title" hidden>
      <div class="rpc-mark" aria-hidden="true"><svg width="26" height="30" viewBox="0 0 26 30" fill="none"><path d="M13 2 24 6v8c0 6-4 10-11 14C6 24 2 20 2 14V6Z" stroke="currentColor" stroke-width="1.7"/><path d="m8 14 3 3 7-7" stroke="currentColor" stroke-width="1.7"/></svg></div>
      <div class="rpc-copy"><p class="rpc-eyebrow">VOTRE NAVIGATION, VOTRE CHOIX</p><h2 id="rpc-banner-title">On prend soin de vos préférences.</h2><p>Avec votre accord, Google Analytics mesure les visites et Microsoft Clarity nous aide à comprendre les clics et déplacements sur le site. Vous pouvez tout refuser : le site reste accessible.</p><a href="/politique-de-cookies-ue/">Notre politique de cookies <span aria-hidden="true">↗</span></a></div>
      <div class="rpc-actions"><button class="rpc-choice" type="button" data-choice="refuse">Tout refuser</button><button class="rpc-choice" type="button" data-choice="accept">Tout accepter</button><button class="rpc-customize" type="button">Personnaliser <span aria-hidden="true">→</span></button></div>
    </section>
    <dialog class="rpc-dialog" aria-labelledby="rpc-dialog-title" aria-describedby="rpc-dialog-description">
      <div class="rpc-dialog-header"><p class="rpc-eyebrow">VOTRE CONFIDENTIALITÉ</p><button class="rpc-close" type="button" aria-label="Fermer les préférences de cookies">×</button></div>
      <h2 id="rpc-dialog-title">À vous de choisir.</h2><p id="rpc-dialog-description">Les outils facultatifs restent désactivés sans votre accord. Vous pouvez changer d’avis à tout moment avec le bouton « Cookies ».</p>
      <div class="rpc-purpose"><div><h3>Le nécessaire</h3><p>Votre connexion sécurisée et la mémorisation de ce choix pendant 180 jours.</p></div><span class="rpc-required">Toujours actif</span></div>
      <label class="rpc-purpose" for="rpc-analytics"><span><strong>Statistiques de visite</strong><span>Google Analytics 4 · Comprendre les pages consultées et améliorer le site.</span></span><input id="rpc-analytics" type="checkbox" role="switch"/></label>
      <label class="rpc-purpose" for="rpc-movement"><span><strong>Clics et mouvements</strong><span>Microsoft Clarity · Cartes de chaleur et relecture des interactions. Les textes et les saisies sont masqués.</span></span><input id="rpc-movement" type="checkbox" role="switch"/></label>
      <p class="rpc-private">Le formulaire de réparation, les comptes et le backoffice sont exclus du suivi. Aucune finalité publicitaire.</p>
      <a class="rpc-policy" href="/politique-de-cookies-ue/">Lire la politique de cookies <span aria-hidden="true">↗</span></a>
      <div class="rpc-dialog-actions"><button class="rpc-choice" type="button" data-choice="refuse">Tout refuser</button><button class="rpc-choice" type="button" data-choice="accept">Tout accepter</button><button class="rpc-save" type="button">Enregistrer mes choix</button></div>
    </dialog><p class="rpc-status" role="status" aria-live="polite"></p>`;
  document.body.append(host);
  const banner=host.querySelector('.rpc-banner'),dialog=host.querySelector('dialog'),reopen=host.querySelector('.rpc-reopen');
  const analytics=host.querySelector('#rpc-analytics'),movement=host.querySelector('#rpc-movement'),status=host.querySelector('.rpc-status');
  const publicDocument=initialScope||location.pathname==='/politique-de-cookies-ue/';
  let previousFocus;
  function refresh(consent){banner.hidden=Boolean(consent)||!publicDocument;reopen.hidden=!banner.hidden;}
  function open(){
    previousFocus=document.activeElement;
    const consent=readChoice();analytics.checked=consent?.analytics===true;movement.checked=consent?.movement===true;
    dialog.showModal();host.querySelector('.rpc-close').focus();
  }
  function close(){dialog.close();}
  function save(choices){
    const consent=createConsent(choices);
    try{
      localStorage.setItem(CONSENT_KEY,JSON.stringify(consent));
      if(localStorage.getItem(CONSENT_KEY)!==JSON.stringify(consent))throw Error();
    }catch{
      tracking.stop();clearTrackingCookies(document,location.hostname);
      status.textContent='Votre navigateur empêche de mémoriser ce choix. Les outils de suivi restent désactivés.';
      status.dataset.error='true';
      if(tracking.active)reload();return;
    }
    const bannerFocus=banner.contains(document.activeElement);
    if(dialog.open)close();
    delete status.dataset.error;
    refresh(consent);status.textContent='Vos préférences de cookies ont été enregistrées.';
    if(!choices.analytics&&!choices.movement)clearTrackingCookies(document,location.hostname);
    synchronize();
    if(bannerFocus||previousFocus?.closest('.rpc-banner'))reopen.focus();
  }
  reopen.addEventListener('click',open);
  host.querySelector('.rpc-customize').addEventListener('click',open);
  host.querySelector('.rpc-close').addEventListener('click',close);
  dialog.addEventListener('close',()=>{if(previousFocus?.isConnected&&!previousFocus.closest('[hidden]'))previousFocus.focus();else reopen.focus();});
  for(const button of host.querySelectorAll('[data-choice]'))button.addEventListener('click',()=>save({analytics:button.dataset.choice==='accept',movement:button.dataset.choice==='accept'}));
  host.querySelector('.rpc-save').addEventListener('click',()=>save({analytics:analytics.checked,movement:movement.checked}));
  ui={refresh};synchronize();
}
// Do not let a blocked vendor, storage or UI API break access to the site.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
