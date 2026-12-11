import { createAtmosphereRenderer, type AtmosphereFrame, type AtmosphereRenderer } from './atmosphere-renderer';

type WorkerMessage = { type: 'init'; canvas: OffscreenCanvas } | { type: 'resize'; width: number; height: number; dpr: number } | { type: 'render'; frame: AtmosphereFrame };
type WorkerScope = { onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null; postMessage(message: unknown): void };
const scope = globalThis as unknown as WorkerScope;
let renderer: AtmosphereRenderer | undefined;
scope.onmessage = (event) => {
  const message = event.data;
  try {
    if (message.type === 'init') {
      renderer = createAtmosphereRenderer(message.canvas);
      scope.postMessage({ type: 'ready' });
    } else if (message.type === 'resize' && renderer) {
      renderer.resize(message.width, message.height, message.dpr);
    } else if (message.type === 'render' && renderer) {
      renderer.render(message.frame);
      scope.postMessage({ type: 'rendered' });
    }
  } catch (error) {
    renderer?.dispose();
    renderer = undefined;
    scope.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
