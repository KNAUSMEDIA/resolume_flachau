(()=>{'use strict';
const root=document.getElementById('loonaSection');
if(!root)return;
const base=`${location.protocol}//${location.hostname}:17303`;
const connection=document.getElementById('loonaConnection');
const visuals=document.getElementById('loonaVisuals');
const logos=document.getElementById('loonaLogos');
const pin=document.getElementById('loonaPin');
const unlock=document.getElementById('loonaUnlock');
const off=document.getElementById('loonaOff');
const message=document.getElementById('loonaMessage');
let token=localStorage.getItem('kmfx_token')||'',pending=false,loading=false,cueKey='';
pin.value=token;
const buttons=new Map();
function note(value){message.textContent=value;}
async function request(path,method='GET',data){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),method==='GET'?8000:120000);
 try{
  const response=await fetch(base+path,{method,signal:controller.signal,cache:'no-store',headers:{...(data?{'Content-Type':'application/json'}:{}),...(token?{'X-KM-FX-Token':token}:{})},body:data?JSON.stringify(data):undefined});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(result.error||`HTTP ${response.status}`);
  return result;
 }finally{clearTimeout(timeout);}
}
function label(cue){return cue.name.replace(/_DXV Normal Quality No Alpha$/i,'').replace(/LOONA LIVE VISUAL-001$/i,'').replace(/ VISUAL$/i,'').replaceAll('_',' ').trim();}
function render(state){
 connection.textContent=state.busy?'SCHALTET':state.ready?'VERBUNDEN':'OFFLINE';
 connection.className=state.ready?'good':'bad';
 const key=state.cues.map(cue=>`${cue.id}:${cue.name}:${cue.kind}`).join('|');
 if(key!==cueKey){
  cueKey=key;visuals.replaceChildren();logos.replaceChildren();buttons.clear();
  for(const cue of state.cues){
   const button=document.createElement('button');button.type='button';button.textContent=label(cue);
   button.title=cue.name;button.addEventListener('click',()=>send({action:'play',id:cue.id}));
   (cue.kind==='logo'?logos:visuals).append(button);buttons.set(cue.id,button);
  }
 }
 for(const cue of state.cues){const button=buttons.get(cue.id);button.classList.toggle('active',cue.active);button.setAttribute('aria-pressed',String(cue.active));button.disabled=pending||state.busy;}
 off.disabled=pending||state.busy;
}
async function poll(){
 if(loading||pending)return;
 loading=true;
 try{render(await request('/show/loona'));}
 catch(error){connection.textContent='OFFLINE';connection.className='bad';note(error.message+' · automatische Wiederverbindung');}
 finally{loading=false;}
}
async function send(payload){
 if(pending)return;
 if(!token){note('Zugangscode eingeben und CODE OK drücken.');pin.focus();return;}
 pending=true;note('LOONA wird geschaltet …');
 for(const button of buttons.values())button.disabled=true;
 off.disabled=true;
 try{render(await request('/show/loona','POST',payload));note('');}
 catch(error){note(error.message);if(/Zugangscode|HTTP 401/.test(error.message))pin.focus();}
 finally{pending=false;poll();}
}
unlock.addEventListener('click',async()=>{
 const candidate=pin.value.trim();if(!candidate){note('Zugangscode eingeben.');return;}
 const previous=token;token=candidate;
 try{await request('/fx/setup');localStorage.setItem('kmfx_token',token);note('LOONA-Steuerung freigeschaltet.');}
 catch(error){token=previous;note(error.message);}
});
pin.addEventListener('keydown',event=>{if(event.key==='Enter')unlock.click();});
off.addEventListener('click',()=>send({action:'off'}));
poll();setInterval(poll,1500);
})();
