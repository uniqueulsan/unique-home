// 공용 도우미 — 암호·무작위 (2026-12-07 공통 기능 모듈화, shared/kit/README.md)
// Cloudflare Worker·Pages Functions·Node 18+ 어디서나 (crypto.subtle · btoa/atob 사용)
const enc = new TextEncoder();

/** 글자 → SHA-256 16진수 64자 (비밀번호·PIN 해시) */
export const sha256Hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** 바이트 → 16진수 */
export const bytesHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** 바이트 → base64url (= 없음) */
export const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** base64url → 바이트 (= 없어도 됨) */
export const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

/** HMAC-SHA256(비밀, 글) → base64url — 로그인 표·링크 서명 */
export async function hmacB64u(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

/** 무작위 16진수 (n 바이트 → 2n 글자). prefix 를 앞에 붙일 수 있음 */
export const randHex = (n, prefix = '') => prefix + [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
