const homeAnchors=new Set(['#rp-main','#rp-how','#rp-contact','#rp-social','#rp-reviews']);

// Shared by the actual router and the tracking allowlist: a tracked home URL
// must never fall through to the authenticated application.
export function isPublicHomeRoute(hash){
  const route=hash.split('?')[0].replace(/\/$/,'');
  return !route||route==='#'||route==='#/accueil'||homeAnchors.has(route);
}
