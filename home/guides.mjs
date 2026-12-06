// 2026-12-04 학습 앱 학부모 안내문 — Unique Station 안내문(station/public/guide.html)과 같은 틀
//   크림 머리띠 · 휴대폰에서 읽기 · 인쇄하면 A4 두 쪽 (break:true 인 절부터 2쪽)
//   만들어지는 주소: https://unique-home.pages.dev/guide/  (모음)  ·  /guide/<id>.html (앱마다)
//   내용 원본은 아래 APPS — 앱 화면이 바뀌면 여기도 함께 고칠 것
import fs from 'node:fs';
import path from 'node:path';

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const U = '유니크영어학원', M = '엠베스트SE유곡학원';

export const APPS = [
  {
    id: 'station', ext: 'https://unique-station.uniqueulsan.workers.dev/guide.html', name: 'Unique Station', icon: '🚂', acad: U,
    one: '문장 기차 영작 — 문법 250역을 한 역씩 지나며 자기 글을 써요', who: '만 7세 ~ 고1'
  },
  {
    id: 'grammar', name: 'Grammar Gym', icon: '🏋', acad: U, who: '초등 ~ 고등',
    one: '문법 단련장 — 레벨 진단 · 오늘의 학습 · 매달 진단·처방 리포트',
    app: 'https://grammar.unique-home.pages.dev/',
    sub: '유니크영어 문법 단련장 · 학부모 안내',
    h1: '문법을 ‘아는 것’에서<br>‘바로 쓰는 것’까지, 매일 단련합니다.',
    p: '레벨 진단으로 지금 위치를 찾고, 새 유닛 · 복습 · 약점 순서로 오늘 분량을 채웁니다. 다섯 과정에 문항이 약 4,900개 있어요.',
    keys: [
      ['진단으로 출발', '맞히면 어려운 단원, 틀리면 쉬운 단원으로 옮겨 가며 지금 내 자리를 찾아요.'],
      ['다섯 과정', '어법 교재 52유닛에 문장 연산 · 품사·성분 · 구문 · 단락 과정을 더해 문법을 여러 방향에서 봐요.'],
      ['잊기 전에 다시', '틀린 단원과 익힌 단원은 1 · 3 · 7 · 21일 뒤에 다시 돌아와요.']
    ],
    secs: [
      { h: '다섯 과정', lead: '같은 문법을 규칙 · 문장 · 글 속에서 차례로 만나요. 진단 결과로 과정마다 시작 단계가 정해집니다.', kind: 'ladder', items: [
        ['1', '어법 교재', '52유닛을 장(章) 순서로. 핵심 규칙과 예문을 보고 문제로 확인해요.'],
        ['2', '문장 연산', '주어진 문장을 규칙대로 바꿔요. 부정문 · 의문문 · 시제 · 대명사.'],
        ['3', '품사·성분', '단어의 품사와 문장 속 역할(주어 · 목적어 · 수식어)을 가려요.'],
        ['4', '구문', '분사구문 · 관계사 · 병렬처럼 긴 문장의 짜임을 풀어요.'],
        ['5', '단락', '글 속에서 대명사가 가리키는 것, 이어 주는 말의 쓰임을 봐요.', 'last']
      ] },
      { h: '레벨 진단', lead: '처음 시작할 때, 그리고 매달 한 번 다시 봐요.', kind: 'flow', items: [
        ['🧭', '약 10분', '16~18문항', '교재 52유닛 순서를 오르내리며 위치를 찾아요.'],
        ['📍', '결과', '0~1000점', '지금 위치와 다섯 과정의 시작 단계가 정해져요.'],
        ['🗓', '매달', '다시 진단', '한 달 사이 얼마나 올라왔는지 같은 잣대로 봐요.', 'main']
      ] },
      { h: '오늘의 학습 — 네 칸', break: true, lead: '아이가 앱을 열면 오늘 할 일이 이 순서로 놓여 있어요.', kind: 'cards', items: [
        ['① 새 유닛', '진도에 맞는 다음 유닛을 배우고 문제로 확인해요.'],
        ['② 복습', '틀린 단원과 숙달한 단원이 1 · 3 · 7 · 21일 뒤에 돌아와요.'],
        ['③ 약점', '정답률이 70% 아래인 단원을 골라 다시 다져요.'],
        ['④ 다른 과정', '문장 연산 · 품사 · 구문 · 단락을 이어서 해요.'],
        ['📒 통합 오답노트', '교재 오답과 다른 과정 오답을 한곳에 모아 다시 풀어요.'],
        ['📈 과정별 진행', '과정마다 지금 위치와 이번 달 푼 문제를 보여 줘요.']
      ] },
      { h: '매달 · 문법 진단·처방 리포트 (A4 4쪽)', lead: '선생님이 한마디를 쓰고 승인하면 링크로 받아 보실 수 있어요. 인쇄도 됩니다.', kind: 'pages', items: [
        ['1쪽 · 종합 진단', ['진단 게이지', '52유닛 위치 트랙', '종합 소견']],
        ['2쪽 · 이번 달 공부', ['배운 핵심 규칙', '처음 10문항 → 마지막 10문항']],
        ['3쪽 · 처방', ['다시 볼 문장', '핵심 규칙 · 기간 · 목표']],
        ['4쪽 · 효과와 방향', ['지난 처방의 효과', '학습 달력', '선생님 소견']]
      ] },
      { h: '가정에서 한 가지만', kind: 'home', items: [
        ['‘다시 볼 문장’ 함께 읽기', '리포트 3쪽의 문장을 아이가 소리 내어 읽고 규칙을 설명하게 해 주세요.', '이 문장은 왜 이렇게 써?'],
        ['오늘 규칙 하나 묻기', '배운 규칙을 아이 말로 설명하면 오래 남아요.', '오늘 짐에서 무슨 규칙 했어?'],
        ['꾸준함을 칭찬하기', '리포트의 학습 달력에서 빈칸보다 채운 날을 먼저 봐 주세요.', '이번 달 꾸준히 했구나!']
      ] }
    ]
  },
  {
    id: 'logic', name: 'Logic Writing', icon: '🧠', acad: U, who: '초1 ~ 고3',
    one: '논리 영작문 — 글의 뼈대(논법)를 배우고 영어 글로 써요',
    app: 'https://logic-writing.uniqueulsan.workers.dev/',
    sub: '유니크영어 논리 영작문 · 학부모 안내',
    h1: '생각을 순서대로 놓는 법,<br>영어 글로 배웁니다.',
    p: '초1부터 고3까지 10개 단계, 119권. 한 권은 하나의 ‘논법’(글의 뼈대)을 네 유닛에 걸쳐 익힙니다. 한 유닛은 20~30분이에요.',
    keys: [
      ['뼈대가 먼저', '소개 · 주장-이유 · 문제-해결처럼 글의 순서를 먼저 보고, 그 틀에 내 생각을 담아요.'],
      ['읽고 · 해체하고 · 다시 쓰기', '모범 글을 읽고, 문장의 역할을 찾고, 해체한 뒤 내 글로 다시 지어요.'],
      ['선생님이 글을 봐요', '아이가 쓴 글을 선생님이 세 가지 기준으로 평가하고 한마디를 남겨요.']
    ],
    secs: [
      { h: '10단계 · 단계마다 13권', lead: '단계마다 한 줄 목표가 있어요. 레벨테스트로 시작 권을 정합니다.', kind: 'tracks', items: [
        ['초1~2', '한 문장에 생각을 담는다'], ['초3~4', '이유를 붙여서 쓴다'], ['초5~6', '논법으로 쓰는 영어'], ['중1', '논리를 배운다'], ['중2', '문법이 글쓰기 도구가 된다'],
        ['중3', '긴 문장을 구조로 읽는다'], ['고1', '근거로 주장을 세운다'], ['고2', '반박하고 다시 말한다'], ['고3', '자료를 엮어 결론을 낸다'], ['수능 부록', '논법으로 푸는 수능 (2권)']
      ] },
      { h: '한 유닛의 열 걸음', lead: '앞 걸음을 지나야 다음 걸음이 열려요. 예) 초1 ‘나와 가족’ 권의 논법은 Hello → Tell → Bye.', kind: 'ladder', cols: 5, items: [
        ['OPEN', '생각 깨우기', '그림 장면을 보고 질문에 답해요.'],
        ['SEE', '논법 구조 보기', '글의 뼈대를 칸으로 봐요.'],
        ['WORD', '어휘', '이 글에 쓸 단어를 익혀요.'],
        ['READ', '모범 글 읽기', '뼈대가 살아 있는 글을 읽어요.'],
        ['COMPARE', '순서 바꿔 비교', '순서가 바뀌면 어떻게 달라지는지 봐요.'],
        ['FIND', '문장 역할 찾기', '문장마다 뼈대의 어느 칸인지 찾아요.'],
        ['BREAK', '해체·재조립', '글을 나눴다가 다시 맞춰요.'],
        ['BUILD', '구문 익히고 쓰기', '핵심 구문으로 내 글을 써요.', 'last'],
        ['CHECK', '스스로 점검', '체크리스트를 다 채우면 배지.'],
        ['NEXT', '다음 유닛', '다음 유닛이나 다지기로.']
      ], note: '높은 단계에는 ‘문장 해부’와 ‘실전 문항’ 걸음이 더 붙어요.' },
      { h: '아이에게 맞는 자리', break: true, kind: 'cards', items: [
        ['📝 레벨테스트', '어휘 15 · 구문 15 · 논법 10문항에 쓰기 1문항. 결과로 시작 권을 추천해요. 아이가 다시 볼 수도 있어요.'],
        ['🔀 적응형 진도', '잘 풀면 다음 유닛을 건너뛰고, 어려워하면 가장 약한 걸음을 다시 다져요. 권 · 단계 이동은 선생님이 정해요.'],
        ['📱 어디서나 이어서', '학원 태블릿에서 하던 유닛을 휴대폰 · PC에서 이름과 비밀번호로 열면 같은 진도로 이어져요.']
      ] },
      { h: '아이 글이 선생님께 가는 길', lead: '유닛을 끝내면 기록이 학원으로 가고, 선생님 평가가 아이 앱과 월간 리포트에 실려요.', kind: 'flow', items: [
        ['✍️', 'BUILD', '내 글 쓰기', '배운 구문으로 뼈대에 맞춰 글을 써요.'],
        ['✅', 'CHECK', '스스로 점검', '체크리스트를 채우면 배지를 받아요.'],
        ['⭐', '선생님', '세 가지 평가', '논법 순서 · 구문 공식 · 문법·철자에 별점과 코멘트.'],
        ['📋', '매달', '월간 리포트', '공개한 평가가 아이 앱과 학부모 월간 리포트에 실려요.', 'main']
      ] },
      { h: '가정에서 한 가지만', kind: 'home', items: [
        ['뼈대 묻기', '이번 권의 논법을 아이에게 설명해 달라고 해 주세요.', '이 글은 어떤 순서로 썼어?'],
        ['우리말로 먼저', '식탁에서 주장 하나와 이유 둘을 우리말로 말해 보는 놀이가 좋아요.', '왜 그렇게 생각해? 이유 두 개!'],
        ['아이 글 소리 내어', '아이가 쓴 영어 글을 읽어 달라고 하고, 생각을 먼저 칭찬해 주세요.', '네 생각이 잘 보인다!']
      ] }
    ]
  },
  {
    id: 'atelier', name: 'Text Atelier', icon: '📖', acad: U, who: '중등 ~ 고등',
    one: '본문 완전학습 — 교과서 · 모의고사 지문을 만남부터 탐구까지',
    app: 'https://atelier.unique-home.pages.dev/',
    sub: '유니크영어 본문 완전학습 · 학부모 안내',
    h1: '외우는 본문이 아니라,<br>내 것이 되는 본문.',
    p: '교과서 본문과 모의고사 지문을 한 편씩 여러 방향으로 만나 숙달합니다. 같은 문장을 되풀이해 베끼는 대신 듣고 · 나누고 · 복원하고 · 응용합니다.',
    keys: [
      ['지문을 한 사람처럼', '지문마다 ‘얼굴’(한 줄 정체)이 있어요. 비슷한 본문끼리 헷갈리지 않게 구별해요.'],
      ['나에게 맞춘 열차', '듣기 · 읽기 · 말하기 · 쓰기 · 어휘 · 문법 진단에 따라 학습 칸이 붙거나 빠져요.'],
      ['시험 날짜에 맞춰', '학교 시험 범위와 날짜를 넣으면 남은 날로 오늘 몫을 나눠 줘요.']
    ],
    secs: [
      { h: '학습 열차 — 기본 칸 일곱', lead: '모든 지문은 이 일곱 칸을 지나요. 점수보다 ‘처음 내 해석’과 ‘다시 꺼낸 원문’이 기록으로 남아요.', kind: 'ladder', cols: 7, items: [
        ['1', '만남', '글의 분위기와 소리를 처음 만나요. 모르는 단어는 표시만.'],
        ['2', '이해', '문장마다 내 말로 먼저 해석하고 모범 해석과 비교해요.'],
        ['3', '발화', '의미 단위로 듣고 끊어 읽기를 표시하며 소리 내어 읽어요.'],
        ['4', '관찰·복원', '글자를 눈에 담고 빈칸을 채워요. 쉬운 말부터 전체로.'],
        ['5', '내면화', '한국어 흐름만 보고 영어 원문을 온전히 옮겨 내요.'],
        ['6', '응답·생성', '근거 문장을 고르고, 익힌 문형으로 새 문장을 만들어요.'],
        ['7', '탐구', '어원 · 다른 언어 · 역사 속 쓰임으로 단어의 길을 따라가요.', 'last']
      ] },
      { h: '아이에게 맞춰 붙는 칸', lead: '진단 결과와 지문 종류에 따라 열차에 칸이 더해져요.', kind: 'terms', items: [
        ['어휘 칸', '본문 전에 핵심어 뜻을 문맥으로'], ['문법 칸', '핵심 문형을 분해하고 새 문장에 적용'],
        ['받아쓰기 칸', '의미 단위를 듣고 그대로 받아쓰기'], ['문장 조립 칸', '조각을 순서대로 맞춰 문장 조립'],
        ['구조화', '섞인 문단을 흐름대로 놓기'], ['지문 판별', '섞인 문장이 어느 지문 것인지 고르기'],
        ['실전 문항', '모의고사 원래 문제를 먼저 풀기'], ['내신 변형', '학교 시험처럼 바꾼 문제 · 서술형'],
        ['요약 쓰기', '글 전체를 영어 두세 문장으로']
      ] },
      { h: '텍스트 크래프트 — 본문 단련 10단계', break: true, lead: '만남을 마친 본문은 워크북처럼 열 단계를 지나, 마지막에는 한국어만 보고 원문을 그대로 꺼내요.', kind: 'ladder', cols: 5, items: [
        ['1', '지문 읽기', '영문과 해석을 나란히, 소리와 함께'], ['2', '우리말 빈칸', '영문을 보고 해석 빈칸 채우기'], ['3', '영문 빈칸', '해석을 보고 영문 빈칸 채우기'],
        ['4', '해석 쓰기', '우리말로 옮기고 모범 해석과 비교'], ['5', '동사형', '괄호 속 동사를 알맞은 꼴로'], ['6', '어법·어휘', '둘 중 맞는 말 고르기'],
        ['7', '고쳐 쓰기', '어색한 곳을 찾아 바르게'], ['8', '순서 배열', '단어를 배열해 문장 짓기'], ['9', '문단 배열', '섞인 글을 원래 순서로'],
        ['10', '영작', '제시어로 우리말을 영어로', 'last']
      ], note: '마무리: <b>원문 쓰기</b>(한 문장씩 원문 그대로) · <b>문단 복원</b>(한국어 문단을 영어 원문으로 통째로).' },
      { h: '시험까지 가는 길', lead: '선생님이 학교 시험 범위로 세트를 만들어 학년 · 학생에게 배정해요.', kind: 'flow', items: [
        ['📚', '시험 범위', '학원 세트', '배정된 범위의 지문만 아이 서가에 보여요.'],
        ['🗓', '시험일까지', '오늘 몫', '남은 칸을 남은 날로 나눠 오늘 할 몫을 표시해요.'],
        ['🔁', '1·3·7·14·30일', '복습 열차', '옮겨 쓴 문장이 간격을 두고 지문을 섞어 돌아와요.'],
        ['🎯', '시험 전날', '총복습', '지문 판별과 실전 문항 다시 풀기로 마무리해요.', 'main']
      ] },
      { h: '가정에서 한 가지만', kind: 'home', items: [
        ['지문의 얼굴 묻기', '이번 본문이 무슨 이야기인지 한 줄로 말해 달라고 해 주세요.', '이 글은 한 줄로 무슨 얘기야?'],
        ['소리 내어 읽기 듣기', '끊어 읽기를 표시하며 읽는 연습을 해요. 들어 주시는 것만으로 충분해요.', '한 문단만 읽어 줄래?'],
        ['시험 범위 알려 주기', '학교에서 받은 범위와 날짜를 선생님께 전해 주시면 세트에 바로 반영해요.', '시험 범위 나왔어?']
      ] }
    ]
  },
  {
    id: 'ttr', name: '또렷', icon: '🧩', acad: U + ' · ' + M, who: '초등 ~ 중등',
    one: '생각체력 훈련 — 집중 · 기억 · 속도 · 계획을 짧은 게임으로',
    app: 'https://ttr.unique-home.pages.dev/',
    sub: '생각체력 훈련 · 학부모 안내',
    h1: '공부를 받쳐 주는 ‘생각체력’,<br>짧은 게임으로 단련합니다.',
    p: '집중 · 기억 · 속도 · 계획 같은 아홉 가지 힘을 영어 단어와 문장이 들어간 게임 27개로 훈련해요. 선생님이 수업 중에 10분이나 20분을 열어 줄 때만 할 수 있어요.',
    keys: [
      ['짧고 굵게', '선생님이 연 10분 · 20분 동안만. 시간이 끝나면 하던 게임만 마치고 닫혀요.'],
      ['9편 27게임', '한 편에 게임 세 개, 게임마다 1~10단계. 합계 90단계가 ‘나의 생각체력’이에요.'],
      ['영어와 함께', '게임 속 재료가 영어 단어 · 문장이라 생각체력과 영어를 같이 써요.']
    ],
    secs: [
      { h: '아홉 가지 생각체력', lead: '1편부터 9편까지, 편마다 기르는 힘이 달라요.', kind: 'cards', items: [
        ['1편 · 조절', '끌림은 참고, 규칙은 바꾸는 힘'], ['2편 · 기억', '담아 두고 새로 고치는 힘'], ['3편 · 집중', '필요한 것만 끝까지 보는 힘'],
        ['4편 · 공간', '자리와 모양을 그리는 힘'], ['5편 · 속도', '빠르고 정확하게 판단하는 힘'], ['6편 · 계획', '순서와 방법을 먼저 세우는 힘'],
        ['7편 · 추론', '규칙과 관계를 찾는 힘'], ['8편 · 인출', '아는 단어를 꺼내는 힘'], ['9편 · 메타', '내가 아는지 아는 힘']
      ] },
      { h: '이렇게 진행돼요', kind: 'flow', items: [
        ['⏱', '수업 중', '선생님이 열기', '10분 · 20분 동안 열고 그날 할 게임을 골라요.'],
        ['🩺', '처음 · 다시', '0편 진단', '1~9편에서 하나씩 고른 측정판으로 아홉 영역을 재요.'],
        ['🎮', '매 시간', '편별 훈련', '게임마다 1~10단계. 한 판마다 기록이 학원으로 가요.'],
        ['🗺', '언제든', '트레이닝 지도', '편마다 오른 단계와 합계(90단계)를 보여 줘요.', 'main']
      ] },
      { h: '게임 맛보기', break: true, lead: '27개 가운데 몇 가지예요. 모두 1~2분 안에 끝나는 짧은 판이에요.', kind: 'terms', items: [
        ['색만 골라라', '단어가 아니라 글자의 색을 골라요 (조절)'], ['문장 순서 기억', '잠깐 보인 영어 문장을 순서대로 (기억)'],
        ['놓치지 마', '단어마다 누르되 동물이 나오면 참기 (집중)'], ['돌아간 글자', '그대로인지 거울처럼 뒤집혔는지 (공간)'],
        ['참/거짓 빠른 판단', '짧은 영어 문장이 사실인지 (속도)'], ['문장 탑', '단어 블록을 최소한으로 옮겨 쌓기 (계획)']
      ] },
      { h: '선생님이 보는 것', lead: '선생님 화면에서 반 전체와 학생별 결과를 보고, 진단 결과로 아이에게 맞는 편을 골라 엽니다.', kind: 'cards', items: [
        ['🩺 진단 결과', '아홉 영역 막대로, 1판 · 2판을 시기별로 비교해요.'],
        ['👥 반 전체 피드백', '반이 함께 어려워한 게임과 잘한 게임을 봐요.'],
        ['🧒 학생별 결과', '게임별 단계와 최근 기록으로 다음에 열 게임을 정해요.']
      ] },
      { h: '가정에서 한 가지만', kind: 'home', items: [
        ['오늘 쓴 힘 묻기', '어떤 게임이었는지보다 어떤 힘을 썼는지 물어봐 주세요.', '오늘은 어떤 힘을 썼어?'],
        ['잘 자고 잘 쉬기', '생각체력은 잠과 쉬는 시간에 가장 크게 자라요.', '오늘은 일찍 자 볼까?'],
        ['비교하지 않기', '단계는 아이 자신의 어제와만 비교해요.', '지난번보다 한 단계 올랐네!']
      ] }
    ]
  },
  {
    id: 'math', name: '수학다짐', icon: '🧮', acad: M, who: '7세 ~ 중3',
    one: '연산 · 문장제 트레이닝 — 정확하고 빠른 계산, 문장 속 식 찾기',
    app: 'https://math.unique-home.pages.dev/',
    sub: '연산 · 문장제 트레이닝 · 학부모 안내',
    h1: '정확하고 빠른 계산,<br>문장 속에서 식을 찾는 힘을 매일 다집니다.',
    p: '7세부터 중3까지 열 개 레벨. 교육과정 순서대로 연산 사다리를 오르고, 같은 계산을 문장제 다섯 단계로 바꿔 풀어요.',
    keys: [
      ['정확도 + 속도', '최근 5문제 중 4문제 이상 맞히고 목표 시간 안이면 ★ 숙달, 다음 단계로.'],
      ['두 트랙', 'A 연산 사다리와 B 문장제 트랙. 식은 같아도 문장이 점점 어려워져요.'],
      ['종이와 연결', '인쇄 학습지의 QR로 정답을 확인하고, 앱에서 자동 채점해요.']
    ],
    secs: [
      { h: '열 개 레벨', lead: '학년이 아니라 실력에 맞는 레벨에서 시작해요. 레벨마다 연산 주제가 순서대로 놓여 있어요.', kind: 'track', items: [
        ['L0', '7세'], ['L1', '초1'], ['L2', '초2'], ['L3', '초3'], ['L4', '초4'], ['L5', '초5'], ['L6', '초6'], ['L7', '중1'], ['L8', '중2'], ['L9', '중3']
      ] },
      { h: 'B · 문장제 다섯 단계', lead: '식은 그대로 두고 문장만 어려워져요. 단계마다 5문제 중 4문제 이상 + 목표 시간 안 → ★ 숙달.', kind: 'ladder', items: [
        ['1', '짧은 문장', '필요한 숫자만 있는 짧은 문제'], ['2', '긴 문장', '읽을 거리가 늘어난 문제'], ['3', '방해 숫자', '쓰지 않는 숫자가 섞인 문제'],
        ['4', '두 단계', '계산을 두 번 이어 하는 문제'], ['5', '거꾸로', '결과에서 처음 수를 찾는 문제', 'last']
      ] },
      { h: '앱에서 하는 세 가지', break: true, kind: 'cards', items: [
        ['🎯 오늘의 미션', '내 레벨의 연산 10문제 + 문장제 3문제.'],
        ['∞ 무한 풀기', '최근 5문제 중 4문제 정답 + 목표 시간 안이면 다음 단계로, 3번 연속 틀리면 한 단계 내려가요.'],
        ['📄 학습지 채점', '종이 학습지 No.를 고르고 쓴 답을 넣으면 자동 채점 · 틀린 번호 표시. 시간은 재지 않아요.']
      ] },
      { h: '기록과 선생님', lead: '학원 태블릿에서 로그인하면 기록이 전용 서버에 모여, 어느 태블릿에서 열어도 이어집니다.', kind: 'flow', items: [
        ['✏️', '매일', '풀기', '문제를 풀면 10초마다 모아서 저장해요.'],
        ['⭐', '숙달', '★ 표시', '정확도와 시간 기준을 넘은 주제 · 단계에 별이 켜져요.'],
        ['📊', '선생님', '기록 보기', '레벨 · 푼 문제 · 정확도 · ★ · 학습지 · 공부한 날.'],
        ['🔍', '자세히', '단원별 분석', '단원별 정확도와 정답 평균 시간 · 목표 시간을 봐요.', 'main']
      ] },
      { h: '가정에서 한 가지만', kind: 'home', items: [
        ['학습지 QR', '집에서 푼 학습지는 QR로 정답을 바로 확인할 수 있어요.', '다 풀었으면 QR로 맞춰 볼까?'],
        ['틀린 번호만 다시', '전부 다시가 아니라 틀린 번호만 한 번 더 풀게 해 주세요.', '틀린 두 문제만 다시 해 보자'],
        ['빠르기보다 정확하게', '속도는 정확해지면 따라와요. 서두르라는 말은 아껴 주세요.', '천천히, 맞게!']
      ] }
    ]
  },
  {
    id: 'toeic', name: 'TOEIC Step Up', icon: '🌱', acad: U, who: '초1 ~ 고등',
    one: '초등부터 토익 — 씨앗에서 숲까지 · 토익 공식 100 · 미니 모의고사',
    app: 'https://toeic-stepup.pages.dev/',
    sub: '초등부터 시작하는 토익 · 학부모 안내',
    h1: '토익 형식을 일찍, 쉽게 만나<br>‘처음 보는 시험’이 아니게 합니다.',
    p: '토익 문제 형식(Part 1 · 2 · 3 · 5 · 7)을 나이에 맞는 쉬운 내용으로 먼저 만나요. 씨앗부터 숲까지 네 단계를 지나 토익 공식 100과 미니 모의고사로 이어집니다.',
    keys: [
      ['나이에 맞는 단계', '초등은 그림 단어와 사진 묘사부터, 고등은 실전 형식 그대로.'],
      ['공식으로 익히기', '자주 나오는 자리 · 유형 100개를 규칙 → 시범 → 변형 문제로 숙달해요.'],
      ['실전 감각 확인', '미니 모의고사로 예상 점수와 약한 유형을 알아봐요.']
    ],
    secs: [
      { h: '네 단계', lead: '단계마다 연습 문항이 각 100개씩 있어요. 듣기는 미국 · 영국 · 호주 · 캐나다 억양의 녹음으로 들어요.', kind: 'track', items: [
        ['🌱', '씨앗', '초1~3 · 그림 단어 · 사진 묘사'], ['🌿', '새싹', '초4~6 · 질문-응답 · 문장 빈칸 기초'],
        ['🌳', '나무', '중학생 · 짧은 대화 · 품사·시제 · 안내문'], ['🌲', '숲', '고등학생~ · 실전 형식 그대로']
      ] },
      { h: '여섯 가지 연습', kind: 'terms', items: [
        ['🃏 토익 단어', '어휘 · 듣고 · 보고 · 뜻 고르기'], ['📷 사진 묘사', 'Part 1 · 그림을 보고 맞는 문장 고르기'],
        ['💬 질문-응답', 'Part 2 · 질문을 듣고 알맞은 대답 고르기'], ['🎧 짧은 대화', 'Part 3 · 대화를 듣고 질문에 답하기'],
        ['✏️ 문장 빈칸', 'Part 5 · 빈칸에 들어갈 말 고르기'], ['📄 안내문 읽기', 'Part 7 · 짧은 글 읽고 답하기']
      ] },
      { h: '토익 공식 100', break: true, lead: '토익에 자주 나오는 자리와 유형 100개를 T1급부터 T13급까지 차례로 익혀요.', kind: 'ladder', cols: 4, items: [
        ['1', '규칙', '공식 하나를 쉬운 말로 설명해요.'], ['2', '시범', '실제 문장에서 공식이 쓰이는 모습을 봐요.'],
        ['3', '변형 20문항', '같은 공식을 여러 모양으로 풀어요.'], ['4', '숙달 판정', '기준을 넘으면 다음 공식으로.', 'last']
      ], note: '예) T1급 품사 자리 · 수동태 · 전치사/접속사 → T9급 Part 2 질문 유형 → T12급 Part 7 독해 유형.' },
      { h: '미니 모의고사', lead: '실제 시험의 1/4 분량이에요. 회차가 늘어나고 있어요.', kind: 'flow', items: [
        ['📝', '약 35분', 'LC 25 + RC 25', '실전 순서와 시간 그대로 풀어요.'],
        ['📊', '결과', '예상 점수 · CEFR', '참고용 환산값이에요(±50점 오차).'],
        ['🔍', '분석 리뷰', 'Part별 · 유형별', '약한 유형을 짚고 맞는 공식 훈련으로 바로 연결해요.', 'main']
      ] },
      { h: '가정에서 한 가지만', kind: 'home', items: [
        ['토익 단어 일상에서', '공항 · 식당 · 사무실처럼 토익 장면의 단어를 생활에서 짚어 주세요.', '“ticket”이 뭐였지?'],
        ['점수보다 유형', '모의고사는 점수보다 ‘어떤 유형이 약한지’를 같이 봐 주세요.', '어떤 Part가 어려웠어?'],
        ['듣기는 소리 그대로', '들은 문장을 따라 말해 보게 하면 듣기가 빨리 늘어요.', '방금 문장 따라 해 볼래?']
      ] }
    ]
  }
];

const CSS = `:root{--navy:#1F2A5A;--sub:#3D4670;--mute:#5A6080;--gold:#B8892B;--sun:#F5B700;--cream:#FBF6EA;--line:#E1D6BC;--pink:#FBE3EA}
*{box-sizing:border-box}html,body{margin:0}
body{background:#EFECE5;font-family:'Noto Sans KR',-apple-system,'Malgun Gothic',sans-serif;color:var(--navy);word-break:keep-all;overflow-wrap:break-word;line-height:1.6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3,p{margin:0}a{color:inherit}
.paper{max-width:820px;margin:0 auto;background:#fff;padding:28px 28px 34px;display:flex;flex-direction:column;gap:26px}
@media(min-width:860px){.paper{margin:24px auto;border-radius:16px;box-shadow:0 2px 16px rgba(0,0,0,.08)}}
h2{font-size:19px;font-weight:900;display:flex;align-items:baseline;gap:10px}
h2 .no{font-size:13px;font-weight:900;color:#fff;background:var(--navy);border-radius:99px;padding:1px 9px;flex:none;position:relative;top:-2px}
.lead{color:var(--sub);font-size:14.5px;margin-top:4px}
.hero{background:var(--cream);border:1.5px solid var(--line);border-top:6px solid var(--navy);border-radius:14px;padding:22px 24px 22px;position:relative;overflow:hidden}
.brand{display:flex;align-items:center;gap:10px}
.badge{width:44px;height:44px;border-radius:22px;background:var(--navy);display:flex;align-items:center;justify-content:center;flex:none;font-size:22px}
.bn{display:block;font-family:'Noto Serif KR',serif;font-size:26px;font-weight:900;letter-spacing:.03em;line-height:1.2}
.brand small{display:block;color:var(--gold);font-weight:700;font-size:13px}
.hero h1{font-size:22px;font-weight:900;line-height:1.5;margin-top:14px}
.hero p{color:#4A5275;font-size:14px;margin-top:6px}
.hero .who{position:absolute;top:22px;right:24px;font-size:12.5px;font-weight:700;color:var(--sub);background:#fff;border:1.5px solid var(--line);border-radius:99px;padding:2px 12px}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.soft{background:var(--cream);border-radius:12px;padding:12px 14px;font-size:13.5px;color:var(--sub)}
.soft b{display:block;font-size:15px;color:var(--navy);margin-bottom:2px}
.ladder{display:grid;grid-template-columns:repeat(var(--c,5),1fr);gap:8px;margin-top:12px}
.step{border:1.5px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:2px;font-size:12.5px;color:var(--sub)}
.step i{font-style:normal;font-weight:900;color:var(--gold);font-size:13px}
.step b{font-size:14.5px;color:var(--navy)}
.step.last{border-color:var(--navy);background:#F5F7FC}
.note{margin-top:10px;font-size:13px;color:var(--sub);background:var(--cream);border-radius:10px;padding:8px 12px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px}
.card{border:1.5px solid var(--line);border-radius:12px;padding:12px 14px;font-size:13.5px;color:var(--sub)}
.card h3{font-size:15px;color:var(--navy);margin-bottom:4px}
.tracks{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:12px}
.tk{background:var(--cream);border-radius:10px;padding:8px 10px;font-size:12.5px;color:var(--sub);border-top:4px solid var(--navy)}
.tk b{display:block;font-size:14px;color:var(--navy)}
.track{position:relative;display:grid;grid-template-columns:repeat(var(--c,4),1fr);gap:6px;margin-top:14px}
.track::before{content:'';position:absolute;left:calc(50%/var(--c,4));right:calc(50%/var(--c,4));top:21px;height:6px;background:var(--navy);border-radius:3px}
.st{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px}
.st .dot{width:48px;height:48px;border-radius:24px;border:4px solid var(--navy);background:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900}
.st b{font-size:14px}.st span{font-size:12.5px;color:var(--sub);line-height:1.45}
.track.many .dot{width:40px;height:40px;font-size:13px;border-width:3px}.track.many::before{top:17px;height:5px}
.terms{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;margin-top:10px}
.terms div{display:grid;grid-template-columns:116px 1fr;gap:8px;padding:6px 0;border-bottom:1px solid #EDE3CB;font-size:13.5px;color:var(--sub)}
.terms b{color:var(--navy)}
.flow{display:grid;grid-template-columns:repeat(var(--c,4),1fr);gap:0;margin-top:14px;position:relative}
.flow::before{content:'';position:absolute;left:calc(50%/var(--c,4));right:calc(50%/var(--c,4));top:26px;height:4px;background:repeating-linear-gradient(90deg,var(--gold) 0 10px,transparent 10px 16px)}
.fs{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:0 6px}
.fs .ic{width:56px;height:56px;border-radius:28px;background:#fff;border:3px solid var(--navy);display:flex;align-items:center;justify-content:center;font-size:24px}
.fs .when{font-size:12px;font-weight:900;color:#fff;background:var(--navy);border-radius:99px;padding:1px 10px}
.fs b{font-size:14.5px}.fs span{font-size:12.5px;color:var(--sub);line-height:1.5}
.fs.main .ic{background:var(--sun)}
.pages{display:grid;grid-template-columns:repeat(var(--c,3),1fr);gap:10px;margin-top:12px}
.pv{border:1.5px solid var(--line);border-radius:10px;overflow:hidden;font-size:12.5px;color:var(--sub)}
.pv .top{background:var(--cream);color:var(--navy);border-bottom:3px solid var(--navy);font-weight:900;font-size:13px;padding:6px 12px}
.pv ul{margin:0;padding:8px 12px 10px 26px}
.home{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px}
.home .card{background:var(--pink);border-color:var(--pink);color:#3A1522}
.home .card h3{color:#5A1F33}
.home q{display:block;margin-top:6px;font-size:13px;color:#5A1F33;font-weight:700;quotes:'“' '”'}
.foot{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12.5px;color:var(--mute);border-top:1px solid var(--line);padding-top:12px}
.noprint{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:-6px}
.noprint button,.noprint a{font:inherit;font-weight:900;font-size:15px;border:0;border-radius:12px;padding:12px 22px;background:var(--sun);color:var(--navy);box-shadow:0 2px 10px rgba(0,0,0,.15);cursor:pointer;text-decoration:none}
.noprint a{background:#fff;border:1.5px solid var(--line);box-shadow:none}
.toplink{font-size:13px;font-weight:700;color:var(--sub);text-decoration:none;margin-bottom:-14px}
@media(max-width:640px){
  .paper{padding:16px 14px 28px;gap:22px}
  .hero{padding:18px 18px}.hero h1{font-size:19px}.hero .who{position:static;display:inline-block;margin-top:10px}
  .g3,.cards,.home,.pages{grid-template-columns:1fr}
  .ladder{grid-template-columns:1fr 1fr}.tracks{grid-template-columns:1fr 1fr}
  .terms{grid-template-columns:1fr}.terms div{grid-template-columns:120px 1fr}
  .track{grid-template-columns:1fr;gap:10px}
  .track::before{left:21px;right:auto;top:10px;bottom:10px;width:6px;height:auto}
  .track.many{grid-template-columns:1fr 1fr}.track.many::before{display:none}.track.many .st .dot{grid-row:auto}
  .st{display:grid;grid-template-columns:48px 1fr;column-gap:10px;text-align:left;align-items:center}
  .st .dot{grid-row:span 2}
  .flow{grid-template-columns:1fr;gap:14px}
  .flow::before{left:26px;right:auto;top:10px;bottom:10px;width:4px;height:auto;background:repeating-linear-gradient(180deg,var(--gold) 0 10px,transparent 10px 16px)}
  .fs{display:grid;grid-template-columns:56px 1fr;column-gap:12px;row-gap:2px;text-align:left;align-items:start;padding:0}
  .fs .ic{grid-row:span 3}.fs .when{justify-self:start}.fs span{grid-column:2}
}
@page{size:A4;margin:11mm 12mm}
@media print{
  body{background:#fff}
  .paper{max-width:none;margin:0;padding:0;gap:14px;box-shadow:none;border-radius:0}
  .card{padding:10px 12px}.flow{margin-top:10px}.home,.pages,.cards{margin-top:8px}
  .noprint,.toplink{display:none}
  .p2start{break-before:page;page-break-before:always}
  .lead{font-size:13.5px}
}`;

const HEAD = (title, desc) => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&family=Noto+Serif+KR:wght@700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="guide.css"></head><body>`;

function block(s) {
  const I = s.items || [];
  switch (s.kind) {
    case 'ladder': return `<div class="ladder" style="--c:${s.cols || I.length}">${I.map(x => `<div class="step${x[3] ? ' last' : ''}"><i>${esc(x[0])}</i><b>${esc(x[1])}</b>${esc(x[2])}</div>`).join('')}</div>`;
    case 'cards': return `<div class="cards">${I.map(x => `<div class="card"><h3>${esc(x[0])}</h3>${esc(x[1])}</div>`).join('')}</div>`;
    case 'tracks': return `<div class="tracks">${I.map(x => `<div class="tk"><b>${esc(x[0])}</b>${esc(x[1])}</div>`).join('')}</div>`;
    case 'track': {
      const many = I.length > 6;
      return `<div class="track${many ? ' many' : ''}" style="--c:${I.length}">${I.map(x => `<div class="st"><div class="dot">${esc(x[0])}</div><b>${esc(x[1])}</b>${x[2] ? `<span>${esc(x[2])}</span>` : ''}</div>`).join('')}</div>`;
    }
    case 'terms': return `<div class="terms">${I.map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>`;
    case 'flow': return `<div class="flow" style="--c:${I.length}">${I.map(x => `<div class="fs${x[4] ? ' main' : ''}"><div class="ic">${x[0]}</div><span class="when">${esc(x[1])}</span><b>${esc(x[2])}</b><span>${esc(x[3])}</span></div>`).join('')}</div>`;
    case 'pages': return `<div class="pages" style="--c:${I.length}">${I.map(x => `<div class="pv"><div class="top">${esc(x[0])}</div><ul>${x[1].map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('')}</div>`;
    case 'home': return `<div class="home">${I.map(x => `<div class="card"><h3>${esc(x[0])}</h3>${esc(x[1])}<q>${esc(x[2])}</q></div>`).join('')}</div>`;
  }
  return '';
}

function page(A) {
  const secs = A.secs.map((s, i) => `<section${s.break ? ' class="p2start"' : ''}>
    <h2><span class="no">${i + 1}</span>${esc(s.h)}</h2>${s.lead ? `<p class="lead">${esc(s.lead)}</p>` : ''}
    ${block(s)}${s.note ? `<p class="note">${s.note}</p>` : ''}</section>`).join('\n');
  return HEAD(`${A.name} 학부모 안내 — ${A.acad}`, A.one) + `
<main class="paper">
  <a class="toplink" href="./">← 학습 앱 안내 모음</a>
  <header class="hero">
    <div class="brand"><span class="badge" aria-hidden="true">${A.icon}</span><span><b class="bn">${esc(A.name)}</b><small>${esc(A.sub)}</small></span></div>
    <span class="who">${esc(A.who)}</span>
    <h1>${A.h1}</h1>
    <p>${esc(A.p)}</p>
  </header>
  <section class="g3">${A.keys.map(k => `<div class="soft"><b>${esc(k[0])}</b>${esc(k[1])}</div>`).join('')}</section>
${secs}
  <footer class="foot"><span>${esc(A.acad)} · ${esc(A.name)}</span><span>궁금한 점은 담임 선생님께 편하게 물어봐 주세요.</span></footer>
  <div class="noprint"><button onclick="window.print()">🖨️ 인쇄하기 (A4 두 쪽)</button><a href="./">다른 앱 안내 보기</a></div>
</main></body></html>`;
}

function hub() {
  const groups = [[U, APPS.filter(a => a.acad.includes(U))], [M, APPS.filter(a => a.acad.includes(M))]];
  return HEAD('학습 앱 학부모 안내 모음 — 유니크영어 · 엠베스트SE유곡', '아이가 학원에서 쓰는 학습 앱을 학부모님께 소개합니다.') + `
<main class="paper">
  <header class="hero">
    <div class="brand"><span class="badge" aria-hidden="true">📚</span><span><b class="bn">학습 앱 안내</b><small>유니크영어학원 · 엠베스트SE유곡학원 · 학부모 안내 모음</small></span></div>
    <h1>아이가 학원에서 쓰는 학습 앱,<br>무엇을 어떻게 배우는지 알려 드려요.</h1>
    <p>앱마다 휴대폰에서 읽기 좋고, 인쇄하면 A4 두 쪽이 되는 안내문이 있어요. 궁금한 앱을 눌러 보세요.</p>
  </header>
${groups.map(([g, L]) => `  <section><h2>${esc(g)}</h2><div class="cards">${L.map(a => `<a class="card" style="text-decoration:none" href="${a.ext || a.id + '.html'}"><h3>${a.icon} ${esc(a.name)}</h3>${esc(a.one)}<br><small style="color:var(--gold);font-weight:700">${esc(a.who)}</small></a>`).join('')}</div></section>`).join('\n')}
  <footer class="foot"><span>유니크영어학원 · 엠베스트SE유곡학원</span><span>궁금한 점은 담임 선생님께 편하게 물어봐 주세요.</span></footer>
</main></body></html>`;
}

export function buildGuides(ROOT, OUT) {
  const D = path.join(OUT, 'guide');
  fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(path.join(D, 'guide.css'), CSS);
  APPS.filter(a => !a.ext).forEach(a => fs.writeFileSync(path.join(D, a.id + '.html'), page(a)));
  fs.writeFileSync(path.join(D, 'index.html'), hub());
  return APPS.length;
}
