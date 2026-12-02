import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const read = async path => JSON.parse(await fs.readFile(new URL(path, import.meta.url), 'utf8'));
const profile = await read('../../companion/Flachau_SHOW_ONLY.companionconfig');
const fx = await read('./pages/PAGE_112.companionconfig');
const prepost = await read('./pages/PAGE_113.companionconfig');

assert.equal(fx.oldPageNumber, 112);
assert.equal(prepost.oldPageNumber, 113);
assert.deepEqual(Object.keys(prepost.instances).sort(), Object.keys(profile.instances).sort());

// Copy only the internal navigation button; the live FX export uses this PC's connection IDs.
profile.pages[112].controls['2']['3'] = fx.page.controls['2']['3'];
profile.pages[113] = prepost.page;
profile.custom_variables.kmxl_prepost_active = {
  description: 'Aktives Vor- oder Nachprogramm',
  defaultValue: '',
  persistCurrentValue: false,
  sortOrder: 534,
};

const group = profile.surfaces['emulator:km-show-xl'].groupConfig;
group.allowed_page_ids.push(prepost.page.id);
group.allowed_pages.push(113);

await fs.writeFile(new URL('./Flachau_SHOW_ONLY_Windows.companionconfig', import.meta.url), JSON.stringify(profile));
console.log(`Windows Companion profile: ${Object.keys(profile.pages).length} pages`);
