// 설치형 앱 껍데기 (2026-10-14) — 태블릿·휴대폰에 설치해 열고 닫기 좋은 앱 3개
//   강사앱          https://tapp.unique-home.pages.dev/      하단 탭: 강사 홈 · 수업 카드 · 성장 기록 · 메뉴 (PIN 로그인)
//   유니크 학생앱   https://ustudent.unique-home.pages.dev/  하단 탭: 학습여권 · 리포트 (이름 + 비밀번호)
//   엠베스트 학생앱 https://mstudent.unique-home.pages.dev/  하단 탭: 학습 트래커 · 월간 리포트 (이름 + 비밀번호)
//  · 화면을 새로 만들지 않고 기존 통합 앱(Apps Script) 화면을 탭 안에 그대로 띄움
//  · 통합 앱 화면은 주소에 &in=tapp 이 붙으면 이동을 이 앱 안에서 처리 (reg/Config.html '강사앱 연결')
//  · 앱마다 자기 주소(Cloudflare Pages 별칭)를 씀 — 홈페이지 설치 범위(/)와 겹치면 안드로이드 설치가 꼬였음
//    빌드 결과: home/dist-apps/<key>/ → .github/workflows/deploy-home.yml 이 branch <key> 로 배포
//  · 서버 쪽: REG_Code_확장 엠베스트.gs 의 tappLogin · tappPing · sappRoster · sappLogin
import fs from 'fs';
import path from 'path';

let ACCESS = null, FAST = null;   // 2026-12-03 FAST = shared/fast-pages.json (강사 화면을 Cloudflare 에서)
export const TAPP_URL = 'https://tapp.unique-home.pages.dev/';

function apps(SC) {
  const help = (who, tabs, extra) => `<h2>${who} 사용법</h2>
  <p style="margin:0">한 번 로그인하면 이 기기에서 12시간 동안 유지돼요. 앱을 닫았다 열어도 <b>보던 탭 그대로</b> 열려요.</p>
  <h3>아래 탭</h3><ul>${tabs.map(t => `<li><b>${t.e} ${t.l}</b> — ${t.h}</li>`).join('')}</ul>
  <h3>알아 두기</h3><ul><li>탭을 오가도 쓰던 내용이 그대로예요. 새로 불러오려면 위 <b>↻</b>.</li>
  <li>휴대폰 <b>뒤로</b> 버튼은 앱 안에서 이전 화면으로 가요.</li>${extra || ''}</ul>`;
  /* 2026-11-18 원장님: 사이드바는 강사 입력 · 리뷰 · 상담 + Class5·IXL + Andrew's Desk 만. 나머지(side: false)는 지우지 않고 숨김
     → ☰ 메뉴 '🎬 학습 프로그램'·'더 보기' 카드에서 열림(같은 탭 · 자동 로그인 그대로) · 각자 ⋯ → 탭 편집에서 다시 켤 수 있음(favMe().show) */
  const T_TEACH = [
    { k: 'now', e: '🏫', l: '지금 학원', page: 'mnow', acadOnly: 'mbest', h: '엠베스트 첫 화면 — 지금 학원에 있는 아이 · 맞이·배웅·조기 하원·막혔어요 띠 · 내 담당 고르기 · 한 줄 기록 · 마감 체크' },   // 2026-11-08 하루 레일 추천안 (reg/NOW_Functions.gs) — 예전 화면은 옆 탭에 그대로
    { k: 'live', e: '📡', l: '지금 수업', page: 'live', drop: true, h: '수업 중 관제 — 태블릿마다 지금 쓰는 앱 · 신호등(학습 중 · 멈춤 · 계획과 다름 · 꺼짐) · ⚠ 도와줄 아이 · 누르면 오늘 분량 −/+ · 💪 열심히 터치 · 📺 TV로 띄우기 (reg/LIVE_Functions.gs)' },   // 2026-11-26 원장님 "강사들도 화면에 띄우기 좋게 사이드에 꺼내두자"
    { k: 'intake', e: '📝', l: '정보 채우기', page: 'mintake', acadOnly: 'mbest', drop: true, h: '[임시 · 2026-11-18] 엠베스트 학생 정보 함께 채우기 — 학생마다 같은 칸(과목·출판사·기말 범위·교재 쪽수·연산 미니진단·국어 수준·습관·목표 고교·학부모 기대) → 원장 확인. 다 채우면 이 줄 지우기 (reg/INTAKE_Functions.gs)' },   // 2026-11-18 원장님 "사이드바에 임시로 꺼내줘"
    { k: 'bookfee', e: '📚', l: '교재비', page: 'billing', acadOnly: 'mbest', drop: true, h: '엠베스트 교재비 — 미납 목록 · 입금 확인 · 학부모 안내 문자 (청구_원장, reg/BILLING_Functions.gs)' },   // 2026-12-02 원장님 "엠베스트 선생님 왼쪽 사이드바에 교재비 메뉴"
    { k: 'ttable', e: '🗓', l: '시간표', page: 'mtable', acadOnly: 'mbest', drop: true, h: '엠베스트 시간표 — 요일별 · 시간대 × 학년 명단 · 학년별/등원 순 출석부에서 바로 등원·하원·결석 (유니크 수업 시간은 빼고) · 예약 = 신청시간표, 출석 = 등하원기록 (reg/TTABLE_Functions.gs)' },   // 2026-12-02 원장님 "강사앱 사이드에 시간표 메뉴 단추 — 시간표 보고 출석 체크, 요일별·학년별·시간대별 명단"
    { k: 'check', side: false, e: '🔎', l: '현황 조사', page: 'mcheck', acadOnly: 'mbest', drop: true, h: '엠베스트 — 학생별 빈칸(시험 단계·범위·약점·점수·일정) · 오늘 과목·분량·한마디를 고르면 학생 🧭 내신 나침반에 바로' },   // 2026-11-12 reg/MCHECK_Functions.gs
    { k: 'home', e: '🏠', l: '강사 홈', page: 'worklog', h: '오늘 나에게 온 일 · 학생 한 줄 기록 · 업무일지' },
    { k: 'meet', e: '🤝', l: '만남', page: 'umeet', acadOnly: 'unique', h: '유니크 — 오래 못 만난 순으로 보고 오늘 만날 아이 고르기 · 메모 4칸 (강사노트·그로스로그로)' },   // 2026-11-09 reg/MEET_Functions.gs
    { k: 'kclass', e: '🧸', l: '유치부', page: 'kclass', drop: true, acadOnly: 'unique', h: '유치부 수업 · Kindy Class — ① 재료 ② 주간 보드(팀×칸×선생님) ③ 수업 중 바로 기록 ④ 팀원 기록 ⑤ 목요일 편지 ⑥ 팀 · 한글·영어 병기 (reg/KCLASS_Functions.gs)' },   // 2026-11-24 원장님: 유니크 강사 모두
    { k: 'lesson', e: '🧑‍🏫', l: '수업 카드', page: 'lesson', h: '수업 중 학생 한 명 (할 일 · 막혔어요 · 본 것 한 줄)' },
    { k: 'ttr', side: false, e: '🧠', l: '또렷', url: 'https://ttr.unique-home.pages.dev/?in=tapp', sso: true, drop: true, h: '태블릿 수업 통제 (유니크·엠베스트 태블릿 고르기) — 또렷 10·20분 열기/닫기(게임 고르기) · 크롬 검색 5·10·15분 허용 · 반 결과와 학생별 피드백. 강사앱 로그인 그대로 들어가요.' },   // 2026-11-12 home/ttr-app
    { k: 'bus', side: false, e: '🚌', l: '차량', page: 'bus', drop: true, h: '오늘 운행(📍 지도 · ✓ 완료) · 요일별 노선 · 변경 입력 — 바꾸면 홈페이지 노선표에도 바로' },   // 2026-10-17 drop = 필요할 때만 열고, 다른 탭으로 가면 닫음(속도)
    { k: 'grow', e: '📈', l: '성장 기록', page: 'mbestgrowth', urlUnique: SC.links.growthUnique, extUnique: true, h: '유니크: 그로스로그 / 엠베스트: 스터디로그' },
    { k: 'review', e: '🗂', l: '학원 리뷰', page: 'rvforum', drop: true, h: '학원 리뷰 · 리뷰 토론 — 📊 학생별 기록 완성도(거의 완성 · 진행 중 · 거의 안 됨) · 자료 모으기 · AI 초안 · 선생님 관점 · 승인 (시범 7명)' },   // 2026-11-17 원장님: 리뷰 토론을 사이드 버튼으로 (reg/REVIEW_Functions.gs)
    { k: 'consult', e: '💬', l: '상담', page: 'consult', drop: true, h: '상담 허브 — 오늘 연락할 곳 · 흐름판 · 대기 접수 · ✅ 수강등록함 (정한 강사 — shared/staff-tabs.json nameTabs)' },   // 2026-11-13
    { k: 'c5ixl', e: '🎬', l: 'Class5·IXL', page: 'lhub', drop: true, acadOnly: 'unique', h: 'Class5 · IXL 관리 — 업로드 → 현황 → 지도 → 배포 → 리뷰 한 페이지 · 학생별 Class5 과제·더빙 발음·IXL 진단 · 🚩 지도 신호' },   // 2026-11-17 원장님: 사이드 버튼으로 (reg/LHUB_Functions.gs)
    { k: 'ixl', e: '🔬', l: 'IXL', url: 'https://ixl.unique-home.pages.dev/?in=tapp', drop: true, acadOnly: 'unique', h: 'IXL 한 칸 — ⑧ IXL 100 인쇄 · 런처로 보내기 · ⑨ 막힘 → 팀(같은 것을 모르는 아이가 많은 순 · 수업짜기 재료) · 반 보드 · 학생 한 장. 처음 한 번 강사 PIN 4자리.' },   // 2026-12-04 원장님 "강사앱에 IXL만 따로 뗀 카테고리 — 막힌 걸로 팀 짜기 + IXL 100 인쇄"
    { k: 'wbook', e: '📚', l: '워크북', url: 'https://workbook.unique-home.pages.dev/?in=tapp', drop: true, acadOnly: 'unique', h: '워크북 누적 현황 — 라즈 책 통합워크북·쓰기 탐구를 레벨(L0~L8 기본·도전)마다 한 주씩 쌓기 · 전체 지도 · 주차별 제작 상태 · PDF 열어 인쇄 · 다음 만들 차례 요청 문구(Claude 대화로 제작) (home/workbook-app)' },   // 2026-12-06 원장님 "형태는 강사앱, 실제는 Claude 대화로 만드는 셈"
    { k: 'plan', side: false, e: '🧩', l: '수업짜기', page: 'teams', h: '수업 팀 — 시간대 학생을 팀으로 · 팀 테마 · 회차별 수업짜기 (유니크)' },   // 2026-10-19
    { k: 'desk', e: '🎓', l: 'Desk', page: 'desk', h: "Andrew's Desk — 반별 지도 주제 → 세부 지도안(영·한) 배포 · 반별 결과 · 학생 분석표 · 강사 근무 (원장 직급)" },   // 2026-10-16
    { k: 'kids', side: false, e: '🌱', l: '새싹', url: 'https://haru.uniqueulsan.workers.dev/kids-admin?in=tapp', sso: true, h: '하루영어 새싹 (유치부 가정 미션) — 원장·부원장·실장: 열어 주기 · 아이 등록 · 퇴원 정리 / 강사: 기록 보기 · 답장. 강사앱 로그인 그대로 들어가요.' },   // 2026-10-31
    { k: 'korh', side: false, e: '📗', l: '하루국어', url: 'https://haru.uniqueulsan.workers.dev/kor-admin?in=tapp', sso: true, drop: true, h: '하루국어 학원 관리 — 강사: 담당 학생 진도·월간 리포트·한마디 · 레벨 테스트 / 원장·부원장·실장: 학생 등록 · 회차 검수 · 오류 신고. 강사앱 로그인 그대로 들어가요.' },   // 2026-11-28
    { k: 'voca', side: false, e: '📘', l: '하루영단어', url: 'https://haru-vocab.uniqueulsan.workers.dev/voca-admin?in=tapp', sso: true, drop: true, acadOnly: 'unique', h: '하루영단어 — 단계(K 유치~J 고3 · S 시험 · N · W 성인) → 세트 → 단어(그림·뜻·품사·예문·발음 듣기) · 뜻 가리기 · 세트 목록 인쇄. 강사앱 로그인 그대로 들어가요.' },   // 2026-12-02
    { k: 'tablet', side: false, e: '📱', l: '태블릿', url: 'https://utab.unique-home.pages.dev/admin.html?in=tapp', sso: true, drop: true, h: '유니크 태블릿 — 오늘 사용 · 🔢 번호 목록(겹침·업데이트 안 된 기기) · 새 태블릿 · 웹창 · 학습앱 · 업데이트 (원장·부원장·실장)' },   // 2026-11-01 · 11-12 번호 목록·버전·기종·웹창 안내 보강
    { k: 'atelier', side: false, e: '📖', l: '아틀리에', url: 'https://atelier.unique-home.pages.dev/', sso: true, drop: true, acadOnly: 'unique', h: '텍스트 아틀리에 · 크래프트 — 강사앱 로그인 그대로 강사 모드로 열려요 · 📚 학원 세트(세트 만들기 · 학년·학생 일괄 배정 · 모든 태블릿) · 개인 기록(학생별 학원 기록 불러오기) · 지문(본문 올리기·자료 요청함) · 분석지' },   // 2026-11-09
    { k: 'station', side: false, e: '🚂', l: '스테이션', page: 'ussboard', drop: true, acadOnly: 'unique', h: 'Unique Station — 학생별 문장 기차 위치 · 2주 넘게 머문 아이 · 나의 글 확인 → 숙달 확정(4 안정 사용 · 5 숙달) + 한마디 → 공개하면 학생 앱·월간리포트(학부모 리뷰)로' },   // 2026-11-12 reg/STATION_Functions.gs
    { k: 'grammar', side: false, e: '🏋', l: 'Grammar Gym', page: 'ggboard', drop: true, acadOnly: 'unique', h: 'Grammar Gym — 학생별 오늘 학습 · 최근 학습일 · 진단 점수 · 교재 통과 → 학부모 월간 리뷰 한마디·승인 · 리뷰 한 명/여러 명 한꺼번에 인쇄' },   // 2026-12-03 원장님: 강사앱에 연결 (reg/GG_Functions.gs)
    { k: 'up', side: false, e: '📘', l: 'UP 유니크완전', page: 'upboard', drop: true, h: 'UP 유니크완전(예비 6학년) — 오늘·지난 7일 체크 · 밀린 할 일 · 미니 테스트/평가지/진단 점수 넣기 · 월간 학부모 리포트 인쇄' },   // 2026-12-07 원장님 '모두 하자' (reg/UP_Functions.gs)
    { k: 'owner', e: '👑', l: '원장', page: 'owner', own: true, h: '원장 현황 — 할 일 주기 · 일정 · 공유받은 일 · 강사들이 한 일 · 입력 확인 (원장 직급에게만)' },   // 2026-10-16
    { k: 'menu', e: '☰', l: '메뉴', page: 'app', go: 'admin', h: '나머지 모든 화면. 메뉴에서 연 화면은 이 탭에 열려서 강사 홈·수업 카드는 그대로 남아요.' }
  ];
  const T_U = [
    { k: 'mission', e: '📓', l: '학습여권', page: 'student', h: '도장 찍기(🏫 학원 · 🏠 집) · 이번 주 미션 · 과제 사진 · 수업 자료' },   // 2026-10-15 학습여권을 트래커 안으로
    { k: 'report', e: '📋', l: '리포트', page: 'report', h: '이번 달 리포트' }
  ];
  const T_M = [
    { k: 'tracker', e: '🚀', l: '학습 트래커', page: 'student', h: '오늘 할 것 · 공부 기록 · 학습 현황' },
    { k: 'report', e: '📋', l: '월간 리포트', page: 'report', h: '이번 달 리포트' }
  ];
  const T_P = [
    { k: 'home', e: '🏠', l: '우리 아이', page: 'parent', h: '오늘 학습 · 선생님이 아이에게 전한 말 · 학원 소식' },
    { k: 'report', e: '📋', l: '월간 리포트', page: 'report', h: '이번 달 리포트' }
  ];
  const LEVEL = { k: 'level', e: '📝', l: '레벨 진단', page: 'join', h: '선생님이 안내할 때만' };
  return [
    { key: 'tapp', name: '유니크·엠베스트 강사앱', short: '강사앱', title: '강사앱', icon: 'teacher', theme: '#2B1F17',
      role: 'admin', login: 'pin', switchAcad: true, acad: 'unique', who: '선생님', home: 'home', fallback: 'menu', push: true,
      pushT: { lbl: '엠베스트 알림', sub: '근무 중 미등원 10분 · 조기 하원 · 🙋 막혔어요', on: '켜져 있어요 · 엠베스트 근무 중에 알려 드려요', ok: '엠베스트 근무 중에 알려 드려요', off: '이 휴대폰의 엠베스트 알림을 끌까요?' },   // 2026-11-08
      tabs: T_TEACH, extra: [], preload: ['home', 'owner', 'lesson', 'menu'], wake: true,   // 2026-10-17 원장 탭도 미리 (원장 직급만 보이는 탭이라 다른 강사는 해당 없음)
      guide: `<h2>Recording student insights — a quick guide</h2>
  <p style="margin:0;color:#6B5A4D">For Andrew and all English-speaking teachers · 2026-10</p>
  <h3>Setup (once)</h3>
  <p style="margin:0"><b>Use only this Teacher App.</b> Install it on your phone (⋯ → 📲 Install), log in with your 4-digit PIN (stays logged in for 12 hours), then tap <b>[한 → English]</b> at the bottom-left of any screen once — your device remembers it.<br><i>Example:</i> after class → open the app → you are already logged in → type one line.</p>
  <h3>1. During class → 🧑‍🏫 Lesson Card → "📝 What I saw"</h3>
  <p style="margin:0"><b>Write what you observed in the lesson, one line per student.</b> Search the student by name, type one sentence, and keep the visibility at <b>"Teachers only (internal)"</b>. Korean staff and the director polish anything that goes to parents.<br><i>Example:</i> “Read aloud to the end without stopping — first time this month.” / “Avoids speaking when unsure; answered only after I modeled the sentence.”</p>
  <h3>2. Outside class → 🏠 Teacher Home → 📒 Notes</h3>
  <p style="margin:0"><b>Pick the student, choose a category, write one line.</b> Categories: Student record · Concern · Question · Request to the academy. Student records and concerns are added to the student's GrowthLog automatically; questions and requests go to the director's inbox.<br><i>Example:</i> [Concern] “Seems tired on Mondays; attention drops after 20 min.”</p>
  <h3>3. Keep it short and factual</h3>
  <p style="margin:0"><b>One fact and, if possible, one number.</b> Describe what happened rather than labels about the child. English is fine — the weekly GrowthPlan AI reads English notes too. Use the 🎤 voice-typing key on your phone keyboard; it takes about 10 seconds.<br><i>Example:</i> ✗ “He is lazy.” → ✓ “Skipped 2 of 5 IXL tasks; finished after I sat next to him.”</p>
  <h3>Bottom tabs</h3>
  <ul><li><b>🏠 Teacher Home</b> — today's tasks for you · notes · work log</li><li><b>🧑‍🏫 Lesson Card</b> — one student during class</li><li><b>🗂 Academy Review</b> — the monthly review page per student</li><li><b>💬 Consult</b> — consultations and new students</li><li><b>📈 Growth</b> — GrowthLog (Unique) / StudyLog (Mbest)</li><li><b>☰ Menu</b> — all other screens</li></ul>`,
      help: help('강사앱', T_TEACH, '<li>위의 <b>유니크 / 엠베스트</b>로 학원을 바꿔요.</li><li><b>⋯ → 🪶 간편 모드</b>: 강사 홈(오늘 나에게 온 일 · 노트)과 수업 카드(강사 할 일 체크 · 본 것 한 줄)만 보여요. 다시 누르면 전체 모드.</li><li>여럿이 쓰는 태블릿은 끝나고 <b>⋯ → 🔒 로그아웃</b>.</li>') },
    { key: 'ustudent', name: '유니크영어 학생앱', short: '유니크 학생', title: '유니크 학생앱', icon: 'u-student', theme: '#4B2E4F',
      role: 'student', login: 'student', switchAcad: false, acad: 'unique', who: '', home: 'mission', fallback: '',
      tabs: T_U, extra: [LEVEL], preload: ['mission'], wake: false,
      help: help('유니크 학생앱', T_U, '<li>오래 안 쓰면 잠겨요 → 학생증 비밀번호만 다시.</li><li>동생·형제가 같이 쓰면 <b>⋯ → 다른 학생으로 로그인</b>.</li>') },
    { key: 'mstudent', name: '엠베스트유곡 학생앱', short: '엠베스트 학생', title: '엠베스트 학생앱', icon: 'm-student', theme: '#2E9E73',
      role: 'student', login: 'student', switchAcad: false, acad: 'mbest', who: '', home: 'tracker', fallback: '',
      tabs: T_M, extra: [LEVEL], preload: ['tracker'], wake: false,
      help: help('엠베스트 학생앱', T_M, '<li>오래 안 쓰면 잠겨요 → 학생증 비밀번호만 다시.</li><li>동생·형제가 같이 쓰면 <b>⋯ → 다른 학생으로 로그인</b>.</li>') },
    // 2026-11-03 엠베스트 학부모앱 — 아이 이름 + 학부모 연락처 뒤 4자리(30일 유지) · 🔔 등원·하원 알림(웹푸시, reg/PUSH_Functions.gs + push/ Worker)
    { key: 'mparent', name: '엠베스트유곡 학부모앱', short: '엠베스트 학부모', title: '엠베스트 학부모앱', icon: 'm-parent', theme: '#2E9E73',
      role: 'parent', login: 'parent', switchAcad: false, acad: 'mbest', who: '', home: 'home', fallback: '', push: true,
      tabs: T_P, extra: [], preload: [], wake: false,
      help: help('엠베스트 학부모앱', T_P, '<li><b>⋯ → 🔔 등하원 알림</b>을 켜면 아이가 학원에서 등원·하원을 찍을 때 휴대폰으로 알려 드려요. 하원 알림에는 그날 선생님이 남긴 숙제·한마디가 함께 와요.</li><li><b>아이폰</b>은 먼저 <b>공유 □↑ → 홈 화면에 추가</b>로 설치하고, 설치된 앱을 열어서 알림을 켜야 해요.</li><li>한 번 로그인하면 이 휴대폰에서 30일 유지돼요. 형제·자매는 위 띠에서 바꿔 봐요.</li>') },
    // 2026-10-16 차량앱 — 차량용 전화기 한 대에 차량 화면만 (강사앱 🚌 차량 탭과 같은 화면). 화면 꺼짐 방지 기본 켜짐
    { key: 'cbus', name: '유니크·엠베스트 차량앱', short: '차량', title: '차량앱', icon: 'bus', theme: '#2B3A55',
      role: 'admin', login: 'pin', switchAcad: false, acad: 'unique', who: '선생님', home: 'bus', fallback: 'bus',
      tabs: [{ k: 'bus', e: '🚌', l: '차량', page: 'bus', h: '오늘 운행(📍 지도 · ✓ 완료) · 노선표 · 변경 · 기록' }], extra: [], preload: [], wake: true, wakeDefault: true, longLogin: true,
      help: help('차량앱', [{ e: '🚌', l: '차량', h: '위의 🚍 오늘 운행 · 📋 노선표 · ✏️ 변경 · 🕘 기록' }], '<li>운행 중에는 화면이 꺼지지 않아요 (⋯ → 🔆 에서 끄고 켬).</li><li>차량용 전화기는 PIN 한 번이면 12시간 유지돼요.</li>') }
  ];
}

export function buildTeacherApp(ROOT, OUT) {
  const SC = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'shared', 'shortcuts.json'), 'utf8'));
  ACCESS = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'shared', 'staff-tabs.json'), 'utf8'));
  FAST = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'shared', 'fast-pages.json'), 'utf8'));   // 2026-10-16 직급·멤버십별 탭
  const ver = new Date().toISOString().slice(0, 16);
  const BASE = path.join(ROOT, 'dist-apps');
  fs.rmSync(BASE, { recursive: true, force: true });
  fs.rmSync(path.join(ROOT, 'dist-tapp'), { recursive: true, force: true });
  for (const A of apps(SC)) {
    const D = path.join(BASE, A.key);
    fs.mkdirSync(path.join(D, 'sc'), { recursive: true });
    for (const s of ['192', '512']) fs.copyFileSync(path.join(OUT, 'sc', `${A.icon}-${s}.png`), path.join(D, 'sc', `${A.icon}-${s}.png`));
    fs.writeFileSync(path.join(D, 'app.webmanifest'), JSON.stringify({
      id: '/', name: A.name, short_name: A.short, lang: 'ko', start_url: '/?src=app', scope: '/',
      display: 'standalone', orientation: 'any', background_color: '#FAF7F1', theme_color: A.theme,
      icons: [
        { src: `/sc/${A.icon}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `/sc/${A.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: `/sc/${A.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
      shortcuts: A.tabs.slice(0, 2).map(t => ({ name: t.l, url: '/?tab=' + t.k, icons: [{ src: `/sc/${A.icon}-192.png`, sizes: '192x192' }] }))
    }, null, 1));
    fs.writeFileSync(path.join(D, 'sw.js'), SW(A, ver));
    fs.writeFileSync(path.join(D, '_headers'), '/*\n  Cache-Control: no-cache\n');
    fs.writeFileSync(path.join(D, 'index.html'), PAGE(A, SC));
  }
  // 예전 강사앱 주소 /t/ → 새 주소로 넘겨주기 + 예전 서비스워커는 스스로 지움
  const T = path.join(OUT, 't');
  fs.mkdirSync(T, { recursive: true });
  fs.writeFileSync(path.join(T, 'index.html'), `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>강사앱</title>
<script>location.replace('${TAPP_URL}' + location.search);</script></head><body style="font-family:sans-serif;padding:30px;text-align:center">강사앱으로 이동합니다… <a href="${TAPP_URL}">열기</a></body></html>`);
  fs.writeFileSync(path.join(T, 'sw.js'), "self.addEventListener('install',function(){self.skipWaiting();});self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x);}));}).then(function(){return self.registration.unregister();}));});");
}

const SW = (A, ver) => `// ${A.title} 껍데기 기억 (${ver}) — 학생 정보·화면 내용은 기억하지 않음
var C = 'app-${ver}';
var FILES = ['/', '/app.webmanifest', '/sc/${A.icon}-192.png', '/sc/${A.icon}-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('push', function (e) {   // 2026-11-03 학부모앱 등하원 알림
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '${A.title}', { body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag,
    icon: '/sc/${A.icon}-192.png', badge: '/sc/${A.icon}-192.png', data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) { if ('focus' in ws[i]) return ws[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var key = u.pathname === '/' || u.pathname === '/index.html' ? '/' : u.pathname;
  if (FILES.indexOf(key) < 0) return;
  // 새 것을 먼저, 인터넷이 느리거나 끊기면 기억해 둔 것 (2.5초)
  e.respondWith(new Promise(function (res) {
    var done = false;
    var t = setTimeout(function () { caches.match(key).then(function (r) { if (r && !done) { done = true; res(r); } }); }, 2500);
    fetch(e.request).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); }
      if (!done) { done = true; clearTimeout(t); res(r); }
    }).catch(function () { caches.match(key).then(function (r) { if (!done) { done = true; clearTimeout(t); res(r || Response.error()); } }); });
  }));
});
`;

const PAGE = (A, SC) => {
  const CFG = {
    exec: SC.exec, role: A.role, login: A.login, switchAcad: A.switchAcad, acad: A.acad, home: A.home, fallback: A.fallback,
    tabs: A.tabs.map(({ h, ...t }) => t), extra: A.extra.map(({ h, ...t }) => t), preload: A.preload, longLogin: !!A.longLogin, title: A.title, key: A.key,
    wakeDefault: !!A.wakeDefault, push: !!A.push, pushT: A.pushT || null,
    fast: A.key === 'tapp' && FAST && FAST.base ? { base: FAST.base, pages: FAST.pages } : null,   // 2026-12-03 강사 화면 Cloudflare (passport/src/tpages.js)
    access: A.key === 'tapp' && ACCESS ? { tabs: ACCESS.tabs, mem: (ACCESS.membershipTabs || {}).tabs || {}, names: (ACCESS.nameTabs || {}).tabs || {}, simple: ACCESS.simple || null } : null
  };
  const ICON = `/sc/${A.icon}-192.png`;
  const student = A.login === 'student' || A.login === 'parent';   // 이름 고르기 → 4자리
  const parent = A.login === 'parent';
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>${A.name}</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://script.google.com"><link rel="preconnect" href="https://script.googleusercontent.com"><link rel="dns-prefetch" href="https://fonts.gstatic.com">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="${ICON}"><link rel="apple-touch-icon" href="${ICON}">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${A.short}"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="${A.theme}">
<style>
:root{--ink:#2B1F17;--bar:${A.theme};--sub:#6B5A4D;--line:#E9E0D3;--paper:#FAF7F1;--gold:#B8934A;--acad:#4B2E4F;--acad-soft:#F1EAF0;
  --top:48px;--tab:62px;--sb:env(safe-area-inset-bottom,0px);--st:env(safe-area-inset-top,0px)}
body.m{--acad:#2E9E73;--acad-soft:#E7F5EE}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;overflow:hidden;background:var(--paper);color:var(--ink);font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif}
button,input{font:inherit;color:inherit}
button{cursor:pointer}
/* 머리띠 */
#top{position:fixed;left:0;right:0;top:0;height:calc(var(--top) + var(--st));padding:var(--st) 8px 0 12px;background:var(--bar);color:#fff;display:flex;align-items:center;gap:8px;z-index:20;border-bottom:3px solid var(--gold)}
#ttl{flex:1;min-width:0;font-weight:800;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ttl small{font-weight:600;font-size:12.5px;opacity:.85;margin-left:6px}
@media (max-width:440px){#ttl small{display:none}}
.ac{display:flex;background:rgba(255,255,255,.14);border-radius:10px;padding:3px;flex:0 0 auto}
.ac button{border:0;background:none;color:#fff;opacity:.85;font-weight:800;font-size:13.5px;padding:6px 10px;border-radius:8px;min-height:34px}
.ac button.on{background:#fff;opacity:1;color:var(--acad)}
.ib{border:0;background:rgba(255,255,255,.14);color:#fff;font-size:18px;width:38px;height:38px;border-radius:10px;flex:0 0 auto;display:flex;align-items:center;justify-content:center}
/* 화면 */
#views{position:fixed;left:0;right:0;top:calc(var(--top) + var(--st));bottom:calc(var(--tab) + var(--sb));background:#fff}
#views iframe{position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%;border:0;display:none;background:#fff}
#views iframe.on{display:block}
#load{position:absolute;left:0;right:0;top:0;height:3px;z-index:5;display:none;overflow:hidden}
#load i{display:block;height:100%;width:40%;background:linear-gradient(90deg,var(--gold),var(--acad));animation:ld 1.1s ease-in-out infinite}
@keyframes ld{from{transform:translateX(-100%)}to{transform:translateX(260%)}}
#loadTxt{position:absolute;left:50%;top:38%;transform:translateX(-50%);display:none;z-index:4;background:rgba(43,31,23,.9);color:#fff;font-weight:700;font-size:14.5px;padding:10px 16px;border-radius:99px;white-space:nowrap}
#views.busy #load,#views.busy #loadTxt{display:block}
/* 하단 탭 */
body.one{--tab:0px} body.one #tabs{display:none!important} body.one #views{left:0!important}   /* 탭이 하나뿐인 앱(차량앱) */
#tabs{position:fixed;left:0;right:0;bottom:0;height:calc(var(--tab) + var(--sb));padding-bottom:var(--sb);background:#fff;border-top:1px solid var(--line);display:flex;z-index:20;box-shadow:0 -2px 10px rgba(43,31,23,.06)}
#tabs button{flex:1;border:0;background:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:var(--sub);font-size:12.5px;font-weight:700;position:relative;min-width:0}
#tabs button b{font-size:22px;line-height:1;font-weight:400}
#tabs button span{max-width:100%;padding:0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#tabs button.on{color:var(--acad)}
#tabs.many button{font-size:11px;letter-spacing:-.3px} #tabs.many button b{font-size:20px}
#tabs button.own{color:#8A6420;background:linear-gradient(180deg,#FFF6DF,#FBEBC4)}
#tabs button.own b{filter:drop-shadow(0 1px 1px rgba(138,100,32,.35))}
#tabs button.own.on{color:#6B4A10;background:linear-gradient(180deg,#FBE7B5,#F3D58E)}
#tabs button.own.on::before{background:#B8934A}
#tabs button.on::before{content:"";position:absolute;top:0;left:22%;right:22%;height:3px;border-radius:0 0 3px 3px;background:var(--acad)}
@media (min-width:900px) and (orientation:landscape){
  :root{--tab:0px}
  /* 2026-11-17 원장님: 버튼이 많아져 사이드바를 두 줄(두 칸)로 — 한 줄 92px → 두 줄 172px */
  #tabs{top:calc(var(--top) + var(--st));bottom:0;right:auto;width:172px;height:auto;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:62px;align-content:start;gap:2px;border-top:0;border-right:1px solid var(--line);padding:4px 3px var(--sb);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  #tabs button{height:62px;font-size:12px;gap:3px;border-radius:10px}
  #tabs button b{font-size:20px}
  #tabs.many button{font-size:11.5px} #tabs.many button b{font-size:19px}
  #tabs button.on{background:var(--paper)}
  #tabs button.on::before{top:16%;bottom:16%;left:0;right:auto;width:3px;height:auto;border-radius:0 3px 3px 0}
  #views{left:172px;bottom:0}
}
/* ⋯ 메뉴 */
#sheet{position:fixed;top:0;right:0;bottom:0;left:0;z-index:40;display:none;background:rgba(43,31,23,.45)}
#sheet.on{display:block}
#sheet .p{position:absolute;right:8px;top:calc(var(--top) + var(--st) + 6px);width:min(320px,calc(100% - 16px));background:#fff;border-radius:16px;box-shadow:0 18px 40px rgba(0,0,0,.25);padding:8px;max-height:calc(100% - 80px);overflow:auto}
#sheet .who{padding:10px 12px 12px;border-bottom:1px solid var(--line);margin-bottom:6px;font-size:14px;line-height:1.5}
#sheet .who b{font-size:16px}
#sheet .p button{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;text-align:left;padding:12px;border-radius:10px;font-size:15px;font-weight:700}
#sheet .p button:active{background:var(--paper)}
#sheet .p button small{display:block;font-weight:500;font-size:12.5px;color:var(--sub)}
#sheet .sw{margin-left:auto;width:42px;height:24px;border-radius:99px;background:#D9D1C3;position:relative;flex:0 0 auto}
#sheet .sw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}
#sheet .sw.on{background:var(--acad)} #sheet .sw.on::after{left:21px}
/* 안내 */
#toast{position:fixed;left:50%;bottom:calc(var(--tab) + var(--sb) + 14px);transform:translateX(-50%);background:rgba(43,31,23,.92);color:#fff;font-weight:700;font-size:14px;padding:10px 16px;border-radius:12px;z-index:60;display:none;max-width:calc(100% - 24px);text-align:center;line-height:1.45}
#install{position:fixed;left:10px;right:10px;bottom:calc(var(--tab) + var(--sb) + 10px);z-index:30;background:#fff;border:2px solid var(--gold);border-radius:14px;padding:12px 14px;display:none;gap:10px;align-items:center;box-shadow:0 10px 26px rgba(0,0,0,.15);font-size:14px;line-height:1.45}
#install.on{display:flex}
#install img{width:40px;height:40px;border-radius:10px;flex:0 0 auto}
#install div{flex:1}
#install button{border:0;border-radius:10px;padding:9px 12px;font-weight:800;background:var(--ink);color:#fff;flex:0 0 auto}
#install .x{background:none;color:var(--sub);padding:9px 6px}
#help{position:fixed;top:0;right:0;bottom:0;left:0;z-index:45;background:rgba(43,31,23,.5);display:none;align-items:center;justify-content:center;padding:16px}
#help.on,#guide.on,#fav.on{display:flex}
#fav{position:fixed;top:0;right:0;bottom:0;left:0;z-index:45;background:rgba(43,31,23,.5);display:none;align-items:center;justify-content:center;padding:16px}
#fav .c{background:#fff;border-radius:18px;max-width:440px;width:100%;max-height:100%;overflow:auto;padding:18px;font-size:14.5px;line-height:1.55}
#fav h2{margin:0 0 4px;font-size:18px} #fav h3{margin:14px 0 6px;font-size:14px;color:var(--acad)} #fav p{margin:0;color:var(--sub);font-size:13px}
#fav .g{display:flex;flex-wrap:wrap;gap:6px} #fav .g button{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:13.5px;font-weight:700}
#fav .g button.on{background:var(--acad);border-color:var(--acad);color:#fff} #fav .g button.off{opacity:.45;text-decoration:line-through}
#fav .ok{margin-top:14px;width:100%;border:0;border-radius:12px;padding:12px;font-weight:800;background:var(--ink);color:#fff;font-size:15px}
#guide{position:fixed;top:0;right:0;bottom:0;left:0;z-index:45;background:rgba(43,31,23,.5);display:none;align-items:center;justify-content:center;padding:16px}
#guide .c{background:#fff;border-radius:18px;max-width:480px;width:100%;max-height:100%;overflow:auto;padding:20px 18px;font-size:14.5px;line-height:1.65}
#guide h2{margin:0 0 4px;font-size:18px} #guide h3{margin:16px 0 4px;font-size:15px;color:var(--acad)} #guide ul{margin:0;padding-left:18px}
#guide .ok{margin-top:16px;width:100%;border:0;border-radius:12px;padding:12px;font-weight:800;background:var(--ink);color:#fff;font-size:15px}
#help .c{background:#fff;border-radius:18px;max-width:440px;width:100%;max-height:100%;overflow:auto;padding:20px 18px;font-size:14.5px;line-height:1.65}
#help h2{margin:0 0 8px;font-size:18px} #help h3{margin:14px 0 4px;font-size:15px;color:var(--acad)}
#help ul{margin:0;padding-left:18px} #help .ok{margin-top:14px;width:100%;border:0;border-radius:12px;padding:12px;font-weight:800;background:var(--ink);color:#fff;font-size:15px}
/* 로그인 (앱이 직접 — 입구 화면을 거치지 않아 빠름) */
#pin{position:fixed;top:0;right:0;bottom:0;left:0;z-index:35;background:var(--paper);display:none;flex-direction:column;align-items:center;justify-content:center;padding:calc(var(--st) + 16px) 16px calc(var(--sb) + 16px);overflow:auto}
#pin.on{display:flex}
#pin > img{width:64px;height:64px;border-radius:16px;flex:0 0 auto}
#pin h1{font-size:20px;margin:12px 0 2px} #pin p{margin:0;color:var(--sub);font-size:14.5px;text-align:center}
#pin .dots{display:flex;gap:16px;margin:20px 0 8px}
#pin .dots i{width:16px;height:16px;border-radius:50%;border:2px solid var(--ink);display:block}
#pin .dots i.f{background:var(--ink)}
#pin .msg{min-height:22px;font-size:14px;font-weight:700;color:#B5573C;text-align:center;max-width:340px}
#pin .pad{display:grid;grid-template-columns:repeat(3,76px);gap:12px;margin-top:10px}
#pin .pad button{height:68px;border-radius:18px;border:1px solid var(--line);background:#fff;font-size:26px;font-weight:700;box-shadow:0 1px 2px rgba(0,0,0,.05)}
#pin .pad button:active{background:var(--acad-soft)}
#pin .pad button.s{font-size:15px;color:var(--sub);background:none;border:0;box-shadow:none}
#pin.wait .pad{opacity:.45;pointer-events:none}
#pick{width:100%;max-width:380px;margin-top:16px;display:none}
#pin.pick #pick{display:block} #pin.pick .dots,#pin.pick .pad{display:none}
#pick input{width:100%;font-size:18px;padding:13px 14px;border:2px solid var(--line);border-radius:14px;background:#fff;outline:none}
#pick input:focus{border-color:var(--acad)}
.rc{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}
.rc button,.list button{border:1px solid var(--line);background:#fff;border-radius:12px;padding:10px 14px;font-size:16px;font-weight:800;text-align:left}
.rc button{background:var(--acad-soft);border-color:transparent;color:var(--acad)}
.rc small,.list small{font-weight:600;color:var(--sub);font-size:12.5px;margin-left:6px}
.list{display:flex;flex-direction:column;gap:6px;margin-top:10px;max-height:40vh;overflow:auto}
.list .none{color:var(--sub);font-size:14px;padding:8px 2px}
#pickName{display:none;margin-top:10px;font-size:18px;font-weight:900;color:var(--acad)}
#pin:not(.pick) #pickName{display:block}
#backName{display:none;margin-top:12px;border:0;background:none;color:var(--sub);text-decoration:underline;font-size:14px}
#pin.stu:not(.pick) #backName{display:block}
#pwhOpen{display:none;margin-top:14px;border:1px dashed var(--line);background:none;border-radius:12px;padding:10px 14px;color:var(--sub);font-size:14px;font-weight:700}
#pin.stu:not(.pick) #pwhOpen{display:block}
#pwh{position:fixed;top:0;right:0;bottom:0;left:0;z-index:40;background:rgba(30,24,20,.45);display:none;align-items:center;justify-content:center;padding:16px}
#pwh.on{display:flex}
#pwh .c{width:100%;max-width:360px;background:#fff;border-radius:18px;padding:20px 18px 14px;text-align:left}
#pwh h2{margin:0 0 6px;font-size:18px} #pwh p{text-align:left;font-size:14px;line-height:1.5}
#pwh .row{display:flex;gap:8px;margin-top:12px}
#pwh input{flex:1;min-width:0;font-size:20px;padding:12px;border:2px solid var(--line);border-radius:12px;text-align:center;letter-spacing:.2em}
#pwh .row button{border:0;border-radius:12px;padding:0 18px;font-size:16px;font-weight:800;background:var(--acad);color:#fff}
#pwhOut{margin-top:10px;font-size:14px;line-height:1.55;min-height:20px}
#pwhOut .big{font-size:34px;font-weight:900;letter-spacing:.3em;color:var(--acad);margin:4px 0}
#pwhOut .ok{color:#2E7D4F;font-weight:700} #pwhOut .err{color:#B5573C;font-weight:700} #pwhOut .sm{font-size:12px;color:var(--sub)}
#pwhOut .go{margin-top:8px;width:100%;border:2px solid var(--acad);background:#fff;color:var(--acad);border-radius:12px;padding:11px;font-size:16px;font-weight:800}
#pwh .x{margin-top:10px;width:100%;border:0;background:none;color:var(--sub);font-size:14px;text-decoration:underline}
</style></head>
<body${A.acad === 'mbest' ? ' class="m"' : ''}>
<header id="top">
  <div id="ttl">${A.title}</div>
  ${A.switchAcad ? '<div class="ac" role="group" aria-label="학원"><button type="button" data-a="unique">유니크</button><button type="button" data-a="mbest">엠베스트</button></div>' : ''}
  <button type="button" class="ib" id="reload" title="새로고침" aria-label="새로고침">↻</button>
  <button type="button" class="ib" id="more" title="더 보기" aria-label="더 보기">⋯</button>
</header>
<main id="views"><div id="load"><i></i></div><div id="loadTxt">⏳ 화면 여는 중…</div></main>
<nav id="tabs"></nav>
<div id="sheet"><div class="p">
  <div class="who" id="who"></div>
  <div id="extraBtns"></div>
  <button type="button" data-do="cmd-help">📖 <span>이 화면 사용법<small>지금 보고 있는 화면 설명 · 묻기</small></span></button>
  <button type="button" data-do="cmd-lang">🌐 <span>한국어 ⇄ English<small>이 기기에서 기억해요</small></span></button>
  <button type="button" data-do="cmd-feedback">💬 <span>의견 보내기<small>불편한 점 · 고칠 점</small></span></button>
  ${A.wake ? '<button type="button" data-do="wake">🔆 <span>화면 꺼짐 방지<small>수업 중 태블릿을 켜 둘 때</small></span><i class="sw" id="wakeSw"></i></button>' : ''}
  ${A.key === 'tapp' ? '<button type="button" data-do="favEdit">⭐ <span>내 탭 편집<small>자주 가는 화면을 아래 탭에 · 안 쓰는 탭 숨기기 (나만)</small></span></button>' : ''}
  ${A.key === 'tapp' ? '<button type="button" data-do="simple">🪶 <span id="simpleLbl">간편 모드</span><i class="sw" id="simpleSw"></i></button>' : ''}
  ${A.push ? '<button type="button" data-do="push">🔔 <span>' + (A.pushT ? A.pushT.lbl : '등하원 알림') + '<small id="pushSub">' + (A.pushT ? A.pushT.sub : '아이 등원·하원 때 휴대폰으로') + '</small></span><i class="sw" id="pushSw"></i></button><button type="button" data-do="pushTest">🧪 <span>시험 알림 보내기<small>알림이 잘 오는지 확인</small></span></button>' : ''}
  <button type="button" data-do="reloadAll">🔄 <span>모든 탭 새로 불러오기<small>화면이 이상하거나 오래 열어 두었을 때</small></span></button>
  <button type="button" data-do="install">📲 <span>홈 화면에 설치하기<small>아이콘을 누르면 바로 열려요</small></span></button>
  ${A.guide ? '<button type="button" data-do="guide">🇬🇧 <span>Insight guide (English)<small>How to record student insights</small></span></button>' : ''}
  <button type="button" data-do="tour">🧭 <span>${student ? '사용법 투어<small>' + (A.acad === 'mbest' ? '학습 트래커' : '학습여권') + ' 단추를 하나씩 짚어 줘요</small>' : '사용법 투어 (강사용)<small>새 기능 · 등불지기 · 단추 하나하나</small>'}</span></button>
  ${student ? '<button type="button" data-do="appguide">📚 <span>학습 앱 안내<small>Unique Station · Grammar Gym · 로직라이팅 · 수학다짐 … 무엇을 배우는지</small></span></button>' : ''}
  <button type="button" data-do="help">❓ <span>${A.title} 사용법</span></button>
  <button type="button" data-do="logout">🔒 <span>${parent ? '로그아웃<small>다른 아이로 로그인할 때 · 알림은 계속 와요</small>' : student ? '다른 학생으로 로그인<small>형제가 같이 쓰거나 끝났을 때</small>' : '로그아웃<small>여럿이 쓰는 태블릿은 끝나고 꼭</small>'}</span></button>
</div></div>
${A.push ? '<div id="pushAsk" style="position:fixed;left:10px;right:10px;bottom:calc(var(--tab) + var(--sb) + 10px);z-index:31;background:#fff;border:2px solid var(--acad);border-radius:14px;padding:12px 14px;display:none;gap:10px;align-items:center;box-shadow:0 10px 26px rgba(0,0,0,.15);font-size:14px;line-height:1.45"><div style="font-size:26px">🔔</div><div style="flex:1"><b>등원·하원 알림 받기</b><br><span id="pushAskTxt">아이가 학원에서 찍으면 바로 알려 드려요</span></div><button type="button" id="pushAskGo" style="border:0;border-radius:10px;padding:9px 12px;font-weight:800;background:var(--acad);color:#fff">켜기</button><button type="button" id="pushAskX" style="border:0;background:none;color:var(--sub);padding:9px 6px;font-weight:800">나중에</button></div>' : ''}
<div id="install"><img src="${ICON}" alt=""><div><b>홈 화면에 ${A.title} 설치</b><br><span id="instTxt"></span></div><button type="button" id="instGo">설치</button><button type="button" class="x" id="instX">닫기</button></div>
${A.key === 'tapp' ? '<div id="fav"><div class="c"><h2>⭐ 내 탭 편집</h2><p>이 기기 · 내 이름으로 기억해요. 자주 가는 화면은 3개까지 아래 탭에 붙어요.</p><h3>아래 탭 보이기 · 숨기기</h3><div class="g" id="favBase"></div><h3>자주 가는 화면 붙이기</h3><div class="g" id="favPick"></div><button type="button" class="ok" id="favOk">저장</button></div></div>' : ''}
<div id="help"><div class="c">${A.help}<button type="button" class="ok" id="helpOk">확인</button></div></div>
${A.guide ? '<div id="guide" class="modal" lang="en"><div class="c">' + A.guide + '<button type="button" class="ok" id="guideOk">OK</button></div></div>' : ''}
<div id="pin"${student ? ' class="stu pick"' : ''}><img src="${ICON}" alt=""><h1>${A.title} 로그인</h1><p id="pinSub">${parent ? '아이 이름을 찾아 눌러요' : student ? '내 이름을 찾아 눌러요' : '강사 PIN 4자리'}</p>
  <div id="pick"><input id="q" type="search" placeholder="🔍 이름 검색 (두 글자 이상)" autocomplete="off"><div class="rc" id="recent"></div><div class="list" id="list"></div></div>
  <div id="pickName"></div>
  <div class="dots"><i></i><i></i><i></i><i></i></div><div class="msg" id="pinMsg"></div>
  <div class="pad" id="pad"></div>
  <button type="button" id="backName">← 이름 다시 고르기</button>
  ${student && !parent ? '<button type="button" id="pwhOpen">🔑 비밀번호를 몰라요 · 선생님이 찾아 주기</button><div id="pwh"><div class="c"><h2>🔑 선생님이 비밀번호 찾기</h2><p>선생님 PIN을 넣으면 <b id="pwhWho"></b>의 비밀번호를 보여 주고, 여러 번 틀려 잠긴 것도 풀어 줘요.</p><div class="row"><input id="pwhPin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="선생님 PIN"><button type="button" id="pwhGo">찾기</button></div><div id="pwhOut"></div><button type="button" class="x" id="pwhX">닫기</button></div></div>' : ''}</div>
<div id="toast"></div>
<script>
(function () {
  var CFG = ${JSON.stringify(CFG)};
  var EXEC = CFG.exec;
  var K = CFG.key === 'tapp' ? 'tapp_v1' : 'app_v1';
  function load() { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { return {}; } }
  var S = load();
  function save() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m, ms) { var t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(function () { t.style.display = 'none'; }, ms || 2600); }
  function post(o) { return fetch(EXEC, { method: 'POST', body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }

  // 로그인 열쇠: 12시간(서버 SESSION_HOURS)보다 조금 짧게 믿고, 지나면 다시 로그인
  function token() { return S.t && S.tAt && Date.now() - S.tAt < ((S.tH || 12) - 0.5) * 3600 * 1000 ? S.t : ''; }   // 2026-10-17 차량실장 차량앱 = 30일
  var acad = CFG.switchAcad ? (S.acad === 'mbest' ? 'mbest' : CFG.acad) : CFG.acad;
  var ALL = CFG.tabs.concat(CFG.extra);
  var PAGE_TAB = {}; ALL.forEach(function (t) { if (t.page && !PAGE_TAB[t.page]) PAGE_TAB[t.page] = t.k; });
  var PARENT = CFG.role === 'parent';                   // 2026-11-03 엠베스트 학부모앱 — 이름 고르기 흐름은 학생앱과 같음
  var STUDENT = CFG.role === 'student' || PARENT;
  // 2026-10-26 태블릿 런처 '수업 끝' → ?logout=1&back=<런처 주소>: 이 기기의 학생 로그인을 지우고 런처로 (공용 태블릿 · 다음 학생 보호)
  if (STUDENT && /[?&]logout=1/.test(location.search)) {
    var outT = S.t; S.t = ''; S.tAt = 0; S.name = ''; S.perm = S.rank = S.mem = ''; S.pages = []; save();
    var back = new URLSearchParams(location.search).get('back') || '', backOk = false;
    try { backOk = new URL(back).protocol === 'https:' && new URL(back).hostname.endsWith('.unique-home.pages.dev'); } catch (e) {}
    var leave = function () { if (backOk) location.replace(back); else history.replaceState(null, '', location.pathname); };
    if (outT) { post({ action: 'tappLogout', t: outT }).then(leave, leave); setTimeout(leave, 1500); } else leave();
    if (backOk) return;
  }
  var NAMES = { live: '지금 수업', umeet: '만남', mnow: '지금 학원', mtable: '엠베스트 시간표 · 출석', mcheck: '현황 조사', worklog: '강사 홈', lesson: '수업 카드', mbestgrowth: '스터디로그', mintake: '학생 정보 함께 채우기', app: '전체 메뉴', care: '학생 관리 현황', report2: '월간 리포트 작성',
    teacher: '학부모 소통 · 보강', homecheck: '가정 체크', plansheet: '주간 계획표', weak: '약점 단원', news: '학부모 소식', schoolinfo: '시험 일정·범위',
    admission: '신입 진단 · 등록 보드', consult: '상담 허브', events: CFG.acad === 'mbest' ? 'Mbest Special' : 'Unique Special', levels: '레벨 테스트', tuition: '엠베스트 스케줄러', billing: '교재비 정산', upload: '데이터 업로드', cards: '학생증 인쇄',
    awards: '미니 상장', certs: '큰 상장', class5: 'Class5 레벨 · 더빙 링크', missions: '이번 주 미션 만들기', guide: '강사 지침서', feedback: '이용자 의견',
    staff: '강사 · 권한', admin: '원장 대시보드', owner: '원장 현황', desk: "Andrew's Desk", attend: '등하원 키오스크', postlayout: '홈페이지 글 사진',
    rvforum: '학원 리뷰 · 리뷰 토론', lhub: 'Class5 · IXL 관리', student: CFG.acad === 'mbest' ? '학습 트래커' : '학습여권', kid: '나의 학습 공간', report: '월간 리포트', join: '레벨 진단' };
  function tabOf(k) { return ALL.filter(function (x) { return x.k === k; })[0] || (typeof favTabs === 'function' ? favTabs().filter(function (x) { return x.k === k; })[0] : undefined); }
  function addQ(u, q) { return u + (u.indexOf('?') < 0 ? '?' : '&') + q; }
  function tabUrl(k) {
    var tb = tabOf(k), t = token();
    if (tb.url) return tb.sso && t ? tb.url + '#t=' + t : tb.url;   // 2026-10-31 하루 새싹 = 강사앱 로그인 열쇠를 # 뒤에 (서버 기록에 안 남음)
    if (tb.urlUnique && acad === 'unique') return addQ(tb.urlUnique, 'in=tapp');
    var q = 'page=' + tb.page + '&academy=' + acad + '&in=tapp' + (isSimple() ? '&simple=1' : '');
    if (tb.go) q += '&go=' + tb.go;
    if (t) q += '&t=' + t;
    return EXEC + '?' + q;
  }
  function isExec(u) { return typeof u === 'string' && u.indexOf(EXEC) === 0; }
  function withShell(u) {
    if (!isExec(u)) return u;
    var x = new URL(u);
    x.searchParams.set('in', 'tapp');
    if (isSimple()) x.searchParams.set('simple', '1'); else x.searchParams.delete('simple');
    if (!x.searchParams.get('t') && token()) x.searchParams.set('t', token());
    return x.toString();
  }
  var OK_HOSTS = ALL.filter(function (t) { return t.url || t.urlUnique; }).map(function (t) { return new URL(t.url || t.urlUnique).hostname; });
  if (CFG.fast) OK_HOSTS.push(new URL(CFG.fast.base).hostname);   // 2026-12-03 Cloudflare 강사 화면도 신호(hello·nav)를 받음

  /* ── 탭 ── */
  var frames = {}, cur = '', stack = {}, titles = {};
  /* 2026-10-16 직급·멤버십별로 보이는 탭 (shared/staff-tabs.json) — 원장 직급에게만 👑 원장 탭 */
  function myRank() { return S.rank || (S.perm === '기록만' ? '강사' : S.perm === '전체' ? '원장' : '강사'); }
  function canTab(t) {
    if (t.acadOnly && t.acadOnly !== acad) return false;   // 2026-11-08 🏫 지금 학원 = 엠베스트에서만
    if (!CFG.access) return true;
    var r = (CFG.access.tabs || {})[t.k], m = (CFG.access.mem || {})[t.k];
    var nm = (CFG.access.names || {})[t.k];   // 2026-11-13 이름으로 켜는 탭 — 12-07 이름 대신 코드(#…)로 비교 (강사 이름 비공개, tools/staff/name_code.py)
    if (nm && nm.length && S.name && nameIn(nm, S.name)) return true;
    if (r && r.indexOf('*') < 0 && r.indexOf(myRank()) < 0) return false;
    if (m && m.length && m.indexOf(S.mem || '기본') < 0) return false;
    if (t.k === 'bookfee' && S.perm !== '전체' && S.pages && S.pages.length && S.pages.indexOf('billing') < 0) return false;   // 메뉴 권한에서 교재비를 끈 강사는 숨김 (서버도 막음)
    if (t.k === 'grow' && S.pages && S.pages.length && S.pages.indexOf('mbestgrowth') < 0 && S.pages.indexOf('upload') < 0) return false;   // 메뉴 권한으로 막힌 화면
    return true;
  }
  /* 2026-11-08 첫 화면: 엠베스트면 🏫 지금 학원 (원장님 "보이는 화면을 이번 제안으로, 이전 화면을 탭으로") · 유니크는 그대로 강사 홈 */
  function homeK() { var t = tabOf('now'); return t && CFG.tabs.indexOf(t) >= 0 && canTab(t) && (!isSimple() || (SIMPLE_CFG.tabs || []).indexOf('now') >= 0) ? 'now' : CFG.home; }
  /* 2026-10-16 간편 모드 — 탭은 강사 홈 · 수업 카드 · 메뉴, 화면 안도 꼭 필요한 칸만 (주소에 &simple=1) */
  /* 2026-12-07 강사 이름은 공개 파일에 두지 않음 — shared/staff-tabs.json 에는 이름 대신 코드(#…). tools/staff/name_code.py 와 같은 계산 */
  function staffCode(name) { var x = unescape(encodeURIComponent('unique-staff|' + String(name || '').trim())), h1 = 0x811c9dc5, h2 = (0x01000193 ^ 0x5bd1e995) >>> 0; for (var i = 0; i < x.length; i++) { var c = x.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ c, 0x0100019d) >>> 0; } return '#' + ('0000000' + h1.toString(16)).slice(-8) + ('0000000' + h2.toString(16)).slice(-8); }
  function nameIn(list, name) { if (!name) return false; var c = staffCode(name); return list.indexOf(c) >= 0 || list.indexOf(name) >= 0; }
  var SIMPLE_CFG = CFG.access && CFG.access.simple;
  function isSimple() {
    if (!SIMPLE_CFG) return false;
    if (S.simple === true || S.simple === false) return S.simple;
    return (SIMPLE_CFG.default || []).indexOf(myRank()) >= 0 || nameIn(SIMPLE_CFG.names || [], S.name || '');   // 2026-11-28 단시간(파트) 강사는 이름으로 (12-07 코드로 비교)
  }
  /* 2026-10-16 ⭐ 내 탭 편집 — 강사마다(이 기기 · 이름별) 자주 가는 화면 3개까지 아래 탭에 + 안 쓰는 기본 탭 숨기기 */
  var FAV_ICON = { care: '👥', report2: '📝', teacher: '🏫', homecheck: '🏡', plansheet: '📄', weak: '📌', news: '📰', schoolinfo: '🗓', admission: '🆕', consult: '💬', events: '🎪', levels: '📊',
    tuition: '💳', billing: '📚', upload: '⬆️', cards: '🪪', awards: '🏅', certs: '🎖', class5: '🎬', missions: '🌱', guide: '📘', feedback: '💬', staff: '🔑', admin: '📈', desk: '🎓', attend: '🚪',
    activity: '📡', rvforum: '🗂', results: '📊', lhub: '🎬', upclass: '📎', classplan: '🧩', teams: '🧩', bus: '🚌', owner: '👑' };
  var FAV_SHORT = { care: '관리 현황', report2: '리포트', teacher: '학부모', homecheck: '가정 체크', plansheet: '계획표', weak: '약점 단원', schoolinfo: '시험 일정·범위', admission: '신입', consult: '상담', events: 'Special',
    levels: '레벨', tuition: '수강료', billing: '교재비', upload: '업로드', cards: '학생증', awards: '상장', certs: '큰 상장', class5: 'Class5', missions: '미션', guide: '지침서', feedback: '의견',
    staff: '강사 권한', admin: '대시보드', desk: 'Desk', attend: '키오스크', activity: '활동 보드', rvforum: '학원 리뷰', results: '결과지', lhub: 'Class5·IXL', upclass: '수업 자료', classplan: '반 편성', teams: '수업짜기', news: '소식', postlayout: '글 사진' };
  var FAV_SKIP = { umeet: 1, mnow: 1, mtable: 1, mcheck: 1, app: 1, student: 1, kid: 1, report: 1, join: 1, worklog: 1, lesson: 1, mbestgrowth: 1 };
  NAMES.activity = NAMES.activity || '학습 활동 보드'; NAMES.upclass = NAMES.upclass || '과제 검사 · 수업 자료'; NAMES.classplan = NAMES.classplan || '클래스 편성';
  function favMe() { S.fav = S.fav || {}; return S.fav[S.name || '_'] || (S.fav[S.name || '_'] = { add: [], hide: [] }); }
  function favOk(p) { if (['owner', 'admin', 'staff', 'desk'].indexOf(p) >= 0 && myRank() !== '원장') return false; return !(S.pages && S.pages.length && S.pages.indexOf(p) < 0 && ['desk', 'owner', 'admin', 'staff'].indexOf(p) < 0) && !FAV_SKIP[p] && !!NAMES[p]; }
  function favTabs() { return STUDENT ? [] : (favMe().add || []).filter(favOk).slice(0, 3).map(function (p) { var nm = NAMES[p]; return { k: 'f_' + p, e: FAV_ICON[p] || '⭐', l: FAV_SHORT[p] || (nm.length > 7 ? nm.split(/[ ·]/)[0] : nm), page: p, fav: true }; }); }
  function visTabs() {
    var hide = STUDENT ? [] : (favMe().hide || []);
    var show = STUDENT ? [] : (favMe().show || []);
    var base = CFG.tabs.filter(function (t) { return canTab(t) && (!isSimple() || (SIMPLE_CFG.tabs || []).indexOf(t.k) >= 0) && (t.k === CFG.home || t.k === homeK() || t.k === 'menu' || (hide.indexOf(t.k) < 0 && (t.side !== false || show.indexOf(t.k) >= 0))); });
    var F = favTabs().filter(function (f) { return !base.some(function (t) { return t.page === f.page; }); });
    var mi = base.map(function (t) { return t.k; }).indexOf('menu'); if (mi < 0) mi = base.length;
    return base.slice(0, mi).concat(F, base.slice(mi));
  }
  function paintTabs() {
    var V = visTabs();
    $('tabs').classList.toggle('many', V.length >= 6);   // 탭이 6개면 글자를 조금 작게 (휴대폰에서 잘리지 않게)
    $('tabs').innerHTML = V.map(function (t) { return '<button type="button" data-k="' + t.k + '"' + (t.own ? ' class="own" title="원장 전용"' : '') + '><b>' + t.e + '</b><span>' + t.l + '</span></button>'; }).join('');
    [].forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.onclick = function () { if (b.dataset.k === cur) toTabRoot(cur); else show(b.dataset.k, true); }; if (b.dataset.k === cur) b.classList.add('on'); });
    if (cur && !V.some(function (t) { return t.k === cur; }) && !sideOff(cur) && token()) show(homeK());
  }
  function sideOff(k) { var t = tabOf(k); return !!(t && t.side === false && canTab(t)); }   // 2026-11-18 사이드바에서 숨긴 탭도 메뉴에서 열면 그대로 보여 줌
  function setStaff(o) {
    var ch = false;
    ['perm', 'rank', 'mem'].forEach(function (k) { if (o[k] != null && o[k] !== '' && S[k] !== o[k]) { S[k] = o[k]; ch = true; } });
    if (o.pages && JSON.stringify(o.pages) !== JSON.stringify(S.pages || [])) { S.pages = o.pages; ch = true; }
    if (ch) { save(); paintTabs(); }
  }
  if (CFG.tabs.length === 1) document.body.classList.add('one');
  paintTabs();
  $('extraBtns').innerHTML = CFG.extra.map(function (t) { return '<button type="button" data-x="' + t.k + '">' + t.e + ' <span>' + t.l + '<small>선생님이 안내할 때만</small></span></button>'; }).join('');

  function frame(k) {
    if (frames[k]) return frames[k];
    var f = document.createElement('iframe');
    f.setAttribute('allow', 'camera; microphone; clipboard-read; clipboard-write; fullscreen; screen-wake-lock');
    f.setAttribute('title', k);
    f.addEventListener('load', function () { f.dataset.ld = '1'; if (cur === k) setTimeout(function () { if (cur === k) busy(false); }, 900); });
    $('views').appendChild(f);
    frames[k] = f; stack[k] = [];
    return f;
  }
  function busy(on) { $('views').classList.toggle('busy', !!on); clearTimeout(busy.h); if (on) busy.h = setTimeout(function () { busy(false); }, 15000); }
  /* 2026-12-03 원장님 "강사 앱도 빨리 열리게" — 목록(shared/fast-pages.json)에 있는 강사 화면은 구글 대신 Cloudflare(/p/)에서 (같은 주소 값 그대로).
     Cloudflare 가 못 열면(권한·만료·실패) 스스로 예전 구글 주소로 넘김 */
  function fast(u) {
    if (!CFG.fast || STUDENT || !isExec(u)) return u;
    try { var x = new URL(u), p = x.searchParams.get('page'); if (CFG.fast.pages.indexOf(p) >= 0 && /^[a-f0-9]{32}$/.test(x.searchParams.get('t') || '')) return CFG.fast.base + '?' + x.searchParams.toString(); } catch (e) {}
    return u;
  }
  function setSrc(k, u) { u = fast(u); var f = frame(k); f.dataset.src = u; f.dataset.ld = ''; f.src = u; if (cur === k) busy(true); }
  /* 2026-11-09 유니크 그로스로그는 Cloudflare Access 로 잠겨 있고, 그 로그인 화면은 앱 안 틀(iframe)에서 열리지 않음("연결을 거부했습니다") → 단추를 누르면 새 창으로 */
  function isExt(k) { var t = tabOf(k); return !!(t && t.extUnique && acad === 'unique'); }
  function show(k, fromTap) {
    if (isExt(k)) {
      if (!fromTap) { k = homeK(); }
      else { window.open(tabOf(k).urlUnique, '_blank'); toast('그로스로그를 새 창으로 열었어요'); return; }
    }
    var f = frame(k);
    if (!f.dataset.src || f.dataset.acad !== acad) { f.dataset.acad = acad; stack[k] = []; setSrc(k, tabUrl(k)); }
    Object.keys(frames).forEach(function (x) { frames[x].classList.toggle('on', x === k); });
    // 2026-10-17 원장님: 강사앱 차량 탭은 '링크처럼' — 떠날 때 닫아서 뒤에서 계속 돌지 않게 (차량앱은 탭이 하나라 해당 없음)
    if (cur && cur !== k && CFG.tabs.length > 1) { var ot = tabOf(cur); if (ot && ot.drop && frames[cur]) { frames[cur].remove(); delete frames[cur]; stack[cur] = []; titles[cur] = ''; } }
    [].forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.classList.toggle('on', b.dataset.k === k); });
    if (cur && cur !== k && fromTap) hist.push({ type: 'tab' });
    cur = k; S.tab = k; save();
    busy(f.dataset.ld !== '1'); paintTitle();   // 2026-10-16 미리 불러오는 중인 탭으로 오면 빈 화면 대신 '여는 중' 표시
  }
  function toTabRoot(k) { stack[k] = []; frames[k].dataset.acad = acad; setSrc(k, tabUrl(k)); titles[k] = ''; paintTitle(); }
  function paintTitle() {
    var tb = tabOf(cur) || tabOf(CFG.home);
    var t = titles[cur] || (tb.urlUnique ? (acad === 'unique' ? '그로스로그' : '스터디로그') : tb.l);
    $('ttl').innerHTML = esc(t) + (isSimple() ? ' <small style="background:rgba(255,255,255,.18);border-radius:99px;padding:1px 8px;margin-left:6px">🪶 간편</small>' : '') + (S.name && token() ? '<small>' + esc(S.name) + (PARENT ? ' 학부모님' : STUDENT ? '' : ' 선생님') + '</small>' : '');
  }
  function clearFrames() { Object.keys(frames).forEach(function (k) { frames[k].remove(); }); frames = {}; stack = {}; titles = {}; cur = ''; preloaded = false; }

  /* ── 학원 바꾸기 (강사앱만) ── */
  function paintAcad() {
    document.body.classList.toggle('m', acad === 'mbest');
    [].forEach.call(document.querySelectorAll('.ac button'), function (b) { b.classList.toggle('on', b.dataset.a === acad); });
  }
  [].forEach.call(document.querySelectorAll('.ac button'), function (b) {
    b.onclick = function () {
      if (b.dataset.a === acad) return;
      acad = b.dataset.a; S.acad = acad; save(); paintAcad();
      titles = {}; var to = (cur === CFG.home || cur === 'now') ? homeK() : cur; paintTabs(); show(visTabs().some(function (t) { return t.k === to; }) ? to : homeK());   // 2026-11-08 엠베스트로 바꾸면 🏫 지금 학원부터
      toast(acad === 'mbest' ? '엠베스트유곡 화면으로 바꿨어요' : '유니크영어 화면으로 바꿨어요');
    };
  });

  /* ── 통합 앱 화면이 보내는 신호 (reg/Config.html 강사앱 연결) ── */
  window.addEventListener('message', function (e) {
    var host = ''; try { host = new URL(e.origin).hostname; } catch (er) { return; }
    if (!/(^|[.-])script\\.googleusercontent\\.com$/.test(host) && OK_HOSTS.indexOf(host) < 0) return;
    var d = e.data; if (!d || d.tapp !== 1) return;
    var k = Object.keys(frames).filter(function (x) { return frames[x].contentWindow === e.source || isChild(frames[x], e.source); })[0] || cur;
    if (d.type === 'hello') {
      if (d.role === CFG.role && /^[a-f0-9]{32}$/.test(d.t || '')) {
        if (S.t !== d.t) { S.t = d.t; S.tAt = Date.now(); S.tH = 12; }
        if (d.name) S.name = d.name; save();
        if (d.role === 'admin') setStaff(d);
        preload();
      } else if (!d.role && d.page === 'app') { S.t = ''; save(); askLogin('로그인 시간이 지났어요 · 다시 로그인해 주세요'); return; }
      titles[k] = NAMES[d.page] || titles[k] || '';
      if (frames[k]) frames[k].dataset.ld = '1';
      if (k === cur) { busy(false); paintTitle(); }
    } else if (d.type === 'nav' && isExec(d.url)) {
      nav(d.url, k);
    } else if (d.type === 'tab' && d.k) {   // 2026-11-18 ☰ 메뉴의 프로그램 카드(또렷·아틀리에·새싹·태블릿) → 이 앱의 탭으로 (자동 로그인 그대로)
      var tb2 = tabOf(d.k);
      if (tb2 && canTab(tb2) && !isExt(d.k)) show(d.k, true);
      else if (String(d.url || '').indexOf('https:') === 0) window.open(d.url, '_blank');
    }
  });
  // 2026-10-16 실제 구조: 우리 iframe → script.google.com → n-…-0lu-script.googleusercontent.com(틀) → 샌드박스 → 실제 화면 (네 겹까지 찾음)
  function eachInner(f, fn) { function walk(w, d) { if (d > 5) return; try { for (var i = 0; i < w.frames.length; i++) { fn(w.frames[i]); walk(w.frames[i], d + 1); } } catch (er) {} } try { walk(f.contentWindow, 1); } catch (er) {} }
  function isChild(f, src) { var hit = false; eachInner(f, function (w) { if (w === src) hit = true; }); return hit; }

  function nav(u, fromTab) {
    var x = new URL(u), p = x.searchParams.get('page') || 'app', a = x.searchParams.get('academy'), t = x.searchParams.get('t');
    if (STUDENT && p === 'app') { S.t = ''; save(); askLogin(''); return; }        // 학생 화면의 '메뉴 · 다른 사람으로 로그인' → 앱 로그인 화면
    if (t && /^[a-f0-9]{32}$/.test(t) && t !== S.t) { S.t = t; S.tAt = Date.now(); S.tH = 12; save(); }
    var fv = favTabs().filter(function (x) { return x.page === p; })[0];
    var k = PAGE_TAB[p] || (fv ? fv.k : '') || CFG.fallback || fromTab || cur;
    if (PAGE_TAB[p] && k !== CFG.home && k !== 'menu' && (favMe().hide || []).indexOf(k) >= 0) k = (fv ? fv.k : '') || CFG.fallback || cur;   // 내가 숨긴 탭의 화면 → 메뉴 탭에서
    if (p === 'app' && fromTab && fromTab !== k && !token()) k = fromTab;          // 로그인 화면은 그 자리에서
    var tb = tabOf(k);
    if (tb && CFG.tabs.indexOf(tb) >= 0 && !canTab(tb)) { k = CFG.fallback || cur; tb = tabOf(k); }   // 2026-10-16 직급에 없는 탭 → 메뉴 탭에서
    if (tb && tb.urlUnique && a === 'unique') k = CFG.fallback || cur;               // 유니크 성장 탭은 그로스로그(다른 앱)
    if (CFG.switchAcad && a && a !== acad && PAGE_TAB[p] && p !== 'app') { acad = a; S.acad = a; save(); paintAcad(); }
    var f = frame(k);
    if (f.dataset.src) stack[k].push(f.dataset.src);
    f.dataset.acad = acad;
    setSrc(k, withShell(u));
    titles[k] = NAMES[p] || '';
    if (k !== cur) show(k, true); else paintTitle();
    hist.push({ type: 'nav' });
  }

  /* ── 뒤로 버튼: 앱 안에서 이전 화면 → 첫 탭 → 앱 닫기 ── */
  var hist = { push: function (st) { try { history.pushState(st, ''); } catch (e) {} } };
  history.replaceState({ type: 'root' }, '');
  history.pushState({ type: 'guard' }, '');
  window.addEventListener('popstate', function () {
    function again() { history.pushState({ type: 'guard' }, ''); }
    if ($('sheet').classList.contains('on')) { $('sheet').classList.remove('on'); return again(); }
    if ($('help').classList.contains('on')) { $('help').classList.remove('on'); return again(); }
    if ($('fav') && $('fav').classList.contains('on')) { $('fav').classList.remove('on'); return again(); }
    if ($('guide') && $('guide').classList.contains('on')) { $('guide').classList.remove('on'); return again(); }
    if ($('pin').classList.contains('on')) { if (STUDENT && !$('pin').classList.contains('pick')) { pickMode(); return again(); } history.back(); return; }
    var st = stack[cur] || [];
    if (st.length) { var prev = st.pop(); frames[cur].dataset.src = prev; frames[cur].dataset.ld = ''; frames[cur].src = prev; busy(true); titles[cur] = ''; paintTitle(); return again(); }
    if (cur !== homeK()) { show(homeK()); return again(); }
    if (!hist.warned) { hist.warned = true; toast('한 번 더 누르면 앱을 닫아요'); setTimeout(function () { hist.warned = false; }, 2500); return again(); }
    history.back();
  });

  /* ── ⋯ 더 보기 ── */
  $('more').onclick = function () {
    $('who').innerHTML = S.name && token() ? '<b>' + esc(S.name) + (PARENT ? ' 학부모님' : STUDENT ? '' : ' 선생님') + '</b><br><span style="color:#6B5A4D">로그인 유지 중 · ' + ((S.tH || 12) > 24 ? new Date(S.tAt + S.tH * 3600 * 1000).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }) : new Date(S.tAt + 12 * 3600 * 1000).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })) + '까지</span>' : '<b>로그인 전</b>';
    if ($('wakeSw')) $('wakeSw').classList.toggle('on', !!S.wake);
    if ($('simpleSw')) { $('simpleSw').classList.toggle('on', isSimple()); $('simpleLbl').innerHTML = '간편 모드<small>' + (isSimple() ? '켜짐 · 꼭 필요한 칸만 보여요' : '꺼짐 · 모든 기능이 보여요') + '</small>'; }
    $('sheet').classList.add('on');
  };
  $('sheet').onclick = function (e) {
    if (e.target === $('sheet')) { $('sheet').classList.remove('on'); return; }
    var x = e.target.closest('button[data-x]');
    if (x) { $('sheet').classList.remove('on'); show(x.dataset.x, true); return; }
    var b = e.target.closest('button[data-do]'); if (!b) return;
    var w = b.dataset.do;
    if (w.indexOf('cmd-') === 0) {          // 2026-10-15 화면에 떠 있던 단추(사용법 · 의견 · 언어)를 ⋯ 메뉴로 — 지금 화면에 전달
      $('sheet').classList.remove('on');
      var f = frames[cur]; if (!f) return;
      var m = { tapp: 1, type: 'cmd', cmd: w.slice(4) };
      try { f.contentWindow.postMessage(m, '*'); } catch (er) {}
      eachInner(f, function (x) { try { x.postMessage(m, '*'); } catch (er) {} });
      return;
    }
    if (w === 'simple') {
      S.simple = !isSimple(); save();
      $('simpleSw').classList.toggle('on', S.simple);
      $('sheet').classList.remove('on');
      Object.keys(frames).forEach(function (k) { frames[k].remove(); }); frames = {}; stack = {}; titles = {}; preloaded = false;
      var keep = cur; cur = ''; paintTabs();
      show(visTabs().some(function (t) { return t.k === keep; }) ? keep : homeK());
      toast(S.simple ? '🪶 간편 모드 — 꼭 필요한 칸만 보여요' : '전체 모드 — 모든 기능이 보여요');
      return;
    }
    if (w === 'favEdit') { $('sheet').classList.remove('on'); paintFav(); $('fav').classList.add('on'); return; }
    if (w === 'push') { $('sheet').classList.remove('on'); pushToggle(); return; }
    if (w === 'pushTest') { $('sheet').classList.remove('on'); pushTestGo(); return; }
    if (w === 'wake') { S.wake = !S.wake; save(); $('wakeSw').classList.toggle('on', S.wake); wake(); toast(S.wake ? '화면이 꺼지지 않게 했어요 (앱이 열려 있을 때)' : '화면 꺼짐 방지를 껐어요'); return; }
    $('sheet').classList.remove('on');
    if (w === 'reloadAll') { titles = {}; Object.keys(frames).forEach(function (k) { frames[k].dataset.src = ''; }); show(cur || homeK()); }
    if (w === 'install') offerInstall(true);
    if (w === 'help') $('help').classList.add('on');
    if (w === 'tour') window.open('https://unique-home.pages.dev/' + (STUDENT ? 'tour-family.html#lab' : 'tour-staff.html'), '_blank');
    if (w === 'appguide') window.open('https://unique-home.pages.dev/guide/', '_blank');   // 2026-12-04 학습 앱 학부모 안내 모음 (home/guides.mjs)
    if (w === 'guide') $('guide').classList.add('on');
    if (w === 'logout') {
      if (!STUDENT && !confirm('이 기기에서 로그아웃할까요?')) return;
      var old = S.t; S.t = ''; S.tAt = 0; S.name = ''; S.perm = S.rank = S.mem = ''; S.pages = []; save(); paintTabs();
      if (old) post({ action: 'tappLogout', t: old }).catch(function () {});
      askLogin(''); toast(STUDENT ? '로그아웃했어요 · 이름을 골라 주세요' : '로그아웃했어요');
    }
  };
  function paintFav() {
    var me = favMe(), base = CFG.tabs.filter(canTab).filter(function (t) { return t.k !== CFG.home && t.k !== 'now' && t.k !== 'menu'; });
    me.show = me.show || [];
    var onTab = function (t) { return (me.hide || []).indexOf(t.k) < 0 && (t.side !== false || me.show.indexOf(t.k) >= 0); };
    $('favBase').innerHTML = base.map(function (t) { return '<button type="button" data-fh="' + t.k + '" class="' + (onTab(t) ? 'on' : 'off') + '">' + t.e + ' ' + esc(t.l) + '</button>'; }).join('') || '<p>숨길 탭이 없어요</p>';
    var have = {}; base.forEach(function (t) { have[t.page] = 1; }); CFG.tabs.forEach(function (t) { if (t.k === CFG.home || t.k === 'now' || t.k === 'menu') have[t.page] = 1; });
    $('favPick').innerHTML = Object.keys(NAMES).filter(function (p) { return favOk(p) && !have[p]; }).map(function (p) { return '<button type="button" data-fa="' + p + '" class="' + ((me.add || []).indexOf(p) >= 0 ? 'on' : '') + '">' + (FAV_ICON[p] || '⭐') + ' ' + esc(NAMES[p]) + '</button>'; }).join('');
  }
  if ($('fav')) {
    $('fav').onclick = function (e) {
      if (e.target === $('fav')) { $('fav').classList.remove('on'); return; }
      var me = favMe(), h = e.target.closest('button[data-fh]'), a = e.target.closest('button[data-fa]');
      if (h) {
        var ht = tabOf(h.dataset.fh); me.show = me.show || [];
        if (ht && ht.side === false) { var si = me.show.indexOf(ht.k); if (si >= 0) me.show.splice(si, 1); else { me.show.push(ht.k); var hi = me.hide.indexOf(ht.k); if (hi >= 0) me.hide.splice(hi, 1); } paintFav(); return; }   // 2026-11-18 기본 숨김 탭 → 켜기/끄기
        var i = me.hide.indexOf(h.dataset.fh); if (i >= 0) me.hide.splice(i, 1); else me.hide.push(h.dataset.fh); paintFav(); return;
      }
      if (a) { var j = me.add.indexOf(a.dataset.fa); if (j >= 0) me.add.splice(j, 1); else { if (me.add.length >= 3) { toast('자주 가는 화면은 3개까지예요 · 하나를 빼고 골라 주세요'); return; } me.add.push(a.dataset.fa); } paintFav(); return; }
    };
    $('favOk').onclick = function () { save(); $('fav').classList.remove('on'); paintTabs(); if (!visTabs().some(function (t) { return t.k === cur; }) && !sideOff(cur)) show(homeK()); toast('⭐ 아래 탭을 바꿨어요'); };
  }
  $('helpOk').onclick = function () { $('help').classList.remove('on'); S.helped = 1; save(); };
  if ($('guideOk')) $('guideOk').onclick = function () { $('guide').classList.remove('on'); };
  $('reload').onclick = function () { var f = frames[cur]; if (!f) return; var u = f.dataset.src || tabUrl(cur); if (isExec(u)) u = withShell(u); setSrc(cur, u); };

  /* ── 화면 꺼짐 방지 (강사앱) ── */
  var lock = null;
  if (S.wake === undefined && CFG.wakeDefault) S.wake = true;   // 차량앱: 기본으로 화면 꺼짐 방지
  function wake() {
    if (!('wakeLock' in navigator)) { if (S.wake) toast('이 기기는 화면 꺼짐 방지를 지원하지 않아요'); return; }
    if (S.wake && !lock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () {});
    if (!S.wake && lock) { lock.release(); lock = null; }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') wake(); });
  /* 2026-10-15 앱을 열어 둔 채 날짜가 바뀌면 화면을 새로 불러옴 (어제 날짜가 남아 있던 문제) */
  var openedDay = new Date().toDateString();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || new Date().toDateString() === openedDay) return;
    openedDay = new Date().toDateString();
    if (!cur || !token()) return;
    var keep = cur; Object.keys(frames).forEach(function (k) { if (k !== keep) { frames[k].remove(); delete frames[k]; } });
    toTabRoot(keep);
  });

  /* ── 설치 안내 ── */
  var dp = null;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; if (!S.instNo) offerInstall(); });
  function offerInstall(force) {
    if (standalone) { if (force) toast('이미 설치된 앱으로 열려 있어요'); return; }
    $('instTxt').textContent = dp ? '아이콘을 누르면 주소창 없이 바로 열려요' : ios ? '아래 공유 □↑ → 홈 화면에 추가' : '브라우저 메뉴 ⋮ → 홈 화면에 추가 → 설치';
    $('instGo').style.display = dp ? '' : 'none';
    $('install').classList.add('on');
  }
  $('instGo').onclick = function () { if (dp) { dp.prompt(); dp.userChoice.then(function () { dp = null; $('install').classList.remove('on'); }); } };
  $('instX').onclick = function () { $('install').classList.remove('on'); S.instNo = 1; save(); };
  if (!standalone && ios && !S.instNo) setTimeout(offerInstall, 1500);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});

  /* ── 🔔 등하원 알림 (학부모앱만, 2026-11-03) — 이 휴대폰 주소를 서버 '학부모알림' 시트에 저장 · 보내기는 unique-push Worker ── */
  var pushCan = !!(CFG.push && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
  function u8(b64) { var s = (b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'), r = atob(s), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  function pushSub() { return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription().then(function (sub) { return { reg: reg, sub: sub }; }); }); }
  function pushPaint(on, txt) { S.pushOn = !!on; save(); var sw = $('pushSw'); if (sw) sw.classList.toggle('on', !!on); if ($('pushSub')) $('pushSub').textContent = txt || (on ? (CFG.pushT ? CFG.pushT.on : '켜져 있어요 · 등원·하원 때 알려 드려요') : (CFG.pushT ? CFG.pushT.sub : '아이 등원·하원 때 휴대폰으로')); }
  function pushWhy() {
    if (ios && !standalone) return '아이폰은 먼저 홈 화면에 설치한 뒤, 설치된 앱을 열어 알림을 켜 주세요 (공유 □↑ → 홈 화면에 추가)';
    if (!pushCan) return '이 브라우저는 알림을 받을 수 없어요 · 크롬이나 삼성 인터넷으로 열어 주세요';
    if (Notification.permission === 'denied') return '알림이 막혀 있어요 · 휴대폰 설정 → 앱(또는 브라우저) → 알림에서 허용해 주세요';
    return '';
  }
  function pushOn() {
    var why = pushWhy(); if (why) { toast(why, 6000); if (ios && !standalone) offerInstall(true); return Promise.resolve(false); }
    if (!token()) { toast('먼저 로그인해 주세요'); return Promise.resolve(false); }
    toast('알림 켜는 중…', 8000);
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { toast('알림을 허용해야 받을 수 있어요 · 다시 눌러 「허용」을 골라 주세요', 5000); return false; }
      return post({ action: 'pushKey' }).then(function (k) {
        if (!k || !k.ok) throw new Error((k && k.message) || '열쇠를 못 받았어요');
        return pushSub().then(function (x) {
          return x.sub || x.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k.key) });
        });
      }).then(function (sub) {
        return post({ action: 'pushSubscribe', t: token(), sub: sub.toJSON(), device: (navigator.userAgentData && navigator.userAgentData.platform) || (ios ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'web') });
      }).then(function (r) {
        if (!r || !r.ok) { toast((r && r.message) || '저장하지 못했어요', 5000); return false; }
        pushPaint(true); if ($('pushAsk')) $('pushAsk').style.display = 'none';
        toast('🔔 알림을 켰어요 · ' + (CFG.pushT ? CFG.pushT.ok : (r.kids || []).join('·') + ' 등원·하원 때 알려 드려요'), 5000); return true;
      });
    }).catch(function (e) { toast('알림을 켜지 못했어요 · ' + (e && e.message || '다시 해 주세요'), 5000); return false; });
  }
  function pushToggle() {
    if (!S.pushOn) return pushOn();
    if (!confirm(CFG.pushT ? CFG.pushT.off : '이 휴대폰의 등원·하원 알림을 끌까요?')) return;
    pushSub().then(function (x) {
      var ep = x.sub ? x.sub.endpoint : '';
      return post({ action: 'pushOff', t: token(), endpoint: ep }).then(function () { return x.sub ? x.sub.unsubscribe() : true; });
    }).then(function () { pushPaint(false); toast('🔕 알림을 껐어요'); }).catch(function () { toast('끄지 못했어요 · 다시 해 주세요'); });
  }
  function pushTestGo() {
    if (!pushCan) { toast(pushWhy() || '이 기기는 알림을 받을 수 없어요', 5000); return; }
    pushSub().then(function (x) {
      if (!x.sub) { toast('먼저 🔔 ' + (CFG.pushT ? CFG.pushT.lbl : '등하원 알림') + '을 켜 주세요', 4000); return; }
      toast('보내는 중…');
      return post({ action: 'pushTest', t: token(), endpoint: x.sub.endpoint }).then(function (r) { toast((r && r.message) || '보내지 못했어요', 5000); });
    }).catch(function () { toast('연결이 안 돼요 · 인터넷을 확인해 주세요'); });
  }
  function pushOffer() {
    if (!CFG.push || !PARENT || S.pushOn || (S.pushNo && Date.now() - S.pushNo < 7 * 86400000)) return;
    $('install').classList.remove('on');
    $('pushAskTxt').textContent = pushWhy() || '아이가 학원에서 찍으면 바로 알려 드려요';
    $('pushAsk').style.display = 'flex';
  }
  if (CFG.push) {
    $('pushAskGo').onclick = function () { pushOn(); };
    $('pushAskX').onclick = function () { $('pushAsk').style.display = 'none'; S.pushNo = Date.now(); save(); };
    pushPaint(S.pushOn);
    // 실제 상태와 맞추기 (휴대폰에서 알림을 지웠거나, 서버에서 만료됐을 때)
    if (pushCan) pushSub().then(function (x) {
      if (!x.sub) { pushPaint(false); return; }
      if (token()) post({ action: 'pushState', t: token(), endpoint: x.sub.endpoint }).then(function (r) { if (r && r.ok) pushPaint(r.on, r.paused ? '학원에서 잠시 멈췄어요' : ''); }).catch(function () {});
    }).catch(function () {});
    if (token()) setTimeout(pushOffer, 2500);
  }

  /* ── 로그인: 강사 = PIN 4자리 / 학생 = 이름 고르기 → 비밀번호 4자리 (서버 tappLogin · sappRoster · sappLogin) ── */
  var buf = '', picked = null, roster = null, need = 4;   // need = 비밀번호 자릿수 (강사 PIN·학부모 4 · 학생은 명단의 pl — 2026-11-25 공통 5자리)
  function setNeed(n) { need = n || 0; var d = document.querySelector('#pin .dots'); if (d) d.innerHTML = new Array((need || 5) + 1).join('<i></i>'); dots(); if (need && picked && buf.length >= need && !$('pin').classList.contains('wait')) login(); }
  post({ action: 'tappPing' }).catch(function () {});           // 서버를 미리 깨워 둠 (첫 응답이 느린 것 줄이기)
  $('pad').innerHTML = [1,2,3,4,5,6,7,8,9].map(function (n) { return '<button type="button" data-n="' + n + '">' + n + '</button>'; }).join('')
    + '<button type="button" class="s" data-n="c">지우기</button><button type="button" data-n="0">0</button><button type="button" class="s" data-n="b">⌫</button>';
  function dots() { [].forEach.call(document.querySelectorAll('#pin .dots i'), function (d, i) { d.classList.toggle('f', i < buf.length); }); }
  function msg(m, ok) { $('pinMsg').style.color = ok ? '#6B5A4D' : ''; $('pinMsg').textContent = m || ''; }
  function askLogin(m) {
    clearFrames(); buf = ''; dots(); msg(m); $('pin').classList.remove('wait'); $('pin').classList.add('on'); paintTitle();
    if (STUDENT) pickMode();
  }
  function pickMode() {
    picked = null; buf = ''; setNeed(4); $('pin').classList.add('pick'); $('pinSub').textContent = PARENT ? '아이 이름을 찾아 눌러요' : '내 이름을 찾아 눌러요'; $('q').value = '';
    var R = S.recent || [];
    $('recent').innerHTML = R.length ? R.map(function (r, i) { return '<button type="button" data-r="' + i + '">' + esc(r.이름) + '<small>' + esc(r.학년 || '') + '</small></button>'; }).join('') : '';
    $('list').innerHTML = R.length ? '' : '<div class="none">이름을 두 글자 이상 넣으면 찾아 줘요</div>';
    loadRoster();
  }
  function loadRoster() {
    if (roster) return Promise.resolve(roster);
    return post({ action: 'sappRoster', academy: CFG.acad }).then(function (r) { roster = (r && r.list) || []; return roster; })
      .catch(function () { msg('명단을 불러오지 못했어요 · 인터넷을 확인해 주세요'); return []; });
  }
  function choose(s) {
    picked = s; buf = ''; msg('');
    $('pin').classList.remove('pick'); $('pickName').textContent = s.이름; $('pinSub').textContent = PARENT ? '학원에 등록된 학부모 연락처 뒤 4자리' : '학생증 뒷면 비밀번호';
    if (PARENT) setNeed(4);
    else { var plOf = function () { var r = (roster || []).filter(function (x) { return x.통합ID === s.통합ID; })[0]; return (r && r.pl) || 0; };
      setNeed(plOf()); if (!need) loadRoster().then(function () { if (picked === s) setNeed(plOf() || 4); }); }
  }
  if (STUDENT) {
    $('q').addEventListener('input', function () {
      var v = this.value.replace(/\\s/g, '');
      if (v.length < 2) { $('list').innerHTML = '<div class="none">이름을 두 글자 이상 넣으면 찾아 줘요</div>'; return; }
      loadRoster().then(function (L) {
        var hit = L.filter(function (s) { return String(s.이름 || '').replace(/\\s/g, '').indexOf(v) >= 0; }).slice(0, 12);
        $('list').innerHTML = hit.length ? hit.map(function (s) { return '<button type="button" data-u="' + esc(s.통합ID) + '">' + esc(s.이름) + '<small>' + esc(s.학년 || '') + '</small></button>'; }).join('') : '<div class="none">찾는 이름이 없어요 · 선생님께 말해 주세요</div>';
      });
    });
    $('list').onclick = function (e) { var b = e.target.closest('button[data-u]'); if (!b) return; choose((roster || []).filter(function (s) { return s.통합ID === b.dataset.u; })[0]); };
    $('recent').onclick = function (e) { var b = e.target.closest('button[data-r]'); if (b) choose((S.recent || [])[+b.dataset.r]); };
    $('backName').onclick = pickMode;
    /* 2026-10-19 🔑 선생님이 비밀번호 찾기 — 통합 입구(App Gate)에 있던 기능을 학생앱에도 (서버 sappPwLookup → apiStaffPwLookup) */
    if ($('pwhOpen')) $('pwhOpen').onclick = function () { if (!picked) return; $('pwhWho').textContent = picked.이름; $('pwhOut').innerHTML = ''; $('pwhPin').value = ''; $('pwh').classList.add('on'); setTimeout(function () { $('pwhPin').focus(); }, 50); };
    if ($('pwh')) {
    $('pwhX').onclick = function () { $('pwh').classList.remove('on'); };
    $('pwhPin').addEventListener('keydown', function (e) { if (e.key === 'Enter') pwhGo(); });
    $('pwhGo').onclick = pwhGo;
    }
    function pwhGo() {
      var o = $('pwhOut'), pin = $('pwhPin').value.trim();
      if (!picked) { o.innerHTML = '<span class="err">이름을 먼저 골라 주세요</span>'; return; }
      if (!pin) { o.innerHTML = '<span class="err">선생님 PIN을 넣어 주세요</span>'; return; }
      o.textContent = '찾는 중…'; $('pwhGo').disabled = true;
      post({ action: 'sappPwLookup', pin: pin, uid: picked.통합ID }).then(function (r) {
        $('pwhGo').disabled = false; $('pwhPin').value = '';
        if (!r || !r.ok) { o.innerHTML = '<span class="err">' + esc((r && r.message) || '찾지 못했어요') + '</span>'; return; }
        o.innerHTML = '<b>' + esc(r.이름) + '</b> ' + esc(r.학년 || '') + ' 비밀번호<div class="big">' + esc(r.pw || '----') + '</div>'
          + (r.more && r.more.length ? '<div>이 번호도 돼요: ' + esc(r.more.join(', ')) + '</div>' : '')
          + (r.fails ? '<div class="ok">🔓 ' + r.fails + '번 틀려 잠긴 것을 풀었어요</div>' : '')
          + (r.hint ? '<div class="err">' + esc(r.hint) + '</div>' : '')
          + (r.pw ? '<button type="button" class="go" id="pwhFill">이 비밀번호로 바로 로그인</button>' : '')
          + '<div class="sm">조회 기록: ' + esc(r.by || '') + ' 선생님 · 학생증을 다시 챙기도록 알려 주세요</div>';
        var f = $('pwhFill'); if (f) f.onclick = function () { $('pwh').classList.remove('on'); buf = String(r.pw); dots(); login(); };
      }).catch(function () { $('pwhGo').disabled = false; o.innerHTML = '<span class="err">연결이 안 돼요 · 인터넷을 확인해 주세요</span>'; });
    }
  }
  function key(n) {
    if ($('pin').classList.contains('wait') || (STUDENT && !picked)) return;
    if (n === 'c') buf = ''; else if (n === 'b') buf = buf.slice(0, -1); else if (buf.length < (STUDENT ? (need || 6) : 12)) buf += n;
    dots(); msg(''); clearTimeout(key.t);
    // 2026-12-10 강사 PIN 허수 입력: 앞에 아무 숫자를 더 눌러도 됨 — 4자리 넘으면 손을 멈춘 뒤 0.9초에 확인 (서버는 마지막 4자리만)
    if (!STUDENT) { if (buf.length >= 4) key.t = setTimeout(login, 900); return; }
    if (need && buf.length === need) login();
  }
  $('pad').onclick = function (e) { var b = e.target.closest('button[data-n]'); if (b) key(b.dataset.n); };
  document.addEventListener('keydown', function (e) { if (!$('pin').classList.contains('on') || document.activeElement === $('q') || document.activeElement === $('pwhPin')) return; if (/^\\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('b'); });
  function login() {
    $('pin').classList.add('wait'); msg('확인 중…', true);
    var req = PARENT ? { action: 'pappLogin', uid: picked.통합ID, code: buf } : STUDENT ? { action: 'sappLogin', uid: picked.통합ID, code: buf } : { action: 'tappLogin', pin: buf, long: CFG.longLogin === true };
    post(req).then(function (r) {
      $('pin').classList.remove('wait');
      if (!r || !r.ok || !r.token) { buf = ''; dots(); msg((r && r.message) || '맞지 않아요'); return; }
      S.t = r.token; S.tAt = Date.now(); S.tH = Number(r.hours) || 12; S.name = STUDENT ? picked.이름 : (r.name || '');
      if (!STUDENT) { S.perm = r.perm || ''; S.rank = r.rank || ''; S.mem = r.mem || ''; S.pages = r.pages || []; paintTabs(); }
      if (STUDENT) S.recent = [{ 통합ID: picked.통합ID, 이름: picked.이름, 학년: picked.학년 || '' }].concat((S.recent || []).filter(function (x) { return x.통합ID !== picked.통합ID; })).slice(0, 4);
      save();
      $('pin').classList.remove('on'); buf = ''; msg('');
      var st = S.tab && tabOf(S.tab) && !(tabOf(S.tab).drop && CFG.tabs.length > 1) && visTabs().some(function (t) { return t.k === S.tab; }) && S.tab !== 'menu' ? S.tab : homeK();
      show(st);
      if (PARENT) setTimeout(pushOffer, 1500);
      else if (!S.helped) setTimeout(function () { $('help').classList.add('on'); }, 1200);
    }).catch(function () { $('pin').classList.remove('wait'); buf = ''; dots(); msg('연결이 안 돼요 · 인터넷을 확인하고 다시 눌러 주세요'); });
  }
  /* 첫 화면이 열리면 자주 쓰는 탭을 뒤에서 미리 열어 둠 → 탭을 누르면 바로 */
  var preloaded = false;
  function preload() {
    if (preloaded) return; preloaded = true;
    // 2026-10-16 속도: 보이는 탭만, 하나씩 간격을 두고 (지금 화면의 자료 요청과 서버를 다투지 않게)
    var vis = visTabs().map(function (t) { return t.k; });
    CFG.preload.filter(function (k) { return vis.indexOf(k) >= 0 && !isExt(k); }).forEach(function (k, i) {
      setTimeout(function () {
        if (k === cur || !token()) return;
        var f = frame(k); if (f.dataset.src && f.dataset.acad === acad) return;
        f.dataset.acad = acad; f.dataset.src = fast(tabUrl(k)); f.dataset.ld = ''; f.src = f.dataset.src;
      }, 2000 + i * 3000);
    });
  }

  /* ── 시작: 주소 ?tab= > 마지막 탭 > 첫 탭 ── */
  paintAcad();
  var q = new URLSearchParams(location.search).get('tab');
  if (q === 'now' && CFG.switchAcad && acad !== 'mbest') { acad = 'mbest'; S.acad = 'mbest'; save(); paintAcad(); }   // 2026-11-08 강사 알림을 누르면 엠베스트 🏫 지금 학원
  var start = (q && tabOf(q) && (!CFG.tabs.some(function (t) { return t.k === q; }) || canTab(tabOf(q))) ? q : '') || (S.tab && tabOf(S.tab) && !(tabOf(S.tab).drop && CFG.tabs.length > 1) && visTabs().some(function (t) { return t.k === S.tab; }) ? S.tab : '') || homeK();
  if (start === 'menu' && !token()) start = homeK();
  // 2026-11-03 태블릿 선생님 화면의 「강사앱」 단추 → #t=<열쇠> 로 로그인 넘겨받음 (공용 태블릿이라 1시간만 유지, 다른 선생님이 열면 그 사람으로 바뀜)
  var hT = STUDENT ? '' : ((location.hash.match(/[#&]t=([a-f0-9]{32})/) || [])[1] || '');
  if (hT) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    post({ action: 'tappWho', t: hT }).then(function (r) {
      if (!r || !r.ok) { S.t = ''; save(); askLogin('강사 PIN 으로 로그인해 주세요'); return; }
      S.t = hT; S.tAt = Date.now(); S.tH = 1; S.name = r.name || ''; S.perm = r.perm || ''; S.rank = r.rank || ''; S.mem = r.mem || ''; S.pages = r.pages || [];
      save(); paintTabs(); show(start === 'menu' ? homeK() : start);
    }).catch(function () { askLogin('연결이 안 돼요 · 인터넷을 확인해 주세요'); });
  } else if (token()) show(start); else askLogin('');
  if ($('guide') && /[?&]guide=1/.test(location.search)) $('guide').classList.add('on');   // 링크로 바로: https://tapp.unique-home.pages.dev/?guide=1
  wake();
})();
</script>
</body></html>
`;
};
