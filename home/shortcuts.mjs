// 바로가기 · QR (2026-10-02) — 원본 shared/shortcuts.json
//  /go/<id>.html        : QR이 가리키는 짧은 주소. 열면 실제 화면으로 바로 이동.
//                         ?stay=1 이면 이동하지 않고 '홈 화면에 추가' 안내(앱처럼 설치) — 설치된 앱은 열 때마다 실제 화면으로.
//  /go/<id>.webmanifest : 바로가기마다 따로 이름·아이콘(home/static/sc)
//  /qr.html             : QR 모음 · 인쇄 (학생 · 학부모 · 강사 · 공개)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const qrcode = require('./vendor/qrcode.js');   // MIT · Kazuhiko Arase

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function qrSvg(text, px) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 2, N = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="${N}" height="${N}" fill="#fff"/><path d="${d}" fill="#1E2433"/></svg>`;
}

const THEME = { 'u-student': '#4A3426', 'u-teacher': '#4A3426', 'u-passport': '#4A3426', teacher: '#4A3426', 'u-parent': '#4A3426', 'm-student': '#4A3426', 'm-teacher': '#4A3426', 'm-parent': '#4A3426', both: '#4A3426', talkcare: '#17694F' };

export function buildShortcuts(ROOT, OUT) {
  const SC = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'shared', 'shortcuts.json'), 'utf8'));
  const resolve = t => t.replace('{EXEC}', SC.exec).replace('{BASE}', SC.base).replace(/\{LINK:(\w+)\}/g, (_, k) => SC.links[k] || '');
  const GO = path.join(OUT, 'go');
  fs.mkdirSync(GO, { recursive: true });
  const seen = new Set();
  for (const it of SC.items) {
    if (seen.has(it.id)) throw new Error('바로가기 id 중복: ' + it.id);
    seen.add(it.id);
    it.url = resolve(it.to);
    it.short_url = `${SC.base}/go/${it.id}`;
    const th = THEME[it.icon] || '#4A3426';
    fs.writeFileSync(path.join(GO, it.id + '.webmanifest'), JSON.stringify({
      id: `/go/${it.id}`, name: it.title, short_name: it.short || it.title, lang: 'ko',
      start_url: `/go/${it.id}`, scope: `/go/${it.id}`, display: 'minimal-ui',
      background_color: '#FAF8F2', theme_color: th,
      icons: [
        { src: `/sc/${it.icon}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `/sc/${it.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: `/sc/${it.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
    }, null, 1));
    fs.writeFileSync(path.join(GO, it.id + '.html'), `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(it.title)}</title><meta name="robots" content="noindex">
<link rel="manifest" href="/go/${it.id}.webmanifest"><link rel="icon" href="/sc/${it.icon}-192.png"><link rel="apple-touch-icon" href="/sc/${it.icon}-192.png">
<meta name="apple-mobile-web-app-title" content="${esc(it.short || it.title)}"><meta name="theme-color" content="${th}">
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FAF7F1;color:#2B1F17;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;padding:20px;box-sizing:border-box}
.c{max-width:380px;width:100%;background:#fff;border:1px solid #E9E0D3;border-radius:18px;padding:26px 22px;text-align:center}
.c img{width:96px;height:96px;border-radius:22px;display:block;margin:0 auto 14px}
h1{font-size:21px;margin:0 0 6px} p{margin:0 0 16px;color:#6B5A4D;font-size:14.5px;line-height:1.55}
a.go{display:block;background:${th};color:#fff;text-decoration:none;font-weight:800;font-size:17px;padding:14px;border-radius:12px}
.how{display:none;text-align:left;background:#FAF7F1;border-radius:12px;padding:12px 14px;margin-top:14px;font-size:14px;line-height:1.7}
.how b{color:${th}} #inst{display:none;margin-top:10px;width:100%;padding:13px;border-radius:12px;border:2px solid ${th};background:#fff;color:${th};font-weight:800;font-size:16px}
.stay .how{display:block}
</style></head>
<body><div class="c"><img src="/sc/${it.icon}-192.png" alt=""><h1>${esc(it.title)}</h1><p>${esc(it.desc || '')}</p>
<a class="go" id="go" href="${esc(it.url)}">열기</a>
<button id="inst">📲 홈 화면에 앱으로 설치</button>
<div class="how"><b>홈 화면에 아이콘 만들기</b><br>· 안드로이드(크롬/삼성 인터넷): 오른쪽 위 <b>⋮</b> 또는 <b>≡</b> → <b>홈 화면에 추가</b> (또는 앱 설치)<br>· 아이폰(사파리): 아래 <b>공유 □↑</b> → <b>홈 화면에 추가</b><br>· 다음부터는 아이콘을 누르면 바로 열려요.</div>
</div>
<script>
var T = ${JSON.stringify(it.url)};
var stay = /[?&]stay=1/.test(location.search);
// 2026-12-02 주소 뒤 값(?k=열쇠 등)은 실제 화면으로 그대로 넘김 — 상담 예약 링크 /go/u-book?k=…
var fw = location.search.replace(/^\\?/, '').split('&').filter(function(p){ return p && !/^stay=/.test(p); }).join('&');
if (fw) { T += (T.indexOf('?') >= 0 ? '&' : '?') + fw; document.getElementById('go').href = T; }
if (stay) document.body.classList.add('stay');
else setTimeout(function(){ location.replace(T); }, 250);
var dp = null;
window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); dp = e; if (stay) document.getElementById('inst').style.display = 'block'; });
document.getElementById('inst').addEventListener('click', function(){ if (dp) { dp.prompt(); dp = null; this.style.display = 'none'; } });
</script></body></html>`);
  }
  // ── QR 모음 ──
  const groups = SC.groups.map(g => {
    const items = SC.items.filter(i => i.group === g.key);
    if (!items.length) return '';
    return `<section class="g" data-g="${g.key}"><h2>${esc(g.name)} <small>${esc(g.en)}</small></h2><p class="gd">${esc(g.desc)}</p><div class="grid">${items.map(it => `
<label class="card${it.app ? ' app' : ''}"><input type="checkbox" class="pick" checked>
  <div class="top"><img src="/sc/${it.icon}-192.png" alt=""><div><b>${esc(it.title)}</b>${it.app ? '<span class="ap">앱</span>' : ''}<small>${esc(it.en || '')}</small></div></div>
  <div class="qr">${qrSvg(it.short_url, 170)}</div>
  <div class="d">${esc(it.desc || '')}</div>
  <div class="u">${esc(it.short_url.replace(/^https?:\/\//, ''))}</div>
  <div class="lk"><a href="/go/${it.id}" target="_blank">열기</a><a href="${it.group === 'apps' ? esc(it.url) : '/go/' + it.id + '?stay=1'}" target="_blank">설치 안내</a><button type="button" class="cp" data-u="${esc(it.short_url)}">주소 복사</button></div>
</label>`).join('')}</div></section>`;
  }).join('');
  fs.writeFileSync(path.join(OUT, 'qr.html'), `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>바로가기 · QR 모음</title><meta name="robots" content="noindex"><link rel="icon" href="favicon.ico">
<style>
:root{--ink:#2B1F17;--sub:#6B5A4D;--line:#E9E0D3;--u:#4A3426;--m:#2C7A5E;--gold:#B8934A}
*{box-sizing:border-box} body{margin:0;background:#FAF7F1;color:var(--ink);font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
header{background:var(--u);color:#fff;padding:20px 22px;border-bottom:4px solid var(--gold)} header h1{margin:0;font-size:21px} header p{margin:4px 0 0;font-size:13.5px;opacity:.85}
.bar{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--line);padding:10px 22px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.bar button,.bar select{font:inherit;font-size:14px;font-weight:700;padding:8px 13px;border-radius:9px;border:1.5px solid var(--u);background:#fff;color:var(--u);cursor:pointer}
.bar button.pr{background:var(--u);color:#fff} .bar .n{font-size:13px;color:var(--sub);margin-left:auto}
main{max-width:1240px;margin:0 auto;padding:16px 22px 60px}
.g h2{font-size:19px;margin:26px 0 2px} .g h2 small{font-size:13px;color:var(--sub);font-weight:600} .gd{margin:0 0 12px;color:var(--sub);font-size:13.5px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.card{position:relative;display:block;background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;cursor:default}
.card.app{border:2px solid var(--gold)}
.pick{position:absolute;top:12px;right:12px;width:20px;height:20px;accent-color:var(--u)}
.top{display:flex;gap:10px;align-items:center;padding-right:26px} .top img{width:44px;height:44px;border-radius:11px;flex:0 0 auto}
.top b{font-size:15.5px;display:block;line-height:1.3} .top small{font-size:12px;color:var(--sub)}
.ap{display:inline-block;margin-left:5px;font-size:11px;font-weight:800;color:#6B5A3A;background:#F4EAD2;border-radius:5px;padding:1px 6px;vertical-align:2px}
.qr{display:flex;justify-content:center;margin:10px 0 6px} .qr svg{width:170px;height:170px}
.d{font-size:13px;color:#33302A;line-height:1.5;min-height:39px} .u{font-size:12px;color:var(--sub);margin-top:4px;word-break:break-all;font-family:ui-monospace,Menlo,monospace}
.lk{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap} .lk a,.lk button{font:inherit;font-size:12.5px;font-weight:700;padding:5px 9px;border-radius:7px;border:1px solid var(--line);background:#FBF8F2;color:var(--ink);text-decoration:none;cursor:pointer}
.card.off{opacity:.45}
@media print{
  header,.bar,.lk,.pick,.gd{display:none!important} body{background:#fff} main{padding:0;max-width:none}
  .card.off{display:none} .g:not(:has(.card:not(.off))){display:none}
  .g h2{font-size:14pt;margin:4mm 0 2mm} .grid{grid-template-columns:repeat(3,1fr);gap:4mm}
  body.big .grid{grid-template-columns:repeat(2,1fr)} body.big .qr svg{width:62mm;height:62mm}
  .card{break-inside:avoid;border:1px solid #bbb;border-radius:4mm;padding:4mm} .qr svg{width:44mm;height:44mm}
  .top b{font-size:13pt} .d{font-size:9.5pt;min-height:0} .u{font-size:8.5pt}
  @page{size:A4;margin:10mm}
}
</style></head><body>
<header><h1>바로가기 · QR 모음</h1><p>QR은 짧은 주소(/go/…)를 가리켜요. 실제 화면 주소가 바뀌어도 인쇄한 QR은 그대로 쓸 수 있어요. 금테 카드 = 홈 화면에 앱처럼 설치하기 좋은 것.</p></header>
<div class="bar"><select id="grp"><option value="">전체</option>${SC.groups.map(g => `<option value="${g.key}">${esc(g.name)}</option>`).join('')}</select>
<button type="button" id="all">모두 선택</button><button type="button" id="none">모두 해제</button><button type="button" id="apps">앱만 선택</button>
<select id="size"><option value="">인쇄: 한 줄 3개</option><option value="big">인쇄: 크게(한 줄 2개)</option></select>
<button type="button" class="pr" id="print">🖨 선택한 것 인쇄</button><span class="n" id="n"></span></div>
<main>${groups}</main>
<script>
var cards=[].slice.call(document.querySelectorAll('.card'));
function sync(){ var k=0; cards.forEach(function(c){ var on=c.querySelector('.pick').checked && !c.closest('.g').hidden; c.classList.toggle('off',!on); if(on)k++; }); document.getElementById('n').textContent='인쇄할 카드 '+k+'장'; }
cards.forEach(function(c){ c.querySelector('.pick').addEventListener('change',sync); });
document.getElementById('all').onclick=function(){ cards.forEach(function(c){ c.querySelector('.pick').checked=true; }); sync(); };
document.getElementById('none').onclick=function(){ cards.forEach(function(c){ c.querySelector('.pick').checked=false; }); sync(); };
document.getElementById('apps').onclick=function(){ cards.forEach(function(c){ c.querySelector('.pick').checked=c.classList.contains('app'); }); sync(); };
document.getElementById('grp').onchange=function(){ var v=this.value; [].forEach.call(document.querySelectorAll('.g'),function(g){ g.hidden=!!v && g.dataset.g!==v; }); sync(); };
document.getElementById('size').onchange=function(){ document.body.classList.toggle('big',this.value==='big'); };
document.getElementById('print').onclick=function(){ window.print(); };
[].forEach.call(document.querySelectorAll('.cp'),function(b){ b.onclick=function(e){ e.preventDefault(); var u=b.dataset.u; (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){ b.textContent='복사됨 ✓'; setTimeout(function(){ b.textContent='주소 복사'; },1500); }).catch(function(){ prompt('주소를 복사하세요', u); }); }; });
sync();
</script></body></html>`);
  return SC.items;
}
