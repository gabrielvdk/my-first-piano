// Copies the web app into a checkout of the adiso-site repo, where adiso.nl serves it at /notebynote/app/.
// Usage: node web/publish.mjs ../adiso-site   (then commit and push adiso-site)
import { cp, rm, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = process.argv[2];
if (!site) { console.error('Usage: node web/publish.mjs <path to adiso-site>'); process.exit(1); }
const src = fileURLToPath(new URL('.', import.meta.url));
const dest = join(resolve(site), 'notebynote', 'app');
const skip = new Set(['music.test.mjs', 'serve.mjs', 'publish.mjs']);

await rm(dest, { recursive: true, force: true });
for (const name of await readdir(src)) {
  if (!skip.has(name)) await cp(join(src, name), join(dest, name), { recursive: true });
}
console.log(`Copied the app to ${dest}`);
