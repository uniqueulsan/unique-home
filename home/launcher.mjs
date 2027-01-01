// 유니크 태블릿 런처 (2026-10-25) — 학원 태블릿 첫 화면 3종 + 잠금 앱(tablet/android) 연결
//   유니크 학생    https://utab.unique-home.pages.dev/  학습여권 + 학습 사이트·앱 + 수업 도구 + 📷 QR
//   엠베스트 학생  https://mtab.unique-home.pages.dev/  학습 트래커 + 엠베스트 강의 + 학습 사이트·앱 + 수업 도구
//   선생님         https://ttab.unique-home.pages.dev/  수업 · 학습 사이트 띄우기 · 도구 · 학생 화면 · 엠베스트 · 기록 · 운영 · 원장 + 🔧 이 태블릿
//  · 원본: shared/tablet-launcher.json (순서·아이콘·영어 이름·설치 앱 이름) + shared/student-links.json(사이트 주소) + shared/shortcuts.json(강사 화면 주소)
//  · 태블릿 앱(유니크 태블릿 APK) 안에서 열리면 window.UTab 이 생김 → 설치 앱 찾기 · 앱/크롬으로 열기 · 허용 목록 적용 · QR · 기기 설정
//    브라우저에서 그냥 열면 보통 링크로 동작 (주소창에서 미리 보기 가능)
//  · utab 에는 설치 QR 페이지(/setup.html)와 APK(/app/unique-tablet.apk · version.json — tablet/dist 에서 복사)도 같이 올림
//  · 빌드 결과 home/dist-apps/<utab|mtab|ttab>/ → deploy-home.yml 이 dist-apps 폴더를 모두 branch 별칭으로 배포
//  · buildTeacherApp 이 dist-apps 를 지우고 만들기 때문에 반드시 그 뒤에 부를 것
// 공용 도우미 (shared/kit — 2026-12-07 공통 기능 모듈화)
import { esc } from '../shared/kit/html.js';
import fs from 'fs';
import path from 'path';
import { TAPP_URL } from './tapp.mjs';

export const UTAB_URL = 'https://utab.unique-home.pages.dev/';
export const MTAB_URL = 'https://mtab.unique-home.pages.dev/';
export const TTAB_URL = 'https://ttab.unique-home.pages.dev/';
// 설치 QR 에 들어가는 값 — 앱 서명 키(tablet/android/keystore/unique-tablet.jks)를 바꾸면 이 값도 바꿔야 함
//   keytool -exportcert -keystore unique-tablet.jks -alias unique-tablet | openssl dgst -sha256 -binary | base64 | tr '+/' '-_' | tr -d '='
const SIGN_SUM = 'AvsGM9noM5l4wxuXBE6pMwo-4VvOIItGApDLR8GRM2s';

const jsJson = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\//g, '\\/');

// 선 아이콘 (홈페이지 build.mjs GI 와 같은 그림체 — 1.8 선, 둥근 끝)
const P = {
  train: '<rect x="4" y="9" width="10" height="7" rx="2"/><rect x="14" y="5" width="6" height="11" rx="1.2"/><path d="M7 9V5.5h3V9M15.5 8h3"/><circle cx="7" cy="18.5" r="1.8"/><circle cx="12" cy="18.5" r="1.8"/><circle cx="17.5" cy="18.5" r="1.8"/><path d="M2 21.5h20"/>',   // 2026-11-12 Unique Station
  passport: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><circle cx="12" cy="10" r="3.2"/><path d="M8.5 16.5h7"/>',
  rocket: '<path d="M12 3c3 2 5 5.5 5 10l-2 3H9l-2-3c0-4.5 2-8 5-10z"/><circle cx="12" cy="10" r="1.8"/><path d="M9 16l-2.5 4M15 16l2.5 4M12 16v5"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M9 12h2M13 12h2M9 16h2M13 16h2"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="6" y="7" width="5" height="4" rx=".6"/><rect x="13" y="7" width="5" height="6" rx=".6"/><rect x="6" y="13" width="5" height="4" rx=".6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.1-.9-1.6-.9-2.6 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.3" r="1"/><circle cx="14.5" cy="7.3" r="1"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.5-1.5a4 4 0 0 1-5-5l2.5 2.5 2-2z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
  cards: '<rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/>',
  abc: '<path d="M3 17l4-11 4 11M4.5 13h5"/><path d="M14 8h4a2 2 0 0 1 0 4h-4zM14 12h4.5a2 2 0 0 1 0 4H14z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  pen: '<path d="M4 20l1-4L17 4l3 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
  card: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.2"/><path d="M5.8 16c.6-1.8 1.8-2.6 3.2-2.6s2.6.8 3.2 2.6M14.5 9h4M14.5 12.5h3"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  puzzle: '<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v6H4v-6h2a2 2 0 1 0 0-4H4V6h6z"/>',
  trend: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
  stairs: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  heart: '<path d="M12 20c-4-2.5-8-5.5-8-10a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 4.5-4 7.5-8 10z"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/>',
  door: '<path d="M5 21V4a1 1 0 0 1 1-1h9l3 2v16"/><path d="M3 21h18M12 12h.01"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  ttr: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M9.5 15.5q2.5 1.8 5 0"/>',   // 2026-11-12 또렷 (두 눈 또렷)
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4M14 13.5h3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.8 3 2.6 3.5 5.2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[k] || P.globe}</svg>`;

// 크롬 허용 목록용 도메인 (play.class5.co.kr → class5.co.kr, www.canva.com → canva.com)
function baseDomain(u) {
  const h = (/^https?:\/\//.test(u) ? new URL(u).hostname : u).replace(/^www\./, '');
  const p = h.split('.');
  const kr2 = p.length >= 3 && /^(co|or|go|ac|ne|re|pe)$/.test(p[p.length - 2]);
  return p.slice(kr2 ? -3 : -2).join('.');
}

/* 2026-10-28 화면 디자인 (원장님 선택: 여권 틀 + 색 블록 앱) — 학원 색은 THEME 를 따라감 */
const DESIGN = `/* 2026-10-28 디자인: 여권 틀(A) + 색 블록 앱(B) — 학원 색은 THEME(--plum·--heroB)를 따라감 */
:root{--foil:#D8B45C;--paper:#EEF2EC;--ink:#24202B;--sub:#5F5868;--pline:#CFD8CC;--cv1:var(--plum);--cv2:var(--heroB)}
html body{background:var(--paper);color:var(--ink);font-family:'Gowun Dodum','Noto Sans KR',sans-serif;
  background-image:repeating-radial-gradient(circle at 78% 40%,rgba(40,30,50,.035) 0 2px,transparent 2px 9px),repeating-linear-gradient(115deg,rgba(40,30,50,.03) 0 1px,transparent 1px 14px)}
/* 머리 · 바닥 = 표지 색 */
.top{background:linear-gradient(90deg,rgba(var(--hbrgb),0.92) 0,rgba(var(--hbrgb),0.7) 22%,transparent 42%,transparent 80%,rgba(var(--hbrgb),0.85) 100%),url(/art/banner.webp) center 62%/cover no-repeat,var(--cv2);border-bottom:3px solid var(--foil);padding:18px 28px;min-height:170px;align-items:flex-start}
.in .me{background:rgba(var(--hbrgb),0.82);border-radius:12px;padding:6px 14px}
.brand b,.clock b{text-shadow:0 2px 10px rgba(0,0,0,.45)}.brand small,.clock small,.me small,.me b{text-shadow:0 1px 6px rgba(0,0,0,.5)}
.brand b{font-family:'Gowun Batang',serif;font-weight:700;font-size:26px;color:var(--foil);letter-spacing:.04em}
.brand small,.clock small,.me small{color:rgba(255,255,255,.72)}
/* 2026-11-15 시계 아래 태블릿 이름 · 런처 버전 · 플레이스토어 학원 계정 */
.clock .devc{display:block;margin-top:6px;font-size:14px;font-weight:700;color:#fff!important;white-space:nowrap}.clock .devc:empty{display:none}.clock .devc.bad{color:#FFC2B8!important}
.sbar .clock .devc{color:var(--sub)!important;font-size:13px}.sbar .clock .devc.bad{color:#A33!important}
html.out .sbar .clock .devc{color:#fff!important;font-size:14px}html.out .sbar .clock .devc.bad{color:#FFC2B8!important}
.clock b{font-family:'Gowun Batang',serif;color:#fff;font-size:32px}
.me b{color:var(--foil);font-family:'Gowun Batang',serif;font-size:21px}
.swapac{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--foil);background:transparent;color:var(--cv2);font-weight:700;border-radius:12px;padding:8px 14px;font-size:15px;white-space:nowrap}.swapac svg{width:18px;height:18px}.swapac[hidden]{display:none}
.endbtn{background:var(--foil)!important;color:var(--cv2)!important;border-radius:12px!important;font-weight:700!important}
.qr,.hand{background:transparent!important;color:var(--foil)!important;border-color:var(--foil)!important}
.top .tappbtn{background:var(--foil)!important;color:#2F1C33!important;margin-left:auto}.top .tappbtn+.hand{margin-left:0}
.foot{background:var(--cv2);color:rgba(255,255,255,.75);border-top:3px solid var(--foil)}
.fin{background:var(--foil)!important;color:var(--cv2)!important;border:0!important;border-radius:12px!important}
.door{background:transparent!important;color:var(--foil)!important;border-color:var(--foil)!important}
h2{font-family:'Gowun Batang',serif!important;color:var(--cv1)!important;font-size:22px!important}
h2 small{font-family:'Gowun Dodum',sans-serif!important;color:var(--sub)!important}
/* 학생: 왼쪽 = 여권 표지 */
.stu{gap:0;padding:22px 28px;align-items:stretch}
.left{background:radial-gradient(120% 90% at 30% 10%,var(--cv1) 0,var(--cv2) 100%);border-radius:22px 6px 6px 22px;padding:22px;color:#F5EEF6;box-shadow:inset -10px 0 18px -10px rgba(0,0,0,.45);position:relative}
.left::before{content:"";position:absolute;top:10px;right:10px;bottom:10px;left:10px;border:1.5px solid rgba(216,180,92,.55);border-radius:16px 4px 4px 16px;pointer-events:none}
.left h2{color:var(--foil)!important}.left h2 small{color:rgba(255,255,255,.7)!important}
.hero{background:transparent;border:0;border-bottom:1px solid rgba(216,180,92,.45);border-radius:0;padding:10px 6px 22px;align-items:center;text-align:center}
.hero .ic{width:84px;height:84px;border-radius:50%;background:transparent;border:2px solid var(--foil);color:var(--foil)}
.hero .ic svg{width:44px;height:44px}
.hero .ht b{font-family:'Gowun Batang',serif;font-weight:700;font-size:44px;color:var(--foil);letter-spacing:.06em}
.hero .ht i{color:#EFE2BC;letter-spacing:.18em;font-size:15px}
.hero .ht small{color:rgba(255,255,255,.75)}
.hero .go{align-self:center;background:var(--foil);color:var(--cv2);border-radius:12px;font-weight:700}
.lecture{background:rgba(255,255,255,.08);border:1.5px solid var(--foil);color:#fff}.lecture small{color:rgba(255,255,255,.75)}.lecture .ic{background:var(--foil);color:var(--cv2)}
.gate{background:rgba(255,255,255,.07);border:1.5px dashed var(--foil);color:#F3E3B5;border-radius:12px}
.gate.ask{background:none;border:0}.gate.ask button{background:var(--foil);color:var(--cv2);border-radius:12px;font-family:'Gowun Batang',serif}
.gate.done{background:rgba(120,200,150,.15);border:1.5px solid #8FD3A8;color:#BFF0CF}
.start{background:#FBF8F0;color:var(--ink);border-radius:14px;border:0}
.start h2{color:var(--cv1)!important}.start h2 small{color:var(--sub)!important}
.in .left .today,.routine{background:rgba(255,255,255,.07);border:1px solid rgba(216,180,92,.35);border-radius:12px;color:#F5EEF6}
.routine li{border-color:rgba(216,180,92,.25)!important}.routine li small{color:rgba(255,255,255,.7)!important}
.left .tb li{border-color:rgba(216,180,92,.25)}.left .tb li b{color:var(--foil)}.left .tb .lv,.left .tb .empty{color:rgba(255,255,255,.7)}.left .tb .due{color:var(--foil)}.left .tb h4{color:var(--foil)}
.left .chips span{background:rgba(255,255,255,.1);color:#F5EEF6;border-color:rgba(216,180,92,.4)}
.left .chips span.ok{background:rgba(120,200,150,.22)}
.hello{color:rgba(255,255,255,.75);font-family:'Gowun Batang',serif;text-align:center}
/* 오른쪽 = 비자 면, 앱 = 색 블록 */
.stu .right{background:rgba(255,255,255,.55);border-radius:6px 22px 22px 6px;padding:22px 26px;border:1px solid var(--pline);border-left:2px dashed #B9C4B5}
.right .grid{gap:16px}
.right .tile{--c:#5A6072;--t:#fff;background:var(--c);border:0;border-radius:22px;color:var(--t);min-height:178px;box-shadow:0 6px 0 rgba(0,0,0,.14)}
.right .tile:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.14)}
.right .tile .ic{width:58px;height:58px;border-radius:18px;background:rgba(255,255,255,.22);color:var(--t)}
.right .tile .ic svg{width:34px;height:34px}
.right .tile .nm{font-family:'Gowun Batang',serif;font-weight:700;font-size:28px;color:var(--t)}
.right .tile .en{color:var(--t);opacity:.85;font-size:14px}
.right .tile .nt{color:var(--t);opacity:.9;font-size:14px}
.right .tile .myid{background:rgba(255,255,255,.2);border:0;color:var(--t);border-radius:10px}
.right .tile .tag{background:rgba(255,255,255,.25);color:var(--t)}
.right .tile .howto{background:#fff!important;border:0;color:var(--c);border-radius:999px;font-size:14px}
.right .tile>.badge{background:rgba(255,255,255,.95);color:var(--c)}
.right .tile.t{border:3px dashed rgba(255,255,255,.75)}
.right [data-log="IXL"]{--c:#1E8A4C}
.right [data-log="Class5"]{--c:#D9472F}
.right [data-log="ClassCard"]{--c:#2D6BD8}
.right [data-log="AutoVoca"]{--c:#7448D0}
.right [data-log="Raz-Plus"]{--c:#F2A516;--t:#3A2500}
.right [data-log="Raz-Plus"] .howto{color:#3A2500}
.right [data-log="매일국어"]{--c:#0E8A8A}
.right [data-log="수학다짐"]{--c:#1E8A4C}
.right [data-log="메타수학"],.right [data-log="메타수학 학생홈"],.right [data-log="메타채점"]{--c:#2D6BD8}
.right [data-log="EBS 중학"],.right [data-log="EBS 초등"]{--c:#D9472F}
.right [data-log="국어하다"]{--c:#7448D0}
.right [data-log="Quiz Battle"],[data-site="Quiz Battle"]{--c:#D9472F}.right [data-log="필기체 쓰기"],[data-site="필기체 쓰기"]{--c:#2D6BD8}.right [data-log="텍스트 아틀리에"],[data-site="텍스트 아틀리에"]{--c:#7448D0}
.right [data-log="Unique Station"],[data-site="Unique Station"]{--c:#D9472F}.right [data-log="Logic Writing"],[data-site="Logic Writing"]{--c:#0E8A8A}.right [data-log="TOEIC Step Up"],[data-site="TOEIC Step Up"]{--c:#2D6BD8}.right [data-log="Grammar Gym"],[data-site="Grammar Gym"]{--c:#3B4BA8}.right [data-log="하루국어 진단"],[data-site="하루국어 진단"]{--c:#1E8A5A}.right [data-log="하루국어"],[data-site="하루국어"]{--c:#1E8A4C}.right [data-log="하루영단어"],[data-site="하루영단어"]{--c:#0E8A8A}.right [data-log="유니크 뱅크"],[data-site="유니크 뱅크"]{--c:#7448D0}.right [data-log="또렷"],[data-site="또렷"]{--c:#F2A516;--t:#3A2500}   /* 2026-11-12 원장님 '단추 색 돌아보기' — 새 앱도 앱 도장 6색(초록·빨강·파랑·보라·노랑·청록) 안에서. 또렷 = 노랑(로고 노랑 · Raz 처럼 선생님이 열 때만) */
.right .tools .tile{--t:var(--ink);background:#fff;box-shadow:none;border:1.5px solid var(--pline);min-height:auto}
.right .tools .tile .ic{background:var(--plum2);color:var(--cv1)}
.right .tools .tile .nm{font-size:19px}
.right .tools .tile .howto{color:var(--cv1);border:1.5px solid var(--pline)}
.locked .right .tile{opacity:.35;filter:saturate(.25)}
/* 팝업 */
.sheet{border-radius:18px}.sheet h3{font-family:'Gowun Batang',serif;color:var(--cv1)}
.bye{background:radial-gradient(120% 90% at 30% 10%,var(--cv1) 0,var(--cv2) 100%)}.bye b{font-family:'Gowun Batang',serif;color:var(--foil)}
/* 선생님 화면: 머리 · 바닥만 표지, 타일은 흰 카드 */
.tch .tile{border-radius:16px}
.jump a{border-radius:999px}
@media (max-width:820px){
.top{min-height:140px;background:linear-gradient(rgba(var(--hbrgb),0.74),rgba(var(--hbrgb),0.74)),url(/art/banner.webp) 50% 60%/cover no-repeat,var(--cv2)}
.left::before{display:none}
.stu .right{border-radius:22px;border-left:1px solid var(--pline);padding:16px}
.hero{background:radial-gradient(120% 90% at 30% 10%,var(--cv1) 0,var(--cv2) 100%);border-radius:20px;border-bottom:0;padding:22px}
.gate,.lecture,.in .left .today,.routine{background:var(--cv2)}
.gate.ask{background:none}.gate.done{background:#1E5A3A}
.hello{color:var(--sub)}
.right .tile{min-height:150px;padding:14px 14px 46px}
.right .tile .nm{font-size:21px;word-break:keep-all;overflow-wrap:anywhere}
.right .tile .ic{width:46px;height:46px}
.right .tools.grid{grid-template-columns:1fr}
}

/* 2026-10-28 앱·웹 둘 다 (원장님: 앱과 웹을 같이 씀) — 앱이 깔린 타일에만 두 단추 */
.pick{display:none;gap:6px;margin-top:8px;flex-wrap:wrap}.has-app .pick{display:flex}
.pick span{font-size:13px;font-weight:700;border-radius:999px;padding:5px 11px;line-height:1.2;cursor:pointer}
.pick .pa{background:#fff;color:var(--c,var(--cv1))}.pick .pw{background:rgba(255,255,255,.18);color:#fff;border:1.5px solid rgba(255,255,255,.7)}
.tch .pick .pa,.tools .pick .pa{background:var(--cv1);color:#fff}.tch .pick .pw,.tools .pick .pw{background:#fff;color:var(--cv1);border:1.5px solid var(--cv1)}
.has-app>.badge{display:none!important}
/* 2026-11-13 EBS: 모바일 웹은 강의 영상을 EBS 앱(학습 플레이어)으로 넘김 → 잠금 크롬에선 재생 안 됨. 앱이 깔린 태블릿은 웹 단추를 숨기고 앱으로만 (webOff) */
.has-app[data-web-off] .pick .pw{display:none!important}

/* 2026-10-29 여권 표지 그림 — 원장님 그림을 아이들+표지 제목까지 잘라 씀(아래·양옆 흐리게), 칸 폭에 맞춤 */
.hero.has-art{padding:6px 12px 14px;gap:4px}
.hero .art{display:block;flex:none;align-self:center;width:100%;height:auto;max-width:280px;max-height:none;margin:0 auto -6px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}
.hero.has-art .ht b{font-size:26px}.hero.has-art .ht i{font-size:13px}.hero.has-art .ht small{font-size:12px;margin-top:2px}
.hero.has-art .go{padding:6px 16px;font-size:14px}
.out .hero.has-art{opacity:.85}.out .hero .art{max-width:150px}
/* 가로형: 머리 그림 조금 높게 · 왼쪽 학습여권 폭 좁게 · 앱 한 줄 5개 (원장님) */
@media (min-width:821px){
.top{min-height:270px;background-position:0 0,center 50%,0 0}
.hero .art,.out .hero .art{width:100%;max-width:none}
.lecture{padding:12px;gap:10px}.lecture .lecart{width:60px;height:60px}.lecture b{font-size:17px;word-break:keep-all}.lecture small{font-size:12px;word-break:keep-all}
.stu{grid-template-columns:clamp(240px,22vw,290px) 1fr;gap:18px;padding-left:20px;padding-right:20px}
.right .grid:not(.tools){grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.right .tile{min-height:132px;padding:10px 10px 42px}
.right .tile .appart{width:80px;height:80px;margin:-4px 0 0 -4px}
.right .tile .nm{font-size:18px}.right .tile .en,.right .tile .nt{font-size:12px}
.right .tile .pick span{font-size:12px;padding:4px 8px}
.hero.has-art .ht b{font-size:24px}
#q{font-size:16px;padding-left:12px;padding-right:12px}
}
/* 세로형: 머리 그림만 살리고 나머지는 간단한 단추 · 시작하기 | 학습여권 나란히 · 단추 한 줄 3개 (원장님) */
@media (max-width:820px){
.top{min-height:190px;background:linear-gradient(90deg,rgba(var(--hbrgb),0.88) 0,rgba(var(--hbrgb),0.4) 45%,transparent 70%),url(/art/banner.webp) 62% 58%/cover no-repeat,var(--cv2)}
.stu{grid-template-columns:1fr 1fr;gap:14px}
.stu>*,.left>*{grid-column:1/-1}
.hero.has-art{display:grid;grid-template-columns:112px 1fr;align-items:center;text-align:left;padding:10px 14px 10px 8px;column-gap:12px;row-gap:6px}
.hero .art,.out .hero .art{grid-row:1/span 2;width:112px;max-width:112px;margin:0}
.hero.has-art .ht b{font-size:24px}
.hero.has-art .go{align-self:start;justify-self:start}
.out .hero.has-art .ht small{display:none}
.right .grid:not(.tools){grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.right .tile{display:grid;grid-template-columns:48px 1fr;column-gap:8px;row-gap:4px;align-items:center;min-height:0;padding:10px;border-radius:16px}
.right .tile>*{grid-column:1/-1}
.right .tile .appart,.right .tile>.ic{grid-column:1;grid-row:1;width:48px;height:48px;margin:0}
.right .tile .nm{grid-column:2;grid-row:1;font-size:17px;line-height:1.15}
.right .tile .howto{position:static;justify-self:start;font-size:12px;padding:3px 9px}
.right .tile .en,.right .tile .nt{display:none}
.right .tile .tag{margin:0;font-size:11px;padding:2px 8px}.right .tile .tag small{display:none}
.right .tile .myid{font-size:11px}
.right .tile .pick{margin-top:0;gap:4px}.right .tile .pick span{font-size:11px;padding:3px 7px}
.right .tile>.badge{display:none!important}
.right .tile .done{top:6px;right:8px}
.right .tools.grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.right .tools .tile{min-height:0;padding:10px}
.left .today{order:2}
}


/* 2026-10-29 (원장님, 배포 전 확인용): 시작하기 = 머리 아래 가로 한 줄 · 강의+오늘의 순서 = 수업 도구 아래 단추 한 줄 */
.flowrow{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.flowrow .lecture,.flowrow .step{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;padding:10px 8px;border-radius:18px;background:var(--cv2);border:1.5px solid rgba(216,180,92,.55);color:#F5EEF6;min-height:120px}
.flowrow .lecture{background:linear-gradient(160deg,var(--cv1),var(--cv2));border:2px solid var(--foil)}
.flowrow .lecart,.flowrow .step img{width:70px;height:70px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}
.flowrow b{display:block;font-size:16px;word-break:keep-all;color:#fff}.flowrow small{display:block;font-size:11px;color:rgba(255,255,255,.75);word-break:keep-all}
.flowrow .step .no{width:34px;height:34px;border-radius:50%;background:var(--foil);color:var(--cv2);font-weight:700;display:inline-flex;align-items:center;justify-content:center}
@media (min-width:821px){
.stu>.start{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;column-gap:18px;row-gap:6px;margin:0;padding:12px 20px;border-radius:16px}
.stu>.start h2{margin:0;white-space:nowrap}.stu>.start p{margin:0;flex:1;min-width:220px;font-size:14px}.stu>.start p br{display:none}
.stu>.start input{width:320px;margin:0}
.stu>.start .recent:empty,.stu>.start .names:empty{display:none}
.stu>.start .recent,.stu>.start .names{flex-basis:100%;order:5}
}
.flowrow .lecture{order:0}.flowrow .step{order:1}
@media (max-width:820px){.flowrow{grid-template-columns:repeat(3,minmax(0,1fr))}.flowrow .lecture,.flowrow .step{min-height:90px}.flowrow .lecart,.flowrow .step img{width:48px;height:48px}}

/* 시안: 머리엔 그림·학원 이름만, 시계·이름·다 했어요·QR 는 시작하기 줄(sbar)로 */
.stu>.sbar{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;background:#FBF8F0;border-radius:16px;padding:10px 18px;box-shadow:0 2px 0 rgba(0,0,0,.05)}
.sbar .start{flex:1;display:flex;flex-wrap:wrap;align-items:center;column-gap:16px;row-gap:6px;margin:0;padding:0;background:none;border:0;box-shadow:none}
.sbar .start h2{margin:0;white-space:nowrap}.sbar .start p{margin:0;flex:1;min-width:200px;font-size:14px}.sbar .start p br{display:none}
.sbar .start input{width:280px;max-width:100%;margin:0}
.sbar .start .recent:empty,.sbar .start .names:empty{display:none}.sbar .start .recent,.sbar .start .names{flex-basis:100%;order:5}
.in .sbar .start{display:none}
.sbar .me{flex:1;text-align:left!important;background:none!important;padding:0!important}
.sbar .me b{color:var(--cv1)!important;text-shadow:none!important;font-size:22px;display:inline!important;margin-right:10px}.sbar .me small{color:var(--sub)!important;text-shadow:none!important;font-size:13px}
.sbar .clock{margin-left:auto;text-align:right}.sbar .clock b{color:var(--cv1)!important;text-shadow:none!important;font-size:28px;line-height:1}.sbar .clock small{color:var(--sub)!important;text-shadow:none!important}
.sbar .qr{border-color:var(--cv1);color:var(--cv1)}
.top{align-items:flex-start}
@media (max-width:820px){
.sbar .me{display:none!important}.in .sbar .me{display:block!important}
.sbar .start input{width:100%}.sbar .start p{flex-basis:100%}
/* 세로형 단추 한 줄 5개 */
.right .grid:not(.tools),.right .tools.grid,.flowrow{grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.right .tile{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:10px 6px}
.right .tile .appart,.right .tile>.ic{width:52px;height:52px;margin:0}
.right .tile .nm{font-size:15px;line-height:1.15;word-break:keep-all}
.right .tile .howto{font-size:11px;padding:2px 7px}
.right .tile .tag{font-size:10px;padding:1px 6px}
.right .tile .myid{font-size:10px;padding:1px 5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.right .tile .pick{justify-content:center}.right .tile .pick span{font-size:10px;padding:3px 6px}
.right .tools .tile .nm{font-size:14px}
.flowrow .lecture,.flowrow .step{min-height:96px;padding:8px 4px}.flowrow b{font-size:13px}.flowrow small{font-size:10px}.flowrow .lecart,.flowrow .step img{width:44px;height:44px}
}

/* 2026-10-30 시안: 유니크 가로형 (갤럭시 탭 A7 · 1334×800 기준) — 원장님 그림(머리·시작 줄·여권·6칸·도구·순서) + 우리 기능(앱/웹·내 아이디·미션 막대) */
.hero .ht b .who{display:block;font-size:17px;color:#fff;letter-spacing:.02em;margin-bottom:2px}
.qwrap{display:inline-flex;align-items:center;gap:6px}
.qre{margin-top:8px;padding:8px 14px;border-radius:999px;border:1px solid var(--cv1);background:#fff;color:var(--cv1);font-weight:700;font-size:15px}
.qgo{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:var(--cv1);color:#fff;font-size:22px;font-weight:700;box-shadow:0 3px 0 rgba(0,0,0,.18)}
.meter{margin:4px 2px 0;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(216,180,92,.4);display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 10px;color:#F5EEF6}
.meter b{grid-column:1/-1;font-family:'Gowun Batang',serif;color:var(--foil);font-size:15px}.meter b small{color:rgba(255,255,255,.7);font-family:inherit;font-size:11px;margin-left:4px}
.meter .bar{height:10px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}.meter .bar i{display:block;height:100%;background:linear-gradient(90deg,#C9A6E8,var(--foil));border-radius:99px}
.meter em{font-style:normal;font-weight:700;font-size:14px;color:#fff}
.out .meter{display:none}
.flowrow .step{position:relative}
.flowrow .step .no{position:absolute;top:8px;left:8px;width:28px;height:28px;font-size:14px;border-radius:50%;background:var(--foil);color:var(--cv2);font-weight:700;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.2)}
@media (min-width:821px){
body.bun .top{min-height:176px;background-position:0 0,center 46%,0 0}
.un{grid-template-columns:262px 1fr;gap:16px;padding:12px 18px 18px}
.un>.sbar{padding:6px 16px;min-height:56px}
.un>.sbar.qe .names{display:none}
.un>.sbar .start h2{font-size:22px}.un>.sbar .start p{font-size:13px}
.un>.sbar .start input{width:300px;font-size:16px;padding:10px 14px}
.un .left{padding:14px}
.un .hero .art{max-width:none}
.un .hero.has-art .ht b{font-size:30px}.un .hero.has-art .go{padding:9px 26px;font-size:17px;margin-top:4px}
/* 오른쪽: 6칸 한 줄, 세로 카드 (그림 위 · 이름 · 설명 · 내 아이디 · 앱/웹 · 사용법) */
.un .right{padding:14px 16px}
.un .right h2{margin:0 0 8px;font-size:21px}.un .right .h2b{margin-top:12px}
.un .right .grid:not(.tools){grid-template-columns:repeat(var(--ncol,6),minmax(0,1fr));gap:34px 10px}
.un .right .grid:not(.tools) .tile{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;min-height:0;padding:10px 8px 10px;border-radius:20px}
.un .right .grid:not(.tools) .tile .appart{width:74px;height:74px;margin:0}
.un .right .grid:not(.tools) .tile .nm{font-size:20px;line-height:1.1}
.un .right .grid:not(.tools) .tile .en,.un .right .grid:not(.tools) .tile .nt{font-size:11.5px;line-height:1.3}
.un .right .grid:not(.tools) .tile .myid{font-size:10.5px;padding:1px 6px;margin:2px 0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.un .right .grid:not(.tools) .tile .tag{margin:2px 0 0;font-size:10.5px;padding:2px 8px}.un .right .grid:not(.tools) .tile .tag small{display:none}
.un .right .grid:not(.tools) .tile .pick{justify-content:center;gap:4px;margin-top:4px;flex-wrap:nowrap;order:9}.un .right .grid:not(.tools) .tile .pick span{font-size:10.5px;padding:4px 6px;white-space:nowrap}
.un .right .grid:not(.tools) .tile.has-app .howto{margin-top:4px}
.un .right .grid:not(.tools) .tile .howto{position:static;margin-top:auto;padding:4px 12px;font-size:12.5px}
.un .right .grid:not(.tools) .tile .nt+.howto,.un .right .grid:not(.tools) .tile .tag+.howto{margin-top:6px}
/* 수업 도구 3칸 · 오늘의 순서 4칸 */
.un .right .tools.grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.un .right .tools .tile{min-height:0;padding:10px 92px 10px 12px}.un .right .tools .tile .howto{right:10px;top:50%;bottom:auto;transform:translateY(-50%)}
.un .flowrow{grid-template-columns:repeat(var(--nflow,4),minmax(0,1fr))}
.un .flowrow .step{flex-direction:row;justify-content:flex-start;text-align:left;min-height:0;padding:10px 12px 10px 14px;gap:10px}
.un .flowrow .step img{width:52px;height:52px}
.un .flowrow .step .no{position:static;flex:none}
.un .flowrow b{font-size:15px}
}

/* 시안 2026-10-30: 유니크 가로형 머리 그림 없앰 · 앱 그림 크게 */
.sbrand{display:none}
@media (min-width:821px){
html.in body.bun .top{display:none}
html.out body.bun .top{min-height:min(300px,40vh);background-position:0 0,center 50%,0 0}
html.out body.bun .un>.sbar .sbrand{display:none}
html.out body.bun .un>.sbar{padding:12px 20px;box-shadow:0 6px 18px rgba(75,46,79,.12);border:2px solid var(--cv1)}
html.out body.bun .un>.sbar .start h2{font-size:26px}
html.out body.bun .un>.sbar .start input{width:340px;font-size:18px}
.un{padding-top:14px}
.un>.sbar .sbrand{display:flex;align-items:center;gap:8px;padding-right:14px;margin-right:2px;border-right:1px solid var(--pline)}
.un>.sbar .sbrand img{width:40px;height:40px;border-radius:10px}
.un>.sbar .sbrand b{font-family:'Gowun Batang',serif;font-size:19px;color:var(--cv1);white-space:nowrap}
.un .right .grid:not(.tools) .tile .appart{width:104px;height:104px;margin:-4px 0 0}
.un .right .grid:not(.tools) .tile .nm{font-size:21px}
.un .right .tools .tile .ic{width:56px;height:56px}.un .right .tools .tile .ic svg{width:30px;height:30px}
.un .flowrow .step img{width:72px;height:72px}
.un .flowrow .step{padding:8px 12px}
.un .hero.has-art .ht b{font-size:32px}
}

/* 2026-10-30 시안: 앱 사용 횟수 (최근 7일) */
.uses{display:none;font-size:11px;font-weight:700;color:var(--t,#fff);opacity:.95;margin-top:2px;white-space:nowrap}.in .uses:not(:empty){display:block}
.uses i{font-style:normal;letter-spacing:1px}
.uses.u0{background:rgba(0,0,0,.18);border-radius:99px;padding:1px 8px;font-weight:600}
.uses.ustar{background:#fff;color:var(--c);border-radius:99px;padding:1px 8px}
.wk{margin:14px 0 6px;font-size:15px}.wkbars{display:grid;gap:4px}
.wb{display:grid;grid-template-columns:110px 1fr 54px 40px;align-items:center;gap:8px;font-size:13px}
.wb i{display:block;height:12px;border-radius:99px;background:var(--cv1,#4B2E4F)}.wb.low i{background:#E0A93B}.wb small{color:var(--sub)}
.wk0{margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFF3E0;color:#8A4B00;font-size:13px}

/* 시안: 사용 횟수를 색 네모 밖(아래)에 — 네모 안에선 잘 안 보여서 (원장님) */
@media (min-width:821px){
.in .un .right .grid:not(.tools){margin-bottom:38px}
.un .right .grid:not(.tools) .tile .uses{position:absolute;left:0;right:0;top:calc(100% + 10px);margin:0;padding:0;background:none!important;text-align:center;font-size:13px;font-weight:700;color:var(--c);opacity:1}
.un .right .grid:not(.tools) .tile .uses i{font-size:12px;letter-spacing:2px}
.un .right .grid:not(.tools) .tile .uses.u0{color:#B4533A;font-weight:600}
.un .right .grid:not(.tools) .tile .uses.ustar{color:var(--c)}
.un .right [data-log="Raz-Plus"] .uses{color:#B87A00}
}

/* 시안 정리안 (10-30): 앱 단추 = 그림+이름(+내 아이디), 웹·사용법은 모서리 작은 아이콘, 순서 진행 표시 */
@media (min-width:821px){
.un .right .grid:not(.tools) .tile{padding:14px 8px 14px;justify-content:center;gap:4px}
.un .right .grid:not(.tools) .tile .en,.un .right .grid:not(.tools) .tile .nt{display:none}
.un .right .grid:not(.tools) .tile .appart{width:112px;height:112px}
.un .right .grid:not(.tools) .tile .nm{font-size:22px}
.un .right .grid:not(.tools) .tile .myid{font-size:11px}
.un .right .grid:not(.tools) .tile .howto{position:absolute!important;top:8px;left:8px;bottom:auto;right:auto;margin:0!important;width:34px;height:34px;padding:0!important;border-radius:50%;font-size:0!important;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.15)}
.un .right .grid:not(.tools) .tile .howto svg{display:none}
.un .right .grid:not(.tools) .tile .howto::before{content:"?";font-size:19px;font-weight:800;line-height:1}
.un .right .grid:not(.tools) .tile .pick{position:absolute;top:8px;right:8px;margin:0!important;order:0}
.un .right .grid:not(.tools) .tile .pick .pa{display:none}
.un .right .grid:not(.tools) .tile .pick .pw{width:34px;height:34px;padding:0!important;border-radius:50%;font-size:0!important;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.95)!important;border:0!important;box-shadow:0 2px 0 rgba(0,0,0,.15)}
.un .right .grid:not(.tools) .tile .pick .pw::before{content:"🌐";font-size:18px}
.un .right .grid:not(.tools) .tile .done{top:auto;bottom:8px;right:8px;left:auto;width:26px;height:26px}
.un .right .grid:not(.tools) .tile .tag{font-size:11px}
.un .right .grid:not(.tools) .tile .uses.u0{color:var(--sub);font-weight:600}
/* 오늘의 순서 진행 */
.flowrow .step.sdone{opacity:.62}
.flowrow .step.sdone .no{background:#3FA36B;color:#fff;font-size:0}.flowrow .step.sdone .no::before{content:"✓";font-size:15px}
.flowrow .step.snow{border:2px solid var(--foil);box-shadow:0 0 0 4px rgba(216,180,92,.28);animation:snow 1.6s ease-in-out infinite}
@keyframes snow{50%{box-shadow:0 0 0 8px rgba(216,180,92,.12)}}
}

/* 시안 (10-31): 덜 어수선하게 — 왼쪽 = 여권+열기+미션 막대만, 할 일은 오른쪽 아래 띠, 수업 도구도 아이콘+이름+?, 단추 속 작은 영어 뺌 */
@media (min-width:821px){
.un .hero .ht i,.un .hero .ht small,.un .hello{display:none}
.un .hero.has-art{padding-bottom:12px}
.un .left .meter{margin-top:10px}
/* 할 일 띠 */
.in .un .right .today{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin-top:12px;padding:10px 16px;background:#fff;border:1px solid var(--pline);border-radius:16px;color:var(--ink)}
.un .right .today h2{margin:0;font-size:18px;white-space:nowrap}
.un .right .today .tb{flex:1;font-size:14px}
.un .right .today .tb ul{display:flex;flex-wrap:wrap;gap:6px 10px}
.un .right .today .tb li{border:0;padding:4px 10px;background:var(--plum2,#F3ECF5);border-radius:99px}
.un .right .today .tb li{display:inline-flex;gap:6px;align-items:baseline}.un .right .today .tb .due{float:none;order:9;margin-left:4px}
.un .right .today .tb h4{display:none}.un .right .today .tb .chips{margin:0}
/* 수업 도구: 아이콘 + 이름 + ? */
.un .right .tools .tile{display:flex;flex-direction:row;align-items:center;text-align:left;gap:12px;padding:8px 12px!important;position:relative}
.un .right .tools .tile .en,.un .right .tools .tile .nt{display:none}
.un .right .tools .tile .ic{width:48px;height:48px;flex:none}
.un .right .tools .tile .nm{font-size:19px;flex:1}
.un .right .tools .tile .howto{position:static!important;transform:none!important;width:34px;height:34px;padding:0!important;border-radius:50%;font-size:0!important;justify-content:center;flex:none}
.un .right .tools .tile .howto svg{display:none}.un .right .tools .tile .howto::before{content:"?";font-size:19px;font-weight:800}
.un .right .tools .tile .pick{margin:0;order:9}.un .right .tools .tile .pick .pa{display:none}
.un .right .tools .tile .pick .pw{width:34px;height:34px;padding:0!important;border-radius:50%;font-size:0!important;display:inline-flex;align-items:center;justify-content:center}.un .right .tools .tile .pick .pw::before{content:"🌐";font-size:18px}
/* 순서 단추 속 작은 영어 뺌 */
.un .flowrow small{display:none}
.un .flowrow b{font-size:16px}
}

/* 시안 (10-31 검토서 반영): 순서 띠 위로 · 사선 무늬 없앰 · 앱 카드 채도 낮춤 · ?·🌐 44px · 선 아이콘판(?ic=line) */
.ic.lineic{display:none}
@media (min-width:821px){
body.bun{background-image:none}
.un .right{background:#FBFAF6}
.un .flowh{margin:0 0 8px!important;font-size:19px}
.un .flowrow{margin-bottom:14px}
.un .flowrow .step{padding:6px 12px;min-height:0}
.un .flowrow .step img{width:46px;height:46px}
.un .flowrow b{font-size:15px}
.un .right .grid:not(.tools) .tile{background:#B0ACA8;background:color-mix(in srgb,var(--c) 84%,#9A9A9A)}
.un .right .grid:not(.tools) .tile .howto,.un .right .grid:not(.tools) .tile .pick .pw{width:44px!important;height:44px!important}
.un .right .grid:not(.tools) .tile .howto::before{font-size:22px}.un .right .grid:not(.tools) .tile .pick .pw::before{font-size:21px}
.un .right .tools .tile .howto,.un .right .tools .tile .pick .pw{width:44px!important;height:44px!important}
.un .right .grid:not(.tools) .tile .appart{width:100px;height:100px}
/* 선 아이콘판 */
.lineic-on .un .right .grid:not(.tools) .tile .appart{display:none}
.lineic-on .un .right .grid:not(.tools) .tile .ic.lineic{display:inline-flex;width:84px;height:84px;margin:8px 0 6px;border-radius:24px;background:rgba(255,255,255,.18);color:var(--t,#fff);align-items:center;justify-content:center}
.lineic-on .un .right .grid:not(.tools) .tile .ic.lineic svg{width:48px;height:48px}
.lineic-on .un .right [data-log="Raz-Plus"] .ic.lineic{color:#3A2500}
.lineic-on .un .flowrow .step img{filter:grayscale(.2)}
}

/* 선 아이콘판: 앱 이름 글씨를 주인공으로 (원장님 10-31) */
@media (min-width:821px){
.lineic-on .un .right .grid:not(.tools) .tile{justify-content:center;gap:6px}
.lineic-on .un .right .grid:not(.tools) .tile .ic.lineic{width:58px;height:58px;margin:18px 0 2px;border-radius:18px}
.lineic-on .un .right .grid:not(.tools) .tile .ic.lineic svg{width:34px;height:34px}
.lineic-on .un .right .grid:not(.tools) .tile .nm{font-family:'Gowun Dodum','Noto Sans KR',sans-serif;font-weight:800;font-size:27px;letter-spacing:-.01em;line-height:1.05;text-shadow:0 2px 0 rgba(0,0,0,.15)}
.lineic-on .un .right [data-log="ClassCard"] .nm,.lineic-on .un .right [data-log="AutoVoca"] .nm{font-size:24px}
.lineic-on .un .right [data-log="Raz-Plus"] .nm{text-shadow:none}
}

/* 비자 도장 아이콘 시안 (10-31) */
.stamp{display:none}
@media (min-width:821px){
.stamp-on .un .appart,.stamp-on .un .ic.lineic,.stamp-on .un .tile .ic.hasst,.stamp-on .un .flowrow .step img,.stamp-on .un .right .tools .tile .ic{display:none!important}
.stamp-on .un .stamp{display:inline-flex;flex:none}
.stamp-on .un .stamp svg{width:100%;height:100%;overflow:visible}
.stamp-on .un .right .grid:not(.tools) .tile .stamp{width:86px;height:86px;margin:16px 0 4px}
.stamp-on .un .right .tools .tile .stamp{width:50px;height:50px}
.stamp-on .un .flowrow .step .stamp{width:44px;height:44px}
.stamp-on .un .right [data-log="Padlet"]{--c:#E2534A}.stamp-on .un .right [data-log="미리캔버스"]{--c:#2E9C8F}.stamp-on .un .right [data-log="Canva"]{--c:#7448D0}
.stamp-on .un .flowrow .step{--c:var(--cv1)}
/* A: 흰 카드 + 색 도장 */
.stamp-A .un .right .grid:not(.tools) .tile{background:#FFFDF8!important;border:1.5px solid var(--pline);box-shadow:0 4px 0 rgba(40,30,50,.07);--t:var(--ink)}
.stamp-A .un .right .grid:not(.tools) .tile .nm{color:var(--ink);font-weight:800}
.stamp-A .un .right .grid:not(.tools) .tile .myid{background:#F1ECF3;color:var(--sub)}
.stamp-A .un .right .grid:not(.tools) .tile .tag{background:#FFF1CC;color:#7A5300}
.stamp-A .un .right .grid:not(.tools) .tile .howto,.stamp-A .un .right .grid:not(.tools) .tile .pick .pw{background:#fff!important;border:1.5px solid var(--pline)!important;color:var(--ink)!important;box-shadow:none}
.stamp-A .un .right .grid:not(.tools) .tile.t{border:2px dashed #E0B44A}
.stamp-A .un .stamp svg{color:#fff}.stamp-A .un .stamp .ring{fill:var(--c);stroke:var(--c)}.stamp-A .un .stamp .ring2{stroke:rgba(255,255,255,.75)}
.stamp-A .un [data-log="Raz-Plus"] .stamp svg{color:#3A2500}.stamp-A .un [data-log="Raz-Plus"] .stamp .ring{fill:#F2A516;stroke:#F2A516}.stamp-A .un [data-log="Raz-Plus"] .stamp .ring2{stroke:rgba(58,37,0,.5)}
.stamp-A .un .flowrow .step .stamp .ring{fill:var(--foil);stroke:var(--foil)}.stamp-A .un .flowrow .step .stamp svg{color:var(--cv2)}
/* B: 색 카드 + 흰 선 도장 */
.stamp-B .un .stamp svg{color:#fff}.stamp-B .un .stamp .ring{fill:rgba(255,255,255,.12);stroke:#fff}.stamp-B .un .stamp .ring2{stroke:rgba(255,255,255,.6)}
.stamp-B .un [data-log="Raz-Plus"] .stamp svg{color:#3A2500}.stamp-B .un [data-log="Raz-Plus"] .stamp .ring{stroke:#3A2500}.stamp-B .un [data-log="Raz-Plus"] .stamp .ring2{stroke:rgba(58,37,0,.45)}
.stamp-B .un .right .tools .tile .stamp svg{color:var(--c)}.stamp-B .un .right .tools .tile .stamp .ring{fill:none;stroke:var(--c)}.stamp-B .un .right .tools .tile .stamp .ring2{stroke:var(--c)}
.stamp-B .un .flowrow .step .stamp svg{color:var(--foil)}.stamp-B .un .flowrow .step .stamp .ring{fill:none;stroke:var(--foil)}.stamp-B .un .flowrow .step .stamp .ring2{stroke:var(--foil)}
.stamp-A .un .right .tools .tile .stamp svg{color:#fff}.stamp-A .un .right .tools .tile .stamp .ring{fill:var(--c);stroke:var(--c)}
}

/* 시안 (10-31 원장님): 할 일 띠 = 순서 아래 · 왼쪽 여권 칸 옅은 보라 · 여권 그림 = 펼친 여권 */
@media (min-width:821px){
.in .un .right .today{margin:0 0 14px}
.un .left{background:linear-gradient(170deg,#F4EDF7 0%,#E6D8EE 100%);color:var(--cv1);box-shadow:inset -8px 0 14px -10px rgba(75,46,79,.25)}
.un .left::before{border-color:rgba(184,147,74,.55)}
.un .hero .ht b{color:var(--cv1)}.un .hero .ht b .who{color:#6B4F73}
.un .hero .art{filter:drop-shadow(0 10px 14px rgba(75,46,79,.25))}
.un .left .meter{background:#fff;border-color:rgba(75,46,79,.18);color:var(--cv1)}
.un .left .meter b{color:var(--cv1)}.un .left .meter b small{color:var(--sub)}
.un .left .meter .bar{background:#EADFEE}.un .left .meter em{color:var(--cv1)}
.un .left .gate{background:#fff;border-color:var(--foil);color:var(--cv1)}
.un .left .gate small{color:var(--sub)}
.un .left .gate.done{background:#E3F2E8;color:#23744A;border-color:#B9DEC6}
.un .hero.has-art{border-bottom-color:rgba(75,46,79,.15)}
}

/* 시안 (10-31): 학습 사이트 도장·이름 높이 한 줄로 — 위에서부터 고정 자리 */
@media (min-width:821px){
.stamp-on .un .right .grid:not(.tools) .tile{display:grid!important;grid-template-rows:86px 30px 22px;justify-items:center;align-content:start;row-gap:6px;padding:20px 8px 12px!important;min-height:0}
.stamp-on .un .right .grid:not(.tools) .tile>*{grid-column:1}
.stamp-on .un .right .grid:not(.tools) .tile>.howto,.stamp-on .un .right .grid:not(.tools) .tile>.pick,.stamp-on .un .right .grid:not(.tools) .tile>.done,.stamp-on .un .right .grid:not(.tools) .tile>.uses,.stamp-on .un .right .grid:not(.tools) .tile>.badge{grid-column:auto;grid-row:auto}
.stamp-on .un .right .grid:not(.tools) .tile{grid-template-columns:100%}
.stamp-on .un .right .grid:not(.tools) .tile .stamp{grid-row:1;margin:0!important}
.stamp-on .un .right .grid:not(.tools) .tile .nm{grid-row:2;align-self:center;line-height:30px;white-space:nowrap}
.stamp-on .un .right .grid:not(.tools) .tile .myid,.stamp-on .un .right .grid:not(.tools) .tile .tag{grid-row:3;align-self:center;margin:0!important}
.stamp-on .un .right .grid:not(.tools) .tile .myid:empty{display:none}
.stamp-on .un .right .grid:not(.tools) .tile .howto{position:absolute!important;left:8px!important;top:8px!important;right:auto!important;bottom:auto!important;grid-row:auto}
.stamp-on .un .right .grid:not(.tools) .tile .pick{position:absolute!important;right:8px!important;top:8px!important;left:auto!important}
.stamp-on .un .right .grid:not(.tools) .tile{padding-top:30px!important}
}

/* 2026-10-31 확정 틀을 엠베스트·세로형(로그인 후)에도 */
@media (min-width:821px){
.stamp-on .un .flowrow .lecture .lecart{display:none}
.stamp-on .un .flowrow .lecture .stamp{width:44px;height:44px}
.un .flowrow .lecture{--c:var(--foil);flex-direction:row;justify-content:flex-start;text-align:left;min-height:0;padding:6px 12px;gap:10px}
.un .flowrow .lecture span b{font-size:15px}
.stamp-A .un .flowrow .lecture .stamp .ring{fill:var(--foil);stroke:var(--foil)}.stamp-A .un .flowrow .lecture .stamp svg{color:var(--cv2)}
.mb.un .left{background:linear-gradient(170deg,#EAF5EF 0%,#D5EBDD 100%)}
.mb.un .left .meter .bar{background:#D5EBDD}
.mb.un .hero .ht b .who{color:#3E6B55}
.mb.un .hero.has-art{border-bottom:0}
}
@media (max-width:820px){
.in .un{display:flex!important;flex-direction:column;gap:12px;padding:12px 14px 18px}
.in .un>.sbar{order:0}
.in .un .left{order:1;display:block!important;background:linear-gradient(170deg,#F4EDF7,#E6D8EE);border-radius:18px;padding:10px 14px;color:var(--cv1)}
.in .mb.un .left{background:linear-gradient(170deg,#EAF5EF,#D5EBDD)}
.in .un .left::before{display:none}
.in .un .left>*{margin:0}
.in .un .hero.has-art{display:grid!important;grid-template-columns:96px 1fr auto;align-items:center;column-gap:14px;padding:0!important;background:none!important;border:0!important;text-align:left}
.in .un .hero .art{grid-row:1;width:96px!important;max-width:96px!important;margin:0!important}
.in .un .hero .ht b{color:var(--cv1);font-size:26px}.in .un .hero .ht b .who{display:inline;font-size:16px;margin-right:6px}
.in .un .hero .ht i,.in .un .hero .ht small{display:none}
.in .un .hero .go{grid-column:3;grid-row:1;align-self:center;margin:0}
.in .un .left .meter{margin-top:8px;background:#fff;border-color:rgba(0,0,0,.08);color:var(--cv1)}.in .un .left .meter b{color:var(--cv1)}.in .un .left .meter em{color:var(--cv1)}
.in .un .left .gate{margin-top:8px;background:#fff;color:var(--cv1);border-color:var(--foil)}
.in .un .left .today,.in .un .hello{display:none}
.in .un .right{order:2;padding:12px!important;border-radius:18px!important;background:#FBFAF6!important}
.in .un .right h2{font-size:18px;margin:0 0 8px}.in .un .right .h2b{margin-top:12px}
.in .un .flowrow{grid-template-columns:repeat(var(--nflow,4),minmax(0,1fr))!important;gap:6px;margin-bottom:10px}
.in .un .flowrow .step,.in .un .flowrow .lecture{flex-direction:column;justify-content:center;text-align:center;min-height:0;padding:8px 4px;gap:4px;position:relative}
.in .un .flowrow .step img,.in .un .flowrow .lecart{display:none}
.in .un .flowrow .stamp{display:inline-flex;width:40px;height:40px}.in .un .flowrow .stamp svg{width:100%;height:100%}
.in .un .flowrow .step .stamp .ring,.in .un .flowrow .lecture .stamp .ring{fill:var(--foil);stroke:var(--foil)}.in .un .flowrow .step .stamp svg,.in .un .flowrow .lecture .stamp svg{color:var(--cv2)}
.in .un .flowrow .step .no{position:absolute;top:4px;left:4px;width:22px;height:22px;font-size:12px}
.in .un .flowrow b{font-size:13px}.in .un .flowrow small{display:none}
.in .un .flowrow .step.sdone{opacity:.6}.in .un .flowrow .step.sdone .no{background:#3FA36B;color:#fff;font-size:0}.in .un .flowrow .step.sdone .no::before{content:"✓";font-size:12px}
.in .un .flowrow .step.snow{border:2px solid var(--foil);box-shadow:0 0 0 3px rgba(216,180,92,.3)}
.in .un .right .today{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 12px;padding:8px 12px;background:#fff;border:1px solid var(--pline);border-radius:14px;color:var(--ink)}
.in .un .right .today h2{margin:0;font-size:16px}.in .un .right .today .tb{font-size:13px}.in .un .right .today .tb ul{display:flex;flex-wrap:wrap;gap:6px}.in .un .right .today .tb li{border:0;padding:3px 9px;background:#F3ECF5;border-radius:99px}.in .un .right .today .tb .due{float:none}.in .un .right .today .tb h4{display:none}
.in .un .right .grid:not(.tools){grid-template-columns:repeat(var(--pcol,3),minmax(0,1fr))!important;gap:36px 10px;margin-bottom:30px}
.stamp-on .in .un .right .grid:not(.tools) .tile,.in .un .right .grid:not(.tools) .tile{display:grid!important;grid-template-columns:100%;grid-template-rows:76px 28px 20px;justify-items:center;align-content:start;row-gap:4px;padding:26px 6px 10px!important;min-height:0;background:#FFFDF8!important;border:1.5px solid var(--pline);border-radius:18px;box-shadow:0 3px 0 rgba(40,30,50,.07);--t:var(--ink);position:relative;text-align:center}
.in .un .right .grid:not(.tools) .tile>*{grid-column:1}
.in .un .right .grid:not(.tools) .tile .appart,.in .un .right .grid:not(.tools) .tile>.ic,.in .un .right .grid:not(.tools) .tile .en,.in .un .right .grid:not(.tools) .tile .nt,.in .un .right .grid:not(.tools) .tile>.badge{display:none!important}
.in .un .right .grid:not(.tools) .tile .stamp{display:inline-flex;grid-row:1;width:76px;height:76px}.in .un .right .grid:not(.tools) .tile .stamp svg{width:100%;height:100%;color:#fff}
.in .un .right .grid:not(.tools) .tile .stamp .ring{fill:var(--c);stroke:var(--c)}.in .un .right .grid:not(.tools) .tile .stamp .ring2{stroke:rgba(255,255,255,.75)}
.in .un .right [data-log="Raz-Plus"] .stamp svg{color:#3A2500!important}.in .un .right [data-log="Raz-Plus"] .stamp .ring{fill:#F2A516;stroke:#F2A516}
.in .un .right .grid:not(.tools) .tile .nm{grid-row:2;font-size:19px;font-weight:800;color:var(--ink);line-height:28px;white-space:nowrap}
.in .un .right .grid:not(.tools) .tile .myid,.in .un .right .grid:not(.tools) .tile .tag{grid-row:3;margin:0;font-size:10.5px;background:#F1ECF3;color:var(--sub)}.in .un .right .grid:not(.tools) .tile .tag{background:#FFF1CC;color:#7A5300}
.in .un .right .grid:not(.tools) .tile .myid:empty{display:none}
.in .un .right .grid:not(.tools) .tile .howto{position:absolute!important;left:6px;top:6px;right:auto;bottom:auto;width:38px;height:38px;padding:0!important;border-radius:50%;font-size:0!important;justify-content:center;background:#fff!important;border:1.5px solid var(--pline)!important;color:var(--ink)!important;grid-column:auto}
.in .un .right .grid:not(.tools) .tile .howto svg{display:none}.in .un .right .grid:not(.tools) .tile .howto::before{content:"?";font-size:18px;font-weight:800}
.in .un .right .grid:not(.tools) .tile .pick{position:absolute;right:6px;top:6px;margin:0;grid-column:auto}.in .un .right .grid:not(.tools) .tile .pick .pa{display:none}
.in .un .right .grid:not(.tools) .tile .pick .pw{width:38px;height:38px;padding:0!important;border-radius:50%;font-size:0!important;display:inline-flex;align-items:center;justify-content:center;background:#fff!important;border:1.5px solid var(--pline)!important}.in .un .right .grid:not(.tools) .tile .pick .pw::before{content:"🌐";font-size:17px}
.in .un .right .grid:not(.tools) .tile .done{top:auto;bottom:6px;right:6px;left:auto;grid-column:auto}
.in .un .right .grid:not(.tools) .tile .uses{position:absolute;left:0;right:0;top:calc(100% + 6px);text-align:center;font-size:12px;font-weight:700;color:var(--c);background:none!important;padding:0;grid-column:auto}
.in .un .right .grid:not(.tools) .tile .uses.u0{color:var(--sub);font-weight:600}
.in .un .right .tools.grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:8px}
.in .un .right .tools .tile{display:flex!important;flex-direction:row;align-items:center;gap:8px;padding:8px 10px!important;min-height:0;text-align:left;background:#fff}
.in .un .right .tools .tile .ic,.in .un .right .tools .tile .en,.in .un .right .tools .tile .nt{display:none!important}
.in .un .right .tools .tile .stamp{display:inline-flex;width:40px;height:40px;flex:none}.in .un .right .tools .tile .stamp svg{width:100%;height:100%;color:#fff}.in .un .right .tools .tile .stamp .ring{fill:var(--c);stroke:var(--c)}
.in .un .right [data-log="Padlet"]{--c:#E2534A}.in .un .right [data-log="미리캔버스"]{--c:#2E9C8F}.in .un .right [data-log="Canva"]{--c:#7448D0}
.in .un .right .tools .tile .nm{flex:1;font-size:15px}
.in .un .right .tools .tile .howto{position:static!important;transform:none!important;width:34px;height:34px;padding:0!important;border-radius:50%;font-size:0!important;justify-content:center;flex:none}.in .un .right .tools .tile .howto svg{display:none}.in .un .right .tools .tile .howto::before{content:"?";font-size:16px;font-weight:800}
.in .un .right .tools .tile .pick{display:none!important}
}

.meter[hidden]{display:none!important}
@media (max-width:820px){
html.in body.bun .top{display:none}
.in .un .hero .ht b .who{color:#6B4F73!important}.in .mb.un .hero .ht b .who{color:#3E6B55!important}
.in .un .right .today .tb li{display:inline-flex;gap:6px;align-items:baseline}.in .un .right .today .tb .due{order:9}
.in .un .left{padding:12px 16px}
}

/* 2026-10-31 로그인 전 대기 화면 — 원장님 그림 한 장 + 시작하기만 (가로·세로, 두 학원) */
html.out body{background:#1b1424 url(/art/login.webp) center 40%/cover no-repeat fixed!important}
html.out .top,html.out .setup-note,html.out .stu .left,html.out .stu .right,html.out .foot .fin,html.out .foot p,html.out .stu .sbar .sbrand{display:none!important}
html.out .stu{display:flex!important;align-items:flex-end;justify-content:center;min-height:calc(100vh - 70px);padding:0 24px 28px!important;background:none!important}
html.out .stu>.sbar{width:min(760px,100%);display:flex!important;flex-direction:column;align-items:stretch;gap:12px;padding:20px 24px!important;border-radius:24px;background:rgba(255,253,248,.8)!important;box-shadow:0 18px 40px rgba(0,0,0,.35);border:2px solid var(--foil)!important}
html.out .sbar .start{flex-direction:column;align-items:stretch!important;gap:10px!important}
html.out .sbar .start h2{font-size:28px!important;text-align:center;color:var(--cv1)!important}
html.out .sbar .start p{text-align:center;font-size:16px!important;min-width:0!important;color:var(--sub)}html.out .sbar .start p small{display:block;font-size:13px}
html.out .sbar .qwrap{display:flex;width:100%}
html.out .sbar .start input{flex:1;width:auto!important;font-size:22px!important;padding:14px 18px!important;border-radius:16px;border:2px solid var(--pline)}
html.out .sbar .qgo{width:58px;height:58px;font-size:26px}
html.out .sbar .clock{position:fixed;top:18px;right:24px;text-align:right;background:rgba(0,0,0,.28);border-radius:16px;padding:8px 16px}
html.out .sbar .clock b{color:#fff!important;font-size:34px}html.out .sbar .clock small{color:rgba(255,255,255,.85)!important}
html.out .sbar .recent{justify-content:center}
html.out .foot{pointer-events:none;position:fixed;left:0;right:0;bottom:0;background:none!important;border:0!important;justify-content:flex-end;padding:12px 20px}
html.out .foot .door{pointer-events:auto;background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.5)}
/* 2026-11-14 원장님: 첫 화면 선생님 단추가 잘 안 보임 → 타이머 단추와 같은 크기·흰 글자, 줄바꿈·눌림 없이 */
html.out .foot .door{color:#fff!important;border:2px solid rgba(255,255,255,.7)!important;background:rgba(0,0,0,.45)!important;font-size:17px;font-weight:800;padding:10px 18px;white-space:nowrap;flex-shrink:0}html.out .foot .door svg{width:20px;height:20px}
html.out .tmb,html.out .acadname{white-space:nowrap}
/* 2026-11-15 개인 태블릿 부모님 시간 */
.foot .door.par{margin-right:8px;background:#FFF6E0;color:#6A4A00;border-color:#D8B45C}html.out .foot .door.par{position:fixed;top:78px;left:24px;margin:0;font-size:15px!important;padding:8px 14px!important}
#parBox.rst .parmin,#parBox.rst .pq1{display:none}#parBox.rst h3{color:#A33}.parrst{text-align:center;margin:10px 0 0}.parrst button{background:none;border:0;color:#A33;font-size:13px;text-decoration:underline}#parRstTx{width:100%;padding:10px;font-size:16px;border-radius:10px;border:2px solid #E3B4B4}.parq{margin:8px 0 6px;font-weight:700}.parmin{display:flex;gap:8px;justify-content:center;margin-bottom:6px}.parmin button{flex:1;padding:12px 0;font-size:17px;font-weight:800;border-radius:12px;border:2px solid var(--pline,#E6DCCB);background:#fff}.parmin button.on{border-color:var(--cv1,#6B3F7A);background:#F3ECF5}
html.out .qr{display:none!important}
@media (max-width:820px){
html.out body{background-position:48% center!important}
html.out .stu{min-height:calc(100vh - 60px);padding:0 16px 80px!important}
}

html.out .stu>.sbar{padding:14px 22px!important;gap:8px}
html.out .sbar .start{gap:8px!important}
html.out .sbar .start h2{font-size:24px!important;margin:0}
html.out .sbar .start p{font-size:14px!important;margin:0}html.out .sbar .start p br{display:none}html.out .sbar .start p small{display:inline;margin-left:6px;font-size:12px}
html.out .sbar .start input{font-size:20px!important;padding:11px 16px!important}html.out .sbar .qgo{width:52px;height:52px}
html.out .sbar .names .none{display:none}
html.out .stu{padding-bottom:22px!important}

html.out .sbar .start input{background:rgba(255,255,255,.88)}
html.out .sbar .start h2,html.out .sbar .start p{text-shadow:0 1px 2px rgba(255,255,255,.8)}html.out .sbar .start p{color:var(--ink)!important}

.acadname{display:none}
/* 2026-11-10 첫 화면 학원 고르기 · 설치 앱 목록 (오래된 WebView 용 — :has·color-mix 안 씀) */
.acrow{display:flex;align-items:center;justify-content:center;gap:10px;flex-basis:100%;order:-1;flex-wrap:wrap}
.acsw{display:inline-flex;background:rgba(0,0,0,.08);border-radius:999px;padding:4px;gap:4px}
.acsw button{border:0;border-radius:999px;padding:9px 20px;font-size:17px;font-weight:800;background:transparent;color:var(--ink);line-height:1.15;cursor:pointer}
.acsw button small{display:block;font-size:11px;font-weight:600;opacity:.75}
.acsw button.u.on{background:#4B2E4F;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.acsw button.m.on{background:#1F7A5A;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.acsw button:not(.on){color:#3a3340}
.instb{display:none;align-items:center;gap:6px;border:2px solid var(--cv1);background:#fff;color:var(--cv1);border-radius:999px;padding:9px 16px;font-size:15px;font-weight:700;cursor:pointer}
.native .instb{display:inline-flex}.instb svg{width:18px;height:18px}
.in .acrow{display:none}
.inst-sheet{width:min(640px,94vw)!important;max-height:90vh;display:flex;flex-direction:column}
.inst-sheet h3 small{font-size:13px;opacity:.7;margin-left:6px}
.instsum{margin:0 0 8px;font-size:14px;color:#5a5060}
#instQ{width:100%;font-size:17px;padding:10px 14px;border:1px solid #d8cfc0;border-radius:12px;margin:0 0 10px;box-sizing:border-box}
.instl{overflow-y:auto;flex:1;min-height:120px;display:grid;grid-template-columns:1fr 1fr;gap:8px;align-content:start}
.irow{display:flex;flex-direction:column;align-items:flex-start;text-align:left;border:1px solid #e3dccf;background:#f6f3ee;color:#8a8290;border-radius:12px;padding:10px 12px;position:relative;cursor:pointer;min-height:52px}
.irow b{font-size:16px;color:#6d6573;padding-right:56px;word-break:keep-all}
.irow small{font-size:12px;opacity:.85}.irow .pk{font-family:monospace;font-size:11px;word-break:break-all}
.irow .tag{position:absolute;right:10px;top:10px;font-size:12px;font-weight:700;border-radius:8px;padding:2px 8px;background:#e6e0d6;color:#7a7280}
.irow.on{background:#fff;border-color:var(--cv1);color:var(--ink)}.irow.on b{color:var(--ink)}
.irow.on .tag{background:var(--cv1);color:#fff}
.imiss{grid-column:1/-1;margin:6px 0 0;font-size:13px;color:#7a4a3a;background:#fff4ec;border-radius:10px;padding:10px 12px;line-height:1.5}
@media (max-width:600px){.instl{grid-template-columns:1fr}}
html.out .acadname{display:block;position:fixed;top:22px;left:0;right:0;text-align:center;z-index:5;pointer-events:none;font-family:'Gowun Batang',serif;font-weight:700;font-size:34px;letter-spacing:.12em;color:#FFF6DC;text-shadow:0 2px 12px rgba(0,0,0,.55),0 0 2px rgba(0,0,0,.4)}
@media (max-width:820px){html.out .acadname{font-size:28px;top:26px}html.out .stu{padding-bottom:78px!important}}
/* 2026-11-10 원장님: 엠베스트 첫 화면 학원 이름은 위쪽에서 약간 내려 가운데 (글자 간격만큼 왼쪽 여백을 줘 정확히 가운데) */
html.out .acadname.mb{top:clamp(64px,9.5vh,120px)!important;padding-left:.12em}

/* 2026-11-01 개성: 쾅 도장 · 오늘의 여권 페이지 */
.slam{position:fixed;top:0;right:0;bottom:0;left:0;z-index:40;display:none;align-items:center;justify-content:center;pointer-events:none;background:rgba(30,20,36,.18)}
.slam.on{display:flex}
.slam .sl{display:flex;flex-direction:column;align-items:center;gap:10px;animation:slamIn .45s cubic-bezier(.2,1.6,.4,1) both}
.slam .stamp{display:inline-flex!important;width:180px;height:180px;filter:drop-shadow(0 10px 22px rgba(0,0,0,.35))}
.slam .stamp svg{width:100%;height:100%;color:#fff}.slam .stamp .ring{fill:var(--c);stroke:var(--c)}.slam .stamp .ring2{stroke:rgba(255,255,255,.8)}
.slam b{font-family:'Gowun Batang',serif;font-size:30px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.5)}
.slam .sl::after{content:"";position:absolute;width:220px;height:220px;border-radius:50%;border:4px solid var(--c);opacity:0;animation:ink .45s .18s ease-out}
@keyframes slamIn{0%{transform:scale(2.6) rotate(-18deg);opacity:0}55%{transform:scale(.92) rotate(-6deg);opacity:1}100%{transform:scale(1) rotate(-8deg);opacity:1}}
@keyframes ink{0%{opacity:.6;transform:scale(.7)}100%{opacity:0;transform:scale(1.5)}}
.passpage{margin:4px 0 12px;padding:12px 14px;border-radius:14px;background:repeating-linear-gradient(0deg,#FBF7EC 0 22px,#F3ECDA 22px 23px);border:1.5px dashed #C9B27A}
.pp-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;flex-wrap:wrap}.pp-head b{font-family:'Gowun Batang',serif;color:var(--cv1);font-size:17px}.pp-head span{font-size:12px;color:var(--sub)}
.pp-grid{display:flex;flex-wrap:wrap;gap:10px 14px;justify-content:center}
.pp{display:flex;flex-direction:column;align-items:center;gap:2px;width:78px}
.pp .stamp{display:inline-flex!important;width:58px;height:58px;opacity:.92}.pp .stamp svg{width:100%;height:100%;color:#fff}.pp .stamp .ring{fill:var(--c);stroke:var(--c)}.pp .stamp .ring2{stroke:rgba(255,255,255,.75)}
.pp b{font-size:12px;color:var(--ink);text-align:center;line-height:1.2}.pp small{font-size:10.5px;color:var(--sub)}
.pp-dot{width:58px;height:58px;border-radius:50%;background:var(--c)}
.pp-empty{margin:0;text-align:center;color:var(--sub);font-size:13px}
.bye-pp{max-width:520px;margin:16px auto 0;background:rgba(255,253,248,.95)}.bye-pp:empty{display:none}

/* 2026-11-01 연속 출석 */
.streak{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 0;padding:8px 12px;border-radius:12px;background:#fff;border:1.5px solid var(--foil);color:var(--cv1)}
.streak[hidden],.out .streak{display:none!important}
.streak b{font-family:'Gowun Batang',serif;font-size:17px}.streak span{font-size:12.5px;color:var(--sub)}
@media (max-width:820px){.in .un .left .streak{margin-top:8px}}

/* 2026-11-02 디자인 통일 — 모든 창(비밀번호 · 사용법 · 정리 체크 · 선생님 PIN) = 종이색 여권 면 + 금박 테 + 도장 / 선생님 화면 = 도장 아이콘 · 무늬 없음 */
.stamp{display:none}
.sheet .stamp,.tch .stamp{display:inline-flex}.stamp svg{width:100%;height:100%;color:#fff}.stamp .ring{fill:var(--c,var(--cv1));stroke:var(--c,var(--cv1))}.stamp .ring2{stroke:rgba(255,255,255,.75)}
[data-site="IXL"],[data-log="IXL"]{--c:#1E8A4C}[data-site="Class5"]{--c:#D9472F}[data-site="ClassCard"]{--c:#2D6BD8}[data-site="AutoVoca"]{--c:#7448D0}[data-site="Raz-Plus"]{--c:#F2A516}[data-site="매일국어"]{--c:#0E8A8A}[data-site="수학다짐"]{--c:#1E8A4C}[data-site="메타수학"],[data-site="메타수학 학생홈"],[data-site="메타채점"]{--c:#2D6BD8}[data-site="EBS 중학"],[data-site="EBS 초등"]{--c:#D9472F}[data-site="국어하다"]{--c:#7448D0}[data-site="Padlet"]{--c:#E2534A}[data-site="미리캔버스"]{--c:#2E9C8F}[data-site="Canva"]{--c:#7448D0}[data-site="Quiz Battle"]{--c:#C2410C}[data-site="필기체 쓰기"]{--c:#BE185D}
[data-site="Raz-Plus"] .stamp svg{color:#3A2500}
/* 2026-11-12 또렷 노랑 도장 — Raz-Plus 노랑 규칙과 같게 (진갈색 선·글자) */
.right [data-log="또렷"] .howto{color:#3A2500}
.un .right [data-log="또렷"] .uses{color:#B87A00}
.lineic-on .un .right [data-log="또렷"] .ic.lineic{color:#3A2500}
.lineic-on .un .right [data-log="또렷"] .nm{text-shadow:none}
.stamp-A .un [data-log="또렷"] .stamp svg{color:#3A2500}
.stamp-A .un [data-log="또렷"] .stamp .ring{fill:#F2A516;stroke:#F2A516}
.stamp-A .un [data-log="또렷"] .stamp .ring2{stroke:rgba(58,37,0,.5)}
.stamp-B .un [data-log="또렷"] .stamp svg{color:#3A2500}
.stamp-B .un [data-log="또렷"] .stamp .ring{stroke:#3A2500}
.stamp-B .un [data-log="또렷"] .stamp .ring2{stroke:rgba(58,37,0,.45)}
.in .un .right [data-log="또렷"] .stamp svg{color:#3A2500!important}
.in .un .right [data-log="또렷"] .stamp .ring{fill:#F2A516;stroke:#F2A516}
[data-site="또렷"] .stamp svg{color:#3A2500}

.modal{background:rgba(30,20,36,.5)}
.sheet{background:#FFFDF8;border:2px solid var(--foil);border-radius:22px;box-shadow:0 20px 50px rgba(0,0,0,.35);position:relative}
.sheet::before{content:"";position:absolute;top:6px;right:6px;bottom:6px;left:6px;border:1px dashed rgba(184,147,74,.5);border-radius:16px;pointer-events:none}
.sheet h3{font-family:'Gowun Batang',serif!important;color:var(--cv1)!important;text-align:center;font-size:22px}
.sheet h3 small{display:block;font-family:'Gowun Dodum',sans-serif!important;font-size:13px!important;color:var(--sub)!important;margin:2px 0 0!important}
.sheetstamp{display:flex;justify-content:center;margin:-2px 0 6px}.sheetstamp .stamp{width:76px;height:76px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.18))}
.pw-sheet .stamp .ring{fill:var(--foil);stroke:var(--foil)}.pw-sheet .stamp svg{color:var(--cv2)}
.dots i{border-color:var(--foil)!important;width:18px;height:18px}.dots i.f{background:var(--cv1)!important;border-color:var(--cv1)!important}
.pad button{background:#fff!important;border:1.5px solid var(--pline,#E6DCCB)!important;border-radius:14px!important;font-family:'Gowun Batang',serif;color:var(--cv1);box-shadow:0 2px 0 rgba(40,30,50,.06)}
.pad button:active{background:#F3ECF5!important;transform:translateY(1px)}
.pad .s{font-family:'Gowun Dodum',sans-serif!important;color:var(--sub)!important}
.row button{border-radius:12px!important;border:1.5px solid var(--pline,#E6DCCB)!important;background:#fff!important;font-family:'Gowun Dodum',sans-serif;font-weight:700;color:var(--cv1)}
.row .ok{background:var(--cv1)!important;border-color:var(--cv1)!important;color:#fff!important}
.hw{border-radius:14px}.hw.ok{background:#F6F1E7!important;border:1px solid var(--pline,#E6DCCB)}.hw.ok h4{color:var(--cv1)!important}
.hw.no{background:#FFF4EC!important;border:1px solid #F2C9BC}
.ck b{color:var(--ink)}.sheet .ck input{accent-color:var(--cv1)!important}
/* 선생님 화면 */
body.btch{background-image:none!important;background-color:var(--paper,#EEF2EC)}
.tch .tile{background:#FFFDF8!important;border:1.5px solid var(--pline,#E6DCCB)!important;border-radius:18px!important;box-shadow:0 3px 0 rgba(40,30,50,.06)}
.tch .tile .stamp{width:48px;height:48px;grid-row:1/span 3;align-self:center}
.tch .tile .nm{font-weight:800;color:var(--ink)}
.tch .tile .en{color:var(--sub)!important}
.tch .tile .ic{background:#F3ECF5!important;color:var(--cv1)!important;border-radius:50%!important}
.tch h2{font-family:'Gowun Batang',serif;color:var(--cv1)}
.jump a{background:#FFFDF8;border:1.5px solid var(--pline,#E6DCCB);color:var(--cv1)}
body.btch .top{min-height:150px}
.tgate{background:linear-gradient(135deg,#2B1F33,#4B2E4F)!important}
.tg h3{font-family:'Gowun Batang',serif}
/* 2026-10-28 원장님 앱 그림 · 두 학원 그림 */
.tile .appart{display:block;width:104px;height:104px;object-fit:contain;margin:-8px 0 0 -6px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))}
.ic.artic{background:none!important;padding:0}.ic.artic img{width:100%;height:100%;object-fit:contain}
.tgate{flex-direction:row;padding:16px}.tgart{margin:0 28px 0 0;width:min(560px,48vw);max-height:86vh;object-fit:contain;border-radius:18px;border:2px solid var(--foil);box-shadow:0 12px 30px rgba(0,0,0,.4)}
@media (orientation:portrait){.tgate{flex-direction:column}.tgart{margin:0 0 16px 0;width:min(520px,86vw);max-height:32vh}}

/* 2026-10-29 엠베스트 강의 · 오늘의 순서 그림 */
.lecture .lecart{width:84px;height:84px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}
.routine ol.arty{display:grid;grid-template-columns:1fr 1fr;gap:10px}.routine ol.arty li{flex-direction:column;align-items:center;text-align:center;border:0!important;padding:6px 4px;gap:2px}
.routine ol.arty li::before{display:none}.routine ol.arty img{width:84px;height:84px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}
.routine ol.arty li span b{display:block;font-size:15px}.routine ol.arty li span small{font-size:12px}

/* 2026-10-29 창 그림: 사용법 · 정리 체크 · 수고했어요 */
.sheetart{display:block;width:110px;height:110px;object-fit:contain;margin:-6px auto 4px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.2))}
.byeart{width:min(300px,60vw);height:auto;margin-bottom:10px;filter:drop-shadow(0 10px 22px rgba(0,0,0,.35))}
`;

const THEME = {
  unique: { acc: '#4B2E4F', acc2: '#F3ECF4', heroB: '#2F1C33', soft: '#E9D49A' },
  mbest: { acc: '#1F7A5A', acc2: '#E6F4EE', heroB: '#14513C', soft: '#CDEBDD' },
  teacher: { acc: '#4B2E4F', acc2: '#F3ECF4', heroB: '#2F1C33', soft: '#E9D49A' }
};

export function buildLaunchers(ROOT, OUT) {
  const SH = path.join(ROOT, '..', 'shared');
  const CF = JSON.parse(fs.readFileSync(path.join(SH, 'tablet-launcher.json'), 'utf8'));
  const SL = JSON.parse(fs.readFileSync(path.join(SH, 'student-links.json'), 'utf8'));
  const SC = JSON.parse(fs.readFileSync(path.join(SH, 'shortcuts.json'), 'utf8'));
  const resolve = t => String(t).replace('{EXEC}', SC.exec).replace('{BASE}', SC.base).replace(/\{LINK:(\w+)\}/g, (_, k) => SC.links[k] || '');
  const scUrl = id => { const it = SC.items.find(x => x.id === id); if (!it) throw new Error('tablet-launcher.json: shortcuts.json 에 없는 id → ' + id); return resolve(it.to); };
  const urlOf = it => it.url || (it.tapp ? TAPP_URL + '?tab=' + encodeURIComponent(it.tapp) : scUrl(it.sc));

  // 학원별 학습 사이트: 런처 설정 순서대로, 설정에 없는 새 사이트(student-links.json 에 추가된 것)는 뒤에 자동으로
  // 2027-01-01 원장님 '매일국어와 국어하다 단추를 지운다, 런처에서' (하루국어로 옮김) — hideSites 에 적은 이름은 런처 학생·선생님 화면과 허용 목록에서 빠짐. 홈페이지·학습여권 목록(student-links.json)은 그대로
  const hideSites = new Set(CF.hideSites || []);
  const sitesOf = acad => {
    const map = (CF[acad] && CF[acad].sites) || {};
    const order = Object.keys(map);
    // 2026-11-02 태블릿에만 있는 항목 — appOnly:true(웹 주소 없는 앱 전용) · tpl(학생 이름이 들어가는 주소, 예: 퀴즈배틀) · url(런처 전용 학원 앱, 예: 텍스트 아틀리에) — student-links.json(홈페이지)에는 안 넣음
    const extra = order.filter(n => (map[n].appOnly || map[n].tpl || map[n].url) && !(SL[acad] || []).some(s => s.name === n)).map(n => ({ name: n, url: map[n].tpl || map[n].url || '#', ...map[n] }));
    return (SL[acad] || []).map(s => ({ ...s, ...(map[s.name] || {}) })).concat(extra).filter(s => !hideSites.has(s.name)).sort((a, b) => {
      const ia = order.indexOf(a.name), ib = order.indexOf(b.name);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  };
  const SITES = { unique: sitesOf('unique'), mbest: sitesOf('mbest') };
  const TOOLS = CF.tools || [];

  // 잠금 허용 목록 (세 화면 공통 — 어느 태블릿이든 같은 규칙)
  const allApps = [...SITES.unique, ...SITES.mbest, ...TOOLS, ...(CF.extraApps || []), CF.mbest.lecture]
    .filter(x => x && x.app && x.app.length).map(x => ({ name: x.name, app: x.app }));
  const allSites = [...new Set([...SITES.unique, ...SITES.mbest, ...TOOLS].filter(x => x.url && x.url !== '#').map(x => baseDomain(x.url)).concat(CF.extraSites || []))];
  // 2026-11-18 appFirst: 앱이 깔린 태블릿은 웹 단추를 숨기고, 다른 화면(학습여권·트래커 …)의 바로가기 주소도 앱으로 (태블릿 앱 setAppLinks)
  const appLinks = [...SITES.unique, ...SITES.mbest].filter(x => x.appFirst && x.app && x.url && x.url !== '#').map(x => ({ host: new URL(x.url).host, app: x.app }))
    .filter((x, i, a) => a.findIndex(y => y.host === x.host) === i);
  // 2026-11-19 학생이 끝날 때 지우지 않을 앱 (학원 공용 계정·본사 강의 앱) — 이름 단어를 모두 넘겨 깔린 앱을 다 찾음
  const keepLogin = new Set(CF.keepLogin || []);
  const keepApps = allApps.filter(x => keepLogin.has(x.name)).map(x => x.app);
  // 2026-11-25 webHere: 새 IXL 앱이 크롬의 ixl.com 주소를 가로채 🌐 웹도 앱으로 들어감 → 이 사이트 웹은 런처 안 웹 화면에서 (태블릿 앱 setWebHere)
  const webHere = [...new Set([...SITES.unique, ...SITES.mbest].filter(x => x.webHere && x.url && x.url !== '#').map(x => baseDomain(x.url)))];
  // 2026-12-15 hereOn: 앱도 크롬도 바로 닫히는 기종(SM-T583)에서만 그 사이트를 런처 안 웹 화면으로 — [{h:사이트, on:[기종 글자]}]
  const hereOn = [...SITES.unique, ...SITES.mbest].filter(x => x.hereOn && x.url && x.url !== '#').map(x => ({ h: baseDomain(x.url), on: x.hereOn, ...(x.herePc ? { pc: 1 } : {}) }))
    .filter((x, i, a) => a.findIndex(y => y.h === x.h) === i);
  // 2026-12-18 hereModels: 이 기종이면 크롬으로 가던 학습 사이트 웹을 모두 런처 안 웹 화면으로 (Quiz Battle·ClassCard·메타수학 웹 …) — 타일 앱은 그대로
  const hereModels = CF.hereModels || [];
  if (hereModels.length) {
    const inApp = ['pages.dev', 'workers.dev', 'google.com', 'googleusercontent.com'];
    [...SITES.unique, ...SITES.mbest].filter(x => x.url && x.url !== '#' && !x.webOff && /^https?:/.test(x.url)).map(x => baseDomain(x.url))
      .filter(h => !inApp.includes(h) && !hereOn.some(y => y.h === h))
      .forEach(h => { if (!hereOn.some(y => y.h === h)) hereOn.push({ h, on: hereModels }); });
  }
  const POLICY = { apps: allApps, sites: allSites, appLinks, webHere, hereOn, keep: keepApps };

  const ver = new Date().toISOString().slice(0, 16);
  const apps = [
    { key: 'utab', role: 'student', acad: 'unique', name: '유니크 태블릿 (학생)', short: '유니크 태블릿', icon: 'u-student', theme: '#4B2E4F',
      html: studentPage(CF.unique, SITES.unique, TOOLS, scUrl, null) },
    { key: 'mtab', role: 'student', acad: 'mbest', name: '엠베스트 태블릿 (학생)', short: '엠베스트 태블릿', icon: 'm-student', theme: '#1F7A5A',
      html: studentPage(CF.mbest, SITES.mbest, TOOLS, scUrl, CF.mbest.lecture) },
    { key: 'ttab', role: 'teacher', acad: 'teacher', name: '유니크 태블릿 (선생님)', short: '선생님 태블릿', icon: 'u-teacher', theme: '#2B1F17',
      html: teacherPage(CF.teacher, SITES, TOOLS, urlOf) }
  ];
  for (const A of apps) {
    const D = path.join(ROOT, 'dist-apps', A.key);
    fs.mkdirSync(path.join(D, 'sc'), { recursive: true });
    for (const s of ['192', '512']) fs.copyFileSync(path.join(OUT, 'sc', `${A.icon}-${s}.png`), path.join(D, 'sc', `${A.icon}-${s}.png`));
    fs.writeFileSync(path.join(D, 'app.webmanifest'), JSON.stringify({
      id: '/', name: A.name, short_name: A.short, lang: 'ko', start_url: '/?src=app', scope: '/',
      display: 'standalone', orientation: 'any', background_color: '#FAF7F1', theme_color: A.theme,
      icons: [
        { src: `/sc/${A.icon}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `/sc/${A.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: `/sc/${A.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
    }, null, 1));
    const ART = A.acad === 'mbest' ? 'mbest' : 'unique';   // 2026-10-28 머리 그림 (원장님 그림, 글씨 지움) home/launcher-art
    fs.mkdirSync(path.join(D, 'art'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'launcher-art', ART + '.webp'), path.join(D, 'art', 'banner.webp'));
    fs.copyFileSync(path.join(ROOT, 'launcher-art', ART + '-hero.webp'), path.join(D, 'art', 'hero.webp'));
    fs.copyFileSync(path.join(ROOT, 'launcher-art', ART + '-login.webp'), path.join(D, 'art', 'login.webp'));   // 2026-10-31 로그인 전 대기 화면 큰 그림
    fs.cpSync(path.join(ROOT, 'launcher-art', 'icons'), path.join(D, 'art', 'icons'), { recursive: true });   // 앱 그림
    fs.cpSync(path.join(ROOT, 'launcher-art', 'fonts'), path.join(D, 'art', 'fonts'), { recursive: true });   // 2026-12-11 나눔스퀘어라운드(폰트 보관함 136·138, 유니크 뱅크와 같은 파일) — 시안 html.v2
    fs.copyFileSync(path.join(ROOT, 'launcher-art', 'both.webp'), path.join(D, 'art', 'both.webp'));   // 두 학원 그림 (선생님 잠금 화면)   // 2026-10-28 여권 표지 그림 (원장님 그림: 유니크 = 유니콘·학습여권, 엠베스트 = 판다·학습 트래커)
    fs.writeFileSync(path.join(D, 'sw.js'), SW(A, ver));
    const UPD = path.join(ROOT, 'static', 'up', 'daily.json');   // 2026-12-05 UP 유니크완전 날짜별 할 일 (up/build.py 가 만듦)
    if (A.role === 'student' && fs.existsSync(UPD)) { fs.mkdirSync(path.join(D, 'up'), { recursive: true }); fs.copyFileSync(UPD, path.join(D, 'up', 'daily.json')); }
    fs.writeFileSync(path.join(D, '_headers'), '/*\n  Cache-Control: no-cache\n');
    const guides = {};
    if (A.role === 'student') for (const x of [...SITES[A.acad], ...TOOLS]) if (x.guide) guides[x.name] = { nm: x.label || '', en: x.en || '', how: x.guide.how || [], care: x.guide.care || [] };
    fs.writeFileSync(path.join(D, 'index.html'), shell(A, A.html, { guides, role: A.role, acad: A.acad, scr: A.key, gateLock: !!(CF[A.acad] && CF[A.acad].gateLock), exec: SC.exec, v2tabs: (CF[A.acad] && CF[A.acad].v2Tablets) || [], policy: POLICY, start: { unique: UTAB_URL, mbest: MTAB_URL }, ttab: TTAB_URL }));
  }

  // 태블릿 앱 파일 + 설치 QR 페이지 (utab)
  const U = path.join(ROOT, 'dist-apps', 'utab');
  const TD = path.join(ROOT, '..', 'tablet', 'dist');
  fs.mkdirSync(path.join(U, 'app'), { recursive: true });
  for (const f of ['unique-tablet.apk', 'version.json', 'unique-lite.apk', 'lite-version.json'])   // lite = 유니크 웹창(구형 태블릿, 11-04)
   if (fs.existsSync(path.join(TD, f))) fs.copyFileSync(path.join(TD, f), path.join(U, 'app', f));
  const QR = fs.readFileSync(path.join(ROOT, 'vendor', 'qrcode.js'), 'utf8');
  fs.writeFileSync(path.join(U, 'setup.html'), setupPage(QR));
  fs.writeFileSync(path.join(U, 'admin.html'), adminPage(SC.exec));   // 2026-11-01 강사앱 📱 태블릿 탭
}

const SW = (A, ver) => `// ${A.name} 런처 화면 기억 (${ver}) — 인터넷이 잠깐 끊겨도 첫 화면은 열림
var C = 'tab-${ver}';
var FILES = ['/', '/app.webmanifest', '/sc/${A.icon}-192.png', '/sc/${A.icon}-512.png', '/art/banner.webp', '/art/hero.webp', '/art/login.webp'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var key = u.pathname === '/' || u.pathname === '/index.html' ? '/' : u.pathname;
  if (FILES.indexOf(key) < 0) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r && r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); } return r; })
    .catch(function () { return caches.match(key).then(function (r) { return r || Response.error(); }); }));
});
`;


/* 2026-10-31 비자 도장 아이콘 (원장님 선화 아이콘 안 → SVG 로 직접) — 64×64, 둥근 선. 시안: ?ic=stampA (흰 카드+색 도장) · ?ic=stampB (색 카드+흰 도장) */
const starPts = (cx, cy, r) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push((cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1)); } return 'M' + p.join(' L') + ' Z'; };
const SP = {
  passport: '<path d="M23 21l3 4 6-6 6 6 3-4v6H23z"/><path d="M12 32c7-3 13-2 20 3v15c-7-5-13-6-20-3z"/><path d="M52 32c-7-3-13-2-20 3v15c7-5 13-6 20-3z"/>',
  ixl: '<circle cx="32" cy="33" r="15"/><circle cx="32" cy="33" r="9"/><circle cx="32" cy="33" r="3"/><path d="M41 24l9-9M46 15h4v4"/>',
  class5: '<rect x="12" y="22" width="26" height="20" rx="2"/><path d="M17 22v4M23 22v4M29 22v4M17 38v4M23 38v4M29 38v4"/><rect x="43" y="20" width="9" height="14" rx="4.5"/><path d="M40 31a7.5 7.5 0 0 0 15 0M47.5 39v5M43 44h9"/>',
  classcard: '<path d="M24 18h20a3 3 0 0 1 3 3v22"/><rect x="15" y="23" width="26" height="26" rx="3"/><path d="' + starPts(28, 36, 7) + '"/>',
  autovoca: '<rect x="18" y="15" width="26" height="34" rx="3"/><path d="M24 15v34M29 41l5-15 5 15M31 36h6"/><path d="M50 13v7M46.5 16.5h7"/>',
  raz: '<path d="M10 34c7-3 15-2 22 3 7-5 15-6 22-3v14c-7-3-15-2-22 3-7-5-15-6-22-3z"/><path d="M32 37v14"/><path d="M20 28h5v-4h5v-4h5"/><path d="' + starPts(44, 15, 5) + '"/>',
  dailykor: '<path d="M46 12l6 6-17 17-6-6z"/><path d="M29 29c-5 0-9 4-9 9 0 3-2 6-5 7 7 2 14 0 17-5 2-3 1-7-3-11"/><path d="M15 15v7M11.5 18.5h7"/>',
  mathdajim: '<rect x="12" y="12" width="40" height="40" rx="6"/><path d="M32 16v32M16 32h32" stroke-width="1.6"/><path d="M22 17v10M17 22h10"/><path d="M37 22h10"/><path d="M18 38l8 8M26 38l-8 8"/><path d="M37 39h10M37 45h10"/>',   // 2026-11-24 원장님: 수학다짐 단추 그림 (+ − × = 네 칸)
  metamath: '<rect x="12" y="14" width="22" height="32" rx="3"/><rect x="16" y="18" width="14" height="7" rx="1"/><path d="M17 31h0M23 31h0M29 31h0M17 37h0M23 37h0M29 37h0M17 42h0M23 42h0"/><path d="M36 50a13 13 0 0 1 26 0z"/><path d="M49 50l6-9"/>',
  ebs: '<rect x="12" y="17" width="40" height="26" rx="3"/><path d="M27 24l11 6-11 6z"/><path d="M24 49h16"/><path d="M22 10l3 4M32 8v4M42 10l-3 4"/>',
  'ebs-elem': '<rect x="12" y="17" width="40" height="26" rx="3"/><path d="M27 24l11 6-11 6z"/><path d="M24 49h16"/><path d="M22 10l3 4M32 8v4M42 10l-3 4"/>',
  koreahada: '<path d="M10 22c7-3 15-2 22 3 7-5 15-6 22-3v24c-7-3-15-2-22 3-7-5-15-6-22-3z"/><path d="M32 25v24M16 30h10M16 36h10M38 30h10M38 36h7"/>',
  lecture: '<rect x="14" y="22" width="36" height="22" rx="3"/><path d="M28 28l9 5-9 5z"/><path d="M14 22a18 18 0 0 1 36 0"/><rect x="9" y="22" width="6" height="11" rx="3"/><rect x="49" y="22" width="6" height="11" rx="3"/>',
  progress: '<rect x="16" y="14" width="32" height="38" rx="3"/><path d="M26 14v-3h12v3"/><path d="M22 27l3 3 6-6M22 39l3 3 6-6M35 27h8M35 39h8"/>',
  practice: '<rect x="14" y="13" width="28" height="38" rx="3"/><path d="M20 22h16M20 29h16M20 36h9"/><path d="M50 26l-14 14-4 1 1-4 14-14z"/>',
  mistakes: '<circle cx="32" cy="32" r="16"/><path d="M32 23v11M32 40v1"/>',
  quiz: '<path d="M18 50V14"/><path d="M18 15h26l-5 8 5 8H18"/><path d="M38 40l8 8M46 40l-8 8"/>',
  atelier: '<path d="M12 16h18v32H12z"/><path d="M17 24h8M17 30h8M17 36h5"/><path d="M50 12l4 4-16 16-6 2 2-6z"/><path d="M36 44h16"/>',   // 2026-11-03 텍스트 아틀리에 (본문 + 펜)
  cursive: '<path d="M12 40c4-12 8-14 10-10s-4 14 0 14 8-16 12-16-2 14 2 14 6-8 8-10"/><path d="M44 14l6 6-12 12-7 1 1-7z"/>',
  station: '<rect x="14" y="20" width="24" height="20" rx="3"/><path d="M20 26h12"/><path d="M38 26h12v14H38"/><path d="M44 20v-6M40 14h8"/><circle cx="20" cy="45" r="4"/><circle cx="32" cy="45" r="4"/><circle cx="45" cy="45" r="4"/><path d="M10 52h44"/>',   // 2026-11-12 Unique Station (문장 기차)
  logic: '<path d="M10 16h20v34H10z"/><path d="M15 24h10M15 30h10M15 36h6"/><rect x="38" y="10" width="16" height="9" rx="3"/><rect x="38" y="27" width="16" height="9" rx="3"/><rect x="38" y="44" width="16" height="9" rx="3"/><path d="M46 19v8M46 36v8M43 24l3 3 3-3M43 41l3 3 3-3"/><path d="M30 32h6"/>',   // 2026-11-12 Logic Writing (원고 + 논리 흐름)
  ttr: '<path d="M24 50c-4 0-7-3-7-6-4-1-7-4-7-8 0-3 2-6 5-7-1-5 3-10 8-10 2-4 6-6 10-5 4-2 9-1 11 3 5 0 9 4 8 9 3 2 5 5 4 9-1 3-4 6-7 6-1 5-6 8-11 7-2 1-4 2-6 2z"/><circle cx="33" cy="34" r="6"/><path d="M33 25v3M33 40v3M24 34h3M39 34h3M27 28l2 2M37 38l2 2M39 28l-2 2M29 38l-2 2"/><path d="M32 6v4M20 9l2 3M44 9l-2 3"/>',   // 2026-11-12 또렷 (뇌 + 톱니 + 반짝)
  grammar: '<path d="M14 26v12M20 22v20M44 22v20M50 26v12"/><path d="M20 32h24"/><path d="M26 18h12M26 46h12"/><path d="M32 18v-5M29 13h6"/>',   // 2026-12-04 원장님 '빠진 타일의 아이콘' — Grammar Gym (아령 + 문장 줄)
  bank: '<path d="M10 26l22-13 22 13z"/><path d="M14 30v16M24 30v16M40 30v16M50 30v16"/><path d="M9 50h46"/><circle cx="32" cy="22" r="2.5"/>',   // 2026-12-11 유니크 뱅크 (은행 건물)
  haruvoc: '<rect x="12" y="20" width="26" height="30" rx="3"/><path d="M20 20v-5a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3h-5"/><path d="M18 42l5-14 5 14M19.8 37h6.4"/><path d="M47 47l3 3 6-7"/>',   // 2026-12-11 하루영단어 (단어 카드 + 체크)
  harudaily: '<path d="M10 26c7-3 15-2 22 3 7-5 15-6 22-3v22c-7-3-15-2-22 3-7-5-15-6-22-3z"/><path d="M32 29v22"/><circle cx="32" cy="13" r="4"/><path d="M32 5v2M24 9l1.5 1.5M40 9l-1.5 1.5M22 15h2M40 15h2"/><path d="M15 34h10M15 40h8M39 34h10M39 40h8"/>',   // 2026-12-11 하루국어 (책 + 해 = 매일)
  harukor: '<path d="M10 22c7-3 15-2 22 3 7-5 15-6 22-3v24c-7-3-15-2-22 3-7-5-15-6-22-3z"/><path d="M32 25v24"/><path d="M38 42v-4h4v-4h4v-4h4"/><path d="M15 31h10M15 37h8"/><path d="M45 13v6M42 16h6"/>',   // 2026-12-04 하루국어 진단 (책 + 단계 계단)
  toeic: '<rect x="12" y="16" width="40" height="32" rx="4"/><path d="M20 26h12M20 33h9M20 40h12"/><path d="M38 34l4 4 8-9"/>',   // 2026-11-30 TOEIC Step Up 도장 (빈 칸이던 것)
  padlet: '<rect x="12" y="15" width="40" height="32" rx="3"/><rect x="17" y="20" width="12" height="10" rx="1.5"/><rect x="33" y="20" width="14" height="10" rx="1.5"/><rect x="17" y="34" width="30" height="8" rx="1.5"/><path d="M27 52h10"/>',
  miri: '<path d="M32 12c-11 0-20 8-20 19 0 9 7 14 13 12 3-1 4 2 3 5-1 4 2 5 6 5 10 0 18-9 18-21 0-11-9-20-20-20z"/><circle cx="23" cy="27" r="2.5"/><circle cx="32" cy="21" r="2.5"/><circle cx="42" cy="26" r="2.5"/><circle cx="44" cy="36" r="2.5"/>',
  canva: '<path d="M47 13l5 5-22 22-6 1 1-6z"/><path d="M24 41c-4 0-7 3-8 9 5 0 9-2 9-6"/><path d="M15 15v7M11.5 18.5h7M48 40v6M45 43h6"/>',
};
const STAMP_TOOL = { 'Padlet': 'padlet', '미리캔버스': 'miri', 'Canva': 'canva', 'Quiz Battle': 'quiz', '필기체 쓰기': 'cursive', '하루국어 진단': 'harukor', '유니크 뱅크': 'bank', '하루영단어': 'haruvoc', '하루국어': 'harudaily' };   // 2026-12-11 빠진 아이콘 3개   // 2026-12-04 하루국어 진단 그림
const stamp = k => SP[k] ? `<span class="stamp st-${k}"><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle class="ring" cx="32" cy="32" r="30.5"/><circle class="ring2" cx="32" cy="32" r="27" stroke-width="1" stroke-dasharray="2 3"/><g transform="translate(6.4 6.4) scale(.8)">${SP[k]}</g></svg></span>` : '';
const tileIc = x => (x.art ? `<img class="appart" src="/art/icons/${x.art}.webp" alt=""><span class="ic lineic">${ic(x.icon)}</span>` : `<span class="ic${SP[x.art || STAMP_TOOL[x.name]] ? ' hasst' : ''}">${ic(x.icon)}</span>`) + stamp(x.art || STAMP_TOOL[x.name]);   // 2026-10-28 원장님 앱 그림 (home/launcher-art/icons)
const appAttr = x => x && x.app && x.app.length ? ` data-app="${esc(JSON.stringify(x.app))}"${x.hereOn ? ` data-here-on="${esc(JSON.stringify(x.hereOn))}"${x.herePc ? ' data-here-pc="1"' : ''}` : ''}` : '';

/* ───── 학생 런처 (유니크 · 엠베스트) ───── */
function studentPage(S, sites, tools, scUrl, lecture) {
  const how = x => x.guide ? `<span class="howto" role="button" data-how="${esc(x.name)}">${ic('doc')}사용법</span>` : '';
  const tile = s => `<a class="tile${s.teacher ? ' t' : ''}${s.appOnly ? ' apponly' : ''}" href="${esc(s.url)}"${appAttr(s)}${s.appOnly ? ' data-only-app="1"' : ''}${s.tpl ? ` data-tpl="${esc(s.tpl)}"` : ''}${s.pass ? ' data-pass="1"' : ''}${s.webOff || s.appFirst ? ` data-web-off="${s.appFirst ? 'app' : '1'}"` : ''} data-log="${esc(s.name)}">
      ${tileIc(s)}<span class="badge">앱</span><span class="done">✓</span>
      <span class="nm">${esc(s.label || s.name)}</span>
      <span class="en">${esc(s.en || '')}</span>
      <span class="myid" data-id="${esc(s.name)}"></span>
      ${s.teacher ? '<span class="tag">선생님이 열어 줘요<br><small>Ask a teacher</small></span>' : `<span class="nt">${esc(s.note || '')}</span>`}
      <span class="uses" data-use="${esc(s.name)}"></span>
      ${how(s)}
      <span class="pick"><span class="pa" data-via="app">▶ 앱 · App</span><span class="pw" data-via="web">🌐 웹 · Web</span></span>
    </a>`;
  const toolTile = t => `<a class="tile sm" href="${esc(t.url)}"${appAttr(t)} data-log="${esc(t.name)}"><span class="ic">${ic(t.icon)}</span>${stamp(STAMP_TOOL[t.name])}<span class="nm">${esc(t.name)}<span class="badge">앱</span></span><span class="en">${esc(t.en || '')}</span><span class="nt">${esc(t.note || '')}</span>${how(t)}<span class="pick"><span class="pa" data-via="app">▶ 앱 · App</span><span class="pw" data-via="web">🌐 웹 · Web</span></span></a>`;
  const H = S.hero;
  const CK = S.checklist || [];
  return `
<header class="top">
  <div class="brand"><img src="/sc/${lecture ? 'm' : 'u'}-student-192.png" alt=""><div><b>${esc(S.title)}</b><small>${esc(S.en)}</small></div></div>
</header>
<div class="setup-note" id="setupNote">이 태블릿 이름과 학원이 아직 정해지지 않았어요 → 아래 <b>선생님</b> → <b>🔧 이 태블릿</b></div>
<div class="acadname${lecture ? ' mb' : ''}">${lecture ? '엠베스트유곡학원' : '유니크영어학원'}</div>
<main class="stu ${lecture ? 'mb' : 'un nv'}${sites.length > 12 ? ' many' : ''}" style="--ncol:${sites.length > 6 ? Math.ceil(sites.length / 2) : sites.length};--pcol:${sites.length > 5 ? Math.ceil(sites.length / 2) : sites.length};--nflow:${S.routine.length + (lecture ? 1 : 0)}"${S.gate ? ' data-gate="1"' : ''}>
  <div class="sbar" id="sbar">
    <div class="sbrand"><img src="/sc/${lecture ? 'm' : 'u'}-student-192.png" alt=""><b>${esc(S.title)}</b>${lecture ? '' : '<span class="v2brand"><img src="/art/icons/ui/logo.webp" alt=""><b>UNIQUE</b><i>나의 학습 공간 · Learning Studio</i></span>'}</div>
  <div class="start" id="start">
        <div class="acrow"><div class="acsw" id="acSw" role="group" aria-label="학원 고르기"><button type="button" data-to="unique" class="u${lecture ? '' : ' on'}">유니크 영어<small>Unique English</small></button><button type="button" data-to="mbest" class="m${lecture ? ' on' : ''}">엠베스트<small>Mbest</small></button></div><button type="button" class="instb" id="instBtn">${ic('grid')}설치 앱 · Apps</button></div>   <!-- 2026-11-10 원장님: 첫 화면에서 런처 고르기 · 설치 앱 목록 -->
        <h2>👋 시작하기 <small>Start here</small></h2>
        <p>내 이름을 찾아 누르고, 학생증 비밀번호를 넣어요.<br><small>Find your name, then your password.</small></p>
        <div class="recent" id="recent"></div>
        <span class="qwrap"><input id="q" type="search" autocomplete="off" placeholder="이름 두 글자 · Your name"><button type="button" class="qgo" id="qgo" aria-label="찾기 · Find">→</button></span>
        <div class="names" id="names"></div>
      </div>
    <div class="me"><b id="meName"></b><small id="meAt"></small></div>
    <button type="button" class="swapac" id="swapAc" hidden>${ic('swap')}${lecture ? '유니크로 · Unique' : '엠베스트로 · Mbest'}</button>
    <button type="button" class="endbtn" id="endBtn">${ic('lock')}${lecture ? '🏠 하원 · 다 했어요' : '다 했어요 · Done'}</button>
    ${lecture ? '' : '<span class="v2live"><i></i>수업 진행 중</span>'}
    <button type="button" class="tmb" data-timer>⏱ 타이머 · Timer</button>
    <button type="button" class="qr" data-qr data-log="QR">${ic('qr')}QR 스캔</button>
    <div class="clock"><b id="hm">--:--</b><small id="dt"></small><span class="bat" id="bat" hidden></span><small class="dev devc"></small></div>
  </div>
  <section class="left">
    ${lecture ? `<a class="hero has-art" id="hero" href="${esc(scUrl(H.sc))}" data-log="${esc(H.name)}">
      <img class="art" src="/art/hero.webp" alt="" width="600" height="495">
      <span class="ht"><b>${esc(H.name)}</b><i>${esc(H.en)}</i><small>${esc(H.note)}</small></span>
      <span class="go">열기 · Open →</span>
    </a>` : `<h2 class="nv-h">나의 오늘 <small>My day</small></h2>
    <div class="nv-next" id="nvNext" hidden></div>
    <div class="nv-stats" id="nvStats" hidden></div>
    <div class="nv-todo" id="nvTodo" hidden></div>`}   <!-- 2026-12-02 원장님 새 시안: 유니크는 '다음 학습 + 숫자 칸', 학습여권은 학습 사이트 판 안으로 -->
    ${lecture ? `<a id="meRep" href="#" data-log="메타수학 오류 신고" style="display:flex;align-items:center;gap:10px;margin:8px 0 0;padding:10px 14px;border-radius:16px;background:#EEF4FF;border:2px solid #9DB8EC;color:#1D3F86;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.06)"><span style="font-size:26px">🔍</span><span style="display:flex;flex-direction:column;line-height:1.3"><b style="font-size:16px">메타수학 오류 신고 · Report</b><small style="font-size:12.5px;color:#4A5A78;font-weight:600">정답·문제가 이상하면 알려 줘요 · 문화상품권 🎁</small></span></a>` : ''}   <!-- 2026-12-06 원장님: 메타수학 오류 신고 → 학습 트래커의 신고 창(&open=matherr, reg/MathErr Kit.html) -->
    <a id="retApp" href="#" hidden style="display:flex;align-items:center;gap:8px;margin:8px 0 0;padding:11px 16px;border-radius:16px;background:#fff;border:2px solid #D8B45C;color:#2F1C33;font-weight:800;font-size:16px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.08)"></a>
    <div class="streak" id="streak" hidden></div>
    <div class="meter" id="meter" hidden></div>
    ${S.gate ? '<div class="gate" id="gate" hidden></div>' : ''}
    ${lecture ? '' : `<div class="today" id="today"><h2>오늘 내 할 일 <small>My tasks today</small></h2><div id="todayBody" class="tb">불러오는 중…</div></div>`}
    <p class="hello">${esc(S.hello)}</p>
  </section>
  <section class="right">
    <h2 class="flowh">오늘의 순서 <small>Today's flow</small></h2>
    <div class="flowrow">
  ${lecture ? `<a class="lecture" href="#"${appAttr(lecture)} data-only-app="1" data-log="${esc(lecture.name)}">${lecture.art ? `<img class="lecart" src="/art/icons/${lecture.art}.webp" alt="">` : `<span class="ic">${ic(lecture.icon)}</span>`}${lecture.art ? stamp(lecture.art) : ''}<span><b>${esc(lecture.name)}</b><small>${esc(lecture.note || '')}</small></span></a>` : ''}
      ${S.routine.map((r, i) => `<div class="step"${r.k ? ` data-k="${esc(r.k)}"` : ''}${r.apps ? ` data-apps="${esc(r.apps.join('|'))}"` : ''}><span class="no">${i + 1}</span>${r.art ? `<img src="/art/icons/${r.art}.webp" alt="">` + stamp(r.art) : ''}<span><b>${esc(r.t)}</b><small>${esc(r.en)}</small></span></div>`).join('')}
    </div>
    ${lecture ? `<div class="today" id="today"><h2>오늘 내 할 일 <small>My tasks today</small></h2><div id="todayBody" class="tb">불러오는 중…</div></div>` : ''}
    ${lecture ? `<h2>학습 사이트 <small>Learning sites</small></h2>
    <div class="grid">${sites.map(tile).join('')}</div>` : `<div class="nv-sites"><h2>학습 사이트 <small>Learning sites</small></h2>
    <div class="grid">${sites.map(tile).join('')}<a class="tile nv-pass" id="hero" href="${esc(scUrl(H.sc))}" data-log="${esc(H.name)}">${stamp('passport')}<span class="nm">${esc(H.name)}</span><span class="go">열기 · Open</span><span class="nvp">기록 · 도장 · 미션</span></a>${Array.from({ length: Math.max(0, 16 - sites.length - 1) }, () => '<span class="tile nv-slot" aria-label="곧 추가될 앱"><span class="pl">＋</span><span class="nm">곧 추가</span><span class="en">Coming soon</span></span>').join('')}</div></div>`}
    <h2 class="h2b">수업 도구 <small>Class tools</small></h2>
    <div class="grid tools">${tools.map(toolTile).join('')}</div>
  </section>
</main>
<footer class="foot${lecture ? '' : ' nvf'}">
  ${lecture ? '' : `<button type="button" class="v2nav v2home" id="v2Home"><span>나의 수업 <small>오늘의 학습 진행</small></span></button><button type="button" class="v2nav" id="v2Apps"><span>학습 앱 <small>다른 학습 앱 보기</small></span></button>`}   <!-- 2026-12-11 4번 시안(html.v2)에서만 -->
  ${lecture ? '' : `<button type="button" class="fpass" id="footPass"><i class="fe">📓 </i><span>학습여권 <small>도장 · Passport</small></span></button>`}   <!-- 2026-12-04 원장님 '가로 화면에서 학습여권 들어가는 단추가 어려워졌다' → 아래 줄 맨 앞에 늘 보이는 큰 단추 -->
  <button type="button" class="fin" id="finBtn">${ic('list')}<span class="v2no">수업 끝 · 정리 체크 <small>Finish class</small></span><span class="v2only">마무리 <small>수업 정리 · 소감</small></span></button>
  ${lecture ? '' : `<button type="button" class="v2tool" id="v2Tool"><span>수업 도구 <small>Class tools</small></span></button>`}   <!-- 2026-12-11 2차 시안(html.v2)에서만 보임 -->
  <p>${esc(S.finish)}</p>
  <button type="button" class="door par" id="parBtn" hidden>👪 부모님 · Parents</button>
  <a class="door" href="${TTAB_URL}">${ic('lock')}선생님 · Teachers</a>
</footer>
<div class="modal" id="parBox"><div class="sheet pw-sheet">
  <h3>👪 부모님 시간 <small>Parent time · 개인 태블릿</small></h3>
  <div id="parAsk">
    <p class="parq pq1">얼마 동안 다른 앱을 쓸까요?</p>
    <div class="parmin"><button type="button" data-pm="30">30분</button><button type="button" data-pm="60" class="on">1시간</button><button type="button" data-pm="120">2시간</button></div>
  <div id="parRstBox" hidden>
    <p class="wipetx">태블릿 안의 <b>모든 앱 · 사진 · 계정</b>이 지워지고 처음 산 상태로 돌아가요. 유니크 런처도 지워집니다.<br>확인하려면 <b>초기화</b>라고 쓰고, 아래 숫자판으로 학부모 PIN 4자리를 넣으세요.</p>
    <input id="parRstTx" placeholder="초기화" autocomplete="off">
  </div>
    <p class="parq">학부모 PIN 4자리</p>
    <div class="dots" id="parDots"><i></i><i></i><i></i><i></i></div>
    <div class="pad" id="parPad"></div>
    <p class="err" id="parErr"></p>
  </div>
  <div id="parOn" hidden>
    <p class="parq"><b id="parLeft"></b> 남았어요 · 시간이 끝나면 저절로 다시 학습 화면만 열려요</p>
    <div class="row"><button type="button" id="parApps" class="ok">앱 목록 열기 · Apps</button><button type="button" id="parLock">지금 다시 잠그기</button></div>
  </div>
  <div class="row"><button type="button" id="parNo">닫기 · Close</button></div>
  <p class="parrst"><button type="button" id="parRst">태블릿 초기화 (일반 태블릿으로 되돌리기)</button></p>
</div></div>
<div class="modal" id="howBox"><div class="sheet how-sheet"><div class="sheetstamp" id="howArt"></div>
  <h3 id="howT"></h3>
  <div id="howB"></div>
  <div class="row"><button type="button" id="howNo">닫기 · Close</button><button type="button" id="howGo" class="ok">열기 · Open</button></div>
</div></div>
<div class="modal" id="pwBox"><div class="sheet pw-sheet" style="max-height:96vh;overflow-y:auto">
  <div class="sheetstamp">${stamp(lecture ? 'progress' : 'passport')}</div>
  <h3><span id="pwWho"></span> <small>비밀번호 · Password</small></h3>   <!-- 2026-12-11 12-08부터 5자리 — 자릿수 글자 뺌 -->
  <div class="dots" id="dots"><i></i><i></i><i></i><i></i></div>
  <div class="pad" id="pad"></div>
  <p class="err" id="pwErr"></p>
  <div class="row"><button type="button" id="pwNo">다른 이름 · Back</button></div>
  <button type="button" id="pwhOpen" style="display:block;width:100%;margin-top:10px;border:1px dashed #C9B9A6;background:none;border-radius:12px;padding:9px 12px;color:#6B5A48;font-size:14px;font-weight:700">🔑 비밀번호를 몰라요 · 선생님이 찾아 주기</button>
  <div id="pwh" style="display:none;margin-top:10px;text-align:left;font-size:14px;line-height:1.5">
    <div>선생님 PIN을 넣으면 비밀번호를 보여 주고, 여러 번 틀려 잠긴 것도 풀어 줘요.</div>
    <div style="display:flex;gap:8px;margin-top:8px"><input id="pwhPin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="선생님 PIN" style="flex:1;min-width:0;font-size:18px;padding:10px;border:2px solid #E3D6C6;border-radius:12px;text-align:center;letter-spacing:.2em"><button type="button" id="pwhGo" style="border:0;border-radius:12px;padding:0 16px;font-size:16px;font-weight:800;background:#5B3A8C;color:#fff">찾기</button></div>
    <div id="pwhOut" style="margin-top:8px;min-height:18px"></div>
  </div>
</div></div>
<div class="modal" id="acBox"><div class="sheet">
  <h3><span id="acWho"></span> <small>오늘 어느 공부? · Which class today?</small></h3>
  <div class="acpick"><button type="button" data-ac="unique" class="u">유니크 영어<small>Unique English</small></button><button type="button" data-ac="mbest" class="m">엠베스트<small>Mbest</small></button></div>
</div></div>
<div class="modal" id="finBox"><div class="sheet fin-sheet"><img class="sheetart" src="/art/icons/done.webp" alt="">
  <h3>수업 끝 정리 체크 <small>Before you leave</small></h3>
  <div class="passpage" id="finPage"></div>
  <div class="ckgrid"><div id="finApps"></div>
  ${CK.map(c => `<label class="ck"${/로그아웃/.test(c.t) ? ' data-lo="1"' : ''}><input type="checkbox"><span><b>${esc(c.t)}</b><small>${esc(c.en)}</small></span></label>`).join('')}</div>
  <p class="err" id="finErr" style="white-space:pre-line"></p>
  ${lecture ? `<div class="fingate" id="finGate" hidden style="margin:6px 0 10px;padding:10px 12px;border:2px dashed #E8842B;border-radius:12px;background:#FFF6EC;font-weight:800">🙋 기록할 게 없으면 선생님께 말해요 · 선생님 PIN<br><input id="finPin" type="password" inputmode="numeric" maxlength="6" style="font:inherit;font-size:22px;letter-spacing:6px;text-align:center;width:150px;padding:8px;margin-top:6px;border:1.5px solid #D9CFBD;border-radius:10px"></div>` : ''}
  <div class="row"><button type="button" id="finNo">아직이요</button><button type="button" id="finOk" class="ok">다 했어요! · Done</button></div>
</div></div>
<div class="bye" id="bye"><img class="byeart" src="/art/icons/done.webp" alt=""><b>수고했어요!</b><span>Great job today!<br>다음 친구를 위해 첫 화면으로 돌아가요</span><div class="passpage bye-pp" id="byePage"></div></div>
<div class="slam" id="slam" aria-hidden="true"></div>`;
}

/* ───── 선생님 런처 ───── */
function teacherPage(T, SITES, tools, urlOf) {
  const tile = it => `<a class="tile sm" href="${esc(urlOf(it))}"${appAttr(it)}${it.app && (!urlOf(it) || urlOf(it) === '#') ? ` data-only-app="1" data-nm="${esc(it.name)}"` : ''}>${SP[it.art] ? stamp(it.art) : `<span class="ic">${ic(it.icon)}</span>`}<span class="nm">${esc(it.name)}</span><span class="en">${esc(it.en || '')}</span>${it.note ? `<span class="nt">${esc(it.note)}</span>` : ''}</a>`;   // 2026-11-15 원장님: SE 교사용을 누르면 맨 위로만 올라감 — 앱 전용 타일은 못 찾으면 안내
  const siteTile = s => `<a class="tile sm${s.appOnly ? ' apponly' : ''}" href="${esc(s.url)}"${appAttr(s)}${s.appOnly ? ' data-only-app="1"' : ''}${s.webOff || s.appFirst ? ` data-web-off="${s.appFirst ? 'app' : '1'}"` : ''} data-site="${esc(s.name)}">${stamp(s.art || STAMP_TOOL[s.name]) || (s.art ? `<span class="ic artic"><img src="/art/icons/${s.art}.webp" alt=""></span>` : `<span class="ic">${ic(s.icon)}</span>`)}<span class="nm">${esc(s.label || s.name)}<span class="badge">앱</span></span><span class="en">${esc(s.en || '')}</span><span class="nt">${esc(s.teacher ? '학원 공용 계정' : (s.note || ''))}</span><span class="pick"><span class="pa" data-via="app">▶ 앱 · App</span><span class="pw" data-via="web">🌐 웹 · Web</span></span></a>`;
  const groupBody = g => {
    if (g.sites) { const seen = new Set(); return [].concat(...g.sites.map(a => SITES[a] || [])).filter(s => !s.tpl && !seen.has(s.name) && seen.add(s.name)).map(siteTile).join(''); }
    if (g.tools) return tools.map(siteTile).join('');
    return g.items.map(tile).join('');
  };
  return `
<header class="top">
  <div class="brand"><img src="/sc/u-teacher-192.png" alt=""><div><b>${esc(T.title)}</b><small>${esc(T.en)}<span class="dev"></span></small></div></div>
  <button type="button" class="tmb" data-timer>⏱ 타이머 · Timer</button>
  <button type="button" class="qr" data-qr>${ic('qr')}QR</button>
  <a class="hand tappbtn" href="${TAPP_URL}" data-log="강사앱">${ic('grid')}강사앱 · Teacher App</a>   <!-- 2026-11-03 원장님 요청 -->
  <a class="hand" href="${UTAB_URL}" data-student>${ic('swap')}학생 화면으로 · Student mode</a>
  <div class="clock"><b id="hm">--:--</b><small id="dt"></small><span class="bat" id="bat" hidden></span></div>
</header>
<nav class="jump"><a href="#ttr">🧠 또렷</a><a href="#hkor">📖 하루국어</a><a href="#srch">🔍 검색 허용</a><a href="#bright">💡 밝기</a><a href="#dev" class="only-native">🔧 이 태블릿</a><a href="#use">📋 오늘 사용</a>${T.groups.map((g, i) => `<a href="#g${i}">${esc(g.name)}</a>`).join('')}</nav>
<main class="tch">
  <section class="grp" id="ttr">
    <h2>🧠 또렷 <small>Brain training · 생각체력 훈련 — 선생님이 연 시간에만</small></h2>
    <div class="srbox">
      <p class="srnow" id="ttrNow">지금: 또렷 닫힘</p>
      <div class="srrow ttrg"><b>1편 조절</b><label><input type="checkbox" data-ttrg value="stroop" checked> 색만 골라라</label><label><input type="checkbox" data-ttrg value="order" checked> 문장 순서 기억</label><label><input type="checkbox" data-ttrg value="switch" checked> 규칙 바꾸기</label></div>
      <div class="srrow ttrg"><b>2편 기억</b><label><input type="checkbox" data-ttrg value="recall"> 아까 그 단어</label><label><input type="checkbox" data-ttrg value="nback"> 방금 그 단어</label><label><input type="checkbox" data-ttrg value="listen"> 들은 순서 🔊</label></div>
      <div class="srrow ttrg"><b>3편 집중</b><label><input type="checkbox" data-ttrg value="spot"> 닮은 단어 찾기</label><label><input type="checkbox" data-ttrg value="gonogo"> 놓치지 마</label><label><input type="checkbox" data-ttrg value="dual"> 두 줄 동시에</label></div>
      <div class="srrow ttrg"><b>5편 속도</b><label><input type="checkbox" data-ttrg value="truefalse"> 참/거짓 빠른 판단</label><label><input type="checkbox" data-ttrg value="sym"> 기호-단어 짝</label><label><input type="checkbox" data-ttrg value="sort"> 빠른 분류</label></div>
      <div class="srrow ttrg"><b>4편 공간</b><label><input type="checkbox" data-ttrg value="spell"> 철자 자리 기억</label><label><input type="checkbox" data-ttrg value="rotate"> 돌아간 글자</label><label><input type="checkbox" data-ttrg value="route"> 길 기억하기</label></div>
      <div class="srrow ttrg"><b>6편 계획</b><label><input type="checkbox" data-ttrg value="tower"> 문장 탑</label><label><input type="checkbox" data-ttrg value="maze"> 최소 경로 퍼즐</label><label><input type="checkbox" data-ttrg value="events"> 사건 순서 맞추기</label></div>
      <div class="srrow ttrg"><b>7편 추론</b><label><input type="checkbox" data-ttrg value="rule"> 다음 단어 규칙 찾기</label><label><input type="checkbox" data-ttrg value="analogy"> A:B = C:?</label><label><input type="checkbox" data-ttrg value="piece"> 빠진 조각</label></div>
      <div class="srrow ttrg"><b>8편 인출</b><label><input type="checkbox" data-ttrg value="letter"> 첫 글자 단어 ⌨</label><label><input type="checkbox" data-ttrg value="group"> 같은 무리 단어 ⌨</label><label><input type="checkbox" data-ttrg value="chain"> 단어 사슬 ⌨</label></div>
      <div class="srrow ttrg"><b>9편 메타</b><label><input type="checkbox" data-ttrg value="conf"> 확신도 맞히기</label><label><input type="checkbox" data-ttrg value="predict"> 예측 vs 실제</label><label><input type="checkbox" data-ttrg value="plan"> 나만의 공부 계획</label></div>
      <div class="srrow ttrg"><b>안내 언어</b><label><input type="radio" name="ttrlang" data-ttrl value="ko" checked> 한국어</label><label><input type="radio" name="ttrlang" data-ttrl value="en"> English (영어로 진행)</label></div>
      <div class="srrow"><b>유니크 태블릿 모두</b><button type="button" data-ttr="10" data-ttrsc="unique">10분 열기</button><button type="button" data-ttr="20" data-ttrsc="unique">20분 열기</button><button type="button" data-ttr="20" data-ttrsc="unique" data-ttrdiag="1">🩺 진단 1판 20분</button><button type="button" data-ttr="20" data-ttrsc="unique" data-ttrdiag="2판">🩺 진단 2판 20분</button><button type="button" class="off" data-ttr="0" data-ttrsc="unique">닫기</button></div>
      <div class="srrow"><b>엠베스트 태블릿 모두</b><button type="button" data-ttr="10" data-ttrsc="mbest">10분 열기</button><button type="button" data-ttr="20" data-ttrsc="mbest">20분 열기</button><button type="button" data-ttr="20" data-ttrsc="mbest" data-ttrdiag="1">🩺 진단 1판 20분</button><button type="button" data-ttr="20" data-ttrsc="mbest" data-ttrdiag="2판">🩺 진단 2판 20분</button><button type="button" class="off" data-ttr="0" data-ttrsc="mbest">닫기</button></div>
      <div class="srrow"><b>결과 · 피드백</b><button type="button" data-ttr-report>반 결과 · 학생별 피드백 보기</button></div>
      <p class="srnote">강사 PIN 확인 뒤 열려요. 유니크·엠베스트는 따로 열려요. 학생은 학생 화면에서 이름으로 시작한 뒤 「또렷」 타일(또는 아래쪽 🧠 띠)을 눌러요. 1분 안에 태블릿마다 보이고, 시간이 끝나면 하던 게임만 마치고 저절로 닫혀요. 기록은 학생 이름(통합ID)으로 학원에 저장돼요.</p>
    </div>
  </section>
  <section class="grp" id="hkor">
    <h2>📖 하루국어 열기 <small>Haru Korean · 수업 중에 잠깐</small></h2>
    <div class="srbox">
      <p class="srnow" id="hkNow">지금: 하루국어 학생에게만 열려 있어요</p>
      <div class="srrow only-native"><b>이 태블릿만</b><button type="button" data-hk="10" data-hksc="me">10분</button><button type="button" data-hk="20" data-hksc="me">20분</button><button type="button" data-hk="40" data-hksc="me">40분</button><button type="button" class="off" data-hk="0" data-hksc="me">닫기</button></div>
      <div class="srrow"><b>유니크 태블릿 모두</b><button type="button" data-hk="10" data-hksc="unique">10분</button><button type="button" data-hk="20" data-hksc="unique">20분</button><button type="button" data-hk="40" data-hksc="unique">40분</button><button type="button" class="off" data-hk="0" data-hksc="unique">닫기</button></div>
      <div class="srrow"><b>엠베스트 태블릿 모두</b><button type="button" data-hk="10" data-hksc="mbest">10분</button><button type="button" data-hk="20" data-hksc="mbest">20분</button><button type="button" data-hk="40" data-hksc="mbest">40분</button><button type="button" class="off" data-hk="0" data-hksc="mbest">닫기</button></div>
      <p class="srnote">강사 PIN 확인 뒤 열려요. 1분 안에 태블릿마다 하루국어 타일이 선명해져요. 한 회차는 약 15분 — 처음 하는 학생은 레벨 테스트(20~30분)부터 하니 40분이 좋아요. 시간이 끝나면 풀던 회차까지 마치고 저절로 닫혀요. 늘 열어 둘 학생은 하루국어 관리에서 원장·부원장·실장이 켜요.</p>
    </div>
  </section>
  <section class="grp" id="srch">
    <h2>🔍 크롬 검색 허용 <small>Research time · 리서치 수업</small></h2>
    <div class="srbox">
      <p class="srnow" id="srNow">지금: 크롬은 학습 사이트만 열려요</p>
      <div class="srrow only-native"><b>이 태블릿만</b><button type="button" data-sr="5" data-sc="me">5분</button><button type="button" data-sr="10" data-sc="me">10분</button><button type="button" data-sr="15" data-sc="me">15분</button><button type="button" class="off" data-sr="0" data-sc="me">끄기</button></div>
      <div class="srrow"><b>유니크 태블릿 모두</b><button type="button" data-sr="5" data-sc="unique">5분</button><button type="button" data-sr="10" data-sc="unique">10분</button><button type="button" data-sr="15" data-sc="unique">15분</button><button type="button" class="off" data-sr="0" data-sc="unique">끄기</button></div>
      <div class="srrow"><b>엠베스트 태블릿 모두</b><button type="button" data-sr="5" data-sc="mbest">5분</button><button type="button" data-sr="10" data-sc="mbest">10분</button><button type="button" data-sr="15" data-sc="mbest">15분</button><button type="button" class="off" data-sr="0" data-sc="mbest">끄기</button></div>
      <p class="srnote">강사 PIN 확인 뒤 열려요. '모두'는 태블릿마다 1분 안에 반영 · 시간이 끝나면 저절로 다시 학습 사이트만. 검색 중에도 구글 세이프서치·유튜브 엄격 모드는 켜져 있어요.</p>
    </div>
  </section>
  <section class="grp" id="bright">
    <h2>💡 화면 밝기 <small>Screen brightness · 밝기 최적화(자동 밝기) 끄고 고정 — 기본 80%</small></h2>
    <div class="srbox">
      <p class="srnow" id="brNow">불러오는 중…</p>
      <div class="srrow only-native"><b>이 태블릿만</b><button type="button" data-br="60" data-brsc="me">60%</button><button type="button" data-br="80" data-brsc="me">80%</button><button type="button" data-br="100" data-brsc="me">100%</button><button type="button" class="off" data-br="0" data-brsc="me">학원 값으로</button></div>
      <div class="srrow"><b>유니크 태블릿 모두</b><button type="button" data-br="60" data-brsc="unique">60%</button><button type="button" data-br="80" data-brsc="unique">80%</button><button type="button" data-br="100" data-brsc="unique">100%</button></div>
      <div class="srrow"><b>엠베스트 태블릿 모두</b><button type="button" data-br="60" data-brsc="mbest">60%</button><button type="button" data-br="80" data-brsc="mbest">80%</button><button type="button" data-br="100" data-brsc="mbest">100%</button></div>
      <div class="srrow only-native brperm" id="brPermRow"><b>⚠ 이 태블릿</b><button type="button" data-brperm>💡 밝기 권한 켜기</button><span class="brwhy">초기화 없이 설치한 태블릿은 한 번만 「시스템 설정 변경」을 허용해 주세요</span></div>
      <p class="srnote">강사 PIN 확인 뒤 바뀌어요. '모두'는 태블릿마다 1분 안에 반영 · 런처로 돌아올 때와 화면이 다시 켜질 때마다 이 밝기로 되돌려요(학생이 낮춰도 다음 학생은 밝게). 이 태블릿만 / 모두 중 나중에 누른 값이 이겨요.</p>
    </div>
  </section>
  <section class="grp only-native" id="dev">
    <h2>🔧 이 태블릿 <small>This tablet</small></h2>
    <div class="devbox">
      <div class="devinfo" id="devInfo">확인 중…</div>
      <div class="apkst" id="apkSt" style="display:none"></div>
      <div class="devbtns">
        <button type="button" data-act="name">${ic('edit')}이름 · 학원 정하기</button>
        <button type="button" data-act="devlist">${ic('list')}학원 태블릿 번호 목록</button>
        <button type="button" data-act="acct" id="acctBtn" style="display:none">${ic('lock')}스토어 계정 확인</button>
        <button type="button" data-act="ixlup">${ic('lock')}IXL 자동 업데이트 끄기</button>
        <button type="button" data-act="ixlput" id="ixlPutBtn" style="display:none">${ic('upload')}IXL 8.2.3 올리기 (이 태블릿 → 서버)</button>
        <button type="button" data-act="ixlget" id="ixlGetBtn" style="display:none">${ic('swap')}IXL 8.2.3 깔기 (서버 → 이 태블릿)</button>
        <button type="button" data-act="acad" id="acadBtn">${ic('swap')}기본 학원 바꾸기 (유니크 ↔ 엠베스트)</button>
        <button type="button" data-act="openu">${ic('swap')}이번만 유니크 학생 화면</button>
        <button type="button" data-act="openm">${ic('swap')}이번만 엠베스트 학생 화면</button>
        <button type="button" data-act="apps">${ic('grid')}설치 앱 다시 찾기</button>
        <button type="button" data-act="instlist">${ic('list')}설치 앱 목록 보기</button>
        <button type="button" data-act="maint">${ic('wrench')}관리 모드 15분 (설정 · 플레이스토어)</button>
        <button type="button" data-act="settings" class="m">설정 열기</button>
        <button type="button" data-act="store" class="m">플레이스토어</button>
        <button type="button" data-act="relock" class="m">${ic('lock')}다시 잠그기</button>
        <button type="button" data-act="ppin">👪 학부모 PIN 정하기 (개인 태블릿)</button>
        <button type="button" data-act="wifi">${ic('upload')}와이파이 바꾸기</button>
        <button type="button" data-act="guard" id="guardBtn" style="display:none">${ic('lock')}유니크 지킴이 켜기 (Fire · 잠금 약함 태블릿)</button>
        <button type="button" data-act="floater" id="floatBtn">${ic('home')}떠 있는 단추 켜기 (태블릿마다 한 번)</button>
        <button type="button" data-act="update">${ic('upload')}앱 업데이트 확인</button>
        <button type="button" data-act="wipe" class="danger">${ic('wrench')}초기화 (다시 설치 준비)</button>
      </div>
      <p class="gn">버튼마다 강사 PIN 을 한 번 확인해요 (10분 동안 기억). 관리 모드가 끝나거나 홈으로 오면 다시 잠겨요.<br>학생은 이름으로 시작하면 다니는 학원 화면으로 <b>저절로</b> 바뀌고, 끝나면 이 태블릿의 기본 학원 화면으로 돌아와요. '이번만' 화면도 끝나거나 3분 비어 있으면 기본 화면으로 돌아와요.</p>
    </div>
  </section>
  <section class="grp" id="use">
    <h2>📋 오늘 태블릿 사용 <small>Who used the tablets today</small></h2>
    <div class="devbox"><div class="devbtns"><button type="button" data-act="today">${ic('list')}오늘 사용 보기 (강사 PIN)</button></div><div id="useOut" class="useout"></div></div>
  </section>
${T.groups.map((g, i) => `  <section class="grp" id="g${i}">
    <h2>${esc(g.name)} <small>${esc(g.en)}</small></h2>${g.note ? `<p class="gn">${esc(g.note)}</p>` : ''}
    <div class="grid">${groupBody(g)}</div>
  </section>`).join('\n')}
</main>
<footer class="foot"><p>화면마다 강사 PIN 으로 열려요 · 수업이 끝나면 <b>학생 화면으로</b> 넘겨 주세요 (10분 동안 손대지 않으면 저절로 넘어가요)</p></footer>
<div class="tgate" id="tgate"><img class="tgart" src="/art/both.webp" alt=""><div class="sheet tg">
  <h3>선생님 화면 <small>Teachers only</small></h3>
  <p class="gn">강사 PIN 4자리 · Teacher PIN</p>
  <div class="dots" id="tgDots"><i></i><i></i><i></i><i></i></div>
  <div class="pad" id="tgPad"></div>
  <p class="err" id="tgErr"></p>
  <div class="row"><a class="back" href="${UTAB_URL}" data-student>← 학생 화면으로 · Student mode</a></div>
</div></div>
<div class="modal" id="pinBox"><div class="sheet">
  <h3 id="pinTitle">강사 PIN</h3>
  <div id="pinPadWrap"><div class="dots" id="pinDots"><i></i><i></i><i></i><i></i></div><div class="pad" id="pinPad"></div></div>
  <div id="nameRow" class="namerow"><input id="devName" placeholder="태블릿 번호 (예: 유니크1관-03) · 겹치면 알려 줘요"><select id="devAcad"><option value="unique">유니크</option><option value="mbest">엠베스트</option></select></div>
  <p class="err" id="pinErr"></p>
  <div class="row"><button type="button" id="pinNo">닫기</button><button type="button" id="pinOk" class="ok">확인</button></div>
</div></div>
<div class="modal" id="dupBox"><div class="sheet">
  <h3>이미 쓰는 번호예요 <small>Number in use</small></h3>
  <p class="wipetx" id="dupTx"></p>
  <div class="dupbtns" id="dupBtns"></div>
  <div class="row"><button type="button" id="dupNo">다시 고르기</button></div>
</div></div>
<div class="modal" id="dlBox"><div class="sheet inst-sheet">
  <h3>학원 태블릿 번호 목록 <small>Tablet numbers</small></h3>
  <p class="instsum" id="dlSum"></p>
  <div class="dll useout" id="dlL"></div>
  <div class="row"><button type="button" id="dlNo">닫기 · Close</button></div>
</div></div>
<div class="modal" id="ppBox"><div class="sheet">
  <h3>👪 학부모 PIN <small>Parent PIN · 개인 태블릿</small></h3>
  <p class="wipetx">부모님이 직접 숫자 4자리를 두 번 넣어 주세요. 집에서 학생 첫 화면 <b>👪 부모님</b> → PIN 으로 30분·1시간·2시간 동안 다른 앱을 쓸 수 있고, 시간이 끝나면 저절로 다시 잠겨요.<br>PIN 은 이 태블릿 안에만 저장돼요. 잊으면 학원에서 다시 정해요.</p>
  <input id="pp1" type="password" inputmode="numeric" maxlength="4" placeholder="학부모 PIN 4자리" autocomplete="off">
  <input id="pp2" type="password" inputmode="numeric" maxlength="4" placeholder="한 번 더" autocomplete="off" style="margin-top:8px">
  <p class="err" id="ppErr"></p>
  <div class="row"><button type="button" id="ppDel">PIN 지우기</button><button type="button" id="ppNo">닫기</button><button type="button" id="ppOk" class="ok">저장</button></div>
</div></div>
<div class="modal" id="wipeBox"><div class="sheet">
  <h3>이 태블릿을 초기화할까요? <small>Factory reset</small></h3>
  <p class="wipetx">태블릿 안의 <b>모든 앱·설정·로그인</b>이 지워지고 처음 화면으로 돌아가요. 구글 계정은 묻지 않아요.<br>초기화가 끝나면 첫 화면 빈 곳을 <b>6번 톡톡</b> → 설치 QR 을 찍어 다시 설치하세요.</p>
  <p class="wipetx">확인하려면 아래에 <b>초기화</b> 라고 쓰세요.</p>
  <input id="wipeTx" placeholder="초기화" autocomplete="off">
  <div class="row"><button type="button" id="wipeNo">아니요</button><button type="button" id="wipeOk" class="ok danger">초기화</button></div>
</div></div>`;
}

/* ───── 공통 껍데기 + 태블릿 앱 연결 스크립트 ───── */
function shell(A, body, CFG) {
  const T = THEME[A.acad];
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="theme-color" content="${A.theme}">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(A.short)}">
<title>${esc(A.name)}</title>
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/sc/${A.icon}-192.png"><link rel="apple-touch-icon" href="/sc/${A.icon}-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@600;700&family=Gowun+Batang:wght@400;700&family=Gowun+Dodum&display=swap" rel="stylesheet">
<style>
:root{--bg:#FAF7F1;--card:#FFFFFF;--ink:#2B1F17;--sub:#6B5A4D;--line:#E6DCCB;--gold:#B8934A;--plum:${T.acc};--plum2:${T.acc2};--heroB:${T.heroB};--hbrgb:${[1,3,5].map(i=>parseInt(T.heroB.slice(i,i+2),16)).join(',')};--soft:${T.soft};--br:#4A3426}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink);font-family:'Noto Sans KR',system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
body{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
a{color:inherit;text-decoration:none}button{font:inherit;cursor:pointer}
h2{font-family:'Noto Serif KR',serif;font-size:20px;margin:0 0 12px;color:var(--br)}h2 small{font-family:'Noto Sans KR';font-weight:500;font-size:13px;color:var(--sub);margin-left:6px}.h2b{margin-top:26px}
.top{display:flex;align-items:center;gap:14px;padding:18px 28px;border-bottom:2px solid var(--gold);background:linear-gradient(#fff,var(--bg))}
.brand{display:flex;align-items:center;gap:12px;flex:1;min-width:0}.brand img{width:48px;height:48px;border-radius:12px}
.brand b{display:block;font-family:'Noto Serif KR',serif;font-size:24px;color:var(--plum)}.brand small{color:var(--sub);font-size:13px;letter-spacing:.04em}.brand .dev:not(:empty)::before{content:' · '}.brand .dev{color:var(--ink);font-weight:700}.brand .dev.bad{color:#A33}
.clock{text-align:right}.clock b{display:block;font-size:30px;font-variant-numeric:tabular-nums;color:var(--br)}.clock small{color:var(--sub);font-size:13px}
.ic{display:inline-flex;width:46px;height:46px;border-radius:12px;align-items:center;justify-content:center;background:var(--plum2);color:var(--plum)}.ic svg{width:26px;height:26px}
.tile{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:18px;border-radius:16px;background:var(--card);border:1px solid var(--line);min-height:150px;transition:transform .08s,box-shadow .15s}
.tile:active{transform:scale(.97)}.tile:hover{box-shadow:0 4px 14px rgba(74,52,38,.12)}
.tile .ic{margin-bottom:8px}.tile .nm{font-size:20px;font-weight:700}.tile .en{font-size:13px;color:var(--gold);font-weight:500}.tile .nt{font-size:13px;color:var(--sub);line-height:1.4}
.tile.t{border-style:dashed}.tile .tag{margin-top:auto;font-size:12px;color:var(--plum);background:var(--plum2);border-radius:12px;padding:4px 10px;line-height:1.35}.tile .tag small{opacity:.8}
.badge{display:none;font-size:11px;font-weight:700;color:#fff;background:var(--plum);border-radius:8px;padding:1px 7px;margin-left:6px;vertical-align:2px}
.tile>.badge{position:absolute;top:14px;right:14px;margin:0}.has-app .badge{display:inline-block}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.foot{margin-top:auto;display:flex;align-items:center;gap:14px;padding:14px 28px;border-top:1px solid var(--line);color:var(--sub);font-size:14px}.foot p{margin:0;flex:1}
.door,.hand,.qr{display:inline-flex;align-items:center;gap:6px;font-size:14px;border:1px solid var(--line);border-radius:24px;padding:8px 14px;background:#fff;color:var(--sub)}.door svg,.hand svg,.qr svg{width:18px;height:18px}
.qr{display:none;border-color:var(--plum);color:var(--plum);font-weight:700;font-size:15px;padding:9px 16px}.native .qr{display:inline-flex}
.only-native{display:none!important}.native .only-native{display:block!important}.native nav .only-native{display:inline-block!important}.native .srrow.only-native{display:flex!important}
.setup-note{display:none;margin:14px 28px 0;padding:10px 14px;border-radius:12px;background:#FFF4DC;color:#7A5A14;font-size:14px}.need-setup .setup-note{display:block}
/* 학생 */
.stu{flex:1;display:grid;grid-template-columns:minmax(300px,1fr) 2fr;gap:26px;padding:24px 28px}
.hero{display:flex;flex-direction:column;gap:14px;padding:26px;border-radius:20px;color:#fff;background:linear-gradient(135deg,var(--plum),var(--heroB));border-bottom:4px solid var(--gold)}
.hero .ic{width:64px;height:64px;background:rgba(255,255,255,.14);color:#F3E3B5}.hero .ic svg{width:36px;height:36px}
.hero .ht b{display:block;font-family:'Noto Serif KR',serif;font-size:32px}.hero .ht i{display:block;font-style:normal;color:var(--soft);font-size:16px;letter-spacing:.04em}.hero .ht small{display:block;margin-top:6px;opacity:.85;font-size:14px}
.hero .go{align-self:flex-start;background:var(--gold);color:#2B1F17;font-weight:700;border-radius:24px;padding:9px 18px}
.lecture{display:flex;align-items:center;gap:14px;margin-top:14px;padding:16px 18px;border-radius:16px;background:#fff;border:2px solid var(--plum)}.lecture b{display:block;font-size:19px}.lecture small{color:var(--sub);font-size:13px}
.routine{margin-top:20px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px}
.routine ol{margin:0;padding:0;list-style:none;counter-reset:r}.routine li{counter-increment:r;display:flex;align-items:baseline;gap:10px;padding:7px 0;border-top:1px dashed var(--line)}.routine li:first-child{border-top:0}
.routine li::before{content:counter(r);flex:0 0 26px;height:26px;border-radius:50%;background:var(--gold);color:#fff;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-size:14px}
.routine li b{font-size:16px}.routine li small{color:var(--sub);font-size:13px}
.hello{margin:16px 4px 0;color:var(--sub);font-family:'Noto Serif KR',serif}
/* 2026-10-26 앱 사용법 팝업 */
.howto{position:absolute;right:12px;bottom:12px;display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--plum);background:var(--plum2);border:1px solid var(--plum);border-radius:14px;padding:5px 10px;opacity:1!important}.howto svg{width:14px;height:14px}
.stu .tile{padding-bottom:46px}.stu .tile.sm{padding-bottom:48px}
.locked .right .tile .howto{background:#fff}
@media (max-width:820px){.stu .tile{min-width:0}.foot .fin{width:100%;justify-content:center}.foot p{flex:1 1 100%}}
/* 2026-11-09 가로 화면에서 정리 체크가 화면을 넘침 → 왼쪽 여권 페이지 + 오른쪽 체크 두 줄, 그림 숨김 · 어떤 길이든 스크롤되고 단추는 늘 보임 */
.sheet.fin-sheet{max-height:94vh;overflow:auto}.sheet.fin-sheet>.row{position:sticky;bottom:-22px;background:#FFFDF8;padding:10px 0;margin-bottom:-12px;z-index:1}
@media (orientation:landscape) and (min-width:821px){.sheet.fin-sheet{width:min(1040px,95vw);padding:18px 26px 22px;display:grid;grid-template-columns:minmax(260px,1fr) 2fr;column-gap:24px;align-items:start}.fin-sheet .sheetart{display:none}.fin-sheet h3,.fin-sheet .err,.fin-sheet>.row{grid-column:1/-1}.fin-sheet h3{margin-bottom:8px}.fin-sheet .passpage{margin:0}.fin-sheet .ckgrid{display:grid;grid-template-columns:1fr 1fr;column-gap:22px}.fin-sheet #finApps{display:contents}.fin-sheet .ck{padding:8px 0;gap:10px}.fin-sheet .ck b{font-size:16px;word-break:keep-all}.fin-sheet .pp-grid{gap:6px 8px}}
.how-sheet{width:min(560px,94vw);max-height:88vh;overflow:auto}.how-sheet h3 small{font-family:'Noto Sans KR';font-size:14px;color:var(--gold);font-weight:500;margin-left:8px}
.hw{margin:0 0 14px;padding:14px 16px;border-radius:14px}.hw h4{margin:0 0 8px;font-size:16px}.hw ul{margin:0;padding-left:20px}.hw li{font-size:17px;line-height:1.5;margin:4px 0}
.hw.ok{background:var(--plum2)}.hw.ok h4{color:var(--plum)}.hw.no{background:#FFF1EC;border:1px solid #F2C9BC}.hw.no h4{color:#A33}
/* 2026-10-26 학습여권 먼저 · 수업 끝 체크 */
.gate{margin-top:14px;padding:14px 18px;border-radius:16px;background:#FFF4DC;color:#7A5A14;border:2px dashed var(--gold)}.gate b{display:block;font-size:19px}.gate small{display:block;font-size:13px;margin-top:2px}
.gate.ask{padding:0;border:0;background:none}.gate.ask button{width:100%;padding:16px;border-radius:16px;border:0;background:var(--gold);color:#2B1F17;font-size:20px;font-weight:700;animation:pulse 1.6s infinite}.gate.ask button small{font-weight:500}
.gate.done{background:#E3F2E8;color:#23744A;border:2px solid #B9DEC6}
/* 2026-11-04 오늘 도장 다시 확인 · 취소 — 타일용 .done{display:none} 에 출석 완료 칸이 같이 숨던 것 바로잡음 */
.gate.done{display:block;position:static;width:auto;height:auto;border-radius:16px;font-size:inherit;font-weight:400}.gate.done[hidden]{display:none}
.gate .gst{margin-top:10px;padding-top:8px;border-top:1px dashed #9FCFB0;display:flex;flex-direction:column;gap:6px}
.gate .gst.warn{border-top-color:#E0B44A;color:#8A5A00}
.gate .gsi{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff;border:1px solid #CFE6D7;border-radius:12px;padding:7px 10px;color:#1F3D2B}
.gate .gsi i{font-style:normal;font-weight:800;font-size:15px}.gate .gsi i{flex:1;min-width:0}.gate .gsi em{font-style:normal;font-size:13px;color:#4E6357;order:3;flex-basis:100%;line-height:1.35;word-break:keep-all}
.gate .gx{border:1.5px solid #D9A7A2;background:#FFF5F4;color:#9A2F27;border-radius:10px;padding:6px 10px;font-size:13.5px;font-weight:700;white-space:nowrap}
.gate .gx.arm{background:#C2453B;border-color:#C2453B;color:#fff}
.gate .gbtn{display:block;width:100%;margin-top:8px;padding:10px;border-radius:12px;border:1.5px solid #9FCFB0;background:#fff;color:#23744A;font-size:15px;font-weight:700}
.gate .gst.warn .gbtn{border-color:#E0B44A;color:#8A5A00}
.gate.ask button.soft{margin-top:8px;padding:11px;background:#fff;border:1.5px solid var(--gold);color:#7A5A14;font-size:16px;animation:none}
.gate.ask.two{padding:14px 18px;background:#FFF4DC;border:2px dashed var(--gold);color:#7A5A14}.gate.ask.two button{margin-top:10px;animation:none}
.locked .right .tile{opacity:.5}
.shake{animation:shake .38s}@keyframes shake{20%{transform:translateX(10px)}40%{transform:translateX(-10px)}60%{transform:translateX(6px)}80%{transform:translateX(-6px)}}@keyframes pulse{50%{box-shadow:0 0 0 8px rgba(184,147,74,.25)}}
.fin{display:inline-flex;align-items:center;gap:8px;border:2px solid var(--plum);background:#fff;color:var(--plum);font-weight:700;font-size:16px;border-radius:24px;padding:10px 18px}.fin svg{width:18px;height:18px}.fin small{font-weight:500;color:var(--sub);font-size:12px}
.fin-sheet{width:min(520px,92vw)}.fin-sheet h3 small{font-family:'Noto Sans KR';font-size:13px;color:var(--sub);font-weight:500;margin-left:6px}
.ck{display:flex;gap:14px;align-items:center;padding:11px 0;border-top:1px dashed var(--line);cursor:pointer}.sheet .ck input{width:26px;height:26px;margin:0;padding:0;flex:none;accent-color:var(--plum)}.ck b{display:block;font-size:17px}.ck small{display:block;color:var(--sub);font-size:12px}
.bye{position:fixed;top:0;right:0;bottom:0;left:0;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:linear-gradient(135deg,var(--plum),var(--heroB));color:#fff;z-index:11}.bye.on{display:flex}.bye b{font-family:'Noto Serif KR',serif;font-size:44px}.bye span{margin-top:14px;font-size:18px;color:var(--soft);line-height:1.6}
/* 강사 */
.hand{background:var(--plum);color:#fff;border-color:var(--plum);font-weight:700}
.jump{display:flex;gap:8px;padding:12px 28px 0;overflow-x:auto;scrollbar-width:none}.jump a{white-space:nowrap;border:1px solid var(--line);background:#fff;border-radius:20px;padding:6px 14px;font-size:14px;color:var(--br)}
.tch{flex:1;padding:8px 28px 24px}.grp{padding-top:18px;scroll-margin-top:8px}.gn{margin:-6px 0 12px;color:var(--sub);font-size:14px}
.tile.sm{display:grid;grid-template-columns:44px 1fr;column-gap:12px;row-gap:1px;align-items:center;min-height:78px;padding:12px 14px}.tile.sm .ic{grid-row:1/span 3;width:44px;height:44px;margin:0}.tile.sm .ic svg{width:22px;height:22px}.tile.sm .nm{font-size:16px;line-height:1.3}.tile.sm .en{font-size:12px}.tile.sm .nt{font-size:12px}
.tch .grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}.tools.grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
.apkst{background:#FFF8E6;border:1px solid #E8C770;border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:15px;line-height:1.6}.apkst button{margin-top:8px;border:0;border-radius:10px;padding:10px 14px;background:#A33;color:#fff;font-weight:700;font-size:15px}
.devbox{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px}.devinfo{font-size:15px;margin-bottom:12px;line-height:1.6}.devinfo b{color:var(--plum)}
.devbtns{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.devbtns button{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--bg);border-radius:12px;padding:10px 14px;font-size:14px;color:var(--br)}.devbtns svg{width:16px;height:16px}
.devbtns .m{display:none}.maint .devbtns .m{display:inline-flex;border-color:var(--gold)}
.modal{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(43,31,23,.45);display:none;align-items:center;justify-content:center;z-index:9}.modal.on{display:flex}
.sheet{background:#fff;border-radius:18px;padding:22px;width:min(360px,92vw)}.sheet h3{margin:0 0 12px;font-family:'Noto Serif KR',serif;color:var(--br)}
.sheet input,.sheet select{width:100%;font-size:20px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px}#pinIn{letter-spacing:.4em;text-align:center}
.namerow{display:none}.ask-name .namerow{display:block}.namerow input,.namerow select{font-size:16px}
.err{color:#A33;min-height:1.2em;margin:4px 0;font-size:14px}.row{display:flex;gap:8px}.row button{flex:1;padding:11px;border-radius:10px;border:1px solid var(--line);background:#fff}.row .ok{background:var(--plum);color:#fff;border-color:var(--plum);font-weight:700}
.toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#2B1F17;color:#fff;padding:11px 18px;border-radius:24px;font-size:15px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:10;max-width:90vw}.toast.on{opacity:1}
.tgate{position:fixed;top:0;right:0;bottom:0;left:0;z-index:12;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#2B1F17,#4B2E4F)}.tgate.off{display:none}.tg{width:min(380px,92vw)}.tg h3 small{font-family:'Noto Sans KR';font-size:13px;color:var(--sub);font-weight:500}
.tg .back{display:block;width:100%;text-align:center;padding:11px;border-radius:10px;border:1px solid var(--line);color:var(--sub)}
.ttab-locked body{overflow:hidden}
/* 2026-10-27 학생 시작(이름+비밀번호) · 오늘 내 할 일 · 내 아이디 · 앱 연 기록 */
.me,.endbtn,.today{display:none}.in .me{display:block;text-align:right}.me b{display:block;font-size:18px;color:var(--plum)}.me small{color:var(--sub);font-size:12px}
.in .endbtn{display:inline-flex}.endbtn{align-items:center;gap:6px;border:0;background:var(--plum);color:#fff;font-weight:700;border-radius:24px;padding:10px 16px;font-size:15px}.endbtn svg{width:18px;height:18px}
.out .fin{display:none}
.start{background:#fff;border:2px solid var(--plum);border-radius:20px;padding:20px;margin-bottom:14px}.start p{margin:0 0 12px;color:var(--sub);font-size:15px;line-height:1.5}.start p small{font-size:12px}
.start input{width:100%;font-size:20px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;margin:8px 0}
.names,.recent{display:flex;flex-wrap:wrap;gap:8px}.names button,.recent button{font-size:18px;padding:10px 16px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}.names button small,.recent button small{font-size:12px;color:var(--sub);margin-left:6px}
.recent button{border-color:var(--gold);background:#FFF9EC}.names .none{color:var(--sub);font-size:14px;padding:6px 2px}
.in .start{display:none}.out .hero,.out .lecture,.out .gate{opacity:.45}.out .right .tile{opacity:.5}
.in .today{display:block;margin-top:14px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px}.in .routine{display:none}
.tb{font-size:15px;line-height:1.5}.tb ul{margin:0;padding:0;list-style:none}.tb li{padding:8px 0;border-top:1px dashed var(--line)}.tb li:first-child{border-top:0}.tb li b{color:var(--plum)}.tb .lv{color:var(--sub);font-size:13px}.tb .due{float:right;color:var(--gold);font-size:13px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.chips span{font-size:13px;border-radius:12px;padding:4px 10px;background:var(--plum2);color:var(--plum)}.chips span.ok{background:#E6F4EE;color:#1F7A5A}
.tb h4{margin:12px 0 4px;font-size:14px;color:var(--br)}.tb .empty{color:var(--sub);font-size:14px}
.myid{display:none;font-size:13px;color:var(--br);background:#FFF9EC;border:1px dashed var(--gold);border-radius:8px;padding:2px 8px;margin:2px 0}.myid:not(:empty){display:inline-block}
.done{display:none;position:absolute;top:12px;left:12px;width:22px;height:22px;border-radius:50%;background:#1F7A5A;color:#fff;font-size:13px;font-weight:700;align-items:center;justify-content:center}.opened .done{display:inline-flex}
.dots{display:flex;gap:12px;justify-content:center;margin:6px 0 12px}.dots i{width:16px;height:16px;border-radius:50%;border:2px solid var(--plum)}.dots i.f{background:var(--plum)}
.pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.pad button{font-size:24px;padding:14px 0;border-radius:12px;border:1px solid var(--line);background:var(--bg)}.pad .s{font-size:15px;color:var(--sub)}
.sheet h3 small{font-family:'Noto Sans KR';font-size:13px;color:var(--sub);font-weight:500}
.ck.app b{color:var(--plum)}
#wipeOk,.devbtns button.danger{background:#A33!important;color:#fff!important;border-color:#A33!important}.wipetx{font-size:14px;line-height:1.6;color:#4a3f37;margin:0 0 10px}#wipeTx{width:100%;font-size:18px;padding:10px;border:1px solid #ddd;border-radius:10px;margin-bottom:6px}
.apponly .pw,[data-tpl] .pick{display:none!important}   /* 앱 전용: 🌐 웹 단추 없음 */
/* 2026-11-01 유니크 ↔ 엠베스트 자동 전환 */
.acpick{display:grid;grid-template-columns:1fr 1fr;gap:10px}.acpick button{border:0;border-radius:14px;padding:18px 8px;font-size:18px;font-weight:700;color:#fff}.acpick small{display:block;font-size:12px;font-weight:500;opacity:.85}.acpick .u{background:#4B2E4F}.acpick .m{background:#1F7A5A}
.names small.ac,.recent small.ac{color:#1F7A5A;font-weight:700}
.dupbtns{display:flex;flex-direction:column;gap:8px;margin:4px 0 10px}.dupbtns button{font-size:16px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-weight:700}.dupbtns button.ok{background:var(--plum);color:#fff;border-color:var(--plum)}
.dll{overflow-y:auto;flex:1;min-height:120px}.dll tr.dup td{background:#FDECEC}.dll tr.dup td:first-child b{color:#A33}.dll tr.old td{color:#9a9290}.dll tr.mine td:first-child b::after{content:' (이 태블릿)';font-weight:500;color:#1F7A5A;font-size:12px}.dll button{font-size:12px;padding:3px 8px;border-radius:8px;border:1px solid var(--line);background:#fff}
.useout{font-size:14px}.useout table{width:100%;border-collapse:collapse}.useout td,.useout th{border-top:1px solid var(--line);padding:6px 4px;text-align:left;vertical-align:top}.useout th{color:var(--sub);font-weight:500;font-size:13px}.useout .now{margin:0 0 8px}
@media (max-width:820px){.me{display:none!important}.stu{grid-template-columns:1fr;gap:18px}.left{display:contents}.hero{order:1}.gate{order:2;margin-top:0}.lecture{order:2;margin-top:0}.right{order:3}.routine{order:4;margin-top:0}.hello{order:5;margin-top:0}.top{padding:14px 16px;flex-wrap:wrap}.stu,.tch{padding-left:16px;padding-right:16px}.jump{padding-left:16px}.setup-note{margin:12px 16px 0}.foot{padding:12px 16px;flex-wrap:wrap}.grid,.tools.grid{grid-template-columns:repeat(2,1fr)}.tch .grid{grid-template-columns:1fr 1fr}.hand{order:3;width:100%;justify-content:center}}
${DESIGN}
.bat{display:table;margin:6px 0 0 auto;padding:3px 12px;border-radius:999px;background:#fff!important;color:#222!important;font:700 17px/1.3 system-ui,sans-serif;border:2px solid rgba(0,0,0,.18);text-shadow:none!important;white-space:nowrap}.bat.mid{background:#FFF4CC!important;border-color:#E0A800}.bat.low{background:#D93025!important;color:#fff!important;border-color:#D93025}.bat.chg{background:#1E8E3E!important;color:#fff!important;border-color:#1E8E3E}
.tmb{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--cv1,#4B2E4F);color:var(--cv1,#4B2E4F);background:#fff;border-radius:24px;padding:8px 16px;font-size:16px;font-weight:800;cursor:pointer}
header.top .tmb{background:transparent;color:var(--foil,#D8B45C);border-color:var(--foil,#D8B45C)}
html.out .tmb{position:fixed;top:18px;left:24px;z-index:6;background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.6);font-size:17px;padding:10px 18px}
.tmbox{display:none;position:fixed;top:140px;right:24px;z-index:9999;width:380px;max-width:calc(100vw - 24px);background:#FFFDF8;border:3px solid #D8B45C;border-radius:22px;box-shadow:0 18px 40px rgba(0,0,0,.35);padding:10px 14px 14px;font-family:system-ui,sans-serif}.tmbox.on{display:block}
.tmH{display:flex;align-items:center;justify-content:space-between}.tmH b{color:var(--cv1,#4B2E4F);font-size:16px}.tmbox .tmX{flex:0 0 auto;border:0;background:none;font-size:24px;font-weight:800;color:#555;padding:4px 10px}
.tmTabs,.tmP>div,.tmC{display:flex;gap:8px;margin:6px 0}.tmbox button{flex:1;border:0;border-radius:14px;padding:11px 6px;font-size:16px;font-weight:800;background:#F1EBDD;color:#333}
.tmTabs .on{background:var(--cv1,#4B2E4F);color:#fff}.tmD{text-align:center;font:800 60px/1.15 ui-monospace,monospace;color:#222;margin:4px 0}.tmD.red{color:#D93025}
.tmC button{font-size:20px;color:#fff;background:#8A8A8A}.tmC .tmS{background:#1E8E3E}.tmC .tmS.pause{background:#B07800}.tmC .tmS.stop{background:#D93025}
.srbox{background:#fff;border:1px solid var(--line,#ddd);border-radius:16px;padding:14px 16px}
.srnow{margin:0 0 10px;font-weight:800;color:#555}.srnow.on{color:#1E8E3E}
.srrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}.srrow b{min-width:150px;font-size:15px}
.brwhy{font-size:13px;color:#777}.irow small.ixv{color:#1F6A3A;font-weight:800}.irow small.ixv.new{color:#A33}.native .srrow.brperm{display:none!important}.native .srrow.brperm.need{display:flex!important}
.srrow button{border:2px solid #1E8E3E;background:#fff;color:#1E8E3E;border-radius:12px;padding:9px 16px;font-size:16px;font-weight:800}.srrow button.off{border-color:#999;color:#666}
.srnote{margin:8px 0 0;font-size:13px;color:#777;line-height:1.5}
.ttrg label{display:inline-flex;align-items:center;gap:6px;font-size:16px;border:2px solid #ddd;border-radius:12px;padding:8px 12px;background:#fff}.ttrg input{width:20px;height:20px;accent-color:#119077}
/* 2026-12-24 하루국어 타일 — 그림·배경만 연하게, 글씨는 또렷하게 */
.tile .hkb{position:absolute!important;top:8px;right:8px;z-index:3;margin:0!important;min-width:28px;height:26px;padding:0 7px;border-radius:999px;background:#fff;color:#2F5A12;font-size:13px;font-weight:800;line-height:26px;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.14)}.tile .hkb[hidden]{display:none!important}.tile .hkb.t{background:#4F7B16;color:#fff}
.tile .hkn{display:block;font-size:.62em;font-weight:700;line-height:1.2;opacity:.9}
html body .stu .grid a.tile.hk-off[data-log]:not(#x):not(#y){background:#EFEBE3!important;box-shadow:none!important;border:2px dashed #C9BDA8!important}
html body .stu .grid a.tile.hk-off[data-log]:not(#x):not(#y)>*:not(.nm):not(.nt):not(.howto):not(.hkb):not(.en){opacity:.32!important;filter:grayscale(1)!important}
html body .stu .grid a.tile.hk-off[data-log]:not(#x):not(#y)>.nm{color:#5A5248!important;opacity:1!important}
html body .stu .grid a.tile.hk-mine[data-log]:not(#x):not(#y){border:2.5px solid #F29A0E!important;background:#FFF6DF!important}
.ttrbar{background:#119077;bottom:84px}html.out .ttrbar{top:140px}
.srbar{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:50;border:0;border-radius:999px;background:#1E8E3E;color:#fff;font-size:20px;font-weight:800;padding:14px 26px;box-shadow:0 10px 26px rgba(0,0,0,.3)}.srbar small{font-size:14px;opacity:.9;margin-left:6px}.srbar[hidden]{display:none}
html.out .srbar{top:78px;bottom:auto;left:24px;transform:none;font-size:18px;padding:12px 20px}
/* 2026-11-30 원장님 "런처 레이아웃이 더이상 깔끔하지 않아" — 학습 사이트가 13개(한 줄 7칸)로 늘어 긴 이름이 옆 칸으로 넘쳐 겹침
   → 7칸 이상일 때만: 이름 두 줄 고정 칸 · 도장 조금 작게 · 줄 간격 줄여 한 화면에 들어오게 */
@media (min-width:821px){
.un.many .right .grid:not(.tools){gap:26px 8px!important}
.stamp-on .un.many .right .grid:not(.tools) .tile,.in .un.many .right .grid:not(.tools) .tile{grid-template-rows:64px 44px 18px!important;row-gap:2px!important;padding:26px 4px 8px!important}
.un.many .right .grid:not(.tools) .tile .stamp{width:64px!important;height:64px!important}
.un.many .right .grid:not(.tools) .tile .nm{white-space:normal!important;word-break:keep-all;overflow-wrap:normal;text-align:center;font-size:17px!important;line-height:1.22!important;padding-bottom:2px;max-width:100%;align-self:center;text-wrap:balance;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.un.many .right .grid:not(.tools) .tile .howto,.un.many .right .grid:not(.tools) .tile .pick .pw{width:32px!important;height:32px!important}
.un.many .right .grid:not(.tools) .tile .howto::before{font-size:15px!important}
.un.many .right .grid:not(.tools) .tile .uses{font-size:11px!important;top:calc(100% + 4px)!important}
}
/* ===== 2026-12-02 원장님 새 시안 (유니크 학생 화면, 가로 태블릿) — 배치·모양만. 기능·아이디는 그대로 ===== */
.nv-h,.nv-next,.nv-stats,.nv-pass .go,.nvp,.nv-todo{display:none}
#retApp[hidden]{display:none!important}
.stu.un.nv .nv-pass{--c:#7A3A6C}
.stu.un.nv .nv-slot{border:2px dashed #E3D5C2!important;background:rgba(255,255,255,.45)!important;box-shadow:none!important;color:#8C7A66!important;pointer-events:none}
.stu.un.nv .nv-slot .pl{font-size:18px;color:#B9A88F}
@media (max-width:820px){
.in .un.nv .left .today{display:block!important;background:#fff!important;color:#2B1D16!important;border:1.5px solid #EDE3D6!important;border-radius:16px!important;padding:10px 14px!important}
.in .un.nv .left .today *{color:#2B1D16}
.in .un.nv .nv-sites .grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}
.in .un.nv .nv-sites .tile .nm{font-size:15px!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.in .un.nv .nv-sites .tile .uses{font-size:11px!important;position:static!important}
}
@media (min-width:821px){
html.in .stu.un.nv{display:grid!important;grid-template-columns:minmax(380px,41%) minmax(0,1fr)!important;grid-template-rows:auto minmax(0,1fr)!important;gap:12px 16px!important;padding:0 16px 6px!important;height:calc(100vh - 74px)!important;max-height:calc(100vh - 74px)!important;min-height:0!important;overflow:hidden;box-sizing:border-box;background:radial-gradient(120% 60% at 50% 110%,#F6E3C8 0,rgba(246,227,200,0) 60%),linear-gradient(180deg,#FFF9F0,#FBF1E4)!important;align-items:stretch!important}
#retApp[hidden]{display:none!important}
.stu.un.nv .nv-pass{--c:#7A3A6C}
/* 위 띠 */
html.in .stu.un.nv .sbar{grid-column:1/-1!important;margin:0 -16px!important;padding:6px 22px 10px!important;background:linear-gradient(90deg,#5A2148 0%,#7A2E5E 55%,#5A2148 100%)!important;border:0!important;border-radius:0 0 50% 50%/0 0 22px 22px!important;box-shadow:0 5px 0 #E9C77A,0 10px 22px rgba(90,33,72,.22)!important;color:#fff!important;display:flex!important;align-items:center!important;gap:10px!important;position:relative;z-index:2}
html.in .stu.un.nv .sbar *{color:inherit}
html.in .stu.un.nv .sbar .sbrand img{border-radius:12px;background:#fff}
html.in .stu.un.nv .sbar .sbrand b{color:#FFE7A8!important}
html.in .stu.un.nv .sbar .me b{color:#fff!important;font-size:22px!important}html.in .stu.un.nv .sbar .me small{color:#F3E6EE!important}
html.in .stu.un.nv .sbar .endbtn{background:linear-gradient(180deg,#FFE27A,#F5BE2E)!important;color:#2B1D16!important;border:0!important;box-shadow:0 3px 0 #C98F12!important;border-radius:24px!important;font-weight:900!important}
html.in .stu.un.nv .sbar .endbtn *{color:#2B1D16!important}
html.in .stu.un.nv .sbar .tmb,html.in .stu.un.nv .sbar .qr,html.in .stu.un.nv .sbar .swapac{background:rgba(255,255,255,.08)!important;border:1.5px solid rgba(255,255,255,.6)!important;color:#fff!important;border-radius:24px!important}
html.in .stu.un.nv .sbar .clock{line-height:1.1!important}html.in .stu.un.nv .sbar .clock b{color:#fff!important;font-size:30px!important}html.in .stu.un.nv .sbar .clock .bat{padding:2px 10px!important;font-size:12.5px!important;margin-top:2px!important}html.in .stu.un.nv .sbar .clock small{color:#F3E6EE!important}
/* 왼쪽: 나의 오늘 */
html.in .stu.un.nv .left{grid-column:1;grid-row:2;background:none!important;box-shadow:none!important;border:0!important;border-radius:0!important;padding:4px 2px 4px 0!important;margin:0!important;color:#2B1D16!important;display:flex!important;flex-direction:column;gap:10px;min-height:0;overflow:auto;scrollbar-width:thin}
html.in .stu.un.nv .left::before,html.in .stu.un.nv .left::after{display:none!important}
html.in .stu.un.nv .nv-h{display:block;margin:0 2px;font-size:19px!important;font-weight:900;color:#2B1D16!important;font-family:inherit!important;letter-spacing:0!important}html.in .stu.un.nv .nv-h small{font-size:13px!important;font-weight:500;color:#6B5A4D!important;margin-left:4px}
html.in .stu.un.nv .nv-next:not([hidden]){display:flex;position:relative;overflow:hidden;border-radius:24px;padding:16px 18px 16px 20px;background:linear-gradient(135deg,#1E5FC4 0%,#2C7BE5 60%,#5AA2FF 100%);color:#fff;box-shadow:0 10px 22px rgba(30,95,196,.28),inset 0 2px 0 rgba(255,255,255,.25);gap:12px;align-items:center;flex:none}
html.in .stu.un.nv .nv-next::after{content:"";position:absolute;left:-40px;right:-40px;bottom:-70px;height:120px;border-radius:50%;background:rgba(255,255,255,.12);pointer-events:none}
.nx-l{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;position:relative;z-index:1}
.nx-tag{display:inline-flex;align-items:center;gap:7px;background:rgba(10,40,100,.35);border-radius:16px;padding:3px 12px 3px 4px;font-size:13.5px;font-weight:900;color:#FFE27A}
.nx-tag i{width:20px;height:20px;border-radius:50%;background:#FFE27A;color:#1E3F6E;font-style:normal;font-size:10px;display:flex;align-items:center;justify-content:center}
.nx-app{font-size:14px;font-weight:800;margin-top:6px;opacity:.95}
.nx-t{font-size:24px;font-weight:900;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all}
.nx-s{font-size:13px;opacity:.92}
.nx-go{margin-top:8px;height:46px;padding:0 24px;border-radius:23px;border:0;background:linear-gradient(180deg,#FFE27A,#F5BE2E);color:#2B1D16;font-size:17px;font-weight:900;box-shadow:0 4px 0 #C98F12;cursor:pointer}
.nx-go i{font-style:normal;font-size:12px}
.nx-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.nx-row .nx-go{margin-top:8px}
.nx-sm{margin-top:8px;height:38px;padding:0 14px;border-radius:19px;border:2px solid rgba(255,255,255,.75);background:rgba(10,40,100,.25);color:#fff;font-size:14px;font-weight:800;cursor:pointer}
.nx-id{font-size:15px;color:#FFE27A;letter-spacing:.5px}
.nx-st{flex:none;width:112px;height:112px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(10,40,100,.3);position:relative;z-index:1}
.nx-st:empty{display:none}
html.in .stu.un.nv .nx-st .stamp{width:96px!important;height:96px!important;margin:0!important;position:static!important;transform:none!important}
html.in .stu.un.nv .nx-st .stamp svg{width:100%;height:100%}
html.in .stu.un.nv .nv-stats:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;flex:none}
/* 2026-12-04 원장님 '오늘의 순서 6칸 → 오늘 할 것 목록 · 6칸 줄은 접어서 보관 · 시안 좋다'
   유니크 학생: 왼쪽 '오늘 할 것'(노란 줄 = 지금 할 것) · 숫자 칸 한 줄 · 오른쪽은 학습 사이트만
   되돌리기: 아래 TODO_ON 한 줄을 지움 (6칸 줄 .flowrow 와 다음 학습 카드는 코드에 그대로 있음) */
html.in.todo-on .stu.un.nv .right .flowh,html.in.todo-on .stu.un.nv .right .flowrow{display:none!important}
html.in.todo-on .stu.un.nv #nvNext,html.in.todo-on .stu.un.nv #today,html.in.todo-on .stu.un.nv .left .gate.go{display:none!important}
html.in.todo-on .stu.un.nv .nv-stats:not([hidden]){grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
html.in.todo-on .stu.un.nv .nv-stats .nvs{padding:8px 10px!important;min-height:0!important;border-radius:14px!important;gap:6px!important}
html.in.todo-on .stu.un.nv .nv-stats .nvi,html.in.todo-on .stu.un.nv .nv-stats .nvs2,html.in.todo-on .stu.un.nv .nv-stats .nvd{display:none!important}
html.in.todo-on .stu.un.nv .nv-stats .nvh{font-size:12px!important;font-weight:600!important;color:#7A6F5E!important;order:2}
html.in.todo-on .stu.un.nv .nv-stats .nvb{display:flex;flex-direction:column}
html.in.todo-on .stu.un.nv .nv-stats .nvv{font-size:19px!important;line-height:1.2}
.nv-todo{display:none}
html.in.todo-on .stu.un.nv .nv-todo:not([hidden]){display:block;margin-top:8px;background:#fff;border-radius:20px;border:1.5px solid #EADFCB;padding:10px 12px 6px}
/* 2026-12-11 글씨: 시안(html.v2)은 나눔스퀘어라운드 한 가족 — 유니크 뱅크·원장님 그림 시안과 같은 둥근 고딕, 숫자는 같은 폭 */
@font-face{font-family:"NSR";src:url("/art/fonts/nsr-400.woff2") format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"NSR";src:url("/art/fonts/nsr-800.woff2") format("woff2");font-weight:700 900;font-display:swap}
html.v2 body,html.v2 body *:not(svg):not(path){font-family:"NSR","Noto Sans KR",system-ui,sans-serif!important}
html.v2 body{letter-spacing:-.01em;-webkit-font-smoothing:antialiased}
/* 12-11 원장님 마루부리 — 제목·할 일 이름은 마루부리(우아함), 설명·단추·숫자는 나눔스퀘어라운드(또렷함) */
@font-face{font-family:"MaruBuri";src:url("/art/fonts/mb-SemiBold.woff2") format("woff2");font-weight:600;font-display:swap}
@font-face{font-family:"MaruBuri";src:url("/art/fonts/mb-Bold.woff2") format("woff2");font-weight:700 900;font-display:swap}
html.v2 .sbrand b,html.v2 .me b,html.v2 .v2h,html.v2 .nv-todo h3,html.v2 .v2rh b,html.v2 .v2ht b,html.v2 .td-row .tx b,html.v2 #v2Today .tile .nm,html.v2 .v2book h4,html.v2 .v2fin b,html.v2 .brand b,html.v2 .stu .sbar b{font-family:"MaruBuri","NSR",serif!important;font-weight:700!important;letter-spacing:-.02em!important}
html.v2 .v2h small,html.v2 .nv-todo h3 small,html.v2 .v2rh small,html.v2 .v2book h4 small{font-family:"NSR",sans-serif!important}
html.v2 .clock b,html.v2 .v2prog b,html.v2 .nvv,html.v2 .no{font-variant-numeric:tabular-nums;font-weight:800!important}
html.v2 h2,html.v2 h3,html.v2 b,html.v2 strong{font-weight:800!important}
html.v2 h2 small,html.v2 h3 small,html.v2 small,html.v2 em{font-weight:400!important}
html.v2 .td-row .tx b{font-size:17.5px!important;color:#2B1B30!important}html.v2 .td-row .tx em{font-size:13.5px!important;color:#5E5348!important}
html.v2 .v2h,html.v2 .nv-todo h3{font-size:20px!important;color:#3A1F3D!important}

/* 2026-12-11 2차 시안 (html.v2) */
.v2tool,.v2h,.upbadge,.v2nav{display:none}
html.v2.in.todo-on .stu.un.nv .nv-todo h3{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:19px}
html.v2 .nv-todo .v2p{font-style:normal;font-size:14px;font-weight:800;color:#1E8A4C;background:#E8F5EC;border-radius:999px;padding:2px 10px}
html.v2 .nv-todo .td-row .tx b{font-size:17px}html.v2 .nv-todo .td-row .tx em{font-size:13px;color:#6E6453}
html.v2 .upbadge{display:flex;flex:none;width:46px;height:46px;border-radius:14px;background:#6B3A5B;color:#fff;font-weight:900;font-size:15px;align-items:center;justify-content:center;border-bottom:3px solid #B08A3E}
html.v2 .td-up .ck{flex:none;border:2px solid #B08A3E;background:#fff;color:#6B4A12;border-radius:12px;padding:7px 10px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
html.v2 .td-up .ck.on{background:#E8F5EC;border-color:#1E8A4C;color:#1E8A4C}
html.v2 .td-up .go{flex:none}
html.v2 .td-done{opacity:.6}html.v2 .td-done .tx b{text-decoration:line-through}
html.v2 .stu.un.nv .topbar #endBtn,html.v2 #endBtn{display:none!important}
html.v2 footer.nvf>p{display:none!important}
html.v2 .v2tool{display:inline-flex;align-items:center;gap:6px;border:2px solid #CDBFA8;background:#fff;color:#3B2A2F;border-radius:999px;padding:10px 18px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
html.v2 .v2tool small{font-size:12px;color:#8A7F70;font-weight:600}
html.v2 .stu.un.nv .right .h2b{display:none!important}
html.v2:not(.v2-tools) .stu.un.nv .right .grid.tools{display:none!important}
html.v2.v2-tools .stu.un.nv .right .grid.tools{display:grid!important;position:fixed;z-index:80;right:24px;bottom:96px;width:min(640px,60vw);grid-template-columns:repeat(3,1fr);gap:10px;padding:14px;background:#FFFDF8;border:2px solid #CDBFA8;border-radius:20px;box-shadow:0 12px 32px rgba(40,20,30,.25)}
html.v2 .stu.un.nv .nv-sites #hero{display:none!important}
html.v2 .v2h{display:block;margin:0 0 8px!important;font-size:21px}html.v2 .v2h[hidden]{display:none!important}html.v2 .v2h small{font-size:13px;color:#8A8577;font-weight:500;margin-left:6px}
html.v2 .v2h2{display:none!important}
html.v2 .stu.un.nv .right .grid.v2today{grid-template-columns:repeat(4,minmax(0,1fr))!important}
html.v2 .stu.un.nv .right .grid.v2today .tile{border:2.5px solid #E0B44A!important;background:#FFF8E1!important}
html.v2 .stu.un.nv .nv-sites>h2:first-child{display:none!important}
/* 공통: 지금 할 차례 큰 카드 */
html.v2 .v2hero{position:relative;margin:6px 0 8px;padding:14px 16px 14px;border:2.5px solid #E0B44A;border-radius:18px;background:linear-gradient(135deg,#FFF8E1,#FFFDF6);box-shadow:0 4px 14px rgba(176,138,62,.18)}
html.v2 .v2tag{display:inline-block;background:#6B3A5B;color:#fff;font-size:12.5px;font-weight:800;border-radius:999px;padding:3px 12px;margin-bottom:8px}
html.v2 .v2hb{display:flex;align-items:center;gap:14px}html.v2 .v2hb img{width:58px;height:58px;object-fit:contain}html.v2 .v2hb .upbadge{width:58px!important;height:58px!important;font-size:18px}
html.v2 .v2ht b{display:block;font-size:21px;color:#2F1C33;line-height:1.25}html.v2 .v2ht em{display:block;font-style:normal;font-size:13px;color:#6E6453;margin-top:2px}
html.v2 .v2hg{display:flex;gap:8px;margin-top:12px}
html.v2 .v2go{flex:1;border:0;border-radius:999px;background:#6B3A5B;color:#fff;font:inherit;font-size:18px;font-weight:800;padding:12px 18px;cursor:pointer;box-shadow:0 4px 0 #B08A3E}
html.v2 .v2ck{flex:none;border:2px solid #B08A3E;background:#fff;color:#6B4A12;border-radius:999px;font:inherit;font-size:15px;font-weight:800;padding:10px 16px;cursor:pointer}
html.v2 .v2hero .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
html.v2 .v2fin{text-align:center}html.v2 .v2fin b{display:block;font-size:20px}html.v2 .v2fin em{display:block;font-style:normal;font-size:13px;color:#6E6453;margin:4px 0 10px}
/* A Studio: 끝낸 줄은 한 줄로 */
html.v2-a .nv-todo .td-done em{display:none}html.v2-a .nv-todo .td-done{padding:3px 8px!important}html.v2-a .nv-todo .td-done img,html.v2-a .nv-todo .td-done .upbadge{width:30px!important;height:30px!important;font-size:11px}
/* B Journey: 정거장 길 */
html.v2 .v2road{position:relative;display:flex;justify-content:space-between;gap:2px;margin:4px 0 10px;padding:10px 6px 4px}
html.v2 .v2road::before{content:'';position:absolute;left:24px;right:24px;top:30px;height:6px;border-radius:9px;background:repeating-linear-gradient(90deg,#E0B44A 0 14px,#F3E3B8 14px 22px)}
html.v2 .v2st{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:none;font:inherit;cursor:pointer;min-width:0}
html.v2 .v2st i{font-style:normal;width:40px;height:40px;border-radius:50%;background:#fff;border:3px solid #D8C9AC;display:flex;align-items:center;justify-content:center;font-weight:900;color:#8A7A5E;font-size:16px}
html.v2 .v2st.done i{background:#1E8A4C;border-color:#1E8A4C;color:#fff}html.v2 .v2st.now i{width:50px;height:50px;margin-top:-5px;background:#6B3A5B;border-color:#E0B44A;color:#fff;font-size:19px;box-shadow:0 0 0 5px rgba(224,180,74,.3)}
html.v2 .v2st.v2pass i{border-style:dashed}
html.v2 .v2st span{font-size:11.5px;letter-spacing:-.02em;font-weight:700;color:#4E3F33;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}html.v2 .v2st.now span{color:#6B3A5B;font-weight:900}
html.v2 .v2next small{display:block;margin:6px 4px 2px;font-size:12px;color:#8A8577;font-weight:700}
html.v2-b .nv-todo .v2next .td-row em{display:none}
/* C Desk: 교재 칸 + 디지털 칸 */
html.v2 .v2book{margin-bottom:10px;padding:8px 10px;border-radius:16px;background:#FFFEF9;border:1.5px dashed #D8C59C;background-image:repeating-linear-gradient(#FFFEF9 0 33px,#F1E8D6 33px 34px)}
html.v2 .v2book h4{margin:2px 4px 6px;font-size:15.5px;color:#4E2643}html.v2 .v2book h4 small{font-size:12px;color:#8A8577;font-weight:500;margin-left:4px}
html.v2 .v2pp{background-image:none;border-style:solid;border-color:#EADFCB}
html.v2 .v2none{margin:6px 6px 10px;font-size:14px;color:#8A7A5E}
.v2dig{display:none}
html.v2-c.in.todo-on .stu.un.nv .v2dig:not([hidden]){display:block;margin:0 0 10px;background:#fff;border-radius:20px;border:1.5px solid #EADFCB;padding:10px 12px 6px;max-height:52vh;overflow:auto}
html.v2-c .stu.un.nv #v2Today,html.v2-c .stu.un.nv #v2H{display:none!important}
/* 4번 시안: 오늘의 학습 경로 + 오늘의 학습 앱(가로 카드 2×2) + 나의 성장 기록 + 아래 탭 줄 */
html.v2 .stu.un.nv .left .nv-h{display:none!important}
html.v2 .v2prog{display:flex;align-items:center;gap:10px;margin:0 4px 8px;padding:8px 12px;background:#FBF6EE;border-radius:14px}
html.v2 .v2pd{display:flex;gap:5px;flex:1}html.v2 .v2pd i{flex:1;height:8px;border-radius:9px;background:#E6DCCB}html.v2 .v2pd i.on{background:#6B3A5B}
html.v2 .v2prog b{font-size:20px;color:#6B3A5B}html.v2 .v2prog small{font-size:12px;color:#8A8577}
html.v2 .nv-todo .td-done .go{background:#E8F5EC!important;color:#1E8A4C!important;border:0!important;border-radius:999px;font-weight:800}
html.v2 .nv-todo .td-done .no{background:#1E8A4C!important;color:#fff!important}
html.v2 .nv-todo .td-now .go{background:#6B3A5B!important;color:#fff!important;border:0!important;border-radius:999px;padding:9px 16px!important;font-weight:800;box-shadow:0 3px 0 #B08A3E}
html.v2 .v2all{float:right;font-size:13px;font-weight:700;color:#6B3A5B;text-decoration:none;margin-top:6px}
html.v2.stamp-on .stu.un.nv .right .grid.v2today{grid-template-columns:repeat(2,minmax(0,1fr))!important}
html.v2 #v2Today .tile,html.v2.stamp-on.in .stu.un.nv .right #v2Today .tile{display:grid!important;grid-template-columns:58px minmax(0,1fr) 14px!important;grid-template-rows:auto auto!important;align-content:center!important;align-items:center;justify-items:start!important;text-align:left!important;column-gap:14px!important;row-gap:2px!important;padding:12px 14px!important;min-height:0!important;height:auto!important;position:relative;background:#fff!important;border:1.5px solid #EADFCB!important;border-radius:18px!important}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile.v2now{background:#FFF8E1!important;border:2.5px solid #E0B44A!important}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile.v2now::before{content:'지금 학습';position:absolute;top:-10px;right:12px;background:#E0B44A;color:#3A2500;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 9px}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile::after{content:'›';grid-column:3;grid-row:1/3;font-size:24px;color:#B5A994}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile .stamp{grid-column:1;grid-row:1/3;width:56px!important;height:56px!important}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile .nm{grid-column:2;grid-row:1;font:800 17px/1.2 'Pretendard','Noto Sans KR',system-ui,sans-serif!important;color:#2F1C33!important;align-self:end}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile .nt{display:block!important;grid-column:2;grid-row:2;font-size:12.5px!important;color:#7A6F5E!important;align-self:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile>*:not(.stamp):not(.nm):not(.nt){display:none!important}
html.v2 .stu.un.nv #v2Grow~#nvStats,html.v2 .stu.un.nv .nv-sites #nvStats{margin:0!important}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs{min-height:118px!important;padding:14px 16px!important;border-radius:18px!important;justify-content:center!important}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvv{font-size:32px!important}html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvh{font-size:13.5px!important}
html.v2.in .stu.un.nv #v2Rest{display:none!important}
html.v2.v2-apps.in .stu.un.nv #v2Rest{display:flex!important;position:fixed;z-index:85;left:50%;top:96px;transform:translateX(-50%);width:min(900px,92vw);max-height:calc(100vh - 200px);padding:14px;background:#FFFDF8;border:2px solid #CDBFA8;border-radius:24px;box-shadow:0 16px 40px rgba(40,20,30,.3)}
html.v2 .v2rh{display:flex;align-items:center;justify-content:space-between;padding:2px 6px 4px}html.v2 .v2rh b{font-size:19px;color:#2F1C33}html.v2 .v2rh small{font-size:12px;color:#8A8577;font-weight:500;margin-left:6px}
html.v2 .v2rh button{border:0;background:#F1ECF3;border-radius:12px;padding:8px 14px;font:inherit;font-weight:800;cursor:pointer}
html.v2 .v2nav{display:inline-flex!important}
/* 12-11 원장님 그림 부품(launcher-art/icons/ui) — 아래 탭 아이콘 · 성장 기록 그림 · 지금 카드 그림 · 진행 막대 */
html.v2 footer.nvf .fe,html.v2 #finBtn svg,html.v2 .v2no{display:none!important}
.v2only{display:none}html.v2 .v2only{display:flex!important;flex-direction:column}
html.v2 #v2Home,html.v2 #v2Apps,html.v2 #footPass,html.v2 #finBtn,html.v2 #v2Tool{flex-direction:row!important;align-items:center!important;gap:10px!important}
html.v2 #v2Home::before,html.v2 #v2Apps::before,html.v2 #footPass::before,html.v2 #finBtn::before,html.v2 #v2Tool::before{content:'';flex:none;width:40px;height:40px;background:center/contain no-repeat}
html.v2 #v2Home::before{background-image:url(/art/icons/ui/nav-home.webp);border-radius:10px}html.v2 #v2Apps::before{background-image:url(/art/icons/ui/nav-apps.webp)}html.v2 #footPass::before{background-image:url(/art/icons/ui/nav-pass.webp)}html.v2 #v2Tool::before{background-image:url(/art/icons/ui/nav-tools.webp)}html.v2 #finBtn::before{background-image:url(/art/icons/ui/nav-fin.webp)}
html.v2 #v2Home{order:1}html.v2 #v2Apps{order:2}html.v2 #footPass{order:3}html.v2 #v2Tool{order:4}html.v2 #finBtn{order:5}html.v2 footer.nvf .door{order:6}
html.v2 #v2Home span,html.v2 #v2Apps span,html.v2 #footPass span,html.v2 #finBtn,html.v2 #v2Tool span{display:flex;flex-direction:column}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs{display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center;gap:4px!important}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs::before{content:'';width:52px;height:52px;background-position:center;background-size:contain;background-repeat:no-repeat}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs.mis::before{background-image:url(/art/icons/ui/award.webp)}html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs.tim::before{background-image:url(/art/icons/ui/badge.webp)}html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs.stp::before{background-image:url(/art/icons/ui/passport.webp)}html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs.stk::before{background-image:url(/art/icons/ui/star-gold.webp)}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs{min-height:132px!important}
/* 12-11 원장님 '오른쪽 도형 간격을 안정감 있게' — 한 가지 간격(14px) · 제목 위아래 같은 여백 · 성장 기록이 남는 높이를 채움 */
html.v2.in .stu.un.nv .nv-sites{padding:18px 18px 18px!important;gap:0!important}
html.v2 .stu.un.nv #v2H{margin:0 0 12px!important;display:flex!important;align-items:baseline;gap:8px}html.v2 .stu.un.nv #v2H[hidden]{display:none!important}html.v2 .v2all{margin:0 0 0 auto!important;float:none!important}
html.v2.in .stu.un.nv .nv-sites .grid.v2today{gap:14px!important}
html.v2 #v2Today .tile,html.v2.stamp-on.in .stu.un.nv .right #v2Today .tile{min-height:96px!important;padding:14px 16px!important}
html.v2 .stu.un.nv #v2Grow{margin:24px 0 12px!important}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats:not([hidden]){display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-rows:1fr!important;gap:14px!important;flex:1 1 auto;min-height:0;max-height:240px}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs{min-height:0!important;height:100%;justify-content:center!important;border-radius:18px!important;border:1.5px solid #EADFCB!important;box-shadow:0 2px 0 rgba(60,30,40,.04)!important}
html.v2.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs::before{width:58px!important;height:58px!important}
html.v2 .v2bar{flex:1;height:16px;border-radius:999px;background:#F4EDE2;border:3px solid #6B3A5B;box-shadow:inset 0 0 0 1.5px #E0B44A;overflow:hidden}
html.v2 .v2bar i{display:block;height:100%;border-radius:999px;background:repeating-linear-gradient(-45deg,#4CAF50 0 10px,#43A047 10px 20px);transition:width .4s}
html.v2 .v2hero{padding-right:150px!important;min-height:150px}
html.v2 .v2art{position:absolute;right:14px;top:50%;transform:translateY(-50%);width:128px;height:auto;max-height:110px;object-fit:contain}
html.v2 .v2fin{padding-right:16px!important}html.v2 .v2troph{width:92px;display:block;margin:0 auto}html.v2 .v2stars{display:flex;justify-content:center;gap:6px;margin:4px 0}html.v2 .v2stars img{width:34px}
html.v2 footer.nvf{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr)) auto auto;gap:10px;align-items:stretch}
html.v2 #v2Home,html.v2 #v2Apps,html.v2 #footPass,html.v2 #finBtn,html.v2 #v2Tool{display:flex!important;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;padding:10px 16px!important;border-radius:18px!important;border:1.5px solid #E3D6C6!important;background:#fff!important;color:#2F1C33!important;font-weight:800!important;font-size:17px!important;line-height:1.25!important;box-shadow:0 3px 0 rgba(60,30,40,.06)!important;min-height:58px;text-align:left}
html.v2 footer.nvf>button:not(.door) small{display:block!important;font-size:11.5px!important;font-weight:600!important;color:#8A7F70!important}
html.v2 #v2Home{background:#6B3A5B!important;color:#fff!important;border:2px solid #E0B44A!important}html.v2 #v2Home small{color:#F3E3B8!important}
html.v2 #finBtn{border:2px solid #E0B44A!important;background:#FFF8E1!important}html.v2 #finBtn small{color:#8A6A1E!important}html.v2 #footPass{font-size:17px!important}
html.v2 footer.nvf .fin svg{display:none}
html.v2 footer.nvf .door{align-self:center;padding:8px 12px!important;font-size:13px!important}
html.v2.in .stu.un.nv .nv-sites>.grid:not(.v2today):not(.tools){display:none!important}
#v2Rest{display:none}
html.v2.in .stu.un.nv #v2Rest{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;overflow:auto}
html.v2 .v2g{display:grid;grid-template-columns:86px 1fr;align-items:center;gap:8px;background:#fff;border:1.5px solid #EFE2D0;border-radius:18px;padding:6px 10px}
html.v2 .v2gl{display:flex;flex-direction:column;gap:1px;padding-left:10px;border-left:4px solid var(--g)}
html.v2 .v2gl b{font-size:14.5px;color:#2F1C33}html.v2 .v2gl small{font-size:11.5px;color:#8A8577;letter-spacing:.02em}
html.v2 .v2gi{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
html.v2 #v2Rest .tile{all:unset;box-sizing:border-box;position:relative;display:flex!important;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;border-radius:14px;cursor:pointer;min-width:0}
html.v2 #v2Rest .tile,html.v2.stamp-A .stu.un.nv #v2Rest .tile{background:none!important;border:0!important;box-shadow:none!important;padding:4px 2px!important;min-height:0!important}
html.v2 #v2Rest .tile:active{background:#F4ECDF!important}
html.v2 #v2Rest .tile>*:not(.stamp):not(.nm):not(.done){display:none!important}
html.v2 #v2Rest .tile .stamp{display:inline-flex!important;width:52px!important;height:52px!important;margin:0!important;flex:none}
html.v2 #v2Rest .tile .nm{display:block!important;width:100%;font:700 12.5px/1.25 'Pretendard','Noto Sans KR',system-ui,sans-serif!important;color:#3B2A2F!important;text-align:center;white-space:normal;word-break:keep-all;overflow:hidden;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.5em}
html.v2 #v2Rest .tile .nm{font-size:0!important}html.v2 #v2Rest .tile .nm::after{content:attr(data-s);font-size:12.5px}
html.v2 #v2Rest .tile .nm .badge{display:none!important}
html.v2 #v2Rest .tile .done{display:none!important;position:absolute;top:2px;right:calc(50% - 32px);width:18px;height:18px;border-radius:50%;background:#1E8A4C;color:#fff;font-size:11px;font-weight:900;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff}
html.v2 #v2Rest .tile.on .done,html.v2 #v2Rest .tile.opened .done{display:flex!important}
html.v2 #v2Rest .tile.t::after{content:'🔒';position:absolute;top:0;right:calc(50% - 34px);font-size:13px;filter:grayscale(.2)}
html.v2.in .stu.un.nv .nv-sites .grid.v2today{flex:none!important;grid-auto-rows:auto!important}
html.v2.in .stu.un.nv .nv-sites .grid:not(.v2today):not(.tools){grid-template-columns:repeat(5,minmax(0,1fr))!important;grid-auto-rows:auto!important;align-content:start!important}
html.v2 .stu.un.nv .right .grid.v2today{align-items:start!important;gap:10px!important}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile{height:auto!important;min-height:0!important;grid-template-rows:64px 26px 20px!important;padding:16px 6px 10px!important}
html.v2.stamp-on .stu.un.nv .right .grid.v2today .tile .stamp{width:64px!important;height:64px!important;margin:0!important}
html.v2 .nv-todo .td-row{padding:5px 8px!important;margin-bottom:2px!important}html.v2 .nv-todo .td-row img,html.v2 .upbadge{width:40px!important;height:40px!important}
html.v2 .stu.un.nv .right .grid:not(.tools):not(.v2today) .tile .howto,html.v2 .stu.un.nv .right .grid:not(.tools):not(.v2today) .tile [data-help]{transform:scale(.8);transform-origin:top left}
html.v2.stamp-on .stu.un.nv .right .grid:not(.tools):not(.v2today){grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:8px!important}
html.v2.stamp-on .stu.un.nv .right .grid:not(.tools):not(.v2today) .tile{grid-template-rows:44px 20px 18px!important;row-gap:3px!important;padding:12px 4px 12px!important;min-height:0!important;border-radius:16px!important}
html.v2.stamp-on .stu.un.nv .right .grid:not(.tools):not(.v2today) .tile .stamp{width:44px!important;height:44px!important;margin:0!important}
html.v2.stamp-on .stu.un.nv .right .grid:not(.tools):not(.v2today) .tile .nm{font-size:13.5px!important}
.nv-todo h3{margin:2px 4px 6px;font-size:17px;color:#2F1C33}.nv-todo h3 small{font-size:12px;color:#8A8577;font-weight:500;margin-left:6px}
.up-open{margin-left:auto;border:1.5px solid #6B3A5B;background:#6B3A5B;color:#fff;border-radius:999px;padding:4px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
#upFab{position:fixed;left:16px;bottom:16px;z-index:60;border:0;border-radius:999px;padding:12px 18px;background:#6B3A5B;color:#fff;font:inherit;font-weight:800;font-size:16px;box-shadow:0 6px 18px rgba(60,20,50,.35);cursor:pointer}#upFab small{display:block;font-size:11px;font-weight:600;opacity:.85}
#upPanel{position:fixed;inset:0;z-index:200;background:#F7F1F4;overflow:auto;color:#2B2326;font-family:inherit}
#upPanel .upw{max-width:860px;margin:0 auto;padding:16px 16px 60px}
#upPanel .uph{background:#6B3A5B;color:#fff;border-radius:16px;padding:14px 18px;position:relative;border-bottom:4px solid #B08A3E}
#upPanel .uph h2{margin:0;font-size:22px}#upPanel .uph p{margin:4px 0 0;font-size:13px;opacity:.9}
#upPanel .upx{position:absolute;right:12px;top:12px;border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:12px;padding:8px 14px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
#upPanel .upt{display:flex;gap:8px;margin:12px 0;flex-wrap:wrap}#upPanel .upt button{flex:1;min-width:110px;border:1.5px solid #6B3A5B;background:#fff;color:#6B3A5B;border-radius:12px;padding:10px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}#upPanel .upt button.on{background:#6B3A5B;color:#fff}
#upPanel .upc{background:#fff;border:1px solid #E2D6DC;border-radius:14px;padding:12px 14px;margin-bottom:12px}
#upPanel .upc h3{margin:0 0 6px;font-size:17px;color:#4E2643;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}#upPanel .upc h3 small{font-size:12.5px;color:#8C7A6A;font-weight:500}
#upPanel .up-row{background:#fff}#upPanel .up-sc{display:flex;align-items:center;gap:6px;padding:4px 0 8px 44px;font-size:14px;color:#4E2643}
#upPanel .up-sc input{width:58px;font:inherit;font-size:16px;padding:6px;border:1.5px solid #D8C59C;border-radius:8px;text-align:center}
#upPanel .up-sc button{border:0;background:#B08A3E;color:#fff;border-radius:8px;padding:7px 12px;font:inherit;font-weight:800;cursor:pointer}#upPanel .up-sc b{color:#1d7a3e}
#upPanel .upday.today{border:2px solid #B08A3E}#upPanel .upday.fut{opacity:.55}
#upPanel .bar{height:10px;border-radius:9px;background:#eee;overflow:hidden;margin:6px 0}#upPanel .bar i{display:block;height:100%;background:#6B3A5B}
#upPanel table{width:100%;border-collapse:collapse;font-size:14px}#upPanel td,#upPanel th{padding:7px 8px;border-bottom:1px solid #EEE3E8;text-align:left}#upPanel th{background:#F7F1F4;color:#6A5A60;font-size:13px}
#upPanel .g h4{margin:10px 0 4px;color:#6B3A5B;font-size:16px}#upPanel .g li{margin:4px 0;line-height:1.6;font-size:15px}
.up-box{border:2px solid #B08A3E;border-radius:16px;padding:10px 12px;margin-bottom:12px;background:#FFFDF6;color:#2B1D16}.up-box h3{margin:0 0 6px;font-size:17px;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}.up-box h3 em{font-style:normal;font-size:13px;color:#8A6A2A}.up-box h3 small{font-size:12px;color:#8C7A6A;font-weight:400}
.up-row{display:flex;align-items:center;gap:10px;padding:6px 4px;border-top:1px dashed #E2D3B4}.up-row.on .up-tx{color:#8C7A6A;text-decoration:line-through}.up-ck{flex:none;width:34px;height:34px;border-radius:10px;border:2px solid #B08A3E;background:#fff;font-size:20px;font-weight:700;color:#fff;line-height:1}.up-row.on .up-ck{background:#3FA36B;border-color:#3FA36B}.up-tx{flex:1;font-size:15px;word-break:keep-all}.up-go{flex:none;border:1.5px solid #6B3A5B;color:#6B3A5B;background:#fff;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700}.up-none{margin:0;color:#8C7A6A;font-size:14px}
.td-row{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:14px;margin-bottom:4px;cursor:pointer;border:2px solid transparent}
.td-row .no{width:26px;height:26px;border-radius:50%;background:#EFE6D2;color:#6B5A2E;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.td-row img{width:46px;height:46px;object-fit:contain;flex-shrink:0}
.td-row .tx{flex:1;min-width:0}.td-row b{font-size:18px;color:#2F1C33;display:block;word-break:keep-all}
.td-row em{font-style:normal;font-size:12.5px;color:#7A6F5E;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.td-row .go{font-size:13px;font-weight:800;color:#A79C86;white-space:nowrap;border:0;background:none;padding:6px 4px}
.td-row .chips{display:flex;gap:6px;margin-top:5px;flex-wrap:wrap}
.td-row .chips button{border:1.5px solid #E2D3AE;background:#FFFBEF;color:#5A4210;border-radius:999px;padding:3px 9px;font-size:12px;font-weight:700;white-space:nowrap}
.td-row.td-now{background:#FFF4D6;border-color:#F0C64A;padding:12px}.td-row.td-now img{width:58px;height:58px}.td-row.td-now b{font-size:21px}.td-row.td-now em{font-size:14px;white-space:normal}
.td-row.td-now .go{font-size:16px;padding:10px 18px;border-radius:999px;background:linear-gradient(180deg,#FFE27A,#F5BE2E);color:#2B1D16;box-shadow:0 3px 0 #B98A12}
.td-row.td-done{opacity:.6;padding:3px 10px;margin-bottom:2px}.td-row.td-done img{width:28px;height:28px}.td-row.td-done b{font-size:15px;display:inline}.td-row.td-done em{display:none}.td-row.td-done .no{width:22px;height:22px;font-size:12px}.td-row.td-done .go{font-size:12px;padding:2px 4px}.td-row.td-done .no{background:#5FAF7B;color:#fff}
.nvs{background:#fff;border:1.5px solid #EDE3D6;border-radius:18px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 3px 10px rgba(90,60,40,.06);min-width:0}
.nvs.mis{border-color:#D8EEDF}.nvs.tim{border-color:#DCE7F7}.nvs.stp{border-color:#F3E3BE;background:linear-gradient(135deg,#FFFDF4,#FFF5D8)}.nvs.stk{border-color:#F0DCE6}
.nvi{flex:none;width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;position:relative}
.nvi svg{width:30px;height:30px;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.tim .nvi{background:#EAF1FB}.tim .nvi svg{stroke:#1E4FA8}
.stp .nvi{background:#FFF0C2}.stp .nvi svg{stroke:#B38A12;stroke-width:4.5}
.stk .nvi{background:#FBEFF4;border-radius:16px}.stk .nvi svg{stroke:#B23A6C}
.mis .nvi .ring{position:relative;width:56px;height:56px;display:block}.mis .nvi .ring svg{width:56px;height:56px}
.mis .nvi .ring em{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:14px;font-weight:900;color:#1F7A43}
.nvb{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:1px}
.nvh{font-size:14px;font-weight:900;color:#2B1D16;white-space:nowrap}
.nvv{font-size:24px;font-weight:900;line-height:1.1;color:#2B1D16}.nvv small{font-size:13px;font-weight:800;color:#6B5A4D;margin-left:2px}
.tim .nvv{color:#1E4FA8}.stk .nvv{color:#7A2E5E}.stp .nvv{color:#8A5A00}.mis .nvv{color:#1F7A43}
.nvs2{font-size:11.5px;color:#6B5A4D;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.nvd{display:flex;gap:3px;margin-top:2px}.nvd i{width:11px;height:11px;border-radius:50%;border:1.6px solid #D9B44A;box-sizing:border-box}.nvd i.on{background:#F5C02E;border-color:#D99A12}
html.in .stu.un.nv .left .streak,html.in .stu.un.nv .left .meter,html.in .stu.un.nv .left .hello{display:none!important}
html.in .stu.un.nv .left .gate{margin:0!important;flex:none;background:#fff!important;border:1.5px solid #EDE3D6!important;border-radius:18px!important;color:#2B1D16!important;box-shadow:0 3px 10px rgba(90,60,40,.06)!important}
html.in .stu.un.nv .left .today{margin:0!important;flex:none;background:#fff!important;border:1.5px solid #EDE3D6!important;border-radius:18px!important;padding:10px 14px!important;display:block!important;color:#2B1D16!important}
html.in .stu.un.nv .left .today h2{font-size:15px!important;margin:0 0 6px!important;color:#2B1D16!important;letter-spacing:0!important}
html.in .stu.un.nv .left #retApp{margin:0!important;flex:none}
/* 오른쪽 */
html.in .stu.un.nv .right{grid-column:2;grid-row:2;display:flex!important;flex-direction:column;gap:10px;min-height:0;padding:4px 0 0!important;margin:0!important;background:none!important;border:0!important;box-shadow:none!important}
html.in .stu.un.nv .right::before{display:none!important}
html.in .stu.un.nv .right h2{font-size:19px!important;font-weight:900!important;color:#2B1D16!important;margin:0 0 6px!important}
html.in .stu.un.nv .right h2 small{font-size:13px!important;font-weight:500!important;color:#6B5A4D!important}
html.in .stu.un.nv .flowrow{gap:8px!important;flex:none}
html.in .stu.un.nv .flowrow .step{border-radius:16px!important;background:#fff!important;border:1.5px solid #EDE3D6!important;color:#2B1D16!important;box-shadow:0 3px 8px rgba(90,60,40,.06)!important;min-height:56px}
html.in .stu.un.nv .flowrow .step *{color:#2B1D16}
html.in .stu.un.nv .flowrow .step b{font-size:13.5px!important;line-height:1.2!important;white-space:normal;word-break:keep-all;overflow:hidden;display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2}
html.in .stu.un.nv .flowrow .step{padding:6px 8px!important;gap:6px!important}
html.in .stu.un.nv .flowrow .step .stamp{width:34px!important;height:34px!important}html.in .stu.un.nv .flowrow .step img{display:none!important}html.in .stu.un.nv .flowrow .step small{display:none!important}html.in .stu.un.nv .flowrow .step > span:last-child{min-width:0}
html.in .stu.un.nv .flowrow .step.sdone{background:linear-gradient(180deg,#EEF9F1,#DFF2E6)!important;border:2px solid #A8DDB9!important}
html.in .stu.un.nv .flowrow .step.snow{background:linear-gradient(180deg,#EEF5FF,#DCEAFF)!important;border:2.5px solid #3F8BF0!important;box-shadow:0 0 0 4px rgba(63,139,240,.18),0 8px 18px rgba(30,95,196,.2)!important}
html.in .stu.un.nv .nv-sites{flex:1;min-height:0;display:flex;flex-direction:column;background:rgba(255,250,243,.9);border:1.5px solid #EFE2D0;border-radius:24px;padding:10px 14px 12px;box-shadow:inset 0 1px 0 #fff,0 6px 16px rgba(90,60,40,.07)}
html.in .stu.un.nv .nv-sites .grid{flex:1;min-height:0;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-rows:minmax(0,1fr)!important;gap:8px 10px!important;margin:0!important}
html.in .stu.un.nv .nv-sites .tile{min-height:0!important;height:auto!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;padding:6px 4px 5px!important;border-radius:16px!important;background:linear-gradient(180deg,#fff,#FBF7F1)!important;border:1.5px solid #EDE3D6!important;box-shadow:0 3px 0 rgba(90,60,40,.06)!important;position:relative;overflow:visible}
html.in .stu.un.nv .nv-sites .tile > *{flex:none!important}
html.in .stu.un.nv .nv-sites .tile.t .uses{display:none!important}
html.in .stu.un.nv .nv-pass{--c:#7A3A6C}
html.in .stu.un.nv .nv-sites .tile .stamp{width:clamp(28px,calc(5vh - 2px),44px)!important;height:clamp(28px,calc(5vh - 2px),44px)!important;margin:0!important;position:static!important;transform:none!important;flex:none}
html.in .stu.un.nv .nv-sites .tile .appart,html.in .stu.un.nv .nv-sites .tile .ic,html.in .stu.un.nv .nv-sites .tile .en,html.in .stu.un.nv .nv-sites .tile .nt,html.in .stu.un.nv .nv-sites .tile .myid,html.in .stu.un.nv .nv-sites .tile .badge{display:none!important}
html.in .stu.un.nv .nv-sites .tile .nm{font-size:14.5px!important;font-weight:900!important;line-height:1.15!important;color:#2B1D16!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;max-width:100%;text-align:center;-webkit-line-clamp:unset!important;display:block!important;height:auto!important;padding:0!important}
html.in .stu.un.nv .nv-sites .tile .uses{position:static!important;font-size:11px!important;line-height:1.2!important;margin:0!important;white-space:nowrap;transform:none!important}
html.in .stu.un.nv .nv-sites .tile .tag{position:static!important;font-size:10.5px!important;line-height:1.15!important;padding:1px 6px!important;margin:0!important}
html.in .stu.un.nv .nv-sites .tile .tag small{display:none}
html.in .stu.un.nv .nv-sites .tile .howto{width:24px!important;height:24px!important;left:5px!important;top:5px!important}
html.in .stu.un.nv .nv-sites .tile .done{top:5px!important;right:5px!important;width:20px!important;height:20px!important}
html.in .stu.un.nv .nv-pass .go{display:none!important}
html.in .stu.un.nv .nv-pass .nvp{display:block!important;color:#6B5A4D!important;font-size:11px!important;line-height:1.2!important;letter-spacing:0!important;font-family:inherit!important}
html.in .stu.un.nv .nv-slot{display:flex!important;border:2px dashed #E3D5C2!important;background:rgba(255,255,255,.45)!important;box-shadow:none!important;color:#8C7A66}
html.in .stu.un.nv .nv-slot .pl{width:36px;height:36px;border-radius:10px;border:2px dashed #D6C6B0;display:flex;align-items:center;justify-content:center;font-size:18px;color:#B9A88F}
html.in .stu.un.nv .nv-slot .nm{color:#8C7A66!important;font-size:12.5px!important}html.in .stu.un.nv .nv-slot .en{display:block!important;font-size:10.5px}
html.in .stu.un.nv .right .h2b{display:none!important}
html.in .stu.un.nv .right .grid.tools{flex:none;display:flex!important;gap:8px!important;margin:0!important}
html.in .stu.un.nv .right .grid.tools .tile{flex:1;min-height:0!important;height:40px!important;flex-direction:row!important;padding:0 10px!important;border-radius:20px!important;gap:6px!important;justify-content:center!important}
html.in .stu.un.nv .right .grid.tools .tile > :not(.nm):not(.stamp){display:none!important}
html.in .stu.un.nv .right .grid.tools .tile .stamp{width:26px!important;height:26px!important;margin:0!important;position:static!important}
html.in .stu.un.nv .right .grid.tools .tile .nm{font-size:13.5px!important;white-space:nowrap}
/* 아래 줄 */
html.in .foot.nvf{position:fixed;left:0;right:0;bottom:0;height:74px;box-sizing:border-box;background:#FBF1E4!important;border:0!important;padding:6px 26px 10px!important;gap:16px!important}
html.in .foot.nvf .fin{height:52px!important;padding:0 26px 0 10px!important;border-radius:26px!important;border:0!important;background:linear-gradient(180deg,#7A2E5E,#5A2148)!important;color:#fff!important;font-size:18px!important;font-weight:900!important;box-shadow:0 4px 0 #3E1531!important}
html.in .foot.nvf .fin svg{background:linear-gradient(160deg,#FFE27A,#F5BE2E);border-radius:50%;padding:7px;width:22px;height:22px;color:#2B1D16;stroke:#2B1D16}
html.in .foot.nvf p{height:48px;display:flex;align-items:center;padding:0 18px;border-radius:24px;background:#FFF6E2;border:1.5px solid #F0D79A;color:#2B1D16!important;font-size:13px;font-weight:700;line-height:1.3;overflow:hidden}
html.in .foot.nvf .fin small{color:#F3E6EE!important;font-weight:500!important;opacity:1!important}
html.in .foot.nvf .door{color:#5A2148!important;border-color:#D9C6CF!important;background:#fff!important}
/* 2026-12-04 학습여권 큰 단추 (아래 줄) · 도장 칸 누르면 학습여권 */
.fpass{display:none}
html.in .foot.nvf .fpass{display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 26px;border-radius:26px;border:0;background:linear-gradient(180deg,#FFE27A,#F5BE2E);color:#2B1D16;font-size:20px;font-weight:900;box-shadow:0 4px 0 #B98A12;white-space:nowrap;flex-shrink:0;cursor:pointer}
html.in .foot.nvf .fpass small{font-size:12px;font-weight:700;color:#5A4210}
html.in .foot.nvf .fpass:active{transform:translateY(2px);box-shadow:0 2px 0 #B98A12}
.un .left .gate.go{cursor:pointer}
.un .left .gate .gopass{display:inline-block;margin-top:8px;background:linear-gradient(180deg,#FFE27A,#F5BE2E);color:#2B1D16;border-radius:999px;padding:8px 18px;font-weight:900;font-size:16px;box-shadow:0 3px 0 #B98A12}
}
.nv-ask{position:fixed;inset:0;z-index:9000;background:rgba(43,29,22,.45);display:flex;align-items:center;justify-content:center;padding:20px}
.nva-b{width:min(560px,100%);background:#FFFDF8;border-radius:24px;padding:22px 24px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);border-top:6px solid #7A2E5E;color:#2B1D16;font-family:inherit}
.nva-t{font-size:22px;font-weight:900}.nva-t b{color:#1E5FC4}.nva-t small{font-size:14px;font-weight:600;color:#6B5A4D;margin-left:6px}
.nva-m{margin:12px 0 8px;background:#F4EEF4;border-radius:14px;padding:12px 14px}.nva-m small{display:block;font-size:12.5px;color:#6B3F69;font-weight:800}.nva-m b{font-size:18px}
.nva-q{font-size:15px;font-weight:800;margin:10px 0}
.nva-btn{display:flex;gap:10px;flex-wrap:wrap}.nva-btn button{flex:1;min-width:180px;min-height:54px;border-radius:16px;border:1.5px solid #E3D8C6;background:#fff;font-size:16px;font-weight:900;color:#3D3530;cursor:pointer;font-family:inherit}
.nva-btn button.ok{background:linear-gradient(180deg,#FFE27A,#F5BE2E);border:0;color:#2B1D16;box-shadow:0 4px 0 #C98F12}
.nva-s{font-size:12.5px;color:#7A6A5E;text-align:center;margin-top:10px}
/* 12-12 08:52 원장님 '비율도 잘 맞춰서' — 세 번째 그림 비율(왼 48 : 오 52) · 위 띠 정리 · 목록 줄 낮게 · 아이콘 크게 · 탭 아이콘 자주·금 선 그림 */
html.v2-a.in .stu.un.nv{grid-template-columns:minmax(0,48%) minmax(0,1fr)!important;gap:14px 18px!important;padding:0 18px 6px!important}
html.v2-a .stu .me b{font-size:16px!important;line-height:1.15}html.v2-a .stu .me small{font-size:11.5px!important;opacity:.85}
html.v2-a .v2ico{width:40px!important;height:40px!important;min-width:0!important;padding:0!important;border-radius:50%!important;display:inline-flex!important;align-items:center;justify-content:center;font-size:18px!important;background:rgba(255,255,255,.12)!important;border:1.5px solid rgba(255,255,255,.35)!important;color:#fff!important}
html.v2-a .v2ico svg{width:20px;height:20px;stroke:#fff}
html.v2-a .v2live{font-size:14.5px!important;padding:7px 16px!important}
html.v2-a .clock b{font-size:34px!important}
html.v2-a .v2list{gap:6px}
html.v2-a .v2r{min-height:46px;padding:6px 12px;border-radius:14px}
html.v2-a .v2r b{font-size:16.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
html.v2-a .v2r em{font-size:12px}
html.v2-a .v2c{width:28px;height:28px;font-size:15px}html.v2-a .v2n{width:34px;height:34px;font-size:14px}
html.v2-a .v2heroA{min-height:0;padding:14px 14px 14px 100px}
html.v2-a .v2hm{display:flex;flex-direction:column}
html.v2-a .v2sub{margin:2px 0 10px!important}
html.v2-a .v2artA{width:116px!important;max-height:116px!important;align-self:flex-start;margin-top:22px}
html.v2-a #v2Today .tile .v2glyph svg{width:64px!important;height:64px!important}
html.v2-a #v2Today .tile .uses{border:1.5px solid rgba(107,42,85,.28);background:#FAF1F6!important;padding:4px 14px!important;font-size:13px!important}
html.v2-a #v2Today .tile.v2now .uses{border-color:rgba(176,122,26,.45);background:#FFF0C8!important}
html.v2-a .stu.un.nv #v2Grow::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 26V18M12 26V13M18 26v-6M24 26V10' stroke='%236B2A55' stroke-width='3'/%3E%3Cpath d='M5 14l7-6 5 4 9-7M21 5h5v5' stroke='%23D9A520' stroke-width='2.4'/%3E%3C/svg%3E")!important}
html.v2-a #v2Home::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 15L16 6l11 9' stroke='%23FFFFFF' stroke-width='2.6'/%3E%3Cpath d='M8 13v13h6v-7h4v7h6V13' stroke='%23FFFFFF' stroke-width='2.6'/%3E%3C/svg%3E")!important;border-radius:0!important}
html.v2-a #v2Apps::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='5' y='5' width='9' height='9' rx='2.5' stroke='%236B2A55' stroke-width='2.4'/%3E%3Crect x='18' y='5' width='9' height='9' rx='2.5' stroke='%236B2A55' stroke-width='2.4'/%3E%3Crect x='5' y='18' width='9' height='9' rx='2.5' stroke='%236B2A55' stroke-width='2.4'/%3E%3Crect x='18' y='18' width='9' height='9' rx='2.5' stroke='%23D9A520' stroke-width='2.4'/%3E%3C/svg%3E")!important}html.v2-a #footPass::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='7' y='4' width='18' height='24' rx='2.5' stroke='%236B2A55' stroke-width='2.4'/%3E%3Ccircle cx='16' cy='14' r='5' stroke='%23D9A520' stroke-width='2'/%3E%3Cpath d='M11 14h10M16 9c-2 3-2 7 0 10M16 9c2 3 2 7 0 10M12 23h8' stroke='%23D9A520' stroke-width='1.6'/%3E%3C/svg%3E")!important}
html.v2-a #v2Tool::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='4' y='10' width='24' height='16' rx='3' stroke='%236B2A55' stroke-width='2.4'/%3E%3Cpath d='M12 10V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M4 17h24' stroke='%236B2A55' stroke-width='2.4'/%3E%3Crect x='13.5' y='15' width='5' height='4' rx='1' stroke='%23D9A520' stroke-width='2'/%3E%3C/svg%3E")!important}html.v2-a #finBtn::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M7 28V5' stroke='%236B2A55' stroke-width='2.6'/%3E%3Cpath d='M7 6h17l-3 5 3 5H7' stroke='%236B2A55' stroke-width='2.4'/%3E%3Cpath d='M11 6v10M15 6v10M19 6v10' stroke='%23D9A520' stroke-width='2'/%3E%3C/svg%3E")!important}
html.v2-a #v2Home::before,html.v2-a #v2Apps::before,html.v2-a #footPass::before,html.v2-a #finBtn::before,html.v2-a #v2Tool::before{width:34px!important;height:34px!important}
html.v2-a #v2Home{background:linear-gradient(180deg,#8A3470,#5E2149)!important;border:2.5px solid #E0B44A!important;color:#fff!important}
html.v2-a footer.nvf{gap:14px!important;padding:0 18px!important}
html.v2-a .v2tagA{align-self:flex-start!important}
html.v2-a .v2list{gap:5px!important}html.v2-a .v2r{min-height:0!important;padding:5px 12px!important;border-radius:14px!important}html.v2-a .v2r em{font-size:11.5px!important;line-height:1.25!important}
html.v2-a .v2r b{font-size:16.5px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;display:block!important}
html.v2-a .v2c{width:28px!important;height:28px!important}html.v2-a .v2n{width:34px!important;height:34px!important;font-size:14px!important}
html.v2-a .v2heroA{padding:12px 12px 12px 100px!important;min-height:0!important}html.v2-a .v2heroA .v2go{padding:9px 16px!important;font-size:18px!important}
html.v2-a .v2hA{margin-bottom:8px!important}


/* 12-12 원장님 '좋다' — 1~6 맞춤 */
html.v2-a .v2heroA .v2go{flex:1}html.v2-a .v2heroA{padding-left:100px}html.v2-a .v2corner{width:92px}html.v2-a .v2disc{left:8px;width:68px;height:68px}
html.v2-a .v2ttl{font-size:21px!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all}html.v2-a .v2artA{width:92px}
html.v2-a.stamp-on.in .stu.un.nv .right #v2Today .tile.v2now{border:3px solid #E0B44A!important;background:#FFF6DC!important;box-shadow:0 6px 16px rgba(224,180,74,.35)!important}
html.v2-a #v2Today .tile .stamp{display:none!important}
.v2glyph{display:none}
html.v2-a.stamp-on.in .stu.un.nv .right #v2Today .tile>.v2glyph,html.v2-a #v2Today .tile .v2glyph{display:flex!important;width:88px;height:88px;border-radius:24px;align-items:center;justify-content:center;position:relative;overflow:hidden;
  background:linear-gradient(165deg,color-mix(in srgb,var(--c) 70%,#fff) 0%,var(--c) 45%,color-mix(in srgb,var(--c) 78%,#000) 100%);box-shadow:0 5px 0 color-mix(in srgb,var(--c) 65%,#000),0 8px 16px rgba(0,0,0,.15),inset 0 2px 0 rgba(255,255,255,.35)}
html.v2-a #v2Today .tile .v2glyph::after{content:'';position:absolute;left:8%;right:8%;top:4%;height:44%;border-radius:20px 20px 40% 40%;background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,0))}
html.v2-a #v2Today .tile .v2glyph svg{width:54px;height:54px;position:relative;z-index:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.2))}
html.v2-a #v2Today .tile .nm{font-family:"NSR",sans-serif!important;font-weight:800!important}
html.v2-a .sbar .sbrand .v2brand b{font-family:'NSR',sans-serif!important;font-weight:800!important;font-size:30px!important;color:#fff!important;letter-spacing:.05em!important}html.v2-a .v2brand img{width:44px!important;height:44px!important}html.v2-a .v2brand i{font-size:15px!important}
html.v2-a .stu .me b{font-size:17px!important}html.v2-a .stu .me small{font-size:12px!important}
html.v2-a .sbar .tmb{padding:6px 12px!important;font-size:14px!important}
html.v2-a .v2door{font-size:12.5px!important;padding:6px 10px!important;border-radius:999px!important;background:rgba(255,255,255,.12)!important;border:1.5px solid rgba(255,255,255,.35)!important;color:#fff!important;min-height:0!important;white-space:nowrap}
html.v2-a .v2door svg{stroke:#fff}
html.v2-a footer.nvf{grid-template-columns:repeat(5,minmax(0,1fr))!important}
html.v2-a .v2hA>b::after,html.v2-a .stu.un.nv #v2H::after,html.v2-a .stu.un.nv #v2Grow::after{content:'';display:inline-block;width:26px;height:26px;margin-left:6px;vertical-align:top;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23E8B030' stroke-width='2.6' stroke-linecap='round'%3E%3Cpath d='M6 14l-3-2M9 8L7 4M15 8l2-4'/%3E%3C/svg%3E")}
html.v2-a .v2hA>b::after{position:absolute;right:-30px;top:-8px}
html.v2-a .stu.un.nv #v2H .v2all{order:3}

/* 12-11 23:51 원장님 '반영 전에 더 비슷하게' — 머리 그림·금색 밑줄 · 진행 x/y 완료+초록 막대 · 성장 기록 한 장 카드 · 아래 탭 큰 글씨 */
html.v2-a .v2hA{display:flex;align-items:center;gap:10px;margin:0 4px 12px}
html.v2-a .v2hA>img{width:44px;height:44px;object-fit:contain}
html.v2-a .v2hA>b{position:relative;font-size:25px!important;color:#2B1430;padding-bottom:6px}
html.v2-a .v2ul{position:absolute;left:0;right:-6px;bottom:0;height:5px;border-radius:9px;background:linear-gradient(90deg,#E0B44A,rgba(224,180,74,.15))}
html.v2-a .v2hA .up-open{margin-left:6px}
html.v2-a .v2pr{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:130px}
html.v2-a .v2pr em{font-style:normal;font-size:14px;color:#6B2A55;font-weight:800}html.v2-a .v2pr em b{font-size:24px;color:#6B2A55}
html.v2-a .v2bar2{width:150px;height:10px;border-radius:9px;background:#E8E0D6;overflow:hidden}html.v2-a .v2bar2 i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#3DAA5C,#2E9E4F)}
html.v2-a .v2prog{display:none!important}
html.v2-a .stu.un.nv #v2H,html.v2-a .stu.un.nv #v2Grow{font-size:23px!important;color:#2B1430!important;align-items:center!important}
html.v2-a .stu.un.nv #v2H::before,html.v2-a .stu.un.nv #v2Grow::before{content:'';width:36px;height:36px;flex:none;background:center/contain no-repeat}
html.v2-a .stu.un.nv #v2H::before{background-image:url(/art/icons/ui/nav-apps.webp)}html.v2-a .stu.un.nv #v2Grow{display:flex!important;gap:8px}html.v2-a .stu.un.nv #v2Grow::before{background-image:url(/art/icons/ui/badge.webp)}
html.v2-a.in.todo-on .stu.un.nv .nv-sites #nvStats,html.v2-a.in.todo-on .stu.un.nv .nv-sites #nvStats:not([hidden]){display:none!important}
#v2GrowA{display:none}
html.v2-a #v2GrowA{display:flex;flex-direction:column;gap:12px;flex:1;min-height:0}
html.v2-a #v2GrowA .g1,html.v2-a #v2GrowA .g2{display:flex;align-items:center;gap:16px;background:#FFFCF6;border:1.5px solid #EADFCB;border-radius:20px;padding:10px 20px;overflow:hidden}
html.v2-a #v2GrowA .g1{flex:1.4;padding-left:0}html.v2-a #v2GrowA .g2{flex:1}
html.v2-a #v2GrowA .gp{width:118px;height:auto;margin:-6px 0 -18px -6px;transform:rotate(-8deg);flex:none}
html.v2-a #v2GrowA .gi{flex:1;display:flex;align-items:center;gap:12px;min-width:0}
html.v2-a #v2GrowA .gic{flex:none;width:52px;height:52px}html.v2-a #v2GrowA .gic.s{width:26px;height:26px;display:inline-block;vertical-align:middle;margin-right:6px}html.v2-a #v2GrowA .gic svg{width:100%;height:100%}
html.v2-a #v2GrowA .gv{display:flex;flex-direction:column}html.v2-a #v2GrowA .gv b{font-size:34px;color:#2B1430;line-height:1.05;font-variant-numeric:tabular-nums}html.v2-a #v2GrowA .gv b small{font-size:16px;color:#6E6453}
html.v2-a #v2GrowA .gv small{font-size:14px;color:#5E5348}
html.v2-a #v2GrowA .gsep{width:1.5px;align-self:stretch;margin:10px 0;background:#EADFCB}
html.v2-a #v2GrowA .gw{flex:1.3;display:grid;grid-template-columns:1fr auto;align-items:center;row-gap:8px}
html.v2-a #v2GrowA .gl{font-size:15.5px;font-weight:800;color:#2B1430}html.v2-a #v2GrowA .gpc{font-size:26px;color:#6B2A55}
html.v2-a #v2GrowA .gbar{grid-column:1/-1;height:14px;border-radius:9px;background:#E8E0D6;overflow:hidden}html.v2-a #v2GrowA .gbar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#3DAA5C,#2E9E4F)}
html.v2-a #v2GrowA .gim{width:58px;height:58px;object-fit:contain}
html.v2-a #v2Today .tile .stamp{width:90px!important;height:90px!important}
html.v2-a .v2ttl{font-size:24px!important}
html.v2-a footer.nvf>button:not(.door) small,html.v2-a #finBtn .v2only small{display:none!important}
html.v2-a #v2Home,html.v2-a #v2Apps,html.v2-a #footPass,html.v2-a #finBtn,html.v2-a #v2Tool{font-size:20px!important;justify-content:center!important;border-radius:22px!important;min-height:62px}
html.v2-a #v2Home::before,html.v2-a #v2Apps::before,html.v2-a #footPass::before,html.v2-a #finBtn::before,html.v2-a #v2Tool::before{width:44px!important;height:44px!important}
html.v2-a #finBtn{background:#fff!important;border:1.5px solid #E3D6C6!important}
html.v2-a footer.nvf .door{font-size:12px!important;padding:6px 10px!important}

/* ── 12-11 원장님 'Learning Studio 그림과 더 비슷하게' (html.v2-a) ── */
.v2brand,.v2live{display:none}
html.v2 .sbrand>img,html.v2 .sbrand>b{display:none!important}
html.v2 .v2brand{display:flex!important;align-items:center;gap:10px}html.v2 .v2brand img{width:40px;height:40px;border-radius:10px}
html.v2 .v2brand b{font-family:"NSR",sans-serif!important;font-weight:800!important;font-size:26px;letter-spacing:.06em!important;color:#F6E7B8}
html.v2 .v2brand i{font-style:normal;font-size:14px;color:#F1DDEA;border-left:1.5px solid rgba(255,255,255,.35);padding-left:10px;margin-left:4px}
html.v2 .v2live{display:inline-flex!important;align-items:center;gap:7px;border:1.5px solid rgba(240,210,140,.8);color:#fff;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:800}
html.v2 .v2live i{width:9px;height:9px;border-radius:50%;background:#4CD964;box-shadow:0 0 0 3px rgba(76,217,100,.25)}
html.v2 .v2list{display:flex;flex-direction:column;gap:8px}
html.v2 .v2r{display:flex;align-items:center;gap:12px;padding:9px 14px;border-radius:16px;background:#fff;border:1.5px solid #EFE4D2;cursor:pointer;min-height:54px}
html.v2 .v2r b{font-size:17px;color:#2B1B30}html.v2 .v2r em{display:block;font-style:normal;font-size:12.5px;color:#6E6453;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.v2 .v2tx{flex:1;min-width:0}html.v2 .v2ok b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.v2 .v2c{flex:none;width:30px;height:30px;border-radius:50%;background:#2E9E4F;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;box-shadow:0 2px 0 #1D7A39}
html.v2 .v2sp{flex:none;background:#E6F4E9;color:#1E7A3C;font-size:12.5px;font-weight:800;border-radius:999px;padding:4px 10px}
html.v2 .v2dn{flex:none;background:#E6F4E9;color:#1E7A3C;font-size:13px;font-weight:800;border-radius:999px;padding:5px 12px}
html.v2 .v2n{flex:none;width:38px;height:38px;border-radius:50%;background:#F6ECDA;color:#4E3A2A;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px}
html.v2 .v2wt{flex:none;background:#F3EEE6;color:#6E6453;font-size:13px;font-weight:700;border-radius:999px;padding:5px 12px}
html.v2 .v2ck2{flex:none;border:1.5px solid #B08A3E;background:#fff;color:#6B4A12;border-radius:999px;padding:5px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
html.v2 .v2heroA{position:relative;display:flex;align-items:center;gap:12px;padding:16px 16px 16px 112px;min-height:168px;border-radius:20px;border:2.5px solid #E0B44A;background:linear-gradient(135deg,#FFF6DC,#FFFCF3 60%);box-shadow:0 6px 18px rgba(176,138,62,.22);overflow:hidden}
html.v2 .v2corner{position:absolute;left:0;top:0;bottom:0;width:104px;background:linear-gradient(160deg,#7A2E5E,#5A2147);clip-path:polygon(0 0,100% 0,62% 100%,0 100%)}
html.v2 .v2disc{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:72px;height:72px;border-radius:50%;background:#6B2A55;border:3px solid #F3D9A0;box-shadow:0 0 0 4px #fff;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;line-height:1}
html.v2 .v2disc small{font-size:11px;font-weight:800;letter-spacing:.06em}html.v2 .v2disc b{font-size:28px;font-weight:800;color:#fff}
html.v2 .v2hm{flex:1;min-width:0}
html.v2 .v2tagA{display:inline-block;background:#FBE7B5;color:#7A3A00;font-size:13px;font-weight:800;border-radius:999px;padding:4px 12px;margin-bottom:6px}
html.v2 .v2ttl{display:block;font-size:22px;line-height:1.25;color:#2B1B30}html.v2 .v2sub{display:block;font-style:normal;font-size:13px;color:#6E6453;margin:3px 0 10px}
html.v2 .v2heroA .v2go{background:linear-gradient(180deg,#7E2E63,#5E2149);border:2px solid #E0B44A;box-shadow:0 4px 0 #B08A3E;font-size:19px;padding:11px 18px}
html.v2 .v2artA{flex:none;width:120px;max-height:110px;object-fit:contain;align-self:center}
/* 오늘의 학습 앱: 정사각 4칸 · 색 둥근 사각 아이콘 · 이번 주 n번 */
html.v2-a.stamp-on .stu.un.nv .right .grid.v2today{grid-template-columns:repeat(4,minmax(0,1fr))!important}
html.v2-a #v2Today .tile,html.v2-a.stamp-on.in .stu.un.nv .right #v2Today .tile{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center!important;gap:6px!important;padding:16px 8px 14px!important;min-height:170px!important;background:#FFFCF6!important;border:1.5px solid #EADFCB!important;border-radius:20px!important}
html.v2-a #v2Today .tile::after{display:none!important}
html.v2-a #v2Today .tile.v2now{border:2.5px solid #E0B44A!important;background:#FFF6DC!important}html.v2-a #v2Today .tile.v2now::before{display:none!important}
html.v2-a #v2Today .tile .stamp{width:78px!important;height:78px!important;border-radius:22px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 80%,#fff),var(--c) 55%,color-mix(in srgb,var(--c) 80%,#000));box-shadow:0 4px 0 color-mix(in srgb,var(--c) 70%,#000)}
html.v2-a #v2Today .tile .stamp svg{color:#fff!important}html.v2-a #v2Today .tile .stamp .ring,html.v2-a #v2Today .tile .stamp .ring2{display:none}
html.v2-a #v2Today .tile .nm,html.v2-a.stamp-on.in .stu.un.nv .right #v2Today .tile .nm{display:block!important;width:100%!important;font-size:16.5px!important;text-align:center!important;align-self:center!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.v2-a #v2Today .tile .nt{display:none!important}
html.v2-a #v2Today .tile .uses{display:inline-block!important;background:#F3E6EE;color:#6B2A55;font-size:12.5px;font-weight:800;border-radius:999px;padding:4px 12px}
html.v2-a #v2Today .tile.v2now .uses{background:#FBE7B5;color:#7A3A00}
html.v2-a #v2Today .tile .uses i{display:none}html.v2-a #v2Today .tile .uses:not(.u0)::before{content:'이번 주 '}
/* 나의 성장 기록: 가로 카드 2×2 (그림 왼쪽 · 숫자 오른쪽) */
html.v2-a.in.todo-on .stu.un.nv .nv-sites #nvStats:not([hidden]){grid-template-columns:repeat(2,minmax(0,1fr))!important}
html.v2-a.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs{flex-direction:row!important;justify-content:flex-start!important;gap:14px!important;padding:12px 18px!important;text-align:left}
html.v2-a.in.todo-on .stu.un.nv .nv-sites #nvStats .nvs::before{width:64px!important;height:64px!important;flex:none}
html.v2-a.in.todo-on .stu.un.nv .nv-sites #nvStats .nvv{font-size:34px!important}
/* 12-16 원장님: 오른쪽 '오늘의 학습 앱' · 미션 숫자 뺌 → 왼쪽 학습 경로를 넓게, 오른쪽은 좁은 성장 기록 */
html.v2-a.in .stu.un.nv{grid-template-columns:minmax(0,1fr) 300px!important}
html.v2-a .stu.un.nv #v2Today,html.v2-a .stu.un.nv #v2H{display:none!important}
html.v2-a .stu.un.nv #v2Grow{margin-top:0!important;white-space:nowrap}
html.v2-a .v2aps{flex:none;display:flex;gap:6px}
html.v2-a .v2aps button{border:1.5px solid #CDAFC1;background:#FAF1F6;color:#5E2149;border-radius:999px;padding:7px 13px;font:inherit;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer}
html.v2-a.in .stu.un.nv #v2Grow small{display:none!important}
html.v2-a #v2GrowA .g1,html.v2-a #v2GrowA .g2{flex:1;flex-direction:column;justify-content:center;gap:10px;padding:14px;text-align:center}
html.v2-a #v2GrowA .gp{width:112px;margin:0;clip-path:polygon(0 0,100% 0,100% 92%,58% 92%,58% 100%,0 100%)}html.v2-a #v2GrowA .gim{width:92px;height:92px}
html.v2-a #v2GrowA .gv b{font-size:38px}html.v2-a #v2GrowA .gv>small{font-size:16px;font-weight:700}
@media (max-width:1100px){html.v2-a.in .stu.un.nv{grid-template-columns:minmax(0,1fr) 240px!important}html.v2-a #v2GrowA .gp{width:80px}html.v2-a #v2GrowA .gim{width:68px;height:68px}html.v2-a .v2aps button{padding:6px 10px;font-size:13px}}
@media (max-height:700px){html.v2-a #v2GrowA .g1,html.v2-a #v2GrowA .g2{gap:4px;padding:8px}html.v2-a #v2GrowA .gp{width:58px}html.v2-a #v2GrowA .gim{width:56px;height:56px}html.v2-a #v2GrowA .gv b{font-size:30px}}
html.v2-a #meter{display:none!important}
/* 2026-12-18 원장님 '새 버전 헤더 디자인과 화면 안정성' — 위 띠는 늘 한 줄 · 같은 높이(84px, 좁은 화면 72px)
   이름이 길거나 QR 단추가 있거나 화면이 좁아도 띠가 2~4줄로 늘어나 아래 화면을 밀던 것(110→239px)을 막음 */
html.v2-a.in .stu.un.nv #sbar{flex-wrap:nowrap!important;height:84px!important;min-height:84px!important;max-height:84px!important;overflow:hidden!important;align-items:center!important;gap:10px!important;box-sizing:border-box}
html.v2-a.in .stu.un.nv #sbar>*{flex:none!important;margin-top:0!important;margin-bottom:0!important}
html.v2-a.in .stu.un.nv #sbar>.me{flex:1 1 auto!important;min-width:0!important;max-width:280px;display:flex!important;flex-direction:column;justify-content:center}
html.v2-a.in .stu.un.nv #sbar .me b,html.v2-a.in .stu.un.nv #sbar .me small{display:block;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;max-width:100%}
html.v2-a.in .stu.un.nv #sbar .me b{font-size:19px!important}
html.v2-a.in .stu.un.nv #sbar .v2brand{white-space:nowrap}
html.v2-a.in .stu.un.nv #sbar .clock{margin-left:auto!important;display:grid!important;grid-template-columns:auto auto;grid-template-rows:auto auto auto;column-gap:10px;align-items:center;text-align:right;line-height:1.1}
html.v2-a.in .stu.un.nv #sbar .clock>b{grid-row:1/4;grid-column:1;font-size:36px!important;line-height:1}
html.v2-a.in .stu.un.nv #sbar .clock>#dt{grid-row:1;grid-column:2;font-size:13px;white-space:nowrap;margin:0}
html.v2-a.in .stu.un.nv #sbar .clock>.bat{grid-row:2;grid-column:2;justify-self:end;margin:2px 0 0!important;padding:2px 9px!important;font-size:12px!important;white-space:nowrap}
html.v2-a.in .stu.un.nv #sbar .clock>.dev{grid-row:3;grid-column:2;font-size:11px!important;margin:2px 0 0!important;max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8}
html.in .toast{bottom:96px!important;z-index:95}   /* 알림이 아래 탭(학습여권 단추)을 가리지 않게 */
@media (max-width:1240px){html.v2-a.in .stu.un.nv #sbar .v2brand i{display:none!important}}
@media (max-width:1100px){html.v2-a.in .stu.un.nv #sbar{height:72px!important;min-height:72px!important;max-height:72px!important;gap:8px!important}
  html.v2-a.in .stu.un.nv #sbar .v2brand b{font-size:24px!important}html.v2-a.in .stu.un.nv #sbar .v2brand img{width:38px!important;height:38px!important}
  html.v2-a.in .stu.un.nv #sbar .me b{font-size:17px!important}html.v2-a.in .stu.un.nv #sbar .v2ico{width:36px!important;height:36px!important}
  html.v2-a.in .stu.un.nv #sbar .clock>b{font-size:30px!important}html.v2-a.in .stu.un.nv #sbar .clock>.dev{max-width:150px}}
@media (max-width:1000px){html.v2-a.in .stu.un.nv #sbar .v2live{font-size:0!important;padding:8px!important;gap:0!important}html.v2-a.in .stu.un.nv #sbar .clock>.dev{display:none!important}}

</style></head><body>
${body}
<div class="toast" id="toast"></div>
<script>
(function(){
  var CFG=${jsJson(CFG)};
  var $=function(id){return document.getElementById(id);};
  var H=document.documentElement;if(/[?&]ic=line/.test(location.search))H.classList.add('lineic-on');var stm=/[?&]ic=(stamp[AB]|art)/.exec(location.search),sv=stm?stm[1]:'stampA';if(sv!=='art')H.classList.add('stamp-on','stamp-'+sv.slice(-1));
  var W=['일','월','화','수','목','금','토'];
  function two(n){return (n<10?'0':'')+n;}
  function tick(){var d=new Date();$('hm').textContent=two(d.getHours())+':'+two(d.getMinutes());$('dt').textContent=(d.getMonth()+1)+'월 '+d.getDate()+'일 ('+W[d.getDay()]+')';}
  tick();setInterval(tick,15000);
  // 배터리 — 잠금 모드에서는 위 상태줄에 배터리가 안 보여 시계 밑에 직접 표시 (2026-11-10 원장님)
  (function(){var el=$('bat');if(!el)return;var warned=0;
    function show(b){var p=Math.round(b.level*100),c=b.charging;el.hidden=false;
      el.className='bat'+(c?' chg':p<=20?' low':p<=40?' mid':'');
      el.textContent=(c?'⚡ 충전 중 ':'🔋 ')+p+'%';
      if(!c&&p<=15&&!warned){warned=1;toast('배터리가 '+p+'% 남았어요 — 충전기를 꽂아 주세요 · Please charge');}
      if(c||p>15)warned=0;}
    try{if(navigator.getBattery)navigator.getBattery().then(function(b){show(b);['levelchange','chargingchange'].forEach(function(e){b.addEventListener(e,function(){show(b);});});}).catch(function(){});}catch(e){}
  })();
  var tt;function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on');},3500);}
  window.UTabMsg=toast;
  function esc(v){return String(v==null?'':v).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;');}
  /* 2026-12-04 또렷(ttr*)은 전용 저장 서버 ttoryeot — 학생 태블릿 1분마다 열림 확인이 학원 서버를 거치지 않게 */
  function post(o){return Promise.race([fetch(/^ttr/.test(o&&o.action||'')?'https://ttoryeot.uniqueulsan.workers.dev/api':CFG.exec,{method:'POST',body:JSON.stringify(o)}).then(function(r){return r.json();}),new Promise(function(_,no){setTimeout(function(){no(new Error('timeout'));},20000);})]);}   // 2026-11-24 느린 응답에 '확인 중…' 멈춤 방지
  function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
  function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  var N=window.UTab||null;
  /* 2026-11-10 원장님: 타이머·스톱워치 — 앱(1.0.x 이후)이면 다른 앱 위에 떠 있는 창(TimerFloat), 아니면 이 화면 안 창 */
  (function(){
    var tm={mode:'timer',set:300000,left:300000,end:0,acc:0,st:0,ring:0},iv=0,box=null,au=null;
    function f2(n){return (n<10?'0':'')+n;}
    function fmt(ms,t){var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=s%60;return (h?h+':'+f2(m):f2(m))+':'+f2(x)+(t?'.'+Math.floor(ms/100)%10:'');}
    function beep(){try{au=au||new (window.AudioContext||window.webkitAudioContext)();var n=0;(function b(){if(!tm.ring||n++>40)return;var o=au.createOscillator(),g=au.createGain();o.frequency.value=880;o.connect(g);g.connect(au.destination);g.gain.value=.25;o.start();o.stop(au.currentTime+.35);setTimeout(b,700);})();}catch(e){}}
    function draw(){if(!box)return;var now=Date.now(),L=tm.ring?0:tm.end?Math.max(0,tm.end-now+999):tm.left,W=tm.acc+(tm.st?now-tm.st:0);
      if(tm.end&&now>=tm.end){tm.end=0;tm.left=0;tm.ring=1;beep();setTimeout(function(){tm.ring=0;draw();},30000);}
      box.querySelector('.tmT').classList.toggle('on',tm.mode==='timer');box.querySelector('.tmW').classList.toggle('on',tm.mode==='watch');
      box.querySelector('.tmP').style.display=tm.mode==='timer'?'':'none';
      var d=box.querySelector('.tmD');d.textContent=tm.mode==='timer'?(tm.ring?'⏰ 끝! Time’s up':fmt(L)):fmt(W,1);d.classList.toggle('red',tm.mode==='timer'&&(tm.ring||(tm.end&&L<=10000)));
      var run=tm.mode==='timer'?!!tm.end:!!tm.st,b=box.querySelector('.tmS');b.textContent=tm.ring&&tm.mode==='timer'?'🔕 알람 끄기':run?'⏸ 멈춤':'▶ 시작';b.className='tmS'+(run?' pause':tm.ring?' stop':'');}
    function loop(){clearInterval(iv);iv=setInterval(draw,100);}
    function web(){if(!box){box=document.createElement('div');box.className='tmbox';box.innerHTML='<div class="tmH"><b>⏱ 타이머 · Timer</b><button class="tmX" type="button">✕</button></div><div class="tmTabs"><button class="tmT" type="button">⏲ 타이머</button><button class="tmW" type="button">⏱ 스톱워치</button></div><div class="tmD"></div><div class="tmP"><div>'+[1,3,5,10,15].map(function(m){return '<button type="button" data-m="'+m+'">'+m+'분</button>';}).join('')+'</div><div><button type="button" data-a="-60">− 1분</button><button type="button" data-a="60">+ 1분</button><button type="button" data-a="10">+ 10초</button></div></div><div class="tmC"><button class="tmS" type="button"></button><button class="tmR" type="button">↺ 다시</button></div>';document.body.appendChild(box);
        box.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;var now=Date.now();
          if(t.classList.contains('tmX')){box.classList.remove('on');return;}
          if(t.classList.contains('tmT'))tm.mode='timer';else if(t.classList.contains('tmW'))tm.mode='watch';
          else if(t.dataset.m){tm.ring=0;tm.mode='timer';tm.set=tm.left=+t.dataset.m*60000;tm.end=0;}
          else if(t.dataset.a){tm.mode='timer';var a=+t.dataset.a*1000;if(tm.end){if(tm.end-now+a>1000)tm.end+=a;}else{tm.left=Math.min(10800000,Math.max(10000,tm.left+a));tm.set=tm.left;}}
          else if(t.classList.contains('tmS')){if(tm.mode==='timer'){if(tm.ring){tm.ring=0;tm.left=tm.set;}else if(tm.end){tm.left=Math.max(0,tm.end-now);tm.end=0;}else{if(tm.left<=0)tm.left=tm.set;tm.end=now+tm.left;}}else{if(tm.st){tm.acc+=now-tm.st;tm.st=0;}else tm.st=now;}}
          else if(t.classList.contains('tmR')){if(tm.mode==='timer'){tm.ring=0;tm.end=0;tm.left=tm.set;}else{tm.st=0;tm.acc=0;}}
          draw();});}
      box.classList.add('on');draw();loop();}
    document.addEventListener('click',function(e){var b=e.target.closest('[data-timer]');if(!b)return;e.preventDefault();e.stopPropagation();
      if(N&&N.timer){var ok=false;try{ok=N.timer();}catch(x){}if(ok)return;toast('다른 앱 위 타이머는 「떠 있는 단추 켜기」가 필요해요 — 지금은 이 화면 안에서 열어요');}
      web();},true);
  })();
  /* 2026-11-10 리서치 수업 — 선생님이 검색을 열면 학생 화면 위에 「🔍 구글 검색」 띠 (남은 분) */
  (function(){if(!N||!N.researchLeft||document.querySelector('.tch'))return;
    var bar=document.createElement('button');bar.type='button';bar.className='srbar';bar.hidden=true;document.body.appendChild(bar);
    function p(){var l=0;try{l=+N.researchLeft()||0;}catch(e){}bar.hidden=!(l>0);if(l>0)bar.innerHTML='🔍 구글 검색 열기 · Search <small>'+Math.ceil(l/60000)+'분 남음</small>';}
    bar.addEventListener('click',function(){N.openWeb('https://www.google.com/');});
    p();setInterval(p,5000);window.addEventListener('focus',p);
  })();
  /* 2026-11-12 🧠 또렷 — 선생님이 열면 학생 화면(유니크·엠베스트 각각) 아래쪽에 「🧠 또렷 시작」 띠 (남은 분). 누르면 또렷 타일과 같음 (내 이름으로 열림) */
  (function(){if((CFG.acad!=='unique'&&CFG.acad!=='mbest')||document.querySelector('.tch'))return;
    var bar=document.createElement('button');bar.type='button';bar.className='srbar ttrbar';bar.hidden=true;document.body.appendChild(bar);
    var s=null;function p(){var l=s?s.until-s.now-(Date.now()-s.at):0;bar.hidden=!(l>0);if(l>0)bar.innerHTML='🧠 또렷 시작 · Start <small>'+Math.ceil(l/60000)+'분 남음</small>';}
    function load(){post({action:'ttrGet',학원:CFG.acad}).then(function(r){if(r&&r.ok){r.at=Date.now();s=r;p();}}).catch(function(){});}
    bar.addEventListener('click',function(){var t=document.querySelector('a.tile[data-log="또렷"]');if(t)t.click();});
    load();setInterval(load,60000);setInterval(p,5000);window.addEventListener('focus',load);
  })();
  /* 2026-12-24 원장님: 하루국어는 하루국어 학생에게만 선명하게, 나머지는 연하게 → 선생님이 수업 중에 열면(ttab 📖) 그동안 모두 선명.
     답을 못 받으면 이 태블릿이 마지막으로 안 상태, 그것도 없으면 평소처럼 — 들어가는 문은 하루 서버가 한 번 더 확인 */
  (function(){var tl=document.querySelector('a.tile[data-log="하루국어"]');if(!tl||document.querySelector('.tch'))return;
    var K='utab_kor',S=null,busy='',nt=tl.querySelector('.nt'),nt0=nt?nt.textContent:'',lab=tl.querySelector('.nm'),lab0=lab.innerHTML;
    var k=(/[?&]k=([^&]+)/.exec(tl.getAttribute('href'))||[])[1]||'',b=document.createElement('span');b.className='hkb';b.hidden=true;tl.appendChild(b);
    function who(){var m=lsGet('utab_me_'+CFG.scr);return m&&m.uid?m:null;}
    function paint(){var m=who(),s=S&&m&&S.uid===m.uid?S:null;if(m&&!s){var c=lsGet(K)||{};if(c[m.uid]!=null)s={uid:m.uid,mine:c[m.uid],left:0,at:0};}
      var l=s&&s.left?s.left-(Date.now()-s.at):0,on=!s||s.mine||l>0,mine=!!(s&&s.mine);
      tl.classList.toggle('hk-off',!!m&&!on);tl.classList.toggle('hk-mine',!!m&&mine);
      b.hidden=!m||!s||mine;b.textContent=l>0?'⏱ '+Math.ceil(l/60000)+'분':'🌱';b.classList.toggle('t',l>0);
      lab.innerHTML=m&&mine?'<small class="hkn">'+esc(m.name)+'의</small>'+lab0:lab0;
      if(nt)nt.textContent=m&&!on?'선생님과 함께 시작해요':nt0;}
    function load(){var m=who();if(!m){paint();return;}if(document.hidden||busy===m.uid)return;busy=m.uid;
      var dv='';try{dv=N?JSON.parse(N.info()).name||'':'';}catch(e){}
      fetch('https://haru.uniqueulsan.workers.dev/api/kor/self/state',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({k:k,uid:m.uid,name:m.name,academy:CFG.acad,dev:dv})}).then(function(r){return r.json();}).then(function(r){busy='';
        if(!r||!r.ok)return;S={uid:m.uid,mine:!!r.mine,left:r.until?r.until-r.now:0,at:Date.now()};
        var c=lsGet(K)||{},ks=Object.keys(c);if(ks.length>60)c={};c[m.uid]=!!r.mine;lsSet(K,c);paint();}).catch(function(){busy='';paint();});}
    window.UTabKor=load;var last='';
    setInterval(function(){var m=who(),u=m?m.uid:'';if(u!==last){last=u;paint();load();}},700);
    setInterval(load,60000);setInterval(paint,5000);window.addEventListener('focus',load);paint();
  })();
  if(!N&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});
  var info={};if(N){H.classList.add('native');try{info=JSON.parse(N.info());}catch(e){}}
  /* 2026-11-15 원장님: 개인 태블릿 — 집에서 부모님이 학부모 PIN 으로 30분·1시간·2시간 다른 앱을 쓰게. 시간이 끝나면 앱이 저절로 다시 잠금 (APK 의 parentUnlock) */
  (function(){
    var b=$('parBtn');if(!b||!N||typeof N.parentUnlock!=='function')return;
    var box=$('parBox'),mins=60,buf='',iv=0;
    function has(){try{return !!N.hasParentPin();}catch(e){return false;}}
    function left(){try{return Number(N.parentLeft())||0;}catch(e){return 0;}}
    function fmt(ms){var m=Math.ceil(ms/60000);return m>=60?Math.floor(m/60)+'시간'+(m%60?' '+m%60+'분':''):m+'분';}
    function paint(){
      b.hidden=!has();var L=left();
      b.textContent=L>0?'👪 부모님 시간 · '+fmt(L)+' 남음':'👪 부모님 · Parents';
      $('parAsk').hidden=L>0;$('parOn').hidden=!(L>0);if(L>0)$('parLeft').textContent=fmt(L);
    }
    window.UTabParent=paint;
    function dots(){[].forEach.call(document.querySelectorAll('#parDots i'),function(d,i){d.classList.toggle('f',i<buf.length);});}
    $('parPad').innerHTML=[1,2,3,4,5,6,7,8,9].map(function(n){return '<button type="button" data-n="'+n+'">'+n+'</button>';}).join('')+'<button type="button" class="s" data-n="c">지우기</button><button type="button" data-n="0">0</button><button type="button" class="s" data-n="b">⌫</button>';
    $('parPad').onclick=function(e){
      var k=e.target.closest('button[data-n]');if(!k)return;var n=k.dataset.n;
      if(n==='c')buf='';else if(n==='b')buf=buf.slice(0,-1);else if(buf.length<4)buf+=n;
      dots();$('parErr').textContent='';if(buf.length<4)return;
      var rst=!$('parRstBox').hidden;
      if(rst&&$('parRstTx').value.trim()!=='초기화'){buf='';dots();$('parErr').textContent='아래 칸에 「초기화」라고 먼저 써 주세요';return;}
      if(rst&&typeof N.parentReset!=='function'){buf='';dots();$('parErr').textContent='앱 업데이트 뒤에 할 수 있어요';return;}
      var r=String(rst?N.parentReset(buf):N.parentUnlock(buf,mins));buf='';dots();
      if(rst&&r==='ok'){$('parErr').textContent='초기화를 시작해요… 태블릿이 다시 켜질 때까지 기다려 주세요';return;}
      if(r==='ok'){info.maint=true;setTimeout(paint,400);return;}
      $('parErr').textContent=r==='weak'?'이 태블릿은 잠금 약함 설치라 부모님 시간이 필요 없어요':r==='none'?'학부모 PIN 이 아직 없어요 · 학원에 말씀해 주세요':/^locked/.test(r)?'여러 번 틀려서 '+r.split(':')[1]+'분 뒤에 다시 넣어 주세요':'PIN 이 맞지 않아요 (남은 기회 '+r.split(':')[1]+'번)';
    };
    [].forEach.call(document.querySelectorAll('[data-pm]'),function(x){x.onclick=function(){mins=+x.dataset.pm;[].forEach.call(document.querySelectorAll('[data-pm]'),function(y){y.classList.toggle('on',y===x);});};});
    b.onclick=function(){buf='';dots();$('parErr').textContent='';$('parRstBox').hidden=true;$('parRstTx').value='';box.classList.remove('rst');paint();box.classList.add('on');};
    $('parRst').onclick=function(){var h=$('parRstBox').hidden;$('parRstBox').hidden=!h;box.classList.toggle('rst',h);$('parAsk').hidden=false;$('parOn').hidden=true;buf='';dots();$('parErr').textContent='';if(h)$('parRstTx').focus();else paint();};
    $('parNo').onclick=function(){box.classList.remove('on');};
    $('parLock').onclick=function(){N.parentLock();info.maint=false;box.classList.remove('on');setTimeout(paint,400);toast('다시 잠갔어요');};
    $('parApps').onclick=function(){box.classList.remove('on');showApps(false,true);};
    paint();iv=setInterval(paint,30000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)paint();});
  })();
  /* 2026-11-15 원장님: 첫 화면에 태블릿 이름 · 런처 버전 · 플레이스토어 학원 계정 표시 */
  /* 2026-11-16 원장님: IXL 8.2.3 은 문제없고 그 뒤 새 버전은 랙·스크롤·와이파이 오류 → 2관부터 업데이트 막기 */
  var IXL_OK='8.2.3';
  function ixlNew(v){var a=String(v||'').split('.'),b=IXL_OK.split('.');if(!parseInt(a[0],10))return false;for(var i=0;i<3;i++){var x=parseInt(a[i]||0,10)||0,y=+b[i]||0;if(x!==y)return x>y;}return false;}
  function ixlTxt(v){return v?'IXL '+v+(ixlNew(v)?' ⚠':''):'';}
  function acctTxt(v){return v==='yes'?'스토어 ✓':v==='no'?'스토어 ✗':v==='perm'||v==='err'?'스토어 ?':'';}
  function paintDev(){[].forEach.call(document.querySelectorAll('.dev'),function(d){
    var a=acctTxt(info.gacct),t=[info.name||(N?'이름 없음':''),info.version?'v'+info.version:'',a,ixlTxt(info.ixl)].filter(Boolean);
    d.textContent=t.join(' · ');d.classList.toggle('bad',info.gacct==='no'||info.gacct==='perm'||ixlNew(info.ixl));});}
  paintDev();
  /* 2026-11-10 태블릿 번호 겹침 — 서버 '태블릿_목록' 에 이 기기(did)를 알림. 학생 화면 6시간마다 · 선생님 화면은 열 때마다 */
  function devMeta(){return {action:'tabDevCheck',did:info.did||'',이름:info.name||'',학원:info.acad||'',앱:'런처',모델:info.model||'',안드로이드:info.android||'',버전:info.version||'',계정:info.gacct||'',IXL:info.ixl===undefined?undefined:(info.ixl||'없음')};}
  window.UTabDevDup=[];
  /* 버전·계정 상태가 바뀌면 6시간을 기다리지 않고 바로 알림 (2026-11-15) */
  function devPing(force){if(!N||!info.name||!info.did)return;var PK='utab_devping',SK='utab_devsig',last=0,sig0='',tch=!!document.querySelector('.tch'),sig=[info.name,info.version,info.gacct||'',info.ixl||''].join('|');
    try{last=+localStorage.getItem(PK)||0;sig0=localStorage.getItem(SK)||'';}catch(e){}
    if(!force&&!tch&&sig===sig0&&Date.now()-last<216e5)return;
    var m=devMeta();m.설정=false;
    post(m).then(function(r){if(!r||!r.ok)return;try{localStorage.setItem(PK,String(Date.now()));localStorage.setItem(SK,sig);}catch(e){}window.UTabDevDup=r.dup||[];if(window.UTabDevDupPaint)window.UTabDevDupPaint();}).catch(function(){});
  }
  devPing(false);
  window.UTabAcct=function(v){info.gacct=v;paintDev();if(window.UTabDevDupPaint)window.UTabDevDupPaint();devPing(true);
    toast(v==='yes'?'플레이스토어 학원 계정이 로그인돼 있어요':v==='no'?'학원 계정이 없어요 · 관리 모드 → 플레이스토어에서 로그인해 주세요':v==='perm'?'권한을 허락해야 확인할 수 있어요':'확인하지 못했어요');};

  /* ── 설치 앱 찾기 · 허용 목록 (태블릿 앱 안에서만) ── */
  var inst=[],allowPk=[],keepPk=[];
  function low(v){return String(v||'').toLowerCase().replace(/\\s+/g,'');}
  function findPkg(words){for(var j=0;j<words.length;j++){var w=String(words[j]),k;if(w.indexOf('pkg*')===0)continue;if(w.indexOf('pkg:')===0){for(k=0;k<inst.length;k++)if(inst[k].pkg===w.slice(4))return inst[k].pkg;}else if(w.indexOf('pkg~')===0){for(k=0;k<inst.length;k++)if(inst[k].pkg.indexOf(w.slice(4))>=0)return inst[k].pkg;}else{for(k=0;k<inst.length;k++)if(low(inst[k].label).indexOf(low(w))>=0)return inst[k].pkg;}}return '';}   // 2026-11-05 앞에 적은 것 먼저 — 본사 '메가스터디교육 런처'가 있으면 그것, 없으면 SE 수업 듣기 (2026-11-01 pkg: 지원)
  /* 2026-12-15 원장님: 엠베스트-11(SM-T583)에서 매일국어가 떴다가 바로 닫힘 — 앱도 크롬도 같음(2주 기록: 이 기종만 10번 중 7~8번).
     이 기종은 설정 hereOn 사이트를 앱·크롬 대신 런처 안 웹 화면으로 엶. 런처 앱 1.0.36 미만(setWebHere 없음)은 예전 그대로.
     pc(국어하다) = PC 이름 + 팝업이 필요한 사이트 → 그 기능이 든 런처 앱(setWebPc, 1.0.40부터)에서만 */
  function hereHit(on,pc){var m=low(info.model),nm=low(info.name);return !!(N&&N.setWebHere&&(!pc||N.setWebPc))&&!!(m||nm)&&(on||[]).some(function(w){w=low(w);return (m&&m.indexOf(w)>=0)||(nm&&nm===w);});}   // 2026-12-18 기종 글자 또는 태블릿 이름(예: 엠베스트-03 — 한 대만 먼저 시험)
  function scan(){
    if(!N)return 0;
    try{inst=JSON.parse(N.installedApps());}catch(e){inst=[];}
    [].forEach.call(document.querySelectorAll('[data-app]'),function(a){
      var p='';try{p=findPkg(JSON.parse(a.getAttribute('data-app')));}catch(e){}
      try{if(p&&a.dataset.hereOn&&hereHit(JSON.parse(a.dataset.hereOn),a.dataset.herePc))p='';}catch(e){}
      a.dataset.pkg=p;a.classList.toggle('has-app',!!p);
      if(a.dataset.onlyApp)a.style.display=p?'':'none';
    });
    /* 2026-12-13 원장님: 엠베스트-105 에서 본사 런처가 보였다가 바로 닫힘 → 허용 목록에 단추마다 '처음 찾은 앱 하나'만 들어가던 것을
       이름 단어마다 찾은 앱 모두로 (엠베스트 강의 = 본사 런처 + 본사 런처가 이어서 여는 SE 수업 듣기). 단추가 여는 앱(data-pkg)은 그대로 앞 단어 먼저 */
    /* 2026-12-18 원장님: 엠베스트-105 본사 강의 — 관리 모드에서 직접 열면 되고 런처에서는 안 됨 → 본사 런처가 이어서 여는 앱(영상 플레이어 등)이 잠금 허용 목록에 빠진 것.
       'pkg*글자' = 패키지 이름에 그 글자가 든 깔린 앱을 모두 허용(·로그인 지우기에서 제외). 단추가 여는 앱은 그대로 */
    function allPkg(w){var r=[];if(String(w).indexOf('pkg*')===0){var k=String(w).slice(4);for(var j=0;j<inst.length;j++)if(inst[j].pkg.indexOf(k)>=0)r.push(inst[j].pkg);}else{var p=findPkg([w]);if(p)r.push(p);}return r;}
    var pk=[];CFG.policy.apps.forEach(function(x){x.app.forEach(function(w){allPkg(w).forEach(function(p){if(pk.indexOf(p)<0)pk.push(p);});});});
    allowPk=pk;
    keepPk=[];(CFG.policy.keep||[]).forEach(function(ws){ws.forEach(function(w){allPkg(w).forEach(function(p){if(keepPk.indexOf(p)<0)keepPk.push(p);});});});
    try{N.setLists(JSON.stringify(pk),JSON.stringify(CFG.policy.sites));}catch(e){}
    if(N.setWebHere){try{N.setWebHere(JSON.stringify((CFG.policy.webHere||[]).concat((CFG.policy.hereOn||[]).filter(function(x){return hereHit(x.on,x.pc);}).map(function(x){return x.h;}))));}catch(e){}}   // 2026-11-25 IXL 웹 → 런처 안 웹 화면 (새 IXL 앱이 크롬 주소를 가로챔)
    if(N.setWebPc){try{N.setWebPc(JSON.stringify((CFG.policy.hereOn||[]).filter(function(x){return x.pc&&hereHit(x.on,1);}).map(function(x){return x.h;})));}catch(e){}}   // 2026-12-15 국어하다
    if(N.setAppLinks){var al=[];(CFG.policy.appLinks||[]).forEach(function(x){var p=findPkg(x.app);if(p)al.push({h:x.host,p:p});});try{N.setAppLinks(JSON.stringify(al));}catch(e){}}   // 2026-11-18 Class5 바로가기 → 앱
    return pk.length;
  }
  scan();
  /* 2026-11-10 원장님: 설치 앱 목록 — 이 태블릿에 깔린 앱 전부 · 런처에서 열리는 앱(허용) 표시 · 런처에 있는데 안 깔린 앱. 학생은 허용된 앱만 열 수 있음, 선생님은 패키지 이름까지 */
  function showApps(tch,par){
    if(!N){toast('학원 태블릿 앱 안에서만 볼 수 있어요');return;}
    scan();
    var box=$('instBox');
    if(!box){box=document.createElement('div');box.className='modal';box.id='instBox';
      box.innerHTML='<div class="sheet inst-sheet"><h3>이 태블릿의 앱 <small>Installed apps</small></h3><p class="instsum" id="instSum"></p><input id="instQ" type="search" autocomplete="off" placeholder="앱 이름 찾기 · Search"><div class="instl" id="instL"></div><div class="row"><button type="button" id="instNo">닫기 · Close</button></div></div>';
      document.body.appendChild(box);
      $('instNo').onclick=function(){box.classList.remove('on');};
      box.onclick=function(e){if(e.target===box){box.classList.remove('on');return;}var r=e.target.closest('[data-ipkg]');if(!r)return;
        var p=r.dataset.ipkg,ok=allowPk.indexOf(p)>=0||(box.dataset.tch==='1'&&info.maint)||(box.dataset.par==='1'&&N.parentLeft&&N.parentLeft()>0);
        if(!ok){toast(box.dataset.tch==='1'?'런처에 없는 앱이에요 — 관리 모드에서 열 수 있어요':'선생님이 허락한 앱만 열 수 있어요');return;}
        box.classList.remove('on');if(window.UTabAppLog)window.UTabAppLog(r.dataset.inm);N.openApp(p);};
      $('instQ').oninput=function(){paintL();};}
    box.dataset.tch=tch?'1':'';box.dataset.par=par?'1':'';
    function nameOf(p){for(var i=0;i<CFG.policy.apps.length;i++)if(findPkg(CFG.policy.apps[i].app)===p)return CFG.policy.apps[i].name;return '';}
    function paintL(){
      var q=low($('instQ').value),list=inst.slice().sort(function(a,b){var x=allowPk.indexOf(a.pkg)>=0,y=allowPk.indexOf(b.pkg)>=0;if(x!==y)return x?-1:1;return String(a.label).localeCompare(String(b.label),'ko');});
      var h='';list.forEach(function(a){
        if(q&&low(a.label).indexOf(q)<0&&low(a.pkg).indexOf(q)<0)return;
        var on=allowPk.indexOf(a.pkg)>=0,nm=on?nameOf(a.pkg):'';
        h+='<button type="button" class="irow'+(on?' on':'')+'" data-ipkg="'+esc(a.pkg)+'" data-inm="'+esc(nm||a.label)+'"><b>'+esc(a.label)+'</b>'+(nm&&low(nm)!==low(a.label)?'<small>런처: '+esc(nm)+'</small>':'')+(a.pkg==='com.ixl.ixlmath'&&info.ixl?'<small class="ixv'+(ixlNew(info.ixl)?' new':'')+'">버전 '+esc(info.ixl)+(ixlNew(info.ixl)?' ⚠ 새 버전 (8.2.3 권장)':' ✓')+'</small>':'')+(tch?'<small class="pk">'+esc(a.pkg)+'</small>':'')+'<span class="tag">'+(on||par?'열기 ▶':'잠김')+'</span></button>';});
      var miss=CFG.policy.apps.filter(function(x){return !findPkg(x.app);}).map(function(x){return x.name;}).filter(function(n,i,a){return a.indexOf(n)===i;});
      if(miss.length&&!q)h+='<p class="imiss"><b>런처에 있지만 이 태블릿에 없는 앱</b> · '+miss.map(esc).join(' · ')+(tch?'<br><small>관리 모드 → 플레이스토어(또는 APK)로 설치하면 런처가 이름으로 찾아요.</small>':'')+'</p>';
      $('instL').innerHTML=h||'<p class="imiss">찾는 앱이 없어요</p>';
      $('instSum').textContent='설치된 앱 '+inst.length+'개 · 런처에서 열리는 앱 '+list.filter(function(a){return allowPk.indexOf(a.pkg)>=0;}).length+'개'+(info.ixl!==undefined?' · IXL 앱 '+(info.ixl?info.ixl+(ixlNew(info.ixl)?' ⚠ 새 버전':' ✓'):'없음'):'');
    }
    $('instQ').value='';paintL();box.classList.add('on');
  }
  var hid=0,idle=Date.now();function touch(){idle=Date.now();}
  ['touchstart','click','keydown','scroll'].forEach(function(t){addEventListener(t,touch,{passive:true});});
  document.addEventListener('visibilitychange',function(){if(document.hidden)hid=Date.now();else{if(hid&&Date.now()-hid>600000)scrollTo(0,0);touch();}});

  if(CFG.role==='student')student();else teacher();

  /* ═════ 학생: ① 이름+비밀번호로 시작 → ② (유니크) 학습여권 도장 먼저 → 학습 사이트 · 앱 연 기록 → ③ 수업 끝 정리 체크 ═════ */
  function student(){
    var KEY='utab_me_'+CFG.scr, RKEY='utab_recent_'+CFG.scr, GK='tab_gate_v1';
    var OTHER=CFG.acad==='mbest'?'unique':'mbest';
    var me=lsGet(KEY), roster=null, picked=null, buf='', opened={}, gate=$('gate');
    if(N&&!info.name)H.classList.add('need-setup');
    window.UTabResume=function(){scan();if(me&&gate)load();if(me)post({action:'tabResume',t:me.t,기기:info.name||'',화면:CFG.scr}).catch(function(){});};   /* 2026-11-26 📡 지금 수업 관제 — 런처로 돌아옴 (reg/LIVE_Functions.gs) */
    window.UTabHome=function(){scrollTo(0,0);};
    window.UTabQr=function(u){log('QR',String(u||'').slice(0,60));};
    window.UTabAppLog=function(n){log('앱',n,'설치 앱 목록');};
    /* 2026-11-10 첫 화면 학원 고르기 — 누르면 그 학원 런처로 (이 태블릿 기본 학원이 아니면 3분 비어 있을 때 기본으로 돌아옴) */
    if($('acSw'))$('acSw').onclick=function(e){var b=e.target.closest('button[data-to]');if(!b||b.dataset.to===CFG.acad)return;toast((b.dataset.to==='mbest'?'엠베스트':'유니크')+' 화면으로 바꿀게요 · Switching');location.href=CFG.start[b.dataset.to]+(N?'?native=1':'');};
    if($('instBtn'))$('instBtn').onclick=function(){showApps(false);};
    /* 2026-12-11 원장님 "유승언·황세빈은 그래머짐, 김유준은 유니크스테이션인데 관제에 런처 화면으로 나온다"
       학습 사이트(스테이션·그래머짐 등 pass 앱)는 런처와 같은 화면에서 주소를 바꿔 열림 → 화면이 바뀌면서 보내던 기록이 끊겨 '웹' 줄이 빠졌음
       → keepalive 로 보내고(화면이 바뀌어도 끝까지 감), 같은 화면에서 여는 타일은 기록이 닿을 때까지(최대 1.2초) 기다렸다가 열기 */
    function log(kind,app,note){if(!me)return Promise.resolve();var b=JSON.stringify({action:'tabLog',t:me.t,종류:kind,앱:app||'',기기:info.name||'',화면:CFG.scr,비고:note||''});
      var p;try{p=fetch(CFG.exec,{method:'POST',body:b,keepalive:true});}catch(eK){p=fetch(CFG.exec,{method:'POST',body:b});}
      return p.then(function(){},function(){});}
    /* 2026-12-11 같은 화면에서 연 학습 사이트에서 런처로 돌아오면(화면이 새로 열림) '복귀'를 알림 — 앱 전환(onResume) 때와 같게. 서버는 그 아이가 '앱' 상태일 때만 줄을 남김 */
    if(me&&me.t&&me.last&&me.last.n&&!me.last.pkg&&!me.last.web&&Date.now()-(+me.last.t||0)>5000)setTimeout(function(){if(me)post({action:'tabResume',t:me.t,기기:info.name||'',화면:CFG.scr}).catch(function(){});},1500);
    function hm(){var d=new Date();return two(d.getHours())+':'+two(d.getMinutes());}
    function day(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}

    /* 학습여권 먼저 (data-gate) — 학생마다 · 오늘만. 서버에 오늘 도장이 있으면 저절로 열림 */
    function gl(){var g=lsGet(GK)||{};return me&&g.d===day()&&g.uid===me.uid?g:{};}
    function gs(g){g.d=day();g.uid=me?me.uid:'';lsSet(GK,g);}
    /* 2026-11-04 원장님: "여권도장을 재확인하거나 취소 — 잘못 선택했을 때 되돌릴 수가 없었다"
       ST = 서버가 알려 준 오늘 도장 목록(tabStudent 도장목록) · 출석 완료 칸에 도장마다 [↩ 취소](두 번 눌러야) · [🔄 다시 확인]
       "도장 찍었어요"는 먼저 서버에서 확인 → 안 보이면 [다시 확인] / [그래도 찍었어요] · 스스로 누른 완료는 [되돌리기] */
    var ST=null,chk=0,armK='',armT=0;
    function stOf(){return ST&&me&&ST.uid===me.uid?ST.list:null;}
    function paintGate(){try{if(typeof nvPaint==='function')nvPaint();}catch(eN){}
      if(!gate)return;
      if(!me){gate.hidden=true;H.classList.remove('locked');return;}
      var g=gl(),ok=!!g.ok,L=stOf();H.classList.toggle('locked',!ok&&!!CFG.gateLock);gate.hidden=false;
      gate.className='gate'+(ok?' done':g.open==2?' ask two':g.open?' ask':'');
      if(ok){
        var h='<b>✓ 출석 완료 '+esc(g.at||'')+'</b><small>Checked in · 이제 학습 사이트가 열려요</small>';
        if(L&&L.length)h+='<div class="gst"><small>오늘 찍은 도장 · Today’s stamps</small>'+L.map(function(x){return '<span class="gsi"><i>🎫 '+esc(x.앱)+'</i><em>'+esc(x.시각||'')+(x.장소==='학원'?' 🏫':x.장소==='집'?' 🏠':'')+(x.값?' · '+esc(x.값):'')+'</em><button type="button" class="gx'+(armK===x.k?' arm':'')+'" data-gx="'+esc(x.k)+'">'+(armK===x.k?'정말 취소? 한 번 더':'↩ 취소')+'</button></span>';}).join('')+'<small>잘못 고른 도장은 취소하고 학습여권에서 다시 찍어요</small></div>';
        else if(L)h+='<div class="gst warn"><small>⚠ 학습여권에 오늘 도장이 아직 안 보여요 · No stamp found yet</small><button type="button" class="gbtn" id="gateUndo">↩ 아직 안 찍었어요 (되돌리기)</button></div>';
        h+='<button type="button" class="gbtn re" id="gateRe">'+(chk?'확인 중… · Checking':'🔄 다시 확인 · Check again')+'</button>';
        gate.innerHTML=h;return;
      }
      gate.innerHTML=g.open==2?'<b>학습여권에 도장이 아직 안 보여요</b><small>No stamp found yet · 학습여권에서 저장했는지 확인해요</small><button type="button" id="gateRe">'+(chk?'확인 중… · Checking':'🔄 다시 확인 · Check again')+'</button><button type="button" class="soft" id="gateSelf">그래도 찍었어요 · I did stamp</button>'
        :g.open?'<button type="button" id="gateOk">'+(chk?'확인 중… · Checking':'✓ 학습여권 도장을 찍었어요<small style="display:block">I stamped my passport</small>')+'</button>'
        :(CFG.gateLock?'<b>① 학습여권 도장부터</b><small>Stamp your passport first · 그다음 학습 사이트가 열려요</small>':'<b>오늘의 학습여권 도장</b><small>Stamp your passport · 공부를 마치고 찍어도 돼요</small>')+(g.open?'':'<span class="gopass">📓 학습여권 열기 ▶</span>');
      gate.classList.toggle('go',!g.open);   /* 2026-12-04 도장 칸 자체를 누르면 학습여권 */
    }
    /* 서버에서 오늘 도장 다시 읽기 (출석 칸 · 도장 찍었어요) */
    function recheck(then){
      if(!me||chk)return;chk=1;paintGate();var uid=me.uid;
      post({action:'tabStudent',t:me.t,화면:CFG.scr,fresh:1,part:'core'}).then(function(r){   /* 2026-11-24 도장 확인은 가벼운 것(core)만 */
        chk=0;if(!me||me.uid!==uid)return;
        if(r&&r.ok&&r.도장목록){ST={uid:uid,list:r.도장목록};}
        else if(r&&!r.ok)toast(r.message||'못 불러왔어요');
        if(then)then(stOf());paintGate();paintFlow();
      }).catch(function(){chk=0;toast((navigator.onLine===false?'인터넷이 끊겼어요 · 와이파이 확인':'인터넷이 느려요 · 잠시 뒤 다시'));paintGate();});
    }
    function cancelStamp(k){
      if(!me||!k)return;var uid=me.uid;armK='';
      [].forEach.call(gate.querySelectorAll('[data-gx]'),function(b){b.disabled=true;});
      post({action:'tabStampCancel',t:me.t,k:k}).then(function(r){
        if(!me||me.uid!==uid)return;
        if(r&&r.도장목록)ST={uid:uid,list:r.도장목록};
        toast((r&&r.message)||'취소하지 못했어요');
        if(r&&r.ok&&!r.도장목록.length){gs({open:1});}   // 남은 도장이 없으면 다시 '학습여권 먼저'
        paintGate();paintFlow();
      }).catch(function(){toast((navigator.onLine===false?'인터넷이 끊겼어요 · 와이파이 확인':'인터넷이 느려요 · 잠시 뒤 다시'));paintGate();});
    }
    addEventListener('pageshow',function(){paintGate();paintFlow();});document.addEventListener('visibilitychange',function(){if(!document.hidden){paintGate();if(me&&gate)load();}});

    function paint(){
      H.classList.toggle('in',!!me);H.classList.toggle('out',!me);
      paintGate();
      setTimeout(paintFlow,0);
      var MS=document.querySelector('main.stu.mb');if(MS)MS.classList.toggle('un',!!me);
      document.body.classList.toggle('bun',!!document.querySelector('main.un'));   // 2026-11-02 :has() 안 되는 옛 WebView용
      var hb=document.querySelector('#hero .ht b');if(hb){hb.dataset.o=hb.dataset.o||hb.textContent;hb.innerHTML=(me?'<span class="who">'+esc(me.name)+'의</span>':'')+esc(hb.dataset.o);}
      if(!me){paintRet();recent();return;}
      $('swapAc').hidden=!((me.학원||[]).indexOf(OTHER)>=0);   // 2026-11-06 두 학원 다 다니는 학생 → 다른 학원 화면으로
      $('meName').textContent=me.name+' 학생';$('meAt').textContent=me.at+' 시작 · started';
      $('hero').href=(CFG.acad==='mbest'?CFG.exec+'?page=student&academy=mbest&':'https://odd-meadow-77ef.uniqueulsan.workers.dev/l/?'+(me.ck?'ck='+encodeURIComponent(me.ck)+'&uid='+encodeURIComponent(me.uid)+'&n='+encodeURIComponent(me.name)+'&':''))+'t='+me.t+'&back='+encodeURIComponent(location.origin+'/'+(N?'?native=1':''));   /* PASS_LITE 2026-12-03 원장님 '동시접속이 또 안 된다 · 아주 단순하고 가볍게' → 유니크 학습여권 = 라이트(/l/, passport/src/lite.js: 열 때 구글 0번 · 도장은 Cloudflare 에 먼저) · 되돌리기: /l/ 를 /s/ 로 */   // 2026-11-03 트래커·여권 → 「학습창으로」 단추 · 2026-12-02 유니크 학습여권 = Cloudflare(passport/src/index.js, 안 되면 Worker 가 예전 구글 화면으로) · 되돌리기: 그 주소 대신 CFG.exec+'?page=student&academy=unique&'
      var mr=$('meRep');if(mr)mr.href=String($('hero').href)+'&open=matherr';   /* 2026-12-06 🔍 메타수학 오류 신고 — 트래커 주소 + 신고 창 바로 열기 */
      opened=me.opened||{};paintRet();
      if(/[?&]stamped=1/.test(location.search)){try{history.replaceState(null,'',location.pathname+location.search.replace(/([?&])stamped=1(&|$)/,function(m,a,b){return b?a:'';}));}catch(eS){}if(gate&&!gl().ok){gs({open:1,ok:1,at:hm(),lite:1});setTimeout(function(){try{paintGate();paintFlow();}catch(eG){}},50);}}   /* 2026-12-03 학습여권 라이트에서 도장 찍고 돌아옴 → 학습 사이트 잠금 바로 풀림 */
      if(/[?&]reopen=1/.test(location.search)){try{history.replaceState(null,'',location.pathname+location.search.replace(/([?&])reopen=1(&|$)/,function(m,a,b){return b?a:'';}));}catch(eR){}setTimeout(reopenLast,350);}
      [].forEach.call(document.querySelectorAll('[data-tpl]'),function(a){a.href=a.dataset.tpl.split('{name}').join(encodeURIComponent(me.name));});   // 퀴즈배틀: 주소에 내 이름
      [].forEach.call(document.querySelectorAll('[data-log]'),function(a){a.classList.toggle('opened',!!opened[a.dataset.log]);});
      load();
    }
    function recent(){
      var R=lsGet(RKEY)||[];
      $('recent').innerHTML=R.map(function(r,i){return '<button type="button" data-r="'+i+'">'+esc(r.이름)+'<small>'+esc(r.학년||'')+'</small>'+acTag(r)+'</button>';}).join('');
      $('names').innerHTML=R.length?'':'<div class="none">이름을 두 글자 넣으면 찾아 줘요 · Type 2 letters</div>';
      $('q').value='';
    }
    /* 2026-11-19 원장님: "유니크2관-004 첫 화면 이름 검색이 안 된다"
       전에는 명단을 화면이 켜질 때 한 번만 받고, 두 학원 중 하나만 받아져도 그 모자란 명단을 하루 종일 씀
       → 두 학원 다 받아졌을 때만 '완성', 모자라면 다음 검색 때 다시 · 완성이어도 10분 지나면 새로(새로 등록한 학생) */
    var rosterOk=false,rosterAt=0,rosterP=null;
    function loadRoster(force){
      if(roster&&rosterOk&&!force&&Date.now()-rosterAt<600000)return Promise.resolve(roster);
      if(rosterP)return rosterP;
      /* 두 학원 명단을 모두 불러 합침 — 학생마다 다니는 학원(학원:[unique,mbest]) 표시 → 로그인하면 그 학원 화면으로 (2026-11-01) */
      var OTH=CFG.acad==='mbest'?'unique':'mbest';
      function one(ac){return post({action:'sappRoster',academy:ac}).then(function(r){return {ac:ac,list:(r&&r.list)||[],ok:!!(r&&r.ok)};}).catch(function(){return {ac:ac,list:[],ok:false};});}
      rosterP=Promise.all([one(CFG.acad),one(OTH)]).then(function(R){
        rosterP=null;
        if(!R[0].ok&&!R[1].ok){if(!roster)toast('명단을 못 불러왔어요 · 인터넷 확인');return roster||[];}
        if(!R[0].ok&&roster&&rosterOk)return roster;   // 이 학원 명단이 실패하면 전에 받은 온전한 명단을 그대로
        var by={},L=[];
        R.forEach(function(g){g.list.forEach(function(x){var k=x.통합ID;if(!by[k]){by[k]={통합ID:k,이름:x.이름,학년:x.학년,학원:[],pl:0};L.push(by[k]);}if(by[k].학원.indexOf(g.ac)<0)by[k].학원.push(g.ac);by[k].pl=Math.max(by[k].pl,Number(x.pl)||0);});});
        roster=L;rosterOk=R[0].ok&&R[1].ok;rosterAt=Date.now();return roster;
      },function(){rosterP=null;return roster||[];});
      return rosterP;
    }
    function nk(s){s=String(s||'');try{s=s.normalize('NFC');}catch(e){}return s.replace(/\\s/g,'').toLowerCase();}   // 띄어쓰기·대소문자·한글 조합 차이 무시
    function acTag(x){var a=(x&&x.학원)||[];return a.length&&a.indexOf(CFG.acad)<0?' <small class="ac">'+(a[0]==='mbest'?'엠베스트':'유니크')+'</small>':'';}
    loadRoster();
    var QB=$('q').closest('.sbar');function qe(){if(QB)QB.classList.toggle('qe',!$('q').value);}qe();$('q').addEventListener('input',qe);
    var qSeq=0;
    function search(force){
      var v=nk($('q').value),my=++qSeq;
      if(v.length<2){$('names').innerHTML='<div class="none">이름을 두 글자 넣으면 찾아 줘요 · Type 2 letters</div>';return;}
      if(!roster)$('names').innerHTML='<div class="none">명단 불러오는 중… · Loading</div>';
      loadRoster(force).then(function(L){
        if(my!==qSeq)return;   // 더 나중에 친 글자의 결과가 먼저 그려졌으면 옛 결과는 버림
        if(!L.length){$('names').innerHTML='<div class="none">명단을 못 불러왔어요 · 와이파이 확인<br><button type="button" class="qre" id="qRe">🔄 다시 불러오기 · Retry</button></div>';return;}
        var hit=L.filter(function(x){return nk(x.이름).indexOf(v)>=0;}).slice(0,12);
        $('names').innerHTML=hit.length?hit.map(function(x){return '<button type="button" data-u="'+esc(x.통합ID)+'">'+esc(x.이름)+'<small>'+esc(x.학년||'')+'</small>'+acTag(x)+'</button>';}).join(''):'<div class="none">이름이 없어요 · 선생님께 말해 주세요<br><button type="button" class="qre" id="qRe">🔄 명단 새로 받기 · Reload</button></div>';
      });
    }
    $('q').addEventListener('input',function(){search();});
    $('q').addEventListener('compositionend',function(){search();});   // 일부 삼성 키보드는 글자 조합이 끝날 때만 알려 줌
    $('q').addEventListener('keyup',function(){search();});
    $('qgo').onclick=function(){var b=document.querySelector('#names button[data-u]');if(b)b.click();else{$('q').focus();toast('이름을 두 글자 넣어요 · Type 2 letters');}};
    $('names').onclick=function(e){if(e.target.closest('#qRe')){roster=null;rosterOk=false;search(true);return;}var b=e.target.closest('button[data-u]');if(b)pick((roster||[]).filter(function(x){return x.통합ID===b.dataset.u;})[0]);};
    $('recent').onclick=function(e){var b=e.target.closest('button[data-r]');if(b)pick((lsGet(RKEY)||[])[+b.dataset.r]);};
    $('pad').innerHTML=[1,2,3,4,5,6,7,8,9].map(function(n){return '<button type="button" data-n="'+n+'">'+n+'</button>';}).join('')+'<button type="button" class="s" data-n="c">지우기</button><button type="button" data-n="0">0</button><button type="button" class="s" data-n="b">⌫</button>';
    function dots(){[].forEach.call(document.querySelectorAll('#dots i'),function(d,i){d.classList.toggle('f',i<buf.length);});}
    /* 2026-11-25 공통 비밀번호 5자리: 학생마다 비밀번호 자릿수(pl, 명단이 알려 줌)에서 바로 확인 · 모르면 명단을 받은 뒤 */
    var need=0;
    function setNeed(n){need=n||0;$('dots').innerHTML=new Array((need||5)+1).join('<i></i>');dots();if(need&&picked&&buf.length>=need&&!busy)login();}
    function plOf(x){var r=(roster||[]).filter(function(u){return u.통합ID===x.통합ID;})[0];return (r&&r.pl)||0;}
    function pick(x){if(!x)return;picked=x;buf='';setNeed(plOf(x));if(!need)loadRoster().then(function(){if(picked===x)setNeed(plOf(x)||4);});$('pwErr').textContent='';$('pwWho').textContent=x.이름;$('pwh').style.display='none';$('pwhOut').innerHTML='';$('pwhPin').value='';$('pwBox').classList.add('on');}
    $('pwNo').onclick=function(){$('pwBox').classList.remove('on');picked=null;};
    /* 2026-12-09 원장님: 런처에서 5번 틀려 10분 잠긴 학생을 바로 풀어 주기 — 학생앱의 🔑 선생님이 비밀번호 찾기와 같은 서버(sappPwLookup → apiStaffPwLookup: 강사 PIN 확인 · 잠금 해제 · 비번조회기록) */
    $('pwhOpen').onclick=function(){var w=$('pwh');w.style.display=w.style.display==='none'?'block':'none';if(w.style.display==='block')setTimeout(function(){try{$('pwhPin').focus();}catch(eF){}},50);};
    $('pwhPin').onkeydown=function(e){if(e.key==='Enter')pwhGo();};
    $('pwhGo').onclick=function(){pwhGo();};
    function pwhGo(){
      var o=$('pwhOut'),pin=$('pwhPin').value.replace(/\\s/g,'');
      if(!picked){o.innerHTML='<span style="color:#B3261E">이름을 먼저 골라 주세요</span>';return;}
      if(!pin){o.innerHTML='<span style="color:#B3261E">선생님 PIN을 넣어 주세요</span>';return;}
      o.textContent='찾는 중…';$('pwhGo').disabled=true;
      post({action:'sappPwLookup',pin:pin,uid:picked.통합ID}).then(function(r){
        $('pwhGo').disabled=false;$('pwhPin').value='';
        if(!r||!r.ok){o.innerHTML='<span style="color:#B3261E">'+esc((r&&r.message)||'찾지 못했어요')+'</span>';return;}
        o.innerHTML='<b>'+esc(r.이름)+'</b> 비밀번호 <b style="font-size:22px;letter-spacing:.15em">'+esc(r.pw||'----')+'</b>'
          +(r.fails?'<div style="color:#1E7A46;font-weight:700">🔓 '+r.fails+'번 틀려 잠긴 것을 풀었어요</div>':'<div style="color:#1E7A46">🔓 잠금 없음 · 바로 로그인돼요</div>')
          +(r.hint?'<div style="color:#B3261E">'+esc(r.hint)+'</div>':'')
          +(r.pw?'<button type="button" id="pwhFill" style="margin-top:6px;width:100%;border:0;border-radius:12px;padding:10px;font-size:15px;font-weight:800;background:#1E7A46;color:#fff">이 비밀번호로 바로 로그인</button>':'')
          +'<div style="font-size:12px;color:#7A6A58">기록: '+esc(r.by||'')+' 선생님 · 학생증을 챙기도록 알려 주세요</div>';
        var f=$('pwhFill');if(f)f.onclick=function(){$('pwh').style.display='none';buf=String(r.pw);dots();login();};
      }).catch(function(){$('pwhGo').disabled=false;o.innerHTML='<span style="color:#B3261E">연결이 안 돼요 · 인터넷 확인</span>';});
    }
    var busy=false;
    $('pad').onclick=function(e){
      var b=e.target.closest('button[data-n]');if(!b||busy||!picked)return;var n=b.dataset.n;
      if(n==='c')buf='';else if(n==='b')buf=buf.slice(0,-1);else if(buf.length<(need||6))buf+=n;
      dots();$('pwErr').textContent='';
      if(need&&buf.length===need)login();
    };
    function login(){
      busy=true;$('pwErr').textContent='확인 중…';
      post({action:'sappLogin',uid:picked.통합ID,code:buf}).then(function(r){
        busy=false;
        if(!r||!r.ok||!r.token){buf='';dots();$('pwErr').textContent=(r&&r.message)||'맞지 않아요';return;}
        $('pwBox').classList.remove('on');
        var who={t:r.token,ck:r.cardTk||'',uid:picked.통합ID,name:picked.이름,학년:picked.학년||'',학원:picked.학원||[CFG.acad]};   /* 2026-12-03 ck = 학습여권 라이트 읽기 표 (reg/GATE_Code.gs) */
        var A=who.학원;
        if(A.indexOf(CFG.acad)<0)go(A[0],who);                      // 다른 학원 학생 → 그 학원 화면으로
        else if(A.length>1){acWho=who;$('acWho').textContent=who.name;$('acBox').classList.add('on');}   // 두 학원 다 다님 → 고르기
        else go(CFG.acad,who);
      }).catch(function(){busy=false;buf='';dots();$('pwErr').textContent='연결이 안 돼요 · 인터넷 확인';});
    }
    /* 유니크 ↔ 엠베스트 자동 전환: 같은 화면이면 바로 시작, 다른 학원이면 그 화면으로 넘겨줌(#h=) — 끝나면 이 태블릿 기본 화면으로 돌아옴 */
    var acWho=null;
    $('acBox').onclick=function(e){var b=e.target.closest('button[data-ac]');if(!b||!acWho)return;$('acBox').classList.remove('on');var w=acWho;acWho=null;go(b.dataset.ac,w);};
    var backT=0;
    function begin(w,back){
      clearTimeout(backT);   // 2026-11-06 원장님: 유니크 태블릿 → 엠베스트로 넘어가면 바로 유니크로 돌아감 — 엠베스트 화면에 남아 있던 앞 기록을 끝내며 건 '기본 화면으로' 예약이 새 학생 시작 뒤에 실행됐음
      me={t:w.t,ck:w.ck||'',uid:w.uid,name:w.name,학원:w.학원||[CFG.acad],학년:w.학년||'',at:hm(),ts:Date.now(),opened:{},back:back||''};
      lsSet(KEY,me);
      lsSet(RKEY,[{통합ID:w.uid,이름:w.name,학년:w.학년||'',학원:w.학원||[CFG.acad]}].concat((lsGet(RKEY)||[]).filter(function(x){return x.통합ID!==w.uid;})).slice(0,6));
      log('시작','',back?'다른 학원 태블릿에서 전환':'');paint();scrollTo(0,0);
      toast('반가워요, '+w.name+'! · Welcome');
      if(CFG.acad==='mbest')attIn();   // 2026-11-10 엠베스트: 런처 로그인 = 등원 (이미 찍혔으면 그대로)
    }
    /* 2026-11-10 엠베스트 등원·하원 — 학생이 런처에서 직접 (서버 ATTGATE_Functions.gs myCheckin · myCheckout, 학생 열쇠 me.t) */
    function attIn(){if(!me)return;var u=me.uid;post({action:'myCheckin',t:me.t,통합ID:me.uid,이름:me.name}).then(function(r){if(r&&r.ok&&me&&me.uid===u)toast('🚪 '+me.name+' 등원 ✅ · 오늘도 힘내요');}).catch(function(){});}
    function attOut(pin){
      return post({action:'myCheckout',t:me.t,통합ID:me.uid,이름:me.name,허락pin:pin||''}).then(function(r){
        if(r&&!r.ok&&/등원이 아직/.test(r.message||''))return post({action:'myCheckin',t:me.t,통합ID:me.uid,이름:me.name}).then(function(){return post({action:'myCheckout',t:me.t,통합ID:me.uid,이름:me.name,허락pin:pin||''});});
        return r;
      });
    }
    function go(ac,w){
      if(ac===CFG.acad){begin(w,'');return;}
      // 이 태블릿 기본 학원으로 가는 거면 '돌아올 곳' 없음 (거기가 집)
      var back=(N&&info.acad===ac)?'':location.origin+'/'+(N?'?native=1':'');
      toast((ac==='mbest'?'엠베스트':'유니크')+' 화면으로 바꿀게요 · Switching');
      location.href=CFG.start[ac]+(N?'?native=1':'')+'#h='+encodeURIComponent(JSON.stringify({t:w.t,ck:w.ck||'',uid:w.uid,name:w.name,학년:w.학년,학원:w.학원,back:back}));
    }
    (function(){   // 넘겨받기
      var m=/#h=(.+)$/.exec(location.hash||'');if(!m)return;
      try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
      var w=null;try{w=JSON.parse(decodeURIComponent(m[1]));}catch(e){}
      if(!w||!w.t||!w.uid)return;
      if(me&&me.t!==w.t)end(true);
      if(!me||me.t!==w.t)begin(w,okBack(w.back)?w.back:'');
    })();
    function okBack(b){try{var u=new URL(b);return u.protocol==='https:'&&/[.]unique-home[.]pages[.]dev$/.test(u.hostname);}catch(e){return false;}}
    function goBack(b){if(N)N.home();else if(b)location.href=b;}

    var lastLoad=0,lastUid='';
    /* 2026-11-05 속도: 화면 그리기를 load 에서 분리 — 지난번에 받아 둔 내 것(오늘 · 같은 학생)을 먼저 그리고 새로 받으면 바꿔 그림 */
    /* 2026-12-02 원장님 새 시안(유니크): 왼쪽 '다음 학습' 카드 + 숫자 칸 4개 — 로그인 때 받는 응답(할일·미션·연속·도장)과 시작 시각만 씀, 새 요청 없음 */
    var NVR=null,NVT=null,NV100I=0,NV100X=null,NVSJ={LA:'Language Arts',MA:'Math',SC:'Science',SS:'Social Studies'};   /* 2026-12-02 IXL 100 → 다음 학습 (할 일이 없을 때) */
    function nvKey(n){return String(n||'').toLowerCase().replace(/[^a-z0-9가-힣]/g,'');}
    function nvApp(n){var k0=nvKey(n),hit=null;if(!k0)return null;[].forEach.call(document.querySelectorAll('.nv-sites .tile[data-log]'),function(t){var k=nvKey(t.dataset.log);if(!hit&&k&&(k===k0||k.indexOf(k0)===0||k0.indexOf(k)===0))hit=t;});return hit;}
    function nvRing(p){p=Math.max(0,Math.min(100,p||0));return '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="#E3F1E8" stroke-width="4.5"/><circle cx="18" cy="18" r="15" fill="none" stroke="#1F9A50" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="'+(p*0.9425).toFixed(1)+' 94.25" transform="rotate(-90 18 18)"/></svg>';}
    function nvPaint(r){
      var nx=$('nvNext'),st=$('nvStats');if(!nx||!st)return;if(r)NVR=r;if(!me){nx.hidden=st.hidden=true;return;}
      NV100X=null;r=NVR||{};var T=r.할일||[],x=T[0],ok=!gate||!CFG.gateLock||gl().ok,t=null,top='',ti='',sub='',btn='학습 시작하기';
      if(!ok){t=$('hero');top='학습여권 · Study Passport';ti='학습여권 도장부터 찍어요';sub='도장을 찍으면 학습 사이트가 열려요 · Stamp first';btn='학습여권 열기';}
      else if(x){t=nvApp(x.앱);top=esc(x.앱)+(x.레벨?' · '+esc(x.레벨):'');ti=esc(x.내용);sub=(T.length>1?'오늘 할 일 '+T.length+'개 중 첫 번째':'오늘 할 일 1개')+(x.마감일?' · '+esc(x.마감일.slice(5).replace('-','/'))+' 까지':'')+(x.분?' · '+x.분+'분':'');}
      else if(r.ixl100&&r.ixl100.다음&&r.ixl100.다음.length){var X=r.ixl100,d=X.다음[NV100I%X.다음.length];t=nvApp('IXL');top='IXL 100 · '+esc(X.회차)+'회차 · '+(d.구분==='기초'?'🧱 기초 Basics':'🚀 내 레벨 My level');ti=esc(d.이름);sub=esc(NVSJ[d.과목]||d.과목)+' '+esc(d.학년)+' · '+esc(d.코드)+' · 검색 ID <b class="nx-id">'+esc(d.id)+'</b> · '+X.전체+'개 중 '+X.남은+'개 남음';NV100X=d;}
      NVT=t;nx.hidden=!(top&&(t||!ok));
      if(!nx.hidden){var sv=t&&t.querySelector('.stamp');nx.innerHTML='<div class="nx-l"><span class="nx-tag"><i>▶</i>다음 학습 · NEXT</span><small class="nx-app">'+top+'</small><b class="nx-t">'+ti+'</b><small class="nx-s">'+sub+'</small><span class="nx-row"><button type="button" class="nx-go" data-nvgo>'+btn+' <i>▶</i></button>'+(NV100X?'<button type="button" class="nx-sm" data-nv100="done">✓ 다 했어요</button><button type="button" class="nx-sm" data-nv100="skip">↻ 다른 것</button>':'')+'</span></div><span class="nx-st" style="--c:'+(t?getComputedStyle(t).getPropertyValue('--c').trim():'')+'">'+(sv?sv.outerHTML:'')+'</span>';}
      var M=r.미션||[],dn=0,g0=0;M.forEach(function(m){g0+=+m.목표||0;dn+=Math.min(+m.한날||0,+m.목표||0);});
      var pc=g0?Math.round(dn*100/g0):0,mins=Math.max(0,Math.round((Date.now()-(+me.ts||Date.now()))/60000));
      var sn=ST&&ST.uid===me.uid?ST.list.length:(r.오늘도장||0),SK=r.연속||{},dots='';for(var i=0;i<5;i++)dots+='<i class="'+(i<sn?'on':'')+'"></i>';
      var c=function(cls,ic,h,body){return '<div class="nvs '+cls+'"><span class="nvi">'+ic+'</span><div class="nvb"><b class="nvh">'+h+'</b>'+body+'</div></div>';};
      st.innerHTML=
        c('mis','<span class="ring">'+nvRing(pc)+'<em>'+pc+'%</em></span>','이번 주 미션',g0?'<span class="nvv">'+dn+' <small>/ '+g0+'</small></span><small class="nvs2">미션 칸 채운 수</small>':'<small class="nvs2">이번 주 미션 없음</small>')+
        c('tim','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v4l2.5 1.5M10 3h4M12 3v3"/></svg>','오늘 공부 시간','<span class="nvv">'+mins+'<small>분</small></span><small class="nvs2">'+esc(me.at||'')+' 시작 · started</small>')+
        c('stp','<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><path d="M20 33l8 8 16-17"/></svg>','오늘 도장','<span class="nvv">'+sn+'<small>개</small></span><span class="nvd">'+dots+'</span>')+
        c('stk','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>','연속 출석','<span class="nvv">'+(SK.주>=1?SK.주+'<small>주 연속</small>':'—')+'</span><small class="nvs2">'+(SK.이번달?'이번 달 '+SK.이번달+'일 · '+SK.이번달+' days':'이번 달 첫 출석')+'</small>');
      st.hidden=false;tdPaint();
    }
    setInterval(function(){if(me&&NVR)nvPaint();},60000);
    /* 2026-12-04 원장님 '오늘의 순서 6칸 → 오늘 할 것 목록 (6칸 줄은 접어서 보관)' — 유니크 학생
       6칸(.flowrow .step: data-k · data-apps · 그림)을 그대로 읽어 왼쪽 목록으로. 끝낸 줄 ✓, 안 끝난 첫 줄 = 노란 '지금 할 것'
       줄마다 한 줄 정보: 도장 수 · 이번 주 미션 · 선생님 과제(앱별) · IXL 100 다음 · 이번 주 쓴 횟수. 누르면 학습여권 또는 그 앱 타일과 똑같이 열림 */
    var TODO_ON=CFG.acad!=='mbest'&&!!$('nvTodo');if(TODO_ON)document.documentElement.classList.add('todo-on');   /* TODO_ON — 되돌리기: false 로 */
    /* 2026-12-11 원장님 런처 점검 2차 시안 — ?v2=1 로 켜고 ?v2=0 으로 끔(이 태블릿에 기억). 한 목록(UP 포함) · 오늘 쓰는 앱 먼저 · 끝내기 단추 하나 · 🧰 수업 도구 */
    /* 12-11 A·B·C 세 동선: ?v2=a Learning Studio · ?v2=b Learning Journey · ?v2=c Learning Desk (?v2=1 = a) */
    /* 이름: 유니크 런처 1 · 클래식(Classic) = 기본 화면 / 유니크 런처 2 · 스튜디오(Studio) = a · 저니(Journey) = b · 데스크(Desk) = c
       2026-12-11 원장님: 유니크 1관 최신 태블릿 5대(CFG.v2tabs, shared/tablet-launcher.json unique.v2Tablets)는 스튜디오가 기본 — 태블릿에서 ?v2=0 이면 클래식 */
    var V2=TODO_ON&&(function(){var q=/[?&]v2=([01abc])/.exec(location.search),v=null;try{if(q)localStorage.setItem('utab_v2',q[1]);v=localStorage.getItem('utab_v2');}catch(e){v=q&&q[1];}
      if(v==null){var nm=String(info.name||'').replace(/\\s/g,'');if((CFG.v2tabs||[]).some(function(t){return String(t).replace(/\\s/g,'')===nm;}))v='a';}
      v=v==='1'?'a':v;return /^[abc]$/.test(v||'')?v:false;})();
    if(V2)document.documentElement.classList.add('v2','v2-'+V2);
    function tdInfo(k,art,ap){
      var r=NVR||{},T=r.할일||[];
      if(k==='gate'&&art==='passport'){var sn=ST&&me&&ST.uid===me.uid?ST.list.length:(r.오늘도장||0);return gate&&gl().ok?'✓ 오늘 도장 '+sn+'개 · Stamped':'공부 끝나고 찍어도 돼요 · Stamp anytime';}
      if(k==='gate'){var M=r.미션||[],dn=0,g0=0;M.forEach(function(m){g0+=+m.목표||0;dn+=Math.min(+m.한날||0,+m.목표||0);});return g0?'이번 주 미션 '+dn+' / '+g0+'일 · 학습여권에서 봐요':'이번 주 미션 · 학습여권에서 봐요';}
      var ks=ap.map(nvMk),out=[];
      T.forEach(function(x){if(out.length<1&&ks.indexOf(nvMk(x.앱))>=0)out.push(x.앱+' '+x.내용+(x.마감일?' · '+x.마감일.slice(5).replace('-','/')+'까지':''));});
      if(ks.indexOf('IXL')>=0&&r.ixl100&&r.ixl100.다음&&r.ixl100.다음.length){var X=r.ixl100,d=X.다음[NV100I%X.다음.length];if(!NV100X)NV100X=d;out.push('IXL 100 '+(NV100X.코드||'')+' '+(NV100X.이름||'')+' · '+X.남은+'개 남음');}
      if(!out.length){var US=r.사용||{},n=0;ap.forEach(function(a){n+=+US[a]||0;});out.push(n?'이번 주 '+n+'번 · '+ap.join(' · '):'이번 주 첫 도전! · '+ap.join(' · '));}
      return out.join(' · ');
    }
    function tdPaint(){
      var box=$('nvTodo');if(!box||!TODO_ON)return;if(!me){box.hidden=true;return;}
      var cur=false,h='',SL=[].slice.call(document.querySelectorAll('.flowrow .step')),no=0,uph='',tot=0,dn=0,want=[],U=V2?upItems():null,RW=[];
      if(U)U.forEach(function(x){tot++;if(x.on)dn++;var now=!x.on&&!cur;if(now)cur=true;var i=no++;if(!x.on&&x.app)want.push(x.app);
        var rh='<div class="td-row td-up'+(now?' td-now':x.on?' td-done':'')+'"><span class="no">'+(x.on?'✓':(i+1))+'</span><span class="upbadge">UP</span><span class="tx"><b>'+esc(x.txt)+'</b><em>UP 유니크완전 · 워크북 이번 주 계획'+(x.sc?' · 채점 적기':'')+'</em></span>'+(x.app&&!x.on?'<button type="button" class="go" data-upapp="'+esc(x.app)+'">'+(now?'지금 하기 ▶':'열기 ›')+'</button>':'')+'<button type="button" class="ck'+(x.on?' on':'')+'" data-upck="'+esc(x.id)+'">'+(x.on?'✓ 했어요':'했어요 · Done')+'</button></div>';uph+=rh;RW.push({up:1,now:now,done:x.on,no:i+1,t:x.txt,s:'UP 유니크완전 · 워크북 이번 주 계획'+(x.sc?' · 채점 적기':''),app:x.app,id:x.id,html:rh});});
      /* 2026-12-11 원장님 런처 점검 — 도장(gate) 줄은 맨 끝, '지금' 노란 줄은 공부 줄에만 (도장은 공부 끝나고) */
      SL=SL.filter(function(x){return x.dataset.k!=='gate';}).concat(SL.filter(function(x){return x.dataset.k==='gate';}));
      SL.forEach(function(st){var i=no++;
        var k=st.dataset.k||'',ap=(st.dataset.apps||'').split('|').filter(Boolean),im=st.querySelector('img'),src=im?im.getAttribute('src'):'',art=(src.split('icons/')[1]||'').split('.')[0];
        var b=st.querySelector('b'),en=st.querySelector('small'),done=false;
        if(k==='gate')done=!gate||!!gl().ok;else if(ap.length)done=ap.some(function(a){return opened[a];});
        var now=!done&&!cur&&k!=='gate'&&(k||ap.length);if(now)cur=true;if(k!=='gate'){tot++;if(done)dn++;else if(ap.length)want=want.concat(now?ap:ap.slice(0,1));}
        var go=now?(k==='gate'?'📓 학습여권 열기 ▶':(V2?'학습 시작 ▶':'지금 하기 ▶')):(done?(V2?'✓ 완료':'다시 ›'):'열기 ›');
        var info=tdInfo(k,art,ap),chips='';
        if(now&&ap.length>1)chips='<span class="chips">'+ap.map(function(a){return '<button type="button" data-tdapp="'+esc(a)+'">'+esc(a)+(opened[a]?' ✓':'')+'</button>';}).join('')+(ap.indexOf('IXL')>=0&&NV100X?'<button type="button" data-nv100="done">✓ IXL 100 끝</button><button type="button" data-nv100="skip">↻ 다른 스킬</button>':'')+'</span>';
        var rh='<div class="td-row'+(now?' td-now':done?' td-done':'')+'" data-tdk="'+esc(k)+'" data-tdapps="'+esc(ap.join('|'))+'"><span class="no">'+(done?'✓':(i+1))+'</span>'+(src?'<img src="'+esc(src)+'" alt="">':'')+'<span class="tx"><b>'+esc(b?b.textContent:'')+'</b><em>'+esc(info)+'</em>'+chips+'</span><button type="button" class="go">'+go+'</button></div>';h+=rh;
        RW.push({up:0,gate:k==='gate',now:now,done:done,no:i+1,t:b?b.textContent:'',s:info,src:src,ap:ap,chips:chips,html:rh});
      });
      if(V2){box.hidden=false;v2Paint(box,RW,tot,dn,!!U);v2Sites(want);return;}
      box.innerHTML=upHtml()+'<h3>오늘 할 것<small>Today · 노란 줄이 지금 할 것</small></h3>'+h;box.hidden=false;
    }
    /* 2026-12-05 원장님 'UP 유니크완전 — 날짜마다 공부한 걸 체크하고 런처에 올리도록 예비 6학년에게 연결'
       서버가 up.on 을 주는 학생(학생 탭 'UP' 칸)만. 할 일 = up/daily.json (워크북 '이번 주 계획' 쪽과 같은 원본) · 체크 = upCheck → 'UP_체크' 탭 */
    var UPD=null,UPC=null;
    function upDay(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
    function upLoad(){if(UPD)return;fetch('up/daily.json',{cache:'no-cache'}).then(function(r){return r.json();}).then(function(j){UPD=j||{days:{}};tdPaint();upPaintAlt();}).catch(function(){UPD={days:{}};});}
    /* ── A·B·C 화면 그리기 (같은 줄 자료 RW) ── */
    function v2Go(r){   /* 지금 줄의 시작 단추 */
      if(r.up)return (r.app?'<button type="button" class="v2go" data-upapp="'+esc(r.app)+'">▶ 학습 시작하기</button>':'')+'<button type="button" class="v2ck" data-upck="'+esc(r.id)+'">✓ 했어요 · Done</button>';
      if(r.gate)return '<button type="button" class="v2go" data-v2pass="1">📓 학습여권 열기</button>';
      var a=r.ap.filter(function(x){return !opened[x];})[0]||r.ap[0]||'';return a?'<button type="button" class="v2go" data-tdapp="'+esc(a)+'">▶ 학습 시작하기</button>':'';}
    function v2Art(r){var a=r.up?'books':r.gate?'passport':(r.ap.indexOf('Unique Station')>=0?'train':'');return a?'/art/icons/ui/'+a+'.webp':(r.src||'');}
    function v2Hero(r){if(!r)return '<div class="v2hero v2fin"><img class="v2troph" src="/art/icons/ui/trophy.webp" alt=""><span class="v2stars"><img src="/art/icons/ui/star-gold.webp" alt=""><img src="/art/icons/ui/star-gold.webp" alt=""><img src="/art/icons/ui/star-gold.webp" alt=""></span><b>🎉 오늘 할 것을 다 했어요!</b><em>학습여권에 도장 찍고 「수업 끝」으로 마무리해요 · All done</em><button type="button" class="v2go" data-v2pass="1">📓 학습여권 도장</button></div>';
      return '<div class="v2hero'+(r.up?' up':'')+'">'+(v2Art(r)?'<img class="v2art" src="'+esc(v2Art(r))+'" alt="">':'')+'<span class="v2tag">STEP '+('0'+r.no).slice(-2)+' · 지금 할 차례</span><div class="v2hb">'+(r.up?'<span class="upbadge">UP</span>':(r.src?'<img src="'+esc(r.src)+'" alt="">':''))+'<span class="v2ht"><b>'+esc(r.t)+'</b><em>'+esc(r.s)+'</em></span></div><div class="v2hg">'+v2Go(r)+'</div>'+(r.chips||'')+'</div>';}
    function v2Pad(n){return ('0'+n).slice(-2);}
    function v2Act(r){if(r.up)return r.app?' data-upapp="'+esc(r.app)+'"':'';if(r.gate)return ' data-v2pass="1"';var a=r.ap.filter(function(x){return !opened[x];})[0]||r.ap[0]||'';return a?' data-tdapp="'+esc(a)+'"':'';}
    function v2Aps(r){return !r.up&&!r.gate&&r.ap.length>1?'<span class="v2aps">'+r.ap.map(function(a){return '<button type="button" data-tdapp="'+esc(a)+'">'+(opened[a]?'✓ ':'')+esc(a)+' ›</button>';}).join('')+'</span>':'';}   /* 12-16 앱이 여러 개인 줄은 앱마다 단추 (오른쪽 앱 칸을 뺀 대신) */
    function v2RowA(r){
      if(r.done)return '<div class="v2r v2ok"'+v2Act(r)+'><span class="v2c">✓</span><span class="v2sp">STEP '+v2Pad(r.no)+'</span><b>'+esc(r.t)+'</b>'+v2Aps(r)+'<span class="v2dn">✓ 완료</span></div>';
      return '<div class="v2r v2w"'+v2Act(r)+'><span class="v2n">'+v2Pad(r.no)+'</span><span class="v2tx"><b>'+esc(r.t)+'</b><em>'+esc(r.up?'UP 워크북':r.s)+'</em></span>'+(v2Aps(r)||'<span class="v2wt">대기 ›</span>')+'</div>';}
    function v2HeroA(r){var art=v2Art(r);
      return '<div class="v2heroA"><span class="v2corner"><span class="v2disc"><small>STEP</small><b>'+v2Pad(r.no)+'</b></span></span><div class="v2hm"><span class="v2tagA">STEP '+v2Pad(r.no)+' · 지금 할 차례</span><b class="v2ttl">'+esc(r.t)+'</b><em class="v2sub">'+esc(r.up?('UP 워크북'+(/채점/.test(r.s)?' · 채점 적기':'')):r.s)+'</em><div class="v2hg">'+(r.up&&!r.app?'<button type="button" class="v2go" data-upck="'+esc(r.id)+'">✓ 다 했어요 · Done</button>':v2Go(r))+'</div>'+(r.chips||'')+'</div>'+(art?'<img class="v2artA" src="'+esc(art)+'" alt="">':'')+'</div>';}
    function v2Head(t,en,tot,dn,U){if(V2==='a'){var p0=tot?Math.round(dn*100/tot):0;
        return '<div class="v2hA"><img src="/art/icons/ui/nav-fin.webp" alt=""><b>'+t+'<i class="v2ul"></i></b>'+(U?'<button type="button" class="up-open" data-upopen>📘 UP 채점</button>':'')+'<span class="v2pr"><em><b>'+dn+' / '+tot+'</b> 완료</em><span class="v2bar2"><i style="width:'+p0+'%"></i></span></span></div>';}var pd='<span class="v2bar"><i style="width:'+(tot?Math.round(dn*100/tot):0)+'%"></i></span>';
      return '<h3>'+t+' <small>'+en+'</small>'+(U?'<button type="button" class="up-open" data-upopen>📘 UP 탭 · 채점</button>':'')+'</h3><div class="v2prog"><span class="v2pd">'+pd+'</span><b>'+dn+' / '+tot+'</b><small>완료 · done</small></div>';}
    function v2Short(t){t=String(t||'').replace(/^UP\s*/,'').replace(/\(.*?\)/g,'').trim();var w=t.split(/[\s·]+/)[0]||t;return w.length>4?w.slice(0,4):w;}
    function v2Paint(box,RW,tot,dn,U){
      var N=RW.filter(function(r){return r.now;})[0]||null,D=$('v2Dig');if(D&&V2!=='c')D.hidden=true;
      if(V2==='a'){   /* A Studio: 원장님 Learning Studio 그림 — 끝낸 줄 STEP+완료 · 지금 큰 카드 · 남은 줄 번호+대기 */
        box.innerHTML=v2Head('오늘의 학습 경로','My path today',tot,dn,U)+'<div class="v2list">'+RW.filter(function(r){return !(r.gate&&/미션/.test(r.t));}).map(function(r){return r.now?v2HeroA(r):v2RowA(r);}).join('')+(N?'':v2Hero(null))+'</div>';return;}
      if(V2==='b'){   /* B Journey: 정거장 길 + 지금 카드 + 다음 두 줄 */
        var road='<div class="v2road">'+RW.map(function(r){return '<button type="button" class="v2st'+(r.done?' done':r.now?' now':'')+(r.gate?' v2pass':'')+'"'+(r.up?(r.app?' data-upapp="'+esc(r.app)+'"':''):(r.gate?' data-v2pass="1"':(r.ap[0]?' data-tdapp="'+esc(r.ap.filter(function(x){return !opened[x];})[0]||r.ap[0])+'"':'')))+'><i>'+(r.done?'✓':r.no)+'</i><span>'+esc(v2Short(r.t))+'</span></button>';}).join('')+'</div>';
        var nx=RW.filter(function(r){return !r.done&&!r.now;}).slice(0,3);
        box.innerHTML=v2Head('오늘의 학습 여정','My journey today',tot,dn,U)+road+v2Hero(N)+(nx.length?'<div class="v2next"><small>다음 정거장 · Next</small>'+nx.map(function(r){return r.html;}).join('')+'</div>':'');return;}
      /* C Desk: 왼쪽 = 교재(UP·종이 과제) + 학습여권 · 오른쪽 위 = 디지털 학습 줄 */
      var bk=RW.filter(function(r){return r.up;}),dg=RW.filter(function(r){return !r.up&&!r.gate;}),gt=RW.filter(function(r){return r.gate;});
      box.innerHTML=v2Head('오늘의 책상','My desk today',tot,dn,U)+'<div class="v2book"><h4>📖 교재 · 종이 과제 <small>Books</small></h4>'+(bk.length?bk.map(function(r){return r.now?v2Hero(r):r.html;}).join(''):'<p class="v2none">오늘 교재 과제는 선생님이 알려 줘요 · Ask your teacher</p>')+'</div><div class="v2book v2pp"><h4>📓 기록 <small>Passport</small></h4>'+gt.map(function(r){return r.html;}).join('')+'</div>';
      if(!D){D=document.createElement('div');D.id='v2Dig';D.className='nv-todo v2dig';var H2=$('v2H')||document.querySelector('.nv-sites .grid');if(H2)H2.parentNode.insertBefore(D,H2);
        D.addEventListener('click',function(e){var ca=e.target.closest('[data-tdapp]');if(ca){e.preventDefault();tdOpen(ca.dataset.tdapp);return;}var row=e.target.closest('.td-row');if(!row||!me)return;e.preventDefault();var ap=(row.dataset.tdapps||'').split('|').filter(Boolean);if(ap.length)tdOpen(ap.filter(function(a){return !opened[a];})[0]||ap[0]);});}
      D.hidden=false;D.innerHTML='<h3>💻 디지털 학습 <small>Apps · 누르면 바로 열려요</small></h3>'+dg.map(function(r){return r.now?v2Hero(r):r.html;}).join('');
    }
    document.addEventListener('click',function(e){var p=e.target.closest('[data-v2pass]');if(p){e.preventDefault();var hh=$('hero');if(hh)hh.click();}});
    function upItems(){   /* 2026-12-11 2차 시안: UP 오늘 할 일을 '오늘 할 것' 줄로 (upHtml 과 같은 날짜 계산) */
      var r=NVR||{};if(!me||!r.up||!r.up.on)return null;upLoad();if(!UPD)return null;
      var S=UPD.seq||[],st=String(r.up.start||''),p=st.split('-'),t0=new Date(+p[0],(+p[1]||1)-1,+p[2]||1),now=new Date(),t1=new Date(now.getFullYear(),now.getMonth(),now.getDate());
      var D=S[Math.round((t1-t0)/864e5)];if(!D)return null;if(!UPC||UPC.uid!==me.uid)UPC={uid:me.uid,c:r.up.체크||{}};var got=UPC.c[upDay()]||[];
      return D.items.map(function(x){return {id:x.id,txt:x.txt,app:x.app||'',sc:x.sc,on:got.indexOf(x.id)>=0};});
    }
    var V2SHORT={'TOEIC Step Up':'TOEIC','텍스트 아틀리에':'아틀리에','Logic Writing':'Logic Writing','하루국어 진단':'국어 진단','유니크 뱅크':'유니크 뱅크','Quiz Battle':'Quiz Battle'};
    var V2G={station:'<rect x="5" y="9" width="14" height="8" rx="2"/><path d="M8 9V6h5v3M15 9V7h3"/><circle cx="8" cy="19" r="1.6"/><circle cx="12" cy="19" r="1.6"/><circle cx="16" cy="19" r="1.6"/>',
      target:'<circle cx="11" cy="13" r="7"/><circle cx="11" cy="13" r="3.5"/><path d="M11 13l8-8M16 5h3v3"/>',
      vocab:'<rect x="4" y="7" width="11" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4H19a1 1 0 0 1 1 1v11.5a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M7 17l2.5-7 2.5 7M8 15h3"/>',
      gym:'<path d="M8.5 12h7"/><rect x="3.5" y="8.5" width="2.5" height="7" rx="1"/><rect x="6" y="6.5" width="2.5" height="11" rx="1"/><rect x="15.5" y="6.5" width="2.5" height="11" rx="1"/><rect x="18" y="8.5" width="2.5" height="7" rx="1"/>',
      film:'<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 9l3-5 3 1-2 4M10 9l3-5 3 1-2 4"/>',
      cards:'<rect x="6" y="4" width="13" height="16" rx="2"/><path d="M12.5 9l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>',
      letter:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 16l3.5-9 3.5 9M10 13h4"/>',
      book:'<path d="M3 6c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 7v13"/>',
      check:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 9h5M8 13h8M8 17l1.5 1.5L13 15"/>',
      pen:'<path d="M5 19l1-4L16 5l3 3L9 18z"/><path d="M14 7l3 3"/>',
      flag:'<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
      bank:'<path d="M4 10l8-5 8 5z"/><path d="M6 11v7M10 11v7M14 11v7M18 11v7M4 20h16"/>',
      brain:'<circle cx="12" cy="12" r="7.5"/><path d="M12 7v10M8.5 10c1.5 0 3.5 1 3.5 3M15.5 10c-1.5 0-3.5 1-3.5 3"/>',
      lines:'<rect x="4" y="5" width="9" height="14" rx="1.5"/><path d="M7 9h3M7 12h3M7 15h2"/><rect x="15" y="5" width="5" height="4" rx="1"/><rect x="15" y="12" width="5" height="4" rx="1"/>',
      star:'<path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z"/>'};
    var V2GM={'Unique Station':'station','IXL':'target','하루영단어':'vocab','Grammar Gym':'gym','Class5':'film','ClassCard':'cards','Quiz Battle':'flag','AutoVoca':'letter','Raz-Plus':'book','TOEIC Step Up':'check','매일국어':'pen','하루국어':'book','하루국어 진단':'check','또렷':'brain','Logic Writing':'lines','텍스트 아틀리에':'pen','필기체 쓰기':'pen','유니크 뱅크':'bank'};
    function v2Glyph(t){if(t.querySelector('.v2glyph'))return;var k=V2GM[t.dataset.log]||'star',g=document.createElement('span');g.className='v2glyph';g.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+V2G[k]+'</svg>';t.insertBefore(g,t.firstChild);}
    function v2GrowA(){var NS=$('nvStats');if(!NS||V2!=='a')return;var G=$('v2GrowA');if(!G){G=document.createElement('div');G.id='v2GrowA';}NS.parentNode.insertBefore(G,NS);
      /* 2026-12-16 원장님 '미션을 안 쓰니 미션 카운트는 없애자' — 도장 · 공부 시간만 */
      var tx=function(q){var e=NS.querySelector(q);return e?e.innerHTML:'—';};
      G.innerHTML='<div class="g1"><img class="gp" src="/art/icons/ui/passport.webp" alt=""><span class="gv"><b>'+tx('.stp .nvv')+'</b><small>오늘의 도장</small></span></div>'+
        '<div class="g2"><img class="gim" src="/art/icons/ui/badge.webp" alt=""><span class="gv"><b>'+tx('.tim .nvv')+'</b><small>오늘 공부 시간</small></span></div>';}
    function v2Sites(names){   /* 오늘 줄에 나온 앱을 '오늘 쓰는 앱'으로 위에 크게 (최대 4) · 나머지는 '다른 앱' 작게 */
      var G=$('v2Pool')||document.querySelector('.nv-sites .grid:not(.v2today):not(.tools)');if(!G)return;G.id='v2Pool';var T=$('v2Today');
      if(!T){var h1=document.createElement('h2');h1.className='v2h';h1.id='v2H';h1.innerHTML='오늘의 학습 앱 <small>Today’s apps</small>';T=document.createElement('div');T.id='v2Today';T.className='grid v2today';
        var h2=document.createElement('h2');h2.className='v2h v2h2';h2.innerHTML='다른 앱 <small>More apps</small>';G.parentNode.insertBefore(h1,G);G.parentNode.insertBefore(T,G);G.parentNode.insertBefore(h2,G);
        [].forEach.call(G.children,function(t,i){t.dataset.ord=i;});}
      [].slice.call(T.children).concat([].slice.call(document.querySelectorAll('#v2Rest .tile'))).forEach(function(t){G.appendChild(t);});
      [].slice.call(G.children).sort(function(a,b){return a.dataset.ord-b.dataset.ord;}).forEach(function(t){G.appendChild(t);});
      var pick=[];if(V2==='a')names=[];   /* 2026-12-16 원장님 '왼쪽 줄에서 이미 앱에 들어가지니 오른쪽 오늘의 학습 앱은 안 보여도 된다' — 모든 앱은 아래 「학습 앱」 서랍에 */
      names.forEach(function(n){var t=nvApp(n);if(t&&t.id!=='hero'&&pick.length<4&&pick.indexOf(t)<0)pick.push(t);});
      pick.forEach(function(t,i){t.classList.toggle('v2now',i===0);if(V2==='a')v2Glyph(t);T.appendChild(t);});T.hidden=$('v2H').hidden=!pick.length;
      [].forEach.call(G.children,function(t){t.classList.remove('v2now');});
      var NS=$('nvStats');if(NS&&!$('v2Grow')){var gh=document.createElement('h2');gh.className='v2h';gh.id='v2Grow';gh.innerHTML='나의 성장 기록 <small>My growth</small>';T.parentNode.insertBefore(gh,G);T.parentNode.insertBefore(NS,G);
        T.addEventListener('contextmenu',function(e){var t=e.target.closest('.tile');if(!t)return;var hw=t.querySelector('.howto');if(hw){e.preventDefault();hw.click();}});
        var ah=document.createElement('a');ah.href='#';ah.className='v2all';ah.innerHTML='다른 학습 앱 보기 ›';ah.onclick=function(e){e.preventDefault();document.documentElement.classList.add('v2-apps');};$('v2H').appendChild(ah);}
      try{v2GrowA();}catch(eG){}
      /* 2026-12-11 '다른 앱'은 앱 서랍처럼 — 묶음별 줄 · 같은 크기 아이콘 + 이름 한 줄 (횟수·설명은 학습여권에서) */
      var R=$('v2Rest');if(!R){R=document.createElement('div');R.id='v2Rest';G.parentNode.insertBefore(R,G.nextSibling);
        R.addEventListener('contextmenu',function(e){var t=e.target.closest('.tile');if(!t)return;var hw=t.querySelector('.howto');if(hw){e.preventDefault();hw.click();}});}   /* 길게 누르면 도움말 */
      var GR=[['영어 학습','English','#2D6BD8',['IXL','Class5','ClassCard','Quiz Battle','AutoVoca','Raz-Plus','TOEIC Step Up']],['유니크 앱','Unique','#6B3A5B',['Unique Station','Grammar Gym','Logic Writing','텍스트 아틀리에','하루영단어','필기체 쓰기','유니크 뱅크']],['국어 · 생각','Korean','#1E8A4C',['매일국어','하루국어','하루국어 진단','또렷']],['더 보기','More','#B08A3E',[]]];
      var rest=[].slice.call(G.children).filter(function(t){return t.id!=='hero';}),used=[];R.innerHTML='<div class="v2rh"><b>'+(V2==='a'?'학습 앱':'다른 학습 앱')+' <small>'+(V2==='a'?'All apps':'More apps')+' · 길게 누르면 도움말</small></b><button type="button" data-v2close>닫기 ✕</button></div>';
      GR.forEach(function(g,gi){var L=gi===GR.length-1?rest.filter(function(t){return used.indexOf(t)<0;}):g[3].map(function(n){return rest.filter(function(t){return t.dataset.log===n;})[0];}).filter(Boolean);
        if(!L.length)return;var sec=document.createElement('div');sec.className='v2g';sec.style.setProperty('--g',g[2]);sec.innerHTML='<div class="v2gl"><b>'+g[0]+'</b><small>'+g[1]+'</small></div><div class="v2gi"></div>';
        L.forEach(function(t){used.push(t);var nm=t.querySelector('.nm');if(nm)nm.dataset.s=V2SHORT[t.dataset.log]||t.dataset.log;sec.lastChild.appendChild(t);});R.appendChild(sec);});
    }
    function upHtml(){
      var r=NVR||{};if(!me||!r.up||!r.up.on)return '';upLoad();if(!UPD)return '';
      /* 2026-12-06 달력 날짜가 아니라 학생 시작일(r.up.start)부터 하루씩 seq[n] */
      var S=UPD.seq||[],st=String(r.up.start||''),p=st.split('-'),t0=new Date(+p[0],(+p[1]||1)-1,+p[2]||1),now=new Date(),t1=new Date(now.getFullYear(),now.getMonth(),now.getDate());
      var dn=Math.round((t1-t0)/864e5),D=(dn>=0&&dn<S.length)?S[dn]:null;if(!UPC||UPC.uid!==me.uid)UPC={uid:me.uid,c:r.up.체크||{}};
      if(!D)return '<div class="up-box"><h3>UP 오늘 할 것<small>UP Today</small></h3><p class="up-none">'+(dn<0?'UP는 '+esc(st)+'에 시작해요':'준비된 UP 할 일을 다 했어요 — 다음 주 분량을 곧 올려요')+'</p></div>';
      var got=UPC.c[upDay()]||[],n=0,h='';
      D.items.forEach(function(x){var on=got.indexOf(x.id)>=0;if(on)n++;
        h+='<div class="up-row'+(on?' on':'')+'"><button type="button" class="up-ck" data-upck="'+esc(x.id)+'" aria-pressed="'+(on?'true':'false')+'">'+(on?'✓':'')+'</button><span class="up-tx">'+esc(x.txt)+'</span>'+(x.app?'<button type="button" class="up-go" data-upapp="'+esc(x.app)+'">'+esc(x.app)+' ▶</button>':'')+'</div>';});
      upFab();return '<div class="up-box"><h3>UP 오늘 할 것 <em>'+esc(D.wl||D.w)+' · '+esc(D.d)+'요일 · '+(dn+1)+'일째</em><small>'+n+' / '+D.items.length+' · 워크북 이번 주 계획과 같아요</small><button type="button" class="up-open" data-upopen>📘 UP 탭 · 채점 적기</button></h3>'+h+'</div>';
    }
    /* 2026-12-07 원장님 "UP 유니크완전 탭이 런처에 따로" — 📘 UP 탭: 오늘(스스로 채점 점수) · 이번 주(지난 요일도 체크) · 내 점수 · 지침서
       점수 = upCheck 에 맞음 · 전체를 함께 보냄 → 'UP_체크' 탭 '점수' 칸 → 강사 현황판 '스스로 채점' */
    var UPTAB='today';
    function upYmd(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
    function upState(){var r=NVR||{};if(!me||!r.up||!r.up.on||!UPD)return null;
      var S=UPD.seq||[],st=String(r.up.start||''),p=st.split('-'),t0=new Date(+p[0],(+p[1]||1)-1,+p[2]||1),now=new Date(),t1=new Date(now.getFullYear(),now.getMonth(),now.getDate());
      if(!UPC||UPC.uid!==me.uid)UPC={uid:me.uid,c:r.up.체크||{}};if(!UPC.s)UPC.s=r.up.채점||{};if(!UPC.m)UPC.m=r.up.점수||[];
      return {S:S,t0:t0,dn:Math.round((t1-t0)/864e5)};}
    function upRows(D,ds,isToday,fut){var got=UPC.c[ds]||[],h='',n=0;
      D.items.forEach(function(x){var on=got.indexOf(x.id)>=0;if(on)n++;var sv=UPC.s[ds+'|'+x.id]||'';
        h+='<div class="up-row'+(on?' on':'')+'"><button type="button" class="up-ck" data-upck="'+esc(x.id)+'" data-upd="'+ds+'"'+(fut?' disabled':'')+' aria-pressed="'+(on?'true':'false')+'">'+(on?'✓':'')+'</button><span class="up-tx">'+esc(x.txt)+'</span>'+(x.app?'<button type="button" class="up-go" data-upapp="'+esc(x.app)+'">'+esc(x.app)+' ▶</button>':'')+'</div>';
        if(x.sc&&on){var m=sv.split('/');h+='<div class="up-sc">✏️ 채점 — 맞은 개수 <input type="number" min="0" inputmode="numeric" data-upr value="'+esc(m[0]||'')+'"> / 전체 <input type="number" min="1" inputmode="numeric" data-upn value="'+esc(m[1]||'')+'"> <button type="button" data-upsave="'+esc(x.id)+'" data-upd="'+ds+'">저장</button>'+(sv?' <b>✓ '+esc(sv)+'</b>':'')+'</div>';}});
      return {h:h,n:n};}
    function upPanelPaint(){var P=$('upPanel');if(!P)return;var A=upState();if(!A){P.querySelector('.upb').innerHTML='<p>불러오는 중…</p>';return;}
      var S=A.S,dn=A.dn,D=(dn>=0&&dn<S.length)?S[dn]:null,DAYS='월화수목금토일',h='';
      P.querySelectorAll('[data-uptab]').forEach(function(b){b.classList.toggle('on',b.dataset.uptab===UPTAB);});
      P.querySelector('.uph p').textContent=D?((D.wl||D.w)+' · '+D.d+'요일 · '+(dn+1)+'일째 · 워크북 이번 주 계획과 같아요'):(dn<0?'곧 시작해요':'준비된 분량을 다 했어요');
      if(UPTAB==='today'){if(!D)h='<div class="upc"><p>오늘은 UP 할 일이 없어요.</p></div>';else{var R=upRows(D,upDay(),true,false);
        h='<div class="upc upday today"><h3>오늘 할 것 <small>'+R.n+' / '+D.items.length+' · 워크북을 풀고 채점한 뒤 ☐를 누르고 맞은 개수를 적어요</small></h3><div class="bar"><i style="width:'+Math.round(R.n/D.items.length*100)+'%"></i></div>'+R.h+'</div>';}}
      else if(UPTAB==='week'){if(!D)h='<div class="upc"><p>이번 주 할 일이 없어요.</p></div>';else{var wi=DAYS.indexOf(D.d),ws=dn-(wi<0?0:wi);
        for(var i=0;i<7;i++){var k=ws+i;if(k<0||k>=S.length)continue;var Dk=S[k],dt=new Date(A.t0.getTime()+k*864e5),ds=upYmd(dt),fut=k>dn,R2=upRows(Dk,ds,k===dn,fut);
          h+='<div class="upc upday'+(k===dn?' today':'')+(fut?' fut':'')+'"><h3>'+esc(Dk.d)+'요일 <small>'+(k===dn?'오늘 · ':'')+(fut?'아직이에요':R2.n+' / '+Dk.items.length)+'</small></h3>'+R2.h+'</div>';}
        h='<p style="font-size:13px;color:#6A5A60;margin:0 0 8px">못 한 날 분량은 주말에 채우고, 그 요일에서 ☐를 눌러요.</p>'+h;}}
      else if(UPTAB==='score'){var M=UPC.m||[],ss=0,sn=0;Object.keys(UPC.s).forEach(function(k){var m=String(UPC.s[k]).split('/');ss+=+m[0]||0;sn+=+m[1]||0;});
        h='<div class="upc"><h3>선생님이 채점한 테스트 <small>80점이면 통과</small></h3>'+(M.length?'<table><tr><th>주차</th><th>종류</th><th>점수</th></tr>'+M.slice().reverse().map(function(x){return '<tr><td>'+esc(x.주차)+'</td><td>'+esc(x.종류)+'</td><td><b style="color:'+(x.종류==='진단'||x.점수>=80?'#1d7a3e':'#b3261e')+'">'+esc(x.점수)+'</b>'+(x.종류!=='진단'&&x.점수<80?' · 재시험':'')+'</td></tr>';}).join('')+'</table>':'<p>아직 점수가 없어요.</p>')+'</div>'
          +'<div class="upc"><h3>내가 채점한 워크북 <small>최근 2주</small></h3>'+(sn?'<p style="font-size:20px;margin:4px 0"><b>'+ss+' / '+sn+'</b> 맞음 ('+Math.round(ss/sn*100)+'%)</p><div class="bar"><i style="width:'+Math.round(ss/sn*100)+'%"></i></div>':'<p>☐를 누른 뒤 맞은 개수를 적으면 여기에 모여요.</p>')+'</div>';}
      else{var G=UPD.guide||[];h='<div class="upc g"><h3>혼자서도 해내는 UP 공부법 <small>워크북 맨 앞 학생 지침서와 같아요</small></h3>'+G.map(function(g,i){return '<h4>'+(i+1)+'. '+esc(g.h)+'</h4><ul>'+g.items.map(function(t){return '<li>'+esc(t).replace(/[*][*](.+?)[*][*]/g,'<b>$1</b>')+'</li>';}).join('')+'</ul>';}).join('')+'</div>';}
      P.querySelector('.upb').innerHTML=h;}
    function upOpen(){var P=$('upPanel');if(!P){P=document.createElement('div');P.id='upPanel';
        P.innerHTML='<div class="upw"><div class="uph"><h2>📘 UP 유니크완전</h2><p></p><button type="button" class="upx" data-upclose>닫기 ✕</button></div><div class="upt"><button type="button" data-uptab="today">오늘</button><button type="button" data-uptab="week">이번 주</button><button type="button" data-uptab="score">내 점수</button><button type="button" data-uptab="guide">지침서</button></div><div class="upb"></div></div>';
        document.body.appendChild(P);}
      P.hidden=false;upPanelPaint();}
    function upFab(){var on=!!(me&&NVR&&NVR.up&&NVR.up.on)&&!TODO_ON,f=$('upFab');if(!on){   /* 2026-12-11 유니크 가로(오늘 할 것 안에 UP 칸이 있음)에선 떠 있는 단추 없음 — 학습여권 단추를 가렸음 */if(f)f.remove();return;}
      if(!f){f=document.createElement('button');f.type='button';f.id='upFab';f.setAttribute('data-upopen','1');f.innerHTML='📘 UP<small>유니크완전</small>';document.body.appendChild(f);}}
    document.addEventListener('click',function(e){
      if(e.target.closest('[data-upopen]')){e.preventDefault();e.stopPropagation();upOpen();return;}
      if(e.target.closest('[data-upclose]')){var P=$('upPanel');if(P)P.hidden=true;tdPaint();upPaintAlt();return;}
      var tb=e.target.closest('[data-uptab]');if(tb){UPTAB=tb.dataset.uptab;upPanelPaint();return;}
      var sv=e.target.closest('[data-upsave]');if(sv&&me){var row=sv.parentNode,r=row.querySelector('[data-upr]').value,n=row.querySelector('[data-upn]').value,ds=sv.dataset.upd,id=sv.dataset.upsave;
        if(r===''||n===''||+r<0||+n<1||+r>+n){toast('맞은 개수와 전체를 바르게 적어요');return;}sv.disabled=true;
        post({action:'upCheck',t:me.t,날짜:ds,id:id,done:true,맞음:+r,전체:+n,기기:CFG.scr}).then(function(j){sv.disabled=false;if(j&&j.ok){UPC.c=j.체크||UPC.c;UPC.s=j.채점||UPC.s;UPC.s[ds+'|'+id]=r+'/'+n;toast('✏️ '+r+' / '+n+' 저장했어요');upPanelPaint();}else toast((j&&j.message)||'저장하지 못했어요');}).catch(function(){sv.disabled=false;toast('인터넷을 확인해 주세요');});}
    },true);
    function upPaintAlt(){if(TODO_ON)return;var tb=$('todayBody');if(!tb)return;var old=$('upAlt');if(old)old.remove();var h=upHtml();if(!h)return;var d=document.createElement('div');d.id='upAlt';d.innerHTML=h;tb.parentNode.insertBefore(d,tb);}
    document.addEventListener('click',function(e){
      var a=e.target.closest('[data-upapp]');if(a){e.preventDefault();e.stopPropagation();tdOpen(a.dataset.upapp);return;}
      var b=e.target.closest('[data-upck]');if(!b||!me)return;e.preventDefault();e.stopPropagation();
      if(b.disabled)return;var id=b.dataset.upck,dd=b.dataset.upd||upDay(),L=(UPC.c[dd]=UPC.c[dd]||[]),on=L.indexOf(id)<0;
      if(on)L.push(id);else L.splice(L.indexOf(id),1);tdPaint();upPaintAlt();if($('upPanel')&&!$('upPanel').hidden)upPanelPaint();
      post({action:'upCheck',t:me.t,날짜:dd,id:id,done:on,기기:CFG.scr}).then(function(r){if(r&&r.ok){UPC.c=r.체크||UPC.c;if(r.채점)UPC.s=r.채점;if(on)toast('✓ 체크했어요 · 선생님도 바로 봐요');if($('upPanel')&&!$('upPanel').hidden)upPanelPaint();}else{toast((r&&r.message)||'저장하지 못했어요');var k=L.indexOf(id);if(on&&k>=0)L.splice(k,1);if(!on)L.push(id);tdPaint();upPaintAlt();}}).catch(function(){toast('인터넷을 확인해 주세요 · 체크가 저장되지 않았어요');});
    },true);
    function tdOpen(name){var t=nvApp(name);if(!t)return toast(name+' — 학습 사이트에서 찾아요');if(nvMk(name)==='IXL'&&NV100X){var cid=NV100X.id;try{navigator.clipboard.writeText(cid).catch(function(){});}catch(eC){}toast('🔎 IXL 검색창에 '+cid+' 를 넣으면 바로 나와요 · Search '+cid);}t.click();}
    if($('nvTodo'))$('nvTodo').addEventListener('click',function(e){
      if(e.target.closest('[data-nv100]'))return;   /* IXL 100 다 했어요 · 다른 스킬 = 아래 공용 처리 */
      var ca=e.target.closest('[data-tdapp]');if(ca){e.preventDefault();tdOpen(ca.dataset.tdapp);return;}
      var row=e.target.closest('.td-row');if(!row||!me)return;e.preventDefault();
      if(row.dataset.tdk==='gate'){var hh=$('hero');if(hh)hh.click();return;}
      var ap=(row.dataset.tdapps||'').split('|').filter(Boolean);if(!ap.length)return;
      var pick=ap.filter(function(a){return !opened[a];})[0]||ap[0];tdOpen(pick);
    });
    /* 2026-12-02 미션 자동 체크: 앱 시간은 서버가 런처 기록으로 자동으로 셈(MISSIONAUTO_Functions.gs).
       앱을 쓰고 런처로 돌아오면 그 앱의 그로스플랜 미션을 한 번 물어봄 — [✓ 미션 끝냈어요] 한 번 누르기 */
    function nvMk(n){n=String(n||'').toLowerCase().replace(/[^a-z0-9가-힣]/g,'');if(!n)return '';if(n.indexOf('ixl')>=0)return 'IXL';if(n.indexOf('autovoca')>=0||n.indexOf('오토보카')>=0)return 'AutoVoca';if(n.indexOf('classcard')>=0||n.indexOf('클래스카드')>=0||n.indexOf('quizbattle')>=0)return 'ClassCard';if(n.indexOf('class5')>=0)return 'Class5';if(n.indexOf('raz')>=0)return 'RAZ';return n;}
    function nvAskClose(){var x=$('nvAsk');if(x)x.remove();}
    function nvAsk(){
      if(!me||!me.last||!me.last.t||me.last.asked||!$('nvNext'))return;
      var L=me.last,mins=Math.round((Date.now()-L.t)/60000);if(mins<3)return;
      L.asked=1;lsSet(KEY,me);
      var P=NVR&&NVR.플랜,k=nvMk(L.n),m=null;
      if(P&&P.미션)P.미션.forEach(function(x){if(!m&&!x.완료&&nvMk(x.앱)===k)m=x;});
      if(!m){toast('⏱ '+L.n+' '+mins+'분 — 이번 주 미션에 자동으로 들어가요 · Counted automatically');return;}
      nvAskClose();var d=document.createElement('div');d.id='nvAsk';d.className='nv-ask';d.setAttribute('role','dialog');
      d.innerHTML='<div class="nva-b"><div class="nva-t">⏱ '+esc(L.n)+' <b>'+mins+'분</b> 했어요 <small>Great work!</small></div><div class="nva-m"><small>🎯 이번 주 미션 · My mission</small><b>'+esc(m.제목)+'</b></div><div class="nva-q">이 미션을 끝냈나요? · Did you finish it?</div><div class="nva-btn"><button type="button" class="ok" data-nva="1">✓ 미션 끝냈어요 · Done</button><button type="button" data-nva="0">오늘은 여기까지 · Not yet</button></div><div class="nva-s">시간은 자동으로 기록돼요 · Time is saved automatically</div></div>';
      document.body.appendChild(d);
      d.onclick=function(e){var b=e.target.closest('[data-nva]');if(e.target===d){nvAskClose();return;}if(!b)return;
        if(b.dataset.nva!=='1'){nvAskClose();toast('👍 '+mins+'분 기록됐어요 · Saved');return;}
        b.disabled=true;b.textContent='저장 중…';
        post({action:'gpMark',t:me.t,통합ID:me.uid,플랜ID:P.id,항목ID:m.id,done:true}).then(function(r){nvAskClose();toast(r&&r.ok?'🎉 미션 완료! · Mission done':((r&&r.message)||'저장하지 못했어요'));if(r&&r.ok){m.완료=true;}}).catch(function(){nvAskClose();toast('네트워크 오류 — 학습여권에서 체크해요');});
      };
    }
    document.addEventListener('visibilitychange',function(){if(!document.hidden&&me)setTimeout(nvAsk,600);});
    function paintToday(r,fresh){
      $('todayBody').dataset.got='1';
      if(fresh){
          if(r.도장목록)ST={uid:me.uid,list:r.도장목록};
          if(gate&&r.오늘도장>0&&!gl().ok){gs({open:1,ok:1,at:hm(),srv:1});paintGate();paintFlow();toast(CFG.gateLock?'학습여권 도장 확인! 학습 사이트가 열렸어요':'학습여권 도장 확인! · Stamp found');}
          else if(gate)paintGate();
      }
        var ids=r.아이디||{};
        [].forEach.call(document.querySelectorAll('.myid'),function(el){var v=ids[el.dataset.id];el.textContent=v?'내 아이디 · '+v:'';});
        var T=r.할일||[],h='';
        h+=T.length?'<ul>'+T.map(function(x){return '<li><span class="due">'+esc(x.마감일?x.마감일.slice(5).replace('-','/')+' 까지':'')+'</span><b>'+esc(x.앱)+'</b> '+esc(x.내용)+(x.레벨?' <span class="lv">'+esc(x.레벨)+'</span>':'')+(x.분?' <span class="lv">· '+x.분+'분</span>':'')+'</li>';}).join('')+'</ul>':'<p class="empty">선생님이 준 과제는 없어요 · No tasks from your teacher</p>';
        if(r.미션&&r.미션.length&&!$('meter'))h+='<h4>이번 주 미션 · This week'+(r.진행?' — '+r.진행.pct+'%':'')+'</h4><div class="chips">'+r.미션.map(function(m){return '<span class="'+(m.한날>=m.목표?'ok':'')+'">'+esc(m.이름)+' '+m.한날+'/'+m.목표+'일'+(m.오늘?' ✓':'')+'</span>';}).join('')+'</div>';
        if(r.ixl100&&r.ixl100.다음&&r.ixl100.다음.length)h+='<h4>IXL 100 · '+esc(r.ixl100.회차)+'회차 — '+r.ixl100.남은+'개 남음</h4><div class="chips">'+r.ixl100.다음.map(function(d){return '<span>'+esc(d.코드)+' '+esc(d.이름)+' <b>'+esc(d.id)+'</b></span>';}).join('')+'</div>';
        if(r.ixl&&r.ixl.length)h+='<h4>IXL 다음 레벨 · Next</h4><div class="chips">'+r.ixl.map(function(x){return '<span>'+esc(x.과목)+' → '+esc(x.다음)+'</span>';}).join('')+'</div>';
        $('todayBody').innerHTML=h;
        if(!r.up)UPC=null;upPaintAlt();upFab();   // 2026-12-05 UP (엠베스트 런처 등 nvTodo 없는 화면)
        var US=r.사용||{},mx=0;Object.keys(US).forEach(function(k){if(US[k]>mx)mx=US[k];});
        [].forEach.call(document.querySelectorAll('.uses'),function(el){var n=US[el.dataset.use]||0,d='';for(var i=0;i<Math.min(n,5);i++)d+='●';for(i=n;i<5;i++)d+='○';
          el.className='uses'+(n===0?' u0':n===mx&&n>=3?' ustar':'');el.innerHTML=n===0?'이번 주 첫 도전!':(n===mx&&n>=3?'★ ':'')+'<i>'+d+'</i> '+n+'번';});
        var M=r.미션||[],dn=0,gl0=0;M.forEach(function(m){gl0+=+m.목표||0;dn+=Math.min(+m.한날||0,+m.목표||0);});
        var SK=r.연속||{},sb=$('streak');if(sb){sb.hidden=!(SK.주||SK.이번달);sb.innerHTML=(SK.주>=2?'<b>🔥 '+SK.주+'주 연속</b>':SK.주===1?'<b>🌱 이번 주 출석</b>':'')+(SK.이번달?'<span>이번 달 '+SK.이번달+'일 출석</span>':'');me.streak=SK;}
        var mt=$('meter');if(mt){mt.hidden=!gl0;if(gl0)mt.innerHTML='<b>이번 주 미션 <small>This week</small></b><span class="bar"><i style="width:'+Math.round(dn*100/gl0)+'%"></i></span><em>'+dn+' / '+gl0+'</em>';}
        nvPaint(r);
    }
    /* 2026-11-24 원장님 "학생 런처 속도": 로그인 직후 가벼운 것(core: 아이디 · 오늘 도장)을 먼저 그리고, 미션 · 연속 출석 · 과제는 뒤따라 채움 */
    function paintCore(r){
      if(!me||!r||!r.ok)return;
      if(r.도장목록)ST={uid:me.uid,list:r.도장목록};
      if(gate&&r.오늘도장>0&&!gl().ok){gs({open:1,ok:1,at:hm(),srv:1});paintFlow();toast(CFG.gateLock?'학습여권 도장 확인! 학습 사이트가 열렸어요':'학습여권 도장 확인! · Stamp found');}
      if(gate)paintGate();
      var ids=r.아이디||{};
      [].forEach.call(document.querySelectorAll('.myid'),function(el){var v=ids[el.dataset.id];el.textContent=v?'내 아이디 · '+v:'';});
    }
    function load(force){
      if(!me)return;
      if(lastUid!==me.uid){delete $('todayBody').dataset.got;lastLoad=0;lastUid=me.uid;}   // 학생이 바뀌면 처음부터 (앞 학생 화면·45초 건너뛰기가 남지 않게)
      /* 앱에서 돌아올 때(UTabResume·화면 다시 보임)마다 서버를 부르던 것 → 45초 안이면 건너뜀. 도장 확인을 기다리는 중이면 그대로 바로 부름 */
      if(!force&&$('todayBody').dataset.got&&Date.now()-lastLoad<45000&&(!gate||gl().ok))return;
      lastLoad=Date.now();
      if(!$('todayBody').dataset.got){var cc=lsGet('utab_tab_'+me.uid);if(cc&&cc.d===day()&&cc.r)paintToday(cc.r,false);else{$('todayBody').innerHTML='불러오는 중… · Loading';
        var cu=me.uid;post({action:'tabStudent',t:me.t,화면:CFG.scr,part:'core'}).then(function(r){if(me&&me.uid===cu&&!$('todayBody').dataset.got)paintCore(r);}).catch(function(){});}}
      post({action:'tabStudent',t:me.t,화면:CFG.scr,fresh:force?1:0}).then(function(r){
        if(!me)return;
        if(!r||!r.ok){lastLoad=0;if(r&&/다시/.test(r.message||'')){end(true);toast(r.message);return;}if(!$('todayBody').dataset.got)$('todayBody').innerHTML='<p class="empty">'+esc((r&&r.message)||'못 불러왔어요')+'</p>';return;}
        paintToday(r,true);
        lsSet('utab_tab_'+me.uid,{d:day(),r:r});
      }).catch(function(){lastLoad=0;if(!$('todayBody').dataset.got)$('todayBody').innerHTML='<p class="empty">'+(navigator.onLine===false?'인터넷이 끊겼어요 · 와이파이 확인':'인터넷이 느려요 · 잠시 뒤 다시')+'</p>';});
    }
    function paintFlow(){var cur=false;[].forEach.call(document.querySelectorAll('.flowrow .step'),function(st){
      var k=st.dataset.k,ap=st.dataset.apps,done=false;
      if(me){if(k==='gate')done=!gate||!!gl().ok;if(ap)done=ap.split('|').some(function(a){return opened[a];});}
      st.classList.toggle('sdone',done);st.classList.toggle('snow',!!me&&!done&&!cur&&(k||ap)?(cur=true):false);});try{tdPaint();}catch(eT){}}
    /* 2026-12-02 원장님 "학습창 단추처럼 앱으로 되돌아가는 단추도 — 학습여권에 입력하고 공부하다가 다시 돌아가 입력하다가 앱에 들어가도 모두 쉽게"
       마지막에 연 공부 앱을 기억 → 첫 화면 「↩ 하던 앱으로」 · 학습여권의 같은 단추(주소 ?reopen=1 로 돌아오면 바로 다시 열기) · 떠 있는 단추 📓 여권(UTabPass) */
    function setLast(a,name,how){if(!me||!name||name==='QR'||a.id==='hero'||a.id==='meRep')return;me.last={n:name,pkg:how==='app'?(a.dataset.pkg||''):'',href:a.href||'',web:how==='web',t:Date.now()};lsSet(KEY,me);paintRet();}
    function paintRet(){var r=$('retApp');if(!r)return;var L=me&&me.last;r.hidden=!(L&&L.n);if(L&&L.n)r.innerHTML='↩ 하던 앱으로 <b style="color:#6B3F69">'+esc(L.n)+'</b><small style="margin-left:auto;color:#8A8577;font-weight:600">Back to my app</small>';}
    function reopenLast(){var L=me&&me.last;if(!L||!L.n)return;log(L.pkg?'앱':'웹',L.n,'하던 앱으로');mark(L.n);toast('↩ '+L.n+' 다시 열기 · Back to '+L.n);
      if(L.pkg&&N)N.openApp(L.pkg);else if(L.web&&N)N.openWeb(L.href);else if(L.href&&L.href.slice(-1)!=='#')location.href=L.href;}
    window.UTabPass=function(){var h=$('hero');if(me&&h)h.click();};
    if($('retApp'))$('retApp').onclick=function(e){e.preventDefault();reopenLast();};
    function mark(name){if(!me||!name||name==='QR')return;opened[name]=opened[name]||hm();me.opened=opened;lsSet(KEY,me);[].forEach.call(document.querySelectorAll('[data-log]'),function(a){if(a.dataset.log===name)a.classList.add('opened');});paintFlow();}

    /* 앱 사용법 팝업 — 시작 전 · 잠겨 있어도 읽을 수 있음 */
    var howTile=null;
    document.addEventListener('click',function(e){
      var h=e.target.closest('.howto');if(!h)return;
      e.preventDefault();e.stopPropagation();
      var g=(CFG.guides||{})[h.getAttribute('data-how')];if(!g)return;
      howTile=h.closest('a.tile');
      var hs=howTile&&howTile.querySelector('.stamp');$('howArt').innerHTML=hs?hs.outerHTML:'<img class="sheetart" src="/art/icons/howto.webp" alt="">';$('howBox').style.setProperty('--c',howTile?getComputedStyle(howTile).getPropertyValue('--c'):'');
      $('howT').innerHTML=esc(g.nm||h.getAttribute('data-how'))+'<small>'+esc(g.en)+'</small>';
      $('howB').innerHTML=(g.how.length?'<div class="hw ok"><h4>✔ 이렇게 해요 · How to use</h4><ul>'+g.how.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>':'')
        +(g.care.length?'<div class="hw no"><h4>⚠ 주의해요 · Watch out</h4><ul>'+g.care.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>':'');
      $('howBox').classList.add('on');
    },true);
    $('howNo').onclick=function(){$('howBox').classList.remove('on');};
    $('howGo').onclick=function(){$('howBox').classList.remove('on');if(howTile)howTile.click();};

    /* 타일 누르기: 시작 전이면 막음 → 학습여권 먼저 → 앱/웹 열기 + 기록 */
    var heroAt=0;addEventListener('pageshow',function(){heroAt=0;var hg=document.querySelector('#hero .go');if(hg&&hg.dataset.t)hg.innerHTML=hg.dataset.t;});
    document.addEventListener('click',function(e){
      if(e.target.closest('#gateOk')){recheck(function(L){if(L&&L.length){gs({open:1,ok:1,at:hm(),srv:1});toast('도장 확인! 출석 완료 · Checked in');}else{var g=gl();g.open=2;gs(g);}});return;}
      if(e.target.closest('#gateRe')){recheck(function(L){var g=gl();if(L&&L.length&&!g.ok){gs({open:1,ok:1,at:hm(),srv:1});toast('도장 확인! 출석 완료 · Checked in');}else if(L&&L.length)toast('도장 '+L.length+'개 확인 · '+L.map(function(x){return x.앱;}).join(', '));else if(!g.ok)toast('아직 도장이 안 보여요 · 학습여권에서 저장했나요?');});return;}
      if(e.target.closest('#gateSelf')){gs({open:1,ok:1,at:hm()});paintGate();paintFlow();toast('출석 완료! 오늘도 힘내요 · Checked in');return;}
      if(e.target.closest('#gateUndo')){gs({open:1});paintGate();paintFlow();toast('되돌렸어요 · 학습여권에서 도장을 찍어요');return;}
      var gx=e.target.closest('[data-gx]');if(gx){var gk=gx.getAttribute('data-gx');if(armK===gk&&Date.now()-armT<5000)cancelStamp(gk);else{armK=gk;armT=Date.now();paintGate();setTimeout(function(){if(armK===gk&&Date.now()-armT>=5000){armK='';paintGate();}},5100);}return;}
      if(e.target.closest('[data-nvgo]')){e.preventDefault();if(NV100X){var cid=NV100X.id;try{navigator.clipboard.writeText(cid).catch(function(){});}catch(eC){}toast('🔎 IXL 검색창에 '+cid+' 를 넣으면 바로 나와요 · Search '+cid);}if(NVT)NVT.click();return;}
      var n1=e.target.closest('[data-nv100]');if(n1){e.preventDefault();if(!me||!NV100X)return;
        if(n1.dataset.nv100==='skip'){NV100I++;nvPaint();return;}
        var dd=NV100X,u0=me.uid;n1.disabled=true;n1.textContent='저장 중…';
        post({action:'tab100Done',t:me.t,id:dd.id}).then(function(r){if(!me||me.uid!==u0)return;if(r&&r.ok){if(NVR)NVR.ixl100=r.ixl100;NV100I=0;toast('🎉 '+dd.코드+' 끝! 다음 스킬로 · Next skill');}else toast((r&&r.message)||'저장하지 못했어요');nvPaint();}).catch(function(){toast('네트워크 오류 · 다시 눌러요');nvPaint();});
        return;}
      var a=e.target.closest('[data-log],[data-qr]');if(!a)return;
      if(!me){e.preventDefault();toast('먼저 내 이름을 눌러 시작해요 · Start with your name');$('q').focus();scrollTo(0,0);return;}
      var name=a.dataset.log||'';
      if(name==='하루국어'&&a.classList.contains('hk-off')){e.preventDefault();if(window.UTabKor)window.UTabKor();toast('하루국어는 선생님과 함께 시작해요 🌱 · Start with your teacher');return;}   /* 2026-12-24 */
      /* 2026-11-02 학원 앱(텍스트 아틀리에): 로그인한 학생 열쇠를 주소 끝 #h= 로 넘겨 그 학생 기록으로 바로 열림 */
      if(a.dataset.pass&&me&&me.t){a.href=String(a.getAttribute('href')).split('#')[0]+'#h='+encodeURIComponent(JSON.stringify({t:me.t,ck:me.ck||'',uid:me.uid,name:me.name,ac:CFG.acad,back:location.href.split('#')[0],dev:(a.dataset.log==='하루국어'&&info.name)||undefined}));}   /* 2026-12-05 ck(학습여권 라이트 읽기 표)도 넘김 — 하루영단어가 Cloudflare 에서 바로 확인(구글 왕복 없이) */
      if(a.id==='hero'){   /* 2026-11-18 학습여권이 늦게 열릴 때 여러 번 누르면 요청이 겹쳐 더 늦어짐 → 20초 안의 두 번째부터는 막고 '여는 중' 표시 */
        if(heroAt&&Date.now()-heroAt<20000){e.preventDefault();toast('학습여권을 여는 중이에요 · 잠시만 기다려요 · Opening…');return;}
        heroAt=Date.now();var hg=a.querySelector('.go');if(hg){hg.dataset.t=hg.dataset.t||hg.innerHTML;hg.innerHTML='여는 중… · Opening';}
        setTimeout(function(){heroAt=0;if(hg&&hg.dataset.t)hg.innerHTML=hg.dataset.t;},20000);
        if(me&&me.last&&me.last.n)a.href=String(a.href).replace(/&ret=[^&]*/,'')+'&ret='+encodeURIComponent(me.last.n);
        if(me)a.href=String(a.href).replace(/&ap=[^&]*/,'')+'&ap='+encodeURIComponent(Object.keys(opened||{}).filter(function(k){return k!=='QR';}).slice(0,20).join(','));   /* 2026-12-03 학습여권 라이트: 오늘 연 앱을 미리 골라 둠 */   /* 2026-12-02 학습여권 「↩ 하던 앱으로」 단추 이름 */
        if(gate){var g=gl();g.open=1;gs(g);setTimeout(paintGate,600);}log('웹',name);return;}
      if(gate&&CFG.gateLock&&!gl().ok&&(a.closest('.right')||a.hasAttribute('data-qr'))){e.preventDefault();a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake');toast('학습여권 도장부터 찍어요! · Stamp your passport first');return;}
      if(a.hasAttribute('data-qr')){e.preventDefault();if(N)N.scanQr();return;}
      if(a.dataset.onlyApp&&!(a.dataset.pkg&&N)){e.preventDefault();toast('이 태블릿에 아직 설치되지 않은 앱이에요 · 선생님께 말해요');return;}
      var via=e.target.closest('[data-via]');
      if(a.dataset.webOff){if(a.dataset.pkg&&N)via=null;else if(a.dataset.webOff==='1')toast('강의 영상은 EBS 앱이 있어야 재생돼요 · 선생님께 EBS 앱 설치를 말해요');}   // 2026-11-13 EBS 웹 → 앱으로
      var go=slam(a);
      if(via&&via.dataset.via==='web'){log('웹',name);mark(name);setLast(a,name,'web');if(N){e.preventDefault();go(function(){N.openWeb(a.href);});}else if(go.on){e.preventDefault();go(function(){location.href=a.href;});}return;}
      if(a.dataset.pkg&&N){e.preventDefault();log('앱',name);mark(name);setLast(a,name,'app');go(function(){N.openApp(a.dataset.pkg);});return;}
      var lp=log('웹',name);mark(name);setLast(a,name,'link');
      if(a.href&&a.getAttribute('href')!=='#'){e.preventDefault();var to=a.href,wait=function(){var dn=false,f=function(){if(!dn){dn=true;location.href=to;}};lp.then(f,f);setTimeout(f,1200);};if(go.on)go(wait);else wait();}   /* 2026-12-11 기록이 닿은 뒤 열기 (위 log 설명) */
    });

    /* 2026-11-01 개성: 앱을 열 때 '쾅' 비자 도장 (0.45초 뒤 열림) */
    function slam(a){
      var st=a.querySelector('.stamp'),f=function(cb){cb();};f.on=false;
      if(!st||!H.classList.contains('stamp-on')||matchMedia('(prefers-reduced-motion: reduce)').matches)return f;
      var o=$('slam'),c=getComputedStyle(a).getPropertyValue('--c')||'#4B2E4F';
      o.innerHTML='<div class="sl" style="--c:'+c.trim()+'">'+st.outerHTML+'<b>'+esc(a.dataset.log||'')+'</b></div>';
      o.classList.remove('on');void o.offsetWidth;o.classList.add('on');
      var g=function(cb){setTimeout(function(){cb();setTimeout(function(){o.classList.remove('on');},400);},450);};g.on=true;return g;
    }
    /* 오늘의 여권 페이지: 오늘 연 앱 도장을 비자 면처럼 */
    function passPage(){
      var L=Object.keys(opened).filter(function(k){return k!=='QR';});
      if(!L.length)return '<p class="pp-empty">오늘 연 앱이 아직 없어요 · No stamps yet</p>';
      return '<div class="pp-grid">'+L.map(function(k,i){
        var t=document.querySelector('.right [data-log="'+k.replace(/"/g,'')+'"]'),st=t&&t.querySelector('.stamp'),c=t?getComputedStyle(t).getPropertyValue('--c').trim():'';
        var rot=((i*37)%17)-8;
        return '<div class="pp" style="--c:'+(c||'#4B2E4F')+';transform:rotate('+rot+'deg)">'+(st?st.outerHTML:'<span class="pp-dot"></span>')+'<b>'+esc(k)+'</b><small>'+esc(typeof opened[k]==='string'?opened[k]:'')+'</small></div>';
      }).join('')+'</div>';
    }
    /* 수업 끝 정리 체크: 연 앱마다 로그아웃 + 정리 항목 → 끝 기록 · 서버 로그인 끊기 → 수고했어요 → 첫 화면 */
    function openFin(){
      var L=Object.keys(opened);
      var fl=document.querySelectorAll('.flowrow .step'),fd=document.querySelectorAll('.flowrow .step.sdone').length;
      $('finPage').innerHTML='<div class="pp-head"><b>'+esc(me.name)+'의 오늘 여권 페이지</b><span>'+esc(me.at||'')+' ~ '+hm()+(fl.length?' · 오늘의 순서 '+fd+'/'+fl.length:'')+(me.streak&&me.streak.주>=2?' · 🔥 '+me.streak.주+'주 연속':'')+'</span></div>'+passPage();
      var autoOut=!!(N&&N.canClear&&N.canClear());   // 2026-11-19 이 태블릿은 끝날 때 앱 로그인을 저절로 지움 → 로그아웃 줄은 체크된 채 안내만
      $('finApps').innerHTML=autoOut?(L.length?'<label class="ck app"><input type="checkbox" data-auto="1" checked disabled><span><b>앱 로그아웃은 저절로 돼요 ✓</b><small>'+esc(L.join(' · '))+' — logged out automatically</small></span></label>':''):L.map(function(k){return '<label class="ck app"><input type="checkbox"><span><b>'+esc(k)+' 로그아웃</b><small>Logged out of '+esc(k)+'</small></span></label>';}).join('');
      [].forEach.call(document.querySelectorAll('#finBox input[type=checkbox]'),function(c){c.checked=!!c.dataset.auto;});
      [].forEach.call(document.querySelectorAll('#finBox label[data-lo]'),function(l){l.style.display=autoOut?'none':'';l.querySelector('input').checked=autoOut;});if($('finPin'))$('finPin').value='';if($('finGate'))$('finGate').hidden=true;$('finErr').textContent='';$('finBox').classList.add('on');
    }
    $('finBtn').onclick=openFin;$('endBtn').onclick=openFin;
    if(V2==='a'){var qb=document.querySelector('.sbar .qr');if(qb&&!qb.classList.contains('v2ico')){var qs=qb.querySelector('svg');qb.title='QR 스캔';if(qs)qb.innerHTML=qs.outerHTML;qb.classList.add('v2ico');}   /* 12-18 QR도 동그란 아이콘 단추 */
      var tb=document.querySelector('.sbar .tmb');if(tb){tb.title='타이머 · Timer';tb.textContent='⏱';tb.classList.add('v2ico');}
      [].forEach.call(document.querySelectorAll('footer.nvf .door'),function(d){d.title=d.textContent.trim();var sv=/부모/.test(d.title)?null:d.querySelector('svg');var em=/부모/.test(d.title)?'👪':(d.textContent.match(/^\s*(\S+)/)||[])[1]||'';d.innerHTML=sv?sv.outerHTML:em;d.classList.add('v2ico');});
      var SB=document.querySelector('.sbar .clock');if(SB)[].forEach.call(document.querySelectorAll('footer.nvf .door'),function(d){d.classList.add('v2door');SB.parentNode.insertBefore(d,SB);});}
    if($('v2Home'))$('v2Home').onclick=function(){document.documentElement.classList.remove('v2-apps','v2-tools');scrollTo(0,0);var b=$('nvTodo');if(b)b.scrollTop=0;};
    if($('v2Apps'))$('v2Apps').onclick=function(e){e.stopPropagation();document.documentElement.classList.toggle('v2-apps');};
    document.addEventListener('click',function(e){if(e.target.closest('[data-v2close]')){document.documentElement.classList.remove('v2-apps');}});
    if($('v2Tool'))$('v2Tool').onclick=function(e){e.stopPropagation();document.documentElement.classList.toggle('v2-tools');};
    document.addEventListener('click',function(e){if(document.documentElement.classList.contains('v2-tools')&&!e.target.closest('.grid.tools,#v2Tool'))document.documentElement.classList.remove('v2-tools');});
    /* 2026-12-04 원장님 '학습여권 들어가는 단추가 어려워졌다' — 아래 줄 큰 단추 · 도장 안내 칸 = 학습 사이트 판의 학습여권(#hero)과 같은 곳 */
    if($('footPass'))$('footPass').onclick=function(){var h=$('hero');if(me&&h)h.click();};
    if(gate)gate.addEventListener('click',function(e){if(!gate.classList.contains('go')||e.target.closest('button'))return;var h=$('hero');if(me&&h)h.click();});
    // 2026-11-06 원장님: 엠베스트 ↔ 유니크 오가는 단추 — 로그인 그대로 넘겨주고 이 화면 기록은 조용히 비움(서버 로그아웃 안 함 · 열쇠를 그대로 씀)
    $('swapAc').onclick=function(){if(!me)return;var w={t:me.t,ck:me.ck||'',uid:me.uid,name:me.name,학년:me.학년,학원:me.학원};log('전환',OTHER==='mbest'?'엠베스트로':'유니크로','');clearTimeout(backT);me=null;lsSet(KEY,null);go(OTHER,w);};
    $('finNo').onclick=function(){$('finBox').classList.remove('on');};
    $('finOk').onclick=function(){
      if(![].every.call(document.querySelectorAll('#finBox input[type=checkbox]'),function(c){return c.checked;})){$('finErr').textContent='아직 체크 안 한 항목이 있어요 · Check every item';return;}
      if(CFG.acad==='mbest'&&me&&!me.outDone){   // 2026-11-10 다 했어요 = 하원 · 오늘 공부 기록 0건이면 막힘
        var pinEl=$('finPin'),pin=pinEl?pinEl.value.trim():'';$('finOk').disabled=true;$('finErr').textContent='🏠 하원 찍는 중…';
        attOut(pin).then(function(r){
          $('finOk').disabled=false;
          if(r&&r.gate){$('finErr').textContent=r.message||'오늘 한 공부를 먼저 기록해요';if($('finGate'))$('finGate').hidden=false;return;}
          if(r&&!r.ok&&!/이미 하원/.test(r.message||'')){$('finErr').textContent=(r.message||'하원을 찍지 못했어요')+'\\n선생님께 말해 주세요';return;}
          me.outDone=true;toast('🏠 하원 ✅ · 수고했어요');finish();
        }).catch(function(){$('finOk').disabled=false;$('finErr').textContent='연결이 안 돼요 · 인터넷 확인 후 다시 눌러요';});
        return;
      }
      finish();
    };
    function finish(){
      $('byePage').innerHTML=passPage();$('finBox').classList.remove('on');$('bye').classList.add('on');end(false);
      setTimeout(function(){$('bye').classList.remove('on');},3600);
    }
    function end(auto){
      var visit=me&&me.back||(N&&info.acad&&info.acad!==CFG.acad);var bk=me&&me.back;
      if(me){log('끝',Object.keys(opened).join(', '),auto?'자동':'');var t=me.t;setTimeout(function(){post({action:'tappLogout',t:t}).catch(function(){});},800);}
      // 2026-11-19 원장님: 다음 학생에게 앞 학생의 학습앱 로그인이 남아 불편 → 끝날 때 학습앱 데이터를 지워 로그아웃 (공용 계정·본사 강의 앱은 keepLogin 으로 남김)
      if(me&&N&&N.clearLogins){try{var cr=JSON.parse(N.clearLogins(JSON.stringify(keepPk))||'{}');log('로그인 지우기',cr.ok?String(cr.n||0)+'개':(cr.why||''),'');}catch(e){}}
      me=null;lsSet(KEY,null);lsSet(GK,null);opened={};ST=null;armK='';
      clearTimeout(backT);if(visit)backT=setTimeout(function(){goBack(bk);},auto?1000:2700);   // 다른 학원 화면이었으면 이 태블릿 기본 화면으로
      $('todayBody').dataset.got='';
      [].forEach.call(document.querySelectorAll('.myid'),function(el){el.textContent='';});
      [].forEach.call(document.querySelectorAll('.opened'),function(el){el.classList.remove('opened');});
      paint();scrollTo(0,0);
    }
    /* 저절로 끝: 시작 3시간 뒤 · 런처 화면에서 20분 동안 손대지 않으면 (다음 학생 보호) */
    setInterval(function(){if(me&&(Date.now()-me.ts>3*3600000||(!document.hidden&&Date.now()-idle>1200000)))end(true);
      else if(!me&&N&&info.acad&&info.acad!==CFG.acad&&!document.hidden&&Date.now()-idle>180000)N.home();},30000);   // 다른 학원 화면에 3분 비어 있으면 기본 화면으로
    if(me&&Date.now()-me.ts>3*3600000)end(true);else paint();
  }

  /* ═════ 선생님 ═════ */
  function teacher(){
    window.UTabHome=function(){if(N)N.home();};
    window.UTabResume=function(){scan();};
    if(N)setInterval(function(){if(Date.now()-idle>600000&&!$('pinBox').classList.contains('on')){try{sessionStorage.removeItem('ttab_ok');}catch(x){}N.home();}},30000);
    document.addEventListener('click',function(e){
      var q=e.target.closest('[data-qr]');if(q&&N){e.preventDefault();N.scanQr();return;}
      var w=e.target.closest('[data-via="web"]');if(w&&N){e.preventDefault();N.openWeb(w.closest('a').href);return;}
      var a=e.target.closest('a[data-pkg]');if(a&&a.dataset.pkg&&N){e.preventDefault();N.openApp(a.dataset.pkg);return;}
      var o=e.target.closest('a[data-only-app]');if(o){e.preventDefault();scan();if(o.dataset.pkg&&N){N.openApp(o.dataset.pkg);return;}toast((o.dataset.nm?'「'+o.dataset.nm+'」 ':'')+'앱을 이 태블릿에서 못 찾았어요 · 🔧 설치 앱에서 이름 확인 → 없으면 관리 모드에서 설치');return;}
      var s=e.target.closest('a[data-student]');if(s){try{sessionStorage.removeItem('ttab_ok');}catch(x){}if(N){e.preventDefault();N.home();}}
    });
    function paintInfo(){
      if(!N)return;
      try{info=JSON.parse(N.info());}catch(e){}
      $('devInfo').innerHTML='이름 <b>'+esc(info.name||'(없음)')+'</b> · 학원 <b>'+(info.acad==='mbest'?'엠베스트':info.acad==='unique'?'유니크':'(없음)')+'</b> · 앱 '+esc(info.version)
        +'<br>잠금 '+(info.owner?'<b>켜짐</b> (기기 소유자)':'<b style="color:#A33">약함</b> — 초기화 후 설치 QR 로 설치해야 완전 잠금')
        +' · 허용 앱 '+((info.pkgs||[]).length)+'개'+(info.maint?' · <b>관리 모드 중</b>':'')+(info.ppin?' · 학부모 PIN <b>있음</b>'+(info.parentLeft>0?' (부모님 시간 중)':''):'')+' · 떠 있는 단추 '+(info.overlay===true?'<b>켜짐</b>':info.overlay===false?'<b style="color:#A33">꺼짐</b>':'(앱 업데이트 필요)')+' · 화면 엔진 Chrome '+((navigator.userAgent.match(/Chrome\\/(\\d+)/)||[])[1]||'?')+(info.safe?' · <b style="color:#A33">안전 모드(글자가 일그러질 수 있음)</b>':'');
      if(window.UTabDevDup&&UTabDevDup.length)$('devInfo').innerHTML+='<br><b style="color:#A33">⚠ 같은 번호 「'+esc(info.name)+'」를 쓰는 태블릿이 또 있어요 ('+UTabDevDup.map(function(x){return esc(x.모델||x.앱)+' · '+esc(String(x.마지막).slice(5,16));}).join(', ')+') → 이름 · 학원 정하기로 바꿔 주세요</b>';
      else if(info.name&&!info.did)$('devInfo').innerHTML+='<br><small>번호 겹침 확인은 앱 업데이트 뒤부터 돼요 (앱 업데이트 확인)</small>';
      $('devInfo').innerHTML+='<br>플레이스토어 학원 계정 '+(info.gacct==='yes'?'<b style="color:#1F6A3A">✓ 로그인됨</b>':info.gacct==='no'?'<b style="color:#A33">✗ 없음</b> — 관리 모드 15분 → 플레이스토어에서 학원 계정으로 로그인':info.gacct==='perm'?'<b style="color:#A33">? 확인 권한 필요</b> — 아래 「스토어 계정 확인」을 눌러 허용':info.gacct==='err'?'<b>? 확인 안 됨</b>':'(앱 업데이트 필요)');
      if(!info.owner&&info.guard!==undefined)$('devInfo').innerHTML+='<br>'+(info.fire?'<b>Fire 태블릿</b> · ':'')+'유니크 지킴이 '+(info.guard?'<b style="color:#1F6A3A">✓ 켜짐</b> — 허용 안 된 앱·아마존 홈·설정이 열리면 런처로 돌아와요':'<b style="color:#A33">✗ 꺼짐</b> — 아래 「유니크 지킴이 켜기」 (이게 꺼져 있으면 홈 버튼으로 빠져나갈 수 있어요)')+(info.webInApp?' · 학습 사이트는 <b>앱 안 웹 화면</b>으로 열려요':'');
      if(info.ixl!==undefined)$('devInfo').innerHTML+='<br>IXL 앱 '+(!info.ixl?'(안 깔림)':ixlNew(info.ixl)?'<b style="color:#A33">'+esc(info.ixl)+' ⚠ 새 버전</b> — 느려질 수 있어요 · 8.2.3 이 문제없는 버전':'<b style="color:#1F6A3A">'+esc(info.ixl)+' ✓</b>')+(info.ixl?' — 「IXL 자동 업데이트 끄기」로 태블릿마다 한 번 꺼 두세요':'');
      if($('ixlPutBtn'))$('ixlPutBtn').style.display=N.apkInfo&&info.ixl&&!ixlNew(info.ixl)?'':'none';
      if($('ixlGetBtn'))$('ixlGetBtn').style.display=N.apkInfo&&(info.ixl===''||ixlNew(info.ixl))?'':'none';
      if($('acctBtn'))$('acctBtn').style.display=info.gacct==='perm'||info.gacct==='no'||info.gacct==='err'?'':'none';
      paintDev();
      H.classList.toggle('maint',!!info.maint);
      if($('floatBtn'))$('floatBtn').style.display=info.overlay===false?'':'none';
      if($('guardBtn'))$('guardBtn').style.display=!info.owner&&info.guard===false?'':'none';
      if($('acadBtn'))$('acadBtn').lastChild.textContent='기본 학원 바꾸기 → '+(info.acad==='mbest'?'유니크':'엠베스트')+'로';
    }
    paintInfo();window.UTabDevDupPaint=paintInfo;
    /* 강사 PIN (서버 tappLogin) — 숫자패드 4자리 자동 확인. 들어올 때 한 번, 그 뒤 10분(손대면 연장) 기억 */
    var okUntil=0,key='',pending=null,SK='ttab_ok';
    try{sessionStorage.removeItem(SK);}catch(e){}   // 2026-11-02 원장님: 학생 화면에서 '선생님'을 누르면 PIN 없이 들어가짐 → 선생님 화면은 열릴 때마다 PIN (화면 안에서는 10분 기억)
    function keep(){if(okUntil>Date.now()){okUntil=Date.now()+600000;try{sessionStorage.setItem(SK,JSON.stringify({u:okUntil,k:key}));}catch(e){}}}
    ['touchstart','click','keydown'].forEach(function(t){addEventListener(t,keep,{passive:true});});
    function padHtml(){return [1,2,3,4,5,6,7,8,9].map(function(n){return '<button type="button" data-n="'+n+'">'+n+'</button>';}).join('')+'<button type="button" class="s" data-n="c">지우기</button><button type="button" data-n="0">0</button><button type="button" class="s" data-n="b">⌫</button>';}
    function pinPad(padId,dotsId,errId,done){
      var buf='',busy=false,tm=0;$(padId).innerHTML=padHtml();   // 2026-12-10 허수 입력: 앞에 아무 숫자를 더 눌러도 됨(최대 12) — 4자리 넘으면 손을 멈춘 뒤 0.9초에 확인, 서버는 마지막 4자리만
      function dots(){[].forEach.call(document.querySelectorAll('#'+dotsId+' i'),function(d,i){d.classList.toggle('f',i<buf.length);});}
      $(padId).onclick=function(e){
        var b=e.target.closest('button[data-n]');if(!b||busy)return;var n=b.dataset.n;
        if(n==='c')buf='';else if(n==='b')buf=buf.slice(0,-1);else if(buf.length<12)buf+=n;
        dots();$(errId).textContent='';clearTimeout(tm);
        if(buf.length<4)return;
        tm=setTimeout(check,900);
      };
      function check(){
        busy=true;$(errId).textContent='확인 중…';
        post({action:'tappLogin',pin:buf}).then(function(r){
          busy=false;buf='';dots();
          if(!r||!r.ok||!r.token){$(errId).textContent=(r&&r.message)||'PIN이 맞지 않아요';return;}
          $(errId).textContent='';okUntil=Date.now()+600000;key=r.token;keep();done(r);
        }).catch(function(){busy=false;buf='';dots();$(errId).textContent='연결이 안 돼요 · 인터넷 확인';});
      }
      return {reset:function(){buf='';clearTimeout(tm);dots();$(errId).textContent='';}};
    }
    /* 들어올 때 잠금 화면 */
    function lockT(){H.classList.add('ttab-locked');$('tgate').classList.remove('off');tg.reset();}
    document.addEventListener('click',function(e){var a=e.target.closest('a.tappbtn');if(a&&key)a.href=a.href.split('#')[0]+'#t='+key;},true);   // 2026-11-03 강사앱으로 로그인 넘겨주기
    var tg=pinPad('tgPad','tgDots','tgErr',function(r){H.classList.remove('ttab-locked');$('tgate').classList.add('off');toast((r.name||'')+' 선생님, 반가워요');});
    if(okUntil>Date.now()){$('tgate').classList.add('off');}else lockT();
    if(!N)setInterval(function(){if(okUntil&&okUntil<Date.now()&&$('tgate').classList.contains('off')){okUntil=0;lockT();}},30000);
    /* 🔧 · 📋 단추용 확인 창 (10분 안이면 PIN 생략) */
    var pp=pinPad('pinPad','pinDots','pinErr',function(){if($('pinBox').classList.contains('ask-name')){$('pinPadWrap').style.display='none';$('pinOk').style.display='';$('devName').focus();}else go();});
    function go(){$('pinBox').classList.remove('on');var f=pending;pending=null;if(f)f();}
    function needPin(title,askName,fn){
      var ok=Date.now()<okUntil;
      if(ok&&!askName){fn();return;}
      pending=fn;$('pinTitle').textContent=title;pp.reset();
      $('pinBox').classList.toggle('ask-name',!!askName);
      $('pinPadWrap').style.display=ok?'none':'';$('pinOk').style.display=ok?'':'none';
      if(askName){$('devName').value=info.name||'';$('devAcad').value=info.acad||'unique';}
      $('pinBox').classList.add('on');
    }
    $('pinNo').onclick=function(){$('pinBox').classList.remove('on');pending=null;};
    $('pinOk').onclick=function(){if(Date.now()<okUntil)go();};
    function today(){
      $('useOut').textContent='불러오는 중…';
      post({action:'tabToday',pin:key}).then(function(r){
        if(!r||!r.ok){$('useOut').textContent=(r&&r.message)||'못 불러왔어요';okUntil=0;return;}
        var h='<p class="now"><b>지금 쓰는 중</b> · '+(r.사용중.length?r.사용중.map(function(x){return esc(x.기기||'(이름 없는 기기)')+' — '+esc(x.이름)+' ('+esc(x.시각)+'~)';}).join(' · '):'없음')+'</p>';
        h+=r.학생.length?'<table><tr><th>학생</th><th>시작</th><th>끝</th><th>기기</th><th>연 것</th></tr>'+r.학생.map(function(x){return '<tr><td>'+esc(x.이름)+'</td><td>'+esc(x.시작)+'</td><td>'+esc(x.끝||'—')+'</td><td>'+esc(x.기기)+'</td><td>'+esc(x.앱.join(', '))+' <small>('+x.횟수+'번)</small></td></tr>';}).join('')+'</table>':'<p>오늘 태블릿에서 시작한 학생이 없어요</p>';
        var W=r.주간||[],all={};[].forEach.call(document.querySelectorAll('a[data-site]'),function(a){var nm=a.dataset.site;if(nm&&nm!=='QR')all[nm]=1;});
        W.forEach(function(x){delete all[x.앱];});var zero=Object.keys(all);var top=W.length?W[0].횟수:1;
        h+='<h4 class="wk">최근 7일 앱 사용 · 많이 연 순</h4><div class="wkbars">'+W.map(function(x){return '<div class="wb'+(x.횟수<=2?' low':'')+'"><span>'+esc(x.앱)+'</span><i style="width:'+Math.max(4,Math.round(x.횟수*100/top))+'%"></i><b>'+x.횟수+'번</b><small>'+x.학생수+'명</small></div>';}).join('')+'</div>';
        if(zero.length)h+='<p class="wk0"><b>7일 동안 한 번도 안 연 앱</b> · '+zero.map(esc).join(' · ')+'</p>';
        $('useOut').innerHTML=h;
      }).catch(function(){$('useOut').textContent='연결이 안 돼요';});
    }
    /* 2026-11-10 🔍 크롬 검색 허용 (리서치 수업) — 이 태블릿만 = 앱(N.research), 모두 = 서버 tabResearchSet */
    var AN={me:'이 태블릿',unique:'유니크 태블릿 모두',mbest:'엠베스트 태블릿 모두'};
    function srPaint(){var el=$('srNow');if(!el)return;var t=[];
      if(N&&N.researchLeft){var l=+N.researchLeft()||0;if(l>0)t.push('이 태블릿 '+Math.ceil(l/60000)+'분 남음');}
      ['unique','mbest'].forEach(function(ac){var r=srSrv[ac];if(r&&r.until>r.now){var m=Math.ceil((r.until-r.now-(Date.now()-r.at))/60000);if(m>0)t.push((ac==='unique'?'유니크':'엠베스트')+' 모두 '+m+'분 남음'+(r.by?' ('+r.by+')':''));}});
      el.textContent=t.length?'🔍 검색 열림: '+t.join(' · '):'지금: 크롬은 학습 사이트만 열려요';el.classList.toggle('on',!!t.length);}
    var srSrv={};
    function srLoad(){['unique','mbest'].forEach(function(ac){post({action:'tabResearchGet',학원:ac}).then(function(r){if(r&&r.ok){r.at=Date.now();srSrv[ac]=r;srPaint();}}).catch(function(){});});}
    srLoad();setInterval(srPaint,15000);setInterval(function(){if(!document.hidden)srLoad();},60000);   /* 2026-11-21 화면이 안 보일 땐 묻지 않음 (서버 실행 수 아낌) */
    document.addEventListener('click',function(e){var b=e.target.closest('[data-sr]');if(!b)return;var m=+b.dataset.sr,sc=b.dataset.sc;
      needPin((m?'검색 허용 '+m+'분':'검색 끄기')+' · '+AN[sc],false,function(){
        if(sc==='me'){if(!N||!N.research){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}N.research(m);toast(m?'이 태블릿 크롬 검색 '+m+'분 열었어요':'이 태블릿 검색을 껐어요');setTimeout(srPaint,500);return;}
        toast('보내는 중…');
        post({action:'tabResearchSet',pin:key,학원:sc,분:m}).then(function(r){if(!r||!r.ok){toast((r&&r.message)||'못 보냈어요');return;}
          toast(m?AN[sc]+' — 크롬 검색 '+m+'분 (1분 안에 태블릿마다 열려요)':AN[sc]+' — 검색을 껐어요 (1분 안에 반영)');srLoad();}).catch(function(){toast('연결이 안 돼요 · 인터넷 확인');});
      });});
    /* 2026-11-25 💡 밝기 — 이 태블릿만 = 앱(N.bright), 모두 = 서버 tabBrightSet (태블릿은 tabResearchGet 답으로 1분 안에 받음) */
    var BRSRC={me:'이 태블릿에서 정함',srv:'학원 값',def:'기본'},brSrv={};
    function brPaint(){var el=$('brNow');if(!el)return;var t=[];
      if(N&&N.brightInfo){var b={};try{b=JSON.parse(N.brightInfo());}catch(x){}
        if(b.pct){t.push('이 태블릿 '+b.pct+'% ('+(BRSRC[b.src]||'')+')'+(b.mode==='none'?' — ⚠ 권한이 없어 아직 못 바꿔요':b.auto?' — 자동 밝기 끄는 중':''));}
        var pr=$('brPermRow');if(pr)pr.classList.toggle('need',b.mode==='none');}
      ['unique','mbest'].forEach(function(ac){var r=brSrv[ac];if(r)t.push((ac==='unique'?'유니크':'엠베스트')+' 모두 '+r.밝기+'%'+(r.밝기by?' ('+r.밝기by+')':r.밝기stamp?'':' (기본)'));});
      el.textContent=t.length?'💡 '+t.join(' · '):'💡 기본 80%';el.classList.add('on');}
    function brLoad(){['unique','mbest'].forEach(function(ac){post({action:'tabBrightGet',학원:ac}).then(function(r){if(r&&r.ok){brSrv[ac]=r;brPaint();}}).catch(function(){});});}
    brPaint();brLoad();
    document.addEventListener('click',function(e){var b=e.target.closest('[data-br]');if(!b)return;var v=+b.dataset.br,sc=b.dataset.brsc;
      needPin('밝기 '+(v?v+'%':'학원 값으로')+' · '+AN[sc],false,function(){
        if(sc==='me'){if(!N||!N.bright){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}N.bright(v);toast(v?'이 태블릿 밝기 '+v+'%':'이 태블릿은 학원 밝기를 따라요');setTimeout(brPaint,600);return;}
        toast('보내는 중…');
        post({action:'tabBrightSet',pin:key,학원:sc,밝기:v}).then(function(r){if(!r||!r.ok){toast((r&&r.message)||'못 보냈어요');return;}
          toast(AN[sc]+' — 밝기 '+v+'% (1분 안에 태블릿마다 바뀌어요)');brLoad();}).catch(function(){toast('연결이 안 돼요 · 인터넷 확인');});
      });});
    document.addEventListener('click',function(e){if(!e.target.closest('[data-brperm]'))return;
      needPin('밝기 권한 켜기',false,function(){if(!N||!N.brightPerm){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}N.brightPerm();});});
    window.addEventListener('focus',function(){setTimeout(brPaint,500);});
    /* 2026-11-12 🧠 또렷 — 유니크·엠베스트 태블릿 모두(각각) 10·20분 열기 / 닫기 (서버 ttrSet 학원 unique|mbest, 강사 PIN) · 결과·피드백은 또렷 앱 #teacher 로 열쇠 넘김 */
    var TTRN={stroop:'색만 골라라',order:'문장 순서 기억',switch:'규칙 바꾸기',recall:'아까 그 단어',nback:'방금 그 단어',listen:'들은 순서',spot:'닮은 단어 찾기',gonogo:'놓치지 마',dual:'두 줄 동시에',truefalse:'참/거짓 빠른 판단',sym:'기호-단어 짝',sort:'빠른 분류',spell:'철자 자리 기억',rotate:'돌아간 글자',route:'길 기억하기',tower:'문장 탑',maze:'최소 경로 퍼즐',events:'사건 순서 맞추기',rule:'다음 단어 규칙 찾기',analogy:'A:B = C:?',piece:'빠진 조각',letter:'첫 글자 단어 떠올리기',group:'같은 무리 단어',chain:'단어 사슬',conf:'확신도 맞히기',predict:'예측 vs 실제',plan:'나만의 공부 계획'},TTRA={unique:'유니크',mbest:'엠베스트'},ttrSrv={};
    function ttrPaint(){var el=$('ttrNow');if(!el)return;var on=[];
      ['unique','mbest'].forEach(function(ac){var r=ttrSrv[ac],m=r&&r.until?Math.ceil((r.until-r.now-(Date.now()-r.at))/60000):0;
        if(m>0)on.push((r.mode==='diag'?'🩺 진단 중: ':'🧠 열림: ')+TTRA[ac]+' 태블릿 '+m+'분 남음'+(r.by?' ('+r.by+')':'')+(r.mode==='diag'?' · 0편 진단 '+(r.form||'1판')+' 9종':' · '+(r.games||[]).map(function(g){return TTRN[g]||g;}).join(', ')+(r.lang==='en'?' · English':'')));});
      if(on.length){el.textContent=on.join(' / ');el.classList.add('on');}
      else{el.textContent='지금: 또렷 닫힘 — 학생이 타일을 눌러도 잠겨 있어요';el.classList.remove('on');}}
    function ttrLoad(){if(!$('ttrNow'))return;['unique','mbest'].forEach(function(ac){post({action:'ttrGet',학원:ac}).then(function(r){if(r&&r.ok){r.at=Date.now();ttrSrv[ac]=r;ttrPaint();}}).catch(function(){});});}
    ttrLoad();setInterval(ttrPaint,15000);setInterval(function(){if(!document.hidden)ttrLoad();},60000);
    document.addEventListener('click',function(e){var b=e.target.closest('[data-ttr]');if(!b)return;var m=+b.dataset.ttr,sc=b.dataset.ttrsc==='mbest'?'mbest':'unique';
      var gs=[].map.call(document.querySelectorAll('[data-ttrg]:checked'),function(x){return x.value;});
      var dg=!!b.dataset.ttrdiag,df=b.dataset.ttrdiag==='2판'?'2판':'1판';   /* 2026-11-16 🩺 0편 진단: 게임 9종 고정·한국어 */
      if(m&&!dg&&!gs.length){toast('게임을 하나 이상 골라 주세요');return;}
      needPin(TTRA[sc]+' 또렷 '+(dg?'진단 '+df+' '+m+'분 열기':m?m+'분 열기'+((document.querySelector('[data-ttrl]:checked')||{}).value==='en'?' (English)':''):'닫기'),false,function(){toast('보내는 중…');
        post(dg?{action:'ttrSet',pin:key,학원:sc,분:m,모드:'diag',판:df,언어:'ko'}:{action:'ttrSet',pin:key,학원:sc,분:m,게임:gs,언어:(document.querySelector('[data-ttrl]:checked')||{}).value==='en'?'en':'ko'}).then(function(r){if(!r||!r.ok){toast((r&&r.message)||'못 보냈어요');return;}
          r.at=Date.now();ttrSrv[sc]=r;ttrPaint();toast(m?TTRA[sc]+' 또렷 '+(dg?'진단 '+df+' ':'')+m+'분 열었어요 — 1분 안에 학생 태블릿에 보여요':TTRA[sc]+' 또렷을 닫았어요');}).catch(function(){toast('연결이 안 돼요 · 인터넷 확인');});});});
    /* 2026-12-24 📖 하루국어 — 이 태블릿만 / 유니크·엠베스트 모두 10·20·40분 (하루 엔진 /api/kor/open, 강사앱 로그인 열쇠) */
    (function(){var U='https://haru.uniqueulsan.workers.dev/api/kor/open',HK='ku7q4m2x9',O=null;
      function dev(){return N?(info.name||''):'';}
      function nm(s){return s==='unique'?'유니크 모두':s==='mbest'?'엠베스트 모두':'이 태블릿';}
      function paint(){var el=$('hkNow');if(!el)return;var t=O?O.open.map(function(x){var m=Math.ceil((x.until-O.now-(Date.now()-O.at))/60000);return m>0?nm(x.scope)+' '+m+'분 남음'+(x.by_name?' ('+x.by_name+')':''):'';}).filter(Boolean):[];
        el.textContent=t.length?'📖 하루국어 열림: '+t.join(' · '):'지금: 하루국어 학생에게만 열려 있어요';el.classList.toggle('on',!!t.length);}
      function load(){fetch(U+'?k='+HK+'&dev='+encodeURIComponent(dev())).then(function(r){return r.json();}).then(function(r){if(r&&r.ok){r.at=Date.now();O=r;paint();}}).catch(function(){});}
      load();setInterval(paint,15000);setInterval(function(){if(!document.hidden)load();},60000);
      document.addEventListener('click',function(e){var b=e.target.closest('[data-hk]');if(!b)return;var m=+b.dataset.hk,sc=b.dataset.hksc;
        if(sc==='me'&&!dev()){toast('🔧 이 태블릿에서 이름을 먼저 정해 주세요');return;}
        needPin('하루국어 '+(m?m+'분 열기':'닫기')+' · '+AN[sc],false,function(){toast('보내는 중…');
          fetch(U,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({k:HK,t:key,scope:sc,dev:dev(),min:m})}).then(function(r){return r.json();}).then(function(r){
            if(!r||!r.ok){toast((r&&r.error)||'못 보냈어요');return;}
            toast(m?AN[sc]+' — 하루국어 '+m+'분 열었어요 (1분 안에 보여요)':AN[sc]+' — 하루국어를 닫았어요');load();}).catch(function(){toast('연결이 안 돼요 · 인터넷 확인');});});});
    })();
    document.addEventListener('click',function(e){var b=e.target.closest('[data-ttr-report]');if(!b)return;
      needPin('또렷 결과 · 피드백',false,function(){location.href='https://ttr.unique-home.pages.dev/#teacher&t='+encodeURIComponent(key);});});
    /* 2026-11-10 번호 겹침 확인 → 겹치면 dupBox (빈 번호로 · 이 태블릿으로 옮기기 · 다시 고르기) */
    function setName(n,ac,move){
      if(!info.did){N.setDevice(n,ac);toast('정했어요 · 번호 겹침 확인은 앱 업데이트 뒤부터 돼요');return;}
      toast('번호 확인 중…');
      var m=devMeta();m.이름=n;m.학원=ac;m.설정=true;m.옮기기=!!move;
      post(m).then(function(r){
        if(r&&r.ok){toast('「'+n+'」 번호로 정했어요');N.setDevice(n,ac);return;}
        if(r&&r.dup&&r.dup.length){showDup(n,ac,r);return;}
        toast((r&&r.message)||'확인하지 못했어요');
      }).catch(function(){toast('인터넷이 안 돼 겹침 확인 없이 정했어요');N.setDevice(n,ac);});
    }
    function showDup(n,ac,r){
      var d=r.dup[0];
      $('dupTx').innerHTML='「<b>'+esc(n)+'</b>」 번호를 다른 태블릿이 쓰고 있어요.<br>'+r.dup.map(function(x){return esc(x.모델||'?')+' · '+esc(x.앱||'')+' · '+(x.학원==='mbest'?'엠베스트':'유니크')+' · 마지막 켜짐 '+esc(String(x.마지막).slice(5,16));}).join('<br>')
        +'<br><small>초기화했거나 고장·분실한 그 태블릿의 번호를 이 태블릿이 이어받을 때만 「옮기기」를 눌러요.</small>';
      $('dupBtns').innerHTML=(r.빈번호?'<button type="button" class="ok" data-dup="free">비어 있는 번호 「'+esc(r.빈번호)+'」로 하기</button>':'')+'<button type="button" data-dup="move">이 태블릿으로 번호 옮기기</button>';
      $('dupBtns').onclick=function(e){var b=e.target.closest('[data-dup]');if(!b)return;$('dupBox').classList.remove('on');
        if(b.dataset.dup==='free')setName(r.빈번호,ac,false);else setName(n,ac,true);};
      $('dupNo').onclick=function(){$('dupBox').classList.remove('on');ACT.name(n);};
      $('dupBox').classList.add('on');
    }
    function ixlCell(x){var v=String(x.IXL||'');return !v?'<small>업데이트 전</small>':v==='없음'?'<small>없음</small>':ixlNew(v)?'<b style="color:#A33">'+esc(v)+' ⚠</b>':'<b style="color:#1F6A3A">'+esc(v)+'</b>';}
    function acctCell(x){var v=String(x.계정||'');return v==='있음'?'<b style="color:#1F6A3A">✓</b>':v?'<b style="color:#A33">'+esc(v)+'</b>':'<small>업데이트 전</small>';}
    /* 2026-11-16 원장님: 「IXL 8.2.3 나눠 깔기」 — 8.2.3 태블릿이 깔린 설치 파일을 조각내 서버(드라이브)에 올리고,
       새 버전 태블릿이 받아서 지금 IXL 을 지우고 깔아요 (ApkShare.kt · 서버 tabApk*). 외부 사이트 파일 안 씀 */
    var APK_PKG='com.ixl.ixlmath',APK_CH=3*1024*1024,apkRun=false;
    function apkSt(h,bad){var e=$('apkSt');if(!e)return;e.style.display=h?'':'none';e.innerHTML=h||'';e.style.color=bad?'#A33':'';}
    function tryPost(o){return post(o).then(function(r){if(r&&r.ok)return r;throw r||{};}).catch(function(e){if(e&&e.message&&e.ok===false&&!/시간|Timeout|limit/i.test(e.message))return e;
      return new Promise(function(z){setTimeout(z,3000);}).then(function(){return post(o);});});}
    function apkJobs(f,ch){var j=[];(f.parts||[]).forEach(function(p){var n=Math.max(1,Math.ceil(p.size/ch));for(var i=0;i<n;i++)j.push({name:p.name,idx:i});});return j;}
    function mb(n){return (n/1048576).toFixed(0)+'MB';}
    function ixlPut(){
      var m={};try{m=JSON.parse(N.apkInfo(APK_PKG));}catch(e){}
      if(!m.ver){toast('이 태블릿엔 IXL 앱이 없어요');return;}
      if(ixlNew(m.ver)){toast('이 태블릿 IXL '+m.ver+' 은 새 버전이라 올리지 않아요');return;}
      var jobs=apkJobs(m,APK_CH),k=0,tot=m.parts.reduce(function(a,p){return a+p.size;},0);
      apkRun=true;apkSt('IXL '+esc(m.ver)+' 올리기 준비… ('+mb(tot)+', 파일 '+m.parts.length+'개)');
      post({action:'tabApkBegin',pin:key,pkg:APK_PKG,ver:m.ver,code:m.code,parts:m.parts,chunk:APK_CH,model:m.model,기기:info.name||''}).then(function(r){
        if(!r||!r.ok)throw new Error((r&&r.message)||'시작하지 못했어요');
        function next(){
          if(k>=jobs.length)return post({action:'tabApkEnd',pin:key,pkg:APK_PKG,ver:m.ver});
          var j=jobs[k],d=N.apkRead(APK_PKG,j.name,j.idx,APK_CH);if(!d)throw new Error('파일을 못 읽었어요 ('+j.name+')');
          apkSt('IXL '+esc(m.ver)+' 올리는 중… <b>'+(k+1)+' / '+jobs.length+'</b><br><small>화면을 끄지 말고 이 화면에서 기다려 주세요 (와이파이 필요)</small>');
          return tryPost({action:'tabApkPut',pin:key,pkg:APK_PKG,ver:m.ver,name:j.name,idx:j.idx,data:d}).then(function(r){if(!r||!r.ok)throw new Error((r&&r.message)||'조각 올리기 실패');k++;return next();});
        }
        return next();
      }).then(function(r){if(!r||!r.ok)throw new Error((r&&r.message)||'확인 실패');
        apkSt('✓ IXL '+esc(m.ver)+' 를 서버에 올렸어요 ('+mb(tot)+')<br>이제 새 버전 태블릿 → 🔧 → 「IXL 8.2.3 깔기」');
      }).catch(function(e){apkSt('올리기가 멈췄어요: '+esc((e&&e.message)||'연결이 안 돼요')+' · 다시 눌러 주세요',1);}).then(function(){apkRun=false;});
    }
    function ixlGet(){
      apkSt('서버에 올라온 IXL 확인 중…');
      post({action:'tabApkInfo',pin:key,pkg:APK_PKG}).then(function(r){
        if(!r||!r.ok)throw new Error((r&&r.message)||'확인하지 못했어요');
        var f=r.파일;
        if(!f){apkSt(r.올리는중?'다른 태블릿('+esc(r.올리는중.기기||'')+')이 IXL '+esc(r.올리는중.ver)+' 를 올리는 중이에요 — 끝나면 다시 눌러 주세요':'서버에 올라온 IXL 이 없어요 — 8.2.3 이 깔린 태블릿에서 먼저 「IXL 8.2.3 올리기」',1);return;}
        if(info.ixl===f.ver){apkSt('이 태블릿은 벌써 IXL '+esc(f.ver)+' 이에요');return;}
        var tot=f.parts.reduce(function(a,p){return a+p.size;},0);
        apkSt('서버: <b>IXL '+esc(f.ver)+'</b> ('+mb(tot)+' · '+esc(f.기기||f.model||'')+' · '+esc(f.끝||'')+')<br>이 태블릿: IXL '+esc(info.ixl||'없음')
          +'<br><small>지금 깔린 IXL 을 지우고 '+esc(f.ver)+' 를 깔아요 · IXL 로그인은 다시 해야 해요 · 와이파이에서 몇 분 걸려요</small><br><button type="button" id="apkGo">지금 IXL 지우고 '+esc(f.ver)+' 깔기</button>');
        $('apkGo').onclick=function(){ixlDown(f);};
      }).catch(function(e){apkSt(esc((e&&e.message)||'연결이 안 돼요'),1);});
    }
    function ixlDown(f){
      if(apkRun)return;apkRun=true;N.apkClear();
      var jobs=apkJobs(f,f.chunk),k=0;
      function next(){
        if(k>=jobs.length)return null;
        var j=jobs[k];apkSt('IXL '+esc(f.ver)+' 받는 중… <b>'+(k+1)+' / '+jobs.length+'</b><br><small>화면을 끄지 말고 이 화면에서 기다려 주세요</small>');
        return tryPost({action:'tabApkGet',pin:key,pkg:APK_PKG,ver:f.ver,name:j.name,idx:j.idx}).then(function(r){
          if(!r||!r.ok||!r.data)throw new Error((r&&r.message)||'조각 받기 실패');
          if(N.apkWrite(j.name,j.idx,r.data)<0)throw new Error('태블릿 저장 공간에 쓸 수 없어요');
          k++;return next();});
      }
      Promise.resolve().then(next).then(function(){
        apkSt('받기 끝 · 지금 IXL 을 지우고 '+esc(f.ver)+' 를 까는 중…<br><small>확인 창이 뜨면 「삭제」·「설치」를 눌러 주세요</small>');
        window.UTabApk=function(res){apkRun=false;
          if(res==='ok'){apkSt('✓ IXL '+esc(f.ver)+' 를 깔았어요<br><b>지우면서 「자동 업데이트 끄기」가 풀렸어요</b> — 곧 열리는 플레이스토어 IXL 페이지에서 ⋮ → 자동 업데이트 끄기');
            setTimeout(function(){paintInfo();ACT.ixlup();},1500);}
          else apkSt(esc(res),1);};
        N.apkInstall(APK_PKG,JSON.stringify(f.parts));
      }).catch(function(e){apkRun=false;N.apkClear();apkSt('받기가 멈췄어요: '+esc((e&&e.message)||'연결이 안 돼요')+' · 지금 IXL 은 그대로예요 · 다시 눌러 주세요',1);});
    }
    function devList(){
      $('dlSum').textContent='불러오는 중…';$('dlL').innerHTML='';$('dlBox').classList.add('on');
      $('dlNo').onclick=function(){$('dlBox').classList.remove('on');};
      post({action:'tabDevList',pin:key}).then(function(r){
        if(!r||!r.ok){$('dlSum').textContent=(r&&r.message)||'못 불러왔어요';return;}
        var L=r.목록||[],live=L.filter(function(x){return !x.상태;});
        $('dlSum').innerHTML='등록 '+live.length+'대 (유니크 '+live.filter(function(x){return x.학원!=='mbest';}).length+' · 엠베스트 '+live.filter(function(x){return x.학원==='mbest';}).length+')'
          +(r.겹침수?' · <b style="color:#A33">⚠ 겹침 '+r.겹침수+'대</b>':' · 겹치는 번호 없음')+(r.계정없음수?' · <b style="color:#A33">스토어 계정 확인 필요 '+r.계정없음수+'대</b>':'')+(r.IXL새버전수?' · <b style="color:#A33">IXL 새 버전(8.2.3 뒤) '+r.IXL새버전수+'대</b>':'')+'<br><small>태블릿이 켜질 때 저절로 채워져요 (앱 업데이트 뒤). 회색 = 14일 넘게 안 켜짐.</small>';
        $('dlL').innerHTML=L.length?'<table><tr><th>번호</th><th>학원</th><th>앱</th><th>스토어 계정</th><th>IXL</th><th>기종</th><th>마지막 켜짐</th><th></th></tr>'+L.map(function(x){
          return '<tr class="'+(x.겹침?'dup ':'')+(x.오래||x.상태?'old ':'')+(x.did===info.did?'mine':'')+'"><td><b>'+esc(x.이름)+'</b>'+(x.겹침?' ⚠':'')+(x.상태?'<br><small>'+esc(x.상태)+'</small>':'')+'</td><td>'+(x.학원==='mbest'?'엠베스트':'유니크')+'</td><td>'+esc(x.앱)+' '+esc(x.버전)+'</td><td>'+acctCell(x)+'</td><td>'+ixlCell(x)+'</td><td>'+esc(x.모델)+'</td><td>'+esc(String(x.마지막).slice(5,16))+'</td><td>'+(x.did!==info.did&&(x.오래||x.상태||x.겹침)?'<button type="button" data-dlrm="'+esc(x.did)+'">빼기</button>':'')+'</td></tr>';}).join('')+'</table>':'<p>아직 등록된 태블릿이 없어요</p>';
      }).catch(function(){$('dlSum').textContent='연결이 안 돼요';});
      $('dlL').onclick=function(e){var b=e.target.closest('[data-dlrm]');if(!b)return;b.disabled=true;
        post({action:'tabDevRemove',pin:key,did:b.dataset.dlrm}).then(function(r){toast(r&&r.ok?'목록에서 뺐어요':(r&&r.message)||'못 뺐어요');devList();}).catch(function(){toast('연결이 안 돼요');});};
    }
    var ACT={
      today:function(){needPin('오늘 태블릿 사용',false,today);},
      name:function(v){needPin('이 태블릿 번호 · 학원',true,function(){var n=$('devName').value.trim();if(!n){toast('이름을 넣어 주세요');return;}setName(n,$('devAcad').value,false);});if(typeof v==='string')$('devName').value=v;},
      devlist:function(){needPin('학원 태블릿 번호 목록',false,devList);},
      acct:function(){if(N.askAcct)N.askAcct();else toast('앱 업데이트 뒤에 쓸 수 있어요');},
      apps:function(){toast('설치 앱 '+scan()+'개를 찾아 허용했어요');paintInfo();},
      instlist:function(){showApps(true);},
      maint:function(){needPin('관리 모드 15분',false,function(){N.maintenance(15);setTimeout(paintInfo,300);});},
      settings:function(){N.openSettings();},
      store:function(){N.openStore();},
      ixlput:function(){if(!N.apkInfo){toast('먼저 「앱 업데이트 확인」으로 새 버전을 받아 주세요');return;}if(apkRun){toast('이미 하는 중이에요');return;}needPin('IXL 8.2.3 올리기',false,ixlPut);},
      ixlget:function(){if(!N.apkInfo){toast('먼저 「앱 업데이트 확인」으로 새 버전을 받아 주세요');return;}if(apkRun){toast('이미 하는 중이에요');return;}needPin('IXL 8.2.3 깔기',false,ixlGet);},
      ixlup:function(){if(typeof N.openStorePage!=='function'){toast('먼저 「앱 업데이트 확인」으로 새 버전을 받아 주세요');return;}if(info.ixl==='')toast('이 태블릿엔 IXL 앱이 없어요');
        needPin('IXL 자동 업데이트 끄기',false,function(){N.maintenance(15);setTimeout(function(){N.openStorePage('com.ixl.ixlmath');},700);setTimeout(paintInfo,300);
          toast('IXL 페이지 오른쪽 위 ⋮ → 「자동 업데이트 사용」 체크 끄기 → 홈으로 (태블릿마다 한 번)');});},
      relock:function(){N.maintenance(0);setTimeout(paintInfo,300);toast('다시 잠갔어요');},
      ppin:function(){if(typeof N.setParentPin!=='function'){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}if(!info.owner){toast("'잠금 약함' 설치라 학부모 PIN 이 필요 없어요 — 초기화 후 설치 QR 로 설치해 주세요");return;}needPin('학부모 PIN 정하기',false,function(){$('pp1').value='';$('pp2').value='';$('ppErr').textContent=N.hasParentPin()?'지금 PIN 이 있어요 · 새로 넣으면 바뀌어요':'';$('ppBox').classList.add('on');});},
      wifi:function(){if(!N.wifi){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}needPin('와이파이 바꾸기',false,function(){N.wifi();});},
      guard:function(){if(!N.openGuard){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}needPin('유니크 지킴이 켜기',false,function(){N.openGuard();toast('접근성 → 「유니크 지킴이」 → 켜기 → 홈으로');});},
      floater:function(){if(!N.allowOverlay){toast('앱 업데이트 확인을 먼저 눌러 주세요');return;}needPin('떠 있는 단추 켜기',false,function(){N.allowOverlay();});},
      update:function(){toast('확인 중…');N.checkUpdate();},
      wipe:function(){
        if(typeof N.factoryReset!=='function'){toast('먼저 「앱 업데이트 확인」으로 새 버전을 받아 주세요');return;}
        if(!info.owner){toast("'잠금 약함' 설치 태블릿이에요 — 설정 → 초기화 또는 복구 모드로 초기화하세요");return;}
        needPin('초기화 — 강사 PIN',false,function(){$('wipeTx').value='';$('wipeBox').classList.add('on');});
      },
      acad:function(){
        if(!info.name){ACT.name();return;}
        var to=info.acad==='mbest'?'unique':'mbest';
        needPin('기본 학원 → '+(to==='mbest'?'엠베스트':'유니크'),false,function(){try{sessionStorage.removeItem('ttab_ok');}catch(x){}toast((to==='mbest'?'엠베스트':'유니크')+' 태블릿으로 바꿨어요');N.setDevice(info.name,to);});
      },
      openu:function(){openStu('unique');},
      openm:function(){openStu('mbest');}
    };
    if($('ppBox')){
      $('ppNo').onclick=function(){$('ppBox').classList.remove('on');};
      $('ppOk').onclick=function(){var a=$('pp1').value.trim(),b=$('pp2').value.trim();
        if(!/^[0-9]{4}$/.test(a)){$('ppErr').textContent='숫자 4자리로 넣어 주세요';return;}
        if(a!==b){$('ppErr').textContent='두 번 넣은 PIN 이 달라요';return;}
        if(N.setParentPin(a)){$('ppBox').classList.remove('on');toast('학부모 PIN 을 저장했어요');setTimeout(paintInfo,300);}else $('ppErr').textContent='저장하지 못했어요';};
      $('ppDel').onclick=function(){N.setParentPin('');$('ppBox').classList.remove('on');toast('학부모 PIN 을 지웠어요');setTimeout(paintInfo,300);};
    }
    if($('wipeNo')){$('wipeNo').onclick=function(){$('wipeBox').classList.remove('on');};
      $('wipeOk').onclick=function(){if($('wipeTx').value.trim()!=='초기화'){toast('「초기화」 라고 써 주세요');return;}$('wipeBox').classList.remove('on');toast('초기화를 시작해요…');setTimeout(function(){N.factoryReset();},800);};}
    function openStu(ac){try{sessionStorage.removeItem('ttab_ok');}catch(x){}location.href=CFG.start[ac]+(N?'?native=1':'');}
    document.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(b&&ACT[b.dataset.act])ACT[b.dataset.act]();});
  }
})();
</script>
<script>document.body.classList.toggle('bun',!!document.querySelector('main.un'));document.body.classList.toggle('btch',!!document.querySelector('.tch'));</script>
</body></html>
`;
}

/* ───── 설치 QR (초기화한 태블릿 첫 화면에서 찍기) ───── */
/* ───── 강사앱 📱 태블릿 탭 (2026-11-01) — 설치 · 앱 설치 · 오늘/7일 사용. 강사앱 로그인 열쇠(#t=)로 바로, 없으면 강사 PIN ───── */
function adminPage(EXEC) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>유니크 태블릿 관리</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@700&family=Gowun+Dodum&display=swap" rel="stylesheet">
<style>
:root{--plum:#4B2E4F;--foil:#D8B45C;--paper:#F6F1E7;--ink:#2B1F17;--sub:#6B5A4D;--line:#E6DCCB}
body{margin:0;font-family:'Gowun Dodum','Noto Sans KR',system-ui,sans-serif;background:var(--paper);color:var(--ink)}
.w{max-width:900px;margin:0 auto;padding:16px 14px 40px}
h1{font-family:'Gowun Batang',serif;font-size:22px;margin:4px 0 2px;color:var(--plum)}.lead{margin:0 0 10px;color:var(--sub);font-size:14px}
nav{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}nav button{font:inherit;font-size:14px;padding:8px 14px;border-radius:999px;border:1.5px solid var(--line);background:#fff;color:var(--ink)}nav button.on{background:var(--plum);border-color:var(--plum);color:#fff}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px;margin:10px 0}
.card h2{font-family:'Gowun Batang',serif;font-size:18px;margin:0 0 8px;color:var(--plum)}
ol{margin:6px 0;padding-left:22px}ol li{margin:6px 0;line-height:1.55}
.btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.btn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-weight:700;font-size:15px;padding:10px 16px;border-radius:12px;border:0;background:var(--plum);color:#fff;text-decoration:none}.btn.g{background:var(--foil);color:var(--plum)}.btn.o{background:#fff;color:var(--plum);border:1.5px solid var(--plum)}
.tip{background:#FFF4DC;border-radius:12px;padding:10px 12px;color:#7A5A14;font-size:13.5px;margin-top:10px;line-height:1.5}
.pane{display:none}.pane.on{display:block}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:7px 6px;border-bottom:1px dashed var(--line);vertical-align:top}td:first-child,th:first-child,td b{white-space:nowrap}th{color:var(--sub);font-weight:600;font-size:13px}
.now{background:#EEF6F0;border-radius:10px;padding:8px 12px;font-size:14px}
.wb{display:grid;grid-template-columns:100px 1fr 52px 40px;gap:8px;align-items:center;font-size:13.5px;margin:4px 0}.wb i{display:block;height:12px;border-radius:99px;background:var(--plum)}.wb.low i{background:#E0A93B}.wb small{color:var(--sub)}
.wk0{margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFF3E0;color:#8A4B00;font-size:13px}
.pin{display:flex;gap:8px;align-items:center}.pin input{font-size:20px;width:120px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;letter-spacing:.3em}
.muted{color:var(--sub);font-size:13px}
.ver{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 4px}.ver span{background:#fff;border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:12.5px;color:var(--sub)}.ver b{color:var(--plum)}
.warn{background:#FDECEC;border-radius:12px;padding:10px 12px;color:#8A2B2B;font-size:13.5px;margin-top:10px;line-height:1.5}
tr.dup td{background:#FDECEC}tr.old td{color:#9A8C80}td button{font:inherit;font-size:12.5px;padding:4px 10px;border-radius:8px;border:1px solid var(--line);background:#fff}
.srrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}.srrow b{min-width:150px;font-size:14px}.srrow button{font:inherit;font-size:14px;padding:8px 14px;border-radius:10px;border:1.5px solid var(--plum);background:#fff;color:var(--plum);font-weight:700}.srrow button.off{border-color:var(--line);color:var(--sub)}
.st{background:#F3EEE6;border-radius:10px;padding:8px 12px;font-size:14px;margin:6px 0}.st.on{background:#EEF6F0;color:#1F6A3A;font-weight:700}
.gs label{display:inline-flex;gap:4px;align-items:center;margin:0 10px 0 0;font-size:14px}
</style></head><body><div class="w">
<h1>📱 유니크 태블릿 관리</h1>
<p class="lead">학원 태블릿 설치 · 번호 목록 · 업데이트 · 오늘 누가 무엇을 썼는지 <small>(🔍 크롬 검색 허용 · 🧠 또렷 열기는 강사앱 <b>🧠 또렷</b> 탭)</small></p>
<div class="ver" id="ver"><span>최신 버전 확인 중…</span></div>
<nav><button class="on" data-p="use">📋 사용 현황</button><button data-p="dev">🔢 번호 목록</button><button data-p="new">🆕 새 태블릿</button><button data-p="old">🔁 쓰던 태블릿 · 웹창</button><button data-p="fire">🔥 Fire 태블릿</button><button data-p="apps">📦 학습앱 · 업데이트</button></nav>

<section class="pane on" id="use">
  <div class="card" id="useBox"><h2>오늘 태블릿 사용</h2><p class="muted">불러오는 중…</p></div>
</section>

<section class="pane" id="dev">
  <div class="card" id="devBox"><h2>🔢 학원 태블릿 번호 목록</h2><p class="muted">불러오는 중…</p></div>
  <p class="tip">번호 규칙: <b>유니크1관-01 · 유니크2관-01 · 엠베스트-01 · 웹창-01</b>. 번호는 태블릿에서 <b>선생님 → 🔧 이 태블릿 → 이름 · 학원 정하기</b>로 정해요 (겹치면 그 자리에서 알려 줘요). 태블릿이 켜질 때마다 목록이 저절로 채워지고, 회색은 14일 넘게 안 켜진 기기예요. 고장·분실·초기화한 기기는 「빼기」로 목록에서만 빼요 (기록은 남아요).</p>
</section>


<section class="pane" id="new"><div class="card"><h2>🆕 초기화한 태블릿을 학원 잠금 태블릿으로</h2>
  <ol>
    <li>태블릿을 <b>초기화</b>합니다 (설정 → 일반 → 초기화).</li>
    <li>처음 나오는 시작 화면(언어 고르기)의 <b>빈 곳을 6번 연속 톡톡</b> → QR 스캐너가 열려요.</li>
    <li>이 휴대폰(또는 PC)에서 <b>설치 QR 열기</b> → 와이파이를 넣고 QR을 만들어 태블릿으로 찍어요.</li>
    <li>구글 계정·약관 화면은 <b>건너뛰기</b>.</li>
    <li>런처가 뜨면 <b>선생님 → 🔧 이 태블릿 → 이름 · 학원 정하기</b> (예: 유니크1관-03 / 엠베스트-02).</li>
    <li>학습앱 설치는 <b>📦 학습앱 · 업데이트</b> 탭을 보세요.</li>
  </ol>
  <div class="btns"><a class="btn" href="/setup.html" target="_blank" rel="noopener">설치 QR 열기 →</a></div>
  <p class="warn">⚠ <b>엠베스트 본사 런처(메가스터디교육 런처)가 있는 태블릿(SM-T583 등)은 초기화하지 마세요.</b> 초기화하면 본사에 시리얼넘버 사진을 다시 보내야 하고, 그 기기는 본사 런처를 켜야 강의가 나와요. 이 태블릿은 <b>🔁 쓰던 태블릿 · 웹창</b> 탭의 <b>유니크 웹창</b>으로 써요.</p>
  <table style="margin-top:10px"><tr><th>기종</th><th>안드로이드</th><th>쓰는 방법</th></tr>
    <tr><td><b>갤럭시탭 A7</b></td><td>10~12</td><td>이 방법(초기화 + QR) · 한 대에 약 5분</td></tr>
    <tr><td><b>레노버 TB125FU</b><br><small>Tab M10 Plus 3세대</small></td><td>13</td><td>이 방법 또는 🔁 잠금 약함 · 아래 작업 표시줄은 런처 <b>1.0.19</b>부터 런처 화면에서 숨어요 (다른 앱 안에서는 보일 수 있어요)</td></tr>
    <tr><td><b>SM-T583</b> (엠베스트 본사 런처)</td><td>8</td><td>초기화 ✕ → 유니크 웹창</td></tr>
    <tr><td>안드로이드 6~7 구형</td><td>6~7</td><td>런처가 안 깔려요 → 유니크 웹창</td></tr>
    <tr><td><b>아마존 Fire HD 8</b> (10세대)<br><b>Fire HD 10</b> (11세대)</td><td>Fire OS 7<br><small>(안드로이드 9)</small></td><td>초기화 + QR ✕ → <b>🔥 Fire 태블릿</b> 탭 (유니크 지킴이)</td></tr></table>
  <p class="tip">6번 눌러도 QR 스캐너가 안 나오면 알려 주세요 — 케이블로 설치하는 방법이 있어요.</p>
</div></section>

<section class="pane" id="old"><div class="card"><h2>🔁 초기화 없이 쓰던 태블릿에 깔기 (잠금 약함)</h2>
  <ol>
    <li>태블릿 크롬에서 아래 <b>런처 앱 받기</b>를 눌러 설치해요 (출처를 알 수 없는 앱 허용이 필요할 수 있어요).</li>
    <li>홈 버튼을 누르면 '기본 홈 앱'을 묻는 창 → <b>유니크 태블릿 → 항상</b>.</li>
    <li>선생님 → 🔧 이 태블릿 → 이름 · 학원 정하기.</li>
  </ol>
  <div class="btns"><a class="btn" href="/app/unique-tablet.apk">런처 앱 받기 (APK)</a></div>
  <p class="tip">이 방법은 홈 화면만 바뀌고 다른 앱 잠금은 약해요. 학생용 태블릿은 가능하면 <b>🆕 새 태블릿</b> 방법(초기화)으로 해 주세요.</p>

  <h2 style="margin-top:18px">🧓 구형 태블릿 · 엠베스트 본사 런처 태블릿 — 유니크 웹창</h2>
  <p class="muted" style="margin:0 0 6px">안드로이드 6~7 구형(런처가 안 깔림)과 <b>엠베스트 본사 런처 태블릿(SM-T583, 런처가 자꾸 꺼짐)</b>은 주소창 없는 <b>유니크 웹창</b>을 써요. 열리는 것: 학습여권 · 학습 트래커 · 텍스트 아틀리에 · IXL · Class5 · ClassCard · Quiz Battle · Raz Kids · AutoVoca · 필기체 쓰기 · ▶ 엠베스트 강의(SE 수업 듣기) · 메타수학 웹 · 메타수학 학생홈 · 메타채점 · EBS 초등/중학 · 국어하다 · 매일국어 · 📷 QR(패들릿 등).</p>
  <ol>
    <li>크롬 주소창에 <b>https://</b> 까지 붙여 <b>utab.unique-home.pages.dev/app/unique-lite.apk</b> → 설치 (출처 허용).</li>
    <li><b>설치 앱 먼저 받기</b> — 플레이스토어(학원 구글 계정)에서 필요한 것만: SE 수업 듣기 · 메타수학 학생홈 · 메타채점 · Cursive Writing Wizard. 웹창 단추는 설치된 앱만 열어요.</li>
    <li>그다음 설정 → 애플리케이션 → <b>Chrome · 삼성 인터넷 · Google → 사용 안 함</b>. <b>Play 스토어는 켜 둬요</b> — 설치 앱이 와이파이에서 저절로 업데이트돼요 (웹창이 홈 + 화면 고정이라 학생은 못 열어요). 홈 화면의 구글 검색창 위젯도 지워요.</li>
    <li>설정 → 잠금화면 및 보안 → 기타 보안 설정 → <b>화면 고정</b> 켜기 + '해제할 때 잠금 방식 요청'(PIN).</li>
    <li>유니크 웹창을 열면 '화면 고정' 창 → 확인. 풀 때는 뒤로 + 최근 앱 버튼을 함께 길게 → PIN.</li>
    <li>홈 버튼 → 기본 홈 앱 묻는 창이 뜨면 <b>유니크 웹창 → 항상</b>.</li>
  </ol>
  <div class="btns"><a class="btn" href="/app/unique-lite.apk">유니크 웹창 받기 (APK)</a></div>
  <p class="tip">학생이 끝날 때 위의 🚪 끝내기 → 모든 사이트 로그아웃. 60분 손대지 않아도 저절로 끝나요. 웹창 번호는 <b>웹창-01</b>처럼 정하고, 사용 기록은 📋 사용 현황에 '웹창 · 기기'로 보여요. 웹창 나가기 PIN은 원장님이 정한 값 하나예요.</p>
</div></section>

<section class="pane" id="fire"><div class="card"><h2>🔥 아마존 Fire HD 8 (10세대) · Fire HD 10 (11세대)</h2>
  <p class="muted" style="margin:0 0 6px">두 기종 모두 <b>Fire OS 7 (안드로이드 9)</b> — 유니크 런처가 그대로 깔려요. 다만 Fire는 <b>초기화 + QR 잠금이 안 되고</b>, 홈 버튼은 늘 아마존 홈으로 가요. 그래서 런처의 <b>유니크 지킴이</b>(접근성 기능)가 아마존 홈 · 설정 · 실크 · 스토어 · 허용 안 된 앱이 뜨면 바로 런처로 되돌려요. 학습 사이트는 실크 대신 <b>런처 안 웹 화면</b>에서 허용 주소만 열려요. <b>PC 없이</b> 태블릿에서 한 대에 15~20분.</p>
  <ol>
    <li><b>처음 켜기</b>: 와이파이 연결 · 시스템 업데이트까지 마치기. 설정 → 기기 옵션 → 시스템 업데이트에서 <b>Fire OS 7.3.x</b>인지 확인 (8.x 면 알려 주세요).</li>
    <li><b>실크로 설치 허용</b>: 설정 → 보안 및 개인정보 → <b>알 수 없는 출처의 앱</b> → <b>Silk 브라우저 허용</b>.</li>
    <li><b>플레이 스토어 깔기</b> (실크로 APKMirror에서 받아 <b>이 순서대로</b> 설치 · 설치 뒤 '열기' 말고 '완료'):
      <ol type="a">
        <li><b>Google Account Manager 7.1.2</b></li>
        <li><b>Google Services Framework 9-4832352</b> (10 이상 ✕ — Fire OS 7 은 9 번)</li>
        <li><b>Google Play Services</b> — <b>64-bit ARM · Android 9.0+ · nodpi</b>, '베타' 아닌 맨 위 버전</li>
        <li><b>Google Play Store</b> — 최신 버전</li>
      </ol>
      → 태블릿 <b>다시 시작</b> → 플레이 스토어를 열어 <b>학원 태블릿 구글 계정</b>으로 로그인.</li>
    <li><b>학습앱 설치</b>: 플레이 스토어에서 IXL · Class5 · ClassCard · AutoVoca · EBS 등 (아래 📦 학습앱 탭과 같음). <b>IXL 은 8.2.3</b>이 문제없는 버전이라, 새 버전이 깔리면 런처 선생님 화면의 「IXL 8.2.3 나눠 깔기」로 바꿔요.</li>
    <li><b>런처 설치</b>: 실크 주소창에 <b>https://utab.unique-home.pages.dev/app/unique-tablet.apk</b> → 받기 → 설치.</li>
    <li><b>런처 열기 → 선생님 → 강사 PIN → 🔧 이 태블릿</b>
      <ol type="a">
        <li><b>이름 · 학원 정하기</b> (예: 유니크1관-21 · 엠베스트-05, 뒷면 스티커와 같게)</li>
        <li><b>유니크 지킴이 켜기</b> → 접근성 화면에서 <b>유니크 지킴이 → 켜기 → 허용</b> → 홈 버튼</li>
        <li><b>떠 있는 단추 켜기</b> → 유니크 태블릿 허용 → 홈 버튼</li>
        <li>🔧 정보 줄에 <b>유니크 지킴이 ✓ 켜짐</b> · <b>플레이스토어 학원 계정 ✓</b> 이 보이면 끝</li>
      </ol></li>
    <li><b>확인</b>: 홈 버튼 → 아마존 홈이 잠깐 비쳤다가 런처로 돌아오면 성공. 학생 이름으로 시작 → IXL·Class5 타일이 앱으로 열리는지, 웹 타일이 런처 안에서 열리는지 (돌아올 때는 뒤로 또는 홈 버튼).</li>
  </ol>
  <table style="margin-top:10px"><tr><th>무엇이</th><th>Fire 태블릿에서는</th></tr>
    <tr><td>홈 버튼</td><td>아마존 홈이 잠깐 비쳤다가 런처 첫 화면</td></tr>
    <tr><td>설정 · 실크 · 아마존 앱스토어 · 플레이 스토어</td><td>지킴이가 막음 → <b>관리 모드 15분</b>(강사 PIN) 동안만 열림</td></tr>
    <tr><td>학습 사이트 · QR(패들릿 등)</td><td>런처 안 웹 화면, 허용 주소만 · 리서치 시간엔 구글 검색(세이프서치)</td></tr>
    <tr><td>알림창</td><td>내릴 수는 있지만, 거기서 설정을 누르면 지킴이가 막음</td></tr>
    <tr><td>앱 업데이트</td><td>저절로 안 됨 → 🔧 <b>앱 업데이트 확인</b></td></tr></table>
  <p class="warn">⚠ 지킴이는 <b>Fire 시스템 업데이트 뒤 꺼질 수 있어요</b>. 업데이트가 있었으면 🔧 정보 줄에서 '유니크 지킴이 ✓'를 한 번 확인해 주세요. 갤럭시처럼 완전한 잠금은 아니에요 — 안전 모드로 다시 켜는 방법까지는 못 막아요.</p>
  <div class="btns"><a class="btn" href="/app/unique-tablet.apk">런처 앱 받기 (APK)</a></div>
</div></section>

<section class="pane" id="apps">
  <div class="card"><h2>📦 학습앱 (플레이스토어)</h2>
    <ol>
      <li>태블릿 런처 → <b>선생님 → 강사 PIN → 🔧 이 태블릿 → 관리 모드 15분</b>.</li>
      <li>플레이스토어(처음이면 학원 구글 계정 추가)에서 IXL · Class5 · ClassCard · AutoVoca · Cursive Writing Wizard · EBS 등을 설치. <b>엠베스트 태블릿</b>은 <b>메타수학 학생홈 · 메타채점</b>도 (이 두 개는 설치 앱으로만 열려요 · 메타수학 웹은 크롬).</li>
      <li><b>홈 버튼</b> → 런처가 앱을 이름으로 찾아 허용하고 다시 잠가요.</li>
    </ol>
  </div>
  <div class="card"><h2>🎧 엠베스트 SE 앱 (APK 파일)</h2>
    <p class="muted" style="margin:0 0 6px">플레이스토어에 없는 엠베스트 본사 앱이에요. 학원 구글 드라이브에 APK를 넣어 두고 쓰세요.</p>
    <table><tr><th>앱</th><th>태블릿 이름</th><th>쓰는 곳</th></tr>
      <tr><td>학생용</td><td><b>SE 수업 듣기</b></td><td>엠베스트 태블릿 → '엠베스트 강의' 단추</td></tr>
      <tr><td>교사용</td><td><b>SE 교사용</b></td><td>선생님 화면 → 엠베스트 묶음</td></tr></table>
    <ol>
      <li>관리 모드 15분을 켜요 (이 동안만 APK 설치가 열려요).</li>
      <li>드라이브(또는 USB)에서 APK를 눌러 설치.</li>
      <li>홈 버튼 → 다시 잠기고 런처가 자동으로 찾아요.</li>
    </ol>
  </div>
  <div class="card"><h2>⬆️ 태블릿 앱 업데이트</h2>
    <div class="ver" id="ver2"></div>
    <table><tr><th>기기</th><th>업데이트</th></tr>
      <tr><td><b>초기화한 잠금 태블릿</b></td><td>6시간 안에 저절로 (와이파이 켜져 있을 때)</td></tr>
      <tr><td><b>잠금 약함 (초기화 없이 깐 것)</b></td><td>태블릿에서 <b>선생님 → 강사 PIN → 🔧 이 태블릿 → 업데이트 확인</b></td></tr>
      <tr><td><b>유니크 웹창</b></td><td>웹창 나가기(뒤로 + 최근 앱 길게 → PIN) → <b>⬇️ 웹창 새 버전 설치</b> (크롬이 꺼져 있어도 돼요) → 설치 → 🔒 다시 고정하기</td></tr></table>
    <p class="tip">🔢 번호 목록의 '앱' 칸에서 기기마다 깔린 버전을 볼 수 있어요. 위 최신 버전보다 낮으면 업데이트가 안 된 기기예요.</p>
  </div>
</section>
<p class="muted" style="text-align:center;margin-top:18px">태블릿 런처 주소 · 유니크 utab · 엠베스트 mtab · 선생님 ttab (.unique-home.pages.dev)</p>
</div>
<script>
(function(){
  var EXEC=${JSON.stringify(EXEC)};
  function $(i){return document.getElementById(i);}
  function esc(v){return String(v==null?'':v).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;');}
  [].forEach.call(document.querySelectorAll('nav button'),function(b){b.onclick=function(){[].forEach.call(document.querySelectorAll('nav button'),function(x){x.classList.toggle('on',x===b);});[].forEach.call(document.querySelectorAll('.pane'),function(p){p.classList.toggle('on',p.id===b.dataset.p);});};});
  var key=(/[#&]t=([^&]+)/.exec(location.hash)||[])[1]||'';
  try{if(!key)key=sessionStorage.getItem('tadm')||'';}catch(e){}
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  function askPin(msg){$('useBox').innerHTML='<h2>오늘 태블릿 사용</h2><p class="muted">'+(msg||'강사 PIN 을 넣어 주세요')+'</p><div class="pin"><input id="pin" inputmode="numeric" maxlength="6" type="password"><button class="btn" id="pinGo">보기</button></div>';
    $('pinGo').onclick=function(){key=$('pin').value.trim();load();};}
  function load(){
    if(!key){askPin();return;}
    $('useBox').innerHTML='<h2>오늘 태블릿 사용</h2><p class="muted">불러오는 중…</p>';
    fetch(EXEC,{method:'POST',body:JSON.stringify({action:'tabToday',pin:key})}).then(function(r){return r.json();}).then(function(r){
      if(!r||!r.ok){askPin((r&&r.message)||'PIN 이 맞지 않아요');key='';return;}
      try{sessionStorage.setItem('tadm',key);}catch(e){}
      var h='<h2>오늘 태블릿 사용 <span class="muted">'+esc(r.날짜)+'</span></h2>';
      h+='<p class="now"><b>지금 쓰는 중</b> · '+(r.사용중.length?r.사용중.map(function(x){return esc(x.기기||'(이름 없는 기기)')+' — '+esc(x.이름)+' ('+esc(x.시각)+'~)';}).join(' · '):'없음')+'</p>';
      h+=r.학생.length?'<table><tr><th>학생</th><th>시작</th><th>끝</th><th>기기</th><th>연 것</th></tr>'+r.학생.map(function(x){return '<tr><td>'+esc(x.이름)+'</td><td>'+esc(x.시작)+'</td><td>'+esc(x.끝||'—')+'</td><td>'+esc(x.기기)+'</td><td>'+esc(x.앱.join(', '))+' <span class="muted">('+x.횟수+'번)</span></td></tr>';}).join('')+'</table>':'<p class="muted">오늘 태블릿에서 시작한 학생이 없어요</p>';
      var W=r.주간||[],top=W.length?W[0].횟수:1;
      h+='<h2 style="margin-top:16px">최근 7일 앱 사용 <span class="muted">많이 연 순</span></h2>'+(W.length?W.map(function(x){return '<div class="wb'+(x.횟수<=2?' low':'')+'"><span>'+esc(x.앱)+'</span><i style="width:'+Math.max(4,Math.round(x.횟수*100/top))+'%"></i><b>'+x.횟수+'번</b><small>'+x.학생수+'명</small></div>';}).join(''):'<p class="muted">아직 기록이 없어요</p>');
      h+='<div class="btns"><button class="btn o" id="re">↻ 새로 불러오기</button></div>';
      $('useBox').innerHTML=h;$('re').onclick=load;
    }).catch(function(){$('useBox').innerHTML='<h2>오늘 태블릿 사용</h2><p class="muted">연결이 안 돼요 · 잠시 뒤 다시</p>';});
  }
  load();

  /* 2026-11-12 원장님: 강사앱 📱 태블릿 탭 업데이트 — 최신 버전 · 🔢 번호 목록(tabDevList · tabDevRemove). 검색 허용·또렷은 강사앱 🧠 또렷 탭(home/ttr-app)으로 */
  function post(o){return fetch(EXEC,{method:'POST',body:JSON.stringify(o)}).then(function(r){return r.json();});}
  function gate(el,title,fn){   /* 열쇠(강사앱 로그인 · PIN)가 없으면 그 칸에 PIN 입력 */
    if(key){fn();return;}
    el.innerHTML='<h2>'+title+'</h2><p class="muted">강사 PIN 을 넣어 주세요</p><div class="pin"><input inputmode="numeric" maxlength="6" type="password"><button class="btn">확인</button></div>';
    var i=el.querySelector('input'),b=el.querySelector('button');b.onclick=function(){key=i.value.trim();if(key){try{sessionStorage.setItem('tadm',key);}catch(e){}fn();}};
  }
  function verChip(r,label){return r&&r.name?'<span>'+label+' <b>'+esc(r.name)+'</b> · '+esc(String(r.built||'').slice(5,10).replace('-','/'))+'</span>':'';}
  var VP=Promise.all([fetch('/app/version.json',{cache:'no-store'}).then(function(r){return r.json();}).catch(function(){return null;}),
               fetch('/app/lite-version.json',{cache:'no-store'}).then(function(r){return r.json();}).catch(function(){return null;})]).then(function(v){
    var h=verChip(v[0],'런처 최신')+verChip(v[1],'웹창 최신');h=h||'<span>버전 정보를 못 불러왔어요</span>';
    $('ver').innerHTML=h;$('ver2').innerHTML=h;window.__ver={app:v[0]&&v[0].name,lite:v[1]&&v[1].name};
  });
  function ver(x){return String(x.버전||'').replace('웹창','').trim();}
  /* 2026-11-16 IXL 앱 버전 — 8.2.3 뒤 새 버전은 랙·스크롤·와이파이 오류 */
  function ixl2(x){var v=String(x.IXL||''),a=v.split('.'),b=[8,2,3],n=false;if(parseInt(a[0],10))for(var i=0;i<3;i++){var q=parseInt(a[i]||0,10)||0;if(q!==b[i]){n=q>b[i];break;}}
    return !v?'<small class="muted">업데이트 전</small>':v==='없음'?'<small class="muted">없음</small>':n?'<b style="color:#A33">'+esc(v)+' ⚠ 새 버전</b>':'<b style="color:#1F6A3A">'+esc(v)+'</b>';}
  function acct2(x){var v=String(x.계정||'');return v==='있음'?'<b style="color:#1F6A3A">✓ 로그인됨</b>':v?'<b style="color:#A33">'+esc(v)+'</b>':'<small class="muted">업데이트 전</small>';}

  /* 🔢 번호 목록 */
  function devList(){
    var el=$('devBox');
    gate(el,'🔢 학원 태블릿 번호 목록',function(){
      el.innerHTML='<h2>🔢 학원 태블릿 번호 목록</h2><p class="muted">불러오는 중…</p>';
      VP.then(function(){return post({action:'tabDevList',pin:key});}).then(function(r){
        if(!r||!r.ok){key='';devList();return;}
        var L=r.목록||[],live=L.filter(function(x){return !x.상태;}),V=window.__ver||{};
        function low(x){var v=ver(x),n=String(x.앱).indexOf('웹창')>=0?V.lite:V.app;return v&&n&&v!==n;}
        var h='<h2>🔢 학원 태블릿 번호 목록</h2><p class="muted">등록 '+live.length+'대 (유니크 '+live.filter(function(x){return x.학원!=='mbest';}).length+' · 엠베스트 '+live.filter(function(x){return x.학원==='mbest';}).length+')'
          +(r.겹침수?' · <b style="color:#A33">⚠ 번호 겹침 '+r.겹침수+'대</b>':' · 겹치는 번호 없음')+(r.계정없음수?' · <b style="color:#A33">스토어 학원 계정 확인 필요 '+r.계정없음수+'대</b>':' · 스토어 계정 문제 없음')+(r.IXL새버전수?' · <b style="color:#A33">IXL 새 버전(8.2.3 뒤) '+r.IXL새버전수+'대 — 태블릿 🔧 「IXL 자동 업데이트 끄기」</b>':'')+'</p>';
        h+=L.length?'<table><tr><th>번호</th><th>학원</th><th>앱 · 버전</th><th>스토어 계정</th><th>IXL</th><th>기종 · 안드로이드</th><th>마지막 켜짐</th><th></th></tr>'+L.map(function(x){
          return '<tr class="'+(x.겹침?'dup ':'')+(x.오래||x.상태?'old':'')+'"><td><b>'+esc(x.이름)+'</b>'+(x.겹침?' ⚠':'')+(x.상태?'<br><small>'+esc(x.상태)+'</small>':'')+'</td><td>'+(x.학원==='mbest'?'엠베스트':'유니크')+'</td><td>'+esc(x.앱)+' '+esc(ver(x))+(low(x)?' <small style="color:#B26A00">⬆ 업데이트 필요</small>':'')+'</td><td>'+acct2(x)+'</td><td>'+ixl2(x)+'</td><td>'+esc(x.모델)+'</td><td>'+esc(String(x.마지막).slice(5,16))+'</td><td>'+(x.오래||x.상태||x.겹침?'<button type="button" data-rm="'+esc(x.did)+'">빼기</button>':'')+'</td></tr>';}).join('')+'</table>':'<p class="muted">아직 등록된 태블릿이 없어요 (태블릿 앱 업데이트 뒤 켜지면 저절로 올라와요)</p>';
        h+='<div class="btns"><button class="btn o" id="devRe">↻ 새로 불러오기</button></div>';
        el.innerHTML=h;$('devRe').onclick=devList;
        el.onclick=function(e){var b=e.target.closest('[data-rm]');if(!b)return;b.disabled=true;
          post({action:'tabDevRemove',pin:key,did:b.dataset.rm}).then(function(){devList();}).catch(function(){b.disabled=false;});};
      }).catch(function(){el.innerHTML='<h2>🔢 학원 태블릿 번호 목록</h2><p class="muted">연결이 안 돼요 · 잠시 뒤 다시</p>';});
    });
  }

  var opened={};
  [].forEach.call(document.querySelectorAll('nav button'),function(b){b.addEventListener('click',function(){
    var p=b.dataset.p;if(p==='dev'&&!opened.dev){opened.dev=1;devList();}
  });});
})();
</script>
</body></html>`;
}

function setupPage(QR) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>유니크 태블릿 설치 QR</title>
<style>
body{margin:0;font-family:'Noto Sans KR',system-ui,sans-serif;background:#FAF7F1;color:#2B1F17}
.w{max-width:880px;margin:0 auto;padding:24px 18px}h1{font-size:24px;margin:0 0 4px;color:#4B2E4F}p{line-height:1.6}
.card{background:#fff;border:1px solid #E6DCCB;border-radius:16px;padding:18px;margin:14px 0}
label{display:block;font-size:14px;color:#6B5A4D;margin:8px 0 4px}input,select{width:100%;font-size:17px;padding:10px;border:1px solid #E6DCCB;border-radius:10px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}#qr{background:#fff;text-align:center}#qr svg{width:100%;max-width:380px;height:auto}
ol li{margin:6px 0}button{font:inherit;padding:10px 16px;border-radius:10px;border:0;background:#4B2E4F;color:#fff;font-weight:700}
.warn{background:#FFF4DC;border-radius:12px;padding:10px 14px;color:#7A5A14;font-size:14px}
@media(max-width:760px){.cols{grid-template-columns:1fr}}@media print{.noprint{display:none}}
</style></head><body><div class="w">
<h1>유니크 태블릿 설치 QR</h1>
<p>초기화한 안드로이드 태블릿을 <b>학원 잠금 태블릿</b>으로 만드는 QR이에요. 와이파이 정보는 이 화면에서만 쓰고 어디에도 저장하지 않아요.</p>
<div class="cols">
  <div class="card noprint">
    <label>학원 와이파이 이름 (SSID)</label><input id="ssid" placeholder="예: UNIQUE_2G">
    <label>와이파이 비밀번호</label><input id="pw" type="text" autocomplete="off">
    <label>보안 방식</label><select id="sec"><option>WPA</option><option>WEP</option><option value="NONE">없음</option></select>
    <p class="warn">와이파이를 비워 두면 태블릿에서 직접 와이파이를 고른 뒤 QR을 찍어요.</p>
    <button type="button" id="mk">QR 만들기</button> <button type="button" onclick="print()">인쇄</button>
  </div>
  <div class="card" id="qr">와이파이를 넣고 <b>QR 만들기</b>를 누르세요</div>
</div>
<div class="card">
  <b>설치 순서 (태블릿 한 대에 약 5분)</b>
  <ol>
    <li>태블릿을 <b>초기화</b>합니다 (설정 → 일반 → 초기화). 이미 초기화된 기기는 그대로.</li>
    <li>처음 나오는 <b>시작 화면(언어 고르기)의 빈 곳을 6번 연속</b> 톡톡 누릅니다 → QR 스캐너가 열려요.</li>
    <li>이 화면의 QR을 찍습니다 → 와이파이 연결 → 「유니크 태블릿」 앱을 받아 <b>학원 기기</b>로 설정해요.</li>
    <li>구글 계정·약관 화면이 나오면 <b>건너뛰기</b> (플레이스토어 앱 설치가 필요하면 나중에 관리 모드에서 계정 추가).</li>
    <li>런처가 뜨면 아래 <b>선생님 → 🔧 이 태블릿 → 이름 · 학원 정하기</b> (예: 유니크1관-03 / 유니크).</li>
    <li>선생님 → 🔧 이 태블릿 → <b>떠 있는 단추 켜기</b> → 「유니크 태블릿」 켜고 홈으로 (다른 앱 위에 「🏠 학습창」 단추가 떠요 · 한 번만).</li>
    <li>학습앱(IXL·Class5 등)이 필요하면 <b>관리 모드 15분 → 플레이스토어</b>에서 설치 → 홈으로 오면 자동으로 찾아 허용하고 다시 잠겨요.</li>
  </ol>
  <p class="warn">6번 눌러도 QR 스캐너가 안 나오는 기종은 알려 주세요 — 다른 설치 방법(케이블 연결)이 있어요.</p>
</div>
</div>
<script>${QR}</script>
<script>
(function(){
  var BASE={
    "android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME":"kr.unique.tablet/kr.unique.tablet.AdminReceiver",
    "android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_DOWNLOAD_LOCATION":"${UTAB_URL}app/unique-tablet.apk",
    "android.app.extra.PROVISIONING_DEVICE_ADMIN_SIGNATURE_CHECKSUM":"${SIGN_SUM}",
    "android.app.extra.PROVISIONING_SKIP_ENCRYPTION":true,
    "android.app.extra.PROVISIONING_LEAVE_ALL_SYSTEM_APPS_ENABLED":true,
    "android.app.extra.PROVISIONING_LOCALE":"ko_KR",
    "android.app.extra.PROVISIONING_TIME_ZONE":"Asia/Seoul"
  };
  qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
  function make(){
    var o=JSON.parse(JSON.stringify(BASE)),s=document.getElementById('ssid').value.trim();
    if(s){o["android.app.extra.PROVISIONING_WIFI_SSID"]=s;var sec=document.getElementById('sec').value;
      o["android.app.extra.PROVISIONING_WIFI_SECURITY_TYPE"]=sec;if(sec!=='NONE')o["android.app.extra.PROVISIONING_WIFI_PASSWORD"]=document.getElementById('pw').value;}
    var q=qrcode(0,'M');q.addData(JSON.stringify(o),'Byte');q.make();
    document.getElementById('qr').innerHTML=q.createSvgTag(6,4)+'<p style="font-size:13px;color:#6B5A4D">'+(s?'와이파이: '+s.replace(/</g,'&lt;'):'와이파이 없이')+'</p>';
  }
  document.getElementById('mk').onclick=make;
})();
</script>
</body></html>
`;
}
