'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './atmosphere.css';

const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
uniform float uTime;
uniform vec2 uPointer;
void main() {
  vUv = uv;
  vec3 p = position;
  float wave = sin(uv.x * 9.0 + uv.y * 5.2 + uTime * 0.18 + uPointer.x * 1.1);
  float swell = cos(uv.y * 11.0 - uv.x * 4.4 + uTime * 0.13 + uPointer.y);
  p.z += 0.105 * wave + 0.065 * swell;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewPosition = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}`;

const fragmentShader = `
precision highp float;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
uniform float uTime;
uniform vec2 uPointer;
uniform sampler2D uNoise;
float noise(vec2 p) { return texture2D(uNoise, p/64.).r; }
void main() {
  vec2 uv=vUv;
  float flow=noise(uv*vec2(8.,14.)+vec2(uTime*.035,-uTime*.022)+uPointer*.12);
  float bend=sin(uv.x*12.0+uv.y*7.0+flow*2.3+uPointer.x*.45)*.018;
  vec2 q=uv+vec2(bend,flow*.012);
  float field=noise(q*vec2(19.,31.)+flow*1.5);
  float contour=sin((q.y*40.0+q.x*15.0+field*3.1+noise(q*7.)*1.6)*6.28318);
  float etched=smoothstep(.38,.95,contour*.5+.5);
  vec3 n=normalize(vNormal);
  vec3 viewDir=normalize(vViewPosition);
  vec3 light=normalize(vec3(-.52,.65,1.1));
  float diffuse=max(dot(n,light),0.0);
  float rim=pow(1.0-max(dot(n,viewDir),0.0),2.2);
  float grain=(texture2D(uNoise,gl_FragCoord.xy/64.).r-.5)*.018;
  vec3 copper=vec3(.58,.27,.16), silver=vec3(.64,.65,.64), shadow=vec3(.065,.052,.05);
  float patina=smoothstep(.28,.76,noise(q*vec2(10.,17.)+flow*2.));
  vec3 base=mix(copper,silver,smoothstep(.15,.86,field*.65+uv.x*.36));
  base=mix(base,shadow,patina*.32);
  float relief=etched*.22;
  vec3 color=base*(.22+diffuse*.78+relief) + vec3(1.,.48,.27)*rim*.28;
  color+=vec3(.74,.39,.24)*etched*.18 + grain;
  gl_FragColor=vec4(color,1.0);
}`;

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgl, setWebgl] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch { return; }
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0B0D');
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 20);
    camera.position.z=6.5;
    const geometry = new THREE.TorusKnotGeometry(1.05, .29, 180, 20, 2, 3);
    const pixels=new Uint8Array(64*64*4);let seed=831;
    for(let i=0;i<pixels.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels[i]=pixels[i+1]=pixels[i+2]=seed>>>24;pixels[i+3]=255}
    const noiseMap=new THREE.DataTexture(pixels,64,64);noiseMap.wrapS=noiseMap.wrapT=THREE.RepeatWrapping;noiseMap.minFilter=noiseMap.magFilter=THREE.LinearFilter;noiseMap.needsUpdate=true;
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: { uNoise:{value:noiseMap},uTime: { value: 0 }, uPointer: { value: new THREE.Vector2() } },
      side: THREE.DoubleSide,
    });
    const sculpture = new THREE.Mesh(geometry, material);
    sculpture.rotation.set(.3, -.22, -.18);
    scene.add(sculpture);

    let width = 1, height = 1, frame = 0, visible = false;
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let targetX = 0, targetY = 0;
    let velocityX=0, velocityY=0;
    let lastTime=0,slowFrames=0;
    const resize = () => {
      const bounds = host.getBoundingClientRect();
      width = Math.max(1, bounds.width); height = Math.max(1, bounds.height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25,420/width));
      renderer.setSize(width, height, false);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      draw();
    };
    const animate = (now: number) => {
      frame = 0;
      const gap=now-lastTime;lastTime=now;
      slowFrames=gap>21&&gap<100?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>=8&&canvas.width>250){renderer.setPixelRatio(renderer.getPixelRatio()*.82);slowFrames=0}
      velocityX += (targetX - velocityX) * .045;
      velocityY += (targetY - velocityY) * .045;
      sculpture.rotation.y = -.22 + velocityX * .32 + Math.sin(now * .00012) * .035;
      sculpture.rotation.x = .3 + velocityY * .2;
      material.uniforms.uTime.value = now * .001;
      (material.uniforms.uPointer.value as THREE.Vector2).set(velocityX, velocityY);
      renderer.render(scene, camera);
      if (visible && !document.hidden && !reduced) frame = requestAnimationFrame(animate);
    };
    function draw() {
      if (visible && !document.hidden && !reduced) {
        if (!frame) frame = requestAnimationFrame(animate);
      } else {
        sculpture.rotation.y = -.22 + targetX * .32;
        sculpture.rotation.x = .3 + targetY * .2;
        (material.uniforms.uPointer.value as THREE.Vector2).set(targetX, targetY);
        renderer.render(scene, camera);
      }
    }
    const wake = () => draw();
    const onDrag = (event: Event) => {
      const { dx, dy } = (event as CustomEvent<{ dx: number; dy: number }>).detail;
      targetX = THREE.MathUtils.clamp(targetX + dx / width, -1, 1);
      targetY = THREE.MathUtils.clamp(targetY + dy / height, -1, 1);
      wake();
    };
    const onReset = () => { targetX = 0; targetY = 0; wake(); };
    const onPointerMove = (event: PointerEvent) => {
      if (drag.current) return;
      const bounds = host.getBoundingClientRect();
      targetX = THREE.MathUtils.clamp((event.clientX - bounds.left) / width * 2 - 1, -1, 1);
      targetY = THREE.MathUtils.clamp(1 - (event.clientY - bounds.top) / height * 2, -1, 1);
      wake();
    };
    const onPointerLeave = () => { targetX = 0; targetY = 0; wake(); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
    observer.observe(host);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => { reduced = media.matches; wake(); };
    const onVisibility = () => wake();
    canvas.addEventListener('atmosphere-drag', onDrag);
    canvas.addEventListener('atmosphere-reset', onReset);
    host.addEventListener('pointermove', onPointerMove);
    host.addEventListener('pointerleave', onPointerLeave);
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    resize();
    setWebgl(true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect(); resizeObserver.disconnect();
      canvas.removeEventListener('atmosphere-drag', onDrag);
      canvas.removeEventListener('atmosphere-reset', onReset);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose(); material.dispose(); noiseMap.dispose(); renderer.dispose();
    };
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMoveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY };
    canvasRef.current?.dispatchEvent(new CustomEvent('atmosphere-drag', { detail: { dx, dy } }));
  };
  const reset = () => {
    drag.current = null;
    canvasRef.current?.dispatchEvent(new Event('atmosphere-reset'));
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Home') { event.preventDefault(); reset(); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const dx = event.key === 'ArrowLeft' ? -32 : event.key === 'ArrowRight' ? 32 : 0;
      const dy = event.key === 'ArrowUp' ? -24 : event.key === 'ArrowDown' ? 24 : 0;
      canvasRef.current?.dispatchEvent(new CustomEvent('atmosphere-drag', { detail: { dx, dy } }));
    }
  };

  return <figure className="atmosphere" aria-label="Atmosphere, a study in fluid metal">
    <div ref={hostRef} className="atmosphere-frame" data-webgl={webgl} onPointerDown={onPointerDown} onPointerMove={onPointerMoveDrag} onPointerUp={()=>{drag.current=null}} onPointerCancel={reset} onKeyDown={onKeyDown} tabIndex={webgl?0:-1} role="img" aria-label={webgl ? 'Interactive folded metal sculpture. Drag or use arrow keys to turn; press Home to reset.' : 'A folded copper and silver ribbon etched with flowing contour lines.'}>
      <canvas ref={canvasRef} className="atmosphere-canvas" aria-hidden="true"/>
      <FallbackArtwork />
      <span className="atmosphere-index" aria-hidden="true">STUDY / Cu</span>
    </div>
    <figcaption className="atmosphere-caption"><span>FIG. 01</span><span>Fluid metal · 2026</span>{webgl && <span className="atmosphere-hint">DRAG TO TURN <kbd>HOME</kbd> RESET</span>}</figcaption>
  </figure>;
}
