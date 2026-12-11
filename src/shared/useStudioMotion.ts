'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';

export function useStudioMotion(): void {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const scroll = new Lenis({ duration: 0.9, anchors: true });
      scroll.on('scroll', ScrollTrigger.update);
      const raf = (time: number) => scroll.raf(time * 1000);
      gsap.ticker.add(raf);

      const headings = Array.from(document.querySelectorAll<HTMLElement>('.rs-mask > span, [data-reveal]'));
      headings.forEach(node => {
        gsap.fromTo(node, { yPercent: 45, opacity: 0 }, {
          yPercent: 0, opacity: 1, duration: 0.75, ease: 'power3.out',
          scrollTrigger: { trigger: node.parentElement, start: 'top 96%', once: true },
        });
      });

      const fine = matchMedia('(pointer: fine)');
      let current: HTMLElement | null = null;
      const reset = () => {
        if (current) {
          gsap.to(current, { x: 0, y: 0, duration: 0.42, ease: 'back.out(1.7)', overwrite: 'auto' });
          current = null;
        }
      };
      const move = (event: PointerEvent) => {
        if (!fine.matches) return;
        const node = (event.target as Element).closest<HTMLElement>('[data-magnetic], .rs-page button:not(:disabled)');
        if (node !== current) reset();
        if (!node) return;
        current = node;
        const bounds = node.getBoundingClientRect();
        gsap.to(node, {
          x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 5,
          y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 5,
          duration: 0.24, ease: 'power3.out', overwrite: 'auto',
        });
      };
      document.addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerleave', reset);
      return () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerleave', reset);
        if (current) gsap.set(current, { clearProps: 'x,y' });
        gsap.ticker.remove(raf);
        scroll.destroy();
      };
    });
    return () => media.revert();
  }, []);
}
