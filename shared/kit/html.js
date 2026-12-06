// 공용 도우미 — 글자를 HTML 에 안전하게 넣기 (2026-12-07 공통 기능 모듈화, shared/kit/README.md)

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** HTML 글·속성 안에 넣을 글자 (null·undefined → '') */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c]);
