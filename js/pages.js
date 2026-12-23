/* نظام فريق eazyBIM: الصفحات */
'use strict';

/* ---------- عناصر مشتركة ---------- */
let cdT;
const cdHTML = () => `<div class="cd"><div><b id="cdD">0</b><small>يوم</small></div><div><b id="cdH">0</b><small>ساعة</small></div><div><b id="cdM">0</b><small>دقيقة</small></div><div><b id="cdS">0</b><small>ثانية</small></div></div>`;
function cdStart() {
  clearInterval(cdT); const tgt = new Date((S().launchDate || '2026-12-20') + 'T00:00');
  const tick = () => {
    if (!$('#cdD')) return clearInterval(cdT);
    let s = Math.max(0, Math.floor((tgt - new Date()) / 1000));
    $('#cdD').textContent = Math.floor(s / 86400); s %= 86400; $('#cdH').textContent = pad(Math.floor(s / 3600)); s %= 3600;
    $('#cdM').textContent = pad(Math.floor(s / 60)); $('#cdS').textContent = pad(s % 60);
  };
  tick(); cdT = setInterval(tick, 1000);
}
function launchCard() {
  const ld = S().launchDate || '2026-12-20', cur = (S().phases || []).filter(p => p.start <= today() && p.end >= today());
  return `<div class="card launch"><div class="ch">${ic('launch', 'ic')} العد التنازلي لإطلاق المنصة</div>
    ${cdHTML()}<div class="when">${ic('cal', 'sm')} موعد الإطلاق: ${esc(longDay(ld))}</div></div>`;
}
function ganttWin() {
  const P = teamPhases(), ld = S().launchDate || '2026-12-20';
  let a = today() <= ld && dayDiff(ld, today()) <= 30 ? today() : P.reduce((m, p) => p.start < m ? p.start : m, (P[0] || {}).start || today());
  let b = ld >= a ? ld : P.reduce((m, p) => p.end > m ? p.end : m, a);
  if (dayDiff(b, a) < 12) b = addDays(a, 12); if (dayDiff(b, a) > 30) b = addDays(a, 30);
  return { a: addDays(a, GOFF * 7), b: addDays(b, GOFF * 7), ld, P };
}
/* الخطة الزمنية: صف لكل فريق، من أول مهمة لآخر موعد، والتقدّم من مهامه */
function teamPhases() {
  return [['التسويق', 'فريق التسويق', '#7C4DFF', 'mkt'], ['التقني', 'فريق التقنية', '#1565D8', 'tech']].filter(([tm]) => seeAll() || myScope() === tm).map(([tm, name, color, go]) => {
    const T = (db.tasks || []).filter(t => (teamOf(t.owner) === tm || (!t.owner && t.team === tm)) && t.status !== 'ملغاة' && t.status !== 'مقترحة');
    const op = T.filter(isOpen), dues = (op.length ? op : T).map(t => t.due).filter(Boolean).sort();
    const starts = op.map(t => (t.createdAt || '').slice(0, 10)).filter(Boolean).sort();
    let start = starts[0] || today(), end = dues[dues.length - 1] || today();
    if (start < addDays(today(), -14)) start = addDays(today(), -14); if (end < start) end = start;
    const done = T.filter(t => t.status === 'مكتملة').length;
    return { id: 'team-' + go, name, color, start, end, go, _pr: { pct: T.length ? Math.round(done / T.length * 100) : 0, n: T.length, done } };
  });
}
function ganttNav() {
  const { a } = ganttWin();
  return `<div class="gnav"><button data-gm="-1" title="قبل">${ic('chr', 'sm')}</button><span>${ic('cal', 'sm')} ${AR_MON[+a.slice(5, 7) - 1]} ${a.slice(0, 4)}</span><button data-gm="1" title="بعد">${ic('chl', 'sm')}</button>${GOFF ? `<button data-gm="0" class="tdy">اليوم</button>` : ''}</div>`;
}
function gantt() {
  const { a, b, ld, P } = ganttWin();
  if (!P.length) return `<div class="empty">ما فيه مهام بمواعيد للفرق لسه</div>`;
  const n = dayDiff(b, a) + 1, pos = d => dayDiff(d, a) / n * 100, w = 100 / n;
  const days = [...Array(n)].map((_, i) => { const d = addDays(a, i); return `<span class="${d === today() ? 'today' : d === ld ? 'ld' : ''}" title="${esc(longDay(d))}">${+d.slice(8)}</span>`; }).join('');
  const rows = P.map(p => {
    const pr = p._pr || phaseProgress(p); if (p.end < a || p.start > b) return '<div class="row"></div>';
    const s = Math.max(0, pos(p.start)), e = Math.min(100, pos(p.end) + w), c = esc(p.color || '#1565D8');
    return `<div class="row"><div class="gb" style="inset-inline-start:${s}%;width:${Math.max(e - s, w)}%;--c:${c}" title="${esc(p.name)} · ${esc(dShort(p.start))} ← ${esc(dShort(p.end))} · ${pr.pct}%${pr.byTime ? ' (حسب الوقت)' : ` (${pr.done}/${pr.n})`}"><em style="width:${pr.pct}%"></em><span>${esc(p.name)}</span><b>${pr.pct >= 100 ? ic('check', 'sm') : pr.pct + '%'}</b></div></div>`;
  }).join('');
  const inWin = d => d >= a && d <= b;
  return `<div class="gantt2"><div class="gl">${P.map(p => `<div ${p.go ? `data-go="${p.go}" style="cursor:pointer"` : ''}><i style="background:${esc(p.color)}"></i>${esc(p.name)}${p._pr ? `<small class="gn">${p._pr.done}/${p._pr.n}</small>` : ''}</div>`).join('')}<div class="gl-end"></div></div>
    <div class="gr"><div class="days" style="grid-template-columns:repeat(${n},1fr)">${days}</div>${rows}<div class="row lrow"></div>
    ${inWin(today()) ? `<div class="vl t" style="inset-inline-start:${pos(today()) + w / 2}%"></div>` : ''}
    ${inWin(ld) ? `<div class="vl l" style="inset-inline-start:${pos(ld) + w / 2}%"></div><div class="lt" style="inset-inline-start:${pos(ld) + w / 2}%;transform:translateX(${pos(ld) > 88 ? 'calc(100% - 8px)' : pos(ld) < 8 ? '8px' : '50%'})">${ic('launch', 'sm')}<b>الإطلاق</b><small>${esc(dShort(ld))}</small></div>` : ''}</div></div>`;
}
const TDEV = ['جوال', 'كمبيوتر', 'الاثنين'], TKIND = ['تطوير', 'تحسين', 'تعديل', 'إصلاح خطأ'], TOTYPE = ['أمر', 'قرار', 'طلب', 'ملاحظة', 'اقتراح'];
const TMETA = t => [t.kind, t.device ? (t.device === 'الاثنين' ? 'جوال وكمبيوتر' : t.device) : '', t.duration ? '⏱ ' + t.duration : '', t.cost ? t.cost + ' ﷼' : '', t.type, t.section].filter(Boolean);
const taskTable = (list, empty = 'ما فيه مهام هنا', inl) => list.length ? `<div class="scroll-x"><table class="tbl ${inl ? 'sheet' : ''}"><thead><tr><th>المهمة</th>${inl ? '<th>القسم</th>' : ''}<th>المسؤول</th><th>الأولوية</th><th>الحالة</th><th>${ic('cal', 'sm')} الموعد</th></tr></thead><tbody>${list.map(t => taskRow(t, inl)).join('')}</tbody></table></div>` : `<div class="empty">${empty}</div>`;
const ISTAT = TSTAT.filter(x => x !== 'ملغاة');
function taskRow(t, inl) {
  const m = TMETA(t).filter(x => !inl || (x !== t.section)), nc = (t.comments || []).length, ed = inl && canTouch(t);
  const pri = ed ? `<select class="isel" data-ip="${t.id}" style="color:${priOf(t.priority).color}">${opts(PRIS().map(p => p.name), t.priority, false)}</select>` : priFlag(t.priority);
  const st = ed ? `<select class="isel st-${ST_CLASS[t.status] || 'grey'}" data-is="${t.id}">${opts(ISTAT.includes(t.status) ? ISTAT : [...ISTAT, t.status], t.status, false)}</select>` : stPill(t.status);
  return `<tr class="rw ${isClosed(t) ? 'done' : ''}" data-task="${t.id}">
    <td style="min-width:240px"><div class="tt">${esc(t.title)}</div>${m.length || nc || t.note || (inl && t.details) ? `<div class="tmeta">${inl && t.details ? `<span class="dt">${esc(t.details.length > 70 ? t.details.slice(0, 70) + '…' : t.details)}</span>` : ''}${m.map(x => `<span>${esc(x)}</span>`).join('')}${t.note ? `<span class="nt" title="${esc(t.note)}">${ic('edit', 'sm')} ${esc(t.note.length > 45 ? t.note.slice(0, 45) + '…' : t.note)}</span>` : ''}${nc ? `<span>${ic('msg', 'sm')} ${nc}</span>` : ''}</div>` : ''}</td>
    ${inl ? `<td class="sec">${esc(t.section || '—')}</td>` : ''}<td>${ownerCell(t.owner)}</td><td>${pri}</td><td>${st}</td><td>${dueCell(t)}</td></tr>`;
}
const OT_CLASS = { 'قرار': '', 'أمر/توجيه': 'navy', 'ملاحظة': 'amber', 'تنفيذ': 'green', 'مناقشة': 'violet', 'تأجيل': 'orange', 'إلغاء': 'red', 'موافقة': 'green', 'رفض': 'red' };
const otPill = t => `<span class="pill ${OT_CLASS[t] ?? 'grey'}">${esc(t)}</span>`;
const roleOf = n => { const m = (db.members || []).find(x => x.name === n); return m ? m.role : ''; };
const ordersSorted = () => (db.decisions || []).slice().sort((a, b) => (b.date + (b.createdAt || '')).localeCompare(a.date + (a.createdAt || '')));
function feedItem(d) {
  return `<div class="fi" data-ord="${d.id}">${av(d.who)}<div class="b"><div class="h"><span class="nm">${esc(d.who)}</span>${roleOf(d.who) ? `<span class="rl">(${esc(roleOf(d.who))})</span>` : ''}${otPill(d.type)}<span class="tm">${d.createdAt ? `<b>${esc((stamp(d.createdAt).split('·')[1] || '').trim())}</b>` : ''}${esc(dShort(d.date))}</span></div>
    <div class="t">${esc(d.text)}</div>${d.assignee ? `<div class="muted" style="font-size:12px">← ${esc(d.assignee)}</div>` : ''}</div></div>`;
}

/* ---------- لوحة التحكم (على تصميم صورته) ---------- */
/* رمضان والعيد: التقويم الهجري (أم القرى) من المتصفح نفسه */
function hijriNext(test) {
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', day: 'numeric' });
    for (let i = 0; i < 400; i++) { const d = addDays(today(), i), p = Object.fromEntries(f.formatToParts(new Date(d + 'T12:00')).map(x => [x.type, x.value])); if (test(+p.month, +p.day)) return { d, n: i }; }
  } catch { } return null;
}
function feastCard() {
  const ram = hijriNext((m, d) => m === 9 && d === 1), inRam = hijriNext((m) => m === 9), eid = hijriNext((m, d) => (m === 10 && d === 1) || (m === 12 && d === 10));
  const col = (t, x, ico) => `<div class="fz"><b>${t}</b><small>${ico}</small><div class="fzb">${x ? (x.n ? `<i>${x.n}</i><span>يوم</span>` : '<i style="font-size:17px">اليوم</i>') : '<i>—</i>'}</div><em>${x ? esc(dShort(x.d)) : ''}</em></div>`;
  return `<div class="card feast">${col('رمضان', inRam && inRam.n === 0 ? { n: 0, d: today() } : ram, 'بعد')}<span class="sepv"></span>${col('العيد', eid, ic('moon', 'sm'))}</div>`;
}
let GOFF = 0;
function pHome() {
  const T = (db.tasks || []).filter(t => t.status !== 'ملغاة' && t.status !== 'مقترحة');
  const done = T.filter(t => t.status === 'مكتملة').length, prog = T.filter(t => ['قيد التنفيذ', 'بانتظار الموافقة', 'بانتظار رد'].includes(t.status)).length, late = lateTasks().length;
  const pct = overallProgress(), act = db.members.filter(m => activeToday(m.name)).length;
  const tab = q.ht || 'cur', L = homeTabs(), list = L[tab].list;
  const st = (cls, icon, label, n, extra = '') => `<div class="card st ${cls}" ${extra}><div class="tx"><div class="l">${label}</div><div class="n">${n}</div></div><div class="k">${icon}</div></div>`;
  const BIG = { layers: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3 2.5 8 12 13l9.5-5L12 3Z"/><path d="m2.5 12.5 9.5 5 9.5-5"/><path d="m2.5 16.5 9.5 5 9.5-5" opacity=".55"/></svg>', check: '<svg class="i" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" stroke-width="2.6"/></svg>', clock: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>', bang: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5" stroke-width="2.6"/><circle cx="12" cy="16.4" r="1.1" fill="currentColor" stroke="none"/></svg>' };
  const TI = { cur: 'team', pri: 'flag', back: 'layers', ph: 'list' };
  const BRD = [['التسويق', 'التسويق', 'مدير التسويق', 'أخصائي التسويق'], ['التقني', 'التقنية', 'مدير التقنية', 'أخصائي البرمجة']].filter(([tm]) => seeAll() || myScope() === tm);
  return `${typeof liveCard === 'function' ? liveCard() : ''}${pendBox()}${meetStrip()}<div class="dash2 ${BRD.length === 1 ? 'solo' : ''}">
    <div class="a-kpi">
      ${st('blue', img3d(1), 'إجمالي المهام', T.length)}
      ${st('green', img3d(2), 'مكتملة', done)}
      ${st('teal', img3d(3), 'قيد التنفيذ', prog)}
      ${st('red', img3d(4), 'المتأخرة', late, canEdit() ? `data-go="tasks?tab=late${isSuper() ? '&who=all' : ''}" style="cursor:pointer"` : '')}
    </div>
    <div class="card a-prog">
      <div class="ph2"><div class="h">${ic('reports', 'ic')} ${seeAll() ? 'تقدّم المشروع العام' : `تقدّم فريق ${myScope() === 'التقني' ? 'التقنية' : esc(myScope())}`}</div><span class="pc">%${pct}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="tm-h">${ic('team', 'sm')} فريق العمل <span>· ${act} نشط اليوم</span></div>
      <div class="tstrip">${db.members.map(m => `<div class="mm" ${canProfile(m.name) ? `data-go="member?n=${encodeURIComponent(m.name)}" style="cursor:pointer"` : ''} title="${esc(m.name)} · ${activeToday(m.name) ? 'نشط اليوم' : 'ما له نشاط اليوم'}"><span class="on ${activeToday(m.name) ? 'yes' : ''}"></span>${av(m.name, 40)}<b>${esc(m.name)}</b><small>${esc(m.role)}</small></div>`).join('')}</div>
    </div>
    ${BRD.map(([tm, ti, a, b], i) => `<div class="${i ? 'a-tech' : 'a-mkt'}">${teamBoard(tm, ti, a, b)}</div>`).join('')}
    <div class="card a-orders"><div class="ch">${ic('orders', 'ic')} سجل الأوامر والقرارات <span class="muted" style="font-weight:700;font-size:13px">(Order Log)</span><span class="sp"></span>${dueReviews().length ? `<span class="pill amber">${dueReviews().length} تحتاج مراجعة</span>` : ''}</div>
      ${(() => { const O = ordersSorted().slice(0, 8), h = O.map(feedItem).join(''); return !O.length ? '<div class="feed"><div class="empty">ما فيه أوامر مسجّلة</div></div>' : O.length > 4 ? `<div class="feed tick" title="وقّف الماوس عليها عشان تقف"><div class="trk" style="animation-duration:${O.length * 4}s">${h}${h}</div></div>` : `<div class="feed">${h}</div>`; })()}
      ${canEdit() ? `<a class="btn ghost fullb" data-go="orders">${ic('list', 'sm')} عرض السجل الكامل</a>` : ''}</div>
    <div class="card a-gantt"><div class="ch">${ic('cal', 'ic')} الخطة الزمنية للمشروع<span class="sp"></span>${ganttNav()}</div>${gantt()}</div>
  </div>`;
}
/* لوحة فريق: عمود للمدير وعمود للأخصائي (على أسلوب داشبورد المدير) */
const CYC = ['لم تبدأ', 'قيد التنفيذ', 'مكتملة'], CYL = { 'لم تبدأ': 'لم تبدأ', 'قيد التنفيذ': 'جاري', 'مكتملة': 'تم', 'بانتظار الموافقة': 'ينتظر', 'بانتظار رد': 'انتظار', 'مؤجلة': 'مؤجلة' };
const CYCLS = { 'قيد التنفيذ': 's1', 'مكتملة': 's2', 'بانتظار الموافقة': 's3', 'بانتظار رد': 's3' };
function teamBoard(team, title, mgrL, spL, full) {
  const M = (db.members || []).filter(m => m.team === team);
  let mg = M.filter(m => /مدير/.test(m.role || '')); if (!mg.length) mg = M.filter(m => m.access === 'super').slice(0, 1);
  const sp = M.filter(m => !mg.includes(m)), un = (db.tasks || []).filter(t => !t.owner && t.team === team && isOpen(t));
  return `<div class="card tboard"><div class="tbh"><div class="h">${img3d(team === 'التسويق' ? 5 : team === 'التقني' ? 6 : 1, 'tbi')} ${esc(title)}</div></div>${!full && typeof opsMini === 'function' ? opsMini(team) : ''}
    <div class="tcols">${tcol(mgrL, mg, team, full ? Infinity : 5)}${tcol(spL, sp, team, full ? Infinity : 5)}</div>${full && un.length ? `<div class="unbox"><div class="tch"><b>بدون مسؤول في الفريق</b><span class="cnt">${un.length}</span></div><div class="tsub">وزّعها: افتح المهمة واختر لمين</div><div class="tlist ungrid">${sortTasks(un).map(t => tcard(t)).join('')}</div></div>` : ''}</div>`;
}
function tcol(lbl, mem, team, lim = 5) {
  const N = mem.map(m => m.name), all = (db.tasks || []).filter(t => N.includes(t.owner) && t.status !== 'ملغاة' && t.status !== 'مقترحة');
  const dn = all.filter(t => t.status === 'مكتملة').length, open = sortTasks(all.filter(isOpen)), sh = open.slice(0, lim);
  const link = team === 'التسويق' ? 'mkt' : 'tech';
  return `<div class="tcol"><div class="tch"><b>${esc(lbl)}</b><span class="cnt" title="المكتملة من الكل">${dn} / ${all.length}</span></div>
    <div class="tsub">${N.length ? N.map(esc).join('، ') : 'ما فيه أحد بهالدور'}</div>
    <div class="tlist">${sh.length ? sh.map(t => tcard(t, N.length > 1)).join('') : '<div class="tempty">ما عليه مهام مفتوحة</div>'}</div>
    ${open.length > lim ? `<a class="more" data-go="${link}">عرض الكل (${open.length}) ${ic('chl', 'sm')}</a>` : ''}</div>`;
}
function tcard(t, showOwner) {
  const ed = canEdit() && t.owner === me && t.status !== WAIT, ts = tState(t), dd = t.due ? `<span class="${ts === 'late' ? 'late' : ''}">${ts === 'late' ? 'متأخرة · ' : ''}${esc(dShort(t.due))}</span>` : '';
  const tags = [t.section, t.kind].filter(Boolean).slice(0, 1).map(x => `<span class="tag">${esc(x)}</span>`).join('');
  return `<div class="tcard ${ts === 'late' ? 'is-late' : ''}" data-task="${t.id}">
    <button class="cyc ${CYCLS[t.status] || ''}" ${ed ? `data-cyc="${t.id}" title="اضغط عشان تغيّر الحالة"` : `aria-disabled="true" data-lock="${t.status === WAIT ? 'ينتظر موافقة ' + esc(okNames(t.owner)) : t.owner ? (canEdit() ? 'الحالة يغيّرها ' + esc(t.owner) + ' بس، لأنه صاحب المهمة' : 'ما عندك صلاحية تغيّر الحالة') : 'المهمة بدون مسؤول: حدّد لها مسؤول أول'}"`}>${esc(CYL[t.status] || t.status)}</button>
    <div class="tb"><div class="tt">${esc(t.title)}</div><div class="tm">${tags}${dd}${showOwner && t.owner ? `<span>${esc(t.owner)}</span>` : ''}${t.status === WAIT ? `<span class="wt">${myOk(t) ? 'ينتظر موافقتك' : 'ينتظر موافقة ' + esc(okNames(t.owner))}</span>` : ''}${t.returned && isOpen(t) && t.status !== WAIT ? '<span class="late">↩ رجعت للتعديل</span>' : ''}${priRank(t.priority) <= 1 ? `<span style="color:${priOf(t.priority).color}">${esc(t.priority)}</span>` : ''}</div></div>
    ${ed ? `<span class="pen" title="تعديل">${ic('edit', 'sm')}</span>` : ''}</div>`;
}
/* بانتظار موافقتك: اللي خلّصه الأدمن في فريقك */
function pendBox(team) {
  const L = canEdit() ? (db.tasks || []).filter(t => myOk(t) && (!team || teamOf(t.owner) === team)).sort((a, b) => (a.sentAt || '').localeCompare(b.sentAt || '')) : [];
  return L.length ? `<div class="card pend"><div class="ch">${ic('eye', 'ic')} بانتظار موافقتك <span class="cnt">${L.length}</span><span class="sp"></span><span class="muted">تأكد إنها خلصت، وبعد موافقتك تنقفل وتوصل للإدارة</span></div>${L.map(t => `<div class="pendr" data-task="${t.id}">${av(t.owner, 36)}<div class="pt"><b>${esc(t.title)}</b><div class="muted">${esc(t.owner)} خلّصها ${esc(stamp(t.sentAt || t.updatedAt))}${t.result ? ' · ' + esc(t.result.slice(0, 120)) : ''}</div></div><button class="btn okb sm" data-ok="${t.id}">${ic('check', 'sm')} موافق</button><button class="btn ghost sm" data-back="${t.id}">${ic('refresh', 'sm')} رجّعها</button></div>`).join('')}</div>` : '';
}
const bindPend = () => {
  $$('[data-ok]').forEach(b => b.onclick = ev => { ev.stopPropagation(); b.disabled = true; okTask(b.dataset.ok); });
  $$('[data-back]').forEach(b => b.onclick = ev => { ev.stopPropagation(); backTask(b.dataset.back); });
};
async function okTask(id) {
  const t0 = db.tasks.find(x => x.id === id); if (!canOk(t0)) return toast('هالمهمة ما تنتظر موافقتك', true);
  await act(() => mutate('tasks', arr => { const t = arr.find(x => x.id === id); if (!t || t.status !== WAIT) return; const n = nowStamp();
    Object.assign(t, { status: 'مكتملة', doneAt: today(), approvedBy: me, approvedAt: n, updatedBy: me, updatedAt: n }); delete t.returned;
    (t.comments = t.comments || []).push({ by: me, at: n, text: '✅ وافقت، المهمة خلصت', s: 1 }); }, `وافق على مهمة ${t0.owner}: ${t0.title.slice(0, 50)}`), `وافقت، وانقفلت مهمة ${t0.owner} ✅`);
}
function backTask(id) {
  const t0 = db.tasks.find(x => x.id === id); if (!canOk(t0)) return toast('هالمهمة ما تنتظر موافقتك', true);
  modal(`<h2>${ic('refresh')} ترجّعها لـ ${esc(t0.owner)}</h2><p class="muted" style="margin-top:-4px">${esc(t0.title)}</p><div class="field"><label>وش الناقص؟ *</label><textarea id="bkT" style="min-height:90px" placeholder="مثلاً: ما اشتغلت على الجوال، جرّبها وأرسلها من جديد"></textarea></div><div class="acts"><button class="btn" id="sv">رجّعها</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; $('#bkT').focus();
    $('#sv').onclick = async () => { const note = $('#bkT').value.trim(); if (!note) { $('#bkT').focus(); return toast('اكتب وش الناقص عشان يعرف وش يصلّح', true); } close();
      await act(() => mutate('tasks', arr => { const t = arr.find(x => x.id === id); if (!t || t.status !== WAIT) return; const n = nowStamp();
        Object.assign(t, { status: 'قيد التنفيذ', doneAt: '', returned: { by: me, at: n, note }, updatedBy: me, updatedAt: n }); delete t.sentAt;
        (t.comments = t.comments || []).push({ by: me, at: n, text: '↩ رجّعتها: ' + note, s: 1 }); }, `رجّع مهمة ${t0.owner}: ${t0.title.slice(0, 50)}`), `رجعت لـ ${t0.owner}`); };
  });
}
function doneBox(all) {
  const D = all.filter(t => t.status === 'مكتملة').sort((a, b) => (b.doneAt || b.updatedAt || '').localeCompare(a.doneAt || a.updatedAt || '')).slice(0, 8);
  return D.length ? `<details class="dbox"><summary>${ic('check', 'sm')} المكتملة (${all.filter(t => t.status === 'مكتملة').length})</summary><div class="tlist">${D.map(t => tcard(t)).join('')}</div></details>` : '';
}
const TEAMPG = {
  mkt: ['التسويق', 'التسويق', 'mega', 'مدير التسويق', 'أخصائي التسويق', 'السكربتات، المحتوى، الجدولة، الحملات، والوجه الإعلامي'],
  tech: ['التقني', 'التقنية', 'code', 'مدير التقنية', 'أخصائي البرمجة', 'التطوير، الإصلاحات، التحسينات، والاختبار'],
};
/* أرشيف المهام: كل مهام الفريق من البداية (المفتوحة والمكتملة والملغاة)، وأي مهمة مقفولة ترجع بضغطة */
const ATABS = { all: ['الكل', () => true], open: ['المفتوحة', isOpen], done: ['المكتملة', t => t.status === 'مكتملة'], cancel: ['الملغاة والمقترحة', t => t.status === 'ملغاة' || t.status === 'مقترحة'] };
function archive(team, who) {
  const all = (db.tasks || []).filter(t => who ? t.owner === who : teamOf(t.owner) === team || (!t.owner && t.team === team));
  const tab = ATABS[q.at] ? q.at : 'all', s = (q.aq || '').toLowerCase(), lim = +q.an || 30;
  const act_ = t => t.doneAt || (t.updatedAt || t.createdAt || '').slice(0, 10);
  const L = all.filter(ATABS[tab][1]).filter(t => (!q.ao || t.owner === q.ao) && (!s || (t.title + ' ' + (t.details || '') + ' ' + (t.owner || '') + ' ' + t.id).toLowerCase().includes(s))).sort((a, b) => act_(b).localeCompare(act_(a)) || String(b.id).localeCompare(String(a.id)));
  const own = [...new Set(all.map(t => t.owner).filter(Boolean))];
  return `<div class="card arch" id="arch"><div class="ch">${ic('history', 'ic')} أرشيف المهام <span class="muted" style="font-weight:700;font-size:13px">كل ${who ? 'مهامه' : 'مهام الفريق'} من البداية (${all.length})</span></div>
    <div class="tabs">${Object.entries(ATABS).map(([k, [l, f]]) => `<button data-at="${k}" class="${tab === k ? 'on' : ''}">${l}<span class="c">${all.filter(f).length}</span></button>`).join('')}</div>
    <div class="chips"><input type="search" id="aq" placeholder="ابحث في الأرشيف…" value="${esc(q.aq || '')}">${own.length > 1 && !who ? `<select id="ao" style="width:auto"><option value="">كل الأشخاص</option>${own.map(n => `<option ${q.ao === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}<span style="flex:1"></span><span class="muted" style="font-size:13px">${L.length} مهمة</span></div>
    ${L.length ? `<div class="scroll-x"><table class="tbl"><thead><tr><th>المهمة</th><th>المسؤول</th><th>الحالة</th><th>التاريخ</th><th></th></tr></thead><tbody>${L.slice(0, lim).map(t => `<tr class="rw" data-task="${t.id}"><td><div class="tt" style="font-weight:700">${esc(t.title)}</div><div class="muted" style="font-size:12px">${esc(t.id)}${t.doneAt ? ' · خلصت ' + esc(dShort(t.doneAt)) : ''}</div></td><td>${ownerCell(t.owner)}</td><td>${stPill(t.status)}</td><td style="white-space:nowrap">${esc(dShort(act_(t)))}</td><td>${isClosed(t) && canTouch(t) ? `<button class="btn ghost sm" data-reo="${t.id}">${ic('refresh', 'sm')} رجّعها</button>` : ''}</td></tr>`).join('')}</tbody></table></div>${L.length > lim ? `<button class="btn ghost fullb" id="amore">عرض ${Math.min(30, L.length - lim)} زيادة (باقي ${L.length - lim})</button>` : ''}` : '<div class="empty">ما فيه مهام هنا</div>'}</div>`;
}
function bindArchive() {
  const keep = p => { const y = scrollY; setQ(p); requestAnimationFrame(() => scrollTo(0, y)); };
  $$('[data-at]').forEach(b => b.onclick = () => keep({ at: b.dataset.at, an: '' }));
  const ao = $('#ao'); if (ao) ao.onchange = () => keep({ ao: ao.value, an: '' });
  const m = $('#amore'); if (m) m.onclick = () => keep({ an: (+q.an || 30) + 30 });
  const aq = $('#aq'); if (aq) { let h; aq.oninput = () => { clearTimeout(h); h = setTimeout(() => { bindArchive.focus = true; keep({ aq: aq.value, an: '' }); }, 280); }; if (bindArchive.focus) { aq.focus(); aq.setSelectionRange(aq.value.length, aq.value.length); bindArchive.focus = false; } }
  $$('[data-reo]').forEach(b => b.onclick = ev => { ev.stopPropagation(); quickStatus(b.dataset.reo, 'قيد التنفيذ'); });
}
function teamPage(k) {
  const [team, title, icon, a, b, sub] = TEAMPG[k];
  const T = (db.tasks || []).filter(t => (teamOf(t.owner) === team || (!t.owner && t.team === team)) && t.status !== 'ملغاة' && t.status !== 'مقترحة');
  const op = T.filter(isOpen), late = op.filter(t => tState(t) === 'late').length, dn = T.filter(t => t.status === 'مكتملة').length, pc = T.length ? Math.round(dn / T.length * 100) : 0;
  const TM = (db.members || []).filter(m => m.team === team).map(m => m.name).sort((x, y) => (y === me) - (x === me)), OL = isSuper() ? [...TM, ...(db.members || []).filter(m => m.team !== team && m.access !== 'viewer').map(m => m.name)] : isLead() ? TM : [me], canAdd = canEdit() && TM.length && (isSuper() || (myScope() === team && TM.includes(me)));
  if (canAdd && !OL.includes(QA.owner || me)) QA.owner = OL[0];
  const k4 = (l, n, c) => `<div class="tk ${c}"><small>${l}</small><b>${n}</b></div>`;
  const otab = opsTab(team);
  if (otab !== 'tasks') return `${ph(icon, 'فريق ' + title, sub)}${opsHero(team)}${opsTabs(team)}<div class="opsb">${opsBody(team)}</div>`;
  return `${ph(icon, 'فريق ' + title, sub)}${opsHero(team)}${opsTabs(team)}
    <div class="tkpis">${k4('المفتوحة', op.length, '')}${k4('قيد التنفيذ', op.filter(t => t.status === 'قيد التنفيذ').length, 'teal')}${k4('المتأخرة', late, late ? 'red' : '')}${k4('المكتملة', dn, 'green')}<div class="tk wide"><small>إنجاز الفريق</small><div class="bar"><i style="width:${pc}%"></i></div><b>%${pc}</b></div></div>
    ${pendBox(team)}
    ${canAdd ? `<div class="card tqa">${qaBox(OL)}</div>` : ''}
    <div class="tpage">${teamBoard(team, title, a, b, true)}</div>
    ${archive(team)}`;
}
const pMkt = () => teamPage('mkt'), pTech = () => teamPage('tech');
pMkt.bind = () => { pHome.bind(); bindQA(); bindArchive(); bindOps('التسويق'); };
pTech.bind = () => { pHome.bind(); bindQA(); bindArchive(); bindOps('التقني'); };
Object.assign(IC, {
  mega: '<path d="M3.5 20.5h17"/><path d="M5 16.5l4.5-5 3.5 3 6-7"/><path d="M15 7.5h4v4"/>',
  code: '<path d="m8.5 7-5 5 5 5"/><path d="m15.5 7 5 5-5 5"/><path d="m13.5 4.5-3 15"/>',
});
function homeTabs() {
  const all = db.tasks || [];
  return {
    cur: { l: 'المهام الحالية', go: 'cur', list: all.filter(t => isOpen(t) && t.status !== 'مؤجلة'), empty: 'ما فيه مهام مفتوحة' },
    pri: { l: 'الأولويات', go: 'pri', list: all.filter(t => isOpen(t) && priRank(t.priority) <= 1), empty: 'ما فيه مهام عاجلة أو مرتفعة' },
    back: { l: 'قائمة العمل (Backlog)', go: 'later', list: all.filter(backlog), empty: 'قائمة العمل فاضية' },
    ph: { l: 'المراحل', go: 'all', list: S().phases || [] },
  };
}
const backlog = t => t.status === 'مقترحة' || t.status === 'مؤجلة' || (t.status === 'لم تبدأ' && !t.owner && !t.due);
function phaseList() {
  return (S().phases || []).map(p => { const pr = phaseProgress(p); return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div style="display:flex;gap:10px;align-items:center;font-weight:800"><i style="width:10px;height:10px;border-radius:50%;background:${esc(p.color)}"></i>${esc(p.name)}<span class="sp" style="flex:1"></span><span class="muted" style="font-size:13px">${esc(dShort(p.start))} ← ${esc(dShort(p.end))}</span><b>${pr.pct}%</b></div><div class="bar" style="margin-top:6px;height:8px"><i style="width:${pr.pct}%;background:${esc(p.color)}"></i></div></div>`; }).join('') || '<div class="empty">ما فيه مراحل</div>';
}
pHome.bind = () => { bindMeet();
  $$('[data-cyc]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const t = db.tasks.find(x => x.id === b.dataset.cyc); if (!t) return; const i = CYC.indexOf(t.status); quickStatus(t.id, CYC[(i + 1) % CYC.length]); });
  $$('[data-nb]').forEach(b => b.onclick = () => taskModal(null, { team: b.dataset.nb }));
  $$('[data-ht]').forEach(b => b.onclick = () => setQ({ ht: b.dataset.ht }));
  const a = $('#addT'); if (a) a.onclick = () => taskModal();
  $$('[data-gm]').forEach(b => b.onclick = () => { GOFF = +b.dataset.gm ? GOFF + +b.dataset.gm : 0; render.keep = true; render(); });
  bindPend();
  if (typeof bindLive === 'function') bindLive();
};

/* ---------- المهام: كل واحد يشوف مهامه، والسوبر يقدر يشوف الكل ---------- */
const myTask = t => t.owner === me || (t.createdBy === me && !t.owner);
/* الفريق: أعضاء نفس الفريق (التقنية، التسويق…) يشتغلون على لوحة وحدة ويشوفون مهام بعض */
const myTeam = () => meM().team || '';
const teamOf = n => ((db.members || []).find(m => m.name === n) || {}).team || '';
const mates = () => myTeam() ? names().filter(n => teamOf(n) === myTeam()) : [me];
const inMyTeam = t => !!myTeam() && (teamOf(t.owner) === myTeam() || (!t.owner && t.team === myTeam()));
const canTouch = t => isSuper() || (canEdit() && (!t || t.owner === me || t.createdBy === me || (isLead() && inMyTeam(t))));
const canDel = x => !!x && (isSuper() || (isLead() && (x.createdBy === me || (x.owner ? teamOf(x.owner) === myTeam() : audOf(x) === myScope()))));
function taskScope() {
  const all = db.tasks || [];
  if (!isSuper()) return all.filter(t => t.owner === me || t.createdBy === me || (q.who === 'team' && inMyTeam(t)));
  if (q.owner) return all.filter(t => q.owner === '—' ? !t.owner : t.owner === q.owner);
  if (q.tm) return all.filter(t => teamOf(t.owner) === q.tm || (!t.owner && t.team === q.tm));
  return q.who === 'all' ? all : all.filter(myTask);
}
const TTABS = {
  cur: ['الحالية', t => isOpen(t) && t.status !== 'مؤجلة'],
  pri: ['الأولويات', t => isOpen(t) && priRank(t.priority) <= 1],
  late: ['المتأخرة', t => isOpen(t) && tState(t) === 'late'],
  review: ['بانتظار الموافقة', t => t.status === 'بانتظار الموافقة'],
  later: ['المؤجلة وقائمة العمل', t => backlog(t)],
  done: ['المكتملة', t => t.status === 'مكتملة'],
  asked: ['طلبتها من غيري', null],
  all: ['الكل', () => true],
};
const askedList = () => (db.tasks || []).filter(t => (t.requestedBy === me || t.createdBy === me) && t.owner && t.owner !== me && !isClosed(t));
function filteredTasks() {
  const k = TTABS[q.tab] ? q.tab : 'cur', s = (q.s || '').toLowerCase();
  const base = k === 'asked' ? askedList() : taskScope().filter(TTABS[k][1]);
  return base.filter(t => (!q.phase || t.phase === q.phase) && (!q.st || t.status === q.st) && (!q.bl || t.beforeLaunch)
    && (!s || (t.title + ' ' + (t.details || '') + ' ' + (t.note || '') + ' ' + (t.section || '') + ' ' + (t.owner || '')).toLowerCase().includes(s)));
}
let QA = {};
const QST = ['لم تبدأ', 'قيد التنفيذ', 'مقترحة', 'بانتظار رد'];
function qaBox(OL) {
  const v = { priority: 'متوسط', status: 'لم تبدأ', ...QA }, own = QA.owner || me;
  const LST = OL || [me, ...(isSuper() ? names() : isLead() ? mates() : []).filter(n => n !== me)];
  const seg = (k, L) => `<div class="seg" data-seg="${k}">${L.map(x => `<button type="button" class="${v[k] === x ? 'on' : ''}" data-sv="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  return `<div class="qa" id="qa">
    <div class="qrow"><input id="qaT" placeholder="اكتب المهمة أو الملاحظة أو الاقتراح… واضغط Enter" value="${esc(v.title || '')}" autocomplete="off">
      <select id="qaP" title="الأولوية">${opts(PRIS().map(p => p.name), v.priority, false)}</select>
      <select id="qaSt" title="الحالة">${opts(QST, v.status, false)}</select>
      ${LST.length > 1 ? `<select id="qaO" title="لمين؟">${LST.map(n => `<option value="${esc(n)}" ${own === n ? 'selected' : ''}>${n === me ? 'لي أنا' : 'لـ ' + esc(n)}</option>`).join('')}</select>` : ''}
      <button class="btn" id="qaS">${ic('plus', 'sm')} أضف</button></div>
    <div class="qrow2"><input id="qaDt" placeholder="تفاصيل إضافية (اختياري)" value="${esc(v.details || '')}" autocomplete="off">
      <button type="button" class="btn ghost sm ${QA._more ? 'on' : ''}" id="qaMore">${ic('settings', 'sm')} جهاز، نوع، مدة، مبلغ، موعد</button>${Object.keys(QA).some(k => k !== '_more' && k !== 'owner') ? `<button class="btn ghost sm" id="qaX" type="button" title="مسح">${ic('x', 'sm')}</button>` : ''}</div>
    <div class="qmore" ${QA._more ? '' : 'hidden'}>
      <div><label class="l">الجهاز</label>${seg('device', TDEV)}</div><div><label class="l">نوع الشغل</label>${seg('kind', TKIND)}</div>
      <div><label class="l">المدة</label><input id="qaDu" placeholder="مثلاً: يومين" value="${esc(v.duration || '')}"></div>
      <div><label class="l">المبلغ (﷼)</label><input id="qaC" type="number" min="0" placeholder="لو تحتاج مبلغ" value="${esc(v.cost || '')}"></div>
      <div><label class="l">الموعد النهائي</label><input type="date" id="qaD" value="${esc(v.due || '')}"></div>
      <div style="grid-column:1/-1"><label class="l">ملاحظة</label><input id="qaN" placeholder="مثلاً: تحتاج اعتماد مبلغ" value="${esc(v.note || '')}"></div></div></div>`;
}
function pTasks() {
  const tab = TTABS[q.tab] ? q.tab : 'cur', sup = isSuper(), scope = taskScope();
  const list = tab === 'done' ? filteredTasks().sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')) : sortTasks(filteredTasks());
  const cnt = k => k === 'asked' ? askedList().length : scope.filter(TTABS[k][1]).length;
  const tabs = Object.keys(TTABS).filter(k => (k !== 'all' || sup) && (k !== 'asked' || cnt('asked') || tab === 'asked'));
  const noOwner = sup ? (db.tasks || []).filter(t => isOpen(t) && !t.owner).length : 0, filt = ['phase', 'st', 'bl', 's'].some(k => q[k]);
  return `${ph('tasks', 'المهام والأولويات', sup ? 'مهامك أنت، وتقدر تفتح مهام أي فريق أو أي شخص' : (myTeam() ? `مهامك، ولوحة فريق ${esc(myTeam())} كامل: مين عليه وش` : 'مهامك أنت: اللي لك واللي أضفتها'))}
  <div class="card tlist">
    ${canEdit() ? qaBox() : ''}
    ${!sup && myTeam() && mates().length > 1 ? `<div class="scope"><button class="${q.who !== 'team' ? 'on' : ''}" data-who="">${av(me, 24)} مهامي</button><button class="${q.who === 'team' ? 'on' : ''}" data-who="team">${ic('team', 'sm')} فريق ${esc(myTeam())} <span class="muted" style="font-weight:600">(${mates().filter(n => n !== me).map(esc).join('، ')})</span></button></div>` : ''}
    ${sup ? `<div class="scope"><button class="${!q.owner && !q.tm && q.who !== 'all' ? 'on' : ''}" data-who="">${av(me, 24)} مهامي</button><button class="${q.who === 'all' && !q.owner ? 'on' : ''}" data-who="all">${ic('team', 'sm')} الكل</button>${(S().teams || []).filter(tm => names().some(n => teamOf(n) === tm)).map(tm => `<button class="${q.tm === tm ? 'on' : ''}" data-tm="${esc(tm)}">${ic('layers', 'sm')} فريق ${esc(tm)}</button>`).join('')}${names().filter(n => n !== me).map(n => `<button class="${q.owner === n ? 'on' : ''}" data-own="${esc(n)}">${av(n, 24)} ${esc(n)}</button>`).join('')}${noOwner ? `<button class="${q.owner === '—' ? 'on' : ''}" data-own="—">${ic('alert', 'sm')} بدون مسؤول (${noOwner})</button>` : ''}</div>` : ''}
    <div class="tabs">${tabs.map(k => `<button data-tt="${k}" class="${tab === k ? 'on' : ''}">${TTABS[k][0]}<span class="c">${cnt(k)}</span></button>`).join('')}</div>
    <div class="chips"><input type="search" id="ts" placeholder="ابحث في المهام…" value="${esc(q.s || '')}"><span style="flex:1"></span><span class="muted" style="font-size:13px">${list.length} مهمة${filt ? ` · <a id="clr">امسح البحث</a>` : ''}</span></div>
    ${taskTable(list, tab === 'cur' ? 'ما عندك مهام مفتوحة 👌' : 'ما فيه مهام هنا', true)}
  </div>`;
}
pTasks.bind = () => {
  $$('[data-tt]').forEach(b => b.onclick = () => setQ({ tab: b.dataset.tt }));
  $$('[data-who]').forEach(b => b.onclick = () => setQ({ who: b.dataset.who, owner: '', tm: '' }));
  $$('[data-own]').forEach(b => b.onclick = () => setQ({ owner: b.dataset.own, who: '', tm: '' }));
  $$('[data-tm]').forEach(b => b.onclick = () => setQ({ tm: b.dataset.tm, who: '', owner: '' }));
  const c = $('#clr'); if (c) c.onclick = () => setQ({ phase: '', st: '', bl: '', s: '' });
  const ts = $('#ts'); let h; ts.oninput = () => { clearTimeout(h); h = setTimeout(() => { pTasks.focus = true; setQ({ s: ts.value }); }, 280); };
  if (pTasks.focus) { ts.focus(); ts.setSelectionRange(ts.value.length, ts.value.length); pTasks.focus = false; }
  bindQA(); bindInline();
};
function bindQA() {
  const box = $('#qa'); if (!box) return;
  const put = (k, v) => { if (v === '' || v == null) delete QA[k]; else QA[k] = v; };
  Object.entries({ qaT: 'title', qaP: 'priority', qaSt: 'status', qaO: 'owner', qaDt: 'details', qaD: 'due', qaDu: 'duration', qaC: 'cost', qaN: 'note' }).forEach(([id, k]) => { const e = $('#' + id); if (e) e.oninput = e.onchange = () => put(k, e.value.trim() && !(k === 'owner' && e.value === me) ? e.value : ''); });
  $$('[data-seg]', box).forEach(sg => $$('button', sg).forEach(b => b.onclick = () => { const k = sg.dataset.seg, on = QA[k] === b.dataset.sv; put(k, on ? '' : b.dataset.sv); $$('button', sg).forEach(x => x.classList.toggle('on', !on && x === b)); }));
  $('#qaMore').onclick = () => { QA._more = !QA._more; if (!QA._more) delete QA._more; $('.qmore', box).hidden = !QA._more; $('#qaMore').classList.toggle('on', !!QA._more); };
  box.addEventListener('focusout', () => setTimeout(() => { if (!box.contains(document.activeElement) && refresh.dirty) { refresh.dirty = false; render.keep = true; render(); } }, 0));
  const add = async () => {
    const owner = isSuper() || (isLead() && mates().includes(QA.owner)) ? (QA.owner || me) : me, sec = (QA.section || '').trim();
    let o = { title: (QA.title || '').trim(), section: sec, owner, priority: QA.priority || 'متوسط', status: QA.status || 'لم تبدأ', details: (QA.details || '').trim(), due: QA.due || '',
      device: QA.device || '', kind: QA.kind || '', duration: (QA.duration || '').trim(), cost: QA.cost || '', note: (QA.note || '').trim(),
      requestedBy: me, orderType: owner !== me ? 'أمر' : '', team: ((db.members || []).find(m => m.name === owner) || {}).team || '' };
    if (!o.title) { $('#qaT').focus(); return toast('اكتب المهمة', true); }
    try { o = checkTask(o, null); } catch (e) { return toast(e.message, true); }
    $('#qaS').disabled = true; const prev = QA; QA = { ...(prev.owner ? { owner: prev.owner } : {}), ...(prev._more ? { _more: 1 } : {}) };
    const r = await act(async () => {
      if (sec && !(S().sections || []).includes(sec)) await mutate('settings', st => { (st.sections = st.sections || []).includes(sec) || st.sections.push(sec); }, `أضاف القسم: ${sec}`);
      return saveTask(null, o);
    }, o.owner === me ? 'انضافت المهمة' : `انضافت المهمة لـ ${o.owner}`);
    if (r === undefined) { QA = prev; render.keep = true; render(); }
    else setTimeout(() => { const t = $('#qaT'); if (t) t.focus(); }, 30);
  };
  $('#qaS').onclick = add;
  ['qaT', 'qaSec', 'qaDt', 'qaDu', 'qaC', 'qaN'].forEach(id => { const e = $('#' + id); if (e) e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); add(); } }; });
  const x = $('#qaX'); if (x) x.onclick = () => { QA = { ...(QA.owner ? { owner: QA.owner } : {}), ...(QA._more ? { _more: 1 } : {}) }; render.keep = true; render(); };
}
/* تعديل سريع من الجدول (زي الشيت): الأولوية والحالة */
function bindInline() {
  $$('select[data-ip]').forEach(e => { e.onclick = ev => ev.stopPropagation(); e.onchange = () => { const id = e.dataset.ip; act(() => saveTask(id, { priority: e.value }), 'تغيّرت الأولوية'); }; });
  $$('select[data-is]').forEach(e => { e.onclick = ev => ev.stopPropagation(); e.onchange = () => quickStatus(e.dataset.is, e.value); });
}
/* قواعد المهام (من الإعدادات) */
function checkTask(o, t0) {
  const R = S().rules || {}, active = !['مقترحة', 'مكتملة', 'ملغاة', 'مؤجلة'].includes(o.status);
  if (!o.title) throw new Error('اكتب عنوان المهمة');
  if (R.requireOwner && !['مقترحة', 'ملغاة'].includes(o.status) && !o.owner) throw new Error('حدّد المسؤول (قاعدة: لكل مهمة مسؤول واحد)');
  if (active && !o.due) { if (R.autoDueFromSla) { o.due = addDays(today(), priOf(o.priority).sla || 7); toast(`الموعد انحط تلقائي حسب الأولوية: ${dShort(o.due)}`); } else if (R.requireDue) throw new Error('حدّد الموعد النهائي'); }
  if (o.status === 'مؤجلة' && R.postponeNeedsReview && !o.reviewOn) throw new Error('المهمة المؤجلة لازم لها موعد مراجعة، عشان ما تضيع');
  if (o.status === 'مكتملة' && (!t0 || t0.status !== 'مكتملة')) {
    if (R.noteToClose && !o.result) throw new Error('اكتب المخرجات قبل ما تقفلها (قاعدة: لا إغلاق بدون مخرجات)');
    if (needsOk(o.owner) && !(t0 && canOk(t0))) o.status = WAIT;
  } else if (o.status === WAIT && (!t0 || t0.status !== WAIT)) {
    if (!needsOk(o.owner)) throw new Error('هالمهمة ما تحتاج موافقة: اختر «مكتملة»');
    if (R.noteToClose && !o.result) throw new Error('اكتب المخرجات قبل ما ترسلها للموافقة');
  }
  return o;
}
async function saveTask(id, o, cm) {
  delete o._qa;
  return mutate('tasks', arr => {
    let t = id ? arr.find(x => x.id === id) : null;
    if (!t) { t = { id: nextId(arr, 'T'), createdAt: nowStamp(), createdBy: me, checklist: [], comments: [] }; arr.push(t); }
    const wasDone = t.status === 'مكتملة', was = t.status;
    Object.assign(t, o, { updatedBy: me, updatedAt: nowStamp() });
    if (t.status === 'مكتملة' && !wasDone) t.doneAt = today(); if (t.status !== 'مكتملة') { t.doneAt = ''; delete t.approvedBy; delete t.approvedAt; }
    if (t.status === WAIT && was !== WAIT) { t.sentAt = nowStamp(); delete t.returned; } else if (![WAIT, 'مكتملة'].includes(t.status)) delete t.sentAt;
    if (cm) (t.comments = t.comments || []).push({ by: me, at: nowStamp(), text: cm });
    return t.id;
  }, id ? `عدّل مهمة: ${(o.title || (db.tasks.find(x => x.id === id) || {}).title || '').slice(0, 50)}${o.status ? ' (' + o.status + ')' : ''}` : `أضاف مهمة${o.owner && o.owner !== me ? ' لـ ' + o.owner : ''}: ${o.title.slice(0, 50)}`);
}
async function quickStatus(id, status) {
  const t = db.tasks.find(x => x.id === id); if (!t || t.status === status) return;
  if (status === 'مكتملة' && t.owner !== me) return toast(`المهمة يقفلها ${t.owner || 'صاحبها'} بس`, true);
  if (status === 'مكتملة' && (S().rules || {}).noteToClose && !t.result) { toast('اكتب وش انسلّم وبعدين اضغط «خلصت»'); render.keep = true; render(); return taskModal(id); }
  const prev = t.status;
  try { const o = checkTask({ ...t, status }, t); const wt = o.status === WAIT, r = await act(async () => { await saveTask(id, { status: o.status, due: o.due }); return true; }, status === 'مكتملة' || wt ? '' : 'انحفظ');
    if ((status === 'مكتملة' || wt) && r !== undefined) toastUndo(wt ? `✓ راحت لـ ${okNames(t.owner)} يتأكد ويوافق` : '✓ خلصت المهمة، وانتقلت لأرشيف المهام', () => quickStatus(id, prev)); }
  catch (e) { toast(e.message, true); taskModal(id, { status }); }
}
const quickDone = id => { const t = db.tasks.find(x => x.id === id); quickStatus(id, t.status === 'مكتملة' ? 'قيد التنفيذ' : 'مكتملة'); };

function taskModal(id, preset = {}) {
  const t = id ? db.tasks.find(x => x.id === id) : null;
  if (id && !t) return toast('المهمة ما لقيتها', true);
  if (t) track('فتح مهمة: ' + t.title.slice(0, 80));
  const ro = !canTouch(t), sup = isSuper();
  const v = { priority: 'متوسط', status: 'لم تبدأ', team: meM().team, requestedBy: me, owner: sup ? '' : me, ...(t || {}), ...preset };
  if (!t && !sup) v.owner = me;
  const withV = (L, k) => [...new Set([...(L || []), v[k]].filter(Boolean))];
  const F = [
    [{ k: 'title', l: 'المهمة', req: 1, t: 'area', rows: 2 }],
    [{ k: 'owner', l: 'موجّهة لـ (المسؤول)', t: 'sel', o: names(), req: (S().rules || {}).requireOwner }, { k: 'priority', l: 'الأولوية', t: 'sel', o: PRIS().map(p => [p.name, `${p.name} (خلال ${p.sla} يوم)`]), blank: false }, { k: 'due', l: 'الموعد النهائي', t: 'date', h: (S().rules || {}).autoDueFromSla ? 'لو تركته فاضي ينحط حسب الأولوية' : '' }],
    [{ k: 'requestedBy', l: 'الأمر / القرار من', t: 'sel', o: names() }, { k: 'orderType', l: 'نوعه', t: 'sel', o: TOTYPE }, { k: 'status', l: 'الحالة', t: 'sel', o: TSTAT, blank: false }],
    [{ k: 'device', l: 'الجهاز', t: 'sel', o: TDEV }, { k: 'kind', l: 'نوع الشغل', t: 'sel', o: TKIND }, { k: 'duration', l: 'المدة', ph: 'مثلاً: يومين' }],
    [{ k: 'cost', l: 'المبلغ (﷼)', t: 'number', ph: 'لو تحتاج مبلغ' }, { k: 'note', l: 'ملاحظة', ph: 'مثلاً: تحتاج اعتماد مبلغ' }],
    [{ k: 'details', l: 'التفاصيل', t: 'area', rows: 3 }],
    [{ k: 'result', l: 'المخرجات / النتيجة', t: 'area', rows: 2, ph: 'وش انسلّم؟ رابط، ملف، ملاحظة…' }],
  ];
  const F2 = [
    [{ k: 'type', l: 'التصنيف', t: 'sel', o: withV(S().types, 'type'), add: 'types' }, { k: 'phase', l: 'المرحلة', t: 'sel', o: (S().phases || []).map(p => [p.id, p.name]), add: 'phases' }, { k: 'team', l: 'الفريق', t: 'sel', o: withV(S().teams, 'team'), add: 'teams' }],
    [{ k: 'reviewOn', l: 'موعد مراجعة التأجيل', t: 'date' }, { k: 'beforeLaunch', l: 'لازم تخلص قبل الإطلاق', t: 'chk' }],
  ];
  const FA = [...F, ...F2];
  let cl = JSON.parse(JSON.stringify(v.checklist || []));
  const open = t && !isClosed(t) && !ro && t.owner === me && t.status !== WAIT, ext = [[1, 'يوم'], [2, 'يومين'], [3, '3 أيام'], [7, 'أسبوع']];
  modal(`<h2>${ic('tasks')} ${t ? 'المهمة' : 'مهمة جديدة'} ${t ? stPill(t.status) : ''}${t && tState(t) === 'late' ? '<span class="pill red">متأخرة</span>' : ''}${ro && t ? '<span class="pill grey">للعرض بس</span>' : ''}</h2>
    ${t && t.status === WAIT ? (canOk(t) ? `<div class="okbar"><div><b>${esc(t.owner)} يقول خلّصها</b><div class="muted">${esc(stamp(t.sentAt || t.updatedAt))} · تأكد منها، وبعد موافقتك تنقفل وتوصل للإدارة</div></div><span class="sp"></span><button class="btn okb" id="okT">${ic('check', 'sm')} موافق، خلصت</button><button class="btn ghost" id="bkB">${ic('refresh', 'sm')} رجّعها</button></div>` : `<div class="lockbar">${ic('clock')} <span>بانتظار موافقة ${esc(okNames(t.owner))}${t.owner === me ? '. لو تبي تعدّل شي، ' : ''}</span>${t.owner === me ? '<button class="btn ghost sm" id="wdT">اسحبها</button>' : ''}</div>`) : ''}
    ${t && t.returned && !isClosed(t) ? `<div class="lockbar bk">${ic('refresh')} <span><b>${esc(t.returned.by)}</b> رجّعها: ${esc(t.returned.note)}</span></div>` : ''}
    ${t && t.status === 'مكتملة' && t.approvedBy ? `<div class="hist" style="border:0;margin:0 0 8px;padding:0">✅ وافق عليها ${esc(t.approvedBy)} ${esc(stamp(t.approvedAt))}</div>` : ''}
    <div class="${ro ? 'ro' : ''}">${form(F, v)}
    <details class="fmore" ${v.type || v.phase || v.beforeLaunch ? 'open' : ''}><summary>التصنيف والمرحلة</summary>${form(F2, v)}</details>
    <label class="l">قائمة التحقق</label><div id="cl"></div>${ro ? '' : `<button class="btn ghost sm" id="clAdd">${ic('plus', 'sm')} بند</button>`}</div>
    ${t ? `<div style="margin-top:18px"><label class="l">${ic('msg', 'sm')} التعليقات (${(t.comments || []).length})</label><div id="cms">${cmList(t)}</div>
      ${ro ? '' : `<div style="display:flex;gap:8px;margin-top:8px"><input id="cmT" placeholder="اكتب تعليق… واذكر أحد بـ @"><button class="btn sm" id="cmS">إرسال</button></div><div class="chips" style="margin:6px 0 0">${names().filter(n => n !== me).map(n => `<button class="btn ghost sm" data-at="${esc(n)}">@${esc(n)}</button>`).join('')}</div>`}</div>` : ''}
    ${t ? hist(t) + (t.source ? `<div class="hist" style="border:0;margin:0;padding:0">المصدر: ${esc(t.source)}</div>` : '') : ''}
    ${open ? `<div class="donebar"><button class="btn okb" id="dn">${ic('check', 'sm')} ${needsOk(t.owner) ? 'خلصت، أرسلها للموافقة' : 'خلصت'}</button><span class="sp"></span><span class="dlb">ما خلصت؟ تحتاج وقت:</span>${ext.map(([n, l]) => `<button class="btn ghost sm" data-ext="${n}">+ ${l}</button>`).join('')}</div>` : ''}
    ${t && !ro && isClosed(t) ? `<div class="donebar"><button class="btn ghost sm" id="reo">${ic('refresh', 'sm')} رجّعها مفتوحة</button></div>` : ''}
    <div class="acts">${ro ? '' : `<button class="btn" id="sv">${ic('save', 'sm')} حفظ</button>`}<button class="btn ghost" id="cx">${ro ? 'إغلاق' : 'إلغاء'}</button><span class="sp"></span>
      ${t && canDel(t) ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
    const drawCl = () => {
      $('#cl').innerHTML = cl.map((c, i) => `<div class="cl"><input type="checkbox" style="width:auto" data-ci="${i}" ${c.done ? 'checked' : ''} ${ro ? 'disabled' : ''}><input type="text" data-ct="${i}" value="${esc(c.text)}" ${ro ? 'readonly' : ''}>${ro ? '' : `<button class="btn ghost sm" data-cd="${i}">${ic('x', 'sm')}</button>`}</div>`).join('') || (ro ? '<div class="muted" style="font-size:13px">—</div>' : '');
      $$('[data-ci]').forEach(e => e.onchange = () => cl[+e.dataset.ci].done = e.checked);
      $$('[data-ct]').forEach(e => e.oninput = () => cl[+e.dataset.ct].text = e.value);
      $$('[data-cd]').forEach(e => e.onclick = () => { cl.splice(+e.dataset.cd, 1); drawCl(); });
    };
    drawCl();
    const sync = () => { const s = $('#f_status').value; $('#w_reviewOn').style.display = s === 'مؤجلة' ? '' : 'none'; $('#w_result').style.display = (s === 'مكتملة' || s === WAIT || v.result || $('#w_result').dataset.show) ? '' : 'none'; };
    $('#f_status').onchange = sync; sync();
    if (t && t.owner !== me) { const fs = $('#f_status'); fs.disabled = true; fs.title = 'الحالة يغيّرها صاحب المهمة بس'; fs.insertAdjacentHTML('afterend', `<div class="lockhint">🔒 الحالة يغيّرها ${esc(t.owner || 'صاحب المهمة')} بس</div>`); }
    if (!sup) { const o = $('#f_owner'), cur = (t && t.owner) || v.owner || me, L = [...new Set([...(isLead() ? mates() : [me]), cur])]; o.innerHTML = opts(L, cur, false); if (L.length < 2 || ro) o.disabled = true; }
    if (ro) { $$('#modal input,#modal select,#modal textarea').forEach(e => { if (!e.closest('#cmT')) e.disabled = true; }); }
    $('#cx').onclick = close;
    const okT = $('#okT'); if (okT) { okT.onclick = () => { close(); okTask(id); }; $('#bkB').onclick = () => { close(); backTask(id); }; }
    const wd = $('#wdT'); if (wd) wd.onclick = () => { close(); quickStatus(id, 'قيد التنفيذ'); };
    if (ro) return;
    $('#clAdd').onclick = () => { cl.push({ text: '', done: false }); drawCl(); $$('[data-ct]').pop().focus(); };
    const read = () => { const o = readForm(FA); o.checklist = cl.filter(c => c.text.trim()); return o; };
    const finish = async (o, msg, cm) => { close(); await act(() => saveTask(id, o, cm), msg); if (preset._qa) { QA = {}; render.keep = true; render(); } };
    $('#sv').onclick = async () => { let o = read(); try { o = checkTask(o, t); } catch (e) { return toast(e.message, true); } $('#sv').disabled = true; finish(o, o.status === WAIT && (!t || t.status !== WAIT) ? `راحت لـ ${okNames(o.owner)} يوافق عليها` : id ? 'انحفظت المهمة' : 'انضافت المهمة'); };
    if (!t) return;
    const dn = $('#dn'); if (dn) dn.onclick = () => {
      let o = { ...read(), status: 'مكتملة' };
      if ((S().rules || {}).noteToClose && !o.result) { const w = $('#w_result'); w.dataset.show = 1; w.style.display = ''; $('#f_result').focus(); w.scrollIntoView({ block: 'center' }); return toast('اكتب وش انسلّم (المخرجات) وبعدين اضغط «خلصت»', true); }
      try { o = checkTask(o, t); } catch (e) { return toast(e.message, true); }
      finish(o, o.status === 'مكتملة' ? 'تمام، خلصت 👏' : `✓ راحت لـ ${okNames(o.owner)} يتأكد ويوافق`);
    };
    $$('[data-ext]').forEach(b => b.onclick = () => {
      const n = +b.dataset.ext, base = t.due && t.due >= today() ? t.due : today(), nd = addDays(base, n), o = { ...read(), due: nd };
      if (o.status === 'لم تبدأ') o.status = 'قيد التنفيذ';
      finish(o, `الموعد صار ${dShort(nd)}`, `⏱ تحتاج وقت: + ${b.textContent.replace('+', '').trim()} (الموعد صار ${dShort(nd)})`);
    });
    const reo = $('#reo'); if (reo) reo.onclick = () => finish({ ...read(), status: 'قيد التنفيذ' }, 'رجعت مفتوحة');
    $$('[data-at]').forEach(b => b.onclick = () => { const i = $('#cmT'); i.value += (i.value && !i.value.endsWith(' ') ? ' ' : '') + '@' + b.dataset.at + ' '; i.focus(); });
    const send = async () => {
      const text = $('#cmT').value.trim(); if (!text) return; $('#cmS').disabled = true;
      try { await mutate('tasks', arr => { const x = arr.find(a => a.id === id); (x.comments = x.comments || []).push({ by: me, at: nowStamp(), text }); x.updatedBy = me; x.updatedAt = nowStamp(); }, `علّق على ${id}`);
        $('#cms').innerHTML = cmList(db.tasks.find(x => x.id === id)); $('#cmT').value = ''; render.keep = true; render(); }
      catch (e) { toast(errMsg(e), true); } $('#cmS').disabled = false;
    };
    $('#cmS').onclick = send; $('#cmT').onkeydown = e => { if (e.key === 'Enter') send(); };
    const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox('تحذف هالمهمة نهائيًا؟ (تقدر ترجعها من سجل GitHub بس)', 'حذف')) act(() => mutate('tasks', arr => { arr.splice(arr.findIndex(x => x.id === id), 1); }, `حذف ${id}`), 'انحذفت'); };
  }, true);
}
const cmList = t => (t.comments || []).map(c => `<div class="cm">${av(c.by, 30)}<div class="b"><div class="h"><b style="color:var(--ink)">${esc(c.by)}</b> · ${esc(stamp(c.at))}</div><div>${esc(c.text).replace(/@([^\s@،.]+(?:\s[^\s@،.]+)?)/g, (m, n) => names().some(x => n.startsWith(x)) ? `<span class="pill">${m}</span>` : m)}</div></div></div>`).join('') || '<div class="muted" style="font-size:13px">ما فيه تعليقات</div>';

/* ---------- سجل الأوامر والقرارات ---------- */
const OTABS = {
  all: ['الكل', () => true],
  live: ['ساري', d => d.status === 'ساري'],
  due: ['تحتاج مراجعة', d => dueReviews().includes(d)],
  park: ['التأجيلات', d => d.type === 'تأجيل'],
  mine: ['موجّهة لي', d => d.assignee === me],
  old: ['تغيّرت أو انتهت', d => d.status !== 'ساري'],
};
function pOrders() {
  const tab = q.tab || 'all', s = (q.s || '').toLowerCase();
  const list = ordersSorted().filter(OTABS[tab] ? OTABS[tab][1] : () => true).filter(d => (!q.who || d.who === q.who) && (!q.type || d.type === q.type) && (!s || (d.text + ' ' + (d.topic || '') + ' ' + (d.note || '')).toLowerCase().includes(s)));
  const due = dueReviews();
  return `${ph('orders', 'سجل الأوامر والقرارات', 'مين قال وش، ولمين، ومتى. أي تأجيل لازم له موعد مراجعة', canEdit() ? `<button class="btn" id="addO">${ic('plus')} سجّل أمر أو قرار</button>` : '')}
  ${due.length ? `<div class="lockbar">${ic('history')} ${due.length} تأجيل وصل موعد مراجعته أو بدون موعد: <a data-go="orders?tab=due">راجعها الحين</a></div>` : ''}
  <div class="card"><div class="tabs">${Object.entries(OTABS).map(([k, v]) => `<button data-ot="${k}" class="${tab === k ? 'on' : ''}">${v[0]}<span class="c">${(db.decisions || []).filter(v[1]).length}</span></button>`).join('')}</div>
    <div class="chips"><input type="search" id="os" placeholder="ابحث في نص الأمر أو الموضوع…" value="${esc(q.s || '')}"><select data-f="who">${opts([...new Set([...names(), ...(db.decisions || []).map(d => d.who)])], q.who, 'كل الأشخاص')}</select><select data-f="type">${opts(OTYPE, q.type, 'كل الأنواع')}</select></div>
    ${list.map(orderCard).join('') || '<div class="empty">ما فيه شي هنا</div>'}</div>`;
}
function orderCard(d) {
  const warn = dueReviews().includes(d), task = d.task && (db.tasks || []).find(t => t.id === d.task), mn = d.minutes && (db.minutes || []).find(m => m.id === d.minutes);
  return `<div class="order ${d.status !== 'ساري' ? 'old' : ''} ${warn ? 'warn' : ''}" data-ord="${d.id}">
    <div class="fi h" style="padding:0;border:0;cursor:inherit">${av(d.who)}<span class="nm">${esc(d.who)}</span>${roleOf(d.who) ? `<span class="rl">(${esc(roleOf(d.who))})</span>` : ''}${otPill(d.type)}${d.status !== 'ساري' ? `<span class="pill grey">${esc(d.status)}</span>` : ''}<span class="tm">${esc(longDay(d.date))}</span></div>
    <div class="q">«${esc(d.text)}»</div>
    <div class="meta">${d.assignee ? `<span>${ic('user', 'sm')} موجّه لـ <b>${esc(d.assignee)}</b></span>` : ''}${d.topic ? `<span>${ic('layers', 'sm')} ${esc(d.topic)}</span>` : ''}${d.channel ? `<span>${ic('msg', 'sm')} ${esc(d.channel)}</span>` : ''}
      ${d.type === 'تأجيل' ? `<span style="color:${warn ? 'var(--orange)' : 'inherit'};font-weight:700">${ic('history', 'sm')} ${d.reviewOn ? 'المراجعة ' + esc(nice(d.reviewOn)) : 'بدون موعد مراجعة!'}</span>` : ''}
      ${task ? `<span>${ic('tasks', 'sm')} ${esc(task.title.slice(0, 40))} ${stPill(task.status)}</span>` : ''}${mn ? `<span>${ic('minutes', 'sm')} ${esc(mn.title)}</span>` : ''}${d.replacedBy ? `<span>↻ تغيّر بـ ${esc(d.replacedBy)}</span>` : ''}
      <span style="margin-inline-start:auto">${d.createdBy ? 'سجّله ' + esc(d.createdBy) : ''}</span></div></div>`;
}
pOrders.bind = () => {
  $('#addO').onclick = () => orderModal();
  $$('[data-ot]').forEach(b => b.onclick = () => setQ({ tab: b.dataset.ot }));
  $$('[data-f]').forEach(s => s.onchange = () => setQ({ [s.dataset.f]: s.value }));
  const os = $('#os'); let h; os.oninput = () => { clearTimeout(h); h = setTimeout(() => { pOrders.focus = true; setQ({ s: os.value }); }, 280); };
  if (pOrders.focus) { os.focus(); os.setSelectionRange(os.value.length, os.value.length); pOrders.focus = false; }
};
function orderModal(id, preset = {}) {
  const d = id ? db.decisions.find(x => x.id === id) : null, ro = !canEdit();
  const v = { date: today(), type: 'أمر/توجيه', status: 'ساري', channel: 'اجتماع', ...(d || {}), ...preset };
  const F = [
    [{ k: 'who', l: 'مين قال / أصدر القرار', req: 1, list: names() }, { k: 'type', l: 'النوع', t: 'sel', o: OTYPE, blank: false }, { k: 'date', l: 'متى', t: 'date', req: 1 }],
    [{ k: 'text', l: 'وش قال بالضبط', req: 1, t: 'area', rows: 2, ph: 'اكتبه زي ما انقال…' }],
    [{ k: 'assignee', l: 'موجّه لمين', t: 'sel', o: names() }, { k: 'topic', l: 'الموضوع', ph: 'مثل: إضافة البلوكات' }, { k: 'channel', l: 'وين انقال', t: 'sel', o: CHAN }],
    [{ k: 'reviewOn', l: 'موعد المراجعة', t: 'date', h: 'للتأجيل: متى نرجع له؟' }, { k: 'status', l: 'الحالة', t: 'sel', o: OSTAT, blank: false }, { k: 'attendees', l: 'الحاضرين', ph: 'اختياري' }],
    [{ k: 'task', l: 'المهمة المرتبطة', t: 'sel', o: sortTasks((db.tasks || []).filter(t => !isClosed(t) || t.id === v.task)).map(t => [t.id, `${t.id} · ${t.title.slice(0, 60)}`]) }, { k: 'minutes', l: 'من محضر', t: 'sel', o: (db.minutes || []).map(m => [m.id, m.title]) }, { k: 'replacedBy', l: 'تغيّر بقرار', t: 'sel', o: ordersSorted().filter(x => x.id !== id).map(x => [x.id, `${x.id} · ${x.text.slice(0, 40)}`]) }],
    [{ k: 'note', l: 'ملاحظة', t: 'area', rows: 2 }],
  ];
  modal(`<h2>${ic('orders')} ${d ? 'أمر / قرار ' + otPill(d.type) : 'أمر أو قرار جديد'}</h2><div class="${ro ? 'ro' : ''}">${form(F, v)}
    ${!d && !ro ? `<label style="display:flex;gap:8px;align-items:center;font-weight:700;cursor:pointer"><input type="checkbox" id="mkT" style="width:auto"> سوِّ منه مهمة للمسؤول (موعدها حسب الأولوية)</label>` : ''}</div>
    ${hist(d)}
    <div class="acts">${ro ? '' : `<button class="btn" id="sv">${ic('save', 'sm')} حفظ</button>`}<button class="btn ghost" id="cx">${ro ? 'إغلاق' : 'إلغاء'}</button><span class="sp"></span>
      ${d && !ro && d.status === 'ساري' ? `<button class="btn ghost sm" id="chg">↻ تغيّر بقرار جديد</button>` : ''}${d && canDel(d) ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
    $('#cx').onclick = close;
    if (ro) return;
    $('#sv').onclick = async () => {
      const o = readForm(F);
      if (!o.who || !o.text || !o.date) return toast('اكتب مين قال، ووش قال، ومتى', true);
      if (o.type === 'تأجيل' && !o.reviewOn && (S().rules || {}).postponeNeedsReview !== false) return toast('التأجيل لازم له موعد مراجعة، عشان ما يضيع زي «البلوكات»', true);
      const mk = $('#mkT') && $('#mkT').checked; close();
      await act(async () => {
        const nid = await mutate('decisions', arr => { let x = id ? arr.find(a => a.id === id) : null; if (!x) { x = { id: nextId(arr, 'D'), createdBy: me, createdAt: nowStamp() }; arr.push(x); } Object.assign(x, o, { updatedBy: me, updatedAt: nowStamp() }); if (preset.replaces) { const old = arr.find(a => a.id === preset.replaces); if (old) { old.status = 'تغيّر'; old.replacedBy = x.id; } } return x.id; }, id ? `عدّل ${id}` : `سجّل ${o.type} من ${o.who}`);
        if (mk) {
          const tid = await saveTask(null, { title: o.text, details: `من ${o.type} ${o.who} (${o.date})${o.topic ? ' · ' + o.topic : ''}`, owner: o.assignee, requestedBy: names().includes(o.who) ? o.who : me, priority: 'مرتفع', status: 'لم تبدأ', due: addDays(today(), priOf('مرتفع').sla), decision: nid, type: (S().types || [])[0], team: (db.members.find(m => m.name === o.assignee) || {}).team || '' });
          await mutate('decisions', arr => { arr.find(a => a.id === nid).task = tid; }, `ربط ${nid} بـ ${tid}`);
        }
      }, id ? 'انحفظ' : 'انسجّل');
    };
    if (d) {
      const c = $('#chg'); if (c) c.onclick = () => { close(); orderModal(null, { topic: d.topic, assignee: d.assignee, task: d.task, replaces: d.id, note: `يغيّر ${d.id}: «${d.text}»` }); };
      const x = $('#del'); if (x) x.onclick = async () => { close(); if (await confirmBox(`تحذف ${esc(id)} من السجل؟`, 'حذف')) act(() => mutate('decisions', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف ${id}`), 'انحذف'); };
    }
  }, true);
}

/* ---------- التقارير والمتابعة ---------- */
function pReports() {
  const tab = q.tab || 'daily';
  const T = { daily: 'إنجازات اليوم', perf: 'أداء الفريق وتوزيع الحمل', week: 'ملخص الأسبوع' };
  return `${ph('reports', 'التقارير والمتابعة', 'إنجاز كل واحد يوميًا، والحمل على كل شخص، وملخص الأسبوع', canEdit() ? `<div class="phb">${typeof canReport === 'function' && canReport() ? `<button class="btn ghost" id="repPdf">${ic('download')} تقرير PDF</button>` : ''}<button class="btn" id="addR">${ic('edit')} سجّل إنجازك اليوم</button></div>` : '')}
  <div class="stabs">${Object.entries(T).map(([k, l]) => `<button data-rt="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${tab === 'perf' ? perfView() : tab === 'week' ? weekView() : dailyView()}`;
}
function dailyView() {
  const d = q.d || today();
  return `<div class="card"><div class="ch">${ic('cal', 'ic')} ${esc(longDay(d))}<span class="sp"></span><button class="btn ghost sm" data-day="${addDays(d, -1)}">→ اليوم اللي قبل</button>${d < today() ? `<button class="btn ghost sm" data-day="${addDays(d, 1)}">اليوم اللي بعد ←</button>` : ''}<input type="date" id="dpick" value="${d}" style="width:auto"></div>
    <div class="hint" style="margin:-4px 0 12px">المهام اللي تنقفل تنضاف لحالها. الساعة 4 العصر يرن جرس يذكّر كل واحد، والساعة 6 ينرسل إنجازه لمديره في المحادثات.</div>
    <div class="people">${db.members.filter(m => m.access !== 'viewer').map(m => { const { A, r, lines } = dayReport(m.name, d);
      return `<div class="card pc" style="box-shadow:none;${lines.length ? '' : 'background:#FAFBFD'}"><div class="top">${av(m.name, 44)}<div><div class="nm" style="font-size:15px">${esc(m.name)}</div><div class="muted" style="font-size:12px">${esc(m.role)}</div></div><span class="sp" style="flex:1"></span>${r.sentAt ? '<span class="pill green">انرسل للمدير</span>' : lines.length ? `<span class="pill">${A.length} مهمة</span>` : '<span class="pill grey">ما فيه إنجاز</span>'}</div>
        ${lines.length ? `<div><b style="color:var(--green)">✓ خلّص:</b><div style="white-space:pre-wrap">${esc(lines.join('\n'))}</div></div>` : `<div class="muted" style="font-size:13px">ما قفل مهام ${d === today() ? 'اليوم لسه' : 'هاليوم'}</div>`}
        ${r.next ? `<div><b style="color:var(--blue)">← بكرة:</b><div style="white-space:pre-wrap">${esc(r.next)}</div></div>` : ''}${r.blockers ? `<div><b style="color:var(--red)">⚠ يعيقه:</b><div style="white-space:pre-wrap">${esc(r.blockers)}</div></div>` : ''}
        ${m.name === me && d === today() && canEdit() ? `<button class="btn soft sm" data-my>${r.did || r.next || r.blockers ? 'عدّل إضافاتي' : 'ضيف على إنجازي'}</button>` : ''}</div>`; }).join('')}</div></div>`;
}
function perfView() {
  const w = addDays(today(), -6), rows = db.members.map(m => { const T = (db.tasks || []).filter(t => t.owner === m.name);
    return { m, open: T.filter(isOpen).length, late: T.filter(t => isOpen(t) && tState(t) === 'late').length, rev: T.filter(t => t.status === 'بانتظار الموافقة').length, wk: T.filter(t => t.doneAt && t.doneAt >= w).length, all: T.filter(t => t.status === 'مكتملة').length, rep: (db.daily || []).filter(r => r.member === m.name && r.date >= w).length }; });
  const max = Math.max(5, ...rows.map(r => r.open));
  const none = (db.tasks || []).filter(t => isOpen(t) && !t.owner).length;
  return `<div class="card"><div class="ch">${ic('reports', 'ic')} الحمل والأداء (آخر 7 أيام)</div><div class="scroll-x"><table class="tbl"><thead><tr><th>الشخص</th><th style="width:34%">الحمل الحالي (مهام مفتوحة)</th><th>متأخرة</th><th>للمراجعة</th><th>خلّص هالأسبوع</th><th>خلّص كلها</th><th>تقارير يومية</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="rw" ${canProfile(r.m.name) ? `data-go="member?n=${encodeURIComponent(r.m.name)}"` : ''}><td>${ownerCell(r.m.name)}</td><td><div style="display:flex;gap:10px;align-items:center"><div class="bar" style="flex:1"><i style="width:${r.open / max * 100}%;${r.open > 8 ? 'background:linear-gradient(90deg,#EA580C,#DC2626)' : ''}"></i></div><b>${r.open}</b></div></td><td>${r.late ? `<span class="pill red">${r.late}</span>` : '0'}</td><td>${r.rev}</td><td><b style="color:var(--green)">${r.wk}</b></td><td>${r.all}</td><td>${r.rep}/7</td></tr>`).join('')}
    </tbody></table></div>${none ? `<div class="lockbar" style="margin:14px 0 0">${ic('alert')} ${none} مهمة مفتوحة بدون مسؤول، ما تنحسب على أحد. <a data-go="tasks?tab=all&owner=—">وزّعها</a></div>` : ''}</div>`;
}
function weekView() {
  const w = addDays(today(), -6), nx = addDays(today(), 7), T = db.tasks || [];
  const done = T.filter(t => t.doneAt && t.doneAt >= w), added = T.filter(t => (t.createdAt || '').slice(0, 10) >= w), ords = (db.decisions || []).filter(d => d.date >= w), up = T.filter(t => isOpen(t) && t.due && t.due >= today() && t.due <= nx), late = lateTasks();
  const sec = (title, icon, list, fn) => `<div class="card"><div class="ch">${ic(icon, 'ic')} ${title}<span class="sp"></span><span class="pill grey">${list.length}</span></div>${list.length ? `<div class="feed">${list.slice(0, 12).map(fn).join('')}</div>` : '<div class="empty">—</div>'}</div>`;
  const tl = t => `<div class="fi" data-task="${t.id}">${t.owner ? av(t.owner, 30) : ic('tasks')}<div class="b"><div class="t" style="margin:0">${esc(t.title.slice(0, 120))}</div><div class="muted" style="font-size:12px">${t.id} · ${esc(t.owner || 'بدون مسؤول')}${t.due ? ' · ' + esc(dShort(t.due)) : ''}</div></div></div>`;
  return `<div class="card" style="margin-bottom:18px"><div class="ch">${ic('reports', 'ic')} ملخص من ${esc(dShort(w))} إلى ${esc(dShort(today()))}<span class="sp"></span><button class="btn soft sm" id="cpyW">${ic('dup', 'sm')} انسخ الملخص (واتساب)</button></div>
    <div class="dash"><div class="card kpi green c3" style="box-shadow:none"><div class="k">${ic('check', 'lg')}</div><div><div class="n">${done.length}</div><div class="l">مهمة خلصت</div></div></div>
    <div class="card kpi blue c3" style="box-shadow:none"><div class="k">${ic('plus', 'lg')}</div><div><div class="n">${added.length}</div><div class="l">مهمة جديدة</div></div></div>
    <div class="card kpi teal c3" style="box-shadow:none"><div class="k">${ic('orders', 'lg')}</div><div><div class="n">${ords.length}</div><div class="l">أمر وقرار</div></div></div>
    <div class="card kpi red c3" style="box-shadow:none"><div class="k">${ic('alert', 'lg')}</div><div><div class="n">${late.length}</div><div class="l">متأخرة الحين</div></div></div></div></div>
  <div class="dash"><div class="c6">${sec('خلصت هالأسبوع', 'check', done, tl)}</div><div class="c6">${sec('مواعيدها خلال 7 أيام', 'clock', sortTasks(up), tl)}</div>
  <div class="c6">${sec('المتأخرة', 'alert', sortTasks(late), tl)}</div><div class="c6">${sec('أوامر وقرارات هالأسبوع', 'orders', ords, feedItem)}</div></div>`;
}
function weekText() {
  const w = addDays(today(), -6), T = db.tasks || [], done = T.filter(t => t.doneAt && t.doneAt >= w), late = lateTasks(), ld = S().launchDate;
  return `*ملخص أسبوع فريق eazyBIM* (${dShort(w)} – ${dShort(today())})\n✅ خلصت: ${done.length} مهمة\n⚠️ متأخرة: ${late.length}\n🚀 باقي على الإطلاق: ${Math.max(0, dayDiff(ld, today()))} يوم (${dShort(ld)})\n\n` +
    db.members.map(m => `• ${m.name}: خلّص ${done.filter(t => t.owner === m.name).length}، مفتوح ${T.filter(t => t.owner === m.name && isOpen(t)).length}${late.filter(t => t.owner === m.name).length ? `، متأخر ${late.filter(t => t.owner === m.name).length}` : ''}`).join('\n') +
    (late.length ? `\n\n*المتأخرة:*\n${sortTasks(late).slice(0, 10).map(t => `- ${t.title.slice(0, 70)} (${t.owner || 'بدون مسؤول'})`).join('\n')}` : '');
}
pReports.bind = () => {
  if ($('#addR')) $('#addR').onclick = () => dailyModal();
  if ($('#repPdf')) $('#repPdf').onclick = () => reportModal({ d: q.tab === 'daily' || !q.tab ? q.d : '' });
  $$('[data-rt]').forEach(b => b.onclick = () => setQ({ tab: b.dataset.rt }));
  $$('[data-day]').forEach(b => b.onclick = () => setQ({ d: b.dataset.day }));
  const dp = $('#dpick'); if (dp) dp.onchange = () => setQ({ d: dp.value > today() ? today() : dp.value });
  const my = $('[data-my]'); if (my) my.onclick = () => dailyModal();
  const cw = $('#cpyW'); if (cw) cw.onclick = async () => { const t = weekText(); try { await navigator.clipboard.writeText(t); toast('انسخ الملخص'); } catch { modal(`<h2>الملخص</h2><textarea style="min-height:260px">${esc(t)}</textarea><div class="acts"><button class="btn ghost" id="cx">إغلاق</button></div>`, c => $('#cx').onclick = c); } };
};
/* إنجاز اليوم: المهام المقفولة تنضاف لحالها، والشخص يضيف اللي ما كان مهمة */
const autoDone = (n, d = today()) => (RAW.tasks || db.tasks || []).filter(t => t.owner === n && t.doneAt === d && t.status === 'مكتملة');
const waitN = n => (RAW.tasks || db.tasks || []).filter(t => t.owner === n && t.status === WAIT).length;
function dayReport(n, d = today()) {
  const r = (RAW.daily || db.daily || []).find(x => x.member === n && x.date === d) || {}, A = autoDone(n, d), T = new Set(A.map(t => t.title.trim()));
  const extra = (r.did || '').split('\n').map(x => x.replace(/^\s*[•✓\-]\s*/, '').trim()).filter(x => x && !T.has(x));
  return { A, r, lines: [...A.map(t => '✓ ' + t.title), ...extra.map(x => '• ' + x)] };
}
function dailyModal() {
  if (!canEdit()) return;
  const { A, r } = dayReport(me), T = new Set(A.map(t => t.title.trim()));
  const extra = (r.did || '').split('\n').map(x => x.replace(/^\s*[•✓\-]\s*/, '').trim()).filter(x => x && !T.has(x)).join('\n');
  const soon = sortTasks((db.tasks || []).filter(t => t.owner === me && isOpen(t) && t.status !== WAIT)).slice(0, 3).map(t => '• ' + t.title).join('\n');
  const F = [[{ k: 'did', l: 'شي ثاني خلّصته وما كان مهمة؟ (اختياري)', t: 'area', rows: 3, ph: 'مثلاً: اجتماع مع مكتب، مكالمة، ساعدت زميل…' }], [{ k: 'next', l: 'وش بتسوي بكرة؟', t: 'area', rows: 3 }], [{ k: 'blockers', l: 'شي يعيقك أو تحتاج فيه أحد؟', t: 'area', rows: 2 }]];
  modal(`<h2>${ic('edit')} إنجاز اليوم · ${esc(longDay(today()))}</h2>
    <div class="steps" style="margin-top:0"><b>${A.length ? `✓ خلّصت ${A.length} مهمة اليوم (تنضاف لحالها):` : 'لسه ما قفلت مهمة اليوم. أي مهمة تقفلها تنضاف هنا لحالها.'}</b>${A.length ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(A.map(t => '✓ ' + t.title).join('\n'))}</div>` : ''}</div>
    ${waitN(me) ? `<div class="hint">⏳ ${waitN(me)} مهمة بانتظار موافقة ${esc(okNames(me))}: تنضاف لإنجازك يوم يوافق عليها.</div>` : ''}
    ${form(F, { did: extra, next: r.next != null ? r.next : soon, blockers: r.blockers || '' })}
    <div class="hint">الساعة 6 المغرب ينرسل إنجازك لمديرك في المحادثات، حتى لو ما ضفت شي.</div>
    <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const o = readForm(F); close();
      await act(() => mutate('daily', arr => { let x = arr.find(a => a.member === me && a.date === today()); if (!x) { x = { id: nextId(arr, 'R', 4), member: me, date: today(), createdAt: nowStamp() }; arr.push(x); } Object.assign(x, o, { updatedAt: nowStamp(), updatedBy: me }); }, 'سجّل إنجاز اليوم'), 'انحفظ');
    };
  });
}
/* مدير كل شخص: الأخصائي لمدير فريقه، ومدير الفريق والإدارة للمدير العام */
function managerOf(n) {
  const m = memOf(n) || {}, all = rawM().filter(x => x.name !== n && x.access !== 'viewer');
  const gm = all.filter(x => x.access === 'super' && scopeOf(x) === 'الإدارة'), gm1 = gm.filter(x => /مدير/.test(x.role || ''));
  if (m.access === 'super' && scopeOf(m) === 'الإدارة' && /مدير/.test(m.role || '')) return null;
  const general = (gm1.length ? gm1 : gm)[0] || null;
  if (scopeOf(m) === 'الإدارة' || /مدير/.test(m.role || '')) return general;
  return all.find(x => x.team === m.team && /مدير/.test(x.role || '')) || general;
}
function dayText(n) {
  const { lines, r } = dayReport(n);
  return [`📋 إنجاز اليوم · ${longDay(today())}`, lines.length ? lines.join('\n') : 'ما قفلت مهام في النظام اليوم.', waitN(n) ? `⏳ ${waitN(n)} بانتظار موافقة ${okNames(n)}` : '', r.next ? `\n← بكرة:\n${r.next}` : '', r.blockers ? `\n⚠ يعيقني:\n${r.blockers}` : ''].filter(Boolean).join('\n');
}
async function sendDayReport() {
  const mg = managerOf(me); if (!mg) return;
  const cur = (RAW.daily || db.daily || []).find(x => x.member === me && x.date === today()); if (cur && cur.sentAt) return;
  await mutate('daily', arr => { let x = arr.find(a => a.member === me && a.date === today()); if (!x) { x = { id: nextId(arr, 'R', 4), member: me, date: today(), createdAt: nowStamp() }; arr.push(x); } x.sentAt = nowStamp(); x.sentTo = mg.name; }, `أرسل إنجاز اليوم لـ ${mg.name}`);
  post(dmId(meM().id, mg.id), { id: newId(), by: me, at: nowStamp(), text: dayText(me).slice(0, 4000), pending: true });
}
/* الجرس الساعة 4 العصر، والإرسال الساعة 6، وملخص للمدير */
function dayTick() {
  try {
    if (!me || !db.members || !canEdit() || !memOf(me)) return;
    const h = new Date().getHours(), k = `ez_day_${me}_${today()}`, st = JSON.parse(localStorage.getItem(k) || '{}'), save = () => localStorage.setItem(k, JSON.stringify(st));
    if (h >= 16 && h < 18 && !st.bell) { st.bell = 1; save(); notify({ title: '🔔 إنجاز اليوم', body: `خلّصت ${autoDone(me).length} مهمة اليوم. ضيف أي شي ثاني ووش بتسوي بكرة قبل الساعة 6`, icon: '🔔', sound: 'bell', tag: 'day-bell', target: { daily: 1 } }); }
    if (h >= 18 && !st.sent) { st.sent = 1; save(); sendDayReport().catch(() => { st.sent = 0; save(); }); }
    if (h >= 18 && isLead() && !st.sum) {
      const L = db.members.filter(m => m.name !== me && m.access !== 'viewer' && (isSuper() || managerOf(m.name) && managerOf(m.name).name === me));
      if (L.length) { st.sum = 1; save(); notify({ title: '📋 إنجازات اليوم', body: L.map(m => `${m.name}: ${autoDone(m.name).length}`).join(' · '), icon: '📋', sound: 'done', tag: 'day-sum', target: { route: 'reports', q: { tab: 'daily' } } }); }
    }
  } catch (e) { }
}
setInterval(dayTick, 60000); setTimeout(dayTick, 8000);

/* ---------- خطة الإطلاق ---------- */
const LSTAT = ['لم تبدأ', 'قيد التنفيذ', 'بانتظار رد', 'مكتملة'];
function pLaunch() {
  const P = S().phases || [], items = db.launch || [], ld = S().launchDate || '2026-12-20';
  const blockers = (db.tasks || []).filter(t => t.beforeLaunch && !isClosed(t));
  const grp = [...P.map(p => [p, items.filter(i => i.phase === p.id)]), [{ id: '', name: 'بدون مرحلة', color: '#94A3B8' }, items.filter(i => !i.phase || !phaseOf(i.phase))]].filter((g, i) => i < P.length || g[1].length);
  return `${ph('launch', 'خطة الإطلاق', `الإطلاق ${esc(longDay(ld))} · باقي ${Math.max(0, dayDiff(ld, today()))} يوم`, `${isSuper() ? `<a class="btn ghost" data-go="settings?tab=phases">${ic('settings', 'sm')} المراحل والتاريخ</a>` : ''}<button class="btn" id="addL">${ic('plus')} بند جديد</button>`)}
  <div class="dash"><div class="c5">${launchCard()}${isSuper() ? `<div class="card ldate"><label class="l">${ic('cal', 'sm')} موعد الإطلاق</label><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="date" id="ldD" value="${esc(ld)}" style="width:auto"><label style="display:flex;gap:6px;align-items:center;font-weight:700;font-size:13px;cursor:pointer"><input type="checkbox" id="ldC" style="width:auto" ${S().launchConfirmed ? 'checked' : ''}> مؤكد رسميًا</label><button class="btn sm" id="ldS">${ic('save', 'sm')} حفظ</button></div></div>` : ''}</div>
    <div class="card c7"><div class="ch">${ic('layers', 'ic')} تقدّم المراحل</div>${phaseList()}
      ${blockers.length ? `<div class="lockbar" style="margin:12px 0 0">${ic('alert')} ${blockers.length} مهمة لازم تخلص قبل الإطلاق وهي مفتوحة. <a data-go="tasks?tab=cur&bl=1&who=all">شوفها</a></div>` : ''}</div>
    <div class="card c12"><div class="ch">${ic('cal', 'ic')} الجدول الزمني<span class="sp"></span>${ganttNav()}</div>${gantt()}</div>
    ${grp.map(([p, L]) => `<div class="card c6"><div class="ch"><i style="width:12px;height:12px;border-radius:50%;background:${esc(p.color)}"></i>${esc(p.name)}<span class="sp"></span>${p.start ? `<span class="muted" style="font-size:13px">${esc(dShort(p.start))} ← ${esc(dShort(p.end))}</span>` : ''}</div>
      ${L.length ? `<table class="tbl"><tbody>${L.map(i => `<tr class="rw" data-li="${i.id}"><td><div class="tt" style="font-weight:700">${esc(i.item)}</div>${i.note ? `<div class="muted" style="font-size:12px">${esc(i.note)}</div>` : ''}</td><td>${ownerCell(i.owner)}</td><td>${i.due ? esc(dShort(i.due)) : '<span class="muted">—</span>'}</td><td>${stPill(i.status === 'تم' ? 'مكتملة' : i.status)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">ما فيه بنود</div>'}
      ${(db.tasks || []).filter(t => t.phase === p.id && p.id).length ? `<div class="muted" style="font-size:13px;margin-top:8px">+ ${(db.tasks || []).filter(t => t.phase === p.id).length} مهمة مربوطة بالمرحلة · <a data-go="tasks?tab=all&who=all&phase=${p.id}">افتحها</a></div>` : ''}</div>`).join('')}
  </div>`;
}
pLaunch.bind = () => { cdStart();
  const ls = $('#ldS'); if (ls) ls.onclick = () => { const d = $('#ldD').value, c = $('#ldC').checked; if (!d) return toast('اختر التاريخ', true); act(() => mutate('settings', st => { st.launchDate = d; st.launchConfirmed = c; }, `غيّر موعد الإطلاق إلى ${d}`), `موعد الإطلاق صار ${dShort(d)}`); }; $$('[data-gm]').forEach(b => b.onclick = () => { GOFF = +b.dataset.gm ? GOFF + +b.dataset.gm : 0; render.keep = true; render(); }); $('#addL').onclick = () => launchModal(); $$('[data-li]').forEach(r => r.onclick = () => launchModal(r.dataset.li)); };
function launchModal(id) {
  const x = id ? db.launch.find(a => a.id === id) : null;
  const F = [[{ k: 'item', l: 'البند', req: 1 }], [{ k: 'phase', l: 'المرحلة', t: 'sel', o: (S().phases || []).map(p => [p.id, p.name]), add: 'phases' }, { k: 'owner', l: 'المسؤول', t: 'sel', o: names() }],
    [{ k: 'due', l: 'الموعد', t: 'date' }, { k: 'status', l: 'الحالة', t: 'sel', o: LSTAT, blank: false }], [{ k: 'note', l: 'ملاحظة', t: 'area', rows: 2 }]];
  modal(`<h2>${ic('launch')} ${x ? 'بند في خطة الإطلاق' : 'بند جديد في خطة الإطلاق'}</h2>${form(F, { status: 'لم تبدأ', ...(x || {}), status: x && x.status === 'تم' ? 'مكتملة' : (x || {}).status || 'لم تبدأ' })}${hist(x)}
    <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button><span class="sp"></span>${x && isSuper() ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => { const o = readForm(F); if (!o.item) return toast('اكتب البند', true); close();
      await act(() => mutate('launch', arr => { let y = id ? arr.find(a => a.id === id) : null; if (!y) { y = { id: nextId(arr, 'L', 2), createdBy: me, createdAt: nowStamp() }; arr.push(y); } Object.assign(y, o, { updatedBy: me, updatedAt: nowStamp() }); }, id ? `عدّل ${id}` : `أضاف بند إطلاق: ${o.item.slice(0, 40)}`)); };
    const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox('تحذف هالبند؟', 'حذف')) act(() => mutate('launch', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف ${id}`), 'انحذف'); };
  });
}

/* ---------- الفريق والصلاحيات ---------- */
const PERMS = [
  ['يشوف', (a, sc) => a === 'viewer' || sc === 'الإدارة' ? 'الكل' : sc === 'التسويق' ? 'التسويق + الإدارة' : 'التقنية + الإدارة'],
  ['يضيف مهام وأوامر ومحاضر وملفات', (a) => a === 'viewer' ? 0 : 1],
  ['يسجّل الاجتماع اليومي', (a, sc) => a === 'viewer' ? 0 : sc !== 'الإدارة' ? 'فريقه' : a === 'super' ? 'الكل' : 0],
  ['يوزّع مهام على غيره', (a, sc) => a !== 'super' ? 0 : sc === 'الإدارة' ? 'الكل' : 'فريقه'],
  ['يعدّل مهام غيره', (a, sc) => a !== 'super' ? 0 : sc === 'الإدارة' ? 'الكل' : 'فريقه'],
  ['يحذف', (a, sc) => a !== 'super' ? 0 : sc === 'الإدارة' ? 'الكل' : 'فريقه'],
  ['يدير الفريق والحسابات والصلاحيات', (a, sc) => a === 'super' && sc === 'الإدارة' ? 1 : 0],
  ['الإعدادات', (a, sc) => a === 'super' && sc === 'الإدارة' ? 1 : 0],
];
function pTeam() {
  return `${ph('team', 'الفريق والصلاحيات', 'مين مسؤول عن وش، وكل واحد وش يقدر يسوي', isSuper() ? `<button class="btn ghost" id="bulkA">${ic('shield')} حسابات الكل</button> <button class="btn" id="addM">${ic('plus')} شخص جديد</button>` : '')}
  <div class="people">${db.members.map(m => { const T = (db.tasks || []).filter(t => t.owner === m.name);
    return `<div class="card pc"><div class="top" ${canProfile(m.name) ? `data-go="member?n=${encodeURIComponent(m.name)}" style="cursor:pointer" title="الملف الشخصي"` : ''}>${av(m.name)}<div style="flex:1;min-width:0"><div class="nm">${esc(m.name)}</div><div class="muted" style="font-size:13px">${esc(m.role)}${m.team ? ' · ' + esc(m.team) : ''}</div>
      <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><span class="pill ${m.access === 'super' ? 'navy' : m.access === 'admin' ? '' : 'grey'}">${ic('shield', 'sm')} ${esc(roleLabel(m))}</span>${activeToday(m.name) ? '<span class="pill green">نشط اليوم</span>' : ''}${isSuper() ? (m.username ? `<span class="pill grey" dir="ltr">@${esc(m.username)}</span>` : '<span class="pill amber">بدون حساب</span>') : ''}</div></div></div>
      <div class="stats"><div data-go="member?n=${encodeURIComponent(m.name)}"><b>${T.filter(isOpen).length}</b><small>مفتوحة</small></div><div data-go="member?n=${encodeURIComponent(m.name)}"><b style="color:var(--red)">${T.filter(t => isOpen(t) && tState(t) === 'late').length}</b><small>متأخرة</small></div><div data-go="member?n=${encodeURIComponent(m.name)}"><b style="color:var(--green)">${T.filter(t => t.status === 'مكتملة').length}</b><small>مكتملة</small></div><div data-go="orders?who=${encodeURIComponent(m.name)}"><b>${(db.decisions || []).filter(d => d.who === m.name).length}</b><small>أوامره</small></div></div>
      ${!isSuper() && isLead() && m.team === myTeam() ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn soft sm" data-nt="${esc(m.name)}">${ic('plus', 'sm')} مهمة له</button></div>` : ''}${isSuper() ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn soft sm" data-nt="${esc(m.name)}">${ic('plus', 'sm')} مهمة له</button><button class="btn ghost sm" data-em="${m.id}">${ic('edit', 'sm')} تعديل</button>${m.username ? `<button class="btn ghost sm" data-ac="${m.id}:reset">كلمة مرور جديدة</button>${m.name !== me ? `<button class="btn ghost sm" data-ac="${m.id}:off">إيقاف الحساب</button>` : ''}` : `<button class="btn soft sm" data-ac="${m.id}:new">${ic('user', 'sm')} سوِّ له حساب</button>`}</div>` : ''}</div>`; }).join('')}</div>
  <div class="card" style="margin-top:18px"><div class="ch">${ic('shield', 'ic')} الصلاحيات</div><div class="scroll-x"><table class="tbl matrix"><thead><tr><th>وش يقدر يسوي</th>${ROLES.map(([a, sc]) => `<th>${esc(roleName(a, sc))}</th>`).join('')}</tr></thead><tbody>
    ${PERMS.map(r => `<tr><td>${esc(r[0])}</td>${ROLES.map(rl => { const x = r[1](...rl); return `<td>${x === 1 ? `<span style="color:var(--green)">${ic('check')}</span>` : x ? `<span style="font-size:12px;font-weight:700">${esc(x)}</span>` : '<span class="muted">—</span>'}</td>`; }).join('')}</tr>`).join('')}
    ${seeAll() ? `<tr><td><b>مين عنده هالصلاحية الحين</b></td>${ROLES.map(([a, sc]) => `<td style="font-size:13px">${db.members.filter(m => (m.access || 'viewer') === a && (a === 'viewer' || scopeOf(m) === sc)).map(m => esc(m.name)).join('، ') || '—'}</td>`).join('')}</tr>` : ''}</tbody></table></div></div>`;
}
pTeam.bind = () => {
  const a = $('#addM'); if (a) a.onclick = () => memberModal();
  const ba = $('#bulkA'); if (ba) ba.onclick = bulkAccounts;
  $$('[data-em]').forEach(b => b.onclick = () => memberModal(b.dataset.em));
  $$('[data-nt]').forEach(b => b.onclick = ev => { ev.stopPropagation(); taskModal(null, { owner: b.dataset.nt, orderType: b.dataset.nt !== me ? 'أمر' : '', team: ((db.members || []).find(m => m.name === b.dataset.nt) || {}).team || '' }); });
  $$('[data-ac]').forEach(b => b.onclick = () => { const [id, mode] = b.dataset.ac.split(':'); accountFor(db.members.find(m => m.id === id), mode); });
};
function resizePhoto(file, size = 160) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; const s = Math.min(img.width, img.height), x = c.getContext('2d');
    x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', .85)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
}
function memberModal(id) {
  const m = id ? db.members.find(x => x.id === id) : null; let photo = m ? m.photo || '' : '';
  const F = [[{ k: 'name', l: 'الاسم', req: 1, h: m ? 'الاسم ما يتغيّر عشان مهامه وأوامره مربوطة فيه' : '' }, { k: 'role', l: 'المسمّى', req: 1 }], [{ k: 'team', l: 'فريق العمل (لوحته)', t: 'sel', o: S().teams || [], add: 'teams' }, { k: 'role2', l: 'الصلاحية', t: 'sel', o: ROLES.map(([a, sc]) => [a + '|' + sc, roleName(a, sc)]), blank: false, h: 'المشاهد المستقل يشوف بس، ما يقدر يسوي أي شي' }]];
  modal(`<h2>${ic('user')} ${m ? esc(m.name) : 'شخص جديد'}</h2>
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px"><span id="pv">${m ? av(m.name, 72) : `<span class="av" style="width:72px;height:72px;background:#CBD5E1">${ic('user', 'lg')}</span>`}</span>
      <div><label class="btn ghost sm" style="cursor:pointer">${ic('upload', 'sm')} صورة<input type="file" accept="image/*" id="ph" hidden></label> <button class="btn ghost sm" id="phx">بدون صورة</button><div class="hint">تتصغّر تلقائي (160×160)</div></div></div>
    ${form(F, m ? { ...m, role2: m.access === 'viewer' || !m.access ? 'viewer|' : m.access + '|' + scopeOf(m) } : { role2: 'admin|التسويق' })}
    <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button><span class="sp"></span>${m && m.name !== me ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف من الفريق</button>` : ''}</div>`, close => {
    if (m) $('#f_name').readOnly = true;
    const show = () => { $('#pv').innerHTML = photo ? `<span class="av" style="width:72px;height:72px;background-image:url('${photo}')"></span>` : (m ? `<span class="av" style="width:72px;height:72px;font-size:24px;background:${color(m.name)}">${esc(initial(m.name))}</span>` : ''); };
    $('#ph').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { photo = await resizePhoto(f); show(); } catch { toast('ما قدرت أقرأ الصورة', true); } };
    $('#phx').onclick = () => { photo = ''; show(); };
    $('#cx').onclick = close;
    $('#sv').onclick = async () => {
      const o = readForm(F); if (!o.name || !o.role) return toast('اكتب الاسم والمسمّى', true);
      if (!m && names().includes(o.name)) return toast('الاسم موجود', true);
      const [ac, sc] = (o.role2 || 'viewer|').split('|'); delete o.role2; o.access = ac; o.scope = sc;
      // ينزّل صلاحيته بنفسه: مسموح بتأكيد، بشرط يبقى سوبر أدمن مدير ثاني عنده حساب (يرجّعها له)
      const down = !!m && m.name === me && !(ac === 'super' && sc === 'الإدارة');
      const others = arr => arr.some(x => x.name !== me && x.access === 'super' && scopeOf(x) === 'الإدارة' && x.username);
      const LAST = 'أنت آخر «سوبر أدمن مدير» عنده حساب. عيّن واحد ثاني قبل، عشان ما ينقفل النظام على الكل';
      if (down && !others(rawM())) return toast(LAST, true);
      close();
      if (down && !await confirmBox(`تنزّل صلاحيتك إلى «${esc(roleName(ac, sc))}»؟<br>ما راح تقدر تفتح الإعدادات ولا تدير الحسابات والصلاحيات، وما ترجع إلا لو رفعك سوبر أدمن مدير ثاني.`, 'نزّل صلاحيتي')) return;
      await act(() => mutate('members', arr => { if (down && !others(arr)) throw new Error(LAST); let x = id ? arr.find(a => a.id === id) : null; if (!x) { x = { id: 'm' + (arr.reduce((a, b) => Math.max(a, +String(b.id).slice(1) || 0), 0) + 1), username: '' }; arr.push(x); } Object.assign(x, o, { photo }); }, id ? `عدّل بيانات ${o.name}` : `أضاف ${o.name} للفريق`));
    };
    const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox(`تحذف ${esc(m.name)} من الفريق؟ مهامه تبقى باسمه، وحسابه ${m.username ? 'لازم توقفه قبل' : 'ما عنده'}.`, 'حذف')) {
      if (m.username) return toast('أوقف حسابه أول', true); act(() => mutate('members', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف ${m.name} من الفريق`), 'انحذف'); } };
  });
}

/* ---------- الملفات والمستندات ---------- */
const EXT = n => (String(n).split('.').pop() || '').toLowerCase();
const FT = { pdf: ['#DC2626', 'PDF'], doc: ['#1565D8', 'DOC'], docx: ['#1565D8', 'DOC'], xls: ['#16A34A', 'XLS'], xlsx: ['#16A34A', 'XLS'], csv: ['#16A34A', 'CSV'], ppt: ['#EA580C', 'PPT'], pptx: ['#EA580C', 'PPT'], png: ['#7C3AED', 'IMG'], jpg: ['#7C3AED', 'IMG'], jpeg: ['#7C3AED', 'IMG'], webp: ['#7C3AED', 'IMG'], mp4: ['#0891B2', 'VID'], zip: ['#64748B', 'ZIP'], dwg: ['#B45309', 'DWG'], dxf: ['#B45309', 'DXF'] };
function pFiles() {
  const s = (q.s || '').toLowerCase(), F = (db.files || []).filter(f => (!q.cat || f.cat === q.cat) && (!s || (f.name + ' ' + (f.note || '')).toLowerCase().includes(s))).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return `${ph('files', 'الملفات والمستندات', 'مكان واحد لكل ملفات الشغل (محفوظة في مستودع GitHub الخاص)', isLead() ? `${audOpts('f').length > 1 ? `<select id="fAud" title="لمين الملف؟" style="width:auto">${audOpts('f').map(([v, l]) => `<option value="${esc(v)}" ${newAud() === v ? 'selected' : ''}>لـ ${esc(l)}</option>`).join('')}</select>` : ''}<button class="btn ghost" id="addLink">${ic('link')} رابط</button><label class="btn" style="cursor:pointer">${ic('upload')} رفع ملف<input type="file" id="up" multiple hidden></label>` : '')}
  <div class="drop" id="drop" ${isLead() ? '' : 'hidden'}>${ic('upload', 'lg')}<div style="font-weight:700;margin-top:6px">اسحب الملفات هنا</div><div style="font-size:13px">حتى 100 ميقا للملف. أكبر من كذا (فيديوهات طويلة) حط رابط Google Drive أو OneDrive.</div></div>
  <div class="chips"><input type="search" id="fs" placeholder="ابحث في الملفات…" value="${esc(q.s || '')}"><button class="btn ${!q.cat ? 'soft' : 'ghost'} sm" data-cat="">الكل (${(db.files || []).length})</button>${FILECATS.map(c => { const n = (db.files || []).filter(f => f.cat === c).length; return n || q.cat === c ? `<button class="btn ${q.cat === c ? 'soft' : 'ghost'} sm" data-cat="${esc(c)}">${esc(c)} (${n})</button>` : ''; }).join('')}</div>
  ${F.length ? `<div class="files">${F.map(f => { const [c, l] = f.kind === 'link' ? ['#0E9F8E', 'رابط'] : FT[EXT(f.name)] || ['#64748B', EXT(f.name).toUpperCase().slice(0, 4) || 'ملف'];
    return `<div class="fc"><div class="fi2" style="background:${c}18;color:${c}">${f.kind === 'link' ? ic('link') : esc(l)}</div><div style="flex:1;min-width:0"><div class="nm">${esc(f.name)}</div><div class="mt"><span class="pill grey" style="font-size:12px;padding:1px 8px">${esc(AUDL[fileAud(f)] || fileAud(f))}</span> ${esc(f.cat || 'عام')} · ${f.size ? fmtSize(f.size) + ' · ' : ''}${esc(f.createdBy || '')} · ${esc(nice((f.createdAt || '').slice(0, 10)))}</div>${f.note ? `<div class="mt" style="color:var(--ink2)">${esc(f.note)}</div>` : ''}
      <div class="ac">${f.kind === 'link' ? `<a class="btn soft sm" href="${esc(f.url)}" target="_blank" rel="noopener">${ic('link', 'sm')} فتح</a>` : `<button class="btn soft sm" data-dl="${f.id}">${ic('download', 'sm')} تنزيل</button>`}${canWriteItem({ ...f, team: fileAud(f) }) ? `<button class="btn ghost sm" data-fe="${f.id}">${ic('edit', 'sm')}</button>` : ''}${canDel({ ...f, team: fileAud(f) }) ? `<button class="btn ghost sm" data-fd="${f.id}" title="حذف">${ic('trash', 'sm')}</button>` : ''}</div></div></div>`; }).join('')}</div>` : `<div class="card empty">${(db.files || []).length ? 'ما فيه ملفات تطابق' : 'ما فيه ملفات لسه. ارفع أول ملف أو حط رابط.'}</div>`}`;
}
pFiles.bind = () => {
  const up = files => [...files].reduce((p, f) => p.then(() => uploadFile(f)), Promise.resolve()).then(() => render());
  const fa = $('#fAud'); if (fa) fa.onchange = () => { q.aud = fa.value; };
  if (!isLead()) { $$('[data-cat]').forEach(b => b.onclick = () => setQ({ cat: b.dataset.cat })); const fs0 = $('#fs'); let h0; fs0.oninput = () => { clearTimeout(h0); h0 = setTimeout(() => { pFiles.focus = true; setQ({ s: fs0.value }); }, 280); }; if (pFiles.focus) { fs0.focus(); pFiles.focus = false; } $$('[data-dl]').forEach(b => b.onclick = () => downloadFile(db.files.find(f => f.id === b.dataset.dl))); return; }
  $('#up').onchange = e => up(e.target.files);
  const d = $('#drop'); d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); up(e.dataTransfer.files); };
  $('#addLink').onclick = () => fileModal();
  $$('[data-cat]').forEach(b => b.onclick = () => setQ({ cat: b.dataset.cat }));
  const fs = $('#fs'); let h; fs.oninput = () => { clearTimeout(h); h = setTimeout(() => { pFiles.focus = true; setQ({ s: fs.value }); }, 280); };
  if (pFiles.focus) { fs.focus(); fs.setSelectionRange(fs.value.length, fs.value.length); pFiles.focus = false; }
  $$('[data-dl]').forEach(b => b.onclick = () => downloadFile(db.files.find(f => f.id === b.dataset.dl)));
  $$('[data-fe]').forEach(b => b.onclick = () => fileModal(b.dataset.fe));
  $$('[data-fd]').forEach(b => b.onclick = async () => { const f = db.files.find(x => x.id === b.dataset.fd); if (!await confirmBox(`تحذف «${esc(f.name)}»؟`, 'حذف')) return;
    act(async () => { if (f.path) { const mt = await (DEMO ? null : GH.meta(f.path)); if (mt) await store.del(f.path, mt.sha, `${me}: حذف ملف ${f.name}`); } await mutate('files', arr => { arr.splice(arr.findIndex(a => a.id === f.id), 1); }, `حذف ملف ${f.name}`); }, 'انحذف'); });
};
const newAud = () => { const o = audOpts('f').map(x => x[0]); return o.includes(q.aud) ? q.aud : o[0] || myScope() || 'الإدارة'; };
async function uploadFile(file) {
  if (file.size > 100 * 1048576) return toast(`«${file.name}» أكبر من 100 ميقا. حطه رابط.`, true);
  const big = file.size > 20 * 1048576; toast(big ? `يرفع «${file.name}» (${fmtSize(file.size)})… الملفات الكبيرة تاخذ دقيقة أو أكثر، لا تقفل الصفحة` : `يرفع «${file.name}»…`);
  try {
    const buf = new Uint8Array(await file.arrayBuffer()), id = nextId(RAW.files || db.files || [], 'F'), ext = EXT(file.name).replace(/[^a-z0-9]/g, '').slice(0, 6), path = `data/files/${id}${ext ? '.' + ext : ''}`;
    if (big) await store.putBig(path, buf, `${me}: رفع ${file.name}`); else await store.put(path, buf, undefined, `${me}: رفع ${file.name}`);
    await mutate('files', arr => { arr.push({ id: nextId(arr, 'F'), kind: 'file', name: file.name, path, size: file.size, type: file.type, cat: q.cat || 'عام', note: '', team: newAud(), createdBy: me, createdAt: nowStamp() }); }, `رفع ملف ${file.name}`);
    toast(`انرفع «${file.name}»`);
  } catch (e) { toast(errMsg(e), true); }
}
async function downloadFile(f) {
  track('نزّل ملف: ' + f.name);
  try { toast('يجهّز التنزيل…'); const b = await store.blob(f.path), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  catch (e) { toast(errMsg(e), true); }
}
function fileModal(id) {
  const f = id ? db.files.find(x => x.id === id) : null, link = !f || f.kind === 'link';
  const F = [[{ k: 'name', l: link ? 'الاسم' : 'اسم الملف', req: 1 }], ...(link ? [[{ k: 'url', l: 'الرابط', req: 1, ph: 'https://…' }]] : []), [{ k: 'cat', l: 'التصنيف', t: 'sel', o: FILECATS, blank: false }, { k: 'team', l: 'لمين؟', t: 'sel', o: audOpts('f'), blank: false }], [{ k: 'note', l: 'وصف قصير', t: 'area', rows: 2 }]];
  modal(`<h2>${ic(link ? 'link' : 'files')} ${f ? 'تعديل' : 'رابط جديد'}</h2>${form(F, f ? { ...f, team: fileAud(f) } : { cat: q.cat || 'عام', team: newAud() })}<div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; if (link) $('#f_url').dir = 'ltr';
    $('#sv').onclick = async () => { const o = readForm(F); if (!o.name || (link && !/^https?:\/\//.test(o.url))) return toast('اكتب الاسم ورابط يبدأ بـ https://', true); close();
      await act(() => mutate('files', arr => { let x = id ? arr.find(a => a.id === id) : null; if (!x) { x = { id: nextId(arr, 'F'), kind: 'link', createdBy: me, createdAt: nowStamp() }; arr.push(x); } Object.assign(x, o, { updatedBy: me, updatedAt: nowStamp() }); }, id ? `عدّل ملف ${o.name}` : `أضاف رابط ${o.name}`)); };
  });
}

/* ---------- الإعدادات (سوبر أدمن) ---------- */
let SD = null, sdSaved = '';
const STABS = [['general', 'الإعدادات العامة', 'settings'], ['tasks', 'إدارة المهام', 'tasks'], ['phases', 'المشاريع والإطلاق', 'launch'], ['notify', 'التنبيهات والإشعارات', 'bell'], ['security', 'الحسابات والأمان', 'shield'], ['backup', 'النسخ الاحتياطي', 'db'], ['log', 'سجل التغييرات', 'history']];
const RULES = [['requireOwner', 'لازم مسؤول لكل مهمة', 'ما تنحفظ مهمة مفتوحة بدون شخص واحد مسؤول عنها'], ['requireDue', 'لازم موعد نهائي', 'كل مهمة مفتوحة لها تاريخ'], ['autoDueFromSla', 'الموعد تلقائي حسب الأولوية', 'لو انترك فاضي: عاجل يوم، مرتفع 3، متوسط 7…'], ['postponeNeedsReview', 'التأجيل لازم له موعد مراجعة', 'للمهام والأوامر، عشان ما يضيع شي زي «البلوكات»'], ['noteToClose', 'لا إغلاق بدون مخرجات', 'يكتب وش انسلّم قبل «مكتملة»'], ['leadApproval', 'موافقة السوبر أدمن قبل القفل', 'الأدمن يخلّص، وسوبر أدمن فريقه يتأكد ويوافق، وبعدها تنقفل وتوصل للإدارة'], ['meetWeekend', 'الجمعة والسبت بدون اجتماع', 'ما يرن جرس الاجتماع اليومي فيها ولا تنحسب على الفريق']];
const NOTIF = [['assigned', 'مهمة لك انضافت أو تعدّلت', 'tasks'], ['late', 'مهامك المتأخرة', 'alert'], ['mention', 'أحد ذكرك بـ @ في تعليق', 'msg'], ['review', 'مهام تنتظر موافقتك', 'eye'], ['orders', 'أوامر موجّهة لك، وتأجيلات وصل موعد مراجعتها', 'orders'], ['daily', 'تذكير إنجاز اليوم (بعد 12 الظهر)', 'edit']];
function pSettings() {
  const tab = q.tab || 'general';
  if (!SD) { SD = JSON.parse(JSON.stringify(S())); sdSaved = JSON.stringify(SD); }
  const dirty = JSON.stringify(SD) !== sdSaved, draftTab = !['security', 'backup', 'log'].includes(tab);
  return `${ph('settings', 'الإعدادات', 'تتحكم في قواعد النظام كله. للسوبر أدمن بس')}
  <div class="stabs">${STABS.map(([k, l, i]) => `<button data-st="${k}" class="${tab === k ? 'on' : ''}">${ic(i, 'sm')} ${l}</button>`).join('')}</div>
  <div id="sbody">${({ general: sGeneral, tasks: sTasks, phases: sPhases, notify: sNotify, security: sSecurity, backup: sBackup, log: () => '<div class="card"><div class="empty">يحمّل السجل…</div></div>' })[tab]()}</div>
  ${draftTab ? `<div class="savebar">${dirty ? `<div class="ok" style="background:var(--amberbg);color:#8A4B06;border-color:#F5D9A8">${ic('alert')} فيه تغييرات ما انحفظت</div>` : (pSettings.saved ? `<div class="ok">${ic('check')} انحفظت التغييرات بنجاح · ${esc(pSettings.saved)}</div>` : '<div style="flex:1" class="muted">كل تغيير هنا يطبّق على الفريق كله بعد الحفظ</div>')}
    <button class="btn ghost" id="sRe" ${dirty ? '' : 'disabled'}>تراجع</button><button class="btn" id="sSave" ${dirty ? '' : 'disabled'}>${ic('save', 'sm')} حفظ التغييرات</button></div>` : ''}`;
}
const sw = (path, on, dis) => `<label class="switch"><input type="checkbox" data-sw="${path}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><span></span></label>`;
const listEd = (key, title, icon, desc) => `<div class="card sc"><h3>${ic(icon, 'sm')} ${title}</h3><div class="d">${desc}</div><div class="chips">${(SD[key] || []).map((x, i) => `<span class="pill grey" style="font-size:13px;padding:4px 10px">${esc(x)} <a data-rm="${key}:${i}" title="شيل" style="color:inherit">${ic('x', 'sm')}</a></span>`).join('')}</div><div style="display:flex;gap:6px"><input data-addv="${key}" placeholder="أضف…"><button class="btn soft sm" data-add="${key}">${ic('plus', 'sm')}</button></div></div>`;
function sGeneral() {
  return `<div class="sgrid">${listEd('teams', 'الفرق', 'team', 'كل فريق يشتغل على لوحة مهام وحدة ويشوفون مهام بعض (التقني مع التقني، والتسويق مع التسويق). السوبر أدمن يشوف الكل')}
    
    <div class="card sc"><h3>${ic('layers', 'sm')} الأقسام والتصنيفات</h3><div class="d">ما تحتاج تضيفها من هنا: اكتب القسم الجديد وقت إضافة المهمة، أو اختر «＋ إضافة جديد…» من أي قائمة، وتنحفظ للكل</div></div></div>`;
}
function sTasks() {
  const load = db.members.map(m => [m.name, (db.tasks || []).filter(t => t.owner === m.name && isOpen(t)).length]), mx = Math.max(5, ...load.map(x => x[1]));
  return `<div class="sgrid"><div class="card sc"><h3>${ic('shield', 'sm')} قواعد المهام</h3><div class="d">النظام يطبّقها وقت الحفظ</div>${RULES.map(([k, l, d]) => `<div class="tg"><div>${esc(l)}<div class="muted" style="font-size:12px;font-weight:600">${esc(d)}</div></div>${sw('rules.' + k, ['leadApproval', 'meetWeekend'].includes(k) ? (SD.rules || {})[k] !== false : (SD.rules || {})[k])}</div>`).join('')}</div>
    <div class="card sc"><h3>${ic('flag', 'sm')} مستويات الأولوية والمدة (SLA)</h3><div class="d">المدة = كم يوم من إنشاء المهمة لموعدها التلقائي</div>
      <table class="tbl"><thead><tr><th>الأولوية</th><th>اللون</th><th>المدة (أيام)</th></tr></thead><tbody>${(SD.priorities || []).map((p, i) => `<tr><td>${priFlag(p.name)}</td><td><input type="color" data-pc="${i}" value="${esc(p.color)}" style="width:46px;height:32px;padding:2px"></td><td><input type="number" min="1" max="90" data-ps="${i}" value="${p.sla}" style="width:80px"></td></tr>`).join('')}</tbody></table></div>
    ${listEd('types', 'أنواع المهام', 'tasks', 'تطوير، تصميم، تسويق…')}
    <div class="card sc" style="grid-column:1/-1"><h3>${ic('reports', 'sm')} توزيع الحمل الحالي</h3><div class="d">عدد المهام المفتوحة على كل شخص (للمتابعة)</div>${load.map(([n, c]) => `<div style="display:flex;gap:12px;align-items:center;margin:8px 0">${ownerCell(n)}<div class="bar" style="flex:1"><i style="width:${c / mx * 100}%"></i></div><b style="width:30px">${c}</b></div>`).join('')}</div></div>`;
}
function sPhases() {
  return `<div class="card"><div class="ch">${ic('launch', 'ic')} مراحل الإطلاق<span class="sp"></span><button class="btn soft sm" id="addP">${ic('plus', 'sm')} مرحلة</button></div>
    ${SD.phasesNote ? `<div class="hint" style="margin:-6px 0 12px">${esc(SD.phasesNote)}</div>` : ''}
    <div class="scroll-x"><table class="tbl"><thead><tr><th>المرحلة</th><th>من</th><th>إلى</th><th>اللون</th><th>البنود</th><th></th></tr></thead><tbody>
    ${(SD.phases || []).map((p, i) => `<tr><td><input data-pf="${i}:name" value="${esc(p.name)}"></td><td><input type="date" data-pf="${i}:start" value="${esc(p.start)}"></td><td><input type="date" data-pf="${i}:end" value="${esc(p.end)}"></td><td><input type="color" data-pf="${i}:color" value="${esc(p.color)}" style="width:46px;height:36px;padding:2px"></td><td class="muted">${(db.launch || []).filter(x => x.phase === p.id).length + (db.tasks || []).filter(t => t.phase === p.id).length}</td><td><button class="btn ghost sm" data-pd="${i}" title="حذف">${ic('trash', 'sm')}</button></td></tr>`).join('')}</tbody></table></div></div>
    <div class="card" style="margin-top:18px"><div class="ch">${ic('cal', 'ic')} معاينة</div>${(() => { const o = db.settings; db.settings = SD; const g = gantt(); db.settings = o; return g; })()}</div>`;
}
function sNotify() {
  return `<div class="sgrid"><div class="card sc" style="grid-column:span 2"><h3>${ic('bell', 'sm')} أنواع التنبيهات</h3><div class="d">تطلع لكل واحد في الجرس فوق، حسب اللي يخصّه</div>${NOTIF.map(([k, l, i]) => `<div class="tg"><span style="display:flex;gap:8px;align-items:center">${ic(i, 'sm')} ${esc(l)}</span>${sw('notify.' + k, (SD.notify || {})[k] !== false)}</div>`).join('')}</div>
    <div class="card sc"><h3>${ic('msg', 'sm')} القنوات</h3><div class="d">وين توصل التنبيهات</div><div class="tg">داخل النظام (الجرس) ${sw('x', true, true)}</div><div class="tg"><span>واتساب وإيميل<div class="muted" style="font-size:12px">يحتاج خادم يرسل؛ مو مفعّل</div></span>${sw('x', false, true)}</div>
      <div class="hint" style="margin-top:10px">ملخص الأسبوع ينسخ جاهز للواتساب من «التقارير ← ملخص الأسبوع».</div></div></div>`;
}
function sSecurity() {
  return `<div class="sgrid"><div class="card sc"><h3>${ic('shield', 'sm')} مفتاح GitHub</h3><div class="d">مفتاح واحد مشفّر يحفظ كل شي في المستودع الخاص. لما ينتهي (سنة) جدّده هنا.</div><button class="btn" id="rt">${ic('refresh', 'sm')} تجديد المفتاح</button>
      <div class="hint" style="margin-top:10px">البيانات: ${CFG.owner}/${CFG.repo} (خاص) · الحسابات: ${AUTH.repo} (كلها مشفّرة)</div></div>
    <div class="card sc"><h3>${ic('team', 'sm')} الحسابات</h3><div class="d">مين عنده دخول</div>${db.members.map(m => `<div class="tg">${ownerCell(m.name)}${m.username ? `<span class="pill green" dir="ltr">@${esc(m.username)}</span>` : '<span class="pill amber">بدون حساب</span>'}</div>`).join('')}<a class="btn soft sm" style="margin-top:10px" data-go="team">إدارة الحسابات من «الفريق»</a></div>
    <div class="card sc"><h3>${ic('eye', 'sm')} كيف تنحمى الصلاحيات</h3><div class="d">مهم تعرفه</div><div style="font-size:13px;line-height:1.8">• كلمات المرور ما تنحفظ أبد، ولا المفتاح مكشوف.<br>• المشاهد ما يشوف إلا لوحة التحكم، والأدمن ما يحذف ولا يغيّر الإعدادات.<br>• الصلاحيات الحين داخل الواجهة: كل الحسابات تستخدم نفس المفتاح. لو احتجنا حماية أقوى للمشاهد نعطيه مفتاح «قراءة بس» لاحقًا.<br>• كل تعديل له سجل باسم صاحبه، ويرجع من GitHub.</div></div></div>`;
}
function sBackup() {
  return `<div class="sgrid"><div class="card sc"><h3>${ic('download', 'sm')} نسخة كاملة</h3><div class="d">كل البيانات (المهام، الأوامر، الخطة، الفريق، الإعدادات، الإنجازات، فهرس الملفات) في ملف واحد JSON</div><button class="btn" id="bk">${ic('download', 'sm')} تنزيل النسخة</button></div>
    <div class="card sc"><h3>${ic('minutes', 'sm')} المحاضر</h3><div class="d">كل محضر كملف Word</div><button class="btn ghost" id="bkm">${ic('word', 'sm')} تنزيل المحاضر</button></div>
    <div class="card sc"><h3>${ic('history', 'sm')} نسخ تلقائية</h3><div class="d">GitHub يحفظ كل نسخة من كل ملف مع اسم اللي عدّل ووقته. أي شي ينحذف بالغلط يرجع من هناك.</div><a class="btn ghost sm" target="_blank" rel="noopener" href="https://github.com/${CFG.owner}/${CFG.repo}/commits/${CFG.branch}">افتح السجل في GitHub</a></div></div>`;
}
pSettings.bind = () => {
  $$('[data-st]').forEach(b => b.onclick = () => setQ({ tab: b.dataset.st }));
  const re = () => { render.keep = true; render(); };
  const setPath = (p, v) => { const k = p.split('.'); let o = SD; while (k.length > 1) { const a = k.shift(); o = o[a] = o[a] || {}; } o[k[0]] = v; };
  $$('[data-sw]').forEach(e => e.onchange = () => { setPath(e.dataset.sw, e.checked); re(); });
  $$('[data-sv]').forEach(e => e.onchange = () => { setPath(e.dataset.sv, e.value); re(); });
  $$('[data-rm]').forEach(e => e.onclick = () => { const [k, i] = e.dataset.rm.split(':'); SD[k].splice(+i, 1); re(); });
  $$('[data-add]').forEach(e => { const inp = $(`[data-addv="${e.dataset.add}"]`), add = () => { const v = inp.value.trim(); if (!v) return; (SD[e.dataset.add] = SD[e.dataset.add] || []).includes(v) || SD[e.dataset.add].push(v); re(); }; e.onclick = add; inp.onkeydown = ev => ev.key === 'Enter' && add(); });
  $$('[data-pc]').forEach(e => e.onchange = () => { SD.priorities[+e.dataset.pc].color = e.value; re(); });
  $$('[data-ps]').forEach(e => e.onchange = () => { SD.priorities[+e.dataset.ps].sla = Math.max(1, +e.value || 1); re(); });
  $$('[data-pf]').forEach(e => e.onchange = () => { const [i, f] = e.dataset.pf.split(':'); SD.phases[+i][f] = e.value; re(); });
  $$('[data-pd]').forEach(e => e.onclick = () => { const p = SD.phases[+e.dataset.pd]; if ((db.launch || []).some(x => x.phase === p.id)) return toast('فيها بنود. انقلها لمرحلة ثانية أول', true); SD.phases.splice(+e.dataset.pd, 1); re(); });
  const ap = $('#addP'); if (ap) ap.onclick = () => { const P = SD.phases = SD.phases || [], n = P.reduce((a, p) => Math.max(a, +String(p.id).slice(1) || 0), 0) + 1; P.push({ id: 'P' + n, name: 'مرحلة جديدة', start: today(), end: addDays(today(), 7), color: PALETTE[n % PALETTE.length] }); re(); };
  const sv = $('#sSave'); if (sv) sv.onclick = async () => {
    if ((SD.phases || []).some(p => !p.name || !p.start || !p.end || p.end < p.start)) return toast('كل مرحلة لازم لها اسم، وتاريخ نهايتها بعد بدايتها', true);
    if (!SD.launchDate) return toast('حدّد تاريخ الإطلاق', true);
    sv.disabled = true; const d = JSON.parse(JSON.stringify(SD));
    try { await mutate('settings', s => { Object.assign(s, d); }, 'عدّل الإعدادات'); SD = JSON.parse(JSON.stringify(S())); sdSaved = JSON.stringify(SD); pSettings.saved = stamp(nowStamp()); re(); }
    catch (e) { sv.disabled = false; toast(errMsg(e), true); }
  };
  const rv = $('#sRe'); if (rv) rv.onclick = () => { SD = JSON.parse(sdSaved); re(); };
  const rt = $('#rt'); if (rt) rt.onclick = renewToken;
  const bk = $('#bk'); if (bk) bk.onclick = () => { const o = {}; FILES.forEach(f => o[f] = db[f]); dl(new Blob([JSON.stringify({ exportedAt: nowStamp(), by: me, ...o }, null, 1)], { type: 'application/json' }), `eazyBIM-team-backup-${today()}.json`); };
  const bm = $('#bkm'); if (bm) bm.onclick = async () => { for (const m of db.minutes || []) { const r = await store.get(`data/minutes/${m.id}.html`); if (r.text) exportDoc(m.title, r.text); } };
  if ((q.tab || 'general') === 'log') loadLog();
};
function dl(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
let LOGD = null;
async function fetchLog(force) {
  if (LOGD && !force) return LOGD;
      const [C, A] = await Promise.all([store.log(1000), store.get('data/activity.json').then(r => r.text ? JSON.parse(r.text) : []).catch(() => [])]);
      LOGD = [...C.filter(c => !/: (رسالة|نشاط)$/.test(c.msg)).map(c => { const [who, ...r] = c.msg.split(': '); return { at: c.at, who: r.length ? who : '', text: (r.length ? r.join(': ') : c.msg).replace(/\b([TDLF])-\d{2,4}\b/g, m => { const x = [...(db.tasks || []), ...(db.decisions || []), ...(db.launch || []), ...(db.files || [])].find(y => y.id === m); return x ? '«' + String(x.title || x.text || x.item || x.name || m).slice(0, 50) + '»' : m; }), k: 'edit' }; }),
        ...A.map(x => ({ at: x.at, who: x.by, text: x.a, k: /^دخل|^فتح النظام/.test(x.a) ? 'login' : 'open' }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 1500);
  return LOGD;
}
async function loadLog() {
  try {
    if (!LOGD || loadLog.force) { $('#sbody').innerHTML = '<div class="card"><div class="empty">يحمّل السجل…</div></div>'; await fetchLog(true); loadLog.force = false; }
    const f = q.lk || '', w = q.lw || '', L = LOGD.filter(x => (!f || x.k === f) && (!w || x.who === w));
    const KI = { edit: ['edit', 'تعديل', ''], login: ['user', 'دخول', 'green'], open: ['eye', 'فتح', 'grey'] };
    $('#sbody').innerHTML = `<div class="card"><div class="ch">${ic('history', 'ic')} آخر ${LOGD.length} حركة<span class="sp"></span><button class="btn ghost sm" id="lgR">${ic('refresh', 'sm')} تحديث</button></div>
      <div class="chips">${[['', 'الكل'], ['edit', 'التعديلات'], ['login', 'الدخول'], ['open', 'مين فتح وش']].map(([k, l]) => `<button class="btn ${f === k ? 'soft' : 'ghost'} sm" data-lk="${k}">${l} (${LOGD.filter(x => !k || x.k === k).length})</button>`).join('')}
        <select id="lgW" style="width:auto;min-width:150px">${opts([...new Set(LOGD.map(x => x.who).filter(Boolean))], w, 'كل الأشخاص')}</select></div>
      <div class="feed">${L.map(x => `<div class="fi" style="cursor:default">${x.who ? av(x.who, 32) : ic('history')}<div class="b"><div class="h">${x.who ? `<span class="nm">${esc(x.who)}</span>` : ''}<span class="pill ${KI[x.k][2]}">${ic(KI[x.k][0], 'sm')} ${KI[x.k][1]}</span><span class="tm">${esc(stamp(x.at))}</span></div><div class="t">${esc(x.text)}</div></div></div>`).join('') || '<div class="empty">ما فيه سجل</div>'}</div></div>`;
    $$('[data-lk]').forEach(b => b.onclick = () => { history.replaceState(null, '', '#/settings?' + new URLSearchParams({ ...q, lk: b.dataset.lk })); q.lk = b.dataset.lk; loadLog(); });
    $('#lgW').onchange = e => { q.lw = e.target.value; loadLog(); };
    $('#lgR').onclick = () => { loadLog.force = true; loadLog(); };
  } catch (e) { $('#sbody').innerHTML = `<div class="card empty">${esc(errMsg(e))}</div>`; }
}

/* ---------- الملف الشخصي: معلومات الشخص، مهامه، تقييمه، وكل حركاته ---------- */
const canProfile = n => n === me || isSuper() || (isLead() && teamOf(n) === myTeam()) || (seeAll() && !isViewer() && access() === 'super');
function rating(n) {
  const T = (RAW.tasks || db.tasks || []).filter(t => t.owner === n && t.status !== 'ملغاة' && t.status !== 'مقترحة');
  const D = T.filter(t => t.status === 'مكتملة'), O = T.filter(isOpen), late = O.filter(t => tState(t) === 'late');
  const withDue = D.filter(t => t.due && t.doneAt), onTime = withDue.filter(t => ((t.sentAt || '').slice(0, 10) || t.doneAt) <= t.due);
  const d14 = addDays(today(), -13), days = new Set([...(RAW.tasks || []).filter(t => t.updatedBy === n || t.owner === n && t.doneAt).map(t => t.doneAt || (t.updatedAt || '').slice(0, 10)), ...(RAW.daily || []).filter(r => r.member === n).map(r => r.date)].filter(d => d && d >= d14));
  if (!T.length) return null;
  const P = [
    ['الالتزام بالموعد', withDue.length ? Math.round(onTime.length / withDue.length * 100) : 100, 40, withDue.length ? `${onTime.length} من ${withDue.length} خلصت في موعدها` : 'ما فيه مهام بموعد خلصت'],
    ['نسبة الإنجاز', Math.round(D.length / T.length * 100), 30, `خلّص ${D.length} من ${T.length}`],
    ['بدون تأخير الحين', O.length ? Math.round((1 - late.length / O.length) * 100) : 100, 20, late.length ? `${late.length} مهمة متأخرة الحين` : 'ولا مهمة متأخرة'],
    ['النشاط (آخر 14 يوم)', Math.min(100, Math.round(days.size / 10 * 100)), 10, `نشط ${days.size} يوم`],
  ];
  return { P, score: Math.round(P.reduce((a, p) => a + p[1] * p[2], 0) / 100) };
}
function pMember() {
  const n = q.n || me, m = memOf(n);
  if (!m || !canProfile(n)) return `${ph('user', 'الملف الشخصي', '')}<div class="card empty">ما تقدر تفتح هالملف</div>`;
  const T = (db.tasks || []).filter(t => t.owner === n), O = sortTasks(T.filter(isOpen)), late = O.filter(t => tState(t) === 'late').length;
  const w = addDays(today(), -6), dn = T.filter(t => t.status === 'مكتملة'), R = rating(n);
  const k4 = (l, v, c) => `<div class="tk ${c}"><small>${l}</small><b>${v}</b></div>`;
  const lbl = R ? (R.score >= 85 ? ['ممتاز', 'green'] : R.score >= 70 ? ['جيد جدًا', ''] : R.score >= 50 ? ['يحتاج متابعة', 'amber'] : ['ضعيف', 'red']) : null;
  return `${ph('user', esc(n), `${esc(m.role || '')}${m.team ? ' · ' + esc(m.team) : ''} · ${esc(roleLabel(m))}`, `<a class="btn ghost" data-go="team">${ic('team', 'sm')} الفريق</a>`)}
    <div class="mprof">
      <div class="card mhead">${av(n, 84)}<div><div class="nm">${esc(n)}</div><div class="muted">${esc(m.role || '')}</div><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><span class="pill navy">${ic('shield', 'sm')} ${esc(roleLabel(m))}</span>${m.team ? `<span class="pill">${esc(m.team)}</span>` : ''}${activeToday(n) ? '<span class="pill green">نشط اليوم</span>' : '<span class="pill grey">ما له نشاط اليوم</span>'}</div></div></div>
      <div class="tkpis mk">${k4('المفتوحة', O.length, '')}${k4('قيد التنفيذ', O.filter(t => t.status === 'قيد التنفيذ').length, 'teal')}${k4('المتأخرة', late, late ? 'red' : '')}${k4('المكتملة', dn.length, 'green')}${k4('خلّص هالأسبوع', dn.filter(t => t.doneAt >= w).length, 'green')}</div>
      <div class="card mrate"><div class="ch">${ic('flag', 'ic')} تقييمه</div>${R ? `<div class="rsc"><b>${R.score}</b><small>/100</small><span class="pill ${lbl[1]}">${lbl[0]}</span></div>
        ${R.P.map(([l, v, wt, d]) => `<div class="rrow"><div class="rl"><b>${l}</b><span class="muted">${esc(d)} · وزنه ${wt}%</span></div><div class="bar"><i style="width:${v}%"></i></div><b class="rv">${v}%</b></div>`).join('')}
        <div class="hint">التقييم ينحسب لحاله من مهامه في النظام.</div>` : '<div class="empty">ما عليه مهام لسه، فما فيه تقييم</div>'}</div>
      <div class="card mopen"><div class="ch">${ic('tasks', 'ic')} مهامه المفتوحة <span class="muted" style="font-weight:700;font-size:13px">(${O.length})</span></div><div class="tlist">${O.length ? O.map(t => tcard(t)).join('') : '<div class="tempty">ما عليه مهام مفتوحة</div>'}</div></div>
    </div>
    ${archive(m.team, n)}
    <div class="card" style="margin-top:16px"><div class="ch">${ic('history', 'ic')} سجل حركاته في النظام<span class="sp"></span><span id="mlc"></span></div><div id="mlog"><div class="empty">يحمّل السجل…</div></div></div>`;
}
pMember.bind = async () => {
  pHome.bind(); bindArchive();
  const n = q.n || me, box = $('#mlog'); if (!box) return;
  const KI = { edit: ['edit', 'تعديل', ''], login: ['user', 'دخول', 'green'], open: ['eye', 'فتح', 'grey'] };
  try {
    const L = (await fetchLog()).filter(x => x.who === n);
    if (route !== 'member' || !$('#mlog')) return;
    const f = pMember.k || '', lim = pMember.lim || 60, F = L.filter(x => !f || x.k === f);
    $('#mlc').innerHTML = `<div class="chips" style="margin:0">${[['', 'الكل'], ['edit', 'التعديلات'], ['login', 'الدخول'], ['open', 'وش فتح']].map(([k, l]) => `<button class="btn ${f === k ? 'soft' : 'ghost'} sm" data-mk="${k}">${l} (${L.filter(x => !k || x.k === k).length})</button>`).join('')}</div>`;
    $('#mlog').innerHTML = `<div class="feed">${F.slice(0, lim).map(x => `<div class="fi" style="cursor:default"><div class="b"><div class="h"><span class="pill ${KI[x.k][2]}">${ic(KI[x.k][0], 'sm')} ${KI[x.k][1]}</span><span class="tm">${esc(stamp(x.at))}</span></div><div class="t">${esc(x.text)}</div></div></div>`).join('') || '<div class="empty">ما فيه حركات مسجّلة</div>'}</div>${F.length > lim ? '<button class="btn ghost fullb" id="mlm">عرض أكثر</button>' : ''}`;
    $$('[data-mk]').forEach(b => b.onclick = () => { pMember.k = b.dataset.mk; pMember.lim = 60; pMember.bind(); });
    const mm = $('#mlm'); if (mm) mm.onclick = () => { pMember.lim = lim + 60; pMember.bind(); };
  } catch (e) { box.innerHTML = `<div class="empty">${esc(errMsg(e))}</div>`; }
};
