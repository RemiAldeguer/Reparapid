import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const compiled = await build({entryPoints: ['src/workshop-administrators.tsx'], bundle: true, write: false,
  platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react-dom'], loader: {'.css': 'empty'}, logLevel: 'silent'});
const imported = {exports: {}};
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(createRequire(import.meta.url), imported, imported.exports);
const {administratorMutation, WorkshopAdministratorsPanel, AdministratorsList, AdministratorDialog} = imported.exports;
const principal = {id: 'principal', name: '', email: 'principal@example.invalid', enabled: true, isPrincipal: true, createdAt: null, updatedAt: null};
const member = {id: '11111111-2222-4333-8444-555555555555', name: 'Camille Exemple', email: 'camille@example.invalid', enabled: true, isPrincipal: false, createdAt: 1, updatedAt: 1};
const currentPassword = 'SYNTHETIC current phrase', newPassword = 'SYNTHETIC new phrase';
const values = fields => {const form = new FormData();for (const [name,value] of Object.entries(fields))form.set(name,value);return form;};

test('administrator mutations carry only the frozen DTO and require principal reauthentication', () => {
  assert.deepEqual(administratorMutation({kind: 'create'}, values({name: ' Camille Exemple ', email: ' camille@example.invalid ', password: newPassword, confirmation: newPassword, currentPassword})),
    {url: '/api/admin/administrators', method: 'POST', body: {name: 'Camille Exemple', email: 'camille@example.invalid', password: newPassword, currentPassword}});
  assert.deepEqual(administratorMutation({kind: 'status', target: member}, values({currentPassword})),
    {url: '/api/admin/administrators/' + member.id, method: 'PUT', body: {enabled: false, currentPassword}});
  assert.deepEqual(administratorMutation({kind: 'password', target: member}, values({newPassword, confirmation: newPassword, currentPassword})),
    {url: '/api/admin/administrators/' + member.id + '/password', method: 'POST', body: {newPassword, currentPassword}});
  assert.throws(() => administratorMutation({kind: 'create'}, values({name: 'Camille', email: member.email, password: newPassword, confirmation: newPassword})), /mot de passe actuel/i);
});

test('confirmation, password boundaries and protected principal are enforced before sending', () => {
  for (const password of ['court', 'a'.repeat(129)]) assert.throws(() => administratorMutation({kind: 'password', target: member}, values({newPassword: password, confirmation: password, currentPassword})), /15.*128/);
  assert.throws(() => administratorMutation({kind: 'password', target: member}, values({newPassword, confirmation: 'different', currentPassword})), /correspondent/);
  for (const kind of ['status', 'password']) assert.throws(() => administratorMutation({kind, target: principal}, values({currentPassword, newPassword, confirmation: newPassword})), /principal/i);
  assert.throws(() => administratorMutation({kind: 'create'}, values({name: 'Camille\u0000', email: member.email, password: newPassword, confirmation: newPassword, currentPassword})), /nom/i);
});

test('missing or false capability hides the panel and only members expose management actions', () => {
  for (const canManageAdmins of [undefined, false]) assert.equal(renderToStaticMarkup(React.createElement(WorkshopAdministratorsPanel, {canManageAdmins})), '');
  const html = renderToStaticMarkup(React.createElement(AdministratorsList, {administrators: [principal, member], onAction() {}}));
  const firstRow = /<li\b[^>]*>([^]*?)<\/li>/.exec(html)[0];
  assert.match(firstRow, /Compte principal/);
  assert.doesNotMatch(firstRow, /<button/);
  assert.match(html, /Désactiver l’accès de Camille Exemple/);
  assert.match(html, /Changer le mot de passe de Camille Exemple/);
});

test('creation and reset dialogs label every secret and expose no role or workshop selector', () => {
  for (const action of [{kind: 'create'}, {kind: 'password', target: member}]) {
    const html = renderToStaticMarkup(React.createElement(AdministratorDialog, {action, onClose() {}, onSaved() {}}));
    const current = /<input\b[^>]*name="currentPassword"[^>]*>/.exec(html)[0];
    assert.match(current, /required/);
    assert.match(current, /autoComplete="current-password"/i);
    const field = action.kind === 'create' ? 'password' : 'newPassword';
    const secret = new RegExp('<input\\b[^>]*name="' + field + '"[^>]*>').exec(html)[0];
    assert.match(secret, /minLength="15"/i);
    assert.match(secret, /maxLength="128"/i);
    assert.match(html, /name="confirmation"/);
    assert.doesNotMatch(html, /name="(?:role|workshopId)"|SYNTHETIC current|SYNTHETIC new/);
  }
});
