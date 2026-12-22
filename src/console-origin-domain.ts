import {active, type ConsoleItem, type Repair, type Store} from './domain';

/** Where a console comes from: a request made on the RépaRapid site, or the workshop itself (counter, stock, collection). */
export type ConsoleOrigin = 'reparapid' | 'workshop';
export const ORIGIN_LABELS: Record<ConsoleOrigin, string> = {reparapid: 'RépaRapid', workshop: 'Atelier'};
export const ORIGIN_DETAILS: Record<ConsoleOrigin, string> = {
  reparapid: 'Demande faite sur le site RépaRapid',
  workshop: 'Enregistrée directement par l’atelier',
};
/** After this many days without the console being checked in, the request deserves a look. */
export const LATE_ARRIVAL_DAYS = 7;

type Data = Pick<Store, 'repairs' | 'consoles'>;

// The site stamps its requests with a public identifier that the server never lets anyone change:
// the origin is read from it, so that files opened before this screen existed are sorted too.
export const repairOrigin = (repair: Pick<Repair, 'publicRequestId'>): ConsoleOrigin => repair.publicRequestId ? 'reparapid' : 'workshop';
export const hasSiteRequests = (data: Pick<Store, 'repairs'>) => data.repairs.some(repair => !!repair.publicRequestId);
export function consoleOrigin(data: Pick<Store, 'repairs'>, consoleId: string): ConsoleOrigin {
  return data.repairs.some(repair => repair.consoleId === consoleId && repair.publicRequestId) ? 'reparapid' : 'workshop';
}
/** A console announced on the site that nobody has checked in yet. */
export const awaitingArrival = (repair: Pick<Repair, 'stage'>) => repair.stage === 'attente-envoi';
export const consoleAwaited = (data: Pick<Store, 'repairs'>, consoleId: string) => data.repairs.some(repair => repair.consoleId === consoleId && awaitingArrival(repair));
export const parseOrigin = (value: string | null): 'all' | ConsoleOrigin => value === 'reparapid' || value === 'workshop' ? value : 'all';

export function originCounts<T>(items: T[], origin: (item: T) => ConsoleOrigin) {
  const counts = {all: items.length, reparapid: 0, workshop: 0};
  for (const item of items) counts[origin(item)]++;
  return counts;
}
export interface OriginSummary {awaited: number; inWorkshop: number; ready: number; received: number; consoles: number}
export function originSummary(data: Data, origin: ConsoleOrigin): OriginSummary {
  const repairs = data.repairs.filter(repair => repairOrigin(repair) === origin);
  return {
    awaited: repairs.filter(awaitingArrival).length,
    inWorkshop: repairs.filter(repair => active(repair) && !awaitingArrival(repair)).length,
    ready: repairs.filter(repair => repair.stage === 'terminee' && !repair.delivery?.completedAt).length,
    received: repairs.reduce((total, repair) => total + (repair.payment?.amount || 0), 0),
    consoles: data.consoles.filter((item: ConsoleItem) => !item.archived && consoleOrigin(data, item.id) === origin).length,
  };
}
export function lateArrivals(data: Pick<Store, 'repairs'>, now = Date.now()) {
  return data.repairs.filter(repair => awaitingArrival(repair) && now - Date.parse(repair.createdAt) > LATE_ARRIVAL_DAYS * 86_400_000);
}
