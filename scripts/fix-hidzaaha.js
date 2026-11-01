import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const filePath = path.join(__dirname, '../src/data/rumus-logat-unified.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

let fixCount = 0;
data.rumuzList = data.rumuzList.map(item => {
  if (item.position === 'hidzaaha') {
    fixCount++;
    console.log('Fixed:', item.id, item.symbol, '| makan_arab was:', item.makan_arab || item.makanArab);
    return {
      ...item,
      makan_arab: 'حِذَاءَهَا',
      makanArab: 'حِذَاءَهَا',
      positionLabel: 'Samping (حذاءها)'
    };
  }
  return item;
});

fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
console.log('\nDone. Fixed', fixCount, 'hidzaaha items.');
