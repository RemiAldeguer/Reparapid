import {createRequire} from 'node:module';
import {writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {LEGAL_VERSION,LEGAL_CGV_TEXT} from '../../src/legal-content.mjs';
const require=createRequire(import.meta.url),catalog=require('../../tests/.compiled/repair-intake-catalog.cjs');
const directory=fileURLToPath(new URL('../php/resources/',import.meta.url));
await mkdir(directory,{recursive:true});
await writeFile(directory+'intake-catalog.json',JSON.stringify({models:catalog.INTAKE_MODELS,faults:Object.fromEntries(catalog.INTAKE_MODELS.map(model=>[model.id,catalog.faultSuggestions(model.id)]))},null,2)+'\n');
await writeFile(directory+'legal.json',JSON.stringify({version:LEGAL_VERSION,document:LEGAL_CGV_TEXT},null,2)+'\n');
