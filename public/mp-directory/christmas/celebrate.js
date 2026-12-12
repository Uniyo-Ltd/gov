const active = new WeakMap();

export function celebrate(dialog, day = 1) {
  active.get(dialog)?.();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none', zIndex: '3' });
  dialog.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }

  let raf = 0, timer = 0, ended = false, width = 0, height = 0;
  const bounds = () => {
    const rect = dialog.getBoundingClientRect();
    width = innerWidth; height = innerHeight;
    Object.assign(canvas.style, { left: `${-rect.left}px`, top: `${-rect.top}px`, width: `${width}px`, height: `${height}px` });
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const colors = ['#f7d36b', '#e55466', '#55d6a0', '#fff0bb'];
  const sparks = [];
  const rand = (min, max) => min + Math.random() * (max - min);
  bounds();
  const card = dialog.getBoundingClientRect();
  const dayIndex = (Math.max(1, Number(day) || 1) - 1) % colors.length;
  const launches = [
    { x: card.left > 105 ? card.left * .65 : width * .16, y: card.left > 105 ? card.top + 65 : Math.max(18, card.top * .6), start: 60, color: colors[dayIndex] },
    { x: card.left > 105 ? width - card.left * .65 : width * .84, y: card.left > 105 ? card.top + 65 : Math.max(18, card.top * .6), start: 245, color: colors[(dayIndex + 1) % colors.length] },
    { x: width / 2, y: Math.max(12, card.top * .48), start: 590, color: colors[(dayIndex + 2) % colors.length] }
  ].map(item => ({ ...item, x: Math.max(18, Math.min(width - 18, item.x)), y: Math.max(18, Math.min(height - 18, item.y)) }));
  const flakes = Array.from({ length: 16 }, (_, i) => ({ x: (i + .5) * width / 16, y: rand(18, Math.max(19, height * .7)), phase: rand(0, Math.PI * 2) }));
  const launchAt = performance.now();
  const cleanup = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    removeEventListener('resize', resize);
    dialog.removeEventListener('close', close);
    canvas.remove();
    if (active.get(dialog) === cleanup) active.delete(dialog);
  };
  const resize = () => { if (!ended) cleanup(); };
  const close = () => { if (!dialog.open) cleanup(); };
  active.set(dialog, cleanup);
  addEventListener('resize', resize);
  dialog.addEventListener('close', close);

  const burst = (x, y, color, now) => {
    for (let i = 0; i < 32; i++) {
      const angle = i / 32 * Math.PI * 2 + rand(-.04, .04);
      for (const ring of [1, 2]) {
        const speed = rand(ring === 1 ? 72 : 132, ring === 1 ? 132 : 205);
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, born: now, life: rand(720, 1040), color, size: rand(1.1, 2.3), star: Math.random() < .16 });
      }
    }
  };

  const draw = now => {
    if (ended) return;
    if (!canvas.isConnected || !dialog.open) { cleanup(); return; }
    const elapsed = now - launchAt;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.rect(card.left + 19, card.top + 19, card.width - 38, card.height - 38);
    ctx.clip('evenodd');

    for (const launch of launches) {
      const t = Math.max(0, Math.min(1, (elapsed - launch.start) / 360));
      if (elapsed >= launch.start && !launch.done && t < 1) {
        const x = launch.x + (launch.x - width / 2) * .025 * t;
        const y = height + 12 + (launch.y - height - 12) * t;
        const tail = ctx.createLinearGradient(x, y + 34, x, y);
        tail.addColorStop(0, `${launch.color}00`); tail.addColorStop(1, `${launch.color}dd`);
        ctx.strokeStyle = tail; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x, y); ctx.stroke();
        ctx.shadowColor = launch.color; ctx.shadowBlur = 18; ctx.fillStyle = '#fff8df';
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      }
      if (elapsed >= launch.start + 360 && !launch.done) {
        launch.done = true;
        const glow = ctx.createRadialGradient(launch.x, launch.y, 0, launch.x, launch.y, 32);
        glow.addColorStop(0, '#fff7d8bb'); glow.addColorStop(1, `${launch.color}00`);
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(launch.x, launch.y, 32, 0, Math.PI * 2); ctx.fill();
        burst(launch.x, launch.y, launch.color, now);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i], age = now - p.born;
      if (age >= p.life) { sparks.splice(i, 1); continue; }
      const seconds = age / 1000, drag = (1 - Math.exp(-2.15 * seconds)) / 2.15;
      const gravity = .5 * 62 * seconds * seconds;
      const x = p.x + p.vx * drag, y = p.y + p.vy * drag + gravity;
      const alpha = Math.min(1, (p.life - age) / 230) * Math.min(1, age / 55);
      const tail = ctx.createLinearGradient(x - p.vx * .075, y - p.vy * .075, x, y);
      tail.addColorStop(0, `${p.color}00`); tail.addColorStop(1, p.color);
      ctx.globalAlpha = alpha * .72; ctx.strokeStyle = tail; ctx.lineWidth = p.size * 1.4;
      ctx.beginPath(); ctx.moveTo(x - p.vx * .075, y - p.vy * .075); ctx.lineTo(x, y); ctx.stroke();
      ctx.globalAlpha = alpha; ctx.fillStyle = '#fff3c5'; ctx.shadowColor = p.color; ctx.shadowBlur = 10;
      if (p.star) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(age / 270); ctx.beginPath();
        ctx.moveTo(0, -p.size * 2.5); ctx.lineTo(p.size * .55, 0); ctx.lineTo(0, p.size * 2.5); ctx.lineTo(-p.size * .55, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      } else { ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill(); }
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    for (const f of flakes) {
      const alpha = Math.min(.7, (2100 - elapsed) / 300) * (.42 + .38 * (1 + Math.sin(now / 340 + f.phase)) / 2);
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha; ctx.strokeStyle = '#fff4d4'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(f.x - 3, f.y); ctx.lineTo(f.x + 3, f.y); ctx.moveTo(f.x, f.y - 3); ctx.lineTo(f.x, f.y + 3);
      ctx.moveTo(f.x - 2, f.y - 2); ctx.lineTo(f.x + 2, f.y + 2); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (elapsed < 2100 || sparks.length) raf = requestAnimationFrame(draw);
    else cleanup();
  };
  timer = setTimeout(cleanup, 2400);
  raf = requestAnimationFrame(draw);
}
