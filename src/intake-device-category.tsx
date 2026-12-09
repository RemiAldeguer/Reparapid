import type {IntakeDeviceType} from './repair-intake-catalog';
import {DeviceCategoryIcon} from './intake-device-category-icon';
import './intake-device-category.css';

export const intakeCategoryCopy: Record<IntakeDeviceType, {singular: string; plural: string; heading: string; placeholder: string}> = {
  console: {singular: 'console', plural: 'consoles', heading: 'Quelle console réparer ?', placeholder: 'PS5, Switch, Xbox…'},
  smartphone: {singular: 'téléphone', plural: 'téléphones', heading: 'Quel téléphone réparer ?', placeholder: 'iPhone 16, Galaxy S24, Pixel…'},
  tablet: {singular: 'tablette', plural: 'tablettes', heading: 'Quelle tablette réparer ?', placeholder: 'iPad, Galaxy Tab, Lenovo Tab…'},
  accessory: {singular: 'accessoire', plural: 'accessoires', heading: 'Quel accessoire réparer ?', placeholder: 'DualSense, manette Xbox, Joy-Con…'},
};

export function IntakeDeviceCategory({value, onChange, disabled = false}: {value: IntakeDeviceType; onChange: (value: IntakeDeviceType) => void; disabled?: boolean}) {
  return <div className="intake-device-categories" role="group" aria-label="Type d’appareil">
    <button type="button" aria-pressed={value === 'console'} onClick={() => onChange('console')} disabled={disabled}><DeviceCategoryIcon type="console"/><span>Console</span></button>
    <button type="button" aria-pressed={value === 'smartphone'} onClick={() => onChange('smartphone')} disabled={disabled}><DeviceCategoryIcon type="smartphone"/><span>Téléphone</span></button>
    <button type="button" aria-pressed={value === 'tablet'} onClick={() => onChange('tablet')} disabled={disabled}><DeviceCategoryIcon type="tablet"/><span>Tablette</span></button>
    <button type="button" aria-pressed={value === 'accessory'} onClick={() => onChange('accessory')} disabled={disabled}><DeviceCategoryIcon type="accessory"/><span>Accessoire</span></button>
  </div>;
}
