'use strict';
// SINAL DE VOSTOK — app instalável: manifesto, funcionamento sem internet e botão Instalar.
// Só age quando o jogo é a página principal num endereço http(s) (por exemplo no GitHub Pages); no Claude e em arquivo local não faz nada.
(function () {
  if (!/^https?:$/.test(location.protocol) || window.self !== window.top) return;
  var link = function (rel, href) { var l = document.createElement('link'); l.rel = rel; l.href = href; document.head.appendChild(l); };
  link('manifest', 'manifest.webmanifest'); link('apple-touch-icon', 'icons/apple-touch-icon.png');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () { });
  var evt = null, btn = document.getElementById('binstall');
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); evt = e; if (btn) btn.hidden = false; });
  addEventListener('appinstalled', function () { evt = null; if (btn) btn.hidden = true; });
  if (btn) btn.addEventListener('click', function () { if (!evt) return; var e = evt; evt = null; btn.hidden = true; e.prompt(); });
})();
