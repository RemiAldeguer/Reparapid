export type ServiceDocument = Readonly<{
  pathname: string; filename: string; title: string; description: string; publishedAt: string; lastmod: string;
}>;
export type ServicePage = ServiceDocument & Readonly<{
  modelId: string; model: string; brand: string; family: string; parent: string;
  topics: string; guideSlugs: readonly string[];
}>;
export const SERVICE_PUBLISHED_DATE: string;
export const POSTAL_REPAIR_UPDATED_DATE: string;
export const LOCAL_REPAIR_UPDATED_DATE: string;
export function servicePriceDevices(modelId: string): readonly import('./price-grid-manifest.mjs').PriceGridDevice[];
export const repairByMailSummary: string;
export const repairByMailPage: ServiceDocument;
export const servicePages: readonly ServicePage[];
export const repairServiceDocuments: readonly ServiceDocument[];
export function serviceForGuide(guide:{slug:string;family:string;model:string}):ServicePage|undefined;
