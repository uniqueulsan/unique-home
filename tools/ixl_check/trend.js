/**
 * trend.js — 📈 ⑩ 추이·할 일 (2026-12-15 원장님: "학생의 학습추이와 풀어와야 할 목록도 같이 보이는 페이지")
 *  추이  : 저장본마다 학생별 '100점 스킬 수'를 과목·단계(Grid)별로 세어 DATA.hist 에 쌓음 (점수 원본은 넣지 않아 작음)
 *          서로 다른 저장본은 들어 있는 Grid 가 다를 수 있음 → 양쪽에 다 있는 Grid 끼리만 비교 (없던 과목을 새로 올린 것을 '늘었다'고 세지 않음)
 *  할 일 : IXL 100 과 같은 규칙(과목 범위·현재 단계)으로 ① 조금만 더(80~99) ② 풀다 멈춤(80 미만) ③ 기초 빈칸 ④ 지금 단계 새 스킬
 *  hist 한 칸: { d: Grid 날짜, dg: 진단 날짜, g: ['ELA|K|A', …], s: { 학생열쇠: { L: 진단, m: { g번호: [100점 수, 80점 이상 수] } } } }
 */
(function (G) {
const X = typeof module !== 'undefined' ? require('./ixl100.js') : G.IXL100;
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const rangeTag = r => (r || []).some(x => /All/i.test(x)) ? 'A' : (r || []).join('+') || '?';

/** 지금 DATA 의 요약 한 칸. Grid 가 없거나 날짜를 모르면 null */
function snap(data) {
  const grids = (data.grids || []).filter(g => g.subject && g.grade); if (!grids.length) return null;
  const d = grids.map(g => g.date).filter(Boolean).sort().pop(); if (!d) return null;
  const dg = (data.diags || []).filter(x => x.date).slice(-1)[0] || null, s = {};
  const g = grids.map(x => x.subject + '|' + x.grade + '|' + rangeTag(x.ranges));
  grids.forEach((x, gi) => x.students.forEach((n, j) => {
    if (X.skipName(n)) return; const k = X.key(n); let ms = 0, pr = 0;
    x.skills.forEach(q => { const v = q.sc[j]; if (v === null || v === undefined) return; if (v >= 100) ms++; if (v >= 80) pr++; });
    const o = s[k] = s[k] || { m: {} }; if (pr) o.m[gi] = [ms, pr];
  }));
  if (dg) for (const k in dg.byKey) { const L = dg.byKey[k].ela; if (L !== null && L !== undefined && !isNaN(L)) (s[k] = s[k] || { m: {} }).L = L; }
  return { d, dg: dg ? dg.date : '', g, s };
}
/** 같은 날짜는 과목이 더 많은 쪽(같으면 나중 것)만 남김 · 최근 40칸 */
function merge(hist, one) {
  const by = {}; (hist || []).concat(one || []).filter(h => h && h.d).forEach(h => { if (!by[h.d] || h.g.length >= by[h.d].g.length) by[h.d] = h; });
  return Object.keys(by).sort().slice(-40).map(d => by[d]);
}
/** 최신 것과 Grid 가 절반 이상 겹치는 저장본만, 모두에 있는 Grid 로 비교 */
function comparable(hist) {
  if (!hist || !hist.length) return { list: [], common: [], all: 0, dropped: 0 };
  const last = hist[hist.length - 1]; let common = last.g.slice(); const list = [last]; let dropped = 0;
  for (let i = hist.length - 2; i >= 0; i--) { const c = common.filter(x => hist[i].g.includes(x)); if (c.length && c.length >= last.g.length / 2) { common = c; list.unshift(hist[i]); } else dropped++; }
  return { list, common, all: last.g.length, dropped };
}
function series(C, k) {
  return C.list.filter(h => h.s[k]).map(h => { let ms = 0; C.common.forEach(x => { const v = h.s[k].m[h.g.indexOf(x)]; if (v) ms += v[0]; }); return { d: h.d, ms }; });
}
function levels(data, k) {
  const by = {}; (data.hist || []).forEach(h => { if (h.dg && h.s[k] && h.s[k].L !== undefined) by[h.dg] = h.s[k].L; });
  (data.diags || []).forEach(x => { const o = x.byKey && x.byKey[k]; if (x.date && o && o.ela !== null && o.ela !== undefined) by[x.date] = o.ela; });
  return Object.keys(by).sort().map(d => ({ d, v: by[d] }));
}
/** 주당 100점 스킬 증가 — 최근 60일 안 저장본 기준 (첫 기록과 7일 이상 떨어져야 계산) */
function pace(se) {
  if (se.length < 2) return null; const z = se[se.length - 1]; const a = se.find(p => days(p.d, z.d) <= 60) || se[se.length - 2]; const n = days(a.d, z.d);
  return n >= 7 ? { perWeek: Math.round((z.ms - a.ms) / n * 70) / 10, from: a.d, to: z.d, add: z.ms - a.ms } : null;
}
function todo(name, k, bank, diags) {
  const lv = X.currentLevel(name, k, bank, diags), p = X.pick(k, lv.cur, bank);
  const near = [], stuck = [], prog = {}; let left = 0;
  ['LA', 'MA', 'SC', 'SS'].forEach(s => bank[s].forEach(d => {
    const v = d.sc[k]; const it = Object.assign({}, d, { v: v === undefined ? null : v }); delete it.sc;
    if (v !== undefined && v >= 80 && v < 100) near.push(it); else if (v !== undefined && v < 80) stuck.push(it);
    if (d.gi <= lv.cur) { const q = prog[s + '|' + d.gi] = prog[s + '|' + d.gi] || { s, gi: d.gi, all: 0, ms: 0, ip: 0 }; q.all++; if (v >= 100) q.ms++; else { left++; if (v !== undefined) q.ip++; } }
  }));
  const hi = (a, b) => b.v - a.v || a.gi - b.gi; near.sort(hi); stuck.sort(hi);
  const cl = L => L.filter(d => d.sc[k] === undefined).map(d => { const o = Object.assign({}, d, { v: null }); delete o.sc; return o; });
  const base = cl(p.basics), used = new Set(base.map(d => d.subj + d.pid)), cur = cl(p.curpick).filter(d => !used.has(d.subj + d.pid));
  // 오늘의 3개: 조금만 더 1 · 기초 1 · 지금 단계 1 (비면 다음 목록에서 채움)
  const three = [], put = d => { if (d && three.length < 3 && !three.some(x => x.subj + x.pid === d.subj + d.pid)) three.push(d); };
  put(near[0] || stuck[0]); put(base[0]); put(cur[0]); near.concat(stuck, base, cur).slice(0, 12).forEach(put);
  return { cur: lv.cur, how: lv.how, near, stuck, base, next: cur, three, left, prog: Object.values(prog) };
}
const API = { snap, merge, comparable, series, levels, pace, todo, days };
if (typeof module !== 'undefined') module.exports = API; else G.TREND = API;
})(this);
