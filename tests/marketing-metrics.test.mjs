import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marketingMetrics} from '../src/marketing-metrics.ts';
const now=Date.parse('2026-12-04T12:00:00Z');
const repair=(id,date,extra={})=>({id,consoleId:'ps5',createdAt:date,publicRequestId:id,stage:'diagnostic',...extra});
const data={consoles:[{id:'ps5',model:'PlayStation 5'},{id:'switch',model:'Switch 2'}],repairs:[
 repair('start','2026-11-05T00:00:00Z',{stage:'attente-envoi'}),
 repair('accepted','2026-12-04T09:00:00Z',{proposal:{kind:'repair',decision:'repair'}}),
 repair('pending','2026-11-25T10:00:00Z',{consoleId:'switch',proposal:{kind:'repair',decision:'pending'}}),
 repair('previous','2026-11-04T23:59:59Z'),repair('old','2026-10-05T00:00:00Z'),
 repair('manual','2026-12-01T10:00:00Z',{publicRequestId:undefined}),
 repair('future','2026-12-04T13:00:00Z'),repair('invalid','invalid')
]};
test('30-day request cohort excludes manual, invalid and future records and compares adjacent dates',()=>{
 const s=marketingMetrics(data,30,now);
 assert.equal(s.total,3);assert.equal(s.previous,1);assert.equal(s.changePercent,200);
 assert.equal(s.waitingShipment,1);assert.equal(s.proposed,2);assert.equal(s.accepted,1);assert.equal(s.acceptancePercent,50);
 assert.equal(s.start,'2026-11-05');assert.equal(s.end,'2026-12-04');
 assert.deepEqual(s.models,[{model:'PlayStation 5',count:2},{model:'Switch 2',count:1}]);
 assert.equal(s.trend.reduce((sum,b)=>sum+b.count,0),3);
});
test('empty cohorts keep missing percentages distinct from zero and expose usable chart buckets',()=>{
 const s=marketingMetrics({repairs:[],consoles:[]},90,now);
 assert.equal(s.total,0);assert.equal(s.previous,0);assert.equal(s.changePercent,null);assert.equal(s.acceptancePercent,null);
 assert.equal(s.start,'2026-09-06');assert.deepEqual(s.models,[]);assert.ok(s.trend.length>0);assert.ok(s.trend.every(b=>b.count===0));
});
test('cohort model grouping survives missing console references and preserves a real zero acceptance',()=>{
 const s=marketingMetrics({repairs:[repair('x','2026-12-01T00:00:00Z',{consoleId:'missing',proposal:{kind:'repair',decision:'return'}})],consoles:[]},30,now);
 assert.equal(s.acceptancePercent,0);assert.deepEqual(s.models,[{model:'Modèle non renseigné',count:1}]);
});
