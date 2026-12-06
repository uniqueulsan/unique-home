// 📚 교재 앱 (2026-10-14) — 교재 찾기·추천 · 결재 · 주문·배부 · 납부 문자 · 완료를 휴대폰 홈 화면에서 바로
//  주소: https://book.unique-home.pages.dev/  (deploy-home.yml 이 home/dist-book 을 Cloudflare Pages branch 'book' 으로)
//  화면은 새로 만들지 않고 통합 앱의 '교재 관리' 화면(reg/Billing Dashboard.html, ?page=billing)을 그대로 띄움.
//  강사앱(home/tapp.mjs)과 같은 방식: 앱이 PIN을 직접 받고(tappLogin) 로그인 열쇠를 12시간 기억,
//  통합 앱 화면은 &in=tapp 이면 로그인 열쇠를 이 앱에 알려 줌 (reg/Config.html '강사앱 연결' — ORIGINS 에 이 주소 포함)
import fs from 'fs';
import path from 'path';

export const BOOK_URL = 'https://book.unique-home.pages.dev/';

export function buildBookApp(ROOT, OUT) {
  const SC = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'shared', 'shortcuts.json'), 'utf8'));
  const DIR = path.join(ROOT, 'dist-book');
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIR, 'sc'), { recursive: true });
  const ver = new Date().toISOString().slice(0, 16);

  fs.writeFileSync(path.join(DIR, 'app.webmanifest'), JSON.stringify({
    id: '/', name: '유니크·엠베스트 교재 관리', short_name: '교재 관리', lang: 'ko',
    description: '교재 찾기·추천 · 원장 결재 · 주문·배부 · 교재비 납부 문자 · 완료와 유니크머니',
    start_url: '/?src=app', scope: '/', display: 'standalone', orientation: 'any',
    background_color: '#FAF7F1', theme_color: '#2B1F17',
    icons: [
      { src: '/sc/book-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/sc/book-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/sc/book-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    shortcuts: [
      { name: '유니크 교재', url: '/?acad=unique', icons: [{ src: '/sc/book-192.png', sizes: '192x192' }] },
      { name: '엠베스트 교재', url: '/?acad=mbest', icons: [{ src: '/sc/book-192.png', sizes: '192x192' }] }]
  }, null, 1));

  fs.writeFileSync(path.join(DIR, 'sw.js'), `// 교재 앱 껍데기 기억 (${ver}) — 학생 정보·교재비는 기억하지 않음
var C = 'book-${ver}';
var FILES = ['/', '/app.webmanifest', '/sc/book-192.png', '/sc/book-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('book-') === 0 && k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var key = u.pathname === '/index.html' ? '/' : u.pathname;
  if (FILES.indexOf(key) < 0) return;
  e.respondWith(new Promise(function (res) {
    var done = false;
    var t = setTimeout(function () { caches.match(key).then(function (r) { if (r && !done) { done = true; res(r); } }); }, 2500);
    fetch(e.request).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); }
      if (!done) { done = true; clearTimeout(t); res(r); }
    }).catch(function () { caches.match(key).then(function (r) { if (!done) { done = true; clearTimeout(t); res(r || Response.error()); } }); });
  }));
});
`);
  fs.writeFileSync(path.join(DIR, 'index.html'), PAGE({ exec: SC.exec }));
  for (const f of ['book-192.png', 'book-512.png']) fs.copyFileSync(path.join(OUT, 'sc', f), path.join(DIR, 'sc', f));
  fs.writeFileSync(path.join(DIR, '_headers'), '/*\n  Cache-Control: no-cache\n');

  // 홈페이지 쪽 /book/ 은 새 주소로 넘겨줌 (QR·안내문에 짧게 쓰기 좋게)
  fs.mkdirSync(path.join(OUT, 'book'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'book', 'index.html'), `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>교재 관리</title>
<script>location.replace('${BOOK_URL}' + location.search);</script></head><body style="font-family:sans-serif;padding:30px;text-align:center">교재 관리 앱으로 이동합니다… <a href="${BOOK_URL}">열기</a></body></html>`);
}

const PAGE = CFG => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>교재 관리 · 유니크영어 · 엠베스트유곡</title><meta name="robots" content="noindex">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/sc/book-192.png"><link rel="apple-touch-icon" href="/sc/book-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="교재 관리"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#2B1F17">
<style>
:root{--ink:#2B1F17;--sub:#6B5A4D;--line:#E9E0D3;--paper:#FAF7F1;--gold:#B8934A;--acad:#4B2E4F;--acad-soft:#F1EAF0;
  --top:52px;--sb:env(safe-area-inset-bottom,0px);--st:env(safe-area-inset-top,0px)}
body.m{--acad:#2E7D5B;--acad-soft:#E7F5EE}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;overflow:hidden;background:var(--paper);color:var(--ink);font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif}
button{font:inherit;color:inherit;cursor:pointer}
#top{position:fixed;left:0;right:0;top:0;height:calc(var(--top) + var(--st));padding:var(--st) 8px 0 10px;background:var(--ink);color:#fff;display:flex;align-items:center;gap:8px;z-index:20;border-bottom:3px solid var(--acad)}
#ttl{flex:1;min-width:0;font-weight:800;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ttl small{font-weight:600;font-size:12.5px;opacity:.8;margin-left:6px}
@media (max-width:400px){#ttl small{display:none}}
.ac{display:flex;background:rgba(255,255,255,.12);border-radius:10px;padding:3px;flex:0 0 auto}
.ac button{border:0;background:none;color:#fff;opacity:.8;font-weight:800;font-size:14px;padding:7px 11px;border-radius:8px;min-height:38px}
.ac button.on{background:#fff;opacity:1;color:var(--acad)}
.ib{border:0;background:rgba(255,255,255,.12);color:#fff;font-size:19px;width:40px;height:40px;border-radius:10px;flex:0 0 auto;display:flex;align-items:center;justify-content:center}
#view{position:fixed;left:0;right:0;top:calc(var(--top) + var(--st));bottom:0;background:#fff}
#view iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
#load{position:absolute;left:0;right:0;top:0;height:3px;z-index:5;display:none;overflow:hidden}
#load i{display:block;height:100%;width:40%;background:linear-gradient(90deg,var(--gold),var(--acad));animation:ld 1.1s ease-in-out infinite}
@keyframes ld{from{transform:translateX(-100%)}to{transform:translateX(260%)}}
#loadTxt{position:absolute;left:50%;top:38%;transform:translateX(-50%);display:none;z-index:4;background:rgba(43,31,23,.92);color:#fff;font-weight:700;font-size:15px;padding:11px 18px;border-radius:99px;white-space:nowrap}
#view.busy #load,#view.busy #loadTxt{display:block}
#sheet{position:fixed;inset:0;z-index:40;display:none;background:rgba(43,31,23,.45)}
#sheet.on{display:block}
#sheet .p{position:absolute;right:8px;top:calc(var(--top) + var(--st) + 6px);width:min(320px,calc(100% - 16px));background:#fff;border-radius:16px;box-shadow:0 18px 40px rgba(0,0,0,.25);padding:8px}
#sheet .who{padding:10px 12px 12px;border-bottom:1px solid var(--line);margin-bottom:6px;font-size:14px;line-height:1.5}
#sheet .p button{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;text-align:left;padding:13px 12px;border-radius:10px;font-size:15.5px;font-weight:700}
#sheet .p button small{display:block;font-weight:500;font-size:12.5px;color:var(--sub)}
#toast{position:fixed;left:50%;bottom:calc(var(--sb) + 20px);transform:translateX(-50%);background:rgba(43,31,23,.94);color:#fff;font-weight:700;font-size:14.5px;padding:11px 16px;border-radius:12px;z-index:50;display:none;max-width:calc(100% - 24px);text-align:center;line-height:1.45}
#install{position:fixed;left:10px;right:10px;bottom:calc(var(--sb) + 12px);z-index:30;background:#fff;border:2px solid var(--gold);border-radius:14px;padding:12px 14px;display:none;gap:10px;align-items:center;box-shadow:0 10px 26px rgba(0,0,0,.15);font-size:14.5px;line-height:1.45}
#install.on{display:flex} #install img{width:42px;height:42px;border-radius:10px;flex:0 0 auto} #install div{flex:1}
#install button{border:0;border-radius:10px;padding:10px 12px;font-weight:800;background:var(--ink);color:#fff;flex:0 0 auto}
#install .x{background:none;color:var(--sub);padding:10px 6px}
#help{position:fixed;inset:0;z-index:45;background:rgba(43,31,23,.5);display:none;align-items:center;justify-content:center;padding:16px}
#help.on{display:flex}
#help .c{background:#fff;border-radius:18px;max-width:460px;width:100%;max-height:100%;overflow:auto;padding:20px 18px;font-size:15px;line-height:1.65}
#help h2{margin:0 0 8px;font-size:19px} #help ol{margin:6px 0 0;padding-left:20px}
#help .ok{margin-top:14px;width:100%;border:0;border-radius:12px;padding:13px;font-weight:800;background:var(--ink);color:#fff;font-size:15.5px}
#pin{position:fixed;inset:0;z-index:35;background:var(--paper);display:none;flex-direction:column;align-items:center;justify-content:center;padding:calc(var(--st) + 16px) 16px calc(var(--sb) + 16px)}
#pin.on{display:flex}
#pin img{width:68px;height:68px;border-radius:16px}
#pin h1{font-size:21px;margin:12px 0 2px} #pin p{margin:0;color:var(--sub);font-size:14.5px}
#pin .dots{display:flex;gap:16px;margin:22px 0 8px}
#pin .dots i{width:16px;height:16px;border-radius:50%;border:2px solid var(--ink);display:block}
#pin .dots i.f{background:var(--ink)}
#pin .msg{min-height:22px;font-size:14.5px;font-weight:700;color:#B5573C;text-align:center}
#pin .pad{display:grid;grid-template-columns:repeat(3,76px);gap:12px;margin-top:10px}
#pin .pad button{height:68px;border-radius:18px;border:1px solid var(--line);background:#fff;font-size:26px;font-weight:700}
#pin .pad button:active{background:var(--acad-soft)}
#pin .pad button.s{font-size:15px;color:var(--sub);background:none;border:0}
#pin.wait .pad{opacity:.45;pointer-events:none}
</style></head>
<body>
<header id="top">
  <div id="ttl">📚 교재 관리</div>
  <div class="ac" role="group" aria-label="학원"><button type="button" data-a="unique">유니크</button><button type="button" data-a="mbest">엠베스트</button></div>
  <button type="button" class="ib" id="reload" title="새로고침" aria-label="새로고침">↻</button>
  <button type="button" class="ib" id="more" title="더 보기" aria-label="더 보기">⋯</button>
</header>
<main id="view"><div id="load"><i></i></div><div id="loadTxt">⏳ 교재 관리 여는 중…</div></main>
<div id="sheet"><div class="p">
  <div class="who" id="who"></div>
  <button type="button" data-do="install">📲 <span>홈 화면에 설치하기<small>아이콘을 누르면 바로 열려요</small></span></button>
  <button type="button" data-do="help">❓ <span>교재 관리 순서</span></button>
  <button type="button" data-do="logout">🔒 <span>로그아웃<small>여럿이 쓰는 기기는 끝나고 꼭</small></span></button>
</div></div>
<div id="install"><img src="/sc/book-192.png" alt=""><div><b>홈 화면에 교재 관리 설치</b><br><span id="instTxt"></span></div><button type="button" id="instGo">설치</button><button type="button" class="x" id="instX">닫기</button></div>
<div id="help"><div class="c">
  <h2>📚 교재 관리 순서</h2>
  <ol>
    <li><b>📝 찾기·요청</b> — 학생 고르기 → 🤖 추천 또는 YES24 검색 → 목표·계획 적고 요청</li>
    <li><b>✅ 결재</b> — 원장님이 승인 / 반려</li>
    <li><b>🛒 주문·배부</b> — 교재별로 묶인 [YES24 열기]로 주문 → [주문 완료 표시] → 책이 오면 [배부]<br><small>배부하면 장부에 교재비가 자동으로 들어가고 배부 안내 + 목표·계획 문자가 바로 만들어져요</small></li>
    <li><b>💰 납부</b> — 미납 확인 문자 · 납부확인 → 납부 확인 문자</li>
    <li><b>🏁 진행·완료</b> — 카드의 <b>✨ 학부모 안내</b>(AI 초안 → 고치기 → 📱 공개) → <b>💬 목표·계획 문자</b>(학부모 앱 주소 포함) · 다 끝내면 [완료] → 성과 문자 + 유니크머니</li>
  </ol>
  <h2 style="margin-top:14px;font-size:17px">💬 컴퓨터로 문자 보내기</h2>
  <ol>
    <li><b>📲 업무폰으로</b> (추천) — 학원 업무폰 번호로 바로 발송. 원장 PIN + 업무폰 문자센터 앱 <b>PC 요청 대기 모드</b></li>
    <li><b>📋 복사</b> — 카카오톡 PC · 통통통에 붙여넣기 (강사도 가능)</li>
    <li><b>📱 문자 앱</b> — 휴대폰에서 열었을 때만</li>
  </ol>
  <p style="margin:6px 0 0"><small>문자 창은 💰 납부 탭 [💬 미납 안내 문자 만들기] · 학생 줄 💬 · 납부확인·배부·완료 직후에 떠요.</small></p>
  <p style="margin:10px 0 0">위 <b>유니크 / 엠베스트</b>로 학원을 바꿔요. 강사 PIN으로 한 번 로그인하면 12시간 유지돼요.</p>
  <button type="button" class="ok" id="helpOk">확인</button>
</div></div>
<div id="pin"><img src="/sc/book-192.png" alt=""><h1>교재 관리 로그인</h1><p>강사 PIN 4자리</p>
  <div class="dots"><i></i><i></i><i></i><i></i></div><div class="msg" id="pinMsg"></div>
  <div class="pad" id="pad"></div></div>
<div id="toast"></div>
<script>
(function () {
  var EXEC = ${JSON.stringify(CFG.exec)};
  var K = 'book_v1';
  function load() { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { return {}; } }
  var S = load();
  function save() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m, ms) { var t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(function () { t.style.display = 'none'; }, ms || 2600); }
  function token() { return S.t && S.tAt && Date.now() - S.tAt < 11.5 * 3600 * 1000 ? S.t : ''; }
  var qa = new URLSearchParams(location.search).get('acad');
  var acad = qa === 'unique' || qa === 'mbest' ? qa : (S.acad === 'unique' ? 'unique' : 'mbest');
  var frame = null, stack = [];

  function homeUrl() { return EXEC + '?page=billing&academy=' + acad + '&in=tapp' + (token() ? '&t=' + token() : ''); }
  function isExec(u) { return typeof u === 'string' && u.indexOf(EXEC) === 0; }
  function busy(on) { $('view').classList.toggle('busy', !!on); clearTimeout(busy.h); if (on) busy.h = setTimeout(function () { busy(false); }, 15000); }
  function open(u) {
    if (!frame) {
      frame = document.createElement('iframe');
      frame.setAttribute('allow', 'clipboard-read; clipboard-write; fullscreen');
      frame.setAttribute('title', '교재 관리');
      frame.addEventListener('load', function () { setTimeout(function () { busy(false); }, 900); });
      $('view').appendChild(frame);
    }
    frame.dataset.src = u; frame.src = u; busy(true);
  }
  function paintTitle() { $('ttl').innerHTML = '📚 교재 관리' + (S.name ? '<small>' + esc(S.name) + ' 선생님</small>' : ''); }
  function paintAcad() {
    document.body.classList.toggle('m', acad === 'mbest');
    [].forEach.call(document.querySelectorAll('.ac button'), function (b) { b.classList.toggle('on', b.dataset.a === acad); });
  }
  [].forEach.call(document.querySelectorAll('.ac button'), function (b) {
    b.onclick = function () {
      if (b.dataset.a === acad) return;
      acad = b.dataset.a; S.acad = acad; save(); paintAcad();
      if (token()) { stack = []; open(homeUrl()); }
      toast(acad === 'mbest' ? '엠베스트유곡 교재로 바꿨어요' : '유니크영어 교재로 바꿨어요');
    };
  });

  /* 통합 앱 화면이 보내는 신호 (reg/Config.html 강사앱 연결 — 같은 방식) */
  window.addEventListener('message', function (e) {
    var host = ''; try { host = new URL(e.origin).hostname; } catch (er) { return; }
    if (!/(^|[.-])script\\.googleusercontent\\.com$/.test(host)) return;
    var d = e.data; if (!d || d.tapp !== 1) return;
    if (d.type === 'hello') {
      if (d.role === 'admin' && /^[a-f0-9]{32}$/.test(d.t || '')) {
        if (S.t !== d.t) { S.t = d.t; S.tAt = Date.now(); }
        S.name = d.name || S.name || ''; save(); paintTitle();
      } else if (!d.role && d.page === 'app') { S.t = ''; save(); askPin('로그인 시간이 지났어요 · PIN을 다시 넣어 주세요'); }
      busy(false);
    } else if (d.type === 'nav' && isExec(d.url)) {
      var x = new URL(d.url); x.searchParams.set('in', 'tapp');
      if (!x.searchParams.get('t') && token()) x.searchParams.set('t', token());
      if (frame && frame.dataset.src) stack.push(frame.dataset.src);
      open(x.toString()); try { history.pushState({ n: 1 }, ''); } catch (er) {}
    }
  });

  /* 뒤로: 앱 안에서 이전 화면 → 두 번 누르면 닫기 */
  history.replaceState({ root: 1 }, ''); history.pushState({ guard: 1 }, '');
  var warned = false;
  window.addEventListener('popstate', function () {
    if ($('sheet').classList.contains('on')) { $('sheet').classList.remove('on'); history.pushState({ guard: 1 }, ''); return; }
    if ($('help').classList.contains('on')) { $('help').classList.remove('on'); history.pushState({ guard: 1 }, ''); return; }
    if (stack.length) { open(stack.pop()); history.pushState({ guard: 1 }, ''); return; }
    if (!warned) { warned = true; toast('한 번 더 누르면 닫아요'); history.pushState({ guard: 1 }, ''); setTimeout(function () { warned = false; }, 2500); return; }
    history.back();
  });

  $('more').onclick = function () {
    $('who').innerHTML = S.name && token() ? '<b>' + esc(S.name) + ' 선생님</b><br><span style="color:#6B5A4D">로그인 유지 중 · ' + new Date(S.tAt + 12 * 3600 * 1000).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) + '까지</span>' : '<b>로그인 전</b>';
    $('sheet').classList.add('on');
  };
  $('sheet').onclick = function (e) {
    if (e.target === $('sheet')) { $('sheet').classList.remove('on'); return; }
    var b = e.target.closest('button[data-do]'); if (!b) return;
    var w = b.dataset.do; $('sheet').classList.remove('on');
    if (w === 'install') offerInstall(true);
    if (w === 'help') $('help').classList.add('on');
    if (w === 'logout') {
      if (!confirm('이 기기에서 로그아웃할까요?')) return;
      try { var cw = frame && frame.contentWindow; for (var i = 0; cw && i < cw.frames.length; i++) { cw.frames[i].postMessage({ tapp: 1, type: 'logout' }, '*'); for (var j = 0; j < cw.frames[i].frames.length; j++) cw.frames[i].frames[j].postMessage({ tapp: 1, type: 'logout' }, '*'); } } catch (er) {}
      S.t = ''; S.tAt = 0; S.name = ''; save(); paintTitle();
      setTimeout(function () { if (frame) { frame.remove(); frame = null; } stack = []; askPin(''); toast('로그아웃했어요'); }, 600);
    }
  };
  $('helpOk').onclick = function () { $('help').classList.remove('on'); S.helped = 1; save(); };
  $('reload').onclick = function () { if (!token()) return; open(frame && frame.dataset.src ? frame.dataset.src : homeUrl()); };

  /* 설치 안내 */
  var dp = null;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; if (!S.instNo) offerInstall(); });
  function offerInstall(force) {
    if (standalone) { if (force) toast('이미 설치된 앱으로 열려 있어요'); return; }
    $('instTxt').textContent = dp ? '아이콘을 누르면 주소창 없이 바로 열려요' : ios ? '아래 공유 □↑ → 홈 화면에 추가' : '브라우저 메뉴 ⋮ → 홈 화면에 추가 (또는 앱 설치)';
    $('instGo').style.display = dp ? '' : 'none';
    $('install').classList.add('on');
  }
  $('instGo').onclick = function () { if (dp) { dp.prompt(); dp.userChoice.then(function () { dp = null; $('install').classList.remove('on'); }); } };
  $('instX').onclick = function () { $('install').classList.remove('on'); S.instNo = 1; save(); };
  if (!standalone && ios && !S.instNo) setTimeout(offerInstall, 1500);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});

  /* PIN 로그인 (서버 tappLogin — 강사앱과 같은 열쇠) */
  var pinBuf = '';
  function post(o) { return fetch(EXEC, { method: 'POST', body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }
  post({ action: 'tappPing' }).catch(function () {});
  $('pad').innerHTML = [1,2,3,4,5,6,7,8,9].map(function (n) { return '<button type="button" data-n="' + n + '">' + n + '</button>'; }).join('')
    + '<button type="button" class="s" data-n="c">지우기</button><button type="button" data-n="0">0</button><button type="button" class="s" data-n="b">⌫</button>';
  function dots() { [].forEach.call(document.querySelectorAll('#pin .dots i'), function (d, i) { d.classList.toggle('f', i < pinBuf.length); }); }
  function askPin(msg) {
    if (frame) { frame.remove(); frame = null; } stack = [];
    pinBuf = ''; dots(); $('pinMsg').style.color = ''; $('pinMsg').textContent = msg || ''; $('pin').classList.remove('wait'); $('pin').classList.add('on');
  }
  function pinKey(n) {
    if ($('pin').classList.contains('wait')) return;
    if (n === 'c') pinBuf = ''; else if (n === 'b') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 4) pinBuf += n;
    dots(); $('pinMsg').textContent = '';
    if (pinBuf.length === 4) login();
  }
  $('pad').onclick = function (e) { var b = e.target.closest('button[data-n]'); if (b) pinKey(b.dataset.n); };
  document.addEventListener('keydown', function (e) { if (!$('pin').classList.contains('on')) return; if (/^\\d$/.test(e.key)) pinKey(e.key); else if (e.key === 'Backspace') pinKey('b'); });
  function login() {
    $('pin').classList.add('wait'); $('pinMsg').style.color = '#6B5A4D'; $('pinMsg').textContent = '확인 중…';
    post({ action: 'tappLogin', pin: pinBuf }).then(function (r) {
      $('pin').classList.remove('wait'); $('pinMsg').style.color = '';
      if (!r || !r.ok || !r.token) { pinBuf = ''; dots(); $('pinMsg').textContent = (r && r.message) || 'PIN이 맞지 않아요'; return; }
      S.t = r.token; S.tAt = Date.now(); S.name = r.name || ''; save(); paintTitle();
      $('pin').classList.remove('on'); pinBuf = '';
      open(homeUrl());
      if (!S.helped) setTimeout(function () { $('help').classList.add('on'); }, 1500);
    }).catch(function () { $('pin').classList.remove('wait'); pinBuf = ''; dots(); $('pinMsg').style.color = ''; $('pinMsg').textContent = '연결이 안 돼요 · 인터넷을 확인하고 다시 눌러 주세요'; });
  }

  paintAcad(); paintTitle();
  if (token()) open(homeUrl()); else askPin('');
})();
</script>
</body></html>
`;
