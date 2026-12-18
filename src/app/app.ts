import { AfterViewInit, Component, HostListener, OnDestroy, computed, signal } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import * as maplibregl from 'maplibre-gl';
import { CounterDirective } from './counter.directive';
import * as D from './data';
import { iniciarEfeitos } from './efeitos';

gsap.registerPlugin(ScrollTrigger);

type Estado = 'passou' | 'proxima' | 'depois';
type Modo = 'letras' | 'palavras' | 'acender';

@Component({
  selector: 'app-root',
  imports: [CounterDirective],
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  // ---------- Constantes de calendário ----------
  private DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  private DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  private ORDEM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  private NOMES: Record<string, string> = {
    Seg: 'Segunda', Ter: 'Terça', Qua: 'Quarta', Qui: 'Quinta', Sex: 'Sexta', 'Sáb': 'Sábado', Dom: 'Domingo',
  };

  numeros = D.NUMEROS;
  endereco = D.ENDERECO;
  horario = D.HORARIO;
  instagram = D.INSTAGRAM;
  facebook = D.FACEBOOK;
  whatsapp = `https://wa.me/${D.WHATSAPP}?text=${encodeURIComponent(D.WHATSAPP_MSG)}`;
  rota = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(D.MAPA_QUERY)}`;

  // Modalidades com os horários reais de cada uma
  modalidades = D.MODALIDADES.map((m) => {
    const horarios = D.AULAS.filter((a) => a.nome === m.nome)
      .sort((a, b) =>
        this.ORDEM.indexOf(a.dia) - this.ORDEM.indexOf(b.dia) || this.minutos(a.hora) - this.minutos(b.hora))
      .map((a) => `${a.dia} ${a.hora}`);
    return {
      ...m,
      quando: horarios.length
        ? `Na semana: ${horarios.join(' · ')}`
        : 'Treino livre, no horário de funcionamento',
    };
  });

  links = [
    { nome: 'Modalidades', href: '#modalidades' },
    { nome: 'Aulas', href: '#aulas' },
    { nome: 'Quem somos', href: '#quem-somos' },
    { nome: 'Localização', href: '#mapa' },
    { nome: 'Contato', href: '#contato' },
  ];

  filtros = ['Todas', ...new Set(D.AULAS.map((a) => a.nome))];
  filtro = signal('Todas');
  menuAberto = signal(false);
  fotos = D.FOTOS;

  // Grade da semana: uma coluna por dia que tem aula
  semana = this.ORDEM
    .filter((d) => D.AULAS.some((a) => a.dia === d))
    .map((d) => ({
      sigla: d,
      nome: this.NOMES[d],
      aulas: D.AULAS.filter((a) => a.dia === d).sort((a, b) => this.minutos(a.hora) - this.minutos(b.hora)),
    }));

  // ---------- Relógio do visitante ----------
  agora = signal(new Date());
  private relogio?: ReturnType<typeof setInterval>;
  hoje = computed(() => this.DIAS[this.agora().getDay()]);

  private minutos(h: string) {
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + mm;
  }

  proxima = computed<{ dia: string; nome: string; hora: string; texto: string } | null>(() => {
    const n = this.agora();
    const min = n.getHours() * 60 + n.getMinutes();
    for (let i = 0; i < 7; i++) {
      const idx = (n.getDay() + i) % 7;
      const lista = D.AULAS.filter((a) => a.dia === this.DIAS[idx] && (i > 0 || this.minutos(a.hora) > min))
        .sort((a, b) => this.minutos(a.hora) - this.minutos(b.hora));
      if (!lista.length) continue;
      const a = lista[0];
      let texto: string;
      if (i === 0) {
        const falta = this.minutos(a.hora) - min;
        texto = falta >= 60
          ? `daqui a ${Math.floor(falta / 60)}h${String(falta % 60).padStart(2, '0')}`
          : `daqui a ${falta} min`;
      } else {
        texto = `${i === 1 ? 'amanhã' : this.DIAS_LONGOS[idx].toLowerCase()} às ${a.hora}`;
      }
      return { dia: a.dia, nome: a.nome, hora: a.hora, texto };
    }
    return null;
  });

  ficha = computed<{ titulo: string; itens: { hora: string; nome: string; estado: Estado }[] } | null>(() => {
    const n = this.agora();
    const min = n.getHours() * 60 + n.getMinutes();
    for (let i = 0; i < 7; i++) {
      const idx = (n.getDay() + i) % 7;
      const lista = D.AULAS.filter((a) => a.dia === this.DIAS[idx])
        .sort((a, b) => this.minutos(a.hora) - this.minutos(b.hora));
      if (!lista.length) continue;
      let achou = false;
      const itens = lista.map((a) => {
        let estado: Estado;
        if (i === 0 && this.minutos(a.hora) <= min) estado = 'passou';
        else if (!achou) { achou = true; estado = 'proxima'; }
        else estado = 'depois';
        return { hora: a.hora, nome: a.nome, estado };
      });
      const dia = this.DIAS_LONGOS[idx];
      const titulo = i === 0 ? `Hoje, ${dia.toLowerCase()}` : i === 1 ? `Amanhã, ${dia.toLowerCase()}` : dia;
      return { titulo, itens };
    }
    return null;
  });

  // ---------- Grade da semana ----------
  visivel(a: D.Aula) {
    return this.filtro() === 'Todas' || a.nome === this.filtro();
  }

  ehProxima(a: D.Aula) {
    const p = this.proxima();
    return !!p && p.dia === a.dia && p.hora === a.hora && p.nome === a.nome;
  }

  classeBloco(a: D.Aula) {
    if (this.ehProxima(a)) return 'bg-ouro border-ouro text-tinta' + (this.visivel(a) ? '' : ' opacity-30');
    if (!this.visivel(a)) return 'opacity-20';
    return (this.filtro() === 'Todas' ? '' : 'border-tinta ') + 'hover:border-verde hover:bg-verde hover:text-white';
  }

  setFiltro(f: string) {
    this.filtro.set(f);
    setTimeout(() => {
      gsap.fromTo('.bloco', { scale: 0.96 },
        { scale: 1, duration: 0.45, ease: 'power3.out', stagger: 0.015, clearProps: 'transform', overwrite: 'auto' });
    });
  }

  // ---------- Estado interno ----------
  private reduzir = false;
  private lenis?: Lenis;
  private map?: maplibregl.Map;
  private cam = { lng: 0, lat: 0, zoom: 11.5, pitch: 0, bearing: 0 };
  private eq: HTMLElement[] = [];
  private fase = [0, 0, 0, 0];
  private topoOculto = false;
  private limparEfeitos?: () => void;

  // Um único relógio: scroll suave + equalizador do topo
  private tick = (t: number, dtMs: number) => {
    this.lenis?.raf(t * 1000);
    const v = this.lenis?.velocity ?? 0;
    const dt = dtMs / 1000;
    const forca = 1 + Math.min(Math.abs(v), 12) * 0.5;
    this.eq.forEach((el, i) => {
      this.fase[i] += dt * (3 + i * 1.7) * forca;
      el.style.transform = `scaleY(${0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.fase[i]))})`;
    });
  };

  // ---------- Modalidades: ir direto para um item ----------
  irPara(i: number) {
    if (this.reduzir) return;
    const wrap = document.querySelector<HTMLElement>('.mod-wrap');
    if (!wrap) return;
    const total = wrap.offsetHeight - innerHeight;
    const topo = wrap.getBoundingClientRect().top + scrollY;
    const alvo = topo + total * ((i + 0.5) / this.modalidades.length);
    if (this.lenis) this.lenis.scrollTo(alvo, { duration: 1.4 });
    else scrollTo({ top: alvo, behavior: 'smooth' });
  }

  // ---------- Menu ----------
  alternarMenu() {
    this.menuAberto() ? this.fecharMenu() : this.abrirMenu();
  }

  abrirMenu() {
    this.menuAberto.set(true);
    this.lenis?.stop();
    const menu = document.querySelector<HTMLElement>('.menu')!;
    gsap.set(menu, { visibility: 'visible' });
    gsap.to('.topo', { backgroundColor: 'rgba(0,0,0,0)', color: '#f8f5ec', duration: 0.3, overwrite: 'auto' });
    gsap.timeline()
      .to(menu, { clipPath: 'circle(150% at 100% 0%)', duration: 0.9, ease: 'power4.inOut' })
      .fromTo('.menu-link .ch', { yPercent: 115 }, { yPercent: 0, duration: 0.8, ease: 'power4.out', stagger: 0.014 }, '-=0.5')
      .fromTo('.menu-extra', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 }, '-=0.5');
  }

  fecharMenu() {
    if (!this.menuAberto()) return;
    this.menuAberto.set(false);
    this.lenis?.start();
    const menu = document.querySelector<HTMLElement>('.menu')!;
    gsap.to('.topo', {
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      color: getComputedStyle(document.body).color,
      duration: 0.6, delay: 0.3, overwrite: 'auto',
      onComplete: () => { gsap.set('.topo', { clearProps: 'color' }); },
    });
    gsap.to(menu, {
      clipPath: 'circle(0% at 100% 0%)', duration: 0.7, ease: 'power4.inOut',
      onComplete: () => { gsap.set(menu, { visibility: 'hidden' }); },
    });
  }

  @HostListener('document:keydown.escape')
  esc() { this.fecharMenu(); }

  // ---------- Utilitário: divide texto em letras, palavras ou palavras que acendem ----------
  private dividir(el: HTMLElement, modo: Modo = 'letras'): HTMLElement[] {
    const texto = (el.textContent ?? '').trim();
    el.textContent = '';
    const leitor = document.createElement('span');
    leitor.className = 'sr-only';
    leitor.textContent = texto;
    el.appendChild(leitor);

    const pecas: HTMLElement[] = [];
    texto.split(/\s+/).forEach((palavra, i, todas) => {
      if (modo === 'acender') {
        const w = document.createElement('span');
        w.className = 'palavra';
        w.setAttribute('aria-hidden', 'true');
        w.textContent = palavra;
        el.appendChild(w);
        pecas.push(w);
      } else {
        const caixa = document.createElement('span');
        caixa.className = 'pal';
        caixa.setAttribute('aria-hidden', 'true');
        if (modo === 'letras') {
          for (const letra of palavra) {
            const s = document.createElement('span');
            s.className = 'ch';
            s.textContent = letra;
            caixa.appendChild(s);
            pecas.push(s);
          }
        } else {
          const s = document.createElement('span');
          s.className = 'ch';
          s.textContent = palavra;
          caixa.appendChild(s);
          pecas.push(s);
        }
        el.appendChild(caixa);
      }
      if (i < todas.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return pecas;
  }

  // ---------- Mapa ----------
  private estilizar(map: maplibregl.Map) {
    const solto = map as unknown as { setPaintProperty(id: string, prop: string, valor: string): void };
    const set = (id: string, prop: string, valor: string) => {
      try { solto.setPaintProperty(id, prop, valor); } catch { /* camada sem essa propriedade */ }
    };
    for (const l of map.getStyle().layers) {
      const id = l.id.toLowerCase();
      if (l.type === 'background') set(l.id, 'background-color', '#0a0a0a');
      else if (l.type === 'fill' && /water/.test(id)) set(l.id, 'fill-color', '#121316');
      else if (l.type === 'fill' && /park|wood|forest|grass|landcover|landuse/.test(id)) set(l.id, 'fill-color', '#0e0e0e');
      else if (l.type === 'line' && /motorway|trunk|primary|secondary/.test(id) && !/casing/.test(id)) set(l.id, 'line-color', '#c9a24b');
      else if (l.type === 'line' && /highway|road|street|tunnel|bridge|path|minor|service/.test(id) && !/casing/.test(id)) set(l.id, 'line-color', '#3a3326');
      else if (l.type === 'symbol') set(l.id, 'text-color', '#cfc6b0');
    }
  }

  private iniciarMapa(reduzir: boolean) {
    const alvo = D.MAPA;
    this.cam = { lng: alvo.lng + 0.04, lat: alvo.lat + 0.025, zoom: 11.5, pitch: 0, bearing: 0 };
    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
    this.map = new maplibregl.Map({
      container: 'mapa-gl',
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: reduzir ? [alvo.lng, alvo.lat] : [this.cam.lng, this.cam.lat],
      zoom: reduzir ? 16.5 : this.cam.zoom,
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
  }

  ngAfterViewInit() {
    this.relogio = setInterval(() => this.agora.set(new Date()), 30000);

    this.reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.limparEfeitos = iniciarEfeitos(this.reduzir);
    this.iniciarMapa(this.reduzir);

    // Letras do menu (o menu usa em qualquer caso)
    document.querySelectorAll<HTMLElement>('.menu-link .txt').forEach((el) => this.dividir(el));

    if (this.reduzir) {
      document.querySelectorAll<HTMLElement>('[data-bg]').forEach((s) => {
        s.style.background = s.dataset['bg']!;
        s.style.color = s.dataset['fg']!;
      });
      document.querySelector('.mod-wrap')?.classList.add('estatico');
      return;
    }

    this.iniciarScroll();
    this.iniciarEntrada();
    this.iniciarSecoes();
    this.iniciarInteracoes();

    addEventListener('load', () => { ScrollTrigger.refresh(); this.map?.resize(); });
    setTimeout(() => { this.map?.resize(); ScrollTrigger.refresh(); }, 1500);
  }

  // ---------- Scroll suave, cabeçalho inteligente ----------
  private iniciarScroll() {
    this.eq = Array.from(document.querySelectorAll<HTMLElement>('.eq-b'));
    this.lenis = new Lenis({ anchors: true });
    this.lenis.on('scroll', (l: Lenis) => {
      ScrollTrigger.update();
      const esconder = l.direction === 1 && l.scroll > 300 && !this.menuAberto();
      if (esconder !== this.topoOculto) {
        this.topoOculto = esconder;
        gsap.to('.topo', { yPercent: esconder ? -120 : 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      }
    });
    gsap.ticker.add(this.tick);
    gsap.ticker.lagSmoothing(0);
  }

  // ---------- Entrada do hero ----------
  private iniciarEntrada() {
    const letras = Array.from(document.querySelectorAll<HTMLElement>('.dividir'))
      .flatMap((el) => this.dividir(el, 'letras'));

    gsap.set('.topo', { yPercent: -120 });

    // delay de 1.7s: espera a tela de entrada (loader) abrir
    return gsap.timeline({ delay: 1.7 })
      .from(letras, { yPercent: 115, duration: 1, ease: 'power4.out', stagger: 0.02 })
      .from('.hero-fade', { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out', stagger: 0.12 }, '-=0.7')
      .from('.ficha-linha', { scaleX: 0, transformOrigin: 'left center', duration: 1, ease: 'power4.out' }, '-=0.9')
      .from('.ficha-li', { opacity: 0, x: 28, duration: 0.7, ease: 'power3.out', stagger: 0.1 }, '-=0.7')
      .to('.topo', { yPercent: 0, duration: 0.8, ease: 'power3.out' }, '-=1');
  }

  // ---------- Animações ligadas ao scroll ----------
  private iniciarSecoes() {
    // Tema: fundo da página e do cabeçalho mudam entre creme, verde escuro e quase preto
    gsap.utils.toArray<HTMLElement>('[data-bg]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 55%', end: 'bottom 55%',
        onToggle: (self) => {
          if (!self.isActive) return;
          gsap.to(document.body, {
            backgroundColor: sec.dataset['bg'], color: sec.dataset['fg'],
            duration: 0.9, ease: 'power2.out', overwrite: 'auto',
          });
          if (!this.menuAberto()) {
            gsap.to('.topo', { backgroundColor: sec.dataset['bg'], duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
          }
        },
      });
    });

    // Títulos: palavras sobem de dentro de uma máscara
    gsap.utils.toArray<HTMLElement>('.titulo').forEach((el) => {
      const palavras = this.dividir(el, 'palavras');
      gsap.from(palavras, {
        yPercent: 115, duration: 0.9, ease: 'power4.out', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });

    // Modalidades: seção fixa, o item ativo muda conforme o scroll
    const itens = gsap.utils.toArray<HTMLElement>('.mod-item');
    const dets = gsap.utils.toArray<HTMLElement>('.mod-det');
    if (itens.length && dets.length) {
      gsap.set(dets, { opacity: 0, y: 40 });
      let atual = -1;
      const ativar = (i: number) => {
        if (i === atual) return;
        const antes = atual;
        atual = i;
        itens.forEach((el, k) => {
          gsap.to(el, { opacity: k === i ? 1 : 0.3, x: k === i ? 14 : 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
        });
        if (antes >= 0) {
          gsap.to(dets[antes], { opacity: 0, y: antes < i ? -40 : 40, duration: 0.35, ease: 'power2.in', overwrite: 'auto' });
        }
        gsap.fromTo(dets[i],
          { opacity: 0, y: antes > i ? -40 : 40 },
          { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', delay: antes >= 0 ? 0.15 : 0, overwrite: 'auto' });
      };
      ativar(0);
      ScrollTrigger.create({
        trigger: '.mod-wrap', start: 'top top', end: 'bottom bottom',
        onUpdate: (s) => {
          ativar(Math.min(itens.length - 1, Math.floor(s.progress * itens.length)));
          gsap.set('.mod-barra', { scaleX: s.progress });
        },
      });
    }

    // Aulas: colunas da semana entram em sequência
    gsap.set('.dia', { opacity: 0, y: 50 });
    ScrollTrigger.batch('.dia', {
      start: 'top 92%', once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, clearProps: 'transform,opacity' }),
    });

    // Manifesto: palavras acendem conforme o scroll
    const manifesto = document.querySelector<HTMLElement>('.manifesto');
    if (manifesto) {
      gsap.to(this.dividir(manifesto, 'acender'), {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: manifesto, start: 'top 78%', end: 'bottom 50%', scrub: true },
      });
    }

    // Fios que se desenham
    gsap.utils.toArray<HTMLElement>('.fio').forEach((f) => {
      gsap.from(f, {
        scaleX: 0, transformOrigin: 'left center', duration: 1.3, ease: 'power4.out',
        scrollTrigger: { trigger: f, start: 'top 92%', once: true },
      });
    });

    // Fotos: revelam de baixo para cima
    if (this.fotos.length) {
      gsap.set('.foto', { clipPath: 'inset(100% 0 0 0)' });
      ScrollTrigger.batch('.foto', {
        start: 'top 90%', once: true,
        onEnter: (els) => gsap.to(els, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power4.out', stagger: 0.12 }),
      });
    }

    // Mapa: janela pequena se abre até a tela inteira
    gsap.fromTo('.mapa-caixa',
      { clipPath: 'inset(10% 12% 10% 12% round 2.5rem)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 0rem)', ease: 'none',
        scrollTrigger: { trigger: '.mapa-caixa', start: 'top 92%', end: 'top 8%', scrub: true },
      });

    // Mapa: câmera desce até a academia e depois gira devagar
    const alvo = D.MAPA;
    const cam = this.cam;
    gsap.set('.mapa-pino', { scale: 0, opacity: 0 });
    gsap.timeline({
      scrollTrigger: { trigger: '#mapa-gl', start: 'top 70%', once: true },
      onComplete: () => {
        const orbita = gsap.to(cam, {
          bearing: '+=360', duration: 90, ease: 'none', repeat: -1,
          onUpdate: () => this.map?.jumpTo({ bearing: cam.bearing }),
        });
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

    // Rodapé: palavra gigante sobe letra por letra
    const palavrao = document.querySelector<HTMLElement>('.palavrao');
    if (palavrao) {
      gsap.from(this.dividir(palavrao, 'letras'), {
        yPercent: 105, ease: 'none', stagger: 0.05,
        scrollTrigger: { trigger: 'footer', start: 'top 85%', end: 'bottom bottom', scrub: 0.6 },
      });
    }
  }

  // ---------- Botões magnéticos ----------
  private iniciarInteracoes() {
    document.querySelectorAll<HTMLElement>('a.mag, button.mag').forEach((b) => {
      const x = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' });
      const y = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.3);
        y((e.clientY - r.top - r.height / 2) * 0.3);
      });
      b.addEventListener('mouseleave', () => { x(0); y(0); });
    });
  }

  ngOnDestroy() {
    this.limparEfeitos?.();
    clearInterval(this.relogio);
    gsap.ticker.remove(this.tick);
    this.lenis?.destroy();
    this.map?.remove();
  }
}