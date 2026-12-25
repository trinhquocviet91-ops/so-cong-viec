// Lưu sẵn app trong máy để mở được khi không có mạng.
// Đổi số phiên bản khi sửa app để máy tải bản mới.
const CACHE = 'so-cong-viec-v14';
const CORE = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const put = (req, res) => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Có mạng: lấy bản mới nhất (chờ tối đa 4 giây). Không có mạng: dùng bản đã lưu.
    const cached = () => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./index.html'));
    const net = fetch(req).then(res => res.ok ? put(req, res) : res);
    const slow = new Promise(r => setTimeout(r, 4000)).then(cached);
    e.respondWith(Promise.race([net.catch(cached), slow.then(r => r || net)]));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res))));
  }
});
