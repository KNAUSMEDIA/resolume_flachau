import fs from 'node:fs/promises';
import dgram from 'node:dgram';
import http from 'node:http';
import assert from 'node:assert/strict';
import {CompanionRpc} from './companion_rpc.mjs';
import {ArenaControl,api,pause} from './arena_control.mjs';
import {PrePostScheduler} from './prepost_scheduler.mjs';
import {label} from './labels.mjs';
import {CAMERA_FX_SPEC} from './camera_fx_spec.mjs';
import {CameraFxControl} from './camera_fx_control.mjs';
import {startCameraFxServer} from './camera_fx_server.mjs';

const manifest=JSON.parse(await fs.readFile(new URL('SHOW_MANIFEST.json',import.meta.url)));
const arena=new ArenaControl(manifest),rpc=new CompanionRpc();
const banks=new Map(manifest.pages.map(p=>[p.number,1])),values=new Map();
let activePage=10,busy=false,error='',queue=Promise.resolve(),polling=false,epoch=0;
const log=entry=>console.log(JSON.stringify({at:new Date().toISOString(),...entry}));
const prepost=new PrePostScheduler(arena,log,()=>{},name=>set('kmfri_loop',name));
const cameraFx=new CameraFxControl({arena,manifest,ensureInput,publish:set});
const page=n=>{const p=manifest.pages.find(p=>p.number===Number(n));assert(p,`Unbekannte Seite: ${n}`);return p;};
const loonaPage=page(13);
const loonaCues=loonaPage.cues.filter(c=>c.role==='main'&&[manifest.layers.main,manifest.layers.logo].includes(c.target));
const loona={
 async status(){
  const [visual,logo]=await Promise.all([manifest.layers.main,manifest.layers.logo].map(id=>api('GET',`/composition/layers/by-id/${id}/clips/active`).catch(e=>{if(/:\s*404\b/.test(e.message))return null;throw e;})));
  return {ready:true,busy,error,cues:loonaCues.map(c=>({id:c.id,name:c.name,kind:c.target===manifest.layers.logo?'logo':'visual',active:c.id===(c.target===manifest.layers.logo?logo:visual)?.id}))};
 },
 async command(input){
  if(input?.action==='play'){
   const cue=loonaCues.find(c=>c.id===Number(input.id));
   assert(cue,'Unbekannter LOONA-Clip');
   await command(`/km/fri/cue/13/${cue.id}`);
  }else if(input?.action==='off')await command('/km/fri/content-off/13');
  else throw new Error('Unbekannter LOONA-Befehl');
  if(error)throw new Error(error);
  return loona.status();
 }
};
async function set(name,value){value=String(value);if(values.get(name)===value)return;await rpc.call('customVariables.setCurrent','mutation',{name,value});values.set(name,value);}
function cueLabel(cue,index){if(cue.role==='ad_pair')return `W${String(cue.position).padStart(2,'0')}\n${cue.name.replace(/^\d+[_ -]*/, '').replace(/_16x9|_2x3/gi,'').slice(0,11).toUpperCase()}`;return label(cue,index);}
async function publish(p){const bank=banks.get(p.number),offset=(bank-1)*p.capacity;await set(`kmfri_p${p.number}_title`,`${p.name.toUpperCase().slice(0,9)}\n${bank}/${p.banks}`);for(let i=0;i<p.capacity;i++){const cue=p.cues[offset+i];await set(`kmfri_p${p.number}_s${i}_label`,cue?cueLabel(cue,offset+i):'—');await set(`kmfri_p${p.number}_s${i}_id`,cue?.id??0);}}
async function status(){await set('kmfri_busy',busy?'1':'0');await set('kmfri_error',error?'1':'0');await set('kmfri_message',error||'Bereit');}
async function ensureInput(p,cancel=()=>{}){const state=await arena.state();cancel();if(state.layers.find(l=>l.id===manifest.layers.input)?.active_clip)return;const owner=p.input?p:page(13);assert(owner.input,'Liveeingang fehlt');await arena.play(owner,{...owner.input,role:'input',target:manifest.layers.input},cancel);if(owner.id!==p.id)await arena.ensure(p,cancel);}
async function selectPage(p,cancel=()=>{}){
 // Stream Deck browsing must not unload the ad deck while its timed loop runs.
 // A cue or camera command still selects its own deck when the operator triggers it.
 if(prepost.status()){cancel();activePage=p.number;return;}
 await prepost.browse(async()=>{
 let selected=false;
 for(let i=0;i<120;i++){cancel();if(i%10===0)await api('POST',`/composition/decks/by-id/${p.id}/select`);selected=(await api('GET',`/composition/decks/by-id/${p.id}`)).selected.value;if(selected)break;await pause(50);}
 assert(selected,`Reiter ${p.name} nicht ausgewählt`);
 // Browsing keeps the current picture. A playing clip can temporarily pin the
 // old deck's clip grid, so loading all anchors belongs to the next cue action.
 const state=await arena.state();
 const hasPicture=state.layers.some(l=>l.active_clip&&l.id!==manifest.layers.input&&l.id!==manifest.layers.imagLook);
 const hasInput=!!state.layers.find(l=>l.id===manifest.layers.input)?.active_clip;
 if(!prepost.status()&&!p.ad&&!p.emergency&&!hasPicture&&!hasInput){await arena.ensure(p,cancel);await ensureInput(p,cancel);}
});activePage=p.number;}

async function prepareCue(p,role='main',cancel=()=>{}){
 let state=await arena.state();
 cancel();
 const visible=state.decks.find(d=>d.id===p.id)?.selected.value;
 const anchor=p.anchors.find(a=>a.path);
 const loaded=anchor&&state.layers.find(l=>l.id===anchor.layer_id)?.clips.some(c=>c.id===anchor.id);
 if(visible&&loaded)return;
 // A prior deck's media can prevent the requested deck's grid from loading.
 // The new selection replaces that picture, so release it before cue lookup.
 const contentIds=new Set(state.layergroups.find(g=>g.id===manifest.groups.main)?.layers.map(l=>l.id)||[]);
 for(const layer of state.layers){
  if(!layer.active_clip)continue;
  if(!contentIds.has(layer.id)&&!(layer.id===manifest.layers.imag&&['imag_overlay','ad_pair','emergency'].includes(role)))continue;
  cancel();await api('POST',`/composition/layers/by-id/${layer.id}/clear`);
 }
 await api('POST',`/composition/decks/by-id/${p.id}/select`);
 await arena.ensure(p,cancel);
}
async function manualAd(p,cue,cancel=()=>{}){await prepost.stop();await prepareCue(p,'ad_pair',cancel);const state=await arena.ensure(p,cancel);await arena.visible(state,manifest.layers.main,manifest.groups.main);await arena.visible(state,manifest.layers.imag,manifest.groups.imag);await arena.clearContentStack(state,manifest.layers.main);for(const id of [manifest.layers.main,manifest.layers.imag]){cancel();const layer=state.layers.find(l=>l.id===id);if(layer?.active_clip)await api('POST',`/composition/layers/by-id/${id}/clear`);}cancel();if(cue.centerId)await api('POST',`/composition/clips/by-id/${cue.centerId}/connect`);if(cue.sideId)await api('POST',`/composition/clips/by-id/${cue.sideId}/connect`);for(let i=0;i<80;i++){cancel();const [center,side]=await Promise.all([manifest.layers.main,manifest.layers.imag].map(id=>api('GET',`/composition/layers/by-id/${id}/clips/active`).catch(()=>null)));if(center?.id===(cue.centerId||undefined)&&side?.id===(cue.sideId||undefined))return;await pause(50);}throw new Error('Werbung nicht gestartet');}

async function restoreDeck(p){await api('POST',`/composition/decks/by-id/${p.id}/select`);for(let i=0;i<80;i++){if((await api('GET',`/composition/decks/by-id/${p.id}`)).selected.value)return;await pause(50);}throw new Error('Reiter nach Kamera nicht wiederhergestellt');}
async function playCamera(p,target,look,cancel=()=>{}){
 const state=await arena.state();
 cancel();
 const contentIds=state.layers.filter(l=>l.active_clip&&[manifest.layers.main,manifest.layers.camera,manifest.layers.logo].includes(l.id)).map(l=>l.active_clip.id);
 const visualOwner=manifest.pages.find(x=>contentIds.some(id=>x.cues.some(c=>c.id===id))&&Object.keys(x.imagCamera).length===6);
 const source=target==='imag'&&visualOwner?visualOwner:p;
 const original=(target==='main'?p.mainCamera[look]:source.imagCamera[look]);
 if(target==='imag'&&look===6){await ensureInput(source,cancel);cancel();await arena.camera(source,'imag',6);await restoreDeck(p);return;}
 assert(original,'Kamera-Look fehlt');
 const owner=original.owner?page(original.owner):source;
 if(target==='main')await prepareCue(owner,'main',cancel);
 if(!state.layers.find(l=>l.id===manifest.layers.input)?.active_clip)await ensureInput(owner,cancel);
 await arena.play(owner,{...original,role:target==='main'?'camera_main':'camera_imag',target:target==='main'?manifest.layers.camera:manifest.layers.imagLook},cancel);
 if(owner.id!==p.id)await restoreDeck(p);
}
async function command(path){const parts=path.split('/').filter(Boolean);if(parts[0]!=='km'||parts[1]!=='fri')return;const [, ,cmd,a,b]=parts;
 if(cmd==='fx'){
  try{
   if(a==='panic')await cameraFx.dispatch({action:'panic'});
   else if(a==='tap')await cameraFx.dispatch({action:'tap'});
   else if(['set','adjust','cycle','toggle'].includes(b))await cameraFx.dispatch({target:a,action:b,name:parts[5],value:parts[6]});
   else await cameraFx.dispatch({target:a,action:b,key:parts[5]});
   log({command:path});
  }catch(e){cameraFx.error=e.message;log({fxError:e.message,path});}
  return;
 }
 if(cmd==='bank'){const p=page(a);banks.set(p.number,(banks.get(p.number)-1+(b==='next'?1:p.banks-1))%p.banks+1);await publish(p);await poll();return;}
 const ticket=++epoch,cancel=()=>{if(ticket!==epoch)throw new Error('Auswahl überholt');};
 const task=async()=>{if(ticket!==epoch)return;busy=true;error='';await status();try{
  if(cmd==='page')await selectPage(page(a),cancel);
  else if(cmd==='cue'){const p=page(a),cue=p.cues.find(c=>c.id===Number(b));if(!cue&&Number(b)===0)return;assert(cue,'Taste nicht belegt');if(cue.role==='ad_pair')await manualAd(p,cue,cancel);else{await prepost.stop();await prepareCue(p,cue.role,cancel);await arena.play(p,cue,cancel);}}
  else if(cmd==='camera'){const p=page(a),target=b,look=Number(parts[5]);assert(['main','imag'].includes(target));assert(look>=0&&look<=6);await prepost.stop();await playCamera(p,target,look,cancel);}
  else if(cmd==='content-off'){await prepost.stop();await arena.contentOff(page(a));}
  else if(cmd==='imag-fx-off'){await arena.cameraOff('imag');}
  else if(cmd==='emergency-off'){const s=await arena.state();if(s.layers.find(l=>l.id===manifest.layers.imag)?.active_clip)await api('POST',`/composition/layers/by-id/${manifest.layers.imag}/clear`);}
  else if(cmd==='loop'){const p=page(a);assert(p.ad,'Kein Werbereiter');if(b==='start'){await prepost.stop();if(prepost.stepping)await prepost.stepping;await arena.ensure(p);await prepost.startSelected();}else if(b==='next')await prepost.next();else if(b==='stop')await prepost.stop();else throw new Error('Unbekannter Loop-Befehl');}
  else throw new Error('Unbekannter Befehl');log({command:path});
 }catch(e){if(e.message!=='Auswahl überholt'){error=e.message;log({error,path});}}finally{busy=false;await status();await poll();}};
 queue=queue.then(task,task);return queue;
}
async function poll(){if(polling)return;polling=true;try{const layers=await Promise.all([manifest.layers.main,manifest.layers.camera,manifest.layers.logo,manifest.layers.input,manifest.layers.imagLook,manifest.layers.imag].map(async id=>[id,await api('GET',`/composition/layers/by-id/${id}/clips/active`).catch(()=>null)]));const active=new Map(layers);for(const p of manifest.pages){const offset=(banks.get(p.number)-1)*p.capacity;for(let i=0;i<p.capacity;i++){const c=p.cues[offset+i];const on=c?.role==='ad_pair'?active.get(manifest.layers.main)?.id===c.centerId&&active.get(manifest.layers.imag)?.id===c.sideId:[...active.values()].some(x=>x?.id===c?.id);await set(`kmfri_p${p.number}_s${i}_active`,on?'1':'0');}}for(let i=0;i<7;i++){const m=active.get(manifest.layers.camera)?.id,im=active.get(manifest.layers.imagLook)?.id;await set(`kmfri_main${i}_active`,manifest.pages.some(p=>p.mainCamera[i]?.id===m)?'1':'0');await set(`kmfri_imag${i}_active`,i===6?(active.get(manifest.layers.input)&&!im?'1':'0'):(manifest.pages.some(p=>p.imagCamera[i]?.id===im)?'1':'0'));}await set('kmfri_loop_running',prepost.status()?'1':'0');}catch(e){log({pollError:e.message});}finally{polling=false;}}
async function init(){const state=await arena.state();assert.equal(state.decks.length,manifest.pages.length,'Reiterzahl geändert');for(let i=0;i<manifest.pages.length;i++)assert.equal(state.decks[i].id,manifest.pages[i].id,`Reiter ${i+1} geändert`);
 const entries=(await rpc.call('customVariables.watch','subscription'))[0]?.info||{};const defs={kmfri_busy:'0',kmfri_error:'0',kmfri_message:'Bereit',kmfri_loop:'',kmfri_loop_running:'0'};for(let i=0;i<7;i++){defs[`kmfri_main${i}_active`]='0';defs[`kmfri_imag${i}_active`]='0';}for(const p of manifest.pages){defs[`kmfri_p${p.number}_title`]='';for(let i=0;i<p.capacity;i++)for(const type of ['label','id','active'])defs[`kmfri_p${p.number}_s${i}_${type}`]=type==='label'?'—':'0';}for(const t of ['wall','imag']){defs[`kmfx_${t}_active`]='';defs[`kmfx_${t}_auto`]='0';for(const key of ['speed','intensity','opacity','interval','division','mode'])defs[`kmfx_${t}_${key}`]='';defs[`kmfx_${t}_bpmSync`]='0';for(const fx of CAMERA_FX_SPEC[t])defs[`kmfx_${t}_${fx.key}`]='0';}for(const [name,value] of Object.entries(defs))if(!entries[name])await rpc.call('customVariables.create','mutation',{name,defaultVal:value});for(const [name,value] of Object.entries(defs))await set(name,value);for(const p of manifest.pages)await publish(p);
 await prepost.init();await cameraFx.init();startCameraFxServer(cameraFx,{loona});await poll();const udp=dgram.createSocket('udp4');udp.on('message',buffer=>{const end=buffer.indexOf(0);if(end<0)return;command(buffer.subarray(0,end).toString('utf8')).catch(e=>log({error:e.message}));});udp.bind(manifest.udpPort,'127.0.0.1');const server=http.createServer(async(req,res)=>{res.setHeader('Content-Type','application/json');if(req.method==='GET'&&req.url==='/health'){res.end(JSON.stringify({ready:true,composition:manifest.composition,pid:process.pid,busy,error,activePage,prepost:prepost.status(),banks:Object.fromEntries(banks),events:arena.events.slice(-10)}));return;}if(req.method==='POST'&&req.url?.startsWith('/km/fri/')){await command(req.url);res.end(JSON.stringify({busy,error}));return;}res.statusCode=404;res.end('{}');});server.listen(manifest.httpPort,'127.0.0.1');setInterval(()=>poll(),1500);let wrongShow=0;setInterval(async()=>{try{const current=await api('GET','/composition');wrongShow=current.name.value===manifest.composition?0:wrongShow+1;if(wrongShow>=2){log({stop:'Andere Composition geöffnet',name:current.name.value});await prepost.stop();process.exit(0);}}catch{}},5000);log({ready:true,pages:manifest.pages.length,udp:manifest.udpPort,http:manifest.httpPort});}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>prepost.stop().finally(()=>process.exit(0)));
await init();
