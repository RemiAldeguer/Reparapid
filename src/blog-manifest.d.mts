import type {ServiceDocument} from './repair-services-manifest.mjs';

export type BlogArticle = ServiceDocument & Readonly<{slug: string; shortTitle: string; summary: string}>;
export const BLOG_INDEX_PATH: string;
export const BLOG_UPDATED_DATE: string;
export const blogArticles: readonly BlogArticle[];
