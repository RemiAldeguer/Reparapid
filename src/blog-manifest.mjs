// Blog articles: one entry per published page. Article bodies live in
// blog-articles.tsx and stay out of the public app bundle.
// The index is the page recovered from the original site: its address already
// receives the old WordPress blog links.
export const BLOG_INDEX_PATH = '/accueil/blog/';
export const BLOG_UPDATED_DATE = '2026-12-18';

const articles = [
  {
    slug: 'sav-constructeur-reparateur-independant-ou-reparation-maison',
    title: 'Console en panne : SAV du constructeur, réparateur indépendant ou réparation maison ?',
    shortTitle: 'SAV, réparateur ou réparation maison : le comparatif',
    description: 'Garantie légale, service du constructeur, atelier indépendant ou réparation soi-même : ce que chaque solution couvre, son prix, ses délais et ses limites.',
    summary: 'Quatre solutions existent quand une console tombe en panne. Voici ce que chacune couvre, ce qu’elle coûte et dans quel cas la choisir.',
    publishedAt: '2026-12-18',
  },
  {
    slug: 'comment-choisir-un-reparateur-de-console',
    title: 'Comment choisir un réparateur de console : 7 points à vérifier',
    shortTitle: 'Choisir son réparateur de console : 7 points à vérifier',
    description: 'Identité du professionnel, devis, garantie, pièces, délais, avis en ligne : les 7 vérifications à faire avant de confier ou d’envoyer votre console.',
    summary: 'Avant de confier une console, sept vérifications prennent dix minutes et évitent la plupart des mauvaises surprises. Avec une méthode pour lire les avis en ligne.',
    publishedAt: '2026-12-18',
  },
  {
    slug: 'reparer-ou-remplacer-sa-console',
    title: 'Réparer ou remplacer sa console : comment décider',
    shortTitle: 'Réparer ou remplacer sa console : comment décider',
    description: 'Prix de la réparation, valeur de la console, sauvegardes, âge du modèle : la méthode en quatre questions pour choisir entre réparer et racheter.',
    summary: 'Une méthode en quatre questions, avec les prix de notre grille, pour savoir si la réparation vaut le coup ou s’il est temps de changer de console.',
    publishedAt: '2026-12-18',
  },
];

export const blogArticles = Object.freeze(articles.map(article => {
  const pathname = BLOG_INDEX_PATH + article.slug + '/';
  return Object.freeze({...article, pathname, filename: pathname.slice(1) + 'index.html', lastmod: article.lastmod || article.publishedAt});
}));
