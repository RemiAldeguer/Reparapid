import {useRef, useState, type FormEvent} from 'react';
import {clientApi} from './client-api';
import {StorefrontShell} from './public-home';
import {Icon} from './ui';

/** Without a token: asks for the link. With the token of the e-mail: sets the new password. */
export function ClientPasswordReset({token, onDone, onCancel}: {token: string; onDone: () => void; onCancel: () => void}) {
  const [link, setLink] = useState(token), [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [visible, setVisible] = useState(false);
  const working = useRef(false);
  async function send(event: FormEvent<HTMLFormElement>, url: string, body: Record<string, string>, done: () => void) {
    event.preventDefault(); if (working.current) return;
    working.current = true; setBusy(true); setError('');
    try {await clientApi(url, {method: 'POST', rootWorkshop: true, body}); done();}
    catch (failure) {setError(failure instanceof Error ? failure.message : 'La demande a échoué. Réessayez.');}
    finally {working.current = false; setBusy(false);}
  }
  const field = (event: FormEvent<HTMLFormElement>, name: string) => String(new FormData(event.currentTarget).get(name) || '');
  return <StorefrontShell compact><main className="rp-shell ri-login" id="rp-main" tabIndex={-1}>
    <section className="ri-login-copy"><span className="rp-eyebrow">MON ESPACE CLIENT</span><h1>Un nouveau<br/>mot de passe.</h1><p>{link ? 'Choisissez-le, puis connectez-vous pour retrouver vos dossiers.' : 'Nous vous envoyons un lien par e-mail. Il fonctionne une seule fois, pendant 1 heure.'}</p></section>
    <section className="ri-form-card ri-login-card">
      {link ? <><h2>Choisissez votre mot de passe.</h2><form onSubmit={event => void send(event, '/api/public/repair-intake/reset-password', {token: link, password: field(event, 'password')}, onDone)}><fieldset disabled={busy}>
        <div className="ri-field"><label htmlFor="ri-new-password">Nouveau mot de passe</label><div className="ri-password"><input id="ri-new-password" type={visible ? 'text' : 'password'} name="password" required minLength={12} maxLength={128} autoComplete="new-password" autoCapitalize="none" spellCheck={false} autoFocus aria-describedby="ri-new-password-hint"/><button type="button" aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? 'Masquer' : 'Afficher'}</button></div></div>
        <p className="ri-hint" id="ri-new-password-hint">12 caractères au moins. Trois ou quatre mots suffisent.</p>
        {error && <p className="ri-error" role="alert">{error}</p>}
        <button className="rp-button rp-primary ri-login-submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer mon mot de passe'}<Icon name="arrow" size={18}/></button>
        {error && <button className="rp-text-link ri-forgot" type="button" onClick={() => {setLink(''); setError('');}}>Recevoir un nouveau lien</button>}
      </fieldset></form></>
      : sentTo ? <><h2>Consultez votre boîte e-mail.</h2><p className="ri-notice" role="status">Si un compte existe pour {sentTo}, un lien vient d’être envoyé. Regardez aussi dans les indésirables.</p><p className="ri-hint"><span>Rien reçu après quelques minutes ? Appelez le magasin au <a href="tel:+33158468251">01 58 46 82 51</a>.</span></p></>
      : <><h2>Mot de passe oublié ?</h2><p className="ri-intro">Indiquez l’adresse e-mail de votre compte client.</p><form onSubmit={event => {const email = field(event, 'email').trim(); void send(event, '/api/public/repair-intake/forgot-password', {email}, () => setSentTo(email));}}><fieldset disabled={busy}>
        <label className="ri-field"><span>Adresse e-mail</span><input type="email" name="email" required maxLength={254} autoComplete="username" autoFocus/></label>
        {error && <p className="ri-error" role="alert">{error}</p>}
        <button className="rp-button rp-primary ri-login-submit" disabled={busy}>{busy ? 'Envoi…' : 'Recevoir le lien'}<Icon name="arrow" size={18}/></button>
      </fieldset></form></>}
      <div className="ri-login-links"><button className="rp-text-link ri-forgot" type="button" onClick={onCancel}><Icon name="back" size={15}/>Retour à la connexion</button></div>
    </section>
  </main></StorefrontShell>;
}
