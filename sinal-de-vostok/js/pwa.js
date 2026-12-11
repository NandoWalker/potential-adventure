'use strict';
// SINAL DE VOSTOK — app instalável: manifesto e funcionamento sem internet (só em http/https, na página principal).
(function () {
  if (!/^https?:$/.test(location.protocol) || window.self !== window.top) return;
  const link = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.appendChild(l); };
  link('manifest', 'manifest.webmanifest'); link('apple-touch-icon', 'icons/apple-touch-icon.png');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
