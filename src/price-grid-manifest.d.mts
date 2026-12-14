import type {ServiceDocument} from './repair-services-manifest.mjs';

export type PriceGridLine = Readonly<{
  label: string; mode: 'fixed' | 'from' | 'request' | 'quote'; price?: number; unit?: string; detail?: string;
}>;
export type PriceGridDevice = Readonly<{
  id: string; name: string; art: Readonly<{brand: string; model: string}>; intakeModel: string; lines: readonly PriceGridLine[];
}>;
export type PriceGridGroup = Readonly<{id: string; title: string; shortTitle: string; devices: readonly PriceGridDevice[]}>;
export type PriceGridScreen = Readonly<{groupId: string; pathname: string; filename: string; title: string}>;
export const PRICE_GRID_EDITION: string;
export const PRICE_GRID_UPDATED_DATE: string;
export const PRICE_GRID_GUARANTEE: string;
export const PRICE_GRID_QUOTE_NOTE: string;
export const PRICE_GRID_REQUEST_NOTE: string;
export const priceGridGroups: readonly PriceGridGroup[];
export const priceGridPage: ServiceDocument;
export const priceGridScreens: readonly PriceGridScreen[];
export function priceGridAmount(price: number): string;
export function priceGridLinePrice(line: PriceGridLine): string;
export function validatePriceGrid(models?: readonly string[]): number;
