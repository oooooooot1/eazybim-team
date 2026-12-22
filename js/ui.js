/* نظام فريق eazyBIM: الهيكل (القائمة، الشريط العلوي، النوافذ، التنبيهات، البحث) */
'use strict';
/* الصفحات ومين يشوفها: v = مشاهد، a = أدمن، s = سوبر أدمن */
const NAV = [
  ['home', 'لوحة التحكم', 'home', 'v'],
  ['mkt', 'التسويق', 'mega', 'v'],
  ['prod', 'إنتاج التسويق', 'prod', 'v'],
  ['tech', 'التقنية', 'code', 'v'],
  ['tasks', 'المهام والأولويات', 'tasks', 'a', 'hide'],
  ['orders', 'سجل الأوامر والقرارات', 'orders', 'a'],
  ['reports', 'التقارير والمتابعة', 'reports', 'a'],
  ['meetings', 'الاجتماعات اليومية', 'meetings', 'v'],
  ['minutes', 'المحاضر', 'minutes', 'a'],
  ['launch', 'خطة الإطلاق', 'launch', 'a', 'hide'],
  ['team', 'الفريق والصلاحيات', 'team', 'a'],
  ['files', 'الملفات والمستندات', 'files', 'a'],
  ['settings', 'الإعدادات', 'settings', 's'],
  ['member', 'الملف الشخصي', 'user', 'v', 'hide'],
];
const LV = { viewer: 0, admin: 1, super: 2 }, NEED = { v: 0, a: 1, s: 2 };
const allowed = r => { if (r === 'account') return true; const n = NAV.find(x => x[0] === r); if (!n) return false;
  if (n[3] === 's') return isSuper(); if (r === 'meetings') return seeTeams().length > 0; if (r === 'prod') return prSee(); if (r === 'mkt') return seeAll() || myScope() === 'التسويق'; if (r === 'tech') return seeAll() || myScope() === 'التقني'; return true; };
let route = 'home', q = {};
function parseRoute() {
  const h = location.hash.replace(/^#\/?/, ''); const [r, s] = h.split('?');
  route = NAV.some(n => n[0] === r) || r === 'account' ? r : 'home'; q = Object.fromEntries(new URLSearchParams(s || ''));
  if (!allowed(route)) route = 'home';
}
function go(r, params) { const h = '#/' + r + (params && Object.keys(params).length ? '?' + new URLSearchParams(params) : ''); if (location.hash === h) { parseRoute(); render(); } else location.hash = h; }
function setQ(patch) { const n = { ...q, ...patch }; Object.keys(n).forEach(k => (n[k] === '' || n[k] == null) && delete n[k]); history.replaceState(null, '', '#/' + route + (Object.keys(n).length ? '?' + new URLSearchParams(n) : '')); q = n; render(); }
window.addEventListener('hashchange', () => { if (typeof leaveEditor === 'function' && !leaveEditor()) return; parseRoute(); render(); window.scrollTo(0, 0); });

/* ---------- المهام: حالات ومساعدات ---------- */
const isClosed = t => t.status === 'مكتملة' || t.status === 'ملغاة';
const isOpen = t => !isClosed(t) && t.status !== 'مقترحة';
function tState(t) {
  if (isClosed(t)) return 'closed';
  if (t.status === 'مؤجلة') return t.reviewOn && t.reviewOn <= today() ? 'review' : 'parked';
  if (t.status === WAIT && t.sentAt && (!t.due || t.sentAt.slice(0, 10) <= t.due)) return 'ok'; // خلّصها في موعدها وينتظر الموافقة: ما تنحسب متأخرة
  if (!t.due) return 'none'; const d = dayDiff(t.due, today());
  return d < 0 ? 'late' : d === 0 ? 'today' : d <= 2 ? 'soon' : 'ok';
}
const ST_CLASS = { 'مقترحة': 'violet', 'لم تبدأ': 'grey', 'قيد التنفيذ': '', 'بانتظار الموافقة': 'amber', 'بانتظار رد': 'orange', 'مؤجلة': 'teal', 'مكتملة': 'green', 'ملغاة': 'grey' };
const ST_ICON = { 'مقترحة': 'bulb', 'لم تبدأ': 'pause', 'قيد التنفيذ': 'spin', 'بانتظار الموافقة': 'search', 'بانتظار رد': 'clock', 'مؤجلة': 'history', 'مكتملة': 'check', 'ملغاة': 'x' };
const stPill = s => `<span class="pill stp ${ST_CLASS[s] ?? 'grey'}">${esc(s)}${ic(ST_ICON[s] || 'pause', 'sm')}</span>`;
function priFlag(n) { if (!n) return '<span class="muted">—</span>'; const p = priOf(n), r = priRank(n); return `<span class="flag" style="color:${p.color};background:${p.color}12;border-color:${p.color}33">${esc(p.name)}${ic(r >= 3 ? 'cu1' : 'cu2', 'sm')}</span>`; }
function dueCell(t) {
  if (!t.due) return `<span class="muted">—</span>`; const s = tState(t);
  const c = s === 'late' ? 'var(--red)' : s === 'today' ? 'var(--orange)' : s === 'soon' ? 'var(--amber)' : 'var(--ink2)';
  const extra = s === 'late' ? ` <small>(متأخرة ${-dayDiff(t.due, today())} يوم)</small>` : '';
  return `<span class="due" style="color:${c}">${esc(dShort(t.due))}${extra}${ic('cal', 'sm')}</span>`;
}
const ownerCell = n => n ? `<span class="own">${av(n)}${esc(n)}</span>` : `<span class="muted" style="white-space:nowrap">بدون مسؤول</span>`;
const lateTasks = () => (db.tasks || []).filter(t => isOpen(t) && tState(t) === 'late');
const myOpen = () => (db.tasks || []).filter(t => isOpen(t) && t.owner === me);
const priRank = n => { const i = PRIS().findIndex(p => p.name === n); return i < 0 ? 9 : i; };
const sortTasks = arr => arr.slice().sort((a, b) => {
  const la = tState(a) === 'late' ? 0 : 1, lb = tState(b) === 'late' ? 0 : 1; if (la !== lb) return la - lb;
  if (priRank(a.priority) !== priRank(b.priority)) return priRank(a.priority) - priRank(b.priority);
  return (a.due || '9999').localeCompare(b.due || '9999') || a.id.localeCompare(b.id);
});
const phaseOf = id => (S().phases || []).find(p => p.id === id);
function phaseProgress(ph) {
  const items = [...(db.launch || []).filter(x => x.phase === ph.id), ...(db.tasks || []).filter(t => t.phase === ph.id && t.status !== 'ملغاة' && t.status !== 'مقترحة')];
  if (!items.length) { const tot = dayDiff(ph.end, ph.start) + 1, gone = dayDiff(today(), ph.start) + 1; return { pct: Math.max(0, Math.min(100, Math.round(gone / tot * 100))), n: 0, done: 0, byTime: true }; }
  const done = items.filter(x => x.status === 'مكتملة' || x.status === 'تم').length;
  return { pct: Math.round(done / items.length * 100), n: items.length, done };
}
function overallProgress() {
  const t = (db.tasks || []).filter(x => x.status !== 'ملغاة' && x.status !== 'مقترحة'), l = db.launch || [];
  const tot = t.length + l.length * 3, done = t.filter(x => x.status === 'مكتملة').length + l.filter(x => x.status === 'مكتملة' || x.status === 'تم').length * 3;
  return tot ? Math.round(done / tot * 100) : 0;
}
function activeToday(name) {
  const d = today(), hit = x => (x.updatedBy === name && (x.updatedAt || '').slice(0, 10) === d) || (x.createdBy === name && (x.createdAt || '').slice(0, 10) === d);
  return name === me || (db.daily || []).some(r => r.member === name && r.date === d) || (db.tasks || []).some(hit) || (db.decisions || []).some(hit) || (db.minutes || []).some(hit) || (db.files || []).some(hit);
}

/* ---------- الهيكل ---------- */
function shell(body) {
  const badge = { tasks: lateTasks().length, orders: dueReviews().length, prod: prodBadge() };
  const nav = NAV.filter(n => allowed(n[0]) && !n[4]).map(([k, l, i]) => `<a href="#/${k}" class="${route === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${badge[k] ? `<span class="cnt">${badge[k]}</span>` : ''}</a>`).join('');
  const n = notes(), nn = n.filter(x => x.fresh).length;
  return `<div class="shell"><aside class="side" id="side">
    <a class="logo" href="#/home"><img src="assets/logo-dark.png" alt="eazyBIM"></a>
    <div class="who" id="who" style="cursor:pointer" title="حسابي">${av(me, 46)}<div><b>${esc(me)}</b><small>${esc(roleLabel(meM()))}${DEMO ? ' · تجربة' : ''}</small></div></div>
    <nav class="nav">${nav}</nav>
    <div class="foot"><button class="chatbtn" data-chat>${ic('msg')}<span>المحادثات</span>${chatUnread() ? `<span class="cnt">${chatUnread()}</span>` : ''}</button></div>
  </aside><main>
    <div class="topbar">
      <button class="iconbtn burger" id="burger" title="القائمة">${ic('menu')}</button>
      <button class="iconbtn burger" data-chat title="المحادثات">${ic('msg')}${chatUnread() ? `<span class="dot">${chatUnread()}</span>` : ''}</button>
      ${canEdit() ? `<div class="search">${ic('search')}<input id="gs" type="search" placeholder="ابحث في المهام والأوامر والمحاضر والملفات…" autocomplete="off"></div>` : ''}
      ${canEdit() ? `<button class="btn soft daybtn" id="addDay">${ic('edit', 'sm')} سجّل إنجاز اليوم</button>` : ''}
      <span class="sp"></span>
      <span class="date">${ic('cal', 'sm')}${esc(longDay(today()))}</span>
      <button class="iconbtn" id="bell" title="التنبيهات">${ic('bell')}${nn ? `<span class="dot">${nn > 99 ? '99+' : nn}</span>` : ''}</button>
      ${isSuper() ? `<a class="iconbtn" href="#/settings" title="الإعدادات">${ic('settings')}</a>` : ''}
    </div>
    <div class="page">${body}</div></main></div>`;
}
const ph = (icon, title, sub, actions = '') => `<div class="ph"><div class="ic">${PH3D[icon] ? img3d(PH3D[icon]) : ic(icon, 'lg')}</div><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="sp"></span>${actions}</div>`;
const app = html => { $('#app').innerHTML = html; };

/* زر العين: يظهر ويخفي أي خانة كلمة مرور في النظام */
const EYE = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
function pwEyes() {
  document.querySelectorAll('input[type=password]:not([data-eye])').forEach(i => {
    i.dataset.eye = '1';
    const w = document.createElement('span'); w.className = 'pwrap';
    i.parentNode.insertBefore(w, i); w.appendChild(i);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'eye'; b.tabIndex = -1;
    b.title = 'إظهار'; b.setAttribute('aria-label', 'إظهار كلمة المرور'); b.innerHTML = EYE;
    b.onclick = () => { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? EYE_OFF : EYE; b.title = show ? 'إخفاء' : 'إظهار'; b.setAttribute('aria-label', (show ? 'إخفاء' : 'إظهار') + ' كلمة المرور'); i.focus(); };
    w.appendChild(b);
  });
}
new MutationObserver(pwEyes).observe(document.documentElement, { childList: true, subtree: true });

/* أي زر مقفول: الضغط عليه يقول السبب بدل ما يسكت */
document.addEventListener('click', e => { const l = e.target.closest('[data-lock]'); if (!l) return; e.preventDefault(); e.stopPropagation(); toast(l.dataset.lock); }, true);
const PAGES = () => ({ home: pHome, mkt: pMkt, prod: pProd, tech: pTech, tasks: pTasks, orders: pOrders, reports: pReports, meetings: pMeetings, minutes: pMinutes, launch: pLaunch, team: pTeam, member: pMember, files: pFiles, settings: pSettings, account: pAccount });
function render() {
  if (!db.members) return; project();
  // الدخول مربوط باسم المستخدم: لو اسم الشخص تغيّر من جهاز ثاني يلحقه هنا
  if (!DEMO && SES) { const byU = db.members.find(m => (m.username || '') === SES.u); if (byU && byU.name !== me) { me = byU.name; saveSession({ ...SES, me }, !!localStorage.getItem('ez_s')); } }
  if (!me || !db.members.some(m => m.name === me)) { if (DEMO) return pickMe(); return app(`<div class="login"><div class="card box">اسمك «${esc(me)}» مو موجود في الفريق. كلّم المدير. <button class="btn sm" onclick="logout()">خروج</button></div></div>`); }
  // الحساب انوقف أو تبدّل اسم مستخدمه من جهاز ثاني: هالجهاز يطلع على طول
  if (!DEMO && SES && (meM().username || '') !== SES.u) { localStorage.removeItem('ez_s'); sessionStorage.removeItem('ez_s'); GH.token = ''; return loginView('حسابك انوقف أو تغيّر دخوله. ادخل من جديد، أو كلّم المدير.'); }
  const y = window.scrollY; closePop(); if (route !== 'settings') { SD = null; pSettings.saved = ''; }
  if (route !== 'minutes') document.body.classList.remove('docbig');
  track('فتح صفحة: ' + ((NAV.find(n => n[0] === route) || [, 'حسابي'])[1]));
  app(shell(PAGES()[route]()));
  bindShell(); (PAGES()[route].bind || (() => { }))();
  bindCommon(document); fxAfterRender();
  if (render.keep) { window.scrollTo(0, y); render.keep = false; }
}
function bindShell() {
  $$('[data-chat]').forEach(b => b.onclick = () => { setSide(false); openChat(); });
  $('#who').onclick = e => { const a = e.currentTarget; if (isPhone()) setSide(false); acctMenu(a); };
  $('#burger').onclick = () => setSide(!$('#side').classList.contains('open'));
  $$('#side .nav a').forEach(a => a.addEventListener('click', () => setSide(false)));
  bindSideSwipe(); { const sc = $('#scrim'); if (sc) { sc.classList.toggle('on', false); sc.style.opacity = ''; } }
  $('#bell').onclick = e => bellPop(e.currentTarget);
  const ad = $('#addDay'); if (ad) ad.onclick = () => dailyModal();
  const gs = $('#gs'); if (gs) { gs.oninput = () => searchPop(gs); gs.onfocus = () => gs.value && searchPop(gs); }
}
function bindCommon(root) {
  $$('[data-task]', root).forEach(e => e.onclick = ev => { if (ev.target.closest('[data-done],[data-cyc],[data-reo],select')) return; ev.stopPropagation(); taskModal(e.dataset.task); });
  $$('[data-ord]', root).forEach(e => e.onclick = ev => { ev.stopPropagation(); orderModal(e.dataset.ord); });
  $$('[data-go]', root).forEach(e => e.onclick = ev => { ev.preventDefault(); const [r, p] = e.dataset.go.split('?'); go(r, Object.fromEntries(new URLSearchParams(p || ''))); });
  $$('[data-done]', root).forEach(e => e.onclick = ev => { ev.stopPropagation(); quickDone(e.dataset.done); });
}

/* ---------- نوافذ ونماذج ---------- */
function modal(html, bind, wide) {
  const m = $('#modal'); m.innerHTML = `<div class="dlg" ${wide ? 'style="width:min(980px,100%)"' : ''}>${html}</div>`; m.hidden = false;
  m.onmousedown = e => { if (e.target === m) close(); };
  document.onkeydown = e => { if (e.key === 'Escape') close(); };
  function close() { m.hidden = true; m.innerHTML = ''; document.onkeydown = null; if (refresh.dirty) { refresh.dirty = false; render.keep = true; render(); } }
  bind && bind(close); const first = m.querySelector('input:not([type=checkbox]):not([readonly]),textarea'); if (first && !first.value && !m.querySelector('.ro')) first.focus();
  return close;
}
/* القائمة الجانبية في الجوال: تنفتح وتنسكر بالزر أو بالسحب أو بالضغط برّاها */
const isPhone = () => matchMedia('(max-width:860px)').matches;
function setSide(open) {
  const s = $('#side'); if (!s) return; s.classList.toggle('open', open); s.style.transform = ''; s.style.transition = '';
  let sc = $('#scrim'); if (!sc) { sc = document.createElement('div'); sc.id = 'scrim'; sc.className = 'scrim'; sc.onclick = () => setSide(false); document.body.appendChild(sc); }
  sc.classList.toggle('on', open && isPhone()); sc.style.opacity = '';
}
function bindSideSwipe() {
  if (bindSideSwipe.done) return; bindSideSwipe.done = true;
  let x0 = 0, y0 = 0, mode = '', dx = 0;
  document.addEventListener('touchstart', e => {
    mode = ''; if (!isPhone() || e.touches.length !== 1) return; const t = e.touches[0], s = $('#side'); if (!s) return;
    x0 = t.clientX; y0 = t.clientY; dx = 0;
    if (s.classList.contains('open')) mode = 'close';
    else if (x0 > innerWidth - 22 && $('#modal').hidden && !$('.chat')) mode = 'open';
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!mode) return; const t = e.touches[0], s = $('#side'); if (!s) return; dx = t.clientX - x0;
    if (mode === 'open' || mode === 'close') {
      const dy = Math.abs(t.clientY - y0);
      if (dy > Math.abs(dx) && dy > 8) { mode = ''; return; }
      if (Math.abs(dx) < 8) return; mode = mode === 'open' ? 'drag-open' : 'drag-close'; s.style.transition = 'none';
    }
    const w = s.offsetWidth, off = mode === 'drag-close' ? Math.min(Math.max(dx, 0), w) : Math.min(Math.max(w * 1.05 + dx, 0), w * 1.05);
    s.style.transform = `translateX(${off}px)`;
    let sc = $('#scrim'); if (!sc) { setSide(false); sc = $('#scrim'); s.style.transition = 'none'; s.style.transform = `translateX(${off}px)`; }
    sc.classList.add('on'); sc.style.opacity = String(Math.max(0, 1 - off / w));
  }, { passive: true });
  document.addEventListener('touchend', () => {
    const s = $('#side'), m = mode; mode = ''; if (!s || !m.startsWith('drag')) return;
    const w = s.offsetWidth; setSide(m === 'drag-close' ? dx < w * 0.3 : dx < -w * 0.3);
  });
}
function popOver(anchor, html, bind) {
  closePop(); const r = anchor.getBoundingClientRect(), p = document.createElement('div');
  p.className = 'pop'; p.id = 'pop'; p.innerHTML = html; document.body.appendChild(p);
  if (isPhone()) {
    // في الجوال: لوحة تطلع من تحت فوق كل شي
    p.classList.add('sheet'); const bg = document.createElement('div'); bg.className = 'sheetbg'; bg.id = 'sheetbg'; bg.onclick = closePop; document.body.insertBefore(bg, p);
  } else {
    const w = p.offsetWidth; let left = Math.min(Math.max(8, r.left + r.width - w), innerWidth - w - 8);
    p.style.top = (r.bottom + scrollY + 8) + 'px'; p.style.left = left + 'px';
  }
  setTimeout(() => document.addEventListener('mousedown', outside), 0);
  function outside(e) { if (!p.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) closePop(); }
  closePop.fn = () => document.removeEventListener('mousedown', outside);
  bind && bind(p); return p;
}
function closePop() { const p = $('#pop'); if (p) p.remove(); const bg = $('#sheetbg'); if (bg) bg.remove(); if (closePop.fn) { closePop.fn(); closePop.fn = null; } }
function opts(list, val, blank) {
  return (blank !== false ? `<option value="">${esc(blank || '—')}</option>` : '') + list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
}
function form(rows, v) {
  return rows.map(row => `<div class="${row.length === 3 ? 'g3' : row.length === 2 ? 'g2' : ''}">${row.map(fd => {
    const val = v[fd.k] ?? fd.def ?? '';
    let inp;
    if (fd.t === 'area') inp = `<textarea id="f_${fd.k}" placeholder="${esc(fd.ph || '')}" ${fd.rows ? `style="min-height:${fd.rows * 26}px"` : ''}>${esc(val)}</textarea>`;
    else if (fd.t === 'sel') inp = `<select id="f_${fd.k}" ${fd.add && canEdit() ? `data-add="${fd.add}"` : ''}>${opts(fd.o, val, fd.blank)}${fd.add && canEdit() ? `<option value="__add">＋ إضافة جديد…</option>` : ''}</select>`;
    else if (fd.t === 'chk') inp = `<label style="display:flex;gap:8px;align-items:center;font-weight:700;margin-top:26px;cursor:pointer"><input type="checkbox" id="f_${fd.k}" style="width:auto" ${val ? 'checked' : ''}>${esc(fd.l)}</label>`;
    else inp = `<input id="f_${fd.k}" type="${fd.t || 'text'}" value="${esc(val)}" placeholder="${esc(fd.ph || '')}" ${fd.list ? `list="dl_${fd.k}"` : ''}>${fd.list ? `<datalist id="dl_${fd.k}">${fd.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`;
    return `<div class="field" id="w_${fd.k}">${fd.t === 'chk' ? '' : `<label class="l">${esc(fd.l)}${fd.req ? ' <span class="req">*</span>' : ''}</label>`}${inp}${fd.h ? `<div class="hint">${fd.h}</div>` : ''}</div>`;
  }).join('')}</div>`).join('');
}
/* «＋ إضافة جديد…» آخر أي قائمة (النوع، المرحلة، الفريق): يضيف بدون ما يروح للإعدادات */
const ADD_L = { types: 'التصنيف', phases: 'المرحلة', teams: 'الفريق', sections: 'القسم' };
document.addEventListener('focusin', e => { const sl = e.target.closest && e.target.closest('select[data-add]'); if (sl && sl.value !== '__add') sl.dataset.prev = sl.value; });
document.addEventListener('change', e => {
  const sl = e.target.closest && e.target.closest('select[data-add]'); if (!sl || sl.value !== '__add') return;
  const kind = sl.dataset.add, fld = sl.closest('.field'); sl.value = sl.dataset.prev || '';
  if (fld.querySelector('.addrow')) return fld.querySelector('.addrow input').focus();
  const row = document.createElement('div'); row.className = 'addrow';
  row.innerHTML = `<input placeholder="اسم ${esc(ADD_L[kind] || '')} الجديد" maxlength="60"><button type="button" class="btn sm">إضافة</button><button type="button" class="btn ghost sm" title="إلغاء">${ic('x', 'sm')}</button>`;
  fld.appendChild(row); const inp = row.querySelector('input'), [ok, no] = row.querySelectorAll('button'); inp.focus();
  no.onclick = () => row.remove();
  const save = async () => {
    const name = inp.value.replace(/\s+/g, ' ').trim(); if (!name) return inp.focus();
    ok.disabled = true; let val = name;
    try {
      await mutate('settings', st => {
        if (kind === 'phases') {
          const P = st.phases = st.phases || [], ex = P.find(p => p.name === name);
          if (ex) { val = ex.id; return; }
          const n = P.reduce((a, p) => Math.max(a, +String(p.id).slice(1) || 0), 0) + 1, ld = st.launchDate || addDays(today(), 14);
          val = 'P' + n; P.push({ id: val, name, start: today(), end: ld < today() ? addDays(today(), 7) : ld, color: PALETTE[n % PALETTE.length] });
        } else { const L = st[kind] = st[kind] || []; if (!L.includes(name)) L.push(name); }
      }, `أضاف ${ADD_L[kind] || ''}: ${name}`);
      const add = sl.querySelector('option[value="__add"]'), has = [...sl.options].some(o => o.value === val);
      if (!has) { const o = document.createElement('option'); o.value = val; o.textContent = name; sl.insertBefore(o, add); }
      sl.value = val; sl.dataset.prev = val; row.remove(); toast(`انضاف «${name}»`);
    } catch (err) { ok.disabled = false; toast(errMsg(err), true); }
  };
  ok.onclick = save; inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); save(); } if (ev.key === 'Escape') { ev.stopPropagation(); row.remove(); } };
});
function readForm(rows) { const o = {}; rows.flat().forEach(fd => { const e = $('#f_' + fd.k); if (e) o[fd.k] = fd.t === 'chk' ? e.checked : e.value === '__add' ? '' : e.value.trim(); }); return o; }
const names = () => (db.members || []).map(m => m.name);
const hist = x => x ? `<div class="hist">${x.createdBy ? `أضافها ${esc(x.createdBy)} ${esc(stamp(x.createdAt))}` : ''}${x.updatedBy ? ` · آخر تعديل ${esc(x.updatedBy)} ${esc(stamp(x.updatedAt))}` : ''}</div>` : '';
function confirmBox(text, yes = 'نعم') { return new Promise(res => { modal(`<h2>${ic('alert')} تأكيد</h2><p style="margin:0 0 6px">${text}</p><div class="acts"><button class="btn danger" id="y">${esc(yes)}</button><button class="btn ghost" id="n">إلغاء</button></div>`, c => { $('#y').onclick = () => { c(); res(true); }; $('#n').onclick = () => { c(); res(false); }; }); }); }

/* ---------- قائمة الحساب ---------- */
function acctMenu(anchor) {
  popOver(anchor, `<h4>${esc(me)} · ${esc(roleLabel(meM()))}</h4>
    <div class="pi" id="pm1">${ic('user')}<div><b>حسابي</b><div class="muted" style="font-size:12px">صورتك وبياناتك وكلمة المرور والتنبيهات</div></div></div>
    <div class="pi" id="pm3">${ic('logout')}<div><b>خروج من هالجهاز</b></div></div>`, p => {
    $('#pm1', p).onclick = () => { closePop(); go('account'); };
    $('#pm3', p).onclick = async () => { closePop(); if (await confirmBox('تطلع من النظام على هالجهاز؟', 'خروج')) logout(); };
  });
}

/* ---------- التنبيهات ---------- */
const dueReviews = () => (db.decisions || []).filter(d => d.status === 'ساري' && (d.type === 'تأجيل') && (!d.reviewOn || d.reviewOn <= today()));
function notes() {
  if (!db.tasks) return [];
  const N = S().notify || {}, seen = localStorage.getItem('ez_seen_' + me) || '', out = [];
  const add = (fresh, icon, text, at, open) => out.push({ fresh, icon, text, at, open });
  if (N.assigned !== false) (db.tasks || []).filter(t => t.owner === me && isOpen(t) && t.updatedBy && t.updatedBy !== me && (t.updatedAt || '') > seen)
    .forEach(t => add(true, t.returned ? 'refresh' : 'tasks', t.returned ? `↩ <b>${esc(t.returned.by)}</b> رجّع لك «${esc(t.title)}»: ${esc(t.returned.note)}` : `<b>${esc(t.updatedBy)}</b> حدّث مهمة لك: ${esc(t.title)}`, t.updatedAt, () => taskModal(t.id)));
  // إنجازات خلصت وأنت مو موجود: تبقى في الجرس لين تشوفها
  (db.tasks || []).filter(t => t.status === 'مكتملة' && (t.updatedAt || t.doneAt || '') > seen && (t.updatedBy || t.owner) !== me && watchDone(t) && dayDiff(today(), String(t.updatedAt || t.doneAt).slice(0, 10)) <= 7)
    .forEach(t => add(true, 'check', `✅ <b>${esc(t.owner)}</b> خلّص مهمته: ${esc(t.title)}`, t.updatedAt || t.doneAt, () => taskModal(t.id)));
  (db.tasks || []).filter(t => t.status === 'مكتملة' && t.owner === me && t.approvedBy && t.approvedBy !== me && (t.approvedAt || '') > seen)
    .forEach(t => add(true, 'check', `✅ <b>${esc(t.approvedBy)}</b> وافق على مهمتك: ${esc(t.title)}`, t.approvedAt, () => taskModal(t.id)));
  if (typeof offDue === 'function') (db.offices || []).filter(o => offDue(o) && (o.owner === me || (!o.owner && opsLead('التسويق')))).forEach(o => add(true, 'clock', `متابعة مكتب اليوم: <b>${esc(o.name)}</b>${o.followUp < today() ? ' (متأخرة)' : ''}`, o.followUp, () => go('mkt', { ot: 'offices', of: 'due' })));
  if (typeof fbModal === 'function') (db.feedback || []).filter(f => f.status === 'جديدة' && f.createdBy !== me && (f.createdAt || '') > seen && (opsLead('التقني') || meM().team === 'التقني')).forEach(f => add(true, 'bulb', `ملاحظة جديدة #${f.no || ''}: <b>${esc((f.text || '').slice(0, 70))}</b>${f.priority ? ' · ' + esc(f.priority) : ''}`, f.createdAt, () => fbModal(f.id)));
  if (typeof fbLate === 'function' && opsLead('التقني')) { const n = (db.feedback || []).filter(fbLate).length; if (n) add(true, 'alert', `<b>${n}</b> ملاحظة متأخرة عن موعدها`, today(), () => go('tech', { ot: 'fb', fs: 'late' })); }
  if (N.late !== false) myOpen().filter(t => tState(t) === 'late').forEach(t => add(true, 'alert', `مهمتك متأخرة: ${esc(t.title)} (موعدها ${esc(dShort(t.due))})`, t.due, () => taskModal(t.id)));
  if (N.mention !== false) (db.tasks || []).forEach(t => (t.comments || []).filter(c => c.by !== me && (c.text || '').includes('@' + me) && (c.at || '') > seen)
    .forEach(c => add(true, 'msg', `<b>${esc(c.by)}</b> ذكرك في «${esc(t.title)}»: ${esc(c.text.slice(0, 80))}`, c.at, () => taskModal(t.id))));
  if (N.review !== false) (db.tasks || []).filter(myOk)
    .forEach(t => add(true, 'eye', `⏳ <b>${esc(t.owner)}</b> خلّص وينتظر موافقتك: ${esc(t.title)}`, t.sentAt || t.updatedAt, () => taskModal(t.id)));
  if (N.orders !== false) {
    (db.decisions || []).filter(d => d.assignee === me && d.status === 'ساري' && d.createdBy !== me && (d.createdAt || '') > seen)
      .forEach(d => add(true, 'orders', `<b>${esc(d.who)}</b> (${esc(d.type)}): ${esc(d.text.slice(0, 90))}`, d.createdAt, () => orderModal(d.id)));
    if (canEdit()) dueReviews().forEach(d => add(true, 'history', `تأجيل يبي مراجعة: «${esc(d.text.slice(0, 70))}» (${esc(d.who)}${d.reviewOn ? '، موعدها ' + esc(dShort(d.reviewOn)) : '، بدون موعد'})`, d.reviewOn || d.date, () => orderModal(d.id)));
  }
  if (N.daily !== false && canEdit() && !autoDone(me).length && !(db.daily || []).some(r => r.member === me && r.date === today()) && new Date().getHours() >= 16)
    add(true, 'edit', 'إنجاز اليوم: الساعة 6 ينرسل لمديرك', today(), () => dailyModal());
  meetNotes(add, seen);
  return out.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
}
function bellPop(anchor) {
  const n = notes();
  popOver(anchor, `<h4>التنبيهات ${n.length ? `(${n.length})` : ''}</h4>${n.length ? n.slice(0, 40).map((x, i) => `<div class="pi ${x.fresh ? 'new' : ''}" data-n="${i}">${ic(x.icon)}<div style="font-size:13px">${x.text}</div></div>`).join('') : '<div class="empty">ما فيه شي جديد</div>'}`, p => {
    $$('[data-n]', p).forEach(e => e.onclick = () => { closePop(); n[+e.dataset.n].open(); });
  });
  localStorage.setItem('ez_seen_' + me, nowStamp());
}

/* ---------- البحث ---------- */
function searchPop(inp) {
  const s = inp.value.trim(); if (s.length < 2) return closePop();
  const has = x => String(x || '').toLowerCase().includes(s.toLowerCase()), R = [];
  (db.tasks || []).filter(t => has(t.title) || has(t.details) || has(t.id)).slice(0, 8).forEach(t => R.push([ic('tasks'), `${esc(t.title)} <span class="muted">· ${esc(t.id)} · ${esc(t.status)}</span>`, () => taskModal(t.id)]));
  (db.decisions || []).filter(d => has(d.text) || has(d.topic) || has(d.who)).slice(0, 6).forEach(d => R.push([ic('orders'), `${esc(d.who)}: ${esc(d.text.slice(0, 80))} <span class="muted">· ${esc(d.date)}</span>`, () => orderModal(d.id)]));
  (db.minutes || []).filter(m => has(m.title)).forEach(m => R.push([ic('minutes'), esc(m.title), () => go('minutes', { id: m.id })]));
  (db.minutes || []).length && R.push([ic('search'), `ابحث عن «${esc(s)}» داخل المحاضر`, () => go('minutes', { id: (db.minutes[0] || {}).id, find: s })]);
  (db.files || []).filter(f => has(f.name) || has(f.note)).slice(0, 5).forEach(f => R.push([ic('files'), esc(f.name), () => go('files', { s })]));
  (db.members || []).filter(m => has(m.name) || has(m.role)).forEach(m => R.push([ic('user'), `${esc(m.name)} <span class="muted">· ${esc(m.role)}</span>`, () => canProfile(m.name) ? go('member', { n: m.name }) : go('team')]));
  const p = popOver(inp, `<h4>نتائج «${esc(s)}»</h4>${R.length ? R.map((r, i) => `<div class="pi" data-r="${i}">${r[0]}<div style="font-size:13px">${r[1]}</div></div>`).join('') : '<div class="empty">ما لقيت شي</div>'}`, p => {
    $$('[data-r]', p).forEach(e => e.onclick = () => { closePop(); inp.value = ''; R[+e.dataset.r][2](); });
  });
  p.style.width = Math.max(380, inp.offsetWidth) + 'px';
  inp.onkeydown = e => { if (e.key === 'Escape') { closePop(); inp.blur(); } if (e.key === 'Enter' && R[0]) { closePop(); inp.value = ''; R[0][2](); } };
}

/* ---------- الدخول والتجهيز والحسابات ---------- */
const LOGO = `<img class="lg" src="assets/logo.png" alt="eazyBIM">`;
function loginView(err, info) {
  app(`<div class="login">${FLOAT3D}<div class="box">${LOGO}
    <div class="card"><h2>تسجيل الدخول</h2><div class="muted" style="margin:-8px 0 14px;font-size:13px">نظام إدارة فريق eazyBIM الداخلي</div>
      ${info ? `<div class="pill green" style="margin-bottom:10px">${esc(info)}</div>` : ''}
      <div class="field"><label class="l">اسم المستخدم</label><input id="lu" autocomplete="username" autocapitalize="none"></div>
      <div class="field"><label class="l">كلمة المرور</label><input id="lp" type="password" autocomplete="current-password"></div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:700;margin-bottom:14px;cursor:pointer"><input type="checkbox" id="lr" style="width:auto" checked> تذكّر هالجهاز</label>
      ${err ? `<div class="pill red" style="margin-bottom:12px;white-space:normal">${esc(err)}</div>` : ''}
      <button class="btn" id="go" style="width:100%;justify-content:center;padding:11px">دخول</button>
      <div class="hint" style="margin-top:12px;text-align:center">ما عندك حساب؟ اطلبه من المدير.</div></div></div></div>`);
  const go_ = async () => {
    const u = $('#lu').value, p = $('#lp').value; if (!u || !p) return;
    $('#go').disabled = true; $('#go').textContent = 'يتحقق…';
    try { await login(u, p, $('#lr').checked); await boot(); track('دخل النظام'); }
    catch (e) { loginView(e.status ? errMsg(e) : e.message); }
  };
  $('#go').onclick = go_; $('#lp').onkeydown = e => { if (e.key === 'Enter') go_(); };
  $('#lu').focus();
}
function setupView(err) {
  app(`<div class="login"><div class="box" style="width:min(560px,100%)">${LOGO}
    <div class="card"><h2>تجهيز النظام (مرة وحدة، للمدير بس)</h2>
      <div class="steps"><b>مفتاح GitHub (دقيقة):</b><ol>
        <li>افتح <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">صفحة المفتاح الجديد</a> وأنت داخل بحساب <b>${CFG.owner}</b>.</li>
        <li>Token name: <b>نظام الفريق</b> · Expiration: <b>1 year</b>.</li>
        <li>Repository access: <b>Only select repositories</b>: <b>${CFG.repo}</b> و<b>${AUTH.repo}</b>.</li>
        <li>Permissions → Repository permissions → <b>Contents: Read and write</b>، ثم <b>Generate token</b>.</li>
        <li>انسخه وحطه تحت. يتشفّر وما يطلع لأحد.</li></ol></div>
      <div class="field"><label class="l">مفتاح GitHub</label><input id="st" type="password" dir="ltr" placeholder="github_pat_…" autocomplete="off"></div>
      <button class="btn ghost" id="chk">تحقّق من المفتاح</button>
      <div id="s2" hidden style="margin-top:14px">
        <div class="field"><label class="l">أنت مين؟</label><select id="sm"></select></div>
        <div class="g2"><div class="field"><label class="l">اسم المستخدم حقك</label><input id="su" autocapitalize="none"></div>
        <div class="field"><label class="l">كلمة المرور</label><input id="sp" type="password"><div class="hint">8 أحرف أو أكثر، فيها أرقام وحروف.</div></div></div>
        <button class="btn" id="mk" style="width:100%;justify-content:center">جهّز النظام</button></div>
      ${err ? `<div class="pill red" style="margin-top:10px;white-space:normal">${esc(err)}</div>` : ''}</div></div></div>`);
  $('#chk').onclick = async () => {
    GH.token = $('#st').value.trim(); if (!GH.token) return;
    try {
      const d = await GH.get('data/members.json'); if (!d.text) throw Object.assign(new Error(), { status: 404 }); db.members = JSON.parse(d.text);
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
      const K = crypto.getRandomValues(new Uint8Array(32)), k = bytesB64(K), m = db.members.find(x => x.id === mid);
      await authPut('t.json', { v: 1, ...(await seal(await rawKey(K), { token: GH.token })) }, undefined, 'تجهيز النظام');
      await authPut(await uPath(u), await userBlob(pw, { k, member: m.name, u: normU(u) }), undefined, 'حساب جديد');
      saveSession({ token: GH.token, k, me: m.name, u: normU(u) }, true);
      await mutate('members', arr => { const x = arr.find(a => a.id === mid); x.username = normU(u); x.access = 'super'; x.scope = 'الإدارة'; }, 'جهّز النظام وسوّى حسابه');
      await boot();
    } catch (e) { setupView(e.message); }
  };
}
async function accountFor(m, mode) {
  if (DEMO) return toast('في وضع التجربة ما فيه حسابات');
  if (mode === 'off') {
    if (!await confirmBox(`توقف حساب ${esc(m.name)}؟ ما يقدر يدخل بعدها لين تسوي له حساب جديد.`, 'إيقاف')) return;
    return act(async () => {
      const p = await uPath(m.username), f = await authGet(p); if (f) await authDel(p, f.sha, 'إيقاف حساب');
      await mutate('members', arr => { arr.find(a => a.id === m.id).username = ''; }, `أوقف حساب ${m.name}`);
    }, 'انوقف الحساب');
  }
  const F = [[{ k: 'u', l: 'اسم المستخدم', req: 1, h: mode === 'reset' ? 'نفس اسمه، أو غيّره.' : 'بالإنجليزي أو العربي، مثل: osama' }, { k: 'p', l: 'كلمة المرور', req: 1, h: 'مولّدة قوية، يقدر يغيّرها من «حسابي».' }]];
  modal(`<h2>${ic('user')} ${mode === 'reset' ? 'كلمة مرور جديدة' : 'حساب جديد'} · ${esc(m.name)}</h2>${form(F, { u: m.username || '', p: genPw() })}
    <div class="acts"><button class="btn" id="sv">${mode === 'reset' ? 'حفظ' : 'سوِّ الحساب'}</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const { u, p } = readForm(F);
      if (!u) return toast('اكتب اسم المستخدم', true); if (!pwOk(p)) return toast('كلمة المرور: 8 أحرف أو أكثر، فيها أرقام وحروف', true);
      $('#sv').disabled = true;
      try {
        const np = await uPath(u), ex = await authGet(np), own = m.username && normU(u) === m.username;
        if (ex && !own) throw new Error('اسم المستخدم مأخوذ');
        await authPut(np, await userBlob(p, { k: SES.k, member: m.name, u: normU(u) }), ex ? ex.sha : undefined, mode === 'reset' ? 'كلمة مرور جديدة' : 'حساب جديد');
        if (m.username && !own) { const op = await uPath(m.username), of = await authGet(op); if (of) await authDel(op, of.sha, 'تغيير اسم مستخدم'); }
        await mutate('members', arr => { arr.find(a => a.id === m.id).username = normU(u); }, `${mode === 'reset' ? 'جدّد كلمة مرور' : 'سوّى حساب'} ${m.name}`);
        close();
        const msg = `هلا ${m.name}،\nهذا دخولك لنظام فريق eazyBIM:\n${location.origin + location.pathname}\nاسم المستخدم: ${normU(u)}\nكلمة المرور: ${p}\nبعد ما تدخل تقدر تغيّرها من «حسابي».`;
        modal(`<h2>${ic('check')} جاهز. أرسله لـ${esc(m.name)}</h2><textarea id="cp" style="min-height:150px">${esc(msg)}</textarea>
          <div class="hint">كلمة المرور ما تنحفظ عندنا ولا تطلع مرة ثانية. انسخها الحين، وأرسلها له بالخاص.</div>
          <div class="acts"><button class="btn" id="cpy">نسخ</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">واتساب</a><span class="sp"></span><button class="btn ghost" id="cx">تم</button></div>`, c2 => {
          $('#cx').onclick = () => { c2(); render(); };
          $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(msg); toast('انسخ'); } catch { $('#cp').select(); } };
        });
      } catch (e) { $('#sv').disabled = false; toast(e.status ? errMsg(e) : e.message, true); }
    };
  });
}
/* حسابات الكل بضغطة: اسم مستخدم + كلمة مرور مؤقتة لكل واحد، وأول ما يدخل يُجبر يضيف إيميله ويغيّر كلمة المرور */
const USUG = { 'أبو يوسف': 'abuyousef', 'ماهر اليماني': 'maher', 'يوني': 'yoni', 'لؤي الحجي': 'luay', 'أبو آدم': 'abuadam', 'أسامة بشير': 'osama' };
function bulkAccounts() {
  const L = rawM().filter(m => m.name !== me);
  modal(`<h2>${ic('shield')} حسابات الكل</h2>
    <div class="hint" style="margin-bottom:10px">لكل واحد اسم مستخدم وكلمة مرور مؤقتة. أول ما يدخل، النظام يجبره يضيف إيميله ويغيّر كلمة المرور. اللي عنده حساب ما ينلمس إلا لو أشّرت عليه (تنعطى له كلمة مرور جديدة).</div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th></th><th>الاسم</th><th>اسم المستخدم</th><th>الحالة</th></tr></thead><tbody>
    ${L.map(m => `<tr><td><input type="checkbox" data-bk="${m.id}" ${m.username ? '' : 'checked'}></td><td>${ownerCell(m.name)}</td><td><input data-bu="${m.id}" value="${esc(m.username || USUG[m.name] || ('user' + String(m.id).replace(/\D/g, '')))}" style="direction:ltr;max-width:180px"></td><td>${m.username ? '<span class="pill green">عنده حساب</span>' : '<span class="pill grey">بدون حساب</span>'}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="acts"><button class="btn" id="bkGo">${ic('check', 'sm')} سوِّ الحسابات</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#bkGo').onclick = async () => {
      const pick = L.filter(m => $(`[data-bk="${m.id}"]`).checked).map(m => ({ m, u: normU($(`[data-bu="${m.id}"]`).value) }));
      if (!pick.length) return toast('أشّر على واحد على الأقل', true);
      if (pick.some(x => !/^[a-z0-9._-]{3,}$/.test(x.u))) return toast('اسم المستخدم: 3 أحرف إنجليزية أو أرقام على الأقل', true);
      if (new Set(pick.map(x => x.u)).size !== pick.length) return toast('فيه اسمين مستخدم متكررين', true);
      if (DEMO) { close(); return bulkResult(pick.map(x => ({ ...x, p: genPw() }))); }
      $('#bkGo').disabled = true; $('#bkGo').textContent = 'يجهّز…';
      const done = [];
      try {
        for (const x of pick) {
          const np = await uPath(x.u), ex = await authGet(np), own = x.m.username && x.u === x.m.username;
          if (ex && !own) throw new Error(`اسم المستخدم «${x.u}» مأخوذ`);
          const p = genPw();
          await authPut(np, await userBlob(p, { k: SES.k, member: x.m.name, u: x.u }), ex ? ex.sha : undefined, 'حساب جديد');
          if (x.m.username && !own) { const op = await uPath(x.m.username), of = await authGet(op); if (of) await authDel(op, of.sha, 'تغيير اسم مستخدم'); }
          done.push({ ...x, p });
        }
      } catch (e) { toast(e.status ? errMsg(e) : e.message, true); }
      if (done.length) await mutate('members', arr => done.forEach(x => { const a = arr.find(y => y.id === x.m.id); if (a) { a.username = x.u; a.mustReset = true; } }), `سوّى حسابات: ${done.map(x => x.m.name).join('، ')}`);
      close(); if (done.length) bulkResult(done); render();
    };
  }, true);
}
function bulkResult(list) {
  const url = location.origin + location.pathname.replace(/index\.html$/, '');
  const one = x => `هلا ${x.m.name}،\nهذا دخولك لنظام فريق eazyBIM:\n${url}\nاسم المستخدم: ${x.u}\nكلمة المرور: ${x.p}\nأول ما تدخل بيطلب منك إيميلك وكلمة مرور جديدة.`;
  const all = list.map(one).join('\n\n— — —\n\n');
  modal(`<h2>${ic('check')} جاهزة: ${list.length} حساب</h2>
    <div class="lockbar" style="margin:0 0 12px">${ic('alert')} كلمات المرور تطلع هالمرة بس، وما تنحفظ في أي مكان. انسخها الحين وأرسل لكل واحد رسالته بالخاص.</div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>كلمة المرور المؤقتة</th><th></th></tr></thead><tbody>
    ${list.map((x, i) => `<tr><td>${ownerCell(x.m.name)}</td><td style="direction:ltr;text-align:right;font-weight:800">${esc(x.u)}</td><td style="direction:ltr;text-align:right;font-family:Consolas,monospace;font-weight:800">${esc(x.p)}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-c1="${i}">نسخ رسالته</button> <a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(one(x))}">واتساب</a></td></tr>`).join('')}
    </tbody></table></div>
    <div class="acts"><button class="btn" id="cAll">نسخ الكل</button><span class="sp"></span><button class="btn ghost" id="cx">تم، نسختها</button></div>`, close => {
    const cp = async t => { try { await navigator.clipboard.writeText(t); toast('انسخ'); } catch { toast('ما قدرت أنسخ، ظلّلها وانسخها بيدك', true); } };
    $$('[data-c1]').forEach(b => b.onclick = () => cp(one(list[+b.dataset.c1])));
    $('#cAll').onclick = () => cp(all);
    $('#cx').onclick = async () => { if (await confirmBox('متأكد إنك نسختها؟ ما تطلع مرة ثانية.', 'إيه، نسختها')) close(); else bulkResult(list); };
  }, true);
}
/* أول دخول: إيميل + كلمة مرور جديدة، ما تنقفل النافذة لين يخلّص */
function firstLogin() {
  const m = meM(); if (!m.mustReset || firstLogin.on) return; firstLogin.on = true;
  modal(`<h2>${ic('shield')} أهلًا ${esc(me)}، أول دخول</h2>
    <div class="hint" style="margin-bottom:12px">قبل ما تبدأ: أضف إيميلك، وغيّر كلمة المرور المؤقتة لكلمة مرور خاصة فيك.</div>
    <label class="fl">إيميلك<input id="fl_e" type="email" dir="ltr" placeholder="name@example.com" value="${esc(m.email || '')}"></label>
    <label class="fl">كلمة المرور الجديدة<input id="fl_p" type="password" dir="ltr" autocomplete="new-password"></label>
    <label class="fl">أكّد كلمة المرور<input id="fl_p2" type="password" dir="ltr" autocomplete="new-password"></label>
    <div class="hint">8 أحرف أو أكثر، فيها أرقام وحروف.</div>
    <div class="acts"><button class="btn" id="flGo">${ic('check', 'sm')} حفظ وابدأ</button><span class="sp"></span><button class="btn ghost" id="flOut">خروج</button></div>`, close => {
    const M = $('#modal'); M.onmousedown = null; document.onkeydown = null;
    $('#flOut').onclick = () => logout();
    $('#flGo').onclick = async () => {
      const e = $('#fl_e').value.trim(), p = $('#fl_p').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return toast('اكتب إيميل صحيح', true);
      if (!pwOk(p)) return toast('كلمة المرور: 8 أحرف أو أكثر، فيها أرقام وحروف', true);
      if (p !== $('#fl_p2').value) return toast('تأكيد كلمة المرور ما يطابق', true);
      $('#flGo').disabled = true;
      try {
        if (!DEMO) {
          const path = await uPath(SES.u), f = await authGet(path); if (!f) throw new Error('حسابك موقوف');
          await authPut(path, await userBlob(p, { k: SES.k, member: me, u: SES.u }), f.sha, 'أول دخول: كلمة مرور جديدة');
        }
        await mutate('members', arr => { const a = arr.find(x => x.name === me); if (a) { a.email = e; delete a.mustReset; } }, 'أول دخول: أضاف إيميله');
        firstLogin.on = false; close(); toast('أهلًا فيك، حسابك جاهز'); render();
      } catch (er) { $('#flGo').disabled = false; toast(er.status ? errMsg(er) : er.message, true); }
    };
  });
}
function renewToken() {
  if (DEMO) return toast('في وضع التجربة ما فيه مفتاح');
  modal(`<h2>${ic('shield')} تجديد مفتاح GitHub</h2><div class="hint" style="margin-bottom:10px">لما المفتاح ينتهي أو تبي تبدّله: سوِّ مفتاح جديد بنفس الطريقة (المستودعين ${CFG.repo} و${AUTH.repo}، Contents: Read and write) وحطه هنا. الحسابات تبقى زي ما هي.</div>
    <div class="field"><label class="l">المفتاح الجديد</label><input id="nt" type="password" dir="ltr" autocomplete="off"></div>
    <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const t = $('#nt').value.trim(); if (!t) return;
      const old = GH.token; GH.token = t;
      try {
        await GH.get('data/settings.json'); const f = await authGet('t.json');
        await authPut('t.json', { v: 1, ...(await seal(await rawKey(b64Bytes(SES.k)), { token: t })) }, f.sha, 'تجديد المفتاح');
        saveSession({ ...SES, token: t }, !!localStorage.getItem('ez_s')); close(); toast('انحفظ المفتاح الجديد');
      } catch (e) { GH.token = old; toast(e.status === 401 ? 'المفتاح الجديد غلط' : errMsg(e), true); }
    };
  });
}
/* ---------- صفحة «حسابي» ---------- */
const pref = (k, d = true) => { const v = localStorage.getItem('ez_pref_' + k); return v === null ? d : v === '1'; };
let ACC = null;
function pAccount() {
  const m = meM(); if (!ACC || ACC.who !== me) ACC = { who: me, photo: m.photo || '', role: m.role || '', name: me };
  const big = ACC.photo ? `<span class="av" style="width:104px;height:104px;background-image:url('${esc(ACC.photo)}')"></span>` : `<span class="av" style="width:104px;height:104px;font-size:38px;background:${color(me)}">${esc(initial(me))}</span>`;
  const tg = (k, l, h) => `<label class="prf"><div><b>${l}</b><div class="muted">${h}</div></div><span class="switch"><input type="checkbox" data-pref="${k}" ${pref(k) ? 'checked' : ''}><span></span></span></label>`;
  return `${ph('user', 'حسابي', 'بياناتك الشخصية ودخولك وتفضيلاتك')}
  <div class="acc">
    <div class="card"><div class="ch">${ic('user', 'ic')} الملف الشخصي</div>
      <div class="pf"><label class="avpick" title="غيّر الصورة">${big}<span class="cam">${ic('upload', 'sm')}</span><input type="file" accept="image/*" id="accPh" hidden></label><div><b style="font-size:20px;color:var(--navy)">${esc(me)}</b><div class="muted">${esc(ACC.role)}${m.team ? ' · ' + esc(m.team) : ''}</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost sm" id="accPhB">${ic('upload', 'sm')} ${ACC.photo ? 'غيّر الصورة' : 'حط صورة'}</button>${ACC.photo ? `<button class="btn ghost sm" id="accPx">شيل الصورة</button>` : ''}</div></div></div>
      <div class="g2"><div class="field"><label class="l">الاسم</label><input id="accName" value="${esc(ACC.name ?? me)}" maxlength="40"><div class="hint">لو غيّرته، يتغيّر في كل المهام والقرارات والمحادثات.</div></div>
        <div class="field"><label class="l">المسمّى الوظيفي</label><input id="accRole" value="${esc(ACC.role)}"></div></div>
      <div class="g2"><div class="field"><label class="l">العضوية (الصلاحية)</label><div class="ro-v"><span class="pill ${access() === 'super' ? 'navy' : access() === 'admin' ? '' : 'grey'}">${esc(roleLabel(meM()))}</span>${isSuper() ? ' <a data-go="team" style="font-size:13px">تتغيّر من «الفريق والصلاحيات»</a>' : ''}</div></div>
        <div class="field"><label class="l">الفريق</label><div class="ro-v">${esc(m.team || '—')}</div></div></div>
      <div class="acts" style="margin-top:6px"><button class="btn" id="accSv">${ic('check', 'sm')} حفظ الملف</button></div></div>

    <div class="card"><div class="ch">${ic('lock', 'ic')} الدخول وكلمة المرور</div>
      ${DEMO ? `<div class="empty">في وضع التجربة ما فيه حسابات.<div style="margin-top:10px"><button class="btn ghost sm" id="accSw">بدّل الشخص</button></div></div>` : `
      <div class="field"><label class="l">اسم المستخدم</label><input id="a1" value="${esc(SES.u)}" autocapitalize="none" dir="ltr"></div>
      <div class="field"><label class="l">كلمة المرور الحالية</label><input id="a0" type="password" autocomplete="current-password"><div class="hint">لازمة لأي تغيير هنا.</div></div>
      <div class="g2"><div class="field"><label class="l">كلمة مرور جديدة</label><input id="a2" type="password" autocomplete="new-password" placeholder="فاضية = ما تتغيّر"></div>
        <div class="field"><label class="l">أكّد كلمة المرور الجديدة</label><input id="a3" type="password" autocomplete="new-password"></div></div>
      <div class="hint" style="margin-top:-4px">8 أحرف أو أكثر، فيها أرقام وحروف.</div>
      <div class="acts" style="margin-top:12px"><button class="btn" id="accPw">${ic('check', 'sm')} حفظ الدخول</button></div>`}</div>

    <div class="card"><div class="ch">${ic('bell', 'ic')} الإشعارات والصوت</div>
      <div class="nst ${!canSys() ? 'bad' : Notification.permission === 'granted' ? 'ok' : Notification.permission === 'denied' ? 'bad' : ''}">${!canSys() ? 'هالمتصفح ما يدعم إشعارات النظام. على الآيفون: افتح النظام من Safari ← مشاركة ← «إضافة إلى الشاشة الرئيسية»، وافتحه من الأيقونة.' : Notification.permission === 'granted' ? '✓ إشعارات المتصفح شغّالة على هالجهاز.' : Notification.permission === 'denied' ? 'إشعارات المتصفح مقفلة. افتحها من القفل 🔒 جنب الرابط ← الإشعارات ← سماح، ثم حدّث الصفحة.' : 'إشعارات المتصفح مو مفعّلة على هالجهاز.'}
        ${canSys() && Notification.permission === 'default' ? `<button class="btn sm" id="ntOn">${ic('bell', 'sm')} فعّل الإشعارات</button>` : ''}</div>
      ${tg('sysNotify', 'إشعارات المتصفح', 'تطلع لك على الشاشة حتى لو النظام بالخلفية أو مصغّر')}
      ${tg('chatSound', 'صوت التنبيه', 'نغمة مع كل رسالة أو مهمة أو إنجاز')}
      ${tg('chatToast', 'بطاقة التنبيه داخل الصفحة', 'تطلع فوق يسار والنظام قدامك')}
      <div class="acts" style="margin-top:10px"><button class="btn ghost sm" id="ntTest">${ic('bell', 'sm')} جرّب التنبيه</button></div>
      <div class="muted" style="font-size:12px;margin-top:8px">يوصلك تنبيه لما: توصلك رسالة، تنضاف أو تنسند لك مهمة، أحد يخلّص مهمة، يتسجّل قرار أو إنجاز يوم، محضر أو ملف جديد، أو أحد يعلّق أو يذكرك. والإعدادات محفوظة على هالجهاز.</div></div>

    <div class="card"><div class="ch">${ic('logout', 'ic')} هالجهاز</div>
      <div class="muted" style="margin-bottom:12px">${DEMO ? 'وضع التجربة' : (localStorage.getItem('ez_s') ? 'هالجهاز متذكّر دخولك.' : 'دخولك ينتهي لما تقفل المتصفح.')}</div>
      <button class="btn danger" id="accOut">${ic('logout', 'sm')} خروج من هالجهاز</button></div>
  </div>`;
}
pAccount.bind = () => {
  const keep = () => { ACC.role = $('#accRole').value; ACC.name = $('#accName').value; };
  $('#accPhB').onclick = () => $('#accPh').click();
  $('#accPh').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { keep(); ACC.photo = await resizePhoto(f); render.keep = true; render(); toast('اضغط «حفظ الملف» عشان تنحفظ الصورة'); } catch { toast('ما قدرت أقرأ الصورة', true); } };
  const px = $('#accPx'); if (px) px.onclick = () => { keep(); ACC.photo = ''; render.keep = true; render(); };
  $('#accSv').onclick = async () => {
    const role = $('#accRole').value.trim(), nn = $('#accName').value.replace(/\s+/g, ' ').trim();
    if (!nn) return toast('اكتب اسمك', true);
    if (!role) return toast('اكتب المسمّى', true);
    if (nn !== me && db.members.some(x => x.name === nn)) return toast('هالاسم مأخوذ لعضو ثاني', true);
    if (nn !== me && !(await confirmBox(`يتغيّر اسمك من «${esc(me)}» إلى «${esc(nn)}» في كل النظام (المهام، القرارات، المحاضر، المحادثات). نكمل؟`, 'غيّر الاسم'))) return;
    $('#accSv').disabled = true;
    await act(async () => {
      await mutate('members', arr => { const x = arr.find(a => a.name === me); if (x) { x.role = role; x.photo = ACC.photo; } }, 'حدّث ملفه الشخصي');
      if (nn !== me) await renameMember(me, nn);
    }, nn !== me ? 'انحفظ ملفك واسمك الجديد' : 'انحفظ ملفك');
    ACC = null; render();
  };
  $$('[data-pref]').forEach(i => i.onchange = async () => { localStorage.setItem('ez_pref_' + i.dataset.pref, i.checked ? '1' : '0'); if (i.checked && i.dataset.pref === 'chatSound') ding('done'); if (i.checked && i.dataset.pref === 'sysNotify' && canSys() && Notification.permission !== 'granted') { await askNotify(); render(); } });
  const nOn = $('#ntOn'); if (nOn) nOn.onclick = async () => { await askNotify(); render(); };
  $('#ntTest').onclick = () => { audioCtx(); toast('بعد 4 ثواني يطلع تنبيه تجربة. تقدر تصغّر الصفحة عشان تشوف إشعار المتصفح.'); setTimeout(() => notify({ title: '🔔 تنبيه تجربة', body: 'كذا بيوصلك أي جديد في النظام.', icon: '🔔', sound: 'done', tag: 'test', target: { route: 'account' } }), 4000); };
  $('#accOut').onclick = async () => { if (await confirmBox('تطلع من النظام على هالجهاز؟', 'خروج')) logout(); };
  const sw = $('#accSw'); if (sw) sw.onclick = () => { localStorage.removeItem('ez_demo_me'); me = ''; render(); };
  const pw = $('#accPw'); if (pw) pw.onclick = async () => {
    const cur = $('#a0').value, nu = normU($('#a1').value), np = $('#a2').value;
    if (!cur) return toast('اكتب كلمة المرور الحالية', true);
    if (!nu) return toast('اكتب اسم المستخدم', true);
    if (np && np !== $('#a3').value) return toast('تأكيد كلمة المرور ما يطابق', true);
    if (np && !pwOk(np)) return toast('كلمة المرور: 8 أحرف أو أكثر، فيها أرقام وحروف', true);
    if (nu === SES.u && !np) return toast('ما فيه شي تغيّر', true);
    pw.disabled = true;
    try {
      const op = await uPath(SES.u), of = await authGet(op); if (!of) throw new Error('حسابك موقوف');
      let p; try { p = await openUser(of.data, cur); } catch { throw new Error('كلمة المرور الحالية غلط'); }
      const pwd = np || cur, path = await uPath(nu);
      if (nu !== SES.u && await authGet(path)) throw new Error('اسم المستخدم مأخوذ');
      await authPut(path, await userBlob(pwd, { ...p, u: nu }), nu === SES.u ? of.sha : undefined, 'تحديث حساب');
      if (nu !== SES.u) { await authDel(op, of.sha, 'تغيير اسم مستخدم'); await mutate('members', arr => { const x = arr.find(a => a.name === me); if (x) x.username = nu; }, 'غيّر اسم المستخدم حقه'); }
      saveSession({ ...SES, u: nu }, !!localStorage.getItem('ez_s')); toast('انحفظ دخولك'); render();
    } catch (e) { pw.disabled = false; toast(e.status ? errMsg(e) : e.message, true); }
  };
};
function myAccount() { go('account'); }
/* تغيير اسم عضو في كل البيانات: أي قيمة تساوي الاسم القديم، وأي ذكر «@الاسم» */
async function renameMember(oldN, newN) {
  const walk = o => { for (const k in o) { const v = o[k]; if (typeof v === 'string') { if (v === oldN) o[k] = newN; else if (v.includes('@' + oldN)) o[k] = v.split('@' + oldN).join('@' + newN); } else if (v && typeof v === 'object') walk(v); } };
  const msg = `غيّر اسمه من ${oldN} إلى ${newN}`;
  for (const f of FILES) await mutate(f, walk, msg);
  for (const id of Object.keys(db.chat || {})) await mutatePath(chPath(id), [], walk, msg);
  ['ez_read_', 'ez_seen_'].forEach(k => { const v = localStorage.getItem(k + oldN); if (v !== null) { localStorage.setItem(k + newN, v); localStorage.setItem(k + oldN, ''); } });
  if (me === oldN) { me = newN; if (DEMO) localStorage.setItem('ez_demo_me', newN); else saveSession({ ...SES, me: newN }, !!localStorage.getItem('ez_s')); }
  if (typeof CH !== 'undefined') CH.msgs = {};
}
function pickMe() {
  app(`<div class="login"><div class="box" style="width:min(620px,100%)">${LOGO}<div class="card"><h2>مين أنت؟ (وضع التجربة)</h2>
    <div class="people" style="grid-template-columns:1fr 1fr;gap:10px">${db.members.map(m => `<div class="mem" data-me="${esc(m.name)}" style="cursor:pointer;display:flex;gap:10px;align-items:center;text-align:right">${av(m.name, 40)}<div><b>${esc(m.name)}</b><small style="min-height:0">${esc(m.role)} · ${esc(ACCESS[m.access] || 'مشاهد')}</small></div></div>`).join('')}</div></div></div></div>`);
  $$('[data-me]').forEach(e => e.onclick = () => { me = e.dataset.me; localStorage.setItem('ez_demo_me', me); parseRoute(); render(); });
}
