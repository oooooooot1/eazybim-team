/* نظام فريق eazyBIM: المحادثات الداخلية (خاص بين شخصين + قروب الفريق) */
'use strict';
let CH = { conv: null, msgs: {}, head: '', open: false, t: null, q: Promise.resolve(), seenN: null };
const chPath = id => `data/chat/${id}.json`;
const readMap = () => { try { return JSON.parse(localStorage.getItem('ez_read_' + me) || '{}'); } catch { return {}; } };
function markRead(id) { const r = readMap(), n = ((db.chat || {})[id] || {}).n || 0; if (r[id] !== n) { r[id] = n; localStorage.setItem('ez_read_' + me, JSON.stringify(r)); } }
const dmId = (a, b) => 'dm-' + [a, b].sort().join('-');
function convList() {
  const idx = db.chat || {}, my = meM().id, G = [['team', 'الفريق كله', null], ['g-mkt', 'قروب التسويق', 'التسويق'], ['g-tech', 'قروب التقنية', 'التقني']], all = rawM();
  const L = G.filter(([, , tm]) => tm ? seeAll() || myScope() === tm || meM().team === tm : seeAll()).map(([id, name, tm]) => ({ id, name, group: true, sub: `${tm ? all.filter(m => m.team === tm || scopeOf(m) === tm).length : all.length} أشخاص` }));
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
function closeChat() { if (REC) stopRec(false); PLAY.a.pause(); const p = $('#chat'); if (p) p.hidden = true; CH.open = false; updateBadges(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && CH.open && $('#modal').hidden) closeChat(); });

function renderList() {
  const box = $('#chItems'); if (!box) return;
  box.innerHTML = convList().map(c => { const u = unreadOf(c), M = CH.msgs[c.id], lm = M && M[M.length - 1];
    const prev = lm ? `${lm.by === me ? 'أنت: ' : c.group ? esc(lm.by) + ': ' : ''}${esc(preview(lm).slice(0, 60))}` : c.last ? (u ? 'رسالة جديدة' : '…') : esc(c.sub);
    return `<div class="ci ${CH.conv === c.id ? 'on' : ''}" data-cv="${c.id}">${convAv(c)}<div class="b"><div class="n">${esc(c.name)}<small>${c.last ? esc(dayDiff(c.last.at.slice(0, 10), today()) === 0 ? hhmm(c.last.at) : nice(c.last.at.slice(0, 10))) : ''}</small></div><div class="p">${prev}</div></div>${u ? `<span class="u">${u}</span>` : ''}</div>`; }).join('');
  $$('[data-cv]', box).forEach(e => e.onclick = () => selectConv(e.dataset.cv));
}
/* أيقونات المحادثة */
const CI = {
  send: '<svg class="i" viewBox="0 0 24 24" style="transform:scaleX(-1)"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
  mic: '<svg class="i" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></svg>',
  img: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.8"/><path d="M21 15l-5-5L5 21"/></svg>',
  play: '<svg class="i" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M7 4v16l13-8z"/></svg>',
  pause: '<svg class="i" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
};
const mmss = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const preview = m => m.kind === 'voice' ? `🎤 رسالة صوتية (${mmss(m.dur || 0)})` : m.kind === 'img' ? '📷 صورة' + (m.text ? ': ' + m.text : '') : m.text;

/* الصور والصوت: ملفات في المستودع الخاص data/chat/media/، تنقرى بالمفتاح وتنعرض من الذاكرة */
const MURL = {}, MP = {};
function mediaURL(path) {
  if (MURL[path]) return Promise.resolve(MURL[path]);
  return MP[path] = MP[path] || (DEMO ? fetch(localStorage.getItem('ezd_' + path) || 'data:,').then(r => r.blob()) : GH.blob(path))
    .then(b => MURL[path] = URL.createObjectURL(b)).catch(e => { delete MP[path]; throw e; });
}
async function putMedia(path, blob) {
  if (DEMO) { const d = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); try { localStorage.setItem('ezd_' + path, d); } catch { throw new Error('مساحة وضع التجربة امتلت'); } return; }
  await GH.put(path, new Uint8Array(await blob.arrayBuffer()), undefined, `${me}: رسالة`);
}
function shrinkImage(file, max = 1600) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
    c.toBlob(b => b ? res({ blob: b, w: c.width, h: c.height }) : rej(new Error('ما قدرت أقرأ الصورة')), 'image/jpeg', .82); };
  img.onerror = () => rej(new Error('هالصورة ما تنقرى (جرّب JPG أو PNG)')); img.src = URL.createObjectURL(file); });
}

async function selectConv(id) {
  if (REC) stopRec(false);
  CH.conv = id; const c = convList().find(x => x.id === id); if (!c) return;
  $('#chat').classList.add('in-conv');
  $('#chConv').innerHTML = `<div class="ch-h"><button class="iconbtn sm back-m" id="chB" title="رجوع">${ic('down')}</button>${convAv(c)}<div style="min-width:0"><b style="display:block">${esc(c.name)}</b><small class="muted">${c.group ? (db.members || []).map(m => esc(m.name)).join('، ') : esc(c.sub)}</small></div></div>
    <div class="ch-msgs" id="chMsgs"><div class="empty">يحمّل…</div></div>
    ${isViewer() ? '<div class="ch-in muted" style="justify-content:center;font-size:13px">مشاهد مستقل: تقرأ بس</div>' : ''}<div class="ch-in" id="chIn" ${isViewer() ? 'hidden' : ''}><button class="iconbtn sm att" id="chA" title="أرسل صورة">${CI.img}</button><input type="file" id="chF" accept="image/*" multiple hidden><textarea id="chT" rows="1" placeholder="اكتب رسالة…" title="Enter للإرسال، Shift+Enter سطر جديد"></textarea><button class="btn snd" id="chS" title="سجّل رسالة صوتية">${CI.mic}</button></div>
    <div class="ch-rec" id="chR" hidden><button class="iconbtn sm" id="chRx" title="إلغاء التسجيل">${ic('trash')}</button><span class="rdot"></span><b id="chRt">0:00</b><span class="muted" style="flex:1">يسجّل… (أقصى 5 دقايق)</span><button class="btn snd" id="chRs" title="أرسل التسجيل">${CI.send}</button></div>`;
  $('#chB').onclick = () => { if (REC) stopRec(false); CH.conv = null; $('#chat').classList.remove('in-conv'); renderList(); };
  const t = $('#chT'), sb = $('#chS'), mode = () => { const txt = !!t.value.trim(); sb.innerHTML = txt ? CI.send : CI.mic; sb.title = txt ? 'إرسال' : 'سجّل رسالة صوتية'; };
  t.oninput = () => { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; mode(); };
  t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMsg(); mode(); } };
  t.onpaste = e => { const f = [...(e.clipboardData || {}).files || []].filter(x => /^image\//.test(x.type)); if (f.length) { e.preventDefault(); sendImages(f); } };
  sb.onclick = () => { if (t.value.trim()) { sendMsg(); mode(); } else startRec(); };
  $('#chA').onclick = () => $('#chF').click();
  $('#chF').onchange = e => { sendImages([...e.target.files]); e.target.value = ''; };
  $('#chRx').onclick = () => stopRec(false); $('#chRs').onclick = () => stopRec(true);
  const box = $('#chMsgs');
  box.ondragover = e => { e.preventDefault(); box.classList.add('drop'); }; box.ondragleave = () => box.classList.remove('drop');
  box.ondrop = e => { e.preventDefault(); box.classList.remove('drop'); const f = [...e.dataTransfer.files].filter(x => /^image\//.test(x.type)); if (f.length) sendImages(f); };
  renderList(); if (CH.msgs[id]) renderMsgs(true);
  await loadConv(id); if (CH.conv !== id) return;
  renderMsgs(true); markRead(id); renderList(); updateBadges(); if (matchMedia('(pointer:fine)').matches) t.focus();
}
async function loadConv(id) { try { const r = await store.get(chPath(id)); CH.msgs[id] = (r.text ? JSON.parse(r.text) : []).concat((CH.msgs[id] || []).filter(m => m.pending || m.fail)); } catch (e) { toast(errMsg(e), true); } }
async function prefetch() { await Promise.all(convList().filter(c => c.last && (!CH.msgs[c.id] || CH.msgs[c.id].filter(m => !m.pending && !m.fail).length !== c.last.n)).map(c => loadConv(c.id))); renderList(); }
function body(m) {
  if (m.kind === 'img') { const src = m.local || MURL[m.path] || ''; return `<img class="cimg" data-img="${esc(m.path)}" ${src ? `src="${src}"` : ''} style="aspect-ratio:${m.w || 4}/${m.h || 3}" alt="صورة">${m.text ? `<div>${linkify(m.text)}</div>` : ''}`; }
  if (m.kind === 'voice') { const on = PLAY.path === m.path && !PLAY.a.paused; return `<div class="voice" data-v="${esc(m.path)}" data-d="${m.dur || 0}"><button class="vp" title="تشغيل">${on ? CI.pause : CI.play}</button><div class="vbar"><i style="width:${PLAY.path === m.path ? Math.min(100, PLAY.a.currentTime / (m.dur || 1) * 100) : 0}%"></i></div><span class="vd">${mmss(m.dur || 0)}</span></div>`; }
  return `<div>${linkify(m.text)}</div>`;
}
function renderMsgs(toEnd) {
  const box = $('#chMsgs'); if (!box || !CH.conv) return;
  const near = toEnd || box.scrollHeight - box.scrollTop - box.clientHeight < 80, c = convList().find(x => x.id === CH.conv), M = (CH.msgs[CH.conv] || []).slice(-300);
  let last = '', html = '';
  M.forEach((m, i) => {
    const d = m.at.slice(0, 10); if (d !== last) { html += `<div class="dsep">${esc(dayDiff(d, today()) === 0 ? 'اليوم' : dayDiff(d, today()) === -1 ? 'أمس' : longDay(d))}</div>`; last = d; }
    const mine = m.by === me, prevSame = i && M[i - 1].by === m.by && M[i - 1].at.slice(0, 10) === d;
    html += `<div class="msg ${mine ? 'me' : ''} ${m.fail ? 'fail' : ''} ${m.kind || ''}" ${m.fail ? `data-retry="${m.id}" title="ما انرسلت. اضغط لإعادة الإرسال"` : ''}><div class="bub">${c && c.group && !mine && !prevSame ? `<b style="color:${color(m.by)}">${esc(m.by)}</b>` : ''}${body(m)}<div class="tm">${hhmm(m.at)}${mine ? (m.fail ? ' ⚠' : m.pending ? ' ⏳' : ' ✓') : ''}</div></div>
      ${canEdit() && !m.pending && !m.fail && m.text ? `<div class="ma"><button data-mt="${m.id}" title="سوِّ منها مهمة">← مهمة</button><button data-mo="${m.id}" title="سجّلها في سجل الأوامر والقرارات">← أمر</button></div>` : ''}</div>`;
  });
  box.innerHTML = html || `<div class="empty" style="margin:auto">${c && c.group ? 'ابدأ أول رسالة للفريق كله' : 'ابدأ المحادثة'}<div class="muted" style="font-size:12px">نص، صورة، أو رسالة صوتية</div></div>`;
  if (near) box.scrollTop = box.scrollHeight;
  const find = id => (CH.msgs[CH.conv] || []).find(m => m.id === id);
  $$('img[data-img]:not([src])', box).forEach(im => mediaURL(im.dataset.img).then(u => { im.src = u; }).catch(() => { im.alt = 'ما قدرت أحمّل الصورة'; im.classList.add('err'); }));
  $$('img[data-img]', box).forEach(im => im.onclick = () => im.src && lightbox(im.src));
  $$('[data-v] .vp', box).forEach(b => b.onclick = () => playVoice(b.parentElement.dataset.v, +b.parentElement.dataset.d));
  $$('[data-mt]', box).forEach(b => b.onclick = () => { const m = find(b.dataset.mt); taskModal(null, { title: m.text, details: `من محادثة «${c.name}» · ${m.by} ${stamp(m.at)}`, requestedBy: names().includes(m.by) ? m.by : me, source: 'محادثة' }); });
  $$('[data-mo]', box).forEach(b => b.onclick = () => { const m = find(b.dataset.mo); orderModal(null, { text: m.text, who: m.by, date: m.at.slice(0, 10), channel: 'محادثة النظام', assignee: c.group ? '' : (m.by === me ? c.name : me) }); });
  $$('[data-retry]', box).forEach(b => b.onclick = () => { const m = find(b.dataset.retry); m.fail = false; m.pending = true; post(CH.conv, m); });
}
function sendMsg() {
  const t = $('#chT'), text = t.value.trim(), id = CH.conv; if (!text || !id) return;
  t.value = ''; t.style.height = 'auto'; t.focus();
  post(id, { id: newId(), by: me, at: nowStamp(), text: text.slice(0, 4000), pending: true });
}
/* يرسل الرسالة بالترتيب: يرفع الملف (لو فيه) ثم يضيفها لملف المحادثة ثم الفهرس */
function post(id, m) {
  if (!(CH.msgs[id] = CH.msgs[id] || []).includes(m)) CH.msgs[id].push(m);
  if (CH.conv === id) renderMsgs(true);
  CH.q = CH.q.then(async () => {
    try {
      if (m.blob) { await putMedia(m.path, m.blob); MURL[m.path] = m.local; }
      const { pending, fail, blob, local, ...clean } = m;
      const n = await mutatePath(chPath(id), [], arr => { if (!arr.some(x => x.id === m.id)) arr.push(clean); return arr.length; }, 'رسالة');
      await mutate('chat', o => { o[id] = { n: Math.max(n, (o[id] || {}).n || 0), at: m.at, by: me }; }, 'رسالة');
      m.pending = false; delete m.blob; markRead(id);
    } catch (e) { m.pending = false; m.fail = true; toast('الرسالة ما انرسلت: ' + (e.status ? errMsg(e) : e.message), true); }
    if (CH.conv === id) renderMsgs(); renderList();
  });
}
async function sendImages(files) {
  const id = CH.conv; if (!id) return;
  const t = $('#chT'), cap = t.value.trim(); if (cap) { t.value = ''; t.style.height = 'auto'; t.oninput(); }
  for (const [i, f] of files.slice(0, 10).entries()) {
    if (f.size > 25 * 1048576) { toast(`«${f.name}» كبيرة مرّة (أكثر من 25 ميقا)`, true); continue; }
    try { const r = await shrinkImage(f), mid = newId();
      post(id, { id: mid, by: me, at: nowStamp(), kind: 'img', text: i === 0 ? cap.slice(0, 1000) : '', path: `data/chat/media/${id}/${mid}.jpg`, w: r.w, h: r.h, blob: r.blob, local: URL.createObjectURL(r.blob), pending: true });
    } catch (e) { toast(e.message, true); }
  }
}

/* التسجيل الصوتي */
let REC = null;
async function startRec() {
  if (REC) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast('متصفحك ما يدعم التسجيل الصوتي. حدّث المتصفح أو جرّب كروم.', true);
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { return toast('المايك مقفول. اسمح للموقع يستخدم المايك (علامة القفل جنب الرابط) وجرّب مرة ثانية.', true); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].find(x => MediaRecorder.isTypeSupported(x)) || '';
  const rec = new MediaRecorder(st, type ? { mimeType: type, audioBitsPerSecond: 32000 } : {}), conv = CH.conv, r = REC = { rec, st, chunks: [], t0: Date.now(), send: false, conv };
  rec.ondataavailable = e => { if (e.data && e.data.size) r.chunks.push(e.data); };
  rec.onstop = () => {
    st.getTracks().forEach(x => x.stop()); clearInterval(r.iv); if (REC === r) REC = null; recUI(false);
    if (!r.send) return; const dur = (Date.now() - r.t0) / 1000; if (dur < 1) return toast('التسجيل قصير، اضغط وتكلّم ثم أرسل');
    const blob = new Blob(r.chunks, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] }), ext = /mp4|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm', mid = newId();
    post(r.conv, { id: mid, by: me, at: nowStamp(), kind: 'voice', text: '', path: `data/chat/media/${r.conv}/${mid}.${ext}`, dur: Math.round(dur), blob, local: URL.createObjectURL(blob), pending: true });
  };
  rec.start(250); recUI(true);
  r.iv = setInterval(() => { const s = (Date.now() - r.t0) / 1000; const el = $('#chRt'); if (el) el.textContent = mmss(s); if (s >= 300) stopRec(true); }, 250);
}
function stopRec(send) { if (!REC) return; REC.send = send; if (REC.rec.state !== 'inactive') REC.rec.stop(); else REC.rec.onstop(); }
function recUI(on) { const a = $('#chIn'), b = $('#chR'); if (a) a.hidden = on; if (b) b.hidden = !on; const t = $('#chRt'); if (t) t.textContent = '0:00'; }

/* تشغيل الرسائل الصوتية (مشغّل واحد) */
const PLAY = { a: new Audio(), path: '' };
PLAY.a.ontimeupdate = PLAY.a.onplay = PLAY.a.onpause = PLAY.a.onended = () => {
  const v = $(`[data-v="${CSS.escape(PLAY.path)}"]`); if (!v) return; const d = +v.dataset.d || PLAY.a.duration || 1, done = PLAY.a.ended;
  v.querySelector('.vbar i').style.width = (done ? 0 : Math.min(100, PLAY.a.currentTime / d * 100)) + '%';
  v.querySelector('.vp').innerHTML = PLAY.a.paused || done ? CI.play : CI.pause;
  v.querySelector('.vd').textContent = mmss(done || PLAY.a.paused && !PLAY.a.currentTime ? d : PLAY.a.currentTime);
};
async function playVoice(path, dur) {
  if (PLAY.path === path && !PLAY.a.paused) return PLAY.a.pause();
  if (PLAY.path === path && PLAY.a.src && !PLAY.a.ended) return PLAY.a.play();
  const prev = PLAY.path; PLAY.a.pause(); PLAY.path = path;
  if (prev) { const v = $(`[data-v="${CSS.escape(prev)}"]`); if (v) { v.querySelector('.vp').innerHTML = CI.play; v.querySelector('.vbar i').style.width = '0%'; v.querySelector('.vd').textContent = mmss(+v.dataset.d); } }
  try { const m = (CH.msgs[CH.conv] || []).find(x => x.path === path), u = (m && m.local) || await mediaURL(path); if (PLAY.path !== path) return; PLAY.a.src = u; await PLAY.a.play(); }
  catch (e) { toast('ما قدرت أشغّل الرسالة الصوتية' + (e.name === 'NotSupportedError' ? ': صيغتها ما يدعمها هالمتصفح' : ''), true); }
}
function lightbox(src) {
  const d = document.createElement('div'); d.className = 'lb'; d.innerHTML = `<img src="${src}" alt=""><div class="lbb"><a class="btn" href="${src}" download="eazyBIM-صورة.jpg">تنزيل</a><button class="btn ghost" style="background:#fff">إغلاق</button></div>`;
  d.onclick = e => { if (e.target.tagName !== 'A') d.remove(); }; document.body.appendChild(d);
}
function updateBadges() {
  const u = chatUnread();
  $$('[data-chat]').forEach(b => { let s = b.querySelector('.cnt,.dot'); if (!u) { s && s.remove(); return; } if (!s) { s = document.createElement('span'); s.className = b.classList.contains('iconbtn') ? 'dot' : 'cnt'; b.appendChild(s); } s.textContent = u; });
  titleBadge();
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
    if (me && db.members) {
      let changed = DEMO;
      if (!DEMO) { const h = await chatHead(), first = !CH.head; changed = h !== CH.head; CH.head = h; if (changed && !first && h !== lastHead) refresh(false, h); }
      if (changed) {
        const before = chatUnread(), prevIdx = JSON.parse(JSON.stringify(db.chat || {})), r = await store.get('data/chat.json'); db.chat = r.text ? JSON.parse(r.text) : {};
        if (CH.open) {
          const c = CH.conv && db.chat[CH.conv], have = CH.conv && (CH.msgs[CH.conv] || []).filter(m => !m.pending && !m.fail).length;
          if (c && c.n !== have) { await loadConv(CH.conv); renderMsgs(); }
          if (CH.conv) markRead(CH.conv);
          await prefetch();
        }
        const after = chatUnread();
        if (after > before) await chatNotify(prevIdx);
        updateBadges();
      }
    }
  } catch (e) { }
  CH.busy = false; CH.t = setTimeout(chatTick, CH.open ? 5000 : 30000);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && me) chatTick(); });
/* إشعار لكل محادثة وصلتها رسالة جديدة: اسم المرسل ونص الرسالة */
async function chatNotify(prev) {
  const viewing = CH.open && CH.conv && document.visibilityState === 'visible' && document.hasFocus();
  const L = convList().filter(c => c.last && c.last.by !== me && unreadOf(c) && (c.last.n || 0) > ((prev[c.id] || {}).n || 0) && !(viewing && CH.conv === c.id)).slice(0, 3);
  for (const c of L) {
    let lm = null; try { const r = await store.get(chPath(c.id)); const M = r.text ? JSON.parse(r.text) : []; lm = M[M.length - 1]; } catch { }
    const who = (lm && lm.by) || c.last.by, txt = !lm ? 'رسالة جديدة' : lm.kind === 'img' ? '📷 صورة' + (lm.text ? ': ' + lm.text : '') : lm.kind === 'voice' ? '🎤 رسالة صوتية' : lm.text || 'رسالة جديدة';
    notify({ title: c.group ? `💬 ${who} في ${c.name}` : `💬 ${who}`, body: txt.slice(0, 160), icon: '💬', sound: 'msg', tag: 'chat-' + c.id, target: { chat: c.id } });
  }
}
/* نغمة قصيرة للرسالة الجديدة */
function chatBeepOld() { try { const a = chatBeep.ac = chatBeep.ac || new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(880, a.currentTime); o.frequency.setValueAtTime(1320, a.currentTime + .09); g.gain.setValueAtTime(.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(.18, a.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .28); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .3); } catch { } }
