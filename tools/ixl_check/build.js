// IXL 점검 앱 만들기 — node tools/ixl_check/build.js
//  → home/ixl-app/index.html (공개 판: 학생 이름·예시 자료 없음) · deploy-home.yml 이 https://ixl.unique-home.pages.dev/ 로 배포
//  원본: trend.js(📈 추이·할 일 계산) · ixl100.js(🖨 IXL 100 규칙) · glsummary.js(그로스로그 IXL 상세 진도 요약) · legacy_extract.js(데이터 업로드 페이지의 IXL 파서를 빌드 때 떼어 옴) · engine.js(파일 읽기·분석) · ui_head.html(모양) · ui_body.html(화면) · preset.js(유니크 반·시간표 기본값)
const fs = require('fs'), path = require('path'); const D = __dirname;
const js = s => JSON.stringify(s).replace(/<\//g, '<\\/');
const P = require('./preset.js');
let head = fs.readFileSync(path.join(D, 'ui_head.html'), 'utf8').replace('<title>IXL 점검</title>', '<title>IXL 점검</title>\n<meta name="robots" content="noindex,nofollow">');
let body = fs.readFileSync(path.join(D, 'ui_body.html'), 'utf8')
  .replace('__ENGINE__', () => fs.readFileSync(path.join(D, 'engine.js'), 'utf8') + '\n' + fs.readFileSync(path.join(D, 'ixl100.js'), 'utf8') + '\n' + fs.readFileSync(path.join(D, 'glsummary.js'), 'utf8') + '\n' + fs.readFileSync(path.join(D, 'trend.js'), 'utf8') + '\n' + require('./legacy_extract.js')())
  .replace('__PRESET__', () => js(P)).replace('__DEMO__', 'null');
const out = path.join(D, '../../home/ixl-app'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + head.replace('</style>', '</style>\n</head><body>') + body + '\n</body></html>\n');
console.log('home/ixl-app/index.html', fs.statSync(path.join(out, 'index.html')).size);
