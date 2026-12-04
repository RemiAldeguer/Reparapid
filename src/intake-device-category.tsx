import {Icon} from './ui';
import type {IntakeDeviceType} from './repair-intake-catalog';
import './intake-device-category.css';

export const intakeCategoryCopy: Record<IntakeDeviceType, {singular: string; plural: string; heading: string; placeholder: string}> = {
  console: {singular: 'console', plural: 'consoles', heading: 'Quelle console réparer ?', placeholder: 'PS5, Switch, Xbox…'},
  smartphone: {singular: 'téléphone', plural: 'téléphones', heading: 'Quel téléphone réparer ?', placeholder: 'iPhone 16, Galaxy S24, Pixel…'},
  accessory: {singular: 'accessoire', plural: 'accessoires', heading: 'Quel accessoire réparer ?', placeholder: 'DualSense, manette Xbox, Joy-Con…'},
};

export function IntakeDeviceCategory({value, onChange, disabled = false}: {value: IntakeDeviceType; onChange: (value: IntakeDeviceType) => void; disabled?: boolean}) {
  return <div className="intake-device-categories" role="group" aria-label="Type d’appareil">
    <button type="button" aria-pressed={value === 'console'} onClick={() => onChange('console')} disabled={disabled}><Icon name="gamepad" size={19}/><span>Console</span></button>
    <button type="button" aria-pressed={value === 'smartphone'} onClick={() => onChange('smartphone')} disabled={disabled}><Icon name="phone" size={19}/><span>Téléphone</span></button>
    <button type="button" aria-pressed={value === 'accessory'} onClick={() => onChange('accessory')} disabled={disabled}><Icon name="tools" size={19}/><span>Accessoire</span></button>
  </div>;
}
