'use client';

import { useEffect, useRef, useState } from 'react';
import './atmosphere.css';
import { createAtmosphereRenderer, type AtmosphereRenderer } from './atmosphere-renderer';


function FallbackArtwork() {
  return <svg className="atmosphere-fallback" viewBox="0 0 720 520" role="img" aria-label="A sculptural, folded copper and silver ribbon, etched with flowing contour lines">
    <defs>
      <linearGradient id="ribbon-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e3b091"/><stop offset=".32" stopColor="#794b3a"/><stop offset=".55" stopColor="#d9d8d1"/><stop offset=".78" stopColor="#875543"/><stop offset="1" stopColor="#e7c6ac"/></linearGradient>
      <linearGradient id="ribbon-edge" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f1c3a3"/><stop offset="1" stopColor="#39251f"/></linearGradient>
      <filter id="ribbon-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
      <pattern id="ribbon-lines" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-13)"><path d="M0 4h18M0 10h18M0 16h18" fill="none" stroke="#f5d1b8" strokeOpacity=".33" strokeWidth="1"/></pattern>
    </defs>
    <ellipse cx="355" cy="267" rx="222" ry="163" fill="#000" opacity=".68" filter="url(#ribbon-shadow)"/>
    <path d="M115 284C132 149 260 84 369 130c79 33 122 101 218 63 39-15 70-45 90-73-10 102-72 193-165 202-105 10-163-95-242-94-57 0-91 44-155 56Z" fill="url(#ribbon-metal)" stroke="url(#ribbon-edge)" strokeWidth="5"/>
    <path d="M115 284C132 149 260 84 369 130c79 33 122 101 218 63 39-15 70-45 90-73-10 102-72 193-165 202-105 10-163-95-242-94-57 0-91 44-155 56Z" fill="url(#ribbon-lines)" opacity=".82"/>
    <path d="M119 283C151 180 243 123 333 145M421 344c90 16 182-46 233-149" fill="none" stroke="#ffe0c8" strokeOpacity=".62" strokeWidth="2"/>
    <path d="M145 319c90-24 120-70 184-67 83 3 122 91 204 89" fill="none" stroke="#241712" strokeOpacity=".65" strokeWidth="11"/>
  </svg>;
}

export default function Atmosphere() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [backend, setBackend] = useState<'worker' | 'main' | 'svg'>('svg');
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let activeBackend: 'worker' | 'main' | 'svg' = 'svg';
    const activate = (next: 'worker' | 'main' | 'svg') => { activeBackend = next; setBackend(next); };
    let worker: Worker | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let renderer: AtmosphereRenderer | null = null;
    let width = 1, height = 1, visible = false, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0, inFlight = false, failed = false, disposed = false;
    let targetX = 0, targetY = 0, velocityX = 0, velocityY = 0, energy = .5;
    let quality = 1, lastFrame = 0, slowFrames = 0;

    const createCanvas = () => {
      const node = document.createElement('canvas');
      node.className = 'atmosphere-canvas';
      node.setAttribute('aria-hidden', 'true');
      host.appendChild(node);
      canvas = node;
      return node;
    };
    const resize = () => {
      const bounds = host.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
      if (renderer) renderer.resize(width, height, dpr);
      if (worker && activeBackend === 'worker') worker.postMessage({ type: 'resize', width, height, dpr });
      schedule();
    };
    const schedule = () => {
      if (frame || !visible || document.hidden || reduced || failed) return;
      frame = requestAnimationFrame(render);
    };
    const drawStatic = () => {
      if (!visible || document.hidden) return;
      if (renderer) renderer.render({ time: 0, x: targetX, y: targetY, energy });
      else if (worker && !inFlight) {
        inFlight = true;
        worker.postMessage({ type: 'render', frame: { time: 0, x: targetX, y: targetY, energy } });
      }
    };
    const wake = () => {
      const awake = visible && !document.hidden;
      if (awake && !reduced) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        if (awake) drawStatic();
      }
    };
    const render = (now: number) => {
      frame = 0;
      if (lastFrame) {
        slowFrames = now - lastFrame > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames >= 8 && quality > .65) {
          quality = Math.max(.65, quality * .82);
          resize();
          slowFrames = 0;
        }
      }
      lastFrame = now;
      velocityX += (targetX - velocityX) * .045;
      velocityY += (targetY - velocityY) * .045;
      const frameState = { time: now * .001, x: velocityX, y: velocityY, energy };
      if (worker && activeBackend !== 'worker') return;
      if (worker) {
        if (inFlight) return;
        inFlight = true;
        worker.postMessage({ type: 'render', frame: frameState });
      } else renderer?.render(frameState);
      if (!worker) schedule();
    };
    const startMain = () => {
      if (disposed || failed) return;
      failed = true;
      worker?.terminate();
      worker = null;
      inFlight = false;
      cancelAnimationFrame(frame);
      frame = 0;
      renderer?.dispose();
      renderer = null;
      canvas?.remove();
      try {
        const mainCanvas = createCanvas();
        renderer = createAtmosphereRenderer(mainCanvas);
        failed = false;
        activate('main');
        resize();
        wake();
      } catch {
        renderer?.dispose();
        renderer = null;
        canvas?.remove();
        canvas = null;
        activate('svg');
      }
    };
    const onWorkerMessage = (event: MessageEvent<{ type: string }>) => {
      if (event.data.type === 'ready') {
        activate('worker');
        resize();
        wake();
      } else if (event.data.type === 'rendered') {
        inFlight = false;
        if (visible && !document.hidden && !reduced) schedule();
      } else if (event.data.type === 'error') startMain();
    };
    const onWorkerError = () => startMain();
    try {
      if (typeof Worker === 'undefined' || !('transferControlToOffscreen' in HTMLCanvasElement.prototype)) throw new Error('Offscreen canvas unavailable');
      worker = new Worker('/rate-study/atmosphere-worker.js', { type: 'module' });
      const workerCanvas = createCanvas();
      const offscreen = workerCanvas.transferControlToOffscreen();
      worker.onmessage = onWorkerMessage;
      worker.onerror = onWorkerError;
      worker.postMessage({ type: 'init', canvas: offscreen }, [offscreen]);
    } catch {
      worker?.terminate();
      worker = null;
      startMain();
    }

    const onDrag = (event: Event) => {
      const { dx, dy } = (event as CustomEvent<{ dx: number; dy: number }>).detail;
      targetX = Math.max(-1, Math.min(1, targetX + dx / width));
      targetY = Math.max(-1, Math.min(1, targetY + dy / height));
      wake();
    };
    const onReset = () => { targetX = 0; targetY = 0; wake(); };
    const onPointerMove = (event: PointerEvent) => {
      if (drag.current) return;
      const bounds = host.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, 1 - (event.clientY - bounds.top) / height * 2));
      wake();
    };
    const onPointerLeave = () => { targetX = 0; targetY = 0; wake(); };
    const onEnergy = (event: Event) => { energy = (event as CustomEvent<number>).detail; wake(); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
    observer.observe(host);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => { reduced = media.matches; wake(); };
    const onVisibility = () => wake();
    host.addEventListener('atmosphere-drag', onDrag);
    host.addEventListener('atmosphere-reset', onReset);
    window.addEventListener('rate-study-energy', onEnergy);
    host.addEventListener('pointermove', onPointerMove);
    host.addEventListener('pointerleave', onPointerLeave);
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      host.removeEventListener('atmosphere-drag', onDrag);
      host.removeEventListener('atmosphere-reset', onReset);
      window.removeEventListener('rate-study-energy', onEnergy);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      worker?.terminate();
      renderer?.dispose();
      canvas?.remove();
    };
  }, []);

  const dispatch = (type: string, detail?: { dx: number; dy: number }) => {
    const event = detail ? new CustomEvent(type, { detail }) : new Event(type);
    hostRef.current?.dispatchEvent(event);
  };
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMoveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY };
    dispatch('atmosphere-drag', { dx, dy });
  };
  const reset = () => {
    drag.current = null;
    dispatch('atmosphere-reset');
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Home') { event.preventDefault(); reset(); }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const dx = event.key === 'ArrowLeft' ? -32 : event.key === 'ArrowRight' ? 32 : 0;
      const dy = event.key === 'ArrowUp' ? -24 : event.key === 'ArrowDown' ? 24 : 0;
      dispatch('atmosphere-drag', { dx, dy });
    }
  };

  const webgl = backend !== 'svg';
  return <figure className="atmosphere" aria-label="Atmosphere, a study in fluid metal">
    <div ref={hostRef} className="atmosphere-frame" data-webgl={webgl} data-renderer={backend} onPointerDown={onPointerDown} onPointerMove={onPointerMoveDrag} onPointerUp={()=>{drag.current=null}} onPointerCancel={reset} onKeyDown={onKeyDown} tabIndex={webgl?0:-1} role="img" aria-label={webgl ? 'Interactive folded metal sculpture. Drag or use arrow keys to turn; press Home to reset.' : 'A folded copper and silver ribbon etched with flowing contour lines.'}>
      <FallbackArtwork />
      <span className="atmosphere-index" aria-hidden="true">STUDY / Cu</span>
    </div>
    <figcaption className="atmosphere-caption"><span>FIG. 01</span><span>Fluid metal · 2026</span>{webgl && <span className="atmosphere-hint">DRAG TO TURN <kbd>HOME</kbd> RESET</span>}</figcaption>
  </figure>;
}

