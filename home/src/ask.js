/* 🦄 유니에게 물어보기 — 홈페이지 학부모 질문 안내 (2026-12-04 원장님 확정 질문 은행)
   - 답은 ask-unique.json(원장님이 확인한 문장)에서만 보여 줌. AI가 새 답을 만들지 않음.
   - 못 알아들은 질문은 상담 예약·전화로 안내.
   - 엠베스트 페이지(body.theme-m)에서는 나타나지 않음.
   - 주소 끝에 #ask 를 붙이면 열린 채로 시작. */
(function () {
  if (window.__askUni) return; window.__askUni = 1;
  var body = document.body;
  if (!body || body.classList.contains('theme-m') || /(^|\/)mbest/.test(location.pathname)) return;
  var V = (document.currentScript && (document.currentScript.src.split('?v=')[1] || '')) || '';
  var DATA = null, loading = null;

  var css = '' +
    '.ask-fab{position:fixed;left:12px;bottom:52px;z-index:9000;display:flex;align-items:center;gap:8px;padding:5px 14px 5px 5px;border:0;border-radius:999px;background:#5B21B6;color:#fff;font:800 14px/1.2 "Noto Sans KR",-apple-system,sans-serif;box-shadow:0 6px 18px rgba(60,20,120,.3);cursor:pointer}' +
    '.ask-fab img{width:38px;height:38px;border-radius:50%;background:#fff;object-fit:contain}' +
    '.ask-fab:focus-visible{outline:3px solid #F5C451;outline-offset:2px}' +
    '@media (max-width:560px){.ask-fab{bottom:64px;left:10px;padding:4px 12px 4px 4px;font-size:13px}.ask-fab img{width:32px;height:32px}}' +
    '.ask-wrap{position:fixed;inset:0;z-index:10000;display:none;background:rgba(30,20,50,.42);align-items:flex-end;justify-content:flex-start;padding:14px}' +
    '.ask-wrap.on{display:flex}' +
    '.ask-box{width:min(440px,100%);max-height:min(720px,calc(100vh - 28px));display:flex;flex-direction:column;background:#fff;color:#2B1F17;border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.28);overflow:hidden;font-family:"Noto Sans KR",-apple-system,sans-serif}' +
    '@media (max-width:560px){.ask-wrap{padding:0;align-items:flex-end}.ask-box{width:100%;max-height:92vh;border-radius:18px 18px 0 0}}' +
    '.ask-hd{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;background:#F3EEFC;border-bottom:1px solid #E4DAF3}' +
    '.ask-hd img{width:46px;height:46px;flex:none}' +
    '.ask-hd b{display:block;font-size:16px;color:#3B1A78}.ask-hd small{display:block;font-size:13px;color:#5E5470;margin-top:2px;line-height:1.45}' +
    '.ask-x{margin-left:auto;align-self:flex-start;border:0;background:none;font-size:24px;line-height:1;color:#5E5470;cursor:pointer;padding:2px 6px}' +
    '.ask-form{display:flex;gap:6px;padding:12px 14px 4px}' +
    '.ask-form input{flex:1;min-width:0;border:1.5px solid #CFC2EA;border-radius:12px;padding:11px 12px;font:500 15px "Noto Sans KR",sans-serif;color:#2B1F17}' +
    '.ask-form input:focus{outline:none;border-color:#5B21B6}' +
    '.ask-form button{border:0;border-radius:12px;padding:0 16px;background:#5B21B6;color:#fff;font:800 15px "Noto Sans KR",sans-serif;cursor:pointer}' +
    '.ask-bd{overflow:auto;padding:8px 14px 16px;-webkit-overflow-scrolling:touch}' +
    '.ask-lbl{font-size:12.5px;font-weight:800;color:#7A6E8C;margin:12px 2px 6px}' +
    '.ask-chips{display:flex;flex-wrap:wrap;gap:6px}' +
    '.ask-chip{border:1px solid #D9CEEE;background:#fff;color:#3B1A78;border-radius:999px;padding:7px 11px;font:700 13.5px/1.3 "Noto Sans KR",sans-serif;cursor:pointer;text-align:left}' +
    '.ask-chip:hover{background:#F3EEFC}' +
    '.ask-card{border:1.5px solid #D9CEEE;border-radius:14px;padding:12px 13px;margin-top:10px;background:#FCFAFF}' +
    '.ask-card .q{font-size:13.5px;color:#7A6E8C;font-weight:700}' +
    '.ask-card .a{font-size:16px;font-weight:800;color:#2B1F17;margin:5px 0 2px;line-height:1.5}' +
    '.ask-more{border:0;background:none;color:#5B21B6;font:800 13.5px "Noto Sans KR",sans-serif;padding:6px 0;cursor:pointer}' +
    '.ask-body{display:none;font-size:14.5px;line-height:1.7;color:#3A3048}.ask-body.on{display:block}' +
    '.ask-body p{margin:0 0 8px}.ask-body b{color:#3B1A78}' +
    '.ask-body table{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0 8px}.ask-body th,.ask-body td{border:1px solid #E4DAF3;padding:6px;text-align:left;vertical-align:top}.ask-body th{background:#F3EEFC}' +
    '.ask-links{display:flex;flex-direction:column;gap:5px;margin-top:8px}' +
    '.ask-links a{font-size:13.5px;font-weight:700;color:#3B1A78;text-decoration:none;background:#F3EEFC;border-radius:10px;padding:8px 10px}' +
    '.ask-links a::before{content:"📖 "}' +
    '.ask-none{background:#FFF7E8;border:1px solid #F1DDB4;border-radius:14px;padding:12px 13px;margin-top:10px;font-size:14.5px;line-height:1.6}' +
    '.ask-cta{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}' +
    '.ask-cta a{flex:1;min-width:130px;text-align:center;border-radius:12px;padding:10px;font:800 14px "Noto Sans KR",sans-serif;text-decoration:none}' +
    '.ask-cta .p{background:#5B21B6;color:#fff}.ask-cta .s{background:#fff;color:#5B21B6;border:1.5px solid #5B21B6}' +
    '.ask-all details{border-top:1px solid #EEE8F7}.ask-all summary{cursor:pointer;padding:9px 2px;font-weight:800;font-size:14px;color:#3B1A78}' +
    '.ask-all .ask-chips{padding-bottom:10px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s·.,!?~()\[\]'"\/\-—:]+/g, ''); }
  var STOP = {}; '나요 되나 있나 하나 해도 어요 까요 인가 가요 예요 에요 있어 해요 하면 되요 돼요 는데 은데 인데 이에 이요 아요 세요 나는 데요 수있 할수 우리 아이 아이가 이가'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function grams(s) { var g = {}, i, k; for (i = 0; i < s.length - 1; i++) { k = s.slice(i, i + 2); if (!STOP[k]) g[k] = 1; } return g; }

  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'ask-fab'; fab.setAttribute('data-noi18n', '');
  fab.setAttribute('aria-label', '유니에게 물어보기 — 유니크영어 자주 묻는 질문');
  fab.innerHTML = '<img src="uni/00_avatar.png" alt="">유니에게 물어보기';
  body.appendChild(fab);

  var wrap = document.createElement('div');
  wrap.className = 'ask-wrap'; wrap.setAttribute('data-noi18n', '');
  wrap.innerHTML = '<div class="ask-box" role="dialog" aria-modal="true" aria-labelledby="askTitle">' +
    '<div class="ask-hd"><img src="uni/01_hi.png" alt=""><div><b id="askTitle">유니에게 물어보기</b><small>유니크영어에 대해 궁금한 걸 편하게 적어 주세요.<br>원장님이 확인한 답만 알려 드려요.</small></div><button class="ask-x" type="button" aria-label="닫기">×</button></div>' +
    '<form class="ask-form" autocomplete="off"><input type="search" enterkeyhint="search" placeholder="예) 6살인데 다닐 수 있나요?" aria-label="질문 입력"><button type="submit">물어보기</button></form>' +
    '<div class="ask-bd" aria-live="polite"></div></div>';
  body.appendChild(wrap);
  var box = wrap.querySelector('.ask-box'), input = wrap.querySelector('input'), out = wrap.querySelector('.ask-bd');

  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (!loading) loading = fetch('ask-unique.json' + (V ? '?v=' + V : '')).then(function (r) { return r.json(); }).then(function (d) {
      d.items.forEach(function (it) {
        it._kw = String(it.kw || '').split(',').map(function (k) { return norm(k); }).filter(Boolean);
        it._g = grams(norm(it.q + it.kw));
      });
      DATA = d; return d;
    });
    return loading;
  }
  function byN(n) { for (var i = 0; i < DATA.items.length; i++) if (DATA.items[i].n === n) return DATA.items[i]; }

  function score(it, nq, gq) {
    var s = 0;
    it._kw.forEach(function (k) { if (k.length >= 2 && nq.indexOf(k) >= 0) s += 2 + Math.min(k.length, 6) * 0.4; });
    var hit = 0, tot = 0, g; for (g in gq) { tot++; if (it._g[g]) hit++; }
    if (tot) s += (hit / tot) * 6;
    return s;
  }

  function chip(it) { return '<button class="ask-chip" type="button" data-n="' + it.n + '">' + esc(it.q) + '</button>'; }
  function cta(title) {
    return '<div class="ask-cta"><a class="p" href="waitlist.html">상담 · 대기 접수</a><a class="s" href="#consult" data-close>전화 · 문의</a></div>';
  }
  function card(it, open) {
    var tb = '';
    if (it.table) tb = '<table>' + it.table.map(function (r, i) { return '<tr>' + r.map(function (c) { return i === 0 ? '<th>' + esc(c) + '</th>' : '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    return '<div class="ask-card"><div class="q">Q. ' + esc(it.q) + '</div><div class="a">' + esc(it.a) + '</div>' +
      '<button class="ask-more" type="button" aria-expanded="' + (open ? 'true' : 'false') + '">' + (open ? '접기 ▲' : '자세히 보기 ▼') + '</button>' +
      '<div class="ask-body' + (open ? ' on' : '') + '">' + String(it.body || '').split('\n').map(function (p) { return '<p>' + rich(p) + '</p>'; }).join('') + tb +
      (it.links && it.links.length ? '<div class="ask-links">' + it.links.map(function (l) { return '<a href="' + esc(l[1]) + '">' + esc(l[0]) + '</a>'; }).join('') + '</div>' : '') +
      '</div></div>';
  }
  function home() {
    var cats = [], by = {};
    DATA.items.forEach(function (it) { if (!by[it.cat]) { by[it.cat] = []; cats.push(it.cat); } by[it.cat].push(it); });
    out.innerHTML = '<div class="ask-lbl">많이 물어보시는 질문</div><div class="ask-chips">' + DATA.popular.map(function (n) { return chip(byN(n)); }).join('') + '</div>' +
      '<div class="ask-lbl">질문 전체 보기 (' + DATA.items.length + '개)</div><div class="ask-all">' +
      cats.map(function (c) { return '<details><summary>' + esc(c) + ' · ' + by[c].length + '</summary><div class="ask-chips">' + by[c].map(chip).join('') + '</div></details>'; }).join('') + '</div>';
  }
  function show(it, others) {
    out.innerHTML = card(it, false) +
      (others && others.length ? '<div class="ask-lbl">이런 질문도 있어요</div><div class="ask-chips">' + others.map(chip).join('') + '</div>' : '') +
      '<div class="ask-lbl">더 궁금하신 점은</div>' + cta() +
      '<div class="ask-chips" style="margin-top:12px"><button class="ask-chip" type="button" data-home>← 처음 질문 목록</button></div>';
    out.scrollTop = 0;
  }
  function ask(qs) {
    var nq = norm(qs); if (!nq) { home(); return; }
    var gq = grams(nq);
    var ranked = DATA.items.map(function (it) { return { it: it, s: score(it, nq, gq) }; }).sort(function (a, b) { return b.s - a.s; });
    var best = ranked[0];
    if (!best || best.s < 2.4) {
      out.innerHTML = '<div class="ask-none">유니가 아직 잘 모르는 질문이에요. 🙏<br>원장님께 직접 여쭤봐 주시면 정확하게 안내해 드릴게요.</div>' + cta() +
        '<div class="ask-lbl">혹시 이런 질문이었나요?</div><div class="ask-chips">' + ranked.slice(0, 3).map(function (r) { return chip(r.it); }).join('') + '</div>' +
        '<div class="ask-chips" style="margin-top:12px"><button class="ask-chip" type="button" data-home>← 처음 질문 목록</button></div>';
      return;
    }
    show(best.it, ranked.slice(1, 4).filter(function (r) { return r.s >= Math.max(2.4, best.s * 0.55); }).map(function (r) { return r.it; }));
  }

  var lastFocus = null;
  function open(q) {
    lastFocus = document.activeElement;
    wrap.classList.add('on'); out.innerHTML = '<div class="ask-lbl">불러오는 중…</div>';
    load().then(function () { if (q) { input.value = q; ask(q); } else home(); })
      .catch(function () { out.innerHTML = '<div class="ask-none">질문 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</div>' + cta(); });
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 60);
    try { navigator.sendBeacon && window.FEEDBACK_CFG && navigator.sendBeacon(window.FEEDBACK_CFG.endpoint, new Blob([JSON.stringify({ action: 'uiLog', 통합ID: localStorage.getItem('uvId') || '', 학원: '홈', 역할: '방문자', 화면: '홈페이지', 동작: '유니에게 물어보기 열기' })], { type: 'text/plain' })); } catch (e) {}
  }
  function close() { wrap.classList.remove('on'); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }

  fab.addEventListener('click', function () { open(); });
  wrap.addEventListener('click', function (e) {
    var t = e.target;
    if (t === wrap || t.closest('.ask-x')) { close(); return; }
    var c = t.closest('.ask-chip');
    if (c) { if (c.hasAttribute('data-home')) { input.value = ''; home(); return; } var it = byN(+c.getAttribute('data-n')); if (it) { input.value = ''; show(it, []); } return; }
    var m = t.closest('.ask-more');
    if (m) { var b = m.nextElementSibling, on = !b.classList.contains('on'); b.classList.toggle('on', on); m.textContent = on ? '접기 ▲' : '자세히 보기 ▼'; m.setAttribute('aria-expanded', on); return; }
    if (t.closest('[data-close]')) close();
  });
  wrap.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); load().then(function () { ask(input.value); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('on')) close(); });
  window.askUni = open;
  if (location.hash === '#ask') open();
  window.addEventListener('hashchange', function () { if (location.hash === '#ask') open(); });
})();
