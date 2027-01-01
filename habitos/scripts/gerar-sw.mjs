// Escreve out/sw.js com todos os ficheiros do site, para a app abrir sem internet.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const OUT = join(import.meta.dirname, '..', 'out');
const ficheiros = readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.endsWith('.txt') && !f.name.endsWith('.map'))
  .map((f) => join(f.parentPath, f.name))
  .sort();
const hash = createHash('sha256');
for (const f of ficheiros) hash.update(relative(OUT, f)).update(readFileSync(f));
const urls = ficheiros
  .map((f) => `/${relative(OUT, f).split(sep).join('/')}`)
  .filter((u) => !/^\/(404|_not-found)/.test(u))
  .map((u) => (u === '/index.html' ? '/' : u));

writeFileSync(
  join(OUT, 'sw.js'),
  `const CACHE = 'habitos-${hash.digest('hex').slice(0, 12)}';
const URLS = ${JSON.stringify(urls)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(URLS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('habitos-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(pedido, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)));
});
`,
);
console.log(`sw.js: ${urls.length} ficheiros`);
