import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const project=fileURLToPath(new URL('../',import.meta.url));
test('the initial public application never imports private interfaces or their data stores',async()=>{
 const result=await build({absWorkingDir:project,entryPoints:['src/main.tsx'],bundle:true,splitting:true,format:'esm',platform:'browser',write:false,metafile:true,outdir:'/private/tmp/reparapid-loading-test-output',jsx:'automatic',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl'},logLevel:'silent'});
 const outputs=result.metafile.outputs;
 const entry=Object.keys(outputs).find(name=>outputs[name].entryPoint==='src/main.tsx');assert.ok(entry);
 const initial=new Set();
 function visit(name){if(initial.has(name))return;initial.add(name);for(const dependency of outputs[name].imports)if(dependency.kind!=='dynamic-import'&&!dependency.external)visit(outputs[dependency.path]?dependency.path:path.posix.normalize(path.posix.join(path.posix.dirname(name),dependency.path)));}
 visit(entry);
 const modules=new Set([...initial].flatMap(name=>Object.keys(outputs[name].inputs)));
 assert.ok(modules.has('src/public-home.tsx'),'the useful public home remains available immediately');
 for(const source of ['App','auth','store','forms','seed','client-portal','repair-intake','legal-pages','marketing-dashboard','workshop-administrators'])assert.ok(!modules.has(`src/${source}.tsx`),`${source} must not be loaded on the public home`);
 for(const source of ['src/seed.ts','src/marketing-metrics.ts'])assert.ok(!modules.has(source),`${source} must not be loaded on the public home`);
 const deferred=new Set(Object.keys(outputs).filter(name=>!initial.has(name)).flatMap(name=>Object.keys(outputs[name].inputs)));
 for(const source of ['App','auth','client-portal','repair-intake','legal-pages'])assert.ok(deferred.has(`src/${source}.tsx`),`${source} remains available after navigation`);
});
