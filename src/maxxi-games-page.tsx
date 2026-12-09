import {Shell} from './repair-guides';
import {PublicReputation} from './public-reputation';
import {Icon} from './ui';
import {publishedWorkshopContact as shop} from './site-identity.mjs';
import {SHOP_DIRECTIONS_URL, SHOP_OPENING_HOURS} from './device-handoff';

// Static page for the shop itself, in the homepage style: who Maxxi Games is,
// its own Google reviews, and how to come by.
export function MaxxiGamesPage() {
  return <Shell mainId="rl-main"><main id="rl-main" tabIndex={-1} className="mg-page">
    <section className="mg-hero rp-shell" aria-labelledby="mg-title">
      <div className="mg-hero-copy">
        <nav className="mg-breadcrumb" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span aria-hidden="true">›</span><span aria-current="page">Maxxi Games</span></nav>
        <span className="rp-eyebrow">LE MAGASIN · LE KREMLIN-BICÊTRE</span>
        <h1 id="mg-title">Maxxi Games,<br/>le magasin derrière <em>RépaRapid.</em></h1>
        <p>Jeux vidéo, consoles, accessoires et réparation&nbsp;: Maxxi Games vous accueille avenue de Fontainebleau, au Kremlin-Bicêtre. Son atelier assure les réparations RépaRapid, que la console soit déposée en boutique ou envoyée par colis.</p>
        <div className="mg-actions">
          <a className="rp-button rp-primary" href="/#/demande-reparation">Réparer ma console<Icon name="arrow" size={16}/></a>
          <a className="rp-button rp-outline" href={SHOP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">Itinéraire<Icon name="location" size={16}/></a>
        </div>
      </div>
      <figure className="mg-hero-photo"><img src="/maxxi-games-devanture.jpg" width="1000" height="750" alt="La devanture du magasin Maxxi Games au Kremlin-Bicêtre"/><figcaption>Maxxi Games <span>30 bis, avenue de Fontainebleau</span></figcaption></figure>
    </section>

    <section className="mg-visit" aria-label="Venir au magasin"><div className="rp-shell mg-visit-grid">
      <div><Icon name="location" size={22}/><span><strong>Adresse</strong>{shop.address}, {shop.postalCode} {shop.city}</span></div>
      <div><Icon name="clock" size={22}/><span><strong>Horaires</strong>{SHOP_OPENING_HOURS}</span></div>
      <div><Icon name="activity" size={22}/><span><strong>Accès</strong>Métro 7 · Le Kremlin-Bicêtre</span></div>
      <div><Icon name="phone" size={22}/><span><strong>Contact</strong><a href={'tel:+33' + shop.phone.replace(/\s/g, '').slice(1)}>{shop.phone}</a></span></div>
    </div></section>

    <PublicReputation source="maxxi"/>

    <section className="mg-workshop rp-shell" aria-labelledby="mg-workshop-title">
      <figure><img src="/maxxi-games-atelier.jpg" width="1536" height="1154" alt="Le comptoir et l’espace de réparation de Maxxi Games" loading="lazy" decoding="async"/></figure>
      <div>
        <span className="rp-eyebrow">UN MAGASIN, UN ATELIER</span>
        <h2 id="mg-workshop-title">Le même comptoir,<br/>pour vendre et réparer.</h2>
        <p>Le magasin et son service de réparation ont chacun leur fiche Google. Les avis ci-dessus portent sur l’ensemble de Maxxi Games ; ceux du service de réparation sont présentés sur l’accueil de RépaRapid.</p>
        <p>Le service est exploité par VESTY GAMES 3, sous l’enseigne Maxxi Games.</p>
        <div className="mg-actions">
          <a className="rp-button rp-outline" href="/#/accueil?section=rp-google-reviews">Voir les avis RépaRapid<Icon name="arrow" size={16}/></a>
          <a className="rp-text-link" href="/a-propos/">L’atelier en détail<Icon name="arrow" size={15}/></a>
        </div>
      </div>
    </section>
  </main></Shell>;
}
