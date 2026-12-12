const root = document.querySelector('#civic-advent');
const stages = [...document.querySelectorAll('.pack-stage')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

if (stages.length) {
  let enabled = true;
  const updateMotion = () => {
    enabled = root?.getAttribute('data-motion') !== 'off' && !reduceMotion.matches;
    if (!enabled) stages.forEach(stage => {
      stage.style.removeProperty('--pack-x');
      stage.style.removeProperty('--pack-y');
    });
  };
  const observer = root && new MutationObserver(updateMotion);
  observer?.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', updateMotion);
  else reduceMotion.addListener?.(updateMotion);
  updateMotion();

  for (const stage of stages) {
    const pull = stage.querySelector('button[data-pull-pack]');
    if (!pull) continue;
    const unwrap = () => {
      const next = document.querySelector('#civic-advent .unwrap-next:not(:disabled)');
      if (!next) return;
      const keyboardFocused = document.activeElement === pull;
      const dialog = document.querySelector('#civic-advent dialog');
      dialog?.addEventListener('close', () => {
        if (keyboardFocused && pull.isConnected) pull.focus({ preventScroll: true });
      }, { once: true });
      next.click();
    };
    let pointer = null;
    let dragged = false;
    pull.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch') return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      dragged = false;
    }, { passive: true });
    pull.addEventListener('pointermove', event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 12) dragged = true;
    }, { passive: true });
    pull.addEventListener('pointerup', event => {
      if (pointer?.id === event.pointerId && dragged) event.preventDefault();
      pointer = null;
    });
    pull.addEventListener('pointercancel', () => { pointer = null; });
    pull.addEventListener('click', event => {
      if (dragged) { event.preventDefault(); dragged = false; return; }
      unwrap();
    });
    pull.setAttribute('aria-label', 'Tap to unwrap a Winter Drop card');
  }

  if ('PointerEvent' in window && window.CSS?.supports?.('--pack-x: 0')) {
    for (const stage of stages) {
      let targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = 0;
      const settle = () => {
        raf = 0;
        currentX += (targetX - currentX) * .16;
        currentY += (targetY - currentY) * .16;
        stage.style.setProperty('--pack-x', String(currentX));
        stage.style.setProperty('--pack-y', String(currentY));
        if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > .002) raf = requestAnimationFrame(settle);
      };
      const aim = (x, y) => {
        targetX = x; targetY = y;
        if (!raf && enabled) raf = requestAnimationFrame(settle);
      };
      stage.addEventListener('pointermove', event => {
        if (!enabled || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
        const bounds = stage.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        aim(Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1)), Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1)));
      }, { passive: true });
      stage.addEventListener('pointerleave', () => aim(0, 0), { passive: true });
    }
  }
}

