import type {ReactNode} from 'react';
import {blogArticles, BLOG_INDEX_PATH, type BlogArticle} from './blog-manifest.mjs';
import {priceGridGroups, priceGridLinePrice, priceGridPage, PRICE_GRID_EDITION} from './price-grid-manifest.mjs';
import {repairByMailPage} from './repair-services-manifest.mjs';
import {guideManifest} from './repair-guides-manifest.mjs';
import {publishedWorkshopContact as contact} from './site-identity.mjs';

// Build-time only: these bodies are rendered to static HTML and never shipped
// in the public application bundle.
//
// Editorial rules for this section:
// - a price always comes from the published grid (gridPrice), never typed here;
// - a legal statement always has its official source in the article's sources;
// - no competitor is named, ranked or rated.

const REQUEST = '/#/demande-reparation';
const GRID = priceGridPage.pathname;
const editorialDate = new Intl.DateTimeFormat('fr-FR', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});

function gridPrice(deviceId: string, label: string) {
  for (const group of priceGridGroups) for (const device of group.devices) {
    if (device.id !== deviceId) continue;
    const line = device.lines.find(item => item.label === label);
    if (line && (line.mode === 'fixed' || line.mode === 'from')) return priceGridLinePrice(line).replace(/^À partir de /, 'à partir de ');
  }
  throw Error(`Prix absent de la grille tarifaire : ${deviceId} / ${label}`);
}

type Source = {title: string; url: string};
type Body = {takeaways: readonly ReactNode[]; content: () => ReactNode; guides: readonly string[]; sources: readonly Source[]};

const LEGAL_GUARANTEE: Source = {title: 'Service-Public.fr · Garantie légale de conformité', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F11094'};

function PriceTable({caption, rows}: {caption: string; rows: readonly (readonly [string, string, string])[]}) {
  return <div className="rb-table-wrap"><table className="rb-table">
    <caption>{caption}</caption>
    <thead><tr><th scope="col">Appareil</th><th scope="col">Intervention</th><th scope="col">Prix TTC</th></tr></thead>
    <tbody>{rows.map(([device, label, deviceId]) => <tr key={device + label}><th scope="row">{device}</th><td>{label}</td><td>{gridPrice(deviceId, label)}</td></tr>)}</tbody>
  </table></div>;
}

const bodies: Record<string, Body> = {
  'sav-constructeur-reparateur-independant-ou-reparation-maison': {
    takeaways: [
      <>Console achetée à un professionnel il y a moins de 2 ans : commencez par le <strong>vendeur</strong>, la garantie légale est gratuite.</>,
      <>Hors garantie, le <strong>constructeur</strong> applique un forfait par modèle et peut remplacer la console au lieu de la réparer.</>,
      <>Un <strong>réparateur indépendant</strong> facture la panne réelle, après un devis.</>,
      <>La <strong>réparation maison</strong> convient aux opérations simples, pas aux soudures ni aux batteries.</>,
    ],
    content: () => <>
      <h2 id="garantie">Commencez par vérifier la garantie</h2>
      <p>Avant de comparer les prix, regardez votre facture. Une console achetée à un professionnel (magasin ou site, neuve, d’occasion ou reconditionnée) est couverte par la <strong>garantie légale de conformité pendant 2 ans</strong> à partir de la livraison. Cette garantie se demande au vendeur, pas au constructeur.</p>
      <ul>
        <li>Le vendeur doit réparer ou remplacer la console <strong>sans frais</strong>, dans un délai de 30 jours au plus.</li>
        <li>Pour une console neuve, un défaut qui apparaît pendant ces 2 ans est présumé exister depuis l’achat. Pour une console d’occasion ou reconditionnée, cette présomption dure 1 an.</li>
        <li>Une console réparée dans ce cadre gagne <strong>6 mois de garantie</strong> supplémentaires.</li>
        <li>Elle couvre les défauts du produit, pas la casse : une chute ou un liquide renversé n’entrent pas dans ce cadre.</li>
        <li>Un achat entre particuliers n’ouvre pas droit à cette garantie.</li>
      </ul>
      <p>Tant que cette garantie court, c’est la première porte à pousser. N’ouvrez pas la console avant d’avoir contacté le vendeur : une intervention extérieure peut compliquer votre demande.</p>

      <h2 id="comparatif">Les quatre solutions en un coup d’œil</h2>
      <div className="rb-table-wrap"><table className="rb-table rb-compare">
        <caption>Comparatif des solutions de réparation d’une console</caption>
        <thead><tr><th scope="col">Solution</th><th scope="col">Dans quel cas</th><th scope="col">Prix</th><th scope="col">Délai</th><th scope="col">Limite principale</th></tr></thead>
        <tbody>
          <tr><th scope="row">Le vendeur, sous garantie légale</th><td>Console de moins de 2 ans, défaut d’origine</td><td>Gratuit</td><td>30 jours au plus</td><td>Ne couvre ni la casse ni les achats entre particuliers</td></tr>
          <tr><th scope="row">Le SAV du constructeur, hors garantie</th><td>Modèle encore pris en charge par la marque</td><td>Forfait fixé par la marque, selon le modèle</td><td>Envoi postal, délai annoncé par la marque</td><td>La console peut être remplacée : pensez à vos sauvegardes</td></tr>
          <tr><th scope="row">Un réparateur indépendant</th><td>Console hors garantie, panne précise ou à identifier, modèle ancien</td><td>Prix par panne, devis avant intervention</td><td>D’une heure à quelques jours selon la pièce</td><td>La qualité varie d’un atelier à l’autre</td></tr>
          <tr><th scope="row">La réparation maison</th><td>Opération simple, avec le bon tutoriel</td><td>La pièce et les outils</td><td>Votre temps</td><td>Aucune garantie, risque d’aggraver la panne</td></tr>
        </tbody>
      </table></div>

      <h2 id="constructeur">Le SAV du constructeur, hors garantie</h2>
      <p>Sony, Nintendo et Microsoft proposent chacun un service payant une fois la garantie passée. La demande se fait en ligne, la console part par colis et la marque applique un <strong>forfait par modèle</strong>, quel que soit le composant en cause. Les montants changent : consultez la page d’assistance officielle de votre console, citée en bas de cet article.</p>
      <p>Deux points à connaître avant d’envoyer. La marque peut vous retourner une console de remplacement plutôt que la vôtre : sauvegardez vos parties quand la console s’allume encore. Et les générations anciennes ne sont plus toujours prises en charge.</p>

      <h2 id="independant">Le réparateur indépendant</h2>
      <p>Un atelier indépendant répare la panne elle-même : un port HDMI, une alimentation, un stick. Vous payez donc cette intervention, pas un forfait global. C’est aussi la solution pour les consoles que les marques ne reprennent plus.</p>
      <p>La contrepartie : tous les ateliers ne se valent pas. Prix annoncé avant l’intervention, garantie écrite, adresse vérifiable sont les premiers points à contrôler. Nous les détaillons dans <a href={BLOG_INDEX_PATH + 'comment-choisir-un-reparateur-de-console/'}>notre article sur le choix d’un réparateur</a>.</p>
      <p>Pour donner un ordre de grandeur, voici quelques prix de notre <a href={GRID}>grille tarifaire</a> ({PRICE_GRID_EDITION}). Chez RépaRapid, le devis est donné avant toute intervention, sans frais de diagnostic, et les réparations sont garanties 1 an.</p>
      <PriceTable caption="Exemples de prix chez RépaRapid" rows={[
        ['PS5', 'Remplacement du port HDMI', 'ps5'],
        ['PS5', 'Nettoyage complet + métal liquide', 'ps5'],
        ['PS4', 'Remplacement du port HDMI', 'ps4'],
        ['Switch 1re génération', 'Écran', 'switch'],
        ['DualSense', 'Sticks analogiques classiques', 'dualsense'],
      ]}/>
      <p>Vous n’habitez pas près du Kremlin-Bicêtre ? La <a href={repairByMailPage.pathname}>réparation par envoi postal</a> fonctionne depuis toute la France.</p>

      <h2 id="maison">Réparer soi-même</h2>
      <p>Certaines opérations sont à la portée d’une personne soigneuse, avec un tournevis adapté et un tutoriel pour le modèle exact : installer un SSD dans une PS5, remplacer le disque dur d’une PS4, dépoussiérer une console bruyante. Nos <a href="/guides/consoles/">tutoriels consoles</a> décrivent les étapes et, surtout, le moment où s’arrêter.</p>
      <p>D’autres ne s’improvisent pas. Un port HDMI ou un port de charge se remplace au fer à souder, sur une carte fragile. Une batterie gonflée, une console qui a pris l’eau ou une odeur de brûlé demandent d’arrêter les essais et de confier l’appareil à un professionnel.</p>

      <h2 id="decider">Comment trancher</h2>
      <ol>
        <li><strong>La console a moins de 2 ans et vient d’un professionnel ?</strong> Contactez le vendeur.</li>
        <li><strong>La panne est simple et vous êtes à l’aise ?</strong> Suivez un tutoriel pour votre modèle exact.</li>
        <li><strong>Sinon</strong>, comparez le forfait du constructeur avec le devis d’un réparateur indépendant, en regardant aussi le délai et la garantie.</li>
      </ol>
    </>,
    guides: ['ps5-installer-ssd-m2', 'ps4-remplacer-disque-dur', 'ps5-bruit-ventilateur-nettoyage'],
    sources: [
      LEGAL_GUARANTEE,
      {title: 'PlayStation · Assistance matériel et réparations', url: 'https://www.playstation.com/fr-fr/support/hardware/'},
      {title: 'Nintendo · Questions fréquentes sur les réparations', url: 'https://www.nintendo.com/fr-fr/Assistance/Reparations/FAQ-sur-les-reparations-Nintendo-1962988.html'},
      {title: 'Xbox · Faire réparer une console ou un accessoire', url: 'https://support.xbox.com/fr-FR/help/hardware-network/warranty-service/getting-your-console-or-accessory-serviced'},
    ],
  },

  'comment-choisir-un-reparateur-de-console': {
    takeaways: [
      <>Vérifiez d’abord <strong>qui</strong> répare : une société identifiable, une adresse, des mentions légales.</>,
      <>Exigez un <strong>prix avant l’intervention</strong> et une <strong>garantie écrite</strong>.</>,
      <>Lisez les avis pour leur contenu et leur date, pas seulement pour la note.</>,
      <>Demandez ce qui se passe si la console est irréparable ou si vous refusez le devis.</>,
    ],
    content: () => <>
      <p className="rb-disclosure">Cet article est écrit par un atelier de réparation. Les points ci-dessous valent pour n’importe quel réparateur, nous compris : nous y répondons nous-mêmes en fin d’article.</p>

      <h2 id="criteres">Les 7 points à vérifier</h2>
      <ol className="rb-steps">
        <li><h3>Une identité vérifiable</h3><p>Un professionnel affiche sa raison sociale, son numéro SIREN et son adresse dans ses mentions légales. Vous pouvez contrôler ces informations sur l’annuaire officiel des entreprises. Un magasin où l’on peut se rendre est un repère de plus.</p></li>
        <li><h3>Un prix connu avant l’intervention</h3><p>Grille tarifaire publique ou devis écrit : le montant doit être annoncé avant que la console soit ouverte. Demandez aussi si le diagnostic est facturé, et ce que vous devez si vous refusez le devis.</p></li>
        <li><h3>Une garantie écrite sur la réparation</h3><p>Sa durée et ce qu’elle couvre doivent figurer dans les conditions de vente ou sur la facture. Une garantie annoncée seulement à l’oral ne vous protège pas.</p></li>
        <li><h3>Des pièces annoncées</h3><p>Pièce neuve, d’origine ou compatible : la réponse change le prix et la durée de vie de la réparation. Un atelier sérieux vous le dit sans détour.</p></li>
        <li><h3>Un délai et un suivi</h3><p>Combien de temps pour une panne courante, et si une pièce doit être commandée ? Comment savoir où en est votre console sans téléphoner chaque jour ?</p></li>
        <li><h3>Des avis lus avec méthode</h3><p>Une note seule ne dit pas grand-chose. La méthode est détaillée juste en dessous.</p></li>
        <li><h3>Une sortie claire en cas de problème</h3><p>Console irréparable, devis refusé, désaccord après la réparation : les conditions doivent prévoir ces cas, frais de retour compris. Un professionnel qui vend à des particuliers doit aussi indiquer un médiateur de la consommation.</p></li>
      </ol>

      <h2 id="avis">Lire les avis en ligne sans se tromper</h2>
      <ul>
        <li><strong>Regardez la note et le nombre d’avis ensemble.</strong> Une très bonne note sur une poignée d’avis pèse moins qu’une bonne note sur plusieurs centaines.</li>
        <li><strong>Triez par date.</strong> Les avis des derniers mois décrivent l’atelier d’aujourd’hui.</li>
        <li><strong>Cherchez les avis détaillés</strong>, ceux qui nomment la console, la panne et le délai. Ils sont plus difficiles à inventer.</li>
        <li><strong>Lisez les avis négatifs et les réponses.</strong> Un professionnel qui répond avec précision et propose une solution en dit long sur sa façon de travailler.</li>
        <li><strong>Vérifiez que la fiche est la bonne.</strong> Deux entreprises peuvent porter un nom proche : comparez l’adresse et la ville.</li>
        <li><strong>Méfiez-vous des séries</strong> d’avis très courts publiés le même jour.</li>
      </ul>

      <h2 id="envoi">Pour un envoi postal, deux vérifications de plus</h2>
      <p>Quand la console part par colis, demandez comment l’envoi est rattaché à votre dossier (une fiche à joindre, une référence) et qui paie le transport à l’aller et au retour. Gardez toujours la preuve de dépôt et le numéro de suivi.</p>

      <h2 id="nos-reponses">Nos réponses à ces 7 points</h2>
      <ol>
        <li><strong>Identité.</strong> RépaRapid est le service de réparation du magasin Maxxi Games, {contact.address}, {contact.postalCode} {contact.city}. La société et son numéro figurent dans nos <a href="/#/mentions-legales">mentions légales</a>.</li>
        <li><strong>Prix.</strong> Notre <a href={GRID}>grille tarifaire</a> est publique. Pour une panne non listée, le devis est donné avant toute intervention, sans frais de diagnostic.</li>
        <li><strong>Garantie.</strong> Nos réparations sont garanties 1 an. C’est écrit dans nos <a href="/#/cgv">conditions générales de vente</a>.</li>
        <li><strong>Pièces.</strong> Quand plusieurs pièces existent, la grille l’indique et affiche un prix pour chacune : par exemple les sticks classiques ou Hall Effect TMR sur une manette.</li>
        <li><strong>Délai et suivi.</strong> À l’atelier, les pannes courantes sont traitées en 1 h. Si une pièce doit être commandée, le délai annoncé est de 24 à 48 h, hors périodes de forte affluence. Chaque dossier se suit dans l’espace client.</li>
        <li><strong>Avis.</strong> Nos avis Google sont publics : des extraits figurent sur <a href="/">la page d’accueil</a>. Le magasin Maxxi Games a sa propre fiche, présentée sur <a href="/maxxi-games/">sa page</a>.</li>
        <li><strong>En cas de problème.</strong> Vous pouvez refuser le devis et demander le retour de la console ; les éventuels frais de retour sont indiqués dans votre dossier. Le médiateur de la consommation est nommé dans nos conditions générales de vente.</li>
      </ol>
    </>,
    guides: [],
    sources: [
      {title: 'Annuaire des Entreprises · le site public pour vérifier une société', url: 'https://annuaire-entreprises.data.gouv.fr/'},
      LEGAL_GUARANTEE,
    ],
  },

  'reparer-ou-remplacer-sa-console': {
    takeaways: [
      <>Comparez le prix de la réparation avec la valeur d’une console <strong>d’occasion du même modèle</strong>, pas avec le prix du neuf.</>,
      <>Une manette qui dérive, une console bruyante ou un port HDMI abîmé se réparent presque toujours pour bien moins que le prix d’un remplacement.</>,
      <>Chez nous, connaître le prix exact ne coûte rien : le devis est donné sans frais de diagnostic.</>,
    ],
    content: () => <>
      <h2 id="prix">1. Combien coûte la réparation ?</h2>
      <p>C’est la première information à obtenir, et elle est souvent plus basse qu’on ne l’imagine. Voici des exemples tirés de notre <a href={GRID}>grille tarifaire</a> ({PRICE_GRID_EDITION}).</p>
      <PriceTable caption="Prix de réparations courantes chez RépaRapid" rows={[
        ['PS5', 'Remplacement du port HDMI', 'ps5'],
        ['PS5', 'Nettoyage complet + métal liquide', 'ps5'],
        ['PS4', 'Remplacement du port HDMI', 'ps4'],
        ['PS4', 'Nettoyage + pâte thermique PS4 Fat ou Slim', 'ps4'],
        ['Xbox Series X', 'Remplacement de l’alimentation', 'xbox-series-x'],
        ['Switch 1re génération', 'Batterie', 'switch'],
        ['Switch OLED', 'Écran OLED', 'switch-oled'],
        ['DualSense', 'Sticks analogiques classiques', 'dualsense'],
      ]}/>
      <p>Votre panne n’est pas dans la liste ? L’atelier examine la console et vous propose un devis avant toute intervention, sans frais de diagnostic.</p>

      <h2 id="valeur">2. Que vaut votre console aujourd’hui ?</h2>
      <p>Le bon point de comparaison n’est pas le prix d’une console neuve, mais ce que coûterait <strong>le même modèle d’occasion, en bon état</strong>. C’est ce que vous paieriez réellement pour retrouver la même chose.</p>
      <p>Un repère simple, qui n’est pas une règle : tant que la réparation coûte moins de la moitié de cette valeur, réparer est presque toujours le bon calcul. Au-delà, la question du remplacement se pose vraiment, et les deux points suivants aident à trancher.</p>

      <h2 id="pertes">3. Que perdez-vous en changeant de console ?</h2>
      <ul>
        <li><strong>Vos sauvegardes.</strong> Selon la console, elles sont stockées sur l’appareil ou en ligne, parfois grâce à un abonnement. Si la console ne s’allume plus, une réparation est souvent le seul moyen de les retrouver.</li>
        <li><strong>Votre temps.</strong> Une console de remplacement se configure, et les jeux se réinstallent.</li>
        <li><strong>Vos accessoires.</strong> Manettes, stations et câbles ne passent pas toujours d’une génération à l’autre.</li>
      </ul>
      <p>Vos jeux dématérialisés, eux, restent attachés à votre compte : vous les retrouvez sur une autre console de la même famille.</p>

      <h2 id="age">4. Quel âge a le modèle ?</h2>
      <p>Sur une console récente, une réparation prolonge un appareil qui a encore des années devant lui. Sur une génération ancienne, tout dépend de l’usage : une console que vous gardez pour sa ludothèque ou pour sa valeur sentimentale mérite souvent d’être remise en état. Pour une <a href="/consoles/contact-consoles-retro/">console rétro</a>, vérifiez d’abord la prise en charge avec le magasin.</p>

      <h2 id="cas">Les cas les plus fréquents</h2>
      <ul>
        <li><strong>On répare presque toujours :</strong> une manette dont le stick dérive, une console qui chauffe ou devient bruyante, un port HDMI ou un port de charge abîmé, une batterie fatiguée.</li>
        <li><strong>On demande un devis avant de décider :</strong> une console qui a pris l’eau, plusieurs pannes en même temps, une console qui ne s’allume plus du tout.</li>
        <li><strong>Si la console est irréparable :</strong> l’atelier peut vous proposer une offre de rachat pour pièces. Elle ne finit pas dans un tiroir.</li>
      </ul>
      <p>Réparer, c’est aussi garder en service un appareil déjà fabriqué plutôt que d’en faire produire un nouveau.</p>
    </>,
    guides: ['ps5-bruit-ventilateur-nettoyage', 'switch-ne-sallume-plus'],
    sources: [],
  },
};

const guideTitles: Record<string, string> = {
  'ps5-installer-ssd-m2': 'PS5 : installer un SSD M.2',
  'ps4-remplacer-disque-dur': 'PS4 : remplacer le disque dur',
  'ps5-bruit-ventilateur-nettoyage': 'PS5 : comprendre un ventilateur bruyant',
  'switch-ne-sallume-plus': 'Nintendo Switch : vérifier une console qui ne s’allume plus',
};

export function BlogArticleCards({articles, headingLevel = 3}: {articles: readonly BlogArticle[]; headingLevel?: 2 | 3}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return <div className="rl-guide-grid rb-cards">{articles.map(article => <a className="rl-guide-link" href={article.pathname} key={article.slug}>
    <time dateTime={article.publishedAt}>{editorialDate.format(new Date(article.publishedAt))}</time>
    <Heading>{article.shortTitle}</Heading>
    <p>{article.summary}</p>
    <span>Lire l’article <span aria-hidden="true">→</span></span>
  </a>)}</div>;
}

export function BlogArticleContent({article}: {article: BlogArticle}) {
  const body = bodies[article.slug];
  const others = blogArticles.filter(item => item.slug !== article.slug);
  return <>
    <header className="rb-header rl-shell">
      <span className="rl-eyebrow">LE BLOG RÉPARAPID</span>
      <h1>{article.title}</h1>
      <p className="rb-lead">{article.summary}</p>
      <p className="rb-meta">Par <a href="/a-propos/">{contact.shopName}</a>. Publié le <time dateTime={article.publishedAt}>{editorialDate.format(new Date(article.publishedAt))}</time>{article.lastmod !== article.publishedAt && <>, mis à jour le <time dateTime={article.lastmod}>{editorialDate.format(new Date(article.lastmod))}</time></>}.</p>
    </header>
    <article className="rb-body rl-shell">
      <aside className="rb-takeaways" aria-labelledby="rb-takeaways-title">
        <h2 id="rb-takeaways-title">En bref</h2>
        <ul>{body.takeaways.map((item, index) => <li key={index}>{item}</li>)}</ul>
      </aside>
      {body.content()}
      {!!body.guides.length && <>
        <h2 id="tutoriels">Les tutoriels pour aller plus loin</h2>
        <ul>{body.guides.map(slug => <li key={slug}><a href={`/guides/${slug}/`}>{guideTitles[slug]}</a></li>)}</ul>
      </>}
      {!!body.sources.length && <section className="rb-sources" aria-labelledby="rb-sources-title">
        <h2 id="rb-sources-title">Sources</h2>
        <ul>{body.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <span aria-hidden="true">↗</span></a></li>)}</ul>
        <p>Les règles et les tarifs des constructeurs évoluent : vérifiez-les sur ces pages officielles avant de décider.</p>
      </section>}
    </article>
    <section className="rl-section rl-shell" aria-labelledby="rb-more-title">
      <div className="rl-section-heading"><div><span className="rl-eyebrow">À LIRE AUSSI</span><h2 id="rb-more-title">Nos autres conseils</h2></div><p><a className="rl-text-link" href={BLOG_INDEX_PATH}>Tous les articles et tutoriels <span aria-hidden="true">→</span></a></p></div>
      <BlogArticleCards articles={others}/>
    </section>
    <section className="rl-contact" aria-labelledby="rb-contact-title">
      <div className="rl-shell">
        <div>
          <span className="rl-eyebrow">RÉPARAPID · L’ATELIER DE MAXXI GAMES</span>
          <h2 id="rb-contact-title">Une console à faire réparer ?</h2>
          <p>Décrivez la panne en ligne. L’atelier examine la console et vous propose un devis avant toute intervention.</p>
          <a className="rl-button rl-light" href={REQUEST}>Demander une réparation <span aria-hidden="true">→</span></a>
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

export function validateBlogContent() {
  const slugs = blogArticles.map(article => article.slug);
  if (new Set(slugs).size !== slugs.length || Object.keys(bodies).length !== slugs.length || slugs.some(slug => !bodies[slug])) throw Error('Le contenu du blog doit correspondre exactement au manifeste.');
  if (new Set(blogArticles.map(article => article.title)).size !== slugs.length || new Set(blogArticles.map(article => article.description)).size !== slugs.length) throw Error('Chaque article doit avoir un titre et une description uniques.');
  const guides = new Set(guideManifest.map(guide => guide.slug));
  for (const article of blogArticles) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug) || article.description.length > 160) throw Error('Article de blog invalide : ' + article.slug);
    for (const date of [article.publishedAt, article.lastmod]) if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) throw Error('Date d’article invalide.');
    const body = bodies[article.slug];
    if (body.takeaways.length < 3) throw Error('Résumé d’article incomplet.');
    for (const slug of body.guides) if (!guides.has(slug) || !guideTitles[slug]) throw Error('Tutoriel inconnu dans un article : ' + slug);
    for (const source of body.sources) { const url = new URL(source.url); if (url.protocol !== 'https:' || url.username || url.password || !source.title) throw Error('Source d’article invalide.'); }
  }
}
