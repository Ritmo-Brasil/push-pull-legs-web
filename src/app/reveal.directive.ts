import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Uso: <h2 appReveal> ou <ul appReveal="children"> (anima os filhos em sequência) */
@Directive({ selector: '[appReveal]' })
export class RevealDirective implements OnInit, OnDestroy {
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private tween?: gsap.core.Tween;
  mode = '';

  ngOnInit() {
    this.mode = this.el.getAttribute('appReveal') ?? '';
    const targets = this.mode === 'children' ? Array.from(this.el.children) : this.el;
    this.tween = gsap.from(targets, {
      y: 50, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: this.el, start: 'top 85%', once: true },
    });
  }
  ngOnDestroy() { this.tween?.scrollTrigger?.kill(); this.tween?.kill(); }
}
