import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Efeitos extras do site: tela de entrada, barra de progresso, luz que segue o mouse,
 * parallax das fotos e faixa de modalidades que acelera com o scroll.
 * Retorna uma função de limpeza (chame no ngOnDestroy).
 */
export function iniciarEfeitos(reduzir: boolean): () => void {
  const limpar: (() => void)[] = [];
  const raiz = document.documentElement;
  const loader = document.querySelector<HTMLElement>('.loader');

  // Luz dourada que segue o mouse dentro dos cards (só atualiza variáveis CSS)
  document.querySelectorAll<HTMLElement>('#modalidades article, .bloco').forEach((el) => {
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', mover);
    limpar.push(() => el.removeEventListener('pointermove', mover));
  });

  if (reduzir) {
    loader?.remove();
    return () => limpar.forEach((f) => f());
  }

  const ctx = gsap.context(() => {
    // ---------- Tela de entrada: logo, barra e cortina que sobe ----------
    if (loader) {
      raiz.classList.add('carregando');
      const sair = () => { loader.remove(); raiz.classList.remove('carregando'); };
      setTimeout(sair, 5000); // segurança: nunca trava o site

      gsap.timeline({ onComplete: sair })
        .fromTo('.loader-logo', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: 'back.out(1.7)' })
        .fromTo('.loader-nome', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, '-=0.4')
        .to('.loader-barra', { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, '-=0.3')
        .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power4.inOut' }, '+=0.1');
    }

    // ---------- Barra de progresso da página ----------
    gsap.to('.progresso', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.2 },
    });

    // ---------- Parallax suave nas fotos (o wrapper se move, a foto só faz zoom no hover) ----------
    gsap.utils.toArray<HTMLElement>('.foto-par').forEach((par) => {
      gsap.set(par, { scale: 1.16 });
      gsap.fromTo(par, { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: par.parentElement!, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // ---------- Faixa de modalidades: corre sozinha e acelera/inverte com o scroll ----------
    if (document.querySelector('.marquee-faixa')) {
      const faixa = gsap.to('.marquee-faixa', { xPercent: -50, ease: 'none', duration: 30, repeat: -1 });
      ScrollTrigger.create({
        onUpdate: (s) => {
          const forca = Math.min(Math.abs(s.getVelocity()) / 250, 8);
          const dir = s.direction;
          gsap.to(faixa, {
            timeScale: dir * (1 + forca), duration: 0.25, overwrite: true,
            onComplete: () => { gsap.to(faixa, { timeScale: dir, duration: 1 }); },
          });
        },
      });
    }
  });

  return () => { limpar.forEach((f) => f()); ctx.revert(); };
}