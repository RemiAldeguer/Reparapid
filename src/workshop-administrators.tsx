import React, {useEffect, useRef, useState} from 'react';
import {api} from './api';
import {Field, Icon, Modal, Panel} from './ui';
import './workshop-administrators.css';

export type WorkshopAdministrator = {
  id: string; name: string; email: string; enabled: boolean; isPrincipal: boolean;
  createdAt: number | null; updatedAt: number | null;
};
type Action = {kind: 'create'} | {kind: 'status' | 'password'; target: WorkshopAdministrator};
type Directory = {administrators: WorkshopAdministrator[]; limit: number};
const endpoint = '/api/admin/administrators';
const protectedAccount = (account: WorkshopAdministrator) => account.isPrincipal || account.id === 'principal';

// Form validation and the outbound DTO are kept together; confirmation never leaves the browser.
export function administratorMutation(action: Action, fields: FormData) {
  const text = (name: string) => {const value = fields.get(name); return typeof value === 'string' ? value : '';};
  const currentPassword = text('currentPassword');
  if (!currentPassword || currentPassword.length > 128) throw Error('Saisissez votre mot de passe actuel pour confirmer.');
  if (action.kind !== 'create' && protectedAccount(action.target)) throw Error('Le compte principal se modifie depuis la section Compte administrateur.');
  if (action.kind === 'status') return {url: endpoint + '/' + encodeURIComponent(action.target.id), method: 'PUT', body: {enabled: !action.target.enabled, currentPassword}};
  const password = text(action.kind === 'create' ? 'password' : 'newPassword');
  if (password.length < 15 || password.length > 128) throw Error('La phrase de passe doit contenir 15 à 128 caractères.');
  if (password !== text('confirmation')) throw Error('Les mots de passe ne correspondent pas.');
  if (action.kind === 'password') return {url: endpoint + '/' + encodeURIComponent(action.target.id) + '/password', method: 'POST', body: {newPassword: password, currentPassword}};
  const name = text('name').trim(), email = text('email').trim();
  if (!name || name.length > 80 || /[\u0000-\u001f\u007f-\u009f]/.test(name)) throw Error('Indiquez un nom de 1 à 80 caractères, sans caractère de contrôle.');
  if (!email || email.length > 254) throw Error('Indiquez une adresse e-mail valide.');
  return {url: endpoint, method: 'POST', body: {name, email, password, currentPassword}};
}

export function AdministratorsList({administrators, disabled = false, onAction}: {
  administrators: WorkshopAdministrator[]; disabled?: boolean; onAction: (action: Action) => void;
}) {
  return <ul className="workshop-admin-list" aria-label="Administrateurs du magasin">{administrators.map(account => {
    const principal = protectedAccount(account);
    return <li className="workshop-admin-row" key={account.id}>
      <div className="workshop-admin-person"><strong>{account.name || (principal ? 'Compte principal' : account.email)}</strong><span>{account.email}</span></div>
      <span className={'workshop-admin-state ' + (account.enabled ? 'enabled' : 'disabled')}>{principal ? 'Compte principal' : account.enabled ? 'Accès actif' : 'Accès désactivé'}</span>
      {principal ? <p className="workshop-admin-protected">Gestion des accès réservée à ce compte.</p> : <div className="workshop-admin-actions">
        <button type="button" className="btn secondary" disabled={disabled} onClick={() => onAction({kind: 'password', target: account})} aria-label={'Changer le mot de passe de ' + account.name}>Mot de passe</button>
        <button type="button" className="btn secondary" disabled={disabled} onClick={() => onAction({kind: 'status', target: account})} aria-label={(account.enabled ? 'Désactiver' : 'Activer') + ' l’accès de ' + account.name}>{account.enabled ? 'Désactiver' : 'Réactiver'}</button>
      </div>}
    </li>;
  })}</ul>;
}

export function AdministratorDialog({action, onClose, onSaved}: {action: Action; onClose: () => void; onSaved: (message: string) => void}) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null), errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {const active = new AbortController(); controller.current = active; return () => {active.abort();};}, []);
  useEffect(() => {if (error) errorRef.current?.focus();}, [error]);
  const creating = action.kind === 'create', changingPassword = action.kind === 'password';
  const title = creating ? 'Ajouter un administrateur' : changingPassword ? 'Changer le mot de passe' : action.target.enabled ? 'Désactiver cet accès ?' : 'Réactiver cet accès ?';
  const message = creating ? 'Accès administrateur créé.' : changingPassword ? 'Mot de passe modifié. Les sessions de ce compte sont fermées.' : action.target.enabled ? 'Accès désactivé et sessions fermées.' : 'Accès réactivé.';
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const form = event.currentTarget;
    setError('');
    let request;
    try {request = administratorMutation(action, new FormData(form));}
    catch (failure) {setError(failure instanceof Error ? failure.message : 'Vérifiez les champs.'); return;}
    setBusy(true);
    const signal = controller.current?.signal;
    try {
      await api(request.url, {method: request.method, body: request.body, signal});
      form.reset(); onSaved(message);
    } catch (failure) {
      if (!signal?.aborted) setError(failure instanceof Error ? failure.message : 'Modification impossible.');
    } finally {
      form.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach(input => {input.value = '';});
      if (!signal?.aborted) setBusy(false);
    }
  }
  return <Modal title={title} subtitle={creating ? 'Un accès nominatif à ce magasin.' : action.target.name || action.target.email} onClose={() => {if (!busy) onClose();}}>
    <form className="workshop-admin-form" onSubmit={submit} aria-busy={busy}>
      <fieldset disabled={busy} className="form-stack">
        {creating && <><Field label="Nom"><input name="name" autoComplete="off" required maxLength={80}/></Field><Field label="E-mail de connexion"><input name="email" type="email" autoComplete="off" required maxLength={254}/></Field></>}
        {(creating || changingPassword) && <>
          <Field label={creating ? 'Phrase de passe du nouvel accès' : 'Nouvelle phrase de passe'} hint="15 à 128 caractères. Communiquez-la directement à la personne concernée."><input name={creating ? 'password' : 'newPassword'} type="password" autoComplete="new-password" required minLength={15} maxLength={128}/></Field>
          <Field label="Confirmer la phrase de passe"><input name="confirmation" type="password" autoComplete="new-password" required minLength={15} maxLength={128}/></Field>
        </>}
        {action.kind === 'status' && <p className="settings-text">{action.target.enabled ? 'Cette personne ne pourra plus se connecter. Toutes ses sessions seront fermées ; ses interventions et les dossiers du magasin seront conservés.' : 'Cette personne pourra de nouveau se connecter avec son mot de passe. Les anciennes sessions ne seront pas rétablies.'}</p>}
        <div className="workshop-admin-reauth"><Field label="Votre mot de passe actuel" hint="Confirmez avec le mot de passe du compte principal."><input name="currentPassword" type="password" autoComplete="current-password" required maxLength={128}/></Field></div>
        {creating && <p className="form-hint">Cet accès peut gérer les dossiers et les réglages de ce magasin. Aucun e-mail d’invitation n’est envoyé.</p>}
        {changingPassword && <p className="form-hint">Les sessions de ce compte seront fermées. Votre propre session reste ouverte.</p>}
      </fieldset>
      {error && <p className="auth-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
      <div className="workshop-admin-form-actions"><button type="button" className="btn secondary" disabled={busy} onClick={onClose}>Annuler</button><button type="submit" className={'btn ' + (action.kind === 'status' && action.target.enabled ? 'danger' : 'primary')} disabled={busy}>{busy ? 'Enregistrement…' : creating ? 'Créer l’accès' : changingPassword ? 'Enregistrer le mot de passe' : action.target.enabled ? 'Désactiver l’accès' : 'Réactiver l’accès'}</button></div>
    </form>
  </Modal>;
}

export function WorkshopAdministratorsPanel({canManageAdmins = false}: {canManageAdmins?: boolean}) {
  const [directory, setDirectory] = useState<Directory>({administrators: [], limit: 20});
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0), [action, setAction] = useState<Action | null>(null);
  useEffect(() => {
    if (canManageAdmins !== true) {setDirectory({administrators: [], limit: 20}); setAction(null); return;}
    const controller = new AbortController(); setLoading(true); setError('');
    api<Directory>(endpoint, {signal: controller.signal}).then(value => {if (!controller.signal.aborted) setDirectory(value);})
      .catch(failure => {if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Chargement impossible.');})
      .finally(() => {if (!controller.signal.aborted) setLoading(false);});
    return () => controller.abort();
  }, [canManageAdmins, revision]);
  if (canManageAdmins !== true) return null;
  const count = directory.administrators.filter(account => !protectedAccount(account)).length;
  return <Panel title="Administrateurs" className="workshop-administrators" aside={<button type="button" className="btn primary" disabled={loading || !!error || count >= directory.limit} onClick={() => {setMessage(''); setAction({kind: 'create'});}}><Icon name="plus" size={16}/>Ajouter un accès</button>}>
    <div className="panel-body"><p className="settings-text">Des accès personnels pour l’équipe du magasin. Seul le compte principal peut les créer, les désactiver ou changer leur mot de passe.</p>
      {!loading && !error && <p className="workshop-admin-count">{count} / {directory.limit} accès supplémentaires{count >= directory.limit ? ' · Limite atteinte' : ''}</p>}
      {loading && <p role="status">Chargement des accès…</p>}
      {error && <div className="workshop-admin-error"><p className="auth-error" role="alert">{error}</p><button type="button" className="btn secondary" onClick={() => setRevision(value => value + 1)}>Réessayer</button></div>}
      {!loading && <AdministratorsList administrators={directory.administrators} disabled={!!error} onAction={selected => {setMessage(''); setAction(selected);}}/>}
      {!loading && !error && count === 0 && <p className="form-hint">Aucun accès supplémentaire. Ajoutez une personne pour lui permettre de se connecter au magasin.</p>}
      {message && <p className="workshop-admin-success" role="status">{message}</p>}
    </div>
    {action && <AdministratorDialog action={action} onClose={() => setAction(null)} onSaved={text => {setAction(null); setMessage(text); setRevision(value => value + 1);}}/>}
  </Panel>;
}
