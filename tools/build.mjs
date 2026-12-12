// Puts everything into one HTML file that works offline, then zips it for itch.io.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const at = (p) => new URL('../' + p, import.meta.url);
const read = (p) => fs.readFileSync(at(p), 'utf8');
const css = read('src/style.css').replace(/url\((font\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(at('src/' + f)).toString('base64')})`);
// each file keeps its own scope: exports become a returned object, imports become destructuring
const js = ['rules', 'levels', 'sound', 'main'].map((f) => {
  const src = read(`src/${f}.js`), names = [...src.matchAll(/^export (?:const|let|function) (\w+)/gm)].map((m) => m[1]);
  const body = src.replace(/^import (\{.*\}) from '\.\/(\w+)\.js';$/gm, 'const $1 = $$$2;').replace(/^export /gm, '');
  return `const $${f} = (() => {\n${body}\nreturn { ${names.join(', ')} };\n})();`;
}).join('\n');
if (/<\/script/i.test(js)) throw new Error('script would close early');
const html = read('src/index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace('<script type="module" src="main.js"></script>', () => `<script type="module">\n${js}</script>`);
fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/index.html'), html);
fs.copyFileSync(at('src/font/OFL.txt'), at('dist/FONT-LICENSE.txt'));
fs.rmSync(at('dist/slack-water.zip'), { force: true });
execFileSync('zip', ['-q', '-X', 'slack-water.zip', 'index.html', 'FONT-LICENSE.txt'], { cwd: at('dist') });
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
