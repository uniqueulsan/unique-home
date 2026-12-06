// 네이버 블로그 → home/src/posts.json 자동 동기화
// 실행: node home/sync-blog.mjs            (GitHub Actions 가 매일 자동 실행)
//       node home/sync-blog.mjs --offline  (인터넷 없이 분류 규칙만 다시 적용)
// - RSS: 최근 글의 제목·링크·카테고리·요약·대표 이미지
// - 글 목록(PostTitleListAsync): RSS에 없는 옛 글까지 링크 채움 (실패해도 RSS만으로 계속)
// - 분류: site.json → blog.classify 규칙 (제목 머리표 우선, 그다음 블로그 카테고리)
// - 손으로 적은 pin / hidden / soon / summary / catLock 은 덮어쓰지 않음
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { decode, norm, classify } from './lib.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OFFLINE = process.argv.includes('--offline');
const site = JSON.parse(fs.readFileSync(path.join(SRC, 'site.json'), 'utf8'));
const postsPath = path.join(SRC, 'posts.json');
let posts = JSON.parse(fs.readFileSync(postsPath, 'utf8'));
const before = JSON.stringify(posts);
const report = { at: new Date().toISOString(), feeds: [], categoriesSeen: {}, added: 0, errors: [] };
const UA = { 'User-Agent': 'Mozilla/5.0 (unique-home sync)', 'Accept-Language': 'ko-KR,ko' };
const RULES = site.blog.classify || [];

const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ''; };
const logNoOf = url => (String(url).match(/\/(\d{9,})/) || [])[1] || '';
const ymd = d => { const t = new Date(d); if (isNaN(t)) return ''; return new Date(t.getTime() + 9 * 3600e3).toISOString().slice(0, 10); };

const byLog = new Map(), byTitle = new Map();
const reindex = () => { byLog.clear(); byTitle.clear(); for (const p of posts) { if (p.logNo) byLog.set(p.logNo, p); byTitle.set(norm(p.title), p); } };
reindex();

function upsert(blogId, academy, it) {
  let p = (it.logNo && byLog.get(it.logNo)) || byTitle.get(norm(it.title));
  if (!p) { p = { title: decode(it.title), date: it.date, summary: '', url: '', academy, auto: true }; posts.push(p); report.added++; }
  if (it.logNo) { p.logNo = it.logNo; p.url = `https://blog.naver.com/${blogId}/${it.logNo}`; byLog.set(it.logNo, p); }
  if (p.auto) p.title = decode(it.title);
  if (it.date) p.date = it.date;
  if (it.image) p.image = it.image;
  if (it.category) p.blogCategory = it.category;
  if (it.summary && (!p.summary || p.autoSummary)) { p.summary = it.summary; p.autoSummary = true; }
  if (!p.academy) p.academy = academy;
  byTitle.set(norm(p.title), p);
}

async function get(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

if (!OFFLINE) for (const feed of site.blog.feeds) {
  const f = { blogId: feed.blogId, rss: 0, list: 0 };
  try {
    const xml = await get(`https://rss.blog.naver.com/${feed.blogId}.xml`);
    for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const it = m[1];
      const html = tag(it, 'description');
      const image = (html.match(/<img[^>]+src=["']([^"']+)["']/) || [])[1] || '';
      const text = decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      const category = tag(it, 'category');
      report.categoriesSeen[category] = (report.categoriesSeen[category] || 0) + 1;
      upsert(feed.blogId, feed.academy, { title: tag(it, 'title'), logNo: logNoOf(tag(it, 'link')), date: ymd(tag(it, 'pubDate')), category, image,
        summary: text.length > 90 ? text.slice(0, 88) + '…' : text });
      f.rss++;
    }
  } catch (e) { report.errors.push('RSS ' + feed.blogId + ': ' + e.message); }

  try {
    const catName = {};
    for (let page = 1; page <= 40; page++) {
      const raw = await get(`https://blog.naver.com/PostTitleListAsync.naver?blogId=${feed.blogId}&viewdate=&currentPage=${page}&categoryNo=0&parentCategoryNo=0&countPerPage=30`);
      const list = (JSON.parse(raw.replace(/\\'/g, "'")).postList) || [];
      if (!list.length) break;
      for (const x of list) {
        const logNo = String(x.logNo);
        const known = byLog.get(logNo);
        if (known && known.blogCategory) catName[x.categoryNo] = known.blogCategory;
        const d = String(x.addDate || '').match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
        upsert(feed.blogId, feed.academy, { title: decodeURIComponent(String(x.title || '').replace(/\+/g, ' ')), logNo,
          date: d ? `${d[1]}-${d[2].padStart(2, '0')}-${d[3].padStart(2, '0')}` : '', category: catName[x.categoryNo] || '' });
        f.list++;
      }
      if (list.length < 30) break;
    }
  } catch (e) { report.errors.push('LIST ' + feed.blogId + ': ' + e.message); }
  report.feeds.push(f);
}

/* 손으로 적어둔 글(링크 없음) ↔ 블로그에서 가져온 글을 제목으로 짝지어 하나로 합침 */
const manual = posts.filter(p => !p.auto && !p.logNo && !p.soon);
for (const m of manual) {
  const k = norm(m.title);
  if (k.length < 6) continue;
  const hit = posts.find(p => p.auto && p.logNo && (norm(p.title).includes(k) || k.includes(norm(p.title))));
  if (!hit) continue;
  Object.assign(m, { logNo: hit.logNo, url: hit.url, image: hit.image || m.image, blogCategory: hit.blogCategory, date: hit.date || m.date, blogTitle: decode(hit.title) });
  if (!m.summary && hit.summary) m.summary = hit.summary;
  posts = posts.filter(p => p !== hit);
}
reindex();

/* 대표 이미지가 없는 글: 글 페이지의 og:image 를 읽어 채움 (RSS 에는 최근 글 사진만 있음)
   - 한 번에 최대 40편, 실패한 글은 7일 뒤 다시 시도(imgTried). 사진이 없는 글은 아이콘 카드로 표시 */
const ogImage = html => {
  const m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  let u = m ? decode(m[1]) : '';
  if (!u || /blank|noimage|default_/i.test(u)) return '';
  return u.replace(/type=w\d+/, 'type=w300');
};
if (!OFFLINE) {
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const need = posts.filter(p => p.url && p.logNo && !p.image && (!p.imgTried || p.imgTried <= weekAgo)).slice(0, 40);
  let filled = 0;
  for (const p of need) {
    const blogId = (p.url.match(/blog\.naver\.com\/([^/]+)\//) || [])[1];
    if (!blogId) continue;
    try {
      const img = ogImage(await get(`https://m.blog.naver.com/${blogId}/${p.logNo}`));
      if (img) { p.image = img; delete p.imgTried; filled++; } else p.imgTried = today;
    } catch (e) { p.imgTried = today; report.errors.push('IMG ' + p.logNo + ': ' + e.message); }
    await new Promise(r => setTimeout(r, 400));
  }
  report.imageFilled = filled; report.imageMissing = posts.filter(p => p.url && !p.image).length;
}

/* 분류 다시 적용 (자동 글만, catLock 은 그대로) */
for (const p of posts) {
  if (p.catLock || p.soon) continue;
  if (p.auto || !p.cat) p.cat = classify(RULES, p.title, p.blogCategory);
}
const counts = {}; posts.forEach(p => counts[p.cat] = (counts[p.cat] || 0) + 1);
report.byCategory = counts;
report.total = posts.length;
report.linked = posts.filter(p => p.url).length;

posts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
fs.writeFileSync(postsPath, JSON.stringify(posts, null, 1) + '\n');
if (!OFFLINE) fs.writeFileSync(path.join(SRC, 'sync-report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 1), '\n변경:', before !== JSON.stringify(posts));
