import {CONSENT_DURATION,consentCookieNames} from './site-privacy-policy.mjs';

const denied={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'};

// The caller passes only a positively allowlisted public page. No API payload,
// account identifier, input, raw referrer or document title is accepted here.
export function createSiteTracking(win,doc,config,page){
  let analytics=false,movement=false,stopped=false;
  const scripts=[];
  function load(src){
    const script=doc.createElement('script');
    script.src=src;script.async=true;script.referrerPolicy='no-referrer';
    scripts.push(script);doc.head.append(script);
  }
  function stop(){
    if(stopped)return;
    stopped=true;
    if(analytics){win['ga-disable-'+config.ga4Id]=true;win.gtag('consent','update',denied);}
    if(movement)win.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
    for(const script of scripts)script.remove();
  }
  return {
    get active(){return analytics||movement;},
    stop,
    apply(consent){
      const ga=consent?.analytics===true,clarity=consent?.movement===true;
      if(analytics&&!ga||movement&&!clarity){stop();return true;}
      if(stopped||!page||win.location.origin!==config.origin||!page.url.startsWith(config.origin+'/'))return false;
      if(ga&&config.ga4Id&&!analytics){
        analytics=true;
        win['ga-disable-'+config.ga4Id]=false;
        win.dataLayer=[];
        win.gtag=function(){win.dataLayer.push(arguments);};
        win.gtag('consent','default',denied);
        win.gtag('consent','update',{...denied,analytics_storage:'granted'});
        win.gtag('js',new Date());
        win.gtag('config',config.ga4Id,{
          send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
          cookie_expires:CONSENT_DURATION/1000,cookie_update:false,cookie_domain:'none',cookie_flags:'SameSite=Lax;Secure',
          page_location:page.url,page_referrer:'',page_title:page.title,
        });
        win.gtag('event','page_view',{send_to:config.ga4Id,page_location:page.url,page_referrer:'',page_title:page.title});
        load('https://www.googletagmanager.com/gtag/js?id='+config.ga4Id);
      }
      if(clarity&&config.clarityId&&!movement){
        movement=true;
        doc.documentElement.setAttribute('data-clarity-mask','true');
        win.clarity=function(){(win.clarity.q=win.clarity.q||[]).push(arguments);};
        win.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
        load('https://www.clarity.ms/tag/'+config.clarityId);
      }
      return false;
    },
  };
}

export function clearTrackingCookies(doc,hostname){
  // Never touch opaque authentication cookies or unrelated application storage.
  // Try host-only and parent-domain variants of first-party vendor cookies.
  const parts=hostname.split('.'),domains=[''];
  if(!hostname.includes(':'))for(let i=0;i<parts.length-1;i++)domains.push(parts.slice(i).join('.'));
  for(const name of consentCookieNames(doc.cookie))for(const domain of domains){
    doc.cookie=`${name}=; Max-Age=0; Path=/; SameSite=Lax; Secure${domain?'; Domain='+domain:''}`;
  }
}
