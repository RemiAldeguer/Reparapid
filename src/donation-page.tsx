import {Shell} from './repair-guides';
import {Icon} from './ui';
import {publishedWorkshopContact as shop} from './site-identity.mjs';
import {SHOP_DIRECTIONS_URL} from './device-handoff';
import {DonationVisit, donationMail} from './reuse-campaign';

const outcomes = [
  {when: 'D’abord,', what: 'on la répare', text: 'L’atelier l’examine. Si une remise en état est possible, elle rejoue.'},
  {when: 'Sinon,', what: 'on sauve ses pièces', text: 'Un écran, une coque ou des boutons en bon état servent à réparer d’autres consoles.'},
  {when: 'En dernier,', what: 'on recycle', text: 'Seulement ce qui ne peut plus servir.'},
];

const questions = [
  {title: 'Elle ne s’allume plus du tout. Vous la prenez ?', answer: <>Oui. Même muette, elle peut contenir des pièces utiles.</>},
  {title: 'Quelles consoles puis-je déposer ?', answer: <>Les consoles de salon et les portables, des modèles rétro aux plus récents. Pour une manette, un téléphone ou une tablette, appelez-nous avant de venir au <a href={shop.phoneUrl}>{shop.phone}</a>.</>},
  {title: 'Est-ce que ça me coûte quelque chose ?', answer: <>Non, le don est gratuit. Il est aussi définitif : la console ne pourra pas vous être rendue.</>},
  {title: 'Et mes comptes, mes sauvegardes, mes jeux ?', answer: <>Retirez les jeux et les cartes mémoire. Si la console démarre encore, déconnectez vos comptes et réinitialisez-la. Si elle ne démarre plus, vous pouvez dissocier la console depuis votre compte en ligne, quand le fabricant le permet.</>},
  {title: 'Je préférerais la garder. Est-elle réparable ?', answer: <>Peut-être. Consultez <a href="/grille-tarifaire/">nos tarifs</a> ou <a href="/#/demande-reparation">faites une demande de réparation</a> avant de décider.</>},
  {title: 'J’habite loin du Kremlin-Bicêtre.', answer: <><a href={donationMail}>Écrivez-nous</a> avant tout envoi : nous verrons ensemble si l’expédition vaut la peine.</>},
];

// Static page without scripts: the film plays by itself, over the still picture
// that remains alone for visitors who asked for reduced motion.
export function DonationPage() {
  return <Shell mainId="rl-main"><main id="rl-main" tabIndex={-1} className="rv-page">
    <section className="rv-home" aria-labelledby="rv-page-title">
      <div className="rp-shell rv-home-top">
        <div>
          <nav className="rv-crumbs" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span aria-hidden="true">›</span><span aria-current="page">Don de console</span></nav>
          <h1 id="rv-page-title">Votre console est HS ? <em>Déposez-la ici.</em></h1>
          <p className="rv-home-lead">Au fond d’un placard, elle ne sert à personne. Au magasin, elle peut être réparée ou en faire rejouer une autre. Passez la déposer : le don est gratuit.</p>
          <div className="rv-home-actions">
            <a className="rv-button" href={SHOP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer"><Icon name="location" size={20}/>Venir déposer ma console</a>
            <p className="rv-home-hours"><strong>Ouvert 7 jours sur 7</strong> de 10 h à 20 h, métro 7 Le Kremlin-Bicêtre</p>
          </div>
        </div>
        <figure className="rv-film">
          <img src="/console-seconde-vie.webp" width={1000} height={1000} alt="Console portable remise en état, un cœur allumé à l’écran."/>
          <video src="/console-seconde-vie.mp4" poster="/console-hs.webp" width={800} height={800} autoPlay muted playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden="true"/>
        </figure>
      </div>
      <DonationVisit directionsUrl={SHOP_DIRECTIONS_URL}/>
    </section>

    <section className="rv-next rp-shell" aria-labelledby="rv-next-title">
      <figure><img src="/maxxi-games-atelier.jpg" width={1536} height={1154} alt="Le comptoir et l’espace de réparation de Maxxi Games" loading="lazy" decoding="async"/></figure>
      <div>
        <h2 id="rv-next-title">Ce que devient votre console</h2>
        <ul>{outcomes.map(item => <li key={item.when}><strong><em>{item.when}</em> {item.what}</strong><span>{item.text}</span></li>)}</ul>
        <p>Jeter une console à la poubelle, c’est perdre des pièces qui fonctionnent encore. Un appareil électronique n’a de toute façon pas sa place avec les ordures ménagères.</p>
      </div>
    </section>

    <section className="rv-questions" aria-labelledby="rv-questions-title"><div className="rp-shell">
      <h2 id="rv-questions-title">Avant de passer au magasin</h2>
      <dl>{questions.map(item => <div key={item.title}><dt>{item.title}</dt><dd>{item.answer}</dd></div>)}</dl>
      <a className="rv-button rv-button-red" href={SHOP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer"><Icon name="location" size={20}/>Voir l’itinéraire</a>
    </div></section>
  </main></Shell>;
}
