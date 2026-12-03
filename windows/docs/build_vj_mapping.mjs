import fs from 'node:fs/promises';

const manifest = JSON.parse(await fs.readFile(new URL('../controller/SHOW_MANIFEST.json', import.meta.url)));
const reserve = manifest.pages.find(page => page.number === 116);
if (!reserve || reserve.cues.filter(cue => cue.role === 'main').length !== 102 || reserve.cues.length !== 105) throw new Error('VJ Reserve nicht vollständig');
const quote = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
const rows = [['Bank', 'Taste', 'Position', 'Typ', 'Clip-ID', 'Name', 'Datei oder Quelle']];
reserve.cues.forEach((cue, index) => rows.push([
  Math.floor(index / 13) + 1,
  index % 13 + 1,
  index + 1,
  cue.role === 'main' ? 'Mittelwand' : 'IMAG Live',
  cue.id,
  cue.name,
  cue.path || cue.source,
]));
await fs.writeFile(new URL('./VJ_Reserve_Zuordnung.csv', import.meta.url), '\uFEFF' + rows.map(row => row.map(quote).join(';')).join('\r\n') + '\r\n');
console.log(`VJ Zuordnung: ${reserve.cues.length} Clips`);
