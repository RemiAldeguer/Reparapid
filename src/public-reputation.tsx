import type {ReactNode} from 'react';
import {MAXXI_GAMES_GOOGLE_MAPS_URL, REPARAPID_GOOGLE_MAPS_URL} from './site-identity.mjs';
import './public-reputation.css';

export type ReputationSource = 'reparapid' | 'maxxi';
type Excerpt = {author: string; initials: string; text: string; visit?: string; visitLabel?: string; repair?: string};
type Profile = {
  eyebrow: string; title: string; googleUrl: string; score: string; count: number;
  scope: ReactNode; checked: string; checkedLabel: string; selection: string; excerpts: readonly Excerpt[];
};

export const MAXXI_GAMES_PAGE = '/maxxi-games/';

const profiles: Record<ReputationSource, Profile> = {
  reparapid: {
    eyebrow: 'AVIS GOOGLE · RÉPARAPID',
    title: 'Ils ont fait réparer chez nous.',
    googleUrl: REPARAPID_GOOGLE_MAPS_URL,
    score: '4,9',
    count: 93,
    scope: <>Ces avis portent sur <strong>RépaRapid</strong>, le service de réparation de Maxxi Games.</>,
    checked: '2026-12-08',
    checkedLabel: '8 décembre 2026',
    selection: 'Trois extraits d’avis cinq étoiles laissés sur la fiche Google de RépaRapid.',
    excerpts: [
      {author: 'XevilHaxx', initials: 'X', text: 'manette réparé super rapidement et super service ! Je recommande !', repair: 'Manette, boutons hors service'},
      {author: 'Farid', initials: 'F', text: 'le service est excellent et rapide.', repair: 'Manette PS5'},
      {author: 'atef ben rhouma', initials: 'ab', text: "le technicien qui était super sympa puisqu'il a pris son temps pour nous expliquer les démarches des réparations et les changements de pièce.", repair: 'Manettes PS5 et Joy-Con'},
    ],
  },
  maxxi: {
    eyebrow: 'AVIS GOOGLE · MAXXI GAMES',
    title: 'La parole à nos clients.',
    googleUrl: MAXXI_GAMES_GOOGLE_MAPS_URL,
    score: '4,6',
    count: 427,
    scope: <>Ces avis portent sur <strong>Maxxi Games</strong>, son activité de vente et de réparation.</>,
    checked: '2026-12-04',
    checkedLabel: '4 décembre 2026',
    selection: 'Trois extraits d’avis cinq étoiles qui évoquent le travail du technicien.',
    excerpts: [
      {author: 'Roman Morliere', initials: 'RM', text: 'Merci au technicien, ma switch marche !!! Youpiii', visit: '2026-11', visitLabel: 'novembre 2026'},
      {author: 'Frédéric H2P', initials: 'FH', text: "a fait un rapide diagnostic et l'a réparée", visit: '2024-12', visitLabel: 'décembre 2024'},
      {author: 'azelina hideur', initials: 'ah', text: 'Technicien qui connaît très bien son métier.', visit: '2024-11', visitLabel: 'novembre 2024'},
    ],
  },
};

/** Note de la fiche Google RépaRapid, reprise telle quelle en tête des pages console. */
export const reparapidRating = Object.freeze({score: profiles.reparapid.score, count: profiles.reparapid.count, checkedLabel: profiles.reparapid.checkedLabel});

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

export function PublicReputation({source = 'reparapid'}: {source?: ReputationSource}) {
  const profile = profiles[source];
  const shop = source === 'maxxi';
  return <section className={`rp-reputation rp-reputation-${source}`} id="rp-google-reviews" tabIndex={-1} aria-labelledby="rp-reviews-title">
    <div className="rp-shell">
      <div className="rp-section-heading">
        <div><span className="rp-eyebrow">{profile.eyebrow}</span><h2 id="rp-reviews-title">{profile.title}</h2></div>
        <a className="rp-button rp-primary" href={profile.googleUrl} target="_blank" rel="noopener noreferrer">Lire les avis sur Google<Arrow/></a>
      </div>

      <div className="rp-reputation-summary">
        <div className="rp-reputation-score">
          <span className="rp-reputation-google">Google</span>
          <strong>{profile.score} <span>/ 5</span></strong>
          <span className="rp-reputation-count">{profile.count} avis Google</span>
        </div>
        <div className="rp-reputation-scope">
          <p>{profile.scope}</p>
          <p>Note et nombre d’avis relevés sur la fiche Google le <time dateTime={profile.checked}>{profile.checkedLabel}</time>.</p>
        </div>
      </div>

      <p className="rp-reputation-selection">{profile.selection}</p>
      <div className="rp-reputation-grid" role="group" aria-label="Extraits d’avis Google">{profile.excerpts.map(review => <figure className="rp-reputation-card" key={review.author}>
        <div className="rp-reputation-card-top"><ReviewStars/><span className="rp-reputation-google">Google</span></div>
        <blockquote cite={profile.googleUrl}>{review.text}</blockquote>
        <span className="rp-reputation-excerpt">Extrait de l’avis Google</span>
        <figcaption className="rp-reputation-author">
          <span className="rp-reputation-avatar" aria-hidden="true">{review.initials}</span>
          <span><strong>{review.author}</strong>{review.visit
            ? <span>Visité en <time dateTime={review.visit}>{review.visitLabel}</time></span>
            : <span>{review.repair}</span>}</span>
        </figcaption>
      </figure>)}</div>

      {shop ? <div className="rp-reputation-directories">
        <div className="rp-reputation-directory-intro"><h3>Retrouver Maxxi Games</h3><p>Gamepedia et Magasin.tel reprennent des avis Google. Ces annuaires ne constituent pas deux sources de notes indépendantes.</p></div>
        <div className="rp-reputation-directory-grid">{directories.map(directory => <a className="rp-reputation-directory" key={directory.name} href={directory.url} target="_blank" rel="noopener noreferrer">
          <span className="rp-reputation-directory-name">{directory.name}</span>
          <span className="rp-reputation-directory-link">Retrouver Maxxi Games<Arrow/></span>
          <span className="rp-reputation-directory-note">Avis Google repris</span>
        </a>)}</div>
      </div> : <a className="rp-reputation-shop-link" href={MAXXI_GAMES_PAGE}>
        <span><strong>Le magasin Maxxi Games</strong><span>Jeux vidéo, vente et réparation : {profiles.maxxi.count} avis sur sa propre fiche Google.</span></span>
        <span className="rp-reputation-directory-link">Voir les avis Maxxi Games<Arrow/></span>
      </a>}
    </div>
  </section>;
}
