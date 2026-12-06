/* 영한 전환 엔진 — 홈페이지·앱 공통 (tools/i18n/engine.js)
 * 모드: 'ko' 한국어만 / 'both' 한+EN 병기(기본) / 'en' 영어만
 * 사전: window.I18N_DICT = { "한국어 문구": "English" }  — 숫자는 {n} 으로 적으면 자동 대입
 * 번역하지 않을 곳: data-noi18n 속성 (학생 이름 목록 등)
 * 이 파일을 고친 뒤: python3 tools/i18n/build_i18n.py  → reg/I18n.html, ourkid, 홈페이지에 반영
 */
(function () {
  if (window.__I18N_ON) return; window.__I18N_ON = true;
  var DICT = window.I18N_DICT || {};
  var HANGUL = /[가-힣]/;
  // 2026-10-14 원장님: 강사 화면은 병기 대신 한국어 ⇄ 영어 전환 (병기는 자리를 너무 차지함) — <html data-lang-pair> (Config.html 이 강사 로그인일 때 붙임)
  var PAIR = document.documentElement.hasAttribute('data-lang-pair');
  var KEY = PAIR ? 'uq_lang_staff' : 'uq_lang';
  var norm = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };

  /* 사전 정리: 숫자 자리표시 사전 따로 */
  var EXACT = {}, NUM = {};
  Object.keys(DICT).forEach(function (k) {
    var nk = norm(k), v = DICT[k];
    if (!v) return;
    if (nk.indexOf('{n}') >= 0) NUM[nk] = v; else EXACT[nk] = v;
  });
  var NUMRE = /\d+(?:[.,]\d+)*/g;

  function tr(text) {
    var t = norm(text);
    if (!t || !HANGUL.test(t)) return null;
    if (EXACT[t]) return EXACT[t];
    var nums = t.match(NUMRE);
    if (nums) {
      var k = t.replace(NUMRE, '{n}');
      if (NUM[k]) { var i = 0; return NUM[k].replace(/\{n\}/g, function () { return nums[i++] || ''; }); }
    }
    // 앞뒤 기호·이모지를 떼고 다시
    var m = t.match(/^([^가-힣A-Za-z0-9(]*)(.*?)([^가-힣A-Za-z0-9)?!.]*)$/);
    if (m && (m[1] || m[3]) && m[2] !== t) { var core = tr(m[2]); if (core) return m[1] + core + m[3]; }
    // " · " 로 나뉜 목록은 조각별로
    var seps = [' · ', '·', ' / ', ' | ', ', '];
    for (var s = 0; s < seps.length; s++) {
      if (t.indexOf(seps[s]) > 0) {
        var parts = t.split(seps[s]), out = [];
        for (var p = 0; p < parts.length; p++) {
          var pp = norm(parts[p]);
          if (!HANGUL.test(pp)) { out.push(pp); continue; }
          var x = tr(pp); if (!x) { out = null; break; } out.push(x);
        }
        if (out) return out.join(seps[s].trim() === '·' ? ' · ' : seps[s]);
      }
    }
    return null;
  }

  // 2026-10-06 엠베스트 학생·학부모 화면 = 한국어만 (Config.html 이 window.I18N_OFF 를 정함) — 전환 버튼·번역 모두 끔
  if (window.I18N_OFF) {
    window.I18N = { t: function (s) { return s; }, set: function () {}, mode: 'ko' };
    document.documentElement.setAttribute('data-lang', 'ko');
    var offCss = document.createElement('style'); offCss.textContent = '.en-only,.i18n-en,.nav-en{display:none!important}'; document.head.appendChild(offCss);
    return;
  }
  // 2026-10-11 홈페이지는 한국어만이 기본(<html data-lang-default="ko">) — 영어는 [한⇄] 단추로. 앱 화면은 그대로 한+EN
  var DEF = PAIR ? 'ko' : (document.documentElement.getAttribute('data-lang-default') || 'both');
  var mode = DEF;
  try { mode = localStorage.getItem(KEY) || DEF; } catch (e) {}
  var qs = (location.search.match(/[?&]lang=(ko|en|both)/) || [])[1];
  if (qs) mode = qs;
  if (PAIR && mode === 'both') mode = 'ko';

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, OPTION: 0 };
  var ORIG = new WeakMap();   // 텍스트 노드 → 원래 한국어
  var ADDED = new WeakMap();  // 텍스트 노드 → 붙인 영어 span
  var BLOCK_PARENT = /^(H1|H2|H3|H4|BUTTON|A|LABEL|TH|LI)$/;

  function skipNode(el) {
    for (var e = el; e && e !== document.body; e = e.parentNode) {
      if (e.nodeType === 1 && (SKIP[e.tagName] || e.hasAttribute('data-noi18n') || e.classList.contains('i18n-en') || e.isContentEditable)) return true;
    }
    return false;
  }
  var LEAD = /^[^가-힣A-Za-z0-9]+/;
  // 병기할 때는 앞의 이모지·기호를 영어 쪽에서 한 번 더 쓰지 않음
  function trimLead(ko, en) { var a = (ko.match(LEAD) || [''])[0].trim(), b = (en.match(LEAD) || [''])[0].trim(); return a && a === b ? en.replace(LEAD, '') : en; }

  function addSpan(host, after, en, key) {
    var span = ADDED.get(key);
    if (!span) { span = document.createElement('span'); span.className = 'i18n-en'; ADDED.set(key, span); }
    span.textContent = en;
    if (after) { if (span.previousSibling !== after || span.parentNode !== host) host.insertBefore(span, after.nextSibling); }
    else if (span.parentNode !== host || host.lastChild !== span) host.appendChild(span);
  }
  function dropSpan(key) { var sp = ADDED.get(key); if (sp && sp.parentNode) sp.parentNode.removeChild(sp); }

  /* 1) 글자 모양만 다른 조각(<b>, <span> 등)으로 나뉜 한 문장은 요소 단위로 번역 */
  var INLINE = /^(SPAN|B|STRONG|EM|I|SMALL|U|MARK|SUB|SUP|BR)$/;
  var ELORIG = new WeakMap();
  function leafy(el) {
    var kids = el.childNodes, texts = 0, inl = 0;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.nodeType === 3) { if (k.nodeValue.trim()) texts++; continue; }
      if (k.nodeType !== 1) continue;
      if (k.classList.contains('i18n-en')) continue;
      if (!INLINE.test(k.tagName)) return false;
      for (var j = 0; j < k.childNodes.length; j++) if (k.childNodes[j].nodeType !== 3) return false;
      inl++;
    }
    return inl > 0 && texts > 0 && texts + inl > 1;   // 문장 속에 굵은 글씨 등이 섞인 경우만
  }
  function fullText(el) {
    var t = '';
    el.childNodes.forEach(function (k) { if (k.nodeType === 3) t += k.nodeValue; else if (k.nodeType === 1 && !k.classList.contains('i18n-en')) t += (k.tagName === 'BR' ? ' ' : k.textContent); });
    return t;
  }
  function doElement(el) {
    var had = el.hasAttribute('data-i18n-el');
    if (ELORIG.has(el)) {                          // 영어로 바꿔 둔 요소
      if (mode === 'en') return true;
      el.innerHTML = ELORIG.get(el); ELORIG.delete(el);
    }
    if (!leafy(el)) { if (had) { el.removeAttribute('data-i18n-el'); dropSpan(el); } return false; }
    var ko = fullText(el); if (!HANGUL.test(ko)) return false;
    var en = tr(ko);
    if (!en) { if (had) { el.removeAttribute('data-i18n-el'); dropSpan(el); } return false; }
    el.setAttribute('data-i18n-el', '');
    el.querySelectorAll('.i18n-en').forEach(function (x) { if (x !== ADDED.get(el)) x.parentNode.removeChild(x); });
    if (mode === 'en') { ELORIG.set(el, el.innerHTML); el.textContent = en; }
    else if (mode === 'both') addSpan(el, null, trimLead(ko, en), el);
    else dropSpan(el);
    return true;
  }

  /* 2) 글자 조각 하나씩 */
  function doText(node) {
    var parent = node.parentNode; if (!parent || skipNode(parent)) return;
    if (parent.closest && parent.closest('[data-i18n-el]')) return;
    var ko = ORIG.has(node) ? ORIG.get(node) : node.nodeValue;
    if (!HANGUL.test(ko)) return;
    var en = tr(ko);
    if (!en) { dropSpan(node); return; }
    if (mode === 'en') {
      if (!ORIG.has(node)) ORIG.set(node, ko);
      if (node.nodeValue !== en) node.nodeValue = en;
      dropSpan(node);
    } else {
      if (ORIG.has(node)) { node.nodeValue = ORIG.get(node); ORIG.delete(node); }
      if (mode === 'both') addSpan(parent, node, trimLead(ko, en), node); else dropSpan(node);
    }
  }

  function doAttrs(el) {
    ['placeholder', 'title', 'aria-label'].forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var store = 'data-ko-' + a;
      var ko = el.getAttribute(store) || el.getAttribute(a);
      if (!HANGUL.test(ko)) return;
      var en = tr(ko); if (!en) return;
      el.setAttribute(store, ko);
      el.setAttribute(a, mode === 'en' ? en : mode === 'both' ? ko + ' / ' + trimLead(ko, en) : ko);
    });
    if ((el.tagName === 'INPUT') && /^(button|submit)$/i.test(el.type) && el.value) {
      var ko2 = el.getAttribute('data-ko-value') || el.value, en2 = tr(ko2);
      if (en2) { el.setAttribute('data-ko-value', ko2); el.value = mode === 'en' ? en2 : mode === 'both' ? ko2 + ' ' + trimLead(ko2, en2) : ko2; }
    }
  }

  var busy = false, OBS = null;
  function walk(root) {
    if (!root || busy) return;
    busy = true;
    try {
      if (root.nodeType === 3) { root = root.parentNode; if (!root) return; }
      if (root.nodeType !== 1 || skipNode(root)) return;
      var els = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
      var done = [];
      els.forEach(function (el) {
        if (el.classList.contains('i18n-en') || skipNode(el)) return;
        for (var i = 0; i < done.length; i++) if (done[i].contains(el) && done[i] !== el) return;
        doAttrs(el);
        if (doElement(el)) { done.push(el); return; }
        el.childNodes.forEach(function (k) { if (k.nodeType === 3) doText(k); });
      });
    } finally { busy = false; if (OBS) OBS.takeRecords(); }   // 내가 바꾼 변화는 다시 처리하지 않음
  }

  /* 전환 버튼 */
  function ui() {
    if (document.getElementById('i18n-switch')) return;
    var box = document.createElement('div');
    box.id = 'i18n-switch'; box.setAttribute('data-noi18n', '');
    box.innerHTML = '<button type="button" title="언어 바꾸기 · Change language"></button>';
    var NEXT = PAIR ? { ko: 'en', en: 'ko', both: 'en' } : { both: 'en', en: 'ko', ko: 'both' };
    box.addEventListener('click', function () { setMode(NEXT[mode] || 'both'); });
    document.body.appendChild(box);
    paintUi();
  }
  function paintUi() {
    var b = document.querySelector('#i18n-switch button');
    if (b) b.innerHTML = PAIR ? (mode === 'en' ? '<b>EN</b><i>→ 한국어</i>' : '<b>한</b><i>→ English</i>') : { both: '<b>한</b>+<b>EN</b>', en: '<b>EN</b>', ko: '<b>한</b>' }[mode] + '<i>⇄</i>';
    document.documentElement.setAttribute('data-lang', mode);
    document.documentElement.lang = mode === 'en' ? 'en' : 'ko';
  }
  function setMode(m) {
    mode = m; try { localStorage.setItem(KEY, m); } catch (e) {}
    paintUi(); walk(document.body);
  }
  window.I18N = { t: function (s) { return tr(s) || s; }, set: setMode, get mode() { return mode; } };

  var css = document.createElement('style');
  css.textContent =
    '.i18n-en{font-size:.78em;font-weight:500;opacity:.7;margin-left:.4em;letter-spacing:0;font-family:inherit;}' +
    '.i18n-en.blk,h1>.i18n-en,h2>.i18n-en,h3>.i18n-en{display:block;margin:.15em 0 0;font-size:.62em;}' +
    '[data-lang="ko"] .en-only,[data-lang="en"] .ko-only{display:none!important}' +
    (PAIR ? '[data-lang="ko"] .nav-en,[data-lang="ko"] .bi-en{display:none!important}' : '') +
    '#i18n-switch{position:fixed;left:10px;bottom:10px;z-index:9999;opacity:.9;}' +
    '#i18n-switch button{border:1px solid rgba(184,147,74,.7);background:rgba(74,52,38,.92);color:#F5EFE2;padding:6px 10px;border-radius:999px;cursor:pointer;' +
    'font:600 11.5px/1 system-ui,sans-serif;box-shadow:0 6px 16px -8px rgba(0,0,0,.5);display:flex;gap:4px;align-items:center;}' +
    '#i18n-switch b{font-weight:700;color:#E9D3A0;} #i18n-switch i{font-style:normal;opacity:.7;margin-left:2px;}' +
    '@media print{#i18n-switch{display:none}} body{padding-bottom:44px;}';
  document.head.appendChild(css);

  function start() {
    ui(); walk(document.body);
    OBS = new MutationObserver(function (ms) {
      if (busy) return;
      var roots = [];
      ms.forEach(function (m) {
        var t = m.type === 'characterData' ? m.target.parentNode : m.target;
        if (m.type === 'characterData') ORIG.delete(m.target);
        if (t && t.nodeType === 1 && ELORIG.has(t)) ELORIG.delete(t);   // 앱이 내용을 새로 그림
        if (t && roots.indexOf(t) < 0) roots.push(t);
      });
      roots.forEach(walk);
    }); OBS.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
