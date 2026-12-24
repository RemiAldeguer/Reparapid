import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { openDatabase, limit } from './database.mjs';
import { token, digest, equal, email, checkPassword, hashPassword, verifyPassword } from './security.mjs';
import { validateStore, normalizeRepairStages, emptyStore, repairTotalCost, markClientPartAvailable, createClient,
  publishRepairProposal, decideRepairProposal, declareRepairReturnTransfer, confirmRepairReturnPayment, dispatchRepairReturn, completeRepairBuyback, chooseRepairDelivery, completeRepairDelivery, closeRepairInShop, validateRepairDeliveryInput, bankTransferInstructions } from '../tests/.compiled/domain.cjs';
import {validateIntakeInput, createPublicRepair, publicIntakeSettings, publicRepairPackages} from '../tests/.compiled/repair-intake-domain.cjs';
import {CLIENT_PASSWORD_MIN, forgotPasswordRequest, resetPasswordRequest, matchesResetToken, invalidResetLink, sendPasswordReset} from './password-reset.mjs';
import {REPAIR_INTAKE_BODY_LIMIT, RepairIntakeError, registrationIntakeRequest, intakeRequest, repairIntakeId, repairIntakeSheet, assertIntakeMetadataPreserved} from './repair-intake.mjs';
import { clientPortal, clientAccess, clientUser } from './client-portal.mjs';
import {ClientPartAvailabilityError, availablePartRequest, assertAvailablePart} from './client-part-availability.mjs';
import {clientDeliveryRequest,adminDeliveryRequest,applyClientDelivery,applyAdminDelivery} from './repair-deliveries.mjs';
import {REPAIR_PROPOSAL_BODY_LIMIT, RepairProposalError, proposalRepairId, clientProposalRequest, adminProposalRequest,
  applyClientProposal, applyAdminProposal, assertProposalEditPreserved} from './repair-proposals.mjs';
import { repairNotifications, notificationStoreView, NOTIFICATION_PREFERENCES_SCHEMA } from './repair-notifications.mjs';
import { notificationConfiguration, deliverNotifications } from './notification-delivery.mjs';
import { nodeNotificationRepository, notificationBatches, insertNotificationsSQL } from './notification-storage.mjs';
import { notificationAdminRequest, NotificationError } from './notification-admin.mjs';
import {MarketingSummaryError,readMarketingSummary,MARKETING_HTML_MAX_BYTES} from './marketing-summary.mjs';
import { responseSecurityHeaders } from './response-security.mjs';
import { byteRange, NOT_FOUND_PAGE, publicAsset, publicPageRedirect, wantsNotFoundPage } from './public-assets.mjs';
import {REGISTRATION_BODY_LIMIT, RegistrationError, validateRegistrationRequest, submitRegistrationRequest, listRegistrationRequests, reviewRegistrationRequest} from './registration-requests.mjs';
import {scopedDatabase, provisioningStatements, workshopId as validateWorkshopId} from './workshop-scope.mjs';
import {StaffAdminError,staffSessionSQL,isPrincipal,workshopKey,staffAdminRequest} from './staff-admins.mjs';
const HOUR = 3600000;
const proposalActions = {publishRepairProposal, decideRepairProposal, declareRepairReturnTransfer,
  confirmRepairReturnPayment, dispatchRepairReturn, completeRepairBuyback, chooseRepairDelivery, completeRepairDelivery, closeRepairInShop, validateRepairDeliveryInput};
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function readJSON(req, max) {
  if ((req.headers['content-type'] || '').split(';')[0].trim() !== 'application/json') {
    throw new HttpError(415, 'Le format JSON est requis.');
  }
  if (req.headers['content-encoding'] && req.headers['content-encoding'] !== 'identity') {
    throw new HttpError(415, 'Le contenu compressé n’est pas accepté.');
  }
  return new Promise((resolve, reject) => {
    let size = 0, chunks = [], failed = false;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > max && !failed) { failed = true; chunks = []; reject(new HttpError(413, 'Requête trop volumineuse.')); }
      if (!failed) chunks.push(chunk);
    });
    req.on('error', reject);
    req.on('aborted', () => reject(new HttpError(400, 'Requête interrompue.')));
    req.on('end', () => {
      if (failed) return;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error();
        resolve(body);
      } catch { reject(new HttpError(400, 'JSON invalide.')); }
    });
  });
}
export function createApplication({ databasePath, origin, distPath, production = false, now = Date.now,
  sessionMs = 8 * HOUR, idleMs = HOUR / 2, notificationEnv = {}, notificationFetch = globalThis.fetch,
  notificationPollingMs = 60000, database, platformDatabase, workshopId = null, hashLimiter,
  allowWorkshopRegistration = false, migrationReadOnly = false } = {}) {
  const url = new URL(origin);
  if (url.origin !== origin || url.username || url.password) throw new Error('APP_ORIGIN doit être une origine, sans chemin ni slash final.');
  const secure = url.protocol === 'https:';
  if (!secure && (production || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) {
    throw new Error('HTTPS est obligatoire hors développement sur localhost.');
  }
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Origine HTTP(S) requise.');
  const isMigrationReadOnly = () => migrationReadOnly === true || migrationReadOnly === 'true' || notificationEnv.MIGRATION_READ_ONLY === true || notificationEnv.MIGRATION_READ_ONLY === 'true';
  const db = database || openDatabase(databasePath);
  // A frozen tenant read must not lazily insert notification preferences.
  let notificationSchemaReady = !workshopId;
  const ensureNotificationSchema = () => {
    if (!notificationSchemaReady && !isMigrationReadOnly()) {db.exec(NOTIFICATION_PREFERENCES_SCHEMA); notificationSchemaReady = true;}
  };
  ensureNotificationSchema();
  const platformDB = platformDatabase || db, children = new Map();
  function child(id) {
    if (!children.has(id)) children.set(id, createApplication({origin, distPath, production, now, sessionMs, idleMs, notificationEnv, notificationFetch, notificationPollingMs: 0, database: scopedDatabase(platformDB, id, {kind: 'node'}), platformDatabase: platformDB, workshopId: id, hashLimiter: withHash, allowWorkshopRegistration, migrationReadOnly}));
    return children.get(id);
  }
  const notificationRepo = nodeNotificationRepository(db);
  const mailConfig = notificationConfiguration(notificationEnv, {workshopId});
  const notificationView = store => notificationStoreView(store, {workshopId, publicIntakeSettings});
  function enqueueRepairNotifications(before, after) {
    if (!mailConfig.configured) return;
    const events = repairNotifications(before, notificationView(after), {origin: mailConfig.portalOrigin, workshopId, now: now()});
    for (const batch of notificationBatches(events)) db.prepare(insertNotificationsSQL).run(batch);
  }
  let notificationJob, notificationTimer, platformNotificationJob;
  const processOwnNotifications = () => {
    if (isMigrationReadOnly()) return Promise.resolve();
    ensureNotificationSchema();
    if (!notificationJob) notificationJob = deliverNotifications(notificationRepo, {
      config: mailConfig, readStore: () => notificationView(workshop()),
      fetch: notificationFetch, now,
    }).finally(() => {notificationJob = undefined;});
    return notificationJob;
  };
  const processNotifications = () => {
    if (isMigrationReadOnly()) return Promise.resolve();
    if (workshopId) return processOwnNotifications();
    if (!platformNotificationJob) platformNotificationJob = (async () => {
      await processOwnNotifications();
      if (mailConfig.serviceConfigured && !isMigrationReadOnly()) for (const row of platformDB.prepare('SELECT id FROM saas_workshops ORDER BY created_at').all()) {
        if (isMigrationReadOnly()) break;
        await child(row.id).processNotifications();
      }
    })().finally(() => {platformNotificationJob = undefined;});
    return platformNotificationJob;
  };
  const dispatchNotifications = () => {
    if (isMigrationReadOnly()) return;
    void processNotifications().catch(error => console.error('Traitement des notifications interrompu.', error.name));
  };
  const cookieName = secure ? '__Host-clinique_session' : 'clinique_session';
  const cookie = (value, seconds) => `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? '; Secure' : ''}`;
  const clientCookieName = secure ? '__Host-clinique_client_session' : 'clinique_client_session';
  const clientCookie = (value, seconds) => `${clientCookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? '; Secure' : ''}`;
  let hashing = 0;
  function throttle(key, max, windowMs, res) {
    const seconds = limit(db, key, max, windowMs, now());
    if (seconds) { res.setHeader('Retry-After', String(seconds)); throw new HttpError(429, 'Trop de tentatives. Réessayez plus tard.'); }
  }
  async function withHash(fn) {
    if (hashLimiter) return hashLimiter(fn);
    if (hashing >= 2) throw new HttpError(429, 'Le service est occupé. Réessayez dans un instant.');
    hashing++;
    try { return await fn(); } finally { hashing--; }
  }
  function session(req, touch = true) {
    const cookies = (req.headers.cookie || '').split(';').map(x => x.trim());
    const candidates = cookies.filter(x => x.startsWith(cookieName + '='));
    if (candidates.length !== 1) throw new HttpError(401, 'Connexion administrateur requise.');
    const value = candidates[0].slice(cookieName.length + 1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(value)) throw new HttpError(401, 'Session invalide.');
    const key = digest(value);
    let row = db.prepare(`SELECT s.*, a.email, a.role FROM sessions s
      JOIN admin a ON a.id = s.admin_id WHERE token_hash = ?`).get(key);
    if (!row) {const staff=platformDB.prepare(staffSessionSQL).get(key,workshopKey(workshopId));if(staff&&staff.enabled===1)row={...staff,role:'admin'};}
    if (!row || row.expires_at <= now() || row.seen_at + idleMs <= now()) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(key);
      platformDB.prepare('DELETE FROM staff_sessions WHERE token_hash=? AND workshop_id=?').run(key,workshopKey(workshopId));
      throw new HttpError(401, 'Votre session a expiré. Reconnectez-vous.');
    }
    if (row.role !== 'admin') throw new HttpError(403, 'Accès administrateur requis.');
    if(touch){if(row.staff_id)platformDB.prepare('UPDATE staff_sessions SET seen_at=? WHERE token_hash=? AND workshop_id=?').run(now(),key,workshopKey(workshopId));else db.prepare('UPDATE sessions SET seen_at = ? WHERE token_hash = ?').run(now(), key);}
    return row;
  }
  const userView = row => ({ user: { email: row.email, role: !workshopId && isPrincipal(row) ? 'super_admin' : 'admin', workshopId, canManageAdmins:isPrincipal(row) }, csrfToken: row.csrf, expiresAt: row.expires_at });
  const workshop = () => normalizeRepairStages(JSON.parse(db.prepare('SELECT data FROM workshop WHERE id = 1').get().data));
  function clientSession(req, touch = true) {
    const candidates = (req.headers.cookie || '').split(';').map(value => value.trim())
      .filter(value => value.startsWith(clientCookieName + '='));
    if (candidates.length !== 1) throw new HttpError(401, 'Connexion client requise.');
    const value = candidates[0].slice(clientCookieName.length + 1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(value)) throw new HttpError(401, 'Session invalide.');
    const key = digest(value);
    const row = db.prepare(`SELECT s.*, a.email, a.enabled FROM client_sessions s
      JOIN client_accounts a ON a.client_id = s.client_id WHERE s.token_hash = ?`).get(key);
    const current = workshop();
    const client = (current.clients || []).find(item => item.id === row?.client_id);
    if (!row || !row.enabled || !client || row.expires_at <= now() || row.seen_at + idleMs <= now()) {
      db.prepare('DELETE FROM client_sessions WHERE token_hash = ?').run(key);
      throw new HttpError(401, 'Votre accès client a expiré ou a été désactivé.');
    }
    if (touch) db.prepare('UPDATE client_sessions SET seen_at = ? WHERE token_hash = ?').run(now(), key);
    return { row, client, store: current };
  }
  const handleRequest = async (req, res, parsedBody) => {
    for (const [name, value] of responseSecurityHeaders(secure)) res.setHeader(name, value);
    try {
      const pathname = new URL(req.url || '/', origin).pathname;
      if (!pathname.startsWith('/api/')) {
        if (!['GET', 'HEAD'].includes(req.method)) throw new HttpError(405, 'Méthode non autorisée.');
        let asset, redirect;
        try { redirect = publicPageRedirect(req.url || '/'); asset = publicAsset(req.url || '/'); } catch { throw new HttpError(400, 'Chemin invalide.'); }
        if (redirect) { res.writeHead(308, {Location: redirect, 'Content-Length': 0}); return res.end(); }
        if (!asset) throw new HttpError(404, 'Fichier introuvable.');
        if (!distPath) throw new HttpError(404, 'Interface indisponible.');
        const root = await realpath(distPath);
        const expectedFilename = path.resolve(root, asset.filename);
        if (!expectedFilename.startsWith(root + path.sep)) throw new HttpError(404, 'Fichier introuvable.');
        let filename;
        try { filename = await realpath(expectedFilename); } catch { throw new HttpError(404, 'Fichier introuvable.'); }
        if (filename !== expectedFilename || !filename.startsWith(root + path.sep) || !(await stat(filename)).isFile()) throw new HttpError(404, 'Fichier introuvable.');
        const body = await readFile(filename);
        if(asset.contentType==='text/html; charset=utf-8')for(const [name,value] of responseSecurityHeaders(secure,undefined,{siteTracking:true}))res.setHeader(name,value);
        if (asset.contentType === 'video/mp4') {
          res.setHeader('Accept-Ranges', 'bytes');
          const range = byteRange(req.headers.range, body.length);
          if (range === false) { res.writeHead(416, {'Content-Range': `bytes */${body.length}`, 'Content-Length': 0}); return res.end(); }
          if (range) {
            const part = body.subarray(range[0], range[1] + 1);
            res.writeHead(206, {'Content-Type': asset.contentType, 'Content-Length': part.length, 'Content-Range': `bytes ${range[0]}-${range[1]}/${body.length}`});
            return res.end(req.method === 'HEAD' ? undefined : part);
          }
        }
        res.writeHead(asset.pathname === NOT_FOUND_PAGE ? 404 : 200, { 'Content-Type': asset.contentType, 'Content-Length': body.length });
        return res.end(req.method === 'HEAD' ? undefined : body);
      }
      if (pathname === '/api/public/registrations' && req.method === 'POST' && allowWorkshopRegistration !== true && !isMigrationReadOnly()) {
        throw new HttpError(404, 'Route introuvable.');
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'Requête intersite refusée.');
      const mutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
      if (mutation && req.headers.origin !== origin) throw new HttpError(403, 'Origine non autorisée.');
      if (mutation && isMigrationReadOnly()) {
        res.setHeader('Retry-After', '60');
        throw new HttpError(503, 'Le site est en cours de migration. Réessayez dans quelques instants.');
      }
      ensureNotificationSchema();
      // Public intake always belongs to the root shop. An unrelated admin or
      // tenant cookie must not select a different workshop for these routes.
      if (pathname.startsWith('/api/public/repair-intake')) {
        if (workshopId) throw new HttpError(404, 'Route introuvable.');
        if (req.headers['x-workshop-id']) throw new HttpError(403, 'Origine de la demande invalide.');
        if (pathname === '/api/public/repair-intake' && req.method === 'GET') {
          const current = workshop();
          return json(res, 200, {shop: publicIntakeSettings(current), repairPackages: publicRepairPackages(current)});
        }
        if (pathname === '/api/public/repair-intake/register' && req.method === 'POST') {
          throttle('repair-signup-ip:' + digest(req.socket.remoteAddress || 'unknown'), 5, HOUR, res);
          throttle('repair-signup-global', 30, HOUR, res);
          const input = registrationIntakeRequest(await readJSON(req, REPAIR_INTAKE_BODY_LIMIT), {validateIntakeInput, email, checkPassword});
          throttle('repair-signup-email:' + digest(input.customer.email), 3, HOUR, res);
          const encoded = await withHash(() => hashPassword(input.password, CLIENT_PASSWORD_MIN));
          let client, repair, value, csrf, expires;
          db.exec('BEGIN IMMEDIATE');
          try {
            const reserved = db.prepare('SELECT 1 FROM client_accounts WHERE email=? UNION ALL SELECT 1 FROM admin WHERE email=? UNION ALL SELECT 1 FROM saas_workshops WHERE email=? UNION ALL SELECT 1 FROM staff_admins WHERE email=? AND workshop_id=?')
              .get(input.customer.email,input.customer.email,input.customer.email,input.customer.email,workshopKey(workshopId));
            if (reserved) throw new HttpError(409, 'Cette adresse possède déjà un accès. Connectez-vous avec votre compte existant.');
            const current = workshop(), previousRevision = current.revision;
            const before = structuredClone(current);
            if (!Number.isSafeInteger(previousRevision) || previousRevision < 0 || previousRevision >= 1e9) throw new HttpError(409, 'L’atelier ne peut pas être modifié.');
            // Never claim an existing workshop customer by matching an email.
            client = createClient(current, input.customer);
            ({repair} = createPublicRepair(current, client.id, input.intake));
            validateStore(current);
            current.revision++;
            const serialized = JSON.stringify(current);
            if (Buffer.byteLength(serialized) > 20 * 1024 * 1024) throw new HttpError(413, 'L’atelier dépasse 20 Mio.');
            const saved = db.prepare('UPDATE workshop SET revision=?,data=? WHERE id=1 AND revision=?').run(current.revision, serialized, previousRevision);
            if (!saved.changes) throw new HttpError(409, 'L’atelier a changé. Réessayez votre demande.');
            value = token(); csrf = token(); expires = now() + sessionMs;
            db.prepare('INSERT INTO client_accounts(client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,1,?,?)')
              .run(client.id, input.customer.email, encoded, now(), now());
            db.prepare('INSERT INTO client_sessions(token_hash,client_id,csrf,expires_at,seen_at) VALUES(?,?,?,?,?)')
              .run(digest(value), client.id, csrf, expires, now());
            enqueueRepairNotifications(before, current);
            db.exec('COMMIT');
          } catch (error) {db.exec('ROLLBACK'); throw error;}
          dispatchNotifications();
          res.setHeader('Set-Cookie', clientCookie(value, Math.floor(sessionMs / 1000)));
          return json(res, 201, {session: clientUser({email: input.customer.email, client_id: client.id, csrf, expires_at: expires}, client.name), repairId: repair.id, repairCode: repair.code});
        }
        if (pathname === '/api/public/repair-intake/forgot-password' && req.method === 'POST') {
          throttle('client-reset-ip:' + digest(req.socket.remoteAddress || 'unknown'), 10, HOUR, res);
          throttle('client-reset-global', 60, HOUR, res);
          const address = forgotPasswordRequest(await readJSON(req, 4096), email);
          throttle('client-reset-email:' + digest(address), 3, HOUR, res);
          if (!mailConfig.configured) throw new HttpError(503, 'L’envoi d’e-mails est indisponible. Contactez l’atelier pour rétablir votre accès.');
          // Same answer and same work before it, whether or not the account exists.
          setImmediate(() => {
            try {
              const account = db.prepare('SELECT * FROM client_accounts WHERE email=? AND enabled=1').get(address);
              if (account) sendPasswordReset({config: mailConfig, account, now: now(), fetch: notificationFetch}).catch(error => console.error('Envoi du lien de mot de passe interrompu.', error.name));
            } catch (error) {console.error('Envoi du lien de mot de passe interrompu.', error.name);}
          });
          return json(res, 202, {accepted: true});
        }
        if (pathname === '/api/public/repair-intake/reset-password' && req.method === 'POST') {
          throttle('client-reset-confirm-ip:' + digest(req.socket.remoteAddress || 'unknown'), 20, HOUR, res);
          const {parsed, password} = resetPasswordRequest(await readJSON(req, 4096), {checkPassword, now: now()});
          const accountFor = () => db.prepare('SELECT * FROM client_accounts WHERE client_id=?').get(parsed.clientId);
          if (!mailConfig.configured || !matchesResetToken(mailConfig.apiKey, parsed, accountFor(), equal)) throw invalidResetLink();
          const encoded = await withHash(() => hashPassword(password, CLIENT_PASSWORD_MIN));
          db.exec('BEGIN IMMEDIATE');
          try {
            const account = accountFor();
            if (!matchesResetToken(mailConfig.apiKey, parsed, account, equal)) throw invalidResetLink();
            db.prepare('UPDATE client_accounts SET password_hash=?,updated_at=? WHERE client_id=?').run(encoded, now(), account.client_id);
            db.prepare('DELETE FROM client_sessions WHERE client_id=?').run(account.client_id);
            db.prepare('DELETE FROM limits WHERE key=?').run('client-email:' + digest(account.email));
            db.exec('COMMIT');
          } catch (error) {db.exec('ROLLBACK'); throw error;}
          return json(res, 200, {ok: true});
        }
        throw new HttpError(404, 'Route introuvable.');
      }
      if (!workshopId && pathname === '/api/public/registrations' && req.method === 'POST') {
        throttle('signup-ip:' + digest(req.socket.remoteAddress || 'unknown'), 5, HOUR, res);
        throttle('signup-global', 30, HOUR, res);
        const body = await readJSON(req, REGISTRATION_BODY_LIMIT), input = validateRegistrationRequest(body);
        throttle('signup-email:' + digest(input.email), 3, HOUR, res);
        // Keep existing platform and workshop accounts unchanged, with the same public answer.
        const reserved = platformDB.prepare('SELECT 1 FROM admin WHERE email=? UNION ALL SELECT 1 FROM saas_workshops WHERE email=? UNION ALL SELECT 1 FROM staff_admins WHERE email=?').get(input.email, input.email, input.email);
        if (reserved) {await withHash(() => hashPassword(input.password)); return json(res, 202, {accepted: true});}
        return json(res, 202, await submitRegistrationRequest(nodeNotificationRepository(platformDB), body, {hashPassword: value => withHash(() => hashPassword(value)), now}));
      }
      if (!workshopId) {
        let target = null;
        if (pathname === '/api/auth/login' && req.method === 'POST') {
          throttle('saas-login-global', 60, 60000, res);
          parsedBody = await readJSON(req, 4096);
          target = platformDB.prepare('SELECT workshop_id FROM staff_admins WHERE email=?').get(email(parsedBody.email))?.workshop_id;
          if(target==='root')target=null;
          else if(!target)target = platformDB.prepare('SELECT id FROM saas_workshops WHERE email=?').get(email(parsedBody.email))?.id;
        } else if (pathname === '/api/client/auth/login' && req.method === 'POST') {
          parsedBody = await readJSON(req, 4096);
          if (parsedBody.workshopId != null) {
            try {target = validateWorkshopId(parsedBody.workshopId);} catch {throw new HttpError(401, 'Identifiants incorrects.');}
            if (!platformDB.prepare('SELECT 1 FROM saas_workshops WHERE id=?').get(target)) throw new HttpError(401, 'Identifiants incorrects.');
          }
        } else {
          const kind = pathname.startsWith('/api/client/') ? 'client' : 'admin';
          const name = kind === 'client' ? clientCookieName : cookieName;
          const candidates = (req.headers.cookie || '').split(';').map(x => x.trim()).filter(x => x.startsWith(name + '='));
          if (candidates.length === 1 && /^[A-Za-z0-9_-]{43}$/.test(candidates[0].slice(name.length + 1))) {
            const key=digest(candidates[0].slice(name.length+1));
            target = kind==='admin' ? platformDB.prepare('SELECT workshop_id FROM staff_sessions WHERE token_hash=?').get(key)?.workshop_id : null;
            if(target==='root')target=null;
            else if(!target)target = platformDB.prepare('SELECT workshop_id FROM saas_session_index WHERE token_hash=? AND kind=? AND expires_at>?').get(key, kind, now())?.workshop_id;
          }
        }
        if (pathname.startsWith('/api/client/') && pathname !== '/api/client/auth/login' && req.headers['x-workshop-id']) {
          let declared;
          try {declared = validateWorkshopId(req.headers['x-workshop-id']);} catch {throw new HttpError(401, 'Connexion à cet atelier requise.');}
          if (declared !== target) throw new HttpError(401, 'Connexion à cet atelier requise.');
        }
        if (target) return child(target).handleRequest(req, res, parsedBody);
      }
      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const ip = req.socket.remoteAddress || 'unknown'; // Do not trust arbitrary X-Forwarded-For headers.
        throttle('ip:' + digest(ip), 30, HOUR / 4, res);
        throttle('global', 60, 60000, res);
        const body = parsedBody || await readJSON(req, 4096), address = email(body.email);
        const emailKey='email:'+digest(address||'invalid');
        throttle(emailKey,5,HOUR/4,res);
        const staff=platformDB.prepare('SELECT * FROM staff_admins WHERE email=? AND workshop_id=?').get(address,workshopKey(workshopId));
        if(staff){
          const valid=await withHash(()=>verifyPassword(body.password,staff.enabled===1?staff.password_hash:undefined));
          if(!valid||staff.enabled!==1)throw new HttpError(401,'Identifiants incorrects.');
          const value=token(),csrf=token(),key=digest(value),at=now(),expires=at+sessionMs;
          db.exec('BEGIN IMMEDIATE');
          try{
            const fresh=platformDB.prepare('SELECT * FROM staff_admins WHERE id=? AND workshop_id=? AND enabled=1 AND password_hash=?').get(staff.id,workshopKey(workshopId),staff.password_hash);
            if(!fresh)throw new HttpError(401,'Identifiants incorrects.');
            platformDB.prepare('DELETE FROM staff_sessions WHERE staff_id=? AND workshop_id=? AND (expires_at<=? OR seen_at<=?)').run(staff.id,workshopKey(workshopId),at,at-idleMs);
            platformDB.prepare('DELETE FROM staff_sessions WHERE staff_id=? AND workshop_id=? AND token_hash NOT IN(SELECT token_hash FROM staff_sessions WHERE staff_id=? AND workshop_id=? ORDER BY seen_at DESC,token_hash DESC LIMIT 9)').run(staff.id,workshopKey(workshopId),staff.id,workshopKey(workshopId));
            platformDB.prepare('INSERT INTO staff_sessions(token_hash,workshop_id,staff_id,csrf,expires_at,seen_at) VALUES(?,?,?,?,?,?)').run(key,workshopKey(workshopId),staff.id,csrf,expires,at);
            db.prepare('DELETE FROM limits WHERE key=?').run(emailKey);db.exec('COMMIT');
          }catch(error){db.exec('ROLLBACK');throw error;}
          res.setHeader('Set-Cookie',cookie(value,Math.floor(sessionMs/1000)));
          return json(res,200,userView({...staff,staff_id:staff.id,csrf,expires_at:expires}));
        }
        const admin = db.prepare('SELECT * FROM admin WHERE id = 1').get();
        if (!admin) throw new HttpError(503, 'Le compte administrateur doit être initialisé sur le serveur.');
        const match = address === admin.email;
        const valid = await withHash(() => verifyPassword(body.password, match ? admin.password_hash : undefined));
        const current = db.prepare('SELECT password_hash FROM admin WHERE id = 1').get();
        if (!valid || !match || !current || current.password_hash !== admin.password_hash) throw new HttpError(401, 'Identifiants incorrects.');
        db.prepare('DELETE FROM limits WHERE key = ?').run('email:' + digest(address));
        db.prepare('DELETE FROM sessions WHERE expires_at <= ? OR seen_at <= ?').run(now(), now() - idleMs);
        // Bound session count without invalidating ordinary concurrent devices.
        db.prepare('DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions ORDER BY seen_at DESC LIMIT -1 OFFSET 9)').run();
        const value = token(), csrf = token(), expires = now() + sessionMs;
        db.exec('BEGIN IMMEDIATE');
        try {
        db.prepare('INSERT INTO sessions(token_hash, admin_id, csrf, expires_at, seen_at) VALUES(?, 1, ?, ?, ?)')
          .run(digest(value), csrf, expires, now());
        if (workshopId) platformDB.prepare("INSERT INTO saas_session_index(token_hash,workshop_id,kind,expires_at) VALUES(?,?,'admin',?)").run(digest(value), workshopId, expires);
        platformDB.prepare('DELETE FROM saas_session_index WHERE expires_at<=?').run(now());
        db.exec('COMMIT');
        } catch (error) {db.exec('ROLLBACK'); throw error;}
        res.setHeader('Set-Cookie', cookie(value, Math.floor(sessionMs / 1000)));
        return json(res, 200, userView({ ...admin, csrf, expires_at: expires }));
      }
      if (pathname === '/api/auth/me' && req.method === 'GET') return json(res, 200, userView(session(req, false)));
      if (pathname === '/api/client/auth/login' && req.method === 'POST') {
        const ip = req.socket.remoteAddress || 'unknown';
        throttle('client-ip:' + digest(ip), 30, HOUR / 4, res);
        throttle('client-global', 60, 60000, res);
        const body = parsedBody || await readJSON(req, 4096), address = email(body.email);
        const emailKey = 'client-email:' + digest(address || 'invalid');
        throttle(emailKey, 5, HOUR / 4, res);
        const account = db.prepare('SELECT * FROM client_accounts WHERE email = ? AND enabled = 1').get(address);
        const valid = await withHash(() => verifyPassword(body.password, account?.password_hash));
        if (!valid || !account) throw new HttpError(401, 'Identifiants incorrects.');
        db.exec('BEGIN IMMEDIATE');
        let client, value, csrf, expires;
        try {
          const current = db.prepare('SELECT * FROM client_accounts WHERE client_id = ? AND enabled = 1').get(account.client_id);
          client = (workshop().clients || []).find(item => item.id === account.client_id);
          if (!current || current.password_hash !== account.password_hash || current.email !== address || !client) {
            throw new HttpError(401, 'Identifiants incorrects.');
          }
          value = token(); csrf = token(); expires = now() + sessionMs;
          db.prepare('DELETE FROM limits WHERE key = ?').run(emailKey);
          db.prepare('DELETE FROM client_sessions WHERE expires_at <= ? OR seen_at <= ?').run(now(), now() - idleMs);
          db.prepare(`DELETE FROM client_sessions WHERE token_hash IN (SELECT token_hash FROM client_sessions
            WHERE client_id = ? ORDER BY seen_at DESC LIMIT -1 OFFSET 9)`).run(account.client_id);
          db.prepare('INSERT INTO client_sessions(token_hash, client_id, csrf, expires_at, seen_at) VALUES(?, ?, ?, ?, ?)')
            .run(digest(value), account.client_id, csrf, expires, now());
          if (workshopId) platformDB.prepare("INSERT INTO saas_session_index(token_hash,workshop_id,kind,expires_at) VALUES(?,?,'client',?)").run(digest(value), workshopId, expires);
          platformDB.prepare('DELETE FROM saas_session_index WHERE expires_at<=?').run(now());
          db.exec('COMMIT');
        } catch (error) { db.exec('ROLLBACK'); throw error; }
        res.setHeader('Set-Cookie', clientCookie(value, Math.floor(sessionMs / 1000)));
        return json(res, 200, clientUser({ ...account, csrf, expires_at: expires }, client.name));
      }
      if (pathname.startsWith('/api/client/')) {
        const clientAuth = clientSession(req, !['/api/client/auth/me', '/api/client/repair-intake/session'].includes(pathname));
        if (mutation && !equal(req.headers['x-csrf-token'], clientAuth.row.csrf)) {
          throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
        }
        if (pathname === '/api/client/auth/me' && req.method === 'GET') {
          return json(res, 200, clientUser(clientAuth.row, clientAuth.client.name));
        }
        if (pathname === '/api/client/repair-intake/session' && req.method === 'GET') {
          if (workshopId) throw new HttpError(401, 'Connexion au compte client RépaRapid requise.');
          return json(res, 200, clientUser(clientAuth.row, clientAuth.client.name));
        }
        if (pathname === '/api/client/auth/logout' && req.method === 'POST') {
          db.prepare('DELETE FROM client_sessions WHERE token_hash = ?').run(clientAuth.row.token_hash);
          platformDB.prepare('DELETE FROM saas_session_index WHERE token_hash=?').run(clientAuth.row.token_hash);
          res.setHeader('Set-Cookie', clientCookie('', 0));
          return json(res, 200, { ok: true });
        }
        if (pathname === '/api/client/portal' && req.method === 'GET') {
          return json(res, 200, clientPortal(clientAuth.store, clientAuth.row.client_id, repairTotalCost, bankTransferInstructions));
        }
        // A private export verifies the same session (CSRF), then reads a fresh
        // projection after its body. It never changes the workshop or an agreement.
        if (pathname === '/api/client/portal' && req.method === 'POST') {
          const body = await readJSON(req, 1024);
          if (Object.keys(body).length) throw new HttpError(400, 'La source du document n’accepte aucun champ.');
          const fresh = clientSession(req, false);
          if (!equal(req.headers['x-csrf-token'], fresh.row.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
          return json(res, 200, clientPortal(fresh.store, fresh.row.client_id, repairTotalCost, bankTransferInstructions));
        }
        const proposalRoute = pathname.match(/^\/api\/client\/repairs\/([^/]+)\/(proposal|delivery)$/);
        if (proposalRoute) {
          if (req.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.');
          const repairId = proposalRepairId(proposalRoute[1]);
          const isDelivery=proposalRoute[2]==='delivery';
          const body=await readJSON(req,isDelivery?8192:1024);
          const input=isDelivery?clientDeliveryRequest(body,proposalActions.validateRepairDeliveryInput):clientProposalRequest(body,{requireLegal:!workshopId});
          let current, clientId;
          db.exec('BEGIN IMMEDIATE');
          try {
            const fresh = clientSession(req, false);
            if (!equal(req.headers['x-csrf-token'], fresh.row.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
            current = fresh.store; clientId = fresh.row.client_id;
            const before = structuredClone(current);
            if ((isDelivery?applyClientDelivery:applyClientProposal)(current, clientId, repairId, input, proposalActions, {requireLegal: !workshopId, accountEmail: fresh.row.email})) {
              validateStore(current);
              const previousRevision = current.revision;
              if (!Number.isSafeInteger(previousRevision) || previousRevision < 0 || previousRevision >= 1e9) throw new HttpError(409, 'L’atelier ne peut pas être modifié.');
              current.revision++;
              const serialized = JSON.stringify(current);
              if (Buffer.byteLength(serialized) > 20 * 1024 * 1024) throw new HttpError(413, 'L’atelier dépasse 20 Mio.');
              const saved = db.prepare('UPDATE workshop SET revision=?,data=? WHERE id=1 AND revision=?').run(current.revision, serialized, previousRevision);
              if (!saved.changes) throw new HttpError(409, 'L’atelier a changé. Actualisez votre espace client puis réessayez.');
              enqueueRepairNotifications(before, current);
            }
            db.exec('COMMIT');
          } catch (error) {db.exec('ROLLBACK'); throw error;}
          dispatchNotifications();
          return json(res, 200, clientPortal(current, clientId, repairTotalCost, bankTransferInstructions));
        }
        if (pathname === '/api/client/repair-intake' && req.method === 'POST') {
          if (workshopId) throw new HttpError(404, 'Route introuvable.');
          throttle('repair-intake-client:' + digest(clientAuth.row.client_id), 10, HOUR, res);
          const input = intakeRequest(await readJSON(req, REPAIR_INTAKE_BODY_LIMIT), validateIntakeInput);
          let repair;
          db.exec('BEGIN IMMEDIATE');
          try {
            const fresh = clientSession(req, false);
            if (!equal(req.headers['x-csrf-token'], fresh.row.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
            const current = fresh.store, previousRevision = current.revision;
            const before = structuredClone(current);
            const previousCount = current.repairs.length;
            ({repair} = createPublicRepair(current, fresh.row.client_id, input));
            if (current.repairs.length !== previousCount) {
              validateStore(current);
              if (!Number.isSafeInteger(previousRevision) || previousRevision < 0 || previousRevision >= 1e9) throw new HttpError(409, 'L’atelier ne peut pas être modifié.');
              current.revision++;
              const serialized = JSON.stringify(current);
              if (Buffer.byteLength(serialized) > 20 * 1024 * 1024) throw new HttpError(413, 'L’atelier dépasse 20 Mio.');
              const saved = db.prepare('UPDATE workshop SET revision=?,data=? WHERE id=1 AND revision=?').run(current.revision, serialized, previousRevision);
              if (!saved.changes) throw new HttpError(409, 'L’atelier a changé. Actualisez votre espace client puis réessayez.');
              enqueueRepairNotifications(before, current);
            }
            db.exec('COMMIT');
          } catch (error) {db.exec('ROLLBACK'); throw error;}
          dispatchNotifications();
          return json(res, 200, {repairId: repair.id, repairCode: repair.code});
        }
        const sheet = pathname.match(/^\/api\/client\/repair-intake\/([^/]+)\/sheet$/);
        if (sheet && req.method === 'GET') {
          if (workshopId) throw new HttpError(404, 'Route introuvable.');
          return json(res, 200, repairIntakeSheet(clientAuth.store, clientAuth.row.client_id, repairIntakeId(sheet[1]), publicIntakeSettings));
        }
        const availability = pathname.match(/^\/api\/client\/repairs\/([^/]+)\/parts\/([^/]+)\/available$/);
        if (availability) {
          if (req.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.');
          const body = await readJSON(req, 1024);
          const {repairId, partId} = availablePartRequest(availability[1], availability[2], body);
          let current;
          db.exec('BEGIN IMMEDIATE');
          try {
            // Re-read both the session and workshop after receiving the body.
            // The synchronous transaction also excludes concurrent admin saves.
            const fresh = clientSession(req, false);
            if (!equal(req.headers['x-csrf-token'], fresh.row.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
            current = fresh.store;
            assertAvailablePart(current, fresh.row.client_id, repairId, partId);
            if (markClientPartAvailable(current, fresh.row.client_id, repairId, partId)) {
              const previousRevision = current.revision;
              if (!Number.isSafeInteger(previousRevision) || previousRevision >= 1e9) throw new HttpError(409, 'L’atelier ne peut pas être modifié.');
              current.revision++;
              const saved = db.prepare('UPDATE workshop SET revision=?,data=? WHERE id=1 AND revision=?').run(current.revision, JSON.stringify(current), previousRevision);
              if (!saved.changes) throw new HttpError(409, 'L’atelier a changé. Actualisez votre espace client puis réessayez.');
            }
            db.exec('COMMIT');
          } catch (error) {db.exec('ROLLBACK'); throw error;}
          return json(res, 200, clientPortal(current, clientAuth.row.client_id, repairTotalCost, bankTransferInstructions));
        }
        throw new HttpError(404, 'Route introuvable.');
      }
      const auth = session(req, !(req.method === 'GET' && ['/api/admin/notifications', '/api/admin/notifications/preview', '/api/admin/marketing'].includes(pathname)));
      if (mutation && !equal(req.headers['x-csrf-token'], auth.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
      if (pathname === '/api/admin/marketing') {
        if (workshopId) throw new HttpError(403, 'Le bilan du site est réservé à son atelier.');
        if (req.method !== 'GET') throw new HttpError(405, 'Méthode non autorisée.');
        if (new URL(req.url, origin).search) throw new HttpError(400, 'Aucun paramètre de recherche n’est accepté.');
        try {
          const root = await realpath(distPath), expected = path.join(root, 'index.html');
          const filename = await realpath(expected), info = await stat(filename);
          if (filename !== expected || !info.isFile() || info.size > MARKETING_HTML_MAX_BYTES) throw new MarketingSummaryError();
          // HTTP origins are already restricted above to local development.
          return json(res, 200, readMarketingSummary(await readFile(filename, 'utf8'), secure ? origin : undefined));
        } catch { throw new MarketingSummaryError(); }
      }
      const proposalRoute = pathname.match(/^\/api\/admin\/repairs\/([^/]+)\/(proposal|delivery)$/);
      if (proposalRoute) {
        if (req.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.');
        const repairId = proposalRepairId(proposalRoute[1]);
        const isDelivery=proposalRoute[2]==='delivery';
        const body=await readJSON(req,REPAIR_PROPOSAL_BODY_LIMIT);
        const input=isDelivery?adminDeliveryRequest(body):adminProposalRequest(body);
        let current;
        db.exec('BEGIN IMMEDIATE');
        try {
          const fresh = session(req, false);
          if (!equal(req.headers['x-csrf-token'], fresh.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
          current = workshop();
          const before = structuredClone(current);
          if (current.revision !== input.revision) throw new HttpError(409, 'L’atelier a changé. Rechargez les données avant de réessayer.');
          if ((isDelivery?applyAdminDelivery:applyAdminProposal)(current, repairId, input, proposalActions)) {
            validateStore(current);
            current.revision++;
            const serialized = JSON.stringify(current);
            if (Buffer.byteLength(serialized) > 20 * 1024 * 1024) throw new HttpError(413, 'L’atelier dépasse 20 Mio.');
            const saved = db.prepare('UPDATE workshop SET revision=?,data=? WHERE id=1 AND revision=?').run(current.revision, serialized, input.revision);
            if (!saved.changes) throw new HttpError(409, 'L’atelier a changé. Rechargez les données avant de réessayer.');
            enqueueRepairNotifications(before, current);
          }
          db.exec('COMMIT');
        } catch (error) {db.exec('ROLLBACK'); throw error;}
        dispatchNotifications();
        return json(res, 200, current);
      }
      if (pathname === '/api/admin/invoice-source' && req.method === 'GET') {
        if (!equal(req.headers['x-csrf-token'], auth.csrf)) throw new HttpError(403, 'Jeton de protection invalide. Rechargez la page.');
        return json(res, 200, workshop());
      }
      const staffResponse=await staffAdminRequest({pathname,method:req.method,repo:nodeNotificationRepository(db),platformRepo:nodeNotificationRepository(platformDB),auth,workshopId,readJSON:max=>readJSON(req,max),withHash,hashPassword,verifyPassword,email,checkPassword,throttle:(...args)=>throttle(...args,res),idleMs,now});
      if(staffResponse)return json(res,staffResponse.status,staffResponse.data);
      if (pathname.startsWith('/api/super-admin/')) {
        if (workshopId || !isPrincipal(auth)) throw new HttpError(403, 'Accès super administrateur requis.');
        const repo = nodeNotificationRepository(platformDB);
        if (pathname === '/api/super-admin/registrations' && req.method === 'GET') {
          return json(res, 200, await listRegistrationRequests(repo, new URL(req.url, origin).searchParams.get('status') || 'all'));
        }
        const review = pathname.match(/^\/api\/super-admin\/registrations\/([^/]+)\/review$/);
        if (review && req.method === 'POST') {
          const body = await readJSON(req, 4096), at = now();
          const result = await reviewRegistrationRequest(repo, review[1], body, {now, reviewer: auth.email,
            guard: {sql: "EXISTS(SELECT 1 FROM sessions s JOIN admin a ON a.id=s.admin_id WHERE s.token_hash=? AND s.csrf=? AND s.expires_at>? AND s.seen_at>? AND a.role='admin')", values: [auth.token_hash, auth.csrf, at, at - idleMs]},
            approvalConflict: row=>({sql:'EXISTS(SELECT 1 FROM admin WHERE email=?) OR EXISTS(SELECT 1 FROM staff_admins WHERE email=?) OR EXISTS(SELECT 1 FROM saas_workshops WHERE email=?)',values:[row.email,row.email,row.email]}),
            approvalStatements: (row, approval) => {
              if (platformDB.prepare('SELECT 1 FROM admin WHERE email=? UNION ALL SELECT 1 FROM staff_admins WHERE email=?').get(row.email,row.email)) throw new HttpError(409, 'Cette adresse possède déjà un compte.');
              const store = emptyStore(); store.settings.workshop = row.workshop_name; store.settings.owner = row.name.slice(0,80);
              return provisioningStatements(row, {...approval, store}, 'node');
            },
          });
          return json(res, 200, result);
        }
        throw new HttpError(404, 'Route introuvable.');
      }
      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        if(auth.staff_id)platformDB.prepare('DELETE FROM staff_sessions WHERE token_hash=? AND workshop_id=?').run(auth.token_hash,workshopKey(workshopId));
        else db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(auth.token_hash);
        platformDB.prepare('DELETE FROM saas_session_index WHERE token_hash=?').run(auth.token_hash);
        res.setHeader('Set-Cookie', cookie('', 0));
        return json(res, 200, { ok: true });
      }
      if (pathname === '/api/auth/password' && req.method === 'POST') {
        throttle('password:' + (auth.staff_id||auth.admin_id), 5, HOUR / 4, res);
        const body = await readJSON(req, 4096);
        try { checkPassword(body.newPassword); } catch (error) { throw new HttpError(400, error.message); }
        if(auth.staff_id){
          const staff=platformDB.prepare('SELECT password_hash FROM staff_admins WHERE id=? AND workshop_id=? AND enabled=1').get(auth.staff_id,workshopKey(workshopId));
          if(!staff)throw new HttpError(401,'Connexion administrateur requise.');
          const encoded=await withHash(async()=>{if(!await verifyPassword(body.currentPassword,staff.password_hash))throw new HttpError(400,'Mot de passe actuel incorrect.');return hashPassword(body.newPassword);});
          db.exec('BEGIN IMMEDIATE');try{
            const fresh=session(req,false);if(fresh.staff_id!==auth.staff_id)throw new HttpError(401,'La session a changé.');
            const changed=platformDB.prepare('UPDATE staff_admins SET password_hash=?,updated_at=? WHERE id=? AND workshop_id=? AND enabled=1 AND password_hash=?').run(encoded,now(),auth.staff_id,workshopKey(workshopId),staff.password_hash);
            if(changed.changes!==1)throw new HttpError(409,'Le compte a changé. Reconnectez-vous.');
            platformDB.prepare('DELETE FROM staff_sessions WHERE staff_id=? AND workshop_id=?').run(auth.staff_id,workshopKey(workshopId));db.exec('COMMIT');
          }catch(error){db.exec('ROLLBACK');throw error;}
          res.setHeader('Set-Cookie',cookie('',0));return json(res,200,{ok:true});
        }
        const admin = db.prepare('SELECT password_hash FROM admin WHERE id = 1').get();
        const encoded = await withHash(async () => {
          if (!await verifyPassword(body.currentPassword, admin.password_hash)) throw new HttpError(400, 'Mot de passe actuel incorrect.');
          return hashPassword(body.newPassword);
        });
        db.exec('BEGIN IMMEDIATE');
        try {
          // Recheck the session and old hash after the asynchronous password computation.
          session(req, false);
          const changed = db.prepare('UPDATE admin SET password_hash = ? WHERE id = 1 AND password_hash = ?').run(encoded, admin.password_hash);
          if (!changed.changes) throw new HttpError(409, 'Le compte a changé. Reconnectez-vous.');
          db.prepare('DELETE FROM sessions').run();
          db.exec('COMMIT');
        } catch (error) { db.exec('ROLLBACK'); throw error; }
        res.setHeader('Set-Cookie', cookie('', 0));
        return json(res, 200, { ok: true });
      }
      const accessRoute = pathname.match(/^\/api\/admin\/client-access\/([^/]+)$/);
      if (accessRoute) {
        let clientId;
        try { clientId = decodeURIComponent(accessRoute[1]); } catch { throw new HttpError(400, 'Client invalide.'); }
        if (!(workshop().clients || []).some(item => item.id === clientId)) throw new HttpError(404, 'Client introuvable.');
        if (req.method === 'GET') {
          return json(res, 200, { access: clientAccess(db.prepare('SELECT * FROM client_accounts WHERE client_id = ?').get(clientId)) });
        }
        if (req.method === 'POST') {
          throttle('client-access:' + (auth.staff_id||auth.admin_id), 30, HOUR / 4, res);
          const body = parsedBody || await readJSON(req, 4096), address = email(body.email);
          if (!address) throw new HttpError(400, 'Adresse e-mail invalide.');
          if (address === db.prepare('SELECT email FROM admin WHERE id = 1').get()?.email) {
            throw new HttpError(400, 'L’adresse administrateur ne peut pas servir d’accès client.');
          }
          if(platformDB.prepare('SELECT 1 FROM staff_admins WHERE email=? AND workshop_id=?').get(address,workshopKey(workshopId)))throw new HttpError(400,'Adresse administrateur réservée.');
          try { checkPassword(body.password, CLIENT_PASSWORD_MIN); } catch (error) { throw new HttpError(400, error.message); }
          const encoded = await withHash(() => hashPassword(body.password, CLIENT_PASSWORD_MIN));
          db.exec('BEGIN IMMEDIATE');
          try {
            session(req, false);
            if (!(workshop().clients || []).some(item => item.id === clientId)) throw new HttpError(404, 'Client introuvable.');
            if (address === db.prepare('SELECT email FROM admin WHERE id = 1').get()?.email) throw new HttpError(400, 'Adresse administrateur réservée.');
            if(platformDB.prepare('SELECT 1 FROM staff_admins WHERE email=? AND workshop_id=?').get(address,workshopKey(workshopId)))throw new HttpError(400,'Adresse administrateur réservée.');
            const duplicate = db.prepare('SELECT client_id FROM client_accounts WHERE email = ? AND client_id != ?').get(address, clientId);
            if (duplicate) throw new HttpError(409, 'Cette adresse possède déjà un accès client.');
            db.prepare(`INSERT INTO client_accounts(client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,1,?,?)
              ON CONFLICT(client_id) DO UPDATE SET email=excluded.email,password_hash=excluded.password_hash,enabled=1,updated_at=excluded.updated_at`)
              .run(clientId, address, encoded, now(), now());
            db.prepare('DELETE FROM client_sessions WHERE client_id = ?').run(clientId);
            db.exec('COMMIT');
          } catch (error) { db.exec('ROLLBACK'); throw error; }
          return json(res, 200, { access: clientAccess(db.prepare('SELECT * FROM client_accounts WHERE client_id = ?').get(clientId)) });
        }
        if (req.method === 'DELETE') {
          db.exec('BEGIN IMMEDIATE');
          try {
            session(req, false);
            db.prepare('UPDATE client_accounts SET enabled=0,updated_at=? WHERE client_id=?').run(now(), clientId);
            db.prepare('DELETE FROM client_sessions WHERE client_id = ?').run(clientId);
            db.exec('COMMIT');
          } catch (error) { db.exec('ROLLBACK'); throw error; }
          return json(res, 200, { access: clientAccess(db.prepare('SELECT * FROM client_accounts WHERE client_id = ?').get(clientId)) });
        }
        throw new HttpError(405, 'Méthode non autorisée.');
      }
      if (pathname === '/api/store' && req.method === 'GET') {
        return json(res, 200, workshop());
      }
      const notificationResponse = await notificationAdminRequest({
        pathname, method: req.method, searchParams: new URL(req.url, origin).searchParams,
        readJSON: max => readJSON(req, max), repo: notificationRepo, config: mailConfig,
        readStore: () => notificationView(workshop()),
        tokenHash: auth.token_hash, idleMs, workshopId, now, dispatch: dispatchNotifications,
      });
      if (notificationResponse) return json(res, 200, notificationResponse);
      if (pathname === '/api/store' && req.method === 'PUT') {
        const body = await readJSON(req, 20 * 1024 * 1024);
        session(req, false); // Authentication may expire while a large upload is arriving.
        if (!Number.isSafeInteger(body.revision) || body.revision < 0 || body.revision >= 1e9) throw new HttpError(400, 'Révision invalide.');
        let data;
        try { data = validateStore(body.data); } catch (error) { throw new HttpError(400, error.message); }
        // Older bundles discard client fields during normalization; never let them overwrite the new model.
        if (!Array.isArray(body.data?.clients) || (mailConfig.configured && body.mode === undefined)) throw new HttpError(409, 'Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les données.');
        const mode = body.mode === undefined ? 'edit' : body.mode;
        if (!['edit', 'restore', 'reset'].includes(mode)) throw new HttpError(400, 'Mode de sauvegarde invalide.');
        data.revision = body.revision + 1;
        db.exec('BEGIN IMMEDIATE');
        try {
          session(req, false);
          const before = workshop();
          assertIntakeMetadataPreserved(before, data, mode);
          assertProposalEditPreserved(before, data, mode);
          // Legacy bundles strip the new price field; a deliberate reset uses null.
          const missingInterventionCosts = new Set(data.repairs.filter(repair => repair.interventionCost === undefined).map(repair => repair.id));
          if (mode === 'edit' && before.repairs.some(repair => repair.interventionCost != null
            && missingInterventionCosts.has(repair.id))) {
            throw new HttpError(409, 'Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les coûts d’intervention.');
          }
          // A payment is cleared explicitly with null, never by a bundle that omits the field.
          const missingPayments = new Set(data.repairs.filter(repair => repair.payment === undefined).map(repair => repair.id));
          if (mode === 'edit' && before.repairs.some(repair => repair.payment != null
            && missingPayments.has(repair.id))) {
            throw new HttpError(409, 'Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les paiements.');
          }
          // Clearing client-supplied parts is explicit with []; older editors omit the field.
          const missingClientParts = new Set(data.repairs.filter(repair => repair.clientParts === undefined).map(repair => repair.id));
          if (mode === 'edit' && before.repairs.some(repair => repair.clientParts?.length
            && missingClientParts.has(repair.id))) {
            throw new HttpError(409, 'Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les pièces demandées au client.');
          }
          const notifications = mode === 'edit' && mailConfig.configured
            ? repairNotifications(before, notificationView(data), {origin: mailConfig.portalOrigin, workshopId, now: now()}) : [];
          const changed = db.prepare('UPDATE workshop SET revision = ?, data = ? WHERE id = 1 AND revision = ?')
            .run(data.revision, JSON.stringify(data), body.revision);
          if (!changed.changes) throw new HttpError(409, 'L’atelier a changé dans une autre session. Rechargez les données avant de réessayer.');
          for (const batch of notificationBatches(notifications)) db.prepare(insertNotificationsSQL).run(batch);
          if (mode !== 'edit') db.prepare(`UPDATE repair_notifications SET status='cancelled',claim_token='',lease_until=0,
            error='L’atelier a été restauré ou réinitialisé.' WHERE status='pending'`).run();
          db.prepare(`UPDATE client_accounts SET enabled=0,updated_at=? WHERE enabled=1
            AND client_id NOT IN (SELECT value FROM json_each(?))`).run(now(), JSON.stringify(data.clients.map(client => client.id)));
          db.prepare('DELETE FROM client_sessions WHERE client_id IN (SELECT client_id FROM client_accounts WHERE enabled=0)').run();
          db.exec('COMMIT');
        } catch (error) { db.exec('ROLLBACK'); throw error; }
        dispatchNotifications();
        return json(res, 200, data);
      }
      throw new HttpError(404, 'Route introuvable.');
    } catch (error) {
      const status = error instanceof MarketingSummaryError || error instanceof StaffAdminError || error instanceof HttpError || error instanceof NotificationError || error instanceof RegistrationError || error instanceof ClientPartAvailabilityError || error instanceof RepairIntakeError || error instanceof RepairProposalError ? error.status : 500;
      if (status === 500) console.error('Erreur interne de l’API', error.code || error.name); // Never log request bodies, passwords or cookies.
      if (status === 404 && distPath && !res.headersSent && !res.destroyed && ['GET', 'HEAD'].includes(req.method) && !(req.url || '/').startsWith('/api/') && wantsNotFoundPage(req.headers.accept)) {
        const page = await readFile(path.join(distPath, NOT_FOUND_PAGE)).catch(() => null);
        if (page) { res.writeHead(404, {'Content-Type': 'text/html; charset=utf-8', 'Content-Length': page.length}); return res.end(req.method === 'HEAD' ? undefined : page); }
      }
      if (!res.headersSent && !res.destroyed) json(res, status, { error: status === 500 ? 'Erreur interne du serveur.' : error.message });
    }
  };
  const server = createServer((req,res) => handleRequest(req,res));
  server.requestTimeout = 30000;
  server.headersTimeout = 10000;
  server.on('listening', () => {
    if (mailConfig.serviceConfigured && notificationPollingMs > 0) {
      dispatchNotifications();
      notificationTimer = setInterval(dispatchNotifications, notificationPollingMs);
      notificationTimer.unref();
    }
  });
  server.on('close', () => {
    clearInterval(notificationTimer);
    if (database) return;
    const pendingJob = platformNotificationJob || notificationJob;
    if (pendingJob) void pendingJob.finally(() => db.close()).catch(() => {});
    else db.close();
  });
  return { server, db, processNotifications, handleRequest };
}
