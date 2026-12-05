import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import * as d from '../../src/domain.ts';
import {faultSuggestions} from '../../src/repair-intake-domain.ts';

test('import CLI loads validators for packages, proposals and deliveries before opening any database',async()=>{
  const store=d.emptyStore();
  store.settings.publicRepairPackages=[{id:'package_fixture',modelId:'ps5',fault:faultSuggestions('ps5')[0],label:'Intervention fictive',amount:0,priceMode:'fixed',includes:'Intervention de test',published:true}];
  const client=d.createClient(store,{name:'Client fictif',email:'client@example.invalid',phone:'',address:'',notes:''});
  const repair=d.createRepairAdmission(store,{clientId:client.id,brand:'Sony',model:'PS5',serial:'',accessories:'',title:'Console fictive',symptoms:'Panne fictive',priority:'normale',dueDate:''});
  d.moveRepair(store,repair.id,'diagnostic');
  d.publishRepairProposal(store,repair.id,{kind:'repair',description:'Diagnostic fictif',repairAmount:0,buybackAmount:null,returnFee:0,bankInstructions:''});
  d.decideRepairProposal(store,repair.id,store.repairs[0].proposal.id,'repair');
  d.moveRepair(store,repair.id,'terminee');
  d.chooseRepairDelivery(store,client.id,repair.id,{method:'pickup',recipient:'',address:'',phone:''});
  const expected=d.validateStore(store);
  // Invalid arguments stop the real entry point before config/PDO. Its shutdown
  // callback exercises exactly the classes loaded by that CLI, in a fresh process.
  const entry=Buffer.from(fileURLToPath(new URL('../../ovh/php/bin/import-snapshot.php',import.meta.url))).toString('base64');
  const probe='<?php\n$entry=base64_decode('+JSON.stringify(entry)+');'+String.raw`
    $fixture=json_decode(stream_get_contents(STDIN),false,512,JSON_THROW_ON_ERROR);
    register_shutdown_function(static function()use($fixture){
      try{echo json_encode(['ok'=>true,'store'=>Reparapid\Ovh\Domain::validateStore($fixture)],JSON_THROW_ON_ERROR);}
      catch(Throwable){echo json_encode(['ok'=>false]);}
    });
    $argv=['import-snapshot.php'];require $entry;
  `;
  const directory=await mkdtemp(path.join(tmpdir(),'reparapid-import-bootstrap-'));
  try{
    const runner=path.join(directory,'probe.php');await writeFile(runner,probe);
    const run=spawnSync(process.env.PHP_BINARY||process.env.PHP_BIN||'php',[runner],{input:JSON.stringify(expected),encoding:'utf8'});
    assert.ifError(run.error);assert.equal(run.status,1,'Invalid import arguments must be refused: '+run.stderr);
    assert.equal(run.stderr,'Import refusé : vérifier le snapshot privé, la configuration et la cible vide.\n');
    const result=JSON.parse(run.stdout);assert.equal(result.ok,true,'CLI dependency graph is incomplete');assert.deepEqual(result.store,expected);
  }finally{await rm(directory,{recursive:true,force:true});}
});
