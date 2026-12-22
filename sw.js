/* Service Worker: بيخلي التطبيق يفتح حتى لو النت ضعيف أو مقطوع.
   - صفحات التطبيق نفسها: بنجيبها من النت الأول (عشان التحديثات توصل)، ولو فشل بنفتح آخر نسخة محفوظة.
   - بيانات المرضى والمرورات (جوجل شيت): مش بنتدخل فيها خالص، الصفحات بتتولاها بنفسها. */
const CACHE = 'sidnawi-pwa-v2';
const PRECACHE = [
  './', 'managers.html', 'MEpics/Picture1.png',
  'icons/managers-192.png', 'icons/managers-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(PRECACHE.map(u => c.add(u))))   // لو ملف ناقص ما يفشلش التثبيت كله
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([
      fetch(req, { cache: 'no-cache' }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))
    ]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    return hit || Response.error();
  }
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // جوجل والخطوط: مش بنتدخل
  if (/round-sheet\.html$/.test(url.pathname)) return;                       // صفحة مرور الأطباء مش جزء من التطبيق
  e.respondWith(networkFirst(req));
});
