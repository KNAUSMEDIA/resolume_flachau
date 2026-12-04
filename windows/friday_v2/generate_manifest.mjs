import fs from 'node:fs';
import assert from 'node:assert/strict';

const root=new URL('./',import.meta.url);
const inv=JSON.parse(fs.readFileSync(new URL('INVENTORY.json',root)));
const source=JSON.parse(fs.readFileSync(new URL('PREPOST_PLAN.json',root)));
const layers={main:1796053321066,camera:1796053322106,logo:1796149634335,input:1796053323650,imagLook:1796053324313,imag:1796053324931};
const groups={main:1796053321007,imag:1796053322670};
const compact=c=>({id:c.id,name:c.name,path:c.path,layer_id:c.layerId,layer:c.layer,column:c.column,source:c.source,target:c.layerId});
const ownerMain=inv.decks.find(d=>d.name==='LOONA');
const ownerImag=ownerMain;
const mainGlobal=ownerMain.clips.filter(c=>c.layer===4&&c.source==='Video Router').slice(0,7);
const imagGlobal=ownerImag.clips.filter(c=>c.layer===8&&c.source==='Video Router').slice(0,6);
assert.equal(mainGlobal.length,7);assert.equal(imagGlobal.length,6);
const ads=source.plans.filter(p=>['FR Vorprogramm','FR Nachprogramm'].includes(p.name));
for(const plan of ads){
 const d=inv.decks.find(d=>d.name===plan.name);
 assert.equal(plan.deckId,d.id);
 for(const entry of plan.entries)for(const variant of entry.variants){
  for(const [id,layer] of [[variant.centerId,3],[variant.sideId,9]])if(id)assert(d.clips.some(c=>c.id===id&&c.layer===layer&&c.column===variant.column),`${plan.name}: ${entry.position}/${layer}`);
 }
}
const pages=inv.decks.map((d,i)=>{
 const number=i+10,emergency=number===10,ad=number===11||number===16;
 const clips=d.clips.filter(c=>c.name&&!/Test Only|Input Pending|Input Cover/.test(c.name));
 let cues;
 if(ad){const plan=ads.find(p=>p.name===d.name);cues=plan.entries.map(e=>{const v=e.variants[0],side=clips.find(c=>c.id===v.sideId),center=clips.find(c=>c.id===v.centerId);return {id:v.sideId||v.centerId,name:(center?.name||side?.name||`Position ${e.position}`),role:'ad_pair',position:e.position,column:v.column,centerId:v.centerId,sideId:v.sideId,seconds:v.seconds};});}
 else cues=clips.filter(c=>emergency?c.layer===9:(c.layer===3||c.layer===5||c.layer===9)&&!!c.path).map(c=>({...compact(c),role:emergency?'emergency':c.layer===9?'imag_overlay':'main',target:c.layer===5?layers.logo:c.layer===9?layers.imag:layers.main}));
 const cameras=(layer,count)=>Object.fromEntries(clips.filter(c=>c.layer===layer&&c.source==='Video Router').slice(0,count).map((c,i)=>[i,compact(c)]));
 const localMain=cameras(4,7),localImag=Object.keys(cameras(8,6)).length===6?cameras(8,6):cameras(9,6);
 const mainCamera=Object.keys(localMain).length===7?localMain:Object.fromEntries(mainGlobal.map((c,i)=>[i,{...compact(c),owner:13}]));
 const imagCamera=Object.keys(localImag).length===6?localImag:Object.fromEntries(imagGlobal.map((c,i)=>[i,{...compact(c),owner:13}]));
 const input=clips.find(c=>c.layer===7&&c.source!=='Test Card'&&/SDI [14]$/.test(c.name));
 const anchors=clips.filter(c=>c.layer!==7&&(c.path||c.source==='Video Router')).map(c=>({id:c.id,path:c.path,source:c.source,layer_id:c.layerId}));
 const p={number,id:d.id,name:d.name,emergency,ad,capacity:9,cues,mainCamera,imagCamera,input:input?compact(input):null,anchors,banks:Math.max(1,Math.ceil(cues.length/9))};
 return p;
});
const manifest={version:3,composition:inv.composition,home:10,udpPort:17301,httpPort:17302,layers,groups,pages};
fs.writeFileSync(new URL('SHOW_MANIFEST.json',root),JSON.stringify(manifest,null,2)+'\n');
console.log(pages.map(p=>`${p.number} ${p.name}: ${p.cues.length} cues ${p.banks} banks`).join('\n'));
