import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,cp,rm,symlink} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {repairServiceDocuments} from '../../src/repair-services-manifest.mjs';
const project=new URL('../../',import.meta.url);
test('OVH release separates PHP/private/public, retains exact SEO aliases and refuses unexpected public files',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'reparapid-php-release-'));const build=path.join(root,'build');await mkdir(build);await cp(new URL('public/',project),build,{recursive:true});await mkdir(path.join(build,'assets'));
 await writeFile(path.join(build,'index.html'),'<!doctype html><html lang="fr"><head><link rel="canonical" href="https://reparapid.example.invalid/"><link rel="stylesheet" href="/assets/index-abcd1234.css"><script type="module" src="/assets/index-abcd1234.js"></script></head><body><div id="root"></div></body></html>');
 await writeFile(path.join(build,'assets/index-abcd1234.css'),'body{color:black}');await writeFile(path.join(build,'assets/index-abcd1234.js'),'document.body.dataset.fixture="true";');
 process.env.PUBLIC_SITE_ORIGIN='https://reparapid.example.invalid';process.env.PUBLIC_GA4_ID='';process.env.PUBLIC_CLARITY_ID='';const [{generateRepairGuides},{packageRelease}]=await Promise.all([import('../../scripts/generate-repair-guides.mjs'),import('../../ovh/scripts/package-release.mjs')]);await generateRepairGuides(build);
 try{
  const out=path.join(root,'release');const report=await packageRelease(build,out);assert.equal(report.publicFiles,217);
  const manifest=JSON.parse(await readFile(path.join(out,'app/resources/public-assets.json'),'utf8'));assert.equal(manifest.origin,'https://reparapid.example.invalid');assert.equal(manifest.assets['/llms.txt'].contentType,'text/plain; charset=utf-8');assert.equal(manifest.redirects['/accueil/'],'/');assert.equal(manifest.redirects['/consoles/sony'],'/consoles/sony/');assert.equal(manifest.redirects['/consoles/sony/index.html'],'/consoles/sony/');
  const content=await readFile(path.join(out,'public/index.html'));assert.equal(manifest.assets['/'].sha256,createHash('sha256').update(content).digest('hex'));assert.ok(!Object.hasOwn(manifest.assets,'/index.php'));assert.ok(!Object.hasOwn(manifest.assets,'/.ovhconfig'));
  const favicon=await readFile(new URL('public/favicon.png',project));assert.equal(manifest.assets['/favicon.png'].contentType,'image/png');assert.equal(manifest.assets['/favicon.png'].sha256,createHash('sha256').update(favicon).digest('hex'));assert.deepEqual(await readFile(path.join(out,'public/favicon.png')),favicon);
  for(const page of repairServiceDocuments){assert.equal(manifest.assets[page.pathname]?.filename,page.filename);assert.equal(manifest.redirects[page.pathname.slice(0,-1)],page.pathname);assert.equal(manifest.redirects['/'+page.filename],page.pathname);}
  const {buildMarketingSummary}=await import('../../server/marketing-summary.mjs');
  const marketing=spawnSync(process.env.PHP_BINARY||'php',[fileURLToPath(new URL('./marketing-snapshot-runner.php',import.meta.url))],{input:JSON.stringify({origin:manifest.origin,publicPath:path.join(out,'public'),assetManifest:path.join(out,'app/resources/public-assets.json')}),encoding:'utf8'});
  assert.equal(marketing.status,0,marketing.stderr||marketing.stdout);assert.deepEqual(JSON.parse(marketing.stdout),buildMarketingSummary(process.env),'PHP reads the exact generated public marketing summary from the hashed package');
  const index=await readFile(path.join(out,'public/index.php'),'utf8');assert.ok(index.includes('/app/bootstrap.php'));assert.ok((await readFile(path.join(out,'public/.htaccess'),'utf8')).includes('RewriteRule ^ index.php'));
  const releaseFiles=JSON.parse(await readFile(path.join(out,'release-files.json'),'utf8'));assert.ok(releaseFiles['app/src/Application.php']);assert.ok(releaseFiles['app/src/Marketing.php']);assert.ok(releaseFiles['app/src/StaffSchema.php']);assert.ok(releaseFiles['app/bin/migrate-staff-admins.php']);assert.ok(releaseFiles['public/index.php']);assert.ok(!releaseFiles['private/config.php']);assert.equal(report.filesManifestSha256,createHash('sha256').update(await readFile(path.join(out,'release-files.json'))).digest('hex'));
  const example=await readFile(path.join(out,'private/config.php.example'),'utf8');assert.ok(example.includes('DESTINATAIRE_DE_TEST_A_CONFIGURER'));await assert.rejects(readFile(path.join(out,'private/config.php')));
  await assert.rejects(packageRelease(build,out),/existe|existing/i);
  await writeFile(path.join(build,'dump.json'),'PRIVATE');await assert.rejects(packageRelease(build,path.join(root,'rejected')),/non autorisé/);await rm(path.join(build,'dump.json'));
  await symlink(path.join(root,'outside'),path.join(build,'linked'));await assert.rejects(packageRelease(build,path.join(root,'symlink-rejected')),/symbolique/);
 }finally{await rm(root,{recursive:true,force:true});}
});
