import fs from 'node:fs/promises';
import dgram from 'node:dgram';
import http from 'node:http';
import {CompanionRpc} from './companion_rpc.mjs';
import {ArenaControl,api,pause} from './arena_control.mjs';
import {Strobes} from './strobes.mjs';
import {label as formatLabel} from './labels.mjs';
import {PrePostScheduler} from './prepost_scheduler.mjs';
const root=new URL('./',import.meta.url),manifest=JSON.parse(await fs.readFile(new URL('SHOW_MANIFEST.json',root)));
const arena=new ArenaControl(manifest),rpc=new CompanionRpc(),values=new Map(),banks=new Map(manifest.pages.map(p=>[p.number,1]));
const fx=new Strobes(JSON.parse(await fs.readFile(new URL('STROBES.json',root))),manifest,set);
let fxOrigin=101,activePage=101;
let mode='main',selectedSdi=1,busy=false,error='',epoch=0,queue=Promise.resolve(),polling=false,lastPollError='';
let contentLayerIds=[],lastContent=new Map();
const log=entry=>console.log(JSON.stringify({time:new Date().toISOString(),...entry}));
const prepost=new PrePostScheduler(arena,log,()=>{epoch++;},name=>set('kmxl_prepost_active',name));
rpc.socket.addEventListener('close',()=>{Promise.allSettled([fx.off('all',true),prepost.stop()]).finally(()=>process.exit(1));});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{Promise.allSettled([fx.off('all',true),prepost.stop()]).finally(()=>process.exit(0));});
const page=n=>{const p=manifest.pages.find(p=>p.number===Number(n));if(!p)throw new Error('Unbekannte Seite');return p;};
export function label(cue,index){
 return formatLabel(cue,index);
}
const names={main:['MAIN\nCLEAN','MAIN\nMONO','MAIN\nECHO','MAIN\nSPIEG','MAIN\nRGB','MAIN\nPOP\nTILES','MAIN\nGRID'],imag:['IMAG\nCLEAN','IMAG\nMONO','IMAG\nECHO','IMAG\nPRISM','IMAG\nRGB','IMAG\nHOLD','IMAG\nLIVE']};
const cameraNames=(number,target)=>number===116&&target==='main'?['MAIN\nCLEAN','MAIN\nMONO','MAIN\nECHO','MAIN\nPRISM','MAIN\nRGB','MAIN\nHOLD','MAIN\nLIVE']:names[target];
async function publishCameraNames(){const list=cameraNames(activePage,mode);for(let i=0;i<7;i++)await set(`kmxl_cam${i}_label`,list[i]);}
async function set(name,value){value=String(value);if(values.get(name)===value)return;await rpc.call('customVariables.setCurrent','mutation',{name,value});values.set(name,value);}
function shortName(p){if(p.emergency)return 'NOTF.';const names={'Friday Live':'FREIT','Lou Bega':'LOU','Münchner Freiheit':'M.FRE','Saturday Visuals':'SAMST','Utility':'TOOLS'};if(names[p.name])return names[p.name];const name=p.name.replace(/^Sat \d{2}\.\d{2} /,'');return name.includes('Medun')?'M/J':name.includes('Toby')?'TOBY':name.toUpperCase().slice(0,5);}
async function publish(p){
 const bank=banks.get(p.number),start=(bank-1)*p.capacity;
 await set(`kmxl_p${p.number}_title`,`${shortName(p)}\n${bank}/${p.banks}${p.emergency?'':'\nFX >'}`);
 for(let i=0;i<p.capacity;i++){
  const cue=p.cues[start+i];await set(`kmxl_p${p.number}_s${i}_label`,cue?label(cue,start+i):'—');await set(`kmxl_p${p.number}_s${i}_id`,cue?.id??0);
 }
}
async function status(){await set('kmxl_busy',busy?'1':'0');await set('kmxl_error',error?'1':'0');await set('kmxl_message',error||'Bereit');}
async function run(address){
 const parts=address.split('/').filter(Boolean);if(parts[0]!=='km'||parts[1]!=='xl')return;
 const [, ,command,a,b,c]=parts;
 if(command==='fx'){
  try{
   if(a==='open'){const p=page(b);if(p.emergency)throw new Error('Keine Strobes auf der Notfallseite');fxOrigin=p.number;activePage=p.number;await set('kmxl_fx_origin',fxOrigin);await publishCameraNames();}
   else if(a==='close'||a==='all-off')await fx.off('all',true);
   else if(a==='dest-off')await fx.off(b,true);
   else await fx.command(a,b,c);
   error='';await set('kmxl_fx_hint','HALTEN\n= FX');
  }catch(e){error=e.message;await set('kmxl_fx_hint',error.includes('Notfall')?'IMAG\nSPERR':'FX\nFEHL.');log({fxError:error});}
  await status();return;
 }
 if(command==='page'&&!prepost.status())await fx.off('all',true);
 if(command==='bank'){
  const p=page(a),current=banks.get(p.number);banks.set(p.number,(current-1+(b==='next'?1:p.banks-1))%p.banks+1);await publish(p);await poll();return;
 }
 if(command==='mode'){
  mode=mode==='main'?'imag':'main';await set('kmxl_mode',`ZIEL\n${mode.toUpperCase()}`);await set('kmxl_camera_off_label',mode==='main'?'CAM\nAUS':'FX\nAUS');await publishCameraNames();await poll();return;
 }
 const token=++epoch,issuedMode=mode;
 const task=async()=>{
  const cancel=()=>{if(token!==epoch)throw new Error('Neue Auswahl hat vorherige Anforderung ersetzt');};
  busy=true;error='';await status();
  try{
   let result;
   if(['cue','camera'].includes(command))await prepost.stop();
   if(command==='prepost'){
    if(a==='next')result=await prepost.next();
    else if(a==='start'){await fx.off('all',true);result=await prepost.startSelected();}
    else {
     const names={'fr-before':'FR Vorprogramm','fr-after':'FR Nachprogramm','sa-before':'SA Vorprogramm','sa-after':'SA Nachprogramm'};
     if(a!=='stop'&&!names[a])throw new Error('Unbekannter Vor-/Nachprogramm-Reiter');
     if(a==='stop')await fx.off('all',true);
     result=await prepost.select(a==='stop'?null:names[a]);
    }
   }else if(command==='page'){
    result=await prepost.browse(async()=>{
     const p=page(a);
     const previous=await arena.state();
     const switched=!previous.decks.find(deck=>deck.id===p.id)?.selected.value;
     const loaded=await arena.ensure(p,cancel);
     activePage=p.number;await publishCameraNames();
     const inputs=p.cues.filter(cue=>cue.role==='input'&&/ATEM LIVE SDI [13]/i.test(cue.name));
     if(inputs.length&&!prepost.status()){
      if(switched){
       for(const id of [manifest.layers.imag,manifest.layers.imagLook]){
        if(loaded.layers.find(layer=>layer.id===id)?.active_clip)await api('POST',`/composition/layers/by-id/${id}/clear`);
       }
      }
      const chosen=inputs.find(cue=>new RegExp(`SDI ${selectedSdi}$`,'i').test(cue.name))||inputs[0];
      await arena.play(p,chosen,cancel);
     }
     return loaded;
    });
   }
   else if(command==='cue'){
    const p=page(a),cue=p.cues.find(cue=>cue.id===Number(b));if(!cue&&Number(b)!==0)throw new Error('Clip nicht in Belegung');if(cue)result=await arena.play(p,cue,cancel);
    if(cue?.role==='input'){const match=cue.name.match(/SDI ([13])$/i);if(match)selectedSdi=Number(match[1]);}
   }else if(command==='camera')result=await arena.camera(page(a),issuedMode,Number(b),cancel);
   else if(command==='camera-off')await arena.cameraOff(issuedMode);
   else if(command==='content-off')await arena.contentOff(page(a));
   else if(command==='black')await arena.black(a);
   else throw new Error('Unbekannter Befehl');
   log({command,address,result:result?.clip?result:undefined});
  }catch(e){if(token===epoch){error=e.message;log({error,address});}}
  finally{busy=false;await status();await poll();}
 };
 queue=queue.then(task,task);return queue;
}
async function poll(){
 if(polling)return;polling=true;
 try{
  const active=new Set();const byLayer={};
  await Promise.all([...new Set([...Object.values(manifest.layers),...contentLayerIds])].map(async id=>{try{const clip=await api('GET',`/composition/layers/by-id/${id}/clips/active`);if(clip?.id){active.add(clip.id);byLayer[id]=clip.id;}}catch(e){if(!String(e.message).includes('404'))throw e;}}));
  const contentActive=contentLayerIds.filter(id=>byLayer[id]);
  if(contentActive.length>1&&!busy&&!prepost.status()){
   const changed=contentActive.filter(id=>lastContent.get(id)!==byLayer[id]);
   const keep=changed.length===1?changed[0]:contentActive.at(-1);
   await arena.clearContentStack(await arena.state(),keep);
   for(const id of contentActive)if(id!==keep){active.delete(byLayer[id]);delete byLayer[id];}
   log({contentSwitch:{kept:keep,closed:contentActive.filter(id=>id!==keep)}});
  }
  lastContent=new Map(contentLayerIds.map(id=>[id,byLayer[id]||null]));
  await fx.guard(byLayer[manifest.layers.imag]);
  for(const p of manifest.pages){
   const offset=(banks.get(p.number)-1)*p.capacity;
   for(let i=0;i<p.capacity;i++){const cue=p.cues[offset+i];await set(`kmxl_p${p.number}_s${i}_active`,cue?.role==='input'?!!byLayer[manifest.layers.input]?1:0:active.has(cue?.id)?1:0);}
  }
  for(let i=0;i<7;i++){
   const on=mode==='main'?manifest.pages.some(p=>!!p.mainCamera[i]?.id&&p.mainCamera[i].id===byLayer[manifest.layers.camera]):i===6?!!byLayer[manifest.layers.input]&&!byLayer[manifest.layers.imagLook]:manifest.pages.some(p=>!!p.imagCamera[i]?.id&&p.imagCamera[i].id===byLayer[manifest.layers.imagLook]);
   await set(`kmxl_cam${i}_active`,on?1:0);
  }
  if(lastPollError){lastPollError='';if(error==='Resolume nicht erreichbar'){error='';await status();}}
 }catch(e){if(lastPollError!==e.message){lastPollError=e.message;log({pollError:e.message});}if(!busy){error='Resolume nicht erreichbar';await status();}}finally{polling=false;}
}
async function init(){
 const composition=await arena.state();
 contentLayerIds=composition.layergroups.find(group=>group.id===manifest.groups.main)?.layers.map(layer=>layer.id)||[];
 if(!contentLayerIds.includes(manifest.layers.main)||!contentLayerIds.includes(manifest.layers.camera))throw new Error('Content-Routing unvollständig');
 const entries=(await rpc.call('customVariables.watch','subscription'))[0]?.info||{};
 const definitions={kmxl_fx_origin:'101',kmxl_fx_hint:'HALTEN\n= FX',kmxl_busy:'0',kmxl_error:'0',kmxl_message:'Bereit',kmxl_mode:'ZIEL\nMAIN',kmxl_camera_off_label:'CAM\nAUS',kmxl_prepost_active:''};
 for(const p of fx.config.presets)definitions[`kmxl_fx_${p.dest}_${p.key}`]='0';
 for(let i=0;i<7;i++){definitions[`kmxl_cam${i}_label`]=names.main[i];definitions[`kmxl_cam${i}_active`]='0';}
 for(const p of manifest.pages){definitions[`kmxl_p${p.number}_title`]='';for(let i=0;i<p.capacity;i++)for(const type of ['label','id','active'])definitions[`kmxl_p${p.number}_s${i}_${type}`]=type==='label'?'—':'0';}
 for(const [name,value] of Object.entries(definitions))if(!entries[name])await rpc.call('customVariables.create','mutation',{name,defaultVal:value});
 for(const [name,value] of Object.entries(definitions))await set(name,value);
 for(const p of manifest.pages)await publish(p);
 await fx.off('all',true);
 await poll();
 const udp=dgram.createSocket('udp4');udp.on('message',buffer=>{const end=buffer.indexOf(0);if(end<0)return;const address=buffer.subarray(0,end).toString('utf8');run(address).catch(e=>log({error:e.message}));});udp.bind(manifest.udpPort,'127.0.0.1');
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Type','application/json');
  if(req.method==='GET'&&req.url==='/health'){res.end(JSON.stringify({ready:true,pid:process.pid,busy,error,mode,selectedSdi,prepost:prepost.status(),cameraOffLabel:values.get('kmxl_camera_off_label'),fx:{active:fx.active,origin:fxOrigin},banks:Object.fromEntries(banks),events:arena.events.slice(-20)}));return;}
  if(req.method==='POST'&&req.url?.startsWith('/km/xl/')){await run(req.url);res.end(JSON.stringify({busy,error}));return;}
  res.statusCode=404;res.end('{}');
 });server.listen(manifest.httpPort,'127.0.0.1');setInterval(()=>poll(),1500);await prepost.init();log({ready:true,udp:manifest.udpPort,http:manifest.httpPort,pages:manifest.pages.length,prepostDecks:prepost.plans.length});
}
await init();
