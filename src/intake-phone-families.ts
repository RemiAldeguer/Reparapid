import {INTAKE_MODELS, INTAKE_MODEL_GROUPS, intakeDeviceType, intakeModelGroup, isCustomIntakeModel, type IntakeDeviceType} from './repair-intake-catalog.ts';

/** Phone families are navigation choices only, never model identifiers sent to the API. */
export const PHONE_FAMILIES = [
  {id: 'apple', label: 'iPhone', brand: 'Apple'},
  {id: 'samsung', label: 'Samsung', brand: 'Samsung'},
  {id: 'google', label: 'Google Pixel', brand: 'Google'},
  {id: 'xiaomi', label: 'Xiaomi', brand: 'Xiaomi'},
  {id: 'motorola', label: 'Motorola', brand: 'Motorola'},
  {id: 'other', label: 'Autre téléphone', brand: 'Autre'},
] as const;

export function phoneFamilyModels(familyId: string) {
  const family = PHONE_FAMILIES.find(item => item.id === familyId);
  return family ? INTAKE_MODELS.filter(item => intakeDeviceType(item) === 'smartphone' && item.brand === family.brand) : [];
}

export function resolveIntakeSelection(query: URLSearchParams) {
  const model = INTAKE_MODELS.find(item => item.id === query.get('modele'));
  const phoneFamily = PHONE_FAMILIES.find(item => model ? intakeDeviceType(model) === 'smartphone' && item.brand === model.brand : item.id === query.get('telephone'));
  const category: IntakeDeviceType = model ? intakeDeviceType(model) : phoneFamily ? 'smartphone' : 'console';
  const requestedBrand = query.get('marque');
  const brands = INTAKE_MODEL_GROUPS.filter(item => intakeDeviceType(item) === category).map(item => item.brand);
  return {
    category,
    modelId: model?.id || (phoneFamily?.id === 'other' ? 'other-phone' : ''),
    subModelId: model && intakeModelGroup(model.id)?.id !== model.id ? model.id : '',
    step: model ? isCustomIntakeModel(model.id) ? 0 : 1 : phoneFamily ? 1 : 0,
    brand: model?.brand || phoneFamily?.brand || (requestedBrand && brands.includes(requestedBrand) ? requestedBrand : 'Toutes'),
    phoneFamilyId: phoneFamily?.id || '',
  };
}
