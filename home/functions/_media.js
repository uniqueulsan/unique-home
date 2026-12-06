// 2026-12-06 홈페이지 그림(awards·certs·growth)은 R2 창고 unique-media 의 home/… 에 둠 (media/README.md)
// 저장소(정적 파일)에 있으면 그것을, 없으면 R2 에서 — 주소(https://unique-home.pages.dev/certs/…)는 예전과 같음 (앱스 스크립트·상장 화면이 그대로 씀)
const MEDIA = 'https://unique-media.uniqueulsan.workers.dev/home';
const IMG = /\.(png|jpe?g|webp|gif|svg)$/i;
export async function fromR2(ctx, noCache) {
  const { request, next } = ctx;
  const u = new URL(request.url);
  if (!IMG.test(u.pathname) || (request.method !== 'GET' && request.method !== 'HEAD')) return next();
  const local = await next();
  if (local.ok && !(local.headers.get('content-type') || '').includes('text/html')) return local;  // 없는 파일이면 Pages 가 첫 화면(html)을 줌
  const h = {}; const rg = request.headers.get('range'); if (rg) h.range = rg;
  const r = await fetch(MEDIA + u.pathname, { method: request.method, headers: h, cf: { cacheEverything: true, cacheTtl: noCache ? 60 : 86400 } });
  if (!r.ok && r.status !== 206 && r.status !== 304) return new Response('없는 그림이에요.', { status: 404, headers: { 'access-control-allow-origin': '*' } });
  const out = new Response(r.body, r);
  out.headers.set('access-control-allow-origin', '*');
  if (noCache) out.headers.set('cache-control', 'no-cache');
  return out;
}
