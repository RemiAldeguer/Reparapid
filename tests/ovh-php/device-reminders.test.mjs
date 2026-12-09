import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('PHP device reminders are queued once, for the root workshop only, cancelled once the device arrived and skipped when disabled',()=>{
  const result=spawnSync(process.env.PHP_BINARY||'php',[fileURLToPath(new URL('./device-reminder-runner.php',import.meta.url))],{encoding:'utf8'});
  if(result.error)throw result.error;
  assert.equal(result.status,0,result.stderr||result.stdout);assert.equal(JSON.parse(result.stdout).ok,true);
});
