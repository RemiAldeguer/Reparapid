import type {ReactNode} from 'react';

type JourneyKind = 'request' | 'shipping' | 'quote' | 'workshop';

// Pictogrammes des étapes, dessinés pour être lus à une centaine de pixels :
// un seul sujet par étape, traits épais, aucun détail de moins de 5 unités.
const ink = '#382f2d';
const red = '#a32720';
const paper = '#fff';
const warm = '#f0e6de';
const rose = '#f8e5e1';
const line = '#b3a49c';
const tile = '#f7efeb';

function Drawing({children}: {children: ReactNode}) {
  return <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="120" height="120" rx="26" fill={tile} stroke="none"/>
    {children}
  </svg>;
}

function Badge({x, y, children}: {x: number; y: number; children: ReactNode}) {
  return <g transform={`translate(${x} ${y})`}><circle r="15.5" fill={red} stroke={paper} strokeWidth="3"/>{children}</g>;
}

/** Une console portable vue de face : croix à gauche, écran, bouton à droite. */
function Handheld({x, y, body = warm, screen = paper}: {x: number; y: number; body?: string; screen?: string}) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width="54" height="26" rx="9" fill={body}/>
    <rect x="14" y="5.5" width="26" height="15" rx="2.5" fill={screen} strokeWidth="2.6"/>
    <path d="M7 10v6m-3-3h6" stroke={red} strokeWidth="2.6"/>
    <circle cx="47" cy="13" r="2.1" fill={red} stroke="none"/>
  </g>;
}

function RequestDrawing() {
  return <Drawing>
    <rect x="19" y="23" width="82" height="66" rx="9" fill={paper} stroke="none"/>
    <path d="M19 41v-9a9 9 0 0 1 9-9h64a9 9 0 0 1 9 9v9Z" fill={red} stroke="none"/>
    <circle cx="30" cy="32" r="2.3" fill={paper} stroke="none"/>
    <circle cx="38" cy="32" r="2.3" fill={paper} stroke="none"/>
    <circle cx="46" cy="32" r="2.3" fill={paper} stroke="none"/>
    <rect x="19" y="23" width="82" height="66" rx="9"/>
    <Handheld x={33} y={49}/>
    <path d="M33 81h20" stroke={line}/>
    <path d="M77 75v28l7.6-6.4 5.2 11.2 6-2.8-5.2-11h10.2Z" fill={paper}/>
  </Drawing>;
}

function ShippingDrawing() {
  return <Drawing>
    <Handheld x={33} y={15} body={paper} screen={warm}/>
    <path d="M60 46v9m-4.5-4.5L60 55l4.5-4.5" stroke={red}/>
    <path d="M26 62 15 48h29l8 14Z" fill="#dcbf9f"/>
    <path d="M94 62l11-14H76l-8 14Z" fill="#dcbf9f"/>
    <rect x="26" y="62" width="68" height="42" rx="4" fill="#ecd9c3"/>
    <rect x="45" y="72" width="30" height="21" rx="3" fill={paper} strokeWidth="2.6"/>
    <path d="M51.5 79.5h17m-17 6.5h10" stroke={red} strokeWidth="2.6"/>
  </Drawing>;
}

function QuoteDrawing() {
  return <Drawing>
    <rect x="25" y="15" width="62" height="88" rx="9" fill={paper}/>
    <path d="M36 31h22" stroke={red} strokeWidth="4"/>
    <path d="M36 45h40M36 56h31" stroke={line}/>
    <path d="M36 68h40" stroke="#e2d7cf" strokeWidth="2.2"/>
    <path d="M36 82h9" stroke={line}/>
    <rect x="51" y="76" width="20" height="12.5" rx="4" fill={rose} stroke={red} strokeWidth="2.6"/>
    <Badge x={90} y={95}><path d="m-6.5 0.5 4.5 4.5 9-10" stroke={paper} strokeWidth="3.2"/></Badge>
  </Drawing>;
}

function WorkshopDrawing() {
  return <Drawing>
    <rect x="31" y="11" width="56" height="98" rx="11" fill={paper}/>
    <path d="M53 20.5h12" stroke={line} strokeWidth="2.6"/>
    <g transform="translate(42 30) scale(.63)"><Handheld x={0} y={0}/></g>
    <path d="M45 63v26" stroke="#e6c8c3" strokeWidth="2.6"/>
    <circle cx="45" cy="63" r="4.2" fill={red} stroke="none"/>
    <circle cx="45" cy="76" r="4.2" fill={red} stroke="none"/>
    <circle cx="45" cy="89" r="3.4" fill={paper} stroke={red} strokeWidth="2.6"/>
    <path d="M55 63h20M55 76h14M55 89h9" stroke={line}/>
    <Badge x={90} y={95}><path transform="scale(.86) translate(-9.94 -6.94)" d="M0 0a6 6 0 0 0 7 8l9 9a3 3 0 0 0 4-4l-9-9a6 6 0 0 0-8-7l4 4-4 3Z" stroke={paper} strokeWidth="2.9"/></Badge>
  </Drawing>;
}

export function HomeRepairJourneyArt({kind}: {kind: JourneyKind}) {
  if (kind === 'request') return <RequestDrawing/>;
  if (kind === 'shipping') return <ShippingDrawing/>;
  if (kind === 'quote') return <QuoteDrawing/>;
  return <WorkshopDrawing/>;
}
