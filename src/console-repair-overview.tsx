// Bloc « réparation de console » de la page /consoles/ : prix courants, dépôt ou colis, questions fréquentes.
// Tous les prix viennent de la grille tarifaire ; un libellé absent de la grille fait échouer la construction.
import {priceGridAmount, priceGridGroups, priceGridLinePrice, priceGridPage, PRICE_GRID_GUARANTEE} from './price-grid-manifest.mjs';
import {repairByMailPage} from './repair-services-manifest.mjs';
import {GUIDE_ORIGIN} from './repair-guides-manifest.mjs';

// [identifiant de l'appareil dans la grille, libellé exact de la ligne]
const popularRepairs = [
  ['ps5', 'Remplacement du port HDMI'],
  ['ps5', 'Nettoyage complet + métal liquide'],
  ['ps5', 'Remplacement du bloc optique'],
  ['ps4', 'Remplacement du port HDMI'],
  ['ps4', 'Nettoyage + pâte thermique PS4 Fat ou Slim'],
  ['xbox-series-x', 'Remplacement du port HDMI'],
  ['xbox-series-s', 'Remplacement du port HDMI'],
  ['switch', 'Écran'],
  ['switch', 'Batterie'],
  ['switch', 'Port de charge'],
  ['switch-oled', 'Écran OLED'],
  ['dualsense', 'Sticks analogiques classiques'],
  ['joy-con', 'Réparation'],
] as const;

function gridLine(deviceId: string, label: string) {
  for (const group of priceGridGroups) for (const device of group.devices) {
    if (device.id !== deviceId) continue;
    const line = device.lines.find(item => item.label === label);
    if (line && (line.mode === 'fixed' || line.mode === 'from')) return {device, line};
  }
  throw Error(`Prix absent de la grille tarifaire : ${deviceId} / ${label}`);
}

export const consoleRepairPrices = Object.freeze(popularRepairs.map(([deviceId, label]) => {
  const {device, line} = gridLine(deviceId, label);
  const unit = 'unit' in line && line.unit ? ` (${line.unit})` : '';
  return Object.freeze({device: device.name, repair: label + unit, price: line.price as number, from: line.mode === 'from', display: priceGridLinePrice(line)});
}));

const LOCAL_DELAY = 'Une intervention express en 1 h pour les problèmes courants. Si une pièce doit être commandée, le délai annoncé est de 24 à 48 h maximum, hors périodes de forte affluence.';

export const consoleRepairFaq = Object.freeze([
  {
    question: 'Combien coûte la réparation d’une console ?',
    answer: `Les réparations courantes ont un prix fixe, affiché dans notre grille tarifaire : par exemple ${priceGridAmount(gridLine('ps5', 'Remplacement du port HDMI').line.price as number)} pour le port HDMI d’une PS5 ou ${priceGridAmount(gridLine('switch', 'Batterie').line.price as number)} pour la batterie d’une Nintendo Switch. Pour une autre panne, l’atelier examine la console et vous propose un devis avant toute intervention. Aucuns frais de diagnostic.`,
  },
  {
    question: 'Combien de temps dure la réparation ?',
    answer: LOCAL_DELAY + ' Pour un envoi par colis, comptez en plus le temps d’acheminement à l’aller et au retour.',
  },
  {
    question: 'Quelles consoles réparez-vous ?',
    answer: 'PlayStation 5 et PlayStation 4, Xbox Series X, Xbox Series S et Xbox One, Nintendo Switch, Switch Lite, Switch OLED et Switch 2, ainsi que les manettes DualSense, DualShock 4, Xbox et les Joy-Con. Pour une console rétro, vérifiez d’abord la prise en charge avec le magasin.',
  },
  {
    question: 'Les réparations sont-elles garanties ?',
    answer: PRICE_GRID_GUARANTEE + ' Les conditions figurent dans nos conditions générales de vente.',
  },
  {
    question: 'J’habite loin du Kremlin-Bicêtre : comment faire réparer ma console ?',
    answer: 'Envoyez-la par colis depuis toute la France. Vous créez votre demande en ligne, vous glissez la fiche atelier dans le colis, puis vous suivez le devis et la réparation dans votre espace client.',
  },
]);

export function consoleRepairStructuredData() {
  const url = GUIDE_ORIGIN + '/consoles/';
  return [
    {
      '@type': 'Service', '@id': url + '#service', name: 'Réparation de consoles de jeux',
      serviceType: 'Réparation de consoles de jeux', url, provider: {'@id': GUIDE_ORIGIN + '/#atelier'},
      areaServed: [{'@type': 'City', name: 'Le Kremlin-Bicêtre'}, {'@type': 'Country', name: 'France'}],
      hasOfferCatalog: {
        '@type': 'OfferCatalog', name: 'Réparations de consoles les plus demandées',
        itemListElement: consoleRepairPrices.map(item => ({
          '@type': 'Offer', priceCurrency: 'EUR', url: GUIDE_ORIGIN + priceGridPage.pathname,
          itemOffered: {'@type': 'Service', name: `${item.device} · ${item.repair}`},
          ...(item.from
            ? {priceSpecification: {'@type': 'PriceSpecification', minPrice: item.price, priceCurrency: 'EUR'}}
            : {price: item.price.toFixed(2)}),
        })),
      },
    },
    {
      '@type': 'FAQPage', '@id': url + '#questions', mainEntity: consoleRepairFaq.map(item => ({
        '@type': 'Question', name: item.question, acceptedAnswer: {'@type': 'Answer', text: item.answer},
      })),
    },
  ];
}

export function ConsoleRepairOverview() {
  return <>
    <section className="rl-section rl-shell rc-ways" aria-labelledby="rc-ways-title">
      <div className="rl-section-heading"><div><span className="rl-eyebrow">DÉPÔT OU COLIS</span><h2 id="rc-ways-title">Deux façons de faire réparer votre console</h2></div></div>
      <div className="rc-ways-grid">
        <article>
          <h3>Au magasin, au Kremlin-Bicêtre</h3>
          <p>Déposez votre console chez Maxxi Games, 30 bis avenue de Fontainebleau. Le magasin vous accueille 7 jours sur 7, de 10 h à 20 h, hors fermetures exceptionnelles.</p>
          <p>{LOCAL_DELAY}</p>
        </article>
        <article>
          <h3>Par colis, depuis toute la France</h3>
          <p>Créez votre demande en ligne, envoyez la console avec la fiche atelier, puis suivez le devis et la réparation dans votre espace client.</p>
          <a className="rl-text-link" href={repairByMailPage.pathname}>Comment envoyer ma console <span aria-hidden="true">→</span></a>
        </article>
      </div>
      <ul className="rc-promises">
        <li><strong>Devis avant toute intervention.</strong> Aucuns frais de diagnostic.</li>
        <li><strong>Garantie 1 an.</strong> Sur toutes nos réparations.</li>
        <li><strong>Un atelier ouvert depuis 2014.</strong> Au sein du magasin Maxxi Games.</li>
      </ul>
    </section>
    <section className="rl-section rl-shell rc-prices" aria-labelledby="rc-prices-title">
      <div className="rl-section-heading"><div><span className="rl-eyebrow">PRIX TTC</span><h2 id="rc-prices-title">Les prix des réparations de console les plus demandées</h2></div><p>Prix de la réparation, hors frais d’envoi. Les autres réparations figurent dans la grille complète.</p></div>
      <div className="rb-table-wrap"><table className="rb-table">
        <caption>Prix des réparations de console les plus demandées</caption>
        <thead><tr><th scope="col">Appareil</th><th scope="col">Intervention</th><th scope="col">Prix TTC</th></tr></thead>
        <tbody>{consoleRepairPrices.map(item => <tr key={item.device + item.repair}><th scope="row">{item.device}</th><td>{item.repair}</td><td>{item.display}</td></tr>)}</tbody>
      </table></div>
      <a className="rl-text-link" href={priceGridPage.pathname}>Voir toute la grille tarifaire <span aria-hidden="true">→</span></a>
    </section>
    <section className="rl-section rl-shell rs-faq" aria-labelledby="rc-faq-title">
      <span className="rl-eyebrow">AVANT DE NOUS CONFIER VOTRE CONSOLE</span>
      <h2 id="rc-faq-title">Réparation de console : vos questions</h2>
      {consoleRepairFaq.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
    </section>
  </>;
}
