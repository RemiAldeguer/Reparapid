import type {CSSProperties} from 'react';
import {Icon} from './ui';
import {publishedWorkshopContact as contact} from './site-identity.mjs';
import './reuse-campaign.css';

// Donations are handed over at the shop. Parcels are arranged with the workshop
// first: no prepaid label is offered on the site.
const donationMail = `mailto:${contact.email}?subject=${encodeURIComponent('Don d’une console hors service')}`;

/** The heap of consoles, from back to front. Each one gets its colours back at its own point of the scroll. */
const pile = [
  {photo: 'xbox-360', width: 58, left: 52, top: -7, turn: 5, revived: '42%'},
  {photo: 'ps2', width: 66, left: -6, top: 0, turn: -5, revived: '38%'},
  {photo: 'n64', width: 62, left: 20, top: 14, turn: 3, revived: '41%'},
  {photo: 'megadrive', width: 70, left: 40, top: 29, turn: -4, revived: '47%'},
  {photo: 'gamecube', width: 64, left: -10, top: 33, turn: 3, revived: '44%'},
  {photo: 'psp', width: 56, left: 50, top: 57, turn: -8, revived: '52%'},
  {photo: 'gameboy-color', width: 56, left: 22, top: 43, turn: 9, revived: '50%'},
  {photo: 'ds', width: 46, left: -2, top: 61, turn: -7, revived: '48%'},
];

export function ReuseInvitation({directionsUrl}: {directionsUrl: string}) {
  return <section className="rv-home" id="rp-don" tabIndex={-1} aria-labelledby="rv-home-title">
    <div className="rp-shell rv-home-top">
      <div>
        <h2 id="rv-home-title"><span className="rv-home-shout">Console <span>HS ?</span></span> <span className="rv-home-promise">Donnez-la, nous lui offrons une seconde vie.</span></h2>
        <p className="rv-home-lead">Elle ne s’allume plus et dort dans un placard ? Déposez-la au magasin, l’atelier Maxxi Games s’en occupe.</p>
        <div className="rv-home-actions">
          <a className="rv-button" href={directionsUrl} target="_blank" rel="noopener noreferrer">Venir au magasin<Icon name="arrow" size={18}/></a>
          <a className="rv-home-write" href={donationMail}>Écrire à l’atelier</a>
        </div>
      </div>
      <div className="rv-pile" aria-hidden="true">{pile.map(({photo, width, left, top, turn, revived}) => <img key={photo} src={`/console-${photo}.webp`} width={800} height={550} alt="" loading="lazy" decoding="async"
        style={{'--w': `${width}%`, '--x': `${left}%`, '--y': `${top}%`, '--r': `${turn}deg`, '--end': revived} as CSSProperties}/>)}</div>
    </div>
    <ul className="rp-shell rv-fates">
      <li><strong>Elle revit</strong><span>Si elle est réparable, on la remet en état.</span></li>
      <li><strong>Elle en dépanne d’autres</strong><span>Sinon, ses pièces servent à réparer d’autres consoles.</span></li>
      <li><strong>Elle est recyclée</strong><span>Ce qui ne peut plus servir part au recyclage.</span></li>
    </ul>
    <div className="rv-home-practical"><div className="rp-shell">
      <p><strong>Où la déposer</strong><br/>{contact.address}, {contact.city}, tous les jours de 10 h à 20 h. Vous habitez loin ? Écrivez-nous avant tout envoi.</p>
      <p><strong>Avant de venir</strong><br/>Le don est gratuit et définitif. Retirez vos jeux et cartes mémoire et, si la console démarre, effacez vos données. Batterie gonflée ou qui fuit : appelez-nous d’abord au <a href={contact.phoneUrl}>{contact.phone}</a>.</p>
    </div></div>
  </section>;
}
