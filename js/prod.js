/* نظام فريق eazyBIM: إنتاج التسويق (مقاطع، منشورات، كاروسيلات، ملفات: من الفكرة للتسليم).
   صفحة خاصة بفريق التسويق والإدارة. البيانات في data/production.json (مصفوفة سجلات: kind = series أو clip)،
   والمعاينات في data/prod/. الحماية والحفظ من دخول النظام نفسه (بدون قفل ولا مفتاح منفصل). */
'use strict';
IC.prod = IC.prod || '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M7 7l-2-4M12 7l-2-4M17 7l-2-4"/>';
['x', 'check', 'history', 'bulb', 'trash'].forEach(k => { if (!IC[k]) IC[k] = { x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12l5 5 9-10"/>', history: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>' }[k]; });
if (typeof PH3D !== 'undefined') PH3D.prod = 13;

const PSTAT = ['مفكرة', 'محتوى بانتظار الاعتماد', 'يُصوَّر', 'يُبنى', 'معاينة', 'منسلَّم'];
const PTYPES = ['فيديو', 'كاروسيل', 'بوستر', 'منشور', 'إنفوجرافيك', 'غلاف', 'ملف'];
const PCLS = ['grey', 'amber', 'violet', '', 'teal', 'green'];
const PGROUPS = [['work', 'أفكار وقيد العمل', [0, 2, 3], 0], ['wait', 'بانتظار اعتمادي', [1, 4], 1], ['done', 'جاهز ومسلَّم', [5], 5]];
const PNEXT = { 0: ['أرسل للاعتماد', 1], 1: ['اعتمد المحتوى', 2], 2: ['انتقل للبناء', 3], 3: ['جاهز للمعاينة', 4], 4: ['اعتمد وسلّم', 5] };
const PDEF = 'my-first', PMAXV = 30e6;
const PSTG = [['content', 'المحتوى'], ['voice', 'الصوت'], ['record', 'التصوير'], ['build', 'البناء'], ['preview', 'المعاينة'], ['deliver', 'التسليم']];

/* ---------- الصلاحيات: التسويق والإدارة يشوفون، المشاهد قراءة، التقنية ما تشوف ---------- */
const prSee = () => !!me && (seeAll() || myScope() === 'التسويق');
const prLead = () => isSuper() || (isLead() && myScope() === 'التسويق');   // يعدّل ويحذف الكل ويعتمد
const prAdd = () => canEdit() && prSee();                                  // يضيف
const prOwn = x => !!x && (prLead() || (prAdd() && x.createdBy === me));   // يعدّل: القيادة للكل، والأدمن اللي أضافه بس
const prNeedLead = (from, to) => (to === 2 && from < 2) || to === 5;       // الاعتماد خطوتين: المحتوى والتسليم
const prGuard = x => { if (!prOwn(x)) throw new Error('ما عندك صلاحية تعدّل هذا العنصر'); };

/* ---------- البيانات ---------- */
const PRD = () => db.production || [];
const prClips = () => PRD().filter(x => x.kind === 'clip');
const prGet = id => PRD().find(x => x.id === id);
const prDefSer = () => ({ id: PDEF, kind: 'series', title: 'سلسلتي الأولى', desc: 'سلسلة فاضية، ابدأ بإضافة أول فكرة.', questions: [], virtual: true });
function prSers() {
  const real = PRD().filter(x => x.kind === 'series');
  return real.some(s => s.id === PDEF) || (real.length && !prClips().some(c => c.series === PDEF)) ? real : [prDefSer(), ...real];
}
const prSer = id => prSers().find(s => s.id === id) || { id, title: 'بدون سلسلة', desc: '' };
const prIdx = c => Math.max(0, PSTAT.indexOf(c.status));
const prGrp = c => PGROUPS.find(g => g[2].includes(prIdx(c))) || PGROUPS[0];
const prWait = () => prClips().filter(c => prGrp(c)[0] === 'wait').length;
const prodBadge = () => prLead() ? prWait() : 0;
const prGetP = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
function prSetP(o, p, v) {
  const k = p.split('.'); let c = o;
  for (let i = 0; i < k.length - 1; i++) { if (c[k[i]] == null) c[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {}; c = c[k[i]]; }
  const last = k[k.length - 1], old = c[last]; if (Array.isArray(c) && !(+last in c)) throw new Error('تغيّر العنصر عند شخص ثاني. حدّث الصفحة'); c[last] = v; return old;
}
function prStamp(x, what) {
  x.updatedBy = me; x.updatedAt = nowStamp();
  if (what) { x.history = x.history || []; x.history.unshift({ by: me, at: x.updatedAt, w: what }); x.history.length = Math.min(x.history.length, 40); }
}
const prNorm = x => { x.hooks = x.hooks || []; x.steps = x.steps || []; x.vo = x.vo || []; x.questions = x.questions || []; x.shots = x.shots || { have: '', missing: [] }; x.shots.missing = x.shots.missing || []; return x; };
/* كل حفظ يقرأ آخر نسخة من GitHub ويطبّق التعديل عليها (نفس معالجة تعارض الحفظ في بقية النظام) */
const prMut = (fn, msg) => mutate('production', fn, msg);
const prErr = e => toast(errMsg(e), true);

/* ---------- الصفحة ---------- */
let PQ = '', PF = '', PTAB = 'idea', PUNDO = [], PSAVED = '', PLAST = '';
function pProd() {
  if (!prSee()) return `<div class="empty">ما عندك صلاحية لهالصفحة</div>`;
  if (q.c) return prClipPage(q.c);
  if (q.s) return prSerPage(q.s);
  return q.v === 'series' ? prSerIdx() : prHome();
}
pProd.bind = () => { prBind(); };
const prTabs = on => `<div class="tabs prod-top"><button data-go="prod" class="${on === 'home' ? 'on' : ''}">اللوحة<span class="c">${prClips().length}</span></button><button data-go="prod?v=series" class="${on === 'series' ? 'on' : ''}">السلاسل<span class="c">${prSers().length}</span></button></div>`;
const prAddBtn = () => prAdd() ? `<button class="btn big" id="pradd">${ic('plus')} إضافة</button>` : '';

function prHome() {
  const all = prClips();
  return `${ph('prod', 'إنتاج التسويق', 'أفكار ومقاطع ومنشورات من الفكرة للتسليم، كل شي في مكان واحد', prAddBtn())}${prTabs('home')}
  ${!all.length ? `<div class="card prod-empty"><div class="pe-ic">${img3d(13)}</div><h2>ابدأ بإضافة أول فكرة</h2><p>فيديو، كاروسيل، بوستر، منشور أو ملف: اكتب عنوانه بس، والباقي (الهوك والسكربت والكابشن والمعاينة) تكمّله من صفحته.</p>${prAdd() ? `<button class="btn big" id="pradd2">${ic('plus')} إضافة</button>` : '<div class="hint">الإضافة لفريق التسويق والإدارة.</div>'}</div>`
    : `<div class="prod-bar"><div class="search2">${ic('search')}<input id="prq" type="search" placeholder="ابحث في العنوان والهدف والسكربت…" value="${esc(PQ)}" autocomplete="off"></div>
      <select id="prf" title="تصفية">${prFilterOpts()}</select><span class="hint" id="prcount"></span></div><div class="prod-b3" id="prboard"></div>`}`;
}
function prFilterOpts() {
  const mine = PRD().some(x => x.createdBy === me);
  return `<option value="">كل شي</option>${mine ? `<option value="m:" ${PF === 'm:' ? 'selected' : ''}>اللي أضفته أنا</option>` : ''}<optgroup label="النوع">${PTYPES.map(t => `<option value="t:${esc(t)}" ${PF === 't:' + t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup><optgroup label="السلسلة">${prSers().map(s => `<option value="s:${esc(s.id)}" ${PF === 's:' + s.id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</optgroup>`;
}
const prText = c => [c.title, c.goal, c.caption, c.coverTitle, c.firstFrame, ...(c.hooks || []).map(h => h.line), ...(c.vo || []).map(v => v.text), ...(c.steps || []).map(s => s.screen)].join(' ').toLowerCase();
function prFiltered() {
  const [k, v] = [PF.slice(0, 1), PF.slice(2)], s = PQ.trim().toLowerCase();
  return prClips().filter(c => (!PF || (k === 't' ? (c.type || 'فيديو') === v : k === 's' ? c.series === v : c.createdBy === me)) && (!s || prText(c).includes(s)));
}
function prCard(c) {
  const sr = prSer(c.series), pv = c.preview || {}, th = pv.tpath || (pv.kind === 'image' ? pv.path : '');
  return `<a class="prod-card" href="#/prod?c=${esc(c.id)}" data-id="${esc(c.id)}" ${prOwn(c) ? 'draggable="true"' : ''}>
    <div class="pc-cv ${th ? 'has' : ''}" ${th ? `data-pth="${esc(th)}"` : ''}>${th ? '' : `<div class="pc-t">${esc(c.coverTitle || c.title)}</div>`}<span class="pc-ty">${esc(c.type || 'فيديو')}</span></div>
    <div class="pc-b"><div class="pc-h"><span class="pill stp ${PCLS[prIdx(c)]}">${esc(c.status)}</span>${c.createdBy === me ? '<span class="pill grey">أضفته أنا</span>' : ''}</div>
    <h3>${esc(c.title)}</h3>${c.goal ? `<p>${esc(c.goal)}</p>` : ''}
    <div class="pc-f"><span>${esc(sr.title)}</span><span>${esc(nice((c.updatedAt || c.createdAt || '').slice(0, 10)))}</span></div></div></a>`;
}
function prDrawBoard() {
  const b = $('#prboard'); if (!b) return; const L = prFiltered();
  b.innerHTML = PGROUPS.map(g => { const A = L.filter(c => prGrp(c) === g); return `<div class="prod-col" data-grp="${g[0]}"><div class="prod-ch"><b>${g[1]}</b><span class="c">${A.length}</span></div><div class="prod-cl">${A.map(prCard).join('') || `<div class="prod-none">${g[0] === 'wait' ? 'ما فيه شي ينتظر الاعتماد' : g[0] === 'done' ? 'ما فيه شي مسلَّم بعد' : 'ما فيه شي'}</div>`}</div></div>`; }).join('');
  const n = $('#prcount'); if (n) n.textContent = (PQ || PF) ? `${L.length} من ${prClips().length}` : '';
  $$('[data-pth]', b).forEach(e => mediaURL(e.dataset.pth).then(u => { e.style.backgroundImage = `url('${u}')`; }).catch(() => { }));
  /* السحب بين الأعمدة */
  $$('.prod-card[draggable]', b).forEach(a => { a.ondragstart = ev => { ev.dataTransfer.setData('text/plain', a.dataset.id); ev.dataTransfer.effectAllowed = 'move'; a.classList.add('drag'); }; a.ondragend = () => a.classList.remove('drag'); });
  $$('.prod-col', b).forEach(col => {
    col.ondragover = ev => { ev.preventDefault(); col.classList.add('over'); }; col.ondragleave = () => col.classList.remove('over');
    col.ondrop = async ev => { ev.preventDefault(); col.classList.remove('over'); const c = prGet(ev.dataTransfer.getData('text/plain')), g = PGROUPS.find(x => x[0] === col.dataset.grp); if (!c || prGrp(c) === g) return; await prMove(c.id, g[3]); };
  });
}
function prBind() {
  const a = $('#pradd'); if (a) a.onclick = () => prForm(); const a2 = $('#pradd2'); if (a2) a2.onclick = () => prForm();
  const qi = $('#prq'); if (qi) qi.oninput = () => { PQ = qi.value; prDrawBoard(); };
  const f = $('#prf'); if (f) f.onchange = () => { PF = f.value; prDrawBoard(); };
  prDrawBoard();
  if (q.c) prBindClip(); if (q.s) prBindSer(); if (q.v === 'series') prBindSerIdx();
}

/* ---------- السلاسل ---------- */
const prProg = id => { const A = prClips().filter(c => c.series === id); return A.length ? Math.round(A.filter(c => prIdx(c) === 5).length * 100 / A.length) : 0; };
function prSerIdx() {
  return `${ph('prod', 'سلاسل الإنتاج', 'اجمع الأفكار المترابطة في سلسلة وتابع تقدّمها', prAdd() ? `<button class="btn" id="prsernew">${ic('plus')} سلسلة جديدة</button>` : '')}${prTabs('series')}
  <div class="prod-sg">${prSers().map(s => { const n = prClips().filter(c => c.series === s.id).length, p = prProg(s.id); return `<a class="card prod-sc" href="#/prod?s=${esc(s.id)}"><h3>${esc(s.title)}</h3><p>${esc(s.desc || '')}</p><div class="pbar"><i style="width:${p}%"></i></div><small>${n} عنصر · مسلَّم <bdi>${p}%</bdi></small></a>`; }).join('')}</div>`;
}
function prBindSerIdx() { const b = $('#prsernew'); if (b) b.onclick = () => prSerForm(); }
function prSerPage(id) {
  const s = prSers().find(x => x.id === id); if (!s) return `${ph('prod', 'السلسلة غير موجودة', '')}<div class="empty"><a data-go="prod?v=series">← السلاسل</a></div>`;
  const real = PRD().find(x => x.id === id), can = prLead() || (real && prOwn(real)) || (s.virtual && prLead()), A = prClips().filter(c => c.series === id).sort((a, b) => (a.num || 99) - (b.num || 99));
  return `<div class="prod-crumb"><a data-go="prod?v=series">→ السلاسل</a></div>
  <div class="card prod-sh">${prPE('ser.title', s.title, 'اسم السلسلة', { one: 1, cls: 'h1', can, id })}${prPE('ser.desc', s.desc || '', 'وصف السلسلة', { can, id })}
  <div class="acts">${prAdd() ? `<button class="btn" id="praddser">${ic('plus', 'sm')} عنصر في هالسلسلة</button>` : ''}${prLead() && !A.length && !s.virtual ? `<button class="btn danger sm" id="prserdel">حذف السلسلة</button>` : ''}</div></div>
  <div class="card"><div class="ch">العناصر (${A.length})</div>${A.length ? `<table class="tbl prod-tbl"><tbody>${A.map(c => `<tr class="rw" data-go="prod?c=${esc(c.id)}"><td><b>${esc(c.title)}</b><div class="muted">${esc(c.goal || '')}</div></td><td>${esc(c.type || 'فيديو')}</td><td><span class="pill stp ${PCLS[prIdx(c)]}">${esc(c.status)}</span></td></tr>`).join('')}</tbody></table>` : '<div class="empty">ما فيه عناصر بعد</div>'}</div>
  <div class="card" style="margin-top:16px"><div class="ch">أسئلة مفتوحة على السلسلة</div>${prList('ser.questions', s.questions || [], can, { id, ph: 'سؤال…', add: 'سؤال' })}</div>`;
}
function prBindSer() {
  const a = $('#praddser'); if (a) a.onclick = () => prForm(q.s);
  const d = $('#prserdel'); if (d) d.onclick = async () => { if (!await confirmBox('تحذف هالسلسلة الفاضية؟', 'حذف')) return; try { await prMut(arr => { const i = arr.findIndex(x => x.id === q.s); if (i >= 0) { prGuardS(arr[i]); arr.splice(i, 1); } }, `حذف سلسلة`); toast('انحذفت'); go('prod', { v: 'series' }); } catch (e) { prErr(e); } };
  prBindEdit();
}
const prGuardS = x => { if (!(prLead() || prOwn(x))) throw new Error('ما عندك صلاحية'); };

/* ---------- التحرير المباشر: كل نص يتضغط عليه ويتعدّل ---------- */
const PCE = (() => { try { const d = document.createElement('div'); d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only' ? 'plaintext-only' : 'true'; } catch { return 'true'; } })();
/* path يبدأ بـ ser. لحقول السلسلة، وغير كذا لحقول المقطع */
function prPE(path, val, ph, o = {}) {
  const can = o.can !== undefined ? o.can : prOwn(prGet(q.c));
  return `<${o.tag || 'div'} class="pe ${o.cls || ''}${o.one ? ' one' : ''}${can ? '' : ' ro'}" data-pe="${esc(path)}" ${o.id ? `data-rid="${esc(o.id)}"` : ''} ${o.one ? 'data-one="1"' : ''} data-ph="${esc(ph)}" ${can ? `contenteditable="${PCE}"` : ''} spellcheck="false">${esc(val || '')}</${o.tag || 'div'}>`;
}
function prList(path, arr, can, o = {}) {
  return `<div class="prod-list">${arr.map((v, i) => `<div class="pl-row">${prPE(`${path}.${i}`, v, o.ph || '', { can, id: o.id })}${can ? `<button class="pl-x" data-ldel="${esc(path)}|${i}" ${o.id ? `data-rid="${esc(o.id)}"` : ''} title="حذف">${ic('x', 'sm')}</button>` : ''}</div>`).join('')}${can ? `<button class="btn ghost sm" data-ladd="${esc(path)}" data-tpl="s" ${o.id ? `data-rid="${esc(o.id)}"` : ''}>${ic('plus', 'sm')} ${esc(o.add || 'إضافة')}</button>` : ''}</div>`;
}
const prTpl = { s: () => '', hooks: n => ({ n, type: '', line: '', screen: '', frame: '' }), steps: () => ({ time: '', screen: '', para: '' }), vo: n => ({ label: String.fromCharCode(64 + Math.min(26, n)), text: '' }) };
function prSync(t) { PSAVED = t; const e = $('#prsync'); if (e) { e.textContent = t; e.className = 'prsync ' + (t.startsWith('✓') ? 'prs-ok' : t.startsWith('…') ? 'prs-busy' : 'prs-err'); } }
const prLabel = p => ({ title: 'العنوان', goal: 'الهدف', firstFrame: 'أول فريم', stateNote: 'ملاحظة الحالة', coverTitle: 'عنوان الغلاف', caption: 'الكابشن', voNote: 'ملاحظة التعليق', duration: 'المدة', ratio: 'النسبة', 'ser.title': 'اسم السلسلة', 'ser.desc': 'وصف السلسلة' }[p] || (/^hooks/.test(p) ? 'الهوك' : /^steps/.test(p) ? 'خطوة' : /^vo/.test(p) ? 'التعليق' : /^shots/.test(p) ? 'اللقطات' : /questions/.test(p) ? 'سؤال' : 'نص'));
/* التعديل: يقرأ آخر نسخة ويطبّق الحقل بس (ما نكتب فوق شغل غيرنا) */
async function prEdit(id, path, val, o = {}) {
  let old; prSync('… يحفظ'); const label = prLabel(path);
  try {
    await prMut(arr => {
      const ser = path.startsWith('ser.'); let x = arr.find(a => a.id === id);
      if (!x && ser && id === PDEF) { x = { id: PDEF, kind: 'series', title: 'سلسلتي الأولى', desc: '', questions: [], createdBy: me, createdAt: nowStamp() }; arr.push(x); }
      if (!x) throw new Error('العنصر انحذف عند شخص ثاني');
      ser ? prGuardS(x) : prGuard(x); if (!ser) prNorm(x);
      old = prSetP(x, ser ? path.slice(4) : path, val); prStamp(x, o.hist === false ? '' : `عدّل ${label}`);
    }, `عدّل ${label}`);
    if (!o.undo) { PUNDO.push({ id, path, old: old === undefined ? '' : old, label }); if (PUNDO.length > 30) PUNDO.shift(); }
    prSync('✓ انحفظ'); prUndoBtn(); track('إنتاج التسويق: عدّل ' + label);
    return true;
  } catch (e) { console.error('prEdit', path, e); prSync('✗ ما انحفظ'); prErr(e); return false; }
}
function prUndoBtn() { const b = $('#prundo'); if (b) b.hidden = !PUNDO.length; }
async function prUndo() {
  const u = PUNDO.pop(); if (!u) return;
  if (await prEdit(u.id, u.path, u.old, { undo: 1 })) { render.keep = true; render(); toast('رجّعنا «' + u.label + '»'); } prUndoBtn();
}
async function prListOp(id, path, op, i, tpl) {
  prSync('… يحفظ'); const ser = path.startsWith('ser.');
  try {
    await prMut(arr => {
      let x = arr.find(a => a.id === id);
      if (!x && ser && id === PDEF) { x = { id: PDEF, kind: 'series', title: 'سلسلتي الأولى', desc: '', questions: [], createdBy: me, createdAt: nowStamp() }; arr.push(x); }
      if (!x) throw new Error('العنصر انحذف عند شخص ثاني'); ser ? prGuardS(x) : prGuard(x); if (!ser) prNorm(x); ser && (x.questions = x.questions || []);
      const p = ser ? path.slice(4) : path; let L = prGetP(x, p); if (!Array.isArray(L)) { prSetP(x, p, []); L = prGetP(x, p); }
      if (op === 'add') L.push(prTpl[tpl] ? prTpl[tpl](L.length + 1) : ''); else L.splice(i, 1);
      prStamp(x, `${op === 'add' ? 'أضاف' : 'حذف'} ${prLabel(path)}`);
    }, `${op === 'add' ? 'أضاف' : 'حذف'} ${prLabel(path)}`);
    prSync('✓ انحفظ'); render.keep = true; render();
  } catch (e) { prSync('✗ ما انحفظ'); prErr(e); }
}
function prBindEdit() {
  const root = $('.page'); if (!root) return;
  const rid = el => el.dataset.rid || q.c || q.s;
  $$('.pe[contenteditable]', root).forEach(el => {
    el.onkeydown = e => { if (e.key === 'Enter' && el.dataset.one) { e.preventDefault(); el.blur(); } if (e.key === 'Escape') { el.textContent = prCur(el); el.blur(); } };
    el.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); };
    el.onblur = async () => {
      if (!el.isConnected || !prRec(el)) return;   // الصفحة تبدّلت أو العنصر انحذف: ما نحفظ شي
      let v = el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); if (el.dataset.one) v = v.replace(/\s*\n\s*/g, ' ');
      const cur = prCur(el); if (v === cur) { if (!v) el.textContent = ''; return; }
      if (!v && /^(title|ser\.title)$/.test(el.dataset.pe)) { el.textContent = cur; return toast('العنوان ما ينترك فاضي', true); }
      el.textContent = v; if (await prEdit(rid(el), el.dataset.pe, v)) setTimeout(prFlush, 500);
    };
  });
  $$('[data-ladd]', root).forEach(b => b.onclick = () => prListOp(rid(b), b.dataset.ladd, 'add', 0, b.dataset.tpl));
  $$('[data-ldel]', root).forEach(b => b.onclick = () => { const [p, i] = b.dataset.ldel.split('|'); prListOp(rid(b), p, 'del', +i); });
  const u = $('#prundo'); if (u) { u.onclick = prUndo; u.hidden = !PUNDO.length; }
}
const prRec = el => prGet(rid2(el)) || (el.dataset.pe.startsWith('ser.') ? prSers().find(s => s.id === rid2(el)) : null);
function prCur(el) {
  const p = el.dataset.pe, rec = prRec(el); if (!rec) return '';
  const v = prGetP(rec, p.startsWith('ser.') ? p.slice(4) : p); return v == null ? '' : String(v);
}
const rid2 = el => el.dataset.rid || q.c || q.s;
/* لو وصل تحديث من فريقنا وأنت تكتب: نأجّله لين تخلص، وبعدها نعرضه */
function prFlush() { if (refresh.dirty && $('#modal').hidden && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.pe'))) { refresh.dirty = false; render.keep = true; render(); } }

/* ---------- صفحة المقطع ---------- */
function prStages(c) {
  const i = prIdx(c), o = {}; PSTG.forEach(([k]) => o[k] = 'todo');
  if (i === 0) o.content = 'active'; else if (i === 1) o.content = 'wait'; else { o.content = 'done'; if (i === 2) { o.voice = o.record = 'active'; } else { o.voice = o.record = 'done'; if (i === 3) o.build = 'active'; else { o.build = 'done'; if (i === 4) o.preview = 'active'; else o.preview = o.deliver = 'done'; } } }
  return o;
}
function prPreview(c) {
  const p = c.preview;
  if (!p) return `<div class="prod-ph0">${img3d(13)}<span>ما فيه معاينة بعد${prOwn(c) ? '، اضغط «تغيير المعاينة»' : ''}</span></div>`;
  if (p.kind === 'image') return `<img class="prod-img" data-pimg="${esc(p.path)}" alt="" style="min-height:220px">`;
  if (p.kind === 'file') return `<div class="prod-vplay" ${p.tpath ? `data-pth="${esc(p.tpath)}"` : ''}><button type="button" class="pb" data-play="${esc(p.path)}">▶ تشغيل <small>${(p.size / 1e6).toFixed(1)} م.ب</small></button></div>`;
  if (p.kind === 'yt') return `<iframe class="prod-if" src="https://www.youtube-nocookie.com/embed/${esc(p.id)}" title="فيديو" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  if (p.kind === 'drive') return `<iframe class="prod-if" src="https://drive.google.com/file/d/${esc(p.id)}/preview" title="فيديو" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  if (p.kind === 'mp4') return `<video class="prod-vid" controls preload="metadata" playsinline src="${esc(p.url)}"></video>`;
  return `<div class="prod-vplay"><a class="pb" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">افتح الرابط ↗</a></div>`;
}
function prClipPage(id) {
  const c = prGet(id); if (!c) return `${ph('prod', 'العنصر غير موجود', '')}<div class="empty"><a data-go="prod">← إنتاج التسويق</a></div>`;
  prNorm(c); if (PLAST !== id) { PLAST = id; PTAB = 'idea'; PUNDO = []; PSAVED = ''; }
  const can = prOwn(c), i = prIdx(c), sr = prSer(c.series), n = PNEXT[i], st = prStages(c);
  const needLead = n && prNeedLead(i, n[1]);
  const act = n ? (needLead && !prLead() ? `<span class="pill amber">بانتظار اعتماد المدير</span>` : can ? `<button class="btn okb big" id="prok" data-to="${n[1]}">${n[0]} ${ic('check', 'sm')}</button>` : '') : `<span class="pill green">مسلَّم</span>`;
  const tabs = [['idea', 'الفكرة'], ['script', 'السكربت'], ['pub', 'النشر'], ['shots', 'اللقطات والأسئلة']];
  const hist = (c.history || []).slice(0, 15);
  return `<div class="prod-crumb"><a data-go="prod">→ إنتاج التسويق</a> / <a data-go="prod?s=${esc(sr.id)}">${esc(sr.title)}</a></div>
  <div class="card prod-ch1"><div class="prod-h">${prPE('title', c.title, 'عنوان العنصر', { one: 1, cls: 'h1', can })}
    <div class="prod-meta"><span class="pill stp ${PCLS[i]}">${esc(c.status)}</span>${can ? `<select id="prty" title="النوع">${opts(PTYPES, c.type || 'فيديو', false)}</select>` : `<span class="pill grey">${esc(c.type || 'فيديو')}</span>`}
      <span class="mt">المدة ${prPE('duration', c.duration, '—', { one: 1, cls: 'inl', can })}</span><span class="mt">النسبة ${prPE('ratio', c.ratio, '—', { one: 1, cls: 'inl', can })}</span>
      <span class="sp"></span><span class="prsync ${PSAVED.startsWith('✓') ? 'prs-ok' : ''}" id="prsync">${esc(PSAVED)}</span><button class="btn ghost sm" id="prundo" hidden>${ic('history', 'sm')} تراجع</button></div></div>
    <div class="prod-pipe">${PSTG.map(([k, l]) => `<span class="pp ${st[k]}">${l}</span>`).join('')}</div>
    <div class="acts">${act}${can ? `<details class="prod-more"><summary class="btn ghost">المزيد</summary><div class="pm"><label>الحالة<select id="prst">${opts(PSTAT.filter((s, k) => prLead() || !prNeedLead(i, k) || k === i), c.status, false)}</select></label><label>السلسلة<select id="prser">${opts(prSers().map(s => [s.id, s.title]), c.series, false)}</select></label>${prLead() ? '<button class="btn danger sm" id="prdel">حذف العنصر</button>' : ''}</div></details>` : ''}</div></div>
  <div class="card prod-pv"><div class="prod-pvb" id="prpv">${prPreview(c)}</div>${can ? `<div class="acts"><button class="btn soft sm" id="prpvch">${ic('edit', 'sm')} تغيير المعاينة</button></div>` : ''}</div>
  <div class="card"><div class="tabs">${tabs.map(([k, l]) => `<button data-ptab="${k}" class="${PTAB === k ? 'on' : ''}">${l}</button>`).join('')}</div>${prTab(c, can)}</div>
  <details class="card prod-hist"><summary>${ic('history', 'sm')} سجل الحركات (${(c.history || []).length})</summary>${hist.length ? hist.map(h => `<div class="hr"><b>${esc(h.by)}</b> ${esc(h.w)} <span class="muted">${esc(stamp(h.at))}</span></div>`).join('') : '<div class="muted">ما فيه حركات</div>'}<div class="hist">أضافه ${esc(c.createdBy || '')} ${esc(stamp(c.createdAt))}</div></details>`;
}
function prTab(c, can) {
  const L = (t, body) => `<div class="prod-sec"><h4>${t}</h4>${body}</div>`;
  if (PTAB === 'idea') return L('الهدف', prPE('goal', c.goal, 'وش الهدف من العنصر في جملة؟', { can })) + L('أول فريم', prPE('firstFrame', c.firstFrame, 'وصف أول فريم أو أول ما يظهر', { can })) + L('ملاحظة الحالة', prPE('stateNote', c.stateNote, 'وين وصلنا الحين؟', { can }))
    + L(`الهوكات المقترحة`, `<div class="prod-hooks">${c.hooks.map((h, k) => `<div class="hk ${c.hookPick === h.n ? 'pick' : ''}"><div class="hh"><b>مقترح ${esc(h.n ?? k + 1)}</b>${prPE(`hooks.${k}.type`, h.type, 'نوعه (سؤال، رقم…)', { one: 1, cls: 'inl', can })}<span class="sp"></span>${c.hookPick === h.n ? '<span class="pill green">المعتمد</span>' : can ? `<button class="btn ghost sm" data-pick="${esc(h.n ?? k + 1)}">اعتمد هذا الهوك</button>` : ''}${can ? `<button class="pl-x" data-ldel="hooks|${k}">${ic('x', 'sm')}</button>` : ''}</div>
      <label>الجملة المنطوقة</label>${prPE(`hooks.${k}.line`, h.line, 'الجملة اللي تنقال', { can })}<label>على الشاشة</label>${prPE(`hooks.${k}.screen`, h.screen, 'النص على الشاشة', { can })}<label>أول فريم</label>${prPE(`hooks.${k}.frame`, h.frame, 'وصف الفريم', { can })}</div>`).join('')}${can ? `<button class="btn ghost sm" data-ladd="hooks" data-tpl="hooks">${ic('plus', 'sm')} هوك جديد</button>` : ''}${!c.hooks.length && !can ? '<div class="muted">ما فيه هوكات</div>' : ''}</div>`);
  if (PTAB === 'script') return L('الخطوات بالثواني', `<div class="prod-steps"><div class="ps ph"><span>الوقت</span><span>على الشاشة</span><span>الفقرة</span><span></span></div>${c.steps.map((s, k) => `<div class="ps"><span>${prPE(`steps.${k}.time`, s.time, '0–7', { one: 1, can })}</span><span>${prPE(`steps.${k}.screen`, s.screen, 'وش يظهر؟', { can })}</span><span>${prPE(`steps.${k}.para`, s.para, 'A', { one: 1, can })}</span><span>${can ? `<button class="pl-x" data-ldel="steps|${k}">${ic('x', 'sm')}</button>` : ''}</span></div>`).join('')}${can ? `<button class="btn ghost sm" data-ladd="steps" data-tpl="steps">${ic('plus', 'sm')} خطوة</button>` : ''}</div>`)
    + L('التعليق (مشكّل)', `${c.vo.map((v, k) => `<div class="vo"><div class="vh">${prPE(`vo.${k}.label`, v.label, 'A', { one: 1, cls: 'inl', can })}${can ? `<button class="pl-x" data-ldel="vo|${k}">${ic('x', 'sm')}</button>` : ''}</div>${prPE(`vo.${k}.text`, v.text, 'نص الفقرة مشكّل', { cls: 'vtext', can })}</div>`).join('')}${can ? `<button class="btn ghost sm" data-ladd="vo" data-tpl="vo">${ic('plus', 'sm')} فقرة</button>` : ''}`) + L('ملاحظة التعليق', prPE('voNote', c.voNote, 'ملاحظات للمعلّق', { can }));
  if (PTAB === 'pub') return L('عنوان الغلاف', prPE('coverTitle', c.coverTitle, 'العنوان على الغلاف', { can })) + L('الكابشن', prPE('caption', c.caption, 'نص الكابشن مع الهاشتاقات', { can }));
  return L('اللقطات الموجودة', prPE('shots.have', c.shots.have, 'وش عندنا من لقطات؟', { can })) + L('اللقطات الناقصة', prList('shots.missing', c.shots.missing, can, { ph: 'لقطة ناقصة…', add: 'لقطة' })) + L('أسئلة مفتوحة', prList('questions', c.questions, can, { ph: 'سؤال…', add: 'سؤال' }));
}
function prBindClip() {
  const c = prGet(q.c); if (!c) return; prBindEdit();
  $$('[data-ptab]').forEach(b => b.onclick = () => { PTAB = b.dataset.ptab; render.keep = true; render(); });
  $$('[data-pick]').forEach(b => b.onclick = async () => { const n = isNaN(+b.dataset.pick) ? b.dataset.pick : +b.dataset.pick; if (await prEdit(c.id, 'hookPick', n)) { render.keep = true; render(); } });
  const ok = $('#prok'); if (ok) ok.onclick = () => prMove(c.id, +ok.dataset.to);
  const st = $('#prst'); if (st) st.onchange = () => prMove(c.id, PSTAT.indexOf(st.value));
  const ty = $('#prty'); if (ty) ty.onchange = async () => { if (await prEdit(c.id, 'type', ty.value)) { render.keep = true; render(); } };
  const se = $('#prser'); if (se) se.onchange = async () => { if (await prEdit(c.id, 'series', se.value)) { render.keep = true; render(); } };
  const pv = $('#prpvch'); if (pv) pv.onclick = () => prPrevForm(c.id);
  const dl = $('#prdel'); if (dl) dl.onclick = async () => {
    if (!await confirmBox(`تحذف «${esc(c.title)}» نهائيًا؟`, 'حذف')) return;
    try { await prMut(arr => { const i = arr.findIndex(x => x.id === c.id); if (i < 0) return; if (!prLead()) throw new Error('الحذف للمدير وسوبر أدمن التسويق'); arr.splice(i, 1); }, `حذف ${c.id}`); prDrop(c.preview); track('إنتاج التسويق: حذف ' + c.title); toast('انحذف'); go('prod'); } catch (e) { prErr(e); }
  };
  prMedia();
}
/* الصور والفيديو من المستودع الخاص (تنقرى بمفتاح الدخول وتنعرض من الذاكرة) */
function prMedia() {
  $$('[data-pimg]').forEach(i => mediaURL(i.dataset.pimg).then(u => i.src = u).catch(() => { i.alt = 'تعذّر تحميل الصورة'; }));
  $$('.prod-vplay[data-pth]').forEach(e => mediaURL(e.dataset.pth).then(u => { e.style.backgroundImage = `url('${u}')`; }).catch(() => { }));
  $$('[data-play]').forEach(b => b.onclick = async () => {
    b.disabled = true; b.textContent = '… يحمّل الفيديو';
    try { const u = await mediaURL(b.dataset.play), p = b.closest('.prod-vplay'); p.outerHTML = `<video class="prod-vid" controls autoplay playsinline src="${u}"></video>`; }
    catch (e) { b.disabled = false; b.textContent = '▶ تشغيل'; prErr(e); }
  });
}
/* نقل الحالة: الاعتماد (المحتوى والتسليم) للقيادة بس */
async function prMove(id, to) {
  try {
    let from; const c0 = prGet(id);
    await prMut(arr => {
      const x = arr.find(a => a.id === id); if (!x) throw new Error('العنصر انحذف'); prGuard(x); from = prIdx(x);
      if (to === from) return; if (prNeedLead(from, to) && !prLead()) throw new Error('هالاعتماد للمدير أو سوبر أدمن التسويق');
      x.status = PSTAT[to]; prStamp(x, `نقل من «${PSTAT[from]}» إلى «${PSTAT[to]}»`);
    }, `نقل ${id} إلى ${PSTAT[to]}`);
    if (to !== from) { track(`إنتاج التسويق: ${c0 ? c0.title : id} ← ${PSTAT[to]}`); toast(`صار «${PSTAT[to]}»`); }
    render.keep = true; render();
  } catch (e) { prErr(e); render.keep = true; render(); }
}

/* ---------- الإضافة ---------- */
function prForm(ser) {
  if (!prAdd()) return toast('الإضافة لفريق التسويق والإدارة', true);
  const sers = prSers(), def = ser || (PF.startsWith('s:') ? PF.slice(2) : sers[0].id);
  modal(`<h2>${ic('plus')} إضافة</h2>
    <div class="field"><label class="l">العنوان <span class="req">*</span></label><input id="f_title" placeholder="مثلًا: المالك: حساب ومشروع" maxlength="140"></div>
    <div class="g2"><div class="field"><label class="l">النوع</label><select id="f_type">${opts(PTYPES, 'فيديو', false)}</select></div>
    <div class="field"><label class="l">السلسلة</label><select id="f_ser">${opts(sers.map(s => [s.id, s.title]), def, false)}<option value="__new">＋ سلسلة جديدة…</option></select></div></div>
    <div class="field" id="w_newser" hidden><label class="l">اسم السلسلة الجديدة</label><input id="f_newser" maxlength="80"></div>
    <details class="prod-opt"><summary>خيارات أكثر</summary><div class="field"><label class="l">الهدف في جملة</label><textarea id="f_goal" style="min-height:60px"></textarea></div><div class="g2"><div class="field"><label class="l">المدة</label><input id="f_dur" placeholder="2:00"></div><div class="field"><label class="l">النسبة</label><input id="f_ratio" placeholder="9:16"></div></div></details>
    <div class="acts"><button class="btn" id="prsave">${ic('check', 'sm')} أضف</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; const se = $('#f_ser'); se.onchange = () => { $('#w_newser').hidden = se.value !== '__new'; if (se.value === '__new') $('#f_newser').focus(); };
    $('#f_title').onkeydown = e => { if (e.key === 'Enter') $('#prsave').click(); };
    $('#prsave').onclick = async () => {
      const title = $('#f_title').value.replace(/\s+/g, ' ').trim(); if (!title) { $('#f_title').focus(); return toast('اكتب العنوان أول', true); }
      let sv = se.value, newName = ''; if (sv === '__new') { newName = $('#f_newser').value.replace(/\s+/g, ' ').trim(); if (!newName) { $('#f_newser').focus(); return toast('اكتب اسم السلسلة', true); } }
      const b = $('#prsave'); b.disabled = true; let nid = '';
      try {
        await prMut(arr => {
          if (!prAdd()) throw new Error('الإضافة لفريق التسويق والإدارة');
          if (newName) { sv = nextId(arr, 'S'); arr.push({ id: sv, kind: 'series', title: newName, desc: '', questions: [], createdBy: me, createdAt: nowStamp() }); }
          const nums = arr.filter(x => x.kind === 'clip' && x.series === sv).map(x => x.num || 0);
          nid = nextId(arr, 'P'); const now = nowStamp();
          arr.push(prNorm({ id: nid, kind: 'clip', series: sv, num: Math.max(0, ...nums) + 1, title, type: $('#f_type').value, goal: $('#f_goal').value.trim(), duration: $('#f_dur').value.trim(), ratio: $('#f_ratio').value.trim(), status: PSTAT[0], createdBy: me, createdAt: now, updatedBy: me, updatedAt: now, history: [{ by: me, at: now, w: 'أضاف العنصر' }] }));
        }, `أضاف إنتاج: ${title}`);
        track('إنتاج التسويق: أضاف ' + title); close(); toast('انضاف ✓'); go('prod', { c: nid });
      } catch (e) { b.disabled = false; prErr(e); }
    };
  });
}
function prSerForm() {
  modal(`<h2>${ic('plus')} سلسلة جديدة</h2><div class="field"><label class="l">الاسم <span class="req">*</span></label><input id="f_t" maxlength="80"></div><div class="field"><label class="l">وصف قصير</label><textarea id="f_d" style="min-height:60px"></textarea></div><div class="acts"><button class="btn" id="ok">أضف</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; $('#ok').onclick = async () => {
      const t = $('#f_t').value.trim(); if (!t) return toast('اكتب الاسم', true); let nid = '';
      try { await prMut(arr => { if (!prAdd()) throw new Error('الإضافة لفريق التسويق والإدارة'); nid = nextId(arr, 'S'); arr.push({ id: nid, kind: 'series', title: t, desc: $('#f_d').value.trim(), questions: [], createdBy: me, createdAt: nowStamp(), updatedBy: me, updatedAt: nowStamp() }); }, `أضاف سلسلة: ${t}`); close(); go('prod', { s: nid }); } catch (e) { prErr(e); }
    };
  });
}

/* ---------- المعاينة: صورة، فيديو (ملف لين 30 م.ب)، أو رابط ---------- */
const prYt = u => { const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : ''; };
const prDrive = u => { const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/); return m ? m[1] : ''; };
function prParse(u) {
  u = String(u || '').trim(); if (!/^https?:\/\//i.test(u)) return null;
  const y = prYt(u); if (y) return { kind: 'yt', id: y, url: u }; const d = prDrive(u); if (d) return { kind: 'drive', id: d, url: u };
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u)) return { kind: 'mp4', url: u }; return { kind: 'link', url: u };
}
async function prPut(path, blob, msg) {
  if (DEMO) return putMedia(path, blob);
  const buf = new Uint8Array(await blob.arrayBuffer());
  if (buf.length > 20 * 1048576) await store.putBig(path, buf, `${me}: ${msg}`); else await store.put(path, buf, undefined, `${me}: ${msg}`);
}
async function prDrop(p) {   // نشيل ملفات معاينة قديمة (لو فشل ما يضر)
  if (!p || DEMO) return; for (const path of [p.path, p.tpath].filter(Boolean)) { try { const m = await GH.meta(path); if (m && m.sha) await GH.del(path, m.sha, `${me}: شال معاينة قديمة`); } catch { } }
}
function prPoster(file) {
  return new Promise(res => {
    const v = document.createElement('video'), u = URL.createObjectURL(file), done = r => { URL.revokeObjectURL(u); res(r); }; v.muted = true; v.preload = 'auto'; v.src = u; setTimeout(() => done(null), 6000);
    v.onerror = () => done(null); v.onloadeddata = () => { v.currentTime = Math.min(0.6, (v.duration || 1) / 3); };
    v.onseeked = () => { try { const k = Math.min(1, 420 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => done(b), 'image/jpeg', .72); } catch { done(null); } };
  });
}
function prPrevForm(id) {
  const c = prGet(id); if (!c || !prOwn(c)) return; let kind = 'img';
  const body = () => kind === 'img' ? `<div class="field"><label class="l">اختر صورة (JPG أو PNG)</label><input type="file" id="pvf" accept="image/*"><div class="hint">تنصغّر تلقائيًا وتنحفظ مشفّرة في مستودع النظام الخاص.</div></div>`
    : kind === 'vid' ? `<div class="field"><label class="l">اختر ملف فيديو (لين 30 م.ب)</label><input type="file" id="pvf" accept="video/*"><div class="hint">فوق 30 م.ب؟ ارفعه على يوتيوب أو درايف والصق الرابط.</div></div>`
      : `<div class="field"><label class="l">رابط الفيديو أو الصفحة</label><input id="pvu" placeholder="https://…" dir="ltr"><div class="hint">يوتيوب وجوجل درايف ورابط mp4 يتشغّلون داخل الصفحة، وغيرها يفتح برابط.</div></div>`;
  modal(`<h2>${ic('edit')} تغيير المعاينة</h2><div class="seg" id="pvseg"><button class="on" data-k="img">صورة</button><button data-k="vid">فيديو (ملف)</button><button data-k="lnk">رابط</button></div><div id="pvb" style="margin-top:14px">${body()}</div><div id="pvst" class="hint"></div>
    <div class="acts"><button class="btn" id="pvok">حفظ</button>${c.preview ? '<button class="btn danger" id="pvdel">حذف المعاينة</button>' : ''}<span class="sp"></span><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close;
    $$('#pvseg button').forEach(b => b.onclick = () => { kind = b.dataset.k; $$('#pvseg button').forEach(x => x.classList.toggle('on', x === b)); $('#pvb').innerHTML = body(); });
    const set = async (np) => {
      const old = prGet(id).preview; await prMut(arr => { const x = arr.find(a => a.id === id); if (!x) throw new Error('العنصر انحذف'); prGuard(x); if (np) x.preview = np; else delete x.preview; prStamp(x, np ? 'غيّر المعاينة' : 'حذف المعاينة'); }, np ? 'غيّر معاينة' : 'حذف معاينة');
      if (old) prDrop(old); close(); toast(np ? 'انحفظت المعاينة ✓' : 'انحذفت'); render.keep = true; render();
    };
    const dl = $('#pvdel'); if (dl) dl.onclick = async () => { try { await set(null); } catch (e) { prErr(e); } };
    $('#pvok').onclick = async () => {
      const b = $('#pvok'), st = $('#pvst'); b.disabled = true;
      try {
        if (kind === 'lnk') { const p = prParse($('#pvu').value); if (!p) throw new Error('الصق رابط يبدأ بـ https://'); return await set(p); }
        const f = $('#pvf').files[0]; if (!f) throw new Error('اختر ملف أول'); const tag = Date.now().toString(36);
        if (kind === 'img') {
          if (!/^image\//.test(f.type)) throw new Error('هذا مو ملف صورة'); st.textContent = '… يجهّز الصورة';
          const a = await shrinkImage(f, 1200), t = await shrinkImage(f, 420), path = `data/prod/${id}-${tag}.jpg`, tpath = `data/prod/${id}-${tag}-t.jpg`;
          st.textContent = '… يرفع'; await prPut(path, a.blob, 'صورة معاينة'); await prPut(tpath, t.blob, 'مصغّرة معاينة'); return await set({ kind: 'image', path, tpath, name: f.name });
        }
        if (!/^video\//.test(f.type)) throw new Error('هذا مو ملف فيديو'); if (f.size > PMAXV) throw new Error('الفيديو أكبر من 30 م.ب. ارفعه على يوتيوب أو درايف والصق الرابط');
        const ext = (f.name.match(/\.(mp4|webm|mov|m4v)$/i) || ['', 'mp4'])[1].toLowerCase(), path = `data/prod/${id}-${tag}.${ext}`; let tpath = ''; st.textContent = '… يرفع الفيديو';
        await prPut(path, f, 'فيديو معاينة'); const pb = await prPoster(f); if (pb) { tpath = `data/prod/${id}-${tag}-t.jpg`; await prPut(tpath, pb, 'مصغّرة فيديو'); }
        return await set({ kind: 'file', path, tpath, size: f.size, name: f.name });
      } catch (e) { b.disabled = false; st.textContent = ''; prErr(e); }
    };
  });
}
