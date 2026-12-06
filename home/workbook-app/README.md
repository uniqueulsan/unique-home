# 📚 워크북 누적 현황 (강사앱 📚 워크북 탭)

주소: https://workbook.unique-home.pages.dev/ (main 에 올리면 `deploy-home.yml` 이 자동 배포)

2026-12-06 원장님: "라즈키즈 전체의 워크북을 미리 만들 수는 없으니 차근차근 여러 주 동안 누적한다. 형태는 강사앱이고 실제는 Claude 대화로 만드는 셈."

- **겉**: 강사앱 탭(유니크) — 전체 지도(레벨 9 × 기본·도전 × 4주) · 레벨별 책 8권과 주차별 통합워크북·쓰기 탐구(저학년·중학년) 상태 · PDF 열기 · 다음 만들 차례 요청 문구 복사
- **속**: Claude 대화에서 책 번호·라즈 책 소개 → 내용 JSON → 검사(정답·조각·쪽/줄 넘침) → PDF → `tools/workbook/shelf.py` 로 여기에 올림
- 화면은 `data.json` 을 읽기만 함. 서버·로그인 없음(학생 정보가 없으므로). 그래서 **학생 이름 합본 PDF는 올리지 않음**.
- Raz 계정 레벨 변경·책 배정 기능은 넣지 않음(원장 허락 원칙).

## 파일
| 파일 | 내용 |
|---|---|
| `index.html` | 화면 (빌드 없음) |
| `data.json` | 레벨·책 목록(plans/통합워크북_도서목록.md 순서 그대로) + 만든 것(`made`) |
| (PDF) | 저장소에 두지 않음 → R2 창고 `https://unique-media.uniqueulsan.workers.dev/workbook/pdf/…` (shelf.py 가 `media-files/workbook/pdf/` 에 복사 → `media-upload/…` 가지 또는 media-sync 작업으로 올림, media/README.md) |

## Claude 가 할 일 (새 주차를 만든 뒤)
```bash
python3 tools/workbook/shelf.py set --track L2-기본 --week 2 --kind int --band low --st review --pdf <만든 PDF> --note "검수 대기"
python3 tools/workbook/shelf.py set --track L2-기본 --week 1-4 --kind sw --band mid --st review --pdf <4주 한 권 PDF>   # 여러 주 한 권
python3 tools/workbook/shelf.py set --track L2-기본 --week 2 --st done --note "원장 승인"   # 승인되면 네 칸 한꺼번에
python3 tools/workbook/shelf.py book --track L2-도전 --n 1 --id <라즈 번호>               # 책 번호 확인했을 때
python3 tools/workbook/shelf.py check
```
그다음 ① `git add -f media-files/workbook/pdf/…` 를 `media-upload/<이름>` 가지로 push(R2 올리기, main 에는 안 들어감) ② data.json 만 커밋 → PR → main 병합이면 몇 분 뒤 강사앱에 보임. `shelf.py check --remote` 는 PDF가 이미 R2에 있을 때.

상태: 미제작 → 제작 중 → 검수 중(PDF 있음, 원장 확인 전) → 완료(원장 승인).
