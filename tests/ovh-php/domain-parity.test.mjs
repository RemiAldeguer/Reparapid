import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {clientPortal} from '../../server/client-portal.mjs';
const require=createRequire(import.meta.url),d=require('../.compiled/domain.cjs'),intake=require('../.compiled/repair-intake-domain.cjs'),delivery=require('../.compiled/repair-delivery-domain.cjs');
const runner=fileURLToPath(new URL('./domain-runner.php',import.meta.url));
function php(input){const p=spawnSync(process.env.PHP_BIN||'php',[runner],{input:typeof input==='string'?input:JSON.stringify(input),encoding:'utf8'});assert.ifError(p.error);assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);}
function parity(op,value,fn){let expected;try{expected={ok:true,value:fn(value)};}catch{expected={ok:false};}const actual=php({op,value});assert.equal(actual.ok,expected.ok,JSON.stringify({op,value,error:actual.error}));if(expected.ok)assert.deepEqual(actual.value,JSON.parse(JSON.stringify(expected.value)));}
function fixture(){const s=d.emptyStore(),c=d.createClient(s,{name:'Client fictif',email:'client@example.invalid',phone:'',address:'Adresse de test',notes:'Note privée'});d.createRepairAdmission(s,{clientId:c.id,brand:'Nintendo',model:'Switch',serial:'TEST-FIXTURE',accessories:'',title:'Console fictive',symptoms:'Panne fictive',priority:'normale',dueDate:''});return s;}
const bank={beneficiary:'Atelier fictif',iban:'FR1420041010050500013M02606',bic:'PSSTFRPPXXX',bankName:'Banque de test',instructions:'Référence du dossier'};
const intakeInput={requestId:'00000000-0000-4000-8000-000000000001',modelId:'ps5',customModel:'',selectedFaults:['La console ne s’allume plus'],description:'',serial:'',accessories:''};
test('PHP Store validation matches canonical projections, dates, optional fields and legacy stages',()=>{
 parity('store',d.emptyStore(),d.validateStore);parity('store',fixture(),d.validateStore);
 for(const mutate of [s=>{delete s.clients;},s=>s.settings.bankTransfer=bank,s=>s.settings.bankTransfer=null,s=>s.settings.publicIntake=intake.publicIntakeSettings(s),s=>s.repairs[0].interventionCost=0,s=>s.repairs[0].stage='a-commander',s=>s.repairs[0].ignored='stripped',s=>s.clients[0].ignored='stripped']){const s=fixture();mutate(s);parity('store',s,d.validateStore);}
});
test('PHP Store validation rejects malformed numeric, temporal, foreign-key and lifecycle data',()=>{
 const mutations=[s=>s.schemaVersion=2,s=>s.revision='0',s=>s.revision=-1,s=>s.settings.demo=1,s=>s.consoles[0].photos=[{id:'p',data:'data:text/html;base64,QQ==',caption:'',createdAt:d.now()}],s=>s.repairs[0].consoleId='foreign',s=>s.consoles[0].clientId='foreign',s=>s.clients.push({...s.clients[0]}),s=>s.repairs[0].interventionCost=1.001,s=>s.repairs[0].payment={amount:1,paidAt:'2026-02-31T12:00:00.000Z'},s=>s.repairs[0].stage='terminee',s=>s.repairs[0].completedAt=d.now(),s=>s.repairs[0].dueDate='2026-02-31',s=>s.repairs[0].clientParts=[{id:'cp',name:'Pièce',quantity:0,note:'',status:'en-attente',createdAt:d.now(),updatedAt:d.now()}],s=>s.parts=[{id:'p',reference:'P1',name:'P',category:'',compatibility:'',quantity:1.5,threshold:0,unitCost:1,location:'',supplier:''}],s=>s.settings.bankTransfer={...bank,iban:'FR1520041010050500013M02606'}];
 for(const mutate of mutations){const s=fixture();mutate(s);parity('store',s,d.validateStore);}
});
test('PHP bank settings enforce the canonical IBAN, text, whitelist and explicit null rules',()=>{for(const x of [bank,null,{},[],{...bank,iban:'fr14 2004 1010 0505 0001 3m02 606'},{...bank,bic:''},{...bank,secret:'forged'},{...bank,instructions:'x'.repeat(1001)},{...bank,beneficiary:'x\0y'}])parity('bank',x,d.validateBankTransferSettings);});
test('PHP intake parser matches model-specific faults, strict whitelists, trim and UTF16 limits',()=>{for(const x of [intakeInput,{...intakeInput,description:'  Explication  '},{...intakeInput,selectedFaults:['La console ne s’allume plus','La console ne s’allume plus']},{...intakeInput,modelId:'other',customModel:'  Console de test  '},{...intakeInput,modelId:'ps5-digital',selectedFaults:['Les disques ne sont plus lus']},{...intakeInput,price:0},{...intakeInput,description:'😀'.repeat(1501)},{...intakeInput,selectedFaults:[],description:''},{...intakeInput,requestId:'invalid'},{...intakeInput,description:'x\0y'}])parity('intake',x,intake.validateIntakeInput);});
test('PHP phone and accessory parsers preserve the model-derived type and reject cross-device faults or forged type fields',()=>{
 for(const x of [
  {...intakeInput,modelId:'iphone-16',selectedFaults:['Écran ou vitre cassés']},
  {...intakeInput,modelId:'joy-con-2',selectedFaults:['Joystick qui bouge seul (drift)']},
  {...intakeInput,modelId:'ipad-air',selectedFaults:['Écran tactile défectueux']},
  {...intakeInput,modelId:'other-tablet',customModel:'  Tablette fictive hors catalogue  ',selectedFaults:['La tablette ne charge plus']},
  {...intakeInput,modelId:'other-tablet',selectedFaults:['La tablette ne charge plus']},
  {...intakeInput,modelId:'ipad-air',selectedFaults:['Joystick qui bouge seul (drift)']},
  {...intakeInput,modelId:'other-phone',customModel:'  Téléphone fictif hors catalogue  ',selectedFaults:['Le téléphone ne charge plus']},
  {...intakeInput,modelId:'other-accessory',customModel:'  Accessoire fictif hors catalogue  ',selectedFaults:['Bouton ou gâchette défectueux']},
  {...intakeInput,modelId:'other-phone',selectedFaults:['Le téléphone ne charge plus']},
  {...intakeInput,modelId:'other-accessory',selectedFaults:['Bouton ou gâchette défectueux']},
  {...intakeInput,modelId:'iphone-16',customModel:'Modèle imposé',selectedFaults:['Écran ou vitre cassés']},
  {...intakeInput,modelId:'iphone-16'},
  {...intakeInput,modelId:'joy-con-2',selectedFaults:['Écran ou vitre cassés']},
  {...intakeInput,selectedFaults:['L’accessoire ne s’allume plus']},
  {...intakeInput,modelId:'iphone-16',selectedFaults:['Écran ou vitre cassés'],deviceType:'smartphone'},
  {...intakeInput,modelId:'joy-con-2',selectedFaults:['Joystick qui bouge seul (drift)'],deviceType:'accessory'},
 ])parity('intake',x,intake.validateIntakeInput);
});
test('PHP delivery input matches pickup/shipping validation and rejects forged logistics',()=>{for(const x of [{method:'pickup',recipient:'',address:'',phone:''},{method:'shipping',recipient:'Client fictif',address:'Adresse fictive\nParis',phone:''},{method:'pickup',recipient:'Client',address:'',phone:''},{method:'shipping',recipient:'',address:'',phone:''},{method:'pickup',recipient:'',address:'',phone:'',cost:0}])parity('delivery',x,delivery.validateRepairDeliveryInput);});
test('PHP client portal projects only owned public records and preserves unknown/zero estimates',()=>{for(const cost of [undefined,null,0,45.5]){const s=fixture();s.repairs[0].publicRequestId=d.uid();if(cost===undefined)delete s.repairs[0].interventionCost;else s.repairs[0].interventionCost=cost;const id=s.clients[0].id;const actual=php({op:'portal',store:s,clientId:id});assert.equal(actual.ok,true,actual.error);assert.deepEqual(actual.value,clientPortal(d.validateStore(s),id,d.repairTotalCost,d.bankTransferInstructions));assert.ok(!JSON.stringify(actual.value).includes('Note privée'));}});

import {LEGAL_VERSION,LEGAL_CGV_TEXT} from '../../src/legal-content.mjs';
import {clientProposalRequest,adminProposalRequest,applyClientProposal,applyAdminProposal,assertProposalEditPreserved} from '../../server/repair-proposals.mjs';
import {adminDeliveryRequest,applyClientDelivery,applyAdminDelivery} from '../../server/repair-deliveries.mjs';
import {assertIntakeMetadataPreserved} from '../../server/repair-intake.mjs';
const terms=(extra={})=>({kind:'repair',description:'Intervention fictive publique',repairAmount:89.9,buybackAmount:null,returnFee:12.5,bankInstructions:'Consignes bancaires fictives',...extra});
const consent={version:LEGAL_VERSION,accepted:true,earlyStartRequested:false,earlyStartAcknowledged:false};
function diagnostic(){const s=fixture();d.moveRepair(s,s.repairs[0].id,'diagnostic');s.repairs[0].publicRequestId=d.uid();return s;}
function sanitize(value,key=''){
 if(['id','createdAt','updatedAt','publishedAt','decidedAt','paidAt','requestedAt','completedAt','transferDeclaredAt','returnPaidAt','returnedAt','buybackCompletedAt','acceptedAt'].includes(key)&&typeof value==='string')return value?'present':'';
 if(key==='transferReference')return value.replace(/-[A-Z0-9]+$/,'-SUFFIX');
 if(Array.isArray(value))return value.map(x=>sanitize(x));if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,sanitize(v,k)]));return value;
}
function scenario(s,actions){const store=structuredClone(s),rid=store.repairs[0].id,cid=store.consoles[0].clientId,results=[];
 for(const a of actions){const before=JSON.stringify(store);try{const p=store.repairs[0].proposal,pid=a.stale?'stale-id':p?.id||'missing';let changed;
  if(a.op==='publish')changed=d.publishRepairProposal(store,rid,a.input);
  else if(a.op==='move'){d.moveRepair(store,rid,a.stage);changed=JSON.stringify(store)!==before;}
  else if(a.op==='client')changed=applyClientProposal(store,a.foreign?'foreign-client':cid,rid,{proposalId:pid,action:a.action,...(a.legal?{legal:a.legal}:{})},d,{accountEmail:'client@example.invalid'});
  else if(a.op==='admin')changed=applyAdminProposal(store,rid,{proposalId:pid,action:a.action,tracking:a.tracking||''},d);
  else if(a.op==='delivery')changed=applyClientDelivery(store,cid,rid,a.input,d);
  else if(a.op==='part-available')changed=d.markClientPartAvailable(store,a.foreign?'foreign-client':cid,rid,a.partId);
  else if(a.op==='complete-delivery')changed=applyAdminDelivery(store,rid,{deliveryId:store.repairs[0].delivery?.id||'missing',tracking:a.tracking||''},d);
  else if(a.op==='close-in-shop')changed=applyAdminDelivery(store,rid,{revision:0,action:'close-in-shop'},d);
  else throw Error('Unknown fixture action');d.validateStore(store);results.push({ok:true,changed});
 }catch{results.push({ok:false,unchanged:JSON.stringify(store)===before});}}
 return {results,store,portal:clientPortal(store,cid,d.repairTotalCost,d.bankTransferInstructions)};
}
test('PHP boundary parsers reject retired actions, forged fields and stale shapes like the canonical server',()=>{
 for(const x of [{proposalId:'p',action:'return'},{proposalId:'p',action:'repair',legal:consent},{proposalId:'p',action:'withdraw'},{proposalId:'p',action:'return',legal:consent},{proposalId:'p',action:'repair',legal:{...consent,accepted:false}},{proposalId:'p',action:'repair',legal:{...consent,secret:'x'}},{proposalId:'p',action:'return',clientId:'foreign'}])parity('proposal-client-request',x,clientProposalRequest);
 for(const x of [{revision:0,action:'publish',...terms()},{revision:0,action:'confirm-return-payment',proposalId:'p'},{revision:0,action:'dispatch-return',proposalId:'p',tracking:'TEST'},{revision:0,action:'unknown',proposalId:'p'},{revision:1e9,action:'complete-buyback',proposalId:'p'},{revision:'0',action:'complete-buyback',proposalId:'p'},{revision:0,action:'complete-buyback',proposalId:'p',tracking:'FORGED'}])parity('proposal-admin-request',x,adminProposalRequest);
 for(const x of [{revision:0,action:'complete',deliveryId:'d',tracking:''},{revision:0,action:'complete',deliveryId:'d',tracking:' TEST '},{revision:0,action:'complete',deliveryId:'d',tracking:'x\0y'},{revision:0,action:'complete',deliveryId:'d',tracking:'',cost:5},{revision:0,action:'close-in-shop'},{revision:0,action:'close-in-shop',cost:5},{action:'close-in-shop'}])parity('delivery-admin-request',x,adminDeliveryRequest);
});
test('PHP proposals and included delivery mirror canonical accepted repair, snapshots, retries and owners',()=>{
 const s=diagnostic();s.settings.bankTransfer=bank;
 const actions=[{op:'publish',input:terms({bankInstructions:''})},{op:'publish',input:terms({bankInstructions:''})},{op:'move',stage:'reparation'},{op:'client',action:'repair',foreign:true,legal:consent},{op:'client',action:'repair',stale:true,legal:consent},{op:'client',action:'repair',legal:{...consent,version:'old'}},{op:'client',action:'repair',legal:consent},{op:'client',action:'repair',legal:consent},{op:'client',action:'return'},{op:'publish',input:terms({repairAmount:90})},{op:'delivery',input:{method:'pickup',recipient:'',address:'',phone:''}},{op:'move',stage:'terminee'},{op:'delivery',input:{method:'shipping',recipient:'Client fictif',address:'Adresse de test',phone:''}},{op:'delivery',input:{method:'shipping',recipient:'Client fictif',address:'Adresse de test',phone:''}},{op:'delivery',input:{method:'pickup',recipient:'',address:'',phone:''}},{op:'complete-delivery',tracking:''},{op:'complete-delivery',tracking:'TRACK-FICTIF'},{op:'complete-delivery',tracking:'TRACK-FICTIF'},{op:'move',stage:'diagnostic'}];
 const actual=php({op:'scenario',store:s,actions});assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));
});
test('PHP return and buyback workflows preserve accepted amounts, payment gates and atomic failures',()=>{
 for(const term of [terms(),terms({returnFee:0,bankInstructions:''}),terms({kind:'unrepairable',repairAmount:null,buybackAmount:0}),terms({kind:'unrepairable',repairAmount:null,buybackAmount:null})])for(const decision of ['return','buyback']){
 const s=diagnostic(),actions=[{op:'publish',input:term},{op:'client',action:decision},{op:'admin',action:'dispatch-return',tracking:'TRACK-FICTIF'},{op:'client',action:'declare-transfer'},{op:'client',action:'declare-transfer'},{op:'admin',action:'confirm-return-payment'},{op:'admin',action:'confirm-return-payment'},{op:'admin',action:'dispatch-return',tracking:'TRACK-FICTIF'},{op:'admin',action:'dispatch-return',tracking:'TRACK-FICTIF'},{op:'admin',action:'complete-buyback'},{op:'admin',action:'complete-buyback'}];const actual=php({op:'scenario',store:s,actions});assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));}
});
test('PHP validates persisted legal evidence, zero terms and rejected logistics against canonical Store',()=>{
 const s=diagnostic();d.publishRepairProposal(s,s.repairs[0].id,terms());d.decideRepairProposal(s,s.repairs[0].id,s.repairs[0].proposal.id,'repair',{version:LEGAL_VERSION,document:LEGAL_CGV_TEXT,earlyStartRequested:false,earlyStartAcknowledged:false});
 parity('store',s,d.validateStore);for(const mutate of [s=>s.repairs[0].proposal.legal.customerEmail='bad',s=>s.repairs[0].proposal.legal.acceptedAt='2020-01-01T00:00:00.000Z',s=>s.repairs[0].proposal.repairAmount=0,s=>s.repairs[0].proposal.returnPaidAt=d.now(),s=>s.repairs[0].proposal.legal.unknown=true]){const copy=structuredClone(s);mutate(copy);parity('store',copy,d.validateStore);}
 d.moveRepair(s,s.repairs[0].id,'terminee');d.chooseRepairDelivery(s,s.clients[0].id,s.repairs[0].id,{method:'pickup',recipient:'',address:'',phone:''});parity('store',s,d.validateStore);
 for(const mutate of [s=>s.repairs[0].delivery.method='shipping',s=>s.repairs[0].delivery.requestedAt='2020-01-01T00:00:00.000Z',s=>s.repairs[0].delivery.tracking='FORGED',s=>s.repairs[0].delivery.cost=5]){const copy=structuredClone(s);mutate(copy);parity('store',copy,d.validateStore);}
});
test('PHP old-editor guards preserve intake, bank, packages, received money and client terms',()=>{
 const s=diagnostic();s.settings.bankTransfer=bank;s.settings.publicRepairPackages=[];d.publishRepairProposal(s,s.repairs[0].id,terms());
 for(const mutate of [x=>delete x.settings.bankTransfer,x=>delete x.settings.publicRepairPackages,x=>delete x.repairs[0].proposal,x=>x.repairs[0].proposal.description='Changed',x=>delete x.repairs[0].publicRequestId]){const after=structuredClone(s);mutate(after);let ok=true;try{const normalized=d.validateStore(after);assertIntakeMetadataPreserved(s,normalized,'edit');assertProposalEditPreserved(s,normalized,'edit');}catch{ok=false;}assert.equal(php({op:'edit',before:s,after,mode:'edit'}).ok,ok);}
 const t=fixture();t.repairs[0].interventionCost=0;d.setRepairPayment(t,t.repairs[0].id,true);for(const key of ['payment','interventionCost']){const after=structuredClone(t);delete after.repairs[0][key];assert.equal(php({op:'edit',before:t,after,mode:'edit'}).ok,false);assert.equal(php({op:'edit',before:t,after,mode:'restore'}).ok,true);}
});

test('PHP timestamp/import edge cases retain JavaScript acceptance, including explicit null rejection',()=>{
 for(const field of ['2026-01-01T24:00:00.000Z','2026-01-01T24:01:00.000Z','2026-01-01T24:00:00.001Z','2026-01-01T00:00:00+24:00','2026-01-01T00:00:00+01:60','2026-01-01T12:34Z','2026-02-31T12:00:00Z','0000-01-01T00:00:00.000Z']){const s=fixture();s.settings.lastExportAt=field;parity('store',s,d.validateStore);}
 for(const mutate of [s=>s.clients=null,s=>s.events[0].clientId=null]){const s=fixture();mutate(s);parity('store',s,d.validateStore);}
 for(const key of ['customModel','description','serial','accessories'])parity('intake',{...intakeInput,[key]:null},intake.validateIntakeInput);
});
test('PHP preserves valid string zero identifiers and banking text, distinct from absence',()=>{
 const s=fixture(),cid=s.clients[0].id,consoleId=s.consoles[0].id,rid=s.repairs[0].id;s.clients[0].id='0';s.consoles[0].id='0';s.consoles[0].clientId='0';s.repairs[0].id='0';s.repairs[0].consoleId='0';for(const e of s.events){if(e.clientId===cid)e.clientId='0';if(e.consoleId===consoleId)e.consoleId='0';if(e.repairId===rid)e.repairId='0';}parity('store',s,d.validateStore);
 s.settings.publicIntake={...intake.publicIntakeSettings(s),address:'0',city:'0'};parity('store',s,d.validateStore);
});
test('PHP failed delivery creation after a future completion timestamp leaves the complete Store unchanged',()=>{
 const s=fixture();d.moveRepair(s,s.repairs[0].id,'terminee');s.repairs[0].completedAt='2030-01-01T00:00:00.000Z';const actions=[{op:'delivery',input:{method:'pickup',recipient:'',address:'',phone:''}}];const actual=php({op:'scenario',store:s,actions});assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));assert.deepEqual(actual.value.results,[{ok:false,unchanged:true}]);
});

test('PHP public admissions create canonical dossiers atomically and scope retry UUIDs to each client',()=>{
 const s=fixture();d.createClient(s,{name:'Deuxième client fictif',email:'second@example.invalid',phone:'',address:'',notes:''});
 const input={...intakeInput,description:'Description fictive',serial:'SERIAL-TEST'};const actual=php({op:'intake-create',store:s,intake:input,secondClient:true});assert.equal(actual.ok,true,actual.error);assert.equal(actual.value.same,true);assert.equal(actual.value.store.consoles.length,s.consoles.length+2);assert.equal(actual.value.store.repairs.length,s.repairs.length+2);
 const draft=structuredClone(s),expected=intake.createPublicRepair(draft,s.clients[0].id,input);
 for(const field of ['code','stage','title','symptoms','priority','dueDate','interventionCost','payment','clientParts','publicRequestId'])assert.deepEqual(actual.value.created.repair[field],expected.repair[field]);
 for(const field of ['code','brand','model','variant','serial','state','location','accessories','illustration','purchasePrice','estimatedValue'])assert.deepEqual(actual.value.created.console[field],expected.console[field]);
 const ownership=actual.value.store.repairs.filter(r=>r.publicRequestId===input.requestId).map(r=>actual.value.store.consoles.find(c=>c.id===r.consoleId).clientId);assert.equal(new Set(ownership).size,2);
 const before=JSON.stringify(s);assert.equal(php({op:'intake-create',store:s,intake:{...input,price:0}}).ok,false);assert.equal(JSON.stringify(s),before);
});
test('PHP phone and accessory admissions match canonical models, custom fallbacks and unpaid waiting-for-shipment dossiers',()=>{
 for(const selected of [
  {modelId:'iphone-16',model:'iPhone 16',brand:'Apple',fault:'Écran ou vitre cassés'},
  {modelId:'joy-con-2',model:'Joy-Con 2',brand:'Nintendo',fault:'Joystick qui bouge seul (drift)'},
  {modelId:'other-phone',model:'Téléphone fictif hors catalogue',brand:'Autre',customModel:'  Téléphone fictif hors catalogue  ',fault:'Le téléphone ne charge plus'},
  {modelId:'other-accessory',model:'Accessoire fictif hors catalogue',brand:'Autre',customModel:'  Accessoire fictif hors catalogue  ',fault:'Bouton ou gâchette défectueux'},
  {modelId:'galaxy-tab-s',model:'Galaxy Tab S',brand:'Samsung',fault:'Écran ou vitre cassés'},
  {modelId:'other-tablet',model:'Tablette fictive hors catalogue',brand:'Autre',customModel:'  Tablette fictive hors catalogue  ',fault:'La tablette ne charge plus'},
 ]){
  const s=fixture(),input={...intakeInput,modelId:selected.modelId,customModel:selected.customModel||'',selectedFaults:[selected.fault]};
  const actual=php({op:'intake-create',store:s,intake:input});assert.equal(actual.ok,true,actual.error);assert.equal(actual.value.same,true);
  const draft=structuredClone(s),expected=intake.createPublicRepair(draft,s.clients[0].id,input),created=actual.value.created;
  for(const field of ['code','stage','title','symptoms','priority','dueDate','interventionCost','payment','clientParts','publicRequestId'])assert.deepEqual(created.repair[field],expected.repair[field],`${selected.modelId}: ${field}`);
  for(const field of ['code','brand','model','variant','serial','state','location','accessories','illustration','purchasePrice','estimatedValue'])assert.deepEqual(created.console[field],expected.console[field],`${selected.modelId}: ${field}`);
  assert.equal(created.console.model,selected.model);assert.equal(created.console.brand,selected.brand);assert.equal(Object.hasOwn(created.console,'deviceType'),false);
  assert.equal(created.repair.stage,'attente-envoi');assert.equal(created.repair.interventionCost,null);assert.equal(created.repair.payment,null);assert.equal(Object.hasOwn(created.repair,'proposal'),false);assert.equal(Object.hasOwn(created.repair,'repairPackage'),false);
  assert.equal(actual.value.store.repairs.length,s.repairs.length+1);assert.equal(actual.value.store.consoles.length,s.consoles.length+1);assert.deepEqual(actual.value.store.parts,s.parts);
  const portal=php({op:'portal',store:actual.value.store,clientId:s.clients[0].id});assert.equal(portal.ok,true,portal.error);
  const projected=portal.value.repairs.find(repair=>repair.id===created.repair.id);assert.equal(projected.stage,'attente-envoi');assert.equal(projected.totalCost,null);
 }
});
test('PHP legacy client-piece availability keeps owner, status, closed dossiers and stock separation',()=>{
 for(const state of ['en-attente','disponible','livree','installee'])for(const closed of [false,true]){const s=fixture();if(closed)d.moveRepair(s,s.repairs[0].id,'terminee');s.repairs[0].clientParts=[{id:'cp-test',name:'Pièce fictive',quantity:1,note:'',status:state,createdAt:d.now(),updatedAt:d.now()}];
 const actions=[{op:'part-available',partId:'cp-test',foreign:true},{op:'part-available',partId:'cp-test'},{op:'part-available',partId:'cp-test'}];const actual=php({op:'scenario',store:s,actions});assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));assert.deepEqual(actual.value.store.parts,s.parts);assert.equal(actual.value.store.repairs[0].stage,s.repairs[0].stage);}
});
test('PHP public resources cannot drift away from the authoritative catalogue or legal text',()=>{
 const fs=require('node:fs');const data=JSON.parse(fs.readFileSync(fileURLToPath(new URL('../../ovh/php/resources/intake-catalog.json',import.meta.url)),'utf8'));assert.deepEqual(data.models,intake.INTAKE_MODELS);assert.deepEqual(data.faults,Object.fromEntries(intake.INTAKE_MODELS.map(m=>[m.id,intake.faultSuggestions(m.id)])));const legal=JSON.parse(fs.readFileSync(fileURLToPath(new URL('../../ovh/php/resources/legal.json',import.meta.url)),'utf8'));assert.deepEqual(legal,{version:LEGAL_VERSION,document:LEGAL_CGV_TEXT});
});
test('PHP JavaScript-number equality permits equivalent integer and float JSON spellings',()=>{
 const s=diagnostic();d.publishRepairProposal(s,s.repairs[0].id,terms({repairAmount:90}));const actions=[{op:'publish',input:terms({repairAmount:90})}];let raw=JSON.stringify({op:'scenario',store:s,actions});const marker=raw.indexOf('"actions":');raw=raw.slice(0,marker)+raw.slice(marker).replace('"repairAmount":90','"repairAmount":90.0');const actual=php(raw);assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));assert.deepEqual(actual.value.results,[{ok:true,changed:false}]);
});
test('PHP schema version uses JavaScript numeric equality without accepting booleans or strings',()=>{
 const s=fixture(),raw=JSON.stringify({op:'store',value:s}).replace('"schemaVersion":1','"schemaVersion":1.0');const actual=php(raw);assert.equal(actual.ok,true,actual.error);assert.deepEqual(actual.value,d.validateStore(s));for(const version of [true,'1',null])parity('store',{...s,schemaVersion:version},d.validateStore);
});
test('PHP treats tracking text zero as a present reference for returns and included shipping',()=>{
 for(const kind of ['return','shipping']){const s=diagnostic();const actions=kind==='return'?[{op:'publish',input:terms({returnFee:0})},{op:'client',action:'return'},{op:'admin',action:'dispatch-return',tracking:'0'}]:[{op:'publish',input:terms()},{op:'client',action:'repair',legal:consent},{op:'move',stage:'terminee'},{op:'delivery',input:{method:'shipping',recipient:'Client fictif',address:'Adresse de test',phone:''}},{op:'complete-delivery',tracking:'0'}];const actual=php({op:'scenario',store:s,actions});assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));}
 const s=diagnostic();d.publishRepairProposal(s,s.repairs[0].id,terms());s.repairs[0].proposal.tracking='0';parity('store',s,d.validateStore);
});
test('PHP inventory references apply the same Unicode case folding as canonical Store validation',()=>{
 const s=fixture(),base={id:'part-a',reference:'PIÈCE-TEST',name:'Pièce fictive',category:'',compatibility:'',quantity:1,threshold:0,unitCost:1,location:'',supplier:''};s.parts=[base,{...base,id:'part-b',reference:'pièce-test'}];parity('store',s,d.validateStore);
});
test('PHP closes a site request at the counter exactly like the canonical domain, once and only when nothing is pending',()=>{
 const close={op:'close-in-shop'},waiting=fixture();waiting.repairs[0].publicRequestId=d.uid();waiting.repairs[0].stage='attente-envoi';waiting.repairs[0].tests=[];waiting.consoles[0].state='en-panne';waiting.consoles[0].location='En attente d’envoi';
 const cases=[[waiting,[close,close,{op:'move',stage:'diagnostic'}]],[diagnostic(),[close]],[fixture(),[close]],[diagnostic(),[{op:'publish',input:terms()},close,{op:'client',action:'repair',legal:consent},{op:'move',stage:'terminee'},close]],[diagnostic(),[{op:'publish',input:terms()},{op:'client',action:'return'},close]]];
 for(const [s,actions] of cases){const actual=php({op:'scenario',store:s,actions});assert.equal(actual.ok,true,actual.error);assert.deepEqual(sanitize(actual.value),sanitize(scenario(s,actions)));}
 assert.equal(scenario(waiting,[close]).store.consoles[0].location,'Remise au client');
});
