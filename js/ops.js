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
Object.assign(IC, { copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>', phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>' });
const MONTHS6 = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const opsCan = team => canEdit() && (isSuper() || myScope() === team || meM().team === team);
const opsLead = team => isSuper() || (isLead() && myScope() === team);
const OPS = () => db.ops || {};
const MK = () => OPS().mkt || {};
const opill = (s, C) => `<span class="pill ${C[s] ?? 'grey'}">${esc(s || '—')}</span>`;
const weekStart = () => addDays(today(), -new Date().getDay());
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

/* شريط الأرقام فوق صفحة الفريق (خطة التشغيل) */
function opsHero(team) {
  const w = weekStat(team), pc = (a, b) => b ? Math.round(a / b * 100) : 0;
  const k = (l, n, sub, bar, cls = '', go = '') => `<div class="ohk ${cls}" ${go ? `data-ot="${go}" style="cursor:pointer"` : ''}><small>${l}</small><b>${n}</b>${bar != null ? `<div class="obar"><i style="width:${Math.min(100, bar)}%"></i></div>` : ''}${sub ? `<em>${sub}</em>` : ''}</div>`;
  if (team === 'التسويق') {
    const m = mktStat();
    return `<div class="ohero">${k('مهام الأسبوع المنجزة', `${w.done} / ${w.all}`, '', pc(w.done, w.all), 'red')}${k('مهام متأخرة', w.late, '', null, w.late ? 'alert' : '')}${k('مكاتب تواصلنا معها', `${m.contacted} / ${m.target}`, `${m.total} مكتب في القائمة`, pc(m.contacted, m.target), '', 'offices')}${k('فتحوا الاستبيان', m.openedAll, `${m.opened} مكتب + ${m.openedAll - m.opened} من الرابط العام`, null, '', 'survey')}${k('ردود الاستبيان', m.doneAll, `${m.yes} يبون شراكة`, null, '', 'survey')}${k('بوابة الإطلاق', `${m.gDone} / ${m.gAll}`, m.gDone === m.gAll && m.gAll ? 'جاهزين للتواصل' : 'ما نكلّم مكتب قبل تكتمل', pc(m.gDone, m.gAll), m.gDone === m.gAll ? 'good' : '', 'gate')}</div>`;
  }
  const t = techStat();
  return `<div class="ohero">${k('مهام الأسبوع المنجزة', `${w.done} / ${w.all}`, '', pc(w.done, w.all), 'red')}${k('مهام متأخرة', w.late, '', null, w.late ? 'alert' : '')}${k('ملاحظات جديدة', t.nw, `${t.noSt} بلا حالة`, null, t.nw ? 'warn' : '', 'fb&fs=جديدة')}${k('قيد المعالجة', t.work, `${t.pend} معلقة`, null, t.pend ? 'alert' : '', 'fb&fs=قيد المعالجة')}${k('متأخرة عن موعدها', t.late, `${t.highOpen} عالية غير مكتملة`, null, t.late ? 'alert' : '', 'fb&fs=late')}${k('نسبة الإنجاز', pct1(t.done, t.total - t.pend), `${t.done} مكتملة من ${t.total} · ${t.doneM} هالشهر`, t.total - t.pend ? t.done / (t.total - t.pend) * 100 : 0, 'good', 'fb&fv=an')}</div>`;
}
/* ملخص صغير تحت عنوان لوحة الفريق في لوحة التحكم (للمدير) */
function opsMini(team) {
  if (team === 'التسويق') { const m = mktStat(); return `<div class="omini" data-go="mkt?ot=offices"><span><b>${m.contacted}/${m.target}</b> مكتب تواصلنا</span><span><b>${m.openedAll}</b> فتحوا الاستبيان</span><span><b>${m.doneAll}</b> ردود</span><span><b>${m.gDone}/${m.gAll}</b> بوابة الإطلاق</span>${m.due ? `<span class="hot"><b>${m.due}</b> متابعة اليوم</span>` : ''}</div>`; }
  const t = techStat(); return `<div class="omini" data-go="tech?ot=fb"><span class="${t.nw ? 'hot' : ''}"><b>${t.nw}</b> ملاحظة جديدة</span><span><b>${t.work}</b> قيد المعالجة</span><span class="${t.late ? 'hot' : ''}"><b>${t.late}</b> ملاحظة متأخرة</span><span><b>${pct1(t.done, t.total - t.pend)}</b> إنجاز الملاحظات</span></div>`;
}

const OTABS_T = { 'التسويق': [['tasks', 'المهام', 'tasks'], ['meet', 'الاجتماع اليومي', 'meetings'], ['offices', 'المكاتب', 'team'], ['survey', 'تحليل الاستبيان', 'reports'], ['gate', 'خطة الإطلاق', 'launch'], ['plan', 'خطة التسويق', 'cal']], 'التقني': [['tasks', 'المهام', 'tasks'], ['meet', 'الاجتماع اليومي', 'meetings'], ['fb', 'الملاحظات والاقتراحات', 'bulb']] };
const opsTab = team => { const L = OTABS_T[team] || []; return L.some(x => x[0] === q.ot) ? q.ot : 'tasks'; };
function opsTabs(team) {
  const cur = opsTab(team), m = team === 'التسويق' ? mktStat() : null, t = team === 'التقني' ? techStat() : null;
  const badge = k => k === 'offices' && m.due ? m.due : k === 'fb' && t.nw ? t.nw : 0;
  return `<div class="otabs">${OTABS_T[team].map(([k, l, i]) => `<button data-otab="${k}" class="${cur === k ? 'on' : ''}">${ic(i, 'sm')} ${l}${badge(k) ? `<span class="c">${badge(k)}</span>` : ''}</button>`).join('')}</div>`;
}
function opsBody(team) {
  const t = opsTab(team);
  return t === 'meet' ? meetView([team]) : t === 'offices' ? offView() : t === 'survey' ? survView() : t === 'gate' ? gateView() : t === 'plan' ? planView() : t === 'fb' ? fbView() : '';
}
function bindOps(team) {
  $$('[data-otab]').forEach(b => b.onclick = () => setQ({ ot: b.dataset.otab === 'tasks' ? '' : b.dataset.otab, of: '', oq: '', fs: '', ft: '', fq: '' }));
  $$('[data-ot]').forEach(b => b.onclick = () => { const [k, ...rest] = b.dataset.ot.split('&'); const p = { ot: k }; rest.forEach(x => { const [a, v] = x.split('='); p[a] = v; }); setQ(p); });
  const t = opsTab(team);
  if (t === 'meet') bindMeet(); if (t === 'offices') bindOff(); if (t === 'survey') bindSurv(); if (t === 'gate') bindGate(); if (t === 'plan') bindPlan(); if (t === 'fb') bindFb();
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

/* ================= الملاحظات والاقتراحات (التقنية) — نفس ملف «ملاحظات ومهام ايزي بم» =================
   الأعمدة: # · التاريخ · القسم · التحسين / الملاحظة · الأولوية · الحالة · تفاصيل إضافية (+ المهمة المربوطة)
   القوائم (الأقسام والحالات والأولويات) في ops.tech.lists وتتعدّل من تبويب «القوائم» زي صفحة القوائم في الملف */
const FB_SEC0 = ['الأدوات والرسم الهندسي', 'تسعير الكميات', 'تجربة المستخدم (UX)', 'الأيقونات والتصميم', 'إدارة التعليقات والملاحظات', 'التقارير والملفات', 'البريد الإلكتروني والإشعارات', 'اللغة والمشاركة', 'المقاول ومقدمو الخدمات', 'الخدمات الهندسية وطلبات الأسعار', 'المشاريع والمتابعة', 'الصفحة الرئيسية والتعليمات', 'الاستيراد والتصدير والأداء', 'الجودة والمعايير', 'ربط الخدمات الخارجية', 'الجوال', 'النص', 'المدفوعات والمعاملات المالية'];
const FB_ST0 = ['جديدة', 'قيد المعالجة', 'معلقة', 'مكتملة', 'تم المعالجة'];
const FB_PR0 = ['عالية', 'متوسطة', 'منخفضة', 'غير محددة'];
const FBL = () => { const l = (TC().lists) || {}; return { sec: l.sec && l.sec.length ? l.sec : FB_SEC0, st: l.st && l.st.length ? l.st : FB_ST0, pr: l.pr && l.pr.length ? l.pr : FB_PR0 }; };
const TC = () => ((db.ops || {}).tech) || {};
const FST_C = { 'جديدة': 'amber', 'قيد المعالجة': '', 'معلقة': 'red', 'مكتملة': 'green', 'تم المعالجة': 'teal' };
const FPR_C = { 'عالية': '#DC2626', 'متوسطة': '#D97706', 'منخفضة': '#16A34A', 'غير محددة': '#64748B' };
const fbDone = f => f.status === 'مكتملة';
const FB_SLA0 = { 'عالية': 3, 'متوسطة': 7, 'منخفضة': 14 };
const fbSla = pr => { const m = TC().sla || FB_SLA0; return pr && m[pr] ? +m[pr] : 0; };
const fbClosed = f => f.status === 'مكتملة' || f.status === 'تم المعالجة';
/* الموعد: اللي انحط بيده، وإلا من تاريخ الملاحظة + مدة الأولوية */
const fbDue = f => f.due || (f.date && fbSla(f.priority) ? addDays(f.date, fbSla(f.priority)) : '');
const fbLate = f => !fbClosed(f) && !!fbDue(f) && fbDue(f) < today();
const prLbl = pr => fbSla(pr) ? `${pr} (خلال ${fbSla(pr)} ${fbSla(pr) === 1 ? 'يوم' : fbSla(pr) <= 10 ? 'أيام' : 'يوم'})` : pr;
const fbNo = f => +f.no || 0;
const pct1 = (a, b) => b ? (Math.round(a / b * 1000) / 10) + '%' : '—';

function fbStats(F = db.feedback || []) {
  const c = s => F.filter(f => f.status === s).length, total = F.length, pend = c('معلقة'), done = c('مكتملة');
  const mStart = today().slice(0, 8) + '01';
  return { total, nw: c('جديدة'), work: c('قيد المعالجة'), pend, done, treated: c('تم المعالجة'), noSt: F.filter(f => !f.status).length,
    all: total ? done / total : 0, net: total - pend ? done / (total - pend) : 0,
    highOpen: F.filter(f => f.priority === 'عالية' && !fbDone(f)).length, late: F.filter(fbLate).length, doneM: F.filter(f => fbDone(f) && (f.doneAt || '') >= mStart).length };
}
function techStat() { const s = fbStats(); return { ...s, review: s.work, planned: s.pend, bugs: s.highOpen }; }
const fbOpenBug = f => f.priority === 'عالية' && !fbDone(f);

function fbView() {
  const v = q.fv || 'list';
  const sub = [['list', 'الملاحظات', 'list'], ['an', 'التحليلات', 'reports'], ['lists', 'القوائم', 'settings']];
  const head = `<div class="otabs fbsub">${sub.map(([k, l, i]) => `<button class="${v === k ? 'on' : ''}" data-fv="${k}">${ic(i, 'sm')} ${l}</button>`).join('')}</div>`;
  return head + (v === 'an' ? fbAnalytics() : v === 'lists' ? fbLists() : fbList());
}
function fbDueCell(f) {
  const d = fbDue(f); if (!d) return '<span class="muted">—</span>';
  if (fbClosed(f)) return `<span class="muted">${esc(dShort(d))}</span>`;
  const n = dayDiff(d, today());
  return `<b>${esc(dShort(d))}</b><div class="${n < 0 ? 'late' : n <= 1 ? 'soon' : 'muted'}">${n < 0 ? `متأخرة ${-n} يوم` : n === 0 ? 'اليوم' : `باقي ${n} ${n === 1 ? 'يوم' : n <= 10 ? 'أيام' : 'يوم'}`}</div>${f.due ? '' : '<div class="muted" style="font-size:11px">حسب الأولوية</div>'}`;
}
function fbList() {
  const F = db.feedback || [], can = opsCan('التقني') || isSuper(), L0 = FBL(), fs = q.fs || '', fc = q.fc || '', fi = q.fi || '', s = (q.fq || '').toLowerCase();
  const L = F.filter(f => (!fs || (fs === '_' ? !f.status : fs === 'late' ? fbLate(f) : f.status === fs)) && (!fc || (fc === '_' ? !f.section : f.section === fc)) && (!fi || (fi === '_' ? !f.priority : f.priority === fi)) && (!s || [f.no, f.text, f.details, f.section].join(' ').toLowerCase().includes(s)))
    .sort((a, b) => fbNo(a) - fbNo(b));
  const chip = (val, l, n) => `<button class="ochip ${fs === val ? 'on' : ''}" data-fs="${esc(val)}"><b>${n}</b>${l}</button>`;
  const taskOf = f => f.taskId ? (db.tasks || []).find(t => t.id === f.taskId) : null;
  const sel = (f, k, list, cls) => can ? `<select class="fbsel ${cls}" data-fe="${f.id}" data-k="${k}" ${k === 'priority' && f.priority ? `style="color:${FPR_C[f.priority] || ''}"` : ''}><option value="">—</option>${list.map(x => `<option value="${esc(x)}" ${f[k] === x ? 'selected' : ''}>${esc(k === 'priority' ? prLbl(x) : x)}</option>`).join('')}${f[k] && !list.includes(f[k]) ? `<option selected>${esc(f[k])}</option>` : ''}${k === 'section' ? '<option value="__addsec">＋ إضافة قسم…</option>' : ''}</select>`
    : (f[k] ? esc(f[k]) : '<span class="muted">—</span>');
  const noSt = F.filter(f => !f.status).length;
  return `<div class="card"><div class="ch">${ic('bulb', 'ic')} الملاحظات <span class="muted" style="font-weight:700;font-size:13px">${F.length} ملاحظة</span><span class="sp"></span>
      <button class="btn ghost sm" id="fbX">${ic('download', 'sm')} Excel</button>${can ? `<button class="btn sm" id="fbAdd">${ic('plus', 'sm')} ملاحظة</button>` : ''}</div>
    <div class="ochips">${chip('', 'الكل', F.length)}${L0.st.map(x => chip(x, x, F.filter(f => f.status === x).length)).join('')}${noSt ? chip('_', 'بلا حالة', noSt) : ''}${(() => { const n = F.filter(fbLate).length; return n ? `<button class="ochip late ${fs === 'late' ? 'on' : ''}" data-fs="late"><b>${n}</b>متأخرة</button>` : ''; })()}</div>
    <div class="chips"><input type="search" id="fq" placeholder="رقم، نص الملاحظة، تفاصيل…" value="${esc(q.fq || '')}">
      <select id="fc" style="width:auto"><option value="">كل الأقسام</option>${L0.sec.map(x => `<option ${fc === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="_" ${fc === '_' ? 'selected' : ''}>بلا قسم</option></select>
      <select id="fi" style="width:auto"><option value="">كل الأولويات</option>${L0.pr.map(x => `<option ${fi === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="_" ${fi === '_' ? 'selected' : ''}>بلا أولوية</option></select>
      <span style="flex:1"></span><span class="muted" style="font-size:13px">${L.length} من ${F.length}</span></div>
    ${L.length ? `<div class="scroll-x"><table class="tbl fbt"><thead><tr><th>#</th><th>التاريخ</th><th>القسم</th><th>التحسين / الملاحظة</th><th>الأولوية</th><th>الموعد</th><th>الحالة</th><th>تفاصيل إضافية</th><th>المهمة</th></tr></thead><tbody>${L.map(f => { const t = taskOf(f); return `<tr class="rw st-${esc(f.status || 'none')}" data-fb="${f.id}">
      <td class="fbn">${fbNo(f) || '—'}</td><td class="fbd">${f.date ? esc(f.date) : '<span class="muted">—</span>'}</td>
      <td data-stop>${sel(f, 'section', L0.sec, 'sec')}</td><td class="fbx">${esc(f.text || '')}</td>
      <td data-stop>${sel(f, 'priority', L0.pr, 'pr')}</td><td class="fbdue">${fbDueCell(f)}</td><td data-stop>${can ? sel(f, 'status', L0.st, 'st ' + (FST_C[f.status] || '')) : opill(f.status || '—', FST_C)}</td>
      <td class="fbdt">${f.details ? esc(f.details) : ''}</td>
      <td>${t ? `<a data-task="${t.id}" data-stop>${esc(t.id)}</a> ${stPill(t.status)}` : can && !fbClosed(f) ? `<button class="btn ghost sm fbtot" data-tot="${f.id}">${ic('tasks', 'sm')} حوّلها لمهمة</button>` : '<span class="muted">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">ما فيه ملاحظات هنا</div>'}</div>`;
}
/* يضيف قسم جديد للقوائم (ويرجّع اسمه) */
async function fbAddSection(name) {
  name = String(name || '').replace(/\s+/g, ' ').trim(); if (!name) return '';
  if (!FBL().sec.includes(name)) await mutOps(o => { const t = o.tech = o.tech || {}, l = t.lists = t.lists || {}; l.sec = (l.sec && l.sec.length ? l.sec : FB_SEC0).slice(); if (!l.sec.includes(name)) l.sec.push(name); }, `أضاف قسم: ${name}`);
  return name;
}
function fbAnalytics() {
  const F = db.feedback || [], L0 = FBL(), S = fbStats(F), N = F.length || 1;
  const row = (cells, cls = '') => `<tr class="${cls}">${cells.map((c, i) => `<td${i ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`;
  const T = (title, hd, body) => `<div class="card fban"><div class="ch">${title}</div><div class="scroll-x"><table class="tbl antbl"><thead><tr>${hd.map((h, i) => `<th${i ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div></div>`;
  const k = (l, n, cls = '') => `<div class="ohk ${cls}"><small>${l}</small><b>${n}</b></div>`;
  const byS = L0.st.map(s => { const n = F.filter(f => f.status === s).length; return [s, n, pct1(n, N)]; });
  const sumS = byS.reduce((a, r) => a + r[1], 0);
  const byP = L0.pr.map(p => { const G = F.filter(f => f.priority === p); return [p, G.length, pct1(G.length, N), ...L0.st.map(s => G.filter(f => f.status === s).length)]; });
  const sumP = byP.reduce((a, r) => a + r[1], 0);
  const secRow = sec => { const G = F.filter(f => f.section === sec), pd = G.filter(f => f.status === 'معلقة').length, d = G.filter(fbDone).length; return [sec, G.length, pct1(G.length, N), G.filter(f => f.priority === 'عالية').length, pd, d, G.length - pd ? pct1(d, G.length - pd) : '—']; };
  const byC = L0.sec.map(secRow), sumC = byC.reduce((a, r) => [a[0] + r[1], a[1] + r[3], a[2] + r[4], a[3] + r[5]], [0, 0, 0, 0]);
  const dates = [...new Set(F.map(f => f.date).filter(Boolean))].sort();
  const byD = dates.map(d => { const G = F.filter(f => f.date === d), pd = G.filter(f => f.status === 'معلقة').length, dn = G.filter(fbDone).length; return [esc(d), G.length, pd, dn, G.length - pd ? pct1(dn, G.length - pd) : '—']; });
  const sumD = byD.reduce((a, r) => [a[0] + r[1], a[1] + r[2], a[2] + r[3]], [0, 0, 0]);
  const bar = (n, max) => `<span class="anb"><i style="width:${max ? Math.round(n / max * 100) : 0}%"></i></span>`;
  const maxC = Math.max(1, ...byC.map(r => r[1]));
  return `<div class="ohero fbk">${k('إجمالي الملاحظات', S.total)}${k('جديدة', S.nw, S.nw ? 'warn' : '')}${k('قيد المعالجة', S.work)}${k('معلقة', S.pend, S.pend ? 'alert' : '')}${k('مكتملة', S.done, 'good')}
      ${k('نسبة الإنجاز الكلية', pct1(S.done, S.total))}${k('نسبة الإنجاز (بدون المعلقة)', pct1(S.done, S.total - S.pend), 'good')}${k('عالية الأولوية غير مكتملة', S.highOpen, S.highOpen ? 'alert' : '')}${k('متأخرة عن موعدها', S.late, S.late ? 'alert' : '')}${k('بلا حالة', S.noSt)}</div>
    <div class="o2">
      ${T(`${ic('reports', 'ic')} التوزيع حسب الحالة`, ['الحالة', 'العدد', 'النسبة'], byS.map(r => row([opill(r[0], FST_C), r[1], r[2]])).join('') + row(['الإجمالي', sumS, pct1(sumS, N)], 'tot'))}
      ${T(`${ic('flag', 'ic')} التوزيع حسب الأولوية والحالة`, ['الأولوية', 'العدد', 'النسبة', ...L0.st], byP.map(r => row([`<b style="color:${FPR_C[r[0]] || ''}">${esc(r[0])}</b>`, ...r.slice(1)])).join('') + row(['الإجمالي', sumP, pct1(sumP, N), ...L0.st.map(s => F.filter(f => f.priority && f.status === s).length)], 'tot'))}
    </div>
    ${T(`${ic('list', 'ic')} التوزيع حسب القسم`, ['القسم', 'العدد', 'النسبة', 'عالية', 'معلقة', 'مكتملة', 'الإنجاز (بدون المعلقة)'], byC.map(r => row([esc(r[0]) + bar(r[1], maxC), ...r.slice(1)])).join('') + row(['الإجمالي', sumC[0], pct1(sumC[0], N), sumC[1], sumC[2], sumC[3], sumC[0] - sumC[2] ? pct1(sumC[3], sumC[0] - sumC[2]) : '—'], 'tot'))}
    ${T(`${ic('cal', 'ic')} التوزيع حسب التاريخ <span class="muted" style="font-size:13px;font-weight:600">(يُضاف كل يوم جديد تلقائيًا)</span>`, ['التاريخ', 'العدد', 'معلقة', 'مكتملة', 'الإنجاز (بدون المعلقة)'], byD.map(r => row(r)).join('') + row(['الإجمالي', sumD[0], sumD[1], sumD[2], sumD[0] - sumD[1] ? pct1(sumD[2], sumD[0] - sumD[1]) : '—'], 'tot'))}
    <p class="muted" style="font-size:13px;margin:4px 6px 0">كل الأرقام تُحسب تلقائيًا من «الملاحظات» ومن «القوائم». «الإنجاز (بدون المعلقة)» = المكتملة ÷ (الإجمالي − المعلقة).</p>`;
}
function fbLists() {
  const L0 = FBL(), can = opsLead('التقني') || isSuper();
  const col = (k, title, list, max) => `<div class="card"><div class="ch">${title} <span class="muted" style="font-size:13px;font-weight:600">${list.length} / ${max}</span></div>
    <div class="fbli">${list.map((x, i) => `<div class="oit"><span>${esc(x)}</span>${k === 'pr' ? (can ? `<label class="slai">خلال <input type="number" min="0" max="365" data-sla="${esc(x)}" value="${fbSla(x) || ''}" placeholder="—"> يوم</label>` : `<span class="muted" style="font-size:12px">${fbSla(x) ? 'خلال ' + fbSla(x) + ' يوم' : 'بدون مدة'}</span>`) : ''}<span class="muted" style="font-size:12px">${(db.feedback || []).filter(f => f[k === 'sec' ? 'section' : k === 'st' ? 'status' : 'priority'] === x).length}</span>${can && !['معلقة', 'مكتملة', 'عالية'].includes(x) ? `<button class="iconbtn sm" data-ld="${k}:${i}" title="حذف">${ic('x', 'sm')}</button>` : ''}</div>`).join('')}</div>
    ${can && list.length < max ? `<div class="chips" style="margin-top:8px"><input id="la-${k}" placeholder="أضف…"><button class="btn sm" data-la="${k}">${ic('plus', 'sm')}</button></div>` : ''}</div>`;
  return `<div class="o3">${col('sec', 'الأقسام', L0.sec, 30)}${col('st', 'الحالات', L0.st, 6)}${col('pr', 'الأولويات', L0.pr, 6)}</div>
    <p class="muted" style="font-size:13px;margin:4px 6px 0">أي قسم أو حالة أو أولوية تضيفها هنا تطلع فورًا في قوائم الملاحظات وفي التحليلات. «معلقة» و«مكتملة» و«عالية» ثابتة لأن الإحصائيات تعتمد عليها. <b>مدة الأولوية</b>: كم يوم عند الفريق يخلّص الملاحظة؛ الموعد ينحسب من تاريخ الملاحظة (أو من يوم تتغيّر أولويتها)، ويتعدّل بيده من داخل الملاحظة. فاضي = بدون موعد.</p>`;
}
function bindFb() {
  const keep = p => { const y = scrollY; setQ(p); requestAnimationFrame(() => scrollTo(0, y)); };
  $$('[data-fv]').forEach(b => b.onclick = () => keep({ fv: b.dataset.fv === 'list' ? '' : b.dataset.fv }));
  $$('[data-fs]').forEach(b => b.onclick = () => keep({ fs: b.dataset.fs }));
  const fc = $('#fc'); if (fc) fc.onchange = () => keep({ fc: fc.value }); const fi = $('#fi'); if (fi) fi.onchange = () => keep({ fi: fi.value });
  const fq = $('#fq'); if (fq) { let h; fq.oninput = () => { clearTimeout(h); h = setTimeout(() => { bindFb.focus = true; keep({ fq: fq.value }); }, 280); }; if (bindFb.focus) { fq.focus(); fq.setSelectionRange(fq.value.length, fq.value.length); bindFb.focus = false; } }
  $$('[data-stop]').forEach(e => e.onclick = ev => { ev.stopPropagation(); if (e.dataset.task) taskModal(e.dataset.task); });
  $$('select[data-fe]').forEach(s => { s.onclick = ev => ev.stopPropagation(); s.onfocus = () => { s.dataset.prev = s.value; }; s.onchange = () => { const id = s.dataset.fe, k = s.dataset.k, val = s.value;
    if (val === '__addsec') { s.value = s.dataset.prev || ''; const f0 = (db.feedback || []).find(a => a.id === id);
      return modal(`<h2>${ic('plus')} قسم جديد</h2><p class="muted" style="margin-top:-4px">ينضاف لقائمة الأقسام، وينحط للملاحظة #${fbNo(f0 || {})}.</p><div class="field"><label>اسم القسم</label><input id="nsec" maxlength="60" placeholder="مثلاً: الواقع الافتراضي"></div><div class="acts"><button class="btn" id="sv">إضافة</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
        $('#cx').onclick = close; const go_ = async () => { const n = $('#nsec').value.replace(/\s+/g, ' ').trim(); if (!n) return $('#nsec').focus(); close();
          act(async () => { await fbAddSection(n); await mutate('feedback', arr => { const x = arr.find(a => a.id === id); if (x) { x.section = n; x.updatedBy = me; x.updatedAt = nowStamp(); } }, `${id}: القسم ← ${n}`); }, `انضاف القسم «${n}»`); };
        $('#sv').onclick = go_; $('#nsec').onkeydown = e => { if (e.key === 'Enter') go_(); }; });
    }
    act(() => mutate('feedback', arr => { const x = arr.find(a => a.id === id); if (!x) return; if (k === 'status' && val === 'مكتملة' && x.status !== 'مكتملة') x.doneAt = today(); if (k === 'priority' && val !== x.priority) { if (fbSla(val)) x.due = addDays(today(), fbSla(val)); else delete x.due; } x[k] = val; x.updatedBy = me; x.updatedAt = nowStamp(); }, `${id}: ${k === 'status' ? 'الحالة' : k === 'priority' ? 'الأولوية' : 'القسم'} ← ${val || '—'}`), ''); }; });
  $$('[data-tot]').forEach(b => b.onclick = ev => { ev.stopPropagation(); fbToTask(b.dataset.tot); });
  $$('[data-fb]').forEach(r => r.onclick = () => fbModal(r.dataset.fb));
  const a = $('#fbAdd'); if (a) a.onclick = () => fbModal();
  const x = $('#fbX'); if (x) x.onclick = fbExport;
  $$('[data-la]').forEach(b => b.onclick = () => { const k = b.dataset.la, v = ($('#la-' + k).value || '').trim(); if (!v) return; if (FBL()[k].includes(v)) return toast('موجود', true);
    act(() => mutOps(o => { const t = o.tech = o.tech || {}, l = t.lists = t.lists || {}; l[k] = (l[k] && l[k].length ? l[k] : FBL()[k]).slice(); l[k].push(v); }, `أضاف للقوائم: ${v}`), 'انضاف'); });
  $$('[data-sla]').forEach(i => i.onchange = () => { const pr = i.dataset.sla, n = Math.max(0, Math.min(365, Math.round(+i.value || 0)));
    act(() => mutOps(o => { const t = o.tech = o.tech || {}; t.sla = { ...(t.sla || FB_SLA0) }; if (n) t.sla[pr] = n; else delete t.sla[pr]; }, `مدة أولوية «${pr}» ← ${n || 'بدون'}`), n ? `«${pr}» خلال ${n} يوم` : `«${pr}» بدون مدة`); });
  $$('[data-ld]').forEach(b => b.onclick = async () => { const [k, i] = b.dataset.ld.split(':'), v = FBL()[k][+i]; if (!(await confirmBox(`تشيل «${esc(v)}» من القائمة؟ الملاحظات اللي عليها تبقى زي ما هي.`, 'شيل'))) return;
    act(() => mutOps(o => { const t = o.tech = o.tech || {}, l = t.lists = t.lists || {}; l[k] = (l[k] && l[k].length ? l[k] : FBL()[k]).filter(x => x !== v); }, `شال من القوائم: ${v}`), 'انشال'); });
}
function fbExport() {
  const F = (db.feedback || []).slice().sort((a, b) => fbNo(a) - fbNo(b)), c = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['#', 'التاريخ', 'القسم', 'التحسين / الملاحظة', 'الأولوية', 'الموعد', 'الحالة', 'تفاصيل إضافية', 'المهمة'], ...F.map(f => [f.no, f.date, f.section, f.text, f.priority, fbDue(f), f.status, f.details, f.taskId])];
  dl(new Blob(['﻿' + rows.map(r => r.map(c).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `ملاحظات eazyBIM ${today()}.csv`);
}
function fbModal(id) {
  const f = id ? (db.feedback || []).find(x => x.id === id) : null, can = opsCan('التقني') || isSuper(), L0 = FBL();
  const t = f && f.taskId ? (db.tasks || []).find(x => x.id === f.taskId) : null;
  const nextNo = Math.max(0, ...(db.feedback || []).map(fbNo)) + 1;
  const F = [[{ k: 'text', l: 'التحسين / الملاحظة', t: 'area', rows: 3, req: 1 }],
    [{ k: 'date', l: 'التاريخ', t: 'date' }, { k: 'section', l: 'القسم', t: 'sel', o: L0.sec, blank: '—' }],
    [{ k: 'priority', l: 'الأولوية', t: 'sel', o: L0.pr.map(x => [x, prLbl(x)]), blank: '—' }, { k: 'status', l: 'الحالة', t: 'sel', o: L0.st, blank: '—' }, { k: 'due', l: 'الموعد', t: 'date' }],
    [{ k: 'details', l: 'تفاصيل إضافية', t: 'area', rows: 3 }]];
  const doneHint = t && t.status === 'مكتملة' && f.status !== 'مكتملة';
  modal(`<h2>${ic('bulb')} ${f ? '#' + (fbNo(f) || '—') : 'ملاحظة جديدة #' + nextNo}</h2>
    ${doneHint ? `<div class="lockbar" style="background:var(--greenbg);color:var(--green)">${ic('check')} المهمة ${esc(t.id)} خلصت. علّم الملاحظة «مكتملة»؟ <button class="btn sm" id="mkDone">إيه</button></div>` : ''}
    ${can ? form(F, { date: today(), status: 'جديدة', ...(f || {}), due: f ? fbDue(f) : '' }) : `<div class="ro">${F.flat().map(fd => f && f[fd.k] ? `<div><b>${esc(fd.l)}:</b> ${esc(f[fd.k])}</div>` : '').join('')}</div>`}
    ${t ? `<div class="lockbar">${ic('tasks')} مربوطة بمهمة <a data-tk="${t.id}">${esc(t.id)} · ${esc(t.title)}</a> ${stPill(t.status)} ${t.owner ? '· ' + esc(t.owner) : ''}</div>` : ''}${hist(f)}
    <div class="acts">${can ? `<button class="btn" id="sv">حفظ</button>${f && !t ? `<button class="btn ghost" id="toT">${ic('tasks', 'sm')} حوّلها لمهمة</button>` : ''}` : ''}<button class="btn ghost" id="cx">إغلاق</button><span class="sp"></span>${f && opsLead('التقني') ? `<button class="btn danger sm" id="del">${ic('trash', 'sm')} حذف</button>` : ''}</div>`, close => {
    $('#cx').onclick = close;
    const ss = $('#f_section'); if (ss && can) { ss.insertAdjacentHTML('beforeend', '<option value="__addsec">＋ إضافة قسم…</option>'); ss.dataset.prev = ss.value;
      ss.onchange = () => { if (ss.value !== '__addsec') { ss.dataset.prev = ss.value; return; } ss.value = ss.dataset.prev || ''; const fld = ss.closest('.field'); if (fld.querySelector('.addrow')) return fld.querySelector('.addrow input').focus();
        const row = document.createElement('div'); row.className = 'addrow'; row.innerHTML = `<input placeholder="اسم القسم الجديد" maxlength="60"><button type="button" class="btn sm">إضافة</button><button type="button" class="btn ghost sm">${ic('x', 'sm')}</button>`; fld.appendChild(row);
        const inp = row.querySelector('input'), [ok, no] = row.querySelectorAll('button'); inp.focus(); no.onclick = () => row.remove();
        const add = async () => { const n = inp.value.replace(/\s+/g, ' ').trim(); if (!n) return inp.focus(); ok.disabled = true;
          try { await fbAddSection(n); if (![...ss.options].some(o => o.value === n)) ss.querySelector('option[value="__addsec"]').insertAdjacentHTML('beforebegin', `<option>${esc(n)}</option>`); ss.value = n; ss.dataset.prev = n; row.remove(); toast(`انضاف القسم «${n}»`); } catch (e) { ok.disabled = false; toast(errMsg(e), true); } };
        ok.onclick = add; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }; }; }
    const save = async (extra = {}) => { const v = { ...readForm(F), ...extra }; if (v.section === '__addsec') v.section = ''; if (!v.text) return toast('اكتب الملاحظة', true); close();
      if (!v.due && fbSla(v.priority) && !fbClosed(v)) v.due = addDays(today(), fbSla(v.priority)); if (f && v.due === fbDue(f) && !f.due) delete v.due; if (f && v.priority !== f.priority && fbSla(v.priority) && (!v.due || v.due === fbDue(f))) v.due = addDays(today(), fbSla(v.priority));
      return act(() => mutate('feedback', arr => { let x = id ? arr.find(a => a.id === id) : null;
        if (!x) { const no = Math.max(0, ...arr.map(fbNo)) + 1; x = { id: 'FB-' + String(no).padStart(3, '0'), no, createdBy: me, createdAt: nowStamp() }; arr.push(x); }
        if (v.status === 'مكتملة' && x.status !== 'مكتملة') x.doneAt = today(); Object.assign(x, v, { updatedBy: me, updatedAt: nowStamp() }); return x.id; }, id ? `عدّل #${fbNo(f)}: ${v.status || '—'}` : `أضاف ملاحظة: ${v.text.slice(0, 50)}`)); };
    const sv = $('#sv'); if (sv) sv.onclick = () => save();
    const md = $('#mkDone'); if (md) md.onclick = () => save({ status: 'مكتملة' });
    const tk = $('[data-tk]'); if (tk) tk.onclick = () => { close(); taskModal(tk.dataset.tk); };
    const tt = $('#toT'); if (tt) tt.onclick = () => { close(); fbToTask(id); };
    const d = $('#del'); if (d) d.onclick = async () => { close(); if (await confirmBox(`تحذف الملاحظة #${fbNo(f)}؟`, 'حذف')) act(() => mutate('feedback', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف #${fbNo(f)}`), 'انحذفت'); };
  });
}
/* تحويل ملاحظة لمهمة لأحد من فريق التقنية: المهمة تنربط، والملاحظة تصير «قيد المعالجة» */
function fbToTask(id) {
  const f = (db.feedback || []).find(x => x.id === id); if (!f) return;
  const TM = (db.members || []).filter(m => m.team === 'التقني').map(m => m.name);
  const pri = { 'عالية': 'مرتفع', 'متوسطة': 'متوسط', 'منخفضة': 'منخفض' }[f.priority] || 'متوسط';
  const F = [[{ k: 'title', l: 'المهمة', req: 1 }], [{ k: 'owner', l: 'لمين', t: 'sel', o: TM, blank: false }, { k: 'priority', l: 'الأولوية', t: 'sel', o: PRIS().map(p => p.name), blank: false }, { k: 'due', l: 'الموعد', t: 'date' }]];
  modal(`<h2>${ic('tasks')} حوّل الملاحظة #${fbNo(f)} لمهمة</h2>${form(F, { title: (f.text || '').slice(0, 140), owner: TM.includes(me) ? me : TM[0], priority: pri })}<div class="acts"><button class="btn" id="sv">إنشاء المهمة</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $('#sv').onclick = async () => { const v = readForm(F); if (!v.title || !v.owner) return toast('اكتب المهمة واختر لمين', true); close();
      try {
        const sla = (priOf(v.priority) || {}).sla || 7;
        const tid = await saveTask(null, { title: v.title, owner: v.owner, priority: v.priority, due: v.due || addDays(today(), sla), status: 'لم تبدأ', team: 'التقني', kind: 'تحسين', requestedBy: me, orderType: 'ملاحظة', details: `من الملاحظة #${fbNo(f)}${f.section ? ' (' + f.section + ')' : ''}:\n${f.text || ''}${f.details ? '\n' + f.details : ''}` });
        await mutate('feedback', arr => { const x = arr.find(a => a.id === id); if (x) { x.taskId = tid; if (!x.status || x.status === 'جديدة') x.status = 'قيد المعالجة'; x.updatedBy = me; x.updatedAt = nowStamp(); } }, `#${fbNo(f)} صارت مهمة ${tid}`);
        toast(`انضافت المهمة ${tid} لـ ${v.owner}`); render();
      } catch (e) { toast(errMsg(e), true); }
    };
  });
}
