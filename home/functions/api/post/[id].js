// 2026-11-24 재원생·학부모 전용 글 본문 — 열람 표시(쿠키)가 맞을 때만 내려 줌. 본문 묶음(_members.js)은 build.mjs 가 만듦(공개 폴더에 없음)
import { verify, cookieOf } from '../../_auth.js';
import { BODIES } from '../../_members.js';
export async function onRequestGet({ request, env, params }) {
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' };
  const who = await verify(cookieOf(request, 'um'), env.MEMBER_SECRET);
  if (!who) return new Response(JSON.stringify({ ok: false, reason: 'login' }), { status: 401, headers: h });
  const html = BODIES[String(params.id || '')];
  if (!html) return new Response(JSON.stringify({ ok: false, reason: 'none' }), { status: 404, headers: h });
  return new Response(JSON.stringify({ ok: true, role: who.r, html }), { headers: h });
}
