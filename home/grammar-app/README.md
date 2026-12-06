# 🏋 Grammar Gym 학원판 — https://grammar.unique-home.pages.dev/

- 원본: claude.ai 아티팩트 Grammar Gym(문항 4,890개 포함 운영본, 게시 1796219935-baa4). 여기 `index.html` 은 그 운영본에 학원 연동을 더해 **빌드한 결과물**이라 직접 고치지 않음
  - 연동 원본: `tools/grammar-gym/` (loader.js · gg.js · gg.css · ggreport.js) → `python3 tools/grammar-gym/build_academy.py <운영본 html> home/grammar-app/index.html`
  - 원본 앱 코드는 문자열 몇 곳만 바꿈: 학생별 기록 칸(`mueob.<통합ID>.`), 채점 고리(`GG.hook`), '나의 짐' 탭
- 로그인: 유니크 태블릿 런처 'Grammar Gym' 타일(`shared/tablet-launcher.json`, pass)로 열면 주소 `#h=` 학생 열쇠로 바로 — 열쇠는 이 창에만 둠(공용 태블릿). 열쇠 없이 열면 이 기기에만 저장
- 기록: 처음 열 때 `ggLoad` 로 받아 학생 칸에 넣고 한 번 다시 읽음 · 1분마다·화면을 떠날 때 `ggSave` (서버 `reg/GG_Functions.gs`, 드라이브 'GrammarGym_학생기록')
- 나의 짐 (2026-12-02 원장님 "리뷰·관리·평가·적용을 잘 디자인")
  - 레벨 진단: 교재 52유닛 순서로 오르내리며 위치 찾기(16~18문항) → 점수 0~1000 · 다섯 과정 시작 단계 · 매달 재진단(`ggLevel` → 시트 'GrammarGym_진단')
  - 오늘의 학습: ① 새 유닛 ② 복습(틀린 단원·숙달 단원을 1·3·7·21일 뒤) ③ 약점(정답률 70% 아래) ④ 다른 과정
  - 통합 오답노트: 교재 오답 + 문장 연산·품사·구문·단락 오답
- 학부모 월간 리뷰(종합 리포트와 따로): 학생 앱이 월별 숫자(repData)를 계산해 `ggSave` 로 올림 → 강사 App Gate '🏋 Grammar Gym 관리'(`?page=ggboard`)에서 한마디 + [승인] → 학부모 링크 `?page=ggreview&token=G…`
  - 리포트(2026-12-02 v2.1 "문법 진단·처방 리포트", A4 4쪽: 1 종합 진단 · 2 이번 달 공부한 내용 · 3 처방 · 4 효과와 방향): 종합 소견(진단 게이지·52유닛 위치 트랙·자동 소견) · 문법 능력 지도(장·과정별 숙달 상태) · 이번 달 공부한 내용(핵심 규칙 + 처음 10문항→마지막 10문항) · 처방(근거·다시 볼 문장·핵심 규칙·용법·기간·목표) · 지난 처방 효과 · 학습 달력 · 선생님 소견
  - 그리기는 세 곳(학생 앱·강사·학부모)이 같은 `ggreport.js`(모양은 `rp2.css`를 넣어 둠) — `build_reg_pages.py` 가 reg/GG Board.html · GG Review.html 에 넣음
- 시험: `tools/grammar-gym/test_academy.js`(화면) · `tools/grammar-gym/test/e2e.js`(학생 앱 → GG_Functions.gs → 강사 → 학부모, 가짜 구글 서버)
- 배포: main 에 올리면 deploy-home.yml 이 branch `grammar` 로
