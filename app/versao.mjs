// Muda o número da versão do service worker sempre que algum arquivo do app muda.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const h = createHash('sha256');
for (const f of readdirSync('public').sort()) if (f !== 'sw.js') h.update(f).update(readFileSync('public/' + f));
const sw = readFileSync('public/sw.js', 'utf8');
h.update(sw.replace(/const VERSAO = '.*';/, ''));
const novo = sw.replace(/const VERSAO = '.*';/, `const VERSAO = '${h.digest('hex').slice(0, 10)}';`);
if (novo !== sw) writeFileSync('public/sw.js', novo);
