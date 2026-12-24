/// <reference types="vite/client" />
import {useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject} from 'react';
import {Icon} from './ui';
import type {IntakeDeviceTab} from './intake-device-category';
import sonyLogo from './assets/console-brands/sony.svg?inline';
import nintendoLogo from './assets/console-brands/nintendo.svg?inline';
import microsoftLogo from './assets/console-brands/microsoft.png?inline';
import segaLogo from './assets/console-brands/sega.svg?inline';
import './home-console-select.css';

// Official marks: https://sonyinteractive.com/en/ (header SVG, black rendition),
// https://www.nintendo.com/en-gb/ (header SVG, Nintendo red),
// https://www.sega.co.jp/common/images/logo-sega.svg and Microsoft header image:
// https://img-prod-cms-rt-microsoft-com.akamaized.net/cms/api/am/imageFileData/RE1Mu3b?ver=5c31
// Inlined by Vite: no external image request is needed.
const brandLogos: Record<string, string> = {Sony: sonyLogo, Nintendo: nintendoLogo, Microsoft: microsoftLogo, Sega: segaLogo};
export function ConsoleBrandLogo({brand}: {brand: string}) {
  const src = brandLogos[brand];
  return src ? <img src={src} alt="" draggable={false}/> : <Icon name="gamepad" size={28}/>;
}

export type HomeConsoleChoice = {value: string; label: string; searchLabel?: string; visual: ReactNode};
type Props = {
  label?: string; placeholder?: string; deviceType?: IntakeDeviceTab; searchable?: boolean; value: string; options: HomeConsoleChoice[];
  onChange: (value: string) => void; inputRef: RefObject<HTMLInputElement | null>;
  onConfirm?: (value: string) => void;
  disabled?: boolean; descriptionId?: string;
};

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g, ' ').trim();
}

/** A visible, searchable group of native radios; typing never chooses a console.
 *  With `searchable` off, the list is shown whole, without the search field. */
export function ConsolePickerSearch({label = 'Votre console', placeholder = 'PS5, Switch, Xbox…', deviceType = 'console', searchable = true, value, options, onChange, onConfirm, inputRef, disabled = false, descriptionId}: Props) {
  const wordsFor = {console:{search:'Rechercher une console',none:'Aucune console trouvée',one:'console proposée',many:'consoles proposées',all:'Voir toutes les consoles',selected:'Console sélectionnée',change:'Changer de console'},mobile:{search:'Rechercher un téléphone ou une tablette',none:'Aucun appareil trouvé',one:'appareil proposé',many:'appareils proposés',all:'Voir tous les appareils',selected:'Appareil sélectionné',change:'Changer d’appareil'},accessory:{search:'Rechercher un accessoire',none:'Aucun accessoire trouvé',one:'accessoire proposé',many:'accessoires proposés',all:'Voir tous les accessoires',selected:'Accessoire sélectionné',change:'Changer d’accessoire'}}[deviceType];
  const id = useId(), groupRef = useRef<HTMLFieldSetElement>(null);
  const browsingWithArrows = useRef(false);
  const [query, setQuery] = useState('');
  const words = normalizeSearch(query).split(' ').filter(Boolean);
  const filtered = options.filter(option => {
    const searchable = normalizeSearch(`${option.label} ${option.searchLabel || ''} ${option.value}`);
    const searchableWords = searchable.split(' ');
    const compact = searchable.replace(/ /g, '');
    return words.every(word => /^[a-z]$/.test(word) ? searchableWords.includes(word) : searchable.includes(word) || compact.includes(word));
  });
  const selected = options.find(option => option.value === value);
  const others = options.filter(option => ['other', 'other-phone', 'other-tablet', 'other-accessory'].includes(option.value));
  const searchId = `${id}-search`, countId = `${id}-count`;
  function clearSearch() {setQuery(''); (inputRef.current || groupRef.current?.querySelector<HTMLInputElement>('input[type="radio"]'))?.focus({preventScroll: true});}
  function changeConsole() {onChange(''); clearSearch();}
  function searchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const selectedRadio = groupRef.current?.querySelector<HTMLInputElement>('input:checked');
      const firstRadio = groupRef.current?.querySelector<HTMLInputElement>('input[type="radio"]');
      (selectedRadio || firstRadio)?.focus();
    }
    if (event.key === 'Escape' && query) {event.preventDefault(); clearSearch();}
  }
  return <div className="console-picker-search" data-device-type={deviceType}>
    {searchable && <><label className="console-picker-search-label" htmlFor={searchId}>{wordsFor.search}</label>
    <div className="console-picker-search-field">
      <Icon name="search" size={21}/>
      <input ref={inputRef} id={searchId} type="search" value={query} maxLength={80}
        placeholder={placeholder} autoComplete="off" spellCheck={false} disabled={disabled}
        aria-describedby={descriptionId}
        onChange={event => setQuery(event.target.value)} onKeyDown={searchKeyDown}/>
      {query && <button type="button" className="console-picker-clear" onClick={clearSearch} disabled={disabled} aria-label="Effacer la recherche"><Icon name="close" size={18}/></button>}
    </div></>}
    <fieldset ref={groupRef} className="console-picker-group" disabled={disabled} aria-describedby={descriptionId}>
      <legend>{label}</legend>
      <p id={countId} className="console-picker-count" data-empty={filtered.length === 0 || undefined} role="status" aria-live="polite" aria-atomic="true">{filtered.length === 0 ? wordsFor.none : `${filtered.length} ${filtered.length > 1 ? wordsFor.many : wordsFor.one}`}</p>
      {filtered.length > 0 ? <div className="console-picker-options" aria-describedby={countId}>
        {filtered.map(option => <label key={option.value} className={`console-picker-option${value === option.value ? ' is-selected' : ''}`}>
          <input type="radio" name={`${id}-console`} value={option.value} checked={value === option.value}
            onChange={() => onChange(option.value)}
            onClick={event => {if (event.detail > 0 || !browsingWithArrows.current) onConfirm?.(option.value);}}
            onKeyDown={event => {
              // Native arrow navigation and assistive activation can both emit a zero-detail click.
              browsingWithArrows.current = event.key.startsWith('Arrow');
              if (onConfirm && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault(); onChange(option.value); onConfirm(option.value);
              }
            }}
            onKeyUp={() => {browsingWithArrows.current = false;}}/>
          <span className="console-picker-option-visual" aria-hidden="true">{option.visual}</span>
          <span className="console-picker-option-label">{option.label}</span>
        </label>)}
      </div> : <div className="console-picker-empty">
        <p>Aucun modèle ne correspond à « {query.trim()} ».</p>
        <p>Essayez un autre nom ou renseignez votre modèle à l’étape suivante.</p>
        <div><button type="button" onClick={clearSearch}>{wordsFor.all}</button>
          {others.map(other => <button type="button" key={other.value} onClick={() => {onChange(other.value); clearSearch(); onConfirm?.(other.value);}}>{other.label}</button>)}
        </div>
      </div>}
    </fieldset>
    {selected && <div className="console-picker-selection">
      <span className="console-picker-selection-mark" aria-hidden="true"><Icon name="check" size={17}/></span>
      <span aria-live="polite" aria-atomic="true"><small>{wordsFor.selected}</small><strong>{selected.label}</strong></span>
      <button type="button" onClick={changeConsole} disabled={disabled} aria-label={wordsFor.change}>Changer</button>
    </div>}
  </div>;
}
