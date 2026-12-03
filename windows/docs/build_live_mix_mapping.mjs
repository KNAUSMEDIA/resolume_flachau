import fs from 'node:fs/promises';

const manifest = JSON.parse(await fs.readFile(new URL('../controller/SHOW_MANIFEST.json', import.meta.url)));
const quote = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
const rows = [['Seite', 'Act', 'Bank', 'Taste', 'Typ', 'Clip-ID', 'Cue', 'Datei oder Quelle']];
for (const page of manifest.pages.filter(page => [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 114, 115, 116].includes(page.number))) {
  page.cues.forEach((cue, index) => {
    if (!['input', 'imag_overlay'].includes(cue.role)) return;
    rows.push([
      page.number, page.name, Math.floor(index / page.capacity) + 1,
      index % page.capacity + 1, cue.role === 'input' ? 'ATEM Live' : 'IMAG Mix',
      cue.id, cue.name, cue.path || cue.source,
    ]);
  });
}
await fs.writeFile(new URL('./Live_Mix_Zuordnung.csv', import.meta.url), '\uFEFF' + rows.map(row => row.map(quote).join(';')).join('\r\n') + '\r\n');
console.log(`Live-Mix-Zuordnung: ${rows.length - 1} Cues`);
