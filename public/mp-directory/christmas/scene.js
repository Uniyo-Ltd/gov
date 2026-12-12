const root = document.querySelector('#advent');
const winter = root?.querySelector('#winter');
if (root && winter && !winter.dataset.sceneReady) {
  winter.dataset.sceneReady = 'true';
  const asset = name => new URL(name, import.meta.url).href;
  const palace = document.createElement('img');
  palace.className = 'winter-palace';
  palace.src = asset('palace.webp');
  palace.alt = '';
  palace.draggable = false;
  const fox = document.createElement('img');
  fox.className = 'winter-fox';
  fox.src = asset('fox.webp');
  fox.alt = '';
  fox.draggable = false;
  const owl = document.createElement('img');
  owl.className = 'winter-owl';
  owl.src = asset('owl.webp');
  owl.alt = '';
  owl.draggable = false;
  const snow = document.createElement('canvas');
  snow.className = 'winter-snow';
  snow.setAttribute('aria-hidden', 'true');
  const puff = document.createElement('span');
  puff.className = 'winter-puff';
  puff.setAttribute('aria-hidden', 'true');
  winter.append(palace, fox, owl, snow, puff);

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 759px), (orientation: portrait)');
  const context = snow.getContext('2d');
  let width = 0, height = 0, dpr = 1, frame = 0, last = 0;
  let flakes = [], pointer = { x: -1000, y: -1000, active: false }, hopTimer, owlTimer, lastHoverHop = 0, lastOwlTilt = 0;
  const paused = () => document.hidden || !!root.querySelector('dialog[open]') || reduceMotion.matches;
  const resize = () => {
    const box = snow.getBoundingClientRect();
    width = box.width; height = box.height; dpr = Math.min(devicePixelRatio || 1, 1.5);
    snow.width = Math.round(width * dpr); snow.height = Math.round(height * dpr);
    context?.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: Math.min(100, Math.round(width * height / 14000)) }, () => ({
      x: Math.random() * width, y: Math.random() * height, r: .7 + Math.random() * 2,
      speed: 14 + Math.random() * 30, sway: Math.random() * 1.4 - .7, phase: Math.random() * 7
    }));
  };
  const animate = time => {
    frame = 0;
    if (paused() || !context || !width || !height) return;
    const dt = Math.min((time - (last || time)) / 1000, .04); last = time;
    context.clearRect(0, 0, width, height);
    context.fillStyle = 'rgba(240,248,255,.8)';
    for (const flake of flakes) {
      flake.phase += dt;
      flake.y += flake.speed * dt;
      flake.x += (flake.sway + Math.sin(flake.phase) * 5) * dt;
      const dx = flake.x - pointer.x, dy = flake.y - pointer.y;
      if (pointer.active && dx * dx + dy * dy < 10000) { flake.x += Math.sign(dx || 1) * 24 * dt; flake.y -= 16 * dt; }
      if (flake.y > height + 4) { flake.y = -4; flake.x = Math.random() * width; }
      if (flake.x < -4) flake.x = width + 4; else if (flake.x > width + 4) flake.x = -4;
      context.globalAlpha = .6;
      context.beginPath(); context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 1;
    frame = requestAnimationFrame(animate);
  };
  const wake = () => { if (!paused() && !frame) frame = requestAnimationFrame(animate); else if (paused() && frame) { cancelAnimationFrame(frame); frame = 0; last = 0; } };
  const track = event => {
    const bounds = snow.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left; pointer.y = event.clientY - bounds.top; pointer.active = event.pointerType === 'mouse';
    if (!reduceMotion.matches) {
      winter.style.setProperty('--parallax-x', `${(pointer.x / Math.max(width, 1) - .5) * -10}px`);
      winter.style.setProperty('--parallax-y', `${(pointer.y / Math.max(height, 1) - .5) * -7}px`);
      if (pointer.active && Math.random() < .22) {
        for (let i = 0; i < 3; i++) flakes.push({
          x: pointer.x + (Math.random() - .5) * 36, y: pointer.y + (Math.random() - .5) * 24,
          r: .8 + Math.random() * 1.8, speed: 18 + Math.random() * 24,
          sway: Math.random() * 1.4 - .7, phase: Math.random() * 7
        });
        if (flakes.length > 140) flakes.splice(0, flakes.length - 140);
      }
      if (pointer.active) reactNear(pointer.x, pointer.y);
    }
    wake();
  };
  const hop = () => {
    if (reduceMotion.matches) return;
    fox.classList.remove('fox-hop');
    puff.classList.remove('puff-pop');
    void fox.offsetWidth;
    fox.classList.add('fox-hop');
    puff.classList.add('puff-pop');
    clearTimeout(hopTimer);
    hopTimer = setTimeout(() => { fox.classList.remove('fox-hop'); puff.classList.remove('puff-pop'); }, 850);
  };
  const happyTilt = () => {
    if (reduceMotion.matches) return;
    owl.classList.remove('owl-happy');
    void owl.offsetWidth;
    owl.classList.add('owl-happy');
    clearTimeout(owlTimer);
    owlTimer = setTimeout(() => owl.classList.remove('owl-happy'), 600);
  };
  const near = (element, x, y, padding = 28) => {
    const rect = element.getBoundingClientRect();
    return x >= rect.left - padding && x <= rect.right + padding && y >= rect.top - padding && y <= rect.bottom + padding;
  };
  const reactNear = (x, y) => {
    const now = performance.now();
    if (near(fox, x, y) && now - lastHoverHop > 1800) { lastHoverHop = now; hop(); }
    if (near(owl, x, y) && now - lastOwlTilt > 1800) { lastOwlTilt = now; happyTilt(); }
  };
  document.addEventListener('pointermove', track, { passive: true });
  document.addEventListener('pointerdown', event => {
    const bounds = snow.getBoundingClientRect();
    reactNear(event.clientX - bounds.left, event.clientY - bounds.top);
  }, { passive: true });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) pointer.active = false; }, { passive: true });
  const observer = new MutationObserver(wake);
  observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', wake);
  reduceMotion.addEventListener?.('change', wake);
  window.addEventListener('resize', () => { resize(); wake(); }, { passive: true });
  narrow.addEventListener?.('change', () => winter.classList.toggle('winter-narrow', narrow.matches));
  winter.classList.toggle('winter-narrow', narrow.matches);
  resize(); wake();
}
