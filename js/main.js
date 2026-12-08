/* نظام فريق eazyBIM: التشغيل والتحديث التلقائي */
'use strict';
async function boot() {
  if (!DEMO) lastHead = await GH.head().catch(() => '');
  await loadAll();
  parseRoute(); render(); chatTick();
}
async function refresh(manual) {
  if (!manual && (!$('#modal').hidden || editorBusy())) return;
  try {
    if (manual && editorBusy()) { clearTimeout(ED.timer); await saveDoc(); }
    if (!DEMO && !manual) { const h = await GH.head(); if (h === lastHead) return; lastHead = h; }
    await loadAll();
    if (route === 'minutes' && !ED.dirty) ED.html = null;
    render.keep = true; render(); if (manual) toast('تحدّث');
  } catch (e) { if (e.status === 401) toast('مفتاح النظام انتهى. السوبر أدمن يجدّده من الإعدادات.', true); else if (manual) toast(errMsg(e), true); }
}
setInterval(() => { if (document.visibilityState === 'visible' && db.members && me) refresh(); }, 90000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && db.members && me) refresh(); });

(async () => {
  app(`<div class="login"><img class="lg" src="assets/logo.png" alt="eazyBIM"></div>`);
  if (DEMO) { me = localStorage.getItem('ez_demo_me') || ''; try { await boot(); } catch (e) { app(`<div class="empty">${esc(e.message)}</div>`); } return; }
  const s = loadSession();
  if (s && s.token) {
    SES = s; GH.token = s.token; me = s.me;
    try { await boot(); return; } catch (e) { if (e.status !== 401 && e.status !== 404) toast(errMsg(e), true); }
    GH.token = ''; SES = null; me = ''; localStorage.removeItem('ez_s'); sessionStorage.removeItem('ez_s');
  }
  try { const t = await authGet('t.json'); t ? loginView() : setupView(); }
  catch (e) { loginView(e.status === 403 ? 'GitHub زحمة الحين، جرّب بعد دقيقة' : errMsg(e)); }
})();
