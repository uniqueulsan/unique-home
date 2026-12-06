/* 🧭 라이브 투어 엔진 — 홈페이지 모든 페이지에 들어감 (build.mjs 가 dist/tour.js 로 복사)
   원본 데이터: src/tour.json → dist/tour-data.json (빌드 때 자동)
   켜는 법
     ?tour=<트랙id>&s=<단계>   → 그 트랙을 그 단계부터 (자동 재생은 &auto=1)
     ?explain=1               → '단추 설명 모드': 이 화면의 단추마다 번호 핀, 누르면 설명
   상태는 sessionStorage('uTour')에 두어 페이지를 넘어가도 이어짐. 끄면 지움.
   tour.html(투어 홈)은 window.TOUR_INLINE 으로 데이터를 직접 넣고, 앱 화면 모형은 window.TOUR_SCREEN(name) 으로 바꿈. */
(function () {
  'use strict';
  var KEY = 'uTour';
  var me = (location.pathname.split('/').pop() || 'index.html');
  if (me.indexOf('.') < 0) me = me ? me + '.html' : 'index.html';
  /* 모형 화면 페이지(tour.html · tour-staff.html …)는 모두 'tour.html' 단추 사전을 씀 */
  var MOCK = !!window.TOUR_MOCK, key = MOCK ? 'tour.html' : me;
  var qs; try { qs = new URLSearchParams(location.search); } catch (e) { return; }
  var ver = '';
  try { var cs = document.currentScript; ver = (cs && cs.src.split('v=')[1]) || ''; } catch (e) {}

  function load() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(s) { try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch (e) {} }

  var st = load();
  if (qs.get('tour')) { st = { t: qs.get('tour'), s: +(qs.get('s') || 0), auto: qs.get('auto') === '1', nav: 1 }; save(st); }
  var wantExplain = qs.get('explain') === '1';
  var D = null; // 데이터

  /* ───────── 스타일 ───────── */
  var CSS = '' +
    '#ut-spot{position:fixed;z-index:99990;border-radius:12px;pointer-events:none;box-shadow:0 0 0 9999px rgba(30,20,12,.66);transition:all .38s cubic-bezier(.2,.8,.2,1)}' +
    '#ut-spot.none{box-shadow:0 0 0 9999px rgba(30,20,12,.66);width:0!important;height:0!important;left:50%!important;top:40%!important}' +
    '#ut-ring{position:fixed;z-index:99991;border-radius:14px;pointer-events:none;border:3px solid #E2B54A;transition:all .38s cubic-bezier(.2,.8,.2,1);animation:utPulse 1.6s ease-out infinite}' +
    '@keyframes utPulse{0%{box-shadow:0 0 0 0 rgba(226,181,74,.75)}70%{box-shadow:0 0 0 14px rgba(226,181,74,0)}100%{box-shadow:0 0 0 0 rgba(226,181,74,0)}}' +
    '#ut-hand{position:fixed;z-index:99992;font-size:30px;pointer-events:none;transition:all .45s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));animation:utTap 1.2s ease-in-out infinite}' +
    '@keyframes utTap{0%,100%{transform:translate(0,0)}50%{transform:translate(-4px,-7px)}}' +
    '#ut-card{position:fixed;z-index:99995;width:min(380px,calc(100vw - 24px));background:#FFFDF8;color:#2B1F17;border-radius:16px;box-shadow:0 18px 50px rgba(20,12,6,.38);font:15px/1.6 "Gowun Dodum","Noto Sans KR",-apple-system,sans-serif;overflow:hidden;transition:left .38s,top .38s;border:1px solid #E8DCC6}' +
    '#ut-card .ut-bar{height:4px;background:#F0E6D3}#ut-card .ut-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#B8862F,#E2B54A)}' +
    '#ut-card .ut-in{padding:14px 16px 12px}' +
    '#ut-card .ut-top{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#8A6F55;margin-bottom:4px}' +
    '#ut-card .ut-top b{color:#4A3426;font-weight:700}#ut-card .ut-top .sp{flex:1}' +
    '#ut-card .ut-x{border:0;background:none;color:#8A6F55;font-size:18px;cursor:pointer;padding:2px 6px;line-height:1}' +
    '#ut-card h4{margin:2px 0 6px;font-size:18px;line-height:1.35;color:#2B1F17;font-weight:800}' +
    '#ut-card .ut-d{margin:0;color:#3A2C21;font-size:15px}' +
    '#ut-card .ut-d b{color:#7A3E68}#ut-card .ut-d em{font-style:normal;background:#FBF0D6;padding:0 4px;border-radius:4px}' +
    '#ut-card .ut-go{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:#F5EFE4;font-size:13.5px;color:#4A3426}' +
    '#ut-card .ut-go b{color:#4A3426}' +
    '#ut-card .ut-warn{margin:8px 0 0;padding:7px 10px;border-radius:10px;background:#FDEDEA;font-size:13px;color:#8A2E1F}' +
    '#ut-card .ut-tap{margin:8px 0 0;font-size:13.5px;color:#2E7D5B;font-weight:700}' +
    '#ut-card .ut-nav{display:flex;align-items:center;gap:6px;padding:10px 12px;border-top:1px solid #EFE5D4;background:#FBF7EF}' +
    '#ut-card .ut-nav button{border:1px solid #D9C9AE;background:#fff;color:#4A3426;border-radius:999px;padding:7px 12px;font:700 13.5px/1 inherit;cursor:pointer;font-family:inherit}' +
    '#ut-card .ut-nav button.pri{background:#4A3426;color:#fff;border-color:#4A3426}' +
    '#ut-card .ut-nav button:disabled{opacity:.35;cursor:default}' +
    '#ut-card .ut-nav .sp{flex:1}' +
    '#ut-card .ut-dots{display:flex;gap:3px;flex-wrap:wrap;max-width:120px}#ut-card .ut-dots i{width:6px;height:6px;border-radius:50%;background:#E3D6BF}#ut-card .ut-dots i.on{background:#B8862F}#ut-card .ut-dots i.done{background:#CDB58A}' +
    '#ut-list{position:fixed;z-index:99996;right:12px;top:12px;bottom:12px;width:min(330px,calc(100vw - 24px));background:#FFFDF8;border-radius:16px;box-shadow:0 18px 50px rgba(20,12,6,.38);overflow:auto;font:14px/1.5 "Gowun Dodum","Noto Sans KR",sans-serif;color:#2B1F17;padding:12px}' +
    '#ut-list h5{margin:4px 6px 8px;font-size:16px}#ut-list button.it{display:flex;gap:8px;width:100%;text-align:left;border:0;background:none;padding:7px 8px;border-radius:9px;cursor:pointer;font:inherit;color:inherit}' +
    '#ut-list button.it:hover{background:#F5EFE4}#ut-list button.it.on{background:#FBF0D6;font-weight:700}#ut-list .n{min-width:22px;color:#B8862F;font-weight:700}#ut-list .pg{display:block;font-size:11.5px;color:#8A6F55}' +
    '#ut-pill{position:fixed;z-index:99994;left:12px;bottom:12px;background:#4A3426;color:#fff;border-radius:999px;padding:8px 8px 8px 14px;font:700 13.5px/1.2 "Gowun Dodum","Noto Sans KR",sans-serif;display:flex;gap:8px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.3)}' +
    '#ut-pill button{border:0;border-radius:999px;padding:6px 10px;font:700 12.5px/1 inherit;cursor:pointer;font-family:inherit}#ut-pill .a{background:#E2B54A;color:#2B1F17}#ut-pill .b{background:rgba(255,255,255,.16);color:#fff}' +
    '.ut-pin{position:absolute;z-index:99980;min-width:24px;height:24px;padding:0 6px;border-radius:999px;background:#B8862F;color:#fff;font:800 12.5px/24px "Noto Sans KR",sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer;border:2px solid #fff;transform:translate(-30%,-45%)}' +
    '.ut-pin:hover,.ut-pin.on{background:#7A3E68;transform:translate(-30%,-45%) scale(1.15)}' +
    '.ut-mark{outline:2px dashed rgba(184,134,47,.85)!important;outline-offset:3px!important;border-radius:6px}' +
    '#ut-ex{position:fixed;z-index:99993;left:50%;top:66px;transform:translateX(-50%);background:#2B1F17;color:#fff;border-radius:999px;padding:7px 8px 7px 14px;font:700 13.5px/1.2 "Gowun Dodum","Noto Sans KR",sans-serif;display:flex;gap:8px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.3);white-space:nowrap}' +
    '#ut-ex button{border:0;border-radius:999px;padding:6px 10px;font:700 12.5px/1 inherit;cursor:pointer;background:#E2B54A;color:#2B1F17;font-family:inherit}' +
    '#ut-pop{position:fixed;z-index:99997;width:min(340px,calc(100vw - 24px));background:#FFFDF8;color:#2B1F17;border-radius:14px;box-shadow:0 14px 40px rgba(20,12,6,.38);font:14.5px/1.6 "Gowun Dodum","Noto Sans KR",sans-serif;border:1px solid #E8DCC6;padding:12px 14px}' +
    '#ut-pop h4{margin:0 0 4px;font-size:16.5px;font-weight:800}#ut-pop p{margin:0}#ut-pop .row{display:flex;gap:6px;margin-top:10px}' +
    '#ut-pop .row button{border:1px solid #D9C9AE;background:#fff;color:#4A3426;border-radius:999px;padding:6px 11px;font:700 13px/1 inherit;cursor:pointer;font-family:inherit}#ut-pop .row button.pri{background:#4A3426;color:#fff;border-color:#4A3426}' +
    '@media (max-width:640px){#ut-ex{top:auto;bottom:8px;white-space:normal;width:calc(100vw - 16px);font-size:12.5px}#ut-card{left:8px!important;right:8px;top:auto!important;bottom:8px;width:auto}#ut-card h4{font-size:17px}#ut-card .ut-d{font-size:14.5px}#ut-pop{left:8px!important;right:8px;width:auto;top:auto!important;bottom:8px}}' +
    '@media (max-height:520px){body.touring header.topbar{position:static}#ut-card .ut-in{padding:9px 14px 8px}#ut-card h4{font-size:16px;margin:0 0 3px}#ut-card .ut-d{font-size:14px;line-height:1.5}#ut-card .ut-go,#ut-card .ut-warn{margin-top:5px;padding:5px 9px}#ut-card .ut-dots{display:none}#ut-card .ut-nav{padding:6px 10px}#ut-hand{display:none}}' +
    '@media print{#ut-spot,#ut-ring,#ut-card,#ut-pill,#ut-hand,.ut-pin,#ut-ex,#ut-pop,#ut-list{display:none!important}}';

  function addCss() { if (document.getElementById('ut-css')) return; var s = document.createElement('style'); s.id = 'ut-css'; s.textContent = CSS; document.head.appendChild(s); }
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* 설명 글: **굵게**, `강조`, 줄바꿈 */
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<em>$1</em>').replace(/\n/g, '<br>'); }
  function mobile() { return window.innerWidth <= 640; }

  function visible(e) {
    if (!e) return false;
    var r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05;
  }
  function find(sel) {
    if (!sel) return null;
    var list; try { list = document.querySelectorAll(sel); } catch (e) { return null; }
    for (var i = 0; i < list.length; i++) if (visible(list[i])) return list[i];
    return null;
  }

  /* 단계 → {p, sel, t, d, go, tap, warn, screen} (b 로 buttons 사전을 참조하면 그 값을 가져옴) */
  function stepOf(track, i) {
    var s = track.steps[i]; if (!s) return null;
    var o = {};
    if (s.b) {
      var parts = s.b.split(':'), pg = parts.length > 1 ? parts[0] : (s.p || '*'), id = parts.length > 1 ? parts[1] : parts[0];
      var arr = (D.buttons[pg] || []).concat(D.buttons['*'] || []);
      for (var j = 0; j < arr.length; j++) if (arr[j].id === id) { for (var k in arr[j]) o[k] = arr[j][k]; break; }
      if (!o.p) o.p = pg === '*' ? (s.p || me) : pg;
    }
    for (var k2 in s) if (k2 !== 'b') o[k2] = s[k2];
    if (!o.p) o.p = me;
    return o;
  }
  function trackById(id) { for (var i = 0; i < D.tracks.length; i++) if (D.tracks[i].id === id) return D.tracks[i]; return null; }

  /* ───────── 투어 실행 ───────── */
  var spot, ring, hand, card, timer = null, follow = null, curTarget = null, paused = false, startAt = 0, dur = 0, remain = 0;

  function ensureLayer() {
    addCss();
    if (!spot) { spot = el('div', { id: 'ut-spot' }); ring = el('div', { id: 'ut-ring' }); hand = el('div', { id: 'ut-hand', 'aria-hidden': 'true' }, '👆'); card = el('div', { id: 'ut-card', role: 'dialog', 'aria-live': 'polite' }); document.body.appendChild(spot); document.body.appendChild(ring); document.body.appendChild(hand); document.body.appendChild(card); }
  }
  function clearLayer() {
    stopTimer();
    if (follow) { cancelAnimationFrame(follow); follow = null; }
    [spot, ring, hand, card].forEach(function (x) { if (x && x.parentNode) x.parentNode.removeChild(x); });
    spot = ring = hand = card = null; curTarget = null;
    var l = document.getElementById('ut-list'); if (l) l.remove();
  }
  function end() { save(null); clearLayer(); document.body.classList.remove('touring'); var p = document.getElementById('ut-pill'); if (p) p.remove(); if (MOCK && window.TOUR_END) window.TOUR_END(); }

  function place() {
    if (!card) return;
    var t = curTarget, pad = 6;
    if (t && visible(t)) {
      var r = t.getBoundingClientRect();
      var x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(window.innerWidth - x - 4, r.width + pad * 2), h = r.height + pad * 2;
      spot.className = ''; spot.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
      ring.style.display = ''; ring.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
      hand.style.display = ''; hand.style.left = (x + Math.min(w * 0.6, w - 14)) + 'px'; hand.style.top = (y + Math.min(h * 0.55, h - 6)) + 'px';
      if (!mobile()) {
        var cw = card.offsetWidth, ch = card.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, cx, cy;
        if (y + h + 14 + ch < vh) cy = y + h + 14; else if (y - 14 - ch > 0) cy = y - 14 - ch; else cy = Math.max(10, vh - ch - 10);
        cx = Math.min(Math.max(10, x + w / 2 - cw / 2), vw - cw - 10);
        if (cy < y + h && cy + ch > y) { cx = (x + w + 14 + cw < vw) ? x + w + 14 : Math.max(10, x - cw - 14); }
        cy = Math.min(Math.max(10, cy), vh - ch - 10); cx = Math.min(Math.max(10, cx), vw - cw - 10);
        card.style.left = cx + 'px'; card.style.top = cy + 'px';
      }
    } else {
      spot.className = 'none'; ring.style.display = 'none'; hand.style.display = 'none';
      if (!mobile()) { card.style.left = (window.innerWidth / 2 - card.offsetWidth / 2) + 'px'; card.style.top = (window.innerHeight * 0.3) + 'px'; }
    }
  }
  function loop() { place(); follow = requestAnimationFrame(loop); }

  function stopTimer() { if (timer) { clearTimeout(timer); timer = null; } }
  function startTimer(ms) {
    stopTimer(); var bar = card && card.querySelector('.ut-bar i'); if (!bar) return;
    dur = dur || ms; remain = ms; startAt = Date.now();
    var done = 1 - remain / dur;
    bar.style.transition = 'none'; bar.style.width = (done * 100) + '%'; void bar.offsetWidth;
    bar.style.transition = 'width ' + remain + 'ms linear'; bar.style.width = '100%';
    timer = setTimeout(function () { go(+1); }, remain);
  }
  function pauseTimer() { if (!timer) return; var bar = card.querySelector('.ut-bar i'); remain = Math.max(300, remain - (Date.now() - startAt)); stopTimer(); var w = getComputedStyle(bar).width; bar.style.transition = 'none'; bar.style.width = w; }

  function go(delta) {
    var tr = trackById(st.t); if (!tr) return end();
    var n = st.s + delta;
    if (n >= tr.steps.length) { finish(tr); return; }
    if (n < 0) n = 0;
    st.s = n; st._w = 0; save(st); show();
  }
  function finish(tr) {
    stopTimer(); curTarget = null; ensureLayer();
    var nx = tr.next ? trackById(tr.next) : null;
    card.innerHTML = '<div class="ut-bar"><i style="width:100%"></i></div><div class="ut-in"><div class="ut-top"><b>🎉 ' + esc(tr.name) + '</b><span class="sp"></span><button class="ut-x" aria-label="닫기">✕</button></div><h4>투어를 모두 마쳤어요</h4><p class="ut-d">' + fmt(tr.outro || '궁금한 단추가 있으면 언제든 오른쪽 아래 💬 의견으로 물어봐 주세요.') + '</p></div>' +
      '<div class="ut-nav"><button data-a="hub">🧭 투어 홈</button><button data-a="ex">🔍 이 화면 단추 모두 보기</button><span class="sp"></span>' + (nx ? '<button class="pri" data-a="nexttrack">다음: ' + esc(nx.short || nx.name) + ' ▶</button>' : '<button class="pri" data-a="x">끝내기</button>') + '</div>';
    bind(); place();
    var nb = card.querySelector('[data-a="nexttrack"]'); if (nb) nb.onclick = function (e) { e.stopPropagation(); st = { t: nx.id, s: 0, auto: st.auto, nav: 1 }; save(st); show(); };
  }

  function navTo(p, hash) {
    st.nav = 1; save(st);
    var url = p + (hash || '');
    location.href = url;
  }

  function show() {
    var tr = trackById(st.t); if (!tr) return end();
    var s = stepOf(tr, st.s); if (!s) return end();
    var pill = document.getElementById('ut-pill'); if (pill) pill.remove();
    // 다른 페이지의 단계 → 이동
    if (s.p !== key) { navTo(s.p === 'tour.html' ? (st.home || 'tour.html') : s.p, s.hash); return; }
    document.body.classList.add('touring'); explain(false);
    if (s.screen && window.TOUR_SCREEN) window.TOUR_SCREEN(s.screen, s);
    st.nav = 0; save(st);
    document.body.classList.add('touring');
    ensureLayer(); stopTimer(); dur = 0; paused = false;
    var tgt = find(s.sel);
    // 화면이 늦게 채워지는 경우(차량 노선 등) — 최대 5초 기다렸다가 다시
    if (!tgt && s.sel && (st._w || 0) < 16) { st._w = (st._w || 0) + 1; setTimeout(function () { if (st && trackById(st.t)) show(); }, 320); if (st._w > 1) return; }
    else st._w = 0;
    var narrowNote = !tgt && s.sel ? (s.alt ? find(s.alt) : null) : null;
    if (narrowNote) tgt = narrowNote;
    curTarget = tgt;
    var total = tr.steps.length, i = st.s;
    var dots = ''; if (total <= 40) for (var k = 0; k < total; k++) dots += '<i class="' + (k === i ? 'on' : k < i ? 'done' : '') + '"></i>';
    card.innerHTML = '<div class="ut-bar"><i></i></div><div class="ut-in">' +
      '<div class="ut-top"><b>' + esc(tr.icon || '🧭') + ' ' + esc(tr.short || tr.name) + '</b><span>' + (i + 1) + ' / ' + total + '</span><span class="sp"></span><button class="ut-x" data-a="list" aria-label="단계 목록" title="단계 목록">☰</button><button class="ut-x" data-a="x" aria-label="투어 끝내기" title="끝내기">✕</button></div>' +
      '<h4>' + esc(s.t || '') + '</h4><p class="ut-d">' + fmt(s.d || '') + '</p>' +
      (s.go ? '<p class="ut-go">👉 <b>누르면</b> ' + fmt(s.go) + '</p>' : '') +
      (!tgt && s.sel && st._w > 0 && st._w < 16 ? '<p class="ut-go">⏳ 화면 내용을 불러오는 중이에요…</p>' : '') +
      (!tgt && s.sel && !(st._w > 0 && st._w < 16) ? '<p class="ut-warn">이 화면 크기에서는 이 단추가 숨어 있어요. ' + esc(s.hidden || '넓은 화면(태블릿·PC)에서 보이거나, 메뉴를 펼치면 나타나요.') + '</p>' : '') +
      (s.warn ? '<p class="ut-warn">⚠ ' + fmt(s.warn) + '</p>' : '') +
      (s.tap && tgt ? '<p class="ut-tap">👆 직접 눌러 보세요 — 누르면 다음 단계로 넘어가요</p>' : '') +
      '</div><div class="ut-nav"><button data-a="prev"' + (i === 0 ? ' disabled' : '') + '>◀ 이전</button><button data-a="play" title="자동 재생 / 멈춤">' + (st.auto ? '⏸ 멈춤' : '▶ 자동') + '</button><span class="sp"></span><span class="ut-dots">' + dots + '</span><button class="pri" data-a="next">' + (i === total - 1 ? '마치기 ✓' : '다음 ▶') + '</button></div>';
    bind();
    // 대상까지 스크롤
    if (tgt) {
      bring(tgt, s);
      var myStep = st.s;
      [700, 1500].forEach(function (ms) { setTimeout(function () { if (st && st.s === myStep && curTarget === tgt) bring(tgt, s); }, ms); });
    }
    if (tgt && s.tap) {
        var once = function () { tgt.removeEventListener('click', once, true); setTimeout(function () { if (st && trackById(st.t)) go(+1); }, s.tapDelay || 450); };
        tgt.addEventListener('click', once, true);
    }
    if (!follow) loop();
    if (st.auto) { var len = (s.t || '').length + (s.d || '').length + (s.go || '').length; startTimer(Math.min(14000, Math.max(5200, 2600 + len * 55))); }
  }
  function bring(tgt, s) {
    {
      var r = tgt.getBoundingClientRect(), vh = window.innerHeight;
      var want = mobile() ? vh * 0.22 : vh * 0.36;
      if (r.top < 70 || r.bottom > vh - (mobile() ? card.offsetHeight + 20 : 40)) {
        var fixed = false, p = tgt; while (p && p !== document.body) { if (getComputedStyle(p).position === 'fixed') { fixed = true; break; } p = p.parentElement; }
        if (!fixed) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - want), behavior: 'smooth' });
      }
    }
  }

  function bind() {
    card.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'next') go(+1);
      else if (a === 'prev') go(-1);
      else if (a === 'x') end();
      else if (a === 'hub') { end(); location.href = 'tour.html'; }
      else if (a === 'ex') { end(); explain(true); }
      else if (a === 'list') listSteps();
      else if (a === 'play') { st.auto = !st.auto; save(st); if (st.auto) { b.textContent = '⏸ 멈춤'; dur = 0; var s = stepOf(trackById(st.t), st.s); var len = (s.t || '').length + (s.d || '').length; startTimer(Math.min(14000, Math.max(5200, 2600 + len * 55))); } else { b.textContent = '▶ 자동'; stopTimer(); var bar = card.querySelector('.ut-bar i'); bar.style.transition = 'none'; bar.style.width = '0'; } }
    };
    card.onmouseenter = function () { if (st && st.auto && timer) { paused = true; pauseTimer(); } };
    card.onmouseleave = function () { if (st && st.auto && paused) { paused = false; startTimer(remain); } };
  }
  function listSteps() {
    var old = document.getElementById('ut-list'); if (old) { old.remove(); return; }
    var tr = trackById(st.t), h = '<h5>' + esc(tr.icon || '') + ' ' + esc(tr.name) + ' <button class="ut-x" style="float:right;border:0;background:none;font-size:18px;cursor:pointer" data-close>✕</button></h5>';
    var lastP = '';
    for (var i = 0; i < tr.steps.length; i++) { var s = stepOf(tr, i); var pg = s.p !== lastP ? '<span class="pg">📄 ' + esc(D.pages[s.p] || s.p) + (s.screen && D.screens && D.screens[s.screen] ? ' · ' + esc(D.screens[s.screen]) : '') + '</span>' : (s.screen && D.screens && D.screens[s.screen] && s.screen !== (stepOf(tr, i - 1) || {}).screen ? '<span class="pg">📱 ' + esc(D.screens[s.screen]) + '</span>' : ''); lastP = s.p; h += '<button class="it' + (i === st.s ? ' on' : '') + '" data-i="' + i + '"><span class="n">' + (i + 1) + '</span><span>' + pg + esc(s.t) + '</span></button>'; }
    var l = el('div', { id: 'ut-list' }, h); document.body.appendChild(l);
    l.onclick = function (e) { if (e.target.closest('[data-close]')) { l.remove(); return; } var b = e.target.closest('[data-i]'); if (!b) return; l.remove(); st.s = +b.getAttribute('data-i'); save(st); show(); };
    var on = l.querySelector('.on'); on && on.scrollIntoView({ block: 'center' });
  }

  /* 다른 페이지로 직접 이동해 온 경우 — 끌고 가지 않고 '투어 이어가기' 알약만 */
  function showPill() {
    addCss();
    var tr = trackById(st.t); if (!tr) return;
    var p = el('div', { id: 'ut-pill' }, '🧭 ' + esc(tr.short || tr.name) + ' ' + (st.s + 1) + '/' + tr.steps.length + ' <button class="a">이어가기</button><button class="b">끝내기</button>');
    document.body.appendChild(p);
    p.querySelector('.a').onclick = function () { p.remove(); show(); };
    p.querySelector('.b').onclick = function () { end(); };
  }

  /* ───────── 단추 설명 모드 ───────── */
  var pins = [], exOn = false, popEl = null, cap = null, bypass = false;
  function explainItems() { var a = (D.buttons[key] || []).concat(key === 'tour.html' ? [] : (D.buttons['*'] || [])); return a.filter(function (x) { return !x.hideEx; }); }
  function explain(on) {
    addCss();
    exOn = on;
    pins.forEach(function (p) { p.pin.remove(); p.el.classList.remove('ut-mark'); }); pins = [];
    var bar = document.getElementById('ut-ex'); if (bar) bar.remove();
    if (popEl) { popEl.remove(); popEl = null; }
    if (cap) { document.removeEventListener('click', cap, true); cap = null; }
    window.removeEventListener('resize', posPins);
    if (!on) return;
    var items = explainItems(), n = 0;
    items.forEach(function (it) {
      var list; try { list = document.querySelectorAll(it.sel); } catch (e) { return; }
      var limit = it.all ? 30 : 1, c = 0;
      for (var i = 0; i < list.length && c < limit; i++) {
        if (!visible(list[i])) continue;
        var rx = list[i].getBoundingClientRect(); if (rx.left > window.innerWidth - 12 || rx.right < 6) continue;
        n++; c++;
        var pin = el('button', { class: 'ut-pin', type: 'button', 'aria-label': it.t }, String(n));
        document.body.appendChild(pin);
        list[i].classList.add('ut-mark');
        var rec = { pin: pin, el: list[i], it: it, n: n }; pins.push(rec);
        pin.onclick = (function (r) { return function (e) { e.preventDefault(); e.stopPropagation(); pop(r); }; })(rec);
      }
    });
    posPins(); window.addEventListener('resize', posPins);
    var b = el('div', { id: 'ut-ex' }, '🔍 단추 설명 모드 · ' + n + '개 — 번호나 단추를 누르면 설명 <button>끄기</button>');
    document.body.appendChild(b); b.querySelector('button').onclick = function () { explain(false); };
    cap = function (e) {
      if (bypass) return;
      if (e.target.closest('#ut-ex,#ut-pop,.ut-pin,#ut-card,#ut-list,#fabRow')) return;
      for (var i = 0; i < pins.length; i++) if (pins[i].el === e.target || pins[i].el.contains(e.target)) { e.preventDefault(); e.stopPropagation(); pop(pins[i]); return; }
    };
    document.addEventListener('click', cap, true);
  }
  function posPins() { pins.forEach(function (p) { var r = p.el.getBoundingClientRect(); p.pin.style.left = (Math.min(Math.max(r.left, 8), document.documentElement.clientWidth - 30) + window.scrollX) + 'px'; p.pin.style.top = (r.top + window.scrollY) + 'px'; }); }
  function pop(r) {
    pins.forEach(function (p) { p.pin.classList.toggle('on', p === r); });
    if (popEl) popEl.remove();
    popEl = el('div', { id: 'ut-pop', role: 'dialog' }, '<h4>' + r.n + '. ' + esc(r.it.t) + '</h4><p>' + fmt(r.it.d) + '</p>' + (r.it.go ? '<p style="margin-top:6px;padding:7px 9px;border-radius:9px;background:#F5EFE4;font-size:13.5px">👉 <b>누르면</b> ' + fmt(r.it.go) + '</p>' : '') +
      '<div class="row"><button data-a="prev">◀</button><button data-a="next">▶</button><span style="flex:1"></span><button data-a="x">닫기</button><button class="pri" data-a="run">실제로 눌러 보기</button></div>');
    document.body.appendChild(popEl);
    var rr = r.el.getBoundingClientRect();
    if (rr.top < 60 || rr.bottom > window.innerHeight - 60) { window.scrollTo({ top: window.scrollY + rr.top - window.innerHeight * 0.3, behavior: 'smooth' }); setTimeout(function () { placePop(r); }, 380); } else placePop(r);
    popEl.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a'), idx = pins.indexOf(r);
      if (a === 'x') { popEl.remove(); popEl = null; r.pin.classList.remove('on'); }
      else if (a === 'next') pop(pins[(idx + 1) % pins.length]);
      else if (a === 'prev') pop(pins[(idx - 1 + pins.length) % pins.length]);
      else if (a === 'run') { bypass = true; popEl.remove(); popEl = null; try { r.el.click(); } finally { setTimeout(function () { bypass = false; posPins(); }, 50); } }
    };
  }
  function placePop(r) {
    if (!popEl || mobile()) return;
    var rr = r.el.getBoundingClientRect(), pw = popEl.offsetWidth, ph = popEl.offsetHeight;
    var y = rr.bottom + 10 + ph < window.innerHeight ? rr.bottom + 10 : Math.max(10, rr.top - 10 - ph);
    popEl.style.left = Math.min(Math.max(10, rr.left), window.innerWidth - pw - 10) + 'px'; popEl.style.top = y + 'px';
  }

  /* ───────── 공개 함수 (tour.html 에서 씀) ───────── */
  window.UTour = {
    start: function (id, s, auto) { if (!D) return; st = { t: id, s: s || 0, auto: !!auto, nav: 1, home: MOCK ? me : '' }; save(st); explain(false); show(); },
    explain: function (on) { if (D) explain(on !== false); },
    end: end,
    data: function () { return D; }
  };

  window.addEventListener('keydown', function (e) { if (!card || !st) return; if (e.key === 'ArrowRight') go(+1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') end(); });
  function boot(data) {
    D = data; D.pages = D.pages || {};
    if (wantExplain) { setTimeout(function () { explain(true); }, 400); }
    if (!st) return;
    if (!trackById(st.t)) { save(null); return; }
    var tr = trackById(st.t), s = stepOf(tr, st.s);
    var kick = function () { if (!s || s.p === key || st.nav) show(); else showPill(); };
    if (document.readyState === 'complete') setTimeout(kick, 250); else window.addEventListener('load', function () { setTimeout(kick, 250); });
  }
  if (window.TOUR_INLINE) { boot(window.TOUR_INLINE); return; }
  if (!st && !wantExplain) { window.UTour.lazy = true; return; } // 평소엔 데이터를 받지 않음 (가볍게)
  fetch('tour-data.json?v=' + ver).then(function (r) { return r.json(); }).then(boot).catch(function () {});
})();
