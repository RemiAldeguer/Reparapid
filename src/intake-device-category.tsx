import type {IntakeDeviceType} from './repair-intake-catalog';
import {DeviceCategoryIcon} from './intake-device-category-icon';
import './intake-device-category.css';

export const intakeCategoryCopy: Record<IntakeDeviceType, {singular: string; plural: string; heading: string; placeholder: string}> = {
  console: {singular: 'console', plural: 'consoles', heading: 'Quelle console réparer ?', placeholder: 'PS5, Switch, Xbox…'},
  smartphone: {singular: 'téléphone', plural: 'téléphones', heading: 'Quel téléphone réparer ?', placeholder: 'iPhone 16, Galaxy S24, Pixel…'},
  tablet: {singular: 'tablette', plural: 'tablettes', heading: 'Quelle tablette réparer ?', placeholder: 'iPad, Galaxy Tab, Lenovo Tab…'},
  accessory: {singular: 'accessoire', plural: 'accessoires', heading: 'Quel accessoire réparer ?', placeholder: 'DualSense, manette Xbox, Joy-Con…'},
};

/** Tabs are navigation only: the catalogue and the API keep phones and tablets apart. */
export type IntakeDeviceTab = 'console' | 'accessory' | 'mobile';
export const intakeDeviceTab = (type: IntakeDeviceType): IntakeDeviceTab => type === 'smartphone' || type === 'tablet' ? 'mobile' : type;
export const intakeTabCopy: Record<IntakeDeviceTab, {singular: string; plural: string; heading: string; placeholder: string}> = {
  console: intakeCategoryCopy.console,
  accessory: intakeCategoryCopy.accessory,
  mobile: {singular: 'appareil', plural: 'appareils', heading: 'Téléphone ou tablette à réparer ?', placeholder: 'iPhone, iPad, Galaxy, Pixel…'},
};
/** In the shared tab a brand's phones and tablets sit together; the custom choices close the list. */
export function byBrand<T extends {brand: string}>(items: readonly T[]): T[] {
  const brands = [...new Set(items.map(item => item.brand))].sort((a, b) => Number(a === 'Autre') - Number(b === 'Autre'));
  return brands.flatMap(brand => items.filter(item => item.brand === brand));
}

export function IntakeDeviceCategory({value, onChange, disabled = false}: {value: IntakeDeviceTab; onChange: (value: IntakeDeviceTab) => void; disabled?: boolean}) {
  return <div className="intake-device-categories" role="group" aria-label="Type d’appareil">
    <button type="button" aria-pressed={value === 'console'} onClick={() => onChange('console')} disabled={disabled}><DeviceCategoryIcon type="console"/><span>Console</span></button>
    <button type="button" aria-pressed={value === 'accessory'} onClick={() => onChange('accessory')} disabled={disabled}><DeviceCategoryIcon type="accessory"/><span>Accessoire</span></button>
    <button type="button" aria-pressed={value === 'mobile'} onClick={() => onChange('mobile')} disabled={disabled}><DeviceCategoryIcon type="mobile"/><span>Téléphone / Tablette</span></button>
  </div>;
}
