import {IntakeDeviceCategory, byBrand, intakeTabCopy, type IntakeDeviceTab} from './intake-device-category';
import {PublicReputation} from './public-reputation';
import {useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type FormEvent} from 'react';
import {Icon} from './ui';
import {ShopConsoleArt} from './shop-console-art';
import {GuideDeviceArt} from './guide-device-art';
import {repairByMailPage, repairByMailSummary, servicePages} from './repair-services-manifest.mjs';
import {guideManifest} from './repair-guides-manifest.mjs';
import type {RepairGuideFamily} from './repair-guides-types';
export {ShopConsoleArt} from './shop-console-art';
import {clientApi, type IntakeShop} from './client-api';
import {INTAKE_MODELS, INTAKE_MODEL_GROUPS, intakeDeviceType, isCustomIntakeModel, type IntakeDeviceType} from './repair-intake-catalog';
import {ConsolePickerSearch} from './home-console-select';
import {PHONE_FAMILIES, phoneFamilyModels} from './intake-phone-families';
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
  return <div className="reparapid-site"><a className="rp-skip" href="#rp-main" onClick={event => sectionLink(event, 'rp-main')}>Aller au contenu</a><div className="rp-topline"><Icon name="wrench" size={14}/><span><span className="rp-topline-wide">Réparation de consoles · </span>Le Kremlin-Bicêtre</span><a className="rp-topline-phone" href={publishedContact.phoneUrl} aria-label={`Appeler l’atelier au ${publishedContact.phone}`}><Icon name="phone" size={13}/>{publishedContact.phone}</a></div><header className="rp-header rp-shell"><ReparapidBrand showPartner={false}/><nav aria-label="Navigation du site">{!compact && <a href="#rp-how" onClick={event => sectionLink(event, 'rp-how')}>Comment ça marche</a>}<a href="/grille-tarifaire/">Tarifs</a><a href="/guides/">Tutoriels</a><a href="/maxxi-games/">Maxxi Games</a><a href="#/accueil?section=rp-contact" onClick={contactSectionLink}>Contact</a><a href="#/espace-client"><Icon name="user" size={17}/>Mon compte</a>{enableIntake && <a className="rp-button rp-primary" href="#/demande-reparation">Réparer ma console<Icon name="arrow" size={16}/></a>}</nav></header>{children}<footer className="rp-footer"><div className="rp-shell rp-footer-inner"><div><ReparapidBrand/><p>Votre prochaine partie commence ici.</p></div><nav aria-label="Liens utiles">{enableIntake && <a href="#/demande-reparation">Demander une réparation</a>}<a href="/consoles/">Réparation de consoles</a><a href="/accueil/smartphones/">Smartphones et tablettes</a><a href="/a-propos/">L’atelier Maxxi Games</a><a href="/maxxi-games/">Avis Maxxi Games</a><a href="/accueil/blog/">Actualités de l’atelier</a><a href="/guides/">Tutoriels de réparation</a><a href="#/espace-client">Mon espace client</a><a href="#/accueil?section=rp-contact" onClick={contactSectionLink}>Contactez-nous</a><a href="#/accueil?section=rp-social" onClick={socialSectionLink}>Réseaux sociaux</a><a href="#/connexion">Connexion magasin</a></nav><nav className="rp-footer-services" aria-label="Réparation par console">{servicePages.map(page=><a href={page.pathname} key={page.modelId}>Réparation {page.model}</a>)}</nav><p className="rp-legal-note">RépaRapid est exploité par VESTY GAMES 3, sous l’enseigne Maxxi Games.<br/>Les marques et modèles identifient les appareils ; le service est indépendant des fabricants.</p><nav className="rp-footer-legal" aria-label="Informations légales"><span>© 2026 Maxxi Games · VESTY GAMES 3 · Site créé par <a className="rp-site-author" href="https://www.linkedin.com/in/r%C3%A9mi-aldeguer-b6a506136/" target="_blank" rel="noopener noreferrer">Rémi Aldeguer</a></span><a href="#/cgu">CGU</a><a href="#/cgv">CGV</a><a href="#/mentions-legales">Mentions légales</a><a href="/politique-de-cookies-ue/">Politique de cookies</a></nav></div></footer></div>;
}
const googleReviewsUrl = 'https://www.google.com/maps/search/?api=1&query=Reparapid%20Le%20Kremlin-Bicetre&query_place_id=ChIJIxKphttx5kcRw7EU2fbERBg';
const googleDirectionsUrl = 'https://www.google.com/maps/dir/?api=1&destination=Reparapid%20Le%20Kremlin-Bicetre&destination_place_id=ChIJIxKphttx5kcRw7EU2fbERBg';
const repairJourneySteps = [
  {number: '01', kind: 'request', title: 'Faites votre demande', text: 'Choisissez votre console, décrivez la panne, puis créez votre compte ou connectez-vous.', tags: []},
  {number: '02', kind: 'shipping', title: 'Envoyez votre console', text: 'Imprimez et découpez la fiche. Gardez le talon, puis envoyez la console protégée avec la fiche atelier, à l’adresse confirmée.', tags: ['Talon chez vous', 'Fiche dans le colis']},
  {number: '03', kind: 'quote', title: 'Validez le devis', text: 'L’atelier examine votre console et détaille son devis dans votre dossier. Vous l’acceptez ou le refusez avant toute réparation.', tags: []},
  {number: '04', kind: 'workshop', title: 'Suivez la réparation', text: 'Suivez l’avancement avec Maxxi Games dans votre compte. Quand la console est prête, convenez de son retrait ou de son retour.', tags: []},
] as const;
// Vidéo explicative servie par le site lui-même : aucun lecteur tiers ni cookie, chargement au clic.
// Sans JavaScript, le lecteur natif reste affiché ; avec, un bouton de lecture couvre l’image jusqu’au premier clic.
function HomeRepairVideo({interactive = true}: {interactive?: boolean}) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const start = () => { setStarted(true); void video.current?.play().catch(() => undefined); };
  return <figure className="rp-how-video">
    <div className="rp-how-video-frame">
      <video ref={video} controls={!interactive || started} preload="none" playsInline poster="/reparapid-comment-ca-marche.webp" width={1920} height={1080} aria-label="Vidéo : comment fonctionne la réparation à distance RépaRapid" onPlay={() => setStarted(true)}>
        <source src="/reparapid-comment-ca-marche.mp4" type="video/mp4"/>
        <track kind="captions" src="/reparapid-comment-ca-marche.vtt" srcLang="fr" label="Français"/>
      </video>
      {interactive && !started && <button className="rp-how-video-play" type="button" onClick={start}><span><i aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l11-6.8a1 1 0 0 0 0-1.8l-11-6.8a1 1 0 0 0-1.5.9Z"/></svg></i>Voir la vidéo</span></button>}
    </div>
  </figure>;
}
function HomeRepairJourney({interactive = true}: {interactive?: boolean}) {
  return <section className="rp-how" id="rp-how" tabIndex={-1} aria-labelledby="rp-how-title">
    <div className="rp-shell rp-how-layout">
      <div className="rp-section-heading rp-how-intro">
        <div><span className="rp-eyebrow">RÉPARATION À DISTANCE · PARTOUT EN FRANCE</span><h2 id="rp-how-title">Comment ça marche ?</h2></div>
        <p>Quatre étapes, de votre demande en ligne au retour de votre console réparée.</p>
      </div>
      <HomeRepairVideo interactive={interactive}/>
      <ol className="rp-how-steps" aria-label="Les quatre étapes de votre réparation">{repairJourneySteps.map(step => <li className="rp-how-step" key={step.number}>
        <span className="rp-how-step-number" aria-hidden="true">{step.number}</span>
        <div className="rp-how-step-card">
          <div className="rp-how-step-art"><HomeRepairJourneyArt kind={step.kind}/></div>
          <div className="rp-how-step-copy">
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            {step.tags.length > 0 && <p className="rp-how-step-tags">{step.tags.map(tag => <span key={tag}>{tag}</span>)}</p>}
          </div>
        </div>
      </li>)}</ol>
      <div className="rp-how-actions"><a className="rp-button rp-primary" href="#/demande-reparation">Commencer ma demande<Icon name="arrow" size={18}/></a><a className="rp-text-link" href="#/espace-client">Suivre mon dossier<Icon name="right" size={16}/></a></div>
    </div>
  </section>;
}

// Photos prises dans l’atelier, publiées par le magasin. Aucune ne montre de client ni de donnée personnelle.
const benchPhotos = [
  {file: 'etabli-micro-soudure', width: 1200, height: 900, alt: 'Un microscope au-dessus d’une carte électronique, dont l’image agrandie s’affiche sur un écran.', caption: 'Micro-soudure au microscope'},
  {file: 'etabli-port-hdmi', width: 900, height: 676, alt: 'Gros plan sur un port HDMI soudé à une carte électronique.', caption: 'Port HDMI'},
  {file: 'etabli-game-gear', width: 900, height: 676, alt: 'Une Game Gear et ses condensateurs alignés sur le tapis de l’atelier.', caption: 'Condensateurs de Game Gear'},
  {file: 'etabli-processeur', width: 900, height: 676, alt: 'Gros plan sur le processeur d’une console et sa carte mère.', caption: 'Processeur de console'},
  {file: 'etabli-smartphone', width: 900, height: 676, alt: 'Un smartphone entièrement démonté, pièces rangées sur une table.', caption: 'Smartphone démonté'},
];
function WorkshopBench() {
  return <section className="rp-bench" aria-labelledby="rp-bench-title"><div className="rp-shell">
    <div className="rp-section-heading"><h2 id="rp-bench-title">Au cœur de l’atelier.</h2><p>De vraies réparations,<br/>photographiées sur place.</p></div>
    <div className="rp-bench-grid">{benchPhotos.map(photo => <figure key={photo.file}><img src={`/${photo.file}.jpg`} width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" decoding="async"/><figcaption>{photo.caption}</figcaption></figure>)}</div>
  </div></section>;
}
function StoreCommitments() {
  return <section className="rp-commitments" id="rp-commitments" tabIndex={-1} aria-labelledby="rp-commitments-title"><div className="rp-shell"><div className="rp-section-heading"><div><span className="rp-eyebrow">LE SAVOIR-FAIRE DE MAXXI GAMES</span><h2 id="rp-commitments-title">Nos engagements.</h2></div><p>Un service soigné, du premier échange<br/>jusqu’à la remise de votre appareil.</p></div><div className="rp-commitment-grid"><article><span className="rp-commitment-icon"><Icon name="clock" size={27}/></span><span className="rp-commitment-kicker">RAPIDITÉ</span><h3>Les pannes courantes,<br/>prises en charge vite.</h3><p>Une intervention express en <strong>1 h</strong> pour les problèmes courants. Si une pièce doit être commandée, le délai annoncé est de <strong>24 à 48 h maximum*</strong>.</p></article><article><span className="rp-commitment-icon"><Icon name="tools" size={27}/></span><span className="rp-commitment-kicker">EXPERTISE</span><h3>Un appareil entre<br/>des mains expérimentées.</h3><p>Un professionnel formé, avec plusieurs années de pratique en maintenance électronique, prend soin de votre console et de ses composants.</p></article><article><span className="rp-commitment-icon"><Icon name="location" size={27}/></span><span className="rp-commitment-kicker">PROXIMITÉ</span><h3>Un atelier<br/>dans votre quartier.</h3><p>Un atelier ouvert depuis 2014. Le magasin vous accueille <strong>7 jours sur 7</strong>, de <strong>10 h à 20 h</strong>, hors fermetures exceptionnelles.</p></article></div><p className="rp-commitment-footnote">* Hors périodes de forte affluence. Les délais concernent les interventions à l’atelier ; l’acheminement de votre colis est distinct.</p></div></section>;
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
          <div className="rp-contact-hours"><Icon name="clock" size={20}/><div><strong>7 jours sur 7 · 10 h – 20 h</strong><p>Hors fermetures exceptionnelles.</p></div></div>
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
const homeConsolePriority = ['ps5', 'switch-2', 'xbox-series', 'switch'];
const homeConsoleModels = [
  ...homeConsolePriority.flatMap(id => INTAKE_MODEL_GROUPS.filter(model => model.id === id)),
  ...INTAKE_MODEL_GROUPS.filter(model => intakeDeviceType(model) === 'console' && !homeConsolePriority.includes(model.id)),
];
// Beside tablets, a family named after its brand alone would not say which device it is.
const homePhoneFamilies = PHONE_FAMILIES.map(item => ({id: item.id, brand: item.brand, model: item.label === item.brand ? `Téléphone ${item.label}` : item.label, family: 'Téléphone', deviceType: 'smartphone' as const, illustration: 'gameboy' as const, modelIds: phoneFamilyModels(item.id).map(model => model.id)}));
const homeMobileChoices = byBrand([...homePhoneFamilies, ...INTAKE_MODEL_GROUPS.filter(item => intakeDeviceType(item) === 'tablet')]);
// Phones only (see the CSS): once the picker has scrolled away, keep the way
// into the request one tap away. Hidden again near the closing call to action
// and the footer, which carry their own links.
function HomeStickyRepair() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target);}
      setShown(visible.size === 0);
    });
    for (const element of document.querySelectorAll('.rp-home-picker,.rp-final-cta,.rp-footer')) observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const hidden = shown ? {} : {tabIndex: -1, 'aria-hidden': true};
  return <div className="rp-sticky-actions" data-shown={shown || undefined}>
    <a className="rp-sticky-call" href={publishedContact.phoneUrl} aria-label={`Appeler l’atelier au ${publishedContact.phone}`} {...hidden}><Icon name="phone" size={19}/></a>
    <a className="rp-sticky-repair" href="#/demande-reparation" {...hidden}>Réparer ma console<Icon name="arrow" size={16}/></a>
  </div>;
}

function HomeConsolePicker({interactive = true}: {interactive?: boolean}) {
  const [deviceType, setDeviceType] = useState<IntakeDeviceTab>('console');
  const [modelId, setModelId] = useState('');
  // Set on the first tab change, so the list only fades in when the visitor switches tabs, never on page load.
  const [switched, setSwitched] = useState(false);
  const modelRef = useRef<HTMLInputElement>(null), helpId = useId();
  const copy = intakeTabCopy[deviceType];
  const models = deviceType === 'console' ? homeConsoleModels : deviceType === 'mobile' ? homeMobileChoices : INTAKE_MODEL_GROUPS.filter(item => intakeDeviceType(item) === deviceType);
  // Phones are chosen by family here: their exact model is asked on the next step.
  const isPhoneFamily = (item: {deviceType?: IntakeDeviceType} | undefined) => item?.deviceType === 'smartphone';
  const model = models.find(item => item.id === modelId);
  function openDevice(value: string) {
    const item = models.find(item => item.id === value);
    if (item) window.location.hash = `/demande-reparation?${isPhoneFamily(item) ? 'telephone' : 'modele'}=${encodeURIComponent(value)}`;
  }
  function changeCategory(value: IntakeDeviceTab) {setDeviceType(value); setModelId(''); setSwitched(true);}
  const modelLabel = (item: typeof INTAKE_MODEL_GROUPS[number]) => item.id === 'psp' ? 'PlayStation Portable (PSP)' : item.id === 'ps-vita' ? 'PlayStation Vita (PS Vita)' : ['Nintendo', 'Sega'].includes(item.brand) && !item.model.toLocaleLowerCase('fr').includes(item.brand.toLocaleLowerCase('fr')) ? `${item.brand} ${item.model}` : item.model;
  return <section className="rp-home-picker" aria-labelledby="rp-home-picker-title">
    <div className="rp-home-picker-heading"><span aria-hidden="true">01</span><div><span>ON COMMENCE ICI</span><h2 id="rp-home-picker-title">{copy.heading}</h2></div></div>
    <IntakeDeviceCategory value={deviceType} onChange={changeCategory} disabled={!interactive}/>
    <p id={helpId} className="rp-home-picker-help">{interactive ? `Choisissez votre ${copy.singular} pour décrire sa panne.` : `Activez JavaScript pour choisir votre ${copy.singular}, ou appelez l’atelier pour préparer votre demande.`}</p>
    <div className="rp-home-picker-fields" data-switched={switched || undefined}>
      <ConsolePickerSearch key={deviceType} deviceType={deviceType} searchable={deviceType !== 'mobile'} label={`Votre ${copy.singular}`} placeholder={copy.placeholder} value={modelId} inputRef={modelRef} descriptionId={helpId} disabled={!interactive} options={models.map(item => ({value:item.id,label:modelLabel(item),searchLabel:[item.brand, item.model, item.family, ...INTAKE_MODELS.filter(model => item.modelIds.includes(model.id)).flatMap(model => [model.model, model.id, model.id.replace(/-/g, '')])].join(' '),visual:<ShopConsoleArt item={item} small/>}))} onChange={setModelId} onConfirm={openDevice}/>
    </div>
    <p className="rp-home-picker-note"><Icon name="info" size={14}/>{isPhoneFamily(model) ? 'Le modèle exact sera demandé à l’étape suivante.' : model && isCustomIntakeModel(model.id) ? 'Précisez votre modèle à l’étape suivante, puis décrivez sa panne.' : 'Retrouvez ensuite les pannes proposées pour votre modèle.'}</p>
  </section>;
}
export function PublicHome({interactive = true}: {interactive?: boolean} = {}) {
  const [shop, setShop] = useState<IntakeShop | null>(null);
  useEffect(() => {
    let frame = 0;
    const showRequestedSection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const sectionId = new URLSearchParams(window.location.hash.split('?')[1]).get('section');
        if (sectionId !== 'rp-contact' && sectionId !== 'rp-how' && sectionId !== 'rp-social' && sectionId !== 'rp-google-reviews') return;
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
      <a className="rp-hero-postal" href={repairByMailPage.pathname}>
        <Icon name="package" size={23}/><span>Réparation de consoles par envoi postal&nbsp;: <strong>Partout en France</strong></span><Icon name="right" size={17}/>
      </a>
      <a className="rp-hero-postal rp-hero-prices" href="/grille-tarifaire/">
        <Icon name="euro" size={23}/><span>Prix des réparations PS5, PS4, Xbox et Switch&nbsp;: <strong>Voir les tarifs</strong></span><Icon name="right" size={17}/>
      </a>
      <p>L’atelier Maxxi Games reçoit votre colis au Kremlin-Bicêtre. Suivez votre dossier en ligne.</p>
      <div className="rp-hero-actions"><a className="rp-text-link" href="#rp-how" onClick={event => sectionLink(event, 'rp-how')}>Comment ça marche<Icon name="down" size={16}/></a><a className="rp-text-link rp-home-full-form" href="#/demande-reparation">Ouvrir le formulaire complet<Icon name="arrow" size={16}/></a></div>
    </div><HomeConsolePicker interactive={interactive}/><a className="rp-hero-photo-credit" href="https://www.gamepedia.fr/magasins-de-jeux-video/94043-le-kremlin-bicetre/cjhccaffbcfhddjhbij.htm" target="_blank" rel="noopener noreferrer">Photo de la devanture : Google User Content</a></section>
    <HomeRepairJourney interactive={interactive}/>
    <PublicReputation source="reparapid"/>
    <WorkshopBench/>
    <StoreCommitments/>
    <section className="rp-shop rp-shell" aria-labelledby="rp-shop-title">
      <figure className="rp-shop-photo"><img src="/maxxi-games-atelier.jpg" width="1536" height="1154" alt="Le comptoir et l’espace de réparation de Maxxi Games, avec l’affiche Atelier de réparation." loading="lazy" decoding="async"/><figcaption><span>RÉPARAPID, CHEZ MAXXI GAMES</span><strong>Votre atelier au Kremlin-Bicêtre.</strong></figcaption></figure>
      <div className="rp-shop-copy"><span className="rp-eyebrow">UN SITE, UNE ÉQUIPE, UN VRAI MAGASIN</span><h2 id="rp-shop-title">Votre console,<br/>notre établi.</h2>
        <p><strong>RépaRapid est le service de réparation de Maxxi Games.</strong> {repairByMailSummary}</p>
        <p>PlayStation, Nintendo, Xbox ou console rétro : décrivez ce qui ne fonctionne plus, même si vous ne connaissez pas la panne. L’atelier établit le diagnostic et confirme le montant de l’intervention.</p>
        {shop?.addressConfirmed ? <address><strong>{shop.shopName}</strong>{shop.address}<br/>{shop.postalCode} {shop.city}</address> : <p className="rp-contact-note"><Icon name="info" size={17}/>L’adresse d’expédition sera confirmée par l’atelier avant votre envoi.</p>}
        <a className="rp-button rp-outline" href="#/accueil?section=rp-contact" onClick={contactSectionLink}>Échanger avec Maxxi Games<Icon name="arrow" size={18}/></a>
      </div>
      <div className="rp-shop-services">
        <article><span className="rp-shop-service-icon"><Icon name="location" size={23}/></span><h3>Un diagnostic expliqué.</h3><p>Charge, affichage, commandes ou lecture des jeux : un professionnel formé en maintenance électronique examine les symptômes et précise l’intervention adaptée à votre console.</p></article>
        <article><span className="rp-shop-service-icon"><Icon name="wrench" size={23}/></span><h3>Un devis que vous validez.</h3><p>Le diagnostic et le montant sont détaillés dans votre dossier. Vous acceptez ou refusez la proposition avant que l’atelier engage la réparation.</p></article>
        <article><span className="rp-shop-service-icon"><Icon name="user" size={23}/></span><h3>Des contrôles avant la remise.</h3><p>Après l’intervention, l’atelier contrôle le fonctionnement. Suivez chaque étape dans votre compte, puis choisissez le retrait ou l’envoi de votre console réparée.</p></article>
      </div>
    </section>
    <HomeRepairGuides/>
    <MaxxiSocial/>
    <StoreContact shop={shop} interactive={interactive}/>
    <section className="rp-final-cta"><div className="rp-shell"><div><span className="rp-eyebrow">LA PARTIE N’EST PAS FINIE.</span><h2>On regarde votre panne ?</h2></div><a className="rp-button rp-light" href="#/demande-reparation">Réparer ma console<Icon name="arrow" size={19}/></a></div></section>
  </main><HomeStickyRepair/></StorefrontShell>;
}
