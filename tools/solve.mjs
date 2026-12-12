// Prints the shortest solution to every level. With --write, stores the length as each level's par.
import fs from 'node:fs';
import { LEVELS } from '../src/levels.js';
import { start, solve } from '../src/rules.js';
const f = new URL('../src/levels.js', import.meta.url); let src = fs.readFileSync(f, 'utf8');
LEVELS.forEach((lv, i) => {
  const r = solve(...start(lv)); const n = r.path?.length;
  console.log(String(i + 1).padStart(2), lv.name.padEnd(24), n ?? 'NO SOLUTION', r.states, r.path?.map((d) => d === 'wait' ? '.' : d[0]).join(''));
  if (n) src = src.replace(new RegExp(`(name: '${lv.name}', par: )\\d+`), `$1${n}`);
});
if (process.argv.includes('--write')) fs.writeFileSync(f, src);
