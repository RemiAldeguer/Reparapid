// Forgotten client passwords. The link carries a signed, short-lived token and
// nothing is stored: the signature covers the current password hash, so a link
// stops working as soon as the password changes. The key is derived from the
// mail service secret, which never lives in the database.
import {createHmac} from 'node:crypto';
import {RepairIntakeError, exactObject} from './repair-intake.mjs';

export const PASSWORD_RESET_MS = 60 * 60 * 1000;
export const CLIENT_PASSWORD_MIN = 12;
const TOKEN = /^([0-9]{13})\.([A-Za-z0-9_-]{1,120})\.([0-9a-f]{64})$/;
const INVALID = 'Ce lien n’est plus valable. Demandez-en un nouveau.';
export const invalidResetLink = () => new RepairIntakeError(400, INVALID);

const signature = (secret, account, expires) => createHmac('sha256', secret)
  .update(['reparapid-password-reset-v1', account.client_id, expires, account.email, account.password_hash].join('\n')).digest('hex');
export function createResetToken(secret, account, now) {
  const expires = String(now + PASSWORD_RESET_MS);
  return `${expires}.${account.client_id}.${signature(secret, account, expires)}`;
}
/** Identifies the account to load; proves nothing before matchesResetToken(). */
export function readResetToken(value, now) {
  const parts = typeof value === 'string' && TOKEN.exec(value);
  if (!parts || Number(parts[1]) <= now || Number(parts[1]) > now + PASSWORD_RESET_MS) throw invalidResetLink();
  return {expires: parts[1], clientId: parts[2], mac: parts[3]};
}
export const matchesResetToken = (secret, parsed, account, equal) =>
  !!account && account.enabled === 1 && account.client_id === parsed.clientId && equal(parsed.mac, signature(secret, account, parsed.expires));

export function forgotPasswordRequest(body, email) {
  exactObject(body, ['email'], 'La demande');
  const address = email(body.email);
  if (!address) throw new RepairIntakeError(400, 'Adresse e-mail invalide.');
  return address;
}
export function resetPasswordRequest(body, {checkPassword, now}) {
  exactObject(body, ['token', 'password'], 'La demande');
  const parsed = readResetToken(body.token, now);
  try {checkPassword(body.password, CLIENT_PASSWORD_MIN);} catch (error) {throw new RepairIntakeError(400, error.message);}
  return {parsed, password: body.password};
}

export function passwordResetMessage(origin, resetToken) {
  const url = `${origin}/#/espace-client?reinitialiser=${resetToken}`;
  const lines = [
    'Bonjour,',
    'Vous avez demandé à choisir un nouveau mot de passe pour votre espace client RépaRapid.',
    'Ce lien fonctionne une seule fois, pendant 1 heure.',
    'Vous n’êtes pas à l’origine de cette demande ? Ignorez cet e-mail : votre mot de passe ne change pas.',
  ];
  const paragraph = text => `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#2b2a2e">${text}</p>`;
  return {
    subject: 'Choisissez un nouveau mot de passe · RépaRapid',
    text: [lines[0], lines[1], url, lines[2], lines[3], 'L’atelier RépaRapid · Maxxi Games\n01 58 46 82 51 · contact@reparapid.fr'].join('\n\n'),
    html: `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 12px;background:#f5f4f1;font-family:Arial,Helvetica,sans-serif"><table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:10px"><tr><td style="padding:32px"><p style="margin:0 0 20px;font-size:13px;font-weight:bold;letter-spacing:1px;color:#a32720">RÉPARAPID · MAXXI GAMES</p>${paragraph(lines[0])}${paragraph(lines[1])}<p style="margin:0 0 20px"><a href="${url}" style="display:inline-block;padding:14px 22px;background:#a32720;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:8px">Choisir un nouveau mot de passe</a></p>${paragraph(lines[2])}${paragraph(lines[3])}<p style="margin:0;font-size:12px;line-height:19px;color:#65646a">01 58 46 82 51 · contact@reparapid.fr</p></td></tr></table></body></html>`,
  };
}

export async function sendPasswordReset({config, account, now, fetch: send = fetch}) {
  const message = passwordResetMessage(config.portalOrigin, createResetToken(config.apiKey, account, now));
  const body = {from: config.from, to: config.testRecipients?.length ? config.testRecipients : [account.email], ...message};
  if (config.replyTo) body.reply_to = config.replyTo;
  const response = await send('https://api.resend.com/emails', {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}`}, body: JSON.stringify(body),
  });
  await response.body?.cancel?.();
  if (!response.ok) throw new Error('Password reset mail refused');
}
