import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {adminDeliveryRequest,applyAdminDelivery} from '../server/repair-deliveries.mjs';
import {repairNotifications} from '../server/repair-notifications.mjs';
const require=createRequire(import.meta.url),d=require('./.compiled/domain.cjs');
const shipping={method:'shipping',recipient:'Camille Exemple',address:'Adresse de recette fictive\n94270 Ville exemple',phone:''};
const pickup={method:'pickup',recipient:'',address:'',phone:''};
function fixture(){
  const s=d.emptyStore(),client=d.createClient(s,{name:'Client fictif',email:'client@example.invalid',phone:'',address:'',notes:''});
  const r=d.createRepairAdmission(s,{clientId:client.id,brand:'Nintendo',model:'Switch',serial:'',accessories:'',title:'Recette récupération',symptoms:'Panne fictive',priority:'normale',dueDate:''});
  d.moveRepair(s,r.id,'terminee');return {s,client,r};
}
function unchanged(f,run){const before=JSON.stringify(f.s);assert.throws(run);assert.equal(JSON.stringify(f.s),before);}

test('A client chooses free pickup or shipping only for their completed repair',()=>{
  for(const input of [pickup,shipping]){
    const f=fixture(),before=structuredClone(f.s);
    assert.equal(d.chooseRepairDelivery(f.s,f.client.id,f.r.id,input),true);
    assert.equal(f.r.delivery.method,input.method);assert.ok(f.r.delivery.id);assert.ok(f.r.delivery.requestedAt);assert.equal(f.r.delivery.completedAt,'');
    assert.equal(f.r.stage,'terminee');assert.deepEqual(f.s.consoles,before.consoles);assert.deepEqual(f.s.parts,before.parts);assert.deepEqual(f.r.payment,before.repairs[0].payment);
    assert.deepEqual(d.validateStore(f.s).repairs[0].delivery,f.r.delivery);
  }
});
test('Delivery retries are idempotent and cannot silently replace the confirmed choice or address',()=>{
  const f=fixture();d.chooseRepairDelivery(f.s,f.client.id,f.r.id,shipping);const before=JSON.stringify(f.s);
  assert.equal(d.chooseRepairDelivery(f.s,f.client.id,f.r.id,shipping),false);assert.equal(JSON.stringify(f.s),before);
  unchanged(f,()=>d.chooseRepairDelivery(f.s,f.client.id,f.r.id,pickup));
  unchanged(f,()=>d.chooseRepairDelivery(f.s,f.client.id,f.r.id,{...shipping,address:'Autre adresse'}));
});
test('Premature, foreign and malformed delivery choices leave all workshop data intact',()=>{
  const f=fixture();
  unchanged(f,()=>d.chooseRepairDelivery(f.s,'foreign-client',f.r.id,shipping));
  for(const input of [null,[],{...shipping,method:'drone'},{...shipping,address:''},{...shipping,recipient:''},{...shipping,address:'x'.repeat(1001)},{...shipping,phone:'Test\0'},{...pickup,address:'Adresse ignorée'},{...shipping,completedAt:d.now()}])unchanged(f,()=>d.chooseRepairDelivery(f.s,f.client.id,f.r.id,input));
  d.moveRepair(f.s,f.r.id,'diagnostic');unchanged(f,()=>d.chooseRepairDelivery(f.s,f.client.id,f.r.id,shipping));
});
test('Only the current choice can be handed over and shipping requires a tracking reference',()=>{
  for(const input of [pickup,shipping]){
    const f=fixture();d.chooseRepairDelivery(f.s,f.client.id,f.r.id,input);const id=f.r.delivery.id;
    unchanged(f,()=>d.completeRepairDelivery(f.s,f.r.id,'stale','EXEMPLE-SUIVI'));
    if(input.method==='shipping')unchanged(f,()=>d.completeRepairDelivery(f.s,f.r.id,id,''));
    else unchanged(f,()=>d.completeRepairDelivery(f.s,f.r.id,id,'Suivi indu'));
    const tracking=input.method==='shipping'?'EXEMPLE-SUIVI':'';
    assert.equal(d.completeRepairDelivery(f.s,f.r.id,id,tracking),true);assert.ok(f.r.delivery.completedAt);assert.equal(f.r.delivery.tracking,tracking);
    const before=JSON.stringify(f.s);assert.equal(d.completeRepairDelivery(f.s,f.r.id,id,tracking),false);assert.equal(JSON.stringify(f.s),before);
    unchanged(f,()=>d.moveRepair(f.s,f.r.id,'diagnostic'));d.validateStore(f.s);
  }
});
test('Backups reject inconsistent handover records without removing valid historical evidence',()=>{
  const f=fixture();d.chooseRepairDelivery(f.s,f.client.id,f.r.id,shipping);
  for(const change of [x=>x.method='unknown',x=>x.id='',x=>x.address='',x=>x.requestedAt='today',x=>x.completedAt='2000-01-01T00:00:00.000Z',x=>x.tracking='Sans expédition',x=>x.extra='forged']){
    const data=structuredClone(f.s);change(data.repairs[0].delivery);assert.throws(()=>d.validateStore(data));
  }
});

function siteRequest(stage='attente-envoi'){
  const f=fixture();f.r.publicRequestId=d.uid();f.r.stage=stage;f.r.completedAt='';f.r.tests=[];f.s.consoles[0].state=stage==='attente-envoi'?'en-panne':'en-reparation';f.s.consoles[0].location='En attente d’envoi';
  d.validateStore(f.s);return f;
}
test('A site request repaired at the counter closes in one step, without inventing a payment',()=>{
  for(const stage of ['attente-envoi','reception','diagnostic','reparation','tests']){
    const f=siteRequest(stage);assert.equal(d.canCloseRepairInShop(f.r),true,stage);assert.equal(d.closeRepairInShop(f.s,f.r.id),true);
    assert.equal(f.r.stage,'terminee');assert.ok(f.r.completedAt);assert.equal(f.r.payment,null);assert.equal(f.r.proposal,undefined);
    assert.equal(f.r.delivery.method,'pickup');assert.equal(d.deliveredAtCounter(f.r.delivery),true);
    assert.equal(f.s.consoles[0].state,'fonctionnelle');assert.equal(f.s.consoles[0].location,'Remise au client');
    assert.match(f.s.events[0].text,/venu en boutique/);d.validateStore(f.s);
    const before=JSON.stringify(f.s);assert.equal(d.closeRepairInShop(f.s,f.r.id),false,'a retry changes nothing');assert.equal(JSON.stringify(f.s),before);
    unchanged(f,()=>d.moveRepair(f.s,f.r.id,'diagnostic'));
  }
});
test('Closing at the counter never overrides an answer, a return, a chosen delivery or a workshop file',()=>{
  const own=fixture();unchanged(own,()=>d.closeRepairInShop(own.s,own.r.id));
  const pending=siteRequest('diagnostic');d.publishRepairProposal(pending.s,pending.r.id,{kind:'repair',description:'Intervention fictive',repairAmount:50,buybackAmount:null,returnFee:0,bankInstructions:'Consignes fictives'});
  const proposal=pending.r.proposal;assert.equal(d.canCloseRepairInShop(pending.r),false);unchanged(pending,()=>d.closeRepairInShop(pending.s,pending.r.id));
  assert.equal(d.canCloseRepairInShop({...pending.r,proposal:{...proposal,decision:'repair'}}),true);
  for(const decision of ['return','buyback'])assert.equal(d.canCloseRepairInShop({...pending.r,proposal:{...proposal,decision}}),false);
  for(const stage of ['irreparable','abandonnee'])assert.equal(d.canCloseRepairInShop({...pending.r,proposal:undefined,stage}),false);
  const ready=fixture();ready.r.publicRequestId=d.uid();assert.equal(d.canCloseRepairInShop(ready.r),true,'finished, nothing chosen online yet');
  const chosen=fixture();chosen.r.publicRequestId=d.uid();d.chooseRepairDelivery(chosen.s,chosen.client.id,chosen.r.id,shipping);
  unchanged(chosen,()=>d.closeRepairInShop(chosen.s,chosen.r.id));
});
test('The counter request is strict and sends one handover message, not a choice to make online',()=>{
  assert.deepEqual(adminDeliveryRequest({revision:3,action:'close-in-shop'}),{revision:3,action:'close-in-shop'});
  for(const body of [{action:'close-in-shop'},{revision:-1,action:'close-in-shop'},{revision:3,action:'close-in-shop',cost:5},{revision:3,action:'other'}])assert.throws(()=>adminDeliveryRequest(body));
  const f=siteRequest(),before=structuredClone(f.s);assert.equal(applyAdminDelivery(f.s,f.r.id,{revision:0,action:'close-in-shop'},d),true);f.s.revision=before.revision+1;
  const rows=repairNotifications(before,f.s,{origin:'https://atelier.example.invalid'}).map(row=>JSON.parse(row.payload)).filter(item=>item.audience==='client');
  assert.deepEqual(rows.map(item=>[item.eventType,item.deliveryMethod]),[['delivery-completed','pickup']]);
});
