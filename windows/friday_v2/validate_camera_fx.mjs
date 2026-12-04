import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CAMERA_FX_SPEC} from './camera_fx_spec.mjs';
const read=async name=>JSON.parse(await fs.readFile(new URL(name,import.meta.url),'utf8'));
const config=await read('CAMERA_FX_CONFIG.json'),settings=await read('CAMERA_FX_SETTINGS.json'),manifest=await read('SHOW_MANIFEST.json');
const xml=await fs.readFile(new URL('resolume/Flachau_2026_FREITAG_V2.avc',import.meta.url),'utf8');
assert.equal(config.composition,manifest.composition);
assert.equal(config.deckId,manifest.pages.at(-1).id);
for(const target of ['wall','imag']){
 const cfg=config.targets[target];assert(manifest.pages.at(-1).anchors.some(a=>a.layer_id===cfg.layerId));
 assert.equal(Object.keys(cfg.clips).length,5);
 assert(['hold','latch'].includes(settings[target].mode));
 for(const spec of CAMERA_FX_SPEC[target]){
  const clip=cfg.clips[spec.key];assert(clip,`${target}.${spec.key} fehlt`);
  assert(xml.includes(`uniqueId="${clip.id}"`),`${spec.name}: Clip-ID fehlt in Composition`);
  assert(xml.includes(clip.name.replaceAll('&','&amp;')),`${spec.name}: Name fehlt in Composition`);
  for(const name of spec.effects)assert(clip.effects.includes(name),`${spec.name}: ${name} fehlt`);
 }
}
const pages=JSON.parse(await fs.readFile(new URL('companion/pages/PAGE_INDEX.json',import.meta.url),'utf8'));
assert.deepEqual(pages.slice(-3).map(p=>p.number),[20,21,22]);
for(const number of [20,21,22]){
 const exported=await read(`companion/pages/PAGE_${number}.companionconfig`),controls=exported.page.controls;
 assert.equal(Object.values(controls).flatMap(Object.values).length,32,`Seite ${number}: 8×4 Raster`);
 assert(controls['3']['0'].style.layers.some(x=>x.text?.value?.includes('NOT-')));
}
const performance=await read('companion/pages/PAGE_21.companionconfig');
for(const target of ['wall','imag'])for(const spec of CAMERA_FX_SPEC[target])assert(JSON.stringify(performance).includes(`/km/fri/fx/${target}/press/${spec.key}`));
assert(JSON.stringify(performance).includes('/km/fri/fx/panic'));
for(const name of ['resolume-control.html','camera-fx.js','camera-fx.css'])assert((await fs.stat(new URL(`web/${name}`,import.meta.url))).size>100);
console.log('Kamera-FX: 10 Resolume-Clips, 3 Companion-Seiten und Weboberfläche konsistent.');
