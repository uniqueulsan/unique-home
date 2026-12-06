// 브링업 환불 계산기 — 인터넷이 없어도 열리도록 화면 파일만 기억 (회원 정보는 저장하지 않음)
// 화면을 고치면 아래 버전 숫자를 올려 주세요 → 설치된 앱이 다음 실행 때 새 화면으로 바뀜
var C = 'refund-2026-10-15b';
var FILES = ['/', '/app.webmanifest', '/sc/refund-192.png', '/sc/refund-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('refund-') === 0 && k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var key = (u.pathname === '/index.html' || e.request.mode === 'navigate') ? '/' : u.pathname;
  // 인터넷이 되면 새 화면, 안 되면 기억해 둔 화면
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); }
    return r;
  }).catch(function () { return caches.match(key); }));
});
