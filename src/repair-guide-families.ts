import type {GuideDeviceType, RepairGuideFamily} from './repair-guides-types';
import {guideFamilyId as navigationFamilyId,guideFamilies as navigationFamilies} from './repair-guide-navigation.mjs';

export const guideFamilies: Readonly<Record<RepairGuideFamily,Readonly<{brand: string; label: string; deviceType: GuideDeviceType}>>> = navigationFamilies;
export const guideFamilyId = (family: RepairGuideFamily) => navigationFamilyId(family);
