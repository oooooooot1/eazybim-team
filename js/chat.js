/* نظام فريق eazyBIM: المحادثات الداخلية (خاص بين شخصين + قروب الفريق) */
'use strict';
let CH = { conv: null, msgs: {}, head: '', open: false, t: null, q: Promise.resolve(), seenN: null };
const chPath = id => `data/chat/${id}.json`;
const readMap = () => { try { return JSON.parse(localStorage.getItem('ez_read_' + me) || '{}'); } catch { return {}; } };
function markRead(id) { const r = readMap(), n = ((db.chat || {})[id] || {}).n || 0; if (r[id] !== n) { r[id] = n; localStorage.setItem('ez_read_' + me, JSON.stringify(r)); } }
const dmId = (a, b) => 'dm-' + [a, b].sort().join('-');
function convList() {
  const idx = db.chat || {}, my = meM().id, L = [{ id: 'team', name: 'الفريق كله', group: true, sub: `${(db.members || []).length} أشخاص` }];
  (db.members || []).filter(m => m.name !== me).forEach(m => L.push({ id: dmId(my, m.id), name: m.name, sub: m.role }));
  return L.map(c => ({ ...c, last: idx[c.id] })).sort((a, b) => ((b.last && b.last.at) || '').localeCompare((a.last && a.last.at) || ''));
}
const unreadOf = c => c.last && c.last.by !== me ? Math.max(0, (c.last.n || 0) - (readMap()[c.id] || 0)) : 0;
function chatUnread() { if (!db.chat || !me) return 0; return convList().reduce((a, c) => a + unreadOf(c), 0); }
const hhmm = s => { const d = new Date(s), h = d.getHours(); return `${((h + 11) % 12) + 1}:${pad(d.getMinutes())} ${h < 12 ? 'ص' : 'م'}`; };
const linkify = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/@([^\s@،.]+(?:\s[^\s@،.]+)?)/g, (m, n) => names().some(x => n.startsWith(x)) ? `<b style="color:var(--blue)">${m}</b>` : m).replace(/\n/g, '<br>');
const convAv = c => c.group ? `<span class="av" style="background:linear-gradient(135deg,#1565D8,#22C3E0)">${ic('team')}</span>` : av(c.name);

function openChat(id) {
  let p = $('#chat');
  if (!p) {
    p = document.createElement('div'); p.id = 'chat'; p.className = 'chat'; document.body.appendChild(p);
    p.innerHTML = `<div class="ch-list"><div class="ch-h">${ic('msg', 'ic')}<b>المحادثات</b><span class="sp"></span><button class="iconbtn sm" id="chX" title="إغلاق">${ic('x')}</button></div><div class="ch-items" id="chItems"></div><div class="ch-note">الرسائل محفوظة في مستودع الشركة الخاص</div></div><div class="ch-conv" id="chConv"><div class="empty" style="margin:auto">${ic('msg', 'lg')}<div>اختر محادثة</div></div></div>`;
    $('#chX').onclick = closeChat;
  }
  p.hidden = false; CH.open = true;
  if (id) selectConv(id); else { p.classList.toggle('in-conv', !!CH.conv); renderList(); }
  prefetch(); chatTick();
}
function closeChat() { const p = $('#chat'); if (p) p.hidden = true; CH.open = false; updateBadges(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && CH.open && $('#modal').hidden) closeChat(); });

function renderList() {
  const box = $('#chItems'); if (!box) return;
  box.innerHTML = convList().map(c => { const u = unreadOf(c), M = CH.msgs[c.id], lm = M && M[M.length - 1];
    const prev = lm ? `${lm.by === me ? 'أنت: ' : c.group ? esc(lm.by) + ': ' : ''}${esc(lm.text.slice(0, 60))}` : c.last ? (u ? 'رسالة جديدة' : '…') : esc(c.sub);
    return `<div class="ci ${CH.conv === c.id ? 'on' : ''}" data-cv="${c.id}">${convAv(c)}<div class="b"><div class="n">${esc(c.name)}<small>${c.last ? esc(dayDiff(c.last.at.slice(0, 10), today()) === 0 ? hhmm(c.last.at) : nice(c.last.at.slice(0, 10))) : ''}</small></div><div class="p">${prev}</div></div>${u ? `<span class="u">${u}</span>` : ''}</div>`; }).join('');
  $$('[data-cv]', box).forEach(e => e.onclick = () => selectConv(e.dataset.cv));
}
async function selectConv(id) {
  CH.conv = id; const c = convList().find(x => x.id === id); if (!c) return;
  $('#chat').classList.add('in-conv');
  $('#chConv').innerHTML = `<div class="ch-h"><button class="iconbtn sm back-m" id="chB" title="رجوع">${ic('down')}</button>${convAv(c)}<div style="min-width:0"><b style="display:block">${esc(c.name)}</b><small class="muted">${c.group ? (db.members || []).map(m => esc(m.name)).join('، ') : esc(c.sub)}</small></div></div>
    <div class="ch-msgs" id="chMsgs"><div class="empty">يحمّل…</div></div>
    <div class="ch-in"><textarea id="chT" rows="1" placeholder="اكتب رسالة…" title="Enter للإرسال، Shift+Enter سطر جديد"></textarea><button class="btn" id="chS" title="إرسال"><svg class="i" viewBox="0 0 24 24" style="transform:scaleX(-1)"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg></button></div>`;
  $('#chB').onclick = () => { CH.conv = null; $('#chat').classList.remove('in-conv'); renderList(); };
  const t = $('#chT'); t.oninput = () => { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; };
  t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMsg(); } };
  $('#chS').onclick = sendMsg;
  renderList(); if (CH.msgs[id]) renderMsgs(true);
  await loadConv(id); if (CH.conv !== id) return;
  renderMsgs(true); markRead(id); renderList(); updateBadges(); t.focus();
}
async function loadConv(id) { try { const r = await store.get(chPath(id)); CH.msgs[id] = (r.text ? JSON.parse(r.text) : []).concat((CH.msgs[id] || []).filter(m => m.pending || m.fail)); } catch (e) { toast(errMsg(e), true); } }
async function prefetch() { await Promise.all(convList().filter(c => c.last && (!CH.msgs[c.id] || CH.msgs[c.id].filter(m => !m.pending && !m.fail).length !== c.last.n)).map(c => loadConv(c.id))); renderList(); }
function renderMsgs(toEnd) {
  const box = $('#chMsgs'); if (!box || !CH.conv) return;
  const near = toEnd || box.scrollHeight - box.scrollTop - box.clientHeight < 80, c = convList().find(x => x.id === CH.conv), M = (CH.msgs[CH.conv] || []).slice(-300);
  let last = '', html = '';
  M.forEach((m, i) => {
    const d = m.at.slice(0, 10); if (d !== last) { html += `<div class="dsep">${esc(dayDiff(d, today()) === 0 ? 'اليوم' : dayDiff(d, today()) === -1 ? 'أمس' : longDay(d))}</div>`; last = d; }
    const mine = m.by === me, prevSame = i && M[i - 1].by === m.by && M[i - 1].at.slice(0, 10) === d;
    html += `<div class="msg ${mine ? 'me' : ''} ${m.fail ? 'fail' : ''}" ${m.fail ? `data-retry="${m.id}" title="ما انرسلت. اضغط لإعادة الإرسال"` : ''}><div class="bub">${c && c.group && !mine && !prevSame ? `<b style="color:${color(m.by)}">${esc(m.by)}</b>` : ''}<div>${linkify(m.text)}</div><div class="tm">${hhmm(m.at)}${mine ? (m.fail ? ' ⚠' : m.pending ? ' ⏳' : ' ✓') : ''}</div></div>
      ${canEdit() && !m.pending && !m.fail ? `<div class="ma"><button data-mt="${m.id}" title="سوِّ منها مهمة">← مهمة</button><button data-mo="${m.id}" title="سجّلها في سجل الأوامر والقرارات">← أمر</button></div>` : ''}</div>`;
  });
  box.innerHTML = html || `<div class="empty" style="margin:auto">${c && c.group ? 'ابدأ أول رسالة للفريق كله' : 'ابدأ المحادثة'}</div>`;
  if (near) box.scrollTop = box.scrollHeight;
  const find = id => (CH.msgs[CH.conv] || []).find(m => m.id === id);
  $$('[data-mt]', box).forEach(b => b.onclick = () => { const m = find(b.dataset.mt); taskModal(null, { title: m.text, details: `من محادثة «${c.name}» · ${m.by} ${stamp(m.at)}`, requestedBy: names().includes(m.by) ? m.by : me, source: 'محادثة' }); });
  $$('[data-mo]', box).forEach(b => b.onclick = () => { const m = find(b.dataset.mo); orderModal(null, { text: m.text, who: m.by, date: m.at.slice(0, 10), channel: 'محادثة النظام', assignee: c.group ? '' : (m.by === me ? c.name : me) }); });
  $$('[data-retry]', box).forEach(b => b.onclick = () => { const m = find(b.dataset.retry); CH.msgs[CH.conv] = CH.msgs[CH.conv].filter(x => x !== m); sendMsg(m.text); });
}
function sendMsg(again) {
  const t = $('#chT'), text = (typeof again === 'string' ? again : t.value).trim(), id = CH.conv; if (!text || !id) return;
  if (typeof again !== 'string') { t.value = ''; t.style.height = 'auto'; t.focus(); }
  const m = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), by: me, at: nowStamp(), text: text.slice(0, 4000), pending: true };
  (CH.msgs[id] = CH.msgs[id] || []).push(m); renderMsgs(true);
  CH.q = CH.q.then(async () => {
    try {
      const { pending, ...clean } = m;
      const n = await mutatePath(chPath(id), [], arr => { arr.push(clean); return arr.length; }, 'رسالة');
      await mutate('chat', o => { o[id] = { n: Math.max(n, (o[id] || {}).n || 0), at: m.at, by: me }; }, 'رسالة');
      m.pending = false; markRead(id);
    } catch (e) { m.pending = false; m.fail = true; toast('الرسالة ما انرسلت: ' + errMsg(e), true); }
    if (CH.conv === id) renderMsgs(); renderList();
  });
}
function updateBadges() {
  const u = chatUnread();
  $$('[data-chat]').forEach(b => { let s = b.querySelector('.cnt,.dot'); if (!u) { s && s.remove(); return; } if (!s) { s = document.createElement('span'); s.className = b.classList.contains('iconbtn') ? 'dot' : 'cnt'; b.appendChild(s); } s.textContent = u; });
  document.title = (u ? `(${u}) ` : '') + 'فريق eazyBIM · نظام الإدارة';
}
/* رأس الفرع بطلب مشروط (ETag): رد 304 «ما تغيّر شي» ما ينحسب من حد GitHub (5000 بالساعة للفريق كله) */
async function chatHead() {
  const r = await fetch(`${API}/repos/${CFG.owner}/${CFG.repo}/branches/${CFG.branch}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + GH.token, 'X-GitHub-Api-Version': '2022-11-28', ...(CH.etag ? { 'If-None-Match': CH.etag } : {}) } });
  if (r.status === 304) return CH.head;
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  CH.etag = r.headers.get('ETag') || ''; return (await r.json()).commit.sha;
}
/* متابعة الرسائل الجديدة: كل 5 ث والمحادثات مفتوحة، وكل 30 ث وهي مقفلة */
async function chatTick() {
  clearTimeout(CH.t); if (CH.busy) return; CH.busy = true;
  try {
    if (me && db.members && document.visibilityState === 'visible') {
      let changed = DEMO;
      if (!DEMO) { const h = await chatHead(); changed = h !== CH.head; CH.head = h; }
      if (changed) {
        const before = chatUnread(), r = await store.get('data/chat.json'); db.chat = r.text ? JSON.parse(r.text) : {};
        if (CH.open) {
          const c = CH.conv && db.chat[CH.conv], have = CH.conv && (CH.msgs[CH.conv] || []).filter(m => !m.pending && !m.fail).length;
          if (c && c.n !== have) { await loadConv(CH.conv); renderMsgs(); }
          if (CH.conv) markRead(CH.conv);
          await prefetch();
        }
        const after = chatUnread();
        if (after > before && !(CH.open && CH.conv)) { const c = convList().find(x => unreadOf(x)); if (c) toast(`💬 رسالة جديدة${c.group ? ' في قروب الفريق' : ' من ' + c.name}`); }
        updateBadges();
      }
    }
  } catch (e) { }
  CH.busy = false; CH.t = setTimeout(chatTick, CH.open ? 5000 : 30000);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && me) chatTick(); });
