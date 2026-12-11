import { buildSync } from 'esbuild';
import { fileURLToPath } from 'node:url';

// Workers have their own JS global; keep Three and its bootstrap in one worker bundle.
const path = relative => fileURLToPath(new URL(relative, import.meta.url));
buildSync({entryPoints:[path('../src/rate-study/atmosphere.worker.ts')],outfile:path('./public/atmosphere-worker.js'),bundle:true,minify:true,format:'esm',target:'es2020'});
export default {output:'export',basePath:'/rate-study',trailingSlash:true,experimental:{externalDir:true,cpus:2},poweredByHeader:false};
