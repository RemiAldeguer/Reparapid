import './public-reputation.css';

const googleReviewsUrl = 'https://g.page/MaxxiGamesKB';
const excerpts = [
  {
    author: 'Roman Morliere',
    initials: 'RM',
    text: 'Merci au technicien, ma switch marche !!! Youpiii',
    visit: '2026-11',
    visitLabel: 'novembre 2026',
  },
  {
    author: 'Frédéric H2P',
    initials: 'FH',
    text: "a fait un rapide diagnostic et l'a réparée",
    visit: '2024-12',
    visitLabel: 'décembre 2024',
  },
  {
    author: 'azelina hideur',
    initials: 'ah',
    text: 'Technicien qui connaît très bien son métier.',
    visit: '2024-11',
    visitLabel: 'novembre 2024',
  },
] as const;

const directories = [
  {
    name: 'Gamepedia',
    url: 'https://www.gamepedia.fr/magasins-de-jeux-video/94043-le-kremlin-bicetre/cjhccaffbcfhddjhbij.htm',
  },
  {
    name: 'Magasin.tel',
    url: 'https://magasin.tel/f/maxxi-games-kb-jeux-videos-tcg-pokemon-one-piece-reparation-telephones-consoles-manettes-5589139/',
  },
] as const;

function Arrow() {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function ReviewStars() {
  return <span className="rp-reputation-stars" role="img" aria-label="5 étoiles sur 5">{Array.from({length: 5}, (_, index) => <svg key={index} viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 7 1-5.1 4.9 1.2 6.9L12 17.8l-6.2 3.3 1.2-6.9L1.9 9.3l7-1z"/></svg>)}</span>;
}

export function PublicReputation() {
  return <section className="rp-reputation" id="rp-google-reviews" tabIndex={-1} aria-labelledby="rp-reviews-title">
    <div className="rp-shell">
      <div className="rp-section-heading">
        <div><span className="rp-eyebrow">AVIS GOOGLE · MAXXI GAMES</span><h2 id="rp-reviews-title">La parole à nos clients.</h2></div>
        <a className="rp-button rp-primary" href={googleReviewsUrl} target="_blank" rel="noopener noreferrer">Lire les avis sur Google<Arrow/></a>
      </div>

      <div className="rp-reputation-summary">
        <div className="rp-reputation-score">
          <span className="rp-reputation-google">Google</span>
          <strong>4,6 <span>/ 5</span></strong>
          <span className="rp-reputation-count">427 avis Google</span>
        </div>
        <div className="rp-reputation-scope">
          <p>Ces avis portent sur <strong>Maxxi Games</strong>, son activité de vente et de réparation.</p>
          <p>Note et nombre d’avis relevés sur la fiche Google le <time dateTime="2026-12-04">4 décembre 2026</time>.</p>
        </div>
      </div>

      <p className="rp-reputation-selection">Trois extraits d’avis cinq étoiles qui évoquent le travail du technicien.</p>
      <div className="rp-reputation-grid">{excerpts.map(review => <figure className="rp-reputation-card" key={review.author}>
        <div className="rp-reputation-card-top"><ReviewStars/><span className="rp-reputation-google">Google</span></div>
        <blockquote cite={googleReviewsUrl}>{review.text}</blockquote>
        <span className="rp-reputation-excerpt">Extrait de l’avis Google</span>
        <figcaption className="rp-reputation-author">
          <span className="rp-reputation-avatar" aria-hidden="true">{review.initials}</span>
          <span><strong>{review.author}</strong><span>Visité en <time dateTime={review.visit}>{review.visitLabel}</time></span></span>
        </figcaption>
      </figure>)}</div>

      <div className="rp-reputation-directories">
        <div className="rp-reputation-directory-intro"><h3>Retrouver Maxxi Games</h3><p>Gamepedia et Magasin.tel reprennent des avis Google. Ces annuaires ne constituent pas deux sources de notes indépendantes.</p></div>
        <div className="rp-reputation-directory-grid">{directories.map(directory => <a className="rp-reputation-directory" key={directory.name} href={directory.url} target="_blank" rel="noopener noreferrer">
          <span className="rp-reputation-directory-name">{directory.name}</span>
          <span className="rp-reputation-directory-link">Retrouver Maxxi Games<Arrow/></span>
          <span className="rp-reputation-directory-note">Avis Google repris</span>
        </a>)}</div>
      </div>
    </div>
  </section>;
}
