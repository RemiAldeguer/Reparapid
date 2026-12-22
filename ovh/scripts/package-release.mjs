import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {lstat,realpath,readdir,readFile,mkdir,writeFile,copyFile,chmod} from 'node:fs/promises';
import {verifyPublicAssets} from '../../scripts/verify-public-assets.mjs';
import {publicAsset} from '../../server/public-assets.mjs';
import {guideCatalog,guideCollections,guideManifest} from '../../src/repair-guides-manifest.mjs';
import {repairServiceDocuments} from '../../src/repair-services-manifest.mjs';
import {priceGridScreens} from '../../src/price-grid-manifest.mjs';
import {legacyPages,legacyRedirects} from '../../src/legacy-site-manifest.mjs';

const project=fileURLToPath(new URL('../../',import.meta.url));
const phpSource=path.join(project,'ovh/php');
const hash=body=>createHash('sha256').update(body).digest('hex');
const mimeMagic=(body,type)=>type==='image/png'?body.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
  :type==='image/jpeg'?body.subarray(0,3).equals(Buffer.from([255,216,255]))
  :type==='image/webp'?body.toString('ascii',0,4)==='RIFF'&&body.toString('ascii',8,12)==='WEBP'
  :type==='image/gif'?['GIF87a','GIF89a'].includes(body.toString('ascii',0,6))
  :type==='video/mp4'?body.toString('ascii',4,8)==='ftyp':false;

async function copyTrustedFile(source,target,mode=0o640){
  const info=await lstat(source);if(!info.isFile()||info.isSymbolicLink())throw Error('Source de publication invalide : '+path.basename(source));
  await mkdir(path.dirname(target),{recursive:true,mode:0o750});await copyFile(source,target);await chmod(target,mode);
}
function originFromSitemap(xml){
  const locations=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>new URL(match[1]));
  if(!locations.length)throw Error('Sitemap de publication absent ou invalide.');
  const origin=locations[0].origin;
  if(locations.some(url=>url.protocol!=='https:'||url.origin!==origin||url.username||url.password||url.search||url.hash))throw Error('Origines incohérentes dans le sitemap de publication.');
  return origin;
}
async function verifiedLegacyMedia(filename){
  if(!filename)return [];
  const input=JSON.parse(await readFile(filename,'utf8'));
  if(!input||typeof input.root!=='string'||!Array.isArray(input.files))throw Error('Manifeste explicite des médias invalide.');
  const root=await realpath(input.root);const rootInfo=await lstat(input.root);if(!rootInfo.isDirectory()||rootInfo.isSymbolicLink())throw Error('Racine des médias non autorisée.');
  const inventory=JSON.parse(await readFile(path.join(project,'docs/seo/anciens-slugs-2026-11-22.json'),'utf8'));
  const allowed=new Map(inventory.urls.filter(row=>row.type==='media_attachment').map(row=>[row.proposed_target_path,row.observed_content_type?.split(';')[0]]));
  const seen=new Set(),files=[];
  for(const entry of input.files){
    if(!entry||typeof entry.pathname!=='string'||!allowed.has(entry.pathname)||(allowed.get(entry.pathname)&&entry.contentType!==allowed.get(entry.pathname))||!/^\/wp-content\/uploads\/[A-Za-z0-9_./-]+$/.test(entry.pathname)||entry.pathname.split('/').some(part=>part==='.'||part==='..')||seen.has(entry.pathname))throw Error('Média historique non autorisé.');
    if(typeof entry.filename!=='string'||path.isAbsolute(entry.filename)||entry.filename.split(/[\\/]/).some(part=>!part||part==='.'||part==='..')||!Number.isSafeInteger(entry.size)||entry.size<1||entry.size>128*1024*1024||!/^\w{64}$/.test(entry.sha256)||!/^[a-f0-9]{64}$/.test(entry.sha256))throw Error('Métadonnées du média historique invalides.');
    let source=root;for(const part of entry.filename.split('/')){source=path.join(source,part);if((await lstat(source)).isSymbolicLink())throw Error('Lien symbolique interdit pour un média historique.');}
    const resolved=await realpath(source);if(resolved!==source||!resolved.startsWith(root+path.sep)||(await lstat(resolved)).size!==entry.size)throw Error('Chemin ou taille du média historique invalide.');
    const body=await readFile(resolved);if(hash(body)!==entry.sha256||!mimeMagic(body,entry.contentType))throw Error('Empreinte ou format du média historique invalide.');
    seen.add(entry.pathname);files.push({...entry,source:resolved});
  }
  return files;
}

/** Local build tool only. Never copies databases, secrets, exports or runtime binaries. */
export async function packageRelease(buildDirectory,outputDirectory,{legacyMediaManifest}={}){
  const build=path.resolve(buildDirectory),output=path.resolve(outputDirectory);
  if(output===build||output.startsWith(build+path.sep))throw Error('La publication doit utiliser un nouveau dossier séparé du build.');
  const publicFiles=await verifyPublicAssets(build,{guides:true});
  const origin=originFromSitemap(await readFile(path.join(build,'sitemap.xml'),'utf8'));
  for(const required of ['bootstrap.php','schema.sql','src/Application.php','src/Http.php','src/Security.php','src/PasswordReset.php','src/Storage.php','src/Domain.php','src/Intakes.php','src/Proposals.php','src/Deliveries.php','src/Notifications.php','src/PublicAssets.php','public/index.php','public/.htaccess','public/.ovhconfig','bin/process-notifications.php','config.php.example'])await lstat(path.join(phpSource,required));
  const media=await verifiedLegacyMedia(legacyMediaManifest);
  try{await mkdir(output,{mode:0o700});}catch(error){if(error.code==='EEXIST')throw Error('Le dossier de publication existe déjà.');throw error;}
  await mkdir(path.join(output,'private'),{mode:0o700});await mkdir(path.join(output,'public'),{mode:0o755});await mkdir(path.join(output,'app'),{mode:0o750});
  const assets={},redirects={},manifest={version:1,origin,assets,redirects};
  for(const filename of publicFiles){
    const source=path.join(build,filename),target=path.join(output,'public',filename);await copyTrustedFile(source,target,0o644);
    const body=await readFile(source);const asset=publicAsset('/'+filename);if(!asset)throw Error('Asset public non autorisé.');
    assets['/'+filename]={filename,contentType:asset.contentType,size:body.length,sha256:hash(body)};
  }
  assets['/']=assets['/index.html'];
  const pages=[guideCatalog,...guideCollections,...guideManifest,...legacyPages,...repairServiceDocuments,...priceGridScreens];
  for(const page of pages){assets[page.pathname]=assets['/'+page.filename];redirects[page.pathname.slice(0,-1)]=page.pathname;redirects['/'+page.filename]=page.pathname;}
  for(const {from,to} of legacyRedirects){redirects[from]=to;if(from.endsWith('/')){redirects[from.slice(0,-1)]=to;redirects[from+'index.html']=to;}}
  for(const entry of media){const filename=entry.pathname.slice(1);await copyTrustedFile(entry.source,path.join(output,'public',filename),0o644);assets[entry.pathname]={filename,contentType:entry.contentType,size:entry.size,sha256:entry.sha256};}
  if(media.length){const inventory=JSON.parse(await readFile(path.join(project,'docs/seo/anciens-slugs-2026-11-22.json'),'utf8'));for(const row of inventory.urls)if(row.type==='media_attachment'&&assets[row.proposed_target_path]){redirects[row.path]=row.proposed_target_path;if(row.path.endsWith('/'))redirects[row.path.slice(0,-1)]=row.proposed_target_path;}}
  for(const dirname of ['src','resources','bin'])for(const filename of (await readdir(path.join(phpSource,dirname))).sort()){
    if(!/^[A-Za-z0-9_-]+\.(?:php|json)$/.test(filename))throw Error('Fichier serveur inattendu : '+filename);
    await copyTrustedFile(path.join(phpSource,dirname,filename),path.join(output,'app',dirname,filename));
  }
  await copyTrustedFile(path.join(phpSource,'bootstrap.php'),path.join(output,'app/bootstrap.php'));
  await copyTrustedFile(path.join(phpSource,'schema.sql'),path.join(output,'app/schema.sql'));
  await copyTrustedFile(path.join(phpSource,'config.php.example'),path.join(output,'private/config.php.example'),0o600);
  for(const filename of ['index.php','.htaccess','.ovhconfig'])await copyTrustedFile(path.join(phpSource,'public',filename),path.join(output,'public',filename),0o644);
  await writeFile(path.join(output,'app/resources/public-assets.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o640});
  const report={origin,publicFiles:publicFiles.length,legacyMediaFiles:media.length,assets:Object.keys(assets).length,redirects:Object.keys(redirects).length,manifestSha256:hash(await readFile(path.join(output,'app/resources/public-assets.json')))};
  await writeFile(path.join(output,'release-report.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
  await writeFile(path.join(output,'DEPLOIEMENT.txt'),'Document root : public/ uniquement. app/ et private/ doivent rester hors du Web.\nConfigurer private/config.php (0600) à partir de son exemple, sans publier les secrets.\nLa connexion ne crée aucun schéma ni compte. Appliquer le schéma/import sur une cible vide contrôlée.\nTester la cible isolée en HTTPS, les API et les anciennes URL avant bascule.\nActiver le consommateur d’e-mails uniquement après maîtrise du consommateur source ; conserver le routage de test.\nCRON OVH : php app/bin/process-notifications.php ; vérifier l’intervalle réellement disponible.\nCe paquet seul ne transfère ni WordPress, ni données clients, ni configuration privée.\n',{mode:0o600});
  const releaseFiles={};
  async function inventory(directory,relative=''){
    for(const name of (await readdir(directory)).sort()){
      const filename=path.join(directory,name),key=relative?relative+'/'+name:name,info=await lstat(filename);
      if(['release-report.json','release-files.json'].includes(key))continue;
      if(info.isSymbolicLink())throw Error('Lien symbolique inattendu dans la publication.');
      if(info.isDirectory())await inventory(filename,key);
      else if(info.isFile()){const body=await readFile(filename);releaseFiles[key]={size:body.length,sha256:hash(body),mode:(info.mode&0o777).toString(8)};}
      else throw Error('Entrée de publication non autorisée.');
    }
  }
  await inventory(output);
  await writeFile(path.join(output,'release-files.json'),JSON.stringify(releaseFiles,null,2)+'\n',{mode:0o600});
  report.filesManifestSha256=hash(await readFile(path.join(output,'release-files.json')));
  await writeFile(path.join(output,'release-report.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
  return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  try{if(args.length<2||args.length>3||args[2]&&!args[2].startsWith('--legacy-media='))throw Error('Usage : node ovh/scripts/package-release.mjs <build-vérifié> <nouveau-dossier> [--legacy-media=<manifeste-privé>]');const report=await packageRelease(args[0],args[1],{legacyMediaManifest:args[2]?.slice('--legacy-media='.length)});console.log(JSON.stringify(report));}catch(error){console.error('Publication OVH refusée. '+error.message);process.exitCode=1;}
}
