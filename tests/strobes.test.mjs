import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Strobes} from '../controller/strobes.mjs';
const root=new URL('./',import.meta.url),config=JSON.parse(await fs.readFile(new URL('../controller/STROBES.json',root))),manifest=JSON.parse(await fs.readFile(new URL('../controller/SHOW_MANIFEST.json',root))),state=JSON.parse(await fs.readFile(new URL('fixtures/arena-strobes.json',root)));
for(const p of config.presets){const e=state.layergroups.find(g=>g.id===p.group).video.effects.find(e=>e.id===p.effect);e.display_name=p.name;}
const values=new Map(),fetchOriginal=globalThis.fetch;globalThis.fetch=async(url,options={})=>{if(options.method==='PUT'){const id=Number(url.split('/').pop());values.set(id,JSON.parse(options.body).value);return new Response(null,{status:204});}return Response.json(state);};
try{
 const fx=new Strobes(config,manifest,async()=>{});await fx.off('all',true);const imag=state.layers.find(l=>l.id===manifest.layers.imag),saved=imag.active_clip;imag.active_clip=null;
 for(const p of config.presets){await fx.command('on',p.dest,p.key);assert.equal(fx.active[p.dest],p.key);assert.equal(values.get(p.soft?p.bypassed:p.opacity),p.soft?false:1);await fx.command('off',p.dest,p.key);assert.equal(values.get(p.soft?p.bypassed:p.opacity),p.soft?true:0);}
 await fx.command('on','main','white1');await fx.command('on','imag','red2');await fx.command('off','main','white1');assert.equal(fx.active.imag,'red2');await fx.command('off','imag','red2');
 await fx.command('on','main','black1');await fx.command('on','main','white2');await fx.command('off','main','black1');assert.equal(fx.active.main,'white2');await fx.off('all',true);
 imag.active_clip=saved;await assert.rejects(fx.command('on','imag','white1'),/Notfallmeldung/);assert.equal(fx.active.imag,null);
 const result={passed:true,presets:12,pressReleaseGateVerified:true,mainImagIndependent:true,staleReleaseProtected:true,emergencyGuard:true};console.log(JSON.stringify(result));
}finally{globalThis.fetch=fetchOriginal;}
