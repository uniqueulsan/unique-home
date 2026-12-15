/* Class5 더빙 수집기 v2.3 (2026-11-17) — Class5 리포트 화면(선생님 로그인)에서 즐겨찾기 [더빙 수집]으로 실행
 * 하는 일: 완료된 더빙 카드를 펼쳐 dub_send 링크·과제번호·대본을 모아 강사앱 c5Ingest 로 보냄 → 목소리기록에 '배포전' 등록.
 * 누르는 것은 카드의 펼치기 칸(.dropdown-cell)뿐. 과제수정·다시 과제내기·초기화 버튼은 절대 누르지 않음.
 * v2.0 (v1.1 대비):
 *   · 이미 목소리기록에 있는 더빙 · 낮은 점수(서버 기준 미만)는 카드를 펼치기 전에 건너뜀 → 훨씬 빠름
 *   · 학생 한 명 끝날 때마다 바로 저장 (멈추거나 끊겨도 저장된 것은 남음)
 *   · 오늘 끝낸 학생은 기억 → 다시 누르면 남은 학생부터 이어서
 *   · 학생 리포트를 '완료일 기간'으로만 열어 카드 수를 줄임 · 확인창 없음 · 진행률·남은 시간
 * v2.1: ③ Azure 발음 평가 다시 넣음 (v1.3 기능) + 대기 문장이 없어질 때까지 120문장씩 이어서 · 진행률 · 저장 끝나면 바로 평가(선택)
 * v2.3: 단추 정리 — 큰 [▶ 수집 시작](저장+발음 평가) 하나, 미리보기·발음 평가만은 작게 '가끔 쓰는 것'으로
 * v2.4 (2026-11-22): 수집 조건 고르기 — Class5 점수 하한 · 발음 정확도(Azure) 급간(90↑ · 75~89 · 60~74 · 60 미만). 고르지 않은 급간은 발음 평가가 끝나면 강사앱에서 자동으로 내려감. 배포 기준은 그대로.
 * v2.2: Class5에서 지워진 더빙(학생이 다시 녹음 · 과제 초기화)은 서버가 건너뛰지 않게 알려 줌 → 새 링크로 같은 줄을 바꿔 넣음
 */
(function () {
  if (!/class5\.co\.kr$/.test(location.hostname) || !/^\/report/.test(location.pathname)) { alert('Class5 리포트 화면(class5.co.kr/report)에서 눌러 주세요.'); return; }
  var old = document.getElementById('c5c-panel'); if (old) old.remove();
  var EXEC = 'https:\/\/script.google.com/macros/s/AKfycbwAZUz-koxg_uNgPNcgIeimVZpBRjVb7-ESwdypwpcHITQ5E86REBIUh2XO1qmyBM9H/exec';
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var jitter = function (a, b) { return sleep(a + Math.random() * (b - a)); };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var now = new Date(), TODAY = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());

  var P = document.createElement('div'); P.id = 'c5c-panel';
  P.style.cssText = 'position:fixed;right:16px;top:70px;z-index:2147483647;width:400px;max-height:84vh;overflow:auto;background:#fff;border:2px solid #5b3a7a;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);font:14px/1.5 "Malgun Gothic",sans-serif;color:#222;padding:14px';
  P.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px;color:#5b3a7a">🎬 Class5 더빙 수집 <span style="font-size:11px;color:#999">v2.4</span></b><a id="c5c-x" style="cursor:pointer;font-size:18px">✕</a></div>' +
    '<div style="margin-top:8px"><label><input type="radio" name="c5c-who" value="cur"> 지금 보는 학생만</label><br>' +
    '<label><input type="radio" name="c5c-who" value="all" checked> 왼쪽 목록 학생 — 이름이 <input id="c5c-pre" placeholder="예: A2 (비우면 전체)" style="width:120px"> 로 시작</label></div>' +
    '<div style="margin-top:6px">완료일: 최근 <input id="c5c-days" type="number" value="14" min="1" max="120" style="width:52px"> 일</div>' +
    '<div style="margin-top:8px;padding:8px 10px;background:#faf8fc;border:1px solid #e6dcef;border-radius:10px">' +
      '<b style="color:#5b3a7a">수집 조건</b>' +
      '<div style="margin-top:4px">Class5 점수 <input id="c5c-min" type="number" value="80" min="0" max="100" style="width:52px"> 점 이상만</div>' +
      '<div style="margin-top:6px">발음 정확도(Azure) — 고른 급간만 남김</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;margin-top:2px">' +
        '<label><input type="checkbox" class="c5c-band" value="90" checked> 💎 90 이상</label>' +
        '<label><input type="checkbox" class="c5c-band" value="75" checked> 🔧 75 ~ 89</label>' +
        '<label><input type="checkbox" class="c5c-band" value="60" checked> 🌱 60 ~ 74</label>' +
        '<label><input type="checkbox" class="c5c-band" value="0" checked> ⚪ 60 미만</label></div>' +
      '<div style="margin-top:6px;font-size:12px">빠른 선택: ' +
        '<a class="c5c-pre" data-p="all" style="cursor:pointer;color:#5b3a7a;text-decoration:underline">전부</a> · ' +
        '<a class="c5c-pre" data-p="good" style="cursor:pointer;color:#5b3a7a;text-decoration:underline">잘한 것만(75↑)</a> · ' +
        '<a class="c5c-pre" data-p="before" style="cursor:pointer;color:#5b3a7a;text-decoration:underline">비포 자료(75 미만·점수 무관)</a></div>' +
      '<div style="margin-top:4px;font-size:11.5px;color:#888;line-height:1.4">발음 정확도는 저장한 뒤 평가로 나와요. 고르지 않은 급간은 평가가 끝나면 강사앱에서 자동으로 내려가요(다시 수집 안 함). 80점 미만으로 모은 것은 학부모에게 자동으로 나가지 않아요.</div>' +
    '</div>' +
    '<div id="c5c-keyrow" style="margin-top:6px">수집 열쇠(처음 한 번만): <input id="c5c-key" type="password" style="width:170px" autocomplete="off"></div>' +
    '<div id="c5c-keyok" style="margin-top:6px;display:none;color:#3a7a4f">🔑 열쇠 기억됨 <a id="c5c-keychg" style="cursor:pointer;color:#888;font-size:12px;margin-left:6px">바꾸기</a></div>' +
    '<button id="c5c-go" style="margin-top:12px;width:100%;padding:12px;border-radius:10px;border:0;background:#5b3a7a;color:#fff;cursor:pointer;font-size:15px;font-weight:bold">▶ 수집 시작 — 저장 + 발음 평가<br><span style="font-size:12px;font-weight:normal">(이것만 누르세요)</span></button>' +
    '<div style="margin-top:6px;font-size:12px;color:#666"><label><input type="checkbox" id="c5c-autoaz" checked> 저장이 끝나면 발음 평가까지 이어서</label></div>' +
    '<div style="margin-top:8px;padding-top:6px;border-top:1px dashed #ddd;font-size:12px;color:#888">가끔 쓰는 것: ' +
    '<button id="c5c-dry" style="padding:3px 8px;border-radius:6px;border:1px solid #ccc;background:#fafafa;color:#666;cursor:pointer;font-size:12px">미리보기만 (저장 안 함)</button> ' +
    '<button id="c5c-az" style="padding:3px 8px;border-radius:6px;border:1px solid #ccc;background:#fafafa;color:#666;cursor:pointer;font-size:12px" title="발음 평가가 중간에 끊겼을 때 남은 것만 이어서">발음 평가만 이어서</button> ' +
    '<button id="c5c-pairs" style="padding:3px 8px;border-radius:6px;border:1px solid #ccc;background:#fafafa;color:#666;cursor:pointer;font-size:12px" title="발음 평가가 끝난 뒤 — PC 다운로더용 비교 영상 목록(pairs.json) 내려받기">🎬 비교 영상 목록</button> ' +
    '<button id="c5c-arch" style="padding:3px 8px;border-radius:6px;border:1px solid #ccc;background:#fafafa;color:#666;cursor:pointer;font-size:12px" title="퇴원생·계정 닫을 학생의 더빙 전체 보관 목록(archive.json) 내려받기">📦 더빙 보관 목록</button> ' +
    '<button id="c5c-hq" style="padding:3px 8px;border-radius:6px;border:1px solid #c9a227;background:#fffaf0;color:#8a6d00;cursor:pointer;font-size:12px" title="더빙을 아주 잘한 아이만 최고 화질로 보관하는 목록(archive_hq.json) 내려받기">💎 고화질 보관</button> ' +
    '<button id="c5c-alink" style="padding:3px 8px;border-radius:6px;border:1px solid #ccc;background:#fafafa;color:#666;cursor:pointer;font-size:12px" title="구글 드라이브에 올라간 보관본을 학생 페이지(우리 아이 공간)에 연결">🔗 보관 링크 맞추기</button></div>' +
    '<div style="margin-top:4px;text-align:right"><a id="c5c-reset" style="cursor:pointer;color:#888;font-size:12px">오늘 끝낸 학생 기록 지우고 처음부터</a></div>' +
    '<button id="c5c-stop" style="margin-top:6px;width:100%;padding:6px;border-radius:8px;border:1px solid #c33;background:#fff;color:#c33;cursor:pointer;display:none">■ 멈추기 (저장된 것은 남음 · 다음에 이어서)</button>' +
    '<div id="c5c-bar" style="margin-top:10px;height:8px;background:#efe8f5;border-radius:4px;overflow:hidden;display:none"><div id="c5c-fill" style="height:100%;width:0;background:#5b3a7a"></div></div>' +
    '<div id="c5c-now" style="margin-top:4px;font-size:12.5px;color:#5b3a7a;font-weight:bold;white-space:pre-wrap"></div>' +
    '<div id="c5c-log" style="margin-top:6px;font-size:12.5px;white-space:pre-wrap;background:#faf8fc;border-radius:8px;padding:8px;min-height:40px"></div>';
  document.body.appendChild(P);
  var $ = function (id) { return document.getElementById(id); };
  try { $('c5c-key').value = localStorage.getItem('c5c_key') || ''; } catch (e) {}
  if ($('c5c-key').value) { $('c5c-keyrow').style.display = 'none'; $('c5c-keyok').style.display = 'block'; }
  $('c5c-keychg').onclick = function () { $('c5c-keyrow').style.display = 'block'; $('c5c-keyok').style.display = 'none'; };
  /* 수집 조건 — 고른 값은 이 PC에 기억 */
  function getCond() {
    var b = [].slice.call(P.querySelectorAll('.c5c-band')).filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
    var m = Number($('c5c-min').value); m = isNaN(m) ? 80 : Math.max(0, Math.min(100, Math.round(m)));
    return { min: m, bands: b };
  }
  function setCond(c) {
    if (!c) return;
    if (c.min !== undefined) $('c5c-min').value = c.min;
    if (c.bands) [].slice.call(P.querySelectorAll('.c5c-band')).forEach(function (x) { x.checked = c.bands.indexOf(x.value) >= 0; });
  }
  function saveCond() { try { localStorage.setItem('c5c_cond', JSON.stringify(getCond())); } catch (e) {} }
  try { setCond(JSON.parse(localStorage.getItem('c5c_cond') || 'null')); } catch (e) {}
  var PRESET = { all: { min: 80, bands: ['90', '75', '60', '0'] }, good: { min: 80, bands: ['90', '75'] }, before: { min: 0, bands: ['60', '0'] } };
  [].slice.call(P.querySelectorAll('.c5c-pre')).forEach(function (a) { a.onclick = function () { setCond(PRESET[a.dataset.p]); saveCond(); }; });
  [].slice.call(P.querySelectorAll('.c5c-band')).concat([$('c5c-min')]).forEach(function (x) { x.onchange = saveCond; });
  var BAND_NAME = { '90': '90↑', '75': '75~89', '60': '60~74', '0': '60 미만' };
  var COND = getCond();
  var log = function (t) { $('c5c-log').textContent += t + '\n'; $('c5c-log').scrollTop = 1e9; };
  var STOP = false;
  $('c5c-x').onclick = function () { STOP = true; P.remove(); };
  $('c5c-stop').onclick = function () { STOP = true; log('… 멈추는 중 (지금 학생까지 저장)'); };
  var DONE_KEY = 'c5d_done_' + TODAY;
  function doneList() { try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch (e) { return []; } }
  function markDone(uid) { var d = doneList(); if (d.indexOf(uid) < 0) d.push(uid); try { localStorage.setItem(DONE_KEY, JSON.stringify(d)); } catch (e) {} }
  $('c5c-reset').onclick = function () { try { localStorage.removeItem(DONE_KEY); } catch (e) {} log('오늘 끝낸 학생 기록을 지웠어요. 다음 실행은 처음부터.'); };

  function ymd(m, d) { var y = now.getFullYear(); if (m > now.getMonth() + 2) y--; return y + '-' + pad(m) + '-' + pad(d); }
  function parseCard(it) {
    var t = (it.querySelector('.mv-cell') || it).innerText.replace(/\s+/g, ' ');
    var done = t.match(/(\d{1,2})\/(\d{1,2})\s*\(.\)\s*(\d{1,2}):(\d{2})/);
    var due = t.match(/(\d{1,2})월\s*(\d{1,2})일/);
    var sc = ((it.querySelector('.status-cell') || {}).innerText || '').match(/(\d+)\s*점/);
    return { title: ((it.querySelector('.a-go-mv') || {}).textContent || '').trim(),
      done: done ? ymd(+done[1], +done[2]) : '', due: due ? ymd(+due[1], +due[2]) : '', score: sc ? Number(sc[1]) : '' };
  }
  function grabVar(h, name) {
    var m = h.match(new RegExp('(?:var|let|const)\\s+' + name + '\\s*=\\s*')); if (!m) return null;
    var i = m.index + m[0].length, open = h[i], close = open === '[' ? ']' : '}', d = 0, j = i, q = null;
    for (; j < h.length; j++) { var c = h[j];
      if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === open) d++; else if (c === close) { d--; if (d === 0) break; } }
    try { return JSON.parse(h.slice(i, j + 1)); } catch (e) { return null; }
  }
  async function dubDetail(code) {
    try {
      var h = await (await fetch('/dub_send/' + code, { credentials: 'include' })).text();
      var mv = grabVar(h, 'mv_info') || {}, dl = grabVar(h, 'dub_list') || [];
      return { video_id: mv.video_id || '', dub_ts: mv.dub_ts || '', dub_te: mv.dub_te || '',
        lines: dl.map(function (x) { return { st_idx: x.st_idx, st_en: x.st_en, st_ko: x.st_ko, mp3: x.dubbing_path, st_ts: x.st_ts, st_te: x.st_te, duration: x.duration }; }) };
    } catch (e) { return { lines: [] }; }
  }

  var KNOWN = {}, MIN = 0, CNT = { skipKnown: 0, skipLow: 0 };
  async function collectDoc(doc, c5name, sinceStr) {
    var out = [], items = [].slice.call(doc.querySelectorAll('.report-item'));
    var cand = items.filter(function (it) { var p = parseCard(it); return p.done && p.done >= sinceStr; });
    var n0 = out.length, sk = 0;
    for (var k = 0; k < cand.length && !STOP; k++) {
      var it = cand[k], p = parseCard(it), inp = it.querySelector('input.dub-share-url'), dd = it.querySelector('.dropdown-cell');
      if (!inp || !dd) continue;
      var panel = it.nextElementSibling, g0 = panel && panel.querySelector ? panel.querySelector('.btn-answer-group[data-hw-idx]') : null;
      if (g0 && KNOWN[g0.dataset.userIdx + '_' + g0.dataset.hwIdx]) { CNT.skipKnown++; sk++; continue; }   // 이미 있음 → 펼치지 않음
      if (MIN && p.score !== '' && p.score < MIN) { CNT.skipLow++; sk++; continue; }                         // 낮은 점수 → 서버도 안 받음
      var was = inp.value;
      if (!was) { dd.click(); for (var w = 0; w < 16 && !inp.value; w++) await sleep(400); }
      var v = inp.value, m = v.match(/dub_send\/([A-Za-z0-9]+)/);
      var g = (panel && panel.querySelector) ? panel.querySelector('.btn-answer-group[data-hw-idx]') : null;
      if (!was) dd.click();
      if (!m) { await jitter(300, 600); continue; }
      if (g && KNOWN[g.dataset.userIdx + '_' + g.dataset.hwIdx]) { CNT.skipKnown++; sk++; continue; }
      var det = await dubDetail(m[1]);
      out.push({ c5name: c5name, user_idx: g ? g.dataset.userIdx : '', hw_idx: g ? g.dataset.hwIdx : '',
        link: 'https:\/\/www.class5.co.kr/dub_send/' + m[1], title: p.title, due: p.due, done: p.done, score: p.score,
        video_id: det.video_id, dub_ts: det.dub_ts, dub_te: det.dub_te, lines: det.lines });
      await jitter(800, 1400);
    }
    log('· ' + c5name + ': 완료 ' + cand.length + ' → 새 더빙 ' + (out.length - n0) + (sk ? ' (건너뜀 ' + sk + ')' : ''));
    return out;
  }
  function loadFrame(uid, sinceStr) {
    return new Promise(function (res) {
      var f = document.createElement('iframe'), fired = false;
      f.style.cssText = 'position:fixed;left:-5000px;top:0;width:1200px;height:900px';
      var go = async function () { if (fired) return; fired = true;
        for (var w = 0; w < 24; w++) { try { if (f.contentDocument.querySelector('.report-item')) break; } catch (e) {} await sleep(500); }
        res(f); };
      f.onload = go; setTimeout(go, 30000);                                                  // onload가 안 와도 30초 뒤 진행
      f.src = '/report/0/' + uid + '/0?from=' + shiftDay(sinceStr, -45) + '&to=' + shiftDay(TODAY, 30);; document.body.appendChild(f);   // 리포트 기간은 '마감일' 기준 → 넉넉히
    });
  }
  async function post(body) {
    for (var t = 0; t < 3; t++) {
      try { var r = await fetch(EXEC, { method: 'POST', body: JSON.stringify(body) }); var j = await r.json(); if (!j.ok) throw new Error(j.message || '서버 오류'); return j; }
      catch (e) { if (t === 2 || /열쇠/.test(e.message)) throw e; await sleep(3000); }
    }
  }
  var TOT = { added: 0, skipped: 0, unmatched: [] };
  async function send(items, dry, key) {
    for (var i = 0; i < items.length; i += 25) {
      var j = await post({ action: 'c5Ingest', token: key, dryRun: dry, minScore: COND.min, azBands: COND.bands, items: items.slice(i, i + 25) });
      TOT.added += (j.added || []).length; TOT.repl = (TOT.repl || 0) + (j.added || []).filter(function (x) { return x.바꿈; }).length; TOT.skipped += (j.skipped || []).length; TOT.unmatched = TOT.unmatched.concat(j.unmatched || []);
    }
    items.forEach(function (x) { if (x.user_idx && x.hw_idx) KNOWN[x.user_idx + '_' + x.hw_idx] = 1; });
  }
  function shiftDay(d, n) { var x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
  function fmt(s) { s = Math.max(0, Math.round(s)); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초'; }


  /* ---------- ③ Azure 발음 평가: mp3 → 16kHz mono WAV → 서버 (v1.3 그대로 + 이어서·진행률) ---------- */
  function b64(ab) { var u = new Uint8Array(ab), s = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(s); }
  async function toWav16k(arr) {
    var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
    var buf = await ctx.decodeAudioData(arr); try { ctx.close(); } catch (e) {}
    if (buf.duration > 29) throw new Error('30초 넘는 녹음');
    var len = Math.max(1, Math.ceil(buf.duration * 16000)), off = new OfflineAudioContext(1, len, 16000);
    var src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    var d = (await off.startRendering()).getChannelData(0), ab = new ArrayBuffer(44 + d.length * 2), v = new DataView(ab);
    var ws = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, d.length * 2, true);
    for (var i = 0, o = 44; i < d.length; i++, o += 2) { var x = Math.max(-1, Math.min(1, d[i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7FFF, true); }
    return b64(ab);
  }
  async function assessAll(key) {
    var okN = 0, badN = 0, round = 0, seenRows = {}, t0 = Date.now(), PK = [], paidN = 0, halt = '';
    log('\n🎙 발음 평가 시작');
    try {   // 2026-12-04 비교 영상용: '추천' 짝인데 문장 정보가 없는 예전 더빙을 먼저 채움
      var nd = await post({ action: 'c5PairNeeds', token: key });
      if ((nd.items || []).length) {
        log('🎬 비교 영상 추천 짝 — 문장 정보 채우기 ' + nd.items.length + '개');
        for (var ni = 0; ni < nd.items.length && !STOP; ni++) {
          var n0 = nd.items[ni], code = (n0.link.match(/dub_send\/([A-Za-z0-9]+)/) || [])[1]; if (!code) continue;
          var dt = await dubDetail(code);
          var fr = await post({ action: 'c5DetailFill', token: key, items: [{ link: n0.link, key: n0.key, row: n0.row, video_id: dt.video_id, lines: dt.lines }] });
          var f0 = (fr.done || [])[0] || {}; if (f0.ok) PK.push(n0.key);
          log('  · ' + n0.name + ' ' + String(n0.title).slice(0, 30) + ': ' + (f0.ok ? (f0.lines ? f0.lines + '문장' : f0.why) : '못 함 ' + (f0.why || '')));
          await jitter(800, 1400);
        }
      }
    } catch (eN) { log('(비교 영상 짝 채우기 건너뜀: ' + eN.message + ')'); }
    while (!STOP && !halt && round < 30) {
      round++;
      var q = await post({ action: 'c5AssessQueue', token: key, limit: 120, keys: PK });
      var items = (q.items || []).filter(function (it) { return !seenRows[it.row]; });    // 이번에 실패한 문장은 같은 실행에서 다시 안 함
      if (!items.length) break;
      log((round > 1 ? '다음 묶음 ' : '평가할 문장 ') + items.length + '개');
      var batch = [];
      for (var i = 0; i < items.length && !STOP && !halt; i++) {
        var it = items[i]; seenRows[it.row] = 1;
        try {
          var arr = await (await fetch(it.mp3, { credentials: 'include' })).arrayBuffer();
          batch.push({ row: it.row, key: it.key, st_idx: it.st_idx, wav: await toWav16k(arr) });
        } catch (e) { badN++; log('  · ' + it.name + ' 문장 ' + it.st_idx + ' 건너뜀: ' + e.message); }
        if (batch.length >= 6 || i === items.length - 1) {
          if (batch.length) {
            var r = await post({ action: 'c5Assess', token: key, items: batch });
            (r.done || []).forEach(function (d) { if (d.ok) okN++; else { badN++; if (d.why) log('  · ' + d.why); } });
            (r.summaries || []).forEach(function (s) { log('\n' + s); });
            paidN += r.paidN || 0; if (r.stop) { halt = r.stop; log('\n⏸ ' + halt + ' 남은 문장은 다음에 이어서 평가해요.'); }
            if (r.keepChanged) log('  💎 소장용 분류 바뀜 ' + r.keepChanged + '개');
            batch = [];
          }
          $('c5c-now').textContent = '🎙 발음 평가 ' + (round > 1 ? round + '번째 묶음 · ' : '') + (i + 1) + '/' + items.length + '문장 · 평가 ' + okN + ' · 못 함 ' + badN + ' · ' + fmt((Date.now() - t0) / 1000);
          $('c5c-fill').style.width = Math.round((i + 1) / items.length * 100) + '%';
          await jitter(300, 600);
        }
      }
    }
    log('\n🎙 발음 평가 ' + (STOP || halt ? '멈춤' : '완료') + ' — 평가 ' + okN + (paidN ? '(유료 ' + paidN + ')' : '') + ' · 못 함 ' + badN + (okN ? '\n더빙마다 측정 근거 문장(🎙)이 강사앱 메모에 붙었어요. 자동 배포 기준에 맞으면 다음 날 학부모 화면에 보여요.' : (badN ? '' : ' (평가할 문장 없음)')));
  }

  async function run(dry) {
    var key = $('c5c-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    COND = getCond(); if (!COND.bands.length) { alert('발음 정확도 급간을 하나 이상 골라 주세요.'); return; }
    saveCond();
    try { localStorage.setItem('c5c_key', key); } catch (e) {}
    $('c5c-keyrow').style.display = 'none'; $('c5c-keyok').style.display = 'block';
    STOP = false; $('c5c-log').textContent = ''; $('c5c-stop').style.display = 'block'; $('c5c-bar').style.display = 'block';
    $('c5c-dry').disabled = $('c5c-go').disabled = $('c5c-az').disabled = true;
    TOT = { added: 0, skipped: 0, unmatched: [] }; CNT = { skipKnown: 0, skipLow: 0 };
    var t0 = Date.now(), sum = function () { return (dry ? '[미리보기] 올릴 것 ' : '저장 ') + TOT.added + ' · 이미 있음 ' + (CNT.skipKnown + TOT.skipped) + ' · 낮은 점수 ' + CNT.skipLow + (TOT.repl ? ' · 지워진 링크 새로 바꿈 ' + TOT.repl : ''); };
    try {
      try { var k = await post({ action: 'c5IngestKnown', token: key }); (k.keys || []).forEach(function (x) { KNOWN[x] = 1; }); log('목소리기록에 있는 더빙 ' + (k.keys || []).length + '개'); }
      catch (e) { log('(이미 있는 더빙 목록을 못 받음 — 전부 확인합니다: ' + e.message + ')'); }
      MIN = COND.min;
      log('수집 조건 · Class5 ' + (MIN ? MIN + '점 이상' : '점수 무관') + ' · 발음 정확도 ' + (COND.bands.length === 4 ? '전부' : COND.bands.map(function (b) { return BAND_NAME[b]; }).join(', ') + '만 남김'));
      var days = Math.max(1, Math.min(120, Number($('c5c-days').value) || 14));
      var since = new Date(now.getTime() - days * 864e5), sinceStr = since.getFullYear() + '-' + pad(since.getMonth() + 1) + '-' + pad(since.getDate());
      var who = document.querySelector('input[name=c5c-who]:checked').value;
      var stds = [].slice.call(document.querySelectorAll('.std-item[data-user-idx]')).map(function (e) { return { uid: e.dataset.userIdx, name: e.innerText.trim().split('\n')[0].trim(), el: e }; });
      if (who === 'cur') {
        var curUid = (location.pathname.match(/\/report\/\d+\/(\d+)/) || [])[1];
        var cur = stds.filter(function (s) { return s.uid === curUid; })[0] || stds.filter(function (s) { return /active|on|select/.test(s.el.className); })[0];
        if (!cur) { log('지금 학생을 못 찾았어요. 왼쪽에서 학생을 한 번 누른 뒤 다시 해 주세요.'); return; }
        var mine = await collectDoc(document, cur.name, sinceStr);
        if (mine.length) await send(mine, dry, key);
      } else {
        var pre = $('c5c-pre').value.trim(), done = dry ? [] : doneList();
        var list = stds.filter(function (s) { return !pre || s.name.indexOf(pre) === 0; });
        var todo = list.filter(function (s) { return done.indexOf(s.uid) < 0; });
        log('학생 ' + list.length + '명' + (list.length - todo.length ? ' (오늘 끝낸 ' + (list.length - todo.length) + '명 건너뜀)' : '') + ' · 완료일 ' + sinceStr + ' 이후');
        for (var i = 0; i < todo.length && !STOP; i++) {
          var el = (Date.now() - t0) / 1000;
          $('c5c-fill').style.width = Math.round(i / todo.length * 100) + '%';
          $('c5c-now').textContent = (i + 1) + '/' + todo.length + '명 · ' + todo[i].name + ' · 남은 시간 약 ' + (i ? fmt(el / i * (todo.length - i)) : '계산 중') + '\n' + sum();
          var f = await loadFrame(todo[i].uid, sinceStr), got = [];
          try { got = await collectDoc(f.contentDocument, todo[i].name, sinceStr); } catch (e) { log('  ⚠ ' + todo[i].name + ' 읽기 실패: ' + e.message); }
          f.remove();
          if (got.length) await send(got, dry, key);                                       // 학생마다 바로 저장
          if (!STOP && !dry) markDone(todo[i].uid);
          await jitter(600, 1200);
        }
      }
      $('c5c-fill').style.width = STOP ? $('c5c-fill').style.width : '100%';
      $('c5c-now').textContent = sum();
      log('\n' + (STOP ? '■ 멈춤 — ' : '✅ 끝 — ') + sum() + ' · ' + fmt((Date.now() - t0) / 1000));
      TOT.unmatched.forEach(function (u) { log('  ⚠ ' + u.who + ' — ' + u.why); });
      if (STOP && !dry) log('다시 ▶ 수집 시작을 누르면 남은 학생부터 이어서 합니다.');
      if (!dry && TOT.added) log('\n강사앱 Class5 관리에 배포 전으로 올라갔어요 — 발음 평가 뒤 기준에 맞으면 다음 날 아침 자동 배포돼요.');
      if (!dry && !STOP && $('c5c-autoaz').checked) await assessAll(key);
    } catch (e) { log('오류: ' + e.message + ' — 다시 ▶ 수집 시작을 누르면 남은 학생부터 이어서 합니다.'); }
    finally { $('c5c-stop').style.display = 'none'; $('c5c-dry').disabled = $('c5c-go').disabled = $('c5c-az').disabled = false; }
  }
  $('c5c-dry').onclick = function () { run(true); };
  $('c5c-go').onclick = function () { run(false); };
  $('c5c-alink').onclick = async function () {   // 2026-12-09 드라이브 보관본 → 학생 페이지 📦 더빙 보관함
    var key = $('c5c-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    log('\n🔗 보관 링크 맞추는 중… (한 번에 4분씩)');
    try {
      for (var k = 0; k < 20; k++) {
        var r = await post({ action: 'c5ArchiveLink', token: key });
        log('  · ' + (r.message || ''));
        if (!r.ok || !r.more) break;
      }
    } catch (e) { log('오류: ' + e.message); }
  };
  $('c5c-arch').onclick = async function () {   // 2026-12-09 퇴원생 더빙 보관·상담 앨범
    var key = $('c5c-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    var who = prompt('보관할 학생 — 비워 두면 퇴원생 전체.\n재원생 전체는 재원, 모두는 전체 라고 쓰세요.\nClass5 계정을 잠시 닫을 학생은 이름이나 통합ID를 쉼표로 (예: 김률, S051)', '');
    if (who === null) return;
    log('\n📦 보관 목록 만드는 중… ' + (who.trim() ? '(' + who.trim() + ')' : '(퇴원생 전체)'));
    try {
      var r = await post({ action: 'c5ArchiveExport', token: key, status: '퇴원', names: who.trim() });
      (r.students || []).forEach(function (x) { log('  · ' + x.name + ' 더빙 ' + x.dubs.length + '개 · 💎 ' + x.dubs.filter(function (y) { return y.keep; }).length + '개'); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' }));
      a.download = 'archive.json'; document.body.appendChild(a); a.click(); a.remove();
      log((r.message || '') + ' → 내려받기 폴더에 archive.json 저장. Class5 다운로더 폴더로 옮긴 뒤 c5_download.bat 를 실행하세요.');
    } catch (e) { log('오류: ' + e.message); }
  };
  $('c5c-hq').onclick = async function () {   // 2026-12-11 원장님: 더빙을 아주 잘한 아이(김아인·김하은 등)는 최고 화질로 전부 보관
    var key = $('c5c-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    var last = ''; try { last = localStorage.getItem('c5c_hq_names') || ''; } catch (e) {}
    var who = prompt('최고 화질로 보관할 학생 — 이름이나 통합ID를 쉼표로 (예: 김아인, 김하은)\n그 학생의 더빙 전부를 원본 최고 화질 + 학생 목소리 원음으로 받아요.', last || '김아인, 김하은');
    if (who === null || !who.trim()) return;
    if (/^(재원|휴원|퇴원|전체)$/.test(who.trim())) { alert('고화질은 용량이 커서 학생 이름으로만 골라요.'); return; }
    try { localStorage.setItem('c5c_hq_names', who.trim()); } catch (e) {}
    log('\n💎 고화질 보관 목록 만드는 중… (' + who.trim() + ')');
    try {
      var r = await post({ action: 'c5ArchiveExport', token: key, status: '전체', names: who.trim() });
      r.hq = true;
      (r.students || []).forEach(function (x) { log('  · ' + x.name + ' 더빙 ' + x.dubs.length + '개'); });
      var got = (r.students || []).map(function (x) { return x.name; }).join(' ');
      who.split(/[,\s]+/).filter(String).forEach(function (n) { if (got.indexOf(n) < 0 && !/^S\d+$/.test(n)) log('  ⚠ ' + n + ' — 학생 원본에서 못 찾았거나 더빙이 없어요'); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' }));
      a.download = 'archive_hq.json'; document.body.appendChild(a); a.click(); a.remove();
      log((r.message || '') + ' → 내려받기 폴더에 archive_hq.json 저장. Class5 다운로더 폴더로 옮긴 뒤 c5_download.bat 를 실행하세요 (가벼운 보관본은 같은 자리에서 고화질로 바뀌어요).');
    } catch (e) { log('오류: ' + e.message); }
  };
  $('c5c-pairs').onclick = async function () {   // 2026-12-04 PC 비교 영상 일괄용
    var key = $('c5c-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    log('\n🎬 비교 영상 목록 만드는 중…');
    try {
      var r = await post({ action: 'c5PairExport', token: key, only: '추천' });
      var ps = r.pairs || [];
      ps.forEach(function (x) { log('  · ' + x.name + ' ' + String(x.title).slice(0, 40) + (x.video_id ? '' : ' (교재낭독)') + (x.after.acc.length && x.after.acc.every(function (v) { return v !== null; }) ? ' · 문장 점수 있음' : '')); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(ps, null, 1)], { type: 'application/json' }));
      a.download = 'pairs.json'; document.body.appendChild(a); a.click(); a.remove();
      log('추천 ' + ps.length + '쌍 → 내려받기 폴더에 pairs.json 저장. Class5 다운로더 폴더로 옮긴 뒤 c5_download.bat 를 실행하세요.');
    } catch (e) { log('오류: ' + e.message); }
  };
  $('c5c-az').onclick = async function () {
    var key = $('c5c-key').value.trim(); if (!key) { alert('수집 열쇠를 넣어 주세요.'); return; }
    try { localStorage.setItem('c5c_key', key); } catch (e) {}
    STOP = false; $('c5c-log').textContent = ''; $('c5c-stop').style.display = 'block'; $('c5c-bar').style.display = 'block';
    $('c5c-dry').disabled = $('c5c-go').disabled = $('c5c-az').disabled = true;
    try { await assessAll(key); } catch (e) { log('오류: ' + e.message + ' — 다시 [발음 평가만 이어서]를 누르면 남은 문장부터 합니다.'); }
    finally { $('c5c-stop').style.display = 'none'; $('c5c-dry').disabled = $('c5c-go').disabled = $('c5c-az').disabled = false; }
  };
})();
