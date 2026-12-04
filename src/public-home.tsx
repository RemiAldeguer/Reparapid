import {useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type FormEvent} from 'react';
import {Icon} from './ui';
import {ShopConsoleArt} from './shop-console-art';
import {GuideDeviceArt} from './guide-device-art';
import {guideManifest} from './repair-guides-manifest.mjs';
import type {RepairGuideFamily} from './repair-guides-types';
export {ShopConsoleArt} from './shop-console-art';
import {clientApi, type IntakeShop} from './client-api';
import {INTAKE_MODELS, INTAKE_MODEL_GROUPS} from './repair-intake-catalog';
import {ConsolePickerSearch} from './home-console-select';
import {HomeRepairJourneyArt} from './home-repair-journey-art';
import {MaxxiSocial} from './maxxi-social';
import {homePageMetadata, publishedWorkshopContact as publishedContact} from './site-identity.mjs';
import './public-home.css';
import './reparapid-brand.css';

export function ReparapidBrand({showPartner = true}: {showPartner?: boolean}) {
  return <a className="rp-brand" href="#/accueil" aria-label="RépaRapid, accueil"><img className="rp-brand-image" src="/reparapid-logo-original.webp" width="300" height="300" alt=""/><span>RépaRapid{showPartner && <small className="rp-partner-brand"><span className="rp-partner-signature"><span>par</span><img src="/maxxi-games-logo-original.png" width="500" height="500" alt="Maxxi Games"/></span><span>LE KREMLIN-BICÊTRE</span></small>}</span></a>;
}
function sectionLink(event: MouseEvent<HTMLAnchorElement>, id: string) {
  event.preventDefault(); const section = document.getElementById(id);
  section?.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'}); section?.focus({preventScroll: true});
}
function contactSectionLink(event: MouseEvent<HTMLAnchorElement>) {
  if (document.getElementById('rp-contact')) sectionLink(event, 'rp-contact');
}
function socialSectionLink(event: MouseEvent<HTMLAnchorElement>) {
  if (document.getElementById('rp-social')) sectionLink(event, 'rp-social');
}
export function StorefrontShell({children, compact = false, enableIntake = true}: {children: ReactNode; compact?: boolean; enableIntake?: boolean}) {
  return <div className="reparapid-site"><a className="rp-skip" href="#rp-main" onClick={event => sectionLink(event, 'rp-main')}>Aller au contenu</a><div className="rp-topline"><Icon name="wrench" size={14}/><span>Réparation de consoles · Le Kremlin-Bicêtre</span><a href="#/connexion">Accès magasin<Icon name="right" size={13}/></a></div><header className="rp-header rp-shell"><ReparapidBrand showPartner={false}/><nav aria-label="Navigation du site">{!compact && <a href="#rp-how" onClick={event => sectionLink(event, 'rp-how')}>Comment ça marche</a>}<a href="/guides/">Tutoriels</a><a href="#/accueil?section=rp-contact" onClick={contactSectionLink}>Contact</a><a href="#/espace-client"><Icon name="user" size={17}/>Mon compte</a>{enableIntake && <a className="rp-button rp-primary" href="#/demande-reparation">Réparer ma console<Icon name="arrow" size={16}/></a>}</nav></header>{children}<footer className="rp-footer"><div className="rp-shell rp-footer-inner"><div><ReparapidBrand/><p>Votre prochaine partie commence ici.</p></div><nav aria-label="Liens utiles">{enableIntake && <a href="#/demande-reparation">Demander une réparation</a>}<a href="/consoles/">Réparation de consoles</a><a href="/accueil/smartphones/">Smartphones et tablettes</a><a href="/a-propos/">L’atelier Maxxi Games</a><a href="/accueil/blog/">Actualités de l’atelier</a><a href="/guides/">Tutoriels de réparation</a><a href="#/espace-client">Mon espace client</a><a href="#/accueil?section=rp-contact" onClick={contactSectionLink}>Contactez-nous</a><a href="#/accueil?section=rp-social" onClick={socialSectionLink}>Réseaux sociaux</a><a href="#/connexion">Connexion magasin</a></nav><p className="rp-legal-note">RépaRapid est exploité par VESTY GAMES 3, sous l’enseigne Maxxi Games.<br/>Les marques et modèles identifient les appareils ; le service est indépendant des fabricants.</p><nav className="rp-footer-legal" aria-label="Informations légales"><span>© 2026 Maxxi Games · VESTY GAMES 3</span><a href="#/cgu">CGU</a><a href="#/cgv">CGV</a><a href="#/mentions-legales">Mentions légales</a><a href="/politique-de-cookies-ue/">Politique de cookies</a></nav></div></footer></div>;
}
const googleReviewsUrl = 'https://www.google.com/maps/search/?api=1&query=Reparapid%20Le%20Kremlin-Bicetre&query_place_id=ChIJIxKphttx5kcRw7EU2fbERBg';
const googleDirectionsUrl = 'https://www.google.com/maps/dir/?api=1&destination=Reparapid%20Le%20Kremlin-Bicetre&destination_place_id=ChIJIxKphttx5kcRw7EU2fbERBg';
const googleReviewExcerpts = [
  {author:'XevilHaxx',date:'2026-06-05',label:'5 juin 2026',text:'manette réparé super rapidement',initials:'X',color:'red'},
  {author:'Amin Gasmi',date:'2025-10-25',label:'25 octobre 2025',text:'technicien compétant et très sociable',initials:'AG',color:'slate'},
  {author:'Ibrahim Camara',date:'2025-05-07',label:'7 mai 2025',text:'Service top merci',initials:'IC',color:'gold'},
];
const repairJourneySteps = [
  {number: '01', kind: 'request', title: 'Faites votre demande', text: 'Choisissez votre console, décrivez la panne, puis créez votre compte ou connectez-vous.'},
  {number: '02', kind: 'shipping', title: 'Envoyez votre console', text: 'Imprimez et découpez la fiche. Gardez le talon, puis envoyez la console protégée avec la fiche atelier, à l’adresse confirmée.'},
  {number: '03', kind: 'workshop', title: 'Suivez la réparation', text: 'Suivez l’avancement avec Maxxi Games dans votre compte. Quand la console est prête, convenez de son retrait ou de son retour.'},
] as const;
function HomeRepairJourney() {
  return <section className="rp-how" id="rp-how" tabIndex={-1} aria-labelledby="rp-how-title">
    <div className="rp-shell">
      <div className="rp-section-heading"><h2 id="rp-how-title">Comment ça marche ?</h2></div>
      <ol className="rp-steps" aria-label="Les trois étapes de votre réparation">{repairJourneySteps.map((step, index) => <li className="rp-journey-step" key={step.number}>
        <div className="rp-step-top"><span className="rp-step-number" aria-hidden="true">{step.number}</span><h3>{step.title}</h3></div>
        <figure className="rp-step-illustration"><HomeRepairJourneyArt kind={step.kind}/>{step.kind === 'shipping' && <figcaption><span>Talon chez vous</span><span>Fiche dans le colis</span></figcaption>}</figure>
        <p className="rp-step-description">{step.text}</p>
        {index < repairJourneySteps.length - 1 && <span className="rp-step-link" aria-hidden="true"><Icon name="arrow" size={19}/></span>}
      </li>)}</ol>
      <div className="rp-journey-actions"><a className="rp-button rp-primary" href="#/demande-reparation">Commencer ma demande<Icon name="arrow" size={18}/></a><a className="rp-text-link" href="#/espace-client">Suivre mon dossier<Icon name="right" size={16}/></a></div>
      <p className="rp-journey-note">Montant confirmé après diagnostic. Aucun paiement dans le formulaire. Transport à prévoir séparément.</p>
    </div>
  </section>;
}

function GoogleStars() {
  return <span className="rp-review-stars" role="img" aria-label="5 étoiles sur 5">{Array.from({length:5},(_,i)=><svg key={i} viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 7 1-5.1 4.9 1.2 6.9L12 17.8l-6.2 3.3 1.2-6.9L1.9 9.3l7-1z"/></svg>)}</span>;
}
function StoreCommitments() {
  return <section className="rp-commitments" id="rp-commitments" tabIndex={-1} aria-labelledby="rp-commitments-title"><div className="rp-shell"><div className="rp-section-heading"><div><span className="rp-eyebrow">LE SAVOIR-FAIRE DE RÉPARAPID</span><h2 id="rp-commitments-title">Nos engagements.</h2></div><p>Un service soigné, du premier échange<br/>jusqu’à la remise de votre appareil.</p></div><div className="rp-commitment-grid"><article><span className="rp-commitment-icon"><Icon name="clock" size={27}/></span><span className="rp-commitment-kicker">RAPIDITÉ</span><h3>Les pannes courantes,<br/>prises en charge vite.</h3><p>Une intervention express en <strong>1 h</strong> pour les problèmes courants. Si une pièce doit être commandée, le délai annoncé est de <strong>24 à 48 h maximum*</strong>.</p></article><article><span className="rp-commitment-icon"><Icon name="tools" size={27}/></span><span className="rp-commitment-kicker">EXPERTISE</span><h3>Un appareil entre<br/>des mains expérimentées.</h3><p>Un professionnel formé, avec plusieurs années de pratique en maintenance électronique, prend soin de votre console et de ses composants.</p></article><article><span className="rp-commitment-icon"><Icon name="location" size={27}/></span><span className="rp-commitment-kicker">PROXIMITÉ</span><h3>Un atelier<br/>dans votre quartier.</h3><p>Un atelier ouvert depuis sept ans. Le magasin vous accueille du <strong>mardi au samedi</strong>, de <strong>10 h à 20 h</strong>, hors fermetures exceptionnelles.</p></article></div><p className="rp-commitment-footnote">* Hors périodes de forte affluence. Les délais concernent les interventions à l’atelier ; l’acheminement de votre colis est distinct.</p></div></section>;
}
function GoogleReviews() {
  return <section className="rp-reviews" id="rp-google-reviews" tabIndex={-1} aria-labelledby="rp-reviews-title"><div className="rp-shell">
    <div className="rp-section-heading"><div><span className="rp-eyebrow">AVIS GOOGLE · MAXXI GAMES</span><h2 id="rp-reviews-title">La parole à<br/>nos clients.</h2><p className="rp-reviews-intro">Leurs retours sur notre atelier, publiés sur Google.</p></div><a className="rp-button rp-primary" href={googleReviewsUrl} target="_blank" rel="noopener noreferrer">Lire les avis sur Google<Icon name="arrow" size={17}/></a></div>
    <div className="rp-review-grid">{googleReviewExcerpts.map(review => <article className="rp-review-card" key={review.author}>
      <div className="rp-review-top"><div className="rp-review-rating"><GoogleStars/><span aria-hidden="true">5/5</span></div><span className="rp-google-label">Google</span></div>
      <blockquote>« {review.text} »</blockquote><span className="rp-review-excerpt-label">Extrait de l’avis</span>
      <footer className="rp-review-author"><span className={`rp-review-avatar ${review.color}`} aria-hidden="true">{review.initials}</span><div><h3>{review.author}</h3><time dateTime={review.date}>{review.label}</time></div></footer>
    </article>)}</div>
    <p className="rp-review-source">Extraits des avis Google issus de <a href="https://reparapid.fr/" target="_blank" rel="noopener noreferrer">reparapid.fr</a>. Retrouvez tous les avis sur <a href={googleReviewsUrl} target="_blank" rel="noopener noreferrer">la fiche Google de l’atelier</a>.</p>
  </div></section>;
}

function StoreContact({shop, interactive = true}: {shop: IntakeShop | null; interactive?: boolean}) {
  const contact = shop || publishedContact;
  function openEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contact.email) return;
    const fields = new FormData(event.currentTarget);
    const firstName = String(fields.get('firstName') || '').trim();
    const lastName = String(fields.get('lastName') || '').trim();
    const email = String(fields.get('email') || '').trim();
    const message = String(fields.get('message') || '').trim();
    const subject = `Contact · ${contact.shopName}`;
    const body = `Bonjour,\r\n\r\n${message}\r\n\r\n${firstName} ${lastName}\r\nE-mail de réponse : ${email}`;
    window.location.href = `mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  return <section className="rp-contact" id="rp-contact" tabIndex={-1} aria-labelledby="rp-contact-title">
    <div className="rp-shell">
      <div className="rp-section-heading">
        <div><span className="rp-eyebrow">PARLONS DE VOTRE APPAREIL</span><h2 id="rp-contact-title">Contactez-nous !</h2></div>
        <p>Une question sur votre appareil, notre atelier ou nos services ?<br/>L’équipe de RépaRapid est à votre écoute.</p>
      </div>
      <div className="rp-contact-grid">
        <div className="rp-contact-details">
          <span className="rp-contact-store">{contact.shopName}</span>
          {contact.phone && <div className="rp-contact-row"><span className="rp-contact-icon"><Icon name="phone" size={21}/></span><div><h3>Par téléphone</h3><a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></div></div>}
          {contact.email && <div className="rp-contact-row"><span className="rp-contact-icon"><Icon name="mail" size={21}/></span><div><h3>Par e-mail</h3><a href={`mailto:${encodeURIComponent(contact.email)}`}>{contact.email}</a></div></div>}
          <div className="rp-contact-row"><span className="rp-contact-icon"><Icon name="location" size={21}/></span><div><h3>À l’atelier</h3>{contact.address ? <address>{contact.address}<br/>{contact.postalCode} {contact.city}</address> : <p>{contact.city || 'Contactez le magasin pour connaître l’adresse.'}</p>}<a className="rp-contact-directions" href={googleDirectionsUrl} target="_blank" rel="noopener noreferrer">Préparer mon itinéraire<Icon name="arrow" size={15}/></a></div></div>
          <div className="rp-contact-hours"><Icon name="clock" size={20}/><div><strong>Du mardi au samedi · 10 h – 20 h</strong><p>Hors fermetures exceptionnelles.</p></div></div>
        </div>
        <form className="rp-contact-form" onSubmit={openEmail} aria-labelledby="rp-contact-form-title">
          <h3 id="rp-contact-form-title">Écrivez-nous.</h3>
          <div className="rp-contact-fields">
            <label><span>Prénom</span><input name="firstName" autoComplete="given-name" required maxLength={80} placeholder="Votre prénom" disabled={!interactive}/></label>
            <label><span>Nom</span><input name="lastName" autoComplete="family-name" required maxLength={80} placeholder="Votre nom" disabled={!interactive}/></label>
            <label className="rp-contact-wide"><span>E-mail</span><input type="email" name="email" autoComplete="email" required maxLength={254} placeholder="vous@exemple.fr" disabled={!interactive}/></label>
            <label className="rp-contact-wide"><span>Votre message</span><textarea name="message" required maxLength={3000} rows={5} placeholder="Comment pouvons-nous vous aider ?" disabled={!interactive}/></label>
          </div>
          <p className="rp-contact-mail-note" id="rp-contact-mail-note"><Icon name="info" size={16}/>{!interactive ? 'Activez JavaScript pour utiliser ce formulaire, ou contactez directement l’atelier par e-mail ou téléphone.' : contact.email ? 'Votre messagerie s’ouvrira ; envoyez le message pour le transmettre au magasin.' : 'L’adresse e-mail de l’atelier est momentanément indisponible. Contactez-nous par téléphone.'}</p>
          <button className="rp-button rp-primary" type="submit" disabled={!interactive || !contact.email} aria-describedby="rp-contact-mail-note">Ouvrir mon e-mail<Icon name="arrow" size={18}/></button>
        </form>
      </div>
    </div>
  </section>;
}
const featuredGuides = [
  {slug: 'switch-ne-sallume-plus', brand: 'Nintendo', model: 'Nintendo Switch', title: 'Ma Switch ne s’allume plus', note: 'Blocage ou batterie vide ? Les premiers contrôles, sans démontage.'},
  {slug: 'ps5-bruit-ventilateur-nettoyage', brand: 'Sony', model: 'PlayStation 5', title: 'Ma PS5 fait du bruit', note: 'Aérations, poussière et installation : vérifier avant d’ouvrir.'},
  {slug: 'iphone-16-charge-usb-c', brand: 'Apple', family: 'iPhone', model: 'iPhone 16', title: 'Mon iPhone ne charge plus', note: 'Câble, alimentation et port : les contrôles avant de remplacer une pièce.'},
];
function HomeRepairGuides() {
  return <section className="rp-home-guides rp-shell" aria-labelledby="rp-home-guides-title"><div className="rp-section-heading"><div><span className="rp-eyebrow">LES BONS GESTES, AVANT L’ATELIER</span><h2 id="rp-home-guides-title">Comprendre la panne.<br/>Essayer, pas à pas.</h2></div><p>{guideManifest.length} tutoriels pour les consoles et smartphones.<br/>Des contrôles simples aux démontages expliqués.</p></div><div className="rp-home-guide-grid">{featuredGuides.map(guide => <a className="rp-home-guide-card" href={`/guides/${guide.slug}/`} key={guide.slug}><div className="rp-home-guide-art"><GuideDeviceArt device={{family: (guide.family || (guide.brand === 'Sony' ? 'PlayStation' : 'Nintendo')) as RepairGuideFamily, model: guide.model}}/></div><div className="rp-home-guide-copy"><span>{guide.model}</span><h3>{guide.title}</h3><p>{guide.note}</p><strong>Lire le tutoriel<Icon name="arrow" size={16}/></strong></div></a>)}</div><a className="rp-button rp-outline" href="/guides/">Tous les tutoriels de réparation<Icon name="arrow" size={17}/></a></section>;
}
const homeConsolePriority = ['ps5', 'switch-2', 'xbox-series'];
const homeConsoleModels = [
  ...homeConsolePriority.flatMap(id => INTAKE_MODEL_GROUPS.filter(model => model.id === id)),
  ...INTAKE_MODEL_GROUPS.filter(model => !homeConsolePriority.includes(model.id)),
];
function HomeConsolePicker({interactive = true}: {interactive?: boolean}) {
  const [modelId, setModelId] = useState(''), [validation, setValidation] = useState(false);
  const modelRef = useRef<HTMLInputElement>(null), errorId = useId(), helpId = useId();
  const model = INTAKE_MODEL_GROUPS.find(item => item.id === modelId);
  function openConsole(value: string) {
    if (INTAKE_MODEL_GROUPS.some(item => item.id === value)) window.location.hash = `/demande-reparation?modele=${encodeURIComponent(value)}`;
  }
  const modelLabel = (item: typeof INTAKE_MODEL_GROUPS[number]) => item.id === 'psp' ? 'PlayStation Portable (PSP)' : item.id === 'ps-vita' ? 'PlayStation Vita (PS Vita)' : ['Nintendo', 'Sega'].includes(item.brand) && !item.model.toLocaleLowerCase('fr').includes(item.brand.toLocaleLowerCase('fr')) ? `${item.brand} ${item.model}` : item.model;
  function chooseConsole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!model) {setValidation(true); modelRef.current?.focus(); return;}
    openConsole(model.id);
  }
  return <form className="rp-home-picker" aria-labelledby="rp-home-picker-title" onSubmit={chooseConsole}>
    <div className="rp-home-picker-heading"><span aria-hidden="true">01</span><div><span>ON COMMENCE ICI</span><h2 id="rp-home-picker-title">Quelle console réparer ?</h2></div></div>
    <p id={helpId} className="rp-home-picker-help">{interactive ? 'Cliquez sur votre console pour décrire sa panne. Vous pourrez préciser sa version ensuite, si vous la connaissez.' : 'Activez JavaScript pour choisir votre console, ou appelez l’atelier pour préparer votre demande.'}</p>
    <div className="rp-home-picker-fields">
      <ConsolePickerSearch label="Votre console" placeholder="PS5, Switch, Xbox…" value={modelId} inputRef={modelRef} invalid={validation} errorId={errorId} descriptionId={helpId} disabled={!interactive} options={homeConsoleModels.map(item => ({value:item.id,label:modelLabel(item),searchLabel:[item.brand, item.model, item.family, ...INTAKE_MODELS.filter(model => item.modelIds.includes(model.id)).flatMap(model => [model.model, model.id, model.id.replace(/-/g, '')])].join(' '),visual:<ShopConsoleArt item={item} small/>}))} onChange={value => {setModelId(value); setValidation(false);}} onConfirm={openConsole}/>
    </div>
    {validation && <p id={errorId} className="rp-home-picker-validation" role="alert">Choisissez votre console dans la liste, ou « Autre console ».</p>}
    <button type="submit" className="rp-button rp-primary rp-home-picker-submit" disabled={!interactive}>Choisir la panne<Icon name="arrow" size={18}/></button>
    <p className="rp-home-picker-note"><Icon name="info" size={14}/>{model?.id === 'other' ? 'Précisez votre modèle à l’étape suivante, puis décrivez sa panne.' : 'Retrouvez ensuite les pannes proposées pour votre modèle.'}</p>
  </form>;
}
export function PublicHome({interactive = true}: {interactive?: boolean} = {}) {
  const [shop, setShop] = useState<IntakeShop | null>(null);
  useEffect(() => {
    let frame = 0;
    const showRequestedSection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const sectionId = new URLSearchParams(window.location.hash.split('?')[1]).get('section');
        if (sectionId !== 'rp-contact' && sectionId !== 'rp-how' && sectionId !== 'rp-social') return;
        const section = document.getElementById(sectionId);
        section?.scrollIntoView({block: 'start'});
        section?.focus({preventScroll: true});
      });
    };
    showRequestedSection();
    window.addEventListener('hashchange', showRequestedSection);
    return () => {cancelAnimationFrame(frame); window.removeEventListener('hashchange', showRequestedSection);};
  }, []);
  useEffect(() => {document.title = homePageMetadata.title; const abort = new AbortController(); void clientApi<{shop: IntakeShop}>('/api/public/repair-intake', {signal: abort.signal, rootWorkshop: true}).then(value => setShop(value.shop)).catch(() => {}); return () => abort.abort();}, []);
  return <StorefrontShell><main id="rp-main" tabIndex={-1}>
    <section className="rp-hero rp-shell"><div className="rp-hero-copy">
      <div className="rp-hero-operator"><span>L’ATELIER DE RÉPARATION DE</span><img src="/maxxi-games-logo-original.png" width="500" height="500" alt="Maxxi Games"/></div>
      <h1>Une seconde vie<br/>pour votre <em>console.</em></h1>
      <p className="rp-hero-intro">RépaRapid, <strong>l’atelier de réparation de Maxxi Games</strong>, au Kremlin-Bicêtre.</p>
      <p>Commencez par choisir votre console. Décrivez la panne, puis suivez sa prise en charge par notre équipe dans votre compte.</p>
      <div className="rp-hero-actions"><a className="rp-text-link" href="#rp-how" onClick={event => sectionLink(event, 'rp-how')}>Comment ça marche<Icon name="down" size={16}/></a><a className="rp-text-link rp-home-full-form" href="#/demande-reparation">Ouvrir le formulaire complet<Icon name="arrow" size={16}/></a></div><p className="rp-hero-note"><Icon name="info" size={16}/>Le montant de l’intervention est confirmé après diagnostic.</p>
    </div><HomeConsolePicker interactive={interactive}/><a className="rp-hero-photo-credit" href="https://www.gamepedia.fr/magasins-de-jeux-video/94043-le-kremlin-bicetre/cjhccaffbcfhddjhbij.htm" target="_blank" rel="noopener noreferrer">Photo de la devanture : Google User Content</a></section>
    <HomeRepairJourney/>
    <GoogleReviews/>
    <div className="rp-trust-strip"><div className="rp-shell"><span><Icon name="gamepad" size={20}/>Consoles de salon & portables</span><span><Icon name="wrench" size={20}/>Diagnostic à l’atelier</span><span><Icon name="user" size={20}/>Suivi dans votre compte</span></div></div>
    <StoreCommitments/>
    <section className="rp-shop rp-shell" aria-labelledby="rp-shop-title">
      <figure className="rp-shop-photo"><img src="/maxxi-games-atelier.jpg" width="1536" height="1154" alt="Le comptoir et l’espace de réparation de Maxxi Games, avec l’affiche Atelier de réparation." loading="lazy" decoding="async"/><figcaption><span>RÉPARAPID, CHEZ MAXXI GAMES</span><strong>Votre atelier au Kremlin-Bicêtre.</strong></figcaption></figure>
      <div className="rp-shop-copy"><span className="rp-eyebrow">UN SITE, UNE ÉQUIPE, UN VRAI MAGASIN</span><h2 id="rp-shop-title">Votre console,<br/>notre établi.</h2>
        <p><strong>RépaRapid est le service de réparation de Maxxi Games.</strong> Votre demande en ligne arrive directement auprès de l’équipe du magasin, au Kremlin-Bicêtre. C’est elle qui réceptionne votre console et vous accompagne pendant sa prise en charge.</p>
        <p>PlayStation, Nintendo, Xbox ou console rétro : décrivez ce qui ne fonctionne plus, même si vous ne connaissez pas la panne. L’atelier établit le diagnostic et confirme le montant de l’intervention.</p>
        {shop?.addressConfirmed ? <address><strong>{shop.shopName}</strong>{shop.address}<br/>{shop.postalCode} {shop.city}</address> : <p className="rp-contact-note"><Icon name="info" size={17}/>L’adresse d’expédition sera confirmée par l’atelier avant votre envoi.</p>}
        <a className="rp-button rp-outline" href="#/accueil?section=rp-contact" onClick={contactSectionLink}>Échanger avec Maxxi Games<Icon name="arrow" size={18}/></a>
      </div>
      <div className="rp-shop-services">
        <article><span className="rp-shop-service-icon"><Icon name="location" size={23}/></span><h3>Une équipe que vous pouvez joindre.</h3><p>Une question avant l’envoi ou pendant la réparation ? Contactez le magasin par téléphone ou par e-mail. Retrouvez ses coordonnées dans la rubrique Contact.</p></article>
        <article><span className="rp-shop-service-icon"><Icon name="wrench" size={23}/></span><h3>De la panne aux vérifications.</h3><p>Réception, diagnostic, réparation et contrôle du fonctionnement : l’équipe fait avancer votre dossier à chaque étape de la prise en charge.</p></article>
        <article><span className="rp-shop-service-icon"><Icon name="user" size={23}/></span><h3>Le suivi reste dans votre compte.</h3><p>Retrouvez votre référence, l’avancement et le montant communiqué par l’atelier. Quand la console est prête, convenez de son retrait ou de son retour avec Maxxi Games.</p></article>
      </div>
    </section>
    <HomeRepairGuides/>
    <MaxxiSocial/>
    <StoreContact shop={shop} interactive={interactive}/>
    <section className="rp-final-cta"><div className="rp-shell"><div><span className="rp-eyebrow">LA PARTIE N’EST PAS FINIE.</span><h2>On regarde votre panne ?</h2></div><a className="rp-button rp-light" href="#/demande-reparation">Réparer ma console<Icon name="arrow" size={19}/></a></div></section>
  </main></StorefrontShell>;
}
