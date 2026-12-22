import {renderToStaticMarkup} from 'react-dom/server';
import {ShopConsoleArt} from './shop-console-art';
import {repairByMailPage} from './repair-services-manifest.mjs';
import {
  PRICE_GRID_EDITION, PRICE_GRID_GUARANTEE, PRICE_GRID_QUOTE_NOTE, PRICE_GRID_REQUEST_NOTE,
  priceGridGroups, priceGridLinePrice, priceGridScreens,
  type PriceGridDevice, type PriceGridGroup, type PriceGridLine,
} from './price-grid-manifest.mjs';
import {publishedWorkshopContact as contact} from './site-identity.mjs';
import {gridRequestHref} from './intake-prices';

const hasMode = (group: PriceGridGroup, mode: PriceGridLine['mode']) => group.devices.some(device => device.lines.some(line => line.mode === mode));

// On the site, naming a repair opens the request with that repair already written.
function PriceLine({line, device}: {line: PriceGridLine; device?: PriceGridDevice}) {
  const generic = line.mode === 'quote' || line.label === 'Autre réparation' || line.label === 'Réparation';
  return <li className={'pg-line pg-' + line.mode}>
    <span className="pg-line-label">{device && !generic ? <a href={gridRequestHref(device, line)} title={`Demander : ${line.label}`}>{line.label}</a> : line.label}{line.detail && <small>{line.detail}</small>}</span>
    <strong className="pg-line-price">{priceGridLinePrice(line)}{line.unit && <small>{line.unit}</small>}</strong>
  </li>;
}

function DeviceCard({device, screen = false}: {device: PriceGridDevice; screen?: boolean}) {
  return <article className="pg-device" id={screen ? undefined : 'tarifs-' + device.id} aria-labelledby={'pg-device-' + device.id}>
    <div className="pg-device-head">
      <ShopConsoleArt item={device.art} small className="pg-device-art"/>
      <h3 id={'pg-device-' + device.id}>{device.name}</h3>
    </div>
    <ul className="pg-lines">{device.lines.map(line => <PriceLine line={line} device={screen ? undefined : device} key={line.label}/>)}</ul>
    {!screen && <a className="pg-device-request" href={gridRequestHref(device)}>Demander cette réparation <span aria-hidden="true">→</span></a>}
  </article>;
}

function GroupNotes({group}: {group: PriceGridGroup}) {
  return <ul className="pg-notes">
    {hasMode(group, 'quote') && <li>{PRICE_GRID_QUOTE_NOTE}</li>}
    {hasMode(group, 'request') && <li>{PRICE_GRID_REQUEST_NOTE}</li>}
  </ul>;
}

export function PriceGridContent() {
  return <>
    <section className="rl-hero rl-shell pg-hero">
      <div className="rl-hero-copy">
        <span className="rl-eyebrow">RÉPARAPID · L’ATELIER DE MAXXI GAMES</span>
        <h1>Grille tarifaire</h1>
        <p>Les prix de nos réparations les plus courantes, pour vos consoles et vos manettes. Les mêmes tarifs au magasin du Kremlin-Bicêtre et pour les envois depuis toute la France.</p>
        <p className="pg-guarantee">{PRICE_GRID_GUARANTEE} <a href="/#/cgv">Voir les conditions (article 14 des CGV)</a></p>
        <p className="pg-edition">Tarifs TTC · {PRICE_GRID_EDITION} · Touchez une réparation pour préparer votre demande.</p>
      </div>
      <nav className="pg-tabs" aria-label="Choisir un appareil">
        {priceGridGroups.map(group => <a href={'#' + group.id} key={group.id}>
          <ShopConsoleArt item={group.devices[0].art} small className="pg-tab-art"/>
          <span>{group.title}</span>
        </a>)}
      </nav>
    </section>
    {priceGridGroups.map(group => <section className="pg-group rl-shell" id={group.id} key={group.id} aria-labelledby={'pg-group-' + group.id}>
      <div className="rl-section-heading"><div><span className="rl-eyebrow">TARIFS TTC</span><h2 id={'pg-group-' + group.id}>{group.title}</h2></div></div>
      <div className="pg-devices">{group.devices.map(device => <DeviceCard device={device} key={device.id}/>)}</div>
      <GroupNotes group={group}/>
    </section>)}
    <section className="rl-contact"><div className="rl-shell"><div>
      <span className="rl-eyebrow">VOTRE PANNE N’EST PAS DANS LA LISTE ?</span>
      <h2>Décrivez-la, l’atelier vous répond.</h2>
      <p>Créez votre demande en ligne : vous pouvez déposer l’appareil au magasin ou l’envoyer depuis toute la France.</p>
      <a className="rl-button rl-light" href="/#/demande-reparation">Préparer ma demande →</a>
      <a className="rl-text-link pg-postal-link" href={repairByMailPage.pathname}>Comment fonctionne l’envoi postal <span aria-hidden="true">→</span></a>
    </div><address><strong>{contact.shopName}</strong><span>{contact.address}<br/>{contact.postalCode} {contact.city}</span><a href="tel:+33158468251">{contact.phone}</a></address></div></section>
  </>;
}

export function renderPriceGridScreen({pathname, stylesheets}: {pathname: string; stylesheets: string[]}) {
  const screen = priceGridScreens.find(item => item.pathname === pathname);
  const group = priceGridGroups.find(item => item.id === screen?.groupId);
  if (!screen || !group) throw Error('Écran de grille tarifaire inconnu.');
  const lines = group.devices.reduce((total, device) => total + device.lines.length + 2, 0);
  return '<!doctype html>\n' + renderToStaticMarkup(<html lang="fr">
    <head>
      <meta charSet="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <meta name="robots" content="noindex,nofollow"/>
      <meta httpEquiv="refresh" content="1800"/>
      <meta name="theme-color" content="#a32720"/>
      <title>{screen.title}</title>
      <link rel="icon" type="image/png" sizes="192x192" href="/favicon.png"/>
      {stylesheets.map(href => <link rel="stylesheet" href={href} key={href}/>)}
    </head>
    <body className="pg-screen-body">
      <main className={'pg-screen pg-screen-' + group.id} data-columns={group.devices.length > 4 ? 3 : Math.min(group.devices.length, 3)} data-density={lines > 26 ? 'compact' : lines <= 20 ? 'large' : 'normal'}>
        <header className="pg-screen-head">
          <img src="/reparapid-logo-original.webp" width="300" height="300" alt=""/>
          <div><span>Grille tarifaire</span><h1>{group.title}</h1></div>
          <p>{PRICE_GRID_GUARANTEE}<small>Tarifs TTC · {PRICE_GRID_EDITION}</small></p>
        </header>
        <div className="pg-screen-devices">{group.devices.map(device => <DeviceCard device={device} screen key={device.id}/>)}</div>
        <footer className="pg-screen-foot">
          <GroupNotes group={group}/>
          <p><strong>reparapid.fr</strong>Réparation partout en France par envoi postal</p>
        </footer>
      </main>
    </body>
  </html>) + '\n';
}
