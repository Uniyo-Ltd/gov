import { fileURLToPath } from 'node:url';
export default {content:[fileURLToPath(new URL('../src/rate-study/**/*.{tsx,ts}',import.meta.url))],corePlugins:{preflight:false},theme:{extend:{colors:{ink:'#0B0B0D',paper:'#F4F3EF',copper:'#D88B64'}}}};
