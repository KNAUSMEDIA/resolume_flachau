import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const read = async path => JSON.parse(await fs.readFile(new URL(path, root), 'utf8'));
const manifest = await read('windows/controller/SHOW_MANIFEST.json');
const strobes = await read('windows/controller/STROBES.json');
const schedule = await read('windows/controller/PREPOST_PLAN.json');
const profile = await read('windows/companion/Flachau_SHOW_ONLY_Windows.companionconfig');
const composition = await fs.readFile(new URL('windows/resolume/Flachau_2026_DXV_Windows.avc', root));

assert.equal(manifest.composition, 'Flachau_2026_DXV_Windows');
assert.equal(strobes.composition, manifest.composition);
assert.deepEqual(schedule.plans.map(plan => plan.name), ['FR Vorprogramm', 'FR Nachprogramm', 'SA Vorprogramm', 'SA Nachprogramm']);
assert.equal(Object.keys(profile.pages).length, 116);
assert.equal(manifest.pages.length, 15);
assert.equal(profile.pages[113].name, 'Vor-/Nachprogramm');
assert(profile.surfaces['emulator:km-show-xl'].groupConfig.allowed_page_ids.includes(profile.pages[113].id));
const utilityUp = profile.pages[111].controls['0']['0'].steps['0'].action_sets.down;
assert.equal(utilityUp[0].options.page.value, 112);
assert.equal(utilityUp.length, 1);
assert(profile.custom_variables.kmxl_prepost_active);
assert(JSON.stringify(profile.pages[112].controls['2']['3']).includes('VOR/'));
assert(JSON.stringify(profile.pages[112].controls['1']['0']).includes('/km/xl/page/116'));
assert(JSON.stringify(profile.pages[113].controls['2']['4']).includes('/km/xl/prepost/next'));
assert(JSON.stringify(profile.pages[113].controls['1']['4']).includes('/km/xl/prepost/start'));
for (const [number, up, down] of [[111, 112, 110], [112, 113, 111], [113, 114, 112], [114, 115, 113], [115, 116, 114], [116, 111, 115]]) {
  for (const [row, label, target] of [['0', 'UP', up], ['2', 'DOWN', down]]) {
    const control = profile.pages[number].controls[row]['0'];
    assert(control?.style?.layers?.some(layer => layer.type === 'text' && layer.text?.value === label), `Seite ${number}: ${label} fehlt`);
    assert(control.steps['0'].action_sets.down.some(action => action.definitionId === 'set_page' && action.options.page.value === target), `Seite ${number}: ${label} führt nicht zu ${target}`);
  }
}
for (const [number, name] of [[114, 'Boney M'], [115, 'LOONA']]) {
  const page = manifest.pages.find(item => item.number === number);
  assert.equal(page?.name, name);
  assert.equal(profile.pages[number]?.name, name);
  assert(profile.surfaces['emulator:km-show-xl'].groupConfig.allowed_page_ids.includes(profile.pages[number].id));
  assert(JSON.stringify(profile.pages[101]).includes(`/km/xl/page/${number}`));
  assert(composition.includes(Buffer.from(String(page.id))));
  for (const cue of page.cues) {
    assert(composition.includes(Buffer.from(String(cue.id))));
    if (cue.path) assert(composition.includes(Buffer.from(cue.path)));
  }
}
const reserve = manifest.pages.find(item => item.number === 116);
assert.equal(reserve?.name, 'VJ Reserve');
assert.equal(reserve.cues.filter(cue => cue.role === 'main').length, 102);
assert.equal(reserve.cues.filter(cue => cue.role === 'input').length, 2);
assert.equal(profile.pages[116]?.name, reserve.name);
assert.equal(reserve.cues.filter(cue => cue.role === 'imag_overlay').length, 1);
assert.equal(reserve.banks, 9);
assert.equal(Object.keys(reserve.mainCamera).length, 7);
assert.equal(Object.keys(reserve.imagCamera).length, 6);
assert(profile.surfaces['emulator:km-show-xl'].groupConfig.allowed_page_ids.includes(profile.pages[116].id));
assert(composition.includes(Buffer.from(String(reserve.id))));
for (const cue of reserve.cues) {
  assert(composition.includes(Buffer.from(String(cue.id))));
  if (cue.path) assert(composition.includes(Buffer.from(cue.path)));
}
for (const side of reserve.cues.filter(cue => cue.role === 'input')) assert(JSON.stringify(profile.pages[116]).includes(`/km/xl/cue/116/${side.id}`));
assert(JSON.stringify(profile.pages[116].controls['3']['6']).includes(`/km/xl/cue/116/${reserve.cues.find(cue => cue.role === 'imag_overlay').id}`));
for (const number of [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 114, 115, 116]) {
  const page = manifest.pages.find(item => item.number === number);
  assert.equal(page.cues.filter(cue => cue.role === 'input').length, 2, `${page.name}: Live-Eingänge`);
  assert(page.cues.filter(cue => cue.role === 'input').every(cue => /DeckLink 8K Pro/.test(cue.source)), `${page.name}: Capture-Quellen`);
  assert(!page.cues.some(cue => /Test Card|Input Pending|Input Status \| Test Only/.test(cue.source + cue.name)), `${page.name}: Test-Cue`);
  if (![101, 104].includes(number)) {
    assert(page.cues.some(cue => cue.role === 'imag_overlay'), `${page.name}: IMAG Mix`);
    assert.equal(Object.keys(page.mainCamera).length, 7, `${page.name}: Content-Liveeffekte`);
    assert.equal(Object.keys(page.imagCamera).length, 6, `${page.name}: IMAG-Effekte`);
  }
  for (const cue of page.cues) {
    assert(composition.includes(Buffer.from(String(cue.id))), `${page.name}: Clip ${cue.id}`);
    if (cue.path) assert(composition.includes(Buffer.from(cue.path)), `${page.name}: Pfad ${cue.path}`);
  }
}
for (const key of ['fr-before', 'fr-after', 'sa-before', 'sa-after', 'start', 'next', 'stop']) {
  assert(JSON.stringify(profile.pages[113]).includes(`/km/xl/prepost/${key}`));
}
const compositionText = composition.toString('utf8');
const logo = 'D:\\Flachau_2026_Opening\\Snow_Festival_Logo.png';
let afterMixCount = 0;
for (const plan of schedule.plans) {
  const deckStart = compositionText.indexOf(`<Deck name="Deck" uniqueId="${plan.deckId}"`);
  assert(deckStart >= 0, `${plan.name}: Reiter fehlt`);
  const deckEnd = compositionText.indexOf('</Deck>', deckStart);
  assert(deckEnd > deckStart);
  const before = plan.name.includes('Vorprogramm');
  if (before) {
    assert.equal(plan.entries.filter(entry => entry.kind === 'excel').length, 33);
    assert.deepEqual(plan.entries.filter(entry => entry.kind === 'excel').map(entry => entry.excelPosition), Array.from({length: 33}, (_, i) => i + 1));
    assert(plan.entries.every(entry => entry.variants[0].column === entry.position), `${plan.name}: sichtbare Spaltenfolge weicht vom Ablauf ab`);
    assert.deepEqual(plan.entries[0].variants.map(variant => variant.seconds), [132.16, 47], `${plan.name}: Startvideos nicht in voller Länge`);
  }
  for (const entry of plan.entries) for (const variant of entry.variants) {
    assert(variant.seconds > 0);
    if (entry.kind === 'after-mix') { afterMixCount++; assert.equal(variant.centerPath, logo); assert.equal(variant.seconds, 10); }
    if (!before) assert.equal(variant.centerPath, logo);
    for (const part of ['center', 'side']) {
      const id = variant[`${part}Id`], file = variant[`${part}Path`];
      assert(id && file, `${plan.name} ${entry.position}: ${part} fehlt`);
      const clipStart = compositionText.indexOf(`<Clip name="Clip" uniqueId="${id}"`, deckStart);
      assert(clipStart > deckStart && clipStart < deckEnd, `${plan.name} ${entry.position}: Clip ${id} nicht im Reiter`);
      assert(compositionText.slice(clipStart, compositionText.indexOf('>', clipStart)).includes(`columnIndex="${variant.column - 1}"`), `${plan.name} ${entry.position}: Clip ${id} in falscher Spalte`);
      const clipEnd = compositionText.indexOf('</Clip>', clipStart);
      assert(compositionText.slice(clipStart, clipEnd).includes(file.replaceAll('&', '&amp;')), `${plan.name} ${entry.position}: ${part}-Pfad stimmt nicht`);
    }
  }
}
assert.equal(afterMixCount, 25);
for (const name of ['bridge', 'arena_control', 'companion_rpc', 'labels', 'prepost_scheduler', 'strobes']) {
  execFileSync(process.execPath, ['--check', fileURLToPath(new URL(`windows/controller/${name}.mjs`, root))]);
}
console.log(JSON.stringify({passed: true, pages: 116, vjLoops: 102, prepostDecks: schedule.plans.length, fridayArtists: 2, controllerSyntaxValid: true}));
