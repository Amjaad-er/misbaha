// Builds preview/review.html: an interactive page for the owner to approve or correct each zikr.
import { mkdirSync, writeFileSync } from 'node:fs';
import { ADHKAR } from '../src/data/adhkar.ts';

const data = JSON.stringify(ADHKAR.map((s) => ({ id: s.id, title: s.title, items: s.items.map((i) => ({ id: i.id, text: i.text, repeat: i.repeat, note: i.note ?? '' })) }))).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="ar" dir="ltr"><!-- ltr root keeps the page scrollbar on the right, away from the left screen edge -->
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>مراجعة الأذكار</title>
<meta name="claude:search" content="صفحة مراجعة نصوص الأذكار من حصن المسلم قبل نشرها في تطبيق المسبحة. لكل ذكر زر صحيح وخانة لكتابة التصحيح، مع عداد للتقدم. تصميم هادي أخضر وكريمي.">
<style>
/* VOICE calm, reverent checklist
   IDEA a printed proof sheet the reviewer marks up
   PICTURE the list of zikr cards itself, with a progress bar on top
   COLOUR cream ground, deep green accent, gold for notes
   LAYOUT one centred column, sticky progress */
:root{color-scheme:light dark;--bg:light-dark(#f6f1e7,#11161a);--card:light-dark(#fffaf0,#182026);--line:light-dark(#e4dccb,#26323a);--ink:light-dark(#2b2a26,#ece7dc);--mut:light-dark(#7a7363,#9aa3a6);--acc:light-dark(#2f6f5e,#6fbfa6);--accs:light-dark(#d6e6df,#1f3a33);--gold:light-dark(#9a6f24,#d9b26a);--warn:light-dark(#b4462b,#e48a6e);--warns:light-dark(#f6e1d9,#3a2620)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Noto Naskh Arabic","Geeza Pro","Segoe UI",Tahoma,sans-serif;overflow-x:clip}
.wrap{max-width:760px;margin:0 auto;padding:0 16px 80px}
header{position:sticky;top:0;z-index:2;background:var(--bg);padding:16px 0 12px;border-bottom:1px solid var(--line)}
h1{font-size:28px;line-height:1.2;margin:0 0 4px}
.sub{color:var(--mut);margin:0 0 10px;font-size:15px}
.bar{height:10px;border-radius:10px;background:var(--line);overflow:hidden}
.bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .3s}
.meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-top:8px;font-size:15px}
.tabs{display:flex;gap:6px;overflow-x:auto;padding:12px 0 4px;scrollbar-width:none}
.tabs .tab{flex:none}
.tab,.btn{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 16px;min-height:44px;cursor:pointer;white-space:nowrap}
.tab[aria-selected=true]{background:var(--acc);border-color:var(--acc);color:#fff}
.btn:focus-visible,.tab:focus-visible,textarea:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
h2{font-size:21px;margin:22px 0 10px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;margin-bottom:12px;transition:border-color .2s,background .2s}
.card.ok{border-color:var(--acc);background:var(--accs)}
.card.fix{border-color:var(--warn);background:var(--warns)}
.top{display:flex;justify-content:space-between;gap:8px;color:var(--mut);font-size:14px;margin-bottom:8px}
.rep{font-weight:700;color:var(--acc)}
.txt{white-space:pre-line;line-height:2.05;font-size:19px;margin:0 0 10px}
.note{color:var(--gold);font-size:15px;margin:0 0 12px}
.row{display:flex;flex-wrap:wrap;gap:8px}
.ok-b[aria-pressed=true]{background:var(--acc);color:#fff;border-color:var(--acc)}
.fix-b[aria-pressed=true]{background:var(--warn);color:#fff;border-color:var(--warn)}
textarea{display:none;width:100%;margin-top:10px;font:inherit;font-size:16px;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:10px;min-height:88px}
.card.fix textarea{display:block}
.saved{font-size:13px;color:var(--mut);min-height:18px;margin-top:6px}
.status{font-size:14px;color:var(--mut)}
.done{text-align:center;padding:24px;color:var(--acc);font-size:20px}
@media(prefers-reduced-motion:reduce){.bar i,.card{transition:none}}
</style>
</head>
<body>
<div class="wrap" dir="rtl">
<header>
  <h1>مراجعة نصوص الأذكار</h1>
  <p class="sub">اضغط «صحيح» إذا الذكر وعدده سليمين، أو «فيه خطأ» واكتب التصحيح. إجاباتك تنحفظ تلقائياً.</p>
  <div class="bar" aria-hidden="true"><i id="bar"></i></div>
  <div class="meta"><span id="count">0 من 0</span><span class="status" id="status">جاري التحميل…</span></div>
  <div class="tabs" role="tablist" id="tabs"></div>
</header>
<main id="list"></main>
</div>
<script id="data" type="application/json">${data}</script>
<script>
{
const SECTIONS = JSON.parse(document.getElementById('data').textContent);
const ALL = SECTIONS.flatMap(s => s.items);
const state = {};           // id -> {status, note}
let db = null, filter = 'all';
const $ = id => document.getElementById(id);
const LS = 'adhkar-review';
try { Object.assign(state, JSON.parse(localStorage.getItem(LS) || '{}')); } catch {}

const tabs = [['all','الكل'],['todo','غير مراجع'],['fix','فيه خطأ'],...SECTIONS.map(s => [s.id, s.title])];
for (const [id, label] of tabs) {
  const b = document.createElement('button');
  b.className = 'tab'; b.role = 'tab'; b.textContent = label; b.dataset.f = id;
  b.setAttribute('aria-selected', id === filter);
  b.onclick = () => { filter = id; for (const t of $('tabs').children) t.setAttribute('aria-selected', t.dataset.f === id); render(); };
  $('tabs').append(b);
}

function progress() {
  const n = ALL.filter(i => state[i.id]?.status).length;
  $('count').textContent = n + ' من ' + ALL.length + ' تمت مراجعته';
  $('bar').style.width = (100 * n / ALL.length) + '%';
}

const timers = {};
function persist(id) {
  try { localStorage.setItem(LS, JSON.stringify(state)); } catch {}
  if (!db) return;
  clearTimeout(timers[id]);
  timers[id] = setTimeout(async () => {
    const card = document.querySelector('[data-id="' + id + '"] .saved');
    try {
      await db.doc('reviews/' + id).set({ status: state[id].status || '', note: state[id].note || '', at: Date.now() });
      if (card) card.textContent = 'انحفظ ✓';
    } catch { if (card) card.textContent = 'ما انحفظ، جرّب مرة ثانية'; }
  }, 500);
}

function setStatus(id, status) {
  const s = state[id] = { ...(state[id] || {}), status: state[id]?.status === status ? '' : status };
  paint(id); progress(); persist(id);
  if (s.status === 'fix') document.querySelector('[data-id="' + id + '"] textarea').focus();
}

function paint(id) {
  const el = document.querySelector('[data-id="' + id + '"]');
  if (!el) return;
  const st = state[id]?.status || '';
  el.classList.toggle('ok', st === 'ok'); el.classList.toggle('fix', st === 'fix');
  el.querySelector('.ok-b').setAttribute('aria-pressed', st === 'ok');
  el.querySelector('.fix-b').setAttribute('aria-pressed', st === 'fix');
  const ta = el.querySelector('textarea');
  if (document.activeElement !== ta) ta.value = state[id]?.note || '';
}

function card(item, n) {
  const el = document.createElement('article');
  el.className = 'card'; el.dataset.id = item.id;
  const top = document.createElement('div'); top.className = 'top';
  const num = document.createElement('span'); num.textContent = '#' + n;
  const rep = document.createElement('span'); rep.className = 'rep'; rep.textContent = 'التكرار: ' + item.repeat;
  top.append(num, rep);
  const txt = document.createElement('p'); txt.className = 'txt'; txt.textContent = item.text;
  el.append(top, txt);
  if (item.note) { const no = document.createElement('p'); no.className = 'note'; no.textContent = 'الفضل: ' + item.note; el.append(no); }
  const row = document.createElement('div'); row.className = 'row';
  const ok = document.createElement('button'); ok.className = 'btn ok-b'; ok.textContent = '✓ صحيح'; ok.onclick = () => setStatus(item.id, 'ok');
  const fx = document.createElement('button'); fx.className = 'btn fix-b'; fx.textContent = '✎ فيه خطأ'; fx.onclick = () => setStatus(item.id, 'fix');
  row.append(ok, fx);
  const ta = document.createElement('textarea'); ta.placeholder = 'اكتب التصحيح هنا (النص الصحيح أو العدد الصحيح)'; ta.setAttribute('aria-label', 'التصحيح');
  ta.oninput = () => { state[item.id] = { ...(state[item.id] || { status: 'fix' }), note: ta.value }; persist(item.id); };
  const saved = document.createElement('div'); saved.className = 'saved';
  el.append(row, ta, saved);
  return el;
}

function render() {
  const list = $('list'); list.replaceChildren();
  let shown = 0;
  for (const s of SECTIONS) {
    const items = s.items.map((it, i) => [it, i + 1]).filter(([it]) =>
      filter === 'all' || filter === s.id || (filter === 'todo' && !state[it.id]?.status) || (filter === 'fix' && state[it.id]?.status === 'fix'));
    if (!items.length) continue;
    const h = document.createElement('h2'); h.textContent = s.title; list.append(h);
    for (const [it, n] of items) { list.append(card(it, n)); paint(it.id); shown++; }
  }
  if (!shown) { const d = document.createElement('p'); d.className = 'done'; d.textContent = filter === 'todo' ? 'خلصت المراجعة كلها، جزاك الله خير 🤍' : 'ما فيه شي هنا'; list.append(d); }
}

render(); progress();

(async () => {
  const timer = setTimeout(() => { if (!db) $('status').textContent = 'محفوظ على هذا الجهاز فقط'; }, 10000);
  try { db = await window.claude?.use?.('db'); } catch { db = null; }
  clearTimeout(timer);
  if (!db) { $('status').textContent = 'محفوظ على هذا الجهاز فقط'; return; }
  try {
    const snap = await db.collection('reviews').get();
    for (const d of snap.docs) { const v = d.data(); state[d.id] = { status: v.status || '', note: v.note || '' }; }
    for (const i of ALL) paint(i.id);
    progress();
    // push anything answered before the database answered
    try { const local = JSON.parse(localStorage.getItem(LS) || '{}'); for (const id in local) if (local[id]?.status && !snap.docs.some(d => d.id === id)) { state[id] = local[id]; persist(id); } } catch {}
    $('status').textContent = 'يوصل لـ Claude ✓';
  } catch { $('status').textContent = 'محفوظ على هذا الجهاز فقط'; }
})();
}
</script>
</body>
</html>`;
mkdirSync('preview', { recursive: true });
writeFileSync('preview/review.html', html);
console.log('preview/review.html', html.length);
