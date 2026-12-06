// 유니크 기본 설정 (공개 판에 들어감 — 학생 이름 없음. 명단은 학원 저장소에서 강사 PIN으로 불러옴)
const WK5 = ['MON', 'TUE', 'WED', 'THU', 'FRI'], MWF = ['MON', 'WED', 'FRI'];
module.exports = {
  academy: '유니크영어학원', contact: '', api: 'https://script.google.com/macros/s/AKfycbwAZUz-koxg_uNgPNcgIeimVZpBRjVb7-ESwdypwpcHITQ5E86REBIUh2XO1qmyBM9H/exec',
  classes: {
    '2관 A반': { share: 15, periods: [{ days: WK5, start: '14:20', end: '15:20' }] },
    '2관 B반': { share: 15, periods: [{ days: WK5, start: '15:30', end: '16:30' }] },
    '1관 A반': { share: 15, periods: [{ to: '2026-10-18', days: WK5, start: '14:20', end: '15:20' }, { from: '2026-10-19', days: WK5, start: '14:10', end: '15:10' }] },
    '1관 B반': { share: 15, periods: [{ to: '2026-10-18', days: WK5, start: '15:30', end: '16:30' }, { from: '2026-10-19', days: WK5, start: '15:20', end: '16:20' }] },
    '1관 C반': { share: 20, periods: [{ days: MWF, start: '15:20', end: '16:50' }] },
    '1관 D반': { share: 15, periods: [{ days: MWF, start: '16:50', end: '18:50' }] },
    '1관 E반': { share: 15, periods: [{ days: MWF, start: '16:50', end: '18:50' }] },
    '2관 K반': { share: 15, periods: [{ days: ['TUE', 'THU'], start: '16:50', end: '18:20' }] }
  },
  roster: {}, rosterOnly: false,
  holidays: ['2026-09-24', '2026-09-25', '2026-10-05', '2026-10-09'],
  goal: { level: 300, deadline: '2027-02-28', minWeek: 150, maxWeek: 350, minPerSkill: 6.6, ptsPerSkill: 0.223, timeMode: 'grade', minByGrade: { K: 3.8, '1': 7.6, '2': 10.2, '3': 10.2 } },
  homeCap: { y: 20, m: 30, t: 40 }, bridge: { on: true, maxLevel: 200, doneRate: 0.8 }
};
