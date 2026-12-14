import React, {lazy, Suspense, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ErrorBoundary} from './error-boundary';
import './styles.css';
import './auth.css';
import './reparapid-brand.css';
import './repair-guides.css';
import './legacy-site-pages.css';
import './maxxi-games-page.css';
import './price-grid.css';
import {PublicHome} from './public-home';
import {isPublicHomeRoute} from './public-home-route.mjs';
import './select-controls.css';
const BackofficeEntry=lazy(()=>import('./backoffice-entry'));
const ClientPortal=lazy(()=>import('./client-portal').then(module=>({default:module.ClientPortal})));
const RepairIntake=lazy(()=>import('./repair-intake').then(module=>({default:module.RepairIntake})));
const LegalPage=lazy(()=>import('./legal-pages').then(module=>({default:module.LegalPage})));
function RouteLoading(){return <main className="recovery" role="status" aria-busy="true"><p>Chargement de votre espace…</p></main>;}
const root=document.getElementById('root');
if(!root)throw new Error('Élément racine introuvable.');
function RouteGate() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {const update = () => setHash(window.location.hash); window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update);}, []);
  const route = hash.split('?')[0].replace(/\/$/, '');
  if(document.documentElement.dataset.rpPrivacyReload==='1')return null;
  if (isPublicHomeRoute(hash)) return <PublicHome/>;
  if (route === '#/demande-reparation') return <RepairIntake/>;
  if (route === '#/cgu') return <LegalPage kind="cgu"/>;
  if (route === '#/cgv') return <LegalPage kind="cgv"/>;
  if (route === '#/mentions-legales') return <LegalPage kind="mentions"/>;
  if (route === '#/retractation') return <LegalPage kind="cgv"/>;
  return route === '#/espace-client' ? <ClientPortal/> : <BackofficeEntry/>;
}
createRoot(root).render(<ErrorBoundary><Suspense fallback={<RouteLoading/>}><RouteGate/></Suspense></ErrorBoundary>);
