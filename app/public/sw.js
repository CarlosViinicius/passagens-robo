const VERSAO = '49b8a046ad';
const CACHE = 'praonde-' + VERSAO;
const ARQUIVOS = ['/', '/app.js', '/conta.js', '/preact.js', '/app.css', '/gabarito.woff2', '/figtree.woff2', '/santiago.webp', '/maceio.webp', '/manifest.webmanifest', '/praonde-192.png'];
let paginaCuida = false, recarregar = false;
const contar = async (feito) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ feito }); };
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  let n = 0;
  await Promise.all(ARQUIVOS.map(async (u) => { await c.add(new Request(u, { cache: 'reload' })); await contar(++n / ARQUIVOS.length); }));
  if (!self.registration.active) return self.skipWaiting(); // primeira vez neste aparelho
  // Versões antigas do app não sabem se atualizar: nesse caso eu mesmo troco e recarrego a tela.
  for (let i = 0; i < 12 && !paginaCuida; i++) await new Promise((r) => setTimeout(r, 250));
  if (!paginaCuida) { recarregar = true; await self.skipWaiting(); }
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
  if (recarregar) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('message', (e) => {
  if (e.data === 'eu cuido') paginaCuida = true;
  if (e.data === 'atualizar') self.skipWaiting();
  if (e.data === 'versao') e.source.postMessage({ versao: VERSAO });
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const alvo = e.request.mode === 'navigate' ? '/' : e.request;
    return (await c.match(alvo, { ignoreSearch: true })) || fetch(e.request);
  })());
});
