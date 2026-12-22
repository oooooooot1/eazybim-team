/* نظام فريق eazyBIM: التشغيل والتحديث التلقائي */
'use strict';
async function boot() {
  if (!DEMO) lastHead = await GH.head().catch(() => '');
  await loadAll();
  parseRoute(); render(); chatTick(); permCard(); firstLogin();
}
async function refresh(manual, knownHead) {
  if (!manual && editorBusy()) return;
  if (refresh.busy) return; refresh.busy = true;
  try {
    if (manual && editorBusy()) { clearTimeout(ED.timer); await saveDoc(); }
    if (!DEMO && !manual) { const h = knownHead || await GH.head(); if (h === lastHead) return; lastHead = h; }
    const before = snapDb();
    await loadAll();
    if (!manual) diffNotify(before);
    if (route === 'minutes' && !ED.dirty) ED.html = null;
    if (!$('#modal').hidden) { refresh.dirty = true; return; }
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.pe')) { refresh.dirty = true; return; } // يعدّل نص في إنتاج التسويق: ما نقطع عليه
    if ($('#qa') && $('#qa').contains(document.activeElement)) { refresh.dirty = true; return; } // يكتب مهمة جديدة: لا نقطع عليه // نافذة مفتوحة: نحدّث الصفحة بعد ما تنقفل
    render.keep = true; render(); if (manual) toast('تحدّث');
  } catch (e) { if (e.status === 401) toast('مفتاح النظام انتهى. السوبر أدمن يجدّده من الإعدادات.', true); else if (manual) toast(errMsg(e), true); }
  finally { refresh.busy = false; }
}
// احتياط: المتابعة الأساسية من chatTick (كل 30 ث بطلب مجاني)، وهذي كل 3 دقايق لو فات شي. تشتغل حتى والصفحة بالخلفية عشان الإشعارات
setInterval(() => { if (db.members && me) refresh(); }, 180000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && db.members && me) refresh(); });

(async () => {
  app(`<div class="login"><img class="lg" src="assets/logo.png" alt="eazyBIM"></div>`);
  if (DEMO) { me = localStorage.getItem('ez_demo_me') || ''; try { await boot(); } catch (e) { app(`<div class="empty">${esc(e.message)}</div>`); } return; }
  const s = loadSession();
  if (s && s.token) {
    SES = s; GH.token = s.token; me = s.me;
    try { await boot(); track('فتح النظام'); return; } catch (e) { if (e.status !== 401 && e.status !== 404) toast(errMsg(e), true); }
    GH.token = ''; SES = null; me = ''; localStorage.removeItem('ez_s'); sessionStorage.removeItem('ez_s');
  }
  try { const t = await authGet('t.json'); t ? loginView() : setupView(); }
  catch (e) { loginView(e.status === 403 ? 'GitHub زحمة الحين، جرّب بعد دقيقة' : errMsg(e)); }
})();
