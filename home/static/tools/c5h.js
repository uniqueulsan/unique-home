/* Class5 과제기록 수집기 v1.1 (2026-11-16) — Class5 아무 화면(선생님 로그인)에서 즐겨찾기 [과제기록 수집]으로 실행
 * 하는 일: 학습관리 달력(/homeworks?d=…)을 한 달씩 숨은 창에서 열어 학생·과제 날짜를 모으고, 그 달 날짜별 과제 상세
 *          (/movie/reportHomework/<학생>/<날짜>)의 점수·학습시간·활동별 점수를 읽어 30건마다 바로 시트에 저장
 *          → 학습기록_로그_전체 'Class5_과제기록' (hw_idx 로 중복 없음). 한 달 끝날 때마다 '끝난 달'로 기억 → 멈춰도 다음에 이어서.
 * 읽기만 함: Class5에서 아무것도 지우거나 바꾸지 않음. 열쇠는 더빙 수집기와 같은 것(c5c_key).
 * v1.1: 달력 창을 달마다 새로 만듦(두 번째 달에서 멈추던 문제) · 30건마다 저장 · 확인창 없음 · 진행률·남은 시간 · 끝난 달 건너뛰기
 */
(function () {
  if (!/class5\.co\.kr$/.test(location.hostname)) { alert('Class5(class5.co.kr) 화면에서 눌러 주세요.'); return; }
  var old = document.getElementById('c5h-panel'); if (old) old.remove();
  var EXEC = 'https:\/\/script.google.com/macros/s/AKfycbwAZUz-koxg_uNgPNcgIeimVZpBRjVb7-ESwdypwpcHITQ5E86REBIUh2XO1qmyBM9H/exec';
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var now = new Date(), CUR = now.getFullYear() + '-' + pad(now.getMonth() + 1);
  var PREV = (function () { var d = new Date(now.getFullYear(), now.getMonth() - 1, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); })();

  var P = document.createElement('div'); P.id = 'c5h-panel';
  P.style.cssText = 'position:fixed;right:16px;top:70px;z-index:2147483647;width:410px;max-height:84vh;overflow:auto;background:#fff;border:2px solid #2f6f8f;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);font:14px/1.5 "Malgun Gothic",sans-serif;color:#222;padding:14px';
  P.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px;color:#2f6f8f">📚 Class5 과제기록 수집 <span style="font-size:11px;color:#999">v1.1</span></b><a id="c5h-x" style="cursor:pointer;font-size:18px">✕</a></div>' +
    '<div style="margin-top:8px">학생: 이름이 <input id="c5h-pre" placeholder="예: A2 · D*5홍길동 (비우면 전체)" style="width:200px"> 로 시작</div>' +
    '<div style="margin-top:6px">기간: <select id="c5h-mode"><option value="2">최근 2달 (주 1회 갱신)</option><option value="6">최근 6달</option><option value="all">처음부터 전부 (2024-09~)</option></select></div>' +
    '<div style="margin-top:6px"><label><input type="checkbox" id="c5h-skip" checked> 이미 저장된 기록·끝난 달은 건너뛰기 (이어서 하기)</label></div>' +
    '<div id="c5h-keyrow" style="margin-top:6px">수집 열쇠(처음 한 번만): <input id="c5h-key" type="password" style="width:170px" autocomplete="off"></div>' +
    '<div id="c5h-keyok" style="margin-top:6px;display:none;color:#3a7a4f">🔑 열쇠 기억됨 <a id="c5h-keychg" style="cursor:pointer;color:#888;font-size:12px;margin-left:6px">바꾸기</a></div>' +
    '<div style="margin-top:10px;display:flex;gap:8px"><button id="c5h-dry" style="flex:1;padding:8px;border-radius:8px;border:1px solid #2f6f8f;background:#eef6fa;cursor:pointer">① 미리보기 (저장 안 함)</button>' +
    '<button id="c5h-go" style="flex:1;padding:8px;border-radius:8px;border:0;background:#2f6f8f;color:#fff;cursor:pointer">② 시트에 저장</button></div>' +
    '<button id="c5h-stop" style="margin-top:6px;width:100%;padding:6px;border-radius:8px;border:1px solid #c33;background:#fff;color:#c33;cursor:pointer;display:none">■ 멈추기 (저장된 것은 남음 · 다음에 이어서)</button>' +
    '<div id="c5h-bar" style="margin-top:10px;height:8px;background:#e8eef2;border-radius:4px;overflow:hidden;display:none"><div id="c5h-fill" style="height:100%;width:0;background:#2f6f8f"></div></div>' +
    '<div id="c5h-now" style="margin-top:4px;font-size:12.5px;color:#2f6f8f;font-weight:bold"></div>' +
    '<div id="c5h-log" style="margin-top:6px;font-size:12.5px;white-space:pre-wrap;background:#f6fafc;border-radius:8px;padding:8px;min-height:40px"></div>';
  document.body.appendChild(P);
  var $ = function (id) { return document.getElementById(id); };
  try { $('c5h-key').value = localStorage.getItem('c5c_key') || ''; } catch (e) {}
  if ($('c5h-key').value) { $('c5h-keyrow').style.display = 'none'; $('c5h-keyok').style.display = 'block'; }
  $('c5h-keychg').onclick = function () { $('c5h-keyrow').style.display = 'block'; $('c5h-keyok').style.display = 'none'; };
  var log = function (t) { $('c5h-log').textContent += t + '\n'; $('c5h-log').scrollTop = 1e9; };
  var STOP = false;
  $('c5h-x').onclick = function () { STOP = true; P.remove(); };
  $('c5h-stop').onclick = function () { STOP = true; log('… 멈추는 중 (지금 묶음까지 저장)'); };

  var MV = { 1: '단어학습', 2: '무비보기', 3: '어순배열', 4: '딕테이션', 5: '쉐도잉', 6: '문장만들기', 7: '더빙', 8: '더빙리허설', 9: '암기', 10: '리콜', 11: '스펠' };
  var ACT = { movie: MV, song: MV,
    book: { 1: '암기', 2: '리콜', 3: '스펠', 4: '문장익히기', 5: '어순배열', 6: '쉐도잉', 7: '문장만들기', 8: '본문듣기', 9: '본문익히기', 10: '낭독' },
    write: { 1: '암기', 2: '리콜', 3: '스펠', 4: '패턴설명', 5: '패턴듣기', 6: '패턴쉐도잉', 7: '패턴스피킹', 8: '패턴쓰기', 11: 'WriteMyStory', 12: 'ReadMyStory' },
    grammar: { 1: 'Words', 2: 'Rules', 3: 'Check', 4: 'Practice', 5: 'Upgrade', 6: 'Master' } };
  var TRACK = { movie: 'Movie', song: 'Song', book: 'Reading', write: 'Writing', grammar: 'Grammar' };

  function grabVar(h, name) {
    var m = h.match(new RegExp('(?:var|let|const)\\s+' + name + '\\s*=\\s*')); if (!m) return null;
    var i = m.index + m[0].length, open = h[i], close = open === '[' ? ']' : '}', d = 0, j = i, q = null;
    for (; j < h.length; j++) { var c = h[j];
      if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === open) d++; else if (c === close) { d--; if (d === 0) break; } }
    try { return JSON.parse(h.slice(i, j + 1)); } catch (e) { return null; }
  }
  function toItem(x, c5name) {
    var t = x.movie_type || '', map = ACT[t] || {}, info = x.hw_info || {};
    var acts = (x.activity_list || []).filter(function (a) { return map[a.activity] && a.score !== null && a.score !== undefined && a.score !== ''; })
      .map(function (a) { return map[a.activity] + Math.round(Number(a.score)); }).join(' · ');
    var last = String(x.last_submit_date || '').slice(0, 16);
    return { c5name: info.user_name || c5name, login_id: info.login_id || '', user_idx: String(x.std_user_idx || info.std_user_idx || ''),
      hw_idx: String(x.hw_idx), track: TRACK[t] || t, title: [x.title, x.subtitle].filter(Boolean).join(' - '), grade: x.grade || '',
      reg: String(x.reg_date || '').slice(0, 10), end: String(x.end_date || '').slice(0, 10), last: last,
      score: (x.progress === null || x.progress === undefined) ? '' : Number(x.progress),
      minutes: x.total_duration ? Math.round(Number(x.total_duration) / 60) : (last ? 0 : ''), acts: acts, gpoint: x.gr_point || '' };
  }

  /* 달력 한 달 — 창을 매번 새로 만들고, onload 대신 칸이 생길 때까지 최대 60초 기다림 */
  async function monthCells(ym) {
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-9999px;top:0;width:1200px;height:800px';
    f.src = '/homeworks?d=' + ym + '-01';
    document.body.appendChild(f);
    var cells = [], last = -1, stable = 0;
    for (var w = 0; w < 120 && !STOP; w++) {
      await sleep(500);
      try { if (f.contentWindow.location.search.indexOf('d=' + ym) < 0) continue; cells = f.contentDocument.querySelectorAll('.btn-std[data-date][data-idx]'); } catch (e) { cells = []; }
      if (cells.length && cells.length === last) { if (++stable >= 2) break; } else stable = 0;   // 칸 수가 1초 동안 그대로면 다 그려진 것
      last = cells.length;
    }
    var out = [].slice.call(cells).map(function (c) {
      return { uid: c.dataset.idx, date: c.dataset.date, name: ((c.querySelector('span') || c).textContent || '').trim(),
        hws: [].slice.call(c.querySelectorAll('.hw-item[data-idx]')).map(function (h) { return h.dataset.idx; }) };
    });
    f.remove();
    return out;
  }
  function months(mode) {
    var out = [], d = new Date(now.getFullYear(), now.getMonth(), 1), stop;
    if (mode === 'all') stop = new Date(2024, 8, 1); else stop = new Date(now.getFullYear(), now.getMonth() - Number(mode) + 1, 1);
    while (d >= stop) { out.push(d.getFullYear() + '-' + pad(d.getMonth() + 1)); d = new Date(d.getFullYear(), d.getMonth() - 1, 1); }
    return out;
  }
  async function post(body) {
    for (var t = 0; t < 3; t++) {
      try {
        var r = await fetch(EXEC, { method: 'POST', body: JSON.stringify(body) });
        var j = await r.json(); if (!j.ok) throw new Error(j.message || j.error || '서버 오류'); return j;
      } catch (e) { if (t === 2 || /열쇠/.test(e.message)) throw e; await sleep(3000); }
    }
  }
  var doneKey = function (pre, ym) { return 'c5h_done_' + (pre || 'ALL') + '_' + ym; };
  function fmtMin(s) { s = Math.max(0, Math.round(s)); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초'; }

  async function run(dry) {
    var key = $('c5h-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    try { localStorage.setItem('c5c_key', key); } catch (e) {}
    $('c5h-keyrow').style.display = 'none'; $('c5h-keyok').style.display = 'block';
    STOP = false; $('c5h-log').textContent = ''; $('c5h-stop').style.display = 'block'; $('c5h-bar').style.display = 'block';
    $('c5h-dry').disabled = $('c5h-go').disabled = true;
    var tot = { added: 0, updated: 0, same: 0 }, unm = {}, buf = [], bad = 0, t0 = Date.now();
    async function flush(force) {
      while (buf.length >= 30 || (force && buf.length)) {
        var j = await post({ action: 'c5History', token: key, dryRun: dry, items: buf.splice(0, 30) });
        tot.added += j.added; tot.updated += j.updated; tot.same += j.same;
        (j.unmatched || []).forEach(function (u) { unm[u.user_idx] = u; });
      }
    }
    var sum = function () { return '새 기록 ' + tot.added + ' · 바뀜 ' + tot.updated + ' · 그대로 ' + tot.same; };
    try {
      var pre = $('c5h-pre').value.trim(), mode = $('c5h-mode').value, skip = $('c5h-skip').checked;
      var known = {};
      if (skip) { var k = await post({ action: 'c5HistoryKnown', token: key }); known = k.known || {}; log('시트에 있는 기록 ' + k.count + '건 확인'); }
      var ms = months(mode), seen = {};
      for (var i = 0; i < ms.length && !STOP; i++) {
        var ym = ms[i], frac0 = i / ms.length;
        if (skip && !dry && ym < PREV && localStorage.getItem(doneKey(pre, ym))) { log(ym + ': 지난번에 끝낸 달 — 건너뜀'); continue; }
        $('c5h-now').textContent = ym + ' 달력 여는 중… (' + (i + 1) + '/' + ms.length + '달)';
        var cs = await monthCells(ym);
        if (STOP) break;
        var todo = cs.filter(function (c) {
          if (pre && c.name.indexOf(pre) !== 0) return false;
          var kk = c.uid + '|' + c.date; if (seen[kk]) return false; seen[kk] = 1;
          return !skip || !c.hws.length || c.hws.some(function (h) { return !known[h]; });
        });
        log(ym + ': 달력 ' + cs.length + '칸 → 가져올 것 ' + todo.length + '칸');
        for (var s = 0; s < todo.length && !STOP; s += 3) {
          var part = todo.slice(s, s + 3);
          var got = await Promise.all(part.map(async function (c) {
            try {
              var h = await (await fetch('/movie/reportHomework/' + c.uid + '/' + c.date, { credentials: 'include' })).text();
              var arr = grabVar(h, 'user_hw_list'); if (!arr) { bad++; return []; }
              return arr.map(function (x) { return toItem(x, c.name); });
            } catch (e) { bad++; return []; }
          }));
          got.forEach(function (a) { buf = buf.concat(a); });
          await flush(false);
          var frac = frac0 + (Math.min(s + 3, todo.length) / Math.max(1, todo.length)) / ms.length, el = (Date.now() - t0) / 1000;
          $('c5h-fill').style.width = Math.round(frac * 100) + '%';
          $('c5h-now').textContent = ym + ' ' + Math.min(s + 3, todo.length) + '/' + todo.length + '칸 · 전체 ' + Math.round(frac * 100) + '% · 남은 시간 약 ' + (frac > 0.02 ? fmtMin(el / frac - el) : '계산 중') + '\n' + (dry ? '[미리보기] ' : '저장됨: ') + sum();
          await sleep(300 + Math.random() * 300);
        }
        await flush(true);
        if (!STOP && !dry && ym < PREV) { try { localStorage.setItem(doneKey(pre, ym), '1'); } catch (e) {} }
      }
      await flush(true);
      $('c5h-fill').style.width = STOP ? $('c5h-fill').style.width : '100%';
      log('\n' + (STOP ? '■ 멈춤 — ' : '') + (dry ? '[미리보기 — 저장 안 함] ' : '✅ 저장: ') + sum() + (bad ? ' · 못 읽은 칸 ' + bad : '') + ' · ' + fmtMin((Date.now() - t0) / 1000));
      if (STOP && !dry) log('다시 ② 누르면 남은 것부터 이어서 합니다.');
      var um = Object.keys(unm).map(function (k3) { return unm[k3]; });
      if (um.length) { log('⚠ 학생 원본과 못 이은 학생 ' + um.length + '명 (기록은 저장, 통합ID 빈칸):'); um.forEach(function (u) { log('   ' + u.who + ' (' + (u.login_id || '아이디 없음') + ')'); }); }
    } catch (e) { log('오류: ' + e.message + ' — 다시 ② 누르면 이어서 합니다.'); try { await flush(true); } catch (e2) {} }
    finally { $('c5h-stop').style.display = 'none'; $('c5h-dry').disabled = $('c5h-go').disabled = false; }
  }
  $('c5h-dry').onclick = function () { run(true); };
  $('c5h-go').onclick = function () { run(false); };
})();
