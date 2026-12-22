// A cada publicação: anota a conferência de cada arquivo e o número da versão no service worker.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const NOMES = ['index.html', 'app.js', 'conta.js', 'preact.js', 'app.css', 'gabarito.woff2', 'figtree.woff2', 'santiago.webp', 'maceio.webp', 'manifest.webmanifest', 'praonde-192.png'];
const h = (x) => createHash('sha256').update(x).digest('hex');
const lista = Object.fromEntries(NOMES.map((n) => [n === 'index.html' ? '/' : '/' + n, h(readFileSync('public/' + n)).slice(0, 12)]));
const sw = readFileSync('public/sw.js', 'utf8').replace(/const ARQUIVOS = \{.*?\};/, () => `const ARQUIVOS = ${JSON.stringify(lista)};`);
const novo = sw.replace(/const VERSAO = '.*';/, () => `const VERSAO = '${h(sw.replace(/const VERSAO = '.*';/, '')).slice(0, 10)}';`);
if (novo !== readFileSync('public/sw.js', 'utf8')) writeFileSync('public/sw.js', novo);
