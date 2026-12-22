import {useEffect, useRef, useState, type FormEvent} from 'react';
import {flushSync} from 'react-dom';
import {Icon} from './ui';
import {StorefrontShell, ShopConsoleArt} from './public-home';
import {clientApi, ClientApiError, type ClientSession, type IntakeShop} from './client-api';
import {INTAKE_MODELS, faultSuggestions, validateIntakeInput, type IntakeInput} from './repair-intake-domain';
import {createSessionEpoch, observeSessionPrivacy, type SessionTicket} from './session-privacy';
import {RepairPackageOffers, RepairPackageSummary} from './repair-package-display';
import {INTAKE_MODEL_GROUPS, intakeDeviceType, intakeModelGroup, isCustomIntakeModel, type IntakeDeviceType, type IntakeModelGroup} from './repair-intake-catalog';
import {IntakeSubmodel} from './repair-intake-submodel';
import {IntakeDeviceCategory, byBrand, intakeCategoryCopy, intakeDeviceTab, intakeTabCopy, type IntakeDeviceTab} from './intake-device-category';
import {PHONE_FAMILIES, phoneFamilyModels, resolveIntakeSelection} from './intake-phone-families';
import type {PublishedRepairPackage} from './domain';
import {faultPrice, gridChoice, type FaultPrice} from './intake-prices';
import {useFormSteps} from './form-steps';
import {IntakeHandoffChoice, IntakeNextStep} from './intake-handoff';
import {rememberHandoff, rememberShopProximity, shopProximity, shopProximityHint, type ShopProximity} from './shop-proximity';

// The address is still stored as one text; the form asks its parts separately
// so that the postal code is always given.
function postalAddress(fields: FormData) {
  const part = (name: string) => String(fields.get(name) || '').trim();
  if (!fields.has('street')) return '';
  return `${part('street')}\n${part('postalCode')} ${part('city')}`.trim();
}
import './repair-intake.css';

const modelName = (item: {id: string; brand: string; model: string}) => isCustomIntakeModel(item.id) || item.model.toLocaleLowerCase('fr').startsWith(item.brand.toLocaleLowerCase('fr')) ? item.model : `${item.brand} ${item.model}`;
const emptyDraft = (): IntakeInput => ({requestId: crypto.randomUUID(), modelId: '', customModel: '', selectedFaults: [], description: '', serial: '', accessories: ''});
const tabModels = (tab: IntakeDeviceTab) => {
  const models = INTAKE_MODEL_GROUPS.filter(item => intakeDeviceTab(intakeDeviceType(item)) === tab);
  return tab === 'mobile' ? byBrand(models) : models;
};
const intakeBrands = (tab: IntakeDeviceTab) => ['Toutes', ...new Set(tabModels(tab).map(item => item.brand))];
function initialSelection() {
  const query = new URLSearchParams(window.location.hash.split('?')[1]);
  return {...resolveIntakeSelection(query), grid: gridChoice(query)};
}
export function RepairIntake() {
  const [selection] = useState(initialSelection);
  const [draft, setDraft] = useState(() => ({...emptyDraft(), modelId: selection.modelId, description: selection.grid?.description || ''})), [step, setStep] = useState(selection.step);
  const [brand, setBrand] = useState(selection.brand);
  const [category, setCategory] = useState(() => intakeDeviceTab(selection.category));
  const [phoneFamilyId, setPhoneFamilyId] = useState(selection.phoneFamilyId);
  const [subModelId, setSubModelId] = useState(selection.subModelId);
  const [session, setSession] = useState<ClientSession | null>(null), [mode, setMode] = useState<'register' | 'login'>('register');
  const [shop, setShop] = useState<IntakeShop | null>(null), [shopError, setShopError] = useState('');
  const [repairPackages, setRepairPackages] = useState<PublishedRepairPackage[]>([]);
  const [proximity, setProximity] = useState<ShopProximity | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  // Contact details survive a return to the previous step; passwords never do.
  const contact = useRef<Record<string, string>>({});
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [epoch] = useState(createSessionEpoch);
  const mounted = useRef(false), sessionRef = useRef<ClientSession | null>(null), formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null), requestBusy = useRef(false), hidden = useRef(false);
  const current = (ticket: SessionTicket) => mounted.current && epoch.current(ticket);
  const chosen = INTAKE_MODELS.find(item => item.id === draft.modelId);
  const phoneFamily = PHONE_FAMILIES.find(item => item.id === phoneFamilyId);
  // The tab says where to look; the device chosen in it says what the texts are about.
  const deviceType = chosen ? intakeDeviceType(chosen) : phoneFamily ? 'smartphone' : undefined;
  const tabCopy = intakeTabCopy[category];
  const categoryCopy = deviceType ? intakeCategoryCopy[deviceType] : tabCopy;
  const stepCopy = step === 0 ? tabCopy : categoryCopy;
  const group = intakeModelGroup(draft.modelId);
  const matchingPackages = repairPackages.filter(item => item.modelId === draft.modelId && draft.selectedFaults.includes(item.fault));
  const exactVersion = !!subModelId || !group || group.modelIds.length < 2;
  // A package set by the shop for this fault replaces the grid price.
  const priceOf = (fault: string): FaultPrice | null => repairPackages.some(item => item.modelId === draft.modelId && item.fault === fault) ? null : faultPrice(draft.modelId, fault, exactVersion);
  const gridPrices = draft.selectedFaults.map(priceOf).filter(item => item !== null);
  const wanted = selection.grid && group?.modelIds.includes(selection.grid.modelId) && draft.description.includes(selection.grid.description) ? selection.grid : null;
  const moveTo = useFormSteps(selection.step, next => {
    setError(''); setNotice('');
    // A cleared or incomplete request cannot be resumed further than its first gap.
    let reachable = next;
    if (reachable > 1) try {validateIntakeInput(draft);} catch {reachable = 1;}
    if (reachable > 0 && !draft.modelId && !phoneFamilyId) reachable = 0;
    setStep(reachable);
  });
  const modelLabel = chosen ? isCustomIntakeModel(chosen.id) ? draft.customModel || modelName(chosen) : modelName(subModelId ? chosen : group || chosen) : 'Votre appareil';
  function keepContact(event: FormEvent<HTMLFormElement>) {const input = event.target as HTMLInputElement; if (input.type !== 'password' && input.type !== 'radio' && input.name && input.name !== 'password') contact.current[input.name] = input.value;}
  function clearPrivate() {contact.current = {}; setShowPassword(false); sessionRef.current = null; setSession(null); formRef.current?.reset(); setDraft(emptyDraft()); setSubModelId(''); setPhoneFamilyId(''); setStep(0); setError(''); setBusy(false); requestBusy.current = false;}
  async function checkSession() {
    const ticket = epoch.capture();
    try {const value = await clientApi<ClientSession>('/api/client/repair-intake/session', {signal: ticket.signal, rootWorkshop: true}); if (current(ticket)) {sessionRef.current = value; setSession(value);}}
    catch (failure) {if (current(ticket) && failure instanceof ClientApiError && failure.status === 401) {sessionRef.current = null; setSession(null);}}
  }
  async function loadShop() {
    const ticket = epoch.capture(); setShopError('');
    try {const value = await clientApi<{shop: IntakeShop; repairPackages: PublishedRepairPackage[]}>('/api/public/repair-intake', {signal: ticket.signal, rootWorkshop: true}); if (current(ticket)) {setShop(value.shop); setRepairPackages(value.repairPackages || []);}}
    catch (failure) {if (current(ticket)) setShopError(failure instanceof Error ? failure.message : 'Les informations de l’atelier sont indisponibles.');}
  }
  useEffect(() => {
    document.title = 'Demander une réparation · RépaRapid'; mounted.current = true; void checkSession(); void loadShop();
    const stop = observeSessionPrivacy({
      onPageHide: () => {hidden.current = true; epoch.advance(); flushSync(clearPrivate);},
      onRestore: () => {hidden.current = false; void checkSession(); void loadShop();},
      onVisible: () => {hidden.current = false; void checkSession(); if (!shop) void loadShop();},
      onBackground: () => {hidden.current = true; epoch.advance(); formRef.current?.querySelectorAll<HTMLInputElement>('input[name="password"]').forEach(input => {input.value = '';}); setShowPassword(false); requestBusy.current = false; setBusy(false);},
    });
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('clinique-client-auth') : null;
    if (channel) channel.onmessage = event => {if (event.data?.type === 'logout') {epoch.advance(); flushSync(clearPrivate); setNotice('Vous êtes déconnecté.');} else if (event.data?.type === 'changed') {epoch.advance(); void checkSession();}};
    return () => {mounted.current = false; epoch.advance(); stop(); channel?.close(); sessionRef.current = null; formRef.current?.reset();};
  }, []);
  useEffect(() => {headingRef.current?.focus();}, [step]);
  useEffect(() => {
    if (!session) return;
    const expiry = setTimeout(() => {epoch.advance(); sessionRef.current = null; setSession(null); formRef.current?.reset(); setNotice('Votre session a expiré. Connectez-vous pour envoyer votre demande.');}, Math.max(0, session.expiresAt - Date.now()));
    const interval = setInterval(() => {if (!hidden.current && !requestBusy.current) void checkSession();}, 60000);
    return () => {clearTimeout(expiry); clearInterval(interval);};
  }, [session?.expiresAt]);
  function go(next: number) {
    setError(''); setNotice('');
    if (next > 0 && (!chosen || (isCustomIntakeModel(draft.modelId) && !draft.customModel.trim()))) {setError(`Choisissez le modèle de votre ${categoryCopy.singular}.`); return;}
    if (next > 1) {try {validateIntakeInput(draft);} catch (failure) {setError(failure instanceof Error ? failure.message : 'Précisez la panne de votre appareil.'); return;}}
    moveTo(next);
  }
  function selectGeneralModel(item: IntakeModelGroup, advance = false) {
    setPhoneFamilyId(intakeDeviceType(item) === 'smartphone' ? PHONE_FAMILIES.find(family => family.brand === item.brand)?.id || '' : '');
    if (group?.id !== item.id) {
      setSubModelId('');
      setDraft(value => ({...value, modelId: item.id, customModel: '', selectedFaults: []}));
    }
    setError(''); setNotice('');
    if (advance && !isCustomIntakeModel(item.id)) moveTo(1);
  }
  function chooseCategory(value: IntakeDeviceTab) {
    if (value === category) return;
    setCategory(value); setBrand('Toutes'); setSubModelId(''); setPhoneFamilyId('');
    setDraft(current => ({...current, modelId: '', customModel: '', selectedFaults: [], description: '', serial: '', accessories: ''}));
    setError(''); setNotice('');
  }
  function choosePhoneModel(modelId: string) {
    if (modelId && modelId !== 'other-phone' && !phoneFamilyModels(phoneFamilyId).some(item => item.id === modelId)) return;
    setSubModelId('');
    setDraft(current => ({...current, modelId, customModel: '', selectedFaults: []}));
    setError(''); setNotice('');
  }
  function chooseSubmodel(value: string) {
    if (!group) return;
    const modelId = value || group.id;
    const allowed = faultSuggestions(modelId);
    setSubModelId(value);
    setDraft(current => ({...current, modelId, selectedFaults: current.selectedFaults.filter(fault => allowed.includes(fault))}));
    setError(''); setNotice('');
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (requestBusy.current || !shop) return;
    const form = event.currentTarget, fields = new FormData(form);
    let intake: IntakeInput; try {intake = validateIntakeInput(draft);} catch (failure) {setError(failure instanceof Error ? failure.message : 'Demande invalide.'); return;}
    const password = String(fields.get('password') || '');
    if (!intake.handoff) {setError('Choisissez le dépôt au magasin ou l’envoi par colis.'); return;}
    const ticket = epoch.capture(); requestBusy.current = true; setBusy(true); setError(''); setNotice('');
    form.querySelectorAll<HTMLInputElement>('input[name="password"]').forEach(input => {input.value = '';}); setShowPassword(false);
    try {
      let result: {repairId: string; repairCode: string};
      let customerSession = sessionRef.current;
      if (!customerSession && mode === 'register') {
        const value = await clientApi<{session: ClientSession; repairId: string; repairCode: string}>('/api/public/repair-intake/register', {method: 'POST', rootWorkshop: true, body: {customer: {name: String(fields.get('name') || '').trim(), email: String(fields.get('email') || '').trim(), phone: String(fields.get('phone') || '').trim(), address: postalAddress(fields)}, password, intake}, signal: ticket.signal});
        customerSession = value.session; result = value;
      } else {
        if (!customerSession) {
          customerSession = await clientApi<ClientSession>('/api/client/auth/login', {method: 'POST', rootWorkshop: true, body: {email: String(fields.get('email') || '').trim(), password}, signal: ticket.signal});
          if (!current(ticket)) return; sessionRef.current = customerSession; setSession(customerSession);
        }
        result = await clientApi<{repairId: string; repairCode: string}>('/api/client/repair-intake', {method: 'POST', rootWorkshop: true, body: {intake}, csrfToken: customerSession.csrfToken, signal: ticket.signal});
      }
      if (!current(ticket)) return;
      if (intake.handoff === 'parcel') rememberShopProximity(result.repairId, proximity);
      rememberHandoff(result.repairId, intake.handoff!);
      sessionRef.current = customerSession; setSession(customerSession); form.reset(); contact.current = {};
      if ('BroadcastChannel' in window) {const channel = new BroadcastChannel('clinique-client-auth'); channel.postMessage({type: 'changed'}); channel.close();}
      // The public store has one recipient. A tenant query must not redirect this new order into another atelier.
      window.location.replace(`${window.location.pathname}#/espace-client?demande=${encodeURIComponent(result.repairId)}`);
    } catch (failure) {
      if (!current(ticket)) return;
      if (failure instanceof ClientApiError && failure.status === 401) {sessionRef.current = null; setSession(null);}
      setError(failure instanceof Error ? failure.message : 'Votre demande n’a pas pu être enregistrée. Réessayez.');
    } finally {if (current(ticket)) {requestBusy.current = false; setBusy(false);}}
  }
  const brands = intakeBrands(category);
  const categoryModels = tabModels(category);
  const shownModels = categoryModels.filter(item => brand === 'Toutes' || item.brand === brand);
  const phoneOptions = [...phoneFamilyModels(phoneFamilyId), ...INTAKE_MODELS.filter(item => item.id === 'other-phone' && phoneFamilyId !== 'other')];
  return <StorefrontShell compact><main className="ri-main rp-shell" id="rp-main" tabIndex={-1}><a className="rp-text-link ri-back-home" href="#/accueil"><Icon name="back" size={16}/>Retour à l’accueil</a><div className="ri-heading"><span className="rp-eyebrow">VOTRE DEMANDE DE RÉPARATION</span><h1>{category === 'console' ? 'On remet votre console en jeu.' : `On remet votre ${stepCopy.singular} en état.`}</h1><p>Déposez votre appareil au magasin ou envoyez-le par colis. L’atelier confirme le diagnostic, gratuit, et le montant avant toute réparation.</p></div><ol className="ri-progress" aria-label="Étapes du formulaire">{[`Votre ${stepCopy.singular}`, 'La panne', 'Dépôt et compte'].map((label, index) => <li key={label} className={index === step ? 'current' : index < step ? 'past' : ''} aria-current={index === step ? 'step' : undefined}><span>{index < step ? <Icon name="check" size={15}/> : index + 1}</span>{label}</li>)}</ol><div className="ri-layout"><section className="ri-form-card" aria-busy={busy}><h2 ref={headingRef} tabIndex={-1}>{step === 0 ? tabCopy.heading : step === 1 ? 'Qu’est-ce qui ne fonctionne plus ?' : session ? 'Votre demande est prête.' : 'Retrouvez votre demande dans votre compte.'}</h2>{step === 0 ? <><IntakeDeviceCategory value={category} onChange={chooseCategory} disabled={busy}/><p className="ri-intro">Choisissez votre {tabCopy.singular} pour passer à la panne. Vous pourrez préciser sa version à l’étape suivante, si elle est proposée.</p><div className="ri-brands" role="group" aria-label="Filtrer les modèles par marque">{brands.map(item => <button type="button" key={item} aria-pressed={brand === item} onClick={() => setBrand(item)}>{item}</button>)}</div><fieldset className="ri-models"><legend className="sr-only">Modèle de {tabCopy.singular}</legend>{shownModels.map(item => <label className={`ri-model ${group?.id === item.id ? 'selected' : ''}`} key={item.id}><input type="radio" name="model" aria-label={modelName(item)} value={item.id} checked={group?.id === item.id} onChange={() => selectGeneralModel(item)} onClick={event => {if(event.detail > 0)selectGeneralModel(item, true);}} onKeyDown={event => {if(event.key === 'Enter' || event.key === ' '){event.preventDefault();selectGeneralModel(item, true);}}}/><span className="ri-model-art" aria-hidden="true"><ShopConsoleArt item={item}/></span><span className="ri-model-name"><small>{item.brand}</small><strong>{item.model}</strong></span><span className="ri-radio-dot"/></label>)}</fieldset>{isCustomIntakeModel(draft.modelId) && <label className="ri-field"><span>Marque et modèle de votre {categoryCopy.singular}</span><input type="text" required maxLength={120} value={draft.customModel} onChange={event => setDraft({...draft, customModel: event.target.value})} placeholder={categoryCopy.placeholder}/></label>}<div className="ri-actions"><button className="rp-button rp-primary" type="button" onClick={() => go(1)}>Décrire la panne<Icon name="arrow" size={18}/></button></div></> : step === 1 ? <form onSubmit={event => {event.preventDefault(); go(2);}}>{deviceType === 'smartphone' && <><label className="ri-field"><span>Modèle de votre téléphone <small>Requis</small></span><select value={draft.modelId} required onChange={event => choosePhoneModel(event.target.value)}><option value="">Choisissez votre modèle{phoneFamily && phoneFamily.id !== 'other' ? ` ${phoneFamily.label}` : ''}</option>{phoneOptions.map(item => <option value={item.id} key={item.id}>{item.model}</option>)}</select></label>{draft.modelId === 'other-phone' && <label className="ri-field"><span>Marque et modèle de votre téléphone</span><input type="text" required maxLength={120} value={draft.customModel} onChange={event => setDraft({...draft, customModel: event.target.value})} placeholder="Ex. Nokia XR21"/></label>}</>}{wanted && <p className="ri-grid-choice"><Icon name="euro" size={18}/><span>Votre choix dans la grille : <strong>{wanted.label}</strong> · {wanted.price} TTC. Vous pouvez aussi signaler d’autres pannes.</span></p>}<p className="ri-intro">{chosen ? `Sélectionnez les symptômes observés sur votre ${modelLabel}. Vous pouvez en choisir plusieurs.` : 'Choisissez le modèle exact de votre téléphone pour afficher les pannes proposées.'}</p>{chosen && <fieldset className="ri-faults"><legend>Pannes courantes</legend>{faultSuggestions(draft.modelId).map(fault => {const price = priceOf(fault); return <label key={fault} className={draft.selectedFaults.includes(fault) ? 'selected' : ''}><input type="checkbox" checked={draft.selectedFaults.includes(fault)} onChange={event => setDraft({...draft, selectedFaults: event.target.checked ? [...draft.selectedFaults, fault] : draft.selectedFaults.filter(value => value !== fault)})}/><span>{fault}{price && <small className="ri-fault-price">{price.price}</small>}</span></label>;})}</fieldset>}{chosen && faultSuggestions(draft.modelId).some(priceOf) && <p className="ri-price-note">Prix TTC de notre <a href="/grille-tarifaire/" target="_blank" rel="noopener noreferrer">grille tarifaire</a> pour l’intervention la plus courante, à confirmer après le diagnostic gratuit.</p>}<RepairPackageOffers packages={matchingPackages}/>{group && <IntakeSubmodel group={group} value={subModelId} onChange={chooseSubmodel}/>}<label className="ri-field"><span>Décrivez le problème <small>{draft.selectedFaults.length ? 'Facultatif' : 'Requis si aucune panne sélectionnée'}</small></span><textarea maxLength={3000} rows={4} value={draft.description} onChange={event => setDraft({...draft, description: event.target.value})} placeholder="Depuis quand ? Dans quelles circonstances ? Votre appareil a-t-il déjà été ouvert ?"/></label><details className="ri-optional" open={draft.serial ? true : undefined}><summary>Ajouter le numéro de série <small>Facultatif</small></summary><label className="ri-field"><span className="sr-only">Numéro de série</span><input maxLength={100} value={draft.serial} onChange={event => setDraft({...draft, serial: event.target.value})} placeholder="Inscrit sur l’appareil"/></label></details><p className="ri-hint"><Icon name="info" size={15}/>Ces informations décrivent les symptômes. Elles ne remplacent pas le diagnostic.</p><div className="ri-actions"><button className="rp-text-link" type="button" onClick={() => go(0)}><Icon name="back" size={16}/>Modifier le modèle</button><button className="rp-button rp-primary" type="submit">Continuer<Icon name="arrow" size={18}/></button></div></form> : <form ref={formRef} onSubmit={event => void submit(event)} onInput={keepContact}><fieldset disabled={busy}><IntakeHandoffChoice value={draft.handoff} onChange={handoff => setDraft(value => ({...value, handoff}))}/>{session ? <div className="ri-connected"><span><Icon name="user" size={25}/></span><div><strong>{session.user.name}</strong><p>{session.user.email}</p><small>La demande sera ajoutée à votre espace client RépaRapid.</small></div></div> : <><div className="ri-account-tabs" role="group" aria-label="Accès à votre compte"><button type="button" aria-pressed={mode === 'register'} onClick={() => {setMode('register'); setError('');}}>Créer mon compte</button><button type="button" aria-pressed={mode === 'login'} onClick={() => {setMode('login'); setError('');}}>J’ai déjà un compte</button></div><p className="ri-intro">{mode === 'register' ? 'Votre compte vous donne votre numéro de dossier et le suivi de la réparation.' : 'Connectez-vous à votre compte client RépaRapid pour ajouter cette demande.'}</p><div className="ri-field-grid">{mode === 'register' && <label className="ri-field ri-wide"><span>Prénom et nom</span><input name="name" defaultValue={contact.current.name} required minLength={2} maxLength={120} autoComplete="name" placeholder="Votre nom complet"/></label>}<label className={`ri-field ${mode === 'login' ? 'ri-wide' : ''}`}><span>Adresse e-mail</span><input name="email" defaultValue={contact.current.email} required type="email" maxLength={254} autoComplete="username" placeholder="vous@exemple.fr"/></label>{mode === 'register' && <><label className="ri-field"><span>Téléphone</span><input name="phone" defaultValue={contact.current.phone} type="tel" required maxLength={50} autoComplete="tel" placeholder="06 00 00 00 00"/></label>{draft.handoff === 'parcel' && <><label className="ri-field ri-wide"><span>Adresse</span><input name="street" defaultValue={contact.current.street} required maxLength={300} autoComplete="address-line1" placeholder="N° et rue, complément éventuel"/></label><label className="ri-field"><span>Code postal</span><input name="postalCode" defaultValue={contact.current.postalCode} required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" placeholder="94270" title="Code postal à 5 chiffres" aria-describedby={proximity ? 'ri-proximity-hint' : undefined} onChange={event => setProximity(shopProximity(event.currentTarget.value))}/></label><label className="ri-field"><span>Ville</span><input name="city" defaultValue={contact.current.city} required maxLength={120} autoComplete="address-level2" placeholder="Le Kremlin-Bicêtre"/></label>{proximity && <p className="ri-proximity ri-wide" id="ri-proximity-hint" role="status"><Icon name="location" size={17}/>{shopProximityHint(proximity)}</p>}</>}</>}<div className="ri-field ri-wide"><label htmlFor="ri-password">Mot de passe</label><div className="ri-password"><input id="ri-password" type={showPassword ? 'text' : 'password'} name="password" required minLength={mode === 'register' ? 12 : undefined} maxLength={128} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false} aria-describedby={mode === 'register' ? 'ri-password-hint' : undefined}/><button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Masquer' : 'Afficher'}</button></div></div></div>{mode === 'register' ? <p className="ri-hint" id="ri-password-hint">12 caractères au moins. Trois ou quatre mots suffisent.</p> : <p className="ri-hint"><a href="#/espace-client?motdepasse=oublie" target="_blank" rel="noopener noreferrer">Mot de passe oublié ?</a></p>}</>}<p className="ri-legal-information">RépaRapid est le service de Maxxi Games, exploité par VESTY GAMES 3. Consultez les <a href="#/cgu" target="_blank" rel="noopener noreferrer">CGU</a> et les <a href="#/cgv" target="_blank" rel="noopener noreferrer">CGV</a>. Cette demande ne commande pas encore une réparation payante : votre accord sur le devis sera demandé après le diagnostic.</p><IntakeNextStep handoff={draft.handoff}/><p className="ri-privacy-note"><Icon name="shield" size={15}/>Vos coordonnées sont utilisées pour gérer votre dossier de réparation.</p><div className="ri-actions"><button className="rp-text-link" type="button" onClick={() => go(1)}><Icon name="back" size={16}/>Revoir la panne</button><button type="submit" className="rp-button rp-primary" disabled={busy || !shop}>{busy ? 'Enregistrement…' : session || mode === 'login' ? 'Enregistrer ma demande' : 'Créer mon compte et ma demande'}{!busy && <Icon name="arrow" size={17}/>}</button></div></fieldset></form>}{notice && <p className="ri-notice" role="status">{notice}</p>}{error && <p className="ri-error" role="alert"><Icon name="alert" size={17}/>{error}</p>}{shopError && <p className="ri-error" role="alert">{shopError}<button type="button" onClick={() => void loadShop()}>Réessayer</button></p>}</section><aside className="ri-summary" aria-label="Récapitulatif de votre demande"><span className="rp-eyebrow">VOTRE DOSSIER</span><div className="ri-summary-art" aria-hidden="true"><ShopConsoleArt item={chosen || (phoneFamily ? {brand: phoneFamily.brand, model: phoneFamily.label} : categoryModels[0]) || {brand: 'Nintendo', model: 'Nintendo Switch'}}/></div><h3>{chosen ? modelLabel : phoneFamily?.label || 'Votre prochaine réparation'}</h3>{draft.selectedFaults.length > 0 && <ul>{draft.selectedFaults.map(fault => <li key={fault}><Icon name="check" size={13}/>{fault}</li>)}</ul>}{draft.description && <p className="ri-summary-description">{draft.description}</p>}{(wanted || gridPrices.length > 0) && !matchingPackages.length ? <div className="ri-summary-price"><span>Repères de la grille, à confirmer après diagnostic</span><ul className="ri-package-summary-list">{wanted && <li><span>{wanted.label}</span><b>{wanted.price}</b></li>}{gridPrices.map(item => <li key={item.fault}><span>{item.label}</span><b>{item.price}</b></li>)}</ul></div> : <RepairPackageSummary packages={matchingPackages} faultCount={draft.selectedFaults.length}/>}<div className="ri-destination"><Icon name="location" size={20}/><div><span>VOTRE ATELIER</span><strong>{shop?.shopName || 'RépaRapid · Maxxi Games'}</strong><p>{shop?.city || 'Le Kremlin-Bicêtre'}</p></div></div><p className="ri-summary-footnote">Aucun paiement n’est demandé dans ce formulaire.</p></aside></div></main></StorefrontShell>;
}
