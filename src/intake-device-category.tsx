import type {IntakeDeviceType} from './repair-intake-catalog';
import './intake-device-category.css';

export const intakeCategoryCopy: Record<IntakeDeviceType, {singular: string; plural: string; heading: string; placeholder: string}> = {
  console: {singular: 'console', plural: 'consoles', heading: 'Quelle console réparer ?', placeholder: 'PS5, Switch, Xbox…'},
  smartphone: {singular: 'téléphone', plural: 'téléphones', heading: 'Quel téléphone réparer ?', placeholder: 'iPhone 16, Galaxy S24, Pixel…'},
  accessory: {singular: 'accessoire', plural: 'accessoires', heading: 'Quel accessoire réparer ?', placeholder: 'DualSense, manette Xbox, Joy-Con…'},
};

function DeviceCategoryIcon({type}: {type: IntakeDeviceType}) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {type === 'console' ? <><path d="M7 3.5h9l2 17H5z"/><path d="M10 3.5v17M12.5 8h2M4 20.5h16"/><circle cx="13.5" cy="17" r=".65" fill="currentColor" stroke="none"/></>
      : type === 'smartphone' ? <><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 5h4M10 18.5h4"/></>
        : <><path d="M7.5 7h9c2.3 0 3.5 1.6 4 3.8l1 5.2c.4 2.2-1.6 3.6-3.1 2.2L15.5 15h-7l-2.9 3.2c-1.5 1.4-3.5 0-3.1-2.2l1-5.2C4 8.6 5.2 7 7.5 7Z"/><path d="M7.5 10v4M5.5 12h4"/><circle cx="16" cy="10.5" r=".7" fill="currentColor" stroke="none"/><circle cx="18" cy="12.5" r=".7" fill="currentColor" stroke="none"/></>}
  </svg>;
}

export function IntakeDeviceCategory({value, onChange, disabled = false}: {value: IntakeDeviceType; onChange: (value: IntakeDeviceType) => void; disabled?: boolean}) {
  return <div className="intake-device-categories" role="group" aria-label="Type d’appareil">
    <button type="button" aria-pressed={value === 'console'} onClick={() => onChange('console')} disabled={disabled}><DeviceCategoryIcon type="console"/><span>Console</span></button>
    <button type="button" aria-pressed={value === 'smartphone'} onClick={() => onChange('smartphone')} disabled={disabled}><DeviceCategoryIcon type="smartphone"/><span>Téléphone</span></button>
    <button type="button" aria-pressed={value === 'accessory'} onClick={() => onChange('accessory')} disabled={disabled}><DeviceCategoryIcon type="accessory"/><span>Accessoire</span></button>
  </div>;
}
