import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {CompanionRpc} from '../companion_rpc.mjs';
const root=new URL('./pages/',import.meta.url),meta=JSON.parse(await fs.readFile(new URL('PAGE_INDEX.json',root)));
const db=new DatabaseSync(`${process.env.APPDATA}/companion/v5.1/db.sqlite`,{readOnly:true});
const instances=new Map(db.prepare('SELECT * FROM instances').all().map(row=>{const x=JSON.parse(row.value);return [x.label,{id:row.id,module:x.moduleId}];}));db.close();
const rpc=new CompanionRpc();
try{
 let pages=await rpc.call('pages.watch','subscription');assert(pages.order.length>=22);
 for(const p of meta){
  assert.equal(pages.order[p.number-1],p.id,`Seite ${p.number} wurde verschoben`);
  const data=await fs.readFile(new URL(p.file,root)),exported=JSON.parse(data),mapping={};
  assert.equal(exported.oldPageNumber,p.number);
  for(const [id,value] of Object.entries(exported.instances)){const target=instances.get(value.label);assert.equal(target?.module,value.moduleId,`Verbindung fehlt: ${value.label}`);mapping[id]=target.id;}
  const sessionId=await rpc.call('importExport.prepareImport.start','mutation',{name:p.file,size:data.length});
  for(let offset=0;offset<data.length;offset+=60000)await rpc.call('importExport.prepareImport.uploadChunk','mutation',{sessionId,offset,data:data.subarray(offset,offset+60000).toString('base64')});
  const prepared=await rpc.call('importExport.prepareImport.complete','mutation',{sessionId,expectedChecksum:crypto.createHash('sha1').update(data).digest('hex'),userData:null});assert(!prepared[0],JSON.stringify(prepared[0]));
  await rpc.call('importExport.importSinglePage','mutation',{targetPage:p.number,sourcePage:p.number,connectionIdRemapping:mapping});console.log(`Seite ${p.number}: ${p.name}`);
 }
 pages=await rpc.call('pages.watch','subscription');const ids=meta.map(p=>pages.order[p.number-1]),home=ids[0];
 for(const groupId of ['streamdeck:A00NA43330VNFN','emulator:km-show-xl']){
  for(const [key,value] of Object.entries({startup_page_id:home,last_page_id:home,use_last_page:false,restrict_pages:true,allowed_page_ids:ids}))await rpc.call('surfaces.groupSetConfigKey','mutation',{groupId,key,value});
  const group=await rpc.call('surfaces.watchGroupConfig','subscription',{groupId});assert.deepEqual(group.allowed_page_ids,ids);console.log(`${groupId}: Seiten 10-22 freigegeben`);
 }
}finally{rpc.close();}
