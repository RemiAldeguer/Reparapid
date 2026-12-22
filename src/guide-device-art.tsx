import {PhoneArt, ControllerArt} from './device-art';
import {ShopConsoleArt} from './shop-console-art';
import {guideFamilies} from './repair-guide-families';
import type {RepairGuide} from './repair-guides-types';

type Device = Pick<RepairGuide, 'family' | 'model' | 'deviceType'>;
export function GuideDeviceArt({device, label, eager}: {device: Device; label?: string; eager?: boolean}) {
  if (guideFamilies[device.family].deviceType === 'smartphone') return <PhoneArt device={device} label={label}/>;
  if (/joy.con|dualshock|dualsense|controller|manette|wii remote/i.test(device.model)) return <ControllerArt device={device} label={label}/>;
  return <ShopConsoleArt item={{brand:guideFamilies[device.family].brand,model:device.model}} label={label} eager={eager}/>;
}
