import type {ServicePage} from './repair-services-manifest.mjs';

export const publishedWorkshopContact: Readonly<{
  shopName: string; address: string; postalCode: string; city: string;
  phone: string; phoneUrl: string; email: string; addressConfirmed: boolean;
}>;
export const REPARAPID_GOOGLE_MAPS_URL: string;
export const MAXXI_GAMES_GOOGLE_MAPS_URL: string;
export const homePageMetadata: Readonly<{title: string; description: string; image: string; lastmod: string}>;
export function publicWorkshopEntity(): {'@id': string; '@type': 'LocalBusiness'; [key: string]: unknown};
export function publicWebsiteEntity(): {'@id': string; '@type': 'WebSite'; [key: string]: unknown};
export function publicConsoleRepairService(page?: ServicePage): {'@id': string; '@type': 'Service'; [key: string]: unknown};
export function publicHomeStructuredData(): {'@context': string; '@graph': Record<string, unknown>[]};
