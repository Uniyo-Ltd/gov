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
    pull?.addEventListener('click', () => {
      const unwrap = document.querySelector('#civic-advent .unwrap-next:not(:disabled)');
      if (!unwrap) return;
      const dialog = document.querySelector('#civic-advent dialog');
      const keyboardFocused = document.activeElement === pull;
      let navigatingToResults = false;
      const trackResults = event => {
        if (event.target.closest?.('.impact-results')) navigatingToResults = true;
      };
      dialog?.addEventListener('click', trackResults, true);
      dialog?.addEventListener('close', () => {
        dialog.removeEventListener('click', trackResults, true);
        if (keyboardFocused && !navigatingToResults && document.activeElement === unwrap && pull.isConnected) pull.focus({ preventScroll: true });
      }, { once: true });
      unwrap.click();
    });
  }

  if ('PointerEvent' in window && window.CSS?.supports?.('--pack-x: 0')) {
    for (const stage of stages) {
      stage.addEventListener('pointermove', event => {
        if (!enabled || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
        const bounds = stage.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const x = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
        const y = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1));
        stage.style.setProperty('--pack-x', String(x));
        stage.style.setProperty('--pack-y', String(y));
      }, { passive: true });
      stage.addEventListener('pointerleave', () => {
        stage.style.setProperty('--pack-x', '0');
        stage.style.setProperty('--pack-y', '0');
      }, { passive: true });
    }
  }
}
