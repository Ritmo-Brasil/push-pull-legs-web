import { Directive, ElementRef, Input, OnInit, inject } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Uso: <span [appCounter]="500" sufixo="+"> */
@Directive({ selector: '[appCounter]' })
export class CounterDirective implements OnInit {
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  @Input('appCounter') alvo = 0;
  @Input() sufixo = '';

  ngOnInit() {
    const obj = { v: 0 };
    this.el.textContent = '0' + this.sufixo;
    gsap.to(obj, {
      v: this.alvo, duration: 1.8, ease: 'power2.out',
      scrollTrigger: { trigger: this.el, start: 'top 90%', once: true },
      onUpdate: () => (this.el.textContent = Math.round(obj.v) + this.sufixo),
    });
  }
}
