/* نظام فريق eazyBIM: الحركة والتفاعل الحي (دخول الصفحات، عدّ الأرقام، الإضاءة تحت الماوس، الإمالة 3D، احتفال المهمة)
   تشتغل دايمًا حتى لو الجهاز على «تقليل الحركة» (طلب صاحب النظام). كل الحركة transform وopacity بس، عشان تبقى سلسة. */
'use strict';
const FX = { route: null, n: null };
const I3D = n => `assets/3d/${n}.webp`;
/* الأيقونات 3D لكل رأس صفحة */
const PH3D = { files: 7, launch: 9, minutes: 8, meetings: 8, orders: 12, reports: 5, team: 11, user: 10, tasks: 1 };
const img3d = (n, cls = '') => `<img class="i3d ${cls}" src="${I3D(n)}" alt="" draggable="false" onerror="this.remove()">`;

function fxAfterRender() {
  const pg = document.querySelector('.page'); if (!pg) return;
  const key = route + '|' + (q.n || '');
  const enter = FX.route !== key; FX.route = key;
  if (!enter) return;
  pg.classList.remove('fx-enter'); void pg.offsetWidth; pg.classList.add('fx-enter');
  /* دخول متتابع: كل بطاقة بعد اللي قبلها بلحظة */
  const T = pg.querySelectorAll(':scope > *, .dash2 > *, .a-kpi > *, .tkpis > *, .people > *, .tcols > *, .mprof > *, .scores > *');
  let i = 0; T.forEach(el => { if (el.closest('.fxi') && el.closest('.fxi') !== el) return; el.classList.add('fxi'); el.style.setProperty('--i', Math.min(i++, 14)); });
  /* الأرقام تعدّ من صفر */
  pg.querySelectorAll('.st .n, .tk b, .rsc b, .stats b').forEach(countUp);
  /* البطاقات تتحرك بلطف للأعلى عند الدخول، والأشرطة تكبر */
  pg.querySelectorAll('.bar i, .gantt2 .gb').forEach((b, k) => { b.classList.add('fxbar'); b.style.setProperty('--d', (200 + k * 60) + 'ms'); });
}
function countUp(el) {
  const m = el.textContent.match(/^(\D*)(\d+)(\D*)$/); if (!m) return;
  const to = +m[2]; if (!to) return;
  const t0 = performance.now(), dur = Math.min(1100, 500 + to * 6);
  const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = m[1] + Math.round(to * e) + m[3]; if (p < 1) requestAnimationFrame(step); };
  el.textContent = m[1] + '0' + m[3]; requestAnimationFrame(step);
}

/* الإضاءة الناعمة تحت الماوس + إمالة بطاقات الأرقام */
let fxRaf = 0, fxEv = null;
document.addEventListener('pointermove', e => { fxEv = e; if (!fxRaf) fxRaf = requestAnimationFrame(fxMove); }, { passive: true });
let fxTilt = null;
function fxMove() {
  fxRaf = 0; const e = fxEv; if (!e || e.pointerType === 'touch') return;
  const c = e.target.closest && e.target.closest('.card, .tcard, .tk, .pc');
  if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
  const t = e.target.closest && e.target.closest('.st, .tk, .mhead, .login .box .card');
  if (fxTilt && fxTilt !== t) { fxTilt.style.setProperty('--rx', '0deg'); fxTilt.style.setProperty('--ry', '0deg'); }
  fxTilt = t;
  if (t) { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    const k = t.matches('.login .box .card') ? 4 : 8; t.style.setProperty('--rx', (-y * k).toFixed(2) + 'deg'); t.style.setProperty('--ry', (x * k).toFixed(2) + 'deg'); }
  /* شاشة الدخول: الأيقونات تتحرك مع الماوس (عمق) */
  const L = document.querySelector('.fl3d'); if (L) { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; L.style.setProperty('--px', x.toFixed(3)); L.style.setProperty('--py', y.toFixed(3)); }
}

/* احتفال صغير لما مهمة تصير «تم» */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cyc]'); if (!b || b.getAttribute('aria-disabled')) return;
  if (b.classList.contains('s1')) fxBurst(b);
}, true);
function fxBurst(el) {
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, C = ['#1565D8', '#22C3E0', '#16A34A', '#7FD3F0', '#0B1F3A'];
  for (let i = 0; i < 16; i++) {
    const d = document.createElement('i'); d.className = 'fxdot'; d.style.cssText = `left:${cx}px;top:${cy}px;background:${C[i % C.length]}`; document.body.appendChild(d);
    const a = (i / 16) * Math.PI * 2 + Math.random() * .4, dist = 34 + Math.random() * 30;
    d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(.2)`, opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => d.remove();
  }
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
}

/* زر يضغط: نبضة خفيفة تطلع من مكان الضغطة */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn:not(.ghost), .chatbtn'); if (!b) return;
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2, w = document.createElement('i');
  w.className = 'fxwave'; w.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  b.appendChild(w); w.animate([{ transform: 'scale(0)', opacity: .35 }, { transform: 'scale(1)', opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => w.remove();
}, { passive: true });

/* أيقونات شاشة الدخول العائمة */
const FLOAT3D = `<div class="fl3d" aria-hidden="true">${[[1, 'a'], [2, 'b'], [5, 'c'], [6, 'd'], [8, 'e'], [10, 'f'], [9, 'g']].map(([n, c]) => img3d(n, 'fz' + c)).join('')}</div>`;
