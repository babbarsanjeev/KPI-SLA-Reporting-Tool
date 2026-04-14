const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const wb = XLSX.readFile(path.join(__dirname, '..', 'Reference data', 'SCCD19Feb.xls'));
const ws = wb.Sheets[wb.SheetNames[0]];

const strip = (v) =>
  String(v || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .trim();

const dataCol = 13;
const startRow = 91;
const rowStep = 2;
const colsPerRow = 13;
const rowsPerRecord = colsPerRow * rowStep;

const headers = [
  'Record',
  'Class',
  'Description',
  'Owner',
  'Owner Group',
  'Priority',
  'Reported Date',
  'Target Start',
  'Target Finish',
  'Actual Finish',
  'Created By',
  'Reported By',
  'Status',
];

const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
const maxLogicalRows = Math.floor((range.e.r - startRow) / rowsPerRecord) + 1;

const out = [headers];
for (let lr = 0; lr < maxLogicalRows; lr++) {
  const row = [];
  const base = startRow + lr * rowsPerRecord;
  for (let i = 0; i < 13; i++) {
    const ref = XLSX.utils.encode_cell({ r: base + i * rowStep, c: dataCol });
    const cell = ws[ref];
    row.push(strip(cell ? cell.w || cell.v : ''));
  }
  if (row.some((c) => c.length > 0)) out.push(row);
}

const csv = out
  .map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(','))
  .join('\n');

const outPath = path.join(__dirname, '..', 'Reference data', 'SCCD19Feb_extract.csv');
fs.writeFileSync(outPath, csv, 'utf8');
console.log('Wrote', out.length, 'rows to', outPath);
console.log('Sample row 0:', out[1]);
console.log('Sample row 1:', out[2]);
