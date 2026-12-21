import {renderToStaticMarkup} from 'react-dom/server';
import {PublicPageShell, RepairPromises, StickyRequest} from './legacy-site-pages';
import {ShopConsoleArt} from './shop-console-art';
import {repairByMailPage, repairByMailSummary, servicePages, servicePriceDevices, type ServiceDocument, type ServicePage} from './repair-services-manifest.mjs';
import {RepairByMailContent} from './repair-by-mail';
import {BlogArticleContent, validateBlogContent} from './blog-articles';
import {blogArticles, BLOG_INDEX_PATH, type BlogArticle} from './blog-manifest.mjs';
import {PriceGridContent} from './price-grid-page';
import {priceGridLinePrice, priceGridPage, validatePriceGrid, PRICE_GRID_GUARANTEE} from './price-grid-manifest.mjs';
import {INTAKE_MODELS} from './repair-intake-catalog';
export {renderPriceGridScreen} from './price-grid-page';
import {serviceContents} from './repair-services-content';
import {repairGuides} from './repair-guides-content';
import {guideManifest,GUIDE_ORIGIN} from './repair-guides-manifest.mjs';
import {publicConsoleRepairService, publicWorkshopEntity, publicWebsiteEntity, publishedWorkshopContact as contact} from './site-identity.mjs';

const request=(page:ServicePage)=>'/#/demande-reparation?modele='+page.modelId;
const pricedLines = (page: ServicePage) => servicePriceDevices(page.modelId).flatMap(device => device.lines.map(line => ({device, line})));
function ServicePrices({page}: {page: ServicePage}) {
  return <section className="rl-section rl-shell rc-prices" id="prix" aria-labelledby="service-prices">
    <div className="rl-section-heading"><div><span className="rl-eyebrow">PRIX TTC</span><h2 id="service-prices">Prix d’une réparation {page.model}</h2></div><p>Prix de la réparation, hors frais d’envoi. Devis avant toute intervention, aucuns frais de diagnostic. {PRICE_GRID_GUARANTEE}</p></div>
    <div className="rb-table-wrap"><table className="rb-table">
      <caption>Prix des réparations {page.model}</caption>
      <thead><tr><th scope="col">Appareil</th><th scope="col">Intervention</th><th scope="col">Prix TTC</th></tr></thead>
      <tbody>{pricedLines(page).map(({device, line}) => <tr key={device.id + line.label}><th scope="row">{device.name}</th><td>{line.label}{'unit' in line && line.unit ? ` (${line.unit})` : ''}</td><td>{priceGridLinePrice(line)}</td></tr>)}</tbody>
    </table></div>
    <a className="rl-text-link" href={priceGridPage.pathname}>Voir toute la grille tarifaire <span aria-hidden="true">→</span></a>
  </section>;
}
function serviceOffers(page: ServicePage) {
  const priced = pricedLines(page).filter(({line}) => line.mode === 'fixed' || line.mode === 'from');
  if (!priced.length) return {};
  return {hasOfferCatalog: {
    '@type': 'OfferCatalog', name: `Prix des réparations ${page.model}`,
    itemListElement: priced.map(({device, line}) => ({
      '@type': 'Offer', priceCurrency: 'EUR', url: GUIDE_ORIGIN + page.pathname + '#prix',
      itemOffered: {'@type': 'Service', name: `${device.name} · ${line.label}${'unit' in line && line.unit ? ` (${line.unit})` : ''}`},
      ...(line.mode === 'from'
        ? {priceSpecification: {'@type': 'PriceSpecification', minPrice: line.price, priceCurrency: 'EUR'}}
        : {price: (line.price as number).toFixed(2)}),
    })),
  }};
}
const editorialDate = new Intl.DateTimeFormat('fr-FR', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
function ServicePageBody({page}:{page:ServicePage}){
 const content=serviceContents[page.modelId];
 return <>
  <section className="rl-hero rl-shell">
    <div className="rl-hero-copy">
      <span className="rl-eyebrow">RÉPARAPID · L’ATELIER DE MAXXI GAMES</span>
      <h1>{page.title}</h1>
      <p>{content.introduction}</p>
      <div className="rl-actions">
        <a className="rl-button rl-primary" href={request(page)}>Décrire la panne de ma console <span aria-hidden="true">→</span></a>
        <a className="rl-text-link" href="#prix">Voir les prix <span aria-hidden="true">↓</span></a>
      </div>
      <RepairPromises/>
      <p className="rl-postal-summary">{repairByMailSummary}</p>
    </div>
    <div className="rl-hero-art">
      <ShopConsoleArt item={{brand: page.brand, model: page.modelId === 'xbox-series' ? 'Xbox Series X' : page.model}}/>
      <span className="rl-art-caption">Un diagnostic, un devis, votre décision.</span>
    </div>
  </section>
  <div className="rl-sticky-scope">
  <ServicePrices page={page}/>
  <section className="rl-information" id="pannes"><div className="rl-shell"><div className="rl-section-heading"><div><span className="rl-eyebrow">LES SIGNES UTILES AU DIAGNOSTIC</span><h2>Quelle panne constatez-vous sur votre {page.model} ?</h2></div></div><div className="rl-info-grid">{content.failures.map((failure,index)=><article key={failure.title}><span className="rl-info-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><h3>{failure.title}</h3><p>{failure.description}</p><ul>{failure.checks.map(check=><li key={check}>{check}</li>)}</ul><p><strong>À l’atelier.</strong> {failure.diagnostic}</p></article>)}</div></div></section>
  <section className="rl-section rl-shell rs-preparation">
    <div>
      <span className="rl-eyebrow">LE BON MODÈLE, LES BONNES INFORMATIONS</span>
      <h2>Préparer votre demande de réparation</h2>
      <p>{content.identification}</p>
      <ul>{content.preparation.map(point => <li key={point}>{point}</li>)}</ul>
    </div>
    <aside aria-labelledby="service-shipping-title">
      <h3 id="service-shipping-title">Envoyer votre {page.model} en réparation</h3>
      <ol>
        <li>Créez votre dossier en ligne et décrivez la panne.</li>
        <li>Vérifiez la destination et glissez la fiche atelier dans le colis. Gardez le talon.</li>
        <li>Après diagnostic, consultez le devis et communiquez votre décision dans votre espace client.</li>
      </ol>
      <p>Après réparation, vous pouvez choisir l’expédition incluse à votre adresse.</p>
      <p><strong>Vous êtes près de Paris ?</strong> Déposez votre {page.model} chez Maxxi Games, {contact.address}, au Kremlin-Bicêtre : 7 jours sur 7, de 10 h à 20 h, hors fermetures exceptionnelles.</p>
      <a className="rl-text-link" href={repairByMailPage.pathname}>Voir la procédure complète d’envoi postal <span aria-hidden="true">→</span></a>
    </aside>
  </section>
  <section className="rl-section rl-shell rs-faq" aria-labelledby="service-faq"><span className="rl-eyebrow">VOS QUESTIONS AVANT L’ATELIER</span><h2 id="service-faq">Questions fréquentes</h2>{content.faq.map(item=><details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</section>
  {!!page.guideSlugs.length&&<section className="rl-section rl-shell"><div className="rl-section-heading"><div><span className="rl-eyebrow">POUR ALLER PLUS LOIN</span><h2>Les tutoriels utiles pour ce modèle</h2></div><p>Vérifiez la version exacte avant une intervention. Les étapes d’un autre modèle ne sont pas interchangeables.</p></div><div className="rl-guide-grid">{page.guideSlugs.map(slug=><a className="rl-guide-link" href={'/guides/'+slug+'/'} key={slug}><h3>{repairGuides.find(guide=>guide.slug===slug)?.title||slug.replaceAll('-',' ')}</h3><span>Consulter le tutoriel ↗</span></a>)}</div></section>}
  <section className="rl-section rl-shell rs-sources"><h2>Sources constructeur et responsabilité éditoriale</h2><p>Ces repères accompagnent la préparation du dossier ; ils ne constituent pas le diagnostic de votre appareil. Les instructions et les accessoires compatibles dépendent de sa référence exacte.</p><ul>{content.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a></li>)}</ul><p>Service présenté par <a href="/a-propos/">Réparapid · Maxxi Games</a>, exploité par VESTY GAMES 3 au Kremlin-Bicêtre. Page mise à jour le <time dateTime={page.lastmod}>{editorialDate.format(new Date(page.lastmod))}</time>.</p></section>
  <StickyRequest href={request(page)}/>
  </div>
  <section className="rl-contact"><div className="rl-shell"><div><span className="rl-eyebrow">UNE QUESTION SUR VOTRE CONSOLE ?</span><h2>Parlons de votre {page.model}.</h2><p>Le magasin vous précise les possibilités de prise en charge. Votre espace client regroupe ensuite la fiche d’envoi, le devis et le suivi.</p><a className="rl-button rl-light" href={request(page)}>Préparer mon dossier →</a></div><address><strong>{contact.shopName}</strong><span>{contact.address}<br/>{contact.postalCode} {contact.city}</span><a href="tel:+33158468251">{contact.phone}</a><a href={'mailto:'+contact.email}>{contact.email}</a></address></div></section>
 </>;
}

type BreadcrumbItem = {name: string; pathname: string};

function structuredData(page: ServiceDocument, modelPage: ServicePage | undefined, trail: BreadcrumbItem[], article?: BlogArticle) {
  const workshop = publicWorkshopEntity();
  const website = publicWebsiteEntity();
  if (article) {
    const url = GUIDE_ORIGIN + article.pathname;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        workshop, website,
        {'@type': 'BreadcrumbList', itemListElement: trail.map(({name, pathname}, index) => ({'@type': 'ListItem', position: index + 1, name, item: GUIDE_ORIGIN + pathname}))},
        {
          '@type': 'BlogPosting', '@id': url + '#article', url, headline: article.title, description: article.description,
          inLanguage: 'fr-FR', datePublished: article.publishedAt, dateModified: article.lastmod,
          author: {'@id': workshop['@id']}, publisher: {'@id': workshop['@id']},
          mainEntityOfPage: url, isPartOf: {'@id': website['@id']},
        },
      ],
    };
  }
  const service = {...publicConsoleRepairService(modelPage), ...(modelPage ? serviceOffers(modelPage) : {})};
  const url = GUIDE_ORIGIN + page.pathname;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      workshop, website, service,
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map(({name, pathname}, index) => ({
          '@type': 'ListItem', position: index + 1, name, item: GUIDE_ORIGIN + pathname,
        })),
      },
      {
        '@type': 'WebPage', '@id': url + '#page', url, name: page.title, description: page.description,
        inLanguage: 'fr-FR', datePublished: page.publishedAt, dateModified: page.lastmod,
        isPartOf: {'@id': website['@id']}, mainEntity: {'@id': service['@id']},
      },
    ],
  };
}

export function renderServiceDocument({pathname, stylesheets}: {pathname: string; stylesheets: string[]}) {
  const modelPage = servicePages.find(page => page.pathname === pathname);
  const isPriceGrid = pathname === priceGridPage.pathname;
  const article = blogArticles.find(item => item.pathname === pathname);
  const page = article || (pathname === repairByMailPage.pathname ? repairByMailPage : isPriceGrid ? priceGridPage : modelPage);
  if (!page) throw Error('Page de service inconnue.');
  // La marque est omise quand elle serait de toute façon coupée dans les résultats de recherche.
  const title = modelPage && page.title.length > 55 ? page.title : page.title + ' – RépaRapid';
  const canonical = GUIDE_ORIGIN + pathname;
  const trail: BreadcrumbItem[] = article ? [{name: 'Accueil', pathname: '/'}, {name: 'Blog', pathname: BLOG_INDEX_PATH}] : isPriceGrid ? [{name: 'Accueil', pathname: '/'}] : [{name: 'Accueil', pathname: '/'}, {name: 'Consoles', pathname: '/consoles/'}];
  if (modelPage) trail.push({name: modelPage.family, pathname: modelPage.parent});
  trail.push({name: article?.shortTitle || modelPage?.model || (isPriceGrid ? 'Grille tarifaire' : 'Envoi postal'), pathname});
  const jsonLd = JSON.stringify(structuredData(page, modelPage, trail, article)).replaceAll('<', '\\u003c');
  return '<!doctype html>\n' + renderToStaticMarkup(<html lang="fr">
    <head>
      <meta charSet="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <meta name="theme-color" content="#a32720"/>
      <title>{title}</title>
      <meta name="description" content={page.description}/>
      <meta name="robots" content="index,follow,max-image-preview:large"/>
      <link rel="canonical" href={canonical}/>
      <meta property="og:type" content={article ? 'article' : 'website'}/>
      <meta property="og:title" content={title}/>
      <meta property="og:description" content={page.description}/>
      <meta property="og:url" content={canonical}/>
      <meta property="og:locale" content="fr_FR"/>
      <meta property="og:site_name" content="Réparapid · Maxxi Games"/>
      <link rel="icon" type="image/png" sizes="192x192" href="/favicon.png"/>
      <link rel="apple-touch-icon" sizes="192x192" href="/apple-touch-icon.png"/>
      {stylesheets.map(href => <link rel="stylesheet" href={href} key={href}/>)}
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd}}/>
    </head>
    <body>
      <PublicPageShell page={page}>
        <main id="rl-main" tabIndex={-1}>
          <nav className="rl-breadcrumb rl-shell" aria-label="Fil d’Ariane">
            <ol>
              {trail.map(({name, pathname: href}) => <li key={href}>
                {href === pathname ? <span aria-current="page">{name}</span> : <a href={href}>{name}</a>}
              </li>)}
            </ol>
          </nav>
          {article ? <BlogArticleContent article={article}/> : modelPage ? <ServicePageBody page={modelPage}/> : isPriceGrid ? <PriceGridContent/> : <RepairByMailContent/>}
        </main>
      </PublicPageShell>
    </body>
  </html>) + '\n';
}
export function validateServiceContent(){
 validatePriceGrid(INTAKE_MODELS.map(model=>model.id));
 validateBlogContent();
 if(Object.keys(serviceContents).length!==servicePages.length)throw Error('Le contenu des services doit correspondre au manifeste.');
 for(const page of servicePages){const c=serviceContents[page.modelId];if(!c||c.modelId!==page.modelId||!c.introduction||!c.identification||c.failures.length<3||c.faq.length<4||c.preparation.length<3||!c.sources.length)throw Error('Page de service incomplète.');
  if(page.guideSlugs.some(slug=>!guideManifest.some(guide=>guide.slug===slug)))throw Error('Tutoriel de service inconnu.');
  for(const source of c.sources){const url=new URL(source.url);if(url.protocol!=='https:'||url.username||url.password||!source.title)throw Error('Source constructeur invalide.');}
 }
}
