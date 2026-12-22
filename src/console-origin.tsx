import {useApp} from './store';
import {money, moveRepair} from './domain';
import {Badge, Icon} from './ui';
import {ORIGIN_DETAILS, ORIGIN_LABELS, awaitingArrival, consoleAwaited, consoleOrigin, hasSiteRequests, originSummary, repairOrigin, type ConsoleOrigin} from './console-origin-domain';
import './console-origin.css';

const icons: Record<ConsoleOrigin, string> = {reparapid: 'inbox', workshop: 'wrench'};

/** Solid label, so that it never reads as a status. Nothing to tell apart until the site has sent a request. */
export function OriginBadge({repairId, consoleId}: {repairId?: string; consoleId?: string}) {
  const {data} = useApp();
  if (!hasSiteRequests(data)) return null;
  const repair = repairId ? data.repairs.find(item => item.id === repairId) : undefined;
  const origin = repair ? repairOrigin(repair) : consoleOrigin(data, consoleId || '');
  return <span className={`origin-badge ${origin}`} title={ORIGIN_DETAILS[origin]}><Icon name={icons[origin]} size={12}/>{ORIGIN_LABELS[origin]}</span>;
}

/** The console is announced, but not in the building. */
export function AwaitedBadge({consoleId}: {consoleId: string}) {
  const {data} = useApp();
  return consoleAwaited(data, consoleId) ? <Badge tone="amber">Pas encore reçue</Badge> : null;
}

/** Checks an announced console in from wherever its card is shown. */
export function ReceiveButton({consoleId}: {consoleId: string}) {
  const {data, ask, transact} = useApp();
  const repair = data.repairs.find(item => item.consoleId === consoleId && awaitingArrival(item));
  if (!repair || repair.proposal?.withdrawal) return null;
  return <button type="button" className="btn primary receive-console" aria-label={`Console reçue · ${repair.code}`} onClick={() => ask({
    title: 'La console est-elle au magasin ?', body: `Le dossier ${repair.code} passera de « En attente d’envoi » à « Réception ».`, label: 'Oui, elle est là',
    run: () => transact(draft => {
      if (draft.repairs.find(item => item.id === repair.id)?.stage !== 'attente-envoi') throw Error('L’étape de ce dossier a changé. Ouvrez-le avant de continuer.');
      moveRepair(draft, repair.id, 'reception');
    }, 'Réception de la console enregistrée.'),
  })}><Icon name="inbox" size={15}/>Console reçue</button>;
}

export function OriginFilter({value, counts, onChange, label}: {value: 'all' | ConsoleOrigin; counts: Record<'all' | ConsoleOrigin, number>; onChange: (value: 'all' | ConsoleOrigin) => void; label: string}) {
  const {data} = useApp();
  if (!hasSiteRequests(data)) return null;
  return <div className="origin-filter" role="group" aria-label={label}>
    <button type="button" aria-pressed={value === 'all'} onClick={() => onChange('all')}>Toutes<span>{counts.all}</span></button>
    {(['reparapid', 'workshop'] as const).map(origin => <button type="button" key={origin} className={origin} aria-pressed={value === origin} onClick={() => onChange(origin)}><Icon name={icons[origin]} size={16}/>{ORIGIN_LABELS[origin]}<span>{counts[origin]}</span></button>)}
  </div>;
}

export function DashboardOrigins() {
  const {data, go} = useApp();
  if (!hasSiteRequests(data)) return null;
  return <div className="origin-summary">{(['reparapid', 'workshop'] as const).map(origin => {
    const summary = originSummary(data, origin);
    const figures = [
      ...(origin === 'reparapid' ? [{label: 'Pas encore reçues', value: summary.awaited, path: '/repairs?origin=reparapid&stage=attente-envoi'}] : []),
      {label: 'En réparation', value: summary.inWorkshop, path: `/repairs?origin=${origin}`},
      {label: origin === 'reparapid' ? 'Terminées, à rendre' : 'Terminées', value: summary.ready, path: `/repairs?origin=${origin}&view=closed&stage=terminee`},
      ...(origin === 'workshop' ? [{label: 'Dans l’inventaire', value: summary.consoles, path: '/inventory?origin=workshop'}] : []),
    ];
    return <section key={origin} className={`panel origin-panel ${origin}`} aria-labelledby={`origin-${origin}`}>
      <div className="origin-panel-head"><Icon name={icons[origin]} size={20}/><div><h2 id={`origin-${origin}`}>{origin === 'reparapid' ? 'Consoles RépaRapid' : 'Consoles de l’atelier'}</h2><p>{ORIGIN_DETAILS[origin]}</p></div></div>
      <div className="origin-figures">{figures.map(({label, value, path}) => <button type="button" key={label} onClick={() => go(path)}><strong>{value}</strong><span>{label}</span></button>)}</div>
      <p className="origin-received">Encaissé : <strong>{money(summary.received)}</strong></p>
    </section>;
  })}</div>;
}
