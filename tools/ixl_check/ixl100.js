/**
 * ixl100.js — 🖨 IXL 100 (학생별 스킬 100개 인쇄물) · 2026-11-30 gen100.py(claude/IXL100_gen_2026-11-25.py) 규칙을 앱 안으로 옮김
 *  기초 50  : 낮은 학년부터, 학년 안에서 LA·Math·Sci·SS 번갈아, 아직 100점이 아닌 스킬(손대다 멈춘 것 + 안 푼 것)
 *  현재 50  : 현재 학년부터 한 번도 안 푼 스킬 — LA 25 · Sci 13 · SS 12 (K 이하는 LA 22 · Math 6 · Sci 12 · SS 10), 모자라면 다른 과목에서 채움
 *  과목 범위: Math 는 Pre-K·K 만 · LA·Sci 전 학년 · SS 는 미국사·미국 지리 제외
 *  현재 레벨: 진단 Overall ELA → IXL 이름표 레벨(이름 가운데 4자리) → LA 5개 이상 손댄 가장 높은 학년 → Sci·SS → Pre-K
 *  칭찬 한 줄: 지난 회차 목록(앱에서 기록했거나 목록 CSV 를 올린 것) 뒤로 100점 만든 개수·점수 올린 개수 (부정적인 말은 쓰지 않음)
 *  data: 앱 DATA (grids · diags · quickview · i100) · cfg: 앱 CFG (roster)
 */
(function (G) {
const SUBJ = { ELA: 'LA', Math: 'MA', Science: 'SC', Social: 'SS' };
const BADGE = { LA: ['📖', 'LA'], MA: ['🔢', 'Math'], SC: ['🔬', 'Sci'], SS: ['🌏', 'SS'] };
const SUBJ_KO = { LA: 'Language Arts', MA: 'Math', SC: 'Science', SS: 'Social Studies' };
const GSHORT = ['P', 'K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const GLONG = ['Pre-K', 'Kindergarten', 'First grade', 'Second grade', 'Third grade', 'Fourth grade', 'Fifth grade', 'Sixth grade', 'Seventh grade', 'Eighth grade', 'Ninth grade', 'Tenth grade', 'Eleventh grade', 'Twelfth grade'];
function gi(g) { g = String(g); if (g === 'Pre-K') return 0; if (g === 'K') return 1; const n = parseInt(g, 10); return isNaN(n) ? -1 : Math.min(13, n + 1); }
const SS_EXCLUDE = new Set(['Native peoples of North America', 'Early English colonies in North America', 'The Thirteen Colonies', 'The American Revolution', 'Early 19th-century American history', 'The Civil War and Reconstruction', 'Colonial America', 'The early republic', 'The Jacksonian period', 'The antebellum period', 'The Civil War', 'Reconstruction and Jim Crow', 'The Gilded Age', 'The Progressive Era', 'The 1920s', 'The Cold War', 'The civil rights movement', 'States', 'State capitals', 'Regions of the United States', 'Cities']);
const SS_US_WARS = new Set(['World War I', 'World War II', 'The Great Depression']);
const SS_US_WARS_G = new Set([5, 6, 8, 9]);   // 4·5·7·8학년의 세계대전·대공황 단원은 미국사
const ROUND_COLOR = { 1: '#475569', 2: '#d97706', 3: '#0891b2', 4: '#be185d' };
const QUOTA = { LA: 25, SC: 13, SS: 12, MA: 0 }, QUOTA_K = { LA: 22, MA: 6, SC: 12, SS: 10 };

function norm(s) { return String(s).toLowerCase().replace(/[^a-z]/g, ''); }
function key(n) { const p = String(n).trim().split(/\s+/); const last = p.length > 1 ? p.pop() : ''; const st = x => x.replace(/^[\d*]+-?/, ''); return norm(st(p.join(' '))) + norm(st(last)); }
/** 선생님 계정(이름·성이 모두 2글자 이하 이니셜, 예 'HN P')·시험 계정은 뺌 */
function skipName(n) { if (/test/i.test(n)) return true; const p = String(n).trim().split(/\s+/); if (p.length < 2) return false; const st = x => x.replace(/^[\d*]+-?/, '').replace(/^\d{4}-/, ''); const f = st(p.slice(0, -1).join('')), l = st(p[p.length - 1]); return f.length <= 2 && l.length <= 2 && /^[A-Za-z]+$/.test(f + l); }

/** 앱 Grid 목록 → 과목별 스킬 목록 (학년 오름차순, 파일 순서 유지) */
function skillBank(grids) {
  const bank = { LA: [], MA: [], SC: [], SS: [] }, seen = {}, excluded = [], studs = [];
  const sk = {};
  (grids || []).forEach(g => {
    const s = SUBJ[g.subject]; if (!s) return; const G2 = gi(g.grade); if (G2 < 0) return;
    const keys = g.students.map(key); g.students.forEach(n => studs.push(n));
    g.skills.forEach(k => {
      if (s === 'MA' && G2 > 1) return;
      if (s === 'SS' && (SS_EXCLUDE.has(k.cat) || (SS_US_WARS.has(k.cat) && SS_US_WARS_G.has(G2)))) { excluded.push([g.grade, k.cat, k.code, k.name]); return; }
      const id = s + '|' + k.id; let d = seen[id];
      if (!d) { d = seen[id] = { subj: s, gi: G2, grade: GLONG[G2], cat: k.cat, code: k.code, name: k.name, pid: k.id, sc: {} }; bank[s].push(d); }
      k.sc.forEach((v, j) => { if (v === null || v === undefined || isNaN(v)) return; const kk = keys[j]; d.sc[kk] = Math.max(d.sc[kk] === undefined ? -1 : d.sc[kk], +v); });
    });
  });
  for (const s in bank) bank[s].sort((a, b) => a.gi - b.gi);   // 정렬은 안정 — 같은 학년 안은 IXL 순서 그대로
  return { bank, excluded, studs };
}

function lvFrom(L) { return L < 100 ? 1 : Math.min(GSHORT.length - 1, Math.floor(L / 100) + 1); }
function currentLevel(name, k, bank, diags) {
  for (let i = (diags || []).length - 1; i >= 0; i--) { const o = diags[i].byKey && diags[i].byKey[k]; if (o && o.ela !== null && o.ela !== undefined && !isNaN(o.ela)) return { cur: lvFrom(o.ela), how: '진단 ' + o.ela }; }
  const m = String(name).match(/\s(\d{4})-/); if (m && +m[1] > 0) return { cur: lvFrom(+m[1]), how: '이름표 ' + m[1] };
  for (const subs of [['LA'], ['SC', 'SS']]) {
    const cnt = {}; subs.forEach(s => bank[s].forEach(d => { if (d.sc[k] !== undefined) cnt[d.gi] = (cnt[d.gi] || 0) + 1; }));
    const lv = Object.keys(cnt).filter(g => cnt[g] >= 5).map(Number); if (lv.length) return { cur: Math.max(...lv), how: '푼 기록' };
  }
  return { cur: 0, how: '기록 없음' };
}
function interleave(lists) { const L = lists.map(l => l.slice()), out = []; while (L.some(l => l.length)) L.forEach(l => { if (l.length) out.push(l.shift()); }); return out; }

function pick(k, cur, bank) {
  let basics = [];
  for (let g = 0; g < GSHORT.length && basics.length < 50; g++) basics = basics.concat(interleave(['LA', 'MA', 'SC', 'SS'].map(s => bank[s].filter(d => d.gi === g && (d.sc[k] === undefined ? -1 : d.sc[k]) < 100))));
  basics = basics.slice(0, 50);
  const used = new Set(basics.map(d => d.subj + d.pid)), q = cur <= 1 ? QUOTA_K : QUOTA, pools = {};
  ['LA', 'SC', 'SS', 'MA'].forEach(s => { pools[s] = bank[s].filter(d => d.gi >= cur && d.sc[k] === undefined && !used.has(d.subj + d.pid)); });
  let cp = []; ['LA', 'MA', 'SC', 'SS'].forEach(s => { cp = cp.concat(pools[s].slice(0, q[s])); });
  if (cp.length < 50) { const taken = new Set(cp.map(d => d.subj + d.pid)); cp = cp.concat(interleave(['LA', 'SC', 'SS', 'MA'].map(s => pools[s].filter(d => !taken.has(d.subj + d.pid)))).slice(0, 50 - cp.length)); }
  const ord = { LA: 0, MA: 1, SC: 2, SS: 3 }; cp.sort((a, b) => ord[a.subj] - ord[b.subj] || a.gi - b.gi);
  return { basics, curpick: cp.slice(0, 50) };
}

/** 지난 회차 목록 CSV (gen100.py 가 만든 IXL100_목록_*.csv 와 같은 머리줄) → 회차 기록 하나 */
const LIST_HEAD = ['시작', '끝', 'IXL학생', '현재레벨', '구역', '번호', '과목', '학년', '스킬코드', '스킬이름', 'IXL영구ID', '현재점수'];
function isListCSV(rows) { const h = (rows[0] || []).map(x => String(x).replace(/^﻿/, '').trim()); return h[2] === 'IXL학생' && h[10] === 'IXL영구ID'; }
const SUBJ_BACK = { 'Language Arts': 'LA', 'Math': 'MA', 'Science': 'SC', 'Social Studies': 'SS' };
function parseListCSV(rows, round) {
  const byKey = {}; let start = '', end = '';
  rows.slice(1).forEach(r => { if (!r[2]) return; start = start || r[0]; end = end || r[1]; const s = SUBJ_BACK[r[6]] || 'LA'; (byKey[key(r[2])] = byKey[key(r[2])] || []).push([s, r[10], r[11] === '' ? -1 : +r[11]]); });
  return { round: round || null, start, end, byKey, from: 'csv' };
}

function cheer(k, prev, bank) {
  if (!prev) return '✨ 새 리스트로 새 출발! 마음에 드는 스킬 하나부터 바로 시작해요.';
  const items = prev.byKey[k] || []; let n = 0, up = 0, la = 0, ma = 0;
  const idx = {}; for (const s in bank) bank[s].forEach(d => { idx[s + d.pid] = d; });
  items.forEach(([s, pid, was]) => { const d = idx[s + pid]; const now = d && d.sc[k] !== undefined ? d.sc[k] : -1; if (now >= 100 && was < 100) { n++; if (s === 'LA') la++; if (s === 'MA') ma++; } else if (now > was) up++; });
  const best = la >= ma ? '📖 Language Arts' : '🔢 Math';
  if (n >= 15) return `🌟 지난 리스트를 받고 <b>${n}개</b>나 100점을 만들었어요! 특히 ${best}를 정말 열심히 했어요. 이번엔 뒷면 🚀에서도 하나씩 도전!`;
  if (n >= 5) return `👏 지난 리스트를 받고 <b>${n}개</b>를 100점까지 끝냈어요! 이 속도면 이번 리스트도 금방이에요. 뒷면 🚀도 하나 골라 봐요.`;
  if (n >= 1) return `👍 지난 리스트를 받고 <b>${n}개</b>를 100점까지 끝냈어요! 하나씩 끝내는 힘이 생겼어요. 이번에도 하나씩!`;
  if (up >= 1) return `💪 지난 리스트를 받고 스킬 <b>${up}개</b>의 점수를 올렸어요! 이번엔 하나를 골라 100점까지 가 봐요.`;
  return '✨ 새 리스트로 새 출발! 마음에 드는 스킬 하나부터 바로 시작해요.';
}

/** Quickview Student ID '2-B330-15' → '2관 B반' */
function qvClasses(qv) {
  const out = {}; if (!qv || !qv.rows || !qv.rows.length) return out;
  const h = qv.rows[0].map(x => String(x).trim()), F = h.indexOf('Student first name'), L = h.indexOf('Student last name'), I = h.indexOf('Student ID');
  if (I < 0) return out;
  qv.rows.slice(1).forEach(r => { const m = String(r[I] || '').match(/^(\d)-([A-Za-z])/); if (!m) return; out[key(String(r[F] || '') + ' ' + String(r[L] || ''))] = m[1] + '관 ' + m[2].toUpperCase() + '반'; });
  return out;
}

/** 전체 만들기 — opts: { round, start(YYYY-MM-DD), days(기본 10) } */
function build(data, cfg, opts) {
  const { bank, excluded, studs } = skillBank(data.grids);
  const rosterByKey = {}; for (const n in (cfg.roster || {})) rosterByKey[key(n)] = cfg.roster[n];
  const qv = qvClasses(data.quickview);
  const rounds = ((data.i100 && data.i100.rounds) || []).slice().sort((a, b) => (a.start < b.start ? -1 : 1));
  const prev = rounds.filter(r => r.start < opts.start).pop() || null;
  const seen = new Set(), list = [], gone = new Set((cfg.gone || []).map(key)), left = [];   // gone: 퇴원·휴원·병합 IXL 이름 (2026-12-04 원장님 — 미연결로 뜨지 않게 뺌)
  studs.forEach(n => {
    const k = key(n); if (!k || seen.has(k) || skipName(n)) return; seen.add(k); if (gone.has(k)) { left.push(n.replace(/^\*+/, '')); return; }
    const ro = rosterByKey[k], lv = currentLevel(n, k, bank, data.diags), p = pick(k, lv.cur, bank);
    list.push({ ixl: n.replace(/^\*+/, ''), key: k, uid: ro ? (ro.uid || '') : '', name: ro ? ro.name : '', cls: (ro && ro.cls) || qv[k] || '', cur: lv.cur, how: lv.how, basics: p.basics, curpick: p.curpick, cheer: cheer(k, prev, bank) });
  });
  list.sort((a, b) => (a.cls || '힣').localeCompare(b.cls || '힣') || (a.name || a.ixl).localeCompare(b.name || b.ixl, 'ko'));
  const end = addDays(opts.start, (opts.days || 10) - 1);
  return { students: list, excluded, left, prev, start: opts.start, end, round: opts.round, counts: { LA: bank.LA.length, MA: bank.MA.length, SC: bank.SC.length, SS: bank.SS.length } };
}
function addDays(d, n) { const [y, m, dd] = d.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, dd + n)); return t.toISOString().slice(0, 10); }

/** 이번 회차를 기록(다음 회차 칭찬에 씀) */
function snapshot(res) {
  const byKey = {}; res.students.forEach(s => { byKey[s.key] = s.basics.concat(s.curpick).map(d => [d.subj, d.pid, d.sc[s.key] === undefined ? -1 : d.sc[s.key]]); });
  return { round: res.round, start: res.start, end: res.end, byKey, from: 'app' };
}
/** 2026-12-02 런처로 보내기 — 학생별 [구분, 과목, 학년, 코드, 스킬ID, 스킬이름, 그때 점수] (이름표에 통합ID가 있는 학생만) */
function forLauncher(res) {
  const items = [], miss = [];
  res.students.forEach(s => {
    if (!s.uid) { miss.push(s.ixl); return; }
    const L = [['기초', s.basics], ['현재', s.curpick]].flatMap(([sec, arr]) => arr.map(d => [sec, d.subj, GSHORT[d.gi], d.code, d.pid, d.name, d.sc[s.key] === undefined ? -1 : d.sc[s.key]]));
    items.push({ uid: s.uid, ixl: s.ixl, cur: GSHORT[s.cur], list: L });
  });
  return { round: res.round, start: res.start, end: res.end, items, miss };
}
/** 목록 CSV (gen100.py 와 같은 열) */
function listRows(res) {
  const out = [LIST_HEAD];
  res.students.forEach(s => [['기초', s.basics], ['현재', s.curpick]].forEach(([sec, items]) => items.forEach((d, i) => out.push([res.start, res.end, s.ixl, GSHORT[s.cur], sec, i + 1, SUBJ_KO[d.subj], d.grade, d.code, d.name, d.pid, d.sc[s.key] === undefined ? '' : d.sc[s.key]]))));
  return out;
}

/* ---------- 인쇄 화면 ---------- */
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function row(d, k) {
  const v = d.sc[k]; const sc = v === undefined ? '' : `<span class="sc${v < 20 ? ' z' : ''}">${v}</span>`;
  return `<tr><td class="bx"></td><td><span class="sj ${d.subj}"><b>${BADGE[d.subj][0]}</b>${BADGE[d.subj][1]}</span></td><td class="g">${GSHORT[d.gi]}</td><td class="cd">${esc(d.code)}<i>${esc(d.pid)}</i></td><td class="nm"><div>${esc(d.name)}</div></td><td class="s">${sc}</td></tr>`;
}
function half(res, s, title, sub, items, cls) {
  const tb = part => `<table><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"><col class="c6"></colgroup>${part.map(d => row(d, s.key)).join('')}</table>`;
  const col = ROUND_COLOR[res.round] || '#d97706', md = x => x.slice(5).replace('-', '/');
  const who = s.name ? `${esc(s.name)}<small>${esc(s.cls || '반 미정')} · ${esc(s.ixl)}</small>` : `${esc(s.ixl)}<small>${esc(s.cls || '반 미정')}</small>`;
  return `<section class="pg i100 ${cls}"><div class="round" style="background:${col}"><b>🆕 ${esc(res.round)}회차 새 리스트 · Round ${esc(res.round)}</b><span>${md(res.start)} ~ ${md(res.end)}</span></div>`
    + `<div class="cheer" style="border-color:${col}">${s.cheer}</div>`
    + `<header><div class="nm">${who}</div><div class="tt">${title}<small>${sub}</small></div><div class="dt">${res.start} ~ ${res.end}</div></header>`
    + `<div class="msg">아무거나 골라서 바로 시작! 다 하면 □에 ✔ &nbsp;·&nbsp; Pick any one and start!</div>`
    + `<div class="cols">${tb(items.slice(0, 25))}${tb(items.slice(25, 50))}</div>`
    + `<footer>📖 LA = Language Arts · 🔢 Math · 🔬 Sci = Science · 🌏 SS = Social Studies &nbsp;·&nbsp; 코드 아래 작은 글자 = IXL 스킬 ID(검색창에 입력) &nbsp;·&nbsp; 숫자 = 지금 SmartScore(빨간색 = 선생님과 같이 시작) &nbsp;·&nbsp; P=Pre-K K=유치 1~11=학년</footer></section>`;
}
function pages(res, list) {
  return (list || res.students).map(s => half(res, s, '🧱 기초 50', 'Basics — 처음부터 아직 100점이 아닌 스킬', s.basics, 'basic') + half(res, s, `🚀 현재 레벨 50 (${GSHORT[s.cur]})`, 'My Level — 아직 안 풀어 본 스킬', s.curpick, 'cur')).join('');
}

const API = { build, snapshot, forLauncher, listRows, isListCSV, parseListCSV, pages, GSHORT, skipName, key, skillBank, currentLevel, pick };
if (typeof module !== 'undefined') module.exports = API; else G.IXL100 = API;
})(this);
