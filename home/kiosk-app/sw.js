// 엠베스트 등하원 키오스크 — 화면 파일만 기억 (학생 정보·기록은 기억하지 않음)
// 화면을 고치면 아래 버전을 올려 주세요 → 태블릿이 다음 실행 때 새 화면으로 바뀜
var C = 'kiosk-2026-12-02j';
var FILES = ['/', '/app.webmanifest', '/icon.svg', '/snd/in.mp3', '/snd/out.mp3', '/snd/err.mp3', '/snd/key.mp3'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('kiosk-') === 0 && k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var key = (u.pathname === '/index.html' || e.request.mode === 'navigate') ? '/' : u.pathname;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); }
    return r;
  }).catch(function () { return caches.match(key); }));
});
