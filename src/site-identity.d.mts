export const publishedWorkshopContact: Readonly<{
  shopName: string; address: string; postalCode: string; city: string;
  phone: string; email: string; addressConfirmed: boolean;
}>;
export const homePageMetadata: Readonly<{title: string; description: string; image: string}>;
export function publicWorkshopEntity(): {'@id': string; '@type': 'LocalBusiness'; [key: string]: unknown};
export function publicWebsiteEntity(): {'@id': string; '@type': 'WebSite'; [key: string]: unknown};
export function publicHomeStructuredData(): {'@context': string; '@graph': Record<string, unknown>[]};
