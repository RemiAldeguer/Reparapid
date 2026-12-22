import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const compiled = await build({entryPoints: ['src/console-origin-domain.ts'], bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent'});
const origin = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const now = Date.parse('2026-12-22T12:00:00Z'), ago = days => new Date(now - days * 86_400_000).toISOString();
const repair = (id, consoleId, stage, extra = {}) => ({id, consoleId, stage, createdAt: ago(1), ...extra});
const site = {publicRequestId: '11111111-1111-4111-8111-111111111111'};
const data = {
  consoles: ['a', 'b', 'c', 'd'].map(id => ({id, archived: id === 'd'})),
  repairs: [
    repair('1', 'a', 'attente-envoi', {...site, createdAt: ago(8)}),
    repair('2', 'b', 'terminee', {...site, payment: {amount: 79.99}}),
    repair('3', 'b', 'reparation'),
    repair('4', 'c', 'tests', {payment: {amount: 20}}),
    repair('5', 'd', 'terminee', {...site, delivery: {completedAt: ago(1)}}),
  ],
};

test('the origin comes from the request identifier stamped by the site', () => {
  assert.deepEqual(data.repairs.map(origin.repairOrigin), ['reparapid', 'reparapid', 'workshop', 'workshop', 'reparapid']);
  assert.equal(origin.consoleOrigin(data, 'b'), 'reparapid', 'a later counter repair does not change where the console came from');
  assert.equal(origin.consoleOrigin(data, 'c'), 'workshop');
  assert.equal(origin.consoleOrigin(data, 'never-repaired'), 'workshop');
});
test('announced consoles are never counted as present in the workshop', () => {
  assert.deepEqual(origin.originSummary(data, 'reparapid'), {awaited: 1, inWorkshop: 0, ready: 1, received: 79.99, consoles: 2});
  assert.deepEqual(origin.originSummary(data, 'workshop'), {awaited: 0, inWorkshop: 2, ready: 0, received: 20, consoles: 1});
  assert.equal(origin.consoleAwaited(data, 'a'), true);
  assert.equal(origin.consoleAwaited(data, 'b'), false);
});
test('only requests older than the threshold are reported late', () => {
  assert.deepEqual(origin.lateArrivals(data, now).map(item => item.id), ['1']);
  assert.deepEqual(origin.lateArrivals(data, now - 2 * 86_400_000), []);
});
test('filters count every origin and ignore unknown values', () => {
  assert.deepEqual(origin.originCounts(data.repairs, origin.repairOrigin), {all: 5, reparapid: 3, workshop: 2});
  assert.equal(origin.parseOrigin('reparapid'), 'reparapid');
  assert.equal(origin.parseOrigin('<script>'), 'all');
  assert.equal(origin.hasSiteRequests({repairs: [repair('9', 'c', 'tests')]}), false);
});
