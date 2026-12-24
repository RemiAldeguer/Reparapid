import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {notificationConfiguration} from '../../server/notification-delivery.mjs';
import {NOTIFICATION_EVENTS, normalizeNotificationPreferences, validateNotificationPreferences, repairNotifications, renderRepairNotification, deviceReminderNotifications} from '../../server/repair-notifications.mjs';
import {notificationPreview} from '../../server/notification-preview.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
function php(input){
  const result=spawnSync(process.env.PHP_BINARY||'php',[root+'tests/ovh-php/notification-runner.php'],{input:JSON.stringify(input),encoding:'utf8'});
  if(result.error)throw result.error;
  assert.equal(result.status,0,result.stderr);
  return JSON.parse(result.stdout);
}
const canonical=input=>JSON.parse(JSON.stringify(input));
function parity(op,data,expected){const actual=php({op,...data});assert.equal(actual.ok,true,actual.error);assert.deepEqual(actual.result,canonical(expected));}
test('PHP notification preferences preserve canonical defaults and reject unknown or non-boolean choices',()=>{
  for(const value of [null,{}, {client:{created:false},shop:{diagnostic:false}}, {client:{'delivery-completed':false}}])parity('normalize',{value},normalizeNotificationPreferences(value));
  for(const value of [{},{client:{created:false}}, {shop:{'return-dispatched':false}}])parity('validate',{value},validateNotificationPreferences(value));
  for(const value of [[],{other:{}},{client:[]},{client:{created:0}},{shop:{unknown:true}}])assert.equal(php({op:'validate',value}).ok,false);
});
test('PHP notification configuration fails closed for invalid test routing without inheriting the root recipient to tenants',()=>{
  const env={RESEND_API_KEY:'synthetic-mail-test',MAIL_FROM:'RépaRapid <atelier@example.invalid>',MAIL_REPLY_TO:'contact@example.invalid',APP_ORIGIN:'https://reparapid.example.invalid'};
  for(const changes of [{},{MAIL_TEST_RECIPIENT:'test@example.invalid'},{MAIL_TEST_RECIPIENT:'bad'},{MAIL_FROM:'bad\nrecipient@example.invalid'},{MAIL_PORTAL_ORIGIN:'https://example.invalid/path'},{RESEND_API_KEY:''},{MAIL_FROM:'É'.repeat(150)+' <atelier@example.invalid>'},{MAIL_TEST_RECIPIENT:'\u00a0test@example.invalid\u00a0'},{MAIL_REPLY_TO:'ÉXEMPLE@EXAMPLE.INVALID'},{MAIL_TEST_RECIPIENTS:'FIRST@example.invalid, second@example.invalid,first@example.invalid'},{MAIL_TEST_RECIPIENT:'first@example.invalid',MAIL_TEST_RECIPIENTS:'second@example.invalid,first@example.invalid'},{MAIL_TEST_RECIPIENTS:''},{MAIL_TEST_RECIPIENTS:null},{MAIL_TEST_RECIPIENTS:['first@example.invalid']},{MAIL_TEST_RECIPIENTS:'first@example.invalid,'},{MAIL_TEST_RECIPIENTS:'first@example.invalid\n'},{MAIL_TEST_RECIPIENT:'first@example.invalid',MAIL_TEST_RECIPIENTS:'second@example.invalid'},{MAIL_TEST_RECIPIENT:'bad',MAIL_TEST_RECIPIENTS:'bad'},{MAIL_TEST_RECIPIENTS:Array.from({length:6},(_,i)=>`test${i}@example.invalid`).join(',')},{MAIL_TEST_RECIPIENTS:Array(8).fill('first@example.invalid').join(',')},{MAIL_TEST_RECIPIENTS:' '.repeat(4097)},{MAIL_SHOP_RECIPIENTS:'ADMIN1@example.invalid,admin2@example.invalid,admin3@example.invalid,admin1@example.invalid'},{MAIL_SHOP_RECIPIENTS:''},{MAIL_SHOP_RECIPIENTS:null},{MAIL_SHOP_RECIPIENTS:['admin@example.invalid']},{MAIL_SHOP_RECIPIENTS:'admin@example.invalid,'},{MAIL_SHOP_RECIPIENTS:'admin@example.invalid\n'},{MAIL_SHOP_RECIPIENTS:Array.from({length:6},(_,i)=>`admin${i}@example.invalid`).join(',')},{MAIL_SHOP_RECIPIENTS:Array(8).fill('admin@example.invalid').join(',')},{MAIL_SHOP_RECIPIENTS:' '.repeat(4097)},{MAIL_TEST_RECIPIENT:'test@example.invalid',MAIL_SHOP_RECIPIENTS:'bad'},{MAIL_TEST_RECIPIENT:'bad',MAIL_SHOP_RECIPIENTS:'bad'}]){
    const value={...env,...changes};parity('configuration',{env:value},notificationConfiguration(value));
    const workshopId='00000000-0000-4000-8000-000000000001';parity('configuration',{env:value,workshopId},notificationConfiguration(value,{workshopId}));
  }
});
function stores(){const before={revision:7,settings:{workshop:'Atelier fictif',publicIntake:{email:'shop@example.invalid'}},clients:[{id:'client-1',name:'Camille Exemple',email:'client@example.invalid'}],consoles:[{id:'console-1',clientId:'client-1',brand:'Sony',model:'PS5',code:'CON-001'}],repairs:[]};return {before,after:structuredClone({...before,revision:8})};}
const options={origin:'https://reparapid.example.invalid',workshopId:null,now:1000};
test('PHP lifecycle events match canonical rows and immutable payloads for both audiences',()=>{
  const cases=[];
  let pair=stores();pair.after.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'attente-envoi'}];cases.push(pair);
  for(const stage of ['reception','diagnostic','attente-pieces','a-commander','reparation','tests','terminee','irreparable','abandonnee']){pair=stores();pair.before.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'attente-envoi'}];pair.after.repairs=[{...pair.before.repairs[0],stage}];cases.push(pair);}
  for(const decision of ['repair','return','buyback']){pair=stores();pair.before.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'diagnostic',proposal:{id:'proposal-1',decision:'pending'}}];pair.after.repairs=[{...pair.before.repairs[0],stage:decision==='repair'?'reparation':'abandonnee',proposal:{id:'proposal-1',decision}}];cases.push(pair);}
  for(const [field,value] of [['transferDeclaredAt',1000],['returnPaidAt',1000],['returnedAt',1000],['buybackCompletedAt',1000],['withdrawal',{}]]){pair=stores();pair.before.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'diagnostic',proposal:{id:'proposal-1',decision:'return'}}];pair.after.repairs=[{...pair.before.repairs[0],proposal:{...pair.before.repairs[0].proposal,[field]:value,tracking:'SYNTHETIC'}}];cases.push(pair);}
  for(const method of ['pickup','shipping']){pair=stores();pair.before.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'terminee'}];pair.after.repairs=[{...pair.before.repairs[0],delivery:{id:'delivery-1',method}}];cases.push(pair);const completed=structuredClone(pair);completed.before.repairs=structuredClone(completed.after.repairs);completed.after.repairs[0].delivery.completedAt=1000;completed.after.repairs[0].delivery.tracking='SYNTHETIC';cases.push(completed);}
  pair=stores();pair.before.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'attente-envoi'}];pair.after.repairs=[{...pair.before.repairs[0],stage:'terminee',delivery:{id:'delivery-1',method:'pickup',completedAt:1000}}];cases.push(pair);
  for(const {before,after} of cases){const expected=repairNotifications(before,after,options);const rows=php({op:'events',before,after,options});assert.equal(rows.ok,true,rows.error);for(const row of rows.result)row.payload=JSON.parse(row.payload);for(const row of expected)row.payload=JSON.parse(row.payload);assert.deepEqual(rows.result,expected);}
});
test('PHP lifecycle ownership guards do not notify a reassigned repair or console',()=>{
  for(const mutation of ['console','client']){const pair=stores();pair.before.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'diagnostic'}];pair.after.repairs=[{...pair.before.repairs[0],stage:'reparation'}];if(mutation==='console')pair.after.repairs[0].consoleId='console-2';else pair.after.consoles[0].clientId='client-2';parity('events',{...pair,options},repairNotifications(pair.before,pair.after,options));}
});
test('PHP previews cover every canonical event and variant with escaped branded HTML, never real data or provider calls',()=>{
  const variants={created:['request','workshop'],'proposal-published':['repairable','unrepairable'],'proposal-decided':['repair','return','buyback'],'return-dispatched':['tracked','untracked'],'delivery-chosen':['pickup','shipping'],'delivery-completed':['pickup','shipping']};
  for(const {key:event} of NOTIFICATION_EVENTS)for(const audience of ['client','shop'])for(const variant of variants[event]||['default']){
    const query={event,audience,variant},expected=notificationPreview(new URLSearchParams(query)),actual=php({op:'preview',query});assert.equal(actual.ok,true,actual.error);
    for(const field of ['subject','text','eventType','eventLabel','audience','variant','variants','recipient','sender','sample'])assert.deepEqual(actual.result[field],expected[field],event+':'+field);
    assert.match(actual.result.html,/Logo RépaRapid/);assert.match(actual.result.html,/CÔTÉ ATELIER|VOTRE CONSOLE, ENTRE DE BONNES MAINS/);assert.ok(actual.result.html.includes('https://reparapid.example.invalid/favicon-reparapid.png'));assert.ok(!actual.result.html.includes('workers.dev'));
  }
  for(const query of [{event:'unknown',audience:'client'},{event:'created',audience:'other'},{event:'created',audience:'client',extra:'bad'},{event:'created',audience:'client',variant:'unknown'}])assert.equal(php({op:'preview',query}).ok,false);
});
test('PHP rendering validates portal URL and escapes subject-derived values',()=>{
  const payload={version:2,eventType:'diagnostic',audience:'client',workshopName:'Fictif <script>',clientName:'<img src=x onerror=alert(1)>',consoleName:'PS5 & Switch',consoleCode:'CON-1',repairCode:'REP-1',newStage:'Diagnostic',oldStage:'Réception',portalUrl:'https://reparapid.example.invalid/#/espace-client'};
  const actual=php({op:'render',payload});assert.equal(actual.ok,true,actual.error);const expected=renderRepairNotification(payload);assert.equal(actual.result.subject,expected.subject);assert.equal(actual.result.text,expected.text);assert.ok(!actual.result.html.includes('<script>'));assert.ok(!actual.result.html.includes('<img src=x'));assert.ok(actual.result.html.includes('&lt;img'));
  for(const portalUrl of ['https://evil.invalid/path#/espace-client','https://user:pass@example.invalid/#/espace-client','https://reparapid.example.invalid/#/repairs/secret','javascript:alert(1)'])assert.equal(php({op:'render',payload:{...payload,portalUrl}}).ok,false);
});
test('PHP new notification payloads rename only the historical root workshop default',()=>{
 const tenant='11111111-2222-4333-8444-555555555555';
 for(const [name,workshopId,expected]of [['La Clinique Rétro',null,'RépaRapid · Maxxi Games'],['  La Clinique Rétro\n',null,'RépaRapid · Maxxi Games'],['Atelier personnalisé',null,'Atelier personnalisé'],['La Clinique Rétro',tenant,'La Clinique Rétro']]){
  const pair=stores();pair.after.settings.workshop=name;pair.after.repairs=[{id:'repair-1',consoleId:'console-1',code:'REP-001',stage:'reception'}];
  const result=php({op:'events',...pair,options:{...options,workshopId}});assert.equal(result.ok,true);for(const row of result.result)assert.equal(JSON.parse(row.payload).workshopName,expected);
  parity('events',{...pair,options:{...options,workshopId}},repairNotifications(pair.before,pair.after,{...options,workshopId}));
 }
});
test('PHP legacy and V2 messages apply root branding without renaming tenants or custom workshops',()=>{
 const tenant='11111111-2222-4333-8444-555555555555';
 for(const legacy of [false,true])for(const [workshopName,query,expected]of [['La Clinique Rétro','','RépaRapid · Maxxi Games'],['  La Clinique Rétro\n','','RépaRapid · Maxxi Games'],['Atelier personnalisé','','Atelier personnalisé'],['La Clinique Rétro','?atelier='+tenant,'La Clinique Rétro']]){
  const payload={...(legacy?{}:{version:2,eventType:'diagnostic',audience:'client'}),workshopName,clientName:'Camille Exemple',consoleName:'PS5',consoleCode:'CON-1',repairCode:'REP-1',newStage:'Diagnostic',oldStage:'Réception',portalUrl:'https://reparapid.example.invalid/'+query+'#/espace-client'};
  const result=php({op:'render',payload});assert.equal(result.ok,true);assert.ok(result.result.subject.startsWith(expected+' · '));assert.ok(result.result.text.includes('L’équipe de '+expected));assert.ok(result.result.html.includes(expected));
  const js=renderRepairNotification(payload);assert.equal(result.result.subject,js.subject);assert.equal(result.result.text,js.text);
 }
});

test('PHP device reminders match Node: same rows at 3 and 7 days, same rendered e-mail',()=>{
  const day=86400000,now=Date.parse('2026-12-20T12:00:00.000Z'),ago=days=>new Date(now-days*day).toISOString();
  const repair=(id,createdAt,extra={})=>({id,code:'REP-'+id,consoleId:'k1',stage:'attente-envoi',createdAt,...extra});
  const store={settings:{workshop:'La Clinique Rétro'},clients:[{id:'c1',name:'Camille Exemple',email:'camille@example.invalid'}],
    consoles:[{id:'k1',clientId:'c1',brand:'Sony',model:'PlayStation 5',code:'CON-1'}],
    repairs:[repair('a',ago(1)),repair('b',ago(3)),repair('c',ago(8)),repair('d',ago(12)),repair('e',ago(4),{stage:'reception'}),repair('f',ago(4),{onlineOrder:{id:'o'}}),repair('g','2026-12-17T12:00:00+01:00')]};
  const options={origin:'https://reparapid.example.invalid',now};
  const rows=deviceReminderNotifications(store,options);
  assert.deepEqual(rows.map(row=>row.id),['device-reminder:1:b:client','device-reminder:2:c:client','device-reminder:1:g:client']);
  parity('reminders',{store,options},rows);
  for(const row of rows){
    const payload=JSON.parse(row.payload),expected=renderRepairNotification(payload),actual=php({op:'render',payload});
    assert.equal(actual.ok,true,actual.error);assert.equal(actual.result.subject,expected.subject);assert.equal(actual.result.text,expected.text);
    // The two servers indent the HTML differently; its content must match.
    const flat=html=>html.replace(/>\s+</g,'><').replace(/\s+/g,' ');assert.equal(flat(actual.result.html),flat(expected.html));
  }
  assert.ok(NOTIFICATION_EVENTS.some(event=>event.key==='device-reminder'));
});
