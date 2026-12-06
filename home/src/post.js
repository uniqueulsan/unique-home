/* 글 페이지: 사진 비율에 맞춘 자동 배치 + 템플릿(6종)·사진별 설정 적용 + ?edit=1 편집 패널 (2026-10-03) */
(function () {
  var root = document.querySelector('.post-full'), body = document.querySelector('.post-body'); if (!body || !root) return;
  var NO = root.getAttribute('data-no') || '', API = root.getAttribute('data-api') || '';
  var TPLS = [
    ['auto', '자동', '사진 비율에 맞춰 알아서'],
    ['card', '카드뉴스형', '모든 사진을 폭 가득, 슬라이드 이미지 글'],
    ['read', '읽기 중심', '사진은 작게 가운데, 글이 주인공'],
    ['side', '글 옆 교차형', '긴 설명글 옆에 사진을 좌우로'],
    ['gal', '갤러리형', '연속 사진은 격자, 활동사진 많은 글'],
    ['hero', '대표사진형', '첫 사진을 크게, 나머지는 보통']
  ];
  var state = { t: 'auto', items: {} };
  var figs = [].slice.call(body.querySelectorAll('figure'));
  figs.forEach(function (f, i) { f.setAttribute('data-i', i); });
  var editing = /[?&]edit=1/.test(location.search);
  var panel = null, ok = false, msg = '', pin = '';

  function classify(fig) {
    var im = fig.querySelector('img'); if (!im || !im.naturalWidth) return;
    var w = im.naturalWidth, h = im.naturalHeight, r = w / h;
    fig.classList.remove('wide', 'sq', 'tall', 'small');
    fig.classList.add(w < 520 ? 'small' : r >= 1.45 ? 'wide' : r >= 0.85 ? 'sq' : 'tall');
  }
  function isP(e, min) { return e && e.tagName === 'P' && (e.textContent || '').trim().length >= min; }

  function apply() {
    body.className = 'post-body tpl-' + state.t;
    var side = 0, last = -99, kids = [].slice.call(body.children);
    figs.forEach(function (fig, i) {
      fig.classList.remove('fl', 'fl-l', 'fl-r', 'pv-full', 'pv-mid', 'pv-small', 'pv-left', 'pv-right', 'pv-hide');
      var v = state.items[i];
      if (!v && state.t === 'hero' && i === 0) v = 'full';
      if (v && v !== 'auto') fig.classList.add('pv-' + v);
      if (v === 'left' || v === 'right') { if (fig.parentNode === body) fig.classList.add('fl', v === 'left' ? 'fl-l' : 'fl-r'); return; }
      if (v) return;
      if (state.t !== 'side' && state.t !== 'auto') return;
      if (fig.parentNode !== body || !(fig.classList.contains('sq') || fig.classList.contains('tall'))) return;
      var k = kids.indexOf(fig), gap = state.t === 'side' ? 4 : 8;
      if (k - last < gap) return;
      var n1 = kids[k + 1], n2 = kids[k + 2], n3 = kids[k + 3];
      var ok = state.t === 'side' ? (isP(n1, 50) && isP(n2, 30)) : (isP(n1, 90) && isP(n2, 60) && isP(n3, 30));
      if (!ok) return;
      last = k; fig.classList.add('fl', side++ % 2 ? 'fl-l' : 'fl-r');
    });
    if (editing && panel) drawPanel();
  }

  figs.forEach(function (fig) {
    var im = fig.querySelector('img'); if (!im) return;
    var run = function () { classify(fig); apply(); };
    if (im.complete && im.naturalWidth) classify(fig); else im.addEventListener('load', run);
    im.addEventListener('click', function () {
      if (editing) return;
      var o = document.createElement('div'); o.className = 'lightbox';
      o.innerHTML = '<img src="' + im.src.replace(/\?type=w\d+/, '?type=w1600') + '" referrerpolicy="no-referrer" alt="">';
      o.onclick = function () { o.remove(); };
      document.body.appendChild(o);
    });
  });
  apply();

  /* 저장된 템플릿·사진 설정 불러오기 */
  if (API && NO) {
    fetch(API + '?api=postLayouts&logNo=' + NO).then(function (r) { return r.json(); }).then(function (d) {
      var L = d && d.layouts && d.layouts[NO]; if (!L) return;
      state.t = L.t || 'auto'; state.items = L.items || {}; apply();
    }).catch(function () {});
  }

  /* ───────── 편집 패널 (?edit=1) ───────── */
  if (!editing) return;
  try { pin = sessionStorage.getItem('postedit_pin') || ''; } catch (e) {}
  panel = document.createElement('div'); panel.className = 'pe-panel'; document.body.appendChild(panel);
  document.body.classList.add('pe-on');

  function recommend() {
    var n = figs.length, text = (body.textContent || '').replace(/\s+/g, '').length, runs = body.querySelectorAll('.fig-grid').length;
    if (n <= 2) return 'hero';
    if (runs >= 2) return 'gal';
    if (n >= 4 && text / n < 220) return 'card';
    if (text / n > 600) return 'side';
    return 'auto';
  }
  function post(obj) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(obj) }).then(function (r) { return r.json(); });
  }
  function drawPanel() {
    if (!ok) {
      panel.innerHTML = '<b>🛠 글 사진 배치 편집</b> <input id="pePin" type="password" inputmode="numeric" placeholder="강사 PIN" value="' + pin.replace(/"/g, '') + '"> <button id="peGo">확인</button> <span class="pe-msg">' + msg + '</span>';
      panel.querySelector('#peGo').onclick = function () {
        pin = panel.querySelector('#pePin').value.trim(); if (!pin) return;
        msg = '확인 중…'; panel.querySelector('.pe-msg').textContent = msg;
        post({ action: 'verifyPin', pin: pin }).then(function (r) {
          if (r && r.ok) { ok = true; msg = ''; try { sessionStorage.setItem('postedit_pin', pin); } catch (e) {} drawPanel(); drawBars(); }
          else { msg = (r && r.message) || 'PIN이 올바르지 않아요'; drawPanel(); }
        }).catch(function () { msg = '서버에 연결하지 못했어요'; drawPanel(); });
      };
      return;
    }
    var rec = recommend();
    panel.innerHTML = '<div class="pe-top"><b>🛠 글 사진 배치</b><span class="pe-msg">' + msg + '</span><button id="peSave" class="pe-save">저장</button><a href="' + location.pathname + '">편집 끝내기</a></div><div class="pe-tpls">' +
      TPLS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (state.t === t[0] ? 'on' : '') + '"><b>' + t[1] + (rec === t[0] ? ' <i>추천</i>' : '') + '</b><small>' + t[2] + '</small></button>'; }).join('') + '</div>';
    [].forEach.call(panel.querySelectorAll('.pe-tpls button'), function (b) { b.onclick = function () { state.t = b.getAttribute('data-t'); apply(); }; });
    panel.querySelector('#peSave').onclick = function () {
      msg = '저장 중…'; panel.querySelector('.pe-msg').textContent = msg;
      post({ action: 'postLayoutSave', pin: pin, logNo: NO, t: state.t, items: state.items }).then(function (r) {
        msg = (r && r.ok) ? '✅ 저장했어요' : ((r && r.message) || '저장하지 못했어요'); panel.querySelector('.pe-msg').textContent = msg;
      }).catch(function () { msg = '서버에 연결하지 못했어요'; panel.querySelector('.pe-msg').textContent = msg; });
    };
  }
  var BTN = [['auto', '자동'], ['full', '꽉'], ['mid', '보통'], ['small', '작게'], ['left', '← 글옆'], ['right', '글옆 →'], ['hide', '숨김']];
  function drawBars() {
    figs.forEach(function (fig, i) {
      var bar = fig.querySelector('.pe-bar');
      if (!bar) { bar = document.createElement('div'); bar.className = 'pe-bar'; fig.appendChild(bar); }
      bar.innerHTML = '<span>사진 ' + (i + 1) + '</span>' + BTN.map(function (b) { return '<button data-v="' + b[0] + '" class="' + ((state.items[i] || 'auto') === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('');
      [].forEach.call(bar.querySelectorAll('button'), function (bt) {
        bt.onclick = function (ev) { ev.stopPropagation(); var v = bt.getAttribute('data-v'); if (v === 'auto') delete state.items[i]; else state.items[i] = v; apply(); drawBars(); };
      });
    });
  }
  var oldApply = apply;
  apply = function () { oldApply(); if (ok) drawBars(); };
  drawPanel();
})();
