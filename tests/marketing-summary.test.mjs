import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as summary from '../server/marketing-summary.mjs';

const origin='https://marketing.example';
const environment={PUBLIC_SITE_ORIGIN:origin,PUBLIC_GA4_ID:'G-TEST123456',PUBLIC_CLARITY_ID:'test123456',RESEND_API_KEY:'SYNTHETIC_PRIVATE_KEY_DO_NOT_RETURN'};
test('technical marketing summary counts canonical content and exposes only public tracking configuration',()=>{
  const value=summary.buildMarketingSummary(environment);
  assert.deepEqual(value.content,{indexablePages:151,guides:120,guideCatalogs:3,servicePages:27,discoveryLinks:138});
  assert.equal(value.origin,origin);assert.equal(value.integrations.ga4.configured,true);assert.equal(value.integrations.ga4.measurementId,'G-TEST123456');assert.equal(value.integrations.clarity.projectId,'test123456');
  assert.deepEqual(value.measurements,{trafficAvailable:false,searchPerformanceAvailable:false});
  assert.deepEqual(value.resources,{sitemap:origin+'/sitemap.xml',robots:origin+'/robots.txt',llms:origin+'/llms.txt'});
  assert.ok(!JSON.stringify(value).includes(environment.RESEND_API_KEY));
  assert.equal(summary.buildMarketingSummary({PUBLIC_SITE_ORIGIN:origin}).integrations.ga4.configured,false);
});
test('embedded snapshot remains unique and rejects malformed, secret-bearing or inconsistent input',()=>{
  const value=summary.buildMarketingSummary(environment),html=summary.withMarketingSummary('<html><head></head><body></body></html>',value);
  assert.deepEqual(summary.readMarketingSummary(html,origin),value);
  assert.equal(summary.withMarketingSummary(html,value),html);
  for(const mutate of [v=>{v.apiKey='SYNTHETIC_SECRET';},v=>{v.content.guides=-1;},v=>{v.content.guides=121;},v=>{v.resources.llms='https://other.invalid/llms.txt';},v=>{v.integrations.ga4.configured=false;},v=>{v.measurements.trafficAvailable=true;},v=>{v.origin='https://person:secret@marketing.example';}]){
    const invalid=structuredClone(value);mutate(invalid);assert.throws(()=>summary.validateMarketingSummary(invalid,origin));
  }
  assert.throws(()=>summary.readMarketingSummary(html+html,origin));
  assert.throws(()=>summary.readMarketingSummary('<html></html>',origin));
  assert.throws(()=>summary.readMarketingSummary(html,'https://different.example'));
});
