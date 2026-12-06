/* 2026-10-06 메뉴·글 검색 + 연관 메뉴 — 색인은 build.mjs 가 만드는 search-index.json
   열기: 상단 [검색] 버튼 · 키보드 '/' 또는 Ctrl+K · 사이트맵의 검색칸(data-search-inline)
   찾는 곳: 제목 · 설명 · 별칭(k). 여러 낱말은 모두 들어간 것만. 맨 위 결과와 같은 주제(tg)의 메뉴를 '연관 메뉴'로 보여 줌. */
(function () {
  'use strict';
  var IDX = null, loading = null;
  var ORDER = ['페이지', '학원 정보', '로그인 · 앱', '앱 화면 · 학생', '앱 화면 · 학부모', '앱 화면 · 강사', '앱 화면 · 공개 · 신입', '학습 사이트', '글 분류', '시리즈', '글'];
  var LIMIT = { '글': 8 };
  var QUICK = ['수강료', '상담', '로그인', '학습여권', '이번 주 미션', '월간 리포트', '우리 아이 공간', '신입 진단', 'IXL', '오시는 길'];

  function load() {
    if (IDX) return Promise.resolve(IDX);
    if (!loading) loading = fetch('search-index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (d) { IDX = d.map(function (o) { o._t = norm(o.t); o._d = norm(o.d || ''); o._k = norm(o.k || ''); return o; }); return IDX; })
      .catch(function () { loading = null; return []; });
    return loading;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s·・,./()\[\]{}"'!?~\-_:|]+/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark(text, words) {
    var out = esc(text);
    words.forEach(function (w) {
      if (!w) return;
      var re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }
  function search(q) {
    var raw = String(q || '').trim().split(/\s+/).filter(Boolean);
    var toks = raw.map(norm).filter(Boolean);
    if (!toks.length) return { hits: [], rel: [], words: [] };
    var hits = [];
    IDX.forEach(function (o) {
      var sc = 0;
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i], s = 0;
        if (o._t === t) s = 120; else if (o._t.indexOf(t) === 0) s = 90; else if (o._t.indexOf(t) >= 0) s = 70;
        else if (o._k.indexOf(t) >= 0) s = 45; else if (o._d.indexOf(t) >= 0) s = 30;
        if (!s) return;              // 모든 낱말이 들어가야 함
        sc += s;
      }
      if (o.g === '글') sc -= 15;     // 메뉴를 글보다 먼저
      hits.push({ o: o, s: sc });
    });
    hits.sort(function (a, b) { return b.s - a.s; });
    // 연관 메뉴: 맨 위 '메뉴'(글 제외) 결과들의 주제와 겹치는 다른 메뉴
    var top = hits.filter(function (h) { return h.o.g !== '글'; }).slice(0, 3);
    var tags = {};
    top.forEach(function (h, i) { (h.o.tg || []).forEach(function (t) { tags[t] = (tags[t] || 0) + (3 - i); }); });
    var shown = {}; hits.forEach(function (h) { shown[h.o.u + '|' + h.o.t] = 1; });
    var rel = [];
    if (top.length) IDX.forEach(function (o) {
      if (o.g === '글' || shown[o.u + '|' + o.t]) return;
      var w = 0; (o.tg || []).forEach(function (t) { w += tags[t] || 0; });
      if (w > 0) rel.push({ o: o, s: w });
    });
    rel.sort(function (a, b) { return b.s - a.s; });
    return { hits: hits.map(function (h) { return h.o; }), rel: rel.slice(0, 8).map(function (h) { return h.o; }), words: raw };
  }
  function linkAttrs(o) {
    return 'href="' + esc(o.u) + '"' + (o.ext ? ' target="_blank" rel="noopener"' : '');
  }
  function render(box, q) {
    if (!IDX) { box.innerHTML = '<p class="sx-msg">불러오는 중…</p>'; return; }
    if (!String(q || '').trim()) {
      box.innerHTML = '<p class="sx-h">자주 찾는 말</p><div class="sx-chips">' + QUICK.map(function (w) { return '<button type="button" data-q="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') +
        '</div><p class="sx-foot"><a href="sitemap.html">사이트맵 · 전체 메뉴 보기 →</a></p>';
      return;
    }
    var r = search(q), html = '';
    if (!r.hits.length) {
      html = '<p class="sx-msg">“' + esc(q) + '” 에 맞는 메뉴가 없어요. 다른 말로 찾아보거나 <a href="sitemap.html">사이트맵</a>을 열어 보세요.</p>';
    } else {
      var groups = {};
      r.hits.forEach(function (o) { (groups[o.g] = groups[o.g] || []).push(o); });
      var names = ORDER.filter(function (g) { return groups[g]; }).concat(Object.keys(groups).filter(function (g) { return ORDER.indexOf(g) < 0; }));
      names.forEach(function (g) {
        var list = groups[g], lim = LIMIT[g] || 6;
        html += '<p class="sx-h">' + esc(g) + ' <small>' + list.length + '</small></p><ul class="sx-list">' + list.slice(0, lim).map(function (o) {
          return '<li><a ' + linkAttrs(o) + '><b>' + mark(o.t, r.words) + '</b>' + (o.d ? '<span>' + mark(o.d, r.words) + '</span>' : '') + (o.ext ? '<i>새 창</i>' : '') + '</a></li>';
        }).join('') + '</ul>';
      });
    }
    if (r.rel.length) html += '<p class="sx-h sx-rel">연관 메뉴 <small>함께 찾는 곳</small></p><div class="sx-chips rel">' + r.rel.map(function (o) {
      return '<a ' + linkAttrs(o) + ' title="' + esc(o.d || '') + '">' + esc(o.t) + '</a>';
    }).join('') + '</div>';
    box.innerHTML = html;
  }
  function bindKeys(input, box) {
    input.addEventListener('keydown', function (e) {
      var as = box.querySelectorAll('a[href]'), cur = box.querySelector('a.on'), i = Array.prototype.indexOf.call(as, cur);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!as.length) return;
        i = e.key === 'ArrowDown' ? Math.min(as.length - 1, i + 1) : Math.max(0, i - 1);
        if (cur) cur.classList.remove('on'); as[i].classList.add('on'); as[i].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        var a = cur || box.querySelector('ul.sx-list a');
        if (a) { e.preventDefault(); a.click(); }
      }
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-q]');
      if (b) { input.value = b.getAttribute('data-q'); input.dispatchEvent(new Event('input')); input.focus(); }
    });
  }

  // ── 상단 검색 창(오버레이) ──
  var dlg = null;
  function open(q) {
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.className = 'sx-wrap'; dlg.setAttribute('data-noi18n', '');
      dlg.innerHTML = '<div class="sx-back" data-close></div><div class="sx-panel" role="dialog" aria-modal="true" aria-label="메뉴·글 검색">' +
        '<div class="sx-bar"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input type="search" placeholder="메뉴·글 검색 — 예: 수강료, 학습여권, 리포트" aria-label="검색어" autocomplete="off"><button type="button" class="sx-x" data-close aria-label="닫기">닫기</button></div>' +
        '<div class="sx-res"></div></div>';
      document.body.appendChild(dlg);
      var input = dlg.querySelector('input'), box = dlg.querySelector('.sx-res');
      input.addEventListener('input', function () { render(box, input.value); });
      bindKeys(input, box);
      dlg.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) close(); });
    }
    dlg.classList.add('on'); document.documentElement.classList.add('sx-lock');
    var inp = dlg.querySelector('input'), bx = dlg.querySelector('.sx-res');
    if (q != null) inp.value = q;
    render(bx, inp.value);
    load().then(function () { render(bx, inp.value); });
    setTimeout(function () { inp.focus(); inp.select(); }, 30);
  }
  function close() { if (dlg) dlg.classList.remove('on'); document.documentElement.classList.remove('sx-lock'); }

  document.addEventListener('click', function (e) { if (e.target.closest('[data-search-open]')) { e.preventDefault(); open(); } });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    if (e.key === 'Escape' && dlg && dlg.classList.contains('on')) close();
    else if (!typing && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) { e.preventDefault(); open(); }
  });

  // ── 페이지 안 검색칸(사이트맵) ──
  function initInline() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-search-inline]'), function (f) {
      var input = f.querySelector('input'), box = document.createElement('div');
      box.className = 'sx-res inline'; box.setAttribute('data-noi18n', ''); f.after(box);
      var go = function () { load().then(function () { render(box, input.value); }); };
      input.addEventListener('input', go); input.addEventListener('focus', go);
      f.addEventListener('submit', function (e) { e.preventDefault(); var a = box.querySelector('ul.sx-list a'); if (a) a.click(); });
      bindKeys(input, box);
    });
    var m = /[?&]q=([^&]+)/.exec(location.search);
    if (m) open(decodeURIComponent(m[1].replace(/\+/g, ' ')));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initInline); else initInline();
})();
