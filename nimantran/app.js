'use strict';
const RZP_URL = 'https://rzp.io/rzp/nimantran-video'; // Razorpay payment page (₹99), filled after it is published
const $ = (id) => document.getElementById(id);
const TPL = window.TEMPLATES, byId = Object.fromEntries(TPL.map((t) => [t.id, t]));
const ua = navigator.userAgent, inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(ua), android = /Android/i.test(ua);
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* */ } } };
const track = (...a) => { try { window.fbq && fbq(...a); } catch (e) { /* */ } };
const LANG_ORDER = ['hi', 'en', 'gu', 'mr', 'pa', 'bn', 'ur'];

// ---------- state ----------
let cur = TPL[0], data = null, photoImg = null;
const newData = (tpl, lang, keep) => Object.assign(SAMPLE(tpl.id, lang), { lang, music: (keep && keep.music) || tpl.music, theme: (keep && keep.theme) || tpl.theme });
const view = () => Object.assign({}, data, { photoImg });
const T = (k) => ((UI[data.lang] || UI.hi)[k] || UI.hi[k] || '');
const saveDraft = () => ls.set('nv_draft', JSON.stringify({ id: cur.id, data }));
function loadDraft() {
  try {
    if (location.hash.startsWith('#d=')) { ls.set('nv_draft', decodeURIComponent(escape(atob(location.hash.slice(3))))); history.replaceState(null, '', location.pathname + '#make'); }
    const s = JSON.parse(ls.get('nv_draft') || 'null');
    if (s && byId[s.id] && s.data && s.data.lang) { cur = byId[s.id]; data = Object.assign(newData(cur, s.data.lang), s.data); return true; }
  } catch (e) { /* ignore */ }
  return false;
}
function guessLang() {
  const n = (navigator.language || 'hi').slice(0, 2);
  return ['gu', 'mr', 'pa', 'bn', 'ur'].includes(n) ? n : 'hi'; // en-IN phones still get Hindi
}

// ---------- fonts ----------
const loaded = new Set();
async function ensureFonts(lang) {
  if (loaded.has(lang)) return;
  const L = LANGS[lang], sample = L.t.shaadi[1] + L.t.shaadi[4];
  await Promise.all(['head', 'body', 'name'].map((k) => document.fonts.load('40px ' + L.fonts[k], sample).catch(() => {})));
  await document.fonts.load('40px "Yatra One"', 'ॐ').catch(() => {});
  if (lang === 'pa') await document.fonts.load('40px "Baloo Paaji 2"', 'ੴ').catch(() => {});
  loaded.add(lang);
}

// ---------- UI text ----------
function applyUI() {
  document.querySelectorAll('[data-i]').forEach((el) => { el.textContent = T(el.dataset.i); });
  document.documentElement.lang = data.lang;
  $('play').textContent = playing ? T('stop') : T('play'); $('ePlay').textContent = T('play').replace(/\s*\(.*\)/, '');
  setBuyLabel();
}

// ---------- hero demo ----------
const demo = $('demo').getContext('2d'); let demoOn = true;
function demoLoop(ts) { if (!demoOn) return; const t = (ts / 1000) % NV.DUR; NV.drawFrame(demo, byId.shaadi, demoData, t, {}); requestAnimationFrame(demoLoop); }
let demoData = null;
const io = new IntersectionObserver((es) => es.forEach((e) => { const was = demoOn; demoOn = e.isIntersecting; if (demoOn && !was) requestAnimationFrame(demoLoop); }));

// ---------- design grid ----------
const big = document.createElement('canvas'); big.width = NV.W; big.height = NV.H; const bigG = big.getContext('2d');
function buildGrid() {
  const grid = $('grid'); grid.innerHTML = ''; const L = LANGS[data.lang];
  TPL.forEach((t) => {
    const c = document.createElement('div'); c.className = 'card'; c.dataset.id = t.id;
    const cv = document.createElement('canvas'); cv.width = 180; cv.height = 320;
    NV.drawFrame(bigG, t, Object.assign(SAMPLE(t.id, data.lang), { lang: data.lang }), 5.6, {});
    cv.getContext('2d').drawImage(big, 0, 0, 180, 320);
    const lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = L.cards[t.id]; c.append(cv, lb);
    c.onclick = () => {
      if (cur.id !== t.id) { cur = t; data = newData(t, data.lang); saveDraft(); buildForm(); buildOptions(); }
      markSel(); stopPreview(); drawStill(); $('make').scrollIntoView({ behavior: 'smooth' });
    };
    grid.append(c);
  });
  markSel();
}
const markSel = () => document.querySelectorAll('.card').forEach((c) => c.classList.toggle('sel', c.dataset.id === cur.id));

// ---------- options: language / music / colour / photo ----------
function buildOptions() {
  const lc = $('langChips'); lc.innerHTML = '';
  LANG_ORDER.forEach((k) => {
    const b = document.createElement('button'); b.className = 'chip' + (k === data.lang ? ' on' : ''); b.textContent = LANGS[k].name;
    b.onclick = () => setLang(k); lc.append(b);
  });
  const top = $('langTop'); top.innerHTML = '';
  LANG_ORDER.forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = LANGS[k].name; o.selected = k === data.lang; top.append(o); });
  const ms = $('music'); ms.innerHTML = '';
  MUSIC.forEach((m) => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name[data.lang === 'en' ? 'en' : 'hi']; o.selected = m.id === data.music; ms.append(o); });
  const cs = $('colors'); cs.innerHTML = '';
  Object.entries(NV.THEMES).forEach(([k, th]) => {
    const b = document.createElement('button'); b.className = 'sw' + (k === data.theme ? ' on' : ''); b.title = th.name;
    b.style.background = 'radial-gradient(circle at 35% 35%,' + th.gold + ' 0 22%,' + th.bg[0] + ' 23%,' + th.bg[1] + ')';
    b.onclick = () => { data.theme = k; saveDraft(); buildOptions(); drawStill(); }; cs.append(b);
  });
  $('pdel').style.display = photoImg ? 'inline-block' : 'none';
}
async function setLang(k) {
  if (k === data.lang) return;
  stopPreview(); await ensureFonts(k);
  data = newData(cur, k, data); saveDraft(); demoData = Object.assign(SAMPLE("shaadi", k), { lang: k });
  applyUI(); buildOptions(); buildForm(); buildGrid(); drawStill();
}
$('langTop').onchange = (e) => setLang(e.target.value);
$('music').onchange = (e) => { data.music = e.target.value; saveDraft(); stopPreview(); stopSample(); };
let sample = null;
const stopSample = () => { if (sample) { sample.pause(); sample = null; $('mplay').textContent = '▶'; } };
$('mplay').onclick = () => { if (sample) { stopSample(); return; } stopPreview(); sample = new Audio('music/' + data.music + '.m4a'); sample.play().catch(() => {}); sample.onended = stopSample; $('mplay').textContent = '■'; };
$('pbtn').onclick = () => $('pfile').click();
$('pdel').onclick = () => { photoImg = null; ls.del('nv_photo'); buildOptions(); drawStill(); };
$('pfile').onchange = (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const img = new Image();
  img.onload = () => {
    const m = 640, s = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(img.src);
    const im2 = new Image(); im2.onload = () => { photoImg = im2; ls.set('nv_photo', url); buildOptions(); drawStill(9.5); }; im2.src = url;
  };
  img.src = URL.createObjectURL(f); e.target.value = '';
};

// ---------- form ----------
function field(key, label, ph) {
  const l = document.createElement('label'); l.textContent = label;
  const i = document.createElement('input'); i.value = data[key] || ''; i.placeholder = ph || ''; i.maxLength = 70; i.dir = 'auto';
  i.oninput = () => { data[key] = i.value; saveDraft(); drawStill(); };
  return [l, i];
}
function buildForm() {
  const f = $('form'); f.innerHTML = '';
  const add = (...els) => f.append(...els.flat());
  add(field('top', T('f_top')), field('title', T('f_title')), field('invite', T('f_invite')));
  if (cur.couple) {
    add(field('aPre', T('f_aPre')), field('a', T('f_a')), field('aSub', T('f_aSub')));
    if (!cur.joinHeart) add(field('join', T('f_join')));
    add(field('bPre', T('f_bPre')), field('b', T('f_b')), field('bSub', T('f_bSub')));
  } else add(field('aPre', T('f_aPre')), field('a', T('f_a')), field('aSub', T('f_aSub')));
  const lb = document.createElement('label'); lb.textContent = T('evLabel'); add(lb);
  const box = document.createElement('div'); add(box);
  const drawEv = () => {
    box.innerHTML = '';
    data.events.forEach((e, k) => {
      const r = document.createElement('div'); r.className = 'evrow';
      [T('ph_ev'), T('ph_date'), T('ph_time')].forEach((ph, j) => { const i = document.createElement('input'); i.placeholder = ph; i.value = e[j] || ''; i.maxLength = 40; i.dir = 'auto'; i.oninput = () => { data.events[k][j] = i.value; saveDraft(); drawStill(15.5); }; r.append(i); });
      const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.onclick = () => { data.events.splice(k, 1); saveDraft(); drawEv(); drawStill(15.5); }; r.append(x);
      box.append(r);
    });
    if (data.events.length < 4) { const b = document.createElement('button'); b.className = 'x'; b.textContent = T('addEv'); b.onclick = () => { data.events.push(['', '', '']); saveDraft(); drawEv(); }; box.append(b); }
  };
  drawEv();
  add(field('venue', T('f_venue')), field('address', T('f_address')), field('close', T('f_close')), field('from', T('f_from')), field('phone', T('f_phone'), '98xxxxxx10'));
  const r = document.createElement('button'); r.className = 'x'; r.style.marginTop = '12px'; r.textContent = T('reset');
  r.onclick = () => { data = newData(cur, data.lang, data); saveDraft(); buildForm(); drawStill(); }; add(r);
}

// ---------- preview ----------
const pv = $('pv').getContext('2d'); let audio = null, playing = false, previewed = false, stillT = 9.5;
const paid = () => ls.get('nv_paid') === '1';
function drawStill(t) { if (t != null) stillT = t; if (!playing) NV.drawFrame(pv, cur, view(), stillT, { watermark: !paid() }); }
function stopPreview() { playing = false; if (audio) audio.pause(); $('play').textContent = T('play'); }
function loop() {
  if (!playing) return;
  const t = audio.currentTime;
  NV.drawFrame(pv, cur, view(), Math.min(t, NV.DUR), { watermark: !paid() });
  if (audio.ended || t >= NV.DUR) { stopPreview(); return; }
  requestAnimationFrame(loop);
}
$('play').onclick = () => {
  stopSample();
  if (playing) { stopPreview(); drawStill(); return; }
  if (!audio || !audio.src.endsWith(data.music + '.m4a')) audio = new Audio('music/' + data.music + '.m4a');
  audio.currentTime = 0; audio.play().catch(() => {});
  playing = true; $('play').textContent = T('stop'); requestAnimationFrame(loop);
  if (!previewed) { previewed = true; track('trackCustom', 'PreviewMade', { template: cur.id, lang: data.lang }); }
};

// ---------- buy / download ----------
const status = (s) => { $('status').textContent = s; };
const note = (html) => { const n = $('note'); n.innerHTML = html; n.style.display = html ? 'block' : 'none'; };
function setBuyLabel() { $('buy').textContent = paid() ? T('buyPaid') : T('buy'); $('eBuy').textContent = paid() ? '⬇ HD' : '₹99 ⬇'; }
function chromeIntent() {
  const enc = btoa(unescape(encodeURIComponent(JSON.stringify({ id: cur.id, data }))));
  return 'intent://' + location.host + location.pathname + '#d=' + enc + '#Intent;scheme=https;package=com.android.chrome;end';
}
$('buy').onclick = async () => {
  stopPreview(); stopSample(); note('');
  if (!(data.a || '').trim()) { note(T('needName')); return; }
  const codec = await NV.pickCodec();
  if (!codec || inApp) {
    if (inApp && android) { note(T('inapp') + '<br><a href="' + chromeIntent() + '">Chrome ↗</a>'); location.href = chromeIntent(); return; }
    note(inApp ? T('inappIos') : T('noenc')); return;
  }
  if (!paid()) {
    if (!RZP_URL) { note(T('soon')); return; }
    saveDraft(); ls.set('nv_pending', String(Date.now()));
    track('track', 'InitiateCheckout', { value: 99, currency: 'INR', content_name: cur.id });
    const pb = document.querySelector('#rzpBtn .PaymentButton');
    if (pb) pb.click(); else location.href = RZP_URL; // popup on same page; fallback to Razorpay page
    return;
  }
  const b = $('buy'); b.disabled = true; $('bar').style.display = 'block'; $('result').style.display = 'none'; status(T('making'));
  try {
    await ensureFonts(data.lang);
    const blob = await NV.exportVideo(cur, view(), (p) => { $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; });
    const url = URL.createObjectURL(blob), name = 'nimantran-' + cur.id + '.mp4';
    $('outv').src = url; $('dl').href = url; $('dl').download = name; $('result').style.display = 'block';
    const file = new File([blob], name, { type: 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { const s = $('share'); s.style.display = 'block'; s.onclick = () => navigator.share({ files: [file], text: data.title || '' }).catch(() => {}); }
    status(T('ready')); track('trackCustom', 'VideoMade', { template: cur.id, lang: data.lang });
  } catch (e) { status(''); note(T('fail') + ' (' + (e && e.message) + ')'); }
  b.disabled = false; $('bar').style.display = 'none';
};

// ---------- sticky bars (mobile) ----------
function bars() {
  const mob = innerWidth <= 700, ed = document.querySelector('.editor').getBoundingClientRect(), pvr = $('pv').getBoundingClientRect();
  const inEditor = ed.top < innerHeight * 0.6 && ed.bottom > innerHeight * 0.4, pvVisible = pvr.bottom > 60 && pvr.top < innerHeight - 80;
  $('ebar').style.display = mob && inEditor && !pvVisible ? 'flex' : 'none';
  const y = $('designs').getBoundingClientRect().top;
  $('sticky').style.display = (scrollY > 500 && y > innerHeight && $('ebar').style.display === 'none') ? 'block' : 'none';
}
addEventListener('scroll', bars, { passive: true }); addEventListener('resize', bars);
$('ePlay').onclick = () => { $('pv').scrollIntoView({ behavior: 'smooth', block: 'center' }); if (!playing) $('play').click(); };
$('eBuy').onclick = () => { $('pv').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('buy').click(); };

// ---------- boot ----------
(async () => {
  const had = loadDraft();
  if (!data) data = newData(cur, guessLang());
  const p = ls.get('nv_photo');
  if (p) await new Promise((r) => { const im = new Image(); im.onload = () => { photoImg = im; r(); }; im.onerror = r; im.src = p; });
  await Promise.all([ensureFonts(data.lang), ensureFonts('hi')]);
  demoData = Object.assign(SAMPLE('shaadi', data.lang), { lang: data.lang });
  applyUI(); buildOptions(); buildGrid(); buildForm(); drawStill();
  io.observe($('demo')); requestAnimationFrame(demoLoop);
  if (had && (location.hash === '#make' || paid())) { $('make').scrollIntoView(); if (paid()) status(T('paidMsg')); }
  window.NV_READY = true;
})();

// ---------- funnel steps (fire once each) ----------
(() => {
  const once = {}; const step = (n, p) => { if (once[n]) return; once[n] = 1; track('trackCustom', n, p || {}); };
  $('grid').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) step('DesignPicked', { template: c.dataset.id }); });
  document.addEventListener('input', (e) => { if (e.target.closest('.form')) step('FormEdited', { template: cur.id }); }, true);
  addEventListener('scroll', () => { const h = document.documentElement; if (h.scrollTop + innerHeight > h.scrollHeight * 0.5) step('Scroll50'); }, { passive: true });
})();
