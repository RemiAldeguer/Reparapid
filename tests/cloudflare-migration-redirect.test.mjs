import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/migration-redirect.mjs';

const origin='https://ancien-worker.example';
const unavailable=new Proxy({}, {get(){throw Error('Aucun binding ou contexte ne doit être utilisé.');}});
const request=(pathname,method='GET',body)=>new Request(origin+pathname,{method,...(body===undefined?{}:{body})});

test('public GET preserves path and query in a permanent redirect to reparapid.fr',async()=>{
  const response=await worker.fetch(request('/guides/reparer-ps5/?q=Switch%202&tag=a%2Fb&tag=2'),unavailable,unavailable);
  assert.equal(response.status,308);
  assert.equal(response.headers.get('Location'),'https://reparapid.fr/guides/reparer-ps5/?q=Switch%202&tag=a%2Fb&tag=2');
  assert.equal(await response.text(),'');
  assert.equal(response.headers.get('Set-Cookie'),null);
});

test('double-slash and encoded public paths cannot replace the fixed destination host',async()=>{
  for(const pathname of ['//evil.example/escape?next=https%3A%2F%2Fother.example','/%2F%2Fevil.example/asset']){
    const response=await worker.fetch(request(pathname),unavailable,unavailable);
    const destination=new URL(response.headers.get('Location'));
    assert.equal(response.status,308);
    assert.equal(destination.origin,'https://reparapid.fr');
    assert.equal(destination.pathname,new URL(origin+pathname).pathname);
    assert.equal(destination.search,new URL(origin+pathname).search);
  }
});

test('destination clears source credentials and port without adding a fragment',async()=>{
  const response=await worker.fetch({method:'GET',url:'http://old-user:old-pass@ancien-worker.example:8080/?modele=ps5#/espace-client'},unavailable,unavailable);
  assert.equal(response.headers.get('Location'),'https://reparapid.fr/?modele=ps5');
});

test('public HEAD receives the same permanent destination without a body',async()=>{
  const response=await worker.fetch(request('/wp-content/uploads/2023/03/logo.png?size=300','HEAD'),unavailable,unavailable);
  assert.equal(response.status,308);
  assert.equal(response.headers.get('Location'),'https://reparapid.fr/wp-content/uploads/2023/03/logo.png?size=300');
  assert.equal(await response.text(),'');
});

test('retired API routes return uncached JSON without redirect or environment access',async()=>{
  for(const pathname of ['/api','/api/','/api/store','/api/client/repairs?reference=fictive']){
    const response=await worker.fetch(request(pathname),unavailable,unavailable);
    assert.equal(response.status,410);
    assert.equal(response.headers.get('Location'),null);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    assert.match(response.headers.get('Content-Type'),/^application\/json/);
    assert.equal((await response.json()).publicUrl,'https://reparapid.fr');
  }
});

test('all non-navigation methods are gone and request bodies are neither read nor redirected',async()=>{
  for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS']){
    const input=request('/?destination=https%3A%2F%2Fevil.example',method,method==='OPTIONS'?undefined:'fictive-private-payload');
    const response=await worker.fetch(input,unavailable,unavailable);
    assert.equal(response.status,410);
    assert.equal(response.headers.get('Location'),null);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    assert.equal(input.bodyUsed,false);
    assert.equal((await response.json()).publicUrl,'https://reparapid.fr');
  }
});

test('API HEAD is gone with JSON headers and no response body',async()=>{
  const response=await worker.fetch(request('/api/store','HEAD'),unavailable,unavailable);
  assert.equal(response.status,410);
  assert.equal(response.headers.get('Location'),null);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.match(response.headers.get('Content-Type'),/^application\/json/);
  assert.equal(await response.text(),'');
});

test('scheduled invocations are inert without accessing database or notification bindings',async()=>{
  assert.equal(await worker.scheduled(unavailable,unavailable,unavailable),undefined);
});
