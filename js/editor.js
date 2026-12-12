/* نظام فريق eazyBIM: المحاضر (مفكرة زي Word داخل النظام) */
'use strict';
let ED = { id: null };
const newED = id => ({ id, html: null, sha: undefined, dirty: false, saving: false, again: false, locked: false, metaDone: false, force: false, timer: null });
const docPath = id => `data/minutes/${id}.html`;
const docMeta = () => (db.minutes || []).find(m => m.id === ED.id) || {};
const LOCK_MS = 10 * 60e3;
const lockedByOther = m => m && m.lock && m.lock.by !== me && Date.now() - new Date(m.lock.at) < LOCK_MS;
const editorBusy = () => route === 'minutes' && ED.id && (ED.dirty || ED.saving || ED.locked);

/* تنظيف النص (قائمة مسموحة) عشان أي لصق من Word أو الويب يطلع نظيف وآمن */
const ALLOW = new Set(['P', 'BR', 'H1', 'H2', 'H3', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SPAN', 'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'HR', 'A', 'MARK', 'SUB', 'SUP', 'BLOCKQUOTE']);
const MAPT = { DIV: 'P', FONT: 'SPAN', H4: 'H3', H5: 'H3', H6: 'H3', SECTION: 'P', ARTICLE: 'P' };
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'META', 'LINK', 'TITLE', 'SVG', 'IMG', 'VIDEO', 'AUDIO', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'FORM', 'CANVAS', 'NOSCRIPT', 'TEMPLATE', 'XML']);
const STY = ['color', 'background-color', 'text-align', 'font-weight', 'font-style', 'text-decoration-line'];
function clean(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const walk = node => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 3) continue;
      if (ch.nodeType !== 1) { ch.remove(); continue; }
      const tag = ch.tagName.toUpperCase();
      if (DROP.has(tag) || tag.includes(':') && !ch.textContent.trim()) { ch.remove(); continue; }
      let el = ch;
      if (MAPT[tag]) { el = doc.createElement(MAPT[tag]); if (ch.getAttribute('style')) el.setAttribute('style', ch.getAttribute('style')); if (tag === 'FONT' && ch.getAttribute('color')) el.style.color = ch.getAttribute('color'); el.append(...ch.childNodes); ch.replaceWith(el); }
      else if (!ALLOW.has(tag)) { walk(ch); ch.replaceWith(...ch.childNodes); continue; }
      const mention = el.classList && el.classList.contains('mention');
      for (const a of [...el.attributes]) {
        const n = a.name.toLowerCase();
        if (n === 'style' || (n === 'href' && el.tagName === 'A' && /^https?:/i.test(a.value)) || n === 'colspan' || n === 'rowspan' || (mention && ['class', 'data-m', 'contenteditable'].includes(n))) continue;
        el.removeAttribute(a.name);
      }
      if (el.hasAttribute('style')) {
        const out = STY.map(p => [p, el.style.getPropertyValue(p)]).filter(([p, v]) => v && !/url\(|expression|var\(/i.test(v) && !(p === 'font-weight' && /normal|400/.test(v)) && !(p === 'font-style' && v === 'normal') && !(p === 'text-align' && /start|right/.test(v)) && !(p === 'background-color' && /transparent|rgba\(0, 0, 0, 0\)|white|#fff\b|rgb\(255, 255, 255\)/.test(v)));
        out.length ? el.setAttribute('style', out.map(([p, v]) => `${p}:${v}`).join(';')) : el.removeAttribute('style');
      }
      if (el.tagName === 'A') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); }
      walk(el);
      if (el.tagName === 'SPAN' && !el.attributes.length) el.replaceWith(...el.childNodes);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML.replace(/<p>\s*<\/p>/g, '<p><br></p>');
}
function exportDoc(title, html) {
  const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:'Sakkal Majalla','Traditional Arabic',Arial;font-size:16pt;direction:rtl}h1{font-size:20pt}h2{text-align:center;text-decoration:underline;font-size:17pt}td,th{border:1px solid #999;padding:4pt}table{border-collapse:collapse}.mention{color:#1565D8;font-weight:bold}</style></head><body dir="rtl">${html}</body></html>`;
  dl(new Blob(['﻿', doc], { type: 'application/msword' }), `${title.replace(/[\\/:*?"<>|]/g, '-')}.doc`);
}

/* ---------- الصفحة ---------- */
const AL = d => `<svg class="i sm" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
function pMinutes() {
  const M = db.minutes || [], id = q.id && M.some(m => m.id === q.id) ? q.id : (M[0] || {}).id, m = M.find(x => x.id === id);
  return `${ph('minutes', 'الاجتماعات والمحاضر', 'مفكرة الاجتماعات: تكتب فيها زي Word، وتنحفظ لحالها، وأي سطر يصير مهمة أو قرار', isLead() ? `<button class="btn" id="newDoc">${ic('plus')} محضر جديد</button>` : '')}
  <div class="wd"><div class="card docs" style="padding:12px"><div style="font-weight:800;color:var(--navy);padding:4px 8px 8px">المحاضر (${M.length})</div>
      ${M.map(x => `<div class="di ${x.id === id ? 'on' : ''}" data-doc="${x.id}">${ic('word')}<div style="min-width:0"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.title)}</div><small>${esc(AUDL[audOf(x)] || audOf(x))} · ${esc(x.updatedBy || x.createdBy || '')} · ${esc(nice((x.updatedAt || x.createdAt || '').slice(0, 10)))}${lockedByOther(x) ? ' · ✎ ' + esc(x.lock.by) : ''}</small></div></div>`).join('') || '<div class="empty">ما فيه محاضر</div>'}
      <div class="outline" id="outline"></div></div>
    <div style="min-width:0">${m ? `<div id="lockArea"></div>
      <div class="ribbon" id="rb">
        <div class="grp"><button data-c="undo" title="تراجع (Ctrl+Z)">↶</button><button data-c="redo" title="إعادة (Ctrl+Y)">↷</button></div>
        <div class="grp"><select id="blk" title="نوع السطر"><option value="p">نص عادي</option><option value="h1">عنوان رئيسي</option><option value="h2">عنوان اجتماع</option><option value="h3">عنوان فرعي</option></select></div>
        <div class="grp"><button data-c="bold" title="عريض (Ctrl+B)"><b>B</b></button><button data-c="italic" title="مائل (Ctrl+I)"><i style="font-family:serif">I</i></button><button data-c="underline" title="تسطير (Ctrl+U)"><u>U</u></button><button data-c="strikeThrough" title="يتوسطه خط"><s>S</s></button></div>
        <div class="grp"><button data-color="#EE0000" title="أحمر = تم / خلص"><span class="sw" style="background:#EE0000"></span>تم</button><button data-color="#0070C0" title="أزرق = قيد العمل"><span class="sw" style="background:#0070C0"></span>قيد العمل</button><button data-color="#111111" title="أسود = عام / لسه ما انسوى"><span class="sw" style="background:#111"></span>عام / لسه</button><button data-hl="#FFE066" title="أصفر = يحتاج تركيز"><span class="sw" style="background:#FFE066"></span>يحتاج تركيز</button><button data-hl="#c8f7d4" title="تظليل أخضر"><span class="sw" style="background:#c8f7d4"></span></button><button data-hl="transparent" title="شيل التظليل">⌀</button></div>
        <div class="grp"><button data-c="insertOrderedList" title="قائمة مرقّمة">${AL('M10 6h11M10 12h11M10 18h11M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1')}</button><button data-c="insertUnorderedList" title="نقاط">${AL('M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01')}</button><button data-c="indent" title="مسافة للداخل (Tab)">${AL('M21 6H11M21 12H11M21 18H11M3 8l4 4-4 4')}</button><button data-c="outdent" title="مسافة للخارج (Shift+Tab)">${AL('M21 6H11M21 12H11M21 18H11M7 8l-4 4 4 4')}</button></div>
        <div class="grp"><button data-c="justifyRight" title="يمين">${AL('M21 6H3M21 12H9M21 18H7')}</button><button data-c="justifyCenter" title="وسط">${AL('M21 6H3M17 12H7M19 18H5')}</button><button data-c="justifyLeft" title="يسار">${AL('M3 6h18M3 12h12M3 18h14')}</button></div>
        <div class="grp"><button id="tick" title="علّم السطر خلص ✔️">✔️ تم</button><button id="meet" title="عنوان اجتماع جديد بتاريخ اليوم">${ic('plus', 'sm')} اجتماع جديد</button><button id="ment" title="اذكر شخص">@ ذكر</button><button id="tblB" title="جدول">${AL('M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18')}</button><button data-c="insertHorizontalRule" title="خط فاصل">―</button></div>
        <div class="grp"><button id="zBig" title="تكبير الصفحة: تاخذ الشاشة كاملة">⤢ تكبير</button><button id="zOut" title="تصغير الخط">A−</button><button id="zIn" title="تكبير الخط">A+</button></div>
        <div class="grp"><button id="exp" title="تنزيل كملف Word">${ic('word', 'sm')} Word</button><button id="prn" title="طباعة أو حفظ PDF">${ic('print', 'sm')}</button></div>
      </div>
      <div class="docbar"><input id="dTitle" value="${esc(m.title)}" style="width:auto;min-width:220px;padding:4px 10px;font-weight:800;color:var(--navy)" title="اسم المحضر">
        ${canWriteItem(m) && audOpts().length > 1 ? `<select id="dAud" title="لمين المحضر؟" style="width:auto;padding:4px 8px">${audOpts().map(([v, l]) => `<option value="${esc(v)}" ${audOf(m) === v ? 'selected' : ''}>لـ ${esc(l)}</option>`).join('')}</select>` : `<span class="pill grey">لـ ${esc(AUDL[audOf(m)] || audOf(m))}</span>`}
        <span id="dSt">…</span><span id="dWc"></span><span class="sp"></span>
        <span class="lgd"><span style="color:#EE0000">● تم</span><span style="color:#0070C0">● قيد العمل</span><span style="color:#111">● عام / لسه</span><span style="background:#FFE066;padding:0 6px;border-radius:8px">يحتاج تركيز</span></span>
        <input id="dFind" type="search" placeholder="ابحث في المحضر" style="width:170px;padding:4px 10px" value="${esc(q.find || '')}">
        ${canDel(m) ? `<button class="btn ghost sm" id="dDel" title="حذف المحضر">${ic('trash', 'sm')}</button>` : ''}</div>
      <div class="desk"><div class="paper" id="paper" contenteditable="false" spellcheck="false"><div class="empty">يحمّل المحضر…</div></div></div>`
      : `<div class="card empty">ما فيه محضر. سوِّ واحد جديد.</div>`}</div></div>`;
}
pMinutes.bind = async () => {
  const nd = $('#newDoc'); if (nd) nd.onclick = newDocModal;
  $$('[data-doc]').forEach(e => e.onclick = () => go('minutes', { id: e.dataset.doc }));
  const M = db.minutes || [], id = q.id && M.some(m => m.id === q.id) ? q.id : (M[0] || {}).id;
  if (!id) return;
  if (ED.id !== id) { await flushRelease(); ED = newED(id); track('فتح محضر: ' + ((db.minutes || []).find(m => m.id === id) || {}).title); }
  if (ED.html == null) {
    try {
      const [r, mm] = await Promise.all([store.get(docPath(id)), store.get('data/minutes.json')]);
      if (mm.text) { db.minutes = JSON.parse(mm.text); project(); }
      ED.html = r.text ? clean(r.text) : '<h1>' + esc(docMeta().title || '') + '</h1><p><br></p>'; ED.sha = r.sha;
    } catch (e) { const p = $('#paper'); if (p) p.innerHTML = `<div class="empty">${esc(errMsg(e))}</div>`; return; }
    if (route !== 'minutes' || ED.id !== id || !$('#paper')) return;
  }
  setupPaper();
};
function setStatus(t, err) { const s = $('#dSt'); if (s) { s.textContent = t; s.style.color = err ? 'var(--red)' : ''; } }
function setupPaper() {
  const paper = $('#paper'), m = docMeta();
  paper.innerHTML = ED.html;
  const other = lockedByOther(m) && !ED.force;
  const ro = !canWriteItem(m); paper.contentEditable = other || ro ? 'false' : 'true'; if (ro) { $('#dTitle').readOnly = true; $('#rb').hidden = true; }
  const da = $('#dAud'); if (da) da.onchange = () => act(() => mutate('minutes', arr => { const x = arr.find(a => a.id === m.id); if (x) x.team = da.value; }, `المحضر «${m.title}» صار لـ ${AUDL[da.value]}`), `المحضر صار لـ ${AUDL[da.value]}`);
  $('#lockArea').innerHTML = other ? `<div class="lockbar">${ic('edit')} ${esc(m.lock.by)} يكتب في هالمحضر الحين (${esc(stamp(m.lock.at))}). تقدر تقرأ، والتعديل يفتح لما يخلص.<span style="flex:1"></span><button class="btn ghost sm" id="rl">${ic('refresh', 'sm')} تحديث</button>${isSuper() ? `<button class="btn sm" id="force">افتحه للتعديل على أي حال</button>` : ''}</div>` : '';
  $('#rb').style.opacity = other ? .45 : 1; $('#rb').style.pointerEvents = other ? 'none' : '';
  if (other) { $('#rl').onclick = () => { ED.html = null; render(); }; const f = $('#force'); if (f) f.onclick = () => { ED.force = true; render(); }; }
  setStatus(ED.dirty ? 'تعديلات ما انحفظت…' : `محفوظ${m.updatedBy ? ' · آخر تعديل ' + m.updatedBy + ' ' + stamp(m.updatedAt) : ''}`);
  outline(); wc();
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { }

  paper.addEventListener('input', () => { ED.html = paper.innerHTML; ED.dirty = true; ED.locked = true; setStatus('يكتب…'); clearTimeout(ED.timer); ED.timer = setTimeout(saveDoc, 2000); clearTimeout(outline.t); outline.t = setTimeout(() => { outline(); wc(); }, 600); });
  paper.addEventListener('paste', e => {
    e.preventDefault(); const d = e.clipboardData, h = d.getData('text/html');
    const html = h ? clean(h.replace(/^[\s\S]*<!--StartFragment-->|<!--EndFragment-->[\s\S]*$/g, '')) : esc(d.getData('text/plain')).replace(/\r?\n/g, '<br>');
    document.execCommand('insertHTML', false, html);
  });
  paper.addEventListener('keydown', e => {
    if (e.key === 'Tab') { e.preventDefault(); document.execCommand(e.shiftKey ? 'outdent' : 'indent'); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); clearTimeout(ED.timer); saveDoc(); }
  });
  paper.addEventListener('mouseup', () => setTimeout(selPop, 10));
  paper.addEventListener('keyup', e => { if (e.shiftKey) selPop(); });
  document.onselectionchange = () => { if (route !== 'minutes' || !$('#rb')) return; const s = getSelection(); if (!s.rangeCount || !paper.contains(s.anchorNode)) return; ED.range = s.getRangeAt(0).cloneRange(); rbState(); };

  const keep = e => e.preventDefault();
  $$('#rb button').forEach(b => b.addEventListener('mousedown', keep));
  const restore = () => { paper.focus(); if (ED.range) { const s = getSelection(); s.removeAllRanges(); s.addRange(ED.range); } };
  const run = (c, v) => { restore(); document.execCommand(c, false, v); paper.dispatchEvent(new Event('input')); rbState(); };
  $$('[data-c]').forEach(b => b.onclick = () => run(b.dataset.c));
  $$('[data-color]').forEach(b => b.onclick = () => { restore(); document.execCommand('styleWithCSS', false, true); document.execCommand('foreColor', false, b.dataset.color); document.execCommand('styleWithCSS', false, false); paper.dispatchEvent(new Event('input')); });
  $$('[data-hl]').forEach(b => b.onclick = () => { restore(); document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, b.dataset.hl); document.execCommand('styleWithCSS', false, false); paper.dispatchEvent(new Event('input')); });
  $('#blk').onchange = () => run('formatBlock', '<' + $('#blk').value + '>');
  $('#tick').onclick = () => { restore(); toggleTick(); };
  const zApply = () => { const z = +(localStorage.getItem('ez_dz') || 1); document.body.classList.toggle('docbig', localStorage.getItem('ez_dbig') === '1'); paper.style.zoom = z; $('#zBig').classList.toggle('act', localStorage.getItem('ez_dbig') === '1'); $('#zBig').textContent = localStorage.getItem('ez_dbig') === '1' ? '⤡ رجّعها' : '⤢ تكبير'; };
  $('#zBig').onclick = () => { const on = localStorage.getItem('ez_dbig') !== '1'; localStorage.setItem('ez_dbig', on ? '1' : '0'); if (on && +(localStorage.getItem('ez_dz') || 1) < 1.2) localStorage.setItem('ez_dz', '1.2'); if (!on) localStorage.setItem('ez_dz', '1'); zApply(); };
  const zStep = d => { const z = Math.min(1.8, Math.max(.8, Math.round((+(localStorage.getItem('ez_dz') || 1) + d) * 10) / 10)); localStorage.setItem('ez_dz', z); zApply(); };
  $('#zIn').onclick = () => zStep(.1); $('#zOut').onclick = () => zStep(-.1);
  zApply();
  $('#meet').onclick = () => {
    const d = new Date(), h = document.createElement('h2'), ol = document.createElement('ol'), li = document.createElement('li');
    h.textContent = `اجتماع ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; li.innerHTML = '<br>'; ol.appendChild(li);
    paper.append(h, ol); paper.focus(); const r = document.createRange(); r.setStart(li, 0); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    h.scrollIntoView({ block: 'center', behavior: 'smooth' }); paper.dispatchEvent(new Event('input'));
  };
  $('#ment').onclick = e => popOver(e.currentTarget, `<h4>اذكر شخص</h4>${names().map(n => `<div class="pi" data-mn="${esc(n)}">${av(n, 28)}<b>${esc(n)}</b></div>`).join('')}`, p => {
    $$('[data-mn]', p).forEach(x => x.onclick = () => { closePop(); restore(); document.execCommand('insertHTML', false, `<span class="mention" contenteditable="false" data-m="${esc(x.dataset.mn)}">@${esc(x.dataset.mn)}</span>&nbsp;`); paper.dispatchEvent(new Event('input')); });
  });
  $('#tblB').onclick = () => run('insertHTML', `<table><tbody>${'<tr>' + '<td><br></td>'.repeat(3) + '</tr>'}${('<tr>' + '<td><br></td>'.repeat(3) + '</tr>').repeat(2)}</tbody></table><p><br></p>`);
  $('#exp').onclick = () => exportDoc(docMeta().title || 'محضر', clean(paper.innerHTML));
  $('#prn').onclick = () => window.print();
  const ti = $('#dTitle'); ti.onchange = () => { const t = ti.value.trim(); if (!t) return (ti.value = docMeta().title); act(() => mutate('minutes', arr => { const x = arr.find(a => a.id === ED.id); x.title = t; x.updatedBy = me; x.updatedAt = nowStamp(); }, `غيّر اسم محضر إلى «${t}»`), 'انحفظ الاسم'); };
  const fi = $('#dFind'); fi.onkeydown = e => { if (e.key === 'Enter' && fi.value) { paper.focus(); if (!window.find || !window.find(fi.value, false, false, true)) toast('ما لقيته'); } };
  if (q.find) setTimeout(() => { if (window.find) { getSelection().removeAllRanges(); window.find(q.find, false, false, true); } }, 50);
  const dd = $('#dDel'); if (dd) dd.onclick = deleteDoc;
}
function rbState() {
  ['bold', 'italic', 'underline', 'strikeThrough', 'insertOrderedList', 'insertUnorderedList'].forEach(c => { const b = $(`[data-c="${c}"]`); if (b) b.classList.toggle('act', document.queryCommandState(c)); });
  const v = (document.queryCommandValue('formatBlock') || 'p').toLowerCase(), s = $('#blk'); if (s) s.value = ['h1', 'h2', 'h3'].includes(v) ? v : 'p';
}
function outline() {
  const o = $('#outline'), p = $('#paper'); if (!o || !p) return;
  const H = [...p.querySelectorAll('h1,h2')];
  o.innerHTML = H.length ? `<div class="muted" style="font-size:12px;font-weight:700;padding:0 8px 4px">الفهرس</div>` + H.map((h, i) => `<a class="${h.tagName.toLowerCase()}" data-h="${i}">${esc(h.textContent.trim().slice(0, 60) || '—')}</a>`).join('') : '';
  $$('[data-h]', o).forEach(a => a.onclick = () => H[+a.dataset.h].scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
function wc() { const p = $('#paper'), w = $('#dWc'); if (p && w) { const n = (p.innerText.match(/\S+/g) || []).length, items = p.querySelectorAll('li').length; w.textContent = `${n} كلمة · ${items} بند`; } }
function toggleTick() {
  const s = getSelection(); if (!s.rangeCount) return; let n = s.anchorNode; const paper = $('#paper');
  while (n && n !== paper && !(n.nodeType === 1 && /^(LI|P|H1|H2|H3|TD)$/.test(n.tagName))) n = n.parentNode;
  if (!n || n === paper) return;
  const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), T = []; while (tw.nextNode()) T.push(tw.currentNode);
  const hit = T.reverse().find(t => t.nodeValue.includes('✔️'));
  if (hit) { const i = hit.nodeValue.lastIndexOf('✔️'); hit.nodeValue = (hit.nodeValue.slice(0, i) + hit.nodeValue.slice(i + 2)).replace(/\s+$/, ''); }
  else { const last = T[0]; if (last && last.parentNode !== n) last.nodeValue = last.nodeValue.replace(/\s+$/, '') + ' ✔️'; else n.appendChild(document.createTextNode(' ✔️')); }
  paper.dispatchEvent(new Event('input'));
}

/* تحديد نص ← مهمة أو قرار */
function selPop() {
  const old = $('#selpop'); if (old) old.remove();
  const s = getSelection(), paper = $('#paper'); if (!s.rangeCount || s.isCollapsed || !paper || !paper.contains(s.anchorNode)) return;
  const text = s.toString().replace(/\s+/g, ' ').trim(); if (text.length < 3) return; if (!canWriteItem(docMeta())) return;
  const r = s.getRangeAt(0).getBoundingClientRect(), p = document.createElement('div');
  p.className = 'selpop'; p.id = 'selpop';
  p.innerHTML = `<button data-sp="t">${ic('tasks', 'sm')} ← مهمة</button><button data-sp="o">${ic('orders', 'sm')} ← أمر/قرار</button>${paper.isContentEditable ? `<button data-sp="r" title="تم"><span class="sw" style="background:#EE0000"></span></button><button data-sp="b" title="قيد العمل"><span class="sw" style="background:#0070C0"></span></button><button data-sp="y" title="يحتاج تركيز"><span class="sw" style="background:#FFE066"></span></button><button data-sp="k">✔️</button>` : ''}`;
  document.body.appendChild(p);
  p.style.top = (r.top + scrollY - p.offsetHeight - 8) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px';
  const ctx = (() => { let n = s.anchorNode; while (n && n !== paper && !(n.nodeType === 1 && /^(LI|P|H1|H2|H3)$/.test(n.tagName))) n = n.parentNode; return n && n !== paper ? n.textContent : text; })();
  const who = (ctx.match(/\(([^)]+)\)/g) || []).map(x => x.slice(1, -1).trim()).find(x => names().includes(x)) || '';
  const col = getComputedStyle(s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode).color;
  const blue = /rgb\(0, 112, 192\)/.test(col), red = /rgb\(238, 0, 0\)/.test(col);
  const hl = (() => { let n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode; while (n && n !== paper) { const b = getComputedStyle(n).backgroundColor; if (/rgb\(255, 224, 102\)/.test(b)) return true; n = n.parentNode; } return false; })();
  const title = docMeta().title || 'محضر', clean_ = text.replace(/✔️/g, '').replace(/\(([^)]+)\)\s*$/, '').trim();
  p.onmousedown = e => e.preventDefault();
  $$('[data-sp]', p).forEach(b => b.onclick = () => {
    p.remove(); const k = b.dataset.sp;
    if (k === 't') taskModal(null, { title: clean_, details: `من «${title}»${who ? ' · طلبها ' + who : ''}`, requestedBy: who || me, source: `محضر ${ED.id}`, status: text.includes('✔️') || red ? 'مكتملة' : blue ? 'قيد التنفيذ' : 'لم تبدأ', ...(hl ? { priority: 'مرتفع' } : {}) });
    else if (k === 'o') orderModal(null, { text: clean_, who: who || 'أبو يوسف', type: blue ? 'قرار' : 'أمر/توجيه', minutes: ED.id, channel: 'اجتماع' });
    else if (k === 'k') toggleTick();
    else if (k === 'y') { document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, '#FFE066'); document.execCommand('styleWithCSS', false, false); paper.dispatchEvent(new Event('input')); }
    else { document.execCommand('styleWithCSS', false, true); document.execCommand('foreColor', false, k === 'r' ? '#EE0000' : '#0070C0'); document.execCommand('styleWithCSS', false, false); paper.dispatchEvent(new Event('input')); }
  });
  const off = e => { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('mousedown', off); } };
  setTimeout(() => document.addEventListener('mousedown', off), 0);
}

/* الحفظ التلقائي والقفل */
async function saveDoc() {
  if (ED.saving) { ED.again = true; return; }
  if (!ED.dirty || !ED.id) return;
  const id = ED.id, title = docMeta().title || id, html = clean(ED.html);
  ED.saving = true; ED.dirty = false; setStatus('يحفظ…');
  try {
    ED.sha = await store.put(docPath(id), html, ED.sha, `${me}: عدّل محضر «${title}»`);
    const m = docMeta();
    if (!ED.metaDone || !m.lock || m.lock.by !== me || Date.now() - new Date(m.lock.at) > 4 * 60e3) {
      ED.metaDone = true;
      await mutate('minutes', arr => { const x = arr.find(a => a.id === id); if (x) { x.lock = { by: me, at: nowStamp() }; x.updatedBy = me; x.updatedAt = nowStamp(); } }, `يكتب في «${title}»`);
    }
    if (ED.id === id) setStatus(ED.dirty ? 'يكتب…' : `محفوظ · ${new Date().toLocaleTimeString('ar-u-nu-latn', { hour: 'numeric', minute: '2-digit' })}`);
  } catch (e) {
    if (ED.id === id) ED.dirty = true;
    if (e.status === 409 || e.status === 422) { ED.saving = false; return conflict(); }
    setStatus('ما انحفظ: ' + errMsg(e), true); toast('المحضر ما انحفظ: ' + errMsg(e), true);
  }
  ED.saving = false; if (ED.again) { ED.again = false; saveDoc(); }
}
async function conflict() {
  const id = ED.id;
  const ok = await confirmBox('فيه نسخة أحدث من هالمحضر انحفظت من شخص ثاني الحين.<br>تحفظ نسختك فوقها؟ (لو لا: تنحمّل نسختهم وتضيع آخر تعديلاتك)', 'احفظ نسختي');
  if (ED.id !== id) return;
  if (ok) { const r = await store.get(docPath(id)); ED.sha = r.sha; ED.dirty = true; saveDoc(); }
  else { ED.html = null; ED.dirty = false; ED.locked = false; render(); }
}
async function flushRelease() {
  if (!ED.id) return; const id = ED.id, was = ED.locked;
  clearTimeout(ED.timer);
  if (ED.dirty) await saveDoc();
  if (was) mutate('minutes', arr => { const x = arr.find(a => a.id === id); if (x && x.lock && x.lock.by === me) x.lock = null; }, 'خلّص كتابة المحضر').catch(() => { });
  ED.locked = false;
}
function leaveEditor() {
  const s = $('#selpop'); if (s) s.remove();
  const next = location.hash.replace(/^#\/?/, '').split('?'), nid = new URLSearchParams(next[1] || '').get('id');
  if (ED.id && !(next[0] === 'minutes' && (!nid || nid === ED.id))) { flushRelease().then(() => { ED = { id: null }; }); }
  return true;
}
function releaseLock() { if (ED.id && ED.dirty) saveDoc(); }
window.addEventListener('beforeunload', e => { if (ED.dirty || ED.saving) { saveDoc(); e.preventDefault(); e.returnValue = ''; } });

function newDocModal() {
  const d = new Date();
  modal(`<h2>${ic('word')} محضر جديد</h2><div class="field"><label class="l">اسم المحضر</label><input id="nt" value="محضر اجتماع ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}"></div><div class="field"><label class="l">لمين المحضر؟ (مين يشوفه)</label><select id="na" ${audOpts().length < 2 ? 'disabled' : ''}>${audOpts().map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></div>
    <div class="hint">تقدر تبدأ بمحضر لكل موضوع (مثل «محضر نظام 3D») وتضيف فيه كل اجتماع تحت عنوانه، زي ملف Word.</div>
    <div class="acts"><button class="btn" id="sv">سوِّه</button><button class="btn ghost" id="cx">إلغاء</button></div>`, close => {
    $('#cx').onclick = close; $('#nt').select();
    $('#sv').onclick = async () => {
      const t = $('#nt').value.trim(), au = $('#na').value || 'الكل'; if (!t) return; close();
      const id = await act(async () => {
        const nid = nextId(RAW.minutes || db.minutes || [], 'M');
        await store.put(docPath(nid), `<h1>${esc(t)}</h1><h2>اجتماع ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}</h2><ol><li><br></li></ol>`, undefined, `${me}: محضر جديد «${t}»`);
        await mutate('minutes', arr => { arr.push({ id: nid, title: t, team: au, createdBy: me, createdAt: nowStamp(), updatedBy: me, updatedAt: nowStamp(), lock: null }); }, `محضر جديد «${t}»`);
        return nid;
      }, 'انسوّى المحضر');
      if (id) go('minutes', { id });
    };
  });
}
async function deleteDoc() {
  const m = docMeta(); if (!await confirmBox(`تحذف «${esc(m.title)}» نهائيًا؟ (يرجع من سجل GitHub بس)`, 'حذف')) return;
  const id = ED.id; clearTimeout(ED.timer); ED = { id: null };
  await act(async () => {
    const r = await store.get(docPath(id)); if (r.sha) await store.del(docPath(id), r.sha, `${me}: حذف محضر «${m.title}»`);
    await mutate('minutes', arr => { arr.splice(arr.findIndex(a => a.id === id), 1); }, `حذف محضر «${m.title}»`);
  }, 'انحذف');
  go('minutes', {});
}
