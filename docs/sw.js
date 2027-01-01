// Uso offline. Prodotto da build.py: il nome della cache cambia a ogni versione.
// L'origine è condivisa con altre app: qui si toccano solo le cache con il prefisso di Theatrum Orbis.
const PREFISSO = 'theatrum-orbis-';
const CACHE = PREFISSO + '0.3.0-808042eb';
const PAGINA = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(CACHE)).add(new Request(PAGINA, {cache: 'reload'}));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const nome of await caches.keys()) if (nome.startsWith(PREFISSO) && nome !== CACHE) await caches.delete(nome);
})()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || (u.href.split(/[?#]/)[0] !== PAGINA && u.pathname !== new URL(self.registration.scope).pathname)) return;
  e.respondWith((async () => await (await caches.open(CACHE)).match(PAGINA) ?? fetch(e.request))());
});
