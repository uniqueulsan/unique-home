/* IXL 점검 엔진 — 파일 읽기(문자열·CSV) + 분석. 브라우저와 node 양쪽에서 씀 */
(function (G) {
'use strict';
const MON = {JANUARY:1,FEBRUARY:2,MARCH:3,APRIL:4,MAY:5,JUNE:6,JULY:7,AUGUST:8,SEPTEMBER:9,OCTOBER:10,NOVEMBER:11,DECEMBER:12};
const MON3 = {Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
const pad = n => String(n).padStart(2, '0');
const iso = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
const norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const WD = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
function wdOf(d) { const [y, m, dd] = d.split('-').map(Number); return WD[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]; }
function addDays(d, n) { const [y, m, dd] = d.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, dd + n)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
function hm(s) { const [h, m] = String(s).split(':').map(Number); return h + m / 60; }

/** IXL 이름 "2-Mina 0000-Kim" → 열쇠 'minakim' · 이름표 레벨 0 → null */
function ixlKey(name) {
  const p = String(name).trim().split(/\s+/); const last = p.length > 1 ? p.pop() : ''; const first = p.join(' ');
  const strip = s => s.replace(/^[\d*]+-?/, '');
  return norm(strip(first)) + norm(strip(last));
}
function ixlPrefixLevel(name) { const m = String(name).match(/\s(\d{4})-/); const v = m ? parseInt(m[1], 10) : 0; return v || null; }

/* ---------- CSV ---------- */
function parseCSV(text) {
  text = text.replace(/^﻿/, ''); const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => x !== ''));
}
function fileDate(name) { const m = String(name).match(/(20\d\d)-(\d\d)-(\d\d)/); return m ? m[0] : ''; }

/* ---------- 파일 종류 알아보기 ---------- */
function detectText(name, text) {
  if (/STUDENT USAGE/.test(text) && /MADE PROGRESS IN/.test(text)) return 'usage';
  if (/STUDENT SCORE CHART/.test(text)) return 'chart';
  return '';
}
function detectCSV(name, rows) {
  const h = (rows[0] || []).map(s => String(s).trim());
  if (h.includes('Overall ELA level') || h.includes('Overall math level')) return 'diag';
  if (h[0] === 'Category' && /skill code/i.test(h[1] || '') && /Permanent Skill ID/i.test(h[3] || '')) return 'grid';
  if (h[0] === 'Grade' && h[1] === 'Category' && /skill code/i.test(h[2] || '') && /Permanent Skill ID/i.test(h[4] || '')) return 'grid';
  return '';
}

/* ---------- Usage PDF (줄 목록) ---------- */
function parseUsage(lines) {
  const all = lines.join('\n');
  const rm = all.match(/DATE RANGE:\s*Last 30 days:\s*([A-Z][a-z]{2}) (\d{1,2}) - ([A-Z][a-z]{2}) (\d{1,2})/);
  const students = []; let cur = null;
  const SES = /([A-Z]+DAY), ([A-Z]+) (\d{1,2}), (\d{4}) \| (\d{1,2}):(\d{2})(?: (AM|PM))? - (?:[A-Z]+DAY, [A-Z]+ \d{1,2}, \d{4} \| )?(\d{1,2}):(\d{2}) (AM|PM)(.*)$/;
  const t24 = (h, ap) => (h % 12) + (ap === 'PM' ? 12 : 0);
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    const sm = L.match(/^STUDENT:\s*(.+)$/);
    if (sm) { cur = { ixl: sm[1].trim(), q: null, min: null, skills: null, cats: [], sessions: [], detail: [] }; students.push(cur); continue; }
    if (!cur) continue;
    if (cur.q === null && /ANSWERED/.test(L) && /SPENT/.test(L)) {
      const n = lines[i + 1] || ''; const m = n.match(/^([\d,]+)\s+(?:(\d+) hr\s*)?(?:(\d+) min)?\s+([\d,]+)$/);
      if (m) { cur.q = +m[1].replace(/,/g, ''); cur.min = (+(m[2] || 0)) * 60 + (+(m[3] || 0)); cur.skills = +m[4].replace(/,/g, ''); }
      else { const m2 = n.match(/^([\d,]+)\s+([\d,]+)$/); if (m2) { cur.q = +m2[1].replace(/,/g, ''); cur.min = 0; cur.skills = +m2[2].replace(/,/g, ''); } }
      continue;
    }
    const cm = L.match(/^(\d{1,3})%\s+(.+)$/);
    if (cm && !/Other$/.test(cm[2])) {
      let t = cm[2].trim();
      if (!/\)$/.test(t)) for (let k = 1; k <= 3; k++) { const nx = (lines[i + k] || '').trim(); if (/\((Pre-K|Kindergarten|[A-Za-z]+ grade|[^)]*)\)$/.test(nx) && !/%/.test(nx) && nx.length < 40) { t += ' ' + nx.replace(/^\d{2,3}(?=\D)/, '').trim(); break; } }
      cur.cats.push([+cm[1], t.replace(/\s+/g, ' ')]); continue;
    }
    const s = L.match(SES);
    if (s) {
      let rest = s[11] || ''; if (!/practiced|Diagnostic/.test(rest)) rest += ' ' + (lines[i + 1] || '');
      const e24 = t24(+s[8], s[10]); let s24 = t24(+s[5], s[7] || s[10]); if (!s[7] && s24 > e24) s24 -= 12;
      let dur = e24 * 60 + (+s[9]) - (s24 * 60 + (+s[6])); if (dur < 0) dur += 1440;
      const ns = rest.match(/(\d+) skills? practiced: ([\d,]+) questions?/); const fd = rest.match(/Flex Diagnostic: ([\d,]+) questions?/);
      const d = iso(+s[4], MON[s[2]], +s[3]);
      cur.sessions.push({ date: d, wd: wdOf(d), start: s24 + (+s[6]) / 60, dur: dur, skills: ns ? +ns[1] : 0, q: ns ? +ns[2].replace(/,/g, '') : 0, diag: fd ? +fd[1].replace(/,/g, '') : 0 });
      continue;
    }
    const dm = L.match(/^(PK|K|\d{1,2}) \(([A-Z]+\.\d+)\) (.+?)\s+Search shortcut/);
    if (dm) {
      const n = lines[i + 1] || ''; const m = n.match(/Questions answered: (\d+)\s+Questions missed: (\d+)\s+SmartScore progress: (\d+) (\d+)/);
      if (m) cur.detail.push({ g: dm[1], code: dm[2], skill: dm[3].trim(), qa: +m[1], miss: +m[2], s0: +m[3], s1: +m[4] });
    }
  }
  let start = '', end = '';
  const yrs = students.flatMap(s => s.sessions.map(x => x.date)).sort();
  if (rm && yrs.length) {
    const yEnd = +yrs[yrs.length - 1].slice(0, 4); const m1 = MON3[rm[1]], m2 = MON3[rm[3]];
    end = iso(yEnd, m2, +rm[4]); start = iso(m1 > m2 ? yEnd - 1 : yEnd, m1, +rm[2]);
  } else if (yrs.length) { start = yrs[0]; end = yrs[yrs.length - 1]; }
  const check = students.map(s => ({ ixl: s.ixl, total: s.q, sum: s.sessions.reduce((a, x) => a + x.q, 0) })).filter(c => c.total !== null && c.total !== c.sum);
  return { students, start, end, check };
}

/** 한 명씩 받은 Usage PDF 합치기 (2026-12-16 원장님: "한꺼번에 받으면 문제가 많고 한 명씩은 잘 돼")
 *  같은 학생은 끝날짜가 더 늦은(같으면 나중에 올린) 것만 남김. 전체 기간 = 가장 최근 끝날짜의 기간, 그보다 14일 넘게 오래된 학생은 빼서 '최근 0문제'로 보이지 않게 함 */
function mergeUsage(a, b) {
  const tag = U => U.students.map(x => x.start ? x : Object.assign({}, x, { start: U.start, end: U.end }));
  if (!b || !b.students.length) return a || b;
  if (!a || !a.students.length) { const st = tag(b); return Object.assign({}, b, { students: st, dropped: 0 }); }
  const by = {}; const put = x => { const k = ixlKey(x.ixl), o = by[k]; if (!o || (x.end || '') >= (o.end || '')) by[k] = x; };
  tag(a).forEach(put); tag(b).forEach(put);
  const all = Object.values(by), end = all.map(x => x.end || '').sort().pop();
  const keep = end ? all.filter(x => !x.end || Date.parse(end) - Date.parse(x.end) <= 14 * 864e5) : all;
  const start = keep.filter(x => x.end === end).map(x => x.start).filter(Boolean).sort()[0] || b.start;
  const names = new Set(keep.map(x => x.ixl));
  return { students: keep, start, end, check: (a.check || []).filter(c => !b.students.some(x => ixlKey(x.ixl) === ixlKey(c.ixl))).concat(b.check || []).filter(c => names.has(c.ixl)), dropped: all.length - keep.length };
}

/* ---------- Score Chart PDF (한 학생 · 과목 · 학년) ---------- */
function parseChart(lines) {
  const all = lines.join('\n');
  const h = all.match(/SUBJECT:\s*(.+?)\s+GRADE:\s*(.+?)\s+STUDENT:\s*(.+)/);
  const out = { subject: h ? h[1].trim() : '', grade: h ? h[2].trim() : '', ixl: h ? h[3].trim() : '', skills: [] };
  let cat = '';
  for (const L of lines) {
    const c = L.match(/^([A-Z]{1,2})\. ([A-Z0-9,'’&:\-–()\/]+(?: [A-Z0-9,'’&:\-–()\/]+)*)$/); if (c) { cat = c[1] + '. ' + c[2]; continue; }
    const cx = L.match(/^([A-Z]{1,2})\. ([A-Z0-9 ,'’&:\-–()\/]+?)\s+([0-9A-Z]{3})(?:\s+(\d{1,3}))?(?:\s+(\d+))?/);
    if (cx && /[A-Z]{3}/.test(cx[2])) { cat = cx[1] + '. ' + cx[2].trim(); out.skills.push({ cat, n: 0, name: '', id: cx[3], score: cx[4] !== undefined ? +cx[4] : null, q: cx[5] ? +cx[5] : null, time: '', last: '' }); continue; }
    const m = L.match(/^(\d{1,2})\. (.+?)\s+(?:[0-9A-Z]{3})?([0-9A-Z]{3})(?:\s+(\d{1,3}))?(?:\s+(\d+))?(?:\s+(<1 min|\d+ min|\d+ hr(?: \d+ min)?))?(?:\s+([A-Z][a-z]+ \d{1,2}|Yesterday|Today|\d+ days? ago))?\s*$/);
    if (m) out.skills.push({ cat, n: +m[1], name: m[2].trim(), id: m[3], score: m[4] !== undefined ? +m[4] : null, q: m[5] ? +m[5] : null, time: m[6] || '', last: m[7] || '' });
  }
  return out;
}

/** 전체 학생 Score Chart PDF(All Students) → 학생별로 나눠 parseChart. 마지막 연습 날짜는 파일 날짜 기준으로 연도를 붙인다. */
function parseCharts(lines, fileName) {
  const parts = []; let cur = null;
  for (const L of lines) {
    if (/^STUDENT SCORE CHART/.test(L)) { cur = []; parts.push(cur); continue; }
    if (cur) cur.push(L);
  }
  if (!parts.length) parts.push(lines);
  const fd = fileDate(fileName || '') || '';
  const MON = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };
  const out = parts.map(ls => {
    const c = parseChart(['STUDENT SCORE CHART'].concat(ls)); c.date = fd;
    const m = ls.join(' ').match(/(\d+)% Mastery[\s\S]*?(\d+)% Proficiency/); if (m) { c.mastery = +m[1]; c.prof = +m[2]; }
    c.skills.forEach(sk => {
      const t = sk.last; let d = '';
      if (fd && t === 'Today') d = fd; else if (fd && t === 'Yesterday') d = addDays(fd, -1);
      else if (fd && /days? ago/.test(t)) d = addDays(fd, -parseInt(t));
      else { const mm = String(t).match(/^([A-Z][a-z]+) (\d{1,2})$/); if (mm && MON[mm[1]] && fd) { const y = +fd.slice(0, 4), mo = MON[mm[1]]; const yy = mo > +fd.slice(5, 7) ? y - 1 : y; d = `${yy}-${String(mo).padStart(2, '0')}-${String(+mm[2]).padStart(2, '0')}`; } }
      sk.lastDate = d; const tm = String(sk.time); sk.min = /<1 min/.test(tm) ? 0.5 : (/(\d+) hr/.test(tm) ? +tm.match(/(\d+) hr/)[1] * 60 : 0) + (/(\d+) min/.test(tm) && !/<1/.test(tm) ? +tm.match(/(\d+) min/)[1] : 0);
    });
    return c;
  }).filter(c => c.ixl);
  // ID가 이웃 줄로 밀려 점수가 ID 자리에 들어간 줄 바로잡기 → 같은 영역·번호의 다른 학생 줄에서 ID를 찾음
  const idAt = {}; out.forEach(c => c.skills.forEach(sk => { if (!/^\d{3}$/.test(sk.id)) idAt[c.subject + c.grade + sk.cat + '#' + sk.n] = sk.id; }));
  out.forEach(c => c.skills.forEach(sk => { if (/^\d{3}$/.test(sk.id)) { sk.q = sk.score; sk.score = +sk.id; sk.id = idAt[c.subject + c.grade + sk.cat + '#' + sk.n] || '?'; } }));
  return out;
}
/* ---------- Score Grid CSV ---------- */
const GRADE_ORDER = { 'Pre-K': -1, 'K': 0, 'Kindergarten': 0 };
function gradeFromHeader(h) { const m = String(h).match(/^(.+?) skill code/i); let g = m ? m[1].trim() : ''; if (/^kindergarten$/i.test(g)) g = 'K'; return g; }
function subjectFromName(name) {
  const s = String(name);
  if (/Language[-_ ]?Ar|_ELA|English/i.test(s)) return 'ELA';
  if (/Math/i.test(s)) return 'Math';
  if (/Science/i.test(s)) return 'Science';
  if (/Social/i.test(s)) return 'Social';
  return '';
}
const GRADE_WORD = { 'pre-k': 'Pre-K', 'kindergarten': 'K', 'first grade': '1', 'second grade': '2', 'third grade': '3', 'fourth grade': '4', 'fifth grade': '5', 'sixth grade': '6', 'seventh grade': '7', 'eighth grade': '8', 'ninth grade': '9', 'tenth grade': '10', 'eleventh grade': '11', 'twelfth grade': '12' };
function gradeWord(g) { g = String(g || '').trim(); return GRADE_WORD[g.toLowerCase()] || g.replace(/^(\d+)(st|nd|rd|th)[- ]grade$/i, '$1'); }
/** Score Grid CSV → 학년별 Grid 목록. 전체 기간(All Time) 내보내기는 여러 학년이 한 파일(맨 앞 Grade 열)에 들어 있어 학년별로 나눈다. */
function parseGrids(rows, fileName) {
  const h = rows[0].map(s => String(s).trim());
  if (h[0] !== 'Grade') return [parseGrid(rows, fileName)];
  const by = {}; const order = [];
  for (const r of rows.slice(1)) { if (!r[4]) continue; const g = gradeWord(r[0]); if (!by[g]) { by[g] = []; order.push(g); } by[g].push(r.slice(1)); }
  const hdr = h.slice(1);
  return order.map(g => { const hh = hdr.slice(); hh[1] = g + ' skill code'; const out = parseGrid([hh].concat(by[g]), fileName); out.grade = g; return out; });
}
function parseGrid(rows, fileName) {
  const h = rows[0].map(s => String(s).trim()); const grade = gradeWord(gradeFromHeader(h[1]));
  const students = h.slice(4); const skills = [];
  for (const r of rows.slice(1)) {
    if (!r[3]) continue;
    const sc = students.map((_, j) => { const v = r[4 + j]; return v === undefined || v === '' ? null : +v; });
    skills.push({ cat: r[0], code: r[1], name: r[2], id: r[3], sc });
  }
  const rm = String(fileName).match(/(This|Last)[-_ ]School[-_ ]Year|All[-_ ]?Time|Custom/i);
  return { subject: subjectFromName(fileName), grade, students, skills, date: fileDate(fileName), ranges: [rm ? rm[0].replace(/[-_]/g, ' ') : '기간 모름'] };
}
/** 같은 과목·학년 Grid 두 개 합치기 — 학생·스킬 합집합, 점수는 더 높은 쪽 (이번 학년도 + 지난 학년도 / 전체 기간) */
function mergeGrid(a, b) {
  const studs = [...a.students]; const sIdx = {}; studs.forEach((s, j) => { sIdx[ixlKey(s)] = j; });
  b.students.forEach(s => { if (sIdx[ixlKey(s)] === undefined) { sIdx[ixlKey(s)] = studs.length; studs.push(s); } });
  const byId = {}; const skills = [];
  const put = (g) => g.skills.forEach(sk => {
    let t = byId[sk.id]; if (!t) { t = byId[sk.id] = { cat: sk.cat, code: sk.code, name: sk.name, id: sk.id, sc: new Array(studs.length).fill(null) }; skills.push(t); }
    g.students.forEach((s, j) => { const v = sk.sc[j]; if (v === null || v === undefined) return; const k = sIdx[ixlKey(s)]; t.sc[k] = t.sc[k] === null ? v : Math.max(t.sc[k], v); });
  });
  put(a); put(b);
  return { subject: a.subject, grade: a.grade, students: studs, skills, date: a.date > b.date ? a.date : b.date, ranges: [...new Set(a.ranges.concat(b.ranges))] };
}

/* ---------- Diagnostic CSV ---------- */
const DCOL = { ela: 'Overall ELA level', read: 'Reading strategies level', vocab: 'Vocabulary level', write: 'Writing strategies level', gram: 'Grammar and mechanics level', math: 'Overall math level' };
function parseDiag(rows, fileName) {
  const h = rows[0].map(s => String(s).trim()); const I = k => h.indexOf(k);
  const out = {};
  for (const r of rows.slice(1)) {
    const name = (String(r[I('First name')] || '').trim() + ' ' + String(r[I('Last name')] || '').trim()).trim(); if (!name) continue;
    const o = { ixl: name, grade: r[I('Grade')] || '' };
    for (const k in DCOL) { const v = r[I(DCOL[k])]; o[k] = v === '' || v === undefined ? null : +v; }
    out[ixlKey(name)] = o;
  }
  return { date: fileDate(fileName), byKey: out };
}

/* ---------- 분석 ---------- */
const MATH = /addition|subtraction|count|numbers? (to|up)|numbers and|compare groups|comparing|positions|classify|patterns? \(|^patterns|shape|money|^time|place value|operations|take apart|fraction|measure|geometr|graphs|data|multipl|divis|sort|length|weight|ordinal|skip|teen numbers|tens|even|odd|calendar|coins|perimeter|area|angles|decimal|ratio|probability|estimat|one more and one less|size|same and different|financial/i;
const SCI = /geograph|maps?\b|civics|community|weather|animal|material|astronomy|states of matter|plant|economic|history|culture|government|motion|force|energy|earth|rock|magnet|science|heat|light|american symbols|landmarks|social studies/i;
const ELA = /words?\b|letter|vowel|sound|rhym|syllab|sentence|noun|verb|pronoun|adjective|adverb|capitaliz|punctuat|read|text|writ|spelling|prefix|suffix|synonym|antonym|context|phonem|decodable|digraph|blend|contraction|compound|main idea|inference|author|character|setting|sequence|plot|theme|idiom|homophone|shades of meaning|reference|formatting|opinion|topic|linking|descriptive|sensory|categories|book features|reality|point of view|visual elements|greek|latin|roots|abbreviation|preposition|conjunction|determiner|quotation|comma|organizing|cause and effect|compare and contrast|multiple-meaning|consonant|high-frequency/i;
function subjOf(c) { if (SCI.test(c)) return '사회·과학'; if (ELA.test(c)) return '영어'; if (MATH.test(c)) return '수학'; return '영어'; }
const KCODE = {
  '문법': ['Sentences [영어 K · TT.1~TT.4 · ID HG5·V8Y·XFR·JT8]', 'Capitalization [영어 K · UU.1·UU.2 · ID DZJ·HDH]'],
  '독해': ['Main idea [영어 K · BB.1 · ID UZL]', 'Inference and theme [영어 K · CC.1~CC.5 · ID DY9·B9G·NZ9·WL7·NPY]'],
  '어휘': ['Synonyms and antonyms [영어 K · QQ.1·QQ.2 · ID FYK·9DX]', 'Categories [영어 K · RR.1·RR.2 · ID BWF·CME]'],
  '쓰기': ['Sentences [영어 K · TT.3·TT.4 · ID XFR·JT8]']
};
const PHON = ['Sight words [영어 K · X.2~X.17 · ID UJ5→NCP]', 'Decodable texts [영어 K · Y.1~Y.6 · ID 8HZ…85F]'];
const CAT1 = { '문법': 'Sentences, fragments, and run-ons · Nouns · Verbs · Capitalization', '독해': 'Main idea · Inference · Sequence · Cause and effect', '어휘': 'Synonyms and antonyms · Context clues · Prefixes and suffixes', '쓰기': 'Topic sentences · Linking words · Opinion writing' };
const CAT3 = { '문법': 'Verb tense · Pronouns · Sentences, fragments, and run-ons', '독해': 'Main idea · Inference · Text structure · Compare and contrast', '어휘': 'Context clues · Greek and Latin roots · Shades of meaning', '쓰기': 'Organizing writing · Topic sentences · Linking words · Opinion writing' };
const GN = ['유치원(K)', '1학년', '2학년', '3학년', '4학년', '5학년', '6학년', '7학년', '8학년', '9학년', '10학년'];
function lvName(L) { if (L === null || L === undefined) return '–'; if (L < 100) return '유치원(K) 이전'; return GN[Math.min(10, Math.floor(L / 100))] + ' 수준'; }
const med = a => { a = a.filter(x => x !== null && x !== undefined && !isNaN(x)).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const r5 = x => Math.max(5, Math.round(x / 5) * 5);
function tierOf(grade) { const g = String(grade || ''); if (/세|Pre-K|^K$|초1|초2|^[12]$/.test(g)) return 'y'; if (/중|고|^[7-9]$|^1[0-2]$/.test(g)) return 't'; return 'm'; }

function classWindow(cls, date) {
  if (!cls) return null;
  for (const p of cls.periods || []) { if ((!p.from || date >= p.from) && (!p.to || date <= p.to)) return p; }
  return null;
}
function meetingsOf(cls, start, end, holidays) {
  if (!cls || !start) return 0; let n = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) { if (holidays.includes(d)) continue; const p = classWindow(cls, d); if (p && p.days.includes(wdOf(d))) n++; }
  return n;
}

/**
 * data: { usage, grids[], charts[], diags[] (날짜 오름차순) }
 * cfg : { academy, classes{name:{periods:[{from,to,days[],start,end}], share}}, roster{ixlName:{name,grade,cls}}, holidays[], goal{level,deadline,minWeek,maxWeek,minPerSkill,ptsPerSkill}, homeCap{y,m,t}, bridge{on,maxLevel,doneRate} }
 */
function analyze(data, cfg) {
  const U = data.usage || { students: [], start: '', end: '' };
  const noUsage = !data.usage || !U.students.length;
  // 2026-12-02: Usage PDF 기간이 길면(예: 2025-07-01 ~ 2026-11-27, 515일) 주당 분·주별 막대가 모두 묽어져 '전원 주 3분 이하'처럼 보였음
  //  → 기간이 6주를 넘으면 끝날짜에서 최근 4주(28일)만 잘라 계산 (세션 기록으로 분·문제를 다시 셈)
  const fullStart = U.start, fullEnd = U.end;
  const fullDays = fullStart ? (Math.round((Date.parse(fullEnd) - Date.parse(fullStart)) / 864e5) + 1) : 0;
  const clipped = fullDays > 42;
  const end = U.end, start = clipped ? addDays(end, -27) : U.start;
  const days = start ? (Math.round((Date.parse(end) - Date.parse(start)) / 864e5) + 1) : 30;
  const diagCur = data.diags.length ? data.diags[data.diags.length - 1] : null, diagPrev = data.diags.length > 1 ? data.diags[data.diags.length - 2] : null;
  const rosterByKey = {}; for (const k in cfg.roster) rosterByKey[ixlKey(k)] = Object.assign({ ixl: k }, cfg.roster[k]);
  const chartsByKey = {}; for (const c of data.charts) (chartsByKey[ixlKey(c.ixl)] = chartsByKey[ixlKey(c.ixl)] || []).push(c);
  const gridIdx = data.grids.map(g => { const m = {}; g.students.forEach((s, j) => { m[ixlKey(s)] = j; }); return m; });
  const weeks = []; if (start) for (let d = start; d <= end; d = addDays(d, 7)) weeks.push([d, addDays(d, 6) < end ? addDays(d, 6) : end]);
  const deadline = cfg.goal.deadline; const weeksLeft = Math.max(1, (Date.parse(deadline) - Date.parse(end || deadline)) / 6048e5);
  const keys = new Set([...U.students.map(s => ixlKey(s.ixl)), ...Object.keys(rosterByKey)]);
  const usageByKey = {}; U.students.forEach(s => { usageByKey[ixlKey(s.ixl)] = s; });
  // 스킬 1개에 걸리는 분 — 학년별 실제 시간 (Score Chart의 80점 넘긴 영어 스킬 평균). 차트가 없거나 적으면 학원 설정 기본값
  const GK = ['K', '1', '2', '3', '4', '5', '6', '7', '8'];
  const minTable = {}, minSrc = {}, gdef = (cfg.goal && cfg.goal.minByGrade) || {};
  if (cfg.goal && cfg.goal.timeMode === 'flat') GK.forEach(k => { minTable[k] = cfg.goal.minPerSkill; minSrc[k] = '고정'; });
  else {
    const acc = {}; (data.charts || []).forEach(c => { if (!/English|ELA/i.test(c.subject)) return; const gk = /^K|Kinder/i.test(c.grade) ? 'K' : String(c.grade); c.skills.forEach(sk => { if (sk.score !== null && sk.score >= 80 && sk.min) (acc[gk] = acc[gk] || []).push(sk.min); }); });
    let last = null;
    GK.forEach(k => {
      const a = acc[k] || [];
      if (a.length >= 30) { minTable[k] = Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10; minSrc[k] = `Score Chart 스킬 ${a.length}개 평균`; }
      else if (gdef[k] !== undefined) { minTable[k] = gdef[k]; minSrc[k] = '기본값'; }
      else if (last !== null) { minTable[k] = last; minSrc[k] = '아래 학년 값'; }
      else { minTable[k] = cfg.goal.minPerSkill; minSrc[k] = '고정'; }
      last = minTable[k];
    });
  }
  const bandKey = L => L < 100 ? 'K' : String(Math.min(8, Math.floor(L / 100)));
  /** 레벨 a → b 까지 필요한 분 (100점 구간마다 그 학년 스킬 시간) */
  const needMin = (a, b, pts) => { let m = 0; for (let x = a; x < b;) { const hi = Math.min(b, (Math.floor(x / 100) + 1) * 100); m += (hi - x) / pts * minTable[bandKey(x)]; x = hi; } return m; };
  const out = [];
  for (const key of keys) {
    const u = usageByKey[key]; const r = rosterByKey[key];
    const noU = noUsage || !u; // 2026-12-16: PDF에 일부 학생만 있으면(80명 중 18명) 없는 학생을 '0일·0문제'로 적지 않기 — 자료 없음과 0은 다름
    if (cfg.rosterOnly && !r) continue;
    if (!u && !r) continue;
    const ixl = (u && u.ixl) || (r && r.ixl) || key;
    if (/test/i.test(ixl)) continue;
    const clsName = r ? r.cls : ''; const cls = cfg.classes[clsName];
    const S = u ? (clipped ? u.sessions.filter(x => x.date >= start && x.date <= end) : u.sessions) : [];
    const min = u ? (clipped ? S.reduce((a, x) => a + Math.max(1, x.dur), 0) : (u.min || 0)) : 0;
    const q = u ? (clipped ? S.reduce((a, x) => a + (x.q || 0), 0) : (u.q || 0)) : 0;
    let inW = 0, tot = 0, late = 0; const dset = new Set();
    for (const s of S) {
      const d = Math.max(1, s.dur), a = s.start, b = a + d / 60; tot += d; dset.add(s.date);
      const p = classWindow(cls, s.date);
      if (p && p.days.includes(s.wd)) { const w0 = hm(p.start) - 5 / 60, w1 = hm(p.end) + 5 / 60; inW += Math.min(d, Math.max(0, Math.min(b, w1) - Math.max(a, w0)) * 60); }
      if (a >= 22 || a < 5) late += d;
    }
    const f = tot ? inW / tot : 0; const inMin = Math.round(min * f), outMin = min - inMin;
    const wk = Math.round(min / days * 7), inWk = Math.round(inMin / days * 7), outWk = wk - inWk;
    const wq = weeks.map(([a, b]) => S.filter(s => s.date >= a && s.date <= b).reduce((x, s) => x + s.q, 0));
    const meet = meetingsOf(cls, start, end, cfg.holidays || []);
    // 진단
    const dc = diagCur && diagCur.byKey[key], dp = diagPrev && diagPrev.byKey[key];
    const L = dc ? dc.ela : null, L0 = dp ? dp.ela : null, Lp = ixlPrefixLevel(ixl);
    const Lu = L !== null ? L : (L0 !== null ? L0 : Lp);
    const Lsrc = L !== null ? '최근 진단' : (L0 !== null ? '이전 진단' : (Lp ? 'IXL 이름표 레벨' : ''));
    const areas = dc ? { 독해: dc.read, 어휘: dc.vocab, 문법: dc.gram, 쓰기: dc.write } : {};
    const areas0 = dp ? { 독해: dp.read, 어휘: dp.vocab, 문법: dp.gram, 쓰기: dp.write } : {};
    if (areas.쓰기 !== null && areas.쓰기 !== undefined && areas.쓰기 <= 200 && (Lu || 0) < 300) { delete areas.쓰기; delete areas0.쓰기; }
    const av = Object.entries(areas).filter(([, v]) => v !== null && v !== undefined);
    let weak = null, strong = null;
    if (av.length >= 2) { av.sort((a, b) => a[1] - b[1]); if (av[av.length - 1][1] - av[0][1] >= 30) { weak = av[0][0]; strong = av[av.length - 1][0]; } }
    // 스킬 지도 (Grid)
    const gstat = data.grids.map((g, gi) => {
      const j = gridIdx[gi][key]; if (j === undefined) return null;
      let ns = 0, ip = 0, pr = 0, ms = 0; const nextIP = [], nextNS = [];
      g.skills.forEach(sk => { const v = sk.sc[j]; if (v === null) { ns++; nextNS.push(sk); } else if (v < 80) { ip++; nextIP.push(Object.assign({ v }, sk)); } else if (v < 100) pr++; else ms++; });
      return { subject: g.subject, grade: g.grade, total: g.skills.length, ns, ip, pr, ms, done: pr + ms, next: nextIP.slice(0, 3).concat(nextNS.slice(0, 3)) };
    }).filter(Boolean);
    const gFind = (subj, gr) => gstat.find(x => x.subject === subj && x.grade === gr);
    const pkM = gFind('Math', 'Pre-K'), kM = gFind('Math', 'K');
    // 수학 다리 단계
    let stage = '', stageNext = [];
    const b = cfg.bridge || {};
    const fmt = (sk, subj, gr) => `${sk.name} [${subj === 'Math' ? '수학' : subj === 'ELA' ? '영어' : subj} ${gr} · ${sk.code} · ID ${sk.id}]` + (sk.v !== undefined ? ` (지금 ${sk.v}점)` : '');
    if (b.on && (Lu === null || Lu < b.maxLevel)) {
      if (pkM && pkM.done / pkM.total < b.doneRate) { stage = '수학 Pre-K'; stageNext = pkM.next.slice(0, 2).map(sk => fmt(sk, 'Math', 'Pre-K')); }
      else if (kM && kM.done / kM.total < b.doneRate) { stage = '수학 K'; stageNext = kM.next.slice(0, 2).map(sk => fmt(sk, 'Math', 'K')); }
      else if (pkM && !kM) stage = 'Pre-K 수학 마침 · K 확인';
      else if (pkM && kM) stage = 'Language Arts';
    } else stage = 'Language Arts';
    // 영어 계획
    let plan = [];
    const elaG = Lu === null ? null : (Lu < 100 ? 'K' : String(Math.min(12, Math.floor(Lu / 100))));
    const elaGrid = elaG && gFind('ELA', elaG === 'K' ? 'K' : elaG);
    if (elaGrid && elaGrid.next.length) plan = elaGrid.next.slice(0, 2).map(sk => fmt(sk, 'ELA', elaG));
    else if (Lu === null || Lu < 100) { if (Lu === null || Lu < 50) plan.push(PHON[0]); plan = plan.concat(KCODE[weak || '문법']).slice(0, 2); }
    else if (Lu < 300) plan = [`영어 ${GN[Math.floor(Lu / 100)]} 영역: ${CAT1[weak || '문법']}`];
    else plan = [`영어 ${GN[Math.min(10, Math.floor(Lu / 100))]} 영역: ${CAT3[weak || '독해']}`, '영어 2학년 스킬 중 80점 안 된 것 먼저'];
    if (stage.startsWith('수학')) plan = stageNext.concat(plan.slice(0, 1));
    // 목표
    const g = cfg.goal; let target = g.minWeek, need = 0;
    const mps = minTable[bandKey(Lu === null ? 0 : Lu)];
    if (Lu !== null && Lu < g.level) { need = Math.round(needMin(Lu, g.level, g.ptsPerSkill)); target = Math.min(g.maxWeek, Math.max(g.minWeek, Math.round(need / weeksLeft / 10) * 10)); }
    const share = cls ? cls.share : 15; const perWeekMeet = meet && days ? meet / days * 7 : 0;
    const lastP = cls && cls.periods.length ? cls.periods[cls.periods.length - 1] : null; const acadShould = lastP ? share * lastP.days.length : 0; const homeShould = Math.max(0, target - acadShould);
    const tier = tierOf(r ? r.grade : (dc ? dc.grade : ''));
    const homeDay = homeShould ? Math.min((cfg.homeCap || {})[tier] || 30, r5(homeShould / 5)) : 0;
    const should30 = Math.round(target / 7 * days), gap = Math.max(0, should30 - min);
    const missSk = Math.round(gap / mps), missL = Math.round(missSk * g.ptsPerSkill);
    // 과목 비중
    const sc = { 영어: 0, 수학: 0, '사회·과학': 0 }; (u ? u.cats : []).forEach(([p, c]) => { sc[subjOf(c)] += p; });
    const idn = sc.영어 + sc.수학 + sc['사회·과학'];
    const qpm = min ? Math.round(q / min * 10) / 10 : null;
    const durs = S.filter(s => s.skills).map(s => s.dur); const avgS = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : 0;
    // 문제점
    const I = []; const pct = target ? Math.round(wk / target * 100) : null;
    if (noUsage) { /* Usage PDF가 없으면(선택 자료) 시간·요일 판단은 하지 않음 — '기록 없음'으로 잘못 몰지 않기 */ }
    else if (!u) I.push([1, '학습 시간 자료 없음', 'Student Usage PDF에 이 학생이 없습니다. 파일에서 빠졌는지 먼저 확인해 주세요. 0분이라는 뜻이 아닙니다.']);
    else if (min === 0) I.push([3, '기록 없음', '이 기간 IXL 기록이 없습니다. 계정·로그인부터 확인해야 합니다.']);
    else {
      if (pct < 30) I.push([3, `목표의 ${pct}%`, `주 ${wk}분 — 목표 주 ${target}분의 ${pct}%입니다.`]);
      else if (pct < 60) I.push([2, `목표의 ${pct}%`, `주 ${wk}분 — 목표 주 ${target}분의 절반 남짓입니다.`]);
      if (dset.size <= 4) I.push([3, `${days}일 중 ${dset.size}일`, `${days}일 중 ${dset.size}일만 IXL을 했습니다.`]);
      if (cls && inWk < acadShould * 0.5) I.push([2, '수업 중 IXL 부족', `자기 반 수업 시간 IXL이 주 ${inWk}분 — 수업 몫(주 ${acadShould}분)의 절반에 못 미칩니다.`]);
      if (homeShould && outWk < homeShould * 0.3) I.push([2, '수업 밖 IXL 없음', `수업 시간 밖 IXL이 주 ${outWk}분 — 집 몫(주 ${homeShould}분)이 거의 비어 있습니다.`]);
      if (qpm && qpm >= 7.5) I.push([2, '너무 빨리 풂', `분당 ${qpm}문제 — 읽지 않고 누르거나 쉬운 스킬만 고르는 신호일 수 있습니다.`]);
      if (idn >= 20 && sc['사회·과학'] / idn >= 0.6) I.push([1, '사회·과학 위주', `많이 한 스킬의 ${Math.round(sc['사회·과학'] / idn * 100)}%가 사회·과학입니다. 의도한 배정인지 확인해 주세요.`]);
      if (stage === '수학 Pre-K' && pkM && pkM.done / pkM.total < 0.3 && (u.cats || []).some(([, c]) => /\(Kindergarten\)/.test(c) && subjOf(c) === '수학')) I.push([2, '단계 건너뜀', `Pre-K 수학이 ${pkM.done}/${pkM.total}인데 K 수학을 먼저 풀고 있습니다.`]);
      if (avgS && avgS < 8 && S.length >= 4) I.push([1, '짧게 켰다 끔', `한 번에 평균 ${avgS}분입니다.`]);
      if (tot && late / tot >= 0.25) I.push([1, '늦은 밤 학습', `IXL 시간의 ${Math.round(late / tot * 100)}%가 밤 10시 이후입니다.`]);
    }
    if (diagCur && L === null) I.push([1, '진단 미완료', '최근 진단 종합 점수가 없습니다. 끝까지 마쳐야 레벨 변화를 볼 수 있습니다.']);
    if (L !== null && L0 !== null && L - L0 <= -30) I.push([2, `진단 ${L - L0}점`, `이전 ${L0} → 최근 ${L}. 서둘러 풀었는지 확인이 필요합니다.`]);
    I.sort((a, b) => b[0] - a[0]);
    // 차트 PDF: 오래 멈춘 스킬
    const charts = chartsByKey[key] || [];
    const cs = (c) => /English/i.test(c.subject) ? 'ELA' : c.subject;
    const csk = charts.flatMap(c => c.skills.filter(s => s.score !== null).map(s => Object.assign({ subj: cs(c), grade: c.grade }, s)));
    const cDate = charts.reduce((a, c) => c.date > a ? c.date : a, '') || end;
    const cutoff = cDate ? addDays(cDate, -14) : '';
    const openSk = csk.filter(s => s.score < 80);
    const stalledAll = openSk.filter(s => !s.lastDate || (cutoff && s.lastDate < cutoff)).sort((a, b) => (b.q || 0) - (a.q || 0));
    const stalled = stalledAll.slice(0, 5);
    const heavy = csk.filter(s => (s.q || 0) >= 80).sort((a, b) => b.q - a.q).slice(0, 5);
    const mast = csk.filter(s => s.score >= 80 && s.min);
    const chart = csk.length ? { practiced: csk.length, open: openSk.length, stall: stalledAll.length, heavyN: csk.filter(s => (s.q || 0) >= 80).length, minPer: mast.length ? Math.round(mast.reduce((a, s) => a + s.min, 0) / mast.length * 10) / 10 : null, qPer: mast.length ? Math.round(mast.reduce((a, s) => a + (s.q || 0), 0) / mast.length) : null, date: cDate } : null;
    out.push({
      key, ixl, name: r ? r.name : ixl.replace(/^[\d*]+-?/, ''), grade: r ? r.grade : (dc ? 'IXL ' + dc.grade : ''), cls: clsName, tier,
      noUsage: noU, q, min, skills: u ? u.skills : 0, days: dset.size, sessions: durs.length, wk, inWk, outWk, inPct: Math.round(f * 100), late: tot ? Math.round(late / tot * 100) : 0,
      weeks: wq, meet, share, acadShould, homeShould, homeDay, target, pct, should30, gap, missSk, missL,
      L, L0, Lu, Lsrc, dL: L !== null && L0 !== null ? L - L0 : null, lv: lvName(Lu), areas, areas0, weak, strong,
      subj: sc, cats: (u ? u.cats : []).slice(0, 5), qpm, avgS, issues: I.map(([s, t, d]) => ({ s, t, d })),
      gstat, stage, plan, stalled, heavy, chart, elaG, mps, need, recent: (u ? u.detail : []).slice(0, 3)
    });
  }
  // 반 요약
  const byCls = {}; out.forEach(o => { (byCls[o.cls || '반 미지정'] = byCls[o.cls || '반 미지정'] || []).push(o); });
  const classes = Object.keys(byCls).sort().map(name => {
    const xs = byCls[name], ux = xs.filter(o => !o.noUsage); const w = weeks.map((_, i) => ux.reduce((a, o) => a + o.weeks[i], 0));
    const gs = xs.flatMap(o => o.gstat); const done = gs.reduce((a, x) => a + x.done, 0), ip = gs.reduce((a, x) => a + x.ip, 0);
    const dl = xs.map(o => o.dL).filter(x => x !== null);
    const m = xs[0].meet || 0;
    return {
      name, n: xs.length, uN: ux.length, days: med(ux.map(o => o.days)), wk: med(ux.map(o => o.wk)), inWk: med(ux.map(o => o.inWk)), outWk: med(ux.map(o => o.outWk)),
      acadShould: xs[0].acadShould, target: med(xs.map(o => o.target)), L: med(xs.map(o => o.L)), noOut: ux.length ? ux.filter(o => o.outWk <= 3).length : null,
      noDiag: diagCur ? xs.filter(o => o.L === null).length : null, dLn: dl.length, dLup: dl.filter(x => x > 0).length, dLdown: dl.filter(x => x < 0).length, weeks: w,
      finish: done + ip ? Math.round(done / (done + ip) * 100) : null, perMeet: m && ux.length ? Math.round(ux.reduce((a, o) => a + o.inWk, 0) / ux.length * days / 7 / m) : null,
      chStall: med(xs.filter(o => o.chart).map(o => o.chart.stall)), chOpen: med(xs.filter(o => o.chart).map(o => o.chart.open)), chMinPer: med(xs.filter(o => o.chart && o.chart.minPer !== null).map(o => o.chart.minPer)), stages: xs.reduce((a, o) => { a[o.stage || '–'] = (a[o.stage || '–'] || 0) + 1; return a; }, {}), meet: m
    };
  });
  // 반 공통 빈칸·걸린 스킬 (Grid)
  const common = {};
  for (const c of classes) {
    const xs = byCls[c.name]; const list = [], gaps = [];
    data.grids.forEach((g, gi) => {
      const js = xs.map(o => gridIdx[gi][o.key]).filter(j => j !== undefined); if (js.length < 3) return;
      g.skills.forEach(sk => {
        const vals = js.map(j => sk.sc[j]); const ipN = vals.filter(v => v !== null && v < 80).length;
        const lab = `${sk.name} [${g.subject === 'Math' ? '수학' : g.subject === 'ELA' ? '영어' : g.subject} ${g.grade} · ${sk.code} · ID ${sk.id}]`;
        if (ipN >= Math.max(2, Math.ceil(js.length * 0.2))) list.push({ kind: '걸림', n: ipN, of: js.length, label: lab });
        const started = vals.filter(v => v !== null).length, nsN = vals.length - started;
        if (started >= Math.ceil(js.length * 0.3) && nsN >= Math.max(2, Math.ceil(js.length * 0.3))) gaps.push({ kind: '빈칸', n: nsN, of: js.length, label: lab });
      });
    });
    common[c.name] = list.sort((a, b) => b.n - a.n).slice(0, 5).concat(gaps.sort((a, b) => b.n - a.n).slice(0, 5));
  }
  return { students: out, classes, common, minTable, minSrc, start, end, days, noUsage, clipped, fullStart, fullEnd, fullDays, weeksLabels: weeks.map(w => w[0].slice(5).replace('-', '/')), diagDates: data.diags.map(d => d.date) };
}

/**
 * 2026-12-04 원장님 「유니크 수업짜기 원칙」 — 막힘으로 묶기 (Score Grid만, 날짜 기록 없음)
 *  같은 반(= 같은 관·시간대) 안에서, 같은 단원(Category)에 시작했지만 80점이 안 된 스킬이 있는 아이를 모아 셈.
 *  students: R.students ({key, name, cls}) · cls: 반 이름('' = 모든 반, 반마다 따로 셈) · min: 팀 최소 인원
 *  → [{ cls, subj, grade, cat, n, kids:[{key,name,sk:[{code,id,name,sc}]}], skills:[{code,id,name,n}] }] 많은 순
 */
function stuckTopics(data, students, cls, min) {
  min = min || 2;
  const gridIdx = data.grids.map(g => { const m = {}; g.students.forEach((s, j) => { m[ixlKey(s)] = j; }); return m; });
  const byCls = {}; students.forEach(o => { if (cls && o.cls !== cls) return; if (/^9-/.test(o.cls || '')) return; (byCls[o.cls || '반 미지정'] = byCls[o.cls || '반 미지정'] || []).push(o); });
  const out = [];
  for (const cn in byCls) {
    const xs = byCls[cn];
    data.grids.forEach((g, gi) => {
      const subj = g.subject === 'Math' ? '수학' : g.subject === 'ELA' ? '영어' : g.subject === 'Science' ? '과학' : g.subject === 'Social Studies' ? '사회' : g.subject;
      const cats = {};
      g.skills.forEach(sk => {
        xs.forEach(o => { const j = gridIdx[gi][o.key]; if (j === undefined) return; const v = sk.sc[j]; if (v === null || v >= 80) return;
          const c = cats[sk.cat] = cats[sk.cat] || { kids: {}, skills: {} };
          (c.kids[o.key] = c.kids[o.key] || { key: o.key, name: o.name, sk: [] }).sk.push({ code: sk.code, id: sk.id, name: sk.name, sc: v });
          (c.skills[sk.id] = c.skills[sk.id] || { code: sk.code, id: sk.id, name: sk.name, n: 0 }).n++; });
      });
      for (const cat in cats) {
        const kids = Object.values(cats[cat].kids); if (kids.length < min) continue;
        out.push({ cls: cn, subj, grade: g.grade, cat, n: kids.length, kids: kids.sort((a, b) => b.sk.length - a.sk.length), skills: Object.values(cats[cat].skills).sort((a, b) => b.n - a.n) });
      }
    });
  }
  return out.sort((a, b) => b.n - a.n || b.skills[0].n - a.skills[0].n);
}

const API = { stuckTopics, parseCharts, mergeGrid, parseGrids, gradeWord, parseCSV, detectText, detectCSV, parseUsage, mergeUsage, parseChart, parseGrid, parseDiag, analyze, ixlKey, fileDate, lvName, med, tierOf, subjOf };
if (typeof module !== 'undefined') module.exports = API; else G.IXLE = API;
})(this);
