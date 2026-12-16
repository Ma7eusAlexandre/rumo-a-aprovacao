/* Fundo tático animado: a caveira inclina seguindo o mouse/dedo (como o poste do site da barbearia),
   flutua devagar, dá um tranco quando a página rola e tem um brilho de luz passando pelo metal. */
(function () {
  const raiz = document.createElement('div');
  raiz.id = 'fundo3d';
  raiz.setAttribute('aria-hidden', 'true');
  raiz.innerHTML = '<div class="f-palco"><div class="f-img"></div><div class="f-brilho"></div></div><div class="f-veu"></div>';
  document.body.prepend(raiz);
  const palco = raiz.querySelector('.f-palco'), brilho = raiz.querySelector('.f-brilho');

  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tx = 0, ty = 0, mx = 0, my = 0, tranco = 0, ultimoY = scrollY, ant = performance.now();
  const lerp = (a, b, t) => a + (b - a) * t;

  function mover(x, y) { tx = (x / innerWidth) * 2 - 1; ty = (y / innerHeight) * 2 - 1; }
  addEventListener('pointermove', e => mover(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
  addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  addEventListener('scroll', () => { tranco = Math.min(tranco + Math.abs(scrollY - ultimoY) * .02, 6); ultimoY = scrollY; }, { passive: true });
  // celular: inclinar o aparelho também mexe a caveira (Android; no iPhone fica só o toque)
  addEventListener('deviceorientation', e => {
    if (e.gamma == null) return;
    tx = Math.max(-1, Math.min(1, e.gamma / 25)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
  }, { passive: true });

  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (document.documentElement.dataset.fundo !== 'sim' || document.hidden) return;
    const dt = Math.min((agora - ant) / 1000, .05); ant = agora;
    const s = agora / 1000;
    mx = lerp(mx, tx, .06); my = lerp(my, ty, .06);
    tranco = Math.max(0, tranco - dt * 6);
    const tremor = tranco * Math.sin(s * 38) * .25;
    const flutua = Math.sin(s * .8) * 6, respira = 1.12 + Math.sin(s * .6) * .012;
    palco.style.transform =
      `translate3d(${(-mx * 18).toFixed(2)}px, ${(flutua - my * 12 - tranco * 2).toFixed(2)}px, 0) ` +
      `rotateY(${(mx * 7 + tremor).toFixed(3)}deg) rotateX(${(-my * 5).toFixed(3)}deg) ` +
      `rotateZ(${(-mx * 1.2 + tremor * .3).toFixed(3)}deg) scale(${(respira + tranco * .006).toFixed(4)})`;
    // a faixa de luz varre o metal a cada ~6 s e acompanha o mouse
    const fase = (s % 6) / 6;
    brilho.style.backgroundPosition = `${(130 - fase * 160 + mx * 10).toFixed(1)}% 0`;
  }
  if (!calmo) requestAnimationFrame(quadro);
})();
