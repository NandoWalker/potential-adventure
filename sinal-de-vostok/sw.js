// SINAL DE VOSTOK — guarda o jogo no aparelho para o app instalado abrir sem internet.
// Com internet, busca sempre a versão nova primeiro (e atualiza a cópia); sem internet, usa a cópia.
// Ao criar ou renomear arquivos do jogo, atualize FILES e troque CACHE. A limpeza só mexe em caches com o prefixo deste jogo.
const PREFIX = 'sinal-de-vostok-';
const CACHE = 'sinal-de-vostok-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'js/vendor/three.module.min.js', 'js/vendor/jsm/loaders/GLTFLoader.js', 'js/vendor/jsm/utils/BufferGeometryUtils.js', 'js/vendor/jsm/utils/SkeletonUtils.js', 'models/personagem.glb', 'models/cinzento.glb',
  'js/lib.js', 'js/world.js', 'js/atmos.js', 'js/player.js', 'js/loot.js', 'js/inv.js', 'js/corpo.js', 'js/saude.js', 'js/icons.js', 'js/combat.js', 'js/aliens.js', 'js/audio.js', 'js/main.js', 'js/pwa.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
