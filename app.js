/* نظام فريق eazyBIM الداخلي
   الواجهة هنا (مستودع عام بدون بيانات)، والبيانات في مستودع GitHub خاص يقرأه ويكتبه كل موظف بمفتاحه. */
'use strict';
const CFG = { owner: 'oooooooot1', repo: 'eazybim-team-data', branch: 'main' };
const FILES = ['members', 'settings', 'tasks', 'decisions', 'ideas', 'launch', 'daily'];
const PRI = ['حرج للإطلاق', 'عالية', 'متوسطة', 'منخفضة'];
const TSTAT = ['جديدة', 'قيد التنفيذ', 'بانتظار رد', 'مؤجلة بقرار', 'مكتملة', 'ملغاة'];
const DTYPE = ['قرار', 'تأجيل', 'إلغاء', 'توجيه', 'موافقة', 'رفض'];
const DSTAT = ['ساري', 'تغيّر', 'انتهى'];
const CHAN = ['اجتماع', 'واتساب', 'مكالمة', 'وجهًا لوجه', 'إيميل'];
const ISTAT = ['جديدة', 'تحت الدراسة', 'صارت مهمة', 'بعد الإطلاق', 'مرفوضة'];
const COLORS = ['#015AAC', '#0E9F8E', '#7C3AED', '#C2410C', '#0369A1', '#BE185D', '#4D7C0F', '#B45309'];
const DEMO = /[?&]demo\b/.test(location.search);
// للاختبار المحلي بس: خادم GitHub وهمي على localhost
const API = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('api')) || 'https://api.github.com';

/* ---------------- أدوات ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00') - new Date(b + 'T00:00')) / 864e5);
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function nice(d) {
  if (!d) return '';
  const x = new Date(d.slice(0, 10) + 'T00:00'); const diff = dayDiff(d.slice(0, 10), today());
  if (diff === 0) return 'اليوم'; if (diff === -1) return 'أمس'; if (diff === 1) return 'بكرة';
  return `${x.getDate()} ${AR_MON[x.getMonth()]}`;
}
function longDay(d) { const x = new Date(d + 'T00:00'); return `${AR_DAYS[x.getDay()]} ${x.getDate()} ${AR_MON[x.getMonth()]}`; }
function nowStamp() { return new Date().toISOString(); }
function nextId(arr, p, w = 3) {
  const m = arr.reduce((a, x) => Math.max(a, +(String(x.id || '').split('-')[1] || 0)), 0);
  return `${p}-${String(m + 1).padStart(w, '0')}`;
}
function toast(msg, err) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, err ? 6000 : 2200);
}
function color(name) { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
function av(name, size) {
  const n = name || '؟'; const s = size ? `style="width:${size}px;height:${size}px;font-size:${size * .4}px;background:${color(n)}"` : `style="background:${color(n)}"`;
  return `<span class="av" ${s} title="${esc(n)}">${esc(n.replace(/^أبو\s*/, '').trim()[0] || '؟')}</span>`;
}

/* ---------------- التخزين ---------------- */
const b64e = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(x); };
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

const GH = {
  token: '',
  async api(path, opt = {}) {
    const r = await fetch(API + path, {
      ...opt, cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + this.token, 'X-GitHub-Api-Version': '2022-11-28', ...(opt.headers || {}) }
    });
    if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; try { e.body = await r.json(); } catch { } throw e; }
    return r.status === 204 ? null : r.json();
  },
  async load(name) {
    const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/data/${name}.json?ref=${CFG.branch}&t=${Date.now()}`);
    return { data: JSON.parse(b64d(j.content)), sha: j.sha };
  },
  async save(name, data, sha, msg) {
    const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/data/${name}.json`, {
      method: 'PUT', body: JSON.stringify({ message: msg, content: b64e(JSON.stringify(data, null, 1)), sha, branch: CFG.branch })
    });
    return j.content.sha;
  },
  async log() {
    const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/commits?per_page=80&sha=${CFG.branch}`);
    return j.map(c => ({ at: c.commit.author.date, msg: c.commit.message, login: c.author ? c.author.login : c.commit.author.name }));
  }
};
const LOCAL = { // وضع التجربة: يقرأ demo/ ويحفظ في المتصفح بس
  async load(name) {
    const k = 'ezdemo_' + name; let v = localStorage.getItem(k);
    if (!v) { v = await (await fetch(`demo/${name}.json`)).text(); localStorage.setItem(k, v); }
    return { data: JSON.parse(v), sha: 'local' };
  },
  async save(name, data, sha, msg) {
    localStorage.setItem('ezdemo_' + name, JSON.stringify(data));
    const l = JSON.parse(localStorage.getItem('ezdemo__log') || '[]'); l.unshift({ at: nowStamp(), msg, login: 'demo' });
    localStorage.setItem('ezdemo__log', JSON.stringify(l.slice(0, 80))); return 'local';
  },
  async log() { return JSON.parse(localStorage.getItem('ezdemo__log') || '[]'); }
};
const store = DEMO ? LOCAL : GH;

const db = {}; let me = ''; let SES = null; let lastSync = null;

async function loadAll() {
  const res = await Promise.all(FILES.map(f => store.load(f)));
  FILES.forEach((f, i) => db[f] = res[i].data);
  lastSync = new Date();
}
/* تعديل آمن: يقرأ آخر نسخة، يطبّق التعديل، يحفظ؛ ولو أحد سبقك يعيد المحاولة */
async function mutate(name, fn, msg) {
  for (let a = 0; a < 4; a++) {
    const { data, sha } = await store.load(name);
    const out = fn(data);
    try {
      await store.save(name, data, sha, `${me}: ${msg}`);
      db[name] = data; lastSync = new Date(); return out;
    } catch (e) { if (e.status === 409 || e.status === 422) continue; throw e; }
  }
  throw new Error('تعارض في الحفظ، جرّب مرة ثانية');
}
async function act(fn, ok = 'انحفظ') {
  try { const r = await fn(); toast(ok); render(); return r; }
  catch (e) { console.error(e); toast(errMsg(e), true); }
}
function errMsg(e) {
  if (e.status === 401) return 'مفتاح النظام انتهى. المدير يجدّده من «الفريق».';
  if (e.status === 403) return 'GitHub رفض الطلب (زحمة أو صلاحية). جرّب بعد دقيقة.';
  if (e.status === 404) return 'ما لقيت البيانات. تأكد من صلاحيات المفتاح.';
  if (!navigator.onLine) return 'ما فيه إنترنت.';
  return e.message || 'صار خطأ';
}

/* ---------------- حسابات ---------------- */
const isClosed = t => t.status === 'مكتملة' || t.status === 'ملغاة';
function tState(t) {
  if (isClosed(t)) return t.status === 'مكتملة' ? 'done' : 'cancel';
  if (t.status === 'مؤجلة بقرار') return 'paused';
  if (t.due && t.due < today()) return 'late';
  if (!t.owner) return 'noowner';
  if (!t.due) return 'nodue';
  if (dayDiff(t.due, today()) <= 2) return 'soon';
  return 'ok';
}
function tPill(t) {
  const s = tState(t);
  if (s === 'late') return `<span class="pill red">متأخرة ${dayDiff(today(), t.due)} يوم</span>`;
  if (s === 'done') return `<span class="pill green">خلصت</span>`;
  if (s === 'cancel') return `<span class="pill grey">ملغاة</span>`;
  if (s === 'paused') return `<span class="pill grey">مؤجلة</span>`;
  if (s === 'noowner') return `<span class="pill amber">بدون مسؤول</span>`;
  if (s === 'nodue') return `<span class="pill amber">بدون موعد</span>`;
  if (s === 'soon') return `<span class="pill amber">الموعد ${nice(t.due)}</span>`;
  return `<span class="pill">الموعد ${nice(t.due)}</span>`;
}
function priPill(p) { return p === 'حرج للإطلاق' ? `<span class="pill violet">حرج للإطلاق</span>` : p === 'عالية' ? `<span class="pill red">عالية</span>` : p ? `<span class="pill grey">${esc(p)}</span>` : ''; }
function dWarn(d) {
  if (d.status !== 'ساري') return '';
  if (d.type === 'تأجيل' && !d.reviewOn) return 'تأجيل بدون موعد مراجعة';
  if (d.reviewOn && d.reviewOn <= today()) return 'جا وقت مراجعته';
  return '';
}
const openTasks = () => db.tasks.filter(t => !isClosed(t));
const lateTasks = () => openTasks().filter(t => tState(t) === 'late');
const warnDecs = () => db.decisions.filter(d => dWarn(d));
const reportedToday = () => new Set(db.daily.filter(r => r.date === today()).map(r => r.member));
const sortTasks = arr => arr.slice().sort((a, b) => {
  const r = t => ({ late: 0, soon: 1, noowner: 2, nodue: 3, ok: 4, paused: 5, done: 6, cancel: 7 }[tState(t)]);
  return r(a) - r(b) || PRI.indexOf(a.priority) - PRI.indexOf(b.priority) || (a.due || '9').localeCompare(b.due || '9') || a.id.localeCompare(b.id);
});
const meM = () => db.members.find(m => m.name === me) || {};
const isAdmin = () => DEMO ? !!meM().admin : !!(SES && SES.admin);

/* ---------------- الواجهة ---------------- */
const NAV = [
  ['home', 'الرئيسية', '⌂'], ['tasks', 'المهام', '☑'], ['decisions', 'سجل القرارات', '❝'], ['daily', 'إنجازات اليوم', '✎'],
  ['ideas', 'الأفكار', '✦'], ['launch', 'خطة الإطلاق', '🚀'], ['team', 'الفريق', '☺'], ['log', 'سجل التغييرات', '↺']
];
let route = 'home', q = {};
function parseRoute() {
  const h = location.hash.replace(/^#\/?/, ''); const [r, s] = h.split('?');
  route = NAV.some(n => n[0] === r) ? r : 'home'; q = Object.fromEntries(new URLSearchParams(s || ''));
}
function go(r, params) { location.hash = '#/' + r + (params ? '?' + new URLSearchParams(params) : ''); }
window.addEventListener('hashchange', () => { parseRoute(); render(); window.scrollTo(0, 0); });

function shell(title, sub, actions, body) {
  const badges = { tasks: lateTasks().length, decisions: warnDecs().length, daily: reportedToday().has(me) ? 0 : 1 };
  const nav = NAV.map(([k, l, i]) => `<a href="#/${k}" class="${route === k ? 'on' : ''}"><span class="ico">${i}</span>${l}${badges[k] ? `<span class="badge">${k === 'daily' ? '!' : badges[k]}</span>` : ''}</a>`).join('');
  const mob = NAV.filter(n => ['home', 'tasks', 'decisions', 'daily', 'launch'].includes(n[0]))
    .map(([k, l, i]) => `<a href="#/${k}" class="${route === k ? 'on' : ''}"><span class="ico">${i}</span>${l.split(' ')[0]}</a>`).join('');
  return `<div class="shell"><aside class="side">
    <div class="brand"><span class="dot">e</span><span>eazy<b>BIM</b> · الفريق</span></div>
    <nav class="nav">${nav}</nav>
    <div class="me">${av(me, 28)} <b>${esc(me)}</b>${esc(meM().role || '')}${DEMO ? ' · <span class="pill amber">تجربة</span>' : ''}<br><button id="acct">حسابي</button> · <button id="logout">خروج</button></div>
  </aside><main>
    <div class="top"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="sp"></span>
    <span class="sync">${lastSync ? 'محدّث ' + lastSync.toLocaleTimeString('ar-u-nu-latn', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
    <button class="btn ghost sm" id="refresh" title="تحديث">↻</button><button class="btn ghost sm mobonly" id="menu" title="القائمة">☰</button>${actions || ''}</div>
    ${body}</main><nav class="mob">${mob}</nav></div>`;
}

function render() {
  if (!db.members) return;
  if (!me || !db.members.some(m => m.name === me)) { if (DEMO) return pickMe(); return app(`<div class="login"><div class="card">اسمك «${esc(me)}» مو موجود في الفريق. كلّم المدير. <button class="btn sm" onclick="logout()">خروج</button></div></div>`); }
  const P = { home: pHome, tasks: pTasks, decisions: pDecisions, daily: pDaily, ideas: pIdeas, launch: pLaunch, team: pTeam, log: pLog }[route];
  P();
  $('#refresh').onclick = () => refresh(true);
  $('#logout').onclick = () => { if (confirm('تطلع من النظام على هالجهاز؟')) { if (DEMO) { localStorage.removeItem('ez_demo_me'); location.reload(); } else logout(); } };
  $('#acct').onclick = () => myAccount();
  $('#menu').onclick = () => modal(`<h2>${av(me, 30)} ${esc(me)}</h2><nav class="nav mnav">${NAV.map(([k, l, i]) => `<a href="#/${k}" class="${route === k ? 'on' : ''}"><span class="ico">${i}</span>${l}</a>`).join('')}</nav>
    <div class="acts"><button class="btn ghost" id="mSw">حسابي</button><button class="btn ghost" id="mOut">خروج</button><span class="sp"></span><button class="btn ghost" id="cx">إغلاق</button></div>`, close => {
    $('#cx').onclick = close; document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', close));
    $('#mSw').onclick = () => { close(); myAccount(); }; $('#mOut').onclick = () => { close(); $('#logout').click(); };
  });
  document.querySelectorAll('[data-task]').forEach(e => e.onclick = ev => { ev.stopPropagation(); taskModal(e.dataset.task); });
  document.querySelectorAll('[data-dec]').forEach(e => e.onclick = ev => { ev.stopPropagation(); decModal(e.dataset.dec); });
  document.querySelectorAll('[data-go]').forEach(e => e.onclick = () => { const [r, p] = e.dataset.go.split('?'); go(r, Object.fromEntries(new URLSearchParams(p || ''))); });
}
const app = html => { $('#app').innerHTML = html; };

function taskRow(t) {
  const dec = t.decision ? `<a data-dec="${esc(t.decision)}">${esc(t.decision)}</a>` : '';
  return `<div class="row ${isClosed(t) ? 'done' : ''}" data-task="${esc(t.id)}">${t.owner ? av(t.owner) : '<span class="av" style="background:#CBD5E1">؟</span>'}
    <div class="main"><div class="ttl">${esc(t.title)}</div><div class="meta"><span>${esc(t.id)}</span>${tPill(t)}${priPill(t.priority)}
    ${t.beforeLaunch ? '<span class="pill navy">قبل الإطلاق</span>' : ''}<span>${esc(t.owner || '')}</span>${t.team ? `<span>· ${esc(t.team)}</span>` : ''}${dec}</div></div></div>`;
}
function decItem(d) {
  const w = dWarn(d);
  return `<div class="dec card ${d.status !== 'ساري' ? 'old' : ''} ${w ? 'warn' : ''}" data-dec="${esc(d.id)}">
    <div class="meta" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--mute)">
      ${av(d.who, 26)}<span class="who" style="color:var(--ink)">${esc(d.who || '؟')}</span><span>${longDay(d.date)}</span>
      <span class="pill ${d.type === 'تأجيل' ? 'amber' : d.type === 'إلغاء' || d.type === 'رفض' ? 'red' : ''}">${esc(d.type)}</span>
      ${d.status !== 'ساري' ? `<span class="pill grey">${esc(d.status)}${d.replacedBy ? ' ← ' + esc(d.replacedBy) : ''}</span>` : ''}
      ${w ? `<span class="pill red">⚠ ${w}</span>` : ''}<span style="margin-inline-start:auto">${esc(d.id)}</span></div>
    <div class="q">${esc(d.text)}</div>
    <div class="meta" style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:var(--mute)">
      ${d.topic ? `<span>الموضوع: <b style="color:var(--ink)">${esc(d.topic)}</b></span>` : ''}
      ${d.assignee ? `<span>المطلوب من: <b style="color:var(--ink)">${esc(d.assignee)}</b></span>` : ''}
      ${d.reviewOn ? `<span>نراجعه: ${nice(d.reviewOn)}</span>` : ''}${d.channel ? `<span>${esc(d.channel)}</span>` : ''}
      ${d.task ? `<a data-task="${esc(d.task)}">${esc(d.task)}</a>` : ''}</div>
    ${d.note ? `<div class="hint">${esc(d.note)}</div>` : ''}</div>`;
}

/* ---------- الرئيسية ---------- */
function pHome() {
  const L = db.settings.launchDate, left = L ? dayDiff(L, today()) : null;
  const li = db.launch, ld = li.filter(x => x.status === 'مكتملة').length, pct = li.length ? Math.round(ld / li.length * 100) : 0;
  const bl = openTasks().filter(t => t.beforeLaunch).length;
  const rep = reportedToday();
  const mine = sortTasks(openTasks().filter(t => t.owner === me)).slice(0, 8);
  const crit = openTasks().filter(t => t.priority === 'حرج للإطلاق');
  const alerts = [
    ...lateTasks().map(t => ({ k: 0, h: taskRow(t) })),
    ...warnDecs().map(d => ({ k: 1, h: `<div class="row" data-dec="${esc(d.id)}">${av(d.who)}<div class="main"><div class="ttl">«${esc(d.text)}»</div><div class="meta"><span class="pill red">⚠ ${dWarn(d)}</span><span>${esc(d.who)} · ${nice(d.date)} · ${esc(d.id)}</span></div></div></div>` }))
  ].slice(0, 8);
  const lastDecs = db.decisions.slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).slice(0, 3);
  const kp = (n, l, c, g) => `<div class="kpi ${c}" data-go="${g}"><div class="n">${n}</div><div class="l">${l}</div></div>`;
  const people = db.members.map(m => {
    const o = openTasks().filter(t => t.owner === m.name), lt = o.filter(t => tState(t) === 'late').length;
    return `<div class="person" data-go="tasks?owner=${encodeURIComponent(m.name)}">${av(m.name, 40)}<div><div class="nm">${esc(m.name)}</div><div class="rl">${esc(m.role)}</div>
      <div class="st"><span class="pill">${o.length} مفتوحة</span>${lt ? `<span class="pill red">${lt} متأخرة</span>` : ''}${rep.has(m.name) ? '<span class="pill green">سلّم تقرير اليوم</span>' : '<span class="pill grey">ما سلّم اليوم</span>'}</div></div></div>`;
  }).join('');
  app(shell(`هلا ${esc(me)}`, longDay(today()), `<button class="btn" id="qTask">+ مهمة</button><button class="btn ghost" id="qDec">+ قرار</button>`, `
    <div class="hero"><div><div class="days">${left === null ? '—' : left < 0 ? 'انطلقنا' : left}<small> ${left > 0 ? 'يوم' : ''}</small></div><div class="s">على الإطلاق</div></div>
      <div><div class="t">إطلاق منصة eazyBIM · ${L ? longDay(L) : 'حدّدوا التاريخ'} ${db.settings.launchConfirmed ? '' : '<span class="pill amber">غير مؤكد</span>'}</div>
      <div class="s">خطة الإطلاق: ${ld} من ${li.length} خلصت · ${bl} مهمة لازم قبل الإطلاق مفتوحة</div><div class="bar"><i style="width:${pct}%"></i></div></div>
      <div><button class="btn ghost sm" data-go="launch">الخطة ←</button></div></div>
    <div class="kpis">${kp(openTasks().length, 'مهمة مفتوحة', 'blue', 'tasks')}${kp(lateTasks().length, 'متأخرة', 'red', 'tasks?f=late')}${kp(crit.length, 'حرجة للإطلاق', 'violet', 'tasks?pri=' + encodeURIComponent('حرج للإطلاق'))}
      ${kp(openTasks().filter(t => !t.owner).length, 'بدون مسؤول', 'amber', 'tasks?owner=__none')}${kp(warnDecs().length, 'قرار يحتاج مراجعة', 'amber', 'decisions?f=warn')}${kp(rep.size + '/' + db.members.length, 'سلّموا تقرير اليوم', 'green', 'daily')}</div>
    <div class="cards c2">
      <div class="card"><h2>مهامي <span class="sp"></span><a data-go="tasks?owner=${encodeURIComponent(me)}">الكل ←</a></h2><div class="rows">${mine.map(taskRow).join('') || '<div class="empty">ما عليك مهام مفتوحة.</div>'}</div></div>
      <div class="card"><h2>تنبيهات <span class="sp"></span></h2><div class="rows">${alerts.map(a => a.h).join('') || '<div class="empty">ما فيه شي متأخر. ممتاز.</div>'}</div></div>
    </div>
    <div class="card" style="margin-top:16px"><h2>الفريق اليوم</h2><div class="people">${people}</div></div>
    <div class="cards c2" style="margin-top:16px">
      <div class="card"><h2>آخر القرارات <span class="sp"></span><a data-go="decisions">السجل ←</a></h2>${lastDecs.map(d => `<div class="row" data-dec="${esc(d.id)}">${av(d.who)}<div class="main"><div class="ttl">«${esc(d.text)}»</div><div class="meta">${esc(d.who)} · ${nice(d.date)} · <span class="pill">${esc(d.type)}</span></div></div></div>`).join('') || '<div class="empty">لسه ما فيه.</div>'}</div>
      <div class="card"><h2>إنجازات اليوم <span class="sp"></span><a data-go="daily">الكل ←</a></h2>${db.daily.filter(r => r.date === today()).map(r => `<div class="row">${av(r.member)}<div class="main"><div class="ttl">${esc(r.member)}</div><div class="meta">${esc((r.done || '').split('\n').filter(Boolean).slice(0, 3).join(' · '))}</div></div></div>`).join('') || `<div class="empty">ما أحد سلّم تقرير اليوم.<br><button class="btn sm" data-go="daily" style="margin-top:8px">سلّم تقريرك</button></div>`}</div>
    </div>`));
  $('#qTask').onclick = () => taskModal();
  $('#qDec').onclick = () => decModal();
}

/* ---------- المهام ---------- */
function pTasks() {
  const view = q.view || localStorage.getItem('ez_tview') || 'list';
  const f = { s: q.s || '', owner: q.owner || '', team: q.team || '', pri: q.pri || '', st: q.st || (q.f === 'late' ? 'late' : 'open'), sec: q.sec || '', bl: q.bl || '' };
  let L = db.tasks.filter(t => {
    if (f.s && !(t.title + ' ' + t.details + ' ' + t.id + ' ' + t.source).includes(f.s)) return false;
    if (f.owner === '__none' ? t.owner : f.owner && t.owner !== f.owner) return false;
    if (f.team && t.team !== f.team) return false;
    if (f.pri && t.priority !== f.pri) return false;
    if (f.sec && t.section !== f.sec) return false;
    if (f.bl && !t.beforeLaunch) return false;
    if (f.st === 'open' && isClosed(t)) return false;
    if (f.st === 'late' && tState(t) !== 'late') return false;
    if (f.st === 'done' && t.status !== 'مكتملة') return false;
    return true;
  });
  L = sortTasks(L);
  const opt = (arr, v, all) => `<option value="">${all}</option>` + arr.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const body = view === 'board' ? `<div class="board">${['جديدة', 'قيد التنفيذ', 'بانتظار رد', 'مؤجلة بقرار', 'مكتملة'].map(s => {
    const c = L.filter(t => t.status === s);
    return `<div class="col"><h3>${s}<span>${c.length}</span></h3>${c.slice(0, 60).map(t => `<div class="tcard ${tState(t) === 'late' ? 'late' : t.priority === 'حرج للإطلاق' ? 'crit' : ''}" data-task="${esc(t.id)}"><div class="ttl">${esc(t.title)}</div><div class="meta" style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">${t.owner ? av(t.owner, 22) : ''}${tPill(t)}</div></div>`).join('')}</div>`;
  }).join('')}</div>` : `<div class="card"><div class="rows">${L.map(taskRow).join('') || '<div class="empty">ما فيه مهام بهالفلتر.</div>'}</div></div>`;
  app(shell('المهام', `${L.length} مهمة · كل مهمة لها مسؤول واحد وموعد`, `<button class="btn" id="add">+ مهمة</button>`, `
    <div class="filters"><input type="search" id="fs" placeholder="ابحث…" value="${esc(f.s)}">
      <select id="fst"><option value="open" ${f.st === 'open' ? 'selected' : ''}>المفتوحة</option><option value="late" ${f.st === 'late' ? 'selected' : ''}>المتأخرة</option><option value="done" ${f.st === 'done' ? 'selected' : ''}>اللي خلصت</option><option value="all" ${f.st === 'all' ? 'selected' : ''}>الكل</option></select>
      <select id="fo"><option value="">كل الفريق</option><option value="__none" ${f.owner === '__none' ? 'selected' : ''}>بدون مسؤول</option>${db.members.map(m => `<option ${m.name === f.owner ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
      <select id="ft">${opt(db.settings.teams, f.team, 'كل الأقسام')}</select><select id="fp">${opt(PRI, f.pri, 'كل الأولويات')}</select>
      <select id="fsec">${opt(db.settings.sections || [], f.sec, 'كل أجزاء المنصة')}</select>
      <label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:600"><input type="checkbox" id="fbl" style="width:auto" ${f.bl ? 'checked' : ''}> قبل الإطلاق</label>
      <span class="tabs" style="margin:0"><button id="vl" class="${view === 'list' ? 'on' : ''}">قائمة</button><button id="vb" class="${view === 'board' ? 'on' : ''}">لوحة</button></span></div>
    ${body}`));
  const upd = () => go('tasks', Object.fromEntries(Object.entries({ s: $('#fs').value, st: $('#fst').value, owner: $('#fo').value, team: $('#ft').value, pri: $('#fp').value, sec: $('#fsec').value, bl: $('#fbl').checked ? 1 : '', view }).filter(([, v]) => v)));
  ['#fst', '#fo', '#ft', '#fp', '#fsec', '#fbl'].forEach(s => $(s).onchange = upd);
  $('#fs').onkeydown = e => { if (e.key === 'Enter') upd(); };
  $('#vl').onclick = () => { localStorage.setItem('ez_tview', 'list'); q.view = 'list'; pTasks(); render(); };
  $('#vb').onclick = () => { localStorage.setItem('ez_tview', 'board'); q.view = 'board'; pTasks(); render(); };
  $('#add').onclick = () => taskModal();
}

/* ---------- نماذج ---------- */
function form(fields, v) {
  return fields.map(row => `<div class="${row.length === 3 ? 'grid3' : row.length === 2 ? 'grid2' : ''}">${row.map(fd => {
    const val = v[fd.k] ?? fd.def ?? '';
    let inp;
    if (fd.t === 'area') inp = `<textarea id="f_${fd.k}" placeholder="${esc(fd.ph || '')}">${esc(val)}</textarea>`;
    else if (fd.t === 'sel') inp = `<select id="f_${fd.k}">${fd.blank !== false ? `<option value="">${fd.blank || '—'}</option>` : ''}${fd.o.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${ov === val ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
    else if (fd.t === 'chk') inp = `<label style="display:flex;gap:8px;align-items:center;font-weight:600;margin-top:28px"><input type="checkbox" id="f_${fd.k}" style="width:auto" ${val ? 'checked' : ''}>${esc(fd.l)}</label>`;
    else inp = `<input id="f_${fd.k}" type="${fd.t || 'text'}" value="${esc(val)}" placeholder="${esc(fd.ph || '')}">`;
    return `<div class="field">${fd.t === 'chk' ? '' : `<label>${esc(fd.l)}${fd.req ? ' <span class="req">*</span>' : ''}</label>`}${inp}${fd.h ? `<div class="hint">${fd.h}</div>` : ''}</div>`;
  }).join('')}</div>`).join('');
}
function readForm(fields) {
  const o = {};
  fields.flat().forEach(fd => { const e = $('#f_' + fd.k); o[fd.k] = fd.t === 'chk' ? e.checked : e.value.trim(); });
  return o;
}
function modal(html, bind) {
  const m = $('#modal'); m.innerHTML = `<div class="dlg">${html}</div>`; m.hidden = false;
  m.onclick = e => { if (e.target === m) close(); };
  document.onkeydown = e => { if (e.key === 'Escape') close(); };
  function close() { m.hidden = true; m.innerHTML = ''; document.onkeydown = null; }
  bind(close); const first = m.querySelector('input,textarea'); if (first && !first.value) first.focus();
}
const names = () => db.members.map(m => m.name);
const decOpts = () => db.decisions.slice().reverse().map(d => [d.id, `${d.id} · ${d.who}: ${d.text.slice(0, 50)}`]);

function taskModal(id, preset = {}) {
  const t = id ? db.tasks.find(x => x.id === id) : null;
  if (id && !t) return toast('المهمة مو موجودة', true);
  const v = t ? { ...t } : { team: meM().team || '', priority: 'متوسطة', status: 'جديدة', requestedBy: me, ...preset };
  const F = [
    [{ k: 'title', l: 'المهمة', req: 1, ph: 'وش المطلوب بالضبط؟' }],
    [{ k: 'details', l: 'التفاصيل', t: 'area' }],
    [{ k: 'owner', l: 'المسؤول (واحد بس)', t: 'sel', o: names(), blank: 'بدون مسؤول' }, { k: 'due', l: 'الموعد', t: 'date' }, { k: 'priority', l: 'الأولوية', t: 'sel', o: PRI, blank: false }],
    [{ k: 'status', l: 'الحالة', t: 'sel', o: TSTAT, blank: false }, { k: 'team', l: 'القسم', t: 'sel', o: db.settings.teams }, { k: 'requestedBy', l: 'طلبها', t: 'sel', o: names() }],
    [{ k: 'section', l: 'جزء المنصة', t: 'sel', o: db.settings.sections || [] }, { k: 'decision', l: 'القرار المرتبط', t: 'sel', o: decOpts() }, { k: 'beforeLaunch', l: 'لازم قبل الإطلاق', t: 'chk' }],
  ];
  modal(`<h2>${t ? esc(t.id) + ' · تعديل مهمة' : 'مهمة جديدة'}</h2>${form(F, v)}
    ${t ? `<div class="hist">أضافها ${esc(t.createdBy)}${t.createdAt ? ' · ' + nice(t.createdAt) : ''} · آخر تعديل ${esc(t.updatedBy)} ${t.updatedAt ? nice(t.updatedAt) : ''}${t.doneAt ? ' · خلصت ' + nice(t.doneAt) : ''}${t.source ? ' · ' + esc(t.source) : ''}</div>` : ''}
    <div class="acts"><button class="btn" id="sv">حفظ</button>${t && !isClosed(t) ? '<button class="btn ghost" id="dn">✓ خلصت</button>' : ''}<span class="sp"></span>${t && isAdmin() ? '<button class="btn danger sm" id="del">حذف</button>' : ''}<button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    const save = async extra => {
      const o = { ...readForm(F), ...extra };
      if (!o.title) return toast('اكتب المهمة', true);
      if (o.status === 'مؤجلة بقرار' && !o.decision) return toast('المؤجلة لازم يكون لها قرار مرتبط (سجّله في سجل القرارات)', true);
      close();
      await act(() => mutate('tasks', arr => {
        if (t) {
          const x = arr.find(a => a.id === t.id); if (!x) throw new Error('المهمة انحذفت');
          if (o.status === 'مكتملة' && x.status !== 'مكتملة') o.doneAt = today();
          if (o.status !== 'مكتملة') o.doneAt = '';
          Object.assign(x, o, { updatedBy: me, updatedAt: nowStamp() });
        } else {
          arr.push({ id: nextId(arr, 'T'), source: '', ...o, doneAt: o.status === 'مكتملة' ? today() : '', createdAt: today(), createdBy: me, updatedBy: me, updatedAt: nowStamp() });
        }
      }, t ? `عدّل ${t.id} «${o.title.slice(0, 60)}»` : `أضاف مهمة «${o.title.slice(0, 60)}»`));
    };
    $('#sv').onclick = () => save({});
    if ($('#dn')) $('#dn').onclick = () => save({ status: 'مكتملة' });
    if ($('#del')) $('#del').onclick = async () => {
      if (!confirm('تحذف المهمة نهائيًا؟ الأفضل تخليها «ملغاة» عشان تبقى في السجل.')) return; close();
      await act(() => mutate('tasks', arr => { const i = arr.findIndex(a => a.id === t.id); if (i > -1) arr.splice(i, 1); }, `حذف ${t.id}`), 'انحذفت');
    };
  });
}

/* ---------- القرارات ---------- */
function pDecisions() {
  const f = { s: q.s || '', who: q.who || '', type: q.type || '', st: q.f === 'warn' ? 'warn' : q.st || 'active' };
  const L = db.decisions.filter(d => {
    if (f.s && !(d.text + ' ' + d.topic + ' ' + d.id + ' ' + (d.note || '')).includes(f.s)) return false;
    if (f.who && d.who !== f.who) return false;
    if (f.type && d.type !== f.type) return false;
    if (f.st === 'active' && d.status !== 'ساري') return false;
    if (f.st === 'warn' && !dWarn(d)) return false;
    return true;
  }).sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  const tab = (k, l, n) => `<button data-st="${k}" class="${f.st === k ? 'on' : ''}">${l} <span class="c">${n}</span></button>`;
  app(shell('سجل القرارات', 'مين قال وش ومتى، بنص كلامه. التأجيل له موعد مراجعة دايمًا.', `<button class="btn" id="add">+ سجّل قرار</button>`, `
    <div class="tabs">${tab('active', 'السارية', db.decisions.filter(d => d.status === 'ساري').length)}${tab('warn', '⚠ تحتاج مراجعة', warnDecs().length)}${tab('all', 'الكل', db.decisions.length)}</div>
    <div class="filters"><input type="search" id="fs" placeholder="ابحث في الكلام والمواضيع… مثلاً: البلوكات" value="${esc(f.s)}">
      <select id="fw"><option value="">كل الناس</option>${db.members.map(m => `<option ${m.name === f.who ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
      <select id="fty"><option value="">كل الأنواع</option>${DTYPE.map(x => `<option ${x === f.type ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div class="tl">${L.map(decItem).join('') || '<div class="empty">ما فيه قرارات بهالفلتر.</div>'}</div>`));
  const upd = st => go('decisions', Object.fromEntries(Object.entries({ s: $('#fs').value, who: $('#fw').value, type: $('#fty').value, st: st || f.st }).filter(([, v]) => v)));
  $('#fw').onchange = () => upd(); $('#fty').onchange = () => upd();
  $('#fs').onkeydown = e => { if (e.key === 'Enter') upd(); };
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => upd(b.dataset.st));
  $('#add').onclick = () => decModal();
}
function decModal(id) {
  const d = id ? db.decisions.find(x => x.id === id) : null;
  if (id && !d) return toast('القرار مو موجود', true);
  const v = d ? { ...d } : { date: today(), who: '', type: 'قرار', status: 'ساري', channel: 'اجتماع' };
  const F = [
    [{ k: 'who', l: 'مين قال', t: 'sel', o: names(), req: 1, blank: 'اختر' }, { k: 'date', l: 'متى', t: 'date', req: 1 }, { k: 'type', l: 'النوع', t: 'sel', o: DTYPE, blank: false }],
    [{ k: 'text', l: 'وش قال بالضبط', t: 'area', req: 1, ph: 'بنص كلامه، مثل: «لا تضيف البلوكات الحين، بعدين.»' }],
    [{ k: 'topic', l: 'يخص (الموضوع)', ph: 'مثل: البلوكات في المنصة' }, { k: 'assignee', l: 'المطلوب من', t: 'sel', o: names() }],
    [{ k: 'reviewOn', l: 'نراجعه في', t: 'date', h: 'إجباري للتأجيل: اللوحة تنبّهكم لما يجي وقته.' }, { k: 'channel', l: 'الوسيلة', t: 'sel', o: CHAN }, { k: 'attendees', l: 'الحاضرين', ph: 'اختياري' }],
    [{ k: 'replaces', l: 'يغيّر قرار قديم؟', t: 'sel', o: decOpts().filter(o => o[0] !== id), blank: 'لا' }, { k: 'task', l: 'المهمة المرتبطة', t: 'sel', o: db.tasks.filter(t => !isClosed(t) || t.id === v.task).map(t => [t.id, t.id + ' · ' + t.title.slice(0, 45)]) }],
    ...(d ? [[{ k: 'status', l: 'الحالة', t: 'sel', o: DSTAT, blank: false }, { k: 'replacedBy', l: 'بدّله القرار', t: 'sel', o: decOpts() }]] : []),
    [{ k: 'note', l: 'ملاحظة', ph: 'اختياري' }],
  ];
  modal(`<h2>${d ? esc(d.id) + ' · قرار' : 'تسجيل قرار أو كلام مهم'}</h2>${form(F, v)}
    ${d ? `<div class="hist">سجّله ${esc(d.createdBy)} · ${nice(d.createdAt || d.date)}</div>` : ''}
    <div class="acts"><button class="btn" id="sv">حفظ</button>${d && !d.task ? '<button class="btn ghost" id="mk">حوّله لمهمة</button>' : ''}<span class="sp"></span><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const o = readForm(F);
      if (!o.who || !o.text || !o.date) return toast('مين قال، ومتى، ووش قال: لازمة', true);
      if (o.type === 'تأجيل' && !o.reviewOn && (o.status || 'ساري') === 'ساري') return toast('التأجيل لازم له «نراجعه في». هذا اللي ضيّع البلوكات.', true);
      const rep = o.replaces; delete o.replaces;
      close();
      await act(() => mutate('decisions', arr => {
        let nid;
        if (d) { const x = arr.find(a => a.id === d.id); Object.assign(x, o, { updatedBy: me, updatedAt: nowStamp() }); nid = d.id; }
        else { nid = nextId(arr, 'D'); arr.push({ id: nid, status: 'ساري', replacedBy: '', ...o, createdBy: me, createdAt: nowStamp() }); }
        if (rep) { const old = arr.find(a => a.id === rep); if (old) { old.status = 'تغيّر'; old.replacedBy = nid; } }
      }, d ? `عدّل ${d.id}` : `سجّل قرار ${o.who}: «${o.text.slice(0, 60)}»`));
    };
    if ($('#mk')) $('#mk').onclick = () => { close(); taskModal(null, { title: d.topic || d.text.slice(0, 80), details: `من قرار ${d.id} (${d.who}): «${d.text}»`, decision: d.id, owner: d.assignee || '', requestedBy: d.who }); };
  });
}

/* ---------- الإنجازات اليومية ---------- */
function pDaily() {
  const mine = db.daily.find(r => r.date === today() && r.member === me) || {};
  const rep = reportedToday();
  const who = q.who || '';
  const days = [...new Set(db.daily.filter(r => !who || r.member === who).map(r => r.date))].sort().reverse().slice(0, 21);
  const list = l => { const a = (l || '').split('\n').map(s => s.replace(/^[-•*\s]+/, '').trim()).filter(Boolean); return a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
  app(shell('إنجازات اليوم', 'كل واحد يكتب وش خلّص اليوم، ووش موقّفه، ووش بكرة. دقيقتين قبل نهاية الدوام.', '', `
    <div class="cards c2">
      <div class="card"><h2>تقريري · ${longDay(today())}</h2>
        <div class="field"><label>وش خلّصت اليوم <span class="req">*</span></label><textarea id="d_done" placeholder="كل إنجاز بسطر">${esc(mine.done || '')}</textarea></div>
        <div class="field"><label>وش موقّفك؟</label><textarea id="d_blk" style="min-height:56px" placeholder="أي شي تحتاجه من أحد (اختياري)">${esc(mine.blockers || '')}</textarea></div>
        <div class="field"><label>وش بكرة؟</label><textarea id="d_nx" style="min-height:56px">${esc(mine.tomorrow || '')}</textarea></div>
        <button class="btn" id="dsv">${mine.id ? 'تحديث تقريري' : 'سلّم تقريري'}</button></div>
      <div class="card"><h2>مين سلّم اليوم (${rep.size}/${db.members.length})</h2><div class="rows">${db.members.map(m => `<div class="row" style="cursor:default">${av(m.name)}<div class="main"><div class="ttl">${esc(m.name)}</div><div class="meta">${rep.has(m.name) ? '<span class="pill green">سلّم</span>' : '<span class="pill grey">لسه</span>'}</div></div></div>`).join('')}</div></div>
    </div>
    <div class="filters" style="margin-top:16px"><select id="fw"><option value="">كل الفريق</option>${db.members.map(m => `<option ${m.name === who ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>
    ${days.map(dd => `<div class="day"><h3>${longDay(dd)}</h3><div class="card">${db.daily.filter(r => r.date === dd && (!who || r.member === who)).map(r => `<div class="rep row" style="cursor:default">${av(r.member)}<div class="main"><div class="ttl">${esc(r.member)}</div>${list(r.done)}${r.blockers ? `<div class="blk"><b>موقّفه:</b> ${esc(r.blockers)}</div>` : ''}${r.tomorrow ? `<div class="nx"><b>بكرة:</b> ${esc(r.tomorrow)}</div>` : ''}</div></div>`).join('')}</div></div>`).join('') || '<div class="empty">لسه ما فيه تقارير.</div>'}`));
  $('#fw').onchange = () => go('daily', $('#fw').value ? { who: $('#fw').value } : null);
  $('#dsv').onclick = async () => {
    const o = { done: $('#d_done').value.trim(), blockers: $('#d_blk').value.trim(), tomorrow: $('#d_nx').value.trim() };
    if (!o.done) return toast('اكتب وش خلّصت اليوم', true);
    await act(() => mutate('daily', arr => {
      const x = arr.find(r => r.date === today() && r.member === me);
      if (x) Object.assign(x, o, { updatedAt: nowStamp() });
      else arr.push({ id: nextId(arr, 'R', 4), date: today(), member: me, ...o, createdAt: nowStamp() });
    }, `تقرير ${today()}`), 'انسلّم تقريرك');
  };
}

/* ---------- الأفكار ---------- */
function pIdeas() {
  const st = q.st || 'open';
  const L = db.ideas.filter(i => st === 'all' || (st === 'open' ? ['جديدة', 'تحت الدراسة'].includes(i.status) : i.status === st)).sort((a, b) => b.id.localeCompare(a.id));
  const cnt = s => db.ideas.filter(i => s === 'open' ? ['جديدة', 'تحت الدراسة'].includes(i.status) : i.status === s).length;
  const tab = (k, l) => `<button data-st="${k}" class="${st === k ? 'on' : ''}">${l} <span class="c">${k === 'all' ? db.ideas.length : cnt(k)}</span></button>`;
  app(shell('الأفكار', 'أي فكرة تنكتب هنا بدل ما تضيع في القروب. ما تصير مهمة إلا بقرار.', `<button class="btn" id="add">+ فكرة</button>`, `
    <div class="tabs">${tab('open', 'تنتظر')}${tab('بعد الإطلاق', 'بعد الإطلاق')}${tab('صارت مهمة', 'صارت مهمة')}${tab('مرفوضة', 'مرفوضة')}${tab('all', 'الكل')}</div>
    <div class="card"><div class="rows">${L.map(i => `<div class="row" data-idea="${esc(i.id)}">${av(i.by || '؟')}<div class="main"><div class="ttl">${esc(i.text)}</div><div class="meta"><span>${esc(i.id)}</span><span class="pill ${i.status === 'مرفوضة' ? 'grey' : i.status === 'صارت مهمة' ? 'green' : ''}">${esc(i.status)}</span>${i.value ? `<span>القيمة: ${esc(i.value)}</span>` : ''}<span>${esc(i.by || '')}</span><span>${nice(i.date)}</span>${i.task ? `<a data-task="${esc(i.task)}">${esc(i.task)}</a>` : ''}</div>${i.reason ? `<div class="hint">${esc(i.reason)}</div>` : ''}</div></div>`).join('') || '<div class="empty">ما فيه أفكار هنا.</div>'}</div></div>`));
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => go('ideas', { st: b.dataset.st }));
  document.querySelectorAll('[data-idea]').forEach(e => e.onclick = () => ideaModal(e.dataset.idea));
  $('#add').onclick = () => ideaModal();
}
function ideaModal(id) {
  const i = id ? db.ideas.find(x => x.id === id) : null;
  const v = i ? { ...i } : { by: me, status: 'جديدة', date: today(), team: meM().team || '' };
  const F = [[{ k: 'text', l: 'الفكرة', t: 'area', req: 1 }],
  [{ k: 'by', l: 'صاحبها', t: 'sel', o: names() }, { k: 'team', l: 'القسم', t: 'sel', o: db.settings.teams }, { k: 'value', l: 'القيمة المتوقعة', t: 'sel', o: ['عالية', 'متوسطة', 'منخفضة'] }],
  [{ k: 'status', l: 'الحالة', t: 'sel', o: ISTAT, blank: false }, { k: 'reason', l: 'القرار / السبب' }]];
  modal(`<h2>${i ? esc(i.id) + ' · فكرة' : 'فكرة جديدة'}</h2>${form(F, v)}
    <div class="acts"><button class="btn" id="sv">حفظ</button>${i && !i.task ? '<button class="btn ghost" id="mk">حوّلها لمهمة</button>' : ''}<span class="sp"></span><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const o = readForm(F); if (!o.text) return toast('اكتب الفكرة', true); close();
      await act(() => mutate('ideas', arr => {
        if (i) Object.assign(arr.find(a => a.id === i.id), o, { updatedBy: me, updatedAt: nowStamp() });
        else arr.push({ id: nextId(arr, 'I'), date: today(), task: '', ...o, createdBy: me, createdAt: nowStamp() });
      }, i ? `عدّل ${i.id}` : `أضاف فكرة «${o.text.slice(0, 60)}»`));
    };
    if ($('#mk')) $('#mk').onclick = async () => {
      close();
      const tid = await act(() => mutate('tasks', arr => { const nid = nextId(arr, 'T'); arr.push({ id: nid, title: i.text.slice(0, 120), details: `من الفكرة ${i.id} (${i.by || '؟'})`, team: i.team || '', section: '', owner: '', requestedBy: i.by || me, priority: 'متوسطة', status: 'جديدة', beforeLaunch: false, createdAt: today(), due: '', doneAt: '', decision: '', source: i.id, createdBy: me, updatedBy: me, updatedAt: nowStamp() }); return nid; }, `حوّل الفكرة ${i.id} لمهمة`));
      if (tid) { await act(() => mutate('ideas', arr => { const x = arr.find(a => a.id === i.id); x.status = 'صارت مهمة'; x.task = tid; }, `${i.id} صارت ${tid}`), 'صارت مهمة'); taskModal(tid); }
    };
  });
}

/* ---------- خطة الإطلاق ---------- */
function pLaunch() {
  const s = db.settings, li = db.launch, done = li.filter(x => x.status === 'مكتملة').length, pct = li.length ? Math.round(done / li.length * 100) : 0;
  const stages = [...new Set(li.map(x => x.stage))];
  const left = s.launchDate ? dayDiff(s.launchDate, today()) : null;
  app(shell('خطة الإطلاق', 'البنود الكبيرة لين يوم الإطلاق. التفاصيل تصير مهام.', `<button class="btn" id="add">+ بند</button>${isAdmin() ? '<button class="btn ghost" id="date">تاريخ الإطلاق</button>' : ''}`, `
    <div class="hero"><div><div class="days">${pct}%</div><div class="s">جاهزية</div></div>
      <div><div class="t">${s.launchDate ? longDay(s.launchDate) : 'التاريخ ما تحدّد'} ${s.launchConfirmed ? '<span class="pill green">مؤكد</span>' : '<span class="pill amber">غير مؤكد</span>'}</div>
      <div class="s">${left !== null ? (left >= 0 ? `باقي ${left} يوم` : 'انطلقنا') : ''} · ${done} من ${li.length} بند خلص</div><div class="bar"><i style="width:${pct}%"></i></div></div><div></div></div>
    ${stages.map(st => `<div class="card" style="margin-bottom:14px"><h2>${esc(st)}<span class="sp"></span><span class="pill">${li.filter(x => x.stage === st && x.status === 'مكتملة').length}/${li.filter(x => x.stage === st).length}</span></h2><div class="rows">
      ${li.filter(x => x.stage === st).map(x => {
    const late = x.status !== 'مكتملة' && x.due && x.due < today();
    return `<div class="row ${x.status === 'مكتملة' ? 'done' : ''}" data-li="${esc(x.id)}"><input type="checkbox" data-chk="${esc(x.id)}" style="width:20px;height:20px;margin-top:3px" ${x.status === 'مكتملة' ? 'checked' : ''}>
        <div class="main"><div class="ttl">${esc(x.item)}</div><div class="meta">${x.owner ? av(x.owner, 20) + esc(x.owner) : '<span class="pill amber">بدون مسؤول</span>'}${x.due ? `<span class="pill ${late ? 'red' : ''}">${late ? 'متأخر · ' : ''}${nice(x.due)}</span>` : '<span class="pill amber">بدون موعد</span>'}<span class="pill grey">${esc(x.status)}</span>${x.note ? `<span>${esc(x.note)}</span>` : ''}</div></div></div>`;
  }).join('')}</div></div>`).join('')}`));
  document.querySelectorAll('[data-chk]').forEach(c => c.onclick = async e => {
    e.stopPropagation(); const id = c.dataset.chk, on = c.checked;
    await act(() => mutate('launch', arr => { const x = arr.find(a => a.id === id); x.status = on ? 'مكتملة' : 'قيد التنفيذ'; x.updatedBy = me; x.updatedAt = nowStamp(); }, `${on ? 'خلّص' : 'رجّع'} بند الإطلاق ${id}`));
  });
  document.querySelectorAll('[data-li]').forEach(r => r.onclick = () => launchModal(r.dataset.li));
  $('#add').onclick = () => launchModal();
  if ($('#date')) $('#date').onclick = () => modal(`<h2>تاريخ الإطلاق</h2>${form([[{ k: 'launchDate', l: 'التاريخ', t: 'date' }, { k: 'launchConfirmed', l: 'مؤكد رسميًا', t: 'chk' }]], s)}<div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => { const o = readForm([[{ k: 'launchDate' }, { k: 'launchConfirmed', t: 'chk' }]]); close(); await act(() => mutate('settings', x => Object.assign(x, o), `تاريخ الإطلاق ${o.launchDate}${o.launchConfirmed ? ' (مؤكد)' : ''}`)); };
  });
}
function launchModal(id) {
  const x = id ? db.launch.find(a => a.id === id) : null;
  const v = x ? { ...x } : { status: 'جديدة', stage: '' };
  const stages = [...new Set(db.launch.map(a => a.stage))];
  const F = [[{ k: 'item', l: 'البند', req: 1 }], [{ k: 'stage', l: 'المحطة', ph: stages.join('، ') }, { k: 'owner', l: 'المسؤول', t: 'sel', o: names() }, { k: 'due', l: 'الموعد', t: 'date' }],
  [{ k: 'status', l: 'الحالة', t: 'sel', o: TSTAT, blank: false }, { k: 'note', l: 'ملاحظة' }]];
  modal(`<h2>${x ? 'بند الإطلاق' : 'بند جديد'}</h2>${form(F, v)}<div class="acts"><button class="btn" id="sv">حفظ</button><span class="sp"></span>${x && isAdmin() ? '<button class="btn danger sm" id="del">حذف</button>' : ''}<button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const o = readForm(F); if (!o.item) return toast('اكتب البند', true); if (!o.stage) o.stage = 'عام'; close();
      await act(() => mutate('launch', arr => { if (x) Object.assign(arr.find(a => a.id === x.id), o, { updatedBy: me, updatedAt: nowStamp() }); else arr.push({ id: nextId(arr, 'L', 2), ...o }); }, x ? `عدّل بند الإطلاق ${x.id}` : `أضاف بند إطلاق «${o.item.slice(0, 60)}»`));
    };
    if ($('#del')) $('#del').onclick = async () => { if (!confirm('تحذف البند؟')) return; close(); await act(() => mutate('launch', arr => arr.splice(arr.findIndex(a => a.id === x.id), 1), `حذف بند الإطلاق ${x.id}`), 'انحذف'); };
  });
}

/* ---------- الفريق ---------- */
function pTeam() {
  const rep = reportedToday();
  app(shell('الفريق', isAdmin() && !DEMO ? 'سوِّ لكل واحد حساب، وأرسل له اسم المستخدم وكلمة المرور.' : '', isAdmin() ? '<button class="btn" id="add">+ شخص</button>' + (DEMO ? '' : '<button class="btn ghost" id="tok">مفتاح GitHub</button>') : '', `<div class="cards c3">${db.members.map(m => {
    const o = openTasks().filter(t => t.owner === m.name), lt = o.filter(t => tState(t) === 'late').length;
    const dn = db.tasks.filter(t => t.owner === m.name && t.status === 'مكتملة' && t.doneAt && dayDiff(today(), t.doneAt) <= 7).length;
    const said = db.decisions.filter(d => d.who === m.name).length;
    const streak = (() => { let n = 0; for (let i = 0; i < 30; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (db.daily.some(r => r.member === m.name && r.date === iso(d))) n++; else if (i) break; } return n; })();
    return `<div class="card"><div style="display:flex;gap:12px;align-items:center">${av(m.name, 48)}<div><div style="font-weight:800;font-size:17px">${esc(m.name)} ${m.admin ? '<span class="pill navy">مدير</span>' : ''}</div><div class="hint" style="margin:0">${esc(m.role)} · ${esc(m.team)}</div></div><span style="flex:1"></span>${isAdmin() ? `<button class="btn ghost sm" data-mem="${esc(m.id)}">تعديل</button>` : ''}</div>
      <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin:14px 0 6px">
        <div class="kpi blue" data-go="tasks?owner=${encodeURIComponent(m.name)}"><div class="n">${o.length}</div><div class="l">مفتوحة</div></div>
        <div class="kpi red" data-go="tasks?owner=${encodeURIComponent(m.name)}&st=late"><div class="n">${lt}</div><div class="l">متأخرة</div></div>
        <div class="kpi green"><div class="n">${dn}</div><div class="l">خلّص بالأسبوع</div></div>
        <div class="kpi violet" data-go="decisions?who=${encodeURIComponent(m.name)}&st=all"><div class="n">${said}</div><div class="l">قرارات قالها</div></div></div>
      <div class="hint">${rep.has(m.name) ? '✓ سلّم تقرير اليوم' : 'ما سلّم تقرير اليوم'}${streak > 1 ? ` · ${streak} أيام ورا بعض` : ''}</div>${isAdmin() && !DEMO ? `<div class="hint" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px;border-top:1px solid var(--line);padding-top:8px">${m.username ? `الدخول: <b dir="auto">${esc(m.username)}</b><span style="flex:1"></span><button class="btn ghost sm" data-acc="reset:${esc(m.id)}">كلمة مرور جديدة</button>${m.name !== me ? `<button class="btn danger sm" data-acc="off:${esc(m.id)}">إيقاف</button>` : ''}` : `<span class="pill amber">ما له حساب</span><span style="flex:1"></span><button class="btn sm" data-acc="new:${esc(m.id)}">سوِّ له حساب</button>`}</div>` : ''}</div>`;
  }).join('')}</div>`));
  document.querySelectorAll('[data-mem]').forEach(b => b.onclick = () => memModal(b.dataset.mem));
  document.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => { const [mode, id] = b.dataset.acc.split(':'); accountFor(db.members.find(x => x.id === id), mode); });
  if ($('#add')) $('#add').onclick = () => memModal();
  if ($('#tok')) $('#tok').onclick = () => renewToken();
}
function memModal(id) {
  const m = id ? db.members.find(x => x.id === id) : null;
  const F = [[{ k: 'name', l: 'الاسم', req: 1 }, { k: 'role', l: 'الدور' }], [{ k: 'team', l: 'القسم', t: 'sel', o: db.settings.teams }, { k: 'admin', l: 'مدير (يحذف ويعدّل الفريق)', t: 'chk' }]];
  modal(`<h2>${m ? 'تعديل' : 'شخص جديد'}</h2>${form(F, m || {})}<div class="hint">تغيير الاسم ما يغيّره في المهام والقرارات القديمة.</div><div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const o = readForm(F); if (!o.name) return toast('اكتب الاسم', true); close();
      await act(() => mutate('members', arr => { if (m) Object.assign(arr.find(a => a.id === m.id), o); else arr.push({ id: 'm' + (arr.reduce((a, x) => Math.max(a, +x.id.slice(1)), 0) + 1), ...o }); }, m ? `عدّل بيانات ${o.name}` : `أضاف ${o.name} للفريق`));
    };
  });
}

/* ---------- سجل التغييرات ---------- */
async function pLog() {
  app(shell('سجل التغييرات', 'كل تعديل في النظام: مين ومتى ووش. GitHub يحفظه تلقائي وما ينمسح.', '', '<div class="card"><div class="empty">يحمّل…</div></div>'));
  let L = [];
  try { L = await store.log(); } catch (e) { toast(errMsg(e), true); }
  const body = L.map(c => { const [w, ...r] = c.msg.split(': '); const who = r.length ? w : c.login; const what = r.length ? r.join(': ') : c.msg;
    return `<div class="row" style="cursor:default">${av(who)}<div class="main"><div class="ttl">${esc(what)}</div><div class="meta">${esc(who)} · ${new Date(c.at).toLocaleString('ar-u-nu-latn-ca-gregory', { dateStyle: 'medium', timeStyle: 'short' })}</div></div></div>`; }).join('');
  if (route !== 'log') return;
  $('main .card').innerHTML = `<div class="rows">${body || '<div class="empty">ما فيه تغييرات.</div>'}</div>`;
}

/* ---------------- الدخول والحسابات ----------------
   مفتاح GitHub (واحد، من حساب المدير) مشفّر بمفتاح الفريق K في auth/t.json.
   كل موظف له ملف u/<sha256(اسم المستخدم)>.json فيه K مشفّر بكلمة مروره (PBKDF2 + AES-GCM).
   الملفات في مستودع عام بس كلها مشفّرة، وما فيها أسماء. */
const AUTH = { owner: CFG.owner, repo: 'eazybim-team-auth', branch: 'main' };
const ITER = 310000;
const TE = new TextEncoder();
const bytesB64 = u => { let x = ''; for (const b of u) x += String.fromCharCode(b); return btoa(x); };
const b64Bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const normU = u => u.normalize('NFC').trim().toLowerCase();
async function sha(s) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', TE.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function pwKey(pw, salt) {
  const base = await crypto.subtle.importKey('raw', TE.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const rawKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj)));
  return { iv: bytesB64(iv), ct: bytesB64(new Uint8Array(ct)) };
}
async function unseal(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64Bytes(box.iv) }, key, b64Bytes(box.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function userBlob(pw, payload) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { v: 1, iter: ITER, salt: bytesB64(salt), ...(await seal(await pwKey(pw, salt), payload)) };
}
async function openUser(blob, pw) { return unseal(await pwKey(pw, b64Bytes(blob.salt)), blob); }
function genPw() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(10));
  const s = [...r].map(x => A[x % A.length]).join(''); return s.slice(0, 5) + '-' + s.slice(5);
}
function pwOk(p) { return p.length >= 8 && /\d/.test(p) && /[^\d]/.test(p); }

async function authGet(path) {
  const h = { Accept: 'application/vnd.github+json' }; if (GH.token) h.Authorization = 'Bearer ' + GH.token;
  const r = await fetch(`${API}/repos/${AUTH.owner}/${AUTH.repo}/contents/${path}?ref=${AUTH.branch}&t=${Date.now()}`, { headers: h, cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  const j = await r.json(); return { data: JSON.parse(b64d(j.content)), sha: j.sha };
}
const authPut = (path, data, sha, msg) => GH.api(`/repos/${AUTH.owner}/${AUTH.repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: msg, content: b64e(JSON.stringify(data)), sha, branch: AUTH.branch }) });
const authDel = (path, sha, msg) => GH.api(`/repos/${AUTH.owner}/${AUTH.repo}/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message: msg, sha, branch: AUTH.branch }) });
const uPath = async u => `u/${await sha(normU(u))}.json`;

function saveSession(s, remember) {
  SES = s; GH.token = s.token; me = s.me;
  sessionStorage.setItem('ez_s', JSON.stringify(s));
  if (remember) localStorage.setItem('ez_s', JSON.stringify(s)); else localStorage.removeItem('ez_s');
}
function loadSession() { try { return JSON.parse(localStorage.getItem('ez_s') || sessionStorage.getItem('ez_s') || 'null'); } catch { return null; } }
function logout() { localStorage.removeItem('ez_s'); sessionStorage.removeItem('ez_s'); location.reload(); }

async function login(u, pw, remember) {
  const f = await authGet(await uPath(u));
  if (!f) throw new Error('اسم المستخدم أو كلمة المرور غلط');
  let p; try { p = await openUser(f.data, pw); } catch { throw new Error('اسم المستخدم أو كلمة المرور غلط'); }
  const t = await authGet('t.json'); if (!t) throw new Error('النظام ما انجهّز');
  const { token } = await unseal(await rawKey(b64Bytes(p.k)), t.data);
  saveSession({ token, k: p.k, me: p.member, u: normU(u), admin: !!p.admin }, remember);
}

function loginView(err, info) {
  app(`<div class="login"><div class="box"><div class="logo">eazy<b>BIM</b> · الفريق</div>
    <div class="card" style="margin-top:16px"><h2>تسجيل الدخول</h2>
      ${info ? `<div class="pill green" style="margin-bottom:10px">${esc(info)}</div>` : ''}
      <div class="field"><label>اسم المستخدم</label><input id="lu" autocomplete="username" autocapitalize="none"></div>
      <div class="field"><label>كلمة المرور</label><input id="lp" type="password" autocomplete="current-password"></div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:600;margin-bottom:12px"><input type="checkbox" id="lr" style="width:auto" checked> تذكّر هالجهاز</label>
      ${err ? `<div class="pill red" style="margin-bottom:10px">${esc(err)}</div>` : ''}
      <button class="btn" id="go" style="width:100%;justify-content:center">دخول</button>
      <div class="hint" style="margin-top:12px">ما عندك حساب؟ اطلبه من المدير.</div></div></div></div>`);
  const go_ = async () => {
    const u = $('#lu').value, p = $('#lp').value; if (!u || !p) return;
    $('#go').disabled = true; $('#go').textContent = 'يتحقق…';
    try { await login(u, p, $('#lr').checked); await boot(); }
    catch (e) { loginView(e.status ? errMsg(e) : e.message); }
  };
  $('#go').onclick = go_; $('#lp').onkeydown = e => { if (e.key === 'Enter') go_(); };
  $('#lu').focus();
}

/* الإعداد أول مرة: المدير يحط مفتاح GitHub ويسوّي حسابه */
function setupView(err) {
  app(`<div class="login"><div class="box"><div class="logo">eazy<b>BIM</b> · الفريق</div>
    <div class="card" style="margin-top:16px"><h2>تجهيز النظام (مرة وحدة، للمدير بس)</h2>
      <div class="steps"><b>مفتاح GitHub (دقيقة):</b><ol>
        <li>افتح <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">صفحة المفتاح الجديد</a> وأنت داخل بحساب <b>${CFG.owner}</b>.</li>
        <li>Token name: <b>نظام الفريق</b> · Expiration: <b>1 year</b> (أو Custom).</li>
        <li>Repository access: <b>Only select repositories</b> واختر <b>${CFG.repo}</b> و<b>${AUTH.repo}</b>.</li>
        <li>Permissions → Repository permissions → <b>Contents: Read and write</b>. بعدين <b>Generate token</b>.</li>
        <li>انسخه وحطه تحت. ما ينحفظ مكشوف: يتشفّر، وما يطلع لأحد.</li></ol></div>
      <div class="field"><label>مفتاح GitHub</label><input id="st" type="password" dir="ltr" placeholder="github_pat_…" autocomplete="off"></div>
      <button class="btn ghost" id="chk">تحقّق من المفتاح</button>
      <div id="s2" hidden style="margin-top:14px">
        <div class="field"><label>أنت مين؟</label><select id="sm"></select></div>
        <div class="grid2"><div class="field"><label>اسم المستخدم حقك</label><input id="su" autocapitalize="none"></div>
        <div class="field"><label>كلمة المرور</label><input id="sp" type="password"><div class="hint">8 أحرف أو أكثر، فيها أرقام وحروف.</div></div></div>
        <button class="btn" id="mk" style="width:100%;justify-content:center">جهّز النظام</button></div>
      ${err ? `<div class="pill red" style="margin-top:10px">${esc(err)}</div>` : ''}</div></div></div>`);
  $('#chk').onclick = async () => {
    GH.token = $('#st').value.trim(); if (!GH.token) return;
    try {
      const d = await GH.load('members'); db.members = d.data;
      await GH.api(`/repos/${AUTH.owner}/${AUTH.repo}`);
      $('#sm').innerHTML = db.members.map(m => `<option value="${esc(m.id)}">${esc(m.name)} · ${esc(m.role)}</option>`).join('');
      $('#s2').hidden = false; $('#chk').textContent = '✓ المفتاح شغّال'; $('#chk').disabled = true;
    } catch (e) { setupView(e.status === 401 ? 'المفتاح غلط أو انتهى' : e.status === 404 ? `المفتاح ما يوصل للمستودعين (${CFG.repo} و${AUTH.repo})` : errMsg(e)); }
  };
  $('#mk').onclick = async () => {
    const u = $('#su').value, pw = $('#sp').value, mid = $('#sm').value;
    if (!u.trim()) return toast('اكتب اسم مستخدم', true);
    if (!pwOk(pw)) return toast('كلمة المرور: 8 أحرف أو أكثر، فيها أرقام وحروف', true);
    $('#mk').disabled = true;
    try {
      if (await authGet('t.json')) throw new Error('النظام متجهّز من قبل. ادخل من صفحة الدخول.');
      const K = crypto.getRandomValues(new Uint8Array(32)), k = bytesB64(K);
      const m = db.members.find(x => x.id === mid);
      await authPut('t.json', { v: 1, ...(await seal(await rawKey(K), { token: GH.token })) }, undefined, 'تجهيز النظام');
      await authPut(await uPath(u), await userBlob(pw, { k, member: m.name, admin: true, u: normU(u) }), undefined, 'حساب جديد');
      saveSession({ token: GH.token, k, me: m.name, u: normU(u), admin: true }, true);
      await mutate('members', arr => { const x = arr.find(a => a.id === mid); x.username = normU(u); x.admin = true; }, `جهّز النظام وسوّى حسابه`);
      await boot();
    } catch (e) { setupView(e.message); }
  };
}

/* المدير: إنشاء حساب / كلمة مرور جديدة / إيقاف */
async function accountFor(m, mode) {
  if (mode === 'off') {
    if (!confirm(`توقف حساب ${m.name}؟ ما يقدر يدخل بعدها.`)) return;
    return act(async () => {
      const p = await uPath(m.username), f = await authGet(p); if (f) await authDel(p, f.sha, 'إيقاف حساب');
      await mutate('members', arr => { arr.find(a => a.id === m.id).username = ''; }, `أوقف حساب ${m.name}`);
    }, 'انوقف الحساب');
  }
  const F = [[{ k: 'u', l: 'اسم المستخدم', req: 1, h: mode === 'reset' ? 'نفس اسمه، أو غيّره.' : 'بالإنجليزي أو العربي، مثل: osama' }, { k: 'p', l: 'كلمة المرور', req: 1, h: 'مولّدة قوية، يقدر يغيّرها من «حسابي».' }]];
  modal(`<h2>${mode === 'reset' ? 'كلمة مرور جديدة' : 'حساب جديد'} · ${esc(m.name)}</h2>${form(F, { u: m.username || '', p: genPw() })}
    <div class="acts"><button class="btn" id="sv">${mode === 'reset' ? 'حفظ' : 'سوِّ الحساب'}</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const { u, p } = readForm(F);
      if (!u) return toast('اكتب اسم المستخدم', true); if (!pwOk(p)) return toast('كلمة المرور: 8 أحرف أو أكثر، فيها أرقام وحروف', true);
      $('#sv').disabled = true;
      try {
        const np = await uPath(u), ex = await authGet(np);
        const own = m.username && normU(u) === m.username;
        if (ex && !own) throw new Error('اسم المستخدم مأخوذ');
        await authPut(np, await userBlob(p, { k: SES.k, member: m.name, admin: !!m.admin, u: normU(u) }), ex ? ex.sha : undefined, mode === 'reset' ? 'كلمة مرور جديدة' : 'حساب جديد');
        if (m.username && !own) { const op = await uPath(m.username), of = await authGet(op); if (of) await authDel(op, of.sha, 'تغيير اسم مستخدم'); }
        await mutate('members', arr => { arr.find(a => a.id === m.id).username = normU(u); }, `${mode === 'reset' ? 'جدّد كلمة مرور' : 'سوّى حساب'} ${m.name}`);
        close();
        const msg = `هلا ${m.name}،\nهذا دخولك لنظام فريق eazyBIM:\n${location.origin + location.pathname}\nاسم المستخدم: ${normU(u)}\nكلمة المرور: ${p}\nبعد ما تدخل تقدر تغيّرها من «حسابي».`;
        modal(`<h2>✓ جاهز. أرسله لـ${esc(m.name)}</h2><textarea id="cp" style="min-height:150px" dir="rtl">${esc(msg)}</textarea>
          <div class="hint">كلمة المرور ما تنحفظ عندنا ولا تطلع مرة ثانية. انسخها الحين، وأرسلها له بالخاص.</div>
          <div class="acts"><button class="btn" id="cpy">نسخ</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">واتساب</a><span class="sp"></span><button class="btn ghost" id="cx">تم</button></div>`, c2 => {
          $('#cx').onclick = () => { c2(); render(); };
          $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(msg); toast('انسخ'); } catch { $('#cp').select(); } };
        });
      } catch (e) { $('#sv').disabled = false; toast(e.status ? errMsg(e) : e.message, true); }
    };
  });
}
function renewToken() {
  modal(`<h2>تجديد مفتاح GitHub</h2><div class="hint" style="margin-bottom:10px">لما المفتاح ينتهي أو تبي تبدّله: سوِّ مفتاح جديد بنفس الطريقة (المستودعين ${CFG.repo} و${AUTH.repo}، Contents: Read and write) وحطه هنا. الحسابات تبقى زي ما هي.</div>
    <div class="field"><label>المفتاح الجديد</label><input id="nt" type="password" dir="ltr"></div>
    <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const t = $('#nt').value.trim(); if (!t) return;
      const old = GH.token; GH.token = t;
      try {
        await GH.load('settings'); const f = await authGet('t.json');
        await authPut('t.json', { v: 1, ...(await seal(await rawKey(b64Bytes(SES.k)), { token: t })) }, f.sha, 'تجديد المفتاح');
        saveSession({ ...SES, token: t }, !!localStorage.getItem('ez_s')); close(); toast('انحفظ المفتاح الجديد');
      } catch (e) { GH.token = old; toast(e.status === 401 ? 'المفتاح الجديد غلط' : errMsg(e), true); }
    };
  });
}
/* كل واحد: يغيّر اسم المستخدم أو كلمة المرور */
function myAccount() {
  if (DEMO) return toast('في وضع التجربة ما فيه حسابات');
  modal(`<h2>حسابي · ${esc(me)}</h2>
    <div class="field"><label>كلمة المرور الحالية</label><input id="a0" type="password" autocomplete="current-password"></div>
    <div class="grid2"><div class="field"><label>اسم المستخدم</label><input id="a1" value="${esc(SES.u)}" autocapitalize="none"></div>
    <div class="field"><label>كلمة مرور جديدة</label><input id="a2" type="password" autocomplete="new-password" placeholder="خلّها فاضية لو ما تبي تغيّرها"><div class="hint">8 أحرف أو أكثر، فيها أرقام وحروف.</div></div></div>
    <div class="acts"><button class="btn" id="sv">حفظ</button><span class="sp"></span><button class="btn ghost" id="out">خروج من هالجهاز</button><button class="btn ghost" id="cx">إغلاق</button></div>`, close => {
    $('#cx').onclick = close; $('#out').onclick = logout;
    $('#sv').onclick = async () => {
      const cur = $('#a0').value, nu = normU($('#a1').value), np = $('#a2').value;
      if (!nu) return toast('اكتب اسم المستخدم', true); if (np && !pwOk(np)) return toast('كلمة المرور: 8 أحرف أو أكثر، فيها أرقام وحروف', true);
      $('#sv').disabled = true;
      try {
        const op = await uPath(SES.u), of = await authGet(op); if (!of) throw new Error('حسابك موقوف');
        let p; try { p = await openUser(of.data, cur); } catch { throw new Error('كلمة المرور الحالية غلط'); }
        const pw = np || cur, path = await uPath(nu);
        if (nu !== SES.u && await authGet(path)) throw new Error('اسم المستخدم مأخوذ');
        await authPut(path, await userBlob(pw, { ...p, u: nu }), nu === SES.u ? of.sha : undefined, 'تحديث حساب');
        if (nu !== SES.u) { await authDel(op, of.sha, 'تغيير اسم مستخدم'); await mutate('members', arr => { const x = arr.find(a => a.name === me); if (x) x.username = nu; }, 'غيّر اسم المستخدم حقه'); }
        saveSession({ ...SES, u: nu }, !!localStorage.getItem('ez_s')); close(); toast('انحفظ حسابك');
      } catch (e) { $('#sv').disabled = false; toast(e.status ? errMsg(e) : e.message, true); }
    };
  });
}

function pickMe() { // وضع التجربة بس
  app(`<div class="login"><div class="box"><div class="logo">eazy<b>BIM</b> · الفريق</div>
    <div class="card" style="margin-top:16px"><h2>مين أنت؟ (تجربة)</h2><div class="people" style="grid-template-columns:1fr 1fr">${db.members.map(m => `<div class="person" data-me="${esc(m.name)}">${av(m.name, 40)}<div><div class="nm">${esc(m.name)}</div><div class="rl">${esc(m.role)}</div></div></div>`).join('')}</div></div></div></div>`);
  document.querySelectorAll('[data-me]').forEach(e => e.onclick = () => { me = e.dataset.me; localStorage.setItem('ez_demo_me', me); parseRoute(); render(); });
}

let lastHead = '';
async function head() { const b = await GH.api(`/repos/${CFG.owner}/${CFG.repo}/branches/${CFG.branch}`); return b.commit.sha; }
async function boot() {
  if (!DEMO) lastHead = await head().catch(() => '');
  await loadAll();
  if (!DEMO) { const m = db.members.find(x => x.name === me); if (m) SES.admin = !!m.admin; }
  parseRoute(); render();
}
async function refresh(manual) {
  if (!$('#modal').hidden && !manual) return;
  try {
    if (!DEMO && !manual) { const h = await head(); if (h === lastHead) return; lastHead = h; }
    await loadAll(); if (route !== 'log') render(); if (manual) toast('تحدّث');
  } catch (e) { if (e.status === 401) { toast('المفتاح انتهى. كلّم المدير.', true); } else if (manual) toast(errMsg(e), true); }
}
setInterval(() => { if (document.visibilityState === 'visible' && db.members && me) refresh(); }, 90000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && db.members && me) refresh(); });

(async () => {
  app('<div class="login"><div class="logo">eazy<b>BIM</b> · الفريق</div></div>');
  if (DEMO) { me = localStorage.getItem('ez_demo_me') || ''; try { await boot(); } catch (e) { app(`<div class="empty">${esc(e.message)}</div>`); } return; }
  const s = loadSession();
  if (s && s.token) {
    SES = s; GH.token = s.token; me = s.me;
    try { await boot(); return; } catch (e) { if (e.status !== 401 && e.status !== 404) { toast(errMsg(e), true); } }
    GH.token = ''; SES = null; me = ''; localStorage.removeItem('ez_s'); sessionStorage.removeItem('ez_s');
  }
  try { const t = await authGet('t.json'); t ? loginView() : setupView(); }
  catch (e) { loginView(e.status === 403 ? 'GitHub زحمة الحين، جرّب بعد دقيقة' : errMsg(e)); }
})();
