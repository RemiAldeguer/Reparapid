import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const env={RESEND_API_KEY:'synthetic-mail-test',MAIL_FROM:'Atelier <atelier@example.invalid>',APP_ORIGIN:'https://reparapid.example.invalid'};
const first='first@example.invalid',second='second@example.invalid';
function configuration(changes={},workshopId=null){
 const result=spawnSync(process.env.PHP_BINARY||'php',[fileURLToPath(new URL('./notification-runner.php',import.meta.url))],{input:JSON.stringify({op:'configuration',env:{...env,...changes},workshopId}),encoding:'utf8'});
 if(result.error)throw result.error;assert.equal(result.status,0,result.stderr);const value=JSON.parse(result.stdout);assert.equal(value.ok,true,value.error);return value.result;
}
test('PHP test CSV normalizes and deduplicates up to five recipients while preserving legacy routing',()=>{
 for(const [changes,expected]of [[{},[]],[{MAIL_TEST_RECIPIENT:''},[]],[{MAIL_TEST_RECIPIENTS:''},[]],[{MAIL_TEST_RECIPIENT:first},[first]],[{MAIL_TEST_RECIPIENTS:` ${first.toUpperCase()},\u00a0${second}\u00a0,${first}`},[first,second]],[{MAIL_TEST_RECIPIENT:first,MAIL_TEST_RECIPIENTS:`${second},${first}`},[second,first]],[{MAIL_TEST_RECIPIENTS:Array(8).fill(first).join(',')},[first]],[{MAIL_TEST_RECIPIENTS:Array.from({length:5},(_,i)=>`test${i}@example.invalid`).join(',')},Array.from({length:5},(_,i)=>`test${i}@example.invalid`)],[{MAIL_TEST_RECIPIENTS:' '.repeat(4096-first.length)+first},[first]]]){
  const value=configuration(changes);assert.equal(value.configured,true);assert.deepEqual(value.testRecipients,expected);assert.equal(value.testRecipient,expected[0]||'');
 }
});
test('PHP invalid or conflicting routing fails closed without retaining any fallback recipient',()=>{
 const plural='La liste de redirection des e-mails de test est invalide.',scalar='L’adresse de redirection des e-mails de test est invalide.',conflict='Les adresses de redirection des e-mails de test sont incompatibles.';
 for(const [changes,issue]of [[{MAIL_TEST_RECIPIENTS:' '},plural],[{MAIL_TEST_RECIPIENTS:null},plural],[{MAIL_TEST_RECIPIENTS:[first]},plural],[{MAIL_TEST_RECIPIENTS:false},plural],[{MAIL_TEST_RECIPIENTS:`${first},`},plural],[{MAIL_TEST_RECIPIENTS:`${first},,${second}`},plural],[{MAIL_TEST_RECIPIENTS:`Name <${first}>`},plural],[{MAIL_TEST_RECIPIENTS:`${first}\n`},plural],[{MAIL_TEST_RECIPIENTS:`${first}\u0000`},plural],[{MAIL_TEST_RECIPIENTS:' '.repeat(4097-first.length)+first},plural],[{MAIL_TEST_RECIPIENTS:Array.from({length:6},(_,i)=>`test${i}@example.invalid`).join(',')},plural],[{MAIL_TEST_RECIPIENT:first,MAIL_TEST_RECIPIENTS:second},conflict],[{MAIL_TEST_RECIPIENT:first,MAIL_TEST_RECIPIENTS:'bad'},plural],[{MAIL_TEST_RECIPIENT:first+'\r\n',MAIL_TEST_RECIPIENTS:second},scalar],[{MAIL_TEST_RECIPIENT:'bad',MAIL_TEST_RECIPIENTS:'bad'},scalar]]){
  const value=configuration(changes);assert.equal(value.configured,false);assert.equal(value.serviceConfigured,true);assert.equal(value.issue,issue);assert.deepEqual(value.testRecipients,[]);assert.equal(value.testRecipient,'');
 }
});
test('PHP root test-routing configuration is ignored outside the root workshop',()=>{
 for(const changes of [{MAIL_TEST_RECIPIENTS:`${first},${second}`},{MAIL_TEST_RECIPIENT:'bad',MAIL_TEST_RECIPIENTS:'bad'}]){
  const value=configuration(changes,'11111111-2222-4333-8444-555555555555');assert.equal(value.configured,true);assert.deepEqual(value.testRecipients,[]);assert.equal(value.testRecipient,'');
 }
});
test('PHP shop CSV is root-only and uses the same strict normalized recipient-list contract',()=>{
 for(const [changes,expected]of [[{},[]],[{MAIL_SHOP_RECIPIENTS:''},[]],[{MAIL_SHOP_RECIPIENTS:` ${first.toUpperCase()},${second},third@example.invalid,${first}`},[first,second,'third@example.invalid']],[{MAIL_SHOP_RECIPIENTS:Array(8).fill(first).join(',')},[first]],[{MAIL_SHOP_RECIPIENTS:Array.from({length:5},(_,i)=>`admin${i}@example.invalid`).join(',')},Array.from({length:5},(_,i)=>`admin${i}@example.invalid`)],[{MAIL_SHOP_RECIPIENTS:' '.repeat(4096-first.length)+first},[first]]]){
  const value=configuration(changes);assert.equal(value.configured,true);assert.deepEqual(value.shopRecipients,expected);
  const tenant=configuration(changes,'11111111-2222-4333-8444-555555555555');assert.equal(tenant.configured,true);assert.deepEqual(tenant.shopRecipients,[]);
 }
});
test('PHP invalid shop routing stops the service even in test mode and preserves error precedence',()=>{
 const issue='La liste des destinataires du magasin est invalide.';
 for(const bad of [' ',null,[],false,`${first},`,`${first},,${second}`,`Name <${first}>`,`${first}\n`,`${first}\u0000`,' '.repeat(4097),Array.from({length:6},(_,i)=>`admin${i}@example.invalid`).join(',')]){
  const value=configuration({MAIL_SHOP_RECIPIENTS:bad,MAIL_TEST_RECIPIENT:first});assert.equal(value.configured,false);assert.equal(value.serviceConfigured,true);assert.equal(value.issue,issue);assert.deepEqual(value.shopRecipients,[]);assert.deepEqual(value.testRecipients,[first]);
  const tenant=configuration({MAIL_SHOP_RECIPIENTS:bad},'11111111-2222-4333-8444-555555555555');assert.equal(tenant.configured,true);assert.deepEqual(tenant.shopRecipients,[]);
 }
 const invalidTest=configuration({MAIL_SHOP_RECIPIENTS:'bad',MAIL_TEST_RECIPIENT:'bad'});assert.equal(invalidTest.issue,'L’adresse de redirection des e-mails de test est invalide.');
 const missingKey=configuration({MAIL_SHOP_RECIPIENTS:'bad',RESEND_API_KEY:''});assert.equal(missingKey.issue,issue);
});
