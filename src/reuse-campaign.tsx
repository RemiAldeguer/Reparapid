import {useEffect, useRef, useState} from 'react';
import {Icon} from './ui';
import {publishedWorkshopContact as contact} from './site-identity.mjs';
import './reuse-campaign.css';

// Donations are handed over at the shop. Parcels are arranged with the workshop
// first: no prepaid label is offered on the site.
const donationMail = `mailto:${contact.email}?subject=${encodeURIComponent('Don d’une console hors service')}`;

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

export function ReuseInvitation({directionsUrl}: {directionsUrl: string}) {
  return <section className="rv-home" id="rp-don" tabIndex={-1} aria-labelledby="rv-home-title">
    <div className="rp-shell rv-home-top">
      <div>
        <h2 id="rv-home-title"><span className="rv-home-shout">Console <span>HS ?</span></span> <span className="rv-home-promise">Donnez-la, nous lui offrons une <em>seconde vie.</em></span></h2>
        <p className="rv-home-lead">Une console en panne n’a rien à faire à la poubelle. Déposez-la au magasin : chaque console réparée, c’est un déchet électronique en moins.</p>
        <div className="rv-home-actions">
          <a className="rv-button" href={directionsUrl} target="_blank" rel="noopener noreferrer">Venir au magasin<Icon name="arrow" size={18}/></a>
          <a className="rv-home-write" href={donationMail}>Écrire à l’atelier</a>
        </div>
      </div>
      <RevivalFilm/>
    </div>
    <div className="rv-after"><div className="rp-shell">
      <h3>Réparer d’abord. Recycler en dernier.</h3>
      <ul className="rv-fates">
        <li><strong><em>D’abord,</em> on la répare</strong><span>Si c’est possible, elle est remise en état et rejoue.</span></li>
        <li><strong><em>Sinon,</em> on sauve ses pièces</strong><span>Elles servent à réparer d’autres consoles.</span></li>
        <li><strong><em>En dernier,</em> on recycle</strong><span>Seulement ce qui ne peut plus servir.</span></li>
      </ul>
      <div className="rv-practical">
        <p><strong>Où la déposer</strong><br/>{contact.address}, {contact.city}, tous les jours de 10 h à 20 h. Vous habitez loin ? Écrivez-nous avant tout envoi.</p>
        <p><strong>Avant de venir</strong><br/>Le don est gratuit et définitif. Retirez vos jeux et cartes mémoire et, si la console démarre, effacez vos données. Batterie gonflée ou qui fuit : appelez-nous d’abord au <a href={contact.phoneUrl}>{contact.phone}</a>.</p>
      </div>
    </div></div>
  </section>;
}
