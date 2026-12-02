import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),read=async p=>JSON.parse(await fs.readFile(new URL(p,root),'utf8'));
const manifest=await read('controller/SHOW_MANIFEST.json'),strobes=await read('controller/STROBES.json'),profile=await read('companion/Flachau_SHOW_ONLY.companionconfig'),release=await read('validation/RELEASE.json');
assert.equal(manifest.composition,'Flachau_2026');assert.equal(manifest.pages.length,12);assert.equal(strobes.presets.length,12);
assert.deepEqual([...new Set(strobes.presets.map(p=>p.dest))].sort(),['imag','main']);assert.equal(Object.keys(profile.pages).length,112);
assert.deepEqual(Object.keys(profile.instances).sort(),['eTOhaEs9aq-3AzwRY5uGe','xHeM8HFL0wO-YpOUGhs5E'].sort());
assert.deepEqual(Object.keys(profile.surfaces),['emulator:km-show-xl']);assert(Object.keys(profile.custom_variables).every(k=>k.startsWith('kmxl_')));
const connectionIds=new Set(['internal',...Object.keys(profile.instances)]);const walk=x=>{if(!x||typeof x!=='object')return;if(x.connectionId)assert(connectionIds.has(x.connectionId),'Unexpected connection reference');for(const [k,v]of Object.entries(x)){if(/^(?:password|passwd|secret|access_token|refresh_token|client_secret|api_key|private_key)$/i.test(k))assert(v===null||v===undefined||v==='',`Unexpected credential field: ${k}`);walk(v);}};walk(profile);
for(let n=1;n<100;n++)assert.equal(Object.keys(profile.pages[n].controls).length,0);
for(let n=100;n<=112;n++){
 const p=profile.pages[n],single=await read(`companion/pages/PAGE_${n}.companionconfig`);assert.equal(single.oldPageNumber,n);assert.deepEqual(single.page,p);walk(single);
 assert.equal(Object.values(p.controls).flatMap(Object.values).length,32);const text=x=>{if(!x||typeof x!=='object')return;if(x.type==='text'){assert.equal(x.fontsize.value,30);assert.equal(x.fontsizeAllowShrink.value,false);}for(const v of Object.values(x))text(v);};text(p.controls);
}
assert(!JSON.stringify(profile.pages[100]).includes('/km/xl/fx/on/'));
for(const p of manifest.pages)assert(p.cues.every(c=>!/^clip/i.test(c.name)));
const composition=await fs.readFile(new URL('resolume/Flachau_2026.avc',root));assert.equal(crypto.createHash('sha256').update(composition).digest('hex'),release.composition.sha256);
for(const p of strobes.presets)assert(composition.includes(Buffer.from(String(p.effect))),'Saved strobe missing from native composition');
for(const name of ['bridge','arena_control','strobes','labels','companion_rpc'])execFileSync(process.execPath,['--check',fileURLToPath(new URL(`controller/${name}.mjs`,root))]);
console.log(JSON.stringify({passed:true,showPages:13,buttons:13*32,strobes:12,showOnlyConnections:true,hardwareSerialsExcluded:true,nativeCompositionHashVerified:true,controllerSyntaxValid:true}));
