import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, cp, rm, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

// Publish the public demo, never the private repository or the Next.js dev server.
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(process.argv[2] ?? join(root, 'out'));
const compiled = await mkdtemp(join(root, 'node_modules/.commons-build-'));
try {
  execFileSync('cargo',['run','--locked','--quiet','--manifest-path','tools/advent/Cargo.toml','--bin','commons-advent'],{cwd:root,stdio:'inherit'});
  execFileSync('sh',['tools/advent/build-search.sh'],{cwd:root,stdio:'inherit'});
  await writeFile(join(compiled, 'package.json'), '{"type":"commonjs"}');
  execFileSync(join(root,'node_modules/.bin/tsc'), ['--strict','--skipLibCheck','--target','es2020','--module','commonjs','--jsx','react-jsx','--esModuleInterop','--resolveJsonModule','--outDir',compiled,'src/app/page.tsx'], {cwd:root,stdio:'inherit'});
  const page = createRequire(import.meta.url)(join(compiled,'app/page.js'));
  const {title,description}=page.metadata;
  const homeBody = renderToStaticMarkup(await page.default({}));
  const checkerBody = renderToStaticMarkup(await page.default({searchParams: Promise.resolve({check:'1'})}));
  // Vercel serves the bundled function. Plain static hosts run the local evidence engine.
  const agentConfig = `<script>if(location.hostname.endsWith(".vercel.app"))window.CIVIC_AGENT_ENDPOINT="/api/ask"</script>`;
  const shell = (body, {checker=false}={}) => {
    const pageTitle = checker ? 'Ask Westminster' : title;
    const checkerAssets = checker ? `<link rel="stylesheet" href="./mp-directory/sprint-tokens.css">${agentConfig}` : '';
    const analytics = '<script defer src="./mp-directory/vercel-analytics.js"></script>';
    return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#071326"><title>${pageTitle}</title><meta name="description" content="${description}"><meta property="og:type" content="website"><meta property="og:title" content="${pageTitle}"><meta property="og:description" content="${description}"><meta name="twitter:card" content="summary"><link rel="icon" href="./mp-directory/art/civic-mark.svg" type="image/svg+xml">${checkerAssets}${analytics}</head><body>${body}</body></html>`;
  };
  const html = shell(homeBody);
  const checkerHtml = shell(checkerBody, {checker:true});
  await mkdir(out, {recursive:true});
  await mkdir(join(out, 'demo'), {recursive:true});
  for (const file of ['index.html', 'scan.png', 'phone.png']) {
    await cp(join(root, 'demo', file), join(out, 'demo', file));
  }
  const dataDir = join(root,'public/mp-directory');
  const {members} = JSON.parse(await readFile(join(dataDir,'members.json'),'utf8'));
  const byId = new Map(members.map(m=>[m.id,m]));
  const scored = JSON.parse(await readFile(join(root,'src/parliament/impactCases.json'),'utf8'));
  for (const row of scored) {
    const member = byId.get(row.id);
    if (!member || member.seat!==row.seat || !row.cases.length) throw Error(`Unmatched impact case: ${row.name}`);
    row.credit = member.credit || null;
  }
  await writeFile(join(dataDir,'scored-cases.json'),JSON.stringify(scored));
  for (const dir of ['commons-portraits','mp-directory']) await cp(join(root,'public',dir),join(out,dir),{recursive:true});
  await writeFile(join(out,'index.html'),html);
  await writeFile(join(out,'checker.html'),checkerHtml);
  await build({
    entryPoints:[join(root,'agent/vercel/ask.mjs')],
    outfile:join(out,'api/ask.mjs'),
    bundle:true, platform:'node', target:'node22', format:'esm', minify:true,
  });
  console.log(`Built public site in ${out}`);
} finally {
  await rm(compiled,{recursive:true,force:true});
}
