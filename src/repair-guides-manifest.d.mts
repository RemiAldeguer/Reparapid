export const GUIDE_ORIGIN: string;
export const GUIDE_PUBLISHED_DATE: string;
export const RECENT_GUIDE_PUBLISHED_DATE: string;
export function guidePublishedDate(slug: string): string;
export const guideManifest: readonly {readonly slug: string; readonly pathname: string; readonly filename: string; readonly publishedAt: string}[];
export const guideCatalog: {readonly pathname: string; readonly filename: string; readonly lastmod: string};
export const guideCollections: readonly {readonly collection: 'consoles' | 'smartphones'; readonly pathname: string; readonly filename: string; readonly lastmod: string}[];
