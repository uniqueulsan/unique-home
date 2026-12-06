"""
앱 화면에서 아직 영어 사전에 없는 한국어 문구를 찾아 목록으로 저장
  python3 tools/i18n/extract_missing.py   → tools/i18n/missing.json
그 목록을 번역해서 dict-app.json 에 추가 → python3 tools/i18n/build_i18n.py
(Claude 에게 "영어 사전 갱신해줘" 라고 하면 이 과정을 대신 합니다)
"""
import re, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
H = re.compile(r'[가-힣]')
files = [p for p in (ROOT/'reg').glob('*.html') if p.name not in ('Config.html','Theme.html','I18n.html')] + [ROOT/'ourkid'/'Portal Form.html', ROOT/'reg'/'GATE_Code.gs', ROOT/'reg'/'CARD_Functions.gs']
d = json.loads((ROOT/'tools'/'i18n'/'dict-app.json').read_text(encoding='utf-8'))
found = set()
def add(s):
    s = re.sub(r'\s+', ' ', s).strip(" \t·:,|—-/.")
    if not s or not H.search(s) or len(s) > 160: return
    if re.search(r'[=;{}<>]|\w+\.\w+\(', s): return
    found.add(re.sub(r'\d+(?:[.,]\d+)*', '{n}', s))
for f in files:
    t = f.read_text(encoding='utf-8')
    if 'I18N-START' in t: t = re.sub(r'<!--I18N-START-->[\s\S]*?<!--I18N-END-->', '', t)
    t = re.sub(r'<!--[\s\S]*?-->|/\*[\s\S]*?\*/|<style[\s\S]*?</style>', '', t); t = re.sub(r'(?m)^\s*//.*$', '', t)
    for m in re.finditer(r'>([^<>]+)<', t):
        for part in re.split(r'\$\{[^}]*\}|<\?[\s\S]*?\?>', m.group(1)): add(part)
    for m in re.finditer(r"'((?:[^'\\\n]|\\.){1,300})'|\"((?:[^\"\\\n]|\\.){1,300})\"|`([^`]{1,600})`", t):
        s = m.group(1) or m.group(2) or m.group(3) or ''
        for part in re.split(r"<[^>]+>|\$\{[^}]*\}|\\n|['\"`]\s*\+|\+\s*['\"`]|\|\||\?|:", s): add(re.sub(r"[+()\[\]'\"`]", ' ', part))
    for m in re.finditer(r'(?:placeholder|title|aria-label)="([^"]+)"', t): add(m.group(1))
miss = sorted(k for k in found if k not in d)
(ROOT/'tools'/'i18n'/'missing.json').write_text(json.dumps(miss, ensure_ascii=False, indent=0), encoding='utf-8')
print(f'사전 {len(d)}개 · 화면 문구 {len(found)}개 · 사전에 없는 것 {len(miss)}개 → tools/i18n/missing.json')
