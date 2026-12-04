import React,{useEffect,useState} from 'react';
import {api} from './api';
import {useApp} from './store';
import {PageHeader} from './pages';
import {Icon,Panel} from './ui';
import {dateFmt,type Store} from './domain';
import {marketingMetrics,type MarketingPeriod} from './marketing-metrics';
import './marketing-dashboard.css';

export type MarketingSummary={version:1;scope:'public-site';origin:string;content:{indexablePages:number;guides:number;guideCatalogs:number;servicePages:number;discoveryLinks:number};resources:{sitemap:string;robots:string;llms:string};integrations:{ga4:{configured:boolean;measurementId:string};clarity:{configured:boolean;projectId:string}};measurements:{trafficAvailable:false;searchPerformanceAvailable:false}};
function ReportLink({href,children}:{href:string;children:React.ReactNode}){return <a className="btn secondary" href={href} target="_blank" rel="noopener noreferrer">{children}<Icon name="arrow" size={14}/><span className="sr-only"> (nouvel onglet)</span></a>;}
function TechnicalOverview({summary}:{summary:MarketingSummary}){
 const {content,resources,integrations}=summary;
 return <>
  <Panel title="Votre présence dans les moteurs" aside={<span className="marketing-tag">Catalogue de cette version</span>} className="marketing-seo">
   <div className="marketing-coverage"><div><strong>{content.indexablePages}</strong><span>pages dans le sitemap</span></div><dl><div><dt>Tutoriels</dt><dd>{content.guides}</dd></div><div><dt>Pages de services et historiques</dt><dd>{content.servicePages}</dd></div><div><dt>Catalogues de guides</dt><dd>{content.guideCatalogs}</dd></div><div><dt>Liens dans l’index pour les IA</dt><dd>{content.discoveryLinks}</dd></div></dl></div>
   <p className="marketing-note">Ces volumes décrivent les contenus livrés. L’indexation, les positions Google et les citations par les IA se vérifient dans les outils de suivi.</p>
   <div className="marketing-resources"><ReportLink href={resources.sitemap}>Sitemap</ReportLink><ReportLink href={resources.robots}>Robots.txt</ReportLink><ReportLink href={resources.llms}>Index llms.txt</ReportLink></div>
  </Panel>
  <Panel title="Vos outils de mesure" className="marketing-tools">
   <div className="marketing-tool"><span className="marketing-tool-icon"><Icon name="trend"/></span><div><h3>Google Analytics 4</h3><span className="marketing-tool-status">{integrations.ga4.configured?'Balise configurée':'Balise non configurée'}</span><p>Visites, sources d’arrivée et pages consultées après consentement.</p><ReportLink href="https://analytics.google.com/analytics/web/">Ouvrir Analytics</ReportLink></div></div>
   <div className="marketing-tool"><span className="marketing-tool-icon"><Icon name="search"/></span><div><h3>Microsoft Clarity</h3><span className="marketing-tool-status">{integrations.clarity.configured?'Balise configurée':'Balise non configurée'}</span><p>Clics, défilements et cartes de chaleur des pages publiques autorisées.</p><ReportLink href={integrations.clarity.configured?`https://clarity.microsoft.com/projects/view/${encodeURIComponent(integrations.clarity.projectId)}/dashboard`:'https://clarity.microsoft.com/'}>Ouvrir Clarity</ReportLink></div></div>
   <p className="marketing-note">Les rapports s’ouvrent avec votre compte fournisseur. Leurs statistiques ne sont pas importées dans ce tableau de bord. Aucun outil de suivi ne se charge dans l’administration.</p>
  </Panel>
 </>;
}
export function MarketingContent({data,summary,days,onPeriod,now=Date.now()}:{data:Pick<Store,'repairs'|'consoles'>;summary:MarketingSummary|null;days:MarketingPeriod;onPeriod:(days:MarketingPeriod)=>void;now?:number}){
 const stats=marketingMetrics(data,days,now),max=Math.max(1,...stats.trend.map(b=>b.count));
 return <>
  <div className="marketing-period"><div><h2>Du site à l’atelier</h2><p>Demandes créées du {dateFmt(stats.start)} au {dateFmt(stats.end)} · dates en UTC</p></div><div className="marketing-period-buttons" role="group" aria-label="Période des demandes">{([30,90] as const).map(period=><button type="button" key={period} aria-pressed={days===period} onClick={()=>onPeriod(period)}>{period} jours</button>)}</div></div>
  <div className="marketing-metrics">
   <div className="marketing-metric featured"><span>Demandes du site</span><strong>{stats.total}</strong><small>{stats.changePercent===null?`${stats.previous} sur la période précédente`:`${stats.changePercent>0?'+':''}${stats.changePercent} % · période précédente : ${stats.previous}`}</small></div>
   <a className="marketing-metric" href="#/website-requests"><span>En attente d’envoi</span><strong>{stats.waitingShipment}</strong><small>Parmi les demandes de cette période<Icon name="arrow" size={14}/></small></a>
   <div className="marketing-metric"><span>Devis de réparation acceptés</span><strong>{stats.accepted}<em> / {stats.proposed}</em></strong><small>{stats.acceptancePercent===null?'Aucun devis de réparation proposé':`${stats.acceptancePercent} % des devis proposés à ces clients`}</small></div>
  </div>
  <div className="marketing-grid">
   <Panel title="Évolution des demandes" aside={<span className="marketing-tag">Par semaine</span>} className="marketing-trend">
    {stats.total===0&&<p className="marketing-empty">Aucune demande du site sur cette période. Les premières demandes apparaîtront ici automatiquement.</p>}
    <ol className="marketing-chart" aria-label="Nombre de nouvelles demandes du site par semaine">{stats.trend.map(bin=><li key={bin.start}><span className="marketing-chart-number">{bin.count}</span><span className="marketing-bar-track" aria-hidden="true"><i style={{height:`${bin.count/max*100}%`}}/></span><span className="marketing-chart-date">{bin.start.slice(8)+'/'+bin.start.slice(5,7)}</span><span className="sr-only"> au {dateFmt(bin.end)}</span></li>)}</ol>
    <p className="marketing-note">Dossiers issus du formulaire uniquement, selon leur date de création. La dernière semaine peut être partielle. Ces chiffres ne mesurent pas les visites du site.</p>
   </Panel>
   <Panel title="Consoles les plus demandées" aside={<span className="marketing-tag">Top 5</span>} className="marketing-models">
    {stats.models.length?<ol>{stats.models.slice(0,5).map((model,index)=><li key={model.model}><span className="marketing-rank">{index+1}</span><span>{model.model}</span><strong>{model.count}<small> demande{model.count>1?'s':''}</small></strong></li>)}</ol>:<p className="marketing-empty">Les modèles apparaîtront dès la première demande.</p>}
    <a className="text-link" href="#/website-requests">Voir les demandes du site<Icon name="arrow" size={14}/></a>
   </Panel>
   {summary&&<TechnicalOverview summary={summary}/>}
  </div>
  <Panel title="Les prochains réflexes marketing" className="marketing-actions"><ol>
   <li><span>01</span><div><h3>Surveiller les recherches Google</h3><p>Consultez les requêtes, impressions et clics. Vérifiez la propriété du domaine puis soumettez le sitemap si nécessaire.</p><ReportLink href={'https://search.google.com/search-console'+(summary?'?resource_id='+encodeURIComponent(summary.origin+'/'):'')}>Ouvrir Search Console</ReportLink></div></li>
   <li><span>02</span><div><h3>Améliorer les pages utiles</h3><p>Partagez les tutoriels pertinents et enrichissez les pages des consoles qui génèrent des demandes, avec les informations vérifiées de l’atelier.</p><ReportLink href={(summary?.origin||'')+'/guides/'}>Voir les tutoriels</ReportLink></div></li>
   <li><span>03</span><div><h3>Observer le parcours public</h3><p>Rapprochez les rapports Analytics, les cartes Clarity et les demandes reçues. Le formulaire et les espaces privés restent exclus du suivi.</p><a className="text-link" href="#/website-requests">Consulter les demandes<Icon name="arrow" size={14}/></a></div></li>
  </ol></Panel>
 </>;
}
export function MarketingDashboard(){
 const {data}=useApp(),[days,setDays]=useState<MarketingPeriod>(30),[summary,setSummary]=useState<MarketingSummary|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');setSummary(null);api<MarketingSummary>('/api/admin/marketing',{signal:controller.signal}).then(result=>setSummary(result)).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Impossible de charger le bilan SEO.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[attempt]);
 return <div className="marketing-dashboard"><PageHeader eyebrow="VISIBILITÉ & ACQUISITION" title="SEO & marketing" description="Suivez les demandes, entretenez votre référencement et retrouvez vos outils de mesure."><a className="btn secondary" href="/" target="_blank" rel="noopener noreferrer">Voir le site<Icon name="arrow" size={15}/><span className="sr-only"> (nouvel onglet)</span></a></PageHeader>
  {loading&&<p className="marketing-feedback" role="status">Chargement du bilan technique du site…</p>}
  {error&&<div className="marketing-feedback error" role="alert"><p>{error}</p><button className="btn secondary" onClick={()=>setAttempt(a=>a+1)}>Réessayer</button></div>}
  <MarketingContent data={data} summary={summary} days={days} onPeriod={setDays}/>
 </div>;
}
