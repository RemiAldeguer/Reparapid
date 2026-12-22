import {Icon} from './ui';
import {publishedWorkshopContact as contact} from './site-identity.mjs';
import './reuse-campaign.css';

// Donations are handed over at the shop. Parcels are arranged with the workshop
// first: no prepaid label is offered on the site.
const donationMail = `mailto:${contact.email}?subject=${encodeURIComponent('Don d’une console hors service')}`;

export function ReuseInvitation({directionsUrl}: {directionsUrl: string}) {
  return <section className="rp-shell rv-home" id="rp-don" tabIndex={-1} aria-labelledby="rv-home-title">
    <div className="rv-home-copy">
      <p className="rv-kicker"><Icon name="restore" size={18}/>DON DE CONSOLE</p>
      <h2 id="rv-home-title">Console HS ? Donnez-la, nous lui offrons une seconde vie.</h2>
      <p>Votre console est hors service et dort dans un placard ? Confiez-la à l’atelier Maxxi Games.</p>
      <ul className="rv-home-outcomes">
        <li><Icon name="wrench" size={19}/><span><strong>Remise en état</strong> quand la réparation est possible.</span></li>
        <li><Icon name="settings" size={19}/><span><strong>Pièces réutilisées</strong> pour réparer d’autres consoles.</span></li>
        <li><Icon name="restore" size={19}/><span><strong>Recyclage</strong> de ce qui ne peut plus servir.</span></li>
      </ul>
      <p className="rv-home-how"><strong>Déposez-la au magasin</strong>, {contact.address}, {contact.city}, tous les jours de 10 h à 20 h. Vous habitez loin ? Écrivez-nous avant tout envoi.</p>
      <div className="rv-home-actions">
        <a className="rv-button rv-button-light" href={directionsUrl} target="_blank" rel="noopener noreferrer">Venir au magasin<Icon name="arrow" size={18}/></a>
        <a className="rv-button rv-button-ghost" href={donationMail}>Écrire à l’atelier<Icon name="mail" size={18}/></a>
      </div>
      <p className="rv-home-note">Le don est gratuit et définitif. Avant de venir, retirez vos jeux et cartes mémoire et, si la console démarre, effacez vos données. Batterie gonflée ou qui fuit : appelez-nous d’abord au <a href={contact.phoneUrl}>{contact.phone}</a>.</p>
    </div>
    <figure className="rv-home-image"><img src="/seconde-vie-etabli.webp" width={960} height={720} alt="Console portable rétro démontée sur un établi, avec son boîtier et sa carte électronique." loading="lazy" decoding="async"/><figcaption>Illustration</figcaption></figure>
  </section>;
}
