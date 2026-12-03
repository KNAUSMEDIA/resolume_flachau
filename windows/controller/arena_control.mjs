import assert from 'node:assert/strict';
export const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function api(method,route,body){
 const response=await fetch('http://127.0.0.1:8080/api/v1'+route,{method,headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error(`${method} ${route}: ${response.status}`);
 return response.status===204?null:response.json();
}
export const loaded=state=>state.layers.flatMap(layer=>layer.clips.filter(clip=>clip.video||clip.audio).map(clip=>({clip,layer})));
export class ArenaControl{
 constructor(manifest){this.manifest=manifest;this.events=[];}
 async state(){const s=await api('GET','/composition');assert.equal(s.name.value,this.manifest.composition,'Andere Composition geöffnet');return s;}
 async ensure(page,cancel=()=>{}){
  let state=await this.state();cancel();
  if(!state.decks.find(deck=>deck.id===page.id)?.selected.value)await api('POST',`/composition/decks/by-id/${page.id}/select`);
  let consecutive=0;
  for(let i=0;i<600;i++){
   cancel();state=await this.state();
   const selected=!!state.decks.find(deck=>deck.id===page.id)?.selected.value;
   if(!selected&&i>0&&i%10===0)await api('POST',`/composition/decks/by-id/${page.id}/select`);
   const actual=new Map(loaded(state).map(({clip,layer})=>[clip.id,{clip,layer}]));
   // The live input can be replaced when capture hardware is attached. It is not a fixed media cue.
   const valid=selected&&page.anchors.filter(anchor=>anchor.layer_id!==this.manifest.layers.input).every(anchor=>{
    const item=actual.get(anchor.id);return item&&item.layer.id===anchor.layer_id&&((item.clip.video?.fileinfo?.path||item.clip.audio?.fileinfo?.path||null)===anchor.path);
   });
   if(valid&&++consecutive>=2)return state;
   if(!valid)consecutive=0;
   await pause(150);
  }
  throw new Error('Deck nicht vollständig geladen; kein Clip gestartet');
 }
 async param(parameter,value){assert(parameter?.id,'Parameter fehlt');await api('PUT',`/parameter/by-id/${parameter.id}`,{value});}
 assertGroup(state,target,group){
  const g=state.layergroups.find(g=>g.id===group);
  assert(g?.layers.some(layer=>layer.id===target),'Ziel-Layer gehört nicht zur vorgesehenen Gruppe; Routing bitte prüfen');
  return g;
 }
 async visible(state,target,group){
  this.assertGroup(state,target,group);
  const layer=state.layers.find(layer=>layer.id===target);assert(layer,'Ziel-Layer fehlt');
  await this.param(layer.bypassed,false);await this.param(layer.master,1);await this.param(layer.video.opacity,1);
  const g=state.layergroups.find(g=>g.id===group);if(g){await this.param(g.bypassed,false);await this.param(g.master,1);await this.param(g.video.opacity,1);}
 }
 isMainMedia(clip){
  if(!clip?.video?.fileinfo?.path)return false;
  if(/logo/i.test(clip.video.fileinfo.path))return false;
  const info=clip.video.fileinfo;return info.width>=info.height;
 }
 async stopMainMedia(state,except=null){
  const l=this.manifest.layers;
  for(const layer of state.layers){
   if(layer.id===except||[l.input,l.imagLook,l.logo,l.imag].includes(layer.id))continue;
   if(this.isMainMedia(layer.active_clip)||layer.id===l.main&&layer.active_clip)await api('POST',`/composition/layers/by-id/${layer.id}/clear`);
  }
 }
 async play(page,cue,cancel=()=>{}){
  let state=await this.ensure(page,cancel);cancel();
  if(cue.role==='input'){
   const input=state.layers.find(layer=>layer.id===this.manifest.layers.input);assert(input,'Imag Input fehlt');
   const requested=input.clips.find(c=>c.id===cue.id);
   if(input.active_clip&&(!requested?.video||requested.video.description==='Test Card'||input.active_clip.id===cue.id)){await this.visible(state,input.id,this.manifest.groups.imag);return {role:'input',clip:input.active_clip.id,name:input.active_clip.name.value,targetLayer:input.id};}
   const captures=input.clips.filter(c=>c.video&&!c.video.fileinfo&&!['Video Router','Test Card'].includes(c.video.description)&&/atem|capture|ultrastudio|decklink|blackmagic|camera|kamera|live/i.test(c.name.value+' '+c.video.description));
   const existing=state.layers.find(layer=>layer.id===cue.layer_id)?.clips.find(c=>c.id===cue.id);
   const candidate=existing?.video&&existing.video.description!=='Test Card'?existing:captures.length===1?captures[0]:null;
   assert(candidate?.video,'Live-Eingang bitte in Imag Input starten');
   assert(candidate.video.description!=='Test Card','ATEM-Liveeingang noch nicht eingerichtet');
   cue={...cue,id:candidate.id,name:candidate.name.value,path:candidate.video.fileinfo?.path||null,layer_id:captures.length?input.id:cue.layer_id};
  }
  const row=state.layers.find(layer=>layer.id===cue.layer_id),clip=row?.clips.find(clip=>clip.id===cue.id);assert(clip,'Clip fehlt');
  assert.equal(clip.name.value,cue.name,'Clip umbenannt; Belegung neu einlesen');
  assert.equal(clip.video?.fileinfo?.path||clip.audio?.fileinfo?.path||null,cue.path,'Mediendatei geändert');
  if(cue.path)assert((clip.video?.fileinfo||clip.audio?.fileinfo)?.exists,'Mediendatei ist nicht lokal verfügbar');
  if(['main_overlay','imag_overlay'].includes(cue.role)&&state.layers.find(layer=>layer.id===cue.target)?.active_clip?.id===cue.id){
   await api('POST',`/composition/layers/by-id/${cue.target}/clear`);
   return {role:'overlay_off',clip:cue.id,name:cue.name,targetLayer:cue.target};
  }
  const main=['main','main_overlay','camera_main'].includes(cue.role);
  const group=main?this.manifest.groups.main:this.manifest.groups.imag;
  this.assertGroup(state,cue.target,group);
  if(cue.role==='main')await this.stopMainMedia(state,cue.target);
  if(cue.role==='camera_imag'||cue.role==='camera_live'||cue.role==='camera_main'){
   const input=state.layers.find(layer=>layer.id===this.manifest.layers.input);
   assert(input?.active_clip,'Zuerst den Live-Clip in Imag Input starten');
   if(cue.role!=='camera_main'){
    const imag=state.layers.find(layer=>layer.id===this.manifest.layers.imag);
    if(imag?.active_clip&&!/logo/i.test(imag.active_clip.name?.value||''))await api('POST',`/composition/layers/by-id/${imag.id}/clear`);
   }
  }
  await this.visible(state,cue.target,group);
  const oldLayer=state.layers.find(layer=>layer.selected.value)?.id;
  const oldTarget=clip.target.value;
  // Resolve the playback layer explicitly, then restore both the clip setting and UI selection.
  await this.param(clip.target,'Active Layer');
  try{
   // REST writes become visible asynchronously. Do not trigger until both routing settings read back.
   for(let i=0;i<80;i++){const value=await api('GET',`/composition/clips/by-id/${cue.id}`);if(value.target.value==='Active Layer')break;assert(i<79,'Clip-Ziel nicht übernommen');await pause(25);}
   cancel();await api('POST',`/composition/layers/by-id/${cue.target}/select`);
   for(let i=0;i<80;i++){const value=await this.state();if(value.layers.find(layer=>layer.id===cue.target)?.selected.value)break;assert(i<79,'Ziel-Layer nicht ausgewählt');await pause(25);}
   await api('POST',`/composition/clips/by-id/${cue.id}/connect`);
   let actual=null;
   for(let i=0;i<160;i++){
    try{actual=await api('GET',`/composition/layers/by-id/${cue.target}/clips/active`);}catch{}
    if(actual?.id===cue.id)break;
    await pause(50);
   }
   assert.equal(actual?.id,cue.id,'Clip nicht auf Ziel-Layer gestartet');
   const event={time:new Date().toISOString(),page:page.number,clip:cue.id,name:cue.name,sourceLayer:cue.layer_id,targetLayer:cue.target,role:cue.role};this.events.push(event);return event;
  }finally{
   // If a test or a failed trigger reaches the wrong layer, stop only this command's clip.
   const now=await this.state();
   for(const layer of now.layers)if(layer.id!==cue.target&&layer.active_clip?.id===cue.id)await api('POST',`/composition/layers/by-id/${layer.id}/clear`);
   try{await this.param(clip.target,oldTarget);}catch{}
   for(let i=0;i<80;i++){try{const current=await api('GET',`/composition/clips/by-id/${cue.id}`);if(current.target.value===oldTarget)break;}catch{break;}await pause(25);}
   if(oldLayer&&oldLayer!==cue.target)try{
    await api('POST',`/composition/layers/by-id/${oldLayer}/select`);
    for(let i=0;i<80;i++){const current=await this.state();if(current.layers.find(layer=>layer.id===oldLayer)?.selected.value)break;await pause(25);}
   }catch{}
  }
 }
 async camera(page,mode,index,cancel=()=>{}){
  const l=this.manifest.layers,canonical=this.manifest.pages.find(page=>page.number===this.manifest.home);
  if(mode==='imag'&&index===6){
   const state=await this.state();assert(state.layers.find(layer=>layer.id===l.input)?.active_clip,'Imag Input läuft nicht');
   await api('POST',`/composition/layers/by-id/${l.imagLook}/clear`);
   const overlay=state.layers.find(layer=>layer.id===l.imag);
   if(overlay?.active_clip&&!/logo/i.test(overlay.active_clip.name.value))await api('POST',`/composition/layers/by-id/${l.imag}/clear`);
   await this.visible(state,l.input,this.manifest.groups.imag);return {role:'camera_live'};
  }
  const owner=mode==='main'&&page.mainCamera[index]?page:canonical;
  const original=mode==='main'?owner.mainCamera[index]:owner.imagCamera[index];assert(original,'Kamera-Look fehlt');
  const event=await this.play(owner,{...original,role:mode==='main'?'camera_main':'camera_imag',target:mode==='main'?l.camera:l.imagLook},cancel);
  if(owner.id!==page.id)await this.ensure(page,cancel);
  return event;
 }
 async cameraOff(mode){
  const id=mode==='main'?this.manifest.layers.camera:this.manifest.layers.imagLook;
  const state=await this.state(),clip=state.layers.find(layer=>layer.id===id)?.active_clip;
  if(clip?.video?.description==='Video Router')await api('POST',`/composition/layers/by-id/${id}/clear`);
 }
 async contentOff(page){
  const state=await this.state();
  if(page.emergency){const layer=state.layers.find(layer=>layer.id===this.manifest.layers.imag);if(layer?.active_clip&&page.cues.some(cue=>cue.id===layer.active_clip.id))await api('POST',`/composition/layers/by-id/${layer.id}/clear`);}
  else await this.stopMainMedia(state);
 }
 async black(which){const state=await this.state(),g=state.layergroups.find(g=>g.id===this.manifest.groups[which]);assert(g);await this.param(g.video.opacity,g.video.opacity.value>.01?0:1);}
}
