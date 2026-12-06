// 데이터 업로드 페이지(reg/Growthlog Upload Page.html)의 IXL 파서를 그대로 떼어 옴 — 두 곳의 저장 모양이 절대 달라지지 않게 (빌드할 때마다 새로)
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../../reg/Growthlog Upload Page.html');
const FUNCS = ['todayISO', 'extractDateFromFilename', 'isTestAccount', 'parseIxlScoreGrid', 'ixlFileLevel', 'ixlFileSubject', 'ixlCompletionRecords', 'ixlRowGrade', 'parseIxlUsage', 'parseIxlQuickview', 'parseIxlDiagnostic', 'pdfItemsToText_'];
const VARS = ['TEST_ACCOUNT_PATTERNS', 'IXL_FILE_SUBJECT', 'USAGE_MON', 'DIAG_COL'];
function block(s, start) {   // start = 여는 위치부터 짝 맞는 } 까지 (문자열·정규식·주석 안 괄호 건너뜀)
  let i = start, d = 0, q = null, seen = false;
  for (; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && n === '/') { i = s.indexOf('\n', i); continue; }
    if (c === '/' && n === '*') { i = s.indexOf('*/', i) + 1; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '/' && /[=(,:!&|?{};\n]\s*$/.test(s.slice(Math.max(0, i - 20), i))) { i++; while (i < s.length && s[i] !== '/') { if (s[i] === '\\') i++; else if (s[i] === '[') { while (s[i] !== ']') { if (s[i] === '\\') i++; i++; } } i++; } continue; }
    if (c === '{' || c === '[' || c === '(') { d++; seen = true; }
    if (c === '}' || c === ']' || c === ')') { d--; if (seen && d === 0) return i + 1; }
  }
  throw new Error('짝 안 맞음');
}
module.exports = function () {
  const s = fs.readFileSync(SRC, 'utf8'); const parts = [];
  for (const v of VARS) { const i = s.search(new RegExp('\\bvar ' + v + '\\s*=')); if (i < 0) throw new Error('없음: ' + v); const j = block(s, s.indexOf('=', i)); parts.push(s.slice(i, j) + ';'); }
  for (const f of FUNCS) { const i = s.search(new RegExp('\\bfunction ' + f + '\\s*\\(')); if (i < 0) throw new Error('없음: ' + f); const b = s.indexOf('{', s.indexOf(')', i)); parts.push(s.slice(i, block(s, b))); }
  return '/* 데이터 업로드 페이지 IXL 파서 (빌드 때 자동으로 떼어 옴 — 고칠 곳은 reg/Growthlog Upload Page.html) */\nconst LEGACY = (function () {\n' + parts.join('\n') +
    '\nreturn { parseIxlScoreGrid: parseIxlScoreGrid, parseIxlUsage: parseIxlUsage, parseIxlQuickview: parseIxlQuickview, parseIxlDiagnostic: parseIxlDiagnostic, pdfItemsToText_: pdfItemsToText_ };\n})();\n';
};
if (require.main === module) { const t = module.exports(); fs.writeFileSync('/tmp/legacy_test.js', t + '\nmodule.exports=LEGACY;'); console.log('ok', t.length); }
