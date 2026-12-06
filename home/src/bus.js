/* bus.js — 홈페이지 차량 노선표 (bus.html, 2026-10-15)
   원본 = 차량운행스케줄_v9_최종 시트 → REG busPublic (정류장 · 시각만, 아이 이름 없음).
   강사앱 🚌 차량 탭에서 바꾸면 5분 안에(보통 바로) 여기에도 바뀜. 인쇄 · PDF 저장 · 엑셀(CSV) 내려받기. */
(function () {
  var root = document.getElementById('busApp');
  if (!root) return;
  var API = root.getAttribute('data-api'), DN = ['월', '화', '수', '목', '금', '토'], D = null, DAY = '';
  var $ = function (s) { return root.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var today = function () { var d = new Date().getDay(); return d >= 1 && d <= 6 ? DN[d - 1] : '월'; };
  var days = function () { return DN.filter(function (d) { return D.days[d] && D.days[d].length; }); };

  var ACAD = { u: { name: '유니크 2관', lb: 'U2' }, m: { name: '유니크1관 · 엠베스트', lb: '1관' } };
  var mins = function (t) { var m = String(t).match(/(\d+):(\d+)/); return m ? +m[1] * 60 + +m[2] : 0; };
  function table(d, trip) {
    var L = (D.days[d] || []).filter(function (r) { return r.등하원 === trip; });
    if (!L.length) return '';
    var h = '', prev = null;
    L.forEach(function (r, i) {
      var a = r.학원 || '', st = r.학원역;
      if (prev && mins(r.시간) - mins(prev.시간) >= 15) h += '<li class="br-gap"><span></span><i></i><span>· · · ' + (mins(r.시간) - mins(prev.시간)) + '분 뒤</span></li>';
      h += '<li class="br' + (a ? ' a-' + a : '') + (st ? ' st' : '') + (r.구분 === '하차' ? ' dn' : '') + (i === L.length - 1 ? ' last' : '') + '">' +
        '<span class="br-t">' + esc(r.시간) + '</span><i class="br-ln"><b>' + (st ? ACAD[a].lb : '') + '</b></i>' +
        '<span class="br-p">' + (st ? '<strong>' + esc(ACAD[a].name) + '</strong>' : esc(r.장소)) +
        ' <em class="bus-tag ' + (r.구분 === '승차' ? 'up' : 'dn') + '">' + (st ? (r.구분 === '승차' ? '출발' : '도착') : (r.구분 === '승차' ? '타는 곳' : '내리는 곳')) + '</em>' +
        (r.map ? ' <a class="br-m" href="' + esc(r.map) + '" target="_blank" rel="noopener">위치</a>' : '') + '</span></li>';
      prev = r;
    });
    return '<section class="bus-trip"><h3>' + (trip === '등원' ? '등원 · 학원으로' : '하원 · 집으로') + '</h3><ol class="bus-rail">' + h + '</ol></section>';
  }
  function dayBlock(d) { return '<div class="bus-day" data-d="' + d + '"><h2 class="bus-dh">' + d + '요일</h2><div class="bus-cols">' + table(d, '등원') + table(d, '하원') + '</div></div>'; }
  function paint() {
    var ds = days();
    if (!ds.length) { $('.bus-body').innerHTML = '<p class="bus-empty">지금은 안내할 운행 노선이 없어요.</p>'; return; }
    if (ds.indexOf(DAY) < 0) DAY = ds.indexOf(today()) >= 0 ? today() : ds[0];
    $('.bus-chips').innerHTML = ds.map(function (d) { return '<button type="button" class="' + (d === DAY ? 'on' : '') + '" data-d="' + d + '">' + d + (d === today() ? ' <small>오늘</small>' : '') + '</button>'; }).join('');
    $('.bus-body').innerHTML = '<p class="bus-legend"><span><i class="u"></i>유니크 2관 노선</span><span><i class="m"></i>유니크1관 · 엠베스트 노선</span><span>큰 네모 = 학원</span></p>' + ds.map(dayBlock).join('');
    root.querySelectorAll('.bus-day').forEach(function (el) { el.classList.toggle('show', el.getAttribute('data-d') === DAY); });
    $('.bus-upd').textContent = '기준 ' + (D.updated || D.fetched || '').slice(0, 16).replace(/-/g, '.') + ' · 시간은 교통 상황에 따라 5분 안팎 달라질 수 있어요';
  }
  function csv() {
    var lines = [['요일', '등하원', '시각', '구분', '정류장', '지도']];
    days().forEach(function (d) { D.days[d].forEach(function (r) { lines.push([d, r.등하원, r.시간, r.구분 === '승차' ? '타는 곳' : '내리는 곳', r.장소, r.map || '']); }); });
    var text = '﻿' + lines.map(function (l) { return l.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = '유니크엠베스트_차량노선_' + (D.updated || D.fetched || '').slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.getAttribute('data-d')) { DAY = b.getAttribute('data-d'); paint(); return; }
    if (b.id === 'busPrint') { root.classList.add('print-all'); window.print(); setTimeout(function () { root.classList.remove('print-all'); }, 800); return; }
    if (b.id === 'busCsv') { csv(); return; }
    if (b.id === 'busRetry') { load(); }
  });
  function load() {
    $('.bus-body').innerHTML = '<p class="bus-empty">노선을 불러오는 중…</p>';
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'busPublic' }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r || !r.ok) throw new Error((r && r.message) || '오류'); D = r; root.classList.add('ready'); paint(); })
      .catch(function () { $('.bus-body').innerHTML = '<p class="bus-empty">노선을 불러오지 못했어요. <button type="button" id="busRetry">다시 시도</button><br>급하시면 아래 학원 전화로 문의해 주세요.</p>'; });
  }
  load();
})();
