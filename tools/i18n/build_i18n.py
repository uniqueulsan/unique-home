"""
영한 사전 + 엔진 → 각 배포 위치로 복사
  python3 tools/i18n/build_i18n.py
- reg/I18n.html            : 앱(REG) 11개 화면 공통 (Config.html 이 불러옴)
- ourkid/Portal Form.html  : <!--I18N-START--> ~ <!--I18N-END--> 사이에 직접 삽입
- 홈페이지는 home/build.mjs 가 배포할 때 tools/i18n 의 파일을 직접 읽음
사전: tools/i18n/dict-app.json (앱)  ·  home/src/i18n-en.json (홈페이지 전용)
"""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
I = ROOT / 'tools' / 'i18n'
engine = (I / 'engine.js').read_text(encoding='utf-8')
app = json.loads((I / 'dict-app.json').read_text(encoding='utf-8'))
def block(d):
    js = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return '<script>window.I18N_DICT=' + js + ';</script>\n<script>\n' + engine + '\n</script>\n'

(ROOT / 'reg' / 'I18n.html').write_text(
    '<!-- I18n.html — 자동 생성 파일 (직접 고치지 말 것): python3 tools/i18n/build_i18n.py -->\n' + block(app), encoding='utf-8')

# Config 를 쓰지 않는 화면(우리 아이 공간, 유니크 통합 입력)은 파일 안에 직접 삽입
body = '<!--I18N-START-->\n' + block(app) + '<!--I18N-END-->'
for p in [ROOT / 'ourkid' / 'Portal Form.html', ROOT / 'reg' / 'Form.html']:
    s = p.read_text(encoding='utf-8')
    if '<!--I18N-START-->' in s:
        s = re.sub(r'<!--I18N-START-->[\s\S]*?<!--I18N-END-->', lambda m: body, s)
    else:
        i = s.rindex('</body>'); s = s[:i] + body + '\n' + s[i:]
    p.write_text(s, encoding='utf-8')
print('✔ reg/I18n.html', len(app), '문구 · ourkid · Form 삽입 완료')

# 2026-10-06 앱 화면은 홈페이지에 둔 파일을 불러옴 → 같이 다시 만듦
import runpy; runpy.run_path(str(ROOT / 'tools' / 'app_assets' / 'build_assets.py'), run_name='__main__')
