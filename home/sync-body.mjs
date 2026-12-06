// 네이버 블로그 글 본문 → home/src/body/<글번호>.html (홈페이지 안에서 글을 읽을 수 있게 옮겨 싣기)
// 실행: node home/sync-body.mjs            (새로 생긴 글만)
//       node home/sync-body.mjs --all      (전부 다시)
//       node home/sync-body.mjs --test 파일  (네이버 접속 없이, 저장해 둔 HTML 파일로 변환만 시험)
// - GitHub Actions(블로그 동기화) 안에서 돌아감. 필요한 패키지: cheerio (워크플로가 설치)
// - 결과는 '깨끗한 본문 조각'(p · h2 · img · blockquote · table · hr · a 만). build.mjs 가 post-<글번호>.html 로 감쌈
// - 본문을 못 가져온 글은 그대로 네이버로 링크 (홈페이지 카드는 예전처럼 동작)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const BODY = path.join(SRC, 'body');
const ALL = process.argv.includes('--all');
const ti = process.argv.indexOf('--test');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'Accept-Language': 'ko-KR,ko' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clean = s => String(s || '').replace(/[​‌‍﻿]/g, '').replace(/ /g, ' ');

/* 이미지 주소: 네이버 사진 서버는 ?type= 으로 크기를 고름 → 본문용 가로 966 으로 */
function imgSrc(el) {
  let u = el.attr('data-lazy-src') || el.attr('data-src') || el.attr('src') || '';
  if (!u || /^data:/.test(u) || /blank|spacer|static\.nid/i.test(u)) return '';
  if (u.startsWith('//')) u = 'https:' + u;
  u = u.replace(/^http:\/\//, 'https://');
  if (/pstatic\.net/.test(u)) u = u.replace(/\?type=[^&]*/, '') + '?type=w966';
  return u;
}

/* 글 한 덩어리(문단 안쪽) → 글자 + 링크 + 굵게만 남긴 HTML */
function inline($, node) {
  let out = '';
  $(node).contents().each((_, n) => {
    if (n.type === 'text') { out += esc(clean(n.data)); return; }
    if (n.type !== 'tag') return;
    const t = n.name.toLowerCase();
    if (t === 'br') { out += '<br>'; return; }
    if (t === 'script' || t === 'style') return;
    const inner = inline($, n);
    if (!inner.trim()) return;
    if (t === 'a') {
      const href = $(n).attr('href') || '';
      if (/^https?:\/\//.test(href)) { out += `<a href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>`; return; }
      out += inner; return;
    }
    const st = ($(n).attr('style') || '') + ' ' + ($(n).attr('class') || '');
    if (t === 'b' || t === 'strong' || /font-weight:\s*(bold|[6-9]00)/i.test(st) || /se-fs-bold/.test(st)) { out += `<strong>${inner}</strong>`; return; }
    out += inner;
  });
  return out;
}

/* 스마트에디터 ONE: 덩어리(.se-component)마다 종류별로 변환 */
function fromSE3($, root) {
  const out = [];
  root.find('.se-component').each((_, el) => {
    const c = $(el);
    if (c.parents('.se-component').length) return;                       // 안쪽 덩어리는 바깥 덩어리가 처리
    if (c.is('.se-sticker, .se-map, .se-file, .se-material, .se-code')) return;
    if (c.is('.se-horizontalLine')) { out.push('<hr>'); return; }
    if (c.is('.se-sectionTitle')) { const t = clean(c.text()).trim(); if (t) out.push(`<h2>${esc(t)}</h2>`); return; }
    if (c.is('.se-quotation')) { const t = inline($, c.find('.se-quote, .se-text-paragraph').first()).trim() || esc(clean(c.text()).trim()); if (t) out.push(`<blockquote>${t}</blockquote>`); return; }
    if (c.is('.se-oglink')) {
      const a = c.find('a[href]').first(), href = a.attr('href') || '';
      const title = clean(c.find('.se-oglink-title, .se-oglink-info').first().text()).trim() || href;
      if (/^https?:\/\//.test(href)) out.push(`<p class="og"><a href="${esc(href)}" target="_blank" rel="noopener">🔗 ${esc(title)}</a></p>`);
      return;
    }
    if (c.is('.se-video, .se-module-video')) { out.push('<p class="note-video">🎬 영상은 네이버 블로그 원문에서 볼 수 있어요.</p>'); return; }
    if (c.is('.se-table')) {
      const rows = [];
      c.find('tr').each((__, tr) => {
        const cells = [];
        $(tr).find('td, th').each((___, td) => cells.push(`<td>${inline($, td).trim() || '&nbsp;'}</td>`));
        if (cells.length) rows.push(`<tr>${cells.join('')}</tr>`);
      });
      if (rows.length) out.push(`<table><tbody>${rows.join('')}</tbody></table>`);
      return;
    }
    const imgs = c.find('img');
    if (c.is('.se-image, .se-imageStrip, .se-imageGroup, .se-gallery') || (imgs.length && !c.find('.se-text-paragraph').length)) {
      const figs = [];
      imgs.each((__, im) => {
        const u = imgSrc($(im));
        if (!u) return;
        const cap = clean($(im).closest('.se-module, .se-component').find('.se-caption').first().text()).trim();
        figs.push(`<figure><img src="${esc(u)}" alt="${esc(cap)}" loading="lazy" referrerpolicy="no-referrer">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`);
      });
      if (figs.length) out.push(figs.join(''));
      return;
    }
    // 글 덩어리: 문단마다 <p>
    const ps = c.find('.se-text-paragraph');
    if (ps.length) {
      ps.each((__, p) => {
        const h = inline($, p).trim();
        const plain = clean($(p).text()).trim();
        if (!plain) { return; }                                          // 빈 줄은 문단 간격으로 충분
        out.push(`<p>${h}</p>`);
      });
      return;
    }
    const t = clean(c.text()).trim();
    if (t) out.push(`<p>${esc(t)}</p>`);
  });
  return out.join('\n');
}

/* 예전 에디터(SE2) · 알 수 없는 모양: 허용한 태그만 남기고 나머지는 풀어서 글자만 */
function fromLegacy($, root) {
  const ALLOW = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'a', 'img', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'hr', 'table', 'tbody', 'tr', 'td', 'th']);
  const walk = n => {
    let out = '';
    $(n).contents().each((_, ch) => {
      if (ch.type === 'text') { out += esc(clean(ch.data)); return; }
      if (ch.type !== 'tag') return;
      const t = ch.name.toLowerCase();
      if (['script', 'style', 'iframe', 'object', 'embed', 'noscript'].includes(t)) return;
      if (t === 'img') { const u = imgSrc($(ch)); if (u) out += `<figure><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer"></figure>`; return; }
      if (t === 'a') { const h = $(ch).attr('href') || ''; const inner = walk(ch); out += /^https?:\/\//.test(h) && inner.trim() ? `<a href="${esc(h)}" target="_blank" rel="noopener">${inner}</a>` : inner; return; }
      const inner = walk(ch);
      if (t === 'div' || t === 'p') { if (inner.trim()) out += `<p>${inner}</p>`; return; }
      if (!ALLOW.has(t)) { out += inner; return; }
      if (t === 'br' || t === 'hr') { out += `<${t}>`; return; }
      out += inner.trim() ? `<${t}>${inner}</${t}>` : '';
    });
    return out;
  };
  return walk(root).replace(/(<br>\s*){3,}/g, '<br><br>').replace(/<p>\s*(<br>\s*)*<\/p>/g, '');
}

export function convert(html) {
  const $ = cheerio.load(html);
  let root = $('.se-main-container').first();
  let body = '';
  if (root.length) body = fromSE3($, root);
  if (!body.trim()) {
    root = $('#postViewArea, .post_ct, .se_component_wrap, #post-view, .post-view').first();
    if (root.length) body = fromLegacy($, root);
  }
  const plain = clean(cheerio.load(`<div>${body}</div>`).text()).replace(/\s+/g, ' ').trim();
  return { html: body.trim(), chars: plain.length, imgs: (body.match(/<img /g) || []).length };
}

async function get(url) {
  const r = await fetch(url, { headers: UA, redirect: 'follow' });
  if (!r.ok) throw new Error(r.status + ' ' + url);
  return r.text();
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ── 시험 모드: 저장해 둔 HTML 한 파일을 변환해서 보여 줌 ── */
if (ti > 0) {
  const r = convert(fs.readFileSync(process.argv[ti + 1], 'utf8'));
  console.log(r.html); console.error(`\n[시험] 글자 ${r.chars} · 사진 ${r.imgs}`);
  process.exit(0);
}

fs.mkdirSync(BODY, { recursive: true });
const posts = JSON.parse(fs.readFileSync(path.join(SRC, 'posts.json'), 'utf8'));
const report = { tried: 0, ok: 0, skipped: 0, failed: [], thin: [] };
for (const p of posts) {
  if (!p.logNo || !p.url || p.soon || p.hidden) continue;
  const file = path.join(BODY, p.logNo + '.html');
  if (!ALL && fs.existsSync(file)) { report.skipped++; continue; }
  const blogId = (p.url.match(/blog\.naver\.com\/([^/]+)\//) || [])[1];
  if (!blogId) continue;
  report.tried++;
  try {
    let r = null, err = '';
    for (const u of [
      `https://blog.naver.com/PostView.naver?blogId=${blogId}&logNo=${p.logNo}&redirect=Dlog&widgetTypeCall=true&noTrackingCode=true&directAccess=false`,
      `https://m.blog.naver.com/${blogId}/${p.logNo}`,
      `https://blog.naver.com/${blogId}/${p.logNo}`
    ]) {
      try { const x = convert(await get(u)); if (x.chars >= 30) { r = x; break; } err = '본문이 비어 있음 ' + u; } catch (e) { err = e.message; }
      await sleep(250);
    }
    if (!r) throw new Error(err || '본문 없음');
    fs.writeFileSync(file, r.html + '\n');
    report.ok++;
    if (r.chars < 150) report.thin.push(p.logNo + ' ' + r.chars + '자');
  } catch (e) { report.failed.push(p.logNo + ' ' + String(e.message).slice(0, 120)); }
  await sleep(450);
}
fs.writeFileSync(path.join(SRC, 'body-report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`본문 가져오기: 새로 ${report.ok}편 · 이미 있음 ${report.skipped}편 · 실패 ${report.failed.length}편` + (report.failed.length ? '\n' + report.failed.slice(0, 8).join('\n') : ''));
