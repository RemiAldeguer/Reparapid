import type {GuideDeviceType,RepairGuideFamily} from './repair-guides-types';
export const guideFamilies: Readonly<Record<RepairGuideFamily,Readonly<{brand: string; label: string; deviceType: GuideDeviceType}>>>;
export const guideMainId: 'rp-main';
export const guideSections: readonly Readonly<{id: string; label: string}>[];
export function guideFamilyId(family: RepairGuideFamily): string;
export function catalogGuideFamilies(collection?: 'consoles' | 'smartphones'): readonly RepairGuideFamily[];
export function guidePageAnchorIds(page: {readonly slug?: string; readonly collection?: 'consoles' | 'smartphones'}): string[];
