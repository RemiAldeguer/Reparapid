import {Icon} from './ui';
import {publishedWorkshopContact as shop} from './site-identity.mjs';
import type {ShopProximity} from './shop-proximity';
import './device-handoff.css';

// Shown while a request waits for its device: the two ways to hand it over,
// side by side, so nobody is left wondering what to do next.
export const SHOP_OPENING_HOURS = 'Tous les jours, de 10 h à 20 h';
export const SHOP_DIRECTIONS_URL = 'https://www.google.com/maps/dir/?api=1&destination=Reparapid%20Le%20Kremlin-Bicetre&destination_place_id=ChIJIxKphttx5kcRw7EU2fbERBg';
export const SHIPPING_CARRIERS = 'La Poste (Colissimo), Mondial Relay, Chronopost…';

export function DeviceHandoff({repairCode, deviceLabel, onPrint, printBusy = false, proximity = null, chosen = null}: {repairCode: string; deviceLabel: string; onPrint: () => void; printBusy?: boolean; proximity?: ShopProximity | null; chosen?: 'shop' | 'parcel' | null}) {
  return <section className="hd-handoff" aria-labelledby="hd-handoff-title">
    <header className="hd-heading">
      <span className="hd-eyebrow">ET MAINTENANT ?</span>
      <h2 id="hd-handoff-title">Confiez-nous votre {deviceLabel}, au choix&nbsp;:</h2>
      <p>Votre dossier <strong className="hd-code">{repairCode}</strong> attend l’appareil. Le diagnostic commence après sa réception à l’atelier.</p>
    </header>
    <div className="hd-options">
      <article className={chosen === 'shop' || (!chosen && proximity) ? 'hd-option hd-option-recommended' : 'hd-option'} aria-labelledby="hd-shop-title">
        <span className="hd-option-tag">{chosen === 'shop' ? 'Votre choix' : proximity === 'near' ? 'Recommandé · vous êtes tout près du magasin' : proximity === 'region' ? 'Recommandé · vous êtes en Île-de-France' : 'Option 1 · le plus simple si vous êtes en Île-de-France'}</span>
        <h3 id="hd-shop-title"><Icon name="location" size={22}/>Déposer en boutique</h3>
        <address className="hd-address"><strong>Maxxi Games</strong>{shop.address}<br/>{shop.postalCode} {shop.city}</address>
        <ul className="hd-facts">
          <li><Icon name="clock" size={17}/>{SHOP_OPENING_HOURS}</li>
          <li><Icon name="activity" size={17}/>Métro 7 · Le Kremlin-Bicêtre</li>
          <li><Icon name="note" size={17}/>Donnez au comptoir votre numéro de dossier {repairCode}.</li>
        </ul>
        <p className="hd-plus">Pas de carton, pas de frais d’envoi.</p>
        <a className="btn secondary hd-action" href={SHOP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">Itinéraire vers la boutique<Icon name="arrow" size={16}/></a>
      </article>
      <article className={chosen === 'parcel' ? 'hd-option hd-option-recommended' : 'hd-option'} aria-labelledby="hd-post-title">
        <span className="hd-option-tag">{chosen === 'parcel' ? 'Votre choix' : 'Option 2 · depuis toute la France'}</span>
        <h3 id="hd-post-title"><Icon name="package" size={22}/>Envoyer par colis</h3>
        <ol className="hd-steps">
          <li><strong>Emballez</strong> l’appareil dans un carton rigide, bien calé (papier, papier bulle), sans jeu ni carte mémoire. <span>Pas de carton&nbsp;? Les bureaux de poste et de nombreux points relais en vendent.</span></li>
          <li><strong>Joignez la fiche d’envoi</strong>&nbsp;: gardez le talon, glissez la partie atelier dans le colis.</li>
          <li><strong>Expédiez en colis suivi</strong>, avec le transporteur de votre choix&nbsp;: {SHIPPING_CARRIERS} Le tarif dépend du transporteur et du poids&nbsp;; les frais d’envoi vers l’atelier sont à votre charge. Gardez le numéro de suivi.</li>
        </ol>
        <button className="btn primary hd-action" type="button" disabled={printBusy} onClick={onPrint}><Icon name="download" size={16}/>{printBusy ? 'Chargement de la fiche…' : 'Imprimer ma fiche d’envoi'}</button>
      </article>
    </div>
    <p className="hd-help"><Icon name="phone" size={16}/>Une question avant de déposer ou d’envoyer&nbsp;? Appelez le magasin au <a href={'tel:+33' + shop.phone.replace(/\s/g, '').slice(1)}>{shop.phone}</a> ou écrivez à <a href={'mailto:' + shop.email}>{shop.email}</a>.</p>
  </section>;
}
