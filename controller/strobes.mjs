import assert from 'node:assert/strict';
import {api} from './arena_control.mjs';
export class Strobes{
 constructor(config,manifest,set){this.config=config;this.manifest=manifest;this.set=set;this.active={main:null,imag:null};this.queue=Promise.resolve();this.refs=new Map();}
 serial(fn){const run=this.queue.then(fn,fn);this.queue=run.catch(()=>{});return run;}
 async resolve(){
  const state=await api('GET','/composition');assert.equal(state.name.value,this.config.composition,'Andere Composition geöffnet');
  for(const p of this.config.presets){const g=state.layergroups.find(g=>g.id===p.group),e=g?.video.effects.find(e=>e.id===p.effect);assert(e&&e.display_name===p.name,'Strobe-Vorlage fehlt: '+p.name);this.refs.set(p.dest+'/'+p.key,{...p,opacity:e.params.Opacity.id,bypassed:e.bypassed.id});}
  return state;
 }
 async publish(){for(const p of this.config.presets)await this.set(`kmxl_fx_${p.dest}_${p.key}`,this.active[p.dest]===p.key?'1':'0');}
 async write(p,on){await api('PUT',`/parameter/by-id/${p.soft?p.bypassed:p.opacity}`,{value:p.soft?!on:on?1:0});}
 async clear(dest='all',force=false){
  if(force||!this.refs.size)await this.resolve();
  const refs=[...this.refs.values()].filter(p=>(dest==='all'||p.dest===dest)&&(force||this.active[p.dest]===p.key));
  await Promise.all(refs.map(p=>this.write(p,false)));
  for(const d of ['main','imag'])if(dest==='all'||dest===d)this.active[d]=null;
  await this.publish();
 }
 off(dest='all',force=false){return this.serial(()=>this.clear(dest,force));}
 command(verb,dest,key){return this.serial(async()=>{
  assert(['main','imag'].includes(dest),'Ungültiges Strobe-Ziel');
  if(verb==='off'){if(this.active[dest]===key)await this.clear(dest);return;}
  assert.equal(verb,'on');const state=await this.resolve();const p=this.refs.get(dest+'/'+key);assert(p,'Unbekannter Strobe');
  const emergency=this.manifest.pages.find(p=>p.emergency).cues.map(c=>c.id);
  assert(!(dest==='imag'&&emergency.includes(state.layers.find(l=>l.id===this.manifest.layers.imag)?.active_clip?.id)),'IMAG-Strobe gesperrt: Notfallmeldung läuft');
  await this.clear(dest,true);await this.write(p,true);this.active[dest]=key;await this.publish();
 });}
 guard(activeImag){if(this.active.imag&&this.manifest.pages.find(p=>p.emergency).cues.some(c=>c.id===activeImag))return this.off('imag');}
}
