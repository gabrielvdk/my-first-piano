// Copies the web app into a checkout of the adiso-site repo, where adiso.nl serves it at /notebynote/app/.
// Usage: node web/publish.mjs ../adiso-site   (then commit and push adiso-site)
//
// Every published file gets a version in its URL (style.css?v=…, './music.js?v=…'), so a browser that still
// has yesterday's files cached never mixes them with today's page.
import { cp, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = process.argv[2];
if (!site) { console.error('Usage: node web/publish.mjs <path to adiso-site>'); process.exit(1); }
const src = fileURLToPath(new URL('.', import.meta.url));
const dest = join(resolve(site), 'notebynote', 'app');
const skip = new Set(['music.test.mjs', 'serve.mjs', 'publish.mjs']);
const v = Date.now().toString(36);

await rm(dest, { recursive: true, force: true });
for (const name of await readdir(src)) {
  if (skip.has(name)) continue;
  const to = join(dest, name);
  await cp(join(src, name), to, { recursive: true });
  if (name.endsWith('.js')) {
    const js = await readFile(to, 'utf8');
    await writeFile(to, js.replace(/(from\s+|import\()(['"])(\.\/[\w-]+\.js)\2/g, `$1$2$3?v=${v}$2`));
  } else if (name === 'index.html') {
    const html = await readFile(to, 'utf8');
    await writeFile(to, html.replace(/(href|src)="(style\.css|app\.js)"/g, `$1="$2?v=${v}"`));
  }
}
console.log(`Copied the app to ${dest} (version ${v})`);
