import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const read = async path => JSON.parse(await fs.readFile(new URL(path, import.meta.url), 'utf8'));
const profile = await read('../../companion/Flachau_SHOW_ONLY.companionconfig');
const utility = await read('./pages/PAGE_111.companionconfig');
const fx = await read('./pages/PAGE_112.companionconfig');
const prepost = await read('./pages/PAGE_113.companionconfig');
const friday = await read('./pages/PAGE_101.companionconfig');
const boney = await read('./pages/PAGE_114.companionconfig');
const loona = await read('./pages/PAGE_115.companionconfig');
const reserve = await read('./pages/PAGE_116.companionconfig');

assert.equal(utility.oldPageNumber, 111);
assert.equal(fx.oldPageNumber, 112);
assert.equal(prepost.oldPageNumber, 113);
assert.deepEqual(Object.keys(prepost.instances).sort(), Object.keys(profile.instances).sort());
assert.deepEqual(Object.keys(boney.instances).sort(), Object.keys(profile.instances).sort());
assert.deepEqual(Object.keys(loona.instances).sort(), Object.keys(profile.instances).sort());
assert.deepEqual(Object.keys(reserve.instances).sort(), Object.keys(profile.instances).sort());

const profileConnectionByLabel = new Map(Object.entries(profile.instances).map(([id, value]) => [value.label, id]));
function remap(value, sourceInstances = friday.instances) {
  if (Array.isArray(value)) return value.map(item => remap(item, sourceInstances));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, part]) => {
    if (key === 'connectionId' && part !== 'internal') {
      const source = sourceInstances[part];
      assert(source, `Unbekannte Freitag-Verbindung: ${part}`);
      const target = profileConnectionByLabel.get(source.label);
      assert(target, `Verbindung fehlt: ${source.label}`);
      return [key, target];
    }
    return [key, remap(part, sourceInstances)];
  }));
}

// Copy only the internal navigation button; the live FX export uses this PC's connection IDs.
const utilityUp = utility.page.controls['0']['0'];
profile.pages[111].controls['0']['0'] = remap(utilityUp, utility.instances);
profile.pages[112].controls['0']['0'] = remap(fx.page.controls['0']['0'], fx.instances);
profile.pages[112].controls['2']['0'] = remap(fx.page.controls['2']['0'], fx.instances);
profile.pages[112].controls['2']['3'] = fx.page.controls['2']['3'];
profile.pages[112].controls['1']['0'] = remap(fx.page.controls['1']['0'], fx.instances);
profile.pages[113] = prepost.page;
profile.pages[101].controls['2']['1'] = remap(friday.page.controls['2']['1']);
profile.pages[101].controls['2']['3'] = remap(friday.page.controls['2']['3']);
profile.pages[114] = boney.page;
profile.pages[115] = loona.page;
profile.pages[116] = reserve.page;
profile.custom_variables.kmxl_prepost_active = {
  description: 'Aktives Vor- oder Nachprogramm',
  defaultValue: '',
  persistCurrentValue: false,
  sortOrder: 534,
};
let sortOrder = 535;
for (const number of [114, 115, 116]) {
  const variables = [[`kmxl_p${number}_title`, '']];
  for (let index = 0; index < 13; index++) variables.push([`kmxl_p${number}_s${index}_label`, '—'], [`kmxl_p${number}_s${index}_id`, '0'], [`kmxl_p${number}_s${index}_active`, '0']);
  for (const [name, defaultValue] of variables) {
    profile.custom_variables[name] = {description: 'A custom variable', defaultValue, persistCurrentValue: false, sortOrder: sortOrder++};
  }
}

const group = profile.surfaces['emulator:km-show-xl'].groupConfig;
group.allowed_page_ids.push(prepost.page.id);
group.allowed_page_ids.push(boney.page.id, loona.page.id, reserve.page.id);
group.allowed_pages.push(113, 114, 115, 116);

await fs.writeFile(new URL('./Flachau_SHOW_ONLY_Windows.companionconfig', import.meta.url), JSON.stringify(profile));
console.log(`Windows Companion profile: ${Object.keys(profile.pages).length} pages`);
