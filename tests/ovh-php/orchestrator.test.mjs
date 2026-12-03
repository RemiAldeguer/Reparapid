import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validateMysqlTarget, databaseName, discoverSuites, normalizeMysqlTestEnvironment} from '../../scripts/test-ovh-php.mjs';

test('MySQL credentials default consistently without mutating their source',()=>{
  const source=Object.freeze({PHP_BINARY:'synthetic-php'});
  const normalized=normalizeMysqlTestEnvironment(source);
  assert.notEqual(normalized,source);assert.equal(normalized.OVH_MYSQL_TEST_USER,'root');assert.equal(normalized.OVH_MYSQL_TEST_PASSWORD,'');assert.deepEqual(source,{PHP_BINARY:'synthetic-php'});
});

test('MySQL credentials keep explicit fixture values without mutating their source',()=>{
  const source=Object.freeze({OVH_MYSQL_TEST_USER:'fixture_user',OVH_MYSQL_TEST_PASSWORD:'SYNTHETIC_LOCAL_TEST_PASSWORD',PHP_BINARY:'synthetic-php'});
  const normalized=normalizeMysqlTestEnvironment(source);
  assert.notEqual(normalized,source);assert.deepEqual(normalized,source);assert.equal(normalized.OVH_MYSQL_TEST_USER,'fixture_user');assert.equal(normalized.OVH_MYSQL_TEST_PASSWORD,'SYNTHETIC_LOCAL_TEST_PASSWORD');
});

test('PHP orchestration refuses remote endpoints, existing schemas and ambiguous DSNs before connecting',()=>{
  assert.equal(validateMysqlTarget('mysql:host=127.0.0.1;port=33079;charset=utf8mb4'),'mysql:host=127.0.0.1;port=33079;charset=utf8mb4');
  for(const dsn of ['mysql:host=example.org;port=3306;charset=utf8mb4','mysql:host=localhost;port=3306;charset=utf8mb4','mysql:host=127.0.0.1;port=0;charset=utf8mb4','mysql:host=127.0.0.1;port=65536;charset=utf8mb4','mysql:host=127.0.0.1;port=3306;dbname=production;charset=utf8mb4','mysql:host=127.0.0.1;port=3306;charset=utf8mb4;unix_socket=/tmp/mysql.sock'])assert.throws(()=>validateMysqlTarget(dsn));
});

test('fresh database names are bounded and retain the accounts/lifecycle guards',()=>{
  assert.equal(databaseName('accounts-test.php','0123456789ab'),'reparapid_test_accounts_0123456789ab');
  assert.equal(databaseName('lifecycle-api-test.php','0123456789ab'),'reparapid_test_lifecycle_0123456789ab');
  assert.ok(databaseName('notification-frontcontroller.test.mjs','0123456789ab').length+9<=64);
  assert.throws(()=>databaseName('../production','0123456789ab'));
  assert.throws(()=>databaseName('storage-test.php','not-random!'));
});

test('suite discovery includes all test entry points and excludes runners and fixtures',async()=>{
  const files=await discoverSuites();
  for(const name of ['accounts-test.php','api-test.php','domain-parity.test.mjs','http-test.php','lifecycle-api-test.php','migration-export.test.mjs','migration-test.php','notification-frontcontroller.test.mjs','orchestrator.test.mjs','security-test.php','storage-test.php'])assert.ok(files.includes(name),name);
  assert.equal(files.some(name=>name.includes('runner')||name.includes('fixture')),false);
});

test('database controller preserves a real preexisting fixture and refuses unowned cleanup',{skip:!process.env.OVH_MYSQL_TEST_DSN?'Requires the complete local MySQL orchestrator':false},()=>{
  const match=/^mysql:host=127\.0\.0\.1;port=([0-9]{1,5});dbname=(reparapid_test_[a-z0-9_]+);charset=utf8mb4$/.exec(process.env.OVH_MYSQL_TEST_DSN);
  assert.ok(match,'A local disposable fixture is required');
  const invoke=commands=>{
    const result=spawnSync(process.env.PHP_BINARY,[fileURLToPath(new URL('../../scripts/test-ovh-php-db.php',import.meta.url))],{encoding:'utf8',env:process.env,input:commands.map((command,id)=>JSON.stringify({id:id+1,...command})).join('\n')+'\n'});
    assert.ifError(result.error);assert.equal(result.status,0,result.stderr);
    const responses=result.stdout.trim().split('\n').map(line=>JSON.parse(line));assert.equal(responses[0].ready,true);return responses.slice(1);
  };
  const name=match[2];
  const responses=invoke([{action:'create',name},{action:'drop',name},{action:'close'}]);
  assert.equal(responses[0].ok,false);assert.match(responses[0].error,/Collision/);
  assert.equal(responses[1].ok,false);assert.match(responses[1].error,/non créé/);
  assert.equal(responses[2].ok,true);
  const stillPresent=invoke([{action:'create',name},{action:'close'}]);
  assert.equal(stillPresent[0].ok,false,'An unowned existing database was deleted');assert.match(stillPresent[0].error,/Collision/);
});
