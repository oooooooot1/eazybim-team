/* نظام فريق eazyBIM: الأساس (الإعدادات، الأدوات، التخزين، الحسابات) */
'use strict';
const CFG = { owner: 'oooooooot1', repo: 'eazybim-team-data', branch: 'main' };
const AUTH = { owner: 'oooooooot1', repo: 'eazybim-team-auth', branch: 'main' };
const FILES = ['members', 'settings', 'tasks', 'decisions', 'launch', 'daily', 'files', 'minutes', 'chat', 'offices', 'feedback', 'ops', 'meetings', 'production'];
const OBJ = new Set(['settings', 'chat', 'ops']);
const DEMO = /[?&]demo\b/.test(location.search);
const API = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('api')) || 'https://api.github.com';

const TSTAT = ['مقترحة', 'لم تبدأ', 'قيد التنفيذ', 'بانتظار الموافقة', 'بانتظار رد', 'مؤجلة', 'مكتملة', 'ملغاة'];
const OTYPE = ['قرار', 'أمر/توجيه', 'ملاحظة', 'تنفيذ', 'مناقشة', 'تأجيل', 'إلغاء', 'موافقة', 'رفض'];
const OSTAT = ['ساري', 'تغيّر', 'انتهى'];
const CHAN = ['اجتماع', 'محادثة النظام', 'واتساب', 'مكالمة', 'وجهًا لوجه', 'إيميل'];
const ACCESS = { viewer: 'مشاهد', admin: 'أدمن', super: 'سوبر أدمن' };
const FILECATS = ['عام', 'المنصة والتقنية', 'التسويق', 'التصاميم', 'العقود والقانوني', 'المحاضر والاجتماعات', 'المالية'];

/* ---------- أدوات ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const addDays = (d, n) => { const x = new Date(d + 'T00:00'); x.setDate(x.getDate() + n); return iso(x); };
const dayDiff = (a, b) => Math.round((new Date(a.slice(0, 10) + 'T00:00') - new Date(b.slice(0, 10) + 'T00:00')) / 864e5);
const nowStamp = () => new Date().toISOString();
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function dShort(d) { if (!d) return ''; const x = new Date(d.slice(0, 10) + 'T00:00'); return `${x.getDate()} ${AR_MON[x.getMonth()]}`; }
function nice(d) {
  if (!d) return ''; const df = dayDiff(d, today());
  return df === 0 ? 'اليوم' : df === -1 ? 'أمس' : df === 1 ? 'بكرة' : dShort(d);
}
function longDay(d) { const x = new Date(d.slice(0, 10) + 'T00:00'); return `${AR_DAYS[x.getDay()]} ${x.getDate()} ${AR_MON[x.getMonth()]} ${x.getFullYear()}`; }
function stamp(s) {
  if (!s) return ''; const d = new Date(s); if (isNaN(d)) return nice(s);
  const h = d.getHours(), m = pad(d.getMinutes()), ap = h < 12 ? 'ص' : 'م', hh = ((h + 11) % 12) + 1;
  return `${nice(iso(d))} · ${hh}:${m} ${ap}`;
}
function nextId(arr, p, w = 3) { const m = arr.reduce((a, x) => Math.max(a, +(String(x.id || '').split('-')[1] || 0)), 0); return `${p}-${String(m + 1).padStart(w, '0')}`; }
/* تنبيه فيه زر «تراجع» (6 ثواني) */
function toastUndo(msg, fn) { const t = $('#toast'); t.innerHTML = `${esc(msg)} <button class="tundo">تراجع</button>`; t.className = 'toast'; t.hidden = false; clearTimeout(toast.h);
  t.querySelector('.tundo').onclick = () => { t.hidden = true; fn(); }; toast.h = setTimeout(() => t.hidden = true, 6500); }
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, err ? 6000 : 2300); }
const PALETTE = ['#1565D8', '#0E9F8E', '#7C3AED', '#C2410C', '#0369A1', '#BE185D', '#4D7C0F', '#B45309'];
function color(n) { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; }
function initial(n) { return (String(n || '؟').replace(/^(أبو|ابو)\s*/, '').trim()[0]) || '؟'; }
function av(name, size) {
  const m = (db.members || []).find(x => x.name === name), s = size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px;` : '';
  if (m && m.photo) return `<span class="av" style="${s}background-image:url('${esc(m.photo)}')" title="${esc(name)}"></span>`;
  return `<span class="av" style="${s}background:${color(name || '؟')}" title="${esc(name || '')}">${esc(initial(name))}</span>`;
}
const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' م.ب' : Math.max(1, Math.round(b / 1024)) + ' ك.ب';

/* أيقونات (خطوط بسيطة) */
const IC = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
  orders: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  minutes: '<path d="M4 4h12l4 4v12H4z"/><path d="M8 9h6M8 13h8M8 17h8"/><path d="M15 4v4h4"/>',
  reports: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  launch: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2c.8-.8.8-2.2 0-3s-2.2-.8-3 0z"/><path d="M12 15l-3-3a15 15 0 0 1 9-9c2 0 3 1 3 3a15 15 0 0 1-9 9z"/><path d="M9 12H4l3-4h5M12 15v5l4-3v-5"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5a5 5 0 0 1 4.5 5"/>',
  files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>', check: '<path d="M20 6L9 17l-5-5"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', layers: '<path d="M12 2l10 6-10 6L2 8z"/><path d="M2 16l10 6 10-6"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>',
  cu2: '<path d="m6 13 6-6 6 6M6 19l6-6 6 6"/>', cu1: '<path d="m6 15 6-6 6 6"/>', chl: '<path d="m15 6-6 6 6 6"/>', chr: '<path d="m9 6 6 6-6 6"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', spin: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/>', loader: '<path d="M21 12a9 9 0 1 1-6.2-8.6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M3 21v-5h5"/>', history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  word: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M8 12l1.5 6 2.5-5 2.5 5 1.5-6"/>',
  up: '<path d="M18 15l-6-6-6 6"/>', dup: '<path d="M7 17l5-5 5 5M7 11l5-5 5 5"/>', down: '<path d="M6 9l6 6 6-6"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', star: '<path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>', db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', board: '<rect x="3" y="3" width="7" height="18" rx="1.5"/><rect x="14" y="3" width="7" height="11" rx="1.5"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24">${IC[n] || ''}</svg>`;

/* ---------- التخزين ---------- */
const b64e = s => { const b = typeof s === 'string' ? new TextEncoder().encode(s) : s; let x = ''; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(x); };
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const GH = {
  token: '',
  async api(path, opt = {}) {
    const r = await fetch(API + path, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + this.token, 'X-GitHub-Api-Version': '2022-11-28', ...(opt.headers || {}) } });
    if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
    return r.status === 204 ? null : (opt.raw ? r : r.json());
  },
  async get(path) {
    try { const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/${path}?ref=${CFG.branch}&t=${Date.now()}`); return { text: b64d(j.content), sha: j.sha }; }
    catch (e) { if (e.status === 404) return { text: null, sha: undefined }; throw e; }
  },
  async put(path, content, sha, msg) {
    const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: msg, content: b64e(content), sha, branch: CFG.branch }) });
    return j.content.sha;
  },
  async del(path, sha, msg) { return this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message: msg, sha, branch: CFG.branch }) }); },
  async blob(path) { const r = await this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/${path}?ref=${CFG.branch}`, { raw: true, headers: { Accept: 'application/vnd.github.raw+json' } }); return r.blob(); },
  async meta(path) { const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/contents/${path}?ref=${CFG.branch}&t=${Date.now()}`, { headers: { Accept: 'application/vnd.github.object+json' } }).catch(() => null); return j; },
  async log(n = 100) {
    const out = [];
    for (let p = 1; out.length < n && p <= Math.ceil(n / 100); p++) {
      const j = await this.api(`/repos/${CFG.owner}/${CFG.repo}/commits?per_page=100&page=${p}&sha=${CFG.branch}`);
      out.push(...j.map(c => ({ at: c.commit.author.date, msg: c.commit.message }))); if (j.length < 100) break;
    }
    return out.slice(0, n);
  },
  /* الملفات الكبيرة (لين 100 ميقا): Git Data API بدل contents */
  async putBig(path, bytes, msg) {
    const R = `/repos/${CFG.owner}/${CFG.repo}`, J = (u, method, body) => this.api(R + u, { method, body: JSON.stringify(body) });
    const blob = await J('/git/blobs', 'POST', { content: b64e(bytes), encoding: 'base64' });
    for (let i = 0; i < 6; i++) {
      const ref = await this.api(`${R}/git/ref/heads/${CFG.branch}?t=${Date.now()}`), base = ref.object.sha, cm = await this.api(`${R}/git/commits/${base}`);
      const tree = await J('/git/trees', 'POST', { base_tree: cm.tree.sha, tree: [{ path, mode: '100644', type: 'blob', sha: blob.sha }] });
      const nc = await J('/git/commits', 'POST', { message: msg, tree: tree.sha, parents: [base] });
      try { await J(`/git/refs/heads/${CFG.branch}`, 'PATCH', { sha: nc.sha }); return blob.sha; }
      catch (e) { if (e.status !== 422 && e.status !== 409) throw e; await new Promise(r => setTimeout(r, 400 + Math.random() * 900)); }
    }
    throw new Error('الرفع تعارض مع تعديلات ثانية. جرّب مرة ثانية');
  },
  async head() { const b = await this.api(`/repos/${CFG.owner}/${CFG.repo}/branches/${CFG.branch}`); return b.commit.sha; }
};
const LOCAL = {
  async get(path) {
    const k = 'ezd_' + path; let v = localStorage.getItem(k);
    if (v === null) { const r = await fetch('demo/' + path.replace(/^data\//, '')); if (!r.ok) return { text: null }; v = await r.text(); try { localStorage.setItem(k, v); } catch { } }
    return { text: v, sha: 'l' };
  },
  async put(path, content, sha, msg) {
    if (typeof content !== 'string') content = '[binary]';
    try { localStorage.setItem('ezd_' + path, content); } catch { }
    const l = JSON.parse(localStorage.getItem('ezd__log') || '[]'); l.unshift({ at: nowStamp(), msg }); localStorage.setItem('ezd__log', JSON.stringify(l.slice(0, 100))); return 'l';
  },
  async del(path) { localStorage.removeItem('ezd_' + path); },
  async blob() { return new Blob(['(تجربة)']); },
  async putBig(path, bytes, msg) { return this.put(path, bytes, undefined, msg); },
  async log() { return JSON.parse(localStorage.getItem('ezd__log') || '[]'); },
  async head() { return 'l'; }
};
const store = DEMO ? LOCAL : GH;

const db = {}; let me = ''; let SES = null; let lastSync = null; let lastHead = '';
async function loadAll() {
  const r = await Promise.all(FILES.map(f => store.get(`data/${f}.json`)));
  FILES.forEach((f, i) => db[f] = r[i].text ? JSON.parse(r[i].text) : (OBJ.has(f) ? {} : []));
  project(); lastSync = new Date();
}
async function mutate(name, fn, msg) { return mutatePath(`data/${name}.json`, OBJ.has(name) ? {} : [], fn, msg, d => { db[name] = d; project(); }); }
async function mutatePath(path, def, fn, msg, done) {
  for (let a = 0; a < 8; a++) {
    if (a) await new Promise(r => setTimeout(r, 150 * a + Math.random() * 400)); // انتظار عشوائي يفك التزاحم لما أكثر من واحد يحفظ بنفس اللحظة
    const { text, sha } = await store.get(path);
    const data = text ? JSON.parse(text) : JSON.parse(JSON.stringify(def));
    const out = fn(data);
    try { await store.put(path, JSON.stringify(data, null, 1), sha, `${me}: ${msg}`); done && done(data); lastSync = new Date(); return out; }
    catch (e) { if (e.status === 409 || e.status === 422) continue; throw e; }
  }
  throw new Error('تعارض في الحفظ، جرّب مرة ثانية');
}
function errMsg(e) {
  if (e.status === 401) return 'مفتاح النظام انتهى. السوبر أدمن يجدّده من الإعدادات.';
  if (e.status === 403) return 'GitHub رفض الطلب (زحمة أو صلاحية). جرّب بعد دقيقة.';
  if (e.status === 404) return 'ما لقيت البيانات.';
  if (!navigator.onLine) return 'ما فيه إنترنت.';
  return e.message || 'صار خطأ';
}
async function act(fn, ok = 'انحفظ') { try { const r = await fn(); if (ok) toast(ok); render(); return r; } catch (e) { console.error(e); toast(errMsg(e), true); } }

/* ---------- الصلاحيات ---------- */
/* الصلاحيات: فريق (مدير، تسويق، تقنية) × مستوى (أدمن، سوبر أدمن)، أو مشاهد مستقل */
const RAW = {}, PROJ = {};
const SCOPES = { 'الإدارة': 'مدير', 'التسويق': 'تسويق', 'التقني': 'تقنية' };
const ROLES = [['super', 'الإدارة'], ['admin', 'الإدارة'], ['super', 'التسويق'], ['admin', 'التسويق'], ['super', 'التقني'], ['admin', 'التقني'], ['viewer', '']];
const rawM = () => RAW.members || db.members || [];
const memOf = n => rawM().find(m => m.name === n);
const scopeOf = m => !m || !m.access || m.access === 'viewer' ? '' : (m.scope || m.team || '');
const roleName = (a, sc) => a === 'viewer' || !a ? 'مشاهد مستقل' : `${ACCESS[a]} ${SCOPES[sc] || sc}`;
const roleLabel = m => m ? roleName(m.access, scopeOf(m)) : '';
const meM = () => rawM().find(m => m.name === me) || {};
const access = () => meM().access || 'viewer';
const myScope = () => scopeOf(meM());
const isViewer = () => access() === 'viewer';
const seeAll = () => isViewer() || myScope() === 'الإدارة';
const canEdit = () => access() === 'admin' || access() === 'super';
const isSuper = () => access() === 'super' && myScope() === 'الإدارة';
const isLead = () => access() === 'super';
/* الموافقة: الأدمن يخلّص، وسوبر أدمن فريقه يوافق، وبعدها بس تنقفل وتوصل للإدارة. ما فيه سوبر بالفريق؟ سوبر أدمن المدير */
const WAIT = 'بانتظار الموافقة';
function approversOf(n) {
  const m = memOf(n); if (!m) return []; const all = rawM().filter(x => x.access === 'super' && x.name !== n);
  const mine = all.filter(x => scopeOf(x) === scopeOf(m) || (m.team && x.team === m.team)), L = mine.length ? mine : all.filter(x => scopeOf(x) === 'الإدارة');
  const vis = L.filter(x => !x.hidden); return (vis.length ? vis : L).map(x => x.name);
}
const needsOk = n => ((db.settings || {}).rules || {}).leadApproval !== false && !!n && (memOf(n) || {}).access === 'admin' && approversOf(n).length > 0;
const okNames = n => approversOf(n).join(' أو ') || 'السوبر أدمن';
const myOk = t => t.status === WAIT && approversOf(t.owner).includes(me);
const canOk = t => !!t && t.status === WAIT && t.owner !== me && (isSuper() || approversOf(t.owner).includes(me));
/* المحاضر والملفات: السوبر أدمن بس يكتب ويرفع، ويحدد لمين (الكل، فريق، أو الإدارة) */
const AUDL = { 'الكل': 'الكل', 'التسويق': 'فريق التسويق', 'التقني': 'فريق التقنية', 'الإدارة': 'الإدارة فقط' };
const audOpts = k => isSuper() ? Object.entries(AUDL).filter(([v]) => k !== 'f' || v !== 'الكل') : isLead() && AUDL[myScope()] ? [[myScope(), AUDL[myScope()]]] : [];
const audOf = x => x.team || (scopeOf(memOf(x.createdBy)) === 'الإدارة' || !x.createdBy ? 'الكل' : scopeOf(memOf(x.createdBy)));
/* الملفات ما فيها «الكل»: التسويق لهم، والتقنية لهم، والإدارة تشوف الاثنين */
const fileAud = x => x.team && x.team !== 'الكل' ? x.team : (scopeOf(memOf(x.createdBy)) || 'الإدارة');
const canWriteItem = x => !!x && (isSuper() || (isLead() && (x.createdBy === me || audOf(x) === myScope())));
/* كل فريق يشوف بياناته بس: التسويق ما يشوف شي عن التقنية والعكس. الإدارة والمشاهد يشوفون الكل */
function scopeFilter(f, d) {
  // عضو مخفي (المدير العام): ما يطلع لأحد غير نفسه، لا في الفريق ولا القوائم ولا المحادثات
  if (f === 'members' && Array.isArray(d)) d = d.filter(m => !m.hidden || m.name === me);
  if (!me || !Array.isArray(d) || !memOf(me) || seeAll()) return d;
  const my = myScope(), sc = n => scopeOf(memOf(n)), tm = n => (memOf(n) || {}).team || '';
  const mine = x => [x.owner, x.assignee, x.createdBy, x.member, x.requestedBy].includes(me);
  if (f === 'members') return d.filter(m => m.name === me || scopeOf(m) === 'الإدارة' || m.team === my || scopeOf(m) === my);
  if (f === 'tasks') return d.filter(t => t.owner === me || (t.owner ? tm(t.owner) === my : t.team === my));
  if (f === 'launch') return [];
  if (f === 'offices') return my === 'التسويق' ? d : [];
  if (f === 'feedback') return my === 'التقني' ? d : [];
  if (f === 'production') return my === 'التسويق' ? d : [];
  if (f === 'meetings') return d.filter(x => x.team === my || x.team === meM().team);
  if (f === 'files') return d.filter(x => x.createdBy === me || fileAud(x) === my);
  if (['decisions', 'minutes', 'files', 'daily'].includes(f)) return d.filter(x => { if (x.team) return mine(x) || x.team === 'الكل' || x.team === my; const s = x.team || sc(x.createdBy || x.member); return mine(x) || !(x.createdBy || x.member || x.team) || s === 'الإدارة' || s === my || (x.assignee && (sc(x.assignee) === my || tm(x.assignee) === my)); });
  return d;
}
function project() {
  FILES.forEach(f => { if (db[f] !== undefined && db[f] !== PROJ[f]) RAW[f] = db[f]; });
  FILES.forEach(f => { if (RAW[f] !== undefined) db[f] = PROJ[f] = scopeFilter(f, RAW[f]); });
}
const S = () => db.settings || {};
const PRIS = () => S().priorities || [{ name: 'عاجل', color: '#DC2626', sla: 1 }, { name: 'مرتفع', color: '#EA580C', sla: 3 }, { name: 'متوسط', color: '#D97706', sla: 7 }, { name: 'منخفض', color: '#16A34A', sla: 14 }];
const priOf = n => PRIS().find(p => p.name === n) || { name: n || '—', color: '#94A3B8', sla: 7 };

/* ---------- الحسابات المشفّرة ----------
   مفتاح GitHub مشفّر بمفتاح الفريق K في t.json، وكل حساب u/<sha256>.json فيه K مشفّر بكلمة مروره. */
const ITER = 310000, TE = new TextEncoder();
const bytesB64 = u => { let x = ''; for (const b of u) x += String.fromCharCode(b); return btoa(x); };
const b64Bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const normU = u => u.normalize('NFC').trim().toLowerCase();
async function sha(s) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', TE.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function pwKey(pw, salt) { const base = await crypto.subtle.importKey('raw', TE.encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
const rawKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj))); return { iv: bytesB64(iv), ct: bytesB64(new Uint8Array(ct)) }; }
async function unseal(key, box) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64Bytes(box.iv) }, key, b64Bytes(box.ct)); return JSON.parse(new TextDecoder().decode(pt)); }
async function userBlob(pw, payload) { const salt = crypto.getRandomValues(new Uint8Array(16)); return { v: 1, iter: ITER, salt: bytesB64(salt), ...(await seal(await pwKey(pw, salt), payload)) }; }
async function openUser(blob, pw) { return unseal(await pwKey(pw, b64Bytes(blob.salt)), blob); }
function genPw() { const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(10)); const s = [...r].map(x => A[x % A.length]).join(''); return s.slice(0, 5) + '-' + s.slice(5); }
const pwOk = p => p.length >= 8 && /\d/.test(p) && /[^\d]/.test(p);
async function authGet(path) {
  const h = { Accept: 'application/vnd.github+json' }; if (GH.token) h.Authorization = 'Bearer ' + GH.token;
  const r = await fetch(`${API}/repos/${AUTH.owner}/${AUTH.repo}/contents/${path}?ref=${AUTH.branch}&t=${Date.now()}`, { headers: h, cache: 'no-store' });
  if (r.status === 404) return null; if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  const j = await r.json(); return { data: JSON.parse(b64d(j.content)), sha: j.sha };
}
const authPut = (path, data, sha, msg) => GH.api(`/repos/${AUTH.owner}/${AUTH.repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: msg, content: b64e(JSON.stringify(data)), sha, branch: AUTH.branch }) });
const authDel = (path, sha, msg) => GH.api(`/repos/${AUTH.owner}/${AUTH.repo}/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message: msg, sha, branch: AUTH.branch }) });
const uPath = async u => `u/${await sha(normU(u))}.json`;
function saveSession(s, remember) { SES = s; GH.token = s.token; me = s.me; sessionStorage.setItem('ez_s', JSON.stringify(s)); if (remember) localStorage.setItem('ez_s', JSON.stringify(s)); else localStorage.removeItem('ez_s'); }
function loadSession() { try { return JSON.parse(localStorage.getItem('ez_s') || sessionStorage.getItem('ez_s') || 'null'); } catch { return null; } }
function logout() { if (typeof releaseLock === 'function') releaseLock(); localStorage.removeItem('ez_s'); sessionStorage.removeItem('ez_s'); localStorage.removeItem('ez_demo_me'); location.reload(); }
async function login(u, pw, remember) {
  const f = await authGet(await uPath(u)); if (!f) throw new Error('اسم المستخدم أو كلمة المرور غلط');
  let p; try { p = await openUser(f.data, pw); } catch { throw new Error('اسم المستخدم أو كلمة المرور غلط'); }
  const t = await authGet('t.json'); if (!t) throw new Error('النظام ما انجهّز');
  const { token } = await unseal(await rawKey(b64Bytes(p.k)), t.data);
  saveSession({ token, k: p.k, me: p.member, u: normU(u) }, remember);
}

/* ---------- سجل النشاط: مين دخل، ومين فتح وش (يتجمّع ويتحفظ كل دقيقتين بتعديل واحد) ---------- */
let ACT = [], actLast = '';
function track(a) { if (!me || DEMO) return; a = String(a).slice(0, 140); if (a === actLast) return; actLast = a; ACT.push({ by: me, at: nowStamp(), a }); }
async function flushAct() {
  if (!ACT.length || !me || DEMO || flushAct.busy) return; flushAct.busy = true; const b = ACT; ACT = [];
  try { await mutatePath('data/activity.json', [], arr => { arr.push(...b); if (arr.length > 3000) arr.splice(0, arr.length - 3000); }, 'نشاط'); }
  catch { ACT = b.concat(ACT); } finally { flushAct.busy = false; }
}
setInterval(flushAct, 120000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAct(); });
