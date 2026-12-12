import { AfterViewInit, Component, OnDestroy, computed, signal } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import * as maplibregl from 'maplibre-gl';
import { RevealDirective } from './reveal.directive';
import { CounterDirective } from './counter.directive';
import * as D from './data';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'app-root',
  imports: [RevealDirective, CounterDirective],
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  modalidades = D.MODALIDADES;
  numeros = D.NUMEROS;
  endereco = D.ENDERECO;
  horario = D.HORARIO;
  instagram = D.INSTAGRAM;
  facebook = D.FACEBOOK;
  whatsapp = `https://wa.me/${D.WHATSAPP}?text=${encodeURIComponent(D.WHATSAPP_MSG)}`;
  rota = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(D.MAPA_QUERY)}`;

  filtros = ['Todas', ...new Set(D.AULAS.map((a) => a.nome))];
  filtro = signal('Todas');
  aulas = computed(() => D.AULAS.filter((a) => this.filtro() === 'Todas' || a.nome === this.filtro()));

  private lenis?: Lenis;
  private map?: maplibregl.Map;
  private raf = (t: number) => this.lenis?.raf(t * 1000);

  setFiltro(f: string) {
    this.filtro.set(f);
    setTimeout(() => ScrollTrigger.refresh());
  }

  ngAfterViewInit() {
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alvo = D.MAPA;

    // Mapa 3D (começa longe e visto de cima)
    const cam = { lng: alvo.lng + 0.18, lat: alvo.lat + 0.12, zoom: 9.5, pitch: 0, bearing: 0 };
    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
    this.map = new maplibregl.Map({
      container: 'mapa-gl',
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: reduzir ? [alvo.lng, alvo.lat] : [cam.lng, cam.lat],
      zoom: reduzir ? 16.5 : cam.zoom,
      pitch: reduzir ? 60 : 0,
      bearing: reduzir ? -25 : 0,
      interactive: false,
      attributionControl: { compact: true },
    });
    this.map.on('error', (e) => console.error('Erro no mapa:', e.error));
    this.map.on('load', () => this.map?.resize());

    if (reduzir) {
      document.querySelector('.cortina')?.remove();
      return;
    }

    this.lenis = new Lenis({ anchors: true });
    this.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(this.raf);
    gsap.ticker.lagSmoothing(0);

    // Entrada: cortina sobe, texto e foto deslizam
    gsap.timeline()
      .to('.cortina', { yPercent: -100, duration: 1, ease: 'power4.inOut', delay: 0.7 })
      .from('.hero-linha', { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.12 }, '-=0.4')
      .from('.hero-foto', { clipPath: 'inset(100% 0 0 0)', duration: 1.2, ease: 'power4.out' }, '-=1')
      .from('.hero-fade', { opacity: 0, y: 20, duration: 0.7, stagger: 0.1 }, '-=0.6');

    // Manchas de cor do fundo viajam conforme o scroll
    const st = { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 1.5 };
    gsap.to('.b1', { xPercent: 140, yPercent: 70, scrollTrigger: st });
    gsap.to('.b2', { xPercent: -120, yPercent: -50, scrollTrigger: st });
    gsap.to('.b3', { xPercent: 60, yPercent: -90, scrollTrigger: st });

    // Parallax da foto dentro da moldura
    gsap.fromTo('.hero-foto img', { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: true },
    });

    // Modalidades: seção fica parada e os cards deslizam na horizontal
    const trilho = document.querySelector<HTMLElement>('.trilho')!;
    gsap.to(trilho, {
      x: () => -(trilho.scrollWidth - innerWidth),
      ease: 'none',
      scrollTrigger: {
        trigger: '.pino', start: 'top top', pin: true, scrub: 1,
        end: () => '+=' + (trilho.scrollWidth - innerWidth),
        invalidateOnRefresh: true,
      },
    });

    // Mapa: a câmera voa até a academia, inclina e gira conforme o scroll
    gsap.set('.mapa-pino', { scale: 0, opacity: 0 });
    gsap.set('.mapa-card', { y: 40, opacity: 0 });
    gsap.timeline({
      scrollTrigger: { trigger: '.mapa', start: 'top top', end: '+=2600', pin: true, scrub: 1 },
    })
      .to(cam, {
        lng: alvo.lng, lat: alvo.lat, zoom: 17, pitch: 65, bearing: -35,
        ease: 'power2.inOut', duration: 3,
        onUpdate: () => this.map?.jumpTo({
          center: [cam.lng, cam.lat], zoom: cam.zoom, pitch: cam.pitch, bearing: cam.bearing,
        }),
      }, 0)
      .to('.mapa-pino', { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2)' }, 2.6)
      .to('.mapa-card', { y: 0, opacity: 1, duration: 0.4 }, 2.8);

    // Botões magnéticos
    document.querySelectorAll<HTMLElement>('a.bg-tinta, a.bg-ouro').forEach((b) => {
      const x = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' });
      const y = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.25);
        y((e.clientY - r.top - r.height / 2) * 0.25);
      });
      b.addEventListener('mouseleave', () => { x(0); y(0); });
    });

    addEventListener('load', () => { ScrollTrigger.refresh(); this.map?.resize(); });
    setTimeout(() => { this.map?.resize(); ScrollTrigger.refresh(); }, 1500);
  }

  ngOnDestroy() {
    gsap.ticker.remove(this.raf);
    this.lenis?.destroy();
    this.map?.remove();
  }
}