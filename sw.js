// เก็บตัวหน้าเว็บไว้ในเครื่อง เปิดได้ทันที แล้วตรวจเวอร์ชันใหม่เบื้องหลัง (ไม่เก็บข้อมูลงานที่นี่)
var C = 'fm30-page-1', ROOT = new URL('./', self.location).href;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll([ROOT, ROOT + 'logo.png', ROOT + 'seal.png', ROOT + 'fm30-04-p2.svg'].map(function (u) { return new Request(u, { cache: 'no-cache' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (all) { return Promise.all(all.filter(function (k) { return k.indexOf('fm30-page-') === 0 && k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function update(c, old) {
  return fetch(new Request(ROOT, { cache: 'no-cache' })).then(function (r) {
    if (!r.ok) return r;
    var copy = r.clone(), text = r.clone().text();
    return Promise.all([text, old ? old.text() : null]).then(function (t) {
      if (t[0] === t[1]) return r;
      return c.put(ROOT, copy).then(function () {
        if (old) return self.clients.matchAll({ type: 'window' }).then(function (w) { w.forEach(function (x) { x.postMessage('fm30-new'); }); });
      }).then(function () { return r; });
    });
  });
}
self.addEventListener('fetch', function (e) {
  var q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (q.mode === 'navigate') {
    if (u.origin + u.pathname !== ROOT && !/\/index\.html$/i.test(u.pathname)) return;
    e.respondWith(caches.open(C).then(function (c) {
      return c.match(ROOT).then(function (hit) {
        if (!hit) return update(c, null);
        var old = hit.clone();
        // รอให้หน้าเปิดเสร็จก่อน แล้วค่อยตรวจเวอร์ชันใหม่
        e.waitUntil(new Promise(function (ok) { setTimeout(ok, 2000); }).then(function () { return update(c, old); }).catch(function () {}));
        return hit;
      });
    }));
  } else if (u.href === ROOT + 'logo.png' || u.href === ROOT + 'seal.png' || u.href === ROOT + 'fm30-04-p2.svg' || u.href === ROOT + 'card-elec.webp' || u.href === ROOT + 'card-water.webp' || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(C).then(function (c) {
      return c.match(q).then(function (hit) { return hit || fetch(q).then(function (r) { if (r.ok) c.put(q, r.clone()); return r; }); });
    }));
  }
});
