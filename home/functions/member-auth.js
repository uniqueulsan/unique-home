// 2026-11-24 학원 앱 로그인 → 1회용 열쇠(sso) 확인 → 30일 열람 표시 → 원래 글로 돌아감
import { sign } from './_auth.js';
const EXEC = 'https://script.google.com/macros/s/AKfycbwAZUz-koxg_uNgPNcgIeimVZpBRjVb7-ESwdypwpcHITQ5E86REBIUh2XO1qmyBM9H/exec';
const DAYS = 30;
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  let next = u.searchParams.get('next') || '';
  if (!/^[a-z0-9-]{1,80}\.html$/.test(next)) next = '';
  const back = (q) => Response.redirect(new URL('/' + next + q, u.origin).toString(), 302);
  const t = u.searchParams.get('sso') || '';
  if (!/^[a-f0-9]{32}$/.test(t) || !env.MEMBER_SECRET) return back('#member-fail');
  let j = {};
  try { const r = await fetch(EXEC + '?api=ssoCheck&ticket=' + t, { redirect: 'follow' }); j = await r.json(); } catch (e) { return back('#member-fail'); }
  if (!j || !j.ok || (j.role !== 'student' && j.role !== 'parent')) return back('#member-fail');
  const tok = await sign({ r: j.role, i: String(j['통합ID'] || ''), e: Date.now() + DAYS * 864e5 }, env.MEMBER_SECRET);
  return new Response(null, { status: 302, headers: {
    Location: '/' + next,
    'Set-Cookie': `um=${tok}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`,
    'Cache-Control': 'no-store' } });
}
