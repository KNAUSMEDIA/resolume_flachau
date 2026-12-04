(()=>{'use strict';
const root=document.getElementById('fxOperator'),toggle=document.getElementById('fxViewButton');
if(!root||!toggle)return;
const base=`${location.protocol}//${location.hostname}:17303`;
const saved=localStorage.getItem('kmfx_token')||'';
let token=saved,view=false,performance=false,status=null,busy=false,setup=null,lastPoll=0,held=null;
const refs={},timers=new Map(),e=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const top=e('div','fx-top'),title=e('h2','', 'KAMERA FX / LIVE PERFORMANCE'),spacer=e('div','spacer'),connection=e('span','fx-pill offline','VERBINDE'),bpm=e('span','fx-pill','BPM —'),pin=e('input'),unlock=e('button','','CODE OK'),performanceButton=e('button','','PERFORMANCE'),panic=e('button','','PANIC');
pin.id='fxPin';pin.type='password';pin.autocomplete='off';pin.placeholder='FX-Zugangscode';pin.value=token;unlock.id='fxUnlock';performanceButton.id='fxPerformance';panic.id='fxPanic';
top.append(title,spacer,connection,bpm,pin,unlock,performanceButton,panic);
const targets=e('div','fx-targets'),message=e('div');message.id='fxMessage';
const bottom=e('details','fx-bottom fx-advanced'),summary=e('summary','','SETUP · Layer- und Parameterzuordnung');bottom.append(summary);
root.append(top,targets,message,bottom);
function note(s){message.textContent=s;}
function button(text,fn,cls=''){const b=e('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
function createTarget(t,label){
 const panel=e('section',`fx-target ${t}`),head=e('div','row'),h=e('h3','grow',label),current=e('span','fx-current','AUS');head.append(h,current);
 const cards=e('div','fx-cards'),controls=e('div','fx-controls'),sliders=e('div','fx-sliders'),extra=e('div','fx-extra fx-advanced');
 panel.append(head,cards,controls,sliders,extra);targets.append(panel);
 const r={panel,current,cards:[],control:{},slider:{},extra:{}};refs[t]=r;
 const names={wall:'CONTENT WALL',imag:'IMAG · BEIDE SCREENS'};
 h.textContent=names[t];
 for(const spec of status.spec[t]){
  const b=e('button','fx-card'),icon=e('span','fx-icon',spec.icon),caption=e('span','fx-name',spec.name.replace(/^FX /,''));
  b.type='button';b.title=spec.description;b.append(icon,caption);b.setAttribute('aria-label',`${label}: ${spec.name}`);
  b.addEventListener('pointerdown',ev=>{if(status.settings[t].mode!=='hold')return;ev.preventDefault();b.setPointerCapture(ev.pointerId);held={target:t,key:spec.key,pointer:ev.pointerId};send({target:t,action:'hold-start',key:spec.key});});
  const end=ev=>{if(!held||held.target!==t||held.key!==spec.key||held.pointer!==ev.pointerId)return;held=null;send({target:t,action:'hold-end',key:spec.key});};
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);b.addEventListener('lostpointercapture',end);
  b.addEventListener('click',()=>{if(status.settings[t].mode==='latch')send({target:t,action:'select',key:spec.key});});
  cards.append(b);r.cards.push([spec.key,b]);
 }
 const actions=[['on','FX AN'],['off','FX AUS'],['reset','RESET'],['random','RANDOM FX'],['auto','AUTO FX'],['mode','HOLD / LATCH'],['bpmSync','BPM SYNC'],['tap','TAP BPM']];
 for(const [key,text] of actions){const b=button(text,()=>{if(key==='mode')send({target:t,action:'set',name:'mode',value:status.settings[t].mode==='latch'?'hold':'latch'});else if(key==='bpmSync')send({target:t,action:'set',name:'bpmSync',value:!status.settings[t].bpmSync});else if(key==='tap')send({action:'tap'});else send({target:t,action:key});});controls.append(b);r.control[key]=b;}
 for(const [key,label,min,max,step] of [['speed','SPEED',0,1,.01],['intensity','INTENSITY',0,1,.01],['opacity','OPACITY',0,1,.01]]){
  const box=e('div','fx-slider'),lab=e('label'),name=e('span','',label),value=e('output','','—'),input=e('input');input.type='range';input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label',label+' '+t);lab.append(name,value);box.append(lab,input);sliders.append(box);r.slider[key]={input,value};
  input.addEventListener('input',()=>{value.textContent=Math.round(Number(input.value)*100)+'%';const timerKey=t+key;clearTimeout(timers.get(timerKey));timers.set(timerKey,setTimeout(()=>send({target:t,action:'set',name:key,value:Number(input.value)}),120));});
 }
 const controlsExtra=[
  ['interval','AUTO INTERVALL',[[2,'2 s'],[4,'4 s'],[8,'8 s'],[12,'12 s'],[20,'20 s'],[30,'30 s']]],
  ['division','BEAT DIVISION',[[.25,'¼ Beat'],[.5,'½ Beat'],[1,'1 Beat'],[2,'2 Beats'],[4,'4 Beats'],[8,'8 Beats']]],
  ['transition','ÜBERBLENDUNG',[[0,'Sofort'],[.1,'0,1 s'],[.18,'0,18 s'],[.35,'0,35 s'],[.6,'0,6 s'],[1,'1 s']]],
  [t==='wall'?'count':'movement',t==='wall'?'ANZAHL':'BEWEGUNG',t==='wall'?[[2,'2 Bilder'],[4,'4 Bilder'],[9,'9 Bilder']]:[['jump','Direkt'],['smooth','Sanft']]],
 ];
 if(t==='wall')controlsExtra.push(['layoutAuto','LAYOUT AUTO',[[false,'Aus'],[true,'An']]]);
 for(const [key,label,values] of controlsExtra){const wrap=e('label','',label),select=e('select');for(const [v,caption] of values){const o=e('option','',caption);o.value=String(v);select.append(o);}select.addEventListener('change',()=>send({target:t,action:'set',name:key,value:isNaN(Number(select.value))?select.value:Number(select.value)}));wrap.append(select);extra.append(wrap);r.extra[key]=select;}
 if(t==='imag'){const sides=e('p','notice fx-advanced','IMAG-Auswahl: BOTH. LEFT/RIGHT sind im aktuellen Advanced Output nicht getrennt ansteuerbar.');panel.append(sides);}
 return r;
}
async function request(path,method='GET',data){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
 try{const response=await fetch(base+path,{method,signal:controller.signal,cache:'no-store',headers:{...(data?{'Content-Type':'application/json'}:{}),...(token?{'X-KM-FX-Token':token}:{})},body:data?JSON.stringify(data):undefined});
  const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||`HTTP ${response.status}`);return result;
 }finally{clearTimeout(timeout);}
}
async function send(payload){if(!token){note('FX-Zugangscode eingeben und CODE OK drücken.');return;}try{busy=true;const result=await request('/fx/command','POST',payload);status=result;render();note('');}catch(err){note(err.message);}finally{busy=false;}}
function render(){if(!status)return;connection.textContent=status.ready?'FX VERBUNDEN':'FX OFFLINE';connection.className='fx-pill '+(status.ready?'ready':'offline');bpm.textContent=`${Number(status.bpm||0).toFixed(1)} BPM`;
 for(const t of ['wall','imag']){const r=refs[t],s=status.targets[t],settings=status.settings[t];if(!r)continue;
  const spec=status.spec[t].find(x=>x.key===s.active);r.current.textContent=spec?`${spec.name}${s.hold?' · HOLD':''}`:'FX AUS';
  for(const [key,b] of r.cards){b.classList.toggle('active',key===s.active);b.setAttribute('aria-pressed',String(key===s.active));}
  r.control.auto.classList.toggle('active',s.auto);r.control.bpmSync.classList.toggle('active',settings.bpmSync);r.control.mode.textContent=settings.mode==='hold'?'HOLD AKTIV':'LATCH AKTIV';r.control.mode.classList.toggle('active',settings.mode==='hold');
  for(const [key,{input,value}] of Object.entries(r.slider)){if(document.activeElement!==input)input.value=settings[key];value.textContent=Math.round(settings[key]*100)+'%';}
  for(const [key,select] of Object.entries(r.extra))select.value=String(settings[key]);
 }
}
async function poll(){if(!view||busy)return;try{status=await request('/fx/status');if(!refs.wall){createTarget('wall','CONTENT WALL');createTarget('imag','IMAG');}render();lastPoll=Date.now();}catch(err){connection.textContent='FX OFFLINE';connection.className='fx-pill offline';if(Date.now()-lastPoll>3000)note(err.message+' · automatische Wiederverbindung');}}
async function loadSetup(){if(!token){note('Zuerst FX-Zugangscode eingeben.');return;}try{setup=await request('/fx/setup');drawSetup();}catch(err){note(err.message);}}
function drawSetup(){bottom.querySelector('.fx-setup-grid')?.remove();const grid=e('div','fx-setup-grid');
 for(const t of ['wall','imag']){const section=e('div'),heading=e('h3','',t==='wall'?'CONTENT WALL':'IMAG'),group=e('p','',`Gruppe: ${setup.targets[t].group.name} · ${setup.targets[t].group.id}`),layerLabel=e('label','','Kamera-Layer'),layerSelect=e('select');
  for(const l of setup.targets[t].layers){const o=e('option','',`${l.name} · ${l.id}`);o.value=l.id;layerSelect.append(o);}layerSelect.value=setup.config.targets[t].layerId;layerLabel.append(layerSelect);section.append(heading,group,layerLabel);
  const selectors={};const list=e('div');
  const rebuild=()=>{list.replaceChildren();const layer=setup.targets[t].layers.find(l=>l.id===Number(layerSelect.value));for(const spec of status.spec[t]){
   const label=e('label','',spec.name),sel=e('select'),detail=e('small','muted');
   for(const clip of layer.clips){const opt=e('option','',`${clip.name} · ${clip.id}`);opt.value=clip.id;sel.append(opt);}
   sel.value=setup.config.targets[t].clips[spec.key].id;
   const showParams=()=>{const clip=layer.clips.find(c=>c.id===Number(sel.value));detail.textContent=clip?.effects.filter(effect=>effect.name!=='Transform').map(effect=>`${effect.name}: ${Object.entries(effect.params).map(([name,id])=>`${name} #${id}`).join(', ')}`).join(' · ')||'Transform-Parameter werden direkt aus dem Clip gelesen.';};
   sel.addEventListener('change',showParams);showParams();label.append(sel,detail);list.append(label);selectors[spec.key]=sel;
  }};
  layerSelect.addEventListener('change',rebuild);rebuild();section.append(list);
  section.append(button('ZUORDNUNG SPEICHERN',async()=>{try{setup=await request('/fx/setup','POST',{target:t,layerId:Number(layerSelect.value),clips:Object.fromEntries(Object.entries(selectors).map(([k,v])=>[k,Number(v.value)]))});status.config=setup.config;drawSetup();note('Zuordnung zentral gespeichert.');}catch(err){note(err.message);}},'primary'));
  const info=e('p','notice','Effektparameter werden beim Aktivieren per Resolume-REST aus den zugeordneten Clips gelesen; IDs werden nicht im Browser gespeichert.');section.append(info);grid.append(section);
 }
 bottom.append(grid);
}
toggle.addEventListener('click',()=>{view=!view;document.body.classList.toggle('fx-view',view);toggle.classList.toggle('active',view);toggle.textContent=view?'SHOW / MIXER':'KAMERA FX';if(view)poll();else document.getElementById('refresh')?.click();});
unlock.addEventListener('click',async()=>{const candidate=pin.value.trim();if(!candidate){note('FX-Zugangscode eingeben.');return;}token=candidate;try{await request('/fx/setup');localStorage.setItem('kmfx_token',token);note('FX-Steuerung freigeschaltet.');}catch(err){token='';note(err.message);}});
pin.addEventListener('keydown',ev=>{if(ev.key==='Enter')unlock.click();});
performanceButton.addEventListener('click',()=>{performance=!performance;root.classList.toggle('fx-performance',performance);performanceButton.classList.toggle('active',performance);performanceButton.textContent=performance?'PERFORMANCE AN':'PERFORMANCE';});
panic.addEventListener('click',()=>send({action:'panic'}));
bottom.addEventListener('toggle',()=>{if(bottom.open)loadSetup();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&held){const h=held;held=null;send({target:h.target,action:'hold-end',key:h.key});}});
window.addEventListener('blur',()=>{if(held){const h=held;held=null;send({target:h.target,action:'hold-end',key:h.key});}});
setInterval(poll,1000);
if(new URLSearchParams(location.search).get('fx')==='1'){toggle.click();if(new URLSearchParams(location.search).get('performance')==='1')performanceButton.click();}
})();
