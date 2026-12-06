// build.mjs · sync-blog.mjs 가 함께 쓰는 도우미
export const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();

// 블로그 제목의 머리표(◀수업▶, ⭐️신입⭐️, [유니크영어학원])와 검색용 꼬리말(-유니크영어학원, ,울산영어학원)을 떼고 읽기 쉬운 제목으로
export function cleanTitle(t) {
  const orig = decode(t);
  let s = orig
    .replace(/◀+[^▶]*▶+/g, ' ')
    .replace(/⭐️?신입생?⭐️?/g, ' ')
    .replace(/^\s*\((학생용|학부모용)\)\s*/, '')
    .replace(/\s+/g, ' ').trim();
  // 앞머리 [유니크영어학원, …] 처럼 학원 이름만 든 대괄호
  const nb = s.replace(/^(\s*\[[^\]]*(유니크|울산)[^\]]*\]\s*[:：]?\s*)+/, '').replace(/^[,\s]+/, '').trim();
  if (nb.length >= 6 && !/^(울산|유니크)[^ ]*$/.test(nb)) s = nb; else s = s.replace(/^\[([^\]]*)\].*$/, '$1');
  // "울산 유니크영어학원, 유니크영어2관학원(3) : 본제목" → "본제목"
  const pre = s.replace(/^(울산\s*)?(중구\s*)?(유곡동\s*)?(유니크\s*영어|유니크 영어)[^:：]{0,40}[:：]\s*/, '');
  if (pre !== s && pre.length >= 6) s = pre;
  // 끝에 붙은 검색용 꼬리말 (-유니크영어학원, ,울산영어학원, | 울산 유니크영어학원 …) 반복 제거
  const TAIL = /[\s,\-|/:–—(]*(울산\s*유곡동\s*영어학원|울산\s*유곡동|울산\s*유니크\s*영어\s*학원|울산\s*영어\s*학원|울산\s*초등\s*영어|울산\s*영어|유니크\s*영어\s*2관\s*학원|유니크\s*영어\s*학원|유니크\s*영어|Unique English in Ulsan, Korea\.?|Unique|TOEFL\s*대비|유니크영어 학원|대처의 자세)[\s,)]*$/i;
  for (let i = 0; i < 6; i++) { const n = s.replace(TAIL, '').trim(); if (n === s || n.length < 6) break; s = n; }
  s = s.replace(/^[:：\-\s]+/, '').replace(/[\s,:\-|/]+$/, '').trim();
  return s.length >= 4 ? s : orig;
}

export const norm = s => cleanTitle(s).toLowerCase().replace(/[\s"'“”‘’.,!?·:;()\[\]{}<>~\-–—_/|+]/g, '');

export function classify(rules, title, blogCategory) {
  const t = decode(title), c = String(blogCategory || '');
  for (const r of rules) if ((r.title || []).some(w => new RegExp(w, 'i').test(t))) return r.cat;          // 1순위: 제목 머리표
  for (const r of rules) if (c && (r.blogCategory || []).some(w => c.includes(w))) return r.cat;           // 2순위: 블로그 카테고리
  return 'etc';
}
