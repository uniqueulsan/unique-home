// 2026-11-24 재원생·학부모 전용 글 열람 표시(쿠키 um) — HMAC-SHA256 서명. 비밀값 MEMBER_SECRET 은 Cloudflare Pages 비밀값(배포 때 없으면 자동 생성)
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function key(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function sign(obj, secret) {
  const body = b64u(enc.encode(JSON.stringify(obj)));
  const sig = await crypto.subtle.sign('HMAC', await key(secret), enc.encode(body));
  return body + '.' + b64u(sig);
}
export async function verify(token, secret) {
  if (!token || !secret || token.indexOf('.') < 0) return null;
  const [body, sig] = token.split('.');
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', await key(secret), fromB64u(sig), enc.encode(body)); } catch (e) { return null; }
  if (!ok) return null;
  try { const o = JSON.parse(new TextDecoder().decode(fromB64u(body))); return o && o.e > Date.now() ? o : null; } catch (e) { return null; }
}
export function cookieOf(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
