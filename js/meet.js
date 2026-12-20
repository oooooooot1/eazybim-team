/* نظام فريق eazyBIM: الاجتماع اليومي لكل فريق. خاص بالفريق، ويتسلّم للمدير مع التقارير (جرس 4، وتسليم 6) */
'use strict';
const MTEAMS = [['التسويق', 'فريق التسويق'], ['التقني', 'فريق التقنية']], mtName = t => (MTEAMS.find(x => x[0] === t) || [, t])[1];
IC.meetings = '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.4"/><path d="M2.5 19a5.5 5.5 0 0 1 11 0M15 14.2a4.6 4.6 0 0 1 6.5 4.3"/>';
const inTeam = (n, t) => { const m = memOf(n); return !!m && m.access !== 'viewer' && (m.team === t || scopeOf(m) === t); };
const canMeet = t => canEdit() && (isSuper() || inTeam(me, t));
const myMeetTeam = () => (MTEAMS.find(([t]) => inTeam(me, t)) || [''])[0];
const seeTeams = () => MTEAMS.map(x => x[0]).filter(t => seeAll() || inTeam(me, t));
const meetAt = (t, d = today()) => (RAW.meetings || db.meetings || []).find(m => m.team === t && m.date === d);
const meetMates = t => rawM().filter(m => !m.hidden && inTeam(m.name, t)).map(m => m.name);
/* الجمعة والسبت بدون اجتماع (تتغيّر من الإعدادات)، والأيام قبل أول اجتماع ما تنحسب */
const meetDay = d => (S().rules || {}).meetWeekend === false || ![5, 6].includes(new Date(d + 'T00:00').getDay());
const meetStart = () => (RAW.meetings || []).reduce((a, m) => m.date < a ? m.date : a, today());
const mLines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
function meetState(t, d) {
  const m = meetAt(t, d);
  if (m && m.done) return ['done', m.late ? 'انرفع متأخر' : 'انرفع للمدير', 'green'];
  if (m && !m.missed) return ['draft', 'مسودة، لسه ما انرفع', 'amber'];
  if (!meetDay(d)) return ['off', 'إجازة', 'grey'];
  if (d === today() && new Date().getHours() < 18) return ['wait', 'لسه ما انسجّل', 'amber'];
  return d < meetStart() || d > today() ? ['off', '—', 'grey'] : ['miss', 'ما انسجّل اجتماع', 'red'];
}

/* ---------- الصفحة ---------- */
function pMeetings() {
  const t = myMeetTeam();
  return `${ph('meetings', 'الاجتماعات اليومية', seeAll() ? 'اجتماع كل فريق وتقارير أعضائه، يوم بيوم' : `اجتماع ${esc(mtName(seeTeams()[0]))} اليومي، ما يشوفه إلا فريقكم والإدارة`, t && canMeet(t) ? `<button class="btn" data-meet="${t}|${today()}">${ic('edit')} ${meetAt(t) && !meetAt(t).missed ? 'افتح اجتماع اليوم' : 'سجّل اجتماع اليوم'}</button>` : '')}${meetView(seeTeams())}`;
}
pMeetings.bind = () => bindMeet();
function meetView(teams) {
  const d = q.d || today();
  return `<div class="card mtop"><div class="ch">${ic('cal', 'ic')} ${esc(longDay(d))}<span class="sp"></span><button class="btn ghost sm" data-mday="${addDays(d, -1)}">→ اليوم اللي قبل</button>${d < today() ? `<button class="btn ghost sm" data-mday="${addDays(d, 1)}">اليوم اللي بعد ←</button>` : ''}<input type="date" id="mpick" value="${d}" max="${today()}" style="width:auto"></div>
    <div class="hint" style="margin:0">أول ما تضغط «خلص الاجتماع» يوصل للمدير. الساعة 4 يرن جرس لو ما انسجّل، والساعة 6 يتسلّم الاجتماع مع تقارير الفريق للمدير في المحادثات.</div></div>
  <div class="mgrid ${teams.length === 1 ? 'solo' : ''}">${teams.map(t => meetCard(t, d)).join('')}</div>${meetLog(teams, d)}`;
}
function meetBody(m) {
  const sec = (l, s, c = '') => mLines(s).length ? `<div class="msec ${c}"><b>${l}</b><ul>${mLines(s).map(x => `<li>${esc(x.replace(/^[•\-]\s*/, ''))}</li>`).join('')}</ul></div>` : '';
  return `<div class="mmeta">${m.time ? `<span>${ic('clock', 'sm')} ${esc(m.time)}</span>` : ''}<span>${ic('team', 'sm')} ${esc((m.att || []).join('، ') || 'بدون حضور')}${m.guests ? '، ' + esc(m.guests) : ''}</span></div>
    ${sec('وش صار في الاجتماع', m.notes)}${sec('وش قررنا', m.decisions, 'dec')}
    ${(m.tasks || []).length ? `<div class="msec"><b>مهام طلعت من الاجتماع</b>${m.tasks.map(x => { const t = x.taskId && (RAW.tasks || []).find(a => a.id === x.taskId); return `<div class="mtask" ${t && (db.tasks || []).includes(t) ? `data-task="${t.id}" style="cursor:pointer"` : ''}><span>${esc(x.title)}</span><small>${esc(x.owner || 'بدون مسؤول')}${x.due ? ' · ' + esc(dShort(x.due)) : ''}</small>${t ? stPill(t.status) : ''}</div>`; }).join('')}</div>` : ''}
    ${sec('شي يعيقنا أو نحتاج فيه المدير', m.blockers, 'blk')}
    <div class="hist">كتبه ${esc(m.createdBy)} ${esc(stamp(m.createdAt))}${m.updatedBy && m.updatedAt !== m.createdAt ? ` · آخر تعديل ${esc(m.updatedBy)} ${esc(stamp(m.updatedAt))}` : ''}${m.sentAt ? ` · تسلّم مع التقارير ${esc(stamp(m.sentAt))}` : ''}</div>`;
}
function meetCard(t, d) {
  const m = meetAt(t, d), st = meetState(t, d), has = m && !m.missed, can = canMeet(t) && d <= today();
  return `<div class="card mcard"><div class="ch">${img3d(t === 'التسويق' ? 5 : 6, 'tbi')} ${esc(mtName(t))}<span class="sp"></span><span class="pill ${st[2]}">${esc(st[1])}</span></div>
    ${has ? meetBody(m) : `<div class="empty">${st[0] === 'off' ? 'ما فيه اجتماع هاليوم' : st[0] === 'miss' ? 'الفريق ما سجّل اجتماعه هاليوم' : 'ما انسجّل اجتماع اليوم لسه'}</div>`}
    <div class="acts" style="margin-top:12px">${can ? `<button class="btn ${has && m.done ? 'ghost' : ''} sm" data-meet="${t}|${d}">${ic('edit', 'sm')} ${has ? (m.done ? 'عدّل' : 'كمّل الاجتماع') : 'سجّل الاجتماع'}</button>` : ''}${has ? `<button class="btn ghost sm" data-mcopy="${t}|${d}">${ic('dup', 'sm')} انسخه</button>` : ''}<span class="sp"></span>${has && opsLead(t) ? `<button class="btn ghost sm" data-mdel="${t}|${d}" title="حذف الاجتماع">${ic('trash', 'sm')}</button>` : ''}</div>
    <div class="mrep"><div class="mrh">${ic('reports', 'sm')} تقارير الفريق</div>${meetMates(t).map(n => { const { r, lines } = dayReport(n, d);
      return `<div class="mr">${av(n, 34)}<div><b>${esc(n)}</b>${lines.length ? `<div class="mrl">${esc(lines.join('\n'))}</div>` : `<div class="muted">${d === today() ? 'لسه ما فيه إنجاز اليوم' : 'ما فيه إنجاز مسجّل'}</div>`}${r.next ? `<div class="mrl"><b class="nx">بكرة:</b> ${esc(r.next)}</div>` : ''}${r.blockers ? `<div class="mrl"><b class="bl">يعيقه:</b> ${esc(r.blockers)}</div>` : ''}</div></div>`; }).join('') || '<div class="muted">ما فيه أعضاء</div>'}</div></div>`;
}
function meetLog(teams, cur) {
  const s = meetStart(), D = []; for (let d = today(), i = 0; i < 30 && d >= s && D.length < 14; i++, d = addDays(d, -1)) if (meetDay(d) || teams.some(t => meetAt(t, d))) D.push(d);
  if (!D.length) return '';
  return `<div class="card" style="margin-top:16px"><div class="ch">${ic('history', 'ic')} سجل الاجتماعات<span class="sp"></span>${teams.map(t => { const past = D.filter(d => ['done', 'miss'].includes(meetState(t, d)[0])), ok = past.filter(d => meetState(t, d)[0] === 'done').length; return past.length ? `<span class="pill ${ok === past.length ? 'green' : 'amber'}">${esc(mtName(t))}: ${ok} من ${past.length}</span>` : ''; }).join(' ')}</div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th>اليوم</th>${teams.map(t => `<th>${esc(mtName(t))}</th>`).join('')}</tr></thead><tbody>${D.map(d => `<tr class="rw ${d === cur ? 'mcur' : ''}" data-mday="${d}"><td><b>${esc(longDay(d))}</b></td>${teams.map(t => { const m = meetAt(t, d), st = meetState(t, d); return `<td><span class="pill ${st[2]}">${esc(st[1])}</span>${m && !m.missed ? `<div class="muted" style="font-size:13px;margin-top:4px">${esc((mLines(m.notes)[0] || '').slice(0, 90))}</div>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}
/* سطر في لوحة التحكم: حالة اجتماع اليوم */
function meetStrip() {
  const T = seeTeams(); if (!T.length || (!meetDay(today()) && !T.some(t => meetAt(t)))) return '';
  return `<div class="card mstrip"><div class="h">${ic('meetings', 'ic')} اجتماع اليوم</div>${T.map(t => { const st = meetState(t, today()), mine = inTeam(me, t) && canMeet(t) && st[0] !== 'done'; return `<div class="ms"><span data-go="meetings" style="cursor:pointer">${esc(mtName(t))}</span><span class="pill ${st[2]}">${esc(st[1])}</span>${mine ? `<button class="btn sm" data-meet="${t}|${today()}">${st[0] === 'draft' ? 'كمّله' : 'سجّله'}</button>` : ''}</div>`; }).join('')}</div>`;
}
function bindMeet() {
  const two = v => v.split('|');
  $$('[data-meet]').forEach(b => b.onclick = ev => { ev.stopPropagation(); meetModal(...two(b.dataset.meet)); });
  $$('[data-mday]').forEach(b => b.onclick = () => setQ({ d: b.dataset.mday }));
  const p = $('#mpick'); if (p) p.onchange = () => setQ({ d: !p.value || p.value > today() ? today() : p.value });
  $$('[data-mcopy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(meetText(...two(b.dataset.mcopy))); toast('انسخ الاجتماع'); } catch { toast('المتصفح منع النسخ', true); } });
  $$('[data-mdel]').forEach(b => b.onclick = async () => { const [t, d] = two(b.dataset.mdel); if (await confirmBox(`تحذف اجتماع ${esc(mtName(t))} (${esc(dShort(d))})؟ المهام اللي طلعت منه تبقى.`, 'حذف')) act(() => mutate('meetings', arr => { const i = arr.findIndex(x => x.team === t && x.date === d); if (i >= 0) arr.splice(i, 1); }, `حذف اجتماع ${mtName(t)} ${d}`), 'انحذف'); });
}

/* ---------- كتابة الاجتماع ---------- */
function meetModal(team, date = today()) {
  if (!canMeet(team)) return toast('هالاجتماع لفريق ثاني', true);
  const cur = meetAt(team, date), m0 = cur && !cur.missed ? cur : null, KEY = `ez_meet_${me}_${team}_${date}`, M = meetMates(team), n = new Date();
  let base = (cur || {}).updatedAt || '', loc = null; try { loc = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { }
  const v = { time: hhmm(n), att: M, guests: '', notes: '', decisions: '', blockers: '', tasks: [], ...(m0 || {}), ...(loc || {}) };
  let T = JSON.parse(JSON.stringify(v.tasks || [])); if (m0) (m0.tasks || []).filter(x => x.taskId && !T.some(y => y.taskId === x.taskId)).forEach(x => T.push(x));
  const own = isSuper() ? [...M, ...names().filter(x => !M.includes(x) && (memOf(x) || {}).access !== 'viewer')] : isLead() ? M : [me];
  const F = [[{ k: 'notes', l: 'وش صار في الاجتماع؟ (كل نقطة بسطر)', t: 'area', rows: 6, req: 1 }], [{ k: 'decisions', l: 'وش قررتوا؟', t: 'area', rows: 3 }]], F2 = [[{ k: 'blockers', l: 'شي يعيقكم أو تحتاجون فيه المدير؟', t: 'area', rows: 2 }]];
  modal(`<h2>${ic('meetings')} اجتماع ${esc(mtName(team))} · ${esc(longDay(date))}</h2>
    ${loc ? '<div class="hint" style="margin-bottom:10px">رجّعنا لك كلامك اللي ما انحفظ.</div>' : ''}
    <div class="g2"><div class="field"><label class="l">الساعة</label><input id="f_time" value="${esc(v.time)}"></div><div class="field"><label class="l">حضر من برّا الفريق؟</label><input id="f_guests" value="${esc(v.guests)}" placeholder="اختياري"></div></div>
    <div class="field"><label class="l">مين حضر؟</label><div class="chips" style="margin:0">${[...new Set([...M, ...(v.att || [])])].map(x => `<label class="matt"><input type="checkbox" data-att="${esc(x)}" ${(v.att || []).includes(x) ? 'checked' : ''}>${av(x, 26)} ${esc(x)}</label>`).join('')}</div></div>
    ${form(F, v)}
    <div class="field"><label class="l">مهام طلعت من الاجتماع</label><div id="mts"></div><button class="btn ghost sm" id="mta">${ic('plus', 'sm')} مهمة</button><div class="hint">تنضاف لحالها في لوحة الفريق لما تضغط «خلص الاجتماع».${!isSuper() && !isLead() ? ' تقدر تسند لنفسك بس، والتوزيع على غيرك للسوبر أدمن.' : ''}</div></div>
    ${form(F2, v)}
    <div class="acts"><button class="btn" id="mdone">${ic('check', 'sm')} ${m0 && m0.done ? 'حفظ التعديل' : 'خلص الاجتماع، ارفعه للمدير'}</button>${m0 && m0.done ? '' : '<button class="btn soft" id="mdraft">احفظه مسودة</button>'}<button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    const read = () => ({ time: $('#f_time').value.trim(), guests: $('#f_guests').value.trim(), att: $$('[data-att]').filter(e => e.checked).map(e => e.dataset.att), ...readForm(F), ...readForm(F2), tasks: T.filter(x => x.title.trim() || x.taskId) });
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(read())); } catch { } };
    const draw = () => {
      $('#mts').innerHTML = T.map((x, i) => x.taskId ? `<div class="mtask"><span>${esc(x.title)}</span><small>${esc(x.owner || '')}</small><span class="pill green">انضافت</span></div>` : `<div class="mtr"><input data-mt="title" data-i="${i}" value="${esc(x.title)}" placeholder="وش المهمة؟"><select data-mt="owner" data-i="${i}">${opts([...new Set([...own, x.owner].filter(Boolean))], x.owner, 'لمين؟')}</select><input type="date" data-mt="due" data-i="${i}" value="${esc(x.due || '')}" title="الموعد"><button class="btn ghost sm" data-mx="${i}" title="شيلها">${ic('x', 'sm')}</button></div>`).join('');
      $$('[data-mt]').forEach(e => e.oninput = e.onchange = () => { T[+e.dataset.i][e.dataset.mt] = e.value; keep(); });
      $$('[data-mx]').forEach(e => e.onclick = () => { T.splice(+e.dataset.mx, 1); draw(); keep(); });
    };
    draw(); $$('#modal input,#modal textarea').forEach(e => e.addEventListener('input', keep));
    $('#mta').onclick = () => { T.push({ title: '', owner: own.length === 1 ? own[0] : '', due: '' }); draw(); $$('[data-mt=title]').pop().focus(); };
    $('#cx').onclick = () => { localStorage.removeItem(KEY); close(); };
    const save = async done => {
      const o = read(), R = S().rules || {};
      if (done && !o.notes) { $('#f_notes').focus(); return toast('اكتب وش صار في الاجتماع أول', true); }
      if (done && R.requireOwner && o.tasks.some(x => !x.taskId && !x.owner)) return toast('حدّد لمين كل مهمة طلعت من الاجتماع', true);
      const B = $$('#modal .acts button'); B.forEach(b => b.disabled = true); let wasDone = false;
      try {
        await mutate('meetings', arr => {
          let x = arr.find(a => a.team === team && a.date === date);
          if (x && (x.updatedAt || '') !== base && x.updatedBy && x.updatedBy !== me) { base = x.updatedAt || ''; const by = x.updatedBy; throw new Error(`${by} عدّل هالاجتماع وأنت تكتب. اضغط حفظ مرة ثانية لو تبي نسختك تنحفظ مكان نسخته`); }
          if (!x) { x = { id: nextId(arr, 'MT'), team, date }; arr.push(x); }
          if (!x.createdBy) { x.createdBy = me; x.createdAt = nowStamp(); }
          if (x.missed) { delete x.missed; delete x.sentAt; delete x.sentBy; }
          wasDone = !!x.done;
          Object.assign(x, o, { done: x.done || done, updatedBy: me, updatedAt: nowStamp() });
          if (x.done && !wasDone) { x.doneAt = nowStamp(); x.doneBy = me; if (date < today()) x.late = true; }
        }, `${done ? 'رفع' : 'كتب مسودة'} اجتماع ${mtName(team)} ${date}`);
        localStorage.removeItem(KEY);
      } catch (e) { B.forEach(b => b.disabled = false); return toast(errMsg(e), true); }
      close();
      await act(async () => { if (done) await meetTasks(team, date); }, done ? (wasDone ? 'انحفظ التعديل' : '✓ خلص الاجتماع وانرفع للمدير') : 'انحفظت المسودة');
      if (done && !wasDone && date === today() && new Date().getHours() >= 18) sendMeet(team).catch(() => { });
    };
    $('#mdone').onclick = () => save(true); const dr = $('#mdraft'); if (dr) dr.onclick = () => save(false);
  }, true);
}
/* مهام الاجتماع تصير مهام حقيقية في لوحة الفريق. المفتاح meet يمنع التكرار لو انقطع النت بين الحفظين */
async function meetTasks(team, date) {
  const m = meetAt(team, date); if (!m || !(m.tasks || []).some(x => !x.taskId && x.title.trim())) return;
  const L = m.tasks.map((x, i) => ({ ...x, i })), ids = await mutate('tasks', arr => L.filter(x => !x.taskId && x.title.trim()).map(x => {
    const ex = arr.find(a => a.meet === m.id && a.title === x.title.trim() && (a.owner || '') === (x.owner || '')); if (ex) return [x.i, ex.id];
    const t = { id: nextId(arr, 'T'), title: x.title.trim(), owner: x.owner || '', team, priority: 'متوسط', status: 'لم تبدأ', due: x.due || addDays(today(), priOf('متوسط').sla || 7), requestedBy: me, source: `اجتماع ${mtName(team)} ${date}`, meet: m.id, checklist: [], comments: [], createdAt: nowStamp(), createdBy: me, updatedAt: nowStamp(), updatedBy: me };
    arr.push(t); return [x.i, t.id, t.due];
  }), `مهام من اجتماع ${mtName(team)}`);
  await mutate('meetings', arr => { const x = arr.find(a => a.id === m.id); if (x) ids.forEach(([i, id, due]) => { if (x.tasks[i]) { x.tasks[i].taskId = id; if (due) x.tasks[i].due = due; } }); }, `ربط مهام اجتماع ${mtName(team)}`);
}

/* ---------- التسليم للمدير مع التقارير ---------- */
function meetText(t, d = today(), rep) {
  const m = meetAt(t, d), has = m && !m.missed, b = s => mLines(s).map(x => '• ' + x.replace(/^[•\-]\s*/, '')).join('\n');
  return [`🗓 اجتماع ${mtName(t)} · ${longDay(d)}`, has ? [m.done ? '' : '(مسودة، ما كملوها)', `حضر: ${(m.att || []).join('، ') || '—'}${m.guests ? '، ' + m.guests : ''}`, b(m.notes), m.decisions ? `\n✅ القرارات:\n${b(m.decisions)}` : '', (m.tasks || []).length ? `\n📋 مهام طلعت منه:\n${m.tasks.map(x => `• ${x.title}${x.owner ? ' (' + x.owner + ')' : ''}`).join('\n')}` : '', m.blockers ? `\n⚠ يحتاجون:\n${b(m.blockers)}` : ''].filter(Boolean).join('\n') : '❌ ما انسجّل اجتماع اليوم.',
    rep ? `\n📊 تقارير الفريق:\n${meetMates(t).map(n => { const { lines, r } = dayReport(n, d); return `— ${n}: ${lines.length ? '\n' + lines.join('\n') : 'ما فيه إنجاز مسجّل'}${r.blockers ? '\n⚠ يعيقه: ' + r.blockers : ''}`; }).join('\n')}` : ''].filter(Boolean).join('\n');
}
function generalMgr() { const G = rawM().filter(x => x.access === 'super' && scopeOf(x) === 'الإدارة'); return G.find(x => /مدير/.test(x.role || '')) || G[0] || null; }
async function sendMeet(t) {
  const g = generalMgr(); if (!g) return;
  const mine = await mutate('meetings', arr => {
    let x = arr.find(a => a.team === t && a.date === today()); if (x && x.sentAt) return false;
    if (!x) { x = { id: nextId(arr, 'MT'), team: t, date: today(), missed: true }; arr.push(x); }
    x.sentAt = nowStamp(); x.sentBy = me; return true;
  }, `سلّم اجتماع ${mtName(t)} مع التقارير`);
  if (mine && g.name !== me) post(dmId(meM().id, g.id), { id: newId(), by: me, at: nowStamp(), text: meetText(t, today(), true).slice(0, 4000), pending: true });
  render.keep = true; if ($('#modal').hidden && !editorBusy()) render();
}
/* 4 العصر: جرس لو ما انسجّل. 6: التسليم من جهاز السوبر أدمن، ولو مو فاتح فمن أي واحد بالفريق بعد 5 دقايق */
function meetTick() {
  try {
    if (!me || !db.members || !canEdit() || !memOf(me) || !meetDay(today())) return;
    const t = myMeetTeam(); if (!t) return;
    const n = new Date(), h = n.getHours(), k = `ez_mday_${me}_${today()}`, st = JSON.parse(localStorage.getItem(k) || '{}'), save = () => localStorage.setItem(k, JSON.stringify(st)), m = meetAt(t);
    if (h >= 16 && h < 18 && !st.bell) { st.bell = 1; save(); if (!m || !m.done) notify({ title: `🗓 اجتماع ${mtName(t)}`, body: m ? 'الاجتماع لسه مسودة. كمّله وارفعه قبل الساعة 6' : 'ما انسجّل اجتماع اليوم. سجّله قبل الساعة 6، يتسلّم للمدير مع التقارير', icon: '🗓', sound: 'bell', tag: 'meet-bell', target: { meet: t } }); }
    if (h >= 18 && !st.sent && (isLead() || h > 18 || n.getMinutes() >= 5)) { st.sent = 1; save(); if (!m || !m.sentAt) sendMeet(t).catch(() => { st.sent = 0; save(); }); }
  } catch (e) { }
}
setInterval(meetTick, 60000); setTimeout(meetTick, 12000);
/* الجرس: للفريق بعد 4 لو ما انسجّل، وللإدارة كل اجتماع انرفع أو فات */
function meetNotes(add, seen) {
  const h = new Date().getHours(), t = myMeetTeam(), d = today();
  if (canEdit() && t && meetDay(d) && h >= 16 && !(meetAt(t) || {}).done) add(true, 'meetings', `اجتماع ${esc(mtName(t))} اليوم ${meetAt(t) && !meetAt(t).missed ? 'لسه مسودة' : 'ما انسجّل'}`, d, () => meetModal(t));
  if (!isSuper()) return;
  (db.meetings || []).filter(m => m.done && m.doneBy !== me && (m.doneAt || '') > seen).forEach(m => add(true, 'meetings', `<b>${esc(mtName(m.team))}</b> رفع اجتماعه (${esc(nice(m.date))}): ${esc((mLines(m.notes)[0] || '').slice(0, 80))}`, m.doneAt, () => go('meetings', { d: m.date })));
  MTEAMS.forEach(([x]) => { if (x !== t && meetState(x, d)[0] === 'miss') add(true, 'alert', `<b>${esc(mtName(x))}</b> ما سجّل اجتماع اليوم`, d, () => go('meetings', {})); });
}
