'use strict';
// Only a single installation of the game, including deployments under /tishina/.
const root = new URL(self.registration.scope);
const prefix = 'tishina-assets:' + encodeURIComponent(root.pathname) + ':';
const cacheName = prefix + 'v1'; // Pages appends the deployed asset revision.
const outstanding = new Set();
let paused = false;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

function local(url) {
  return url.origin === root.origin && url.pathname.startsWith(root.pathname);
}
function isAsset(path) {
  return /^(res\/|garages\/(assets|vendor)\/|music\/|editor\/assets\/)/.test(path)
    && /\.(?:png|webp|jpe?g|avif|gif|svg|hdr|ktx2|bin|glb|gltf|fbx|obj|mtl|ogg|mp3|wav|m4a|woff2?)$/i.test(path)
    || path === 'real/data.json' || path === 'editor/catalog.json';
}
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || !local(url) || req.headers.has('authorization')) return;
  const path = url.pathname.slice(root.pathname.length);
  const asset = isAsset(path);
  // Do not pin HTML or code. Range responses are not complete audio files.
  if (!asset && !/^(?:[\w-]+\.html|garages\/index\.html|(?:res|editor|garages)\/.+\.(?:js|css))$/.test(path) && path !== '') return;
  const network = () => fetch(req, { cache: 'no-store' });
  if (!asset || paused || req.headers.has('range') || req.cache === 'no-store') {
    event.respondWith(network());
    return;
  }
  let write;
  const result = (async () => {
    let store;
    try {
      store = await caches.open(cacheName);
      if (req.cache !== 'reload' && req.cache !== 'no-cache') {
        const hit = await store.match(req);
        if (hit) return hit;
      }
    } catch { /* Storage restrictions must not prevent playing. */ }
    const response = await network();
    if (store && !paused && response.status === 200 && !response.redirected &&
        !/no-store|private/i.test(response.headers.get('Cache-Control') || '')) {
      write = store.put(req, response.clone()).catch(() => {});
    }
    return response;
  })();
  const task = result.then(() => write, () => {});
  outstanding.add(task);
  event.waitUntil(task.finally(() => outstanding.delete(task)));
  event.respondWith(result);
});

// Drain unfinished writes before deletion. Other open game tabs can immediately
// recreate a save, so ask the player to close them instead of closing them here.
self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || event.data !== 'clear-game-cache' || !event.source ||
      new URL(event.source.url).pathname !== root.pathname + 'storage.html') return;
  event.waitUntil((async () => {
    try {
      const tabs = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      if (tabs.some(tab => tab.id !== event.source.id && local(new URL(tab.url)) && tab.frameType === 'top-level')) {
        port.postMessage('busy'); return;
      }
      paused = true;
      await Promise.allSettled([...outstanding]);
      for (const k of await caches.keys()) if (k.startsWith(prefix)) await caches.delete(k);
      port.postMessage('ok');
    } catch { port.postMessage('failed'); }
    finally { paused = false; }
  })());
});
