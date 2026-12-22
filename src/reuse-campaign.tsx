import {useEffect, useRef, useState} from 'react';
import {Icon} from './ui';
import {publishedWorkshopContact as contact} from './site-identity.mjs';
import './reuse-campaign.css';

// Donations are handed over at the shop. Parcels are arranged with the workshop
// first: no prepaid label is offered on the site.
export const DONATION_PAGE = '/don-de-console/';
export const donationMail = `mailto:${contact.email}?subject=${encodeURIComponent('Don d’une console hors service')}`;

/**
 * A broken console opens, gets repaired and lights up again, once, when the visitor reaches it.
 * The repaired console stays as a still picture without scripts, with reduced motion or
 * data saving on, and wherever the browser refuses to play the film.
 */
function RevivalFilm() {
  const film = useRef<HTMLVideoElement>(null), frame = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<'still' | 'film'>('still');
  useEffect(() => {
    const saving = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
    if (!frame.current || !('IntersectionObserver' in window) || saving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const near = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { near.disconnect(); setMode('film'); }
    }, {rootMargin: '900px 0px'});
    near.observe(frame.current);
    return () => near.disconnect();
  }, []);
  useEffect(() => {
    const video = film.current;
    if (mode !== 'film' || !video) return;
    // React leaves the attribute out, and phones only autoplay a muted film.
    video.muted = true;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { seen.disconnect(); video.play().catch(() => setMode('still')); }
    }, {threshold: .5});
    seen.observe(video);
    return () => seen.disconnect();
  }, [mode]);
  return <figure className="rv-film" ref={frame}>
    <img src="/console-seconde-vie.webp" width={1000} height={1000} alt="Console portable remise en état, un cœur allumé à l’écran." loading="lazy" decoding="async" hidden={mode === 'film'}/>
    {mode === 'film' && <video ref={film} src="/console-seconde-vie.mp4" poster="/console-hs.webp" width={800} height={800} muted playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden="true" onError={() => setMode('still')}/>}
  </figure>;
}

/** How to hand a console over, and how to recognise the shop. Shared by the homepage and the donation page. */
export function DonationVisit({directionsUrl, more = false}: {directionsUrl: string; more?: boolean}) {
  const Title = more ? 'h3' : 'h2';
  return <div className="rv-after"><div className="rp-shell rv-visit">
    <div>
      <Title>Un passage au magasin suffit.</Title>
      <ol className="rv-steps">
        <li><strong>Videz-la</strong><span>Gardez vos jeux et cartes mémoire. Si elle démarre encore, effacez vos données.</span></li>
        <li><strong>Déposez-la</strong><span>Dites à l’équipe que c’est un don. Il est gratuit et définitif.</span></li>
        <li><strong>On s’occupe du reste</strong><span>Réparer d’abord, sauver les pièces sinon, recycler en dernier.</span></li>
      </ol>
      {more && <a className="rv-more" href={DONATION_PAGE}>Ce que devient votre console<Icon name="arrow" size={17}/></a>}
    </div>
    <figure className="rv-shop">
      <img src="/maxxi-games-devanture.jpg" width={1000} height={750} alt="La devanture bleue du magasin Maxxi Games, où déposer votre console." loading="lazy" decoding="async"/>
      <figcaption>
        <strong>Repérez la devanture Maxxi Games</strong>
        <span>{contact.address}<br/>{contact.postalCode} {contact.city}</span>
        <a href={directionsUrl} target="_blank" rel="noopener noreferrer">Voir l’itinéraire<Icon name="arrow" size={17}/></a>
      </figcaption>
    </figure>
    <p className="rv-notes">Batterie gonflée ou qui fuit : ne la transportez pas, appelez-nous d’abord au <a href={contact.phoneUrl}>{contact.phone}</a>. Vous habitez loin ? <a href={donationMail}>Écrivez-nous</a> avant tout envoi.</p>
  </div></div>;
}

export function ReuseInvitation({directionsUrl}: {directionsUrl: string}) {
  return <section className="rv-home" id="rp-don" tabIndex={-1} aria-labelledby="rv-home-title">
    <div className="rp-shell rv-home-top">
      <div>
        <h2 id="rv-home-title"><span className="rv-home-shout">Console <span>HS ?</span></span> <span className="rv-home-promise">Ne la jetez pas. <em>Venez la déposer.</em></span></h2>
        <p className="rv-home-lead">Elle ne s’allume plus ? Apportez-la quand même. Nous essayons de la réparer, ou nous sauvons ses pièces pour en faire rejouer d’autres. C’est un déchet électronique en moins.</p>
        <div className="rv-home-actions">
          <a className="rv-button" href={directionsUrl} target="_blank" rel="noopener noreferrer"><Icon name="location" size={20}/>Venir déposer ma console</a>
          <p className="rv-home-hours"><strong>Ouvert 7 jours sur 7</strong> de 10 h à 20 h, au Kremlin-Bicêtre</p>
        </div>
      </div>
      <RevivalFilm/>
    </div>
    <DonationVisit directionsUrl={directionsUrl} more/>
  </section>;
}
