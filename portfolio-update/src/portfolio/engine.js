/*
  Scene engine for the portfolio: grain growth behind the header and one
  animated, science-accurate banner per research area. Plain canvas 2D,
  no dependencies. Call start(), setLens(key) and stop().
*/
export default class SceneEngine {
  constructor(headerCanvas, bannerCanvas, lens) {
    this.hdrEl = headerCanvas; this.banEl = bannerCanvas; this.lens = lens || 'energy'; this.sim = {};
  }
  start() {
    this.mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.onMq = () => this.restart();
    if (this.mq && this.mq.addEventListener) this.mq.addEventListener('change', this.onMq);
    this.restart();
  }
  stop() { cancelAnimationFrame(this.raf); if (this.mq && this.mq.removeEventListener) this.mq.removeEventListener('change', this.onMq); }
  setLens(k) { if (k === this.lens) return; this.lens = k; this.sim.ban = null; if (this.reduced) this.frame(performance.now(), true); }
  restart() {
    cancelAnimationFrame(this.raf); this.reduced = !!(this.mq && this.mq.matches); this.t0 = performance.now();
    if (this.reduced) { this.frame(this.t0 + 9000, true); return; }
    const loop = (now) => { this.frame(now, false); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  fit(c, minW) {
    if (!c) return null; const r = c.getBoundingClientRect(), d = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    if (r.width < 2 || r.height < 2) return null;
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const s = minW && r.width < minW ? r.width / minW : 1;
    const g = c.getContext('2d'); g.setTransform(d * s, 0, 0, d * s, 0, 0); return { g, W: r.width / s, H: r.height / s };
  }
  // Johnson–Mehl–Avrami grain growth on a coarse grid
  grains(W, H, cell, seed) {
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), N = Math.round(cols * rows / 140) + 8;
    let x = seed; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
    const nu = []; for (let k = 0; k < N; k++) nu.push({ x: rnd() * cols, y: rnd() * rows, b: rnd() * 4.5, h: rnd() });
    const own = new Int16Array(cols * rows), arr = new Float32Array(cols * rows), v = 3.2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let best = 1e9, o = 0;
      for (let k = 0; k < N; k++) { const n = nu[k], t = n.b + Math.hypot(i - n.x, j - n.y) / v; if (t < best) { best = t; o = k; } }
      own[j * cols + i] = o; arr[j * cols + i] = best;
    }
    let tEnd = 0; for (let q = 0; q < arr.length; q++) if (arr[q] > tEnd) tEnd = arr[q];
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    return { cols, rows, nu, own, arr, tEnd, off, img: off.getContext('2d').createImageData(cols, rows) };
  }
  paintGrains(gr, t, g, W, H, pal, alpha) {
    const { cols, rows, own, arr, nu, img } = gr, D = img.data;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const q = j * cols + i, p = q * 4;
      if (arr[q] > t) { D[p + 3] = 0; continue; }
      const o = own[q], edge = (i > 0 && own[q - 1] !== o && arr[q - 1] <= t) || (j > 0 && own[q - cols] !== o && arr[q - cols] <= t);
      const front = t - arr[q] < 0.35;
      const c = edge ? pal.edge : front ? pal.front : pal.grain(nu[o].h);
      D[p] = c[0]; D[p + 1] = c[1]; D[p + 2] = c[2]; D[p + 3] = c[3];
    }
    gr.off.getContext('2d').putImageData(img, 0, 0);
    g.save(); g.globalAlpha = alpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(gr.off, 0, 0, W, H); g.restore();
  }
  frame(now, still) {
    const t = (now - this.t0) / 1000;
    const h = this.fit(this.hdrEl);
    if (h) {
      const { g, W, H } = h; g.clearRect(0, 0, W, H);
      const s = this.sim;
      if (!s.hdr || s.hdrW !== Math.round(W) || s.hdrH !== Math.round(H)) { s.hdr = this.grains(W, H, 3, 12345); s.hdrW = Math.round(W); s.hdrH = Math.round(H); s.hdrT = t; s.seed = 12345; }
      let tt = (t - s.hdrT) * 0.9; const hold = s.hdr.tEnd + 3;
      if (tt > hold + 1.5) { s.seed = (s.seed * 48271) % 2147483647; s.hdr = this.grains(W, H, 3, s.seed); s.hdrT = t; tt = 0; }
      const fade = still ? 1 : tt > hold ? Math.max(0, 1 - (tt - hold) / 1.5) : 1;
      this.paintGrains(s.hdr, still ? 1e9 : tt, g, W, H, { edge: [156, 195, 204, 150], front: [190, 232, 238, 140], grain: (u) => [40 + u * 18, 96 + u * 22, 112 + u * 20, 255] }, 0.55 * fade);
    }
    const b = this.fit(this.banEl, 1060);
    if (b) this.drawBanner(b.g, b.W, b.H, t, still);
  }
  sprite(r, c) {
    const d = 3, key = r.toFixed(1) + c; this.spr = this.spr || {};
    if (this.spr[key]) return this.spr[key];
    const cv = document.createElement('canvas'), n = Math.ceil(r * 2 * d); cv.width = n; cv.height = n;
    const g = cv.getContext('2d'), h = n / 2, gr = g.createRadialGradient(h * 0.65, h * 0.65, h * 0.1, h, h, h);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.28, c); gr.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.beginPath(); g.arc(h, h, h, 0, 6.2832); g.fillStyle = gr; g.fill();
    return (this.spr[key] = cv);
  }
  drawBanner(g, W, H, t, still) {
    const m = this.lens, s = this.sim, R = Math.random;
    g.fillStyle = '#0c232b'; g.fillRect(0, 0, W, H);
    if (!s.ban || s.ban.m !== m || s.ban.W !== Math.round(W)) s.ban = { m, W: Math.round(W), t0: t, sw: [], lastT: t };
    const B = s.ban, lt = still ? 6 : t - B.t0, dt = still ? 0.033 : Math.min(0.05, Math.max(0, t - B.lastT)); B.lastT = t;
    const dot = (x, y, r, c, st) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = c; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 1; g.stroke(); } };
    const atom = (x, y, r, c) => { const sp = this.sprite(r, c); g.drawImage(sp, x - r, y - r, 2 * r, 2 * r); };
    const txt = (x, y, str, c, sz, wt, al) => { g.font = (wt || 500) + ' ' + (sz || 12) + 'px Inter, system-ui, sans-serif'; g.textAlign = al || 'left'; g.fillStyle = c || '#9cc3cc'; g.fillText(str, x, y); g.textAlign = 'left'; };
    const line = (x1, y1, x2, y2, c, w, dash) => { g.strokeStyle = c; g.lineWidth = w || 1; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); };
    const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    const wave = (x1, y1, x2, y2, c, amp, ph, w) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; g.strokeStyle = c; g.lineWidth = w || 2; g.beginPath(); for (let d = 0; d <= L; d += 2) { const o = Math.sin(d * 0.3 - (ph || 0)) * (amp || 4); const px = x1 + ux * d - uy * o, py = y1 + uy * d + ux * o; if (d) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); };
    const arrow = (x1, y1, x2, y2, c, w) => { line(x1, y1, x2, y2, c, w || 1.6); const a = Math.atan2(y2 - y1, x2 - x1); g.fillStyle = c; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - 8 * Math.cos(a - 0.4), y2 - 8 * Math.sin(a - 0.4)); g.lineTo(x2 - 8 * Math.cos(a + 0.4), y2 - 8 * Math.sin(a + 0.4)); g.fill(); };
    // a graph with fixed axes; mark() draws the current point with its x and y values on the axes
    const frame = (x, y, w, h, title, xl, yl) => {
      g.fillStyle = '#08161c'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(156,195,204,0.4)'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
      const ax = x + 40, ay = y + h - 22;
      line(ax, y + 10, ax, ay, 'rgba(156,195,204,0.7)', 1); line(ax, ay, x + w - 8, ay, 'rgba(156,195,204,0.7)', 1);
      txt(x + 4, y - 6, title, '#e3eef1', 11, 600); txt(x + w - 8, y + h - 5, xl, '#9cc3cc', 9.5, 500, 'right');
      g.save(); g.translate(x + 9, y + (h - 22) / 2 + 5); g.rotate(-Math.PI / 2); txt(0, 0, yl, '#9cc3cc', 9.5, 500, 'center'); g.restore();
      return { X: (u) => ax + u * (x + w - 12 - ax), Y: (v) => ay - v * (ay - y - 14) };
    };
    const curve = (A, fn, c, w, dash) => { g.strokeStyle = c; g.lineWidth = w || 1.8; g.setLineDash(dash || []); g.beginPath(); let st = false; for (let k = 0; k <= 100; k++) { const u = k / 100, v = fn(u); if (v == null || v > 1.02 || v < -0.02) { st = false; continue; } const px = A.X(u), py = A.Y(v); if (st) g.lineTo(px, py); else { g.moveTo(px, py); st = true; } } g.stroke(); g.setLineDash([]); };
    const mark = (A, u, v, xs, ys) => { u = Math.max(0, Math.min(1, u)); v = Math.max(0, Math.min(1, v)); const px = A.X(u), py = A.Y(v), x0 = A.X(0), y0 = A.Y(0);
      line(px, py, px, y0, 'rgba(253,230,138,0.55)', 1, [2, 3]); line(px, py, x0, py, 'rgba(253,230,138,0.55)', 1, [2, 3]);
      g.fillStyle = '#08161c'; g.fillRect(px - 22, y0 + 2, 44, 12); txt(px, y0 + 12, xs, '#fde68a', 9.5, 700, 'center');
      txt(x0 - 3, py + 3.5, ys, '#fde68a', 9.5, 700, 'right'); dot(px, py, 4.2, '#fde68a', '#0c232b'); };
    const water = (x, y, ang, sc) => { const k = sc || 1, r = 8.5 * k; atom(x, y, 5 * k, '#ff4d4d'); for (const s2 of [0.91, -0.91]) { const hx = x - Math.cos(ang + s2) * r, hy = y - Math.sin(ang + s2) * r; line(x, y, hx, hy, 'rgba(244,247,248,0.5)', 1.2); atom(hx, hy, 3 * k, '#f4f7f8'); } };
    const hydroxide = (x, y, ang, sc) => { const k = sc || 1; atom(x, y, 4.8 * k, '#ff4d4d'); const hx = x - Math.cos(ang) * 7.5 * k, hy = y - Math.sin(ang) * 7.5 * k; line(x, y, hx, hy, 'rgba(244,247,248,0.5)', 1.2); atom(hx, hy, 2.8 * k, '#f4f7f8'); };
    const CK = { H: '#f4f7f8', O: '#ff4d4d', C: '#909090', K: '#8f40d4', Cl: '#1ff01f', Fe: '#e06633', Cr: '#8a99c7', Ni: '#50d050', Co: '#f090a0', Co3: '#b5306a', Cu: '#c88033', Mn: '#9c7ac7', Al: '#bfa6a6', Zr: '#94e0e0', Nb: '#73c2c9', Mo: '#54b5b5', Ta: '#4da6ff' };
    g.save(); g.globalAlpha = still ? 1 : sm(lt / 0.7);

    if (m === 'energy') {
      const half = W / 2, P = 9, ph = (lt % P) / P, chg = ph < 0.5, u = sm(chg ? ph * 2 : (1 - ph) * 2), top = 58, bot = H - 22;
      line(half, 14, half, H - 14, 'rgba(156,195,204,0.25)', 1, [4, 4]);
      txt(16, 22, 'Electric double layer (EDLC)', '#e3eef1', 13.5, 700); txt(16, 40, 'Non-faradaic: ions and H₂O dipoles arrange at the surface; no electron crosses', '#9cc3cc', 11.5);
      txt(half + 16, 22, 'Pseudocapacitance (surface redox)', '#e3eef1', 13.5, 700); txt(half + 16, 40, 'Faradaic: OH⁻ reacts with Co ions at the surface of a cobalt-oxide lattice', '#9cc3cc', 11.5);
      txt(W / 2, H - 6, chg ? 'Charging' : 'Discharging', '#fde68a', 11.5, 700, 'center');
      for (let c = 0; c < 3; c++) for (let y = top + 4; y < bot - 26; y += 12) atom(14 + c * 10 + (Math.floor(y / 12) % 2) * 5, y, 5, CK.C);
      const ihp = 60, iw2 = 82, ohp = 104, slots = Math.floor((bot - 30 - top) / 18);
      for (let k = 0; k < slots; k++) if (k < Math.round(u * slots)) txt(46, top + 12 + k * 18, '+', '#fbbf24', 13, 800);
      line(ihp, top, ihp, bot - 28, 'rgba(244,247,248,0.25)', 1, [2, 3]); line(ohp, top, ohp, bot - 28, 'rgba(127,211,199,0.5)', 1, [3, 3]);
      line(iw2, top, iw2, bot - 28, 'rgba(244,247,248,0.15)', 1, [2, 3]); txt(ihp - 8, bot - 14, 'IHP', '#e3eef1', 10.5, 600); txt(iw2 - 6, bot - 14, '2nd', '#e3eef1', 9.5, 600); txt(ohp - 2, bot - 14, 'OHP', '#7fd3c7', 10.5, 600); txt(ihp - 16, top - 6, '2 H₂O layers', '#e3eef1', 9.5); txt(ohp + 6, top - 6, 'solvated ions', '#7fd3c7', 9.5); txt(ohp + 40, bot - 14, 'diffuse layer →', '#9cc3cc', 10.5);
      if (!B.an) {
        B.an = []; B.ca = []; B.wd = []; B.iw = [];
        for (let k = 0; k < slots; k++) B.an.push({ x: 140 + R() * (half - 320), y: top + 8 + R() * (bot - top - 44), p: R() * 6, d: R() * 0.3 });
        for (let k = 0; k < slots + 3; k++) B.ca.push({ x: 130 + R() * (half - 310), y: top + 8 + R() * (bot - top - 44), p: R() * 6 });
        for (let k = 0; k < 14; k++) B.wd.push({ x: 120 + R() * (half - 300), y: top + 8 + R() * (bot - top - 44), p: R() * 6, a: R() * 6.28 });
        for (let k = 0; k < slots; k++) B.iw.push({ a: R() * 6.28 }); B.iw2 = []; for (let k = 0; k < slots; k++) B.iw2.push({ a: R() * 6.28 });
      }
      B.iw.forEach((w, k) => { const free = w.a + lt * 0.8 + k, dl = (((Math.PI - free) % 6.2832) + 9.4248) % 6.2832 - 3.1416; water(ihp, top + 12 + k * 18 - 4, free + dl * u, 0.85); });
      if (!B.iw2) { B.iw2 = []; for (let k = 0; k < slots; k++) B.iw2.push({ a: R() * 6.28 }); }
      B.iw2.forEach((w, k) => { const free = w.a + lt * 1.1 + k * 2, dl = (((Math.PI - free) % 6.2832) + 9.4248) % 6.2832 - 3.1416; water(iw2 + Math.sin(lt * 2 + k) * 1.5, top + 21 + k * 18 - 4, free + dl * u * 0.6, 0.8); });
      B.wd.forEach((w) => { water(w.x + Math.sin(lt * 1.2 + w.p) * 8, w.y + Math.cos(lt * 1.1 + w.p) * 6, w.a + lt * 0.7, 0.85); });
      B.an.forEach((a, k) => { const sk = sm((u * slots - k) / 1.5 + 0.5 - a.d), hx = a.x + Math.sin(lt * 1.7 + a.p) * 8, hy = a.y + Math.cos(lt * 1.3 + a.p) * 6, tx = ohp + 7, ty = top + 12 + k * 18 - 4;
        const x = hx + (tx - hx) * sk, y = hy + (ty - hy) * sk; if (sk > 0.85) { g.globalAlpha = (sk - 0.85) / 0.15; water(x + 13, y - 6, 0.3, 0.6); water(x + 13, y + 7, -0.3, 0.6); g.globalAlpha = 1; } hydroxide(x, y, Math.PI * 0.2, 1.05); txt(x + 1, y - 7, '−', '#fde68a', 10, 800, 'center'); });
      B.ca.forEach((a) => { const x = a.x + u * 40 + Math.sin(lt * 1.5 + a.p) * 9, y = a.y + Math.cos(lt * 1.9 + a.p) * 7; atom(x, y, 5.6, CK.K); txt(x, y + 3.5, '+', '#fff', 9, 800, 'center'); });
      const G1 = frame(half - 176, top + 2, 160, 84, 'GCD (EDLC): linear', 't (s)', 'V');
      curve(G1, (q) => q < 0.5 ? q * 2 : 2 - q * 2, '#7fd3c7', 1.8); const v1 = ph < 0.5 ? ph * 2 : 2 - ph * 2; mark(G1, ph, v1, (ph * P).toFixed(1) + ' s', v1.toFixed(2) + ' V');
      txt(half - 176, top + 122, 'C = ε₀εᵣA / d', '#fde68a', 12.5, 600); water(half - 168, top + 142, Math.PI, 0.9); txt(half - 154, top + 146, 'H₂O dipole: O end δ−', '#e3eef1', 10.5);
      hydroxide(half - 168, top + 164, Math.PI, 0.9); txt(half - 154, top + 168, 'OH⁻', '#e3eef1', 10.5); atom(half - 118, top + 164, 5, CK.K); txt(half - 108, top + 168, 'K⁺', '#e3eef1', 10.5); atom(half - 78, top + 164, 5, CK.C); txt(half - 68, top + 168, 'C', '#e3eef1', 10.5);
      const x0 = half + 22, rows = Math.floor((bot - 26 - top) / 22), sites = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < 3; c++) { const x = x0 + c * 18, y = top + 10 + r * 22; atom(x, y, 6.2, CK.Co); if (r < rows - 1) atom(x + 9, y + 11, 3.6, '#ff4d4d'); if (c === 2) sites.push({ x, y }); }
      if (!B.oh) { B.oh = sites.map(() => ({ hx: x0 + 130 + R() * (half - 360), hy: top + 10 + R() * (bot - top - 50), p: R() * 6, d: R() * 0.35 })); B.fo = []; for (let k = 0; k < 22; k++) B.fo.push({ x: x0 + 70 + R() * (half - 300), y: top + 6 + R() * (bot - top - 40), p: R() * 6, a: R() * 6.28 }); B.k = []; for (let k = 0; k < 10; k++) B.k.push({ x: x0 + 90 + R() * (half - 320), y: top + 6 + R() * (bot - top - 40), p: R() * 6 }); }
      B.fo.forEach((o) => { const x = o.x + Math.sin(lt * 1.3 + o.p) * 9 - u * 18, y = o.y + Math.cos(lt * 1.1 + o.p) * 7; hydroxide(x, y, o.a + lt * 0.6, 0.9); });
      B.k.forEach((o) => { const x = o.x + Math.sin(lt * 1.1 + o.p) * 9 + u * 14, y = o.y + Math.cos(lt * 1.4 + o.p) * 7; atom(x, y, 5.6, CK.K); txt(x, y + 3.5, '+', '#fff', 9, 800, 'center'); });
      if (!B.fw) { B.fw = []; for (let k = 0; k < 12; k++) B.fw.push({ x: x0 + 80 + R() * (half - 300), y: top + 6 + R() * (bot - top - 40), p: R() * 6, a: R() * 6.28 }); }
      B.fw.forEach((o) => water(o.x + Math.sin(lt * 1.2 + o.p) * 8, o.y + Math.cos(lt * 1.05 + o.p) * 6, o.a + lt * 0.7, 0.8));
      let ox = 0;
      sites.forEach((q, k) => { const o = B.oh[k], sk = sm((u - o.d) / 0.55), bx = o.hx + Math.sin(lt * 1.4 + o.p) * 8, by = o.hy + Math.cos(lt * 1.2 + o.p) * 6, tx = q.x + 15, ty = q.y;
        const x = bx + (tx - bx) * sk, y = by + (ty - by) * sk, done = sk > 0.92; if (done) ox++;
        atom(q.x, q.y, 6.2, done ? CK.Co3 : CK.Co); hydroxide(x, y, Math.PI * 0.85, 1);
        if (chg && sk > 0.2 && sk < 0.92) { const e = (sk - 0.2) / 0.72; dot(q.x - e * (q.x - (x0 - 14)), q.y, 2.6, '#38bdf8'); } });
      g.fillStyle = '#3d5a66'; g.fillRect(x0 - 18, top, 6, bot - 26 - top); txt(x0 - 20, bot - 12, 'collector │ Co oxide: Co ions + O²⁻, not bare metal', '#9cc3cc', 10.5);
      const G2 = frame(W - 176, top + 2, 160, 84, 'GCD (redox): curved', 't (s)', 'V');
      const fr = (q) => q < 0.5 ? 1 - Math.pow(1 - q * 2, 1.8) : Math.pow(2 - q * 2, 1.8); curve(G2, fr, '#7fd3c7', 1.8); mark(G2, ph, fr(ph), (ph * P).toFixed(1) + ' s', (fr(ph) * 0.5).toFixed(2) + ' V');
      txt(W - 176, top + 122, 'CoO + OH⁻ ⇌ CoOOH + e⁻', '#fde68a', 12.5, 600); txt(W - 176, top + 140, 'Oxidized sites: ' + ox + ' / ' + sites.length, '#e3eef1', 11, 600);
      atom(W - 170, top + 160, 5, CK.Co); txt(W - 161, top + 164, 'Co²⁺', '#e3eef1', 10.5); atom(W - 128, top + 160, 5, CK.Co3); txt(W - 119, top + 164, 'Co³⁺', '#e3eef1', 10.5); hydroxide(W - 76, top + 160, Math.PI, 0.8); txt(W - 66, top + 164, 'OH⁻', '#e3eef1', 10.5);
      atom(W - 170, top + 180, 5, CK.K); txt(W - 161, top + 184, 'K⁺', '#e3eef1', 10.5); atom(W - 128, top + 180, 3.6, CK.O); txt(W - 119, top + 184, 'O²⁻', '#e3eef1', 10.5); dot(W - 76, top + 180, 2.8, '#38bdf8'); txt(W - 66, top + 184, 'e⁻', '#e3eef1', 10.5);
    } else if (m === 'catalysis') {
      const y0 = H - 54, sp = 22, n = Math.floor((W - 40) / sp), x0 = 20 + ((W - 40) - (n - 1) * sp) / 2;
      const eta = still ? 260 : 60 + 250 * (0.5 - 0.5 * Math.cos(lt * 2 * Math.PI / 12)), b = 80, j = 10 * Math.pow(10, (eta - 235) / b), jc = Math.min(j, 60);
      const HEA = [CK.Zr, CK.Ta, CK.Nb, CK.Mo], hc = (i, r) => HEA[Math.floor(Math.abs(Math.sin(i * 12.9898 + r * 78.233) * 43758.5453)) % 4];
      for (let i = 0; i < n; i++) { atom(x0 + i * sp, y0 + 14, 8, hc(i, 1)); atom(x0 + i * sp + sp / 2, y0 + 30, 8, hc(i, 2)); }
      txt(W - 300, 248, 'HEA surface: Zr Ta Nb Mo · H* white · O red', '#9cc3cc', 10);
      if (!B.site) { B.site = new Array(n).fill(0); B.ht = new Array(n).fill(0); B.w = []; B.oh = []; B.h2 = []; B.acc = 0; B.ev = []; }
      B.acc += dt * Math.min(24, jc * 0.55); while (B.acc >= 1) { B.acc -= 1; const free = []; B.site.forEach((v, i) => { if (!v) free.push(i); }); if (free.length) { const i = free[Math.floor(R() * free.length)]; B.site[i] = 1; B.w.push({ i, s: lt, x: x0 + i * sp + (R() - 0.5) * 40, y: y0 - 60 - R() * 20 }); } }
      B.w = B.w.filter((w) => { const k = sm((lt - w.s) / 0.45), tx = x0 + w.i * sp, ty = y0 - 6, x = w.x + (tx - w.x) * k, y = w.y + (ty - w.y) * k;
        if (k >= 1) { B.site[w.i] = 2; B.ht[w.i] = lt; B.oh.push({ x, y: y - 8, s: lt }); return false; }
        water(x, y - 4, -Math.PI / 2 + Math.sin(lt * 3 + w.i) * 0.5, 1); return true; });
      for (let i = 0; i < n; i++) { if (B.site[i] !== 2) continue; if (i < n - 1 && B.site[i + 1] === 2) { B.site[i] = 0; B.site[i + 1] = 0; B.h2.push({ x: x0 + i * sp + sp / 2, y: y0 - 10, s: lt, p: R() * 6 }); B.ev.push(lt); } else if (lt - B.ht[i] > 0.5) { B.site[i] = 0; B.h2.push({ x: x0 + i * sp, y: y0 - 10, s: lt, p: R() * 6 }); B.ev.push(lt); } }
      B.ev = B.ev.filter((e) => lt - e < 1);
      B.site.forEach((v, i) => { if (v === 2) atom(x0 + i * sp, y0 - 5, 3.4, '#f4f7f8'); });
      B.oh = B.oh.filter((o) => { const a = 1 - (lt - o.s) / 2.2; if (a <= 0) return false; const y = o.y - (lt - o.s) * 22; g.globalAlpha = a; hydroxide(o.x, y, Math.PI * 0.75, 1); g.globalAlpha = 1; return true; });
      B.h2 = B.h2.filter((q) => { const e = lt - q.s, y = q.y - e * 34, x = q.x + Math.sin(e * 3 + q.p) * 5, r = Math.min(13, 3 + e * 6); if (y < 130) return false; g.globalAlpha = Math.min(1, (y - 130) / 50);
        g.beginPath(); g.arc(x, y, r + 4, 0, 6.2832); g.strokeStyle = 'rgba(191,232,240,0.6)'; g.lineWidth = 1.2; g.stroke(); atom(x - 3, y, 3.2, '#f4f7f8'); atom(x + 3, y, 3.2, '#f4f7f8'); g.globalAlpha = 1; return true; });
      txt(16, 22, 'Hydrogen evolution in alkaline water (HER)', '#e3eef1', 13.5, 700);
      txt(16, 40, 'Volmer: H₂O + e⁻ + * → H* + OH⁻', '#fde68a', 12); txt(16, 57, 'Tafel: 2H* → H₂   ·   Heyrovsky: H* + H₂O + e⁻ → H₂ + OH⁻', '#9cc3cc', 12);
      txt(16, 80, 'η = ' + eta.toFixed(0) + ' mV', '#fde68a', 14, 700); txt(130, 80, 'j = ' + j.toFixed(j < 10 ? 1 : 0) + ' mA cm⁻²', '#7fd3c7', 14, 700); txt(310, 80, 'H₂ out: ' + B.ev.length + ' s⁻¹  (rises with j)', '#e3eef1', 12.5, 700);
      txt(16, 98, 'Water arrives at the rate set by j on the graph: below ~150 mV almost nothing happens, above η₁₀ bubbles pour off', '#9cc3cc', 11);
      const A = frame(W - 300, 30, 284, 156, 'Polarization curve (LSV)', 'η (mV)', 'j (mA cm⁻²)');
      const jf = (e) => 10 * Math.pow(10, (e - 235) / b);
      curve(A, (q) => jf(q * 320) / 60, '#7fd3c7', 2);
      line(A.X(0), A.Y(10 / 60), A.X(1), A.Y(10 / 60), 'rgba(127,211,199,0.35)', 1, [3, 3]); txt(A.X(0.02), A.Y(10 / 60) - 4, '10 mA cm⁻² (η₁₀ = 235 mV)', '#7fd3c7', 9.5);
      mark(A, eta / 320, jc / 60, eta.toFixed(0) + ' mV', jc.toFixed(jc < 10 ? 1 : 0));
      g.fillStyle = 'rgba(12,35,43,0.92)'; g.fillRect(W - 304, 194, 292, 34); txt(W - 300, 206, 'b = ' + b + ' mV dec⁻¹ here (illustrative). Theory: 120 if Volmer,', '#9cc3cc', 10.5); txt(W - 300, 222, '40 if Heyrovsky, 30 if Tafel is rate-limiting', '#9cc3cc', 10.5);
    } else if (m === 'corrosion') {
      const sp = 13, cols = Math.floor((W - 330) / sp), rows = 9, y0 = H - 28 - rows * sp, x0 = 16, yb = y0 + 6 * sp;
      const oxy = 0.6, Ea = 0.15, ba = 0.55, bc = 0.5, Ec = 0.55 + 0.35 * oxy, li = (Ec - Ea) / (ba + bc), icorr = Math.pow(10, li * 2);
      const pc = Math.floor(cols * 0.26), cat0 = Math.floor(cols * 0.55), cat = x0 + cols * sp * 0.76;
      if (!B.al || B.reset) { B.al = []; for (let j = 0; j < rows; j++) { B.al.push([]); for (let i = 0; i < cols; i++) B.al[j].push(1); } B.al[0][pc] = 0; B.al[0][pc + 1] = 0; B.ions = []; B.e = []; B.o2 = []; B.ohs = []; B.cl = []; B.reset = false; B.dis = 0; B.nx = 0; B.t0c = lt; B.pt = []; for (let k = 0; k < 9; k++) B.cl.push({ x: x0 + R() * cols * sp, y: 96 + R() * 30, p: R() * 6 }); }
      const dissolve = () => {
        const cand = [];
        for (let j = 1; j < rows; j++) for (let i = 1; i < cols - 1; i++) if (B.al[j][i] && (!B.al[j - 1][i] || !B.al[j][i - 1] || !B.al[j][i + 1])) cand.push([i, j, Math.exp(-((i - pc) ** 2) / 8) * (1 + j * 0.3)]);
        let tot = 0; for (const c of cand) tot += c[2]; let r = R() * tot;
        for (const c of cand) { r -= c[2]; if (r <= 0) { B.al[c[1]][c[0]] = 0; B.dis++; if (c[1] >= rows - 2) B.reset = true; const x = x0 + c[0] * sp, y = y0 + c[1] * sp; B.ions.push({ x, y, a: 1 }); B.e.push({ x, y, s: lt }); break; } }
      };
      if (still) for (let k = 0; k < 40; k++) dissolve(); else if (lt > B.nx) { dissolve(); B.nx = lt + 4.6 / icorr; }
      // pit chemistry tint
      let depth = 0; for (let j = 0; j < rows; j++) if (B.al[j].slice(pc - 2, pc + 3).some((v) => !v)) depth = j + 1;
      const pg = g.createRadialGradient(x0 + pc * sp, y0 + depth * sp * 0.5, 2, x0 + pc * sp, y0 + depth * sp * 0.5, 70); pg.addColorStop(0, 'rgba(248,113,113,0.35)'); pg.addColorStop(1, 'rgba(248,113,113,0)'); g.fillStyle = pg; g.fillRect(x0, y0 - 60, cols * sp, rows * sp + 60);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (B.al[j][i]) { const film = j === 0 || (B.al[j - 1] && !B.al[j - 1][i] && Math.abs(i - pc) > 4); atom(x0 + i * sp, y0 + j * sp, 5.6, ((i * 7 + j * 13) % 11 < 2) ? CK.Cr : ((i * 5 + j * 3) % 12 === 0) ? CK.Ni : CK.Fe); if (film && Math.abs(i - pc) > 3) atom(x0 + i * sp, y0 + j * sp - 8, 3.4, '#ff4d4d'); }
      // O2 gradient in the water: low under the deposit, high over the open surface
      const og = g.createLinearGradient(x0 + pc * sp, 0, x0 + cols * sp, 0); og.addColorStop(0, 'rgba(56,189,248,0)'); og.addColorStop(0.35, 'rgba(56,189,248,0.05)'); og.addColorStop(1, 'rgba(56,189,248,0.2)'); g.fillStyle = og; g.fillRect(x0, 66, cols * sp, y0 - 76);
      // a deposit pile (sand, scale or rust) sits over the pit and shuts out O2
      if (!B.pile) { B.pile = []; for (let k = 0; k < 150; k++) { const dx = (R() + R() + R() - 1.5) * 62, h = 50 * Math.exp(-((dx / 52) ** 2)); B.pile.push([dx, 10 + R() * h, 3 + R() * 2.6, ['#9c7a4f', '#7f6243', '#b08d5c', '#8a5a3a', '#a0522d'][Math.floor(R() * 5)]]); } B.pile.sort((u2, v2) => v2[1] - u2[1]); }
      const pX = x0 + (pc + 0.5) * sp; B.pile.forEach((q) => atom(pX + q[0], y0 - 4 - q[1], q[2], q[3]));
      const lg = (x, y, w, t2) => { g.font = '600 9.5px Inter, system-ui, sans-serif'; const ww = g.measureText(t2).width; g.fillStyle = 'rgba(56,189,248,0.25)'; g.fillRect(x, y, w, 6); txt(x + w + 6, y + 6, t2, '#7dd3fc', 9.5, 600); };
      const gb = g.createLinearGradient(x0 + cols * sp - 220, 0, x0 + cols * sp - 120, 0); gb.addColorStop(0, 'rgba(56,189,248,0.05)'); gb.addColorStop(1, 'rgba(56,189,248,0.85)'); g.fillStyle = gb; g.fillRect(x0 + cols * sp - 220, 80, 100, 7); txt(x0 + cols * sp - 226, 87, '[O₂] low', '#7dd3fc', 9.5, 600, 'right'); txt(x0 + cols * sp - 114, 87, 'high', '#7dd3fc', 9.5, 600);
      line(x0 + pc * sp, yb, cat, yb, 'rgba(56,189,248,0.25)', 10);
      B.e = B.e.filter((e) => { const k = (lt - e.s) / 2.2; if (k > 1) return false; if (k < 0) return true;
        const L1 = yb - e.y, L2 = cat - e.x, L3 = yb - y0, Lt = L1 + Math.abs(L2) + L3, d = k * Lt; let x, y;
        if (d < L1) { x = e.x; y = e.y + d; } else if (d < L1 + Math.abs(L2)) { x = e.x + Math.sign(L2) * (d - L1); y = yb; } else { x = cat; y = yb - (d - L1 - Math.abs(L2)); }
        dot(x, y, 3, '#38bdf8', '#e0f2fe'); return true; });
      if (!still && R() < 0.015 * icorr) B.o2.push({ x: cat + (R() - 0.5) * 110, s: lt });
      B.o2 = B.o2.filter((o) => { const k = sm((lt - o.s) / 1.6), y = 92 + (y0 - 18 - 92) * k; if (k >= 1) { for (let q = 0; q < 2; q++) B.ohs.push({ x: o.x + (q - 0.5) * 10, y: y0 - 16, s: lt }); return false; } atom(o.x - 4, y, 4.2, '#ff4d4d'); atom(o.x + 4, y, 4.2, '#ff4d4d'); return true; });
      B.ohs = B.ohs.filter((o) => { const e = lt - o.s, a = 1 - e / 3; if (a <= 0) return false; const x = o.x - e * 34, y = o.y - 6 - Math.sin(e) * 8; g.globalAlpha = a; hydroxide(x, y, 0, 0.9); g.globalAlpha = 1; return true; });
      B.ions = B.ions.filter((n) => { n.y -= 0.35; n.x += Math.sin(n.y * 0.1) * 0.3; n.a -= 0.007; if (n.a <= 0) return false; g.globalAlpha = n.a; atom(n.x, n.y, 4.4, CK.Fe); txt(n.x + 6, n.y - 4, '²⁺', '#fbbf24', 10); g.globalAlpha = 1; return true; });
      B.cl.forEach((c) => { const tx = x0 + pc * sp, ty = y0 + depth * sp * 0.6, k = (Math.sin(lt * 0.5 + c.p) * 0.5 + 0.5) * 0.85; const x = c.x + (tx - c.x) * k + Math.sin(lt * 2 + c.p) * 4, y = c.y + (ty - c.y) * k; atom(x, y, 5, CK.Cl); txt(x, y + 3.5, '−', '#0c232b', 9, 800, 'center'); });
      txt(pX - 66, y0 - 34, 'Deposit: little O₂ → ANODE', '#fca5a5', 10.5, 700, 'right'); txt(pX - 66, y0 - 21, 'pit below: pH ≈ 0–2, Cl⁻ rich', '#fca5a5', 9.5, 600, 'right'); txt(cat, y0 - 34, 'open surface: more O₂ → CATHODE', '#7fd3c7', 10.5, 700, 'center');
      txt(16, 22, 'Corrosion under a deposit: a differential-aeration cell on stainless steel', '#e3eef1', 13.5, 700); txt(16, 74, 'O₂ difference → potential difference: ΔE = (0.059/4)·log(pO₂,open / pO₂,covered) ≈ 15 mV per decade', '#fde68a', 10.5, 600);
      txt(16, 40, 'Anode (inside the pit): M → Mⁿ⁺ + ne⁻ (Fe, Cr, Ni)   ·   Cathode (outside): O₂ + 2H₂O + 4e⁻ → 4OH⁻', '#e3eef1', 11.5);
      txt(16, 57, 'Cl⁻ migrates in to balance charge; cations hydrolyse (e.g. Cr³⁺ + H₂O → CrOH²⁺ + H⁺), so the pit acidifies and keeps growing', '#9cc3cc', 11);
      txt(x0, H - 6, 'Fe orange, Cr blue-grey, Ni green (304 SS) · red: O / passive film · green: Cl⁻ · blue: e⁻ · brown: deposit', '#7dd3fc', 10.5, 600);
      const A = frame(W - 300, 28, 284, 124, 'Evans diagram + live polarization scan', 'log i', 'E (V vs SCE)');
      curve(A, (q) => Ea + ba * q, 'rgba(251,191,36,0.55)', 1.6, [4, 3]); curve(A, (q) => Ec - bc * q, 'rgba(127,211,199,0.55)', 1.6, [4, 3]);
      txt(A.X(0.7), A.Y(Ea + ba * 0.7 + 0.09), 'anodic', '#fbbf24', 9.5); txt(A.X(0.66), A.Y(Ec - bc * 0.66 - 0.1), 'cathodic (O₂)', '#7fd3c7', 9.5);
      const Eco = Ea + ba * li, Ev = -0.8 + Eco * 0.6, iv = Math.pow(10, -1 + li * 4), un = (v) => { const ia = Math.pow(10, 2 * (v - Ea) / ba), ic = Math.pow(10, 2 * (Ec - v) / bc), d = Math.abs(ia - ic); return d > 0 ? Math.log10(d) / 2 : -1; };
      const vS = still ? 0.8 : 0.12 + 0.84 * ((lt % 9) / 9);
      g.strokeStyle = '#f4f7f8'; g.lineWidth = 2; g.beginPath(); let st0 = false; for (let v = 0.12; v <= vS; v += 0.004) { const u = un(v); if (u < 0 || u > 1.02) { st0 = false; continue; } const px = A.X(u), py = A.Y(v); if (st0) g.lineTo(px, py); else { g.moveTo(px, py); st0 = true; } } g.stroke();
      dot(A.X(li), A.Y(Eco), 3.5, '#fca5a5'); txt(A.X(li) - 7, A.Y(Eco) - 7, 'E_corr', '#fca5a5', 9.5, 700, 'right');
      const uS = Math.max(0, Math.min(1, un(vS))); mark(A, uS, vS, Math.pow(10, -1 + uS * 4).toFixed(uS < 0.5 ? 1 : 0) + ' µA', (-0.8 + vS * 0.6).toFixed(2));
      txt(W - 300, 168, 'White = measured net current; it falls to zero at E_corr', '#e3eef1', 10);
      txt(W - 300, 182, 'i_corr ' + iv.toFixed(iv < 10 ? 1 : 0) + ' µA cm⁻² · E_corr ' + Ev.toFixed(2) + ' V (illustrative)', '#fde68a', 10.5, 600);
      if (!still) B.pt.push([lt - B.t0c, B.dis]);
      const tN = 30, dN = 100, A2 = frame(W - 300, 204, 284, 72, 'Dissolved metal vs time (live)', 't (s)', 'atoms');
      g.strokeStyle = '#fbbf24'; g.lineWidth = 1.8; g.beginPath(); B.pt.forEach((p2, k2) => { const px = A2.X(Math.min(1, p2[0] / tN)), py = A2.Y(Math.min(1, p2[1] / dN)); if (k2) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke();
      const tl = lt - B.t0c; if (!still) mark(A2, Math.min(1, tl / tN), Math.min(1, B.dis / dN), tl.toFixed(0) + ' s', String(B.dis));
      txt(W - 300, 294, 'Constant i_corr → straight line (Faraday) · pit ' + depth + ' layers deep', '#9cc3cc', 10);
    } else if (m === 'casting') {
      const sp = 13, cols = Math.floor((W - 310) / sp), rows = Math.floor((H - 78) / sp), x0 = 28, y0 = 54, Tm = 0.6, TT = 22;
      if (!B.cr) {
        // grain map on a grid 4x finer than the atoms: chill band of fine grains on the cold walls, columns growing inward
        // (fast along heat flow, slow sideways; better-oriented columns are faster and crowd out others), equiaxed crystals in the centre
        const FF = 4, fc = cols * FF, fr = rows * FF, FN = fc * fr, arr = new Float64Array(FN).fill(1e9), gid = new Int32Array(FN).fill(-1), grains = [], done = new Uint8Array(FN), nz = new Float32Array(FN);
        for (let c = 0; c < FN; c++) nz[c] = 0.82 + 0.36 * R();
        const wd = (i, j) => Math.min(i, fc - 1 - i, fr - 1 - j), hd = (i, j) => { const l = i, r = fc - 1 - i, b = fr - 1 - j; return b <= l && b <= r ? -Math.PI / 2 : l < r ? 0 : Math.PI; };
        const hp = [], push = (c) => { hp.push(c); let k = hp.length - 1; while (k) { const p = (k - 1) >> 1; if (arr[hp[p]] <= arr[hp[k]]) break; [hp[p], hp[k]] = [hp[k], hp[p]]; k = p; } };
        const pop = () => { const top = hp[0], last = hp.pop(); if (hp.length) { hp[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let mn = k; if (l < hp.length && arr[hp[l]] < arr[hp[mn]]) mn = l; if (r < hp.length && arr[hp[r]] < arr[hp[mn]]) mn = r; if (mn === k) break; [hp[mn], hp[k]] = [hp[k], hp[mn]]; k = mn; } } return top; };
        const seed = (i, j, g2) => { const id = grains.length; g2.L = 70 + 150 * Math.abs(Math.cos(g2.th * 1.7 + 0.4)) ** 1.3; g2.ph = R() * 6.28; grains.push(g2); const c = j * fc + i; if (g2.t0 < arr[c]) { arr[c] = g2.t0; gid[c] = id; push(c); } };
        for (let j = 0; j < fr; j++) for (let i = 0; i < fc; i++) { const d = wd(i, j); if (d === 0 && R() < 0.4) seed(i, j, { th: R() * Math.PI, spd: 1, t0: R() * 1.5, kind: 'chill' }); else if (d === 5 && R() < 0.13) { const th = R() * Math.PI, gd = hd(i, j), al = Math.cos(th - gd) ** 2; seed(i, j, { th, gd, spd: 0.85 + 0.4 * al, t0: 6 + R() * 2, kind: 'col' }); } }
        for (let k = 0; k < 12; k++) { const i = Math.floor(fc * (0.2 + 0.6 * R())), j = Math.floor(fr * 0.5 * R()), d = wd(i, j); if (d > 34) seed(i, j, { th: R() * Math.PI, spd: 0.95, t0: 0.7 * d, kind: 'eq' }); }
        while (hp.length) { const c = pop(); if (done[c]) continue; done[c] = 1; const i = c % fc, j = (c - i) / fc, G = grains[gid[c]];
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= fc || nj >= fr) continue; const nc = nj * fc + ni; if (done[nc]) continue;
            if (G.kind === 'chill' && wd(ni, nj) > 4) continue;
            const st = Math.atan2(dj, di), dist = di && dj ? 1.414 : 1, an = G.kind === 'col' ? 0.28 + 0.72 * Math.max(0, Math.cos(st - hd(ni, nj))) ** 2 : 1, tt = arr[c] + dist * nz[nc] / (G.spd * an);
            if (tt < arr[nc]) { arr[nc] = tt; gid[nc] = gid[c]; push(nc); } } }
        let mx = 0; for (let c = 0; c < FN; c++) mx = Math.max(mx, arr[c]);
        grains.forEach((G) => { const v = Math.round(G.L); G.col = 'rgb(' + v + ',' + v + ',' + Math.min(255, v + 8) + ')'; });
        const N0 = rows * cols, off = []; for (let c = 0; c < N0; c++) off.push([(R() - 0.5) * 7, (R() - 0.5) * 7, R() * 6.28]);
        const ag = new Int32Array(N0), aa = new Float64Array(N0); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = (FF * j + 2) * fc + FF * i + 2; ag[j * cols + i] = gid[c]; aa[j * cols + i] = arr[c]; }
        // the etched section as an image: grey level by orientation, dendritic texture along the growth direction, thin dark boundaries
        let img = null;
        try { const W2 = fc * 2, H2 = fr * 2, cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const cx2 = cv.getContext('2d'), im = cx2.createImageData(W2, H2);
          if (im && im.data) { const D = im.data;
            for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) { const ci = px >> 1, cj = py >> 1, c = cj * fc + ci, G = grains[gid[c]], o = (py * W2 + px) * 4;
              const bd = ((px & 1) === 0 && ci > 0 && gid[c - 1] !== gid[c]) || ((py & 1) === 0 && cj > 0 && gid[c - fc] !== gid[c]);
              let v = G.L; if (G.kind === 'col') { const a2 = G.gd, along = px * Math.cos(a2) + py * Math.sin(a2), across = -px * Math.sin(a2) + py * Math.cos(a2); v += 9 * Math.sin(across * 0.9 + G.ph) + 5 * Math.sin(along * 0.35 + across * 0.4 + G.ph); }
              else v += 6 * Math.sin(px * Math.cos(G.th) * 0.7 + py * Math.sin(G.th) * 0.7 + G.ph);
              v += (R() - 0.5) * 10; if (bd) v *= 0.22; v = Math.max(0, Math.min(255, v)); D[o] = v; D[o + 1] = v; D[o + 2] = Math.min(255, v + 8); D[o + 3] = 255; }
            cx2.putImageData(im, 0, 0); img = cv; } } catch (e) { img = null; }
        B.cr = { arr: aa, gid: ag, grains, mx, off, img }; B.T = 1; B.ph = 0; B.tr = []; B.ct = 0; B.tau = 0; B.t3 = 0;

      }
      const C = B.cr, N = rows * cols;
      if (!still) B.ct += dt; const ct = B.ct;
      if (still) { B.ph = 3; B.T = 0.3; B.tau = C.mx + 1; B.t3 = -10; }
      else if (B.ph === 0) { B.T -= 0.1 * dt; if (B.T < Tm - 0.06) B.ph = 1; }
      else if (B.ph === 1) { B.T += 0.12 * dt; B.tau += dt * C.mx / 9; if (B.T >= Tm) { B.T = Tm; B.ph = 2; } }
      else if (B.ph === 2) { B.T = Tm; B.tau += dt * C.mx / 9; if (B.tau > C.mx) { B.ph = 3; B.t3 = ct; } }
      else { B.T = Math.max(0.2, B.T - 0.12 * dt); if (ct > TT) { B.cr = null; g.restore(); return; } }
      if (!still) B.tr.push([ct, B.T]);
      let solidN = 0; for (let c = 0; c < N; c++) if (C.arr[c] <= B.tau) solidN++; const frac = solidN / N;
      const glow = g.createLinearGradient(0, y0, 0, H); glow.addColorStop(0, 'rgba(255,120,30,' + (0.1 + 0.28 * Math.max(0, B.T - 0.2)) + ')'); glow.addColorStop(1, 'rgba(255,120,30,0.03)'); g.fillStyle = glow; g.fillRect(x0 - 8, y0 - 8, cols * sp + 4, rows * sp + 4);
      const amp = 0.6 + 3 * Math.max(0, (B.T - 0.4) / 0.6), et = B.ph === 3 ? sm((ct - B.t3) / 1.6) : 0;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = j * cols + i, cx = x0 + i * sp, cy = y0 + j * sp;
        if (C.arr[c] <= B.tau) { const fresh = B.tau - C.arr[c] < 0.6; atom(cx, cy, 5.6, fresh ? '#fde68a' : C.grains[C.gid[c]].col); }
        else { const o = C.off[c]; atom(cx + o[0] + Math.sin(lt * 6 + o[2]) * amp, cy + o[1] + Math.cos(lt * 5 + o[2] * 1.3) * amp, 5, '#f39a4a'); } }
      g.strokeStyle = 'rgba(10,26,32,0.85)'; g.lineWidth = 1.4; g.beginPath();
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = j * cols + i; if (C.arr[c] > B.tau) continue; const cx = x0 + i * sp, cy = y0 + j * sp;
        if (i < cols - 1 && C.arr[c + 1] <= B.tau && C.gid[c + 1] !== C.gid[c]) { g.moveTo(cx + sp / 2, cy - sp / 2); g.lineTo(cx + sp / 2, cy + sp / 2); }
        if (j < rows - 1 && C.arr[c + cols] <= B.tau && C.gid[c + cols] !== C.gid[c]) { g.moveTo(cx - sp / 2, cy + sp / 2); g.lineTo(cx + sp / 2, cy + sp / 2); } }
      g.stroke();
      if (et > 0 && C.img) { g.globalAlpha = et; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(C.img, x0 - sp / 2, y0 - sp / 2, cols * sp, rows * sp); g.globalAlpha = 1; }
      // chilled mould walls
      g.fillStyle = '#3d5a66'; g.fillRect(x0 - sp / 2 - 7, y0 - sp / 2, 6, rows * sp + 7); g.fillRect(x0 + cols * sp - sp / 2 + 1, y0 - sp / 2, 6, rows * sp + 7); g.fillRect(x0 - sp / 2 - 7, y0 + rows * sp - sp / 2 + 1, cols * sp + 14, 6);
      if (et > 0.3) { g.globalAlpha = sm((et - 0.3) / 0.5);
        const zl = (x, y, t2, al) => { g.font = '700 11px Inter, system-ui, sans-serif'; const w2 = g.measureText(t2).width, lx = al === 'center' ? x - w2 / 2 : x; g.fillStyle = 'rgba(8,22,28,0.85)'; g.fillRect(lx - 5, y - 12, w2 + 10, 17); txt(lx, y, t2, '#fde68a', 11, 700); };
        zl(x0 + cols * sp / 2, y0 + 1.6 * sp, 'Equiaxed grains (centre)', 'center'); zl(x0 + 2 * sp, y0 + rows * sp * 0.55, 'Columnar grains ⟶'); zl(x0 + cols * sp - 13 * sp, y0 + rows * sp * 0.55, '⟵ Columnar grains'); zl(x0 + cols * sp * 0.36, y0 + (rows - 2.2) * sp, 'Chill zone: fine grains at the walls ↓');
        g.globalAlpha = 1; }
      txt(x0 - 10, H - 4, et > 0 ? 'Macro-etched section, as in a real ingot: each grain reflects light differently by its orientation; dark lines are boundaries' : 'Chilled mould walls (sides and bottom): heat flows out and grains grow inward', '#9cc3cc', 10.5);
      txt(16, 22, 'Solidification of a pure metal (e.g. Al, Tm = 660 °C)', '#e3eef1', 13.5, 700); txt(16, 40, 'Crystals nucleate on the cold walls; well-oriented columns crowd out the rest, and free crystals freeze the centre', '#9cc3cc', 11.5);
      const A = frame(W - 262, 34, 246, 156, 'Live cooling curve', 't (s)', 'T (°C)');
      const Tv = (T) => (T - 0.15) / 0.9, TC = (T) => 660 + (T - Tm) * 250;
      line(A.X(0), A.Y(Tv(Tm)), A.X(1), A.Y(Tv(Tm)), 'rgba(127,211,199,0.35)', 1, [3, 3]); txt(A.X(1), A.Y(Tv(Tm)) - 4, 'Tm', '#7fd3c7', 9.5, 600, 'right');
      g.strokeStyle = '#7fd3c7'; g.lineWidth = 1.8; g.beginPath(); B.tr.forEach((p2, k) => { const px = A.X(p2[0] / TT), py = A.Y(Tv(p2[1])); if (k) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke();
      if (!still) mark(A, ct / TT, Tv(B.T), ct.toFixed(1) + ' s', TC(B.T).toFixed(0));
      const stage = ['Liquid cooling: atoms move fast, no order', 'Undercooling ΔT: nuclei form on the walls', 'Thermal arrest: latent heat holds T at Tm', 'Solid: chill, columnar and equiaxed zones'][B.ph];
      txt(W - 262, 208, 'Solid fraction  fₛ = ' + (frac * 100).toFixed(0) + '%', '#fde68a', 12, 600); txt(W - 262, 226, stage, '#e3eef1', 11, 500);
      txt(W - 262, 244, 'Yellow atoms: just joined the crystal', '#9cc3cc', 10.5);
    } else if (m === 'char') {
      const pw = W / 3, P = 4.6, step = Math.floor(lt / P), f = (lt % P) / P;
      const wrap = (str, x, y, mw, lh, c, sz, wt) => { g.font = (wt || 500) + ' ' + (sz || 11) + 'px Inter, system-ui, sans-serif'; const ws = str.split(' '); let ln = '', yy = y; for (const w of ws) { const tst = ln ? ln + ' ' + w : w; if (g.measureText(tst).width > mw && ln) { txt(x, yy, ln, c, sz, wt); ln = w; yy += lh; } else ln = tst; } if (ln) txt(x, yy, ln, c, sz, wt); return yy + lh; };
      const gauss = (x, c, w) => Math.exp(-((x - c) ** 2) / (2 * w * w));
      const GR = {
        SE: { t: 'SE energy spectrum', xl: 'E (eV)', yl: 'counts', fn: (u) => { const E = u * 100; return 0.9 * (E / 3) * Math.exp(1 - E / 3) * (E < 50 ? 1 : 0.15) + 0.04; }, xv: (u) => (u * 100).toFixed(0) + ' eV', note: '50 eV', nx: 0.5 },
        BSE: { t: 'BSE yield η vs Z', xl: 'Z', yl: 'η', fn: (u) => { const Z = 1 + u * 79; return (-0.0254 + 0.016 * Z - 1.86e-4 * Z * Z + 8.3e-7 * Z ** 3) / 0.55; }, xv: (u) => 'Z ' + (1 + u * 79).toFixed(0), note: 'Cu', nx: 28 / 79 },
        EDX: { t: 'EDX spectrum (Kα lines)', xl: 'E (keV)', yl: 'counts', fn: (u) => { const E = u * 10; return 0.03 + 0.55 * gauss(E, 0.525, 0.07) + 0.3 * gauss(E, 2.308, 0.08) + 0.7 * gauss(E, 6.93, 0.09) + 0.9 * gauss(E, 8.048, 0.1) + 0.35 * gauss(E, 8.639, 0.1); }, xv: (u) => (u * 10).toFixed(2) + ' keV', lab: [['O', 0.0525], ['S', 0.2308], ['Co', 0.693], ['Cu', 0.8048]] },
        TEM: { t: 'SAED rings (TEM)', ring: true },
        XRD: { t: 'XRD (spinel, Cu Kα)', xl: '2θ (°)', yl: 'I', fn: (u) => { const a = 20 + u * 50; return 0.03 + 0.35 * gauss(a, 31.3, 0.35) + 0.95 * gauss(a, 36.8, 0.35) + 0.25 * gauss(a, 44.8, 0.35) + 0.3 * gauss(a, 59.4, 0.35) + 0.4 * gauss(a, 65.2, 0.35); }, xv: (u) => (20 + u * 50).toFixed(1) + '°', lab: [['(311)', (36.8 - 20) / 50], ['(440)', (65.2 - 20) / 50]] },
        XPS: { t: 'XPS Co 2p (Co₃O₄-like)', xl: 'binding energy (eV) ←', yl: 'I', fn: (u) => { const be = 810 - u * 35; return 0.05 + 0.9 * gauss(be, 780, 1.4) + 0.18 * gauss(be, 786, 2) + 0.48 * gauss(be, 795.2, 1.6) + 0.12 * gauss(be, 803, 2); }, xv: (u) => (810 - u * 35).toFixed(0) + ' eV', lab: [['2p₃/₂', (810 - 780) / 35], ['2p₁/₂', (810 - 795.2) / 35]] },
        XRF: { t: 'XRF spectrum (bulk)', xl: 'E (keV)', yl: 'counts', fn: (u) => { const E = u * 10; return 0.03 + 0.75 * gauss(E, 6.93, 0.12) + 0.9 * gauss(E, 8.048, 0.13) + 0.4 * gauss(E, 8.639, 0.13); }, xv: (u) => (u * 10).toFixed(2) + ' keV', lab: [['Co', 0.693], ['Cu', 0.8048]] },
        Raman: { t: 'Raman (graphene)', xl: 'Raman shift (cm⁻¹)', yl: 'I', fn: (u) => { const r = 1000 + u * 2000; return 0.03 + 0.45 * gauss(r, 1350, 25) + 0.75 * gauss(r, 1580, 20) + 0.6 * gauss(r, 2700, 35); }, xv: (u) => (1000 + u * 2000).toFixed(0), lab: [['D', 0.175], ['G', 0.29], ['2D', 0.85]] },
        FTIR: { t: 'FTIR transmittance', xl: 'wavenumber (cm⁻¹) ←', yl: 'T %', fn: (u) => { const k = 4000 - u * 3600; return 0.9 - 0.35 * gauss(k, 3400, 180) - 0.18 * gauss(k, 1630, 40) - 0.55 * gauss(k, 661, 25) - 0.5 * gauss(k, 570, 25); }, xv: (u) => (4000 - u * 3600).toFixed(0), lab: [['O–H', (4000 - 3400) / 3600], ['H₂O', (4000 - 1630) / 3600], ['Co–O', (4000 - 620) / 3600]], dip: true },
        UV: { t: 'UV–Vis absorbance', xl: 'λ (nm)', yl: 'A', fn: (u) => { const l = 200 + u * 600; return 0.08 + 0.82 / (1 + Math.exp((l - 470) / 25)); }, xv: (u) => (200 + u * 600).toFixed(0) + ' nm', lab: [['edge → Eg', 0.45]] } };
      // [label, technique, key, exit angle, colour, what leaves (e/x/l), process, detector, tells you, energy relation, steps, process type]
      const panels = [
        { src: 'Electron gun (SEM / TEM)', col: '#38bdf8', kind: 'e', sig: [
          ['Secondary electrons', 'SEM', 'SE', -2.3, '#7dd3fc', 'e', 'the beam electron gives part of its energy to a loosely bound outer (M) electron, which escapes slowly; only those made near the surface get out', 'Everhart–Thornley detector; a biased grid pulls in the slow SEs', 'surface shape: morphology and porosity', 'E(SE) < 50 eV; more escape from edges and slopes', ['e⁻ in', 'hits outer e⁻', 'SE escapes', 'to ETD'], 'se'],
          ['Backscattered electrons', 'SEM-BSE', 'BSE', -1.62, '#38bdf8', 'e', 'the beam electron swings round the positive nucleus (+Ze) and comes back out with most of its energy; a heavier nucleus turns more back', 'annular solid-state BSE detector above the sample', 'Z contrast: heavier atoms look brighter', 'elastic: η rises with atomic number Z', ['e⁻ in', 'pulled by +Ze', 'turned back', 'to detector'], 'bse'],
          ['Characteristic X-rays', 'EDX', 'EDX', -0.85, '#f59e0b', 'x', 'the beam knocks a K electron out; an L electron drops into the hole and the energy difference leaves as an X-ray', 'silicon drift detector (SDD) sorts X-rays by energy', 'which elements are present, and how much', 'E(Kα) = E_K − E_L ≈ 8.05 keV for Cu', ['e⁻ in', 'K e⁻ knocked out', 'L → K drop', 'X-ray out'], 'core'],
          ['Transmitted electrons', 'TEM', 'TEM', 0.15, '#a5f3fc', 'e', 'beam electrons pass through a sample thinner than ~100 nm; the lattice diffracts some of them by small angles', 'fluorescent screen or camera below the sample', 'internal structure, lattice fringes, crystal phase', 'λ = h/p ≈ 2.5 pm at 200 kV', ['e⁻ in', 'passes the atoms', 'small deflection', 'to camera'], 'tem'] ] },
        { src: 'X-ray tube (Cu Kα / Al Kα)', col: '#f59e0b', kind: 'x', sig: [
          ['Scattered X-rays', 'XRD', 'XRD', -0.75, '#fbbf24', 'x', 'the X-ray makes the electron cloud oscillate, and it re-radiates at the same wavelength; waves from ordered planes add up only at the Bragg angle', 'detector on a goniometer, scanned through 2θ', 'crystal phase and lattice spacing (needs ordered atoms)', 'nλ = 2d sinθ, λ(Cu Kα) = 1.5406 Å', ['X-ray in', 'e⁻ cloud oscillates', 'same λ re-radiated', 'to 2θ detector'], 'xrd'],
          ['Photoelectrons', 'XPS', 'XPS', -1.6, '#38bdf8', 'e', 'the X-ray is absorbed by a core electron, which flies out; its kinetic energy shows how tightly it was bound, and the bond shifts it slightly', 'hemispherical analyser measures the kinetic energy', 'surface elements and oxidation states (Co²⁺/Co³⁺)', 'BE = hν − KE − φ, hν(Al Kα) = 1486.6 eV', ['X-ray in', 'absorbed by K e⁻', 'photoelectron out', 'KE measured'], 'xps'],
          ['Fluorescent X-rays', 'XRF', 'XRF', -2.35, '#fb923c', 'x', 'the X-ray ejects a K electron; an L electron falls into the hole and a secondary X-ray of fixed energy is emitted', 'energy-dispersive X-ray detector', 'bulk elemental composition', 'E = E_K − E_L (same lines as EDX)', ['X-ray in', 'K e⁻ ejected', 'L → K drop', 'X-ray out'], 'core'] ] },
        { src: 'Light: laser, IR, UV–Vis lamp', col: '#4ade80', kind: 'l', sig: [
          ['Raman-scattered photons', 'Raman', 'Raman', -0.8, '#f472b6', 'l', 'the photon lifts the electron cloud to a short-lived virtual state; it falls back one vibrational level higher, so the bond keeps a little energy and the photon leaves redder', 'notch filter removes the laser line; spectrometer + CCD', 'bonds and defects: graphene D/G/2D bands', 'shift = ν₀ − ν_s (G band ≈ 1580 cm⁻¹)', ['laser in', 'virtual state', 'bond gains energy', 'redder photon out'], 'raman'],
          ['Transmitted IR', 'FTIR', 'FTIR', -1.6, '#ef4444', 'l', 'an IR photon whose frequency matches a bond vibration is absorbed and makes that bond vibrate harder; that wavelength is missing at the detector', 'interferometer + IR detector (DTGS/MCT)', 'functional groups and metal–oxygen bonds', 'ν̃ = (1/2πc)·√(k/μ)', ['IR in', 'matches the bond', 'bond vibrates harder', 'weaker beam out'], 'ftir'],
          ['Transmitted UV–Vis', 'UV–Vis', 'UV', -2.35, '#a78bfa', 'l', 'a photon with more energy than the band gap lifts a valence electron to an empty higher level; those wavelengths are missing in the transmitted light', 'photodiode measures light vs wavelength', 'optical band gap (Tauc plot)', 'E_g = hc/λ_edge = 1240/λ(nm) eV', ['photon in', 'absorbed by valence e⁻', 'e⁻ jumps up', 'weaker beam out'], 'uv'] ] } ];
      const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const packet = (p1, p2, q, c, k, al) => { const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1, ux = (p2[0] - p1[0]) / L, uy = (p2[1] - p1[1]) / L, e = q * L, b = Math.max(0, e - 30); if (e - b < 2) return;
        g.globalAlpha = al == null ? 1 : al; g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); let first = true;
        for (let d = b; d <= e; d += 1.2) { const o = Math.sin(d * k - lt * 14) * 4 * Math.sin(Math.PI * (d - b) / (e - b)), X = p1[0] + ux * d - uy * o, Y = p1[1] + uy * d + ux * o; if (first) { g.moveTo(X, Y); first = false; } else g.lineTo(X, Y); }
        g.stroke(); g.globalAlpha = 1; };
      const hole = (p) => { g.setLineDash([2, 2]); g.beginPath(); g.arc(p[0], p[1], 3.4, 0, 6.2832); g.strokeStyle = '#fca5a5'; g.lineWidth = 1.3; g.stroke(); g.setLineDash([]); };
      const SH = [[13, 2, 1.3], [24, 6, 0.9], [35, 5, 0.6]], TA = 2.45;
      panels.forEach((pn, k) => {
        const px = k * pw, ax = px + pw * 0.3, ay = 112, hi = step % pn.sig.length, sx = px + 24, sy = ay, sg = pn.sig[hi], T = sg[11];
        const s1 = sm(f / 0.25), s2 = sm((f - 0.25) / 0.2), s3 = sm((f - 0.45) / 0.2), s4 = sm((f - 0.65) / 0.3), stg = f < 0.25 ? 0 : f < 0.45 ? 1 : f < 0.65 ? 2 : 3;
        const onShell = (si, ang) => [ax + Math.cos(ang == null ? TA : ang) * SH[si][0], ay + Math.sin(ang == null ? TA : ang) * SH[si][0]];
        if (k) line(px, 14, px, H - 14, 'rgba(156,195,204,0.22)', 1, [4, 4]);
        txt(px + 14, 22, pn.src, '#e3eef1', 12.5, 700);
        g.fillStyle = '#1c3a45'; g.fillRect(sx - 12, sy - 14, 30, 28); g.strokeStyle = pn.col; g.lineWidth = 1.4; g.strokeRect(sx - 12, sy - 14, 30, 28); txt(sx + 3, sy + 4, pn.kind === 'e' ? 'e⁻' : pn.kind === 'x' ? 'X' : 'hν', pn.col, 11, 800, 'center');
        // shells, with XRD making the electron cloud oscillate
        const osc = T === 'xrd' && f > 0.25 && f < 0.75 ? Math.sin(lt * 40) * 1.4 : 0;
        SH.forEach(([r], q) => { g.beginPath(); g.arc(ax, ay, r + osc, 0, 6.2832); g.strokeStyle = osc ? 'rgba(251,191,36,0.6)' : 'rgba(156,195,204,0.32)'; g.lineWidth = 1; g.stroke(); txt(ax + r + osc + 1, ay - 2, 'KLM'[q], 'rgba(156,195,204,0.75)', 8.5, 700); });
        // a bonded neighbour for the light techniques: its vibration grows when the bond takes energy
        const vib = pn.kind === 'l' ? (T === 'raman' ? 1.6 + 3 * s3 * (1 - 0.6 * s4) : T === 'ftir' ? 1.6 + 4.5 * s3 : 1.6) : 0;
        if (pn.kind === 'l') { const nx = ax + 26 + Math.sin(lt * 9) * vib * 0.77, ny = ay + 22 + Math.sin(lt * 9) * vib * 0.64; line(ax, ay, nx, ny, 'rgba(244,247,248,0.45)', 2); atom(nx, ny, 5.5, '#8fa6b2'); if (vib > 3) txt(nx + 8, ny + 12, 'bond vibrates', '#fde68a', 9.5, 700); }
        atom(ax, ay, 8, '#c084fc'); txt(ax, ay + 3, '+', '#fff', 9, 800, 'center');
        if (T === 'raman' && f > 0.25 && f < 0.7) { g.globalAlpha = Math.sin(Math.PI * (f - 0.25) / 0.45); g.setLineDash([3, 3]); g.beginPath(); g.arc(ax, ay, 42, 0, 6.2832); g.strokeStyle = '#f9a8d4'; g.stroke(); g.setLineDash([]); txt(ax - 30, ay - 46, 'virtual state', '#f9a8d4', 9.5, 700); g.globalAlpha = 1; }
        // which electrons this cycle moves by hand
        const hideK = T === 'core' || T === 'xps', hideL = T === 'core' || T === 'uv', hideM = T === 'se';
        SH.forEach(([r, n2, w], q) => { for (let e = 0; e < n2; e++) { if (e === 0 && ((q === 0 && hideK) || (q === 1 && hideL) || (q === 2 && hideM))) continue; const an = e * 6.2832 / n2 + lt * w; dot(ax + Math.cos(an) * (r + osc), ay + Math.sin(an) * (r + osc), 2.3, 'rgba(227,238,241,0.85)'); } });
        // dimmed paths of the other signals
        pn.sig.forEach((o, q) => { if (q === hi) return; const a2 = o[3], L = 60, x1 = ax + Math.cos(a2) * 44, y1 = ay + Math.sin(a2) * 44, x2 = ax + Math.cos(a2) * L, y2 = ay + Math.sin(a2) * L;
          g.globalAlpha = 0.28; if (o[5] === 'e') arrow(x1, y1, x2, y2, o[4], 1.4); else wave(x1, y1, x2, y2, o[4], 3, 0, 1.8);
          txt(ax + Math.cos(a2) * (L + 9), ay + Math.sin(a2) * (L + 9) + 4, o[1], o[4], 10.5, 700, Math.cos(a2) > 0.2 ? 'left' : Math.cos(a2) < -0.2 ? 'right' : 'center'); g.globalAlpha = 1; });
        // the highlighted process, in four steps
        const a = sg[3], DD = 74, det = [ax + Math.cos(a) * DD, ay + Math.sin(a) * DD], out0 = [ax + Math.cos(a) * 40, ay + Math.sin(a) * 40], src = [sx + 20, sy];
        const tgtShell = T === 'se' ? 2 : T === 'uv' ? 1 : 0, tgt = onShell(tgtShell), inc = T === 'xrd' || T === 'raman' || T === 'ftir' ? [ax - 38, ay] : tgt;
        line(src[0], src[1], inc[0], inc[1], pn.col, 1, [2, 4]);
        const incE = pn.kind === 'e', kIn = pn.kind === 'x' ? 0.75 : T === 'ftir' ? 0.18 : T === 'uv' ? 0.6 : 0.4;
        if (T === 'bse') { // curved path round the nucleus and back out
          const P0 = src, P1 = [ax + 14, ay + 18], P2 = det, bz = (t2) => [(1 - t2) ** 2 * P0[0] + 2 * (1 - t2) * t2 * P1[0] + t2 * t2 * P2[0], (1 - t2) ** 2 * P0[1] + 2 * (1 - t2) * t2 * P1[1] + t2 * t2 * P2[1]];
          g.strokeStyle = 'rgba(56,189,248,0.55)'; g.lineWidth = 1.4; g.beginPath(); for (let t2 = 0; t2 <= f; t2 += 0.02) { const p = bz(t2); if (t2) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke();
          const p = bz(f); dot(p[0], p[1], 3.2, '#38bdf8', '#e0f2fe'); if (f > 0.35 && f < 0.75) txt(ax + 18, ay + 30, 'attracted by +Ze', '#7dd3fc', 9.5, 700);
        } else if (T === 'tem') {
          const mid = [ax + 2, ay + 3], p = f < 0.5 ? lerp(src, mid, f / 0.5) : lerp(mid, det, (f - 0.5) / 0.5);
          line(src[0], src[1], p[0], p[1], 'rgba(165,243,252,0.5)', 1.4); if (f > 0.5) line(mid[0], mid[1], p[0], p[1], 'rgba(165,243,252,0.5)', 1.4); dot(p[0], p[1], 3.2, '#a5f3fc', '#e0f2fe');
        } else {
          // step 1: the probe arrives
          if (f < 0.27) { if (incE) { const p = lerp(src, inc, s1); dot(p[0], p[1], 3.2, pn.col, '#e0f2fe'); } else packet(src, inc, s1, pn.col, kIn); }
          if (f >= 0.25 && f < 0.32) { g.globalAlpha = 1 - (f - 0.25) / 0.07; dot(inc[0], inc[1], 9, 'rgba(253,230,138,0.55)'); g.globalAlpha = 1; }
          if (T === 'se') { // inelastic hit: the outer electron escapes to the ETD; the beam electron goes on into the sample
            if (f < 0.25) dot(tgt[0], tgt[1], 2.6, '#e3eef1'); else { hole(tgt); const p = lerp(tgt, det, sm((f - 0.25) / 0.6)); dot(p[0], p[1], 3, '#7dd3fc', '#e0f2fe'); const b2 = lerp(tgt, [ax + 30, ay + 46], s2); g.globalAlpha = 1 - s2; dot(b2[0], b2[1], 3, pn.col); g.globalAlpha = 1; }
            if (f > 0.3) txt(tgt[0] - 6, tgt[1] + 14, 'hole', '#fca5a5', 9, 700, 'right');
          }
          if (T === 'core' || T === 'xps') { // a K electron leaves
            if (f < 0.25) dot(tgt[0], tgt[1], 2.6, '#e3eef1');
            else if (T === 'xps') { const p = lerp(tgt, det, sm((f - 0.25) / 0.6)); dot(p[0], p[1], 3.2, '#38bdf8', '#e0f2fe'); if (f > 0.5) txt(p[0] + 10, p[1] + 4, 'KE', '#7dd3fc', 9.5, 700); }
            else { const p = lerp(tgt, [tgt[0] - 34, tgt[1] + 26], s2); g.globalAlpha = 1 - 0.8 * s2; dot(p[0], p[1], 3, '#e3eef1'); g.globalAlpha = 1; }
            const Lp = onShell(1);
            if (T === 'core') { const p = lerp(Lp, tgt, s3); if (f < 0.65) dot(p[0], p[1], 2.6, '#fde68a'); else dot(tgt[0], tgt[1], 2.6, '#e3eef1');
              if (f > 0.25 && f < 0.5) hole(tgt); if (f >= 0.45) hole(Lp); if (f > 0.42 && f < 0.75) { arrow(Lp[0] + 4, Lp[1] - 4, tgt[0] + 3, tgt[1] - 3, '#fde68a', 1.2); txt(Lp[0] - 6, Lp[1] + 14, 'L → K', '#fde68a', 9.5, 700, 'right'); }
              if (f > 0.65) { packet(out0, det, s4, sg[4], 0.75); txt(ax + 30, ay + 46, 'X-ray: hν = E_K − E_L', sg[4], 9.5, 700); } }
            else { if (f > 0.25) hole(tgt); dot(Lp[0], Lp[1], 2.3, 'rgba(227,238,241,0.85)'); }
          }
          if (T === 'xrd' && f > 0.62) packet(out0, det, s4, sg[4], 0.75);
          if (T === 'raman' && f > 0.62) packet(out0, det, s4, sg[4], 0.32);
          if (T === 'ftir' && f > 0.62) packet(out0, det, s4, sg[4], 0.18, 0.35);
          if (T === 'uv') { const Mp = onShell(2), p = lerp(tgt, Mp, s3); dot(p[0], p[1], 2.8, f > 0.25 ? '#fde68a' : '#e3eef1'); if (f > 0.45) hole(tgt);
            if (f > 0.42 && f < 0.8) { arrow(tgt[0] - 3, tgt[1] + 3, Mp[0] - 3, Mp[1] + 3, '#fde68a', 1.2); txt(Mp[0] - 6, Mp[1] + 12, 'jumps up', '#fde68a', 9.5, 700, 'right'); }
            if (f > 0.62) packet(out0, det, s4, sg[4], 0.6, 0.35); }
        }
        // detector
        g.save(); g.translate(det[0], det[1]); g.rotate(a + Math.PI / 2); g.fillStyle = f > 0.9 ? '#3b3413' : '#132b34'; g.fillRect(-15, -6, 30, 12); g.strokeStyle = sg[4]; g.lineWidth = 1.5; g.strokeRect(-15, -6, 30, 12); g.restore();
        const DN = { SE: 'ETD', BSE: 'BSE detector', EDX: 'SDD', TEM: 'camera', XRD: '2θ scan', XPS: 'analyser', XRF: 'XRF detector', Raman: 'CCD', FTIR: 'IR detector', UV: 'photodiode' }[sg[2]];
        if (Math.sin(a) < -0.85) txt(det[0] + 20, det[1] + 4, DN, sg[4], 10.5, 700); else if (Math.cos(a) > 0.2) txt(det[0] + 8, det[1] + 24, DN, sg[4], 10.5, 700); else txt(det[0] - 20, det[1] + 4, DN, sg[4], 10.5, 700, 'right');
        // the four steps, current one lit
        g.font = '600 9.5px Inter, system-ui, sans-serif'; let cx = px + 12;
        sg[10].forEach((w2, q) => { const lab = (q + 1) + ' ' + w2, ww = g.measureText(lab).width; txt(cx, 172, lab, q === stg ? '#fde68a' : 'rgba(156,195,204,0.55)', 9.5, q === stg ? 800 : 600); cx += ww + (q < 3 ? 12 : 0); if (q < 3) txt(cx - 9, 172, '›', 'rgba(156,195,204,0.5)', 9.5, 700); });
        // text block and its graph
        const TW = pw - 26; let ty = wrap(sg[0] + ' → ' + sg[1], px + 12, 194, TW, 15, sg[4], 12, 700);
        ty = wrap(sg[6], px + 12, ty, TW, 12.5, '#e3eef1', 10.5, 500);
        ty = wrap(sg[9], px + 12, ty, TW, 12.5, '#c4b5fd', 10.5, 700);
        ty = wrap('Detector: ' + sg[7], px + 12, ty, TW, 12.5, '#9cc3cc', 10.5, 500);
        wrap('Tells you: ' + sg[8], px + 12, ty, TW, 12.5, '#fde68a', 10.5, 600);
        const G = GR[sg[2]], fx = px + pw - 150, fy = 46, fw = 142, fh = 104;
        if (G.ring) {
          g.fillStyle = '#08161c'; g.fillRect(fx, fy, fw, fh); g.strokeStyle = 'rgba(156,195,204,0.4)'; g.strokeRect(fx, fy, fw, fh); txt(fx + 4, fy - 6, G.t, '#e3eef1', 11, 600);
          const cx2 = fx + fw / 2, cy = fy + fh / 2; dot(cx2, cy, 4, '#fde68a');
          [12, 20, 24, 34].forEach((r, q) => { g.beginPath(); g.arc(cx2, cy, r, 0, 6.2832); g.strokeStyle = 'rgba(165,243,252,' + ((0.9 - q * 0.15) * (f > 0.5 ? 1 : 0.35)) + ')'; g.lineWidth = 2; g.stroke(); });
          txt(fx + 4, fy + 14, 'd = λL / r', '#9cc3cc', 10); txt(fx + 4, fy + fh - 6, '1 ring = 1 plane family', '#9cc3cc', 10);
        } else {
          const A = frame(fx, fy, fw, fh, G.t, G.xl, G.yl);
          curve(A, G.fn, '#7fd3c7', 1.7);
          if (G.note) { line(A.X(G.nx), A.Y(0), A.X(G.nx), A.Y(1), 'rgba(253,230,138,0.35)', 1, [2, 3]); txt(A.X(G.nx) + 3, A.Y(0.95), G.note, '#fde68a', 9.5); }
          (G.lab || []).forEach(([l2, u2]) => { const v2 = G.fn(u2); txt(A.X(u2), A.Y(Math.min(1, G.dip ? v2 - 0.12 : v2 + 0.08)) + (G.dip ? 10 : 0), l2, '#e3eef1', 9.5, 700, 'center'); });
          const u = f; mark(A, u, Math.min(1, Math.max(0, G.fn(u))), G.xv(u), '');
        }
      });
    } else {
      // Simulate → learn → screen: a computational materials pipeline
      const p1 = 16, p2 = Math.round(W * 0.34), p3 = Math.round(W * 0.665);
      [p2 - 12, p3 - 12].forEach((xx) => line(xx, 14, xx, H - 14, 'rgba(156,195,204,0.22)', 1, [4, 4]));
      // ---------- 1 · molecular dynamics: vacancy hopping in a Cu lattice
      const sp = 26, cols = Math.floor((p2 - 44 - p1) / sp), rows = 8, x0 = p1 + 14, y0 = 74;
      const T = still ? 900 : 900 + 300 * Math.sin(lt * 0.3), ampV = 2.4 * Math.sqrt(T / 900), interval = 0.25 * Math.exp(2.4 * (1200 / T - 1));
      if (!B.vac) { B.vac = [Math.floor(cols / 2), Math.floor(rows / 2)]; B.mv = null; B.next = lt + 1; B.hops = 0; B.trail = []; }
      if (!still && lt > B.next && !B.mv) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)], to = [B.vac[0] + nb[0], B.vac[1] + nb[1]]; if (to[0] >= 0 && to[0] < cols && to[1] >= 0 && to[1] < rows) B.mv = { from: to, to: B.vac.slice(), s: lt }; B.next = lt + interval; }
      const pos = (i, j) => { const k = i * 7.3 + j * 3.1; return [x0 + i * sp + Math.sin(lt * 7 + k) * ampV, y0 + j * sp + Math.cos(lt * 6.1 + k * 1.7) * ampV]; };
      const isV = (i, j) => i === B.vac[0] && j === B.vac[1];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (isV(i, j)) continue; const p = pos(i, j);
        if (i < cols - 1 && !isV(i + 1, j)) { const q = pos(i + 1, j); line(p[0], p[1], q[0], q[1], 'rgba(156,195,204,0.25)', 1); }
        if (j < rows - 1 && !isV(i, j + 1)) { const q = pos(i, j + 1); line(p[0], p[1], q[0], q[1], 'rgba(156,195,204,0.25)', 1); } }
      for (const tr of B.trail) { const p = pos(tr[0], tr[1]); dot(p[0], p[1], 2, 'rgba(253,230,138,0.45)'); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (isV(i, j) || (B.mv && i === B.mv.from[0] && j === B.mv.from[1])) continue; const p = pos(i, j);
        g.beginPath(); g.arc(p[0], p[1], 7 + ampV, 0, 6.2832); g.strokeStyle = 'rgba(200,128,51,0.14)'; g.lineWidth = 1; g.stroke(); atom(p[0], p[1], 6.5, CK.Cu); }
      const vp = pos(B.vac[0], B.vac[1]); g.setLineDash([3, 3]); g.strokeStyle = '#fde68a'; g.lineWidth = 1.4; g.beginPath(); g.arc(vp[0], vp[1], 8, 0, 6.2832); g.stroke(); g.setLineDash([]);
      if (B.mv) { const k = sm((lt - B.mv.s) / 0.45), a = pos(B.mv.from[0], B.mv.from[1]), c = pos(B.mv.to[0], B.mv.to[1]); atom(a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, 6.5, '#fde68a');
        if (k >= 1) { B.trail.push(B.vac.slice()); if (B.trail.length > 30) B.trail.shift(); B.vac = B.mv.from; B.mv = null; B.hops++; } }
      txt(p1, 22, '1 · Simulate atoms', '#e3eef1', 13.5, 700); txt(p1, 40, 'Molecular dynamics: hotter lattice, bigger vibrations, more jumps', '#9cc3cc', 11);
      txt(p1, 58, 'T = ' + T.toFixed(0) + ' K', '#fde68a', 12.5, 700); txt(p1 + 92, 58, 'vacancy jumps: ' + B.hops, '#e3eef1', 11.5, 600);
      const Dv = Math.exp(-1.0 / (8.617e-5 * T)) * 1e5;
      txt(p1, 278, 'D = D₀ exp(−Eₘ / kT) = ' + Dv.toFixed(2) + ' × 10⁻⁵ (rel.)', '#fde68a', 11, 600); txt(p1, 294, 'Energies and rates like these become training data →', '#9cc3cc', 10.5);
      // ---------- 2 · machine-learning surrogate
      const P = 16, cyc = still ? 15 : lt % P, ep = Math.min(200, Math.floor(cyc / 8 * 200)), scr = still ? 1 : Math.max(0, Math.min(1, (cyc - 8.4) / 5.6)), training = cyc < 8;
      const LY = [4, 6, 6, 1], nX = (li) => p2 + 26 + li * 40, nY = (li, k) => 172 + (k - (LY[li] - 1) / 2) * 30;
      if (!B.wt) { B.wt = []; for (let li = 0; li < 3; li++) { B.wt.push([]); for (let a = 0; a < LY[li]; a++) for (let b = 0; b < LY[li + 1]; b++) B.wt[li].push((R() * 2 - 1)); } B.pts = []; for (let k = 0; k < 28; k++) B.pts.push([0.08 + 0.84 * R(), R() * 2 - 1]); }
      const wave = (lt * (training ? 1.1 : 2.2)) % 1, wl = Math.floor(wave * 3), wf = (wave * 3) % 1;
      for (let li = 0; li < 3; li++) { let e = 0; for (let a = 0; a < LY[li]; a++) for (let b = 0; b < LY[li + 1]; b++, e++) { const w = B.wt[li][e] * (0.4 + 0.6 * Math.min(1, ep / 120)), xa = nX(li), ya = nY(li, a), xb = nX(li + 1), yb = nY(li + 1, b);
        g.globalAlpha = 0.18 + 0.55 * Math.abs(w); line(xa, ya, xb, yb, w > 0 ? '#7fd3c7' : '#f59e0b', 0.6 + 1.8 * Math.abs(w)); g.globalAlpha = 1;
        if (li === wl) dot(xa + (xb - xa) * wf, ya + (yb - ya) * wf, 1.8, '#fde68a'); } }
      const EL = [['Zr', CK.Zr], ['Ta', CK.Ta], ['Nb', CK.Nb], ['Mo', CK.Mo]];
      LY.forEach((n2, li) => { for (let k = 0; k < n2; k++) { const x = nX(li), y = nY(li, k), lit = li === wl + 1 && wf > 0.8 || (li === 0 && wl === 0 && wf < 0.2);
        dot(x, y, 8.5, lit ? '#fde68a' : '#132b34', li === 0 ? EL[k][1] : '#7fd3c7'); if (li === 0) txt(x - 13, y + 4, 'x' + EL[k][0], EL[k][1], 10, 700, 'right'); } });
      txt(nX(3), nY(3, 0) - 14, 'η₁₀', '#fde68a', 12, 800, 'center');
      txt(p2, 22, '2 · Learn a surrogate model', '#e3eef1', 13.5, 700); txt(p2, 40, 'A neural network learns composition → η₁₀', '#9cc3cc', 11);
      txt(p2, 58, training ? 'training · epoch ' + ep + ' / 200' : 'trained · predicting', '#fde68a', 12, 700);
      const gx = p3 - 12 - 176, L = frame(gx, 62, 166, 92, 'Training loss', 'epoch', 'MSE'), lf = (q) => 0.88 * Math.exp(-q * 200 / 40) + 0.06;
      g.strokeStyle = '#7fd3c7'; g.lineWidth = 1.8; g.beginPath(); for (let e = 0; e <= ep; e += 2) { const q = e / 200, v = lf(q) + Math.sin(e * 1.7) * 0.02 * (1 - q); if (e) g.lineTo(L.X(q), L.Y(v)); else g.moveTo(L.X(q), L.Y(v)); } g.stroke();
      mark(L, ep / 200, lf(ep / 200), String(ep), lf(ep / 200).toFixed(2));
      const Q = frame(gx, 182, 166, 104, 'Predicted vs measured', 'measured', 'predicted'), err = 0.34 * Math.exp(-ep / 45) + 0.03;
      line(Q.X(0), Q.Y(0), Q.X(1), Q.Y(1), 'rgba(253,230,138,0.45)', 1, [3, 3]);
      let ss = 0, st2 = 0, mu = 0; B.pts.forEach((p) => { mu += p[0]; }); mu /= B.pts.length;
      B.pts.forEach((p) => { const pr = Math.max(0, Math.min(1, p[0] + p[1] * err)); ss += (pr - p[0]) ** 2; st2 += (p[0] - mu) ** 2; dot(Q.X(p[0]), Q.Y(pr), 2.4, '#7fd3c7'); });
      txt(Q.X(0.04), Q.Y(0.9), 'R² = ' + Math.max(0, 1 - ss / st2).toFixed(2), '#fde68a', 10.5, 700);
      // ---------- 3 · high-throughput screening on a composition triangle
      const S = 190, Ax = p3 + 22, Ay = 250, Bx = Ax + S, Cx = Ax + S / 2, Cy = Ay - S * 0.866, n = 22;
      const eta = (a, b, c) => 232 + 330 * ((a - 0.42) ** 2 + 1.3 * (b - 0.36) ** 2 + 0.8 * (c - 0.22) ** 2) + 14 * Math.sin(a * 11) * Math.cos(b * 9);
      const cm = (v) => { const st3 = ['#fde725', '#7ad151', '#22a884', '#2a788e', '#414487', '#440154'], q = Math.max(0, Math.min(0.999, (v - 230) / 150)) * (st3.length - 1), i = Math.floor(q), f = q - i, h = (s3) => [parseInt(s3.slice(1, 3), 16), parseInt(s3.slice(3, 5), 16), parseInt(s3.slice(5, 7), 16)], A3 = h(st3[i]), B3 = h(st3[i + 1]); return 'rgb(' + A3.map((x, k) => Math.round(x + (B3[k] - x) * f)).join(',') + ')'; };
      if (!B.grid) { B.grid = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const a = i / n, b = j / n, c = 1 - a - b; B.grid.push([a, b, c, eta(a, b, c), R()]); } B.grid.sort((u2, v2) => u2[4] - v2[4]); }
      const NG = B.grid.length, rev = Math.floor(scr * NG); let best = null;
      g.beginPath(); g.moveTo(Ax, Ay); g.lineTo(Bx, Ay); g.lineTo(Cx, Cy); g.closePath(); g.strokeStyle = 'rgba(156,195,204,0.6)'; g.lineWidth = 1.2; g.stroke();
      B.grid.forEach((p, k) => { const x = Ax * p[0] + Bx * p[1] + Cx * p[2], y = Ay * p[0] + Ay * p[1] + Cy * p[2];
        if (k < rev) { dot(x, y, 4.3, cm(p[3])); if (!best || p[3] < best[3]) best = p; if (k > rev - 6) dot(x, y, 6.5, 'rgba(253,230,138,0.35)'); } else dot(x, y, 1.4, 'rgba(156,195,204,0.35)'); });
      txt(Ax - 6, Ay + 16, 'Zr', CK.Zr, 11.5, 800, 'center'); txt(Bx + 6, Ay + 16, 'Nb', CK.Nb, 11.5, 800, 'center'); txt(Cx, Cy - 8, 'Mo', CK.Mo, 11.5, 800, 'center');
      if (best) { const x = Ax * best[0] + Bx * best[1] + Cx * best[2], y = Ay * best[0] + Ay * best[1] + Cy * best[2]; g.save(); g.translate(x, y); g.rotate(lt); g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 10, a = k * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = '#fde68a'; g.fill(); g.strokeStyle = '#0c232b'; g.lineWidth = 1; g.stroke(); g.restore(); }
      const cbx = Bx + 26; for (let k = 0; k < 60; k++) { g.fillStyle = cm(230 + k * 2.5); g.fillRect(cbx, Cy + 6 + k * 2.6, 10, 2.8); } txt(cbx + 14, Cy + 12, '230 mV', '#e3eef1', 9.5); txt(cbx + 14, Cy + 166, '380 mV', '#e3eef1', 9.5); txt(cbx - 2, Cy - 4, 'η₁₀', '#fde68a', 10, 700);
      txt(p3, 22, '3 · Screen compositions', '#e3eef1', 13.5, 700); txt(p3, 40, 'The model scores every Zr–Nb–Mo alloy (Ta fixed) in a blink', '#9cc3cc', 11);
      txt(p3, 58, 'screened ' + rev + ' / ' + NG + (best ? '  ·  best η₁₀ ≈ ' + best[3].toFixed(0) + ' mV' : ''), '#fde68a', 12, 700);
      txt(p3, 280, '★ = next alloy to make in the lab; its result retrains the model', '#e3eef1', 10.5, 600); txt(p3, 295, 'Illustrative model surface, not measured data', '#9cc3cc', 10);
      // data flowing between the stages
      const pk = (xa, xb, y, on, c) => { line(xa, y, xb, y, 'rgba(156,195,204,0.35)', 1); arrow(xb - 10, y, xb, y, 'rgba(156,195,204,0.6)', 1); if (on) for (let d = 0; d < 3; d++) { const q = (lt * 0.8 + d / 3) % 1; dot(xa + (xb - xa) * q, y, 2.6, c); } };
      pk(p2 - 34, p2 - 2, 127, training, '#fde68a'); pk(nX(3) + 40, p3 + 6, 166, !training, '#7fd3c7');
    }
    g.restore();
    // switching transition: a burst of atoms sweeps across when a new area opens
    if (!still && lt < 0.9) {
      if (!B.sw.length) for (let k = 0; k < 70; k++) B.sw.push({ y: R() * H, v: 0.6 + R() * 0.8, r: 2 + R() * 4, c: ['#7fd3c7', '#fde68a', '#ff4d4d', '#a9bcc6'][k % 4] });
      const k = lt / 0.9; g.save(); g.globalAlpha = 1 - k;
      for (const p of B.sw) atom(-40 + (W + 80) * Math.min(1, k * p.v * 1.4), p.y, p.r, p.c);
      g.restore();
    }
  }
}
