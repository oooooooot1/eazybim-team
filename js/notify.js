/* نظام فريق eazyBIM: الإشعارات والصوت (رسائل، مهام، إنجازات، قرارات، محاضر، ملفات) */
'use strict';
const NTF = { ac: null, sw: null, q: [] };
const canSys = () => 'Notification' in window;
const sysOn = () => canSys() && Notification.permission === 'granted' && pref('sysNotify');

/* الصوت: المتصفح ما يشغّل صوت قبل أول ضغطة في الصفحة، فنجهّزه مع أول لمسة */
function audioCtx() { try { NTF.ac = NTF.ac || new (window.AudioContext || window.webkitAudioContext)(); if (NTF.ac.state === 'suspended') NTF.ac.resume(); } catch { } return NTF.ac; }
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, audioCtx, { passive: true }));
function ding(kind = 'event') {
  if (!pref('chatSound')) return;
  const a = audioCtx(); if (!a) return;
  const notes = kind === 'bell' ? [[1319, 0], [988, .28], [1319, .56], [988, .84], [1319, 1.12]] : kind === 'msg' ? [[880, 0], [1320, .09]] : kind === 'done' ? [[784, 0], [988, .1], [1319, .2]] : [[660, 0], [990, .12]];
  const g = a.createGain(); g.connect(a.destination); const t = a.currentTime, end = t + notes[notes.length - 1][1] + .32;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .02); g.gain.setValueAtTime(.2, end - .2); g.gain.exponentialRampToValueAtTime(.0001, end);
  notes.forEach(([f, at]) => { const o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t + at); o.connect(g); o.start(t + at); o.stop(end); });
}
window.chatBeep = () => ding('msg');

/* تطبيق على الجهاز + إشعارات النظام: Service Worker بسيط (ما يخزّن شي) */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => NTF.sw = r).catch(() => { });
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.ntf) openTarget(e.data.ntf); });
}
function openTarget(t) {
  if (!t) return; window.focus();
  if (t.chat !== undefined) return openChat(t.chat || undefined);
  if (t.task && db.tasks && db.tasks.some(x => x.id === t.task)) return taskModal(t.task);
  if (t.ord && db.decisions && db.decisions.some(x => x.id === t.ord)) return orderModal(t.ord);
  if (t.daily) return dailyModal();
  if (t.meet) return meetModal(t.meet);
  if (t.route) go(t.route, t.q || {});
}

/* إشعار واحد: صوت + بطاقة داخل الصفحة + إشعار المتصفح لو الصفحة مو قدامه */
function notify(n) {
  ding(n.sound);
  const away = document.visibilityState !== 'visible' || !document.hasFocus();
  if (away && sysOn()) {
    const o = { body: n.body || '', icon: 'assets/name-192.png', badge: 'assets/name-192.png', tag: n.tag || undefined, renotify: !!n.tag, lang: 'ar', dir: 'rtl', data: n.target || null };
    if (NTF.sw && NTF.sw.showNotification) NTF.sw.showNotification(n.title, o).catch(() => sysPlain(n, o)); else sysPlain(n, o);
  }
  if (!away || !sysOn()) card(n);
  if (away) { NTF.missed = (NTF.missed || 0) + 1; titleBadge(); }
}
function sysPlain(n, o) { try { const x = new Notification(n.title, o); x.onclick = () => { x.close(); openTarget(n.target); }; } catch { } }
function titleBadge() { const u = (typeof chatUnread === 'function' ? chatUnread() : 0) + (NTF.missed || 0); document.title = (u ? `(${u}) ` : '') + 'فريق eazyBIM · نظام الإدارة'; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { NTF.missed = 0; titleBadge(); } });
window.addEventListener('focus', () => { NTF.missed = 0; titleBadge(); });

/* بطاقات التنبيه داخل الصفحة (أعلى اليسار) */
function card(n) {
  if (!pref('chatToast')) return;
  let box = $('#ntfs'); if (!box) { box = document.createElement('div'); box.id = 'ntfs'; document.body.appendChild(box); }
  const c = document.createElement('div'); c.className = 'ntf ' + (n.sound || '');
  c.innerHTML = `<div class="ni">${n.icon || '🔔'}</div><div class="nb"><b>${esc(n.title.replace(/^\S+\s/, ''))}</b><div>${esc(n.body || '')}</div></div><button class="nx" title="إغلاق">×</button>`;
  box.prepend(c); while (box.children.length > 4) box.lastChild.remove();
  const kill = () => { c.classList.add('out'); setTimeout(() => c.remove(), 250); };
  c.onclick = e => { kill(); if (!e.target.closest('.nx')) openTarget(n.target); };
  setTimeout(kill, 8000);
}

/* تفعيل إشعارات المتصفح: بطاقة صغيرة تطلب الإذن مرة (لازم ضغطة من الشخص) */
async function askNotify() {
  if (!canSys()) { toast('هالمتصفح ما يدعم الإشعارات. على الآيفون: أضف النظام للشاشة الرئيسية أول (مشاركة ← إضافة إلى الشاشة الرئيسية).', true); return false; }
  audioCtx();
  const p = await Notification.requestPermission();
  if (p === 'granted') { localStorage.setItem('ez_pref_sysNotify', '1'); notify({ title: '🔔 الإشعارات شغّالة', body: 'بيوصلك تنبيه وصوت لأي رسالة أو مهمة أو إنجاز، حتى لو النظام مو قدامك.', sound: 'done', icon: '🔔' }); if (sysOn()) card({ title: '🔔 الإشعارات شغّالة', body: 'جرّبناها الحين.', icon: '🔔' }); }
  else toast('الإشعارات مقفلة من المتصفح. افتحها من القفل 🔒 جنب الرابط ← الإشعارات ← سماح.', true);
  $('#nperm') && $('#nperm').remove(); return p === 'granted';
}
function permCard() {
  if (!canSys() || Notification.permission !== 'default' || sessionStorage.getItem('ez_nperm') || $('#nperm') || !me) return;
  const c = document.createElement('div'); c.id = 'nperm';
  c.innerHTML = `<div class="ni">🔔</div><div class="nb"><b>فعّل الإشعارات</b><div>يوصلك صوت وتنبيه لأي رسالة أو مهمة أو إنجاز، حتى لو النظام مو قدامك.</div><div class="acts" style="margin:10px 0 0"><button class="btn sm" id="npY">فعّلها</button><button class="btn ghost sm" id="npN">بعدين</button></div></div>`;
  document.body.appendChild(c);
  $('#npY').onclick = askNotify; $('#npN').onclick = () => { sessionStorage.setItem('ez_nperm', '1'); c.remove(); };
}

/* مين يوصله إشعار «خلّص مهمته»: الإدارة العليا (المدير العام وسوبر المدير) ومدير صاحب المهمة واللي طلبها. توصلهم بعد موافقة سوبر أدمن الفريق بس */
function watchDone(t) { if (!t.owner || t.owner === me) return false; const mg = typeof managerOf === 'function' ? managerOf(t.owner) : null; return isSuper() || (mg && mg.name === me) || t.requestedBy === me; }
/* وش تغيّر بين نسختين من البيانات: كل حدث من شخص ثاني يصير إشعار */
function snapDb() { return JSON.parse(JSON.stringify({ tasks: db.tasks || [], decisions: db.decisions || [], daily: db.daily || [], minutes: db.minutes || [], meetings: db.meetings || [], files: db.files || [], production: db.production || [] })); }
function diffNotify(P) {
  if (!P || !me) return;
  const ev = [], byId = a => Object.fromEntries((a || []).map(x => [x.id, x])), cut = s => String(s || '').replace(/\s+/g, ' ').slice(0, 110);
  const pt = byId(P.tasks);
  (db.tasks || []).forEach(t => {
    const o = pt[t.id], by = t.updatedBy || t.createdBy || '';
    if (!o) { if ((t.createdBy || '') !== me) ev.push(t.owner === me
      ? { title: '📋 مهمة جديدة لك', body: `${t.createdBy || ''}: ${cut(t.title)}`, icon: '📋', target: { task: t.id }, w: 3 }
      : { title: '📋 مهمة جديدة', body: `${t.createdBy || ''} أضاف${t.owner ? ` لـ ${t.owner}` : ''}: ${cut(t.title)}`, icon: '📋', target: { task: t.id }, w: 1 }); return; }
    if (by === me) return;
    if (t.status === WAIT && o.status !== WAIT) { if (myOk(t)) ev.push({ title: `⏳ ${t.owner} خلّص وينتظر موافقتك`, body: cut(t.title), icon: '⏳', sound: 'done', target: { task: t.id }, w: 4 }); }
    else if (t.returned && t.returned.at !== (o.returned || {}).at) { if (t.owner === me) ev.push({ title: `↩ ${t.returned.by} رجّع لك مهمة`, body: `${cut(t.title).slice(0, 50)}: ${cut(t.returned.note)}`, icon: '↩', target: { task: t.id }, w: 4 }); }
    else if (t.status === 'مكتملة' && o.status !== 'مكتملة' && t.owner === me) ev.push({ title: `✅ ${by} وافق على مهمتك`, body: cut(t.title), icon: '✅', sound: 'done', target: { task: t.id }, w: 3 });
    else if (t.status === 'مكتملة' && o.status !== 'مكتملة') { if (watchDone(t)) ev.push({ title: `✅ ${t.owner || by} خلّص مهمته`, body: cut(t.title) + (t.approvedBy ? ` · وافق ${t.approvedBy}` : ''), icon: '✅', sound: 'done', target: { task: t.id }, w: 3 }); }
    else if (t.owner === me && o.owner !== me) ev.push({ title: '📋 انسندت لك مهمة', body: `${by}: ${cut(t.title)}`, icon: '📋', target: { task: t.id }, w: 3 });
    else if (t.status !== o.status && (t.owner === me || t.requestedBy === me)) ev.push({ title: '🔄 تحديث على مهمة', body: `${by} غيّرها لـ «${t.status}»: ${cut(t.title)}`, icon: '🔄', target: { task: t.id }, w: 2 });
    const oc = (o.comments || []).length; (t.comments || []).slice(oc).filter(c => c.by !== me && !c.s).forEach(c => {
      const mine = t.owner === me || t.requestedBy === me || (c.text || '').includes('@' + me);
      ev.push({ title: (c.text || '').includes('@' + me) ? `💬 ${c.by} ذكرك` : `💬 تعليق من ${c.by}`, body: `«${cut(t.title).slice(0, 50)}»: ${cut(c.text)}`, icon: '💬', sound: 'msg', target: { task: t.id }, w: mine ? 3 : 1 });
    });
  });
  const pd = byId(P.decisions);
  (db.decisions || []).filter(d => !pd[d.id] && (d.createdBy || '') !== me).forEach(d => ev.push({ title: `📌 ${d.type || 'قرار'} جديد`, body: `${d.who}: ${cut(d.text)}${d.assignee ? ` ← ${d.assignee}` : ''}`, icon: '📌', target: { ord: d.id }, w: d.assignee === me ? 3 : 2 }));
  const pr = byId(P.daily);
  (db.daily || []).filter(r => r.member !== me && (!pr[r.id] || (pr[r.id].updatedAt || '') !== (r.updatedAt || ''))).forEach(r => ev.push({ title: '🏆 إنجاز اليوم', body: `${r.member} ${pr[r.id] ? 'حدّث' : 'سجّل'} إنجازه${r.did ? ': ' + cut(r.did).slice(0, 80) : ''}`, icon: '🏆', sound: 'done', target: { route: 'reports' }, w: 2 }));
  const pm = byId(P.minutes);
  (db.minutes || []).filter(m => !pm[m.id] && (m.createdBy || '') !== me).forEach(m => ev.push({ title: '📝 محضر جديد', body: `${m.createdBy || ''}: ${cut(m.title)}`, icon: '📝', target: { route: 'minutes', q: { id: m.id } }, w: 2 }));
  const pq = byId(P.meetings);
  (db.meetings || []).filter(m => m.done && !(pq[m.id] || {}).done && m.doneBy !== me).forEach(m => ev.push({ title: `🗓 ${mtName(m.team)} رفع اجتماعه`, body: `${m.doneBy}: ${cut(m.notes)}`, icon: '🗓', sound: 'done', target: { route: 'meetings', q: { d: m.date } }, w: 4 }));
  if (prLead()) { const pp = byId(P.production);
    (db.production || []).filter(x => x.kind === 'clip' && (x.updatedBy || x.createdBy) !== me).forEach(x => { const o = pp[x.id];
      if (!o) ev.push({ title: '🎬 عنصر جديد في إنتاج التسويق', body: `${x.createdBy || ''}: ${cut(x.title)}`, icon: '🎬', target: { route: 'prod', q: { c: x.id } }, w: 2 });
      else if (x.status !== o.status && ['معاينة', 'منسلَّم'].includes(x.status)) ev.push({ title: `🎬 صار «${x.status}»`, body: `${x.updatedBy || ''}: ${cut(x.title)}`, icon: '🎬', sound: 'done', target: { route: 'prod', q: { c: x.id } }, w: 4 }); }); }
  const pf = byId(P.files);
  (db.files || []).filter(f => !pf[f.id] && (f.createdBy || '') !== me).forEach(f => ev.push({ title: '📎 ملف جديد', body: `${f.createdBy || ''}: ${cut(f.name)}`, icon: '📎', target: { route: 'files' }, w: 1 }));
  if (!ev.length) return;
  ev.sort((a, b) => b.w - a.w);
  if (ev.length <= 3) ev.forEach((n, i) => setTimeout(() => notify(n), i * 700));
  else notify({ title: `🔔 ${ev.length} تحديثات جديدة`, body: ev.slice(0, 3).map(n => n.title.replace(/^\S+\s/, '') + ': ' + n.body).join(' · ').slice(0, 220), icon: '🔔', sound: ev[0].sound, target: ev[0].target, tag: 'many' });
}
