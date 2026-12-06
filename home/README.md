# home/ — 홈페이지 (unique-home.pages.dev)

**HTML을 직접 고치지 않습니다.** 설정·글 목록만 고치면 페이지가 자동으로 만들어져 배포됩니다.

| 무엇을 바꾸고 싶나 | 고칠 파일 |
|---|---|
| 메뉴, 로그인 주소, 전화·주소, 학원 소개 문구, 학습시스템 표, 시리즈·성장사례 분류 낱말 | `src/site.json` |
| 블로그 글 목록 (보통 자동) — 대표글 고정 `"pin": true`, 숨기기 `"hidden": true`, 요약 직접 쓰기 | `src/posts.json` |
| 색·글자 크기·간격 | `src/style.css` |
| 페이지 구성 자체 | `build.mjs` |

## 자동으로 일어나는 일
1. **매일 05:07** `블로그 글 자동 동기화` — 네이버 블로그 새 글을 읽어 `posts.json` 에 추가(링크·날짜·카테고리·대표 이미지). 새 글이 있으면 바로 재배포.
2. `home/` 에 변경이 올라오면 `홈페이지 자동 배포` — `build.mjs` 가 `dist/` 에 페이지를 만들고 Cloudflare Pages 로 배포.
3. 급할 때: Actions → **블로그 글 자동 동기화** → Run workflow.

## 만들어지는 페이지
- `index.html` 홈 (세 구역 안내 · 두 학원 · 최근 글 · 학습 여정 지도)
- `category-*.html` 블로그 카테고리 6개 (예전 주소 그대로)
- `unique.html` · `mbest.html` 학원별 소개 + 해당 학원 로그인 버튼
- `system.html` 학습시스템 (PLAN → DO → CHECK → REVIEW → NEXT)
- `growth.html` 성장사례 (제목 낱말로 자동 분류) · `series-*.html` 테마 시리즈
- `bus.html` 차량 운행 노선 (정류장·시각만 · 인쇄·엑셀) — 데이터는 REG `busPublic` 실시간, 화면 코드 `src/bus.js`
- `login.html` 통합 입구 6개 버튼 · `sitemap.xml` · `robots.txt`
- 🧭 사용법 투어 4쪽 (같은 데이터 `src/tour.json` — tracks·screenGroups 의 `aud` 로 나눔, 엔진 `src/tour.js`, 앱 모형 `src/tour-page.html`)
  - `tour-intro.html` 완전 외부 소개용(aud intro) — 홈페이지 하단·사이트맵·검색 연결, 검색엔진 등록
  - `tour-family.html` 학생·학부모용(aud family) — 로그인 페이지·학생앱 ⋯, noindex
  - `tour-staff.html` 학원 내부용(aud staff) — 강사앱 ⋯, 강사 PIN 문(서버 tappLogin · 이 기기 12시간), noindex · robots 제외
  - `tour.html` 처음 만든 전체판(aud public) — 남겨 두되 공개 링크에서 빼고 noindex
  - 모형 틀: `data-dev` 없음 = 휴대폰 앱 · `wide` = 웹 넓은 화면 · `tab` = 태블릿 가로 (2026-10-30 재정비, 길 21개)
  - **메뉴·단추가 바뀌면 tour.json 과 모형도 함께 고칠 것**

## 동기화 규칙
- 제목이 같거나(띄어쓰기·문장부호 무시) 글 번호가 같으면 같은 글로 보고 링크만 채웁니다.
- 손으로 넣은 `pin` / `hidden` / `soon` / `summary` 는 덮어쓰지 않습니다.
- 블로그 카테고리 이름 ↔ 홈페이지 카테고리 연결은 `site.json` 의 `blogCategory`.
- 오류가 나면 `src/sync-report.json` 에 기록이 커밋됩니다.

## 로컬에서 확인
```
node home/build.mjs     # home/dist 에 생성 (dist 는 저장소에 올리지 않음)
```

## 영어 (영한 병기)
- 메뉴 영어: `site.json` 의 `topNav[].en`, `categories[].en`
- 화면 문구 영어: `src/i18n-en.json` (홈페이지 전용) + `tools/i18n/dict-app.json` (앱과 공용)
- 블로그 글 영어 제목·요약: `posts.json` 의 `titleEn` / `summaryEn` — 새 글은 비어 있으면 한국어만 보임 ("영어 사전 갱신" 요청 시 채움)
- 첫 페이지 영어 헤드라인: `site.json → home.headlineEn`
