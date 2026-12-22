import {ShopConsoleArt} from './shop-console-art';
import {guideFamilies} from './repair-guide-families';
import type {RepairGuide} from './repair-guides-types';

type Device = Pick<RepairGuide, 'family' | 'model' | 'deviceType'>;
export function GuideDeviceArt({device, label, eager}: {device: Device; label?: string; eager?: boolean}) {
  return <ShopConsoleArt item={{brand: guideFamilies[device.family].brand, model: device.model}} label={label} eager={eager}/>;
}
