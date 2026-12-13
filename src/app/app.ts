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

  barras = Array.from({ length: 9 }, (_, i) => ({
    cor: ['var(--color-verde)', 'var(--color-ouro)', 'var(--color-azul)'][i % 3],
    atraso: `${-i * 0.37}s`,
    dur: `${1.1 + (i % 4) * 0.25}s`,
  }));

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

  // Pinta o mapa com as cores da marca
  private estilizar(map: maplibregl.Map) {
    const solto = map as unknown as {
      setPaintProperty(id: string, prop: string, valor: string): void;
    };
    const set = (id: string, prop: string, valor: string) => {
      try { solto.setPaintProperty(id, prop, valor); } catch { /* camada sem essa propriedade */ }
    };
    for (const l of map.getStyle().layers) {
      const id = l.id.toLowerCase();
      if (l.type === 'background') set(l.id, 'background-color', '#08130c');
      else if (l.type === 'fill' && /water/.test(id)) set(l.id, 'fill-color', '#0c2a4d');
      else if (l.type === 'fill' && /park|wood|forest|grass|landcover|landuse/.test(id)) set(l.id, 'fill-color', '#0d2418');
      else if (l.type === 'line' && /motorway|trunk|primary|secondary/.test(id) && !/casing/.test(id)) set(l.id, 'line-color', '#f5c518');
      else if (l.type === 'line' && /highway|road|street|tunnel|bridge|path|minor|service/.test(id) && !/casing/.test(id)) set(l.id, 'line-color', '#2f7a52');
      else if (l.type === 'symbol') set(l.id, 'text-color', '#d7efe0');
    }
  }

  ngAfterViewInit() {
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alvo = D.MAPA;

    // Mapa: começa distante e desce até a academia
    const cam = { lng: alvo.lng + 0.04, lat: alvo.lat + 0.025, zoom: 11.5, pitch: 0, bearing: 0 };
    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
    this.map = new maplibregl.Map({
      container: 'mapa-gl',
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: reduzir ? [alvo.lng, alvo.lat] : [cam.lng, cam.lat],
      zoom: reduzir ? 16.5 : cam.zoom,
      pitch: reduzir ? 58 : 0,
      bearing: reduzir ? -20 : 0,
      interactive: false,
      attributionControl: { compact: true },
    });
    this.map.on('error', (e) => console.error('Erro no mapa:', e.error));
    this.map.on('load', () => {
      const map = this.map!;
      map.resize();
      this.estilizar(map);
      // Prédios em 3D (usa a primeira fonte vetorial do estilo)
      try {
        const fontes = map.getStyle().sources;
        const fonte = Object.keys(fontes).find((k) => (fontes[k] as { type: string }).type === 'vector');
        if (fonte) {
          map.addLayer({
            id: 'predios-3d',
            source: fonte,
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 14,
            paint: {
              'fill-extrusion-color': '#2f9d62',
              'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 12],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.8,
            },
          });
        }
      } catch (err) {
        console.error('Prédios 3D indisponíveis:', err);
      }
    });

    if (reduzir) {
      document.querySelector('.cortina')?.remove();
      return;
    }

    this.lenis = new Lenis({ anchors: true });
    this.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(this.raf);
    gsap.ticker.lagSmoothing(0);

    // Entrada: cortina sobe, texto e equalizador deslizam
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

    // Mapa: zoom automático ao aparecer na tela, depois a câmera gira devagar em volta
    gsap.set('.mapa-pino', { scale: 0, opacity: 0 });
    gsap.timeline({
      scrollTrigger: { trigger: '#mapa-gl', start: 'top 75%', once: true },
      onComplete: () => {
        const orbita = gsap.to(cam, {
          bearing: '+=360', duration: 90, ease: 'none', repeat: -1,
          onUpdate: () => this.map?.jumpTo({ bearing: cam.bearing }),
        });
        // Pausa quando o mapa sai da tela, para não gastar bateria
        ScrollTrigger.create({
          trigger: '#mapa-gl',
          onToggle: (self) => (self.isActive ? orbita.play() : orbita.pause()),
        });
      },
    })
      .to(cam, {
        lng: alvo.lng, lat: alvo.lat, zoom: 16.5, pitch: 58, bearing: -20,
        ease: 'power3.inOut', duration: 3.5,
        onUpdate: () => this.map?.jumpTo({
          center: [cam.lng, cam.lat], zoom: cam.zoom, pitch: cam.pitch, bearing: cam.bearing,
        }),
      })
      .to('.mapa-pino', { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2)' }, '-=0.5');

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