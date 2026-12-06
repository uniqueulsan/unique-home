// 2026-11-24 이 기기에서 회원 글 열람 표시 지우기
export async function onRequestGet({ request }) {
  const back = new URL(request.url).searchParams.get('next') || '';
  return new Response(null, { status: 302, headers: { Location: '/' + (/^[a-z0-9-]{1,80}\.html$/.test(back) ? back : ''), 'Set-Cookie': 'um=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax', 'Cache-Control': 'no-store' } });
}
