// 홈페이지 빌드: src/site.json + src/posts.json + src/style.css → dist/*.html
// 실행: node home/build.mjs   (GitHub Actions 가 배포 전에 자동 실행)
// 공용 도우미 (shared/kit — 2026-12-07 공통 기능 모듈화)
import { esc } from '../shared/kit/html.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cleanTitle } from './lib.mjs';
import { buildShortcuts } from './shortcuts.mjs';
import { buildTeacherApp } from './tapp.mjs';
import { buildLaunchers } from './launcher.mjs';
import { buildBookApp } from './bookapp.mjs';
import { buildGuides } from './guides.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(SRC, 'site.json'), 'utf8'));
// 학습 사이트 바로가기: 저장소 공용 원본(shared/student-links.json) — 앱 입구와 같은 목록
{ const f = path.join(ROOT, '..', 'shared', 'student-links.json'); if (fs.existsSync(f)) site.studentLinks = JSON.parse(fs.readFileSync(f, 'utf8')); }
const posts = JSON.parse(fs.readFileSync(path.join(SRC, 'posts.json'), 'utf8'));
// 2026-12-22 화면에 보이는 글 제목·요약을 등록 명칭 '엠베스트유곡학원'으로 (posts.json 은 매일 네이버 제목으로 다시 쓰이므로 여기서 고침)
const officialName = s => s && s.replace(/엠베스트\s*SE\s*울산유곡점/gi, '엠베스트유곡학원').replace(/엠베스트\s*SE\s*유곡/gi, '엠베스트유곡').replace(/유곡동 엠베스트\s*SE\s*에서/gi, '유곡동 엠베스트유곡학원에서').replace(/전문학원 엠베스트유곡학원/g, '학원 엠베스트유곡학원');
// 홈페이지에서만 다르게 보일 제목 (글 번호 → 제목). 네이버 제목은 블로그에서 따로 고쳐야 함
const TITLE_FIX = {
  '224363064775': '우리 아이의 수학, 어디가 흔들리고 있는지 알고 계신가요? 엠베스트유곡학원 다과목 학습코칭 ① — 초등저학년 편',
  '224363083829': '이해 정도에 맞춘 복습과 보충 — 같은 학년이라도 필요한 공부는 다릅니다 : 엠베스트유곡학원 다과목 학습코칭 ② — 초등고학년 편'
};
const BODY_NAME_FIX = ['223346070104'];   // 본문의 학원 이름도 등록 명칭으로 보일 공개 글
for (const p of posts) { p.title = TITLE_FIX[p.logNo] || officialName(p.title); p.summary = officialName(p.summary); }
// 💬 의견 위젯 (원본 tools/feedback/widget.html → build_feedback.py 가 home/src/feedback.html 로 복사)
const FEEDBACK_WIDGET = fs.existsSync(path.join(SRC, 'feedback.html')) ? fs.readFileSync(path.join(SRC, 'feedback.html'), 'utf8') : '';
// 이모지 → 선 아이콘 (원본 tools/icons → build_icons.py 가 home/src/icons.html 로 복사)
const ICONS_WIDGET = fs.existsSync(path.join(SRC, 'icons.html')) ? fs.readFileSync(path.join(SRC, 'icons.html'), 'utf8') : '';
const CSS_VER = Date.now().toString(36);

/* ───── 작은 도우미 ───── */
const fmtDate = d => (d || '').replace(/-/g, '.');
const bigThumb = u => u.replace(/type=s3\b/, 'type=w466');   // 네이버 작은 썸네일 → 큰 사진
const byDate = (a, b) => (b.date || '').localeCompare(a.date || '');
const gateUrl = (academy, go) => `${site.gate}&academy=${academy}&go=${go}`;
const matchAny = (title, words) => { const t = cleanTitle(title); return words.some(w => new RegExp(w, 'i').test(t)); };
const liveAll = posts.filter(p => !p.soon && !p.hidden);
const live = liveAll.filter(p => p.academy !== 'mbest');          // 유니크 카테고리·검색·통계 (엠베스트 블로그 글은 제외)
const liveM = liveAll.filter(p => p.academy === 'mbest');          // 엠베스트 블로그 글 (엠베스트 페이지에 표시)
const inCat = id => live.filter(p => p.cat === id).sort(byDate);

const ICON = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  app: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h.01M9 15l3-3 2 2 3-4"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10 21h4"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  heart: '<path d="M12 21c-4-2.5-8-5.5-8-10a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 4.5-4 7.5-8 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M3 12h3M18 12h3"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v14M15 6v14"/>',
  star: '<path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  doc: '<path d="M4 19V5a1 1 0 0 1 1-1h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/>',
  list: '<path d="M8 12h8M8 16h5M4 4h16v16H4z"/>',
  flag: '<path d="M4 21V4M4 4h13l-2 4 2 4H4"/>',
  grow: '<path d="M4 20h16M7 16l4-4 3 3 5-6"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.doc}</svg>`;
// 중점 영역 · 성장 지표용 선 아이콘 (키워드 매칭, 없으면 기본 별)
const G = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const GI = {
  book: G('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
  pen: G('<path d="M4 20l1-4L17 4l3 3L8 19z"/><path d="M14.5 6.5l3 3"/>'),
  chat: G('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  abc: G('<path d="M3 17l4-11 4 11M4.5 13h5"/><path d="M14 9h4a2 2 0 0 1 0 4h-4zM14 13h4.5a2 2 0 0 1 0 4H14z" transform="translate(0 -1)"/>'),
  puzzle: G('<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v6H4v-6h2a2 2 0 1 0 0-4H4V6h6z"/>'),
  globe: G('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'),
  calc: G('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M9 12h2M13 12h2M9 16h2M13 16h2"/>'),
  flask: G('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>'),
  exam: G('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>'),
  list: G('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
  clock: G('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
  target: G('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
  compass: G('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  medal: G('<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7.5 21 12 18.5l4.5 2.5L15 13.5"/>'),
  stairs: G('<path d="M3 20h5v-5h5v-5h5V5h3"/>'),
  layers: G('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
  flame: G('<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 2 2-.5-3 0-5 1-8z"/>'),
  check: G('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
  trend: G('<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>'),
  star: G('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
  bell: G('<path d="M18 9a6 6 0 1 0-12 0c0 6-3 8-3 8h18s-3-2-3-8"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  home: G('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
  heart: G('<path d="M12 20c-4-2.5-8-5.5-8-10a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 4.5-4 7.5-8 10z"/>'),
  phone: G('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
  sun: G('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M5 5l1.4 1.4M17.6 17.6L19 19M3 12h2M19 12h2M5 19l1.4-1.4M17.6 6.4L19 5"/>')
};
GI.bus = G('<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 20v-3M16 20v-3"/><circle cx="8" cy="14" r=".8"/><circle cx="16" cy="14" r=".8"/>');
const gIcon = t => {
  const m = [[/reading/i,'book'],[/writing/i,'pen'],[/speaking/i,'chat'],[/vocab/i,'abc'],[/grammar/i,'puzzle'],[/content/i,'globe'],
    [/수학/,'calc'],[/국어/,'book'],[/과학/,'flask'],[/사회/,'globe'],[/시험|성적/,'exam'],[/숙제관리|수행률/,'list'],[/습관/,'clock'],[/자기주도/,'compass'],
    [/IXL/,'medal'],[/Raz|레벨/i,'stairs'],[/Class5|트랙/i,'layers'],[/챌린지/,'flame'],[/달성률/,'target'],[/정답률/,'check'],[/추이/,'trend']].find(([r]) => r.test(t));
  return GI[m ? m[1] : 'star'];
};
const catById = Object.fromEntries(site.categories.map(c => [c.id, c]));
// 글 주제 → 아이콘·이름 (site.json blog.topics, 위에서부터 먼저 맞는 것) · 없으면 카테고리
const TOPICS = (site.blog.topics || []).map(t => ({ ...t, re: new RegExp(t.match.join('|'), 'i') }));
const CAT_GI = { app: 'phone', bell: 'bell', book: 'book', heart: 'heart', sun: 'sun', map: 'layers' };
const topicOf = p => {
  const t = cleanTitle(p.title || '');
  const hit = TOPICS.find(x => x.re.test(t));
  if (hit) return { icon: GI[hit.icon] || GI.star, label: hit.label, en: hit.en };
  const c = catById[p.cat];
  return { icon: GI[CAT_GI[c?.icon]] || GI.star, label: c?.name || '학원 소식', en: c?.en || '' };
};
const acadCls = p => p.academy === 'mbest' ? 'm-vars' : 'u-vars';

/* ───── 공통 조각 ───── */
function head({ title, desc, file, jsonld, theme }) {
  const canon = site.siteUrl + '/' + (file === 'index.html' ? '' : file);
  return `<!DOCTYPE html>
<html lang="ko" data-lang-default="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
${site.seo?.googleVerification ? `<meta name="google-site-verification" content="${esc(site.seo.googleVerification)}">\n` : ''}${site.seo?.naverVerification ? `<meta name="naver-site-verification" content="${esc(site.seo.naverVerification)}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${site.siteUrl}/og-home.jpg?v=1124">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:site_name" content="유니크영어 · 엠베스트유곡">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${theme === 'm' ? '#4A3426' : theme === 'u' ? '#4A3426' : '#4A3426'}">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="유니크·엠베스트">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v=${CSS_VER}">
<script src="i18n.js?v=${CSS_VER}" defer></script>
</head>
<body class="theme-${theme || 'x'}">`;
}

function topbar(active) {
  const nav = site.topNav.map(n =>
    `<a data-noi18n href="${n.href}"${n.href === active ? ' class="on" aria-current="page"' : ''}>${esc(n.label)}${n.en ? `<small class="nav-en">${esc(n.en)}</small>` : ''}</a>`).join('');
  return `<header class="topbar"><div class="in">
  <a class="logo" data-noi18n href="index.html"><img class="lg-mk" src="logo-unique-mark.png" alt="" width="22" height="26"><span class="u">유니크영어</span><span class="dot">·</span><img class="lg-mk" src="logo-mbest-mark.png" alt="" width="25" height="26"><span class="m">엠베스트유곡</span></a>
  <nav class="topnav" aria-label="주요 메뉴">${nav}</nav>
  <button class="btn-search" type="button" data-noi18n data-search-open aria-label="메뉴·글 검색 (단축키 /)"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>검색</span></button>
  <a class="btn-login" data-noi18n href="login.html">로그인 <small>Log in</small></a>
</div></header>`;
}

/* ───── 전화번호 (site.json → contact.phones 가 원본) ───── */
const telHref = t => 'tel:' + t.replace(/\D/g, '');
function phoneList(theme) {            // theme 'u'|'m'|'' — 해당 학원 번호를 먼저, 강조(lead)
  const ph = site.contact.phones || [];
  const mine = a => theme === 'u' ? a === 'unique' : theme === 'm' ? a === 'mbest' : false;
  return [...ph.filter(p => mine(p.academy)), ...ph.filter(p => !mine(p.academy))].map(p => ({ ...p, lead: mine(p.academy) }));
}
function phoneRows(theme, onlyMine) {
  return `<div class="phones" data-noi18n>${phoneList(theme).filter(p => !onlyMine || p.lead).map(p =>
    `<a class="ph ${p.academy === 'mbest' ? 'm-vars' : 'u-vars'}${p.lead ? ' lead' : ''}" href="${telHref(p.tel)}"><span>${esc(p.label)}</span><b>${esc(p.tel)}</b></a>`).join('')}</div>`;
}
/* 2026-10-21 상담 신청 = 네이버 예약 (site.json → contact.booking 이 원본, 원장님이 예약 알림으로 직접 확인) */
function bookRows(theme, onlyMine) {
  const bk = site.contact.booking || [];
  const mine = a => theme === 'u' ? a === 'unique' : theme === 'm' ? a === 'mbest' : true;
  // 2026-10-22 🌱 유니크는 정원 마감 — 신입은 대기 접수(탈리)로 먼저 안내
  const wait = theme !== 'm' ? `<a class="bk u-vars" href="waitlist.html"><span>유니크영어 신입 · 키즈 · 브릿지</span><b>대기 접수하기</b><small>접수 순서대로 연락 →</small></a>` : '';
  return `<div class="books" data-noi18n>${wait}${bk.filter(x => !onlyMine || mine(x.academy)).map(x =>
    `<a class="bk ${x.academy === 'mbest' ? 'm-vars' : 'u-vars'}" href="${x.url}" target="_blank" rel="noopener"><span>${esc(x.label)}</span><b>상담 예약하기</b><small>네이버 예약 →</small></a>`).join('')}</div>`;
}
/* 2026-10-21 학생앱·학부모앱 설치 칸 (site.json → apps 가 원본) */
function appBand(key, compact) {
  const ap = (site.apps || {})[key]; if (!ap) return '';
  const A = key === 'mbest' ? M : U;
  const a = (url, ic, t, d) => `<a class="ap" href="${url}" target="_blank" rel="noopener"><i>${ic}</i><span><b>${t}</b><small>${d}</small></span><em>열기 →</em></a>`;
  return `<section class="app-band ${key === 'mbest' ? 'm-vars' : 'u-vars'}${compact ? ' compact' : ''}" aria-label="앱 설치" data-noi18n>${compact ? '' : `<div class="ab-head"><b>📲 ${esc(A.name)} 앱</b><small>재원생 · 학부모님 전용 — 휴대폰에 설치해 두면 한 번에 열려요</small></div>`}
<div class="ab-row">${a(ap.student, '🎒', '학생앱', key === 'mbest' ? '학습 트래커 · 월간 리포트' : '이번 주 미션 · 학습여권 · 리포트')}${a(ap.parent, '👨‍👩‍👧', '학부모앱', '우리 아이 · 지도 주안점 · 리포트')}</div>
<p class="ab-how">설치: 주소를 연 뒤 <b>⋯</b>(아이폰은 <b>공유</b>) → <b>홈 화면에 추가</b></p></section>`;
}
function phoneHero(theme) {
  const A = theme === 'm' ? M : U;
  return `<section class="phone-hero ${theme === 'm' ? 'm-vars' : 'u-vars'}" aria-label="상담 예약 · 전화"><div class="ph-head"><b>상담 예약 · 전화</b><small>${esc(A.full)}</small></div>${bookRows(theme, true)}${phoneRows(theme, true)}</section>`;
}

/* 2026-10-11 ⑤ 5단계 띠 — 어느 페이지에서나 같은 모양으로 '계획→실행→점검→돌아보기→다음'. 칸을 누르면 학습시스템의 그 단계로 */
const FLOW_GI = { PLAN: 'compass', DO: 'pen', CHECK: 'check', REVIEW: 'trend', NEXT: 'target' };
function flowBand(opts = {}) {
  const big = opts.big, link = k => (opts.self ? '#step-' : 'system.html#step-') + k;
  return `<nav class="fband${big ? ' big' : ''}" aria-label="학습 5단계">${opts.title === false ? '' : `<div class="fb-t"><b>${esc(opts.title || '우리 아이 공부는 이렇게 흘러가요')}</b>${opts.self ? '' : '<a href="system.html">학습시스템 →</a>'}</div>`}<ol>${site.system.steps.map((s, i) =>
    `<li><a href="${link(s.key)}"><i class="gb-ic">${GI[FLOW_GI[s.key]] || GI.star}</i><b>${s.key}</b><span>${esc(s.ko)}</span>${big ? `<small>${esc(s.q)}</small>` : ''}</a></li>`).join('')}</ol></nav>`;
}

function sidenav(active, theme) {
  const items = site.categories.map(c =>
    `<a data-noi18n href="${c.file}"${c.file === active ? ' class="on" aria-current="page"' : ''}>${svg(c.icon)}<span>${esc(c.name)}<small class="nav-en">${esc(c.en || '')}</small></span></a>`).join('');
  return `<aside class="sidenav">
  <div class="brand">${theme === 'm' ? '엠베스트유곡학원<span>울산 유곡동</span>' : theme === 'u' ? '유니크영어학원<span>울산 유곡동 · 1관·2관</span>' : '유니크영어 · 엠베스트유곡<span>울산 유곡동</span>'}</div>
  <nav aria-label="블로그 카테고리">
    <a data-noi18n href="index.html"${active === 'index.html' ? ' class="on"' : ''}>${svg('home')}<span>홈<small class="nav-en">Home</small></span></a>
    <div class="divider"></div>
    ${items}
    <div class="divider"></div>
    <a data-noi18n href="system.html"${active === 'system.html' ? ' class="on"' : ''}>${svg('grow')}<span>학습시스템<small class="nav-en">Learning System</small></span></a>
  </nav>
  <div class="callout">새 글은 블로그에 올리면<span class="num">다음 날 자동 반영</span><a href="${theme === 'm' && site.blog.mbestHome ? site.blog.mbestHome : site.blog.home}" target="_blank" rel="noopener">블로그 전체 보기</a></div>
</aside>`;
}

function contactBox(theme) {
  const c = site.contact;
  const addr = c.campuses.filter(x => !theme || x.academy === (theme === 'm' ? 'mbest' : 'unique')).map(x => `<p><b>${esc(x.name)}</b>${esc(x.addr)}</p>`).join('');
  return `<div class="rail-contact ${theme === 'm' ? 'm-vars' : ''}">
  ${addr}${phoneRows(theme)}
</div>`;
}

const studentLinks = key => `<div class="sl"><span class="sl-h">학습 사이트 바로가기</span><div class="sl-chips" data-noi18n>${((site.studentLinks || {})[key] || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.note || '')}">${esc(l.name)}</a>`).join('')}</div></div>`;
function rail(theme) {
  const series = site.series.map(s => {
    const n = live.filter(p => matchAny(p.title, s.match)).length;
    return `<li><a href="series-${s.id}.html">${esc(s.name)} <span class="n">${n ? n + '편' : '준비 중'}</span></a></li>`;
  }).join('');
  const lk = theme === 'm' ? 'mbest' : theme === 'u' ? 'unique' : null;
  const railLogin = lk ? `<div class="rail-login ${lk === 'mbest' ? 'm-vars' : 'u-vars'}">
  <h4>${esc((lk === 'mbest' ? M : U).name)} 로그인</h4>
  <div class="rail-card rl-card">${site.loginRoles.map(r => { const a = `<a class="rl-role" href="${gateUrl(lk, r.go)}" target="_blank" rel="noopener"><span class="rl-t"><b>${esc(r.label)}</b><i>→</i></span><small>${esc(r.desc)}</small></a>`; return r.go === 'student' ? `<div class="rl-grp">${a}${studentLinks(lk)}</div>` : a; }).join('')}
  <p class="rl-note">학생·학부모는 통합 입구에서 로그인합니다</p></div>
</div>` : '';
  return `<aside class="rail">
  ${railLogin}
  <h4>바로가기</h4>
  <div class="rail-card"><ul>
    <li><a href="login.html">학생·학부모 로그인 <span class="n">→</span></a></li>
    <li><a href="system.html">우리 학원 학습시스템 <span class="n">→</span></a></li>
    <li><a href="growth.html">학생 성장사례 <span class="n">→</span></a></li>
  </ul></div>
  <h4>테마별정리</h4>
  <div class="rail-card"><ul>${series}</ul></div>
  <h4>학원 안내</h4>
  <a class="rail-cline" href="#consult" data-noi18n><span>📅 상담 예약 · 📞 전화 · 📍 오시는 길</span><span>↓</span></a>
</aside>`;
}



// 유니크 ↔ 엠베스트 왕래 막대 + 두 학원 네이버 블로그 바로가기
function acadSwitch(cur) {
  const tab = (k, A, cls) => `<a class="${cls}${cur === k ? ' on' : ''}" href="${k}.html"${cur === k ? ' aria-current="page"' : ''}><b>${esc(A.name)}</b></a>`;
  return `<nav class="acad-switch" aria-label="학원 선택">${tab('unique', U, 'u')}${tab('mbest', M, 'm')}</nav>`;
}
function blogCards() {
  const card = (cls, name, en, url) => url
    ? `<a class="blog-card ${cls}" href="${url}" target="_blank" rel="noopener"><b>${esc(name)} 블로그</b><small>네이버 블로그 바로가기</small><i>→</i></a>`
    : `<div class="blog-card ${cls} soon"><b>${esc(name)} 블로그</b><small>준비 중</small></div>`;
  return `<div class="blog-cards">${card('u-vars', U.name, 'Unique English', site.blog.home)}${card('m-vars', M.name, 'Mbest Yugok', site.blog.mbestHome)}</div>`;
}

function footer() {
  const c = site.contact;
  // 2026-09-30: 본문의 '상담·문의' 상자를 없애고 하단(id=consult)을 크게 — 전화번호는 누르면 바로 전화
  return `<footer class="site" id="consult"><div class="in">
  <div><b>${esc(site.siteName)}</b><br>${c.campuses.map(x => `<a class="f-addr" href="https://map.naver.com/p/search/${encodeURIComponent(x.addr)}" target="_blank" rel="noopener">📍 ${esc(x.name)} · ${esc(x.addr)} <i>지도</i></a>`).join('<br>')}
  <div class="f-legal" data-noi18n>${TUITION.academies.map(a => `${esc(a.name)}${a.regNo ? ` 학원등록번호 ${esc(a.regNo)}` : ''} · ${esc(a.course)}`).join('<br>')}<br><a href="tuition.html">교습비 게시 (교육청 신고 기준)</a> · <a href="privacy.html"><b>개인정보처리방침</b></a> · <a href="bus.html">차량 운행 노선</a> · <a href="launcher.html">유니크 런처</a></div></div>
  <div class="f-contact"><div class="f-title">상담 · 문의 <small>레벨 테스트 · 수업 시간 · 수강료</small></div>
  ${bookRows('', false)}
  <div class="f-sub">수업 중에는 전화를 받기 어려워요. 예약을 남겨 주시면 원장이 확인 후 연락드립니다.</div>
  <div class="f-tel" data-noi18n>${(c.phones || []).map(p => `<a href="${telHref(p.tel)}"><span>${esc(p.short)}</span>${esc(p.tel)}</a>`).join('')}</div>
  <div data-noi18n><a href="${site.blog.home}" target="_blank" rel="noopener">유니크 블로그</a> · ${site.blog.mbestHome ? `<a href="${site.blog.mbestHome}" target="_blank" rel="noopener">엠베스트 블로그</a> · ` : ''}<a href="${c.instagram}" target="_blank" rel="noopener">인스타그램</a><br><a href="login.html">학생·학부모·관리자 로그인</a> · <a href="tour-intro.html">🧭 둘러보기 투어</a> · <a href="sitemap.html">사이트맵 · 전체 메뉴</a><span class="m-lang"> · <a role="button" tabindex="0" onclick="var b=document.querySelector('#i18n-switch button');if(b)b.click();return false;">한국어 ⇄ English</a></span></div></div>
</div></footer>
<a class="call-pill" id="callPill" href="#consult" data-noi18n>📅 상담 예약 · 📞 전화</a>
<script>(function(){ try{ var p=document.getElementById('callPill'), f=document.getElementById('consult'); if(!p||!f||!window.IntersectionObserver) return; new IntersectionObserver(function(e){ p.classList.toggle('hide', e[0].isIntersecting); }).observe(f); }catch(e){} })();</script>
<script>window.FEEDBACK_CFG = { endpoint: 'https://script.google.com/macros/s/AKfycbwAZUz-koxg_uNgPNcgIeimVZpBRjVb7-ESwdypwpcHITQ5E86REBIUh2XO1qmyBM9H/exec', app: '홈페이지', home: false,
  ctx: function () { return { 화면: (location.pathname.split('/').pop() || 'index.html'), 역할: '방문자' }; } };</script>
<script>/* 2026-10-11 방문 기록 — 어떤 페이지를 보는지·어디서 왔는지 (쿠키 없음, 방문자 번호는 이 기기에만). 시트 '화면사용로그' */
(function(){ try{ var k='uvId', id=localStorage.getItem(k); if(!id){ id='v'+Math.random().toString(36).slice(2,10); localStorage.setItem(k,id); }
  var f=function(u){ try{ var a=document.createElement('a'); a.href=u; return a.host===location.host ? (a.pathname.split('/').pop()||'index.html') : (u?'외부':'직접'); }catch(e){ return ''; } };
  var me=location.pathname.split('/').pop()||'index.html', from=f(document.referrer);
  var body=JSON.stringify({action:'uiLog', 통합ID:id, 학원:'홈', 역할:'방문자', 화면:'홈페이지', 동작:me+' ← '+from});
  if (navigator.sendBeacon) navigator.sendBeacon(window.FEEDBACK_CFG.endpoint, new Blob([body],{type:'text/plain'}));
}catch(e){} })();</script>
<script src="search.js?v=${CSS_VER}" defer></script>
<script src="tour.js?v=${CSS_VER}" defer></script>
<script src="ask.js?v=${CSS_VER}" defer></script>
${FEEDBACK_WIDGET}
${ICONS_WIDGET}
</body>
</html>`;
}

function page({ file, title, desc, jsonld, active, body, withRail = true, theme = '' }) {
  const html = head({ title, desc, file, jsonld, theme }) + '\n' + topbar(active) + `
<div class="shell${withRail ? '' : ' wide'}">
${sidenav(file, theme)}
<main>
${body}
</main>
${withRail ? rail(theme) : ''}
</div>
` + footer();
  fs.writeFileSync(path.join(OUT, file), html);
  built.push(file);
}

// 사진 3장 콜라주 (학원 페이지 머리말 · 첫 화면 공용)
const heroCollage = (ph, cap) => `<div class="hero-photos" aria-hidden="true">${ph.map((u, i) => `<figure class="hp hp${i + 1}"><img src="${esc(bigThumb(u))}" data-fb="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.closest('figure').remove()}"></figure>`).join('')}<span class="hp-cap">${esc(cap || '블로그 최신 소식')}</span></div>`;

/* ───── 글 카드 ───── */
// 2026-10-03 본문을 홈페이지에 옮겨 실은 글(src/body/<글번호>.html, sync-body.mjs)은 홈페이지 안에서 열고, 없는 글은 예전처럼 네이버로 연결
const BODY_DIR = path.join(SRC, 'body');
const hasBody = p => !!(p && p.logNo && fs.existsSync(path.join(BODY_DIR, p.logNo + '.html')));
const postFile = p => 'post-' + p.logNo + '.html';
/* 2026-11-24 글 열람 권한 — 'public'(누구나) | 'member'(재원생·학부모 로그인). posts.json 의 access 를 따르고, 없으면 학원 소개 글만 공개 */
const accessOf = p => (p && (p.access === 'public' || p.access === 'member')) ? p.access : (p && p.cat === 'intro' ? 'public' : 'member');
const isMember = p => accessOf(p) === 'member';
const MEMBER_BODIES = {};
function postHref(p) { return hasBody(p) ? postFile(p) : (p.url || site.blog.home); }
const lk = p => hasBody(p) ? `href="${postFile(p)}"` : `href="${esc(p.url || site.blog.home)}" target="_blank" rel="noopener"`;
// 사진이 있으면 사진, 없거나 깨지면 주제 그림(학원 색 옅은 면 + 선 아이콘)
function thumb(p, cls, i) {
  const tp = topicOf(p);
  const img = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  return `<div class="thumb topic ${acadCls(p)}" title="${esc(tp.label)}"><i class="tp-ic">${tp.icon}</i>${img}</div>`;
}
const topicArt = (p, big) => { const tp = topicOf(p); return `<i class="tp-ic">${tp.icon}</i><span class="tp-lb" data-noi18n>${esc(tp.label)}${tp.en && tp.en !== tp.label ? `<small>${esc(tp.en)}</small>` : ''}</span>`; };
function postCard(p, i) {
  if (p.soon) return `<div class="post-card soon">${thumb(p, '', i)}<div class="tx"><h4>${esc(cleanTitle(p.title))}</h4><p>${esc(p.summary)}</p></div><span class="badge">준비중</span></div>`;
  return `<a class="post-card" ${lk(p)}>${thumb(p, 'c' + (i % 3 + 1), i)}<div class="tx"><h4>${esc(cleanTitle(p.title))}</h4><span class="date">${fmtDate(p.date)}${p.cat && catById[p.cat] ? ' · ' + esc(catById[p.cat].name) : ''}</span>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}</div></a>`;
}
function heroPost(p) {
  const img = topicArt(p) + (p.image ? `<img src="${esc(bigThumb(p.image))}" data-fb="${esc(p.image)}" alt="" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : '');
  return `<a class="hero-post" ${lk(p)}>
  <div class="thumb topic ${acadCls(p)}">${img}</div>
  <div class="body"><div class="meta">${fmtDate(p.date)} · ${esc(catById[p.cat]?.name || '')}</div><h2>${esc(cleanTitle(p.title))}</h2><p>${esc(p.summary)}</p><span class="btn">${hasBody(p) ? '글 읽기' : '블로그에서 읽기'}</span></div>
</a>`;
}
/* 2026-11-22 원장님 요청: 글 목록은 각 글의 대표 사진이 보이는 갤러리형 (2026-10-11 '제목 한 줄 목록'을 바꿈), 12편씩 (나머지는 더 보기) */
const galImg = p => {
  const tp = topicOf(p);
  const img = p.image ? `<img src="${esc(bigThumb(p.image))}" data-fb="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : '';
  return `<span class="g-img topic ${acadCls(p)}"><i class="tp-ic">${tp.icon}</i>${img}${isMember(p) ? '<em class="g-lock">🔒 재원생·학부모</em>' : ''}</span>`;
};
const lineItem = p => `<a class="g-card" ${lk(p)}>${galImg(p)}<b>${esc(cleanTitle(p.title))}</b><small>${fmtDate(p.date)}${p.cat && catById[p.cat] ? ' · ' + esc(catById[p.cat].name) : ''}</small></a>`;
const lineList = (list, n = 12) => `<div class="gal">${list.slice(0, n).map(lineItem).join('')}</div>` +
  (list.length > n ? `<details class="plist-more"><summary>더 보기 (${list.length - n}편)</summary><div class="gal">${list.slice(n).map(lineItem).join('')}</div></details>` : '');
const findPick = w => liveAll.find(p => cleanTitle(p.title).includes(w) || p.title.includes(w));
const picksOf = key => (((site.picks || {})[key]) || []).map(findPick).filter(Boolean);
const picksBlock = (key, title) => { const L = picksOf(key); return L.length ? `<section class="picks g-picks"><h3>${esc(title || '처음이라면 이 3편')}</h3><div class="gal">${L.map((p, i) => `<a class="g-card" ${lk(p)}>${galImg(p)}<em class="g-no">${i + 1}</em><b>${esc(cleanTitle(p.title))}</b><small>${esc(catById[p.cat]?.name || '')}</small></a>`).join('')}</div></section>` : ''; };
const grid = (list) => list.length ? lineList(list) : `<div class="empty">아직 모인 글이 없어요. 블로그에 글이 올라오면 자동으로 채워집니다.</div>`;

/* ───── 페이지들 ───── */
const built = [];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(path.join(SRC, 'style.css'), path.join(OUT, 'style.css'));
fs.copyFileSync(path.join(SRC, 'post.js'), path.join(OUT, 'post.js'));
// 앱 아이콘(홈 화면 바로가기·탭) — 원본 tools/icons/build_app_icon.py → home/static
const STATIC = path.join(ROOT, 'static');
if (fs.existsSync(STATIC)) fs.cpSync(STATIC, OUT, { recursive: true });   // 아이콘 · 로고 · sc/ 바로가기 아이콘
const SHORTCUTS = buildShortcuts(ROOT, OUT);                            // 2026-10-02 /go/<id> 바로가기 + qr.html (원본 shared/shortcuts.json)
// 2026-12-22 📢 5학년 승급 안내(학부모 전용) 띠 — 승급 기간이 끝나면(2027-01-16~) 저절로 빠짐. 본문은 cards/src/notices.js
const UP5_NOTE = new Date().toISOString().slice(0, 10) <= '2027-01-15' ? `<a class="note" data-noi18n href="up5/" style="display:block;color:inherit;text-decoration:none"><b>📢 2027 초등 5학년 승급 및 수업 시간 변경 안내 →</b> 유니크 학부모님 전용 · 등록하신 연락처 뒤 4자리를 누르면 열려요</a>` : '';
// 2026-12-26 ❄️ 겨울특강 우리 아이 페이지(학부모 전용) 버튼 — 특강이 끝나면(2027-02-27~) 저절로 빠짐. 화면 home/static/winter · 잠긴 내용은 cards/ 서버
const WINTER_ON = new Date().toISOString().slice(0, 10) <= '2027-02-26';
const WINTER_BTN = WINTER_ON ? `<a class="winter-btn" data-noi18n href="winter/" style="display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:460px;margin-top:14px;padding:14px 18px;border-radius:16px;background:#4d1a4a;color:#fff;text-decoration:none;line-height:1.45;word-break:keep-all"><span><b style="display:block;font-size:18px">우리 아이 겨울특강</b><span style="font-size:15px">기획안, 시간표, 수강료<br>학부모 전용</span></span><b style="font-size:16px;white-space:nowrap">열기 →</b></a>` : '';
buildTeacherApp(ROOT, OUT);
buildLaunchers(ROOT, OUT);
buildGuides(ROOT, OUT);                                                 // 2026-12-04 📚 학습 앱 학부모 안내 /guide/ — home/guides.mjs                                              // 2026-10-25 유니크태블릿 런처 utab(학생) · ttab(선생님) — home/launcher.mjs (반드시 buildTeacherApp 뒤)
// ↑ 2026-10-14 /t/ 강사앱 (하단 탭 · 로그인 기억 · 설치형) — home/tapp.mjs
buildBookApp(ROOT, OUT);                                                // 2026-10-14 📚 교재 앱 → home/dist-book (https://book.unique-home.pages.dev/) — home/bookapp.mjs
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: site.siteName, short_name: '유니크·엠베스트', lang: 'ko', start_url: '/', scope: '/',
  display: 'minimal-ui', background_color: '#FFFFFF', theme_color: '#4A3426',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 1));
// 영한 전환: 공통 엔진 + (앱 사전 + 홈페이지 사전)
{
  const I18N = path.join(ROOT, '..', 'tools', 'i18n');
  const dict = Object.assign({}, JSON.parse(fs.readFileSync(path.join(I18N, 'dict-app.json'), 'utf8')),
    fs.existsSync(path.join(SRC, 'i18n-en.json')) ? JSON.parse(fs.readFileSync(path.join(SRC, 'i18n-en.json'), 'utf8')) : {});
  for (const p of posts) if (p.titleEn) { dict[cleanTitle(p.title)] = p.titleEn; if (p.summary && p.summaryEn) dict[p.summary] = p.summaryEn; }
  fs.writeFileSync(path.join(OUT, 'i18n.js'), 'window.I18N_DICT=' + JSON.stringify(dict) + ';\n' + fs.readFileSync(path.join(I18N, 'engine.js'), 'utf8'));
}

const ORG = {
  '@context': 'https://schema.org', '@type': 'EducationalOrganization',
  name: '유니크영어학원', alternateName: ['울산 유곡동 유니크영어학원'],
  // 엠베스트유곡학원은 별도 학원(2026-10-04 원장님 결정) — 대표 정보에는 유니크 캠퍼스만
  address: site.contact.campuses.filter(c => c.academy === 'unique').map(c => ({ '@type': 'PostalAddress', streetAddress: c.addr.replace('울산광역시 중구 ', ''), addressLocality: '울산광역시 중구', addressCountry: 'KR' })),
  telephone: site.contact.phone, url: site.siteUrl, sameAs: [site.blog.home, site.contact.instagram]
};
const U = site.academies.unique, M = site.academies.mbest;
const TUITION = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'tuition.json'), 'utf8'));
// 학원 카드에 넣는 교육청 등록번호 (원본: tuition.json) — 유니크 = 1관·2관, 엠베스트 = 1곳
const regNos = which => TUITION.academies.filter(a => which === 'm' ? /엠베스트/.test(a.name) : /유니크/.test(a.name)).map(a => esc((/2관/.test(a.name) ? '2관 ' : which === 'u' ? '1관 ' : '') + (a.regNo || ''))).join(' · ');
// 학원별 페이지용 검색엔진 정보 — 학원명·주소·전화·블로그를 그 학원 것으로
function acadOrg(key, A) {
  const tel = (site.contact.phones || []).filter(p => p.academy === key).map(p => p.tel);
  const blog = key === 'mbest' ? site.blog.mbestHome : site.blog.home;
  return {
    '@context': 'https://schema.org', '@type': 'EducationalOrganization',
    name: key === 'mbest' ? A.full : '유니크영어학원',
    alternateName: key === 'mbest' ? ['엠베스트유곡', '울산 유곡동 엠베스트유곡학원'] : ['울산 유곡동 유니크영어학원', '유니크영어2관학원'],
    description: `${A.lead}. ${A.desc}`,
    url: `${site.siteUrl}/${key}.html`,
    address: site.contact.campuses.filter(c => c.academy === key).map(c => ({ '@type': 'PostalAddress', streetAddress: c.addr.replace('울산광역시 중구 ', ''), addressLocality: '울산광역시 중구', addressRegion: '울산광역시', addressCountry: 'KR' })),
    telephone: tel.length === 1 ? tel[0] : tel,
    sameAs: [blog, key === 'unique' ? site.contact.instagram : ''].filter(Boolean)
  };
}

// 2026-10-11 세 가지 원칙 — 첫 화면에서 학습시스템 페이지로 옮김 (첫 화면엔 한 줄 소개 카드만)
const PILLAR_IC = ['flame', 'stairs', 'compass'];
const pillarsHtml = () => { const H = site.home; const findPost = w => live.find(p => cleanTitle(p.title).includes(w) || p.title.includes(w));
  return `<div class="l-pillars">${H.pillars.map((pl, i) => { const p = findPost(pl.match); return `<a class="pillar" ${p ? lk(p) : 'href="category-intro.html"'}><span class="pl-top"><i class="gb-ic">${GI[pl.icon || PILLAR_IC[i]] || GI.star}</i><span class="k">${pl.k}</span></span><h3>${esc(pl.t)}</h3><p>${esc(pl.d)}</p><span class="go">${p ? '블로그 글 읽기 →' : '학원소개 →'}</span></a>`; }).join('')}</div>`; };

// 1) 홈 — 블로그 틀(왼쪽 메뉴·오른쪽 안내) 없이 넓게 쓰는 첫 페이지
{
  const H = site.home;
  const findPost = w => live.find(p => cleanTitle(p.title).includes(w) || p.title.includes(w));
  const withUrl = live.filter(p => p.url).sort(byDate);
  // 첫 화면 돌려 보기 묶음: 두 학원 글 중 공지(날짜가 지나는 글) 제외
  const rotPool = liveAll.filter(p => p.url && p.cat !== 'notice' && !picksOf('home').includes(p) && !/수강료|교습비|시간표/.test(p.title)).sort(byDate).map(p => ({ p, j: {
    t: cleanTitle(p.title), h: postHref(p), x: hasBody(p) ? 0 : 1, c: catById[p.cat]?.name || (p.academy === 'mbest' ? '엠베스트유곡' : '유니크영어'),
    i: p.image ? bigThumb(p.image) : '', f: p.image || '' } }));
  
  const growthAll = live.filter(p => matchAny(p.title, site.growth.match)).sort(byDate), growthList = growthAll.slice(0, 3);
  const mini = p => `<a class="mag-item" ${lk(p)}>${thumb(p)}<span class="mi-tx"><span class="cat">${esc(catById[p.cat]?.name || '')}</span><b>${esc(cleanTitle(p.title))}</b><span class="d">${fmtDate(p.date)}</span></span></a>`;
  const role = (acad, go, label) => `<a href="${gateUrl(acad, go)}" target="_blank" rel="noopener">${label}</a>`;
  // 첫 화면 사진: 두 학원 블로그 최신 사진을 번갈아 3장 (site.json home.photos 로 직접 지정 가능)
  const photosOf = k => liveAll.filter(p => p.academy === k && p.image).sort(byDate).map(p => p.image);
  const mix = (a, b) => { const o = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) o.push(a[i]); if (b[i]) o.push(b[i]); } return o; };
  const homePhotos = (H.photos && H.photos.length ? H.photos : mix(photosOf('unique'), photosOf('mbest'))).filter((u, i, a) => a.indexOf(u) === i).slice(0, 3);
  const FLOW_IC = { PLAN: 'compass', DO: 'pen', CHECK: 'check', REVIEW: 'trend', NEXT: 'target' };
  const focusChips = A => `<span class="l-chips">${A.focus.slice(0, 4).map(f => `<span class="l-chip"><i class="gb-ic">${gIcon(f)}</i>${esc(f)}</span>`).join('')}</span>`;
  const mapUrl = a => 'https://map.naver.com/p/search/' + encodeURIComponent(a);
  const html = head({
    title: '울산 유곡동 유니크영어학원 · 엠베스트유곡 | 기록이 성장이 되는 학원',
    desc: '울산 유곡동 유니크영어(태화초)·유니크영어2관(울산초)과 엠베스트유곡(태화초 뒤). 학습여권·GrowthLog로 매일의 공부를 기록하고, 학부모님께 지도 주안점과 리포트로 전합니다.',
    file: 'index.html', jsonld: ORG
  }) + '\n' + topbar('index.html') + `
<main class="landing">

<section class="l-hero">
  <div class="l-hero-in">
    <div class="l-copy">
      <span class="eyebrow">${esc(site.tagline)}</span>
      <h1 data-noi18n><span class="ko-only">${H.headline.map((l, i) => i === H.headline.length - 1 ? `<em>${esc(l)}</em>` : esc(l)).join('<br>')}</span>${H.headlineEn ? `<span class="en-only h1-en">${esc(H.headlineEn)}</span>` : ''}</h1>
      <p class="lede">${esc(H.lede)}</p>
      <div class="l-cta">
        <a class="btn-main" href="#consult">상담 예약하기</a>
        <a class="btn-sub" href="#faq">자주 묻는 질문</a>
      </div>
      ${WINTER_BTN}
      ${homePhotos.length >= 3 ? heroCollage(homePhotos, '두 학원 블로그 이야기') : ''}
    </div>
    <div class="l-acads">
      <a class="l-acad u u-vars" href="unique.html">
        <span class="k">English</span><b>${esc(U.name)}</b><span class="ld">${esc(U.lead)}</span>${U.audience ? `<span class="aud">${esc(U.audience)}</span>` : ''}<span class="reg">교육청 등록 ${regNos('u')}</span>
        ${focusChips(U)}<span class="go">자세히 →</span>
      </a>
      <a class="l-acad m m-vars" href="mbest.html">
        <span class="k">Study Coaching</span><b>${esc(M.name)}</b><span class="ld">${esc(M.lead)}</span>${M.audience ? `<span class="aud">${esc(M.audience)}</span>` : ''}<span class="reg">교육청 등록 ${regNos('m')}</span>
        ${focusChips(M)}<span class="go">자세히 →</span>
      </a>
    </div>
  </div>
</section>


<!-- 2026-10-11 원장님 "첫 페이지에 정보가 많아 다른 페이지를 덜 보는 것 아닌가" → 원칙·학습 흐름·성장사례·분류는 한 줄 소개 카드로, 본문은 각 페이지에서 -->
<!-- 2026-11-22 첫 화면 = 처음 오신 학부모님 기준(원장님 결정): 재원생 단추 줄·원칙/성장사례 카드·글 분류 단추는 로그인·메뉴·사이트맵으로 옮기고, 자주 묻는 4가지를 넣음 -->
<section class="l-sec l-faq" id="faq">
  <div class="l-head"><span class="num">처음 오셨다면</span><h2>많이 물어보시는 4가지</h2><a class="more-link" href="#ask" onclick="if(window.askUni){window.askUni();return false;}">🦄 유니에게 더 물어보기 →</a></div>
  <div class="faq4">${(H.faq || []).map(f => `<a href="${esc(f.href)}"><i class="gb-ic">${GI[f.ic] || GI.star}</i><b>${esc(f.q)}</b><span>${esc(f.a)}</span></a>`).join('')}</div>
</section>

<section class="l-sec l-explore">
  <div class="l-head"><span class="num">학습 방식</span><h2>매일의 공부, 다섯 단계</h2></div>
  ${flowBand()}
</section>

<section class="l-sec">
  <div class="l-head"><span class="num">학원 이야기</span><h2>읽어 보시면 좋은 글</h2><a class="more-link" href="${site.blog.home}" target="_blank" rel="noopener">블로그 전체 →</a></div>
  ${picksBlock('home', '처음이라면 이 3편')}
  <h3 class="section-label">오늘 읽어 볼 글</h3>
  <div id="rotPosts" class="rot-cards">${rotPool.slice(0, 3).map(r => `<a href="${esc(r.j.h)}"${r.j.x ? ' target="_blank" rel="noopener"' : ''}><span class="rc-img">${r.j.i ? `<img src="${esc(r.j.i)}" data-fb="${esc(r.j.f)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : ''}</span><b>${esc(r.j.t)}</b><small>${esc(r.j.c)}</small></a>`).join('')}</div>
</section>
<!-- 2026-11-22 원장님 "블로그 글은 수시로 이전 것과 다른 글을 돌려 가며 첫 화면을 구성해도 된다"
     → 공지(날짜가 지나는 글)를 뺀 글 묶음에서 하루 단위로 3편·사진 3장을 골라 보여 줌(같은 날엔 같은 글) -->
<script>(function(){try{
var P=${JSON.stringify(rotPool.map(r => r.j)).replace(/</g, '\\u003c')};
if(P.length<4)return;
var d=new Date(),seed=Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);
function pick(list,n,salt){var a=list.slice(),o=[],x=seed*9301+salt*49297;for(var i=0;i<n&&a.length;i++){x=(x*9301+49297)%233280;o.push(a.splice(x%a.length,1)[0]);}return o;}
var esc=function(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
var box=document.getElementById('rotPosts');
if(box){box.innerHTML=pick(P.filter(function(r){return r.i;}),3,1).map(function(r){return '<a href="'+esc(r.h)+'"'+(r.x?' target="_blank" rel="noopener"':'')+'><span class="rc-img"><img src="'+esc(r.i)+'" data-fb="'+esc(r.f)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&amp;&amp;this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}"></span><b>'+esc(r.t)+'</b><small>'+esc(r.c)+'</small></a>';}).join('');}
var imgs=document.querySelectorAll('.l-hero .hero-photos img'),ph=pick(P.filter(function(r){return r.i;}),imgs.length,2);
for(var k=0;k<imgs.length&&k<ph.length;k++){imgs[k].dataset.fb=ph[k].f;imgs[k].src=ph[k].i;}
}catch(e){}})();</script>



</main>
` + footer();
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  built.push('index.html');
}

// 2) 카테고리 6개
for (const c of site.categories) {
  let body;
  const head_ = `<p class="breadcrumb"><a href="index.html">홈</a> / ${esc(c.name)}</p>
<header class="cat-head"><span class="tag">${c.no} ${esc(c.name)}</span><div class="row"><h1>${esc(c.title)}</h1><p>${esc(c.desc)}</p></div></header>`;
  if (c.id === 'theme') {
    body = head_ + `<div class="series-grid">${site.series.map(s => {
      const n = live.filter(p => matchAny(p.title, s.match)).length;
      return `<a class="series-card" href="series-${s.id}.html"><div class="top-row"><div class="icon">${svg(s.icon)}</div><h3>${esc(s.name)}</h3><span class="count">${n ? n + '편' : '준비 중'}</span></div><p>${esc(s.desc)}</p></a>`;
    }).join('')}</div>` + (inCat('theme').length ? `<h2 class="section-title">테마별정리 글</h2>${grid(inCat('theme'))}` : '');
  } else {
    const list = inCat(c.id);
    const pinned = list.find(p => p.pin) || list[0];
    const rest = list.filter(p => p !== pinned);
    const soon = posts.filter(p => p.cat === c.id && p.soon);
    body = head_ + (pinned ? heroPost(pinned) : '') +
      `<h3 class="section-label">모든 글</h3>${grid(rest)}` +
      (soon.length ? `<h3 class="section-label" style="margin-top:30px">준비 중인 ${esc(c.name)}</h3><div class="post-grid">${soon.map(postCard).join('')}</div>` : '');
  }
  page({
    file: c.file, active: c.id === 'intro' ? 'category-intro.html' : c.id === 'notice' ? 'category-notice.html' : '',
    title: `${c.name} | 울산 유곡동 유니크영어학원 1관·2관`,
    desc: c.desc,
    jsonld: { '@context': 'https://schema.org', '@type': 'Blog', name: c.name, publisher: { '@type': 'EducationalOrganization', name: '유니크영어학원', alternateName: '울산 유곡동 유니크영어학원' } },
    body
  });
}

// 3) 시리즈 페이지
for (const s of site.series) {
  const list = live.filter(p => matchAny(p.title, s.match)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  page({
    file: `series-${s.id}.html`, active: '',
    title: `${s.name} | 울산 유곡동 유니크영어학원`, desc: s.desc,
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / <a href="category-theme.html">테마별정리</a> / ${esc(s.name)}</p>
<header class="cat-head"><span class="tag">시리즈 · ${list.length}편</span><div class="row"><h1>${esc(s.name)}</h1><p>${esc(s.desc)} 오래된 글부터 순서대로 보여드려요.</p></div></header>
${grid(list)}`
  });
}

// 4) 성장사례
{
  const list = live.filter(p => matchAny(p.title, site.growth.match)).sort(byDate);
  page({
    file: 'growth.html', active: 'growth.html',
    title: '학생 성장사례 | 울산 유곡동 유니크영어학원 · 엠베스트유곡',
    desc: '울산 유곡동 유니크영어(태화초)·유니크영어2관(울산초)과 엠베스트유곡 학생들의 성장 기록, 대회 결과, 수상 소식을 모았습니다.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / 성장사례</p>
<header class="cat-head"><span class="tag">성장사례</span><div class="row"><h1>꾸준함이 만든 변화</h1><p>대회 결과, 수상, 진학 소식과 학생들의 성장 이야기를 모았습니다. 블로그에 관련 글이 올라오면 자동으로 추가됩니다.</p></div></header>
${grid(list)}`
  });
}

// 5) 학습시스템
{
  const toolHtml = t => `<div class="tool"><b>${t.href ? `<a href="${esc(t.href)}">${esc(t.t)}</a>` : t.url ? `<a href="${t.url}" target="_blank" rel="noopener">${esc(t.t)}</a>` : esc(t.t)}</b><span>${esc(t.d)}</span></div>`;
  // 2026-11-13 프로그램 소개 (site.json system.programs) — 핵심 문장 + 설명 + 유니크에서는
  const progHtml = (site.system.programs || []).map(p => `<article class="prog ${p.academy === 'mbest' ? 'm-vars' : 'u-vars'}" id="prog-${esc(p.id)}">
  <div class="prog-head"><span class="prog-kicker">${esc(p.kicker || '')}</span><h3><small>${esc(p.name)}</small>${esc(p.title)}</h3>${(p.lead || []).map(x => `<p>${esc(x)}</p>`).join('')}</div>
  <details class="prog-more" open><summary><span>자세히 보기</span></summary>
  <ol class="prog-points">${(p.points || []).map(pt => `<li><b>${esc(pt.k)}</b><p>${esc(pt.d)}</p>${pt.ex ? `<p class="prog-ex"><em>유니크에서는</em>${esc(pt.ex)}</p>` : ''}</li>`).join('')}</ol>
  ${p.home && p.home.length ? `<div class="prog-home"><b>가정에서는 이렇게 도와주세요</b><ul>${p.home.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
  ${p.close ? `<p class="prog-close">${esc(p.close)}</p>` : ''}
  ${p.image ? `<figure class="prog-img"><a href="${esc(p.image)}" target="_blank" rel="noopener"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.name)}" loading="lazy" width="1080" height="4440"></a><figcaption>안내 이미지 · 눌러서 크게 보기</figcaption></figure>` : ''}
  </details>
</article>`).join('');
  const steps = site.system.steps.map(s => `<div class="step" id="step-${s.key}">
  <div class="k"><i class="gb-ic">${GI[({ PLAN: 'compass', DO: 'pen', CHECK: 'check', REVIEW: 'trend', NEXT: 'target' })[s.key]] || GI.star}</i><b>${s.key}</b><span>${esc(s.ko)}</span><small>${esc(s.q)}</small></div>
  <div class="lane u-vars"><div class="who">유니크영어</div>${s.unique.map(toolHtml).join('')}</div>
  <div class="lane m-vars"><div class="who">엠베스트유곡</div>${s.mbest.map(toolHtml).join('')}</div>
</div>`).join('');
  page({
    file: 'system.html', active: 'system.html',
    title: '학습시스템 | 유니크영어 · 엠베스트유곡 계획→실행→점검',
    desc: '울산 유곡동 유니크영어와 엠베스트유곡의 학습시스템. 학습여권, GrowthLog, IXL, ClassCard, Raz-Plus, 학습트래커가 계획→실행→점검→돌아보기→다음 목표로 하나로 이어집니다.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / 학습시스템</p>
<header class="cat-head"><span class="tag">학습시스템</span><div class="row"><h1>따로 쓰는 앱이 아니라, 하나의 흐름</h1><p>아이가 한 번 기록하면 그 기록이 학습여권 · GrowthLog · 리포트 · 학부모 안내로 이어집니다. 두 학원은 목표는 다르게, 흐름은 똑같이 운영합니다.</p></div></header>
${flowBand({ big: true, self: true, title: '한눈에 보기 — 다섯 단계' })}
<section id="pillars" class="sys-pillars"><h2 class="sys-h">우리가 가르치는 방식 · 세 가지 원칙</h2>${pillarsHtml()}</section>
<h2 class="sys-h">계획 → 실행 → 점검 → 돌아보기 → 다음 목표</h2>
<div class="flow-head"><span></span><span class="u">유니크영어 — 영어 사용 능력</span><span class="m">엠베스트유곡 — 학교시험 · 공부 습관</span></div>
<div class="flow">${steps}</div>
${progHtml ? `<section id="programs" class="sys-progs"><h2 class="sys-h">프로그램 소개</h2>${progHtml}</section>
<script>(function(){try{if(!matchMedia('(max-width:560px)').matches)return;var d=document.querySelectorAll('details.prog-more'),h=location.hash;for(var i=0;i<d.length;i++){var a=d[i].closest('article');if(!(h&&a&&('#'+a.id)===h))d[i].removeAttribute('open');}}catch(e){}})();</script>` : ''}
<div class="note"><b>한 번 입력 → 여러 곳에서 사용</b><br>학생이 학습여권·학습트래커에 남긴 기록은 한 장의 기록표(학습기록)에 모이고, 선생님의 지도 기록과 합쳐져 GrowthLog 분석 → 현재 지도 주안점 → 학부모 리포트로 자동 연결됩니다. 개인 기록은 <a href="login.html" style="color:var(--primary);font-weight:700">로그인</a> 후에만 볼 수 있어요.</div>`
  });
}


/* 학원 페이지 머리말 일러스트 (가벼운 선 그림 · 학원 색) */
const ART = {
  unique: `<svg viewBox="0 0 240 130" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="var(--unique)" stroke-width="2.4"><path d="M28 96q46-14 92 0V46q-46-14-92 0z" fill="var(--unique-soft)"/><path d="M120 96q46-14 92 0V46q-46-14-92 0" fill="#fff"/><path d="M120 46v50"/><path d="M44 62q28-6 62 0M44 76q28-6 62 0M134 62q28-6 62 0M134 76q28-6 62 0" stroke-width="1.6" opacity=".55"/></g>
  <g transform="rotate(38 200 30)"><rect x="192" y="6" width="14" height="46" rx="3" fill="#F3D9A4" stroke="var(--unique)" stroke-width="2.2"/><path d="M192 52l7 12 7-12z" fill="#fff" stroke="var(--unique)" stroke-width="2.2"/></g>
  <g><path d="M22 14h46a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H44l-10 9v-9H22a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z" fill="#fff" stroke="var(--unique)" stroke-width="2.2"/><text x="45" y="38" text-anchor="middle" font-size="19" font-weight="700" fill="var(--unique)" stroke="none" style="font-family:var(--display)">Aa</text></g>
  <path d="M158 22l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#E8B84A" stroke="#C99A2E" stroke-width="1.6"/>
</svg>`,
  mbest: `<svg viewBox="0 0 240 130" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="var(--mbest)" stroke-width="2.4"><rect x="30" y="18" width="84" height="98" rx="8" fill="var(--mbest-soft)"/><path d="M48 44h50M48 62h50M48 80h32" stroke-width="1.8" opacity=".55"/><g stroke="var(--mbest-lining)" stroke-width="3"><path d="M30 34h-8M30 58h-8M30 82h-8M30 106h-8"/></g></g>
  <g stroke="var(--mbest)" stroke-width="2.2"><rect x="132" y="70" width="88" height="26" rx="5" fill="#fff" transform="rotate(-12 176 83)"/><path d="M148 74v8M160 72v6M172 70v8M184 68v6M196 66v8" transform="rotate(-12 176 83)" stroke-width="1.6"/></g>
  <circle cx="176" cy="34" r="22" fill="#fff" stroke="var(--mbest-lining)" stroke-width="2.6"/><path d="M165 35l8 8 14-16" stroke="var(--mbest)" stroke-width="3.4"/>
  <g fill="var(--mbest-lining)" stroke="none" opacity=".9"><circle cx="128" cy="26" r="3.2"/><circle cx="214" cy="52" r="3"/><circle cx="130" cy="112" r="2.6"/></g>
</svg>`
};

// 머리말 사진: site.json academies.<key>.photos(직접 지정) → 없으면 그 학원 블로그의 최신 실제 사진 3장(자동 갱신)
const growthBoard = (A, vars) => `<section class="growth-board ${vars}">
  <div class="gb-panel gb-focus"><div class="nm">중점 영역</div><p class="gb-sub">프로그램의 교육 목표</p>
    <ul class="gb-tiles">${A.focus.map(f => `<li class="gb-tile"><i class="gb-ic">${gIcon(f)}</i><b>${esc(f)}</b></li>`).join('')}</ul></div>
  <div class="gb-panel gb-kpi"><div class="nm">이렇게 성장을 확인해요</div><p class="gb-sub">학부모 리포트에 담기는 지표</p>
    <ol class="gb-steps">${A.kpi.map((f, i) => `<li class="gb-step"><span class="gb-node"><i class="gb-ic">${gIcon(f)}</i></span><b>${esc(f)}</b></li>`).join('')}</ol></div>
</section>`;
// 교습비 게시 — 학원법상 교습비·등록번호 표시. 원본: src/tuition.json (교육청 신고 자료)
{
  const won = n => n.toLocaleString('ko-KR') + '원';
  const ymd = s => s ? `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}` : '';
  const hrs = m => `${m.toLocaleString('ko-KR')}분 <small>(약 ${(m / 60).toFixed(1)}시간)</small>`;
  const block = a => `<section class="tu-acad ${a.academy === 'mbest' ? 'm-vars' : 'u-vars'}" id="${esc(a.name)}"><details class="tu-fold" open><summary>
  <h2>${esc(a.name)}</h2></summary>
  <dl class="tu-meta"><dt>학원등록번호</dt><dd>${a.regNo ? esc(a.regNo) : '<span class="tu-pending">등록증 확인 후 게시</span>'}</dd><dt>소재지</dt><dd>${esc(a.addr)}</dd><dt>교습계열 · 교습과정</dt><dd>${esc(a.field)} · ${esc(a.course)}</dd><dt>교습비 적용일</dt><dd>${ymd(a.applied)}</dd></dl>
  <div class="tu-wrap" data-noi18n><table class="tu-table"><thead><tr><th>교습과목</th><th>교습기간</th><th>총 교습시간</th><th>교습비</th><th>기타경비</th><th>합계</th></tr></thead>
  <tbody>${a.rows.map(r => `<tr><th>${esc(r.subject)}</th><td data-l="교습기간">${esc(r.period)}</td><td data-l="총 교습시간">${hrs(r.minutes)}</td><td data-l="교습비">${won(r.fee)}</td><td data-l="기타경비">${r.etc ? won(r.etc) : '없음'}</td><td data-l="합계" class="tu-sum"><b>${won(r.total)}</b></td></tr>`).join('')}</tbody></table></div>
  ${a.classMap ? `<div class="tu-map"><b>반 이름으로 보면</b><ul>${a.classMap.map(([s, c]) => { const r = a.rows.find(x => x.subject === s); return `<li><span>${esc(c)}</span><em>${esc(s)}${r ? ` · 월 ${won(r.total)}` : ''}</em></li>`; }).join('')}</ul><small>교재 및 학습 프로그램 이용료는 학원이 부담합니다.</small></div>` : ''}
</details></section>`;
  page({
    file: 'tuition.html', active: 'tuition.html',
    title: '교습비 게시 | 유니크영어학원 · 유니크영어2관학원 · 엠베스트유곡학원',
    desc: '울산 중구 유곡동 유니크영어학원(1관·2관)과 엠베스트유곡학원의 교육청 신고 교습비 — 교습과목, 정원, 교습기간, 총 교습시간, 교습비, 기타경비.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / 교습비</p>
<header class="cat-head"><span class="tag">교습비</span><div class="row"><h1>교습비 게시</h1><p>울산광역시교육청에 신고한 교습비입니다. 기타경비(모의고사비·재료비·급식비·기숙사비·피복비·차량비)는 받지 않으며, 표에 적힌 금액 외에 따로 청구하는 비용이 없습니다.</p></div></header>
${TUITION.academies.map(block).join('\n')}
<p class="tu-note">출처: ${esc(TUITION.source)} · 교습비 등을 변경하는 경우 교육청 신고 후 이 페이지에 반영합니다.</p>
<script>(function(){try{if(!matchMedia('(max-width:560px)').matches)return;var d=document.querySelectorAll('details.tu-fold');for(var i=1;i<d.length;i++)d[i].removeAttribute('open');}catch(e){}})();</script>`
  });
}
// 2026-10-22 🌱 신입 대기 · 사전예약 접수 — 원장님: "홈페이지에 대기명단 글 + 탈리, 앞으로의 대기자는 탈리로 계속 받자"
// 접수지 원본: 탈리(https://tally.so/r/8N1A0l) → 통합 앱 웹훅 → 상담 허브 · 원장 현황. 엠베스트는 대기명단 없음(바로 상담 예약)
{
  const TALLY_ID = '8N1A0l';
  const steps = [
    ['접수', '아래 접수지에서 원하시는 반을 고르고 아이 정보를 남겨 주세요. 여러 반을 함께 고를 수 있고, 형제자매는 아이마다 따로 접수해 주세요.'],
    ['순서대로 연락', '접수 순서대로 남겨 주신 번호로 연락드립니다. 2027학년도 반은 2월 개강 전에, 유니크 키즈·브릿지는 자리가 생기는 대로 안내드립니다.'],
    ['주말 상담', '상담은 아이를 충분히 살펴볼 수 있도록 수업이 없는 주말에 진행합니다.'],
    ['수업 시작', '상담 후 수강료를 납부하시면 학습 계정과 학습 계획을 준비해 수업을 시작합니다.']
  ];
  const classes = [
    ['🌱 2027 초등 1학년', '지금 7세'],
    ['🐣 2027 초등 3학년', '지금 초등 2학년'],
    ['📘 2027 초등 5학년', '지금 초등 4학년'],
    ['🎓 2027 중학교 1학년', '지금 초등 6학년'],
    ['🏫 2027 고등학교 1학년', '지금 중학교 3학년'],
    ['🎭 유니크 키즈 · 화·목 Activity반', '유치부 · 화·목 오후 4:50~6:20 (2관)', '대기 접수'],
    ['🌉 유니크 브릿지 · 토요일 읽기 첫걸음반', '토요일 오전 10:30~12:00 (2관)', '대기 접수']
  ];
  page({
    file: 'waitlist.html', active: 'unique.html',
    title: '신입 대기 접수 (2027학년도 · 키즈 · 브릿지) | 유니크영어학원 1관·2관 (울산 유곡동)',
    desc: '울산 중구 유곡동 유니크영어학원 1관·2관 신입 대기 접수 — 2027학년도 초1·초3·초5·중1·고1(2월 개강 예약), 유니크 키즈 화·목 Activity반, 유니크 브릿지 토요일 읽기 첫걸음반. 접수 순서대로 연락, 상담은 주말.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / <a href="unique.html">유니크영어</a> / 신입 대기 접수</p>
<header class="cat-head"><span class="tag">신입</span><div class="row"><h1>신입 대기 접수</h1><p>유니크영어학원 1관·2관은 현재 정원이 차 있어 신입생을 <b>대기 접수 순서대로</b> 받습니다. 대상은 <b>2027학년도 초등 1·3·5학년, 중학교 1학년, 고등학교 1학년(2027년 2월 개강 예약)</b>과 <b>유니크 키즈 화·목 Activity반(유치부)</b>, <b>유니크 브릿지 토요일 읽기 첫걸음반</b>입니다. 한 가정도 빠지지 않도록 모든 접수를 아래 접수지 한 곳으로 받습니다.</p></div></header>
<section class="wl-box u-vars">
  <h2>이렇게 진행돼요</h2>
  <ol class="wl-steps">${steps.map((x, i) => `<li><b>${i + 1}. ${esc(x[0])}</b><span>${esc(x[1])}</span></li>`).join('')}</ol>
  <p class="wl-warn">전화·카카오톡 문의는 접수 순서에 포함되지 않습니다. 꼭 접수지로 남겨 주세요.</p>
</section>
<section class="wl-box u-vars" id="timetable">
  <h2>수업 시간표 <small>UNIQUE DAILY · FOCUS · KIDS · BRIDGE</small></h2>
  <a class="wl-tt" href="unique/timetable-2027.jpg?v=1122" target="_blank" rel="noopener"><picture><source srcset="unique/timetable-2027.webp?v=1122" type="image/webp"><img src="unique/timetable-2027.jpg?v=1122" width="1024" height="1536" loading="lazy" alt="유니크영어학원 수업 시간표 — 1관(태화초 인근): 월~금 2:10~3:10 유니크 데일리 1부, 월~금 3:20~4:20 유니크 데일리 2부, 월·수·금 3:20~4:50 유니크 포커스 90, 월·수·금 4:50~6:50 유니크 포커스 120. 2관(울산초 인근): 월~금 2:20~3:20 유니크 데일리 1부, 월~금 3:30~4:30 유니크 데일리 2부, 월·수·금 4:50~6:20 유니크 포커스 90, 월·수·금 4:50~6:50 유니크 포커스 120, 화·목 4:50~6:20 유니크 키즈, 토요일 10:30~12:00 유니크 브릿지"></picture><span>눌러서 크게 보기</span></a>
  <div class="wl-ttx" data-noi18n>
    <h3>1관 · 태화초 인근</h3>
    <ul><li><b>유니크 데일리 1부</b><span>월~금 2:10~3:10</span><em>신설</em></li><li><b>유니크 데일리 2부</b><span>월~금 3:20~4:20</span><em>신설</em></li><li><b>유니크 포커스 90</b><span>월·수·금 3:20~4:50</span></li><li><b>유니크 포커스 120</b><span>월·수·금 4:50~6:50</span></li></ul>
    <h3>2관 · 울산초 인근</h3>
    <ul><li><b>유니크 데일리 1부</b><span>월~금 2:20~3:20</span></li><li><b>유니크 데일리 2부</b><span>월~금 3:30~4:30</span></li><li><b>유니크 포커스 90</b><span>월·수·금 4:50~6:20</span></li><li><b>유니크 포커스 120</b><span>월·수·금 4:50~6:50</span></li><li><b>유니크 키즈</b><span>화·목 4:50~6:20 · K반·유치부</span></li><li><b>유니크 브릿지</b><span>토요일 10:30~12:00 · 읽기 첫걸음</span><em>토요일만</em></li></ul>
  </div>
  <p class="tu-note">데일리와 포커스는 수준 차이가 아니라 수업 방식과 시간 구성의 차이이며, 1부·2부는 시간대 구분입니다. 아이에게 맞는 반은 상담 때 함께 정합니다.</p>
</section>
<section class="wl-box u-vars">
  <h2>접수 대상</h2>
  <ul class="wl-cls">${classes.map(c => `<li><b>${esc(c[0])}</b><span>${esc(c[1])}</span><em>${esc(c[2] || '2월 개강 예약')}</em></li>`).join('')}</ul>
  <p class="tu-note">2027학년도 반은 2027년 3월에 올라가는 학년 기준입니다. 여러 반을 함께 고를 수 있어요(예: 지금 7세 → 유니크 브릿지 + 2027 초등 1학년). 반과 수업 시간은 상담 때 아이의 학습 단계에 맞춰 안내해 드립니다.</p>
</section>
<section class="wl-box u-vars" id="apply">
  <h2>대기 접수하기</h2>
  <p class="wl-open"><a class="btn" href="https://tally.so/r/${TALLY_ID}" target="_blank" rel="noopener">접수지 새 창으로 열기</a></p>
  <iframe data-tally-src="https://tally.so/embed/${TALLY_ID}?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1" loading="lazy" width="100%" height="900" frameborder="0" marginheight="0" marginwidth="0" title="유니크영어학원 신입 대기 · 사전예약 접수"></iframe>
  <script async src="https://tally.so/widgets/embed.js" onload="Tally.loadEmbeds()"></script>
  <noscript><a href="https://tally.so/r/${TALLY_ID}">접수지 열기</a></noscript>
</section>
<section class="wl-box">
  <h2>자주 묻는 질문</h2>
  <dl class="wl-faq">
    <dt>접수 후 언제 연락받나요?</dt><dd>접수 순서대로 연락드려 주말 상담 일정을 잡아 드립니다. 2027학년도 반은 2월 개강 전에, 유니크 키즈·브릿지는 자리가 생기는 대로 연락드립니다.</dd>
    <dt>상담은 평일에도 되나요?</dt><dd>평일에는 수업 중이라 아이를 충분히 살펴보기 어려워, 지금은 수업이 없는 주말에만 상담합니다.</dd>
    <dt>위 대상이 아니면 접수할 수 없나요?</dt><dd>지금은 위 대상으로만 대기를 받습니다. 다른 학년은 학원으로 문자 주시면 안내해 드리겠습니다.</dd>
    <dt>형제자매는 어떻게 접수하나요?</dt><dd>아이마다 따로 접수해 주세요. 상담은 한 번에 함께 잡아 드립니다.</dd>
    <dt>엠베스트유곡학원도 대기가 있나요?</dt><dd>엠베스트유곡학원은 대기명단 없이 바로 상담 예약을 받습니다. <a href="mbest.html">엠베스트유곡 안내</a>에서 예약해 주세요.</dd>
  </dl>
  <p class="tu-note">문의: 유니크영어학원 010-5179-8827 (안내 관련 질문만 가능하며, 접수는 위 접수지로 받습니다)</p>
</section>`
  });
}
// 2026-10-15 🚌 차량 노선 — 원본 시트 하나(차량운행스케줄_v9_최종) → REG busPublic. 정류장·시각만, 아이 이름 없음.
// 강사앱 🚌 차량 탭에서 바꾸면 이 페이지도 바로 바뀜 (다시 배포할 필요 없음). 화면 코드 = src/bus.js
fs.copyFileSync(path.join(SRC, 'bus.js'), path.join(OUT, 'bus.js'));
page({
  file: 'bus.html', active: 'bus.html',
  title: '차량 운행 노선 | 유니크영어학원 · 엠베스트유곡학원 (울산 유곡동)',
  desc: '울산 중구 유곡동 유니크영어학원(1관·2관) · 엠베스트유곡학원 통학 차량 요일별 운행 노선 — 정류장과 승하차 시각, 인쇄·PDF·엑셀 내려받기.',
  body: `<p class="breadcrumb"><a href="index.html">홈</a> / 차량 노선</p>
<header class="cat-head"><span class="tag">차량</span><div class="row"><h1>차량 운행 노선</h1><p>유니크영어(1관·2관)와 엠베스트유곡 통학 차량이 요일마다 지나는 정류장과 시각입니다. 아이 이름은 싣지 않으며, 우리 아이 승하차 시각은 학원으로 문의해 주세요.</p></div></header>
<div id="busApp" class="bus" data-api="${esc(site.gate.split('?')[0])}" data-noi18n>
  <p class="bus-print-head">유니크영어학원 · 엠베스트유곡학원 차량 운행 노선 (정류장 · 시각)</p>
  <div class="bus-tools"><div class="bus-chips" role="tablist" aria-label="요일"></div>
    <div class="bus-dl"><button type="button" id="busPrint">🖨 인쇄 · PDF 저장</button><button type="button" id="busCsv">⬇ 엑셀로 내려받기</button></div></div>
  <p class="bus-upd"></p>
  <div class="bus-body"><p class="bus-empty">노선을 불러오는 중…</p></div>
</div>
<p class="tu-note">차량 이용 신청 · 시간 · 장소 변경은 아래 학원 전화로 알려 주세요. 바뀐 내용은 확인 후 이 노선표에 바로 반영됩니다.</p>
<section class="bus-qa" aria-label="차량 문의와 답변">
  <h2>차량 문의 · 답변</h2>
  <div class="bq">
    <p class="bq-q"><span class="bq-who">문의 · 2026.12.06</span>등원 때 양사초, 하원 때 센트리지까지 가는 것 같은데 하원 때 우정에피트도 추가될 여지가 있을까요?</p>
    <p class="bq-a"><span class="bq-who">↳ 학원 답변 · 2026.12.07</span>네, 하원 때 우정에피트 정류장 추가 가능합니다. 이용하실 요일과 시간을 차량 전화 <a href="tel:01051798758">010-5179-8758</a>로 알려 주시면 확인 후 하원 노선에 넣고, 이 노선표에도 바로 반영해 드릴게요.</p>
  </div>
</section>
<script src="bus.js?v=${CSS_VER}" defer></script>`
});
// 2026-11-15 원장님: 유니크 런처 소개 · 사용법 (학부모 안내 문자 링크) — 개인 태블릿 세팅 · 부모님 시간(학부모 PIN)
{
  const st = (t, d) => `<li><b>${t}</b><span>${d}</span></li>`;
  page({
    file: 'launcher.html', active: 'launcher.html',
    title: '유니크 런처 소개 · 사용법 | 공부만 되는 태블릿 — 유니크영어 · 엠베스트유곡 (울산 유곡동)',
    desc: '울산 유곡동 유니크영어학원 · 엠베스트유곡학원이 만든 태블릿 학습 화면 "유니크 런처" — 학습 앱만 열리고 다른 앱은 잠기는 개인 태블릿 세팅과 부모님 시간(학부모 PIN) 사용법.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / 유니크 런처</p>
<header class="cat-head"><span class="tag">태블릿</span><div class="row"><h1>유니크 런처 <small>Unique Launcher</small></h1><p>태블릿을 켜면 <b>공부 화면만</b> 나오는 유니크영어 · 엠베스트유곡 전용 학습 화면입니다. 학원 태블릿에 쓰고 있는 그대로, 아이의 개인 태블릿에도 세팅해 드립니다.</p></div></header>
<section class="wl-box u-vars ln-hero">
  <img src="launcher-hero.webp" alt="유니크 런처 학습여권 그림" width="300" height="500" loading="lazy">
  <div>
    <h2>유니크 런처는 이런 화면이에요</h2>
    <ul class="wl-cls">
      ${st('이름 + 비밀번호 4자리로 시작', '학생증 비밀번호로 들어가면 그 아이의 화면이 열립니다.')}
      ${st('오늘 내 할 일이 먼저', '진행 중인 과제 · 이번 주 미션 · IXL 다음 단계가 첫 화면에 보입니다.')}
      ${st('학습 앱만 한 화면에', 'IXL · Class5 · 클래스카드 · Raz-Plus · 오토보카 · 메타수학 · EBS 등 학원에서 쓰는 학습 앱과 학습여권 · 학습 트래커.')}
      ${st('다른 앱은 잠김', '게임 · 유튜브 · 메신저 · 인터넷 검색은 열리지 않고, 설정 · 앱 설치 · 알림창도 막혀 있습니다.')}
      ${st('학원과 이어지는 기록', '태블릿에서 학습 앱을 연 기록이 학원 학습 기록에 남아 선생님이 함께 확인합니다.')}
    </ul>
  </div>
</section>
<section class="wl-box u-vars" id="personal">
  <h2>개인 태블릿 세팅 <small>Personal tablet</small></h2>
  <p>집에서 쓰는 아이 태블릿도 학원 태블릿과 똑같이 <b>공부 화면만 열리게</b> 세팅해 드립니다. 아이 혼자서는 잠금을 풀 수 없고, 다른 앱은 부모님이 허락한 시간에만 열립니다.</p>
  <ol class="wl-steps">
    <li><b>1. 태블릿 확인</b><span><b>안드로이드 태블릿</b>(갤럭시탭 등)만 됩니다. 아이패드는 세팅할 수 없어요.</span></li>
    <li><b>2. 자료 백업</b><span>세팅할 때 태블릿을 <b>초기화</b>합니다. 사진 · 앱 · 계정이 모두 지워지니 꼭 필요한 자료는 미리 옮겨 두세요.</span></li>
    <li><b>3. 학원에 맡기기</b><span>태블릿과 충전기를 학원으로 보내 주세요. 초기화 → 유니크 런처 설치 → 학습 앱 설치까지 학원에서 해 드립니다.</span></li>
    <li><b>4. 학부모 PIN 정하기</b><span>찾아가실 때(또는 세팅 때) 부모님만 아는 숫자 4자리를 태블릿에 직접 넣어 주세요.</span></li>
    <li><b>5. 집에서 사용</b><span>태블릿을 켜면 바로 유니크 런처가 열립니다. 업데이트는 자동으로 됩니다.</span></li>
  </ol>
  <p class="wl-warn">초기화 없이 설치하는 방식은 아이가 설정에서 풀 수 있어 개인 태블릿에는 권하지 않습니다.</p>
</section>
<section class="wl-box u-vars" id="howto">
  <h2>집에서 쓰는 법 <small>How to use</small></h2>
  <h3>학생</h3>
  <ol class="wl-steps">
    <li><b>1. 이름 찾기</b><span>첫 화면에 이름 두 글자를 넣고 내 이름을 누릅니다.</span></li>
    <li><b>2. 비밀번호 4자리</b><span>학생증 비밀번호를 넣으면 내 화면이 열립니다.</span></li>
    <li><b>3. 오늘 할 일 → 앱 열기</b><span>학습 앱을 누르면 바로 열리고, 내 아이디도 함께 보입니다. 앱마다 「사용법」을 누르면 설명이 나옵니다.</span></li>
    <li><b>4. 공부 끝</b><span>「수업 끝 · 정리 체크」로 마무리하면 로그아웃되고 첫 화면으로 돌아갑니다.</span></li>
  </ol>
  <h3>부모님 시간 · 학부모 PIN</h3>
  <div class="ln-pt">
    <img src="launcher-parent.webp" alt="부모님 시간 화면 — 30분 · 1시간 · 2시간과 학부모 PIN" width="400" height="620" loading="lazy">
    <ol class="wl-steps">
      <li><b>1. 「👪 부모님」 누르기</b><span>첫 화면 왼쪽 위(타이머 아래)에 있습니다. 학부모 PIN 이 정해진 태블릿에만 보여요.</span></li>
      <li><b>2. 시간 고르기</b><span>30분 · 1시간 · 2시간 중에서 고릅니다.</span></li>
      <li><b>3. 학부모 PIN 4자리</b><span>맞으면 그 시간 동안 다른 앱과 인터넷을 쓸 수 있어요. 「앱 목록 열기」에서 원하는 앱을 엽니다. 5번 틀리면 10분 동안 잠깁니다.</span></li>
      <li><b>4. 시간이 끝나면 저절로 잠금</b><span>1분 전에 알림이 뜨고, 시간이 되면 학습 화면이 다시 앞으로 나오며 잠깁니다. 일찍 끝내려면 「👪 부모님 시간」 → 「지금 다시 잠그기」.</span></li>
    </ol>
  </div>
</section>
<section class="wl-box">
  <h2>자주 묻는 질문</h2>
  <dl class="wl-faq">
    <dt>학부모 PIN 을 잊어버렸어요.</dt><dd>태블릿을 학원으로 가져오시면 선생님이 지우고 새로 정할 수 있게 해 드립니다.</dd>
    <dt>학원을 그만두면 태블릿은 어떻게 하나요?</dt><dd>두 가지 방법이 있습니다. ① 학원으로 가져오시면 선생님이 초기화해 드립니다. ② 학원에 오기 어려우시면 집에서 직접 하실 수 있어요 — 첫 화면 「👪 부모님」 → 아래 「태블릿 초기화」 → 「초기화」라고 쓰고 학부모 PIN 4자리. 어느 쪽이든 태블릿 안의 자료가 모두 지워지고 처음 산 상태의 일반 태블릿으로 돌아갑니다.</dd>
    <dt>설정 메뉴나 버튼으로 초기화하면 안 되나요?</dt><dd>세팅된 태블릿은 설정에서 초기화가 막혀 있습니다. 반드시 위의 두 방법으로 해 주세요. 다른 방법으로 초기화하면 처음 켤 때 학원 구글 계정을 물어 쓸 수 없게 될 수 있습니다.</dd>
    <dt>집에 있는데 갑자기 크롬 검색이 열렸어요.</dt><dd>학원 수업에서 선생님이 리서치 수업용으로 「학원 태블릿 모두 검색 허용」을 켜면, 같은 학원으로 세팅된 개인 태블릿에도 그 몇 분 동안 검색이 함께 열릴 수 있습니다(수업용 조절이 연동되어 있기 때문). 시간이 끝나면 저절로 다시 학습 사이트만 열립니다.</dd>
    <dt>와이파이를 바꾸고 싶어요.</dt><dd>인터넷이 끊기면 「인터넷에 연결되지 않았어요」 화면에서 「와이파이 연결」을 눌러 새 와이파이를 고를 수 있습니다.</dd>
    <dt>필요한 학습 앱이 없어요.</dt><dd>학원으로 말씀해 주세요. 학원 수업에서 쓰는 앱이면 런처에 넣어 드립니다.</dd>
    <dt>엠베스트유곡만 다녀도 되나요?</dt><dd>네. 엠베스트 학생은 학습 트래커 · 메타수학 · 강의 앱 중심의 엠베스트 화면으로 열립니다. 두 학원을 다니면 화면 안에서 바꿔 갈 수 있어요.</dd>
  </dl>
  <p class="tu-note">문의 · 세팅 신청: 유니크영어(1관) 010-5179-8827 · 유니크영어2관 010-2340-7257 · 엠베스트유곡 010-5179-9957</p>
</section>
<style>.ln-hero{display:flex;gap:22px;align-items:flex-start}.ln-hero img{width:180px;height:auto;flex-shrink:0}.ln-pt{display:flex;gap:22px;align-items:flex-start}.ln-pt img{width:260px;height:auto;flex-shrink:0;border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.12)}.ln-pt ol{flex:1}#howto h3{margin:18px 0 8px}@media (max-width:720px){.ln-hero,.ln-pt{flex-direction:column;align-items:center}.ln-hero img{width:150px}.ln-pt img{width:min(300px,100%)}}</style>`
  });
}
// 2026-10-09 유니크 페이지 쇼케이스 — site.json academies.unique.showcase 가 있을 때만 (지우면 예전 화면)
// 한 단어 가치 슬라이드(머리말 대신) · 설립 원장 인사말(영문 + 한글 펼쳐 보기) · Life at Unique
const SC_FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,500;1,600&family=Noto+Serif+KR:wght@500;700&display=swap">';
const SC_LEAF = '<svg viewBox="0 0 300 200" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 195 C70 150 120 120 200 60 C230 38 260 25 290 18"/><path d="M60 158 c-20-28-14-48 6-58 c8 22 6 42-6 58z" fill="currentColor" fill-opacity=".18"/><path d="M60 158 c26-6 44 4 50 22 c-22 4-40-4-50-22z" fill="currentColor" fill-opacity=".18"/><path d="M120 116 c-18-26-12-46 6-56 c8 22 6 40-6 56z" fill="currentColor" fill-opacity=".18"/><path d="M120 116 c26-4 42 6 48 24 c-22 2-38-6-48-24z" fill="currentColor" fill-opacity=".18"/><path d="M182 74 c-14-22-8-40 8-48 c6 20 4 36-8 48z" fill="currentColor" fill-opacity=".18"/><path d="M182 74 c22-2 36 8 40 24 c-18 0-32-8-40-24z" fill="currentColor" fill-opacity=".18"/></svg>';
function scHero(key, A, S) {
  const sl = S.slides || [];
  return `${SC_FONT}<header class="sc-hero" data-noi18n aria-label="${esc(A.full)}">
${sl.map((s, i) => `<div class="sc-slide${i ? '' : ' on'}" data-w="${esc(s.word)}" data-k="${esc(s.ko)}"><img src="${esc(s.img)}" alt="" style="object-position:${esc(s.pos || '50% 40%')}"${i ? ' loading="lazy"' : ''}></div>`).join('')}
<span class="sc-leaf l" aria-hidden="true">${SC_LEAF}</span><span class="sc-leaf r" aria-hidden="true">${SC_LEAF}</span>
<div class="sc-top"><img class="hero-logo" src="logo-${key}-mark.png" alt="" height="40"><span>${esc(A.full)}</span></div>
<div class="sc-word" aria-live="polite"><small>BE</small><em>${esc(sl[0] ? sl[0].word : '')}</em><p>${esc(sl[0] ? sl[0].ko : '')}</p></div>
${sl.length > 1 ? '<button class="sc-arrow prev" type="button" aria-label="이전">&#8592;</button><button class="sc-arrow next" type="button" aria-label="다음">&#8594;</button>' : ''}
</header>
<div class="sc-intro"><h1>${esc(A.lead)}</h1><p>${esc(A.desc)}</p></div>
<script>(function(){var h=document.currentScript.previousElementSibling.previousElementSibling,s=[].slice.call(h.querySelectorAll('.sc-slide')),w=h.querySelector('.sc-word em'),k=h.querySelector('.sc-word p'),i=0,t;if(s.length<2)return;function show(n){s[i].classList.remove('on');i=(n+s.length)%s.length;s[i].classList.add('on');w.textContent=s[i].dataset.w;k.textContent=s[i].dataset.k;}function go(){clearInterval(t);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t=setInterval(function(){show(i+1)},4500);}h.querySelector('.next').onclick=function(){show(i+1);go()};h.querySelector('.prev').onclick=function(){show(i-1);go()};go();})();</script>`;
}
const scMd = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
function scPrinciples(P, key) {
  if (!P || !P.items) return '';
  return `<section class="sc-prin${key === 'unique' ? ' scp-u' : ''}${P.items.length === 6 ? ' scp-6' : ''}" aria-labelledby="sc-pt"><span class="scp-kick">${esc(P.kicker || '')}</span><h2 id="sc-pt">${esc(P.title)}</h2><p class="scp-en" data-noi18n>${esc(P.en || '')}</p><p class="scp-desc">${esc(P.desc || '')}</p>
<ol class="scp-grid">${P.items.map((it, i) => `<li><span class="scp-n" data-noi18n>0${i + 1}</span><b data-noi18n>${esc(it.k)}</b><strong>${esc(it.t)}</strong><p>${esc(it.d)}</p></li>`).join('')}</ol></section>`;
}
function scFounder(F, key) {
  if (!F) return '';
  const id = 'sc-ft-' + key;
  return `<div class="sc-fwrap"><section class="sc-founder ${key === 'mbest' ? 'scf-m' : 'scf-u'}${F.photo ? '' : ' no-photo'}${F.lang === 'ko' ? ' scf-kr' : ''}" data-noi18n aria-labelledby="${id}">
${F.photo ? `<div class="scf-photo"><img src="${esc(F.photo)}" alt="${esc(F.photoAlt || '')}" loading="lazy"></div>` : ''}
<div class="scf-text"><span class="scf-eye">${esc(F.eyebrow)}</span><h2 id="${id}">${esc(F.title)}</h2>${F.sub ? `<p class="scf-sub">${esc(F.sub)}</p>` : ''}${F.ko ? `<p class="scf-ko">${esc(F.ko)}</p>` : ''}
<p class="scf-lead">${esc(F.lead)}</p>
<div class="scf-scroll" tabindex="0" aria-label="인사말 전문 (스크롤)">${(F.paras || []).map(p => `<p>${scMd(p)}</p>`).join('')}
${F.koParas && F.koParas.length ? `<details class="scf-tr"><summary>한국어로 읽기</summary>${F.koParas.map(p => `<p>${esc(p)}</p>`).join('')}</details>` : ''}</div>
<p class="scf-more" aria-hidden="true">↓ 스크롤해서 계속 읽기</p>
<div class="scf-sigs${(F.signers || []).length === 1 ? ' one' : ''}">${(F.signers || []).map(g => `<div class="scf-sig"><img src="${esc(g.sig)}" alt="${esc(g.name)} 서명" loading="lazy"><b>${esc(g.name)}</b><span>${esc(g.title)}</span>${g.cred && g.cred.length ? `<small>${g.cred.map(esc).join('<br>')}</small>` : ''}</div>`).join('')}</div>
</div></section></div>`;
}
function scLife(L, note) {
  if (!L || !L.items) return '';
  return `<section class="sc-life" aria-labelledby="sc-lt"><div class="scl-head"><h2 id="sc-lt" data-noi18n>${esc(L.title).replace(/^(\S+)/, '<em>$1</em>')}</h2><p>${esc(L.sub || '')}</p></div>
<div class="scl-grid">${L.items.map(it => `<figure><div class="scl-ph"><img src="${esc(it.img)}" alt="" loading="lazy"></div><figcaption><b data-noi18n>${esc(it.t)}</b>${esc(it.ko)}</figcaption></figure>`).join('')}</div>
${note ? `<p class="scl-note">${esc(note)}</p>` : ''}</section>`;
}

// 2026-12-22 엠베스트 페이지에 바로 보이는 교습비 이미지 — src/tuition.json 에서 빌드할 때마다 새로 그림(교습비를 고치면 이미지도 자동으로 바뀜)
function feeImage(key) { return TUITION.academies.filter(x => (x.academy === 'mbest') === (key === 'mbest')).map(feeCard).join('\n'); }
function feeCard(a) {
  const mb = a.academy === 'mbest', slug = mb ? 'mbest' : /2관/.test(a.name) ? 'unique2' : 'unique1';
  const C = mb ? { head: '#17614a', th: '#cfe9dd', odd: '#eef8f3' } : { head: '#4b2a4f', th: '#ecdfee', odd: '#f8f3f9' };
  const subj = mb ? '국어·영어·수학·사회·과학' : '영어';
  const n = v => v.toLocaleString('ko-KR'), d = a.applied;
  const applied = `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6, 8)}`;
  const W = 1080, TOP = 372, RH = 74, H = TOP + RH * a.rows.length + 120;
  const t = (x, y, size, txt, o = '') => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${esc(txt)}</text>`;
  const bold = 'font-weight="700"', end = 'text-anchor="end"';
  const rows = a.rows.map((r, i) => {
    const y = TOP + RH * i, b = y + 51;
    return `<rect x="30" y="${y}" width="1020" height="${RH}" fill="${i % 2 ? '#ffffff' : C.odd}"/>` +
      t(56, b, 38, r.subject.replace(/\(.*\)/, ''), bold) + t(500, b, 38, `${n(r.minutes)}분`, end) +
      t(800, b, 40, `${n(r.fee)}원`, `${bold} ${end}`) + t(1024, b, 36, r.etc ? `${n(r.etc)}원` : '없음', end);
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR',sans-serif" fill="#1d2b26"><rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="270" fill="${C.head}"/>` +
    `<g fill="#fff">${t(48, 86, 56, `${a.name} 교습비 게시표`, bold)}${t(48, 150, 36, `학원등록번호 ${a.regNo} · 교습과목 ${subj}`)}${t(48, 200, 36, `교습과정 ${a.field}·${a.course}`)}${t(48, 248, 34, `교습기간 1개월 · ${applied} 적용`)}</g>` +
    `<rect x="30" y="292" width="1020" height="80" fill="${C.th}"/>${t(56, 345, 36, '과목', bold)}${t(500, 345, 36, '월 교습시간', `${bold} ${end}`)}${t(800, 345, 36, '월 교습비', `${bold} ${end}`)}${t(1024, 345, 36, '기타경비', `${bold} ${end}`)}` +
    rows + t(48, H - 48, 32, '울산광역시교육청 신고 기준 · 표시 금액 외 추가 비용 없음') + `</svg>`;
  fs.writeFileSync(path.join(OUT, `${slug}-tuition.svg`), svg);
  // PC 첫 화면용: 과목을 두 줄로 나눠 한눈에 (휴대폰은 위의 한 줄 이미지)
  const half = Math.ceil(a.rows.length / 2), RW = 50, T2 = 206, H2 = T2 + RW * half + 24;
  const caps = [...new Set(a.rows.map(r => r.capacity))], cap = caps.length === 1 ? ` · 정원 ${caps[0]}명` : '';
  const etc = a.rows.every(r => !r.etc) ? '기타경비 없음' : '기타경비는 교습비 페이지 참고';
  const col = (list, x) => `<rect x="${x}" y="156" width="510" height="50" fill="${C.th}"/>${t(x + 16, 191, 27, '과목', bold)}${t(x + 300, 191, 27, '월 교습시간', `${bold} ${end}`)}${t(x + 494, 191, 27, '월 교습비', `${bold} ${end}`)}` +
    list.map((r, i) => { const y = T2 + RW * i, b = y + 35; return `<rect x="${x}" y="${y}" width="510" height="${RW}" fill="${i % 2 ? '#ffffff' : C.odd}"/>${t(x + 16, b, 29, r.subject.replace(/\(.*\)/, ''), bold)}${t(x + 300, b, 28, `${n(r.minutes)}분`, end)}${t(x + 494, b, 30, `${n(r.fee)}원`, `${bold} ${end}`)}`; }).join('');
  fs.writeFileSync(path.join(OUT, `${slug}-tuition-wide.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H2}" width="${W}" height="${H2}" font-family="'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR',sans-serif" fill="#1d2b26"><rect width="${W}" height="${H2}" fill="#fff"/><rect width="${W}" height="140" fill="${C.head}"/>` +
    `<g fill="#fff">${t(30, 54, 40, `${a.name} 교습비 게시표`, bold)}${t(30, 93, 25, `학원등록번호 ${a.regNo} · ${a.field}·${a.course} · ${subj}${cap}`)}${t(30, 126, 25, `교습기간 1개월 · ${etc} · ${applied} 적용 · 울산광역시교육청 신고 기준`)}</g>` +
    col(a.rows.slice(0, half), 20) + col(a.rows.slice(half), 550) + `</svg>`);
  const ver = `${d}-${a.rows.reduce((s, r) => s + r.total, 0)}-3`;
  return `<section class="fee-img ${mb ? 'm' : 'u'}-vars" id="tuition-${slug}" aria-label="${esc(a.name)} 교습비 게시표"><a href="tuition.html#${encodeURIComponent(a.name)}"><picture><source media="(max-width:700px)" srcset="${slug}-tuition.svg?v=${ver}" width="${W}" height="${H}"><img src="${slug}-tuition-wide.svg?v=${ver}" width="${W}" height="${H2}" alt="${esc(a.name)} 교습비 표: ${a.rows.map(r => `${esc(r.subject.replace(/\(.*\)/, ''))} ${n(r.minutes)}분 ${n(r.fee)}원`).join(', ')}. 기타경비 없음"></picture></a></section>`;
}

// 6) 학원별 소개 (유니크 / 엠베스트)
for (const [key, A] of [['unique', U], ['mbest', M]]) {
  const heroPhotos = (A.photos && A.photos.length ? A.photos : liveAll.filter(p => p.academy === key && p.image).sort(byDate).map(p => p.image).filter((u, i, a) => a.indexOf(u) === i)).slice(0, 3);
  const vars = key === 'unique' ? 'u-vars' : 'm-vars';
  const FLOW_IC = { PLAN: 'compass', DO: 'pen', CHECK: 'check', REVIEW: 'trend', NEXT: 'target' };
  const tools = `<ol class="pipe">${site.system.steps.map((s, i) => `<li class="pipe-step"><span class="pipe-node"><i class="gb-ic">${GI[FLOW_IC[s.key]] || GI.star}</i><em>${i + 1}</em></span><div class="pipe-body"><span class="pipe-key">${s.key}</span><b>${esc(s.ko)}</b><small>${esc(s.q)}</small><ul>${s[key].map(t => `<li>${esc(t.t)}</li>`).join('')}</ul></div></li>`).join('')}</ol>`;
  const related = key === 'unique'
    ? live.sort(byDate).slice(0, 6)
    : (liveM.length ? liveM : live.filter(p => /엠베스트|수학|국어/.test(p.title))).sort(byDate).slice(0, 6);
  page({
    file: `${key}.html`, active: `${key}.html`, theme: key === 'mbest' ? 'm' : 'u',
    title: `${A.full} | 울산 유곡동`,
    desc: `${A.full} — ${A.lead}. ${A.desc}`,
    jsonld: acadOrg(key, A),
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / ${esc(A.name)}</p>
${acadSwitch(key)}
${feeImage(key)}
${A.showcase && A.showcase.slides ? scHero(key, A, A.showcase) : `<header class="cat-head hero-${key}${heroPhotos.length >= 3 ? ' has-photos' : ' has-art'}">${heroPhotos.length >= 3 ? heroCollage(heroPhotos) : `<div class="cat-art" aria-hidden="true">${ART[key]}</div>`}<div class="hero-txt"><img class="hero-logo" src="logo-${key}-mark.png" alt="${esc(A.full)} 로고" height="56"><span class="tag ${key === 'unique' ? 'u' : 'm'}">${esc(A.full)}</span><div class="row"><h1>${esc(A.lead)}</h1><p>${esc(A.desc)}</p></div></div></header>`}
${phoneHero(key === 'mbest' ? 'm' : 'u')}
${appBand(key)}
${flowBand()}
${A.showcase ? scFounder(A.showcase.founder, key) + scPrinciples(A.showcase.principles, key) : ''}
${growthBoard(A, vars)}
${A.showcase ? scLife(A.showcase.life, A.showcase.photoNote) : ''}
<details class="pipe-fold"><summary>${esc(A.name)}에서 단계마다 쓰는 도구 · 자세히 보기</summary>
<div class="pipe-wrap ${vars}">${tools}</div>
<p class="section-sub" data-noi18n>두 학원을 함께 보려면 <a href="system.html" style="color:var(--primary);font-weight:700">학습시스템</a></p></details>
<h2 class="section-title">학부모님께 먼저 권하는 글</h2>
${picksBlock(key)}
<h3 class="section-label">최근 글</h3>
${lineList(related.slice(0, 3), 3)}
<h2 class="section-title">네이버 블로그</h2>
<p class="section-sub">두 학원의 블로그를 바로 열어볼 수 있어요</p>
${blogCards()}`
  });
}

// 7) 로그인
{
  // 2026-10-02 글씨를 줄이고 '학생·학부모·관리자' 세 개의 큰 버튼만 먼저 보이게 — 설명은 한 줄, 학습 사이트는 접어 둠
  const RI = { student: ['🎒', 'Student', '공부 기록'], parent: ['👨‍👩‍👧', 'Parent', '우리 아이'], admin: ['🧑‍🏫', 'Teacher', '선생님 전용'] };
  const box = (key, A) => `<div class="login-box ${key === 'unique' ? 'u-vars' : 'm-vars'}"><h3>${esc(A.name)}</h3>
<div class="role3" data-noi18n>${site.loginRoles.map(r => { const i = RI[r.go] || ['🔑', '', '']; return `<a class="rtile r-${r.go}" href="${gateUrl(key, r.go)}" target="_blank" rel="noopener" title="${esc(r.desc)}"><span class="ri">${i[0]}</span><b>${esc(r.label)}</b><small>${i[1]}</small><em>${i[2]}</em></a>`; }).join('')}</div>
${appBand(key, true)}
<details class="sl-fold"><summary>🔗 학습 사이트 바로가기</summary>${studentLinks(key)}</details></div>`;
  page({
    file: 'login.html', active: 'login.html',
    title: '로그인 | 유니크영어 · 엠베스트유곡 통합 입구',
    desc: '유니크영어·엠베스트유곡 학생, 학부모, 관리자 로그인 — 하나의 통합 입구로 연결됩니다.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / 로그인</p>
<header class="cat-head login-head"><h1>누구로 들어가시나요?</h1><p>학원을 찾고, 내 버튼을 누르세요.</p></header>
${UP5_NOTE}
${WINTER_ON ? `<div style="margin:0 0 18px">${WINTER_BTN.replace('max-width:460px;', '')}</div>` : ''}
<div class="login-grid">${box('unique', U)}${box('mbest', M)}</div>
${flowBand({ title: '로그인하면 이 흐름대로 기록이 쌓여요' })}
<div class="note login-note"><b>로그인이 안 될 때</b> 비밀번호는 담당 선생님께 · 형제·자매는 학부모로 들어가 아이 선택 · 처음이면 <a href="tour-family.html"><b>🧭 학생·학부모 사용법 투어</b></a> · 아이가 쓰는 학습 앱이 궁금하면 <a href="guide/"><b>📚 학습 앱 안내</b></a></div>`
  });
}

/* ───── 글 본문 페이지: 네이버 블로그 글을 홈페이지에 옮겨 실은 것 (+ 네이버 원문 링크) ───── */
const textOf = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/* 연달아 나오는 사진 2장 이상 → 격자로 묶기 (2·4장은 2열, 3·5장 이상은 3열) */
const layoutBody = h => h.replace(/(?:<figure>[\s\S]*?<\/figure>\s*){2,}/g, m => {
  const n = (m.match(/<figure>/g) || []).length;
  return `<div class="fig-grid g${n === 2 || n === 4 ? 2 : 3}">${m.trim()}</div>`;
});
let postPages = 0;
for (const p of liveAll.concat(liveM.filter(x => !liveAll.includes(x)))) {
  if (!hasBody(p)) continue;
  const rawBody = fs.readFileSync(path.join(BODY_DIR, p.logNo + '.html'), 'utf8');
  const bodyHtml = BODY_NAME_FIX.includes(p.logNo) ? officialName(rawBody) : rawBody;
  const txt = textOf(bodyHtml);
  const isM = p.academy === 'mbest';
  const c = catById[p.cat];
  const orgName = isM ? '엠베스트유곡학원' : '유니크영어학원';
  const acadPage = isM ? 'mbest.html' : 'unique.html';
  const same = liveAll.filter(q => q !== p && q.academy === p.academy && q.cat === p.cat && !q.soon).sort(byDate).slice(0, 4);
  const title = cleanTitle(p.title);
  const mem = isMember(p);
  const desc = mem ? ((p.summary && !p.autoSummary) ? p.summary : `${title} — ${isM ? '엠베스트유곡' : '유니크영어'} 재원생·학부모 전용 글`) : (p.summary && !p.autoSummary) ? p.summary : txt.slice(0, 140) + (txt.length > 140 ? '…' : '');
  if (mem) MEMBER_BODIES[p.logNo] = layoutBody(bodyHtml);
  const loginU = go => esc(`${site.gate.split('?')[0]}?page=app&academy=${isM ? 'mbest' : 'unique'}&go=${go}&ret=${postFile(p)}`);
  const lockBox = `<div class="m-lock" id="mLock">${p.image ? `<img class="m-lock-img" src="${esc(bigThumb(p.image))}" data-fb="${esc(p.image)}" alt="" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : ''}
<div class="m-lock-box"><b>🔒 ${isM ? '엠베스트유곡' : '유니크영어'} 재원생·학부모 전용 글이에요</b><p id="mLockMsg">학원 앱으로 로그인하면 바로 이어서 읽을 수 있어요. 한 번 로그인하면 이 기기에서 30일 동안 다시 묻지 않아요.</p>
<div class="m-lock-btns"><a class="btn-main" href="${loginU('student')}">학생 로그인</a><a class="btn-sub" href="${loginU('parent')}">학부모 로그인</a></div>
<p class="m-lock-sub">처음 오셨나요? <a href="${acadPage}">${isM ? '엠베스트유곡' : '유니크영어'} 소개</a> · <a href="index.html#consult">상담 예약</a></p></div></div>`;
  const memberScript = `<script>(function(){var b=document.getElementById('mBody'),l=document.getElementById('mLock'),m=document.getElementById('mLockMsg');if(/member-fail/.test(location.hash)&&m)m.textContent='로그인 확인이 되지 않았어요. 다시 한 번 로그인해 주세요.';fetch('/api/post/${p.logNo}',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)return;b.innerHTML=j.html;b.hidden=false;if(l)l.remove();var s=document.createElement('script');s.src='post.js?v=${CSS_VER}';document.body.appendChild(s);var o=document.getElementById('mOut');if(o)o.hidden=false;}).catch(function(){});})();</script>`;
  // 2026-11-23 홈페이지에만 쓴 글(homeOnly) — 네이버 원문 띠를 숨김
  const orig = (p.url && !p.homeOnly) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">네이버 블로그 원문 보기 →</a>` : '';
  page({
    file: postFile(p), theme: isM ? 'm' : 'u', withRail: false,
    title: `${title} | ${isM ? '엠베스트유곡학원' : '울산 유곡동 유니크영어학원'}`,
    desc,
    jsonld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, datePublished: p.date || undefined, image: p.image ? [p.image] : undefined,
      author: { '@type': 'Organization', name: orgName }, publisher: { '@type': 'EducationalOrganization', name: orgName },
      mainEntityOfPage: `${site.siteUrl}/${postFile(p)}`, isBasedOn: (!mem && !p.homeOnly && p.url) || undefined, isAccessibleForFree: mem ? false : undefined },
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / ${c ? `<a href="${c.file}">${esc(c.name)}</a>` : `<a href="${acadPage}">${esc(orgName)}</a>`} / 글</p>
<article class="post-full" data-no="${p.logNo}" data-api="${esc(site.gate.split('?')[0])}">
<header class="pf-head"><div class="meta">${fmtDate(p.date)}${c ? ' · ' + esc(c.name) : ''}</div><h1>${esc(title)}</h1></header>
${mem ? `${lockBox}
<div class="post-body" id="mBody" hidden></div>
${memberScript}
<p class="m-out" id="mOut" hidden>재원생·학부모 전용 글 · <a href="/api/member-out?next=${postFile(p)}">이 기기에서 열람 끄기</a></p>` : `${p.homeOnly ? '' : `<div class="orig-bar"><span>네이버 블로그에 올린 글을 홈페이지에 옮겨 실었어요.</span>${orig}</div>`}
<div class="post-body">${layoutBody(bodyHtml)}</div>
<script src="post.js?v=${CSS_VER}" defer></script>
${p.homeOnly ? '' : `<div class="orig-bar bottom"><span>댓글·공감은 네이버 블로그에서 남길 수 있어요.</span>${orig}</div>`}`}
${same.length ? `<section class="pf-more"><h3>같은 분류의 다른 글</h3><div class="pf-list">${same.map(q => `<a ${lk(q)}><b>${esc(cleanTitle(q.title))}</b><span>${fmtDate(q.date)}</span></a>`).join('')}</div></section>` : ''}
<div class="pf-cta"><a class="btn" href="${acadPage}">${isM ? '엠베스트유곡' : '유니크영어'} 소개 · 상담 안내 →</a></div>
</article>`
  });
  postPages++;
}

/* 2026-11-24 회원 글 본문 묶음 → functions/_members.js (공개 폴더 dist 밖 — Pages Functions 안에만 들어감) + 함수가 맡을 주소만 _routes.json */
fs.mkdirSync(path.join(path.dirname(OUT), 'functions'), { recursive: true });
fs.writeFileSync(path.join(path.dirname(OUT), 'functions', '_members.js'), '// build.mjs 가 만드는 파일 — 직접 고치지 마세요\nexport const BODIES = ' + JSON.stringify(MEMBER_BODIES) + ';\n');
fs.writeFileSync(path.join(OUT, '_routes.json'), JSON.stringify({ version: 1, include: ['/member-auth', '/api/*', '/awards/*', '/certs/*', '/growth/*'], exclude: [] }));
console.log(`🔒 회원 글 ${Object.keys(MEMBER_BODIES).length}편 (본문은 로그인한 재원생·학부모에게만)`);

/* 강사용 '글 사진 배치' 목록이 읽는 글 색인 (본문 있는 글만) */
fs.writeFileSync(path.join(OUT, 'posts-index.json'), JSON.stringify(liveAll.concat(liveM.filter(x => !liveAll.includes(x))).filter(hasBody).sort(byDate)
  .map(p => ({ no: p.logNo, title: cleanTitle(p.title), date: p.date || '', academy: p.academy || 'unique', cat: catById[p.cat]?.name || '', file: postFile(p) }))));

fs.writeFileSync(path.join(OUT, '_headers'), '/posts-index.json\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-cache\n'
  + '/awards/*\n  Access-Control-Allow-Origin: *\n' + '/certs/*\n  Access-Control-Allow-Origin: *\n'
  + '/growth/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-cache\n'
  // 2026-10-06 앱 화면 공통 스크립트(영어 전환·아이콘) — 주소에 ?v=내용지문 이 붙어 바뀌면 새 주소 → 1년 기억해도 안전 (tools/app_assets/build_assets.py)
  + '/app/*\n  Cache-Control: public, max-age=31536000, immutable\n'
  // 2026-10-22 학습여권·트래커 연령별 화면 글꼴(원본 fonts 브랜치 · tools/fonts/fontlib.py --web) — 앱 화면(구글 주소)에서 불러오므로 CORS 허용
  + '/app/fonts/*\n  Access-Control-Allow-Origin: *\n'
  // 2026-10-14 강사앱 껍데기는 늘 새 것 확인 (서비스워커가 끊겼을 때만 기억본 사용)
  + '/t/*\n  Cache-Control: no-cache\n');
// 2026-12-06 그림 목록은 저장소 + R2 창고(home/awards·certs·growth) 를 합쳐서 만듦 — 그림 파일은 R2 에 있고 functions/_media.js 가 내보냄
const R2LIST = {};
for (const pre of ['awards/', 'certs/photo/', 'growth/']) {
  let keys = null;
  for (let i = 0; i < 3 && !keys; i++) {
    try { const r = await fetch('https://unique-media.uniqueulsan.workers.dev/_index?prefix=home/' + pre); if (r.ok) keys = (await r.json()).keys.map(k => k[0].slice(5 + pre.length)); } catch (e) { /* 다시 */ }
  }
  if (!keys) { console.error('::error::R2 그림 목록을 못 받음 (' + pre + ') — 목록이 비지 않게 배포를 멈춤'); process.exit(1); }
  R2LIST[pre] = keys;
}
const listImgs = (dir, pre) => [...new Set([...(fs.existsSync(dir) ? fs.readdirSync(dir) : []), ...R2LIST[pre].filter(k => !k.includes('/'))])].filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort();
// 2026-10-03 미니 상장 캐릭터 그림 목록 (awards/<카드번호>.png → 미니 상장 화면이 카드 번호로 자동 연결)
{ const AW = path.join(OUT, 'awards'); fs.mkdirSync(AW, { recursive: true });
  fs.writeFileSync(path.join(AW, 'index.json'), JSON.stringify(listImgs(AW, 'awards/'))); }
// 2026-10-05 학습지수 10단계 성장 그림 세트 목록 (growth/<세트>/01~10.png + names.json → 학습 트래커가 학생별 세트 선택)
{ const GR = path.join(OUT, 'growth'); fs.mkdirSync(GR, { recursive: true });
  const has10 = new Set(R2LIST['growth/'].filter(k => k.endsWith('/10.png')).map(k => k.split('/')[0]));
  fs.readdirSync(GR).forEach(d => { if (fs.existsSync(path.join(GR, d, '10.png'))) has10.add(d); });
  const sets = [...has10].sort(), names = {};
  sets.forEach(d => { const f = path.join(GR, d, 'names.json'); if (fs.existsSync(f)) names[d] = JSON.parse(fs.readFileSync(f, 'utf8')); });
  fs.writeFileSync(path.join(GR, 'index.json'), JSON.stringify({ sets, names })); }
// 2026-10-04 상장 그림 틀 목록 (certs/photo/<학원>-<종류>.jpg → 큰 상장 화면이 자동 등록)
{ const PH = path.join(OUT, 'certs', 'photo'); fs.mkdirSync(PH, { recursive: true });
  fs.writeFileSync(path.join(PH, 'index.json'), JSON.stringify(listImgs(PH, 'certs/photo/'))); }

/* ───── 2026-11-24 개인정보처리방침 (원장님 승인: 재원생 퇴원 후 1년 · 책임자 김지연 원장 010-5179-8827 · 시행 2026-11-24) ───── */
{
  const S = (h, body) => `<section class="pv-sec"><h2>${h}</h2>${body}</section>`;
  page({
    file: 'privacy.html', active: '', withRail: false,
    title: '개인정보처리방침 | 유니크영어학원 · 유니크영어2관학원 · 엠베스트유곡학원',
    desc: '유니크영어학원·유니크영어2관학원·엠베스트유곡학원 홈페이지와 학원 앱의 개인정보처리방침 — 수집 항목, 이용 목적, 보관 기간, 처리 위탁, 보호책임자.',
    body: `<p class="breadcrumb"><a href="index.html">홈</a> / 개인정보처리방침</p>
<header class="cat-head"><span class="tag">안내</span><div class="row"><h1>개인정보처리방침</h1><p>유니크영어학원 · 유니크영어2관학원 · 엠베스트유곡학원(이하 '학원')은 홈페이지와 학원 앱에서 받는 개인정보를 아래와 같이 처리합니다.</p></div></header>
<div class="pv">
${S('1. 처리 목적', `<ul><li>신입 상담과 대기 순서 관리</li><li>재원생 학습 관리와 학부모 안내(학습 기록, 리포트)</li><li>수업 중 강사의 학생 확인(얼굴 사진)</li><li>홈페이지·앱 이용 중 남긴 의견에 대한 답변</li></ul>`)}
${S('2. 처리하는 개인정보 항목', `<ul><li><b>신입 대기 접수:</b> 학생 이름·학년·다니는 학교(유치원), 보호자 성함·휴대폰 번호, 영어 학습 경험, 상담 희망 시간, 남기신 메모</li><li><b>재원생 앱(로그인):</b> 학생 이름·학교·학년·반, 보호자 연락처 뒤 4자리(로그인용), 학습 기록, 선생님 지도 기록</li><li><b>재원생 얼굴 사진:</b> 등록할 때 받은 수업 관련 개인정보 동의에 따라, 강사가 학생을 확인하는 용도로 강사 화면에서만 씁니다. 홍보나 외부 게시에는 쓰지 않으며, 원하지 않으시면 말씀해 주세요. 바로 지워 드립니다.</li><li><b>의견 보내기:</b> 남기신 글과 사진</li></ul><p>홈페이지는 방문 기록을 분석하는 도구(분석용 쿠키 등)를 쓰지 않습니다.</p>`)}
${S('3. 보유 기간과 파기', `<ul><li><b>대기 접수:</b> 상담 종료 또는 접수 취소 후 1년</li><li><b>재원생 정보:</b> 퇴원 후 1년 — 학원 앱에 남은 학습 기록과 얼굴 사진, 학부모님이 보낸 사진·영상·녹음도 같습니다</li><li><b>백업 사본:</b> 지운 정보도 자료를 되살리기 위한 매일 백업에는 약 2주 동안 남았다가 지워집니다.</li><li>법령에 보존 의무가 있는 장부는 그 법령이 정한 기간 동안 보관합니다.</li></ul><p>보유 기간이 지나면 지체 없이 파기합니다. 학원은 매달 파기할 기록을 확인해 지우며, 전자 파일은 복구할 수 없게 지우고, 종이 서류는 파쇄합니다.</p><p>퇴원하면 학생 앱 주소와 학부모 리포트 링크는 바로 열리지 않게 막습니다.</p>`)}
${S('4. 제3자 제공', `<p>학원은 개인정보를 다른 곳에 제공하지 않습니다. 다만 법령에 따른 요청이 있는 경우는 예외로 합니다.</p>`)}
${S('5. 처리 위탁과 국외 이전', `<p>학원은 아래 서비스를 이용해 정보를 보관·처리합니다. 정보는 입력하는 순간 인터넷을 통해 각 서비스에 보관됩니다.</p><div class="pv-tbl"><table><thead><tr><th>맡긴 곳</th><th>하는 일</th><th>보관 위치</th></tr></thead><tbody>
<tr><td data-l="맡긴 곳">Google LLC</td><td data-l="하는 일">학습 기록·학생 얼굴 사진 저장(구글 시트), 학원 앱 운영</td><td data-l="보관 위치">미국</td></tr>
<tr><td data-l="맡긴 곳">Cloudflare, Inc.</td><td data-l="하는 일">홈페이지·학습 앱 운영, 학습 기록과 학부모님이 보낸 사진·영상·녹음 보관</td><td data-l="보관 위치">미국 등 Cloudflare 데이터센터</td></tr>
<tr><td data-l="맡긴 곳">Tally BV</td><td data-l="하는 일">신입 대기 접수지</td><td data-l="보관 위치">벨기에(유럽연합)</td></tr>
<tr><td data-l="맡긴 곳">네이버(주)</td><td data-l="하는 일">상담 예약</td><td data-l="보관 위치">대한민국 — 네이버 예약의 개인정보처리방침을 따름</td></tr>
</tbody></table></div><p>보유 기간은 3번과 같으며, 이전을 원하지 않으시면 대기 접수 대신 전화로 상담을 요청하실 수 있습니다.</p>`)}
${S('6. 정보주체(학생·보호자)의 권리', `<ul><li>언제든 자신의 개인정보에 대한 열람·정정·삭제·처리정지를 요청할 수 있으며, 학원은 지체 없이 처리합니다.</li><li>만 14세 미만 학생의 개인정보는 법정대리인(보호자)의 동의를 받아 처리하며, 보호자가 위 권리를 행사할 수 있습니다.</li></ul>`)}
${S('7. 안전성 확보 조치', `<ul><li>개인정보를 다루는 사람을 원장과 담당 강사로 제한합니다.</li><li>학생·학부모·강사 화면은 로그인(비밀번호)을 거쳐야 열리며, 학원 계정을 관리합니다.</li></ul>`)}
${S('8. 개인정보 보호책임자', `<p>김지연 원장 · <a href="tel:01051798827">010-5179-8827</a><br>개인정보와 관련한 문의·불만·피해 구제는 위 연락처로 요청해 주세요.</p>`)}
${S('9. 권익침해 구제 방법', `<ul><li>개인정보침해신고센터: 국번 없이 118 (privacy.kisa.or.kr)</li><li>개인정보분쟁조정위원회: 1833-6972 (www.kopico.go.kr)</li><li>대검찰청: 국번 없이 1301 · 경찰청: 국번 없이 182</li></ul>`)}
${S('10. 시행일', `<p>이 개인정보처리방침은 2026년 12월 22일부터 적용됩니다. (이전 방침: 2026년 12월 14일 ~ 12월 21일 — 바뀐 점: 강사가 학생을 확인하기 위한 얼굴 사진, 백업 사본 보관 기간)</p>`)}
</div>`
  });
}

/* ───── 2026-10-06 사이트맵(sitemap.html) + 메뉴·글 검색 색인(search-index.json) ─────
   원본: site.json(메뉴·분류·시리즈·학원) · shared/shortcuts.json(앱 화면) · posts.json(글) · 아래 SEARCH_EXTRA(자주 찾는 말)
   검색 화면 = src/search.js (모든 페이지 상단 🔍 · 단축키 / ) — 제목·설명·별칭으로 찾고, 같은 주제(tags)의 '연관 메뉴'를 함께 보여 줌 */
const SEARCH_TAGS = [            // [태그, 이 말이 제목·설명에 있으면 그 태그]
  ['unique', /유니크|영어|English|IXL|Class5|RAZ|Raz|클래스카드|ClassCard|학습여권|여권|미션/i],
  ['mbest', /엠베스트|수학|국어|과학|사회|메타수학|국어하다|매일국어|학교시험|트래커/i],
  ['login', /로그인|학생앱|학부모앱|강사앱|포털|우리 아이|PIN/i],
  ['report', /리포트|리뷰|성장|그로스|GrowthLog|좌표|사례/i],
  ['study', /학습|공부|미션|여권|트래커|과제|IXL|Class5|RAZ|ClassCard|진도/i],
  ['parent', /학부모|우리 아이|상담|교습비|수강료|전화|오시는/i],
  ['teacher', /강사|선생님|수업 중|관리|업로드|정산|인쇄|권한|일지/i],
  ['join', /신입|진단|레벨|등록|상담|둘러보기|처음/i],
  ['info', /공지|안내|교습비|수강료|등록번호|주소|지도|전화|소개/i],
];
const tagsOf = t => SEARCH_TAGS.filter(([, re]) => re.test(t)).map(([k]) => k);
const SEARCH_EXTRA = [            // 자주 찾는 말 → 바로 그 자리 (메뉴 이름과 다른 말로 찾는 경우)
  { t: '교습비 · 수강료 안내', d: '교육청 신고 기준 교습비 게시 · 학원등록번호', u: 'tuition.html', g: '학원 정보', k: '수강료 원비 학원비 가격 비용 교습비 등록번호' },
  { t: '신입 대기 접수 (2027학년도 · 키즈 · 브릿지)', d: '유니크영어 1관·2관 — 2027 초1·초3·초5·중1·고1(2월 개강 예약) · 유니크 키즈 화·목 · 유니크 브릿지 토요일 · 주말 상담', u: 'waitlist.html', g: '학원 정보', k: '대기 대기명단 신입 등록 접수 사전예약 상담 예약 정원 마감 탈리 입학 키즈 액티비티 유치부 브릿지 토요일 초등준비' },
  { t: '유니크 런처 · 개인 태블릿 세팅', d: '공부 화면만 열리는 태블릿 · 학부모 PIN 부모님 시간 사용법', u: 'launcher.html', g: '학원 정보', k: '런처 태블릿 잠금 개인 태블릿 학부모 PIN 부모님 시간 갤럭시탭 유튜브 게임 차단' },
  { t: '차량 운행 노선 · 통학버스', d: '요일별 정류장 · 승하차 시각 · 인쇄 · 엑셀 내려받기', u: 'bus.html', g: '학원 정보', k: '차량 통학 버스 셔틀 노선 등원 하원 승차 하차 정류장 픽업 시간표' },
  { t: '상담 예약 (네이버 예약)', d: '유니크영어 · 엠베스트유곡 — 원하는 날짜·시간을 골라 예약', u: '#consult', g: '학원 정보', k: '상담 예약 신청 네이버 레벨테스트 방문 입학 등록' },
  { t: '전화 상담 · 문의', d: '유니크 태화초 · 유니크2관 울산초 · 엠베스트 태화초 뒤 — 누르면 전화', u: '#consult', g: '학원 정보', k: '전화 연락처 번호 상담 문의 레벨테스트' },
  { t: '오시는 길 · 캠퍼스 주소', d: '유곡동 세 캠퍼스 주소와 지도', u: 'index.html#campus', g: '학원 정보', k: '주소 위치 지도 찾아오는 길 캠퍼스 1관 2관' },
  { t: '학생앱 · 학부모앱 설치', d: '유니크 · 엠베스트 학생앱과 학부모앱 — 휴대폰 홈 화면에 추가', u: 'login.html', g: '로그인 · 앱', k: '앱 설치 학생앱 학부모앱 어플 다운로드 홈화면' },
  { t: '로그인 (역할 고르기)', d: '학생 · 학부모 · 선생님 로그인 버튼 6개', u: 'login.html', g: '로그인 · 앱', k: '로그인 접속 입구 비밀번호 아이디' },
  { t: '바로가기 · QR 모음', d: '휴대폰 홈 화면에 앱처럼 설치 · QR 인쇄', u: 'qr.html', g: '로그인 · 앱', k: 'QR 큐알 설치 홈화면 앱 바로가기' },
  { t: '개인정보처리방침', d: '수집 항목 · 보관 기간 · 처리 위탁 · 보호책임자', u: 'privacy.html', g: '학원 정보', k: '개인정보 처리방침 정보보호 동의 보관 파기' },
  { t: '사이트맵 · 전체 메뉴', d: '홈페이지와 앱의 모든 메뉴를 한눈에', u: 'sitemap.html', g: '페이지', k: '사이트맵 전체 메뉴 목차' },
  { t: '🧭 학원 둘러보기 투어', d: '처음 오신 분 — 홈페이지 단추를 하나씩 짚으며 두 학원·학습시스템·받는 화면 소개', u: 'tour-intro.html', g: '페이지', k: '사용법 투어 설명 도움말 단추 버튼 가이드 안내 처음 사용방법 매뉴얼' },
  { t: '유니크 블로그 (네이버)', d: '유니크영어학원 네이버 블로그 전체 글', u: site.blog.home, g: '학원 정보', k: '블로그 네이버 글', ext: 1 },
  ...(site.blog.mbestHome ? [{ t: '엠베스트 블로그 (네이버)', d: '엠베스트유곡학원 네이버 블로그 전체 글', u: site.blog.mbestHome, g: '학원 정보', k: '블로그 네이버 글', ext: 1 }] : []),
];
{
  const S = [];
  const add = (o) => { const text = `${o.t} ${o.d || ''} ${o.k || ''}`; S.push({ ...o, tg: tagsOf(text) }); };
  // ① 페이지
  add({ t: '홈', d: '두 학원 소개 · 최근 글 · 성장사례 · 오시는 길', u: 'index.html', g: '페이지', k: '처음 메인' });
  add({ t: '유니크영어 소개', d: U.lead || '영어 사용 능력 — Reading · Writing · Speaking', u: 'unique.html', g: '페이지', k: '유니크영어학원 1관 2관 영어학원 Unique English' });
  add({ t: '엠베스트유곡 소개', d: M.lead || '학교시험과 공부 습관 — 자기주도 학습관리', u: 'mbest.html', g: '페이지', k: '엠베스트유곡학원 수학 국어 과학 사회 Mbest' });
  add({ t: '학습시스템', d: 'PLAN → DO → CHECK → REVIEW → NEXT · 학습여권 · GrowthLog', u: 'system.html', g: '페이지', k: '학습 흐름 계획 실행 점검 시스템' });
  add({ t: '성장사례', d: '학생 성장 소식 · 대회 · 장학생', u: 'growth.html', g: '페이지', k: '성장 사례 수상 결과' });
  for (const c of site.categories) add({ t: c.name, d: c.card || c.desc, u: c.file, g: '글 분류', k: `${c.short || ''} ${c.en || ''}` });
  for (const x of site.series || []) add({ t: x.name, d: x.desc || x.card || '', u: `series-${x.id}.html`, g: '시리즈', k: x.en || '' });
  SEARCH_EXTRA.forEach(add);
  // ② 앱 화면 (바로가기 원본 — /go/<id> 가 로그인 후 그 화면으로 보냄)
  const GN = { student: '학생', parent: '학부모', teacher: '강사', public: '공개 · 신입' };
  for (const it of SHORTCUTS.filter(x => x.group !== 'teacher')) add({   /* 2026-10-12 강사 화면은 공개 검색·사이트맵에서 뺌 — 강사는 로그인 · qr.html 로 */ t: it.title, d: it.desc || '', u: `go/${it.id}`, g: `앱 화면 · ${GN[it.group] || it.group}`, k: `${it.en || ''} ${it.short || ''}`, who: it.group });
  // ③ 학습 사이트 (외부)
  for (const [key, list] of Object.entries(site.studentLinks || {})) if (Array.isArray(list))
    for (const l of list) add({ t: l.name, d: `${key === 'mbest' ? '엠베스트' : '유니크'} 학습 사이트 바로가기${l.note ? ' · ' + l.note : ''}`, u: l.url, g: '학습 사이트', ext: 1, k: key === 'mbest' ? '엠베스트 학습' : '유니크 영어 학습' });
  // ④ 글
  for (const p of liveAll.slice().sort(byDate)) add({ t: cleanTitle(p.title), d: `${p.academy === 'mbest' ? '엠베스트' : (catById[p.cat]?.name || '유니크')} · ${fmtDate(p.date)}`, u: postHref(p), g: '글', ext: hasBody(p) ? 0 : 1, k: p.summary || '' });
  fs.writeFileSync(path.join(OUT, 'search-index.json'), JSON.stringify(S));
  fs.copyFileSync(path.join(SRC, 'search.js'), path.join(OUT, 'search.js'));
  // 🦄 유니에게 물어보기 (2026-12-04 원장님 확정 질문 은행) — 화면 src/ask.js · 답 src/ask-unique.json (원본 검토 시트 https://claude.ai/artifact/PZmCKQp2DJvdD21s45Wdd6)
  fs.copyFileSync(path.join(SRC, 'ask.js'), path.join(OUT, 'ask.js'));
  fs.copyFileSync(path.join(SRC, 'ask-unique.json'), path.join(OUT, 'ask-unique.json'));

  // 🧭 사용법 투어 — src/tour.json(설명 원본 · tracks/screenGroups 의 aud) + src/tour.js(엔진) + src/tour-page.html(앱 화면 모형)
  //   2026-10-20 원장님: 노출 범위를 나눔 — 같은 데이터에서 페이지 4개 (데이터 중복 없음)
  //   tour-intro.html  완전 외부 소개용 (aud intro)  — 홈페이지 하단·사이트맵·검색에 연결, 검색엔진 등록
  //   tour-family.html 학부모·학생용 (aud family)    — 로그인 페이지 · 학생앱 ⋯ 에서, noindex
  //   tour-staff.html  학원 내부용 (aud staff)       — 강사앱 ⋯ 에서, 강사 PIN 문 · noindex · robots 제외
  //   tour.html        처음 만든 전체판 (aud public) — 그대로 두되 공개 링크에서는 빼고 noindex
  {
    const TOUR = JSON.parse(fs.readFileSync(path.join(SRC, 'tour.json'), 'utf8'));
    fs.writeFileSync(path.join(OUT, 'tour-data.json'), JSON.stringify(TOUR));
    fs.copyFileSync(path.join(SRC, 'tour.js'), path.join(OUT, 'tour.js'));
    const TPL = fs.readFileSync(path.join(SRC, 'tour-page.html'), 'utf8');
    const EXEC = site.gate.split('?')[0];
    const swap = (t, tag, v) => v == null ? t : t.replace(new RegExp(`<!--${tag}-->[\\s\\S]*?<!--/${tag}-->`), v);
    const mk = ({ file, aud, title, desc, eb = '', h1, lead, index = false }) => {
      let h = head({ title, desc, file });
      if (!index) h = h.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<meta name="robots" content="noindex,nofollow">');
      h = h.replace('<body class="', `<body class="aud-${aud} `);
      let body = TPL.replace('<!--TOUR_EB-->', eb);
      body = swap(swap(body, 'TOUR_H1', h1), 'TOUR_LEAD', lead);
      return h + '\n' + topbar('tour.html')
        + `\n<script>window.TOUR_MOCK=1;window.TOUR_AUD='${aud}';window.TOUR_EXEC='${EXEC}';window.TOUR_INLINE=${JSON.stringify(TOUR).replace(/</g, '\\u003c')};</script>\n<script src="tour.js?v=${CSS_VER}"></script>\n<main class="tour-main">\n`
        + body + '\n</main>\n' + footer().replace(`<script src="tour.js?v=${CSS_VER}" defer></script>\n`, '');
    };
    const PAGES = [
      { file: 'tour-intro.html', aud: 'intro', index: true, title: '학원 둘러보기 투어 | 유니크영어 · 엠베스트유곡', desc: '처음 오신 분을 위한 유니크영어·엠베스트유곡 홈페이지 둘러보기 — 두 학원 소개, 학습시스템, 차량 노선, 등록하면 받는 학습 화면 미리보기.',
        eb: 'WELCOME TOUR · 처음 오신 분께 · ', h1: '처음이시라면,<br><em>천천히 둘러보세요</em>', lead: '홈페이지의 단추를 <b>하나씩 짚어 가며</b> 두 학원과 학습 흐름을 소개해 드려요. 등록하면 아이와 학부모님이 받는 화면도 <b>미리</b> 보여 드려요.' },
      { file: 'tour-family.html', aud: 'family', title: '학생 · 학부모 사용법 투어 | 유니크영어 · 엠베스트유곡', desc: '재원생과 학부모님을 위한 로그인 · 학습여권 · 학습 트래커 · 우리 아이 공간 사용법 투어.',
        eb: 'STUDENTS & PARENTS · 학생 · 학부모용 · ', h1: '로그인부터 매일 기록까지,<br><em>단추 하나하나</em>', lead: '로그인 · 학습여권 도장 · 학습 트래커 · 우리 아이 공간을 <b>화면 그대로 옮긴 모형</b> 위에서 하나씩 짚어 드려요.' },
      { file: 'tour-staff.html', aud: 'staff', title: '강사용 사용법 투어 | 유니크 · 엠베스트 (내부)', desc: '학원 내부용 — 강사앱 · 신기능 · 등불지기 · 원장 화면 사용법 투어',
        eb: '🔒 학원 내부용 · STAFF ONLY · ', h1: '선생님의 하루,<br><em>단추 하나하나</em>', lead: '강사앱 · 수업 카드 · 새 기능 · <b>🕯 등불지기</b> · 원장 화면까지 — 학원 안에서만 보는 사용법이에요.' },
      { file: 'tour.html', aud: 'public', title: '사용법 투어 (전체) | 유니크영어 · 엠베스트유곡', desc: '유니크영어·엠베스트유곡 홈페이지와 학생·학부모·강사 앱의 단추 하나하나를 화면 위에서 짚어 주는 라이브 사용법 투어 (전체판).',
        eb: 'ALL TOURS · 전체판 · ' },
    ];
    PAGES.forEach(P => fs.writeFileSync(path.join(OUT, P.file), mk(P)));
    built.push('tour-intro.html');   // 사이트맵·검색엔진에는 외부 소개용만
  }

  // sitemap.html — 사람이 보는 전체 메뉴
  const li = (u, t, d, ext) => `<li><a href="${esc(u)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>${d ? `<small>${esc(d)}</small>` : ''}</li>`;
  const box = (title, en, items, cls = '') => `<section class="sm-box ${cls}"><h2 data-noi18n>${esc(title)} <small>${esc(en)}</small></h2><ul>${items.join('')}</ul></section>`;
  const scBy = g => SHORTCUTS.filter(x => x.group === g).map(x => li(`go/${x.id}`, x.title, x.desc));
  const links = k => ((site.studentLinks || {})[k] || []).map(l => li(l.url, l.name, l.note, 1));
  const n = c => inCat(c.id).length;
  page({
    file: 'sitemap.html', active: 'sitemap.html', withRail: false,
    title: '사이트맵 · 전체 메뉴 | 유니크영어 · 엠베스트유곡',
    desc: '유니크영어학원 · 엠베스트유곡학원 홈페이지와 학습 앱의 모든 메뉴를 한눈에 — 학원 소개, 학습시스템, 글 분류, 로그인, 학생·학부모·강사 화면.',
    body: `<div class="sm-head"><h1>사이트맵 <small>Sitemap</small></h1>
<p>홈페이지와 학습 앱의 모든 메뉴입니다. 찾는 말이 있으면 바로 검색해 보세요.</p>
<form class="sm-search" data-search-inline role="search"><input type="search" placeholder="예: 수강료, 학습여권, 리포트, IXL, 상담" aria-label="메뉴·글 검색"><button type="submit">검색</button></form></div>
<div class="sm-grid">
${box('학원 소개', 'About', [li('index.html', '홈', '두 학원 · 최근 글 · 오시는 길'), li('unique.html', '유니크영어', '태화초 · 울산초(2관)'), li('mbest.html', '엠베스트유곡', '태화초 뒤'), li('growth.html', '성장사례', ''), li('tuition.html', '교습비 게시', '교육청 신고 기준 · 등록번호'), li('bus.html', '차량 운행 노선', '요일별 정류장 · 시각 · 내려받기'), li('launcher.html', '유니크 런처', '공부만 되는 태블릿 · 개인 태블릿 세팅 · 부모님 시간'), li('index.html#campus', '오시는 길', ''), li('#consult', '상담 예약 · 전화 문의', '네이버 예약')], 'u-vars')}
${box('학습시스템', 'Learning System', [li('system.html', '학습 흐름', 'PLAN → DO → CHECK → REVIEW → NEXT'), ...links('unique'), ...links('mbest')])}
${box('글 분류', 'Blog Categories', site.categories.map(c => li(c.file, c.name, `${c.short || ''} · ${n(c)}편`)))}
${box('시리즈', 'Series', (site.series || []).map(x => li(`series-${x.id}.html`, x.name, '')))}
${box('로그인 · 바로가기', 'Log in · Apps', [li('login.html', '로그인 (역할 고르기)', '학생 · 학부모 · 선생님'), li('tour-intro.html', '🧭 학원 둘러보기 투어', '처음 오신 분 — 단추 하나하나 화면 위에서'), li('tour-family.html', '🧭 학생 · 학부모 사용법 투어', '로그인 · 학습여권 · 학습 트래커 · 우리 아이'), li('guide/', '📚 학습 앱 학부모 안내', 'Unique Station · Grammar Gym · 로직라이팅 · 아틀리에 · 또렷 · 수학다짐 · 토익'), li('qr.html', 'QR · 바로가기 모음', '휴대폰 홈 화면 설치'), li(site.apps.unique.student, '유니크 학생앱', '설치형'), li(site.apps.unique.parent, '유니크 학부모앱', '설치형'), li(site.apps.mbest.student, '엠베스트 학생앱', '설치형'), li(site.apps.mbest.parent, '엠베스트 학부모앱', '설치형'), ...SHORTCUTS.filter(x => x.group === 'public' && !['home', 'login'].includes(x.id)).map(x => li(`go/${x.id}`, x.title, x.desc))])}
${box('학생 화면', 'For Students', scBy('student'))}
${box('학부모 화면', 'For Parents', scBy('parent'))}
${box('선생님', 'For Teachers', [li('login.html', '선생님 로그인', '강사 화면은 로그인 후 메뉴에서')])}
</div>`
  });
}

/* ───── sitemap · robots ───── */
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${built.filter(f => f !== 'login.html').map(f => `<url><loc>${site.siteUrl}/${f === 'index.html' ? '' : f}</loc></url>`).join('\n')}
</urlset>`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /tour-staff.html\nDisallow: /tour-staff\nSitemap: ${site.siteUrl}/sitemap.xml\n`);

console.log(`✅ ${built.length}개 페이지 생성 (글 본문 ${postPages}편) → home/dist  (유니크 글 ${live.length}편 · 엠베스트 글 ${liveM.length}편, 링크 연결 ${liveAll.filter(p => p.url).length}편)`);

/* ───── 2026-11-03 안전장치: 앱 화면(dist-apps)의 <script> 문법 검사 — 한 글자 실수로 태블릿 전체가 멈춘 일(11-02) 다시 없게. 오류면 빌드 실패 → 배포 안 됨 ───── */
{
  const vm = await import('vm');
  const APPS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist-apps');
  const bad = [];
  const walk = d => fs.existsSync(d) && fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const f = path.join(d, e.name);
    if (e.isDirectory()) return walk(f);
    if (!/\.html$/.test(e.name)) return;
    const h = fs.readFileSync(f, 'utf8');
    for (const m of h.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?:application\/(?:ld\+)?json|text\/template)")[^>]*>([\s\S]*?)<\/script>/g)) {
      try { new vm.Script(m[1]); } catch (err) { bad.push(`${path.relative(APPS, f)}: ${err.message}`); }
    }
  });
  walk(APPS);
  if (bad.length) { console.error('❌ 앱 화면 스크립트 문법 오류:\n' + bad.join('\n')); process.exit(1); }
  console.log('✅ 앱 화면 스크립트 문법 검사 통과');
}
