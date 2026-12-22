const VERSAO = 'beb7b7e525';
const CACHE = 'praonde-' + VERSAO;
const ARQUIVOS = {"/":"9f02151b4c9d","/app.js":"0f925f6ed3a3","/conta.js":"9a4e146f0fc2","/preact.js":"72284e8e9079","/app.css":"db7a93f032f5","/gabarito.woff2":"780dd129f538","/figtree.woff2":"4ba7d3d09669","/santiago.webp":"fb04627f87fc","/maceio.webp":"68719b164bae","/manifest.webmanifest":"1c79ad242b45","/praonde-192.png":"37babb5c0cef"}; // endereço: conferência (preenchido por versao.mjs)
let paginaCuida = false, recarregar = false;
const contar = async (feito) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ feito }); };
// Logo depois de publicar, o servidor pode misturar arquivo novo com antigo. Só guarda o que confere.
async function guardar(c, u) {
  for (let i = 0; i < 8; i++) {
    const r = await fetch(u + '?v=' + ARQUIVOS[u] + (i ? '-' + i : ''), { cache: 'reload' }).catch(() => null);
    if (r?.ok) {
      const corpo = await r.arrayBuffer();
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', corpo))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
      if (h === ARQUIVOS[u]) return c.put(u, new Response(corpo, { headers: { 'content-type': r.headers.get('content-type') } }));
    }
    await new Promise((x) => setTimeout(x, 1500));
  }
  throw new Error('arquivo desatualizado: ' + u);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  let n = 0;
  const todos = Object.keys(ARQUIVOS);
  await Promise.all(todos.map(async (u) => { await guardar(c, u); await contar(++n / todos.length); }));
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
  if (e.data === 'atualizar') e.waitUntil(self.skipWaiting());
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
