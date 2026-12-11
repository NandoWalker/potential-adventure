'use strict';
// ============ ZONA CINZA — app instalável (fora do Claude): manifesto, funcionamento sem internet e botão Instalar ============
// Só age quando o jogo é a página principal num endereço http(s) (por exemplo no GitHub Pages); no Claude e no arquivo local não faz nada.
const PWA = {
  evt: null,
  standalone: matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true,
  init() {
    if (this.standalone) document.body.classList.add('app');
    if (!/^https?:$/.test(location.protocol) || window.self !== window.top) return;
    const link = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.appendChild(l); };
    link('manifest', 'manifest.webmanifest'); link('apple-touch-icon', 'icons/apple-touch-icon.png');
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.evt = e; this.button(); });
    addEventListener('appinstalled', () => { this.evt = null; this.button(); toast('Instalado. Abra pelo ícone na tela inicial.', 'good'); });
  },
  button() {
    const mb = $('#menu .mbtns'); if (!mb) return; const b = mb.querySelector('[data-act=install]');
    if (this.evt && !b) mb.insertAdjacentHTML('beforeend', '<button data-act="install">Instalar como app</button>'); else if (!this.evt && b) b.remove();
  },
  async install() { if (!this.evt) return; const e = this.evt; e.prompt(); try { await e.userChoice; } catch (er) { } this.evt = null; this.button(); },
};
ACT.install = () => PWA.install();
// instalado, o jogo já abre em tela cheia: o botão Tela cheia sai do menu e da pausa
if (PWA.standalone) {
  const fsOff = () => document.querySelectorAll('#menu [data-act=fs], #pause-btns [data-act=fs]').forEach(b => b.remove());
  fsOff(); const pm = pauseMenu; pauseMenu = function () { pm(); fsOff(); };
}
PWA.init();
