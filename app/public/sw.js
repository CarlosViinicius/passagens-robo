const VERSAO = 'abda1dc1b6';
const CACHE = 'praonde-' + VERSAO;
const ARQUIVOS = ['/', '/app.js', '/conta.js', '/preact.js', '/app.css', '/gabarito.woff2', '/figtree.woff2', '/santiago.webp', '/maceio.webp', '/manifest.webmanifest', '/icon-192.png'];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const primeira = !(await caches.keys()).some((k) => k.startsWith('praonde-'));
  const c = await caches.open(CACHE);
  await c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })));
  if (primeira) await self.skipWaiting(); // toma o lugar do app antigo de passagens
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const alvo = e.request.mode === 'navigate' ? '/' : e.request;
    return (await c.match(alvo, { ignoreSearch: true })) || fetch(e.request);
  })());
});
