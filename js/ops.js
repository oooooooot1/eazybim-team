/* نظام فريق eazyBIM: خطة التشغيل لكل فريق
   التسويق: المكاتب، الاستبيان، بوابة الإطلاق، خطة التسويق. التقنية: الملاحظات والاقتراحات والأخطاء.
   البيانات: data/offices.json و data/feedback.json و data/ops.json */
'use strict';
const OSTAGE = ['لم يتم التواصل', 'تم التواصل', 'مهتم', 'اجتماع أو تجربة', 'شريك', 'مو مهتم'];
const OSTAGE_C = { 'لم يتم التواصل': 'grey', 'تم التواصل': '', 'مهتم': 'teal', 'اجتماع أو تجربة': 'violet', 'شريك': 'green', 'مو مهتم': 'red' };
const OSURV = ['ما انرسل', 'انرسل وما فتح', 'فتح وما أكمل', 'أكمل'];
const OSURV_C = { 'ما انرسل': 'grey', 'انرسل وما فتح': 'amber', 'فتح وما أكمل': 'orange', 'أكمل': 'green' };
const OCHAN = ['واتساب', 'اتصال', 'إيميل', 'زيارة', 'اجتماع'];
const OPART = ['نعم', 'ممكن، نبي نعرف أكثر', 'لا'];
const FSTAT = ['جديدة', 'قيد المراجعة', 'مقبولة', 'مخطط لتنفيذها', 'تم تنفيذها', 'مرفوضة', 'مكررة'];
const FSTAT_C = { 'جديدة': 'amber', 'قيد المراجعة': '', 'مقبولة': 'teal', 'مخطط لتنفيذها': 'violet', 'تم تنفيذها': 'green', 'مرفوضة': 'red', 'مكررة': 'grey' };
const FTYPE = ['اقتراح ميزة جديدة', 'تحسين ميزة موجودة', 'الإبلاغ عن مشكلة', 'ملاحظة حول سهولة الاستخدام', 'اقتراح لتحسين الأداء', 'أخرى'];
const FIMP = ['حرجة', 'عالية', 'متوسطة', 'منخفضة'];
const FIMP_C = { 'حرجة': '#DC2626', 'عالية': '#EA580C', 'متوسطة': '#D97706', 'منخفضة': '#16A34A' };
const FSRC = ['المنصة', 'مكتب', 'الفريق', 'عميل', 'أخرى'];
const FREW = ['غير مرشح', 'مرشح للمكافأة', 'تمت الموافقة', 'تم التواصل', 'تم تسليم المكافأة', 'ملغاة'];
Object.assign(IC, { copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>', phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>' });
const MONTHS6 = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const opsCan = team => canEdit() && (isSuper() || myScope() === team || meM().team === team);
const opsLead = team => isSuper() || (isLead() && myScope() === team);
const OPS = () => db.ops || {};
const MK = () => OPS().mkt || {};
const opill = (s, C) => `<span class="pill ${C[s] ?? 'grey'}">${esc(s || '—')}</span>`;
const weekStart = () => addDays(today(), -new Date().getDay());
const fbOpenBug = f => f.type === 'الإبلاغ عن مشكلة' && !['تم تنفيذها', 'مرفوضة', 'مكررة'].includes(f.status);
const offOpen = o => !['شريك', 'مو مهتم'].includes(o.stage);
const offDue = o => offOpen(o) && o.followUp && o.followUp <= today();
const waLink = p => { let d = String(p || '').replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '966' + d.slice(1); return 'https://wa.me/' + d; };
async function mutOps(fn, msg) { return mutate('ops', o => { o.mkt = o.mkt || {}; o.tech = o.tech || {}; fn(o); }, msg); }

/* أرقام كل فريق (تنحسب من البيانات نفسها) */
function teamTasks(team) { return (db.tasks || []).filter(t => (teamOf(t.owner) === team || (!t.owner && t.team === team)) && t.status !== 'ملغاة' && t.status !== 'مقترحة'); }
function weekStat(team) {
  const ws = weekStart(), we = addDays(ws, 6), T = teamTasks(team);
  const W = T.filter(t => (t.due && t.due >= ws && t.due <= we) || (t.doneAt && t.doneAt >= ws && t.doneAt <= we));
  return { done: W.filter(t => t.status === 'مكتملة').length, all: W.length, late: T.filter(t => isOpen(t) && tState(t) === 'late').length };
}
function mktStat() {
  const O = db.offices || [], sv = MK().survey || {};
  const contacted = O.filter(o => o.stage !== 'لم يتم التواصل').length, sent = O.filter(o => o.survey && o.survey !== 'ما انرسل').length;
  const opened = O.filter(o => ['فتح وما أكمل', 'أكمل'].includes(o.survey)).length, done = O.filter(o => o.survey === 'أكمل').length;
  const yes = O.filter(o => o.partner === 'نعم').length + (+sv.partnerYes || 0);
  const g = MK().gate || [];
  return { total: O.length, target: +MK().target || 30, contacted, sent, opened, done, openedAll: opened + (+sv.opened || 0), doneAll: done + (+sv.completed || 0), yes, due: O.filter(offDue).length, partners: O.filter(o => o.stage === 'شريك').length, interested: O.filter(o => ['مهتم', 'اجتماع أو تجربة', 'شريك'].includes(o.stage)).length, gDone: g.filter(x => x.done).length, gAll: g.length };
}
function techStat() {
  const F = db.feedback || [], c = s => F.filter(f => f.status === s).length;
  const mStart = today().slice(0, 8) + '01';
  return { total: F.length, nw: c('جديدة'), review: c('قيد المراجعة'), planned: c('مقبولة') + c('مخطط لتنفيذها'), doneM: F.filter(f => f.status === 'تم تنفيذها' && (f.doneAt || '') >= mStart).length, done: c('تم تنفيذها'), bugs: F.filter(fbOpenBug).length, crit: F.filter(f => f.importance === 'حرجة' && !['تم تنفيذها', 'مرفوضة', 'مكررة'].includes(f.status)).length };
}

/* شريط الأرقام فوق صفحة الفريق (خطة التشغيل) */
function opsHero(team) {
  const w = weekStat(team), pc = (a, b) => b ? Math.round(a / b * 100) : 0;
  const k = (l, n, sub, bar, cls = '', go = '') => `<div class="ohk ${cls}" ${go ? `data-ot="${go}" style="cursor:pointer"` : ''}><small>${l}</small><b>${n}</b>${bar != null ? `<div class="obar"><i style="width:${Math.min(100, bar)}%"></i></div>` : ''}${sub ? `<em>${sub}</em>` : ''}</div>`;
  if (team === 'التسويق') {
    const m = mktStat();
    return `<div class="ohero">${k('مهام الأسبوع المنجزة', `${w.done} / ${w.all}`, '', pc(w.done, w.all), 'red')}${k('مهام متأخرة', w.late, '', null, w.late ? 'alert' : '')}${k('مكاتب تواصلنا معها', `${m.contacted} / ${m.target}`, `${m.total} مكتب في القائمة`, pc(m.contacted, m.target), '', 'offices')}${k('فتحوا الاستبيان', m.openedAll, `${m.opened} مكتب + ${m.openedAll - m.opened} من الرابط العام`, null, '', 'survey')}${k('ردود الاستبيان', m.doneAll, `${m.yes} يبون شراكة`, null, '', 'survey')}${k('بوابة الإطلاق', `${m.gDone} / ${m.gAll}`, m.gDone === m.gAll && m.gAll ? 'جاهزين للتواصل' : 'ما نكلّم مكتب قبل تكتمل', pc(m.gDone, m.gAll), m.gDone === m.gAll ? 'good' : '', 'gate')}</div>`;
  }
  const t = techStat();
  return `<div class="ohero">${k('مهام الأسبوع المنجزة', `${w.done} / ${w.all}`, '', pc(w.done, w.all), 'red')}${k('مهام متأخرة', w.late, '', null, w.late ? 'alert' : '')}${k('ملاحظات جديدة', t.nw, 'تنتظر مراجعة', null, t.nw ? 'warn' : '', 'fb')}${k('أخطاء مفتوحة', t.bugs, t.crit ? `${t.crit} حرجة` : 'ما فيه حرجة', null, t.bugs ? 'alert' : '', 'fb&ft=الإبلاغ عن مشكلة')}${k('مقبولة ومخطط لها', t.planned, `${t.review} قيد المراجعة`, null, '', 'fb')}${k('انتنفّذت هالشهر', t.doneM, `${t.done} من البداية`, null, 'good', 'fb&fs=تم تنفيذها')}</div>`;
}
/* ملخص صغير تحت عنوان لوحة الفريق في لوحة التحكم (للمدير) */
function opsMini(team) {
  if (team === 'التسويق') { const m = mktStat(); return `<div class="omini" data-go="mkt?ot=offices"><span><b>${m.contacted}/${m.target}</b> مكتب تواصلنا</span><span><b>${m.openedAll}</b> فتحوا الاستبيان</span><span><b>${m.doneAll}</b> ردود</span><span><b>${m.gDone}/${m.gAll}</b> بوابة الإطلاق</span>${m.due ? `<span class="hot"><b>${m.due}</b> متابعة اليوم</span>` : ''}</div>`; }
  const t = techStat(); return `<div class="omini" data-go="tech?ot=fb"><span class="${t.nw ? 'hot' : ''}"><b>${t.nw}</b> ملاحظة جديدة</span><span><b>${t.bugs}</b> خطأ مفتوح</span><span><b>${t.planned}</b> مخطط لها</span><span><b>${t.doneM}</b> انتنفّذت هالشهر</span></div>`;
}

const OTABS_T = { 'التسويق': [['tasks', 'المهام', 'tasks'], ['offices', 'المكاتب', 'team'], ['survey', 'تحليل الاستبيان', 'reports'], ['gate', 'خطة الإطلاق', 'launch'], ['plan', 'خطة التسويق', 'cal']], 'التقني': [['tasks', 'المهام', 'tasks'], ['fb', 'الملاحظات والاقتراحات', 'bulb']] };
const opsTab = team => { const L = OTABS_T[team] || []; return L.some(x => x[0] === q.ot) ? q.ot : 'tasks'; };
function opsTabs(team) {
  const cur = opsTab(team), m = team === 'التسويق' ? mktStat() : null, t = team === 'التقني' ? techStat() : null;
  const badge = k => k === 'offices' && m.due ? m.due : k === 'fb' && t.nw ? t.nw : 0;
  return `<div class="otabs">${OTABS_T[team].map(([k, l, i]) => `<button data-otab="${k}" class="${cur === k ? 'on' : ''}">${ic(i, 'sm')} ${l}${badge(k) ? `<span class="c">${badge(k)}</span>` : ''}</button>`).join('')}</div>`;
}
function opsBody(team) {
  const t = opsTab(team);
  return t === 'offices' ? offView() : t === 'survey' ? survView() : t === 'gate' ? gateView() : t === 'plan' ? planView() : t === 'fb' ? fbView() : '';
}
function bindOps(team) {
  $$('[data-otab]').forEach(b => b.onclick = () => setQ({ ot: b.dataset.otab === 'tasks' ? '' : b.dataset.otab, of: '', oq: '', fs: '', ft: '', fq: '' }));
  $$('[data-ot]').forEach(b => b.onclick = () => { const [k, ...rest] = b.dataset.ot.split('&'); const p = { ot: k }; rest.forEach(x => { const [a, v] = x.split('='); p[a] = v; }); setQ(p); });
  const t = opsTab(team);
  if (t === 'offices') bindOff(); if (t === 'survey') bindSurv(); if (t === 'gate') bindGate(); if (t === 'plan') bindPlan(); if (t === 'fb') bindFb();
}

/* ================= المكاتب ================= */
function offView() {
  const O = db.offices || [], can = opsCan('التسويق'), f = q.of || '', s = (q.oq || '').toLowerCase();
  const L = O.filter(o => (!f || (f === 'due' ? offDue(o) : OSTAGE.includes(f) ? o.stage === f : o.survey === f)) && (!s || [o.name, o.contact, o.email, o.phone, o.notes, o.owner].join(' ').toLowerCase().includes(s)))
    .sort((a, b) => (offDue(b) - offDue(a)) || OSTAGE.indexOf(a.stage) - OSTAGE.indexOf(b.stage) || a.name.localeCompare(b.name, 'ar'));
  const due = O.filter(offDue).sort((a, b) => a.followUp.localeCompare(b.followUp)), m = mktStat();
  const chip = (k, l, n, c = '') => `<button class="ochip ${f === k ? 'on' : ''} ${c}" data-of="${esc(k)}">${l}<b>${n}</b></button>`;
  return `<div class="card"><div class="ch">${ic('flag', 'ic')} المستهدف: ${m.target} مكتب<span class="sp"></span>${can ? `<button class="btn ghost sm" id="offImp">${ic('upload', 'sm')} استيراد CSV</button><button class="btn ghost sm" id="offExp">${ic('download', 'sm')} تصدير CSV</button><button class="btn sm" id="offAdd">${ic('plus', 'sm')} مكتب</button>` : ''}</div>
    <div class="obig"><b>${m.contacted}</b> / ${m.target}<div class="obar"><i style="width:${Math.min(100, m.target ? m.contacted / m.target * 100 : 0)}%"></i></div></div>
    <div class="ochips">${chip('', 'الكل', O.length)}${OSTAGE.map(x => chip(x, x, O.filter(o => o.stage === x).length)).join('')}</div>
    <div class="ochips sub">${OSURV.map(x => chip(x, 'الاستبيان: ' + x, O.filter(o => (o.survey || 'ما انرسل') === x).length)).join('')}${chip('due', 'متابعات اليوم', due.length, due.length ? 'hot' : '')}</div></div>
  <div class="card"><div class="ch">${ic('clock', 'ic')} متابعات اليوم <span class="pill ${due.length ? 'red' : 'grey'}">${due.length}</span></div>
    ${due.length ? `<div class="olist">${due.map(o => `<div class="orow" data-off="${o.id}"><b>${esc(o.name)}</b><span class="${o.followUp < today() ? 'late' : ''}">${o.followUp < today() ? 'متأخرة · ' : ''}${esc(dShort(o.followUp))}</span>${o.owner ? `<span>${esc(o.owner)}</span>` : ''}${can ? `<button class="btn ghost sm" data-log="${o.id}">${ic('check', 'sm')} سجّل تواصل</button>` : ''}</div>`).join('')}</div>` : '<div class="empty">ما فيه متابعات مستحقة. حط موعد متابعة لكل مكتب تكلمه عشان يطلع هنا في يومه.</div>'}</div>
  <div class="card"><div class="chips"><input type="search" id="oq" placeholder="ابحث باسم المكتب أو الجوال أو الإيميل…" value="${esc(q.oq || '')}"><span style="flex:1"></span><span class="muted" style="font-size:13px">${L.length} مكتب</span></div>
    ${L.length ? `<div class="scroll-x"><table class="tbl otbl"><thead><tr><th>المكتب</th><th>التواصل</th><th>الاستبيان</th><th>آخر تواصل</th><th>المتابعة</th><th>الحالة</th><th></th></tr></thead><tbody>${L.map(o => `<tr class="rw" data-off="${o.id}">
      <td><div style="font-weight:800">${esc(o.name)}</div><div class="muted" style="font-size:12px">${esc(o.contact || o.src || '')}${o.owner ? ' · ' + esc(o.owner) : ''}</div></td>
      <td class="ocon">${o.phone ? `<a href="tel:${esc(o.phone.replace(/\s/g, ''))}" data-stop>📱 ${esc(o.phone)}</a>` : ''}${o.phone ? `<a href="${waLink(o.phone)}" target="_blank" rel="noopener" data-stop>💬 واتساب</a>` : ''}${o.email ? `<a href="mailto:${esc(o.email)}" data-stop>✉ ${esc(o.email)}</a>` : ''}${o.web ? `<a href="${esc(o.web)}" target="_blank" rel="noopener" data-stop>🌐 الموقع</a>` : ''}</td>
      <td>${opill(o.survey || 'ما انرسل', OSURV_C)}${o.partner ? `<div class="muted" style="font-size:12px;margin-top:3px">شراكة: ${esc(o.partner)}</div>` : ''}</td>
      <td style="white-space:nowrap">${o.lastContact ? esc(dShort(o.lastContact)) + (o.channels && o.channels.length ? `<div class="muted" style="font-size:12px">${esc(o.channels.slice(-1)[0])}</div>` : '') : '<span class="muted">—</span>'}</td>
      <td style="white-space:nowrap">${o.followUp ? `<span class="${offDue(o) ? 'late' : ''}">${esc(dShort(o.followUp))}</span>` : '<span class="muted">—</span>'}</td>
      <td>${can ? `<select class="osel" data-ost="${o.id}" data-stop>${opts(OSTAGE, o.stage, false)}</select>` : opill(o.stage, OSTAGE_C)}</td>
      <td>${can ? `<button class="btn ghost sm" data-log="${o.id}" title="سجّل تواصل">${ic('check', 'sm')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">ما فيه مكاتب هنا</div>'}</div>`;
}
function bindOff() {
  const keep = p => { const y = scrollY; setQ(p); requestAnimationFrame(() => scrollTo(0, y)); };
  $$('[data-of]').forEach(b => b.onclick = () => keep({ of: q.of === b.dataset.of ? '' : b.dataset.of }));
  const oq = $('#oq'); if (oq) { let h; oq.oninput = () => { clearTimeout(h); h = setTimeout(() => { bindOff.focus = true; keep({ oq: oq.value }); }, 280); }; if (bindOff.focus) { oq.focus(); oq.setSelectionRange(oq.value.length, oq.value.length); bindOff.focus = false; } }
  $$('[data-stop]').forEach(e => { e.onclick = ev => ev.stopPropagation(); });
  $$('[data-off]').forEach(r => r.onclick = () => offModal(r.dataset.off));
  $$('[data-log]').forEach(b => b.onclick = ev => { ev.stopPropagation(); logModal(b.dataset.log); });
  $$('[data-ost]').forEach(s => s.onchange = () => { const id = s.dataset.ost, v = s.value; act(() => mutate('offices', arr => { const o = arr.find(x => x.id === id); if (!o) return; (o.log = o.log || []).push({ at: nowStamp(), by: me, a: `الحالة: ${o.stage} ← ${v}` }); o.stage = v; o.updatedBy = me; o.updatedAt = nowStamp(); }, `مكتب ${id}: ${v}`), 'انحفظت الحالة'); });
  const a = $('#offAdd'); if (a) a.onclick = () => offModal();
  const e = $('#offExp'); if (e) e.onclick = offExport;
  const i = $('#offImp'); if (i) i.onclick = offImport;
}
function offModal(id) {
  const o = id ? (db.offices || []).find(x => x.id === id) : null, can = opsCan('التسويق');
  const mk = (db.members || []).filter(m => m.team === 'التسويق' || scopeOf(m) === 'التسويق').map(m => m.name);
  const F = [[{ k: 'name', l: 'اسم المكتب', req: 1 }, { k: 'contact', l: 'المسؤول في المكتب', ph: 'م. فلان' }],
    [{ k: 'phone', l: 'الجوال' }, { k: 'email', l: 'الإيميل' }, { k: 'web', l: 'الموقع' }],
    [{ k: 'stage', l: 'حالة العميل', t: 'sel', o: OSTAGE, blank: false }, { k: 'survey', l: 'الاستبيان', t: 'sel', o: OSURV, blank: false }, { k: 'partner', l: 'يبون شراكة؟', t: 'sel', o: OPART }],
    [{ k: 'owner', l: 'مين يتابعه منّا', t: 'sel', o: mk }, { k: 'lastContact', l: 'آخر تواصل', t: 'date' }, { k: 'followUp', l: 'موعد المتابعة الجاية', t: 'date' }],
    [{ k: 'city', l: 'المدينة' }, { k: 'src', l: 'المصدر', ph: 'قوقل ماب، توصية…' }], [{ k: 'notes', l: 'ملاحظات', t: 'area', rows: 3 }]];
  const lg = (o && o.log || []).slice().reverse();
  modal(`<h2>${ic('team')} ${o ? esc(o.name) : 'مكتب جديد'}</h2>
    ${can ? form(F, { stage: 'لم يتم التواصل', survey: 'ما انرسل', city: 'الرياض', ...(o || {}) }) : `<div class="ro">${F.flat().map(fd => o && o[fd.k] ? `<div><b>${esc(fd.l)}:</b> ${esc(o[fd.k])}</div>` : '').join('')}</div>`}
    ${lg.length ? `<div class="olog"><div class="l">سجل التواصل</div>${lg.slice(0, 20).map(x => `<div><b>${esc(x.by)}</b> · ${esc(stamp(x.at))}<div>${esc(x.a)}</div></div>`).join('')}</div>` : ''}${hist(o)}
    <div class="acts">${can ? `<button class="btn" id="sv">حفظ</button>${o ? `<button class="btn ghost" id="lg">${ic('check', 'sm')} سجّل تواصل</button>` : ''}` : ''}<button class="btn ghost" id="cx">إغلاق</button><span class="sp"></span>${o && opsLead('التسويق') ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
    $('#cx').onclick = close;
    const sv = $('#sv'); if (sv) sv.onclick = async () => { const v = readForm(F); if (!v.name) return toast('اكتب اسم المكتب', true); close();
      await act(() => mutate('offices', arr => { let x = id ? arr.find(a => a.id === id) : null; if (!x) { x = { id: nextId(arr, 'OF'), createdBy: me, createdAt: nowStamp(), channels: [], log: [] }; arr.push(x); }
        if (id && x.stage !== v.stage) (x.log = x.log || []).push({ at: nowStamp(), by: me, a: `الحالة: ${x.stage} ← ${v.stage}` });
        if (id && x.survey !== v.survey) (x.log = x.log || []).push({ at: nowStamp(), by: me, a: `الاستبيان: ${v.survey}` });
        Object.assign(x, v, { updatedBy: me, updatedAt: nowStamp() }); }, id ? `عدّل مكتب: ${v.name}` : `أضاف مكتب: ${v.name}`)); };
    const l = $('#lg'); if (l) l.onclick = () => { close(); logModal(id); };
    const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox(`تحذف «${esc(o.name)}» من قائمة المكاتب؟`, 'حذف')) act(() => mutate('offices', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف مكتب: ${o.name}`), 'انحذف'); };
  });
}
/* «سجّل تواصل»: القناة، وش صار، والمتابعة الجاية. يحدّث آخر تواصل والحالة */
function logModal(id) {
  const o = (db.offices || []).find(x => x.id === id); if (!o) return;
  const F = [[{ k: 'ch', l: 'القناة', t: 'sel', o: OCHAN, blank: false }, { k: 'stage', l: 'الحالة بعدها', t: 'sel', o: OSTAGE, blank: false }],
    [{ k: 'survey', l: 'الاستبيان', t: 'sel', o: OSURV, blank: false }, { k: 'followUp', l: 'المتابعة الجاية', t: 'date' }], [{ k: 'note', l: 'وش صار؟', t: 'area', rows: 3, ph: 'كلمت م. فلان، طلب ملف تعريفي…' }]];
  modal(`<h2>${ic('check')} سجّل تواصل: ${esc(o.name)}</h2>${form(F, { ch: 'واتساب', stage: o.stage === 'لم يتم التواصل' ? 'تم التواصل' : o.stage, survey: o.survey || 'ما انرسل', followUp: addDays(today(), 3) })}
    <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => { const v = readForm(F); close();
      await act(() => mutate('offices', arr => { const x = arr.find(a => a.id === id); if (!x) return;
        (x.log = x.log || []).push({ at: nowStamp(), by: me, a: `${v.ch}${v.note ? ': ' + v.note : ''}${x.stage !== v.stage ? ` (الحالة: ${v.stage})` : ''}${x.survey !== v.survey ? ` (الاستبيان: ${v.survey})` : ''}` });
        x.channels = [...(x.channels || []), v.ch].slice(-20); x.lastContact = today(); x.stage = v.stage; x.survey = v.survey; x.followUp = v.followUp; if (!x.owner) x.owner = me; x.updatedBy = me; x.updatedAt = nowStamp(); }, `تواصل مع ${o.name} (${v.ch})`), 'انسجّل التواصل'); };
  });
}
const CSVH = [['name', 'المكتب'], ['contact', 'المسؤول'], ['phone', 'الجوال'], ['email', 'الإيميل'], ['web', 'الموقع'], ['city', 'المدينة'], ['stage', 'الحالة'], ['survey', 'الاستبيان'], ['partner', 'الشراكة'], ['owner', 'المتابع'], ['lastContact', 'آخر تواصل'], ['followUp', 'المتابعة'], ['src', 'المصدر'], ['notes', 'ملاحظات']];
const csvCell = v => /[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? '');
function offExport() { const rows = [CSVH.map(h => h[1]), ...(db.offices || []).map(o => CSVH.map(h => o[h[0]] || ''))]; dl(new Blob(['﻿' + rows.map(r => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }), `مكاتب eazyBIM ${today()}.csv`); }
function parseCSV(t) { const R = []; let r = [], c = '', qt = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (qt) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else qt = false; } else c += ch; } else if (ch === '"') qt = true; else if (ch === ',' || ch === ';' || ch === '\t') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; r.push(c); R.push(r); r = []; c = ''; } else c += ch; } if (c || r.length) { r.push(c); R.push(r); } return R.filter(x => x.some(y => y.trim())); }
function offImport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.csv,text/csv';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const R = parseCSV((await f.text()).replace(/^﻿/, '')); if (R.length < 2) return toast('الملف فاضي', true);
    const H = R[0].map(h => h.trim()), col = k => { const lb = CSVH.find(x => x[0] === k); return H.findIndex(h => h === lb[1] || h.toLowerCase() === k.toLowerCase() || (k === 'name' && /مكتب|اسم|name/i.test(h)) || (k === 'phone' && /جوال|هاتف|رقم|phone/i.test(h)) || (k === 'email' && /إيميل|ايميل|بريد|mail/i.test(h))); };
    const ci = Object.fromEntries(CSVH.map(([k]) => [k, col(k)])); if (ci.name < 0) return toast('ما لقيت عمود اسم المكتب', true);
    const rows = R.slice(1).map(r => Object.fromEntries(CSVH.map(([k]) => [k, ci[k] >= 0 ? (r[ci[k]] || '').trim() : '']))).filter(x => x.name);
    const ex = new Set((db.offices || []).map(o => o.name.trim())), nw = rows.filter(x => !ex.has(x.name)), up = rows.length - nw.length;
    if (!await confirmBox(`في الملف ${rows.length} مكتب: ${nw.length} جديد${up ? ` و${up} موجود (ينحدّث)` : ''}. نكمّل؟`, 'استيراد')) return;
    act(() => mutate('offices', arr => { rows.forEach(v => { Object.keys(v).forEach(k => !v[k] && delete v[k]); let x = arr.find(a => a.name.trim() === v.name); if (!x) { x = { id: nextId(arr, 'OF'), stage: 'لم يتم التواصل', survey: 'ما انرسل', city: 'الرياض', channels: [], log: [], createdBy: me, createdAt: nowStamp() }; arr.push(x); } Object.assign(x, v, { updatedBy: me, updatedAt: nowStamp() }); }); }, `استورد ${rows.length} مكتب`), `انستورد ${rows.length} مكتب`); };
  inp.click();
}

/* ================= تحليل الاستبيان ================= */
function survView() {
  const m = mktStat(), sv = MK().survey || {}, can = opsLead('التسويق') || opsCan('التسويق'), O = db.offices || [];
  const pub = { opened: +sv.opened || 0, started: +sv.started || 0, completed: +sv.completed || 0 };
  const rows = [['انرسل لهم', m.sent, null], ['فتحوا الرابط', m.opened + pub.opened, null], ['بدأوا', m.opened + pub.started, 1], ['أكملوا', m.done + pub.completed, 1]];
  const top = Math.max(1, ...rows.map(r => r[1])), base = m.opened + pub.opened;
  const bar = (l, n, sub) => `<div class="fun"><span>${l}</span><div class="fb"><i style="width:${n / top * 100}%"></i></div><b>${sub && base ? `${Math.round(n / base * 100)}% · ` : ''}${n}</b></div>`;
  const P = { 'نعم': O.filter(o => o.partner === 'نعم').length + (+sv.partnerYes || 0), 'ممكن، نبي نعرف أكثر': O.filter(o => /ممكن/.test(o.partner || '')).length + (+sv.partnerMaybe || 0), 'لا': O.filter(o => o.partner === 'لا').length + (+sv.partnerNo || 0) }, pt = Math.max(1, ...Object.values(P));
  const rate = base ? Math.round((m.done + pub.completed) / base * 100) : 0;
  return `<div class="card osurl"><div><b>رابط الاستبيان</b><div class="muted" style="font-size:13px">كل مكتب تحدّث حالة استبيانه من «سجّل تواصل»، وأرقام الرابط العام تنقل من صفحة الاستبيان في المنصة.</div></div><span class="sp"></span>${sv.link ? `<input readonly value="${esc(sv.link)}" style="width:290px;direction:ltr"><button class="btn ghost sm" id="svCp">${ic('copy', 'sm')} نسخ</button><a class="btn ghost sm" href="${esc(sv.link)}" target="_blank" rel="noopener">معاينة</a>` : ''}${can ? `<button class="btn sm" id="svEd">${ic('edit', 'sm')} حدّث أرقام الرابط العام</button>` : ''}</div>
  <div class="o3">
    <div class="card ostat"><small>معدل الإكمال (من فتح الرابط)</small><b>%${rate}</b><em>${m.done + pub.completed} من ${base}</em></div>
    <div class="card ostat"><small>متوسط مدة التعبئة</small><b>${sv.avgSec ? sv.avgSec + ' ث' : '—'}</b><em>من الرابط العام</em></div>
    <div class="card ostat"><small>إجمالي الردود</small><b>${m.done + pub.completed}</b><em>${pub.completed} من الرابط العام · ${m.done} من المكاتب</em></div></div>
  <div class="o2">
    <div class="card"><div class="ch">${ic('reports', 'ic')} مسار الاستبيان</div>${rows.map(r => bar(r[0], r[1], r[2])).join('')}${sv.drop ? `<div class="muted" style="font-size:13px;margin-top:10px">وين يطلعون اللي ما أكملوا: ${esc(sv.drop)}</div>` : ''}</div>
    <div class="card"><div class="ch">${ic('team', 'ic')} تبون تشتغلون معنا كشريك؟</div>${Object.entries(P).map(([l, n]) => `<div class="fun"><span>${l}</span><div class="fb"><i style="width:${n / pt * 100}%"></i></div><b>${n}</b></div>`).join('')}
      ${(+sv.mobile || +sv.desktop) ? `<div class="ch" style="margin-top:18px">${ic('phone', 'ic')} الجهاز</div><div class="fun"><span>جوال</span><div class="fb"><i style="width:${(+sv.mobile || 0) / Math.max(1, +sv.mobile || 0, +sv.desktop || 0) * 100}%"></i></div><b>${+sv.mobile || 0}</b></div><div class="fun"><span>كمبيوتر</span><div class="fb"><i style="width:${(+sv.desktop || 0) / Math.max(1, +sv.mobile || 0, +sv.desktop || 0) * 100}%"></i></div><b>${+sv.desktop || 0}</b></div>` : ''}</div></div>
  <div class="card"><div class="ch">${ic('list', 'ic')} المكاتب حسب الاستبيان</div><div class="o4">${OSURV.map(s => { const L = O.filter(o => (o.survey || 'ما انرسل') === s); return `<div class="ocol"><div class="och">${opill(s, OSURV_C)}<b>${L.length}</b></div>${L.slice(0, 8).map(o => `<div class="oit" data-off="${o.id}">${esc(o.name)}</div>`).join('')}${L.length > 8 ? `<div class="muted" style="font-size:12px">+ ${L.length - 8}</div>` : ''}</div>`; }).join('')}</div></div>
  ${sv.updatedAt ? `<div class="muted" style="font-size:12px;text-align:center">أرقام الرابط العام: آخر تحديث ${esc(stamp(sv.updatedAt))}${sv.updatedBy ? ' · ' + esc(sv.updatedBy) : ''}</div>` : ''}`;
}
function bindSurv() {
  $$('[data-off]').forEach(r => r.onclick = () => offModal(r.dataset.off));
  const c = $('#svCp'); if (c) c.onclick = () => { navigator.clipboard.writeText((MK().survey || {}).link || ''); toast('انسخ الرابط'); };
  const e = $('#svEd'); if (e) e.onclick = () => {
    const sv = MK().survey || {};
    const F = [[{ k: 'link', l: 'رابط الاستبيان' }], [{ k: 'opened', l: 'فتحوا الرابط', t: 'number' }, { k: 'started', l: 'بدأوا', t: 'number' }, { k: 'completed', l: 'أكملوا', t: 'number' }],
      [{ k: 'avgSec', l: 'متوسط المدة (ثانية)', t: 'number' }, { k: 'mobile', l: 'من الجوال', t: 'number' }, { k: 'desktop', l: 'من الكمبيوتر', t: 'number' }],
      [{ k: 'partnerYes', l: 'شراكة: نعم', t: 'number' }, { k: 'partnerMaybe', l: 'شراكة: ممكن', t: 'number' }, { k: 'partnerNo', l: 'شراكة: لا', t: 'number' }], [{ k: 'drop', l: 'وين يطلعون اللي ما أكملوا', ph: 'الترحيب (5)، اسم المكتب (2)' }]];
    modal(`<h2>${ic('reports')} أرقام الرابط العام</h2><div class="hint" style="margin-bottom:10px">انقلها من «تحليل الاستبيان» في المنصة. المكاتب اللي لها حالة استبيان هنا تنحسب لحالها، فلا تكرّرها.</div>${form(F, sv)}
      <div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
      $('#cx').onclick = close;
      $('#sv').onclick = async () => { const v = readForm(F); close(); act(() => mutOps(o => { o.mkt.survey = { ...(o.mkt.survey || {}), ...v, updatedAt: nowStamp(), updatedBy: me }; }, 'حدّث أرقام الاستبيان'), 'انحفظت الأرقام'); };
    });
  };
}

/* ================= بوابة الإطلاق ================= */
function gateView() {
  const G = MK().gate || [], dn = G.filter(x => x.done).length, can = opsCan('التسويق'), lead = opsLead('التسويق');
  return `<div class="card"><div class="ch">${ic('launch', 'ic')} بوابة الإطلاق: ما نكلّم أي مكتب قبل ما تكتمل <span class="pill ${dn === G.length && G.length ? 'green' : 'amber'}">${dn} / ${G.length}</span><span class="sp"></span>${lead ? `<button class="btn sm" id="gAdd">${ic('plus', 'sm')} شرط</button>` : ''}</div>
    <div class="muted" style="font-size:13px;margin-bottom:12px">إذا ناقص شرط قبل يوم التواصل، ينقال في القروب بالاسم والسبب، مو يوم التواصل نفسه.</div>
    <div class="obar big"><i style="width:${G.length ? dn / G.length * 100 : 0}%"></i></div>
    <div class="gate">${G.map(x => `<label class="gi ${x.done ? 'on' : ''}"><input type="checkbox" data-g="${x.id}" ${x.done ? 'checked' : ''} ${can ? '' : 'disabled'}><span>${esc(x.t)}</span>${x.done && x.by ? `<small>${esc(x.by)} · ${esc(dShort(String(x.at || '').slice(0, 10)))}</small>` : ''}${lead ? `<button class="x" data-gx="${x.id}" title="حذف">${ic('x', 'sm')}</button>` : ''}</label>`).join('') || '<div class="empty">ما فيه شروط</div>'}</div></div>`;
}
function bindGate() {
  $$('[data-g]').forEach(c => c.onchange = () => { const id = c.dataset.g, v = c.checked; act(() => mutOps(o => { const x = (o.mkt.gate || []).find(g => g.id === id); if (x) { x.done = v; x.by = me; x.at = nowStamp(); } }, `بوابة الإطلاق: ${v ? 'تم' : 'رجّع'} ${id}`), v ? 'تم ✓' : 'انشال الصح'); });
  $$('[data-gx]').forEach(b => b.onclick = async ev => { ev.preventDefault(); ev.stopPropagation(); if (await confirmBox('تحذف هالشرط؟', 'حذف')) act(() => mutOps(o => { o.mkt.gate = (o.mkt.gate || []).filter(g => g.id !== b.dataset.gx); }, 'حذف شرط من البوابة'), 'انحذف'); });
  const a = $('#gAdd'); if (a) a.onclick = () => modal(`<h2>${ic('plus')} شرط جديد في البوابة</h2><div class="field"><input id="gt" placeholder="مثلاً: فيديو التعريف جاهز"></div><div class="acts"><button class="btn" id="sv">إضافة</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; $('#sv').onclick = () => { const t = $('#gt').value.trim(); if (!t) return; close(); act(() => mutOps(o => { const G = o.mkt.gate = o.mkt.gate || []; G.push({ id: 'G' + (G.reduce((m, g) => Math.max(m, +String(g.id).slice(1) || 0), 0) + 1), t, done: false }); }, 'أضاف شرط للبوابة: ' + t)); };
  });
}

/* ================= خطة التسويق (6 أشهر) ================= */
function planView() {
  const P = MK().plan || {}, lead = opsLead('التسويق'), T = P.tracks || [], M = [1, 2, 3, 4, 5, 6];
  const cur = new Date().getFullYear() === +P.year ? new Date().getMonth() + 1 : 0;
  const bar = (x, cls = '') => `<div class="pb ${cls}" style="grid-column:${(+x.from || 1) + 1} / ${(+x.to || 6) + 2}">${esc(x.goal || x.name)}</div>`;
  return `<div class="card pmsg"><div class="l">رسالتنا في كل فيديو ومكالمة وزيارة</div><b>${esc(P.message || '')}</b>${lead ? `<button class="btn ghost sm" id="pMsg">${ic('edit', 'sm')}</button>` : ''}</div>
  <div class="card"><div class="ch">${ic('cal', 'ic')} الخطة ${esc(P.year || '')}: ${T.length} مسارات تمشي بالتوازي<span class="sp"></span>${lead ? `<button class="btn sm" id="pAdd">${ic('plus', 'sm')} مسار</button>` : ''}</div>
    <div class="scroll-x"><div class="pg">
      <div class="pl"></div>${(P.phases || []).map(x => `<div class="pph" style="grid-column:${x.from + 1} / ${x.to + 2}">${esc(x.name)}</div>`).join('')}
      <div class="pl"></div>${M.map(m => `<div class="pm ${m === cur ? 'now' : ''}">${MONTHS6[m - 1]}</div>`).join('')}
      <div class="pl"><b>المواسم</b><small>للسياق فقط</small></div><div class="pseas" style="grid-column:2 / 8">${(P.seasons || []).map(x => `<i style="right:${(x.from - 1) / 6 * 100}%;width:${(x.to - x.from + 1) / 6 * 100}%" title="${esc(x.name)}">${esc(x.name)}</i>`).join('')}</div>
      ${T.map(x => `<div class="pl ${lead ? 'ed' : ''}" data-pt="${x.id}"><b>${esc(x.name)}</b><small>${esc(x.sub || '')}</small></div>${bar(x)}`).join('')}
    </div></div></div>
  ${(P.measures || []).length ? `<div class="card"><div class="ch">${ic('reports', 'ic')} وش نقيس</div><div class="o3">${P.measures.map((x, i) => `<div class="pmeas"><small>${['التجهيز', 'الإطلاق', 'الاستمرار'][i] || ''}</small>${esc(x)}</div>`).join('')}</div></div>` : ''}`;
}
function bindPlan() {
  const lead = opsLead('التسويق'); if (!lead) return;
  const trackModal = id => { const P = MK().plan || {}, x = id ? (P.tracks || []).find(t => t.id === id) : null, MO = MONTHS6.slice(0, 6).map((m, i) => [String(i + 1), m]);
    const F = [[{ k: 'name', l: 'المسار', req: 1 }, { k: 'sub', l: 'وصف قصير' }], [{ k: 'goal', l: 'الهدف' }], [{ k: 'from', l: 'من شهر', t: 'sel', o: MO, blank: false }, { k: 'to', l: 'إلى شهر', t: 'sel', o: MO, blank: false }]];
    modal(`<h2>${ic('cal')} ${x ? 'مسار في الخطة' : 'مسار جديد'}</h2>${form(F, { from: '1', to: '6', ...(x || {}), from: String((x || {}).from || 1), to: String((x || {}).to || 6) })}<div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button><span class="sp"></span>${x ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
      $('#cx').onclick = close;
      $('#sv').onclick = () => { const v = readForm(F); if (!v.name) return toast('اكتب اسم المسار', true); v.from = +v.from; v.to = Math.max(+v.to, v.from); close();
        act(() => mutOps(o => { const P2 = o.mkt.plan = o.mkt.plan || {}, T = P2.tracks = P2.tracks || []; let y = id ? T.find(t => t.id === id) : null; if (!y) { y = { id: 'K' + (T.reduce((m, t) => Math.max(m, +String(t.id).slice(1) || 0), 0) + 1) }; T.push(y); } Object.assign(y, v); }, (id ? 'عدّل' : 'أضاف') + ' مسار: ' + v.name)); };
      const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox(`تحذف مسار «${esc(x.name)}»؟`, 'حذف')) act(() => mutOps(o => { o.mkt.plan.tracks = o.mkt.plan.tracks.filter(t => t.id !== id); }, 'حذف مسار: ' + x.name), 'انحذف'); };
    }); };
  $$('[data-pt]').forEach(r => r.onclick = () => trackModal(r.dataset.pt));
  const a = $('#pAdd'); if (a) a.onclick = () => trackModal();
  const m = $('#pMsg'); if (m) m.onclick = () => modal(`<h2>${ic('edit')} رسالتنا</h2><div class="field"><textarea id="pm" style="min-height:70px">${esc((MK().plan || {}).message || '')}</textarea></div><div class="acts"><button class="btn" id="sv">حفظ</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; $('#sv').onclick = () => { const t = $('#pm').value.trim(); close(); act(() => mutOps(o => { (o.mkt.plan = o.mkt.plan || {}).message = t; }, 'عدّل رسالة الخطة')); };
  });
}

/* ================= الملاحظات والاقتراحات (التقنية) ================= */
function fbView() {
  const F = db.feedback || [], can = opsCan('التقني') || isSuper(), fs = q.fs || '', ft = q.ft || '', fi = q.fi || '', s = (q.fq || '').toLowerCase();
  const L = F.filter(f => (!fs || f.status === fs) && (!ft || f.type === ft) && (!fi || f.importance === fi) && (!s || [f.id, f.title, f.details, f.from, f.contact].join(' ').toLowerCase().includes(s)))
    .sort((a, b) => (FIMP.indexOf(a.importance) < 0 ? 9 : FIMP.indexOf(a.importance)) - (FIMP.indexOf(b.importance) < 0 ? 9 : FIMP.indexOf(b.importance)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  const chip = (v, l, n) => `<button class="ochip ${fs === v ? 'on' : ''}" data-fs="${esc(v)}"><b>${n}</b>${l}</button>`;
  const taskOf = f => f.taskId ? (db.tasks || []).find(t => t.id === f.taskId) : null;
  return `<div class="card"><div class="ch">${ic('bulb', 'ic')} الملاحظات والاقتراحات <span class="muted" style="font-weight:700;font-size:13px">من المنصة والمكاتب والفريق</span><span class="sp"></span>${can ? `<button class="btn sm" id="fbAdd">${ic('plus', 'sm')} ملاحظة</button>` : ''}</div>
    <div class="ochips">${chip('', 'الكل', F.length)}${FSTAT.map(x => chip(x, x, F.filter(f => f.status === x).length)).join('')}</div>
    <div class="chips"><input type="search" id="fq" placeholder="رقم، عنوان، نص، اسم…" value="${esc(q.fq || '')}"><select id="ft" style="width:auto"><option value="">كل الأنواع</option>${FTYPE.map(x => `<option ${ft === x ? 'selected' : ''}>${x}</option>`).join('')}</select><select id="fi" style="width:auto"><option value="">كل الأهمية</option>${FIMP.map(x => `<option ${fi === x ? 'selected' : ''}>${x}</option>`).join('')}</select><span style="flex:1"></span><span class="muted" style="font-size:13px">${L.length} مشاركة</span></div>
    ${L.length ? `<div class="scroll-x"><table class="tbl"><thead><tr><th>الرقم</th><th>العنوان</th><th>النوع</th><th>المرسل</th><th>التاريخ</th><th>الحالة</th><th>الأهمية</th><th>التقييم</th><th>المهمة</th></tr></thead><tbody>${L.map(f => { const t = taskOf(f); return `<tr class="rw" data-fb="${f.id}">
      <td style="font-family:monospace;font-size:12px;color:var(--blue);white-space:nowrap">${esc(f.id)}${f.featured ? ' ⭐' : ''}</td><td style="font-weight:800">${esc(f.title)}</td><td style="font-size:13px">${esc(f.type || '—')}</td>
      <td style="font-size:13px">${esc(f.from || '—')}${f.source ? `<div class="muted" style="font-size:12px">${esc(f.source)}</div>` : ''}</td><td style="white-space:nowrap;font-size:13px">${esc(dShort(String(f.createdAt || '').slice(0, 10)))}</td>
      <td>${opill(f.status, FSTAT_C)}</td><td>${f.importance ? `<span class="flag" style="color:${FIMP_C[f.importance]};background:${FIMP_C[f.importance]}12;border-color:${FIMP_C[f.importance]}33">${esc(f.importance)}</span>` : '<span class="muted">غير محددة</span>'}</td>
      <td style="white-space:nowrap">${+f.rating ? '★'.repeat(+f.rating) : '<span class="muted">—</span>'}</td><td>${t ? `<a data-task="${t.id}" data-stop>${esc(t.id)}</a> ${stPill(t.status)}` : '<span class="muted">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">ما فيه ملاحظات هنا</div>'}</div>`;
}
function bindFb() {
  const keep = p => { const y = scrollY; setQ(p); requestAnimationFrame(() => scrollTo(0, y)); };
  $$('[data-fs]').forEach(b => b.onclick = () => keep({ fs: b.dataset.fs }));
  const ft = $('#ft'); if (ft) ft.onchange = () => keep({ ft: ft.value }); const fi = $('#fi'); if (fi) fi.onchange = () => keep({ fi: fi.value });
  const fq = $('#fq'); if (fq) { let h; fq.oninput = () => { clearTimeout(h); h = setTimeout(() => { bindFb.focus = true; keep({ fq: fq.value }); }, 280); }; if (bindFb.focus) { fq.focus(); fq.setSelectionRange(fq.value.length, fq.value.length); bindFb.focus = false; } }
  $$('[data-stop]').forEach(e => e.onclick = ev => { ev.stopPropagation(); if (e.dataset.task) taskModal(e.dataset.task); });
  $$('[data-fb]').forEach(r => r.onclick = () => fbModal(r.dataset.fb));
  const a = $('#fbAdd'); if (a) a.onclick = () => fbModal();
}
function fbModal(id) {
  const f = id ? (db.feedback || []).find(x => x.id === id) : null, can = opsCan('التقني') || isSuper();
  const t = f && f.taskId ? (db.tasks || []).find(x => x.id === f.taskId) : null;
  const F = [[{ k: 'title', l: 'العنوان', req: 1 }], [{ k: 'type', l: 'النوع', t: 'sel', o: FTYPE, blank: false }, { k: 'status', l: 'الحالة', t: 'sel', o: FSTAT, blank: false }, { k: 'importance', l: 'الأهمية', t: 'sel', o: FIMP, blank: 'غير محددة' }],
    [{ k: 'from', l: 'المرسل', ph: 'اسم المستخدم أو المكتب' }, { k: 'contact', l: 'التواصل', ph: 'جوال أو إيميل' }, { k: 'source', l: 'المصدر', t: 'sel', o: FSRC, blank: false }],
    [{ k: 'rating', l: 'التقييم', t: 'sel', o: [['0', '—'], ['1', '★'], ['2', '★★'], ['3', '★★★'], ['4', '★★★★'], ['5', '★★★★★']], blank: false }, { k: 'reward', l: 'المكافأة', t: 'sel', o: FREW, blank: false }, { k: 'featured', l: 'مميزة ⭐', t: 'chk' }],
    [{ k: 'details', l: 'التفاصيل', t: 'area', rows: 4 }], [{ k: 'reply', l: 'رد الفريق / سبب القرار', t: 'area', rows: 2 }]];
  const doneHint = t && t.status === 'مكتملة' && f.status !== 'تم تنفيذها';
  modal(`<h2>${ic('bulb')} ${f ? esc(f.id) + ' · ' + esc(f.title) : 'ملاحظة أو اقتراح جديد'}</h2>
    ${doneHint ? `<div class="lockbar" style="background:var(--greenbg);color:var(--green)">${ic('check')} المهمة ${esc(t.id)} خلصت. علّم الملاحظة «تم تنفيذها»؟ <button class="btn sm" id="mkDone">إيه</button></div>` : ''}
    ${can ? form(F, { type: 'اقتراح ميزة جديدة', status: 'جديدة', source: 'المنصة', reward: 'غير مرشح', rating: '0', ...(f || {}), rating: String((f || {}).rating || 0) }) : `<div class="ro">${F.flat().map(fd => f && f[fd.k] ? `<div><b>${esc(fd.l)}:</b> ${esc(f[fd.k])}</div>` : '').join('')}</div>`}
    ${t ? `<div class="lockbar">${ic('tasks')} مربوطة بمهمة <a data-tk="${t.id}">${esc(t.id)} · ${esc(t.title)}</a> ${stPill(t.status)} ${t.owner ? '· ' + esc(t.owner) : ''}</div>` : ''}${hist(f)}
    <div class="acts">${can ? `<button class="btn" id="sv">حفظ</button>${f && !t ? `<button class="btn ghost" id="toT">${ic('tasks', 'sm')} حوّلها لمهمة</button>` : ''}` : ''}<button class="btn ghost" id="cx">إغلاق</button><span class="sp"></span>${f && opsLead('التقني') ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
    $('#cx').onclick = close;
    const save = async (extra = {}) => { const v = { ...readForm(F), ...extra }; if (!v.title) return toast('اكتب العنوان', true); v.rating = +v.rating || 0; close();
      return act(() => mutate('feedback', arr => { let x = id ? arr.find(a => a.id === id) : null; if (!x) { x = { id: nextId(arr, 'FB'), createdBy: me, createdAt: nowStamp() }; arr.push(x); }
        if (v.status === 'تم تنفيذها' && x.status !== 'تم تنفيذها') x.doneAt = today(); Object.assign(x, v, { updatedBy: me, updatedAt: nowStamp() }); return x.id; }, id ? `عدّل ${id}: ${v.status}` : `أضاف ملاحظة: ${v.title.slice(0, 50)}`)); };
    const sv = $('#sv'); if (sv) sv.onclick = () => save();
    const md = $('#mkDone'); if (md) md.onclick = () => save({ status: 'تم تنفيذها' });
    const tk = $('[data-tk]'); if (tk) tk.onclick = () => { close(); taskModal(tk.dataset.tk); };
    const tt = $('#toT'); if (tt) tt.onclick = () => { close(); fbToTask(id); };
    const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox(`تحذف ${esc(id)}؟`, 'حذف')) act(() => mutate('feedback', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف ${id}`), 'انحذفت'); };
  });
}
/* تحويل ملاحظة لمهمة لأحد من فريق التقنية: المهمة تنربط، والملاحظة تصير «مخطط لتنفيذها» */
function fbToTask(id) {
  const f = (db.feedback || []).find(x => x.id === id); if (!f) return;
  const TM = (db.members || []).filter(m => m.team === 'التقني').map(m => m.name);
  const kind = f.type === 'الإبلاغ عن مشكلة' ? 'إصلاح خطأ' : f.type === 'اقتراح ميزة جديدة' ? 'تطوير' : 'تحسين';
  const pri = { 'حرجة': 'عاجل', 'عالية': 'مرتفع', 'متوسطة': 'متوسط', 'منخفضة': 'منخفض' }[f.importance] || 'متوسط';
  const F = [[{ k: 'title', l: 'المهمة', req: 1 }], [{ k: 'owner', l: 'لمين', t: 'sel', o: TM, blank: false }, { k: 'priority', l: 'الأولوية', t: 'sel', o: PRIS().map(p => p.name), blank: false }, { k: 'due', l: 'الموعد', t: 'date' }]];
  modal(`<h2>${ic('tasks')} حوّل ${esc(id)} لمهمة</h2>${form(F, { title: f.title, owner: TM.includes(me) ? me : TM[0], priority: pri })}<div class="acts"><button class="btn" id="sv">إنشاء المهمة</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => { const v = readForm(F); if (!v.title || !v.owner) return toast('اكتب المهمة واختر لمين', true); close();
      try {
        const sla = (priOf(v.priority) || {}).sla || 7;
        const tid = await saveTask(null, { title: v.title, owner: v.owner, priority: v.priority, due: v.due || addDays(today(), sla), status: 'لم تبدأ', team: 'التقني', kind, requestedBy: me, orderType: 'ملاحظة', details: `من ${f.id}${f.from ? ' (' + f.from + ')' : ''}${f.details ? ':\n' + f.details : ''}` });
        await mutate('feedback', arr => { const x = arr.find(a => a.id === id); if (x) { x.taskId = tid; if (['جديدة', 'قيد المراجعة', 'مقبولة'].includes(x.status)) x.status = 'مخطط لتنفيذها'; x.updatedBy = me; x.updatedAt = nowStamp(); } }, `${id} صارت مهمة ${tid}`);
        toast(`انضافت المهمة ${tid} لـ ${v.owner}`); render();
      } catch (e) { toast(errMsg(e), true); }
    };
  });
}
