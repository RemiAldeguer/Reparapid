import './maxxi-social.css';
import {GuideDeviceArt} from './guide-device-art';

const maxxiSocialAccounts = [
  {network: 'Instagram', handle: '@maxxigames_kremlinbicetre', url: 'https://www.instagram.com/maxxigames_kremlinbicetre/', kind: 'instagram', followers: 'Plus de 2 000 abonnés'},
  {network: 'TikTok', handle: '@maxxigameskremlinbicetre', url: 'https://www.tiktok.com/@maxxigameskremlinbicetre', kind: 'tiktok', followers: 'Plus de 5 000 abonnés'},
] as const;

/* Plain links to the shop's own videos: no TikTok player, so no third-party request before a click. */
const maxxiVideos = [
  {id: '7715887931864517921', topic: 'Réparation', title: 'Le port HDMI d’une PS5, en tuto', device: {family: 'PlayStation', model: 'PlayStation 5'}},
  {id: '7708020095309663521', topic: 'Manettes', title: 'DualSense qui dérive : les joysticks à effet Hall', device: {family: 'PlayStation', model: 'DualSense'}},
  {id: '7519177354204253462', topic: 'Conseil', title: 'La Switch à 150 € : ça vaut le coup ?', device: {family: 'Nintendo', model: 'Nintendo Switch'}},
  {id: '7708804041697971488', topic: 'Entretien', title: 'Nettoyer sa PS5 tous les 2 à 3 ans', device: {family: 'PlayStation', model: 'PlayStation 5'}},
] as const;

function SocialLogo({kind}: {kind: typeof maxxiSocialAccounts[number]['kind']}) {
  if (kind === 'instagram') return <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false"><rect x="4" y="4" width="24" height="24" rx="7" stroke="currentColor" strokeWidth="2.5"/><circle cx="16" cy="16" r="5.5" stroke="currentColor" strokeWidth="2.5"/><circle cx="23.5" cy="8.5" r="1.5" fill="currentColor"/></svg>;
  return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.4 3.5h4.2c.3 2.8 1.9 4.8 5.4 5.2V13a13 13 0 0 1-5.4-1.8v10.1a8 8 0 1 1-8-8h1v4.3a3.7 3.7 0 1 0 2.8 3.7V3.5Z"/></svg>;
}

export function MaxxiSocial() {
  return <section className="rp-social" id="rp-social" tabIndex={-1} aria-labelledby="rp-social-title">
    <div className="rp-shell">
      <div className="rp-section-heading">
        <div><span className="rp-eyebrow">MAXXI GAMES SUR TIKTOK ET INSTAGRAM</span><h2 id="rp-social-title">L’atelier,<br/>en vidéo.</h2></div>
        <p>Réparations, conseils et nouveautés du magasin&nbsp;:<br/>les vidéos de Maxxi Games Le Kremlin-Bicêtre.</p>
      </div>
      <ul className="rp-social-videos">
        {maxxiVideos.map(video => <li key={video.id}>
          <a className="rp-social-video" href={`https://www.tiktok.com/@maxxigameskremlinbicetre/video/${video.id}`} target="_blank" rel="noopener noreferrer" aria-describedby="rp-social-note">
            <span className="rp-social-video-art" aria-hidden="true"><GuideDeviceArt device={video.device}/><span className="rp-social-play"><svg viewBox="0 0 24 24" fill="currentColor" focusable="false"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8c-.7-.5-1.6 0-1.6.8Z"/></svg></span></span>
            <span className="rp-social-video-copy"><span className="rp-social-topic">{video.topic}</span><h3>{video.title}</h3><span className="rp-social-video-link">Voir sur TikTok</span></span>
          </a>
        </li>)}
      </ul>
      <ul className="rp-social-accounts">
        {maxxiSocialAccounts.map(account => <li key={account.kind}>
          <a className={`rp-social-account rp-social-${account.kind}`} href={account.url} target="_blank" rel="noopener noreferrer" aria-describedby="rp-social-note">
            <span className="rp-social-logo"><SocialLogo kind={account.kind}/></span>
            <div className="rp-social-account-copy"><h3>{account.network}</h3><span className="rp-social-count">{account.followers}</span><span className="rp-social-handle">{account.handle}</span></div>
            <span className="rp-social-account-action">Suivre<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M14 4h6v6M20 4l-9 9M10 5H5v14h14v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          </a>
        </li>)}
      </ul>
      <p className="rp-social-note" id="rp-social-note">Les vidéos et les comptes s’ouvrent dans un nouvel onglet, sur TikTok ou Instagram.</p>
    </div>
  </section>;
}
