# 공용 도우미 묶음 (shared/kit)

2026-12-07 원장님 과제 '공통 기능 모듈화'. 여러 앱에 조금씩 다르게 복사돼 있던 작은 도우미를 한곳에 모음.
앱 코드에서 `import { … } from '../../shared/kit/<파일>.js'` 로 씀 (wrangler·Pages 가 배포할 때 함께 묶음).

| 파일 | 들어 있는 것 | 쓰는 앱 |
|---|---|---|
| `crypto.js` | sha256Hex(PIN·비밀번호 해시) · bytesHex · b64u · fromB64u · hmacB64u(서명) · randHex | grammargym · mathdajim · ttoryeot · station · haru · cards · passport · iroad · home/functions |
| `time.js` | kstNow · kstDate · kstMinute · ymd · kstToday · addDays (한국 날짜) | grammargym · mathdajim · ttoryeot · haru · aldalab-pay |
| `http.js` | jsonResponse · clientIp · loginBlocked(로그인 실패 많은 IP 막기, 표 이름·횟수는 앱마다) | 거의 모든 Worker |
| `html.js` | esc (글자를 HTML 에 안전하게) | home 빌드 스크립트 · jiyeon |
| `webpush.js` | 웹 푸시 보내기(VAPID·암호화) — iroad·push 에 똑같이 있던 파일을 옮김 | iroad · push |

## 지킨 것
- 바꾸기 전 코드와 **결과가 똑같은지** 226가지 경우로 비교 확인 (esc 만 `'` 도 `&#39;` 로 바꿔 더 안전해짐 — 화면은 같음)
- 앱마다 다른 점(응답 머리말, 로그인 막는 표 이름·횟수)은 그대로 넘겨받아 동작이 바뀌지 않음
- 각 앱 배포 작업(deploy-*.yml)이 `shared/kit` 도 받아 오고, 여기가 바뀌면 쓰는 앱이 모두 다시 배포됨
- 홈페이지는 '홈페이지 공개 저장소로 복사'가 shared/ 를 통째로 복사하므로 그대로 됨 → **여기에 비밀값·학생 정보를 넣지 말 것** (공개 저장소로 복사됨)

## 고칠 때
- 여러 앱이 같이 바뀌므로, 고친 뒤 `node --check` 와 앱마다 `npx wrangler deploy --dry-run` 으로 묶이는지 확인
- 화면(브라우저)에서 도는 코드는 앱마다 따로 배포돼서 아직 여기를 쓰지 않음
