// Nimantran Video engine v2: draws an invitation frame for time t (pure function of t + data)
// and exports H.264 + AAC MP4 in the browser (WebCodecs video, pre-encoded AAC music copied in).
'use strict';
const W = 720, H = 1280, FPS = 30, DUR = 24;

const THEMES = {
  royal:   { name: 'Maroon', bg: ['#7a1020', '#2a0308'], gold: '#f5c45a', text: '#fff3d6', accent: '#ffb36b', parts: 'petals', fl: ['#b3123e', '#e8436e', '#fde3ea', '#ff9a1f'] },
  rose:    { name: 'Rose', bg: ['#86214f', '#2b0618'], gold: '#f8cf9f', text: '#fff0f5', accent: '#ff9cc0', parts: 'rose', fl: ['#f06292', '#f8bbd0', '#ffffff', '#c2185b'] },
  emerald: { name: 'Emerald', bg: ['#0f5a46', '#031d17'], gold: '#ecc96a', text: '#f3fff8', accent: '#a8f0d0', parts: 'sparkle', fl: ['#fff8e7', '#f6d6c8', '#ffffff', '#e9c46a'] },
  party:   { name: 'Purple', bg: ['#5a22a8', '#12052e'], gold: '#ffd34d', text: '#ffffff', accent: '#ff7ab6', parts: 'confetti', fl: ['#ff5fa2', '#ffd34d', '#ffffff', '#5ec8ff'] },
  sky:     { name: 'Blue', bg: ['#2a66b5', '#0b1d3d'], gold: '#ffe08a', text: '#ffffff', accent: '#b5e4ff', parts: 'sparkle', fl: ['#ffffff', '#cfe8ff', '#ffe08a', '#9fc9f5'] },
  blush:   { name: 'Pink', bg: ['#b0527d', '#3a1028'], gold: '#ffdcaa', text: '#fff6fa', accent: '#ffd0e4', parts: 'hearts', fl: ['#ffd6c9', '#ffffff', '#f48fb1', '#ffcc80'] },
  saffron: { name: 'Saffron', bg: ['#a33a00', '#3a0f00'], gold: '#ffd24f', text: '#fff6e0', accent: '#ffc46b', parts: 'petals', fl: ['#ff8f00', '#ffc107', '#ff5722', '#fff3c4'] },
  crimson: { name: 'Red', bg: ['#9a0a0a', '#2b0000'], gold: '#ffd54a', text: '#fff3e0', accent: '#ffb36b', parts: 'petals', fl: ['#c62828', '#ff8f00', '#ffd54f', '#ffebee'] },
  ivory:   { name: 'Ivory', bg: ['#fff7e6', '#e9d3ad'], gold: '#b8862b', text: '#4a2a12', accent: '#a3372b', parts: 'petals', fl: ['#e57373', '#f8bbd0', '#ffffff', '#ffb74d'], light: true },
  navy:    { name: 'Navy', bg: ['#1d2b5a', '#070b1f'], gold: '#e8c372', text: '#f5f0e6', accent: '#f2a7a7', parts: 'sparkle', fl: ['#f8bbd0', '#ffffff', '#e8c372', '#ef9a9a'] },
};

// ---------- helpers ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeBack = (x) => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const appear = (t, t0, d = 0.7) => easeOut((t - t0) / d);
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return '#' + ((1 << 24) + (f(r) << 16) + (f(gg) << 8) + f(b)).toString(16).slice(1);
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function goldFill(g, y0, y1, gold) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, shade(gold, 0.6)); gr.addColorStop(0.5, gold); gr.addColorStop(0.52, shade(gold, -0.15)); gr.addColorStop(1, shade(gold, 0.25));
  return gr;
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- text ----------
let LANG = { dir: 'ltr', fonts: { head: 'serif', body: 'serif', name: 'serif' }, gen: {} };
const fontOf = (kind) => LANG.fonts[kind] + ', serif';
function wrap(g, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = []; let cur = '';
  for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; }
  if (cur) lines.push(cur); return lines;
}
function layout(g, str, o) {
  const font = fontOf(o.font || 'body'), maxW = o.maxW || 560, ur = LANG.dir === 'rtl';
  let size = (o.size || 40) * (ur ? 0.8 : 1);
  g.font = size + 'px ' + font; let lines;
  if (o.wrap) {
    lines = wrap(g, str, maxW);
    while (lines.length > o.wrap && size > 18) { size *= 0.9; g.font = size + 'px ' + font; lines = wrap(g, str, maxW); }
    let mw = 0; for (const l of lines) mw = Math.max(mw, g.measureText(l).width);
    if (mw > maxW) { size *= maxW / mw; g.font = size + 'px ' + font; }
  } else { const w = g.measureText(str).width; if (w > maxW) size = Math.max(16, size * maxW / w); g.font = size + 'px ' + font; lines = [str]; }
  return { font, size, lines, lh: size * (ur ? 1.8 : 1.3) };
}
// centred text. o: {font:'head'|'body'|'name', size, color, gold, alpha, maxW, wrap, reveal(0..1), shine(0..1), light}
function text(g, str, x, y, o) {
  if (!str) return;
  const L = layout(g, str, o);
  g.save(); g.globalAlpha *= (o.alpha == null ? 1 : o.alpha); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = LANG.dir; g.font = L.size + 'px ' + L.font;
  let yy = y - (L.lines.length - 1) * L.lh / 2;
  if (o.reveal != null && o.reveal < 1) {
    const span = (o.maxW || 560) + 80, k = easeInOut(o.reveal);
    g.beginPath(); if (LANG.dir === 'rtl') g.rect(x + span / 2 - span * k, 0, span * k + 2, H); else g.rect(x - span / 2, 0, span * k, H); g.clip();
  }
  for (const ln of L.lines) {
    g.shadowColor = o.light ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.55)'; g.shadowBlur = o.shadow == null ? 12 : o.shadow; g.shadowOffsetY = o.light ? 0 : 3;
    g.fillStyle = o.gold ? goldFill(g, yy - L.size / 2, yy + L.size / 2, o.gold) : (o.color || '#fff');
    g.fillText(ln, x, yy);
    if (o.shine != null && o.shine > 0 && o.shine < 1) { // light sweep over the glyphs
      const w = g.measureText(ln).width, sx = x - w / 2 - 120 + (w + 240) * o.shine;
      const sg = g.createLinearGradient(sx - 60, 0, sx + 60, 0); sg.addColorStop(0, 'rgba(255,255,240,0)'); sg.addColorStop(0.5, 'rgba(255,255,240,.9)'); sg.addColorStop(1, 'rgba(255,255,240,0)');
      g.save(); g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = sg; g.beginPath(); g.rect(sx - 60, yy - L.size, 120, L.size * 2); g.clip(); g.fillText(ln, x, yy); g.restore();
    }
    yy += L.lh;
  }
  g.restore();
}

// ---------- ornaments ----------
function mandala(g, x, y, r, rot, col, alpha) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= alpha; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
  for (let ring = 0; ring < 4; ring++) {
    const rr = r * (0.35 + ring * 0.2), n = 8 + ring * 4, pl = r * 0.16;
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i / n) * Math.PI * 2 + ring * 0.2);
      g.beginPath(); g.ellipse(0, -rr, pl * 0.32, pl, 0, 0, Math.PI * 2); g.stroke();
      if (ring % 2) { g.beginPath(); g.arc(0, -rr - pl * 1.2, 3, 0, Math.PI * 2); g.fill(); }
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, rr - r * 0.12, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
}
function sparkle(g, x, y, s, col) {
  g.save(); g.fillStyle = col; g.beginPath();
  g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); g.restore();
}
function heartPath(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.4, y - s * 0.95, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.4, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35); g.closePath();
}
function marigold(g, x, y, r, col) {
  g.save(); g.fillStyle = col;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = shade(col, -0.25); g.beginPath(); g.arc(x, y, r * 0.45, 0, Math.PI * 2); g.fill(); g.restore();
}
function leaf(g, x, y, s, ang, col = '#2f8a3a') {
  g.save(); g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(-s * 0.4, 0, s * 0.4, s); gr.addColorStop(0, shade(col, 0.25)); gr.addColorStop(1, shade(col, -0.35)); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.45, s * 0.5, 0, s * 1.3); g.quadraticCurveTo(-s * 0.45, s * 0.5, 0, 0); g.fill();
  g.strokeStyle = shade(col, -0.45); g.lineWidth = Math.max(1, s * 0.04); g.beginPath(); g.moveTo(0, 2); g.lineTo(0, s * 1.2); g.stroke(); g.restore();
}
function rose(g, x, y, r, col) { // layered rose / peony
  g.save(); g.translate(x, y);
  const base = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); base.addColorStop(0, shade(col, -0.35)); base.addColorStop(1, col);
  g.fillStyle = base; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  for (let ring = 0; ring < 3; ring++) {
    const rr = r * (0.95 - ring * 0.28), n = 6 - ring;
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i / n) * Math.PI * 2 + ring * 0.7);
      const pg = g.createLinearGradient(0, -rr, 0, 0); pg.addColorStop(0, shade(col, 0.45)); pg.addColorStop(1, shade(col, -0.2));
      g.fillStyle = pg; g.beginPath(); g.ellipse(0, -rr * 0.45, rr * 0.55, rr * 0.55, 0, Math.PI, 0); g.fill();
      g.strokeStyle = shade(col, -0.3); g.lineWidth = 1; g.stroke();
      g.restore();
    }
  }
  g.fillStyle = shade(col, -0.4); g.beginPath(); g.arc(0, 0, r * 0.12, 0, Math.PI * 2); g.fill();
  g.restore();
}
function blossom(g, x, y, r, col) {
  g.save(); g.translate(x, y); g.fillStyle = col;
  for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.38, r * 0.55, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(0, 0, r * 0.22, 0, Math.PI * 2); g.fill(); g.restore();
}
function bouquetCanvas(th, mirror, seed) {
  const c = mk(340, 340), g = c.getContext('2d'), r = rnd(seed);
  g.translate(mirror ? 340 : 0, 340); if (mirror) g.scale(-1, 1);
  const lc = th.light ? '#5f8f4a' : '#3d8b4a';
  for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.05 - r() * Math.PI * 0.55; leaf(g, 40 + r() * 60, -40 - r() * 60, 50 + r() * 45, a + Math.PI * 0.5 + (r() - 0.5) * 0.6, lc); }
  const spots = [[95, -95, 62], [190, -55, 46], [55, -200, 44], [160, -165, 34], [240, -125, 26], [110, -270, 26]];
  spots.forEach(([x, y, s], i) => rose(g, x, y, s, th.fl[i % 3 === 2 ? 2 : i % 2]));
  for (let i = 0; i < 9; i++) blossom(g, 30 + r() * 260, -20 - r() * 280, 9 + r() * 7, th.fl[(i + 1) % 4]);
  g.fillStyle = th.gold; g.globalAlpha = 0.8; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(20 + r() * 300, -10 - r() * 310, 1.5 + r() * 2.5, 0, Math.PI * 2); g.fill(); }
  return c;
}
function archPath(g, inset) { // Mughal arch (jharokha)
  const x0 = 58 + inset, x1 = W - 58 - inset, yS = 330 + inset * 0.4, yA = 128 + inset, yB = H - 40 - inset;
  g.moveTo(x0, yB); g.lineTo(x0, yS);
  g.bezierCurveTo(x0, yS - 120, W / 2 - 150, yA + 70, W / 2, yA);
  g.bezierCurveTo(W / 2 + 150, yA + 70, x1, yS - 120, x1, yS);
  g.lineTo(x1, yB); g.closePath();
}
function archCanvas(th) {
  const c = mk(W, H), g = c.getContext('2d');
  g.save(); g.beginPath(); g.rect(0, 0, W, H); archPath(g, 0); g.fillStyle = th.light ? 'rgba(120,70,20,.16)' : 'rgba(0,0,0,.38)'; g.fill('evenodd'); g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, W, H); archPath(g, -6); g.clip('evenodd'); g.fillStyle = rgba(th.gold, 0.2);
  for (let y = 10; y < H; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < W; x += 22) { g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
  g.restore();
  g.save(); g.strokeStyle = goldFill(g, 100, H, th.gold); g.lineWidth = 5; g.beginPath(); archPath(g, 0); g.stroke();
  g.lineWidth = 1.6; g.globalAlpha = 0.8; g.beginPath(); archPath(g, 14); g.stroke();
  g.globalAlpha = 0.5; g.setLineDash([2, 9]); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); archPath(g, 24); g.stroke(); g.setLineDash([]);
  g.restore();
  g.save(); g.fillStyle = goldFill(g, 300, 360, th.gold);
  for (const x of [58, W - 58]) { g.beginPath(); g.roundRect(x - 18, 322, 36, 14, 4); g.fill(); g.beginPath(); g.ellipse(x, 312, 13, 10, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.roundRect(x - 18, H - 92, 36, 16, 4); g.fill(); }
  g.beginPath(); g.moveTo(W / 2, 74); g.quadraticCurveTo(W / 2 + 16, 104, W / 2, 128); g.quadraticCurveTo(W / 2 - 16, 104, W / 2, 74); g.fill();
  g.beginPath(); g.arc(W / 2, 70, 6, 0, Math.PI * 2); g.fill();
  g.restore();
  mandala(g, 120, 150, 58, 0, th.gold, 0.55); mandala(g, W - 120, 150, 58, 0, th.gold, 0.55);
  return c;
}
function palaceCanvas(th) {
  const c = mk(W, 320), g = c.getContext('2d'), base = 320;
  { const pg = g.createLinearGradient(0, 0, 0, 320); pg.addColorStop(0, rgba(th.gold, th.light ? 0.35 : 0.32)); pg.addColorStop(1, rgba(th.gold, th.light ? 0.15 : 0.1)); g.fillStyle = pg; }
  const dome = (x, y, w, h) => { g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w / 2, y - h * 0.9, x - w * 0.1, y - h, x, y - h * 1.25); g.bezierCurveTo(x + w * 0.1, y - h, x + w / 2, y - h * 0.9, x + w / 2, y); g.fill(); g.fillRect(x - 2, y - h * 1.25 - 16, 4, 16); };
  g.fillRect(150, 170, 420, base); dome(360, 170, 170, 110);
  g.fillRect(60, 210, 120, base); dome(120, 210, 80, 55); g.fillRect(540, 210, 120, base); dome(600, 210, 80, 55);
  for (const x of [170, 550]) { g.fillRect(x - 8, 60, 16, base); dome(x, 60, 26, 20); }
  for (const x of [20, 700]) { g.fillRect(x - 7, 120, 14, base); dome(x, 120, 22, 16); }
  g.fillStyle = th.light ? 'rgba(255,255,255,.7)' : 'rgba(255,214,120,.55)';
  for (let i = 0; i < 6; i++) { const x = 190 + i * 64; g.beginPath(); g.moveTo(x, 300); g.lineTo(x, 240); g.arc(x + 14, 240, 14, Math.PI, 0); g.lineTo(x + 28, 300); g.closePath(); g.fill(); }
  for (const x of [90, 610]) for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x + i * 30, 260, 8, Math.PI, 0); g.lineTo(x + i * 30 + 8, 290); g.lineTo(x + i * 30 - 8, 290); g.fill(); }
  return c;
}
function bgCanvas(th) {
  const c = mk(W, H), g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.5, H * 0.78);
  bg.addColorStop(0, th.bg[0]); bg.addColorStop(1, th.bg[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = th.light ? 0.08 : 0.05;
  for (let y = 0; y < H + 120; y += 160) for (let x = (y / 160) % 2 ? 80 : 0; x < W + 120; x += 160) mandala(g, x, y, 46, 0, th.gold, 1);
  g.restore();
  return c;
}
const CACHE = new Map();
function cached(key, fn) { if (!CACHE.has(key)) CACHE.set(key, fn()); return CACHE.get(key); }

// ---------- symbols ----------
function om(g, x, y, s, th, t, glyph = 'ॐ', font = '"Yatra One"') {
  const glow = 0.5 + 0.5 * Math.sin(t * 2.5);
  g.save(); const rg = g.createRadialGradient(x, y, 0, x, y, s * 1.3); rg.addColorStop(0, rgba('#ffdc78', 0.35 + glow * 0.2)); rg.addColorStop(1, rgba('#ffc850', 0));
  g.fillStyle = rg; g.beginPath(); g.arc(x, y, s * 1.3, 0, Math.PI * 2); g.fill();
  g.strokeStyle = th.gold; g.lineWidth = 4; g.beginPath(); g.arc(x, y, s * 0.78, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + t * 0.2; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.86, y + Math.sin(a) * s * 0.86); g.lineTo(x + Math.cos(a) * s * (0.98 + (i % 2) * 0.1), y + Math.sin(a) * s * (0.98 + (i % 2) * 0.1)); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (s * 0.9) + 'px ' + font + ', serif'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14;
  g.fillStyle = goldFill(g, y - s / 2, y + s / 2, th.gold); g.fillText(glyph, x, y + s * 0.06); g.restore();
}
function swastik(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = s * 0.12; g.lineCap = 'round';
  const a = s / 2; g.beginPath();
  g.moveTo(0, -a); g.lineTo(0, a); g.moveTo(-a, 0); g.lineTo(a, 0);
  g.moveTo(0, -a); g.lineTo(a, -a); g.moveTo(a, 0); g.lineTo(a, a); g.moveTo(0, a); g.lineTo(-a, a); g.moveTo(-a, 0); g.lineTo(-a, -a);
  g.stroke(); g.fillStyle = col;
  for (const [dx, dy] of [[-a / 2, -a / 2], [a / 2, -a / 2], [-a / 2, a / 2], [a / 2, a / 2]]) { g.beginPath(); g.arc(dx, dy, s * 0.07, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
function kalash(g, x, y, s, th) {
  g.save(); g.translate(x, y);
  for (let i = -2; i <= 2; i++) leaf(g, i * s * 0.12, -s * 0.42, s * 0.28, Math.PI + i * 0.35);
  g.fillStyle = '#7a3b12'; g.beginPath(); g.ellipse(0, -s * 0.55, s * 0.17, s * 0.2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = goldFill(g, -s * 0.4, s * 0.6, th.gold);
  g.beginPath(); g.moveTo(-s * 0.2, -s * 0.4); g.lineTo(s * 0.2, -s * 0.4); g.quadraticCurveTo(s * 0.18, -s * 0.25, s * 0.42, 0);
  g.quadraticCurveTo(s * 0.55, s * 0.4, s * 0.25, s * 0.55); g.lineTo(-s * 0.25, s * 0.55); g.quadraticCurveTo(-s * 0.55, s * 0.4, -s * 0.42, 0);
  g.quadraticCurveTo(-s * 0.18, -s * 0.25, -s * 0.2, -s * 0.4); g.fill();
  g.strokeStyle = '#b3261e'; g.lineWidth = s * 0.035; g.beginPath(); g.moveTo(-s * 0.45, s * 0.05); g.lineTo(s * 0.45, s * 0.05); g.stroke();
  swastik(g, 0, s * 0.27, s * 0.22, '#b3261e');
  g.restore();
}
function diya(g, x, y, s, t, seed) {
  g.save(); g.translate(x, y);
  const fl = 1 + 0.12 * Math.sin(t * 17 + seed * 3) + 0.06 * Math.sin(t * 29 + seed);
  const rg = g.createRadialGradient(0, -s * 0.5, 0, 0, -s * 0.5, s * 1.1); rg.addColorStop(0, 'rgba(255,200,80,.45)'); rg.addColorStop(1, 'rgba(255,150,0,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(0, -s * 0.5, s * 1.1, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffdb4d'; g.beginPath(); g.moveTo(0, -s * 0.95 * fl); g.quadraticCurveTo(s * 0.2, -s * 0.45, 0, -s * 0.25); g.quadraticCurveTo(-s * 0.2, -s * 0.45, 0, -s * 0.95 * fl); g.fill();
  g.fillStyle = '#ff7b00'; g.beginPath(); g.ellipse(0, -s * 0.38, s * 0.07, s * 0.14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b5541c'; g.beginPath(); g.moveTo(-s * 0.55, -s * 0.22); g.quadraticCurveTo(0, s * 0.45, s * 0.55, -s * 0.22); g.closePath(); g.fill();
  g.fillStyle = '#d9742e'; g.beginPath(); g.ellipse(0, -s * 0.22, s * 0.55, s * 0.08, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}
function rings(g, x, y, s, th, t) {
  g.save(); g.lineWidth = s * 0.09; g.strokeStyle = goldFill(g, y - s, y + s, th.gold);
  g.beginPath(); g.arc(x - s * 0.28, y + s * 0.08, s * 0.45, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(x + s * 0.28, y + s * 0.08, s * 0.45, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#e8fbff'; g.beginPath(); g.moveTo(x - s * 0.28, y - s * 0.62); g.lineTo(x - s * 0.15, y - s * 0.48); g.lineTo(x - s * 0.28, y - s * 0.32); g.lineTo(x - s * 0.41, y - s * 0.48); g.closePath(); g.fill();
  sparkle(g, x - s * 0.2, y - s * 0.62, s * 0.12 * (0.6 + 0.4 * Math.sin(t * 4)), '#fff');
  g.restore();
}
function hearts(g, x, y, s, th, t) {
  const b = 1 + 0.05 * Math.sin(t * 5);
  g.save(); g.fillStyle = th.accent; heartPath(g, x - s * 0.25, y, s * 0.8 * b); g.fill();
  g.fillStyle = goldFill(g, y - s, y + s, th.gold); heartPath(g, x + s * 0.25, y + s * 0.05, s * 0.8 * b); g.fill(); g.restore();
}
function crescent(g, x, y, s, th, t) {
  g.save(); const rg = g.createRadialGradient(x, y, 0, x, y, s * 1.4); rg.addColorStop(0, 'rgba(255,240,180,.3)'); rg.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(x, y, s * 1.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.rect(x - s * 2, y - s * 2, s * 4, s * 4); g.arc(x + s * 0.28, y - s * 0.12, s * 0.6, 0, Math.PI * 2); g.clip('evenodd');
  g.fillStyle = goldFill(g, y - s, y + s, th.gold); g.beginPath(); g.arc(x, y, s * 0.7, 0, Math.PI * 2); g.fill();
  g.restore();
  g.save(); g.translate(x + s * 0.42, y - s * 0.12); g.rotate(t * 0.3); g.fillStyle = th.gold; g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.09 : s * 0.22, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.fill(); g.restore();
}
function moonStars(g, x, y, s, th, t) {
  crescent(g, x, y, s * 0.85, th, t);
  const r = rnd(3);
  for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = s * (0.9 + r() * 0.5); sparkle(g, x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.06 + 0.05 * (0.5 + 0.5 * Math.sin(t * 3 + i))), '#fff8d0'); }
}
function balloon(g, x, y, s, col, t, i) {
  const bx = x + Math.sin(t * 1.3 + i) * 8, by = y + Math.sin(t * 1.7 + i * 2) * 10;
  g.save(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by + s * 0.6); g.quadraticCurveTo(bx + 12, by + s * 1.2, bx - 4, by + s * 1.9); g.stroke();
  const gr = g.createRadialGradient(bx - s * 0.2, by - s * 0.25, s * 0.05, bx, by, s * 0.65); gr.addColorStop(0, shade(col, 0.5)); gr.addColorStop(1, col);
  g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, s * 0.48, s * 0.6, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(bx - 6, by + s * 0.62); g.lineTo(bx + 6, by + s * 0.62); g.lineTo(bx, by + s * 0.55); g.fill(); g.restore();
}
function cake(g, x, y, s, th, t) {
  g.save();
  const tiers = [[s * 1.0, s * 0.34, '#ff8fb5'], [s * 0.75, s * 0.3, '#fff0f6'], [s * 0.5, s * 0.26, '#ffcf5c']];
  let yy = y + s * 0.5;
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x, yy + 6, s * 0.62, s * 0.08, 0, 0, Math.PI * 2); g.fill();
  for (const [w, h, c] of tiers) {
    g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, yy - h, w, h, 10); g.fill();
    g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x - w / 2 + w * (i + 0.5) / 6, yy - h, w / 14, 0, Math.PI); g.fill(); }
    yy -= h;
  }
  for (let i = -1; i <= 1; i++) {
    const cx = x + i * s * 0.14; g.fillStyle = ['#5ec8ff', '#ff5fa2', '#8dff7a'][i + 1]; g.fillRect(cx - 5, yy - s * 0.2, 10, s * 0.2);
    const fl = 1 + 0.15 * Math.sin(t * 15 + i * 2); g.fillStyle = '#ffd84d';
    g.beginPath(); g.moveTo(cx, yy - s * 0.2 - 26 * fl); g.quadraticCurveTo(cx + 9, yy - s * 0.2 - 8, cx, yy - s * 0.2); g.quadraticCurveTo(cx - 9, yy - s * 0.2 - 8, cx, yy - s * 0.2 - 26 * fl); g.fill();
  }
  g.restore();
}
function ribbon(g, x, y, s, th) {
  g.save(); g.fillStyle = '#d4141c'; g.fillRect(x - s * 1.6, y - s * 0.07, s * 3.2, s * 0.14);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - s * 1.6, y - s * 0.07, s * 3.2, s * 0.03);
  g.fillStyle = '#e8222b';
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * s * 0.7, y - s * 0.55, x + d * s * 0.55, y + s * 0.05); g.quadraticCurveTo(x + d * s * 0.3, y + s * 0.15, x, y); g.fill(); }
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * s * 0.35, y + s * 0.75); g.lineTo(x + d * s * 0.18, y + s * 0.65); g.lineTo(x + d * s * 0.08, y + s * 0.78); g.closePath(); g.fill(); }
  g.fillStyle = goldFill(g, y - 30, y + 30, th.gold); g.beginPath(); g.arc(x, y, s * 0.12, 0, Math.PI * 2); g.fill();
  g.restore();
}
function trishul(g, x, y, s, th, t) {
  g.save(); g.strokeStyle = goldFill(g, y - s, y + s, th.gold); g.lineWidth = s * 0.07; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y - s * 0.75); g.lineTo(x, y + s * 0.8); g.stroke();
  g.beginPath(); g.moveTo(x - s * 0.38, y - s * 0.55); g.quadraticCurveTo(x - s * 0.36, y - s * 0.05, x, y - s * 0.05); g.quadraticCurveTo(x + s * 0.36, y - s * 0.05, x + s * 0.38, y - s * 0.55); g.stroke();
  g.fillStyle = th.gold;
  for (const dx of [-0.38, 0, 0.38]) { g.beginPath(); g.moveTo(x + dx * s, y - s * (dx ? 0.72 : 0.95)); g.lineTo(x + dx * s + s * 0.07, y - s * (dx ? 0.52 : 0.72)); g.lineTo(x + dx * s - s * 0.07, y - s * (dx ? 0.52 : 0.72)); g.closePath(); g.fill(); }
  g.fillStyle = '#d4141c'; g.beginPath(); g.moveTo(x + 4, y + s * 0.05); g.quadraticCurveTo(x + s * 0.5 + Math.sin(t * 3) * 10, y + s * 0.15, x + s * 0.55, y + s * 0.42); g.lineTo(x + 4, y + s * 0.38); g.fill();
  g.restore();
}
const omFor = (g, x, y, s, th, t, lang) => (lang === 'pa' ? om(g, x, y, s, th, t, 'ੴ', '"Baloo Paaji 2"') : om(g, x, y, s, th, t));
const SYMBOLS = {
  om: omFor,
  kalash: (g, x, y, s, th, t) => { kalash(g, x, y + s * 0.1, s * 1.15, th); diya(g, x - s * 0.95, y + s * 0.75, s * 0.4, t, 1); diya(g, x + s * 0.95, y + s * 0.75, s * 0.4, t, 2); },
  rings, hearts, crescent, moonStars, cake, ribbon, trishul,
  diyas: (g, x, y, s, th, t, lang) => { omFor(g, x, y - s * 0.15, s * 0.8, th, t, lang); for (let i = -1; i <= 1; i++) diya(g, x + i * s * 0.75, y + s * 0.95, s * 0.42, t, i + 2); },
  baby: (g, x, y, s, th, t) => { moonStars(g, x, y, s, th, t); hearts(g, x - s * 0.9, y + s * 0.8, s * 0.35, th, t); hearts(g, x + s * 0.9, y + s * 0.8, s * 0.35, th, t + 1); },
};

// ---------- moving layers ----------
function particles(g, kind, th, t) {
  const r = rnd(42), n = kind === 'confetti' ? 40 : 24;
  for (let i = 0; i < n; i++) {
    const sp = 40 + r() * 70, x0 = r() * W, ph = r() * H * 1.5, sz = 8 + r() * 12, rot0 = r() * 6, wob = r() * 6;
    const y = ((ph + t * sp) % (H + 100)) - 50, x = x0 + Math.sin(t * 0.8 + wob) * 30, rot = rot0 + t * (0.6 + r());
    if (kind === 'sparkle') { const tw = 0.5 + 0.5 * Math.sin(t * 3 + i); g.save(); g.globalAlpha = 0.3 + 0.6 * tw; sparkle(g, x0, (ph * 0.6) % H, sz * 0.6 * tw + 2, i % 3 ? '#fff6d0' : th.gold); g.restore(); continue; }
    g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = 0.85;
    if (kind === 'petals' || kind === 'rose') {
      const col = (kind === 'rose' ? ['#ff4d6d', '#ff8fab', '#c9184a'] : ['#ff7a00', '#ffb31a', '#e63946'])[i % 3];
      const pg = g.createLinearGradient(0, -sz, 0, sz); pg.addColorStop(0, shade(col, 0.35)); pg.addColorStop(1, col);
      g.fillStyle = pg; g.beginPath(); g.ellipse(0, 0, sz * 0.45, sz, 0, 0, Math.PI * 2); g.fill();
    } else if (kind === 'confetti') { g.fillStyle = ['#ff5fa2', '#ffd34d', '#5ec8ff', '#8dff7a', '#ffffff'][i % 5]; g.fillRect(-sz / 2, -sz / 4, sz, sz / 2); }
    else if (kind === 'hearts') { g.fillStyle = i % 2 ? th.accent : '#ffffff'; g.globalAlpha = 0.6; heartPath(g, 0, 0, sz); g.fill(); }
    g.restore();
  }
}
function bokeh(g, th, t) {
  const r = rnd(9);
  for (let i = 0; i < 9; i++) {
    const x = (r() * W + t * (6 + r() * 10)) % (W + 200) - 100, y = r() * H, s = 50 + r() * 90, a = 0.06 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.8 + i));
    const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, rgba(i % 2 ? th.gold : th.accent, a)); gr.addColorStop(1, rgba(th.gold, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  }
}
function glitter(g, th, t) {
  const r = rnd(77);
  for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, ph = r() * 6, sp = 2 + r() * 3; const k = Math.max(0, Math.sin(t * sp + ph)); if (k > 0.75) sparkle(g, x, y, 2 + (k - 0.75) * 26, i % 3 ? '#fffbe8' : th.gold); }
}
function toran(g, t) {
  const sway = Math.sin(t * 1.6) * 0.06;
  for (let i = 0; i < 9; i++) leaf(g, 60 + i * 75, 30, 34, sway * (i % 2 ? 1 : -1));
  for (let i = 0; i <= 18; i++) marigold(g, 22 + i * 37.6, 26 + Math.sin(i / 18 * Math.PI) * 18, 15, i % 2 ? '#ffb31a' : '#ff7a00');
  for (let i = 0; i < 2; i++) { const x = [24, W - 24][i]; for (let k = 1; k <= 9; k++) marigold(g, x + Math.sin(t * 1.4 + i) * k * 1.5, 28 + k * 30, 12, k % 2 ? '#ffb31a' : '#ff6a00'); }
}
function bell(g, x, y, len, th, t, i) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.8 + i) * 0.12);
  g.strokeStyle = rgba(th.gold, 0.85); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.stroke();
  for (let k = 1; k < 4; k++) { g.fillStyle = k % 2 ? '#ff8f00' : '#ffc107'; g.beginPath(); g.arc(0, len * k / 4, 6, 0, Math.PI * 2); g.fill(); }
  g.translate(0, len); g.fillStyle = goldFill(g, 0, 46, th.gold);
  g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-8, 16, -22, 40); g.lineTo(22, 40); g.quadraticCurveTo(8, 16, 6, 0); g.closePath(); g.fill();
  g.beginPath(); g.arc(0, 44, 6, 0, Math.PI * 2); g.fill();
  g.restore();
}
function lantern(g, x, y, len, th, t, i) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.4 + i) * 0.08);
  g.strokeStyle = rgba(th.gold, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.stroke();
  g.translate(0, len);
  const gl = g.createRadialGradient(0, 40, 0, 0, 40, 70); gl.addColorStop(0, 'rgba(255,220,130,.45)'); gl.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 40, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = goldFill(g, 0, 90, th.gold);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(14, 14); g.lineTo(-14, 14); g.fill();
  g.beginPath(); g.moveTo(-16, 16); g.lineTo(16, 16); g.lineTo(22, 50); g.lineTo(12, 72); g.lineTo(-12, 72); g.lineTo(-22, 50); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,236,170,.9)'; g.beginPath(); g.moveTo(-9, 24); g.lineTo(9, 24); g.lineTo(13, 50); g.lineTo(7, 64); g.lineTo(-7, 64); g.lineTo(-13, 50); g.closePath(); g.fill();
  g.fillStyle = th.gold; g.beginPath(); g.moveTo(-6, 74); g.lineTo(6, 74); g.lineTo(0, 92); g.fill();
  g.restore();
}
function bunting(g, th, t) {
  const cols = ['#ff5fa2', '#ffd34d', '#5ec8ff', '#8dff7a', '#ff8a3d'];
  for (let row = 0; row < 2; row++) {
    const y0 = 30 + row * 70, sag = 40;
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); g.stroke();
    for (let i = 0; i < 11; i++) {
      const u = (i + 0.5) / 11, x = u * W, y = y0 + sag * 4 * u * (1 - u);
      g.save(); g.translate(x, y); g.rotate(Math.sin(t * 2 + i + row) * 0.08); g.fillStyle = cols[(i + row) % 5]; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.lineTo(0, 38); g.closePath(); g.fill(); g.restore();
    }
  }
}
function hangingStars(g, th, t) {
  const xs = [110, 210, 510, 610], lens = [90, 150, 140, 80];
  xs.forEach((x, i) => {
    g.save(); g.translate(x, 0); g.rotate(Math.sin(t * 1.5 + i) * 0.1); g.strokeStyle = rgba(th.gold, 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, lens[i]); g.stroke();
    g.translate(0, lens[i] + 18); g.fillStyle = goldFill(g, -20, 20, th.gold); g.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 8 : 20, an = k / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    g.closePath(); g.fill(); g.restore();
  });
}
function hangings(g, tpl, th, t) {
  const h = tpl.hang;
  if (h === 'toran') { toran(g, t); [170, 270, W - 270, W - 170].forEach((x, i) => bell(g, x, 40, 60 + (i % 2) * 50, th, t, i)); }
  else if (h === 'bells') [140, 250, W - 250, W - 140].forEach((x, i) => bell(g, x, 0, 100 + (i % 2) * 60, th, t, i));
  else if (h === 'lanterns') [150, 260, W - 260, W - 150].forEach((x, i) => lantern(g, x, 0, 80 + (i % 2) * 70, th, t, i));
  else if (h === 'bunting') bunting(g, th, t);
  else if (h === 'stars') hangingStars(g, th, t);
}
function background(g, tpl, th, key, t) {
  g.drawImage(cached('bg' + key, () => bgCanvas(th)), 0, 0);
  g.save(); g.globalAlpha = th.light ? 0.08 : 0.07; mandala(g, W / 2, H * 0.47, 420, t * 0.05, th.gold, 1); g.restore();
  bokeh(g, th, t);
  if (tpl.sky === 'palace') g.drawImage(cached('pal' + key, () => palaceCanvas(th)), 0, H - 360);
  if (th.parts === 'confetti') { const cols = ['#ff5fa2', '#ffd34d', '#5ec8ff', '#8dff7a', '#ff8a3d']; [[110, 980], [190, 1070], [610, 970], [530, 1065]].forEach(([x, y], i) => balloon(g, x, y, 58, cols[i % 5], t, i)); }
  g.drawImage(cached('arch' + key, () => archCanvas(th)), 0, 0);
}
function foreground(g, tpl, th, key, t) {
  const L = cached('bqL' + key, () => bouquetCanvas(th, false, 5)), R = cached('bqR' + key, () => bouquetCanvas(th, true, 11));
  const sw = Math.sin(t * 1.1) * 0.015;
  g.save(); g.translate(0, H); g.rotate(sw); g.drawImage(L, -30, -330); g.restore();
  g.save(); g.translate(W, H); g.rotate(-sw); g.drawImage(R, -310, -330); g.restore();
  g.save(); g.translate(58, 350); g.scale(0.42, 0.42); g.rotate(-0.15 + sw); g.drawImage(L, -120, -260); g.restore();
  g.save(); g.translate(W - 58, 350); g.scale(0.42, 0.42); g.rotate(0.15 - sw); g.drawImage(R, -220, -260); g.restore();
  particles(g, th.parts, th, t);
  hangings(g, tpl, th, t);
  glitter(g, th, t);
}

// ---------- scenes ----------
const SC = [0, 3.6, 7.4, 13.2, 18.4, 21.6, 24];
function sceneAlpha(t, i) {
  const a = SC[i], b = SC[i + 1];
  if (t < a || t > b + (i === 5 ? 1 : 0)) return 0;
  const fi = i === 0 ? 1 : clamp((t - a) / 0.45), fo = i === 5 ? 1 : clamp((b - t) / 0.4);
  return Math.min(fi, fo);
}
function divider(g, y, th, alpha, w = 340) {
  g.save(); g.globalAlpha *= alpha; g.strokeStyle = goldFill(g, y - 2, y + 2, th.gold); g.lineWidth = 2;
  const hw = w / 2 * easeOut(alpha);
  g.beginPath(); g.moveTo(W / 2 - hw, y); g.lineTo(W / 2 - 24, y); g.moveTo(W / 2 + 24, y); g.lineTo(W / 2 + hw, y); g.stroke();
  g.fillStyle = th.gold; g.beginPath(); g.moveTo(W / 2, y - 12); g.lineTo(W / 2 + 12, y); g.lineTo(W / 2, y + 12); g.lineTo(W / 2 - 12, y); g.closePath(); g.fill();
  for (const d of [-1, 1]) { g.beginPath(); g.arc(W / 2 + d * (hw + 6), y, 4, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
function photoDisc(g, img, x, y, r, th, t) {
  if (!img || r <= 1) return;
  g.save();
  const gl = g.createRadialGradient(x, y, r * 0.8, x, y, r * 1.5); gl.addColorStop(0, rgba(th.gold, 0.45)); gl.addColorStop(1, rgba(th.gold, 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 1.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
  const s = Math.max(2 * r / img.width, 2 * r / img.height) * (1.04 + 0.03 * Math.sin(t * 0.5)); g.drawImage(img, x - img.width * s / 2, y - img.height * s / 2, img.width * s, img.height * s);
  g.restore();
  g.save(); g.strokeStyle = goldFill(g, y - r, y + r, th.gold); g.lineWidth = 7; g.beginPath(); g.arc(x, y, r + 4, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.setLineDash([2, 9]); g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r + 17, 0, Math.PI * 2); g.stroke(); g.restore();
  for (const [a, s2] of [[2.3, 26], [2.68, 17], [1.95, 15], [0.84, 26], [0.46, 17], [1.19, 15]]) rose(g, x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6), s2 * r / 130, th.fl[s2 > 20 ? 0 : 1]);
}

function drawFrame(g, tpl, d, t, opts = {}) {
  const thKey = d.theme && THEMES[d.theme] ? d.theme : tpl.theme, th = THEMES[thKey], sym = SYMBOLS[tpl.symbol];
  const lang = d.lang || 'hi'; if (window.LANGS && window.LANGS[lang]) LANG = window.LANGS[lang];
  const gen = LANG.gen || {}, img = d.photoImg || null, txt = th.text, lt = { light: !!th.light };
  const O = (o) => Object.assign(o, lt);
  g.save(); g.clearRect(0, 0, W, H);
  background(g, tpl, th, thKey, t);
  const cy = 30;
  const cam = (i, fn) => {
    const a = sceneAlpha(t, i); if (a <= 0) return;
    const s = 1 + 0.035 * clamp((t - SC[i]) / (SC[i + 1] - SC[i]));
    g.save(); g.globalAlpha = a; g.translate(W / 2, H * 0.45); g.scale(s, s); g.translate(-W / 2, -H * 0.45); fn(SC[i]); g.restore();
  };
  const symAt = (x, y, s) => { if (s <= 0.01) return; g.save(); g.translate(x, y); g.scale(s, s); sym(g, 0, 0, 170, th, t, lang); g.restore(); };
  const en = lang === 'en';
  cam(0, () => {
    if (img && !tpl.couple) photoDisc(g, img, W / 2, 560 + cy, 150 * easeBack((t - 0.2) / 1.0), th, t);
    else symAt(W / 2, 560 + cy, easeBack((t - 0.2) / 1.0));
    text(g, d.top, W / 2, 860 + cy, O({ font: 'head', size: 46, gold: th.gold, alpha: appear(t, 1.0), maxW: 520, wrap: 2, reveal: (t - 1.0) / 1.2 }));
  });
  cam(1, (t0) => {
    symAt(W / 2, 340 + cy, easeOut((t - t0) / 0.6) * 0.55);
    const k = easeBack((t - t0 - 0.3) / 0.8);
    g.save(); g.translate(W / 2, 600 + cy); g.scale(0.75 + 0.25 * k, 0.75 + 0.25 * k);
    text(g, d.title, 0, 0, O({ font: 'head', size: en ? 76 : 100, gold: th.gold, alpha: clamp(k), maxW: 540, wrap: 2, shine: (t - t0 - 1.3) / 1.4 })); g.restore();
    divider(g, 725 + cy, th, appear(t, t0 + 0.9));
    text(g, d.invite, W / 2, 830 + cy, O({ size: en ? 44 : 40, color: txt, alpha: appear(t, t0 + 1.2), wrap: 3, maxW: 520 }));
  });
  cam(2, (t0) => {
    const nsz = en ? 112 : 88;
    if (tpl.couple) {
      const top = img ? 500 : 340, gap = img ? 0.8 : 1;
      if (img) photoDisc(g, img, W / 2, 330 + cy, 118 * easeBack((t - t0) / 0.8), th, t);
      else text(g, d.aPre, W / 2, top + cy, O({ size: 32, color: txt, alpha: appear(t, t0 + 0.1) }));
      text(g, d.a, W / 2, top + 90 * gap + cy, O({ font: 'name', size: nsz * gap, gold: th.gold, alpha: appear(t, t0 + 0.2), maxW: 540, reveal: (t - t0 - 0.2) / 0.9 }));
      text(g, d.aSub, W / 2, top + 168 * gap + cy, O({ size: 29, color: txt, alpha: appear(t, t0 + 0.7), wrap: 2, maxW: 520 }));
      const j = easeBack((t - t0 - 1.0) / 0.7);
      if (j > 0.01) {
        g.save(); g.translate(W / 2, top + 265 * gap + cy); g.scale(j * gap, j * gap);
        if (tpl.joinHeart) hearts(g, 0, 0, 64, th, t); else text(g, d.join || gen.join || '&', 0, 0, O({ font: en ? 'name' : 'head', size: en ? 96 : 62, color: th.accent }));
        g.restore();
      }
      if (!img) text(g, d.bPre, W / 2, top + 370 + cy, O({ size: 32, color: txt, alpha: appear(t, t0 + 1.3) }));
      text(g, d.b, W / 2, top + (img ? 350 : 460) + cy, O({ font: 'name', size: nsz * gap, gold: th.gold, alpha: appear(t, t0 + 1.4), maxW: 540, reveal: (t - t0 - 1.4) / 0.9 }));
      text(g, d.bSub, W / 2, top + (img ? 420 : 540) + cy, O({ size: 29, color: txt, alpha: appear(t, t0 + 1.9), wrap: 2, maxW: 520 }));
    } else {
      if (img) photoDisc(g, img, W / 2, 395 + cy, 135 * easeBack((t - t0) / 0.8), th, t);
      else symAt(W / 2, 380 + cy, easeOut((t - t0) / 0.6) * 0.62);
      text(g, d.aPre, W / 2, 600 + cy, O({ size: 38, color: txt, alpha: appear(t, t0 + 0.4), wrap: 2 }));
      const k = easeBack((t - t0 - 0.7) / 0.8);
      g.save(); g.translate(W / 2, 705 + cy); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
      text(g, d.a, 0, 0, O({ font: 'name', size: nsz + 8, gold: th.gold, alpha: clamp(k), maxW: 560, shine: (t - t0 - 1.6) / 1.4 })); g.restore();
      text(g, d.aSub, W / 2, 830 + cy, O({ size: 34, color: txt, alpha: appear(t, t0 + 1.4), wrap: 3, maxW: 520 }));
    }
  });
  cam(3, (t0) => {
    const ev = (d.events || []).filter((e) => e && (e[0] || e[1] || e[2])).slice(0, 4);
    text(g, gen.evHead, W / 2, 300 + cy, O({ font: 'head', size: 58, gold: th.gold, alpha: appear(t, t0), reveal: (t - t0) / 0.8 }));
    divider(g, 362 + cy, th, appear(t, t0 + 0.2));
    const n = Math.max(1, ev.length), rowH = n === 1 ? 330 : n === 2 ? 225 : n === 3 ? 180 : 145;
    const top = 400 + cy + (4 * 145 - n * rowH) / 2 + (n === 1 ? 30 : 0);
    ev.forEach((e, i) => {
      const k = appear(t, t0 + 0.4 + i * 0.45), y = top + i * rowH, x = W / 2 + (1 - k) * (i % 2 ? 70 : -70);
      if (k <= 0) return;
      g.save(); g.globalAlpha *= k;
      g.fillStyle = th.light ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.28)'; g.strokeStyle = goldFill(g, y, y + rowH, th.gold); g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(x - 270, y, 540, rowH - 22, 24); g.fill(); g.stroke();
      g.save(); g.lineWidth = 1; g.globalAlpha *= 0.6; g.beginPath(); g.roundRect(x - 260, y + 8, 520, rowH - 38, 18); g.stroke(); g.restore();
      const big = n === 1, s4 = n > 3;
      text(g, e[0], x, y + (big ? 72 : 42), O({ font: 'head', size: big ? 58 : s4 ? 36 : 42, gold: th.gold, maxW: 490 }));
      text(g, e[1], x, y + (big ? 170 : s4 ? 86 : 96), O({ size: big ? 44 : s4 ? 29 : 33, color: txt, maxW: 490 }));
      if (e[2]) text(g, e[2], x, y + (big ? 240 : s4 ? 118 : 134), O({ size: big ? 38 : s4 ? 25 : 29, color: th.accent, maxW: 490 }));
      g.restore();
    });
  });
  cam(4, (t0) => {
    const pk = easeBack((t - t0) / 0.7), py = 440 + cy;
    if (pk > 0.01) {
      g.save(); g.translate(W / 2, py + Math.sin(t * 3) * 4); g.scale(pk, pk); g.fillStyle = goldFill(g, -70, 70, th.gold);
      g.beginPath(); g.arc(0, -20, 50, Math.PI, 0); g.quadraticCurveTo(50, 20, 0, 70); g.quadraticCurveTo(-50, 20, -50, -20); g.fill();
      g.fillStyle = th.bg[1]; g.beginPath(); g.arc(0, -20, 20, 0, Math.PI * 2); g.fill(); g.restore();
      g.save(); g.globalAlpha *= 0.35 * pk; g.fillStyle = th.gold; g.beginPath(); g.ellipse(W / 2, py + 84, 40, 10, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    text(g, gen.venueHead, W / 2, 570 + cy, O({ size: 38, color: th.accent, alpha: appear(t, t0 + 0.3) }));
    text(g, d.venue, W / 2, 670 + cy, O({ font: 'head', size: 64, gold: th.gold, alpha: appear(t, t0 + 0.5), wrap: 2, maxW: 540, reveal: (t - t0 - 0.5) / 0.9 }));
    text(g, d.address, W / 2, 820 + cy, O({ size: 36, color: txt, alpha: appear(t, t0 + 0.9), wrap: 3, maxW: 520 }));
  });
  cam(5, (t0) => {
    text(g, d.close, W / 2, 440 + cy, O({ font: 'head', size: en ? 44 : 50, gold: th.gold, alpha: appear(t, t0), wrap: 3, maxW: 540, reveal: (t - t0) / 1.0 }));
    divider(g, 580 + cy, th, appear(t, t0 + 0.3));
    text(g, gen.fromHead, W / 2, 655 + cy, O({ size: 34, color: th.accent, alpha: appear(t, t0 + 0.5) }));
    text(g, d.from, W / 2, 745 + cy, O({ font: en ? 'name' : 'head', size: en ? 76 : 56, color: txt, alpha: appear(t, t0 + 0.7), wrap: 2, maxW: 540 }));
    if (d.phone) text(g, gen.phoneHead + ': ' + d.phone, W / 2, 870 + cy, O({ size: 34, color: txt, alpha: appear(t, t0 + 1.0) }));
    if (tpl.hang === 'toran' || tpl.hang === 'bells') for (let i = -1; i <= 1; i++) { g.save(); g.globalAlpha *= appear(t, t0 + 0.8 + (i + 1) * 0.2); diya(g, W / 2 + i * 110, 1000, 52, t, i + 5); g.restore(); }
    else { g.save(); g.globalAlpha *= appear(t, t0 + 0.8); symAt(W / 2, 985, 0.4); g.restore(); }
  });
  foreground(g, tpl, th, thKey, t);
  if (opts.watermark) watermark(g);
  g.restore();
}
function watermark(g) {
  g.save(); g.translate(W / 2, H / 2); g.rotate(-0.45);
  g.font = '700 54px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.22)'; g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
  for (let y = -900; y <= 900; y += 210) { const s = 'PREVIEW  •  प्रीव्यू  •  PREVIEW'; g.fillText(s, 0, y); g.strokeText(s, 0, y); }
  g.restore();
  g.save(); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, H - 92, W, 92); g.fillStyle = '#fff'; g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('PREVIEW — ₹99 HD, no watermark', W / 2, H - 46); g.restore();
}

// ---------- MP4 (reader for the music, writer for the result) ----------
function readBoxes(dv, s, e) {
  const out = [];
  while (s + 8 <= e) {
    let size = dv.getUint32(s); const type = String.fromCharCode(dv.getUint8(s + 4), dv.getUint8(s + 5), dv.getUint8(s + 6), dv.getUint8(s + 7));
    let hdr = 8; if (size === 1) { size = Number(dv.getBigUint64(s + 8)); hdr = 16; } else if (size === 0) size = e - s;
    out.push({ type, start: s, body: s + hdr, end: s + size }); s += size;
  }
  return out;
}
const kid = (dv, b, t) => readBoxes(dv, b.body, b.end).find((x) => x.type === t);
function parseAudio(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const moov = readBoxes(dv, 0, bytes.length).find((b) => b.type === 'moov');
  const trak = readBoxes(dv, moov.body, moov.end).find((b) => b.type === 'trak');
  const mdia = kid(dv, trak, 'mdia'), mdhd = kid(dv, mdia, 'mdhd'), ver = dv.getUint8(mdhd.body);
  const timescale = dv.getUint32(mdhd.body + (ver ? 20 : 12));
  const stbl = kid(dv, kid(dv, mdia, 'minf'), 'stbl'), get = (t) => kid(dv, stbl, t);
  const stsd = get('stsd'), stts = get('stts'), stsc = get('stsc'), stsz = get('stsz'), stco = get('stco'), co64 = get('co64');
  const sizes = []; { const fixed = dv.getUint32(stsz.body + 4), n = dv.getUint32(stsz.body + 8); for (let i = 0; i < n; i++) sizes.push(fixed || dv.getUint32(stsz.body + 12 + i * 4)); }
  const offs = []; if (stco) { const n = dv.getUint32(stco.body + 4); for (let i = 0; i < n; i++) offs.push(dv.getUint32(stco.body + 8 + i * 4)); }
  else { const n = dv.getUint32(co64.body + 4); for (let i = 0; i < n; i++) offs.push(Number(dv.getBigUint64(co64.body + 8 + i * 8))); }
  const sc = []; { const n = dv.getUint32(stsc.body + 4); for (let i = 0; i < n; i++) sc.push([dv.getUint32(stsc.body + 8 + i * 12), dv.getUint32(stsc.body + 12 + i * 12)]); }
  const deltas = []; { const n = dv.getUint32(stts.body + 4); for (let i = 0; i < n; i++) { const c = dv.getUint32(stts.body + 8 + i * 8), d = dv.getUint32(stts.body + 12 + i * 8); for (let k = 0; k < c; k++) deltas.push(d); } }
  const samples = []; let si = 0;
  for (let ch = 0; ch < offs.length; ch++) {
    let per = 0; for (const [first, spc] of sc) if (ch + 1 >= first) per = spc;
    let o = offs[ch];
    for (let k = 0; k < per && si < sizes.length; k++, si++) { samples.push({ data: bytes.subarray(o, o + sizes[si]), dur: deltas[si] }); o += sizes[si]; }
  }
  return { ts: timescale, samples, stsdRaw: bytes.slice(stsd.start, stsd.end) };
}
function box(type, ...parts) {
  const len = 8 + parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(len), dv = new DataView(out.buffer);
  dv.setUint32(0, len); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  let o = 8; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
const u8 = (...a) => new Uint8Array(a), te = (s) => new TextEncoder().encode(s);
function u32(...v) { const b = new Uint8Array(v.length * 4), dv = new DataView(b.buffer); v.forEach((x, i) => dv.setUint32(i * 4, x >>> 0)); return b; }
function u16(...v) { const b = new Uint8Array(v.length * 2), dv = new DataView(b.buffer); v.forEach((x, i) => dv.setUint16(i * 2, x)); return b; }
const full = (type, ver, flags, ...parts) => box(type, u8(ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255), ...parts);
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
function rle(arr) { const out = []; for (const v of arr) { const l = out[out.length - 1]; if (l && l[1] === v) l[0]++; else out.push([1, v]); } return out; }
function trak(id, kind, ts, durTS, durMs, stsd, samples, chunkOff, w, h) {
  const n = samples.length, st = rle(samples.map((s) => s.dur));
  const parts = [stsd, full('stts', 0, 0, u32(st.length, ...st.flat()))];
  if (kind === 'vide') parts.push(full('stss', 0, 0, u32(samples.filter((s) => s.key).length, ...samples.map((s, i) => (s.key ? i + 1 : 0)).filter(Boolean))));
  parts.push(full('stsc', 0, 0, u32(1, 1, n, 1)), full('stsz', 0, 0, u32(0, n, ...samples.map((s) => s.data.length))), full('stco', 0, 0, u32(1, chunkOff)));
  const head = kind === 'vide' ? full('vmhd', 0, 1, new Uint8Array(8)) : full('smhd', 0, 0, u32(0));
  const minf = box('minf', head, box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), box('stbl', ...parts));
  const name = kind === 'vide' ? 'VideoHandler\0' : 'SoundHandler\0';
  const mdia = box('mdia', full('mdhd', 0, 0, u32(0, 0, ts, durTS), u16(0x55c4, 0)), full('hdlr', 0, 0, u32(0), te(kind), new Uint8Array(12), te(name)), minf);
  const tkhd = full('tkhd', 0, 3, u32(0, 0, id, 0, durMs, 0, 0), u16(0, kind === 'soun' ? 1 : 0, kind === 'soun' ? 0x100 : 0, 0), MATRIX, u32(w << 16, h << 16));
  return box('trak', tkhd, mdia);
}
function writeMp4(v, a) {
  const ftyp = box('ftyp', te('isom'), u32(512), te('isomiso2avc1mp41'));
  const vBytes = v.samples.reduce((x, s) => x + s.data.length, 0), aBytes = a ? a.samples.reduce((x, s) => x + s.data.length, 0) : 0;
  const vOff = ftyp.length + 8, aOff = vOff + vBytes;
  const vDur = v.samples.reduce((x, s) => x + s.dur, 0), vMs = Math.round(vDur / v.ts * 1000);
  const avc1 = box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(v.w, v.h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(0x18, 0xffff), box('avcC', v.avcC));
  const traks = [trak(1, 'vide', v.ts, vDur, vMs, full('stsd', 0, 0, u32(1), avc1), v.samples, vOff, v.w, v.h)];
  let movMs = vMs;
  if (a) { const aDur = a.samples.reduce((x, s) => x + s.dur, 0), aMs = Math.round(aDur / a.ts * 1000); movMs = Math.max(movMs, aMs); traks.push(trak(2, 'soun', a.ts, aDur, aMs, a.stsdRaw, a.samples, aOff, 0, 0)); }
  const mvhd = full('mvhd', 0, 0, u32(0, 0, 1000, movMs, 0x10000), u16(0x100, 0), new Uint8Array(8), MATRIX, new Uint8Array(24), u32(3));
  const moov = box('moov', mvhd, ...traks);
  const out = new Uint8Array(ftyp.length + 8 + vBytes + aBytes + moov.length); let o = 0;
  out.set(ftyp, o); o += ftyp.length; out.set(u32(8 + vBytes + aBytes), o); out.set(te('mdat'), o + 4); o += 8;
  for (const s of v.samples) { out.set(s.data, o); o += s.data.length; }
  if (a) for (const s of a.samples) { out.set(s.data, o); o += s.data.length; }
  out.set(moov, o); return out;
}

async function pickCodec() {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const codec of ['avc1.640028', 'avc1.4D4028', 'avc1.42E028', 'avc1.42001f']) {
    const c = { codec, width: W, height: H, bitrate: 3500000, framerate: FPS, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* next */ }
  }
  return null;
}

// export the full video; onProgress(0..1). Returns a Blob (video/mp4).
async function exportVideo(tpl, d, onProgress, watermarkOn = false) {
  const cfg = await pickCodec();
  if (!cfg) throw new Error('NO_ENCODER');
  const C = document.createElement('canvas'); C.width = W; C.height = H; const g = C.getContext('2d');
  const musicBytes = new Uint8Array(await (await fetch('music/' + (d.music || tpl.music) + '.m4a')).arrayBuffer());
  const audio = parseAudio(musicBytes);
  const maxA = DUR * audio.ts; let acc = 0; audio.samples = audio.samples.filter((s) => (acc += s.dur) <= maxA + 1);
  const samples = []; let avcC = null, err = null;
  const enc = new VideoEncoder({
    output: (chunk, meta) => { if (meta && meta.decoderConfig && meta.decoderConfig.description) avcC = new Uint8Array(meta.decoderConfig.description); const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); samples.push({ data: b, key: chunk.type === 'key', ts: chunk.timestamp, dur: 1000 }); },
    error: (e) => { err = e; },
  });
  enc.configure(cfg);
  const n = DUR * FPS;
  for (let f = 0; f < n; f++) {
    if (err) throw err;
    drawFrame(g, tpl, d, f / FPS, { watermark: watermarkOn });
    const vf = new VideoFrame(C, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    enc.encode(vf, { keyFrame: f % 60 === 0 }); vf.close();
    while (enc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 4));
    if (f % 10 === 0) { onProgress && onProgress(f / n); await new Promise((r) => setTimeout(r, 0)); }
  }
  await enc.flush(); enc.close();
  if (err) throw err;
  samples.sort((x, y) => x.ts - y.ts);
  const file = writeMp4({ samples, avcC, w: W, h: H, ts: FPS * 1000 }, audio);
  onProgress && onProgress(1);
  return new Blob([file], { type: 'video/mp4' });
}

window.NV = { W, H, FPS, DUR, THEMES, drawFrame, exportVideo, pickCodec };
