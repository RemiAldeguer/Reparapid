import {workshopDisplayName} from './reparapid-identity';
import React, { useRef, useState } from 'react';
import { useApp, downloadFile } from './store';
import { useAuth } from './auth';
import { api } from './api';
import { Icon, Panel, Field } from './ui';
import { PageHeader } from './pages';
import { validateStore, STORAGE_KEY, emptyStore, addEvent, dateFmt } from './domain';
import { demoStore } from './seed';
import { PublicIntakeSettingsPanel } from './public-intake-settings';
import { BankTransferSettingsPanel } from './bank-transfer-settings';
import { WorkshopAdministratorsPanel } from './workshop-administrators';
export function Settings() {
  const { data, transact, ask, notify, exportData, exportInventory, go } = useApp();
  const { user, signedOut } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [legacy, setLegacy] = useState(() => { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } });
  function removeLegacy() {
    ask({title: 'Supprimer l’ancienne copie de ce navigateur ?', body: 'Téléchargez cette ancienne sauvegarde si vous souhaitez la conserver. Seule la copie locale sera supprimée ; les dossiers enregistrés sur le serveur restent disponibles.', destructive: true, label: 'Supprimer la copie locale', run: () => {
      try {
        const current = localStorage.getItem(STORAGE_KEY);
        if (current !== legacy) {setLegacy(current); notify('La copie locale a changé. Vérifiez-la avant de la supprimer.', true); return false;}
        localStorage.removeItem(STORAGE_KEY); setLegacy(null); notify('L’ancienne copie a été supprimée de ce navigateur.');
      } catch {notify('Le navigateur n’a pas autorisé la suppression de cette copie.', true); return false;}
    }});
  }
  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form);
    setError('');
    if (f.get('newPassword') !== f.get('confirmation')) { setError('Les mots de passe ne correspondent pas.'); return; }
    setBusy(true);
    try {
      await api('/api/auth/password', { method: 'POST', body: { currentPassword: f.get('currentPassword'), newPassword: f.get('newPassword') } });
      form.reset(); signedOut('Mot de passe modifié. Toutes les sessions sont fermées. Connectez-vous avec votre nouveau mot de passe.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Modification impossible.'); }
    finally { setBusy(false); }
  }
  async function restore(file: File) {
    try {
      if (file.size > 19 * 1024 * 1024) throw new Error('Fichier trop volumineux (19 Mo maximum).');
      const parsed = validateStore(JSON.parse(await file.text()));
      ask({ title: 'Restaurer cette sauvegarde ?', body: `${parsed.clients.length} clients, ${parsed.consoles.length} consoles, ${parsed.repairs.length} réparations et ${parsed.parts.length} références remplaceront l’atelier sur le serveur. Exportez vos données avant de poursuivre.`, verify: 'RESTAURER', destructive: true, label: 'Restaurer', run: () => transact(s => { Object.assign(s, parsed); addEvent(s, 'Atelier restauré depuis une sauvegarde JSON.', 'system'); }, 'Sauvegarde restaurée sur le serveur.', 'restore') });
    } catch (e) { notify(e instanceof Error ? e.message : 'Sauvegarde illisible.', true); }
    finally { if (input.current) input.current.value = ''; }
  }
  function reset(demo: boolean) {
    ask({ title: demo ? 'Charger la démonstration ?' : 'Commencer avec un atelier vide ?', body: 'Cette action remplace les données de l’atelier sur le serveur, pour toutes les sessions. Votre compte et son mot de passe restent inchangés. Exportez d’abord une sauvegarde.', verify: 'EFFACER', destructive: true, label: 'Remplacer les données', run: () => {
      const ok = transact(s => { const next = demo ? demoStore() : emptyStore(); if (!demo) next.settings = { ...s.settings, demo: false, lastExportAt: '' }; Object.assign(s, next); }, 'Atelier mis à jour.', 'reset'); if (ok) go('/dashboard'); return ok;
    } });
  }
  return <><PageHeader eyebrow="ADMINISTRATION" title="Les réglages de RépaRapid" description="Les accès du magasin, vos coordonnées bancaires et vos sauvegardes."><a className="btn primary" href="#/bank-transfers"><Icon name="euro" size={17}/>Virements bancaires</a></PageHeader><div className="settings-grid">
    <BankTransferSettingsPanel/>
    <PublicIntakeSettingsPanel/>
    <Panel title="Les e-mails du parcours"><div className="panel-body"><p className="settings-text">Activez ou désactivez les messages clients et magasin à chaque étape, et prévisualisez leur contenu dans l’onglet E-mails.</p><a className="btn secondary" href="#/emails"><Icon name="mail" size={17}/>Gérer les e-mails</a></div></Panel>
    <Panel title="Compte administrateur"><div className="panel-body"><p><strong>{user.email}</strong></p><p className="settings-text">Accès administrateur aux dossiers et aux réglages du magasin. Session limitée à 8 heures, expiration après 30 minutes sans requête d’activité.</p><form className="form-stack" onSubmit={changePassword}><Field label="Mot de passe actuel"><input type="password" name="currentPassword" autoComplete="current-password" required maxLength={128}/></Field><Field label="Nouvelle phrase de passe"><input type="password" name="newPassword" autoComplete="new-password" required minLength={15} maxLength={128}/></Field><Field label="Confirmation"><input type="password" name="confirmation" autoComplete="new-password" required minLength={15} maxLength={128}/></Field><p className="form-hint">15 à 128 caractères. La modification déconnecte tous les appareils.</p>{error && <p className="auth-error" role="alert">{error}</p>}<button className="btn primary" disabled={busy}>{busy ? 'Modification…' : 'Changer le mot de passe'}</button></form></div></Panel>
    {user.canManageAdmins === true && <WorkshopAdministratorsPanel canManageAdmins/>}
    <Panel title="Identité de l’atelier"><form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); transact(s => { s.settings.workshop = String(f.get('workshop') || '').trim(); s.settings.owner = String(f.get('owner') || '').trim(); s.settings.hourlyRate = Number(f.get('hourlyRate')); if (!s.settings.workshop) throw new Error('Nom de l’atelier obligatoire.'); addEvent(s, 'Paramètres de l’atelier mis à jour.', 'system'); }, 'Paramètres enregistrés.'); }}><div className="panel-body form-stack"><Field label="Nom de l’atelier"><input name="workshop" required defaultValue={workshopDisplayName(data.settings.workshop)} maxLength={120}/></Field><Field label="Nom affiché"><input name="owner" defaultValue={data.settings.owner} maxLength={80}/></Field><Field label="Valorisation du temps (€/h)"><input name="hourlyRate" type="number" min="0" max="1000000000" step="0.01" required defaultValue={data.settings.hourlyRate}/></Field><button className="btn primary">Enregistrer</button></div></form></Panel>
    <Panel title="Sauvegarder votre atelier"><div className="panel-body"><p className="settings-text">Les clients, consoles, réparations et photos sont stockés dans la base du serveur. L’accès à cette base via l’API exige une session administrateur. Exportez régulièrement une copie JSON indépendante.</p><p>{data.clients.length} clients · {data.consoles.length} consoles · {data.repairs.length} dossiers · {data.parts.length} références</p><small>Dernier export : {data.settings.lastExportAt ? dateFmt(data.settings.lastExportAt, true) : 'aucun'}</small><div className="button-row"><button className="btn primary" onClick={exportData}><Icon name="download" size={17}/>Exporter en JSON</button><button className="btn secondary" onClick={exportInventory}>Inventaire CSV</button></div></div></Panel>
    <Panel title="Restaurer ou migrer des données"><div className="panel-body"><p className="settings-text">Importez le JSON exporté depuis l’ancienne application locale pour retrouver votre collection sur le serveur. Rien n’est transféré ou supprimé automatiquement.</p>{legacy && <div className="auth-notice"><p>Une ancienne sauvegarde locale est présente dans ce navigateur. Téléchargez-la si nécessaire, puis supprimez la copie locale après votre migration. Elle reste lisible dans ce navigateur jusqu’à sa suppression.</p><div className="button-row"><button className="btn secondary" onClick={() => downloadFile(legacy, 'reparapid-ancienne-sauvegarde.json')}>Récupérer l’ancienne sauvegarde</button><button className="btn secondary" onClick={removeLegacy}>Supprimer la copie locale</button></div></div>}<input ref={input} className="sr-only" type="file" accept=".json,application/json" onChange={e => { const file = e.target.files?.[0]; if (file) void restore(file); }}/><button className="btn primary" onClick={() => input.current?.click()}>Importer une sauvegarde JSON</button></div></Panel>
    <Panel title="Réinitialiser l’atelier"><div className="panel-body"><p className="settings-text">Ces actions sont réservées à l’administrateur et demandent une confirmation.</p><div className="button-row"><button className="btn secondary" onClick={() => reset(false)}>Commencer avec un atelier vide</button><button className="btn secondary" onClick={() => reset(true)}>Charger la démonstration</button></div></div></Panel>
  </div></>;
}

export function BankTransfers() {
  return <><PageHeader eyebrow="RÈGLEMENTS CLIENTS" title="Virements bancaires" description="Le compte du magasin et les consignes reprises dans les diagnostics."><a className="btn secondary" href="#/settings">Tous les réglages</a></PageHeader><div className="bank-transfer-page"><BankTransferSettingsPanel/></div></>;
}
