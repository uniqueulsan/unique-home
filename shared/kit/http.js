// 공용 도우미 — 응답·로그인 막기 (2026-12-07 공통 기능 모듈화, shared/kit/README.md)

export const JSON_TYPE = 'application/json; charset=utf-8';

/** JSON 응답. headers 는 앱마다 다른 머리말(CORS·캐시)을 그대로 넘김 */
export const jsonResponse = (data, status = 200, headers = { 'Content-Type': JSON_TYPE, 'Cache-Control': 'no-store' }) =>
  new Response(JSON.stringify(data), { status: status || 200, headers });

/** 요청한 곳의 IP (없으면 'x') */
export const clientIp = (req) => req.headers.get('cf-connecting-ip') || 'x';

/**
 * 로그인 실패가 많은 IP 인지 — 표 <table>(ip, n, until) 에서 아직 막힘 시간 안이고 n >= max 이면 true
 * 앱마다 표 이름·횟수가 다름 (grammargym gg_login_fail 5 · mathdajim login_fail 5 · ttoryeot ttr_login_fail 6)
 */
export async function loginBlocked(env, ip, table, max) {
  if (!/^\w+$/.test(table)) throw new Error('bad table');
  const F = await env.DB.prepare(`SELECT n FROM ${table} WHERE ip=? AND until>?`).bind(ip, Date.now()).first();
  return !!(F && F.n >= max);
}
