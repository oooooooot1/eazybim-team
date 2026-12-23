/* نظام فريق eazyBIM: تقرير الإنجازات PDF. للسوبر أدمن بس، كل واحد لفريقه، وسوبر المدير لأي فريق أو للكل */
'use strict';
const RPD = { day: ['اليوم', 'تقرير إنجازات اليوم'], week: ['آخر 7 أيام', 'تقرير إنجازات الأسبوع'], month: ['آخر 30 يوم', 'تقرير إنجازات الشهر'] };
const canReport = () => isLead();
const repTeams = () => isSuper() ? [...MTEAMS, ['', 'كل الفرق']] : MTEAMS.filter(([t]) => t === myScope());
const repName = t => t ? mtName(t) : 'كل الفرق';

/* يجمع المحتوى من المهام وإنجازات اليوم. لتاريخ قديم: اللي خلص بعده ينحسب «متبقي» */
function repData(team, kind, d) {
  const from = kind === 'day' ? d : addDays(d, kind === 'week' ? -6 : -29);
  const mine = t => !team || (t.owner ? inTeam(t.owner, team) : t.team === team);
  const T = (db.tasks || []).filter(t => mine(t) && (t.createdAt || '').slice(0, 10) <= d), clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const isDone = t => t.status === 'مكتملة', later = t => isDone(t) && t.doneAt && t.doneAt > d;
  const done = T.filter(t => isDone(t) && t.doneAt && t.doneAt >= from && t.doneAt <= d).sort((a, b) => a.doneAt < b.doneAt ? -1 : a.doneAt > b.doneAt ? 1 : 0).map(t => clean(t.title));
  (db.daily || []).filter(r => r.date >= from && r.date <= d && (!team || inTeam(r.member, team))).forEach(r => (r.did || '').split('\n').forEach(x => done.push(clean(x.replace(/^\s*[•✓\-]\s*/, '')))));
  const doing = T.filter(t => ['قيد التنفيذ', WAIT, 'بانتظار رد'].includes(t.status)).map(t => clean(t.title));
  const left = [...sortTasks(T.filter(t => t.status === 'لم تبدأ')), ...T.filter(later)].map(t => clean(t.title));
  const uniq = a => [...new Set(a.filter(Boolean))];
  return { from, done: uniq(done), doing: uniq(doing), left: uniq(left) };
}

/* ---------- الرسم: صفحة A4 بالنقاط (595×842) ---------- */
const RPW = 595, RPH = 842, RPX = 3.5;
let repLogo = null;
async function repReady() {
  await Promise.all([400, 600, 700, 800].map(w => document.fonts.load(`${w} 20px Cairo`, 'تقرير 123 eazyBIM').catch(() => 0)));
  if (!repLogo) repLogo = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('ما قدرت أحمّل صورة الاسم')); i.src = 'assets/name.png'; });
}
function repDraw(R) {
  const pages = []; let g, y; const L = 45.5, Rt = 549.5, BOT = 780;
  const font = (w, s) => { g.font = `${w} ${s}px Cairo, "Segoe UI", sans-serif`; };
  const text = (s, x, yy, o = {}) => { font(o.w || 400, o.s || 11); g.fillStyle = o.c || '#0B1F3A'; g.textAlign = o.a || 'right'; g.direction = o.ltr ? 'ltr' : 'rtl'; g.fillText(s, x, yy); };
  const box = (x, yy, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, yy); g.arcTo(x + w, yy, x + w, yy + h, r); g.arcTo(x + w, yy + h, x, yy + h, r); g.arcTo(x, yy + h, x, yy, r); g.arcTo(x, yy, x + w, yy, r); g.closePath(); g.fill(); };
  const wrap = (s, w) => { font(400, 11); const out = []; let cur = '';
    for (let word of s.split(' ')) {
      while (g.measureText(word).width > w) { let n = word.length; while (n > 1 && g.measureText(word.slice(0, n)).width > w) n--; if (cur) { out.push(cur); cur = ''; } out.push(word.slice(0, n)); word = word.slice(n); }
      const t = cur ? cur + ' ' + word : word; if (g.measureText(t).width > w) { out.push(cur); cur = word; } else cur = t;
    }
    if (cur) out.push(cur); return out; };
  const newPage = () => {
    const c = document.createElement('canvas'); c.width = Math.round(RPW * RPX); c.height = Math.round(RPH * RPX); g = c.getContext('2d'); g.scale(RPX, RPX); pages.push(c);
    g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, RPW, RPH);
    const first = pages.length === 1, hh = first ? 111.5 : 52, gr = g.createLinearGradient(0, 0, RPW, 0); gr.addColorStop(0, '#22C3E6'); gr.addColorStop(1, '#015AAC');
    g.fillStyle = '#F4F6FB'; g.fillRect(0, 0, RPW, hh); g.fillStyle = gr; g.fillRect(0, hh, RPW, first ? 4.8 : 3);
    const lw = first ? 141 : 84, lh = lw * repLogo.height / repLogo.width; g.drawImage(repLogo, 48, first ? 34 : (hh - lh) / 2, lw, lh);
    if (first) { text(R.title, Rt, 57, { w: 800, s: 25 }); text(R.sub, Rt, 83, { s: 12, c: '#5B6B80' }); y = 133; }
    else { text(`${R.title} · تابع`, Rt, 31, { w: 700, s: 13 }); y = 76; }
  };
  newPage();
  [[R.done.length, 'مهام مُنجزة', 389], [R.doing.length, 'قيد التنفيذ', 217.2], [R.left.length, 'مهام متبقية', 45.5]].forEach(([n, l, x]) => { box(x, 133, 160.6, 60.5, 7, '#F4F6FB'); text(String(n), x + 80.3, 159.5, { w: 800, s: 20, c: '#015AAC', a: 'center' }); text(l, x + 80.3, 180, { s: 9.5, c: '#5B6B80', a: 'center' }); });
  y = 213.5;
  const head = (t, c, more) => { box(540.8, y, 8.8, 19.4, 2.4, c); text(t + (more ? ' (تابع)' : ''), 532, y + 15, { w: 700, s: 14 }); g.fillStyle = '#CDD5E0'; g.fillRect(L, y + 28.4, Rt - L, 1.3); y += 42.6; };
  const need = (h, t, c) => { if (y + h > BOT) { newPage(); if (t) head(t, c, true); } };
  const rows = (t, c, list, pill, bg, fg) => { if (y + 64 > BOT) newPage(); head(t, c);
    if (!list.length) { text('لا يوجد', Rt, y + 11, { c: '#97A3B6' }); y += 21; }
    list.forEach(s => { const W = wrap(s, 440), h = 21 + (W.length - 1) * 16; need(h, t, c); box(495.8, y, 53.8, 15.8, 7.9, bg); text(pill, 522.7, y + 10.8, { w: 700, s: 8.5, c: fg, a: 'center' }); W.forEach((l, i) => text(l, 487, y + 10.6 + i * 16)); y += h; });
    y += 10.5; };
  rows('المُنجز', '#015AAC', R.done, 'تم', '#E3F6EC', '#1B7A4A');
  rows('قيد التنفيذ', '#015AAC', R.doing, 'جاري', '#FFF4DC', '#A66A00');
  if (y + 64 > BOT) newPage(); head('المتبقي', '#22C3E6');
  if (!R.left.length) text('لا يوجد', Rt, y + 11, { c: '#97A3B6' });
  for (let i = 0; i < R.left.length; i += 2) {
    const A = [R.left[i], R.left[i + 1]].map(s => s ? wrap(s, 224) : []), h = 20.5 + (Math.max(A[0].length, A[1].length) - 1) * 16; need(h, 'المتبقي', '#22C3E6');
    A.forEach((W, k) => { if (!W.length) return; const x = k ? 289 : 549.5; g.fillStyle = '#22C3E6'; g.beginPath(); g.arc(x - 3.2, y + 9.2, 3.2, 0, 7); g.fill(); W.forEach((l, j) => text(l, x - 15, y + 11 + j * 16)); }); y += h;
  }
  pages.forEach((c, i) => { g = c.getContext('2d'); g.fillStyle = '#EEF1F6'; g.fillRect(0, 792.5, RPW, .8); text(`eazyBIM · ${R.team}`, Rt, 820, { s: 9, c: '#97A3B6' }); text(R.foot, L, 820, { s: 9, c: '#97A3B6', a: 'left', ltr: true }); if (pages.length > 1) text(`${i + 1} / ${pages.length}`, RPW / 2, 820, { s: 9, c: '#97A3B6', a: 'center', ltr: true }); });
  return pages;
}
/* PDF بسيط: كل صفحة صورة A4 بدقة طباعة، بدون مكتبات */
async function repPDF(pages, title) {
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, f) => { off[n] = len; add(`${n} 0 obj\n`); f(); add('\nendobj\n'); };
  const hex = 'FEFF' + [...Array(title.length)].map((_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase(), N = pages.length;
  add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, () => add('<</Type/Catalog/Pages 2 0 R/Lang(ar)/ViewerPreferences<</Direction/R2L/DisplayDocTitle true>>>>'));
  obj(2, () => add(`<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`));
  obj(3, () => add(`<</Title<${hex}>/Creator(eazyBIM)>>`));
  for (let i = 0; i < N; i++) {
    const c = pages[i], k = 4 + i * 3, url = c.toDataURL('image/jpeg', .95); if (!url.startsWith('data:image/jpeg')) throw new Error('ما قدرت أجهّز الملف، جرّب مرة ثانية');
    const jpg = b64Bytes(url.slice(url.indexOf(',') + 1)), cs = `q ${RPW} 0 0 ${RPH} 0 0 cm /P Do Q`;
    obj(k, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${RPW} ${RPH}]/Resources<</XObject<</P ${k + 1} 0 R>>>>/Contents ${k + 2} 0 R>>`));
    obj(k + 1, () => { add(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); add(jpg); add('\nendstream'); });
    obj(k + 2, () => add(`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`));
  }
  const x = len, n = 4 + N * 3; add(`xref\n0 ${n}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

/* ---------- النافذة: اختيار، تعديل، معاينة، تنزيل ---------- */
function reportModal(p = {}) {
  if (!canReport()) return;
  const TM = repTeams(); if (!TM.length) return toast('ما لك فريق تطلّع تقريره', true);
  const st = { team: TM.some(x => x[0] === p.team) ? p.team : TM[0][0], kind: 'day', d: p.d || today() }; let pages = [], seq = 0, tm = 0;
  const area = (k, l, h) => `<label class="rpf"><b>${l} <span class="pill grey" id="n_${k}">0</span></b><textarea id="r_${k}" rows="5" placeholder="${h}"></textarea></label>`;
  modal(`<h2>${ic('reports')} تقرير الإنجازات</h2>
    <div class="rpt"><div>
      <div class="rps">${TM.length > 1 ? `<select id="rTeam" aria-label="الفريق">${TM.map(([v, l]) => `<option value="${esc(v)}" ${v === st.team ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : `<span class="pill">${esc(TM[0][1])}</span>`}
        <select id="rKind" aria-label="الفترة">${Object.entries(RPD).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select><input type="date" id="rDate" aria-label="التاريخ" value="${st.d}" max="${today()}"></div>
      <div class="hint">انعبّى من مهام الفريق وإنجازاته. كل سطر = بند، عدّل أو احذف أو زِد براحتك. التعديل للتقرير بس، ما يغيّر المهام.</div>
      ${area('done', 'المُنجز', 'ما خلصت مهام بهالفترة')}${area('doing', 'قيد التنفيذ', 'ما فيه شي قيد التنفيذ')}${area('left', 'المتبقي', 'ما بقى شي')}
    </div><div class="rpv" id="rPrev"><div class="muted">أجهّز المعاينة…</div></div></div>
    <div class="acts"><button class="btn" id="rGo" disabled>${ic('download', 'sm')} نزّل PDF</button><button class="btn ghost" id="cx">إغلاق</button></div>`, close => {
    const F = ['done', 'doing', 'left'], lines = k => $('#r_' + k).value.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const draw = async () => { const my = ++seq; clearTimeout(tm);
      try {
        await repReady(); if (my !== seq || !$('#rPrev')) return;
        const from = repData(st.team, st.kind, st.d).from, R = { title: RPD[st.kind][1], team: repName(st.team), sub: `${repName(st.team)} · ${st.kind === 'day' ? longDay(st.d) : `من ${dShort(from)} إلى ${longDay(st.d)}`}`, foot: st.d.split('-').join(' / ') };
        F.forEach(k => { R[k] = lines(k); $('#n_' + k).textContent = R[k].length; });
        pages = repDraw(R); $('#rPrev').replaceChildren(...pages); $('#rGo').disabled = false;
      } catch (e) { console.error(e); toast(errMsg(e), true); } };
    const fill = () => { const D = repData(st.team, st.kind, st.d); F.forEach(k => { $('#r_' + k).value = D[k].join('\n'); }); draw(); };
    $('#cx').onclick = close;
    if ($('#rTeam')) $('#rTeam').onchange = e => { st.team = e.target.value; fill(); };
    $('#rKind').onchange = e => { st.kind = e.target.value; fill(); };
    $('#rDate').onchange = e => { st.d = !e.target.value || e.target.value > today() ? today() : e.target.value; e.target.value = st.d; fill(); };
    F.forEach(k => { $('#r_' + k).oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 350); }; });
    $('#rGo').onclick = async () => { const b = $('#rGo'); b.disabled = true;
      try { await draw(); const nm = `تقرير-إنجازات-${st.kind === 'day' ? '' : st.kind === 'week' ? 'أسبوع-' : 'شهر-'}${repName(st.team).replace(/\s+/g, '-')}-${st.d}`; dl(await repPDF(pages, nm), nm + '.pdf'); toast('نزل التقرير'); track(`طلّع تقرير إنجازات ${repName(st.team)} (${st.d})`); }
      catch (e) { console.error(e); toast(errMsg(e), true); } if ($('#rGo')) $('#rGo').disabled = false; };
    fill();
  }, true);
}
