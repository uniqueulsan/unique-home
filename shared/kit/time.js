// 공용 도우미 — 한국 시간·날짜 (2026-12-07 공통 기능 모듈화, shared/kit/README.md)
// 날짜 글자는 늘 'YYYY-MM-DD'. Worker 의 시계는 UTC 라서 +9시간을 더해 씀.
const KST = 9 * 3600e3;

/** 지금 한국 시각을 담은 Date (getUTC… 로 읽으면 한국 시각) */
export const kstNow = () => new Date(Date.now() + KST);

/** 밀리초 시각 → 한국 날짜 'YYYY-MM-DD' */
export const kstDate = (ms) => new Date(ms + KST).toISOString().slice(0, 10);

/** 지금 한국 'YYYY-MM-DD HH:mm' */
export const kstMinute = () => new Date(Date.now() + KST).toISOString().slice(0, 16).replace('T', ' ');

/** Date → 'YYYY-MM-DD' (UTC 기준 그대로 — kstNow() 와 함께 쓰면 한국 날짜) */
export const ymd = (d) => d.toISOString().slice(0, 10);

/** 오늘 한국 날짜 */
export const kstToday = () => ymd(kstNow());

/** 'YYYY-MM-DD' + n일 → 'YYYY-MM-DD' (달·해 넘김 포함) */
export function addDays(day, n) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
