import type {IntakeHandoff} from './repair-intake-domain';
import {publishedWorkshopContact as shop} from './site-identity.mjs';
import {SHOP_OPENING_HOURS} from './device-handoff';
import {Icon} from './ui';

const choices: readonly {value: IntakeHandoff; icon: string; title: string; text: string}[] = [
  {value: 'shop', icon: 'location', title: 'Je le dépose au magasin', text: `Le Kremlin-Bicêtre, métro 7. ${SHOP_OPENING_HOURS}. Ni carton, ni frais d’envoi.`},
  {value: 'parcel', icon: 'package', title: 'Je l’envoie par colis', text: 'Depuis toute la France. Les frais d’envoi vers l’atelier sont à votre charge.'},
];

/** Asked before the contact details: only a parcel needs a postal address. */
export function IntakeHandoffChoice({value, onChange}: {value?: IntakeHandoff; onChange: (value: IntakeHandoff) => void}) {
  return <fieldset className="ri-handoff"><legend>Comment nous confiez-vous votre appareil&nbsp;?</legend><div>{choices.map(item => <label key={item.value} className={value === item.value ? 'selected' : ''}>
    <input type="radio" name="handoff" value={item.value} required checked={value === item.value} onChange={() => onChange(item.value)}/>
    <Icon name={item.icon} size={22}/><span><strong>{item.title}</strong><small>{item.text}</small></span>
  </label>)}</div></fieldset>;
}

export function IntakeNextStep({handoff}: {handoff?: IntakeHandoff}) {
  if (!handoff) return null;
  return <div className="ri-order-note"><Icon name={handoff === 'shop' ? 'location' : 'package'} size={22}/><div>{handoff === 'shop'
    ? <><strong>Prochaine étape : passer au magasin.</strong><p>Maxxi Games, {shop.address}, {shop.postalCode} {shop.city}. {SHOP_OPENING_HOURS}. Donnez votre numéro de dossier au comptoir : il s’affiche dès que la demande est enregistrée.</p></>
    : <><strong>Prochaine étape : préparer votre envoi.</strong><p>Depuis votre compte, vous pourrez imprimer la fiche, garder votre talon et joindre la partie atelier à l’appareil.</p></>}</div></div>;
}
