import {repairByMailPage, repairByMailSummary, servicePages} from './repair-services-manifest.mjs';
import {publishedWorkshopContact as contact} from './site-identity.mjs';

const request = '/#/demande-reparation';
const steps = [
  {
    title: 'Créez votre demande',
    text: 'Choisissez votre console, indiquez sa version si vous la connaissez et décrivez les symptômes. Créez votre compte ou connectez-vous. Votre dossier apparaît en attente d’envoi.',
  },
  {
    title: 'Préparez et envoyez votre colis',
    text: 'Vérifiez l’adresse et les consignes dans votre dossier avant d’expédier. Imprimez la fiche, conservez le talon et joignez la partie atelier à la console, bien calée dans son carton. Vous organisez et réglez le transport aller.',
  },
  {
    title: 'Consultez le diagnostic et le devis',
    text: 'L’atelier confirme la réception dans votre espace client et examine la console. Si une réparation est possible, il détaille l’intervention et son prix. Vous décidez d’accepter ou de refuser avant que la réparation commence.',
  },
  {
    title: 'Récupérez votre console réparée',
    text: 'Une fois l’intervention et les vérifications terminées, choisissez dans votre espace client entre le retrait chez Maxxi Games et l’expédition à votre adresse, incluse sans frais supplémentaires.',
  },
];

const questions = [
  {
    question: 'Puis-je faire réparer ma console sans me déplacer au Kremlin-Bicêtre ?',
    answer: 'Oui. Depuis toute la France, vous pouvez envoyer votre console par colis à RépaRapid. Vous consultez le devis et le suivi en ligne, puis pouvez choisir la livraison de votre console réparée.',
  },
  {
    question: 'Puis-je envoyer ma console si je ne connais pas la panne ?',
    answer: 'Oui. Indiquez le modèle et ce que vous voyez. Par exemple, la console s’allume mais le téléviseur affiche « aucun signal », ou la charge s’interrompt dès que vous bougez le câble. L’atelier détermine la cause après réception.',
  },
  {
    question: 'Que dois-je mettre dans le colis ?',
    answer: 'La console correctement protégée et la partie atelier de votre fiche d’envoi. Gardez le talon avec votre référence de dossier. Demandez à l’atelier quels accessoires lui sont utiles si le problème concerne un chargeur, une station d’accueil ou une manette.',
  },
  {
    question: 'Quand connaîtrai-je le prix de la réparation ?',
    answer: 'Vous recevez le devis dans votre espace client après le diagnostic. Aucun paiement ne vous est demandé quand vous remplissez le formulaire. L’atelier attend votre accord sur la proposition avant d’intervenir.',
  },
  {
    question: 'Et si je refuse le devis ou si ma console est irréparable ?',
    answer: 'Vous pouvez demander le retour. Les éventuels frais de retour sont indiqués dans votre dossier et se règlent par virement lorsqu’un montant est dû. Pour une console irréparable, l’atelier peut aussi vous soumettre une offre de rachat pour pièces.',
  },
];

export function RepairByMailContent() {
  return <>
    <section className="rl-hero rl-shell" aria-labelledby="postal-hero-title">
      <div className="rl-hero-copy">
        <span className="rl-eyebrow">L’ATELIER DE RÉPARATION DE MAXXI GAMES</span>
        <h1 id="postal-hero-title">{repairByMailPage.title}</h1>
        <p>{repairByMailSummary}</p>
        <div className="rl-actions">
          <a className="rl-button rl-primary" href={request}>Faire ma demande <span aria-hidden="true">→</span></a>
          <a className="rl-text-link" href="#preparer-envoi">Voir les étapes de l’envoi <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <figure className="rl-hero-photo">
        <img src="/maxxi-games-atelier.jpg" width="1536" height="1154" alt="Le comptoir et l’espace de réparation du magasin Maxxi Games."/>
        <figcaption>L’atelier Maxxi Games<span>{contact.city} · {contact.postalCode}</span></figcaption>
      </figure>
    </section>

    <section className="rl-information" id="preparer-envoi" aria-labelledby="postal-steps-title">
      <div className="rl-shell">
        <div className="rl-section-heading"><h2 id="postal-steps-title">De l’envoi au retour de votre console</h2></div>
        <ol className="rl-info-grid rs-mail-steps" role="list">
          {steps.map(({title, text}, index) => <li key={title}>
            <span className="rl-info-number" aria-hidden="true">{index + 1}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>)}
        </ol>
      </div>
    </section>

    <section className="rl-section rl-shell" aria-labelledby="postal-models-title">
      <div className="rl-section-heading">
        <h2 id="postal-models-title">Consoles et pannes prises en charge</h2>
        <p>Consultez les symptômes à signaler pour votre modèle. Le diagnostic confirme ce qui peut être réparé.</p>
      </div>
      <div className="rl-guide-grid">
        {servicePages.map(page => <a className="rl-guide-link" href={page.pathname} key={page.modelId}>
          <h3>{page.model}</h3>
          <p>{page.topics[0].toUpperCase() + page.topics.slice(1)}</p>
          <span>Préparer la réparation <span aria-hidden="true">→</span></span>
        </a>)}
      </div>
      <a className="rl-text-link rl-all-guides" href="/consoles/">Voir les autres consoles, dont les modèles rétro <span aria-hidden="true">→</span></a>
    </section>

    <section className="rl-section rl-shell rs-faq rs-mail-faq" aria-labelledby="postal-faq-title">
      <h2 id="postal-faq-title">Questions fréquentes sur l’envoi d’une console</h2>
      <dl>
        {questions.map(({question, answer}) => <div key={question}>
          <dt>{question}</dt>
          <dd>{answer}</dd>
        </div>)}
      </dl>
    </section>

    <section className="rl-contact" aria-labelledby="postal-contact-title">
      <div className="rl-shell">
        <div>
          <h2 id="postal-contact-title">Prêt à préparer votre envoi ?</h2>
          <p>Créez d’abord votre dossier. Pour une question sur le modèle, l’emballage ou l’adresse d’envoi, contactez l’atelier.</p>
          <a className="rl-button rl-light" href={request}>Créer mon dossier <span aria-hidden="true">→</span></a>
        </div>
        <address>
          <strong>{contact.shopName}</strong>
          <span>{contact.address}<br/>{contact.postalCode} {contact.city}</span>
          <a href="tel:+33158468251">{contact.phone}</a>
          <a href={'mailto:' + contact.email}>{contact.email}</a>
        </address>
      </div>
    </section>
  </>;
}
