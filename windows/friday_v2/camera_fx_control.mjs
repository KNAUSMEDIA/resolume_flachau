import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {CAMERA_FX_SPEC,CAMERA_FX_TARGETS} from './camera_fx_spec.mjs';
import {api,pause} from './arena_control.mjs';

const SETTINGS_URL=new URL('CAMERA_FX_SETTINGS.json',import.meta.url);
const CONFIG_URL=new URL('CAMERA_FX_CONFIG.json',import.meta.url);
const DEFAULTS={speed:0.5,intensity:0.45,opacity:0.78,bpmSync:false,division:1,interval:8,transition:0.18,movement:'jump',count:4,layoutAuto:false,mode:'latch'};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)));
const targetOk=t=>CAMERA_FX_TARGETS.includes(t);
const specFor=(t,key)=>CAMERA_FX_SPEC[t]?.find(x=>x.key===key);
const params=(clip,effect)=>clip.video?.effects?.find(e=>e.name===effect)?.params||{};
const sleep=pause;

export class CameraFxControl{
 constructor({arena,manifest,ensureInput,publish=async()=>{}}){
  this.arena=arena;this.manifest=manifest;this.ensureInput=ensureInput;this.publish=publish;
  this.config=null;this.settings=null;this.bpm=120;this.ready=false;this.error='';
  this.targets=Object.fromEntries(CAMERA_FX_TARGETS.map(t=>[t,{active:null,last:null,auto:false,hold:false,original:null,clip:null,cache:new Map(),motion:null,nextMotion:0,nextAuto:0,started:0,pending:false,switching:false,autoQueued:false}]));
  this.queues=Object.fromEntries(CAMERA_FX_TARGETS.map(t=>[t,Promise.resolve()]));
  this.tickBusy=false;this.lastTempo=0;this.lastReconcile=0;this.lastBroadcast='';this.authFile=path.join(process.env.APPDATA||path.join(os.homedir(),'AppData','Roaming'),'KM_Flachau','camera_fx_access.json');
 }
 async init(){
  this.config=JSON.parse(await fs.readFile(CONFIG_URL,'utf8'));
  try{this.settings=JSON.parse(await fs.readFile(SETTINGS_URL,'utf8'));}catch{this.settings={};}
  for(const t of CAMERA_FX_TARGETS)this.settings[t]={...DEFAULTS,...this.settings[t],opacity:this.settings[t]?.opacity??(t==='wall'?0.78:1)};
  await this.validate();
  const live=await this.arena.state();
  for(const t of CAMERA_FX_TARGETS){const active=live.layers.find(l=>l.id===this.config.targets[t].layerId)?.active_clip;
   const entry=Object.entries(this.config.targets[t].clips).find(([,v])=>v.id===active?.id);
   if(entry){const state=this.targets[t];state.active=entry[0];state.last=entry[0];state.clip=active;state.started=Date.now();}
  }
  await fs.mkdir(path.dirname(this.authFile),{recursive:true});
  try{this.token=JSON.parse(await fs.readFile(this.authFile,'utf8')).token;}catch{}
  if(!this.token){this.token=crypto.randomBytes(16).toString('hex');await fs.writeFile(this.authFile,JSON.stringify({token:this.token},null,2),{mode:0o600});}
  this.ready=true;await this.broadcast();
  this.timer=setInterval(()=>this.tick().catch(e=>{this.error=e.message;}),125);
 }
 async validate(){
  const c=await this.arena.state();
  if(c.name.value!==this.config.composition)throw Error('Kamera-FX: falsche Composition');
  this.tempoId=c.tempocontroller?.tempo?.id;this.tapId=c.tempocontroller?.tempo_tap?.id;
  const deck=c.decks.find(d=>d.id===this.config.deckId);if(!deck)throw Error('Kamera-FX: Reiter fehlt');
  for(const t of CAMERA_FX_TARGETS){
   const cfg=this.config.targets[t],group=c.layergroups.find(g=>g.id===cfg.groupId);
   if(!group?.layers.some(l=>l.id===cfg.layerId))throw Error(`Kamera-FX: ${t} Layer nicht in Gruppe`);
   if(!c.layers.find(l=>l.id===cfg.layerId))throw Error(`Kamera-FX: ${t} Layer fehlt`);
   for(const spec of CAMERA_FX_SPEC[t])if(!Number.isSafeInteger(cfg.clips[spec.key]?.id))throw Error(`Kamera-FX: ${spec.key} fehlt`);
  }
 }
 async setupOptions(){
  const prior=await this.selectedDeck(),page=this.manifest.pages.find(p=>p.id===this.config.deckId);
  try{
   await this.arena.ensure(page);const c=await this.arena.state();
   return {config:this.config,targets:Object.fromEntries(CAMERA_FX_TARGETS.map(t=>{
    const group=c.layergroups.find(g=>g.id===this.config.targets[t].groupId);
    return [t,{group:{id:group.id,name:group.name.value},layers:group.layers.map(ref=>{
     const layer=c.layers.find(l=>l.id===ref.id);
     return {id:layer.id,name:layer.name.value,clips:layer.clips.filter(x=>x.video?.description==='Video Router').map(x=>({id:x.id,name:x.name.value,effects:x.video.effects.map(e=>({name:e.name,params:Object.fromEntries(Object.entries(e.params||{}).map(([name,p])=>[name,p.id]))}))}))};
    })}];
   }))};
  }finally{await this.returnDeck(prior);}
 }
 async updateSetup({target,layerId,clips}={}){
  if(!targetOk(target))throw Error('Unbekanntes Ziel');
  if(CAMERA_FX_TARGETS.some(t=>this.targets[t].active))throw Error('Setup nur bei ausgeschalteten Kamera-FX ändern');
  const options=await this.setupOptions(),group=options.targets[target];
  const layer=group.layers.find(l=>l.id===Number(layerId));if(!layer)throw Error('Layer gehört nicht zur Zielgruppe');
  const next=structuredClone(this.config),used=new Set();
  for(const spec of CAMERA_FX_SPEC[target]){
   const chosen=layer.clips.find(c=>c.id===Number(clips?.[spec.key]));
   if(!chosen||used.has(chosen.id))throw Error(`${spec.name}: Video Router fehlt oder mehrfach zugeordnet`);
   used.add(chosen.id);
   for(const effect of spec.effects)if(!chosen.effects.some(e=>e.name.replaceAll(' ','')===effect.replaceAll(' ','')))throw Error(`${spec.name}: Effekt ${effect} fehlt`);
   next.targets[target].clips[spec.key]={...next.targets[target].clips[spec.key],id:chosen.id,name:chosen.name};
  }
  next.targets[target].layerId=layer.id;
  const previous=this.config;this.config=next;
  try{await this.validate();await fs.writeFile(CONFIG_URL,JSON.stringify(next,null,2)+'\n');}
  catch(e){this.config=previous;throw e;}
  return this.setupOptions();
 }
 async saveSettings(){await fs.writeFile(SETTINGS_URL,JSON.stringify(this.settings,null,2)+'\n');}
 status(){return {ready:this.ready,error:this.error,bpm:this.bpm,config:this.config,settings:this.settings,targets:Object.fromEntries(CAMERA_FX_TARGETS.map(t=>[t,{active:this.targets[t].active,auto:this.targets[t].auto,hold:this.targets[t].hold,last:this.targets[t].last,original:this.targets[t].original}])),spec:CAMERA_FX_SPEC,imagSides:'both',timestamp:Date.now()};}
 async broadcast(){
  const status=this.status(),compact=JSON.stringify([status.targets,status.settings]);
  if(compact===this.lastBroadcast)return;this.lastBroadcast=compact;
  const jobs=[];
  for(const t of CAMERA_FX_TARGETS){jobs.push(()=>this.publish(`kmfx_${t}_active`,status.targets[t].active||''));jobs.push(()=>this.publish(`kmfx_${t}_auto`,status.targets[t].auto?'1':'0'));
   for(const key of ['speed','intensity','opacity','interval','division','mode'])jobs.push(()=>this.publish(`kmfx_${t}_${key}`,String(status.settings[t][key])));
   jobs.push(()=>this.publish(`kmfx_${t}_bpmSync`,status.settings[t].bpmSync?'1':'0'));
   for(const s of CAMERA_FX_SPEC[t])jobs.push(()=>this.publish(`kmfx_${t}_${s.key}`,status.targets[t].active===s.key?'1':'0'));
  }
  for(const job of jobs)await job();
 }
 async setParam(id,value){if(!id)throw Error('Resolume-Parameter fehlt');await api('PUT',`/parameter/by-id/${id}`,{value});}
 async setNative(clip,effect,name,value){const p=params(clip,effect)[name];if(!p)throw Error(`${effect}.${name} fehlt`);if(p.value===value)return;await this.setParam(p.id,value);}
 async animate(parameter,{source,inValue,outValue,duration,mode='Loop'}){
  if(!parameter?.id)throw Error('Animationsparameter fehlt');
  let phase=await api('GET',`/parameter/by-id/${parameter.id}/phase-source`);
  if(phase.phase_source!==source){await api('PUT',`/parameter/by-id/${parameter.id}/phase-source`,{phase_source:source});phase=await api('GET',`/parameter/by-id/${parameter.id}/phase-source`);}
  await api('PUT',`/parameter/by-id/${parameter.id}`,{in:inValue,out:outValue});
  const p=phase.parameters||{};
  if(p.DurationType)await this.setParam(p.DurationType.id,source==='bpm_sync'?'B':'S');
  if(p.PlayMode)await this.setParam(p.PlayMode.id,mode);
  if(p.Duration)for(let attempt=0;attempt<4;attempt++){
   const current=await api('GET',`/parameter/by-id/${parameter.id}/phase-source`);
   const durationParam=current.parameters?.Duration;if(!durationParam)throw Error('Animationsdauer fehlt');
   await this.setParam(durationParam.id,duration);await sleep(50);
   const verify=await api('GET',`/parameter/by-id/${parameter.id}/phase-source`);
   if(Math.abs(Number(verify.parameters?.Duration?.value)-duration)<0.001)break;
   if(attempt===3)throw Error('Animationsdauer nicht übernommen');
  }
 }
 async clip(id){const c=await api('GET',`/composition/clips/by-id/${id}`);if(!c?.video||c.video.description!=='Video Router')throw Error('Video Router nicht geladen');return c;}
 async selectedDeck(){const s=await this.arena.state();return s.decks.find(d=>d.selected.value)?.id;}
 async returnDeck(id){if(id&&id!==this.config.deckId)await api('POST',`/composition/decks/by-id/${id}/select`);}
 async prepare(t,key){
  const cfg=this.config.targets[t],entry=cfg.clips[key],page=this.manifest.pages.find(p=>p.id===this.config.deckId);
  if(!page)throw Error('Kamera-FX-Reiter fehlt im Controller');
  const prior=await this.selectedDeck();
  await this.arena.ensure(page);
  const clip=await this.clip(entry.id);
  if(clip.name.value!==entry.name)throw Error(`Kamera-FX-Clip umbenannt: ${entry.name}`);
  if(clip.target.value!=='Own Layer')throw Error(`${entry.name}: Ziel muss Own Layer sein`);
  const layer=(await this.arena.state()).layers.find(l=>l.id===cfg.layerId);
  if(!layer?.clips.some(c=>c.id===entry.id))throw Error(`${entry.name}: Clip nicht auf Ziel-Layer`);
  return {prior,clip,layer};
 }
 async resetClip(t,key){
  const entry=this.config.targets[t].clips[key],clip=await this.clip(entry.id);
  if(key==='flying'||key==='beatzoom'){
   const names=key==='flying'?['Position X','Position Y','Scale','Rotation Z']:['Scale'];
   for(const name of names){const p=params(clip,'Transform')[name];if(p)await api('PUT',`/parameter/by-id/${p.id}/phase-source`,{phase_source:'static'});}
   if(key==='flying')for(const name of ['Position X','Position Y','Rotation Z'])await this.setParam(params(clip,'Transform')[name].id,0);
  }
  if(key==='mirror'){const rotation=params(clip,'Kaleidoscope').Rotation;if(rotation)await api('PUT',`/parameter/by-id/${rotation.id}/phase-source`,{phase_source:'static'});}
  for(const [effectName,values] of Object.entries(entry.defaults||{}))for(const [name,value] of Object.entries(values)){const p=params(clip,effectName)[name];if(p)await this.setParam(p.id,value);}
  const baseline=t==='wall'?0.78:1;
  if(clip.video.opacity.value!==baseline)await this.setParam(clip.video.opacity.id,baseline);
 }
 async applySettings(t,key,clip){
  const s=this.settings[t],entry=this.config.targets[t].clips[key];
  await this.setParam(clip.video.opacity.id,s.opacity);
  const set=async(e,p,v)=>{if(params(clip,e)[p])await this.setNative(clip,e,p,v)};
  if(key==='multiply'){
   const count=s.count===2?2:s.count===9?9:4;
   await set('GridCloner','Columns',count===9?3:2);await set('GridCloner','Rows',count===2?1:count===9?3:2);
   await set('GridCloner','Input Scale',count===9?30:count===2?54:44);
  }
  if(key==='flying'){
   const tr=params(clip,'Transform'),source=s.bpmSync?'bpm_sync':'timeline',base=s.bpmSync?Math.max(1,s.division*4):Math.max(2,12-s.speed*9);
   await this.animate(tr['Position X'],{source,inValue:-2600,outValue:2600,duration:base,mode:'Loop'});
   await this.animate(tr['Position Y'],{source,inValue:-1000,outValue:1000,duration:base*1.25,mode:'Bounce'});
   await this.animate(tr.Scale,{source,inValue:32,outValue:40+s.intensity*14,duration:base*.9,mode:'Bounce'});
   await this.animate(tr['Rotation Z'],{source,inValue:-s.intensity*9,outValue:s.intensity*9,duration:base*1.5,mode:'Bounce'});
  }
  if(key==='beatzoom'){
   const tr=params(clip,'Transform'),source=s.bpmSync?'bpm_sync':'timeline';
   await this.animate(tr.Scale,{source,inValue:100+s.intensity*32,outValue:100,duration:s.bpmSync?s.division:Math.max(.35,2-s.speed*1.5),mode:'Loop'});
  }
  if(key==='mirror'){
   const rotation=params(clip,'Kaleidoscope').Rotation,source=s.bpmSync?'bpm_sync':'timeline';
   await this.animate(rotation,{source,inValue:0,outValue:1,duration:s.bpmSync?4*s.division:Math.max(2,12-s.speed*9),mode:'Loop'});
  }
  if(key==='tunnel'){
   await set('InfiniteZoom','Zoom',0.008+s.speed*0.026);
   await set('InfiniteZoom','Alpha',0.18+s.intensity*0.4);
   await set('InfiniteZoom','Num Slices',Math.round(3+s.intensity*3));
  }
  if(key==='slice'||key==='glitch')await set('ShiftGlitch','Frequency',0.05+s.speed*0.32);
  if(key==='glitch')await set('ShiftRGB','Distance',0.015+s.intensity*0.12);
  if(key==='echo')await set('Trails','Feedback',clamp(0.2+s.intensity*0.5-s.speed*0.1,0.1,0.7));
  if(key==='shake')await set('Distortion','Distort',0.02+s.intensity*0.16);
  // Effect opacity scales intensity; clip opacity remains an independent control.
  for(const [effectName,values] of Object.entries(entry.defaults||{})){
   if(effectName==='Transform'||!('Opacity' in values))continue;
   await set(effectName,'Opacity',clamp(values.Opacity*(0.25+s.intensity*1.5),0,1));
  }
 }
 async connectOriginal(t,original){
  if(!original)return;
  const cfg=this.config.targets[t],owner=this.manifest.pages.find(p=>p.anchors.some(a=>a.id===original));
  if(owner)await this.arena.ensure(owner);
  const clip=await api('GET',`/composition/clips/by-id/${original}`);
  if(!clip?.video)return;
  const old=clip.target.value;
  const selected=(await this.arena.state()).layers.find(l=>l.selected.value)?.id;
  if(old!=='Active Layer')await this.setParam(clip.target.id,'Active Layer');
  try{await api('POST',`/composition/layers/by-id/${cfg.layerId}/select`);await api('POST',`/composition/clips/by-id/${original}/connect`);}
  finally{if(old!=='Active Layer')await this.setParam(clip.target.id,old);if(selected&&selected!==cfg.layerId)await api('POST',`/composition/layers/by-id/${selected}/select`);}
 }
 async activate(t,key,{hold=false}={}){
  if(!specFor(t,key))throw Error('Unbekannter Effekt');
  const state=this.targets[t],cfg=this.config.targets[t];
  if(state.active===key&&!hold){await this.off(t);return;}
  state.switching=true;
  const original=!state.active?await api('GET',`/composition/layers/by-id/${cfg.layerId}/clips/active`).catch(()=>null):null;
  let prepared;try{prepared=await this.prepare(t,key);}catch(e){state.switching=false;throw e;}
  const {prior,clip,layer}=prepared;
  try{
   if(!state.active)state.original=original?.id??layer.active_clip?.id??null;
   await this.ensureInput(this.manifest.pages.find(p=>p.id===this.config.deckId));
   await this.applySettings(t,key,clip);
   const old=state.active,oldClip=state.clip;
   const fade=Math.round(this.settings[t].transition*1000),steps=fade>0?3:0;
   if(old&&oldClip&&steps){for(let i=steps-1;i>=0;i--){await this.setParam(oldClip.video.opacity.id,this.settings[t].opacity*i/steps);await sleep(fade/(steps*2));}}
   await api('POST',`/composition/clips/by-id/${clip.id}/connect`);
   for(let i=0;i<30;i++){const active=await api('GET',`/composition/layers/by-id/${cfg.layerId}/clips/active`).catch(()=>null);if(active?.id===clip.id)break;if(i===29)throw Error('FX-Clip wurde nicht aktiviert');await sleep(50);}
   if(steps){for(let i=1;i<=steps;i++){await this.setParam(clip.video.opacity.id,this.settings[t].opacity*i/steps);await sleep(fade/(steps*2));}}
   if(['flying','beatzoom','mirror'].includes(key))await this.applySettings(t,key,await this.clip(clip.id));
   if(old&&old!==key)await this.resetClip(t,old);
   state.active=key;state.last=key;state.hold=hold;state.clip=await this.clip(clip.id);state.cache.clear();state.motion=null;state.nextMotion=0;state.started=Date.now();await this.broadcast();
  }finally{state.switching=false;await this.returnDeck(prior);}
 }
 async off(t){
  const state=this.targets[t];state.auto=false;state.hold=false;
  const cfg=this.config.targets[t],current=await api('GET',`/composition/layers/by-id/${cfg.layerId}/clips/active`).catch(()=>null);
  const key=state.active||Object.entries(cfg.clips).find(([,v])=>v.id===current?.id)?.[0];
  if(!key){await this.broadcast();return;}
  state.switching=true;
  let prior=null;
  try{
   prior=await this.selectedDeck();
   if(current?.id===cfg.clips[key].id)await api('POST',`/composition/layers/by-id/${cfg.layerId}/clear`);
   const page=this.manifest.pages.find(p=>p.id===this.config.deckId);await this.arena.ensure(page);await this.resetClip(t,key);
   if(current?.id===cfg.clips[key].id&&state.original)await this.connectOriginal(t,state.original);
  }finally{
   state.active=null;state.clip=null;state.motion=null;state.original=null;state.cache.clear();state.switching=false;await this.returnDeck(prior);await this.broadcast();
  }
 }
 async panic(){for(const t of CAMERA_FX_TARGETS)this.targets[t].auto=false;for(const t of CAMERA_FX_TARGETS)await this.enqueue(t,()=>this.off(t));}
 async reconcile(){
  let changed=false;
  for(const t of CAMERA_FX_TARGETS){const state=this.targets[t];if(state.switching)continue;const cfg=this.config.targets[t],active=await api('GET',`/composition/layers/by-id/${cfg.layerId}/clips/active`).catch(()=>null);
   const entry=Object.entries(cfg.clips).find(([,v])=>v.id===active?.id),key=entry?.[0]||null;
   if(key===state.active)continue;
   state.active=key;state.last=key||state.last;state.clip=key?active:null;state.hold=false;state.cache.clear();state.started=Date.now();if(!key)state.auto=false;changed=true;
  }
  if(changed)await this.broadcast();
  this.error='';
 }
 enqueue(t,fn){if(!targetOk(t))throw Error('Unbekanntes Ziel');const work=this.queues[t].then(fn,fn);this.queues[t]=work.catch(()=>{});return work;}
 async updateSetting(t,name,value){
  if(!targetOk(t)||!(name in DEFAULTS))throw Error('Unbekannter Parameter');
  if(['speed','intensity','opacity','transition'].includes(name)){if(!Number.isFinite(Number(value)))throw Error('Zahlenwert fehlt');value=clamp(value,0,1);}
  else if(name==='interval'){if(!Number.isFinite(Number(value)))throw Error('Zahlenwert fehlt');value=clamp(value,2,60);}
  else if(name==='division'){value=Number(value);if(![0.25,0.5,1,2,4,8].includes(value))throw Error('Ungültige Beat-Division');}
  else if(name==='count'){value=Number(value);if(![2,4,9].includes(value))throw Error('Kameraanzahl muss 2, 4 oder 9 sein');}
  else if(['bpmSync','layoutAuto'].includes(name))value=value===true||value==='1'||value==='true';
  else if(name==='movement'){if(!['jump','smooth'].includes(value))throw Error('Bewegungsart ungültig');}
  else if(name==='mode'){if(!['hold','latch'].includes(value))throw Error('Modus ungültig');}
  this.settings[t][name]=value;await this.saveSettings();
  const state=this.targets[t];if(state.active){const clip=await this.clip(this.config.targets[t].clips[state.active].id);await this.applySettings(t,state.active,clip);state.clip=await this.clip(clip.id);}
  await this.broadcast();return this.status();
 }
 async dispatch(payload){
  const {target,action,key,name,value}=payload||{};
  if(action==='panic')return this.panic();
  if(action==='tap'){
   if(!this.tapId)await this.validate();await api('POST',`/parameter/by-id/${this.tapId}/trigger`);return;
  }
  if(!targetOk(target))throw Error('Unbekanntes Ziel');
  return this.enqueue(target,async()=>{
   const state=this.targets[target];
   if(action==='select')return this.activate(target,key);
   if(action==='press')return this.activate(target,key,{hold:this.settings[target].mode==='hold'});
   if(action==='release'){if(state.hold&&key===state.active)return this.off(target);return;}
   if(action==='hold-start')return this.activate(target,key,{hold:true});
   if(action==='hold-end'){if(state.hold&&(!key||key===state.active))return this.off(target);return;}
   if(action==='off')return this.off(target);
   if(action==='on')return state.active?undefined:this.activate(target,state.last||CAMERA_FX_SPEC[target][0].key);
   if(action==='reset'){await this.off(target);this.settings[target]={...DEFAULTS,opacity:target==='wall'?0.78:1};await this.saveSettings();return;}
   if(action==='random'){const keys=CAMERA_FX_SPEC[target].map(s=>s.key).filter(k=>k!==state.active);return this.activate(target,keys[Math.floor(Math.random()*keys.length)]);}
   if(action==='auto'){state.auto=!state.auto;state.nextAuto=Date.now()+this.settings[target].interval*1000;await this.broadcast();return;}
   if(action==='set')return this.updateSetting(target,name,value);
   if(action==='toggle'){if(name!=='bpmSync')throw Error('Ungültiger Umschaltbefehl');return this.updateSetting(target,name,!this.settings[target].bpmSync);}
   if(action==='adjust'){
    const steps={speed:0.1,intensity:0.1,opacity:0.1,interval:2,transition:0.1};
    if(!(name in steps)||!['up','down'].includes(value))throw Error('Ungültiger Reglerbefehl');
    return this.updateSetting(target,name,Number((this.settings[target][name]+steps[name]*(value==='up'?1:-1)).toFixed(2)));
   }
   if(action==='cycle'){
    const choices={mode:['latch','hold'],count:[2,4,9],division:[0.25,0.5,1,2,4,8]};
    if(!(name in choices))throw Error('Ungültiger Umschaltbefehl');
    const list=choices[name],next=list[(list.indexOf(this.settings[target][name])+1)%list.length];
    return this.updateSetting(target,name,next);
   }
   throw Error('Unbekannter FX-Befehl');
  });
 }
 async tick(){
  if(this.tickBusy||!this.ready)return;this.tickBusy=true;
  try{
   const now=Date.now();
   if(now-this.lastTempo>2000){try{const tempo=await api('GET',`/parameter/by-id/${this.tempoId}`);this.bpm=Number(tempo.value)||120;}catch{await this.validate();}this.lastTempo=now;}
   if(now-this.lastReconcile>2000){await this.reconcile();this.lastReconcile=now;}
   for(const t of CAMERA_FX_TARGETS){const s=this.targets[t],cfg=this.settings[t];
    if(s.auto&&!s.autoQueued&&now>=s.nextAuto){s.autoQueued=true;s.nextAuto=now+cfg.interval*1000;this.dispatch({target:t,action:'random'}).catch(e=>{this.error=e.message;}).finally(()=>{s.autoQueued=false;});}
    if(!s.active||s.pending||!s.clip)continue;
    const key=s.active,elapsed=now-(s.started||now),beat=60000/this.bpm,cycle=cfg.bpmSync?beat*cfg.division:Math.max(500,4500-cfg.speed*3800);
    const clip=s.clip,transform=params(clip,'Transform');
    const writes=[];const move=(name,value)=>{const p=transform[name];if(!p)return;value=Math.round(value*10)/10;const last=s.cache.get(name);if(last===undefined||Math.abs(last-value)>=0.5){s.cache.set(name,value);writes.push([p.id,value]);}};
    if(key==='random'&&now>=s.nextMotion){s.nextMotion=now+cycle;const x=(Math.random()-.5)*2500,y=(Math.random()-.5)*1300,scale=20+Math.random()*30;s.motion={from:s.motion?.to||{x:0,y:0,scale:35},to:{x,y,scale},at:now};}
    if(key==='random'&&s.motion){const p=cfg.movement==='smooth'?clamp((now-s.motion.at)/Math.min(cycle*.5,600),0,1):1;move('Position X',s.motion.from.x+(s.motion.to.x-s.motion.from.x)*p);move('Position Y',s.motion.from.y+(s.motion.to.y-s.motion.from.y)*p);move('Scale',s.motion.from.scale+(s.motion.to.scale-s.motion.from.scale)*p);}
    if(key==='shake'){const phase=(elapsed%cycle)/cycle;const kick=phase<0.16?cfg.intensity*42:0;move('Position X',(Math.random()-.5)*kick);move('Position Y',(Math.random()-.5)*kick);}
    if(key==='multiply'&&cfg.layoutAuto&&now>=s.nextMotion){s.nextMotion=now+cycle*4;const count=[2,4,9][Math.floor(Math.random()*3)];const e=params(clip,'GridCloner');if(e.Columns&&e.Rows){writes.push([e.Columns.id,count===9?3:2],[e.Rows.id,count===2?1:count===9?3:2]);}}
    if(writes.length){s.pending=true;for(const [id,value] of writes.slice(0,4))await this.setParam(id,value);s.pending=false;}
   }
  }catch(e){this.error=e.message;for(const t of CAMERA_FX_TARGETS)this.targets[t].pending=false;}finally{this.tickBusy=false;}
 }
}
