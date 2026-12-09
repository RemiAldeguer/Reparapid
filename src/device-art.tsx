import {IPhoneDrawing} from './iphone-art';
import {GalaxyDrawing} from './galaxy-art';
import {PixelDrawing} from './pixel-art';
import {MotoDrawing, XiaomiDrawing} from './xiaomi-motorola-art';

export {ControllerArt} from './controller-art';

function UnknownPhoneDrawing() {
  return <g transform="rotate(-5 160 110)">
    <rect x="113" y="21" width="95" height="180" rx="18" fill="#80909a" stroke="#616c78" strokeWidth="2"/>
    <rect x="110" y="18" width="95" height="180" rx="18" fill="#e1e6e9" stroke="#6b7784" strokeWidth="2"/>
    <rect x="116" y="24" width="83" height="168" rx="13" fill="#f3f5f6" stroke="#a9b5bc" strokeWidth="1.5"/>
    <path d="M149 31h17m-19 154h22" stroke="#929fa8" strokeWidth="3" strokeLinecap="round"/>
    <g fill="none" stroke="#74818f" strokeWidth="6.5" strokeLinecap="round">
      <path d="M145 99c0-17 27-19 27-2 0 11-15 12-15 23"/>
      <path d="M157 133h.1"/>
    </g>
  </g>;
}

const phoneDrawings = {
  'iPhone': IPhoneDrawing, 'Samsung Galaxy': GalaxyDrawing, 'Google Pixel': PixelDrawing,
  'Xiaomi': XiaomiDrawing, 'Motorola': MotoDrawing, 'Autre téléphone': UnknownPhoneDrawing,
};
type PhoneFamily = keyof typeof phoneDrawings;

/** Tablets share brands with phones, so they are recognised before any phone family. */
export const isTabletModel = (model: string): boolean => /\b(?:ipad|galaxy\s*tab|lenovo\s*tab|xiaomi\s*pad|redmi\s*pad|tablette)\b/i.test(model);

export function phoneArtFamily(brand: string, model: string): PhoneFamily | undefined {
  if (isTabletModel(model)) return undefined;
  if (/autre téléphone/i.test(model)) return 'Autre téléphone';
  if (/iphone/i.test(model) || brand === 'Apple') return 'iPhone';
  if (/galaxy/i.test(model) || brand === 'Samsung') return 'Samsung Galaxy';
  if (/pixel/i.test(model) || brand === 'Google') return 'Google Pixel';
  if (/\b(?:xiaomi|redmi|poco)\b/i.test(model) || brand === 'Xiaomi') return 'Xiaomi';
  if (/\b(?:motorola|moto\s*g\w*|edge\s+50)\b/i.test(model) || brand === 'Motorola') return 'Motorola';
}

type PhoneArtProps = {device: {family: string; model: string}; label?: string; className?: string};

export function PhoneArt({device, label, className = ''}: PhoneArtProps) {
  const Drawing = Object.hasOwn(phoneDrawings, device.family) ? phoneDrawings[device.family as PhoneFamily] : UnknownPhoneDrawing;
  return <svg className={`rp-console-svg guide-device-art${className ? ' ' + className : ''}`}
    width="320" height="220" viewBox="0 0 320 220" data-guide-device="smartphone"
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
    <Drawing model={device.family === 'iPhone' ? device.model : device.model.split('·')[0].trim()}/>
  </svg>;
}

type TabletArtProps = {device: {brand: string; model: string}; label?: string; className?: string};

export function TabletArt({device, label, className = ''}: TabletArtProps) {
  const apple = device.brand === 'Apple' || /ipad/i.test(device.model), unknown = /autre tablette/i.test(device.model);
  return <svg className={`rp-console-svg guide-device-art${className ? ' ' + className : ''}`}
    width="320" height="220" viewBox="0 0 320 220" data-guide-device="tablet"
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
    <g transform="rotate(-4 160 110)">
      <rect x="58" y="40" width="210" height="148" rx="16" fill="#80909a" stroke="#616c78" strokeWidth="2"/>
      <rect x="54" y="36" width="210" height="148" rx="16" fill={apple ? '#d9dde0' : '#3d4247'} stroke="#5e6872" strokeWidth="2"/>
      <rect x="64" y="46" width="190" height="128" rx="7" fill={unknown ? '#f3f5f6' : '#24313b'} stroke="#a9b5bc" strokeWidth="1.5"/>
      {unknown ? <g fill="none" stroke="#74818f" strokeWidth="6.5" strokeLinecap="round">
        <path d="M147 100c0-17 27-19 27-2 0 11-15 12-15 23"/>
        <path d="M159 134h.1"/>
      </g> : <>
        <path d="M76 160 150 58" stroke="#3f5262" strokeWidth="14" strokeLinecap="round"/>
        <path d="M106 166 180 64" stroke="#344654" strokeWidth="7" strokeLinecap="round"/>
      </>}
      <circle cx="159" cy="41" r="2" fill="#5e6872"/>
    </g>
  </svg>;
}
