// Membuat folder dist/ yang siap diunggah, bisa dibuka offline.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

rmSync('dist', { recursive: true, force: true });
execSync('npx expo export --platform web', { stdio: 'inherit' });

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

// Sebagian hosting mengabaikan folder bernama node_modules, jadi diganti namanya.
renameSync('dist/assets/node_modules', 'dist/assets/vendor');
for (const f of walk('dist').filter((f) => /\.(js|json|html|css)$/.test(f))) {
  const text = readFileSync(f, 'utf8');
  if (text.includes('assets/node_modules')) writeFileSync(f, text.replaceAll('assets/node_modules', 'assets/vendor'));
}

const files = walk('dist').filter((f) => !f.endsWith('_redirects'));
const hash = createHash('sha1');
files.forEach((f) => hash.update(readFileSync(f)));
const urls = files.map((f) => encodeURI('/' + relative('dist', f).split('\\').join('/')));

writeFileSync('dist/sw.js', `const CACHE = 'jalanyuk-${hash.digest('hex').slice(0, 10)}';
const URLS = ${JSON.stringify(urls)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(URLS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const wanted = e.request.mode === 'navigate' ? '/index.html' : e.request;
  e.respondWith(caches.match(wanted, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
`);
console.log('dist/ siap:', files.length, 'file');
