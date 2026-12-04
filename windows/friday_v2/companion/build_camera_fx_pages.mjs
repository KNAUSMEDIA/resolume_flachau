import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {CompanionRpc} from '../companion_rpc.mjs';
const dir=new URL('./pages/',import.meta.url),file=n=>new URL(`PAGE_${n}.companionconfig`,dir);
const base=JSON.parse(await fs.readFile(file(20),'utf8'));
const index=JSON.parse(await fs.readFile(new URL('PAGE_INDEX.json',dir),'utf8'));
const rpc=new CompanionRpc(),live=await rpc.call('pages.watch','subscription');rpc.close();
assert(live.order.length>=22,'Companion braucht mindestens 22 Seiten');
const uuid=()=>crypto.randomUUID().replaceAll('-','');
function refresh(node){if(!node||typeof node!=='object')return;if(['action','feedback'].includes(node.type))node.id=uuid();if(node.overrideId)node.overrideId=uuid();for(const v of Object.values(node))refresh(v);}
const template=base.page.controls['2']['1'];
const navTemplate=base.page.controls['0']['0'];
const oscTemplate=template.steps['0'].action_sets.down[0];
const feedbackTemplate=template.feedbacks[0];
function osc(path){const a=structuredClone(oscTemplate);refresh(a);a.options.customPath.value=path;return a;}
function feedback(variable){const f=structuredClone(feedbackTemplate);refresh(f);f.options.variable.value=`custom:${variable}`;return f;}
function button(text,color,down=[],up=[],variable=null){const b=structuredClone(template);refresh(b);b.style.layers.find(x=>x.id==='text0').text.value=text;b.style.layers.find(x=>x.id==='box0').color.value=color;b.steps['0'].action_sets.down=down.map(osc);b.steps['0'].action_sets.up=up.map(osc);b.feedbacks=variable?[feedback(variable)]:[];b.options.notes='Kamera FX Live · gemeinsamer Zustand über Freitag-Controller';return b;}
function nav(text,to,selected=20){const b=structuredClone(navTemplate);refresh(b);b.style.layers.find(x=>x.id==='text0').text.value=text;b.steps['0'].action_sets.down[0].options.page.value=to;b.steps['0'].action_sets.down[1].options.customPath.value=`/km/fri/page/${selected}`;return b;}
function put(page,r,c,b){(page.controls[r]??={})[c]=b;}
function blankPage(number,name){return {id:live.order[number-1],name,controls:{}};}
// Reuse a free cue position on camera page 20; all existing looks and fixed controls stay intact.
base.page.controls['0']['1']=nav('PERF\nFX',21,20);
await fs.writeFile(file(20),JSON.stringify(base,null,2));
const pages=[];
const p21=blankPage(21,'Kamera FX Performance');
put(p21,0,0,nav('▲\nUP',22));put(p21,1,0,nav('PAGE\nSHOW',20));put(p21,2,0,nav('▼\nDOWN',20));put(p21,3,0,nav('NOT-\nFALL',10,10));
const wall=[['random','RANDOM\nPOSITION'],['multiply','MULTI\nCAM'],['flying','FLYING\nCAM'],['tunnel','CAMERA\nTUNNEL'],['slice','SPLIT &\nSLICE']];
const imag=[['glitch','DIGITAL\nGLITCH'],['beatzoom','BEAT\nZOOM'],['mirror','MIRROR\nKALEIDO'],['echo','ECHO &\nTRAILS'],['shake','SHAKE &\nDISTORT']];
for(const [i,[key,label]] of wall.entries())put(p21,0,i+1,button(label,0x71431e,[`/km/fri/fx/wall/press/${key}`],[`/km/fri/fx/wall/release/${key}`],`kmfx_wall_${key}`));
for(const [i,[key,label]] of imag.entries())put(p21,1,i+1,button(label,0x4a3471,[`/km/fri/fx/imag/press/${key}`],[`/km/fri/fx/imag/release/${key}`],`kmfx_imag_${key}`));
const controls21=[
 [0,6,'WALL\nAUS',0x66323a,'/km/fri/fx/wall/off'],[0,7,'WALL\nAUTO',0x285e4d,'/km/fri/fx/wall/auto','kmfx_wall_auto'],
 [1,6,'IMAG\nAUS',0x66323a,'/km/fri/fx/imag/off'],[1,7,'IMAG\nAUTO',0x285e4d,'/km/fri/fx/imag/auto','kmfx_imag_auto'],
 [2,1,'WALL\nRANDOM',0x71431e,'/km/fri/fx/wall/random'],[2,2,'IMAG\nRANDOM',0x4a3471,'/km/fri/fx/imag/random'],
 [2,3,'WALL\nHOLD/LATCH',0x35485e,'/km/fri/fx/wall/cycle/mode'],[2,4,'IMAG\nHOLD/LATCH',0x35485e,'/km/fri/fx/imag/cycle/mode'],
 [2,5,'WALL\nAN',0x285e4d,'/km/fri/fx/wall/on'],[2,6,'IMAG\nAN',0x285e4d,'/km/fri/fx/imag/on'],[2,7,'TAP\nBPM',0x35556d,'/km/fri/fx/tap'],
 [3,1,'PANIC\nFX AUS',0x9b1424,'/km/fri/fx/panic'],[3,2,'WALL\nRESET',0x5d4b28,'/km/fri/fx/wall/reset'],[3,3,'IMAG\nRESET',0x5d4b28,'/km/fri/fx/imag/reset'],
 [3,4,'WALL\nBPM SYNC',0x35556d,'/km/fri/fx/wall/toggle/bpmSync','kmfx_wall_bpmSync'],[3,5,'IMAG\nBPM SYNC',0x35556d,'/km/fri/fx/imag/toggle/bpmSync','kmfx_imag_bpmSync'],
 [3,6,'PARAM\nSEITE',0x34506b,null],[3,7,'ZURÜCK\nSHOW',0x34506b,null],
];
for(const [r,c,label,color,path,variable] of controls21)put(p21,r,c,path?button(label,color,[path],[],variable):nav(label,c===6?22:20));
pages.push({number:21,page:p21});
const p22=blankPage(22,'Kamera FX Parameter');
put(p22,0,0,nav('▲\nUP',20));put(p22,1,0,nav('PAGE\nSHOW',20));put(p22,2,0,nav('▼\nDOWN',21));put(p22,3,0,nav('NOT-\nFALL',10,10));
for(const [r,target,color] of [[0,'wall',0x71431e],[1,'imag',0x4a3471]]){
 const side=target==='wall'?'W':'I';
 for(const [j,param,label] of [[1,'speed','SPEED'],[3,'intensity','INTENS'],[5,'opacity','OPACITY']]){
  put(p22,r,j,button(`${side} ${label}\n−`,color,[`/km/fri/fx/${target}/adjust/${param}/down`]));
  put(p22,r,j+1,button(`${side} ${label}\n+`,color,[`/km/fri/fx/${target}/adjust/${param}/up`]));
 }
 put(p22,r,7,button(target==='wall'?'WALL\n2/4/9':'IMAG\nHOLD/LATCH',color,[`/km/fri/fx/${target}/cycle/${target==='wall'?'count':'mode'}`]));
}
const controls22=[
 [2,1,'WALL\nBPM SYNC','/km/fri/fx/wall/toggle/bpmSync'],[2,2,'IMAG\nBPM SYNC','/km/fri/fx/imag/toggle/bpmSync'],
 [2,3,'W AUTO\nINTERV −','/km/fri/fx/wall/adjust/interval/down'],[2,4,'W AUTO\nINTERV +','/km/fri/fx/wall/adjust/interval/up'],
 [2,5,'I AUTO\nINTERV −','/km/fri/fx/imag/adjust/interval/down'],[2,6,'I AUTO\nINTERV +','/km/fri/fx/imag/adjust/interval/up'],[2,7,'TAP\nBPM','/km/fri/fx/tap'],
 [3,1,'PANIC\nFX AUS','/km/fri/fx/panic'],[3,2,'W FADE\n−','/km/fri/fx/wall/adjust/transition/down'],[3,3,'W FADE\n+','/km/fri/fx/wall/adjust/transition/up'],
 [3,4,'I FADE\n−','/km/fri/fx/imag/adjust/transition/down'],[3,5,'I FADE\n+','/km/fri/fx/imag/adjust/transition/up'],
 [3,6,'W BEATS\n1/4…8','/km/fri/fx/wall/cycle/division'],[3,7,'I BEATS\n1/4…8','/km/fri/fx/imag/cycle/division'],
];
for(const [r,c,label,path] of controls22)put(p22,r,c,button(label,r===3&&c===1?0x9b1424:0x35556d,[path]));
pages.push({number:22,page:p22});
for(const {number,page} of pages){assert.equal(Object.values(page.controls).flatMap(Object.values).length,32);await fs.writeFile(file(number),JSON.stringify({...base,oldPageNumber:number,page},null,2));const i=index.findIndex(x=>x.number===number);const meta={number,name:page.name,id:page.id,file:`PAGE_${number}.companionconfig`,cues:0,banks:1};if(i<0)index.push(meta);else index[i]=meta;}
index.sort((a,b)=>a.number-b.number);await fs.writeFile(new URL('PAGE_INDEX.json',dir),JSON.stringify(index,null,2)+'\n');
console.log(index.slice(-3));
