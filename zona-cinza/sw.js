// ZONA CINZA — guarda o jogo no aparelho para o app instalado abrir sem internet.
// Com internet, busca sempre a versão nova primeiro (e atualiza a cópia); sem internet, usa a cópia.
// Ao criar ou renomear arquivos do jogo, atualize FILES (o teste 19 confere) e troque CACHE.
const CACHE = 'zonacinza-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'js/assets.js', 'js/core.js', 'js/sprites.js', 'js/sprites2.js', 'js/data.js', 'js/inv.js', 'js/world.js', 'js/maps.js', 'js/hideout.js', 'js/raid.js', 'js/survival.js',
  'js/zona.js', 'js/guns.js', 'js/bunker.js', 'js/uaz.js', 'js/zona2.js', 'js/main.js', 'js/qol.js', 'js/touch.js', 'js/pwa.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zonacinza-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
