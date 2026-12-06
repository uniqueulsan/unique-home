/**
 * glsummary.js — 그로스로그 'IXL 상세 진도' 창이 읽는 요약 (2026-11-30 통합안 ③)
 *  '학원에 저장' 때 앱이 Grid(+Score Chart)로 만들어 같이 저장 → 그로스로그가 PIN 으로 최신 요약을 불러와 예전 내장 자료(9월 스냅샷) 대신 씀
 *  모양은 그로스로그 내장 ixl-embed-data 와 같음: { date, subjects:[{ key:'la_g2', label, codes[], names[], students:[{ n, g, totQ, totMin, cats:[[푼 스킬, 100점 스킬, 전체, 'YYYY-MM'|null]] }] }] }
 *  학생은 그 학년에서 스킬을 하나라도 푼 경우만 넣음 (탭이 넘치지 않게)
 */
(function (G) {
const SK = { ELA: ['la', 'Language Arts'], Math: ['math', 'Math'], Science: ['science', 'Science'], Social: ['ss', 'Social Studies'] };
function gk(g) { return g === 'Pre-K' ? 'prek' : g === 'K' ? 'k' : 'g' + g; }
function gl(g) { return g === 'Pre-K' ? 'Pre-K' : g === 'K' ? 'K' : 'Grade ' + g; }
function nk(n) { const p = String(n).trim().split(/\s+/); const last = p.length > 1 ? p.pop() : ''; const st = x => x.replace(/^[\d*]+-?/, ''); return (st(p.join(' ')) + st(last)).toLowerCase().replace(/[^a-z]/g, ''); }
function chartSubj(s) { s = String(s); return /Language|English/i.test(s) ? 'ELA' : /Math/i.test(s) ? 'Math' : /Science/i.test(s) ? 'Science' : /Social/i.test(s) ? 'Social' : ''; }

function build(data, gradeWord) {
  const charts = {};
  (data.charts || []).forEach(c => { const k = chartSubj(c.subject) + '|' + gradeWord(c.grade) + '|' + nk(c.ixl); charts[k] = c; });
  const dates = (data.grids || []).map(g => g.date).filter(Boolean).sort();
  const subjects = [];
  (data.grids || []).forEach(g => {
    const S = SK[g.subject]; if (!S) return;
    const cats = [], at = {};
    g.skills.forEach((k, i) => { if (at[k.cat] === undefined) { at[k.cat] = cats.length; cats.push({ name: k.cat, code: String(k.code || '').split('.')[0], idx: [] }); } cats[at[k.cat]].idx.push(i); });
    const students = [];
    g.students.forEach((n, j) => {
      if (/test/i.test(n)) return;
      const ch = charts[g.subject + '|' + g.grade + '|' + nk(n)], last = {};
      let q = null, min = null;
      if (ch) { q = 0; min = 0; ch.skills.forEach(s => { q += s.q || 0; min += s.min || 0; if (s.lastDate) { const c = String(s.cat).replace(/^[A-Z]{1,2}\.\s*/, '').toLowerCase(); if (!last[c] || last[c] < s.lastDate) last[c] = s.lastDate; } }); }
      let any = 0;
      const cs = cats.map(c => { let a = 0, m = 0; c.idx.forEach(i => { const v = g.skills[i].sc[j]; if (v !== null && v !== undefined && !isNaN(v)) { a++; if (v >= 100) m++; } }); any += a; const l = last[c.name.toLowerCase()]; return [a, m, c.idx.length, l ? l.slice(0, 7) : null]; });
      if (!any) return;
      students.push({ n: n.replace(/^\*+/, ''), g: g.grade, totQ: q, totMin: min === null ? null : Math.round(min), cats: cs });
    });
    if (students.length) subjects.push({ key: S[0] + '_' + gk(g.grade), label: S[1] + ' · ' + gl(g.grade), codes: cats.map(c => c.code), names: cats.map(c => c.name), students });
  });
  const so = { la: 0, math: 1, science: 2, ss: 3 }, gr = k => { const g = k.split('_')[1]; return g === 'prek' ? -1 : g === 'k' ? 0 : +g.slice(1); };
  subjects.sort((a, b) => so[a.key.split('_')[0]] - so[b.key.split('_')[0]] || gr(a.key) - gr(b.key));
  return { date: dates[dates.length - 1] || '', subjects };
}

const API = { build };
if (typeof module !== 'undefined') module.exports = API; else G.GLSUM = API;
})(this);
