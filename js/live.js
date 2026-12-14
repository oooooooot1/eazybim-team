/* ===== v30: المنصة الحين — أرقام eazybim.com في لوحة التحكم =====
   المصدر: ops.platform (آخر أرقام محفوظة) أو رابط مباشر من المنصة (ops.platform.api) يتحدّث كل دقيقة.
   شكل الرابط المباشر (للمبرمجين): GET → {"at":"2026-12-14T11:50:00+03:00","active":1,
     "ranges":{"today":{...},"7d":{...},"30d":{...},"all":{...}}}
   وكل فترة: visits, unique, newV, ret, users, signups, views, conv */
const LRANGE = [['today', 'اليوم'], ['7d', '7 أيام'], ['30d', '30 يوم'], ['all', 'من البداية']];
const LFIELDS = [['active', 'نشطون الآن'], ['users', 'المستخدمون'], ['signups', 'حسابات جديدة'], ['visits', 'الزيارات'], ['unique', 'الزوار الفريدون'], ['views', 'مشاهدات الصفحات'], ['conv', 'التحويل إلى حساب']];
const LIVE = { data: null, ok: null, at: 0, timer: null };
const canLive = () => seeAll() || myScope() === 'التسويق';
const platOps = () => ((RAW.ops || db.ops || {}).platform) || {};
const fmtN = v => v === null || v === undefined || v === '' ? '—' : typeof v === 'number' ? v.toLocaleString('en-US') : esc(String(v));
function liveAgo(iso) {
  if (!iso) return ''; const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'الحين'; if (m < 60) return `قبل ${m} د`; const h = Math.round(m / 60); if (h < 24) return `قبل ${h} س`; return `قبل ${Math.round(h / 24)} يوم`;
}
function liveSrc() {
  const P = platOps();
  if (LIVE.data) return { live: true, at: LIVE.data.at || new Date(LIVE.at).toISOString(), r: LIVE.data.ranges || LIVE.data.r || {}, active: LIVE.data.active };
  return { live: false, at: P.at, r: P.r || {}, active: (P.r && P.r.today && P.r.today.active) };
}
function liveCard() {
  if (!canLive()) return '';
  const s = liveSrc(), rg = localStorage.getItem('ez_live_r') || 'today', R = s.r[rg] || {}, P = platOps();
  const cell = ([k, l]) => { const v = k === 'active' ? (s.active ?? R.active) : k === 'users' ? (R.users ?? LRANGE.map(([x]) => (s.r[x] || {}).users).find(u => u !== undefined)) : R[k]; return `<div class="lvc ${k === 'active' ? 'act' : ''}"><small>${l}</small><b>${fmtN(v)}</b>${k === 'active' ? '<span class="lvs">آخر 5 دقايق</span>' : k === 'users' ? '<span class="lvs">حسابات مسجّلة</span>' : ''}</div>`; };
  const st = s.live ? `<span class="lvdot on"></span> مباشر · ${liveAgo(s.at)}` : LIVE.ok === false && P.api ? `<span class="lvdot bad"></span> ما وصلنا للمنصة · آخر أرقام ${liveAgo(s.at)}` : `<span class="lvdot"></span> آخر تحديث ${s.at ? liveAgo(s.at) + (P.by ? ' · ' + esc(P.by) : '') : '—'}`;
  return `<div class="card lv" id="live"><div class="lvh"><div class="h">${img3d(5, 'tbi')} المنصة الحين <small>eazybim.com</small></div><span class="lvst">${st}</span><span class="sp"></span>
    <div class="ochips">${LRANGE.map(([k, l]) => `<button class="ochip ${rg === k ? 'on' : ''}" data-lr="${k}">${l}</button>`).join('')}</div>
    <a class="btn ghost sm" href="https://eazybim.com/analytics" target="_blank" rel="noopener">${ic('reports', 'sm')} التحليلات كاملة</a>
    ${isSuper() ? `<button class="iconbtn" id="lvEdit" title="حدّث الأرقام أو اربط المنصة">${ic('settings', 'sm')}</button>` : ''}</div>
    <div class="lvg">${LFIELDS.map(cell).join('')}</div></div>`;
}
function bindLive() {
  const c = $('#live'); if (!c) return;
  $$('[data-lr]', c).forEach(b => b.onclick = () => { localStorage.setItem('ez_live_r', b.dataset.lr); paintLive(); });
  const e = $('#lvEdit', c); if (e) e.onclick = liveModal;
  startLive();
}
function paintLive() { const c = $('#live'); if (!c) return; const t = document.createElement('div'); t.innerHTML = liveCard(); c.replaceWith(t.firstElementChild); bindLive(); }
async function pullLive() {
  const api = platOps().api; if (!api || DEMO) return;
  try {
    const r = await fetch(api, { credentials: 'include', cache: 'no-store' }); if (!r.ok) throw 0;
    const j = await r.json(); if (!j || !(j.ranges || j.r)) throw 0;
    LIVE.data = j; LIVE.ok = true; LIVE.at = Date.now();
  } catch (_) { LIVE.ok = false; LIVE.data = null; }
  paintLive();
}
function startLive() {
  if (LIVE.timer || !platOps().api) return;
  pullLive(); LIVE.timer = setInterval(() => { if (!$('#live')) { clearInterval(LIVE.timer); LIVE.timer = null; return; } if (!document.hidden) pullLive(); }, 60000);
}
function liveModal() {
  const P = platOps(), rg = localStorage.getItem('ez_live_r') || 'today', R = (P.r || {})[rg] || {};
  modal(`<h3>${ic('reports')} أرقام المنصة</h3>
    <p class="muted" style="margin-top:-4px">انسخها من <a href="https://eazybim.com/analytics" target="_blank" rel="noopener">eazybim.com/analytics</a>، لين يربطها المبرمجين وتصير تتحدّث لحالها.</p>
    <div class="field"><label>الفترة</label><select id="lvR">${opts(LRANGE, rg, false)}</select></div>
    <div class="o3" id="lvF">${LFIELDS.map(([k, l]) => `<div class="field"><label>${l}</label><input data-k="${k}" value="${esc(R[k] ?? '')}" inputmode="decimal"></div>`).join('')}</div>
    <div class="field"><label>الرابط المباشر من المنصة (للمبرمجين)</label><input id="lvApi" dir="ltr" placeholder="https://eazybim.com/analytics/summary.json" value="${esc(P.api || '')}"><small class="muted">لو انحط، اللوحة تسحب الأرقام كل دقيقة وتصير «مباشر».</small></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn ghost" id="lvC">إلغاء</button><button class="btn" id="lvS">${ic('check', 'sm')} حفظ</button></div>`, close => {
    $('#lvR').onchange = () => { const r = (platOps().r || {})[$('#lvR').value] || {}; $$('#lvF input').forEach(i => i.value = r[i.dataset.k] ?? ''); };
    $('#lvC').onclick = close;
    $('#lvS').onclick = () => {
      const k = $('#lvR').value, o = {}; $$('#lvF input').forEach(i => { const v = i.value.trim(); if (v !== '') o[i.dataset.k] = /^[\d,]+$/.test(v) ? +v.replace(/,/g, '') : v; });
      const api = $('#lvApi').value.trim();
      if (api && !/^https:\/\//.test(api)) return toast('الرابط لازم يبدأ بـ https://', true);
      act(() => mutate('ops', d => { const p = d.platform = d.platform || {}; p.r = p.r || {}; p.r[k] = o; if (o.users !== undefined) LRANGE.forEach(([x]) => { if (p.r[x]) p.r[x].users = o.users; }); p.at = nowStamp(); p.by = me; if (api) p.api = api; else delete p.api; }, `حدّث أرقام المنصة (${k})`), 'انحفظت أرقام المنصة')
        .then(() => { close(); clearInterval(LIVE.timer); LIVE.timer = null; LIVE.data = null; LIVE.ok = null; paintLive(); });
    };
  });
}
