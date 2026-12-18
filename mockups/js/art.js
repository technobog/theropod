/* Theropod — art engine for the style mockups.
 *
 * Every dinosaur, egg, plant and scene is drawn ONCE here, as vector shapes in
 * "units". A style object then decides how those shapes become pixels:
 *   retro    — low resolution, 16-color EGA palette, ordered dithering, black outlines
 *   handheld — medium resolution, 34-color palette, no dithering, darkened edges
 *   petsite  — full resolution, bold outlines, saturated color, glossy shading
 *   field    — full resolution, thin ink lines, muted color, hatching, paper grain
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const ART = (window.ART = {});

  /* ---------------- color helpers ---------------- */
  function rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const hex = (c) => '#' + c.map((v) => clamp(v).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const shade = (a, t) => (t < 0 ? mix(a, '#000000', -t) : mix(a, '#ffffff', t));
  const sat = (a, f) => { const [r, g, b] = rgb(a); const l = (r + g + b) / 3; return hex([l + (r - l) * f, l + (g - l) * f, l + (b - l) * f]); };
  ART.color = { mix, shade, sat };

  /* ---------------- palettes ---------------- */
  const EGA = ['#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa',
    '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff'].map(rgb);
  const HAND = ['#1a1c2c', '#333c57', '#566c86', '#94b0c2', '#f4f4f4',
    '#3b2027', '#6b3e2e', '#a0613b', '#d39b5e', '#f2d3a0', '#fff3d6',
    '#1d3b25', '#2f6b33', '#4f9a3a', '#8ccf4f', '#c8ec8a',
    '#1f3b73', '#2f6cb5', '#49a8e0', '#9ee2f5', '#1e5a5a', '#3c9a8c',
    '#4a2a6e', '#7f4fb0', '#c08ae0', '#7a1f2e', '#c73a3a', '#f0706a', '#ffb3b8',
    '#e07a2a', '#f5b041', '#fbe36a', '#8a6a3c', '#5a4a3a'].map(rgb);
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

  function nearestFn(pal, keepHue) {
    const cache = new Map();
    const exact = new Set(pal.map((p) => (p[0] << 16) | (p[1] << 8) | p[2]));
    function near(r, g, b) {
      const key = ((clamp(r) >> 2) << 12) | ((clamp(g) >> 2) << 6) | (clamp(b) >> 2);
      let hit = cache.get(key);
      if (hit) return hit;
      let best = pal[0], bd = Infinity;
      for (const p of pal) {
        const dr = r - p[0], dg = g - p[1], db = b - p[2];
        let d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (keepHue) { // keep colorful things colorful: penalize grey matches for saturated input
          const ci = Math.max(r, g, b) - Math.min(r, g, b), cp = Math.max(...p) - Math.min(...p);
          if (ci > 36 && cp < 30) d += ci * ci * 10;
        }
        if (d < bd) { bd = d; best = p; }
      }
      cache.set(key, best);
      return best;
    }
    near.isExact = (r, g, b) => exact.has((r << 16) | (g << 8) | b);
    return near;
  }

  /* ---------------- styles ---------------- */
  const STYLES = {};
  function makeStyle(id) {
    const S = { id };
    if (id === 'retro') Object.assign(S, { pix: true, px: 3.5, near: nearestFn(EGA, true), dither: 48, edge: 'black', ow: 0, satf: 1.45 });
    if (id === 'handheld') Object.assign(S, { pix: true, px: 2, near: nearestFn(HAND), dither: 0, edge: 'dark', ow: 0, satf: 1.1 });
    if (id === 'petsite') Object.assign(S, { pix: false, ow: 2.2, satf: 1.22, gloss: true });
    if (id === 'field') Object.assign(S, { pix: false, ow: 0.75, inkOver: true, satf: 0.84, warm: 0.12, hatch: true, grain: true, ink: '#4a3322' });
    S.c = (h) => { let x = h; if (S.satf) x = sat(x, S.satf); if (S.warm) x = mix(x, '#cdb48a', S.warm); return x; };
    S.ol = (h) => (S.inkOver ? S.ink : mix(shade(h, -0.62), '#1c130d', 0.45));
    return S;
  }
  ART.style = (id) => STYLES[id] || (STYLES[id] = makeStyle(id));

  /* ---------------- pixel pipeline ---------------- */
  function pixelate(cv, S, edge) {
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const im = ctx.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
        const r = d[i], g = d[i + 1], b = d[i + 2];
        let p;
        if (S.near.isExact(r, g, b)) p = [r, g, b];
        else {
          const o = S.dither ? (BAYER[y & 3][x & 3] / 15 - 0.5) * S.dither : 0;
          p = S.near(r + o, g + o, b + o);
        }
        d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
      }
    }
    if (edge) {
      const al = new Uint8Array(w * h);
      for (let k = 0; k < w * h; k++) al[k] = d[k * 4 + 3] ? 1 : 0;
      const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : al[y * w + x]);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const k = y * w + x, i = k * 4;
          const nb = at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1);
          if (S.edge === 'black') {
            if (!al[k] && nb) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255; }
          } else if (al[k] && nb < 4) {
            const p = S.near(d[i] * 0.42, d[i + 1] * 0.42, d[i + 2] * 0.5);
            d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2];
          }
        }
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  let noiseCv = null;
  function grain(ctx, w, h) {
    if (!noiseCv) {
      noiseCv = document.createElement('canvas');
      noiseCv.width = noiseCv.height = 180;
      const x = noiseCv.getContext('2d');
      const im = x.createImageData(180, 180);
      for (let i = 0; i < im.data.length; i += 4) {
        const v = Math.random() < 0.5 ? 40 : 255;
        im.data[i] = v; im.data[i + 1] = v * 0.95; im.data[i + 2] = v * 0.85;
        im.data[i + 3] = Math.random() * 24;
      }
      x.putImageData(im, 0, 0);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(noiseCv, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /** Paint a drawing into a canvas element.
   *  uw×uh is the drawing's size in units, cssW its on-page width in px.
   *  opt.sprite: transparent drawing that should get pixel outlines.
   *  opt.after(ctx, {W, H, ppu}): pixel styles only, runs on the finished
   *  native-resolution canvas (used to place hand-pixeled sprites). */
  ART.paint = function (canvas, styleId, uw, uh, cssW, fn, opt = {}) {
    const S = ART.style(styleId);
    const ctx = canvas.getContext('2d');
    if (S.pix) {
      const W = Math.max(8, Math.round(cssW / S.px));
      const ppu = W / uw;
      const H = Math.max(8, Math.round(uh * ppu));
      canvas.width = W; canvas.height = H;
      canvas.style.width = cssW + 'px';
      canvas.style.height = (cssW * H) / W + 'px';
      canvas.style.imageRendering = 'pixelated';
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(ppu, 0, 0, ppu, 0, 0);
      fn(ctx, S);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      pixelate(canvas, S, !!opt.sprite);
      // hand-pixeled sprites go on after quantizing, so their colors stay exact
      if (opt.after) opt.after(ctx, { W, H, ppu });
    } else {
      const dpr = 2, ppu = (cssW * dpr) / uw;
      canvas.width = Math.round(uw * ppu); canvas.height = Math.round(uh * ppu);
      canvas.style.width = cssW + 'px';
      canvas.style.height = (cssW * uh) / uw + 'px';
      ctx.setTransform(ppu, 0, 0, ppu, 0, 0);
      fn(ctx, S);
      if (S.grain) grain(ctx, canvas.width, canvas.height);
    }
  };

  /** Draw fn (a w×h unit drawing) at x,y scaled by s. In pixel styles the
   *  drawing becomes its own outlined sprite, snapped to the pixel grid. */
  ART.sprite = function (ctx, S, x, y, s, w, h, fn, flip) {
    if (!S.pix) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      if (flip) { ctx.translate(w, 0); ctx.scale(-1, 1); }
      fn(ctx, S); ctx.restore(); return;
    }
    const m = ctx.getTransform();
    const k = s * Math.abs(m.a), pad = 2;
    const W = Math.ceil(w * k) + pad * 2, H = Math.ceil(h * k) + pad * 2;
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d');
    o.translate(pad, pad); o.scale(k, k);
    if (flip) { o.translate(w, 0); o.scale(-1, 1); }
    fn(o, S);
    pixelate(off, S, true);
    const X = Math.round(m.a * x + m.c * y + m.e) - pad, Y = Math.round(m.b * x + m.d * y + m.f) - pad;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, X, Y); ctx.restore();
  };

  /* ---------------- geometry helpers ---------------- */
  const P = () => new Path2D();
  function ell(cx, cy, rx, ry, rot = 0) { const p = P(); p.ellipse(cx, cy, rx, ry, rot, 0, TAU); return p; }
  function poly(pts) { const p = P(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; }
  function smooth(pts) {
    const p = P(), n = pts.length;
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    p.closePath();
    return p;
  }
  function limb(x1, y1, x2, y2, r1, r2) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, a = Math.atan2(ny, nx);
    const p = P();
    p.moveTo(x1 + nx * r1, y1 + ny * r1);
    p.lineTo(x2 + nx * r2, y2 + ny * r2);
    p.arc(x2, y2, r2, a, a - Math.PI, true);
    p.lineTo(x1 - nx * r1, y1 - ny * r1);
    p.arc(x1, y1, r1, a - Math.PI, a - TAU, true);
    p.closePath();
    return p;
  }
  function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function union(list) { const u = P(); list.forEach((it) => u.addPath(it.p || it)); return u; }
  function lw(ctx, S, w) { // keep thin lines visible at low resolution
    if (!S.pix) return w;
    const m = ctx.getTransform();
    return Math.max(w, 1.05 / Math.hypot(m.a, m.b));
  }
  function heart(x, y, r) {
    const p = P();
    p.moveTo(x, y + r * 0.9);
    p.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
    p.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.1, x, y + r * 0.9);
    p.closePath();
    return p;
  }

  /** Fill a shape the way the style wants (outline behind, ink on top, or plain). */
  function F(ctx, S, p, color, olScale = 0.75) {
    if (S.ow && !S.inkOver) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = S.ow * 2 * olScale; ctx.strokeStyle = S.ol(color); ctx.stroke(p);
    }
    ctx.fillStyle = S.c(color); ctx.fill(p);
    if (S.inkOver) { ctx.lineJoin = 'round'; ctx.lineWidth = S.ow * olScale; ctx.strokeStyle = S.ink; ctx.stroke(p); }
  }
  /** Stroke a line the way the style wants. */
  function Ln(ctx, S, p, color, w) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const W = lw(ctx, S, w);
    if (S.ow && !S.inkOver) { ctx.lineWidth = W + S.ow * 1.2; ctx.strokeStyle = S.ol(color); ctx.stroke(p); }
    ctx.lineWidth = W; ctx.strokeStyle = S.c(color); ctx.stroke(p);
  }

  function shadeArea(ctx, S, clip, y0, y1, strength = 1) {
    ctx.save();
    ctx.clip(clip);
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    const top = (S.gloss ? 0.3 : 0.14) * strength, bot = (S.pix ? 0.36 : 0.3) * strength;
    g.addColorStop(0, `rgba(255,255,235,${top})`);
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(25,12,30,${bot})`);
    ctx.fillStyle = g;
    ctx.fillRect(-400, y0 - 200, 1200, y1 - y0 + 400);
    if (S.hatch) {
      ctx.strokeStyle = 'rgba(74,51,34,.32)';
      ctx.lineWidth = 0.4;
      const mid = y0 + (y1 - y0) * 0.58;
      ctx.beginPath();
      for (let x = -300; x < 700; x += 2.1) { ctx.moveTo(x, mid); ctx.lineTo(x + (y1 - mid) * 0.7, y1 + 4); }
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------- dinosaur rig ----------------
   * Each species builds part lists; drawRig paints them in a fixed order. */
  function drawRig(ctx, S, R) {
    const ol = S.ol(R.base);
    const group = (list, strength) => {
      if (!list.length) return;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (S.ow && !S.inkOver) { ctx.lineWidth = S.ow * 2; ctx.strokeStyle = ol; list.forEach((it) => ctx.stroke(it.p)); }
      list.forEach((it) => { ctx.fillStyle = S.c(it.c); ctx.fill(it.p); });
      if (strength) shadeArea(ctx, S, union(list), R.y0, R.y1, strength);
    };
    const ink = (list) => {
      if (!S.inkOver) return;
      ctx.lineWidth = S.ow; ctx.strokeStyle = ol;
      list.forEach((it) => ctx.stroke(it.p));
    };
    group(R.far, 1.3); ink(R.far);
    group(R.body, 0);
    ctx.save();
    ctx.clip(union(R.patClip));
    if (R.belly) { ctx.fillStyle = S.c(R.bellyC); ctx.fill(R.belly); }
    drawPattern(ctx, S, R);
    ctx.restore();
    (R.deco || []).forEach((d) => { ctx.save(); ctx.clip(d.clip); d.fn(ctx); ctx.restore(); });
    shadeArea(ctx, S, union(R.body), R.y0, R.y1, 1);
    ink(R.body);
    group(R.near, 1); ink(R.near);
    group(R.top, 0.6); ink(R.top);
    (R.lines || []).forEach((l) => {
      ctx.lineCap = 'round'; ctx.lineWidth = lw(ctx, S, l.w || 0.9); ctx.strokeStyle = S.pix ? shade(R.base, -0.6) : ol; ctx.stroke(l.p);
    });
    (R.eyes || []).forEach((e) => eye(ctx, S, e[0], e[1], e[2], ol));
  }

  function drawPattern(ctx, S, R) {
    const c = S.c(R.pc);
    ctx.fillStyle = c;
    if (R.pattern === 'stripes') {
      for (let x = -20; x < 140; x += 9) ctx.fill(poly([[x, 0], [x + 3.6, 0], [x - 6, 100], [x - 9.6, 100]]));
    } else if (R.pattern === 'spots') {
      const r = rng(R.seed || 7);
      for (let i = 0; i < 46; i++) ctx.fill(ell(8 + r() * 104, 20 + r() * 64, 1.6 + r() * 2, 1.4 + r() * 1.7));
    } else if (R.pattern === 'saddle') {
      ctx.fill(ell(R.cx, R.cy - R.ry * 0.75, R.rx * 0.72, R.ry * 0.55));
    }
  }

  function eye(ctx, S, x, y, r, ol) {
    const f = S.id === 'field' ? 0.72 : S.id === 'petsite' ? 1.12 : 1;
    r *= f;
    const white = P(); white.arc(x, y, r, 0, TAU);
    if (S.ow && !S.inkOver) { ctx.lineWidth = S.ow * 1.2; ctx.strokeStyle = ol; ctx.stroke(white); }
    ctx.fillStyle = S.id === 'field' ? '#efe3c0' : '#fffdf4';
    ctx.fill(white);
    if (S.id === 'field') {
      ctx.fillStyle = '#b77a2a'; ctx.fill(ell(x + r * 0.15, y, r * 0.75, r * 0.78));
      ctx.fillStyle = '#1a120c'; ctx.fill(ell(x + r * 0.2, y, r * 0.38, r * 0.5));
      ctx.lineWidth = S.ow * 0.8; ctx.strokeStyle = S.ink; ctx.stroke(white);
    } else {
      ctx.fillStyle = '#1b1310'; ctx.fill(ell(x + r * 0.2, y + r * 0.05, r * 0.64, r * 0.7));
    }
    ctx.fillStyle = '#ffffff';
    ctx.fill(ell(x + r * 0.02, y - r * 0.3, r * 0.3, r * 0.3));
    if (S.gloss) ctx.fill(ell(x + r * 0.45, y + r * 0.35, r * 0.14, r * 0.14));
  }

  const G = 94; // ground line inside the 120×100 dinosaur box
  function L(k) { return (a, b) => a + (b - a) * k; }
  function head(hx, hy, hs) { return (pts) => pts.map(([x, y]) => [hx + x * hs, hy + y * hs]); }
  function H1(hx, hy, hs) { return (x, y) => [hx + x * hs, hy + y * hs]; }

  function baseRig(d, cx, cy, rx, ry) {
    return {
      base: d.base, pc: d.pc, pattern: d.pattern, seed: d.seed, cx, cy, rx, ry,
      bellyC: mix(d.base, '#f3e6c8', 0.55), far: [], body: [], near: [], top: [], lines: [], eyes: [], patClip: [], deco: [],
      y0: cy - ry - 8, y1: G,
    };
  }

  const SPECIES = {};

  SPECIES.triceratops = function (d, k) {
    const l = L(k), hs = l(1, 1.55), ts = l(1, 0.6);
    const cx = 50, rx = l(30, 23), ry = l(19, 16), legVis = l(17, 11);
    const cy = G - legVis - ry * 0.85;
    const R = baseRig(d, cx, cy, rx, ry);
    const dark = shade(d.base, -0.25), bone = '#eadbb8';
    const legR = l(6.8, 6), legs = [cx - rx * 0.55, cx + rx * 0.55];
    legs.forEach((x) => {
      R.far.push({ p: limb(x + 5, cy, x + 5, G - 4, legR, legR * 0.9), c: dark });
      R.far.push({ p: ell(x + 6, G - 2.5, legR + 1.2, 2.6), c: dark });
    });
    const tail = smooth([[cx - rx + 8, cy - 9], [cx - rx - 12 * ts, cy - 2], [cx - rx - 25 * ts, cy + 7], [cx - rx - 10 * ts, cy + 8], [cx - rx + 8, cy + 12]]);
    const body = ell(cx, cy, rx, ry, -0.03);
    const hx = cx + rx - 1 + 5 * hs, hy = cy + l(3, -4);
    const h = head(hx, hy, hs), H = H1(hx, hy, hs);
    const hl = l(1, 0.22);
    R.far.push({ p: limb(...H(-3, -8), ...H(-3 + 16 * hl, -8 - 15 * hl), 2.4 * hs, 0.5), c: shade(bone, -0.18) });
    const knobs = [];
    for (let a = -2.7; a <= 0.4; a += 0.42) {
      const [fx, fy] = H(-8, -10);
      knobs.push(ell(fx + Math.cos(a - 0.5) * 15.5 * hs, fy + Math.sin(a - 0.5) * 17.5 * hs * 0.98, 2.2 * hs, 2.2 * hs));
    }
    R.body.push({ p: tail, c: d.base }, { p: body, c: d.base });
    knobs.forEach((p) => R.body.push({ p, c: d.base }));
    R.body.push({ p: ell(...H(-8, -10), 15 * hs, 17 * hs, -0.5), c: d.base });
    R.body.push({ p: ell(...H(-7, -10), 11 * hs, 13 * hs, -0.5), c: d.accent });
    R.body.push({ p: smooth(h([[-9, -8], [4, -9], [13, -3], [19, 5], [17, 10], [8, 11], [-4, 10], [-10, 3]])), c: d.base });
    R.patClip.push(tail, body);
    R.belly = ell(cx + 4, cy + ry * 0.78, rx * 0.8, ry * 0.42);
    legs.forEach((x) => {
      R.near.push({ p: limb(x, cy + 2, x, G - 3, legR, legR * 0.9), c: d.base });
      R.near.push({ p: ell(x + 1, G - 1.8, legR + 1.4, 2.6), c: shade(d.base, -0.1) });
    });
    R.top.push({ p: poly(h([[13, 1], [21, 6], [16, 11], [11, 8]])), c: '#6b5a48' });
    R.top.push({ p: limb(...H(2, -7), ...H(2 + 18 * hl, -7 - 16 * hl), 2.7 * hs, 0.55), c: bone });
    R.top.push({ p: limb(...H(12, -4), ...H(15, -4 - 7 * l(1, 0.45)), 2.2 * hs, 0.5), c: bone });
    const m = P(); m.moveTo(...H(9, 7)); m.lineTo(...H(15, 8)); R.lines.push({ p: m });
    R.eyes.push([...H(3, -2), l(2.6, 4.6)]);
    return R;
  };

  SPECIES.parasaurolophus = function (d, k) {
    const l = L(k), hs = l(1, 1.6), ts = l(1, 0.6);
    const cx = 52, rx = l(27, 20), ry = l(15, 13), legVis = l(22, 14);
    const cy = G - legVis - ry * 0.85;
    const R = baseRig(d, cx, cy, rx, ry);
    const dark = shade(d.base, -0.25);
    // far limbs
    R.far.push({ p: ell(cx - 2, cy + 4, l(9.5, 7.5), l(14, 11), 0.1), c: dark });
    R.far.push({ p: limb(cx - 2, cy + 10, cx, G - 3, l(5.2, 4.8), 3.8), c: dark });
    R.far.push({ p: ell(cx + 3, G - 2, 6, 2.3), c: dark });
    R.far.push({ p: limb(cx + rx - 4, cy + 3, cx + rx - 1, G - 2, l(3.4, 3), 2.6), c: dark });
    const tail = smooth([[cx - rx + 8, cy - 9], [cx - rx - 18 * ts, cy - 7], [cx - rx - 37 * ts, cy - 1], [cx - rx - 18 * ts, cy + 5], [cx - rx + 8, cy + 10]]);
    const body = ell(cx, cy, rx, ry, 0.1);
    const hx = cx + rx + l(7, 5), hy = cy - l(22, 15);
    const h = head(hx, hy, hs), H = H1(hx, hy, hs);
    const neck = limb(cx + rx - 10, cy - 3, hx - 3, hy + 3, l(9, 8), l(5.5, 6) * hs * 0.8);
    const cl = l(1, 0.18);
    R.body.push({ p: tail, c: d.base }, { p: body, c: d.base }, { p: neck, c: d.base });
    R.body.push({ p: limb(...H(-3, -4), ...H(-3 - 27 * cl, -4 - 17 * cl), 3.4 * hs * l(1, 0.7), 2.6 * hs * l(1, 0.8)), c: d.accent });
    R.body.push({ p: smooth(h([[-8, -5], [3, -6], [12, -2], [18, 2], [19, 5], [12, 6], [2, 6], [-7, 4]])), c: d.base });
    R.patClip.push(tail, body, neck);
    R.belly = ell(cx + 6, cy + ry * 0.75, rx * 0.85, ry * 0.45, 0.1);
    R.near.push({ p: ell(cx - 8, cy + 4, l(10, 8), l(15, 12), 0.1), c: d.base });
    R.near.push({ p: limb(cx - 8, cy + 10, cx - 6, G - 3, l(5.5, 5), 4), c: d.base });
    R.near.push({ p: ell(cx - 3, G - 1.6, 6.2, 2.4), c: shade(d.base, -0.1) });
    R.near.push({ p: limb(cx + rx - 10, cy + 4, cx + rx - 7, G - 2, l(3.6, 3.2), 2.8), c: d.base });
    const m = P(); m.moveTo(...H(8, 4)); m.lineTo(...H(17, 4)); R.lines.push({ p: m });
    R.eyes.push([...H(1, -1.5), l(2.4, 4.4)]);
    return R;
  };

  SPECIES.dilophosaurus = function (d, k) {
    const l = L(k), hs = l(1, 1.6), ts = l(1, 0.55);
    const cx = 58, rx = l(20, 15), ry = l(13, 12), legVis = l(30, 20);
    const cy = G - legVis - ry * 0.6;
    const R = baseRig(d, cx, cy, rx, ry);
    const dark = shade(d.base, -0.25);
    const leg = (ox, c, list) => {
      const kn = cy + 10 + l(16, 11);
      list.push({ p: ell(cx - 4 + ox, cy + 5, l(8, 7), l(12, 10), 0.2), c });
      list.push({ p: limb(cx - 4 + ox, cy + 10, cx - 8 + ox, kn, l(5.4, 5), l(3.8, 3.6)), c });
      list.push({ p: limb(cx - 8 + ox, kn, cx - 3 + ox, G - 2, l(3.6, 3.4), 2.8), c });
      list.push({ p: ell(cx + 1 + ox, G - 1.6, l(6, 5), 2.2), c });
    };
    leg(6, dark, R.far);
    R.far.push({ p: limb(cx + rx - 2, cy + 2, cx + rx + 4, cy + 10, 2.4, 1.8), c: dark });
    const tail = smooth([[cx - rx + 6, cy - 8], [cx - rx - 18 * ts, cy - 13], [cx - rx - 32 * ts, cy - 19], [cx - rx - 18 * ts, cy - 6], [cx - rx + 4, cy + 8]]);
    const body = ell(cx, cy, rx, ry, -0.12);
    const hx = cx + rx + l(11, 8), hy = cy - l(20, 13);
    const h = head(hx, hy, hs), H = H1(hx, hy, hs);
    const neck = limb(cx + rx - 6, cy - 3, hx - 4, hy + 3, l(7.5, 7), l(5.5, 6) * hs * 0.8);
    const cr = l(1, 0.35);
    const crest = (ox, oy) => smooth(h([[-3 + ox, -5 + oy], [1 + ox, -11 * cr + oy], [8 + ox, -14 * cr + oy], [15 + ox, -8 * cr + oy], [18 + ox, -3 + oy], [12 + ox, -6 + oy], [4 + ox, -7 + oy]]));
    R.body.push({ p: tail, c: d.base }, { p: body, c: d.base }, { p: neck, c: d.base });
    R.body.push({ p: crest(-2.5, -1), c: shade(d.accent, -0.2) });
    R.body.push({ p: smooth(h([[-7, -5], [4, -6], [15, -3], [21, 1], [20, 4], [10, 6], [-2, 6], [-8, 3]])), c: d.base });
    R.patClip.push(tail, body, neck);
    R.belly = ell(cx + 4, cy + ry * 0.75, rx * 0.8, ry * 0.45, -0.1);
    leg(0, d.base, R.near);
    R.near.push({ p: limb(cx + rx - 6, cy + 3, cx + rx, cy + 11, 2.6, 2), c: d.base });
    R.top.push({ p: crest(0, 0), c: d.accent });
    const m = P(); m.moveTo(...H(3, 3)); m.quadraticCurveTo(...H(12, 4.5), ...H(19, 2.5)); R.lines.push({ p: m });
    R.eyes.push([...H(4, -2), l(2.2, 4.2)]);
    return R;
  };

  SPECIES.oviraptor = function (d, k) {
    const l = L(k), hs = l(1, 1.5);
    const cx = 54, rx = l(17, 14), ry = l(14, 13), legVis = l(26, 17);
    const cy = G - legVis - ry * 0.7;
    const R = baseRig(d, cx, cy, rx, ry);
    const legC = '#b9955a', dark = shade(d.base, -0.25);
    const leg = (ox, c, list) => {
      const kn = cy + 10 + l(12, 8);
      list.push({ p: limb(cx - 2 + ox, cy + 10, cx - 4 + ox, kn, 2.6, 2.2), c });
      list.push({ p: limb(cx - 4 + ox, kn, cx - 1 + ox, G - 2, 2.2, 1.9), c });
      [[6, -1], [4, 1], [-5, -1]].forEach(([tx, ty]) => list.push({ p: limb(cx - 1 + ox, G - 2, cx - 1 + ox + tx, G + ty, 1.4, 1), c }));
    };
    leg(5, shade(legC, -0.25), R.far);
    // tail feather fan
    const fl = l(15, 7);
    [-0.55, -0.25, 0.05, 0.35].forEach((a, i) => {
      const bx = cx - rx + 3, by = cy - 2;
      R.body.push({ p: ell(bx - Math.cos(a) * fl * 0.6, by + Math.sin(a) * fl * 0.6 - 3, fl * 0.62, 3.2, -a), c: i % 2 ? d.pc : shade(d.pc, -0.15) });
    });
    const body = ell(cx, cy, rx, ry);
    R.body.push({ p: body, c: d.base });
    const fluff = [];
    for (let a = Math.PI * 1.05; a < Math.PI * 2.05; a += 0.32) fluff.push(ell(cx + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * ry * 0.95, 3.3, 3.3));
    fluff.forEach((p) => R.body.push({ p, c: d.base }));
    R.body.push({ p: ell(cx - 2, cy + 7, 7, 9), c: d.base });
    const hx = cx + rx + l(6, 5), hy = cy - l(20, 13);
    const h = head(hx, hy, hs), H = H1(hx, hy, hs);
    const neck = limb(cx + rx - 6, cy - 4, hx - 2, hy + 4, l(6.5, 6), 5 * hs * 0.85);
    const cc = l(1, 0.4);
    R.body.push({ p: neck, c: d.base });
    R.body.push({ p: smooth(h([[-5, -4], [-3, -11 * cc], [3, -15 * cc], [7, -9 * cc], [5, -3]])), c: d.accent });
    R.body.push({ p: ell(...H(0, 0), 7.5 * hs, 7 * hs), c: d.base });
    R.patClip.push(body, ...fluff);
    R.belly = ell(cx + 5, cy + ry * 0.55, rx * 0.65, ry * 0.5);
    leg(0, legC, R.near);
    R.near.push({ p: smooth([[cx - 4, cy - 6], [cx + 9, cy - 4], [cx + 8, cy + 5], [cx - 4, cy + 10], [cx - 15, cy + 5]]), c: d.pc });
    R.top.push({ p: smooth(h([[4, -3], [10, -1], [12, 3], [9, 7], [4, 5]])), c: '#e3b04a' });
    R.eyes.push([...H(1, -1), l(2.4, 4.4)]);
    return R;
  };

  SPECIES.spinosaurus = function (d, k) {
    const l = L(k), hs = l(1, 1.5), ts = l(1, 0.6);
    const cx = 58, rx = l(26, 19), ry = l(14, 12), legVis = l(16, 11);
    const cy = G - legVis - ry * 0.75;
    const R = baseRig(d, cx, cy, rx, ry);
    const dark = shade(d.base, -0.25);
    const leg = (ox, c, list) => {
      list.push({ p: ell(cx - 6 + ox, cy + 4, l(8.5, 7), l(11, 9)), c });
      list.push({ p: limb(cx - 6 + ox, cy + 8, cx - 4 + ox, G - 2, l(5, 4.4), 3.8), c });
      list.push({ p: ell(cx - 1 + ox, G - 1.6, 6.2, 2.4), c });
    };
    leg(6, dark, R.far);
    R.far.push({ p: limb(cx + rx - 2, cy + 3, cx + rx + 2, cy + 12, 2.8, 2.2), c: dark });
    const sh = l(34, 10);
    const sail = smooth([[cx - rx + 6, cy - 2], [cx - rx + 9, cy - ry - sh * 0.45], [cx - 6, cy - ry - sh], [cx + 7, cy - ry - sh * 0.92], [cx + rx - 7, cy - ry - sh * 0.3], [cx + rx - 4, cy - 2]]);
    const tail = smooth([[cx - rx + 6, cy - 8], [cx - rx - 14 * ts, cy - 11 - 5 * (1 - k)], [cx - rx - 30 * ts, cy - 13 * (1 - k * 0.5)], [cx - rx - 33 * ts, cy - 3], [cx - rx - 26 * ts, cy + 4], [cx - rx - 12 * ts, cy + 6], [cx - rx + 6, cy + 10]]);
    const body = ell(cx, cy, rx, ry, -0.04);
    const hx = cx + rx + 4, hy = cy - l(14, 10);
    const h = head(hx, hy, hs), H = H1(hx, hy, hs);
    const neck = limb(cx + rx - 8, cy - 4, hx - 3, hy + 2, l(8, 7.5), 6 * hs * 0.85);
    R.body.push({ p: sail, c: d.accent }, { p: tail, c: d.base }, { p: body, c: d.base }, { p: neck, c: d.base });
    R.body.push({ p: smooth(h([[-7, -5], [4, -6], [14, -3], [24, 0], [24, 3], [14, 4], [2, 6], [-7, 3]])), c: d.base });
    R.patClip.push(tail, body, neck);
    R.deco.push({
      clip: sail,
      fn: (c) => {
        c.strokeStyle = 'rgba(60,30,20,.35)'; c.lineWidth = 0.8;
        c.beginPath();
        for (let i = 0; i < 9; i++) { const x = cx - rx + 10 + i * ((rx * 2 - 16) / 8); c.moveTo(x, cy); c.lineTo(x + (cx - x) * 0.15, cy - ry - sh); }
        c.stroke();
      },
    });
    R.belly = ell(cx + 4, cy + ry * 0.75, rx * 0.8, ry * 0.45);
    leg(0, d.base, R.near);
    R.near.push({ p: limb(cx + rx - 6, cy + 4, cx + rx - 2, cy + 13, 3, 2.4), c: d.base });
    const m = P(); m.moveTo(...H(4, 3)); m.lineTo(...H(22, 2)); R.lines.push({ p: m });
    R.eyes.push([...H(1, -2), l(2.2, 4)]);
    return R;
  };

  ART.drawDino = function (ctx, S, d, k) { drawRig(ctx, S, SPECIES[d.sp](d, k)); };
  ART.STAGE = { hatchling: { k: 1, scale: 0.5 }, juvenile: { k: 0.5, scale: 0.72 }, adult: { k: 0, scale: 1 } };
  ART.SIZE = { triceratops: 1, parasaurolophus: 1.02, dilophosaurus: 0.92, oviraptor: 0.72, spinosaurus: 1.12 };

  /** Place a dinosaur in a scene with its feet at (cx, groundY). */
  ART.placeDino = function (ctx, S, d, stage, cx, gy, mul = 1, flip = false) {
    const st = ART.STAGE[stage], s = st.scale * ART.SIZE[d.sp] * mul;
    if (S.id === 'petsite') { ctx.fillStyle = 'rgba(30,50,10,.22)'; ctx.fill(ell(cx, gy, 36 * s, 6 * s)); }
    if (S.id === 'field') { ctx.fillStyle = 'rgba(74,51,34,.16)'; ctx.fill(ell(cx, gy, 36 * s, 5 * s)); }
    ART.sprite(ctx, S, cx - 60 * s, gy - G * s, s, 120, 100, (c, s2) => ART.drawDino(c, s2, d, st.k), flip);
  };

  /* ---------------- eggs ---------------- */
  ART.EGGS = {
    triceratops: { base: '#d8c3a0', sp: '#8b6f4e', w: 34, h: 40, n: 40 },
    parasaurolophus: { base: '#cfe0d4', sp: '#6d8f7a', w: 32, h: 42, n: 26 },
    dilophosaurus: { base: '#efe4cc', sp: '#a5683a', w: 28, h: 42, n: 14, blot: true },
    oviraptor: { base: '#7fc3b6', sp: '#3f7f74', w: 26, h: 44, n: 18 },
    spinosaurus: { base: '#e3e1da', sp: '#9a948a', w: 32, h: 40, n: 22 },
  };
  function eggPath(cx, cy, w, h) {
    const p = P(), y0 = cy + h * 0.08;
    p.ellipse(cx, y0, w / 2, h * 0.58, 0, Math.PI, TAU);
    p.ellipse(cx, y0, w / 2, h * 0.42, 0, 0, Math.PI);
    p.closePath();
    return p;
  }
  /** Egg in a 60×70 box, resting on y=66. opt: {tilt, crack} */
  ART.drawEgg = function (ctx, S, sp, opt = {}) {
    const e = ART.EGGS[sp], cx = 30, cy = 66 - e.h * 0.5;
    ctx.save();
    if (opt.tilt) { ctx.translate(cx, 66); ctx.rotate(opt.tilt); ctx.translate(-cx, -66); }
    const p = eggPath(cx, cy, e.w, e.h);
    F(ctx, S, p, e.base, 1);
    ctx.save(); ctx.clip(p);
    const r = rng(sp.length * 97 + 3);
    ctx.fillStyle = S.c(e.sp);
    for (let i = 0; i < e.n; i++) {
      const s = e.blot ? 1.4 + r() * 2.6 : 0.7 + r() * 1.1;
      ctx.fill(ell(cx - e.w / 2 + r() * e.w, cy - e.h / 2 + r() * e.h, s, s * (0.7 + r() * 0.4), r() * 3));
    }
    ctx.restore();
    shadeArea(ctx, S, p, cy - e.h / 2, 66, 1.1);
    if (!S.pix || S.id === 'handheld') { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(ell(cx - e.w * 0.18, cy - e.h * 0.2, e.w * 0.1, e.h * 0.16, 0.3)); }
    if (opt.crack) {
      const c = P();
      c.moveTo(cx - e.w * 0.42, cy - 2);
      [[-0.25, -6], [-0.1, 1], [0.05, -5], [0.2, 2], [0.32, -4], [0.44, 0]].forEach(([fx, fy]) => c.lineTo(cx + e.w * fx, cy + fy));
      ctx.lineWidth = lw(ctx, S, 1); ctx.strokeStyle = '#3a2a1c'; ctx.lineJoin = 'miter'; ctx.stroke(c);
    }
    ctx.restore();
  };
  /** A hatching egg with the baby peeking out, in a 60×70 box. */
  ART.drawHatching = function (ctx, S, sp, dino) {
    const e = ART.EGGS[sp], cx = 30, cy = 66 - e.h * 0.5;
    const s = 0.5, k = 1;
    if (dino) { ctx.save(); ctx.translate(cx - 66 * s, 66 - G * s - 17); ctx.scale(s, s); ART.drawDino(ctx, S, dino, k); ctx.restore(); }
    const cutY = cy - e.h * 0.02;
    const shell = P(); const y0 = cy + e.h * 0.08;
    shell.moveTo(cx - e.w / 2, cutY);
    const zig = [[-0.36, -5], [-0.22, 0], [-0.08, -5], [0.06, 0], [0.2, -5], [0.34, 0], [0.5, -3]];
    zig.forEach(([fx, fy]) => shell.lineTo(cx + e.w * fx, cutY + fy));
    shell.ellipse(cx, y0, e.w / 2, e.h * 0.42, 0, -0.15, Math.PI + 0.15);
    shell.closePath();
    F(ctx, S, shell, e.base, 1);
    shadeArea(ctx, S, shell, cutY, 66, 1);
    const cap = P(); cap.ellipse(50, 62, 9, 5, 0.5, Math.PI, TAU); cap.closePath();
    F(ctx, S, cap, e.base, 1);
  };

  /* ---------------- plants ---------------- */
  function frondShape(bx, by, ang, len, droop, wid, zig = true) {
    const left = [], right = [], steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = bx + Math.cos(ang) * len * t, y = by + Math.sin(ang) * len * t + droop * t * t;
      const tx = Math.cos(ang), ty = Math.sin(ang) + 2 * droop * t / len;
      const tl = Math.hypot(tx, ty), nx = -ty / tl, ny = tx / tl;
      const w = wid * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)) * (zig && i % 2 ? 0.55 : 1);
      left.push([x + nx * w, y + ny * w]); right.unshift([x - nx * w, y - ny * w]);
    }
    return poly(left.concat(right));
  }
  function spine(bx, by, ang, len, droop) {
    const p = P(); p.moveTo(bx, by);
    const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len + droop;
    p.quadraticCurveTo(bx + Math.cos(ang) * len * 0.5, by + Math.sin(ang) * len * 0.5, ex, ey);
    return p;
  }

  /** Horsetail (Equisetum), 60×100 box, ground y=96. g: 0 sprout, 1 growing, 2 mature */
  ART.horsetail = function (ctx, S, g = 2) {
    const n = [3, 5, 7][g], hgt = [18, 48, 80][g], r = rng(11 + g);
    const green = '#6f9b3c', node = '#2f4a1e';
    for (let i = 0; i < n; i++) {
      const x = 30 + (i - (n - 1) / 2) * 6.5 + (r() - 0.5) * 3, h = hgt * (0.72 + r() * 0.28), sw = (r() - 0.5) * 7;
      const st = P(); st.moveTo(x, 96); st.quadraticCurveTo(x + sw * 0.4, 96 - h / 2, x + sw, 96 - h);
      Ln(ctx, S, st, green, 2.4);
      for (let y = 9; y < h - 4; y += 8) {
        const t = y / h, nx = x + sw * t * t, ny = 96 - y;
        const bl = (g ? 8 : 4) * (1 - t * 0.6);
        if (g > 0) {
          const br = P();
          [-1, 1].forEach((sd) => { br.moveTo(nx, ny); br.quadraticCurveTo(nx + sd * bl * 0.6, ny - 1, nx + sd * bl, ny + bl * 0.55); });
          ctx.lineCap = 'round'; ctx.lineWidth = lw(ctx, S, 0.9); ctx.strokeStyle = S.c(shade(green, 0.1)); ctx.stroke(br);
        }
        ctx.fillStyle = S.c(node); ctx.fill(ell(nx, ny, 1.6, 0.8));
      }
      if (g === 2 && i % 2 === 0) F(ctx, S, ell(x + sw, 96 - h - 3, 2.3, 5), '#8a6a3c', 0.6);
    }
  };

  /** Tree fern, 100×110 box, ground y=106 */
  ART.treeFern = function (ctx, S, g = 2) {
    const green = '#5e9a3c', trunkC = '#6b4a2f';
    if (g === 0) {
      [[42, 20, -0.3], [52, 26, 0.1], [61, 17, 0.4]].forEach(([x, h, lean]) => {
        const st = P(); st.moveTo(x, 106); st.quadraticCurveTo(x + lean * 6, 106 - h * 0.6, x + lean * 8, 106 - h);
        Ln(ctx, S, st, '#7aa344', 2.4);
        const c = P(); c.arc(x + lean * 8 + 3, 106 - h, 3.4, Math.PI, Math.PI * 2.7);
        Ln(ctx, S, c, '#8b7a3c', 2.2);
      });
      return;
    }
    const th = g === 1 ? 14 : 50, tw = g === 1 ? 6 : 8.5, top = 106 - th;
    const trunk = poly([[50 - tw, 106], [50 + tw, 106], [50 + tw * 0.75, top], [50 - tw * 0.75, top]]);
    F(ctx, S, trunk, trunkC);
    ctx.save(); ctx.clip(trunk); ctx.fillStyle = S.c(shade(trunkC, -0.3));
    for (let y = top + 4; y < 106; y += 6) for (let x = 50 - tw; x < 50 + tw; x += 5) ctx.fill(poly([[x + ((y / 6) % 2) * 2.5, y], [x + 2 + ((y / 6) % 2) * 2.5, y - 2], [x + 4 + ((y / 6) % 2) * 2.5, y]]));
    ctx.restore();
    const n = g === 1 ? 5 : 8, len = g === 1 ? 30 : 46;
    const angs = [];
    for (let i = 0; i < n; i++) angs.push(Math.PI + (i / (n - 1)) * Math.PI);
    angs.sort((a, b) => Math.abs(b - 1.5 * Math.PI) - Math.abs(a - 1.5 * Math.PI));
    angs.forEach((a, i) => {
      const up = Math.abs(a - 1.5 * Math.PI) < 0.5;
      const f = frondShape(50, top + 2, a, len * (up ? 0.8 : 1), len * 0.55, len * 0.15);
      F(ctx, S, f, i % 2 ? green : shade(green, -0.12), 0.6);
      ctx.lineWidth = lw(ctx, S, 0.7); ctx.strokeStyle = S.c(shade(green, -0.35)); ctx.stroke(spine(50, top + 2, a, len * (up ? 0.8 : 1), len * 0.55 * 0.5));
    });
  };

  /** Cycad, 100×100 box, ground y=96 */
  ART.cycad = function (ctx, S, g = 2) {
    const green = '#3f7a3a', trunkC = '#7a5a3a';
    let top;
    if (g === 0) { F(ctx, S, ell(50, 92, 6, 5), trunkC); top = 88; }
    else if (g === 1) { F(ctx, S, ell(50, 88, 10, 9), trunkC); top = 80; }
    else {
      const t = smooth([[38, 96], [62, 96], [60, 70], [56, 60], [44, 60], [40, 70]]);
      F(ctx, S, t, trunkC);
      ctx.save(); ctx.clip(t); ctx.strokeStyle = S.c(shade(trunkC, -0.35)); ctx.lineWidth = lw(ctx, S, 0.8);
      ctx.beginPath(); for (let i = -60; i < 60; i += 5) { ctx.moveTo(30 + i, 100); ctx.lineTo(70 + i, 55); ctx.moveTo(70 - i, 100); ctx.lineTo(30 - i, 55); } ctx.stroke();
      ctx.restore(); top = 62;
    }
    const n = [3, 6, 10][g], len = [14, 28, 40][g];
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 1.08 + (i / (n - 1)) * Math.PI * 0.84;
      const f = frondShape(50, top, a, len, len * 0.25, len * 0.12);
      F(ctx, S, f, i % 2 ? green : shade(green, 0.12), 0.6);
    }
    if (g === 2) {
      const c = ell(50, top - 6, 7, 10);
      F(ctx, S, c, '#d9a441');
      ctx.save(); ctx.clip(c); ctx.strokeStyle = S.c('#8a5a1a'); ctx.lineWidth = lw(ctx, S, 0.7);
      ctx.beginPath(); for (let i = -20; i < 20; i += 3.5) { ctx.moveTo(40 + i, top + 6); ctx.lineTo(60 + i, top - 18); ctx.moveTo(60 - i, top + 6); ctx.lineTo(40 - i, top - 18); } ctx.stroke();
      ctx.restore();
    }
  };

  function fanLeaf(x, y, ang, r) {
    const p = P(); p.moveTo(x, y);
    const pt = (a, rr) => [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
    p.lineTo(...pt(ang - 0.8, r));
    for (let a = ang - 0.8; a <= ang - 0.08; a += 0.12) p.lineTo(...pt(a, r));
    p.lineTo(...pt(ang, r * 0.62));
    for (let a = ang + 0.08; a <= ang + 0.8; a += 0.12) p.lineTo(...pt(a, r));
    p.closePath();
    return p;
  }
  /** Ginkgo, 100×120 box, ground y=116 */
  ART.ginkgo = function (ctx, S, g = 2) {
    const leafC = '#86b84a', trunkC = '#6a5038', seed = '#e8b33a';
    const leaves = (x, y, n, r, spread = TAU) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / n - 0.5) * spread;
        const lx = x + Math.cos(a) * r * 0.9, ly = y + Math.sin(a) * r * 0.9;
        F(ctx, S, fanLeaf(lx, ly, a, r), i % 2 ? leafC : shade(leafC, -0.12), 0.5);
      }
    };
    if (g === 0) {
      const st = P(); st.moveTo(50, 116); st.lineTo(50, 100); Ln(ctx, S, st, '#7a8a3a', 1.6);
      leaves(50, 100, 3, 6, 2.4);
      return;
    }
    if (g === 1) {
      const st = P(); st.moveTo(50, 116); st.lineTo(50, 74); st.moveTo(50, 92); st.lineTo(40, 84); st.moveTo(50, 86); st.lineTo(60, 78);
      Ln(ctx, S, st, trunkC, 2.2);
      leaves(50, 74, 5, 6, 3); leaves(40, 84, 3, 5, 2.4); leaves(60, 78, 3, 5, 2.4);
      return;
    }
    const tr = poly([[46, 116], [54, 116], [52, 60], [48, 60]]);
    F(ctx, S, tr, trunkC);
    const br = P();
    [[50, 80, 26, 58], [50, 72, 76, 50], [50, 64, 34, 36], [50, 62, 66, 30]].forEach(([a, b, c2, d2]) => { br.moveTo(a, b); br.lineTo(c2, d2); });
    Ln(ctx, S, br, trunkC, 2.4);
    [[26, 56], [76, 48], [34, 34], [66, 28], [50, 24], [50, 46]].forEach(([x, y]) => leaves(x, y, 7, 8));
    [[30, 64], [72, 58], [58, 38], [40, 44]].forEach(([x, y]) => {
      const s = P(); s.moveTo(x, y - 4); s.lineTo(x, y); Ln(ctx, S, s, '#6a7a2a', 0.8);
      F(ctx, S, ell(x - 1.5, y + 2, 2.6, 2.6), seed, 0.5); F(ctx, S, ell(x + 2, y + 1.5, 2.4, 2.4), seed, 0.5);
    });
  };

  /** Monkey puzzle tree (Araucaria), 100×200 box, ground y=196 */
  ART.monkeyPuzzle = function (ctx, S) {
    const trunkC = '#6b5a4a', green = '#2f5a35';
    F(ctx, S, poly([[46, 196], [54, 196], [52, 52], [48, 52]]), trunkC);
    const tiers = [[60, 40], [76, 46], [92, 42], [106, 34]];
    tiers.forEach(([y, w], ti) => {
      [-1, 1].forEach((sd) => {
        const b = P(); b.moveTo(50, y); b.quadraticCurveTo(50 + sd * w * 0.6, y - 12, 50 + sd * w, y + 10);
        Ln(ctx, S, b, ti % 2 ? green : shade(green, 0.1), 5);
        ctx.strokeStyle = S.c(shade(green, 0.25)); ctx.lineWidth = lw(ctx, S, 0.8);
        ctx.beginPath();
        for (let t = 0.15; t < 1; t += 0.09) {
          const x = 50 + sd * w * t, yy = y - 12 * Math.sin(Math.PI * t) * 0.9 + 22 * t * t - 6 * t;
          ctx.moveTo(x, yy - 3); ctx.lineTo(x + sd * 2, yy + 3);
        }
        ctx.stroke();
      });
    });
    F(ctx, S, smooth([[38, 56], [44, 40], [50, 34], [56, 40], [62, 56], [50, 60]]), green, 0.6);
  };

  /** Magnolia shrub, 100×70 box, ground y=66 */
  ART.magnolia = function (ctx, S) {
    const r = rng(5);
    [[30, 44, 22, 20], [56, 36, 26, 26], [76, 46, 20, 18], [50, 52, 30, 16]].forEach(([x, y, rx, ry], i) => F(ctx, S, ell(x, y, rx, ry), i % 2 ? '#3e6e3a' : '#4b7d40', 0.6));
    for (let i = 0; i < 7; i++) {
      const x = 22 + r() * 58, y = 22 + r() * 34;
      [-0.6, 0, 0.6].forEach((a) => F(ctx, S, ell(x + Math.sin(a) * 3, y - 2, 2.6, 4.5, a), '#f8e7ee', 0.4));
      ctx.fillStyle = S.c('#d483a3'); ctx.fill(ell(x, y + 1, 2.4, 1.4));
    }
  };

  /** Low ground fern clump, 80×50 box, ground y=48 */
  ART.groundFern = function (ctx, S) {
    [Math.PI * 1.1, Math.PI * 1.3, Math.PI * 1.5, Math.PI * 1.7, Math.PI * 1.9].forEach((a, i) => {
      F(ctx, S, frondShape(40, 48, a, 32, 14, 5), i % 2 ? '#5e9a3c' : '#4c8a32', 0.5);
    });
  };

  /* ---------------- items (40×40 icons) ---------------- */
  const ICONS = {
    amber(ctx, S) {
      const p = smooth([[20, 4], [31, 15], [30, 28], [20, 36], [10, 28], [9, 15]]);
      F(ctx, S, p, '#f0a12a', 1.2);
      ctx.save(); ctx.clip(p);
      ctx.fillStyle = S.c('#ffd27a'); ctx.fill(smooth([[20, 8], [27, 16], [21, 22], [13, 16]]));
      ctx.fillStyle = S.c('#6b3a12'); ctx.fill(ell(22, 26, 2.6, 1.6, 0.4)); ctx.fill(ell(19.5, 25, 1.2, 0.8));
      ctx.restore();
      shadeArea(ctx, S, p, 4, 36, 1);
    },
    horsetail(ctx, S) { ctx.save(); ctx.translate(5, -2); ctx.scale(0.5, 0.42); ART.horsetail(ctx, S, 2); ctx.restore(); },
    fern(ctx, S) {
      F(ctx, S, frondShape(8, 36, -0.85, 34, 4, 7), '#5e9a3c', 0.8);
      ctx.lineWidth = lw(ctx, S, 0.9); ctx.strokeStyle = S.c('#2f5a22'); ctx.stroke(spine(8, 36, -0.85, 34, 2));
    },
    ginkgo(ctx, S) {
      F(ctx, S, fanLeaf(14, 30, -1.9, 16), '#86b84a', 0.8);
      F(ctx, S, ell(25, 28, 6, 6), '#e8b33a', 0.8); F(ctx, S, ell(31, 23, 5.4, 5.4), '#f0c04a', 0.8);
    },
    fish(ctx, S) {
      F(ctx, S, poly([[6, 12], [13, 20], [6, 28]]), '#7d98ad', 0.8);
      const b = ell(22, 20, 13, 7.5); F(ctx, S, b, '#9fb7c9', 0.8);
      shadeArea(ctx, S, b, 12, 28, 1);
      eye(ctx, S, 29, 18, 2, '#222');
    },
    meat(ctx, S) {
      const bone = limb(8, 32, 18, 22, 2.6, 2.6);
      F(ctx, S, bone, '#f1e6cc', 0.8);
      F(ctx, S, ell(7, 34, 2.8, 2.8), '#f1e6cc', 0.8); F(ctx, S, ell(5, 30, 2.8, 2.8), '#f1e6cc', 0.8);
      const m = smooth([[16, 22], [20, 9], [32, 6], [36, 16], [28, 27]]);
      F(ctx, S, m, '#b5553a', 0.8); shadeArea(ctx, S, m, 6, 28, 1);
    },
    cycadcone(ctx, S) {
      const c = ell(20, 22, 10, 14); F(ctx, S, c, '#d9a441', 0.8);
      ctx.save(); ctx.clip(c); ctx.strokeStyle = S.c('#8a5a1a'); ctx.lineWidth = lw(ctx, S, 0.8);
      ctx.beginPath(); for (let i = -30; i < 30; i += 4.5) { ctx.moveTo(8 + i, 40); ctx.lineTo(32 + i, 6); ctx.moveTo(32 - i, 40); ctx.lineTo(8 - i, 6); } ctx.stroke(); ctx.restore();
    },
    tonic(ctx, S) {
      F(ctx, S, poly([[16, 4], [24, 4], [24, 10], [16, 10]]), '#a0703a', 0.8);
      const b = smooth([[15, 10], [25, 10], [31, 22], [30, 35], [10, 35], [9, 22]]);
      F(ctx, S, b, '#d8eef0', 0.8);
      ctx.save(); ctx.clip(b); ctx.fillStyle = S.c('#5bb56a'); ctx.fillRect(0, 22, 40, 20); ctx.restore();
    },
    dung(ctx, S) {
      [[20, 32, 13, 5], [20, 25, 10, 4.5], [20, 19, 7, 4], [21, 14, 3.5, 3]].forEach(([x, y, rx, ry]) => F(ctx, S, ell(x, y, rx, ry), '#7a5230', 0.8));
    },
    feather(ctx, S) {
      F(ctx, S, smooth([[8, 34], [14, 18], [26, 6], [32, 8], [26, 20], [14, 32]]), '#3e6fb0', 0.8);
      const r = P(); r.moveTo(6, 36); r.quadraticCurveTo(18, 22, 30, 8);
      ctx.lineWidth = lw(ctx, S, 0.9); ctx.strokeStyle = S.c('#e8e0c8'); ctx.stroke(r);
    },
    heart(ctx, S) { F(ctx, S, heart(20, 20, 13), '#ff5f7e', 1); },
  };
  ART.icon = (ctx, S, name) => ICONS[name](ctx, S);
  ART.ICONS = Object.keys(ICONS);
  /** Seed packet with a little plant picture. */
  ART.packet = function (ctx, S, plant) {
    const p = poly([[8, 4], [32, 4], [33, 37], [7, 37]]);
    F(ctx, S, p, '#e9d7a8', 1);
    F(ctx, S, poly([[8, 4], [32, 4], [32, 9], [8, 9]]), '#c96a3a', 0.6);
    ctx.save(); ctx.translate(20, 22); ctx.scale(0.26, 0.26);
    const f = { horsetail: [ART.horsetail, 60, 96], fern: [ART.treeFern, 100, 106], cycad: [ART.cycad, 100, 96], ginkgo: [ART.ginkgo, 100, 116] }[plant];
    ctx.translate(-f[1] / 2, -f[2] + 46); f[0](ctx, S, 2); ctx.restore();
  };

  /* ---------------- scenes ---------------- */
  ART.DINOS = {
    clover: { sp: 'triceratops', base: '#7f9c58', pc: '#566f3a', accent: '#d9603b', pattern: 'stripes', seed: 3 },
    honk: { sp: 'parasaurolophus', base: '#5f86b0', pc: '#e4ecf5', accent: '#e2683c', pattern: 'spots', seed: 9 },
    ziggy: { sp: 'dilophosaurus', base: '#d79a3e', pc: '#8a5530', accent: '#d8443a', pattern: 'stripes', seed: 4 },
    biscuit: { sp: 'oviraptor', base: '#e2c08a', pc: '#3e6fb0', accent: '#e05a4f', pattern: 'saddle', seed: 5 },
    marlin: { sp: 'spinosaurus', base: '#4f8f8a', pc: '#2f5f5b', accent: '#e8a33a', pattern: 'spots', seed: 12 },
    pip: { sp: 'spinosaurus', base: '#6aa39d', pc: '#3c706b', accent: '#f0b04a', pattern: 'spots', seed: 2 },
  };

  function sky(ctx, S, w, h, top = '#73bde8', bot = '#d4f0f7') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, S.c(top)); g.addColorStop(1, S.c(bot));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function cloud(ctx, S, x, y, s) {
    const c = union([ell(x, y, 16 * s, 8 * s), ell(x + 12 * s, y - 5 * s, 12 * s, 9 * s), ell(x - 12 * s, y + 1 * s, 10 * s, 6 * s), ell(x + 24 * s, y + 1 * s, 10 * s, 6 * s)]);
    ctx.fillStyle = S.c('#ffffff'); ctx.fill(c);
    if (S.inkOver) { ctx.lineWidth = S.ow * 0.6; ctx.strokeStyle = 'rgba(74,51,34,.35)'; ctx.stroke(c); }
  }
  function fence(ctx, S, y, w) {
    const wood = '#9a6b3f';
    for (let x = 6; x < w; x += 44) F(ctx, S, poly([[x, y - 22], [x + 6, y - 24], [x + 6, y + 6], [x, y + 6]]), wood, 0.6);
    F(ctx, S, poly([[0, y - 16], [w, y - 16], [w, y - 12], [0, y - 12]]), shade(wood, 0.08), 0.6);
    F(ctx, S, poly([[0, y - 5], [w, y - 5], [w, y - 1], [0, y - 1]]), shade(wood, 0.08), 0.6);
  }
  function grassTufts(ctx, S, y0, y1, n, seed, w = 480) {
    const r = rng(seed); ctx.strokeStyle = S.c('#4f8a2e'); ctx.lineWidth = lw(ctx, S, 0.9); ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = y0 + r() * (y1 - y0);
      ctx.moveTo(x - 2, y - 3); ctx.lineTo(x, y); ctx.lineTo(x + 2, y - 4); ctx.moveTo(x, y); ctx.lineTo(x + 0.5, y - 5);
    }
    ctx.stroke();
  }
  function dung(ctx, S, x, y) { ART.sprite(ctx, S, x - 6, y - 11, 0.3, 40, 40, ICONS.dung); }

  ART.ranchScene = function (ctx, S, o = {}) {
    const W = 480;
    sky(ctx, S, W, 160);
    ctx.fillStyle = S.c('#fff4b8'); ctx.fill(ell(410, 36, 15, 15));
    cloud(ctx, S, 90, 40, 1); cloud(ctx, S, 270, 26, 0.8);
    F(ctx, S, poly([[0, 125], [40, 94], [80, 108], [130, 82], [180, 104], [230, 90], [280, 112], [480, 112], [480, 150], [0, 150]]), '#9db3c8', 0.4);
    F(ctx, S, poly([[300, 124], [352, 66], [370, 66], [420, 124]]), '#8a7f8f', 0.5);
    ctx.fillStyle = S.c('#c9c3cc'); [[361, 54, 7], [368, 42, 9], [362, 28, 10]].forEach(([x, y, r]) => ctx.fill(ell(x, y, r, r * 0.8)));
    F(ctx, S, smooth([[-20, 140], [60, 112], [160, 124], [260, 108], [360, 122], [500, 110], [500, 170], [-20, 170]]), '#86b85c', 0.4);
    ART.sprite(ctx, S, 10, 0, 0.78, 100, 200, ART.monkeyPuzzle);
    ART.sprite(ctx, S, 400, 4, 0.74, 100, 200, ART.monkeyPuzzle);
    ART.sprite(ctx, S, 78, 70, 0.75, 100, 110, (c, s) => ART.treeFern(c, s, 2));
    ART.sprite(ctx, S, 330, 74, 0.7, 100, 110, (c, s) => ART.treeFern(c, s, 2));
    const g = ctx.createLinearGradient(0, 150, 0, 270);
    g.addColorStop(0, S.c('#9ccd5e')); g.addColorStop(1, S.c('#6ea83f'));
    ctx.fillStyle = g; ctx.fillRect(0, 150, W, 120);
    ART.sprite(ctx, S, 196, 104, 0.62, 100, 70, ART.magnolia);
    fence(ctx, S, 156, W);
    // pond
    const pond = ell(400, 200, 74, 22);
    F(ctx, S, ell(400, 202, 78, 25), '#5f7d43', 0.4);
    F(ctx, S, pond, '#4f9fd1', 0.4);
    ctx.save(); ctx.clip(pond); ctx.strokeStyle = S.c('#bfe6f7'); ctx.lineWidth = lw(ctx, S, 1);
    ctx.beginPath(); [[360, 194, 16], [410, 204, 22], [430, 190, 12]].forEach(([x, y, l2]) => { ctx.moveTo(x, y); ctx.lineTo(x + l2, y); }); ctx.stroke(); ctx.restore();
    // trough
    F(ctx, S, poly([[40, 196], [96, 196], [90, 214], [46, 214]]), '#8a5a32', 0.6);
    F(ctx, S, poly([[42, 196], [94, 196], [92, 200], [44, 200]]), '#5aa7d6', 0.4);
    grassTufts(ctx, S, 168, 268, 70, 21);
    ART.sprite(ctx, S, 452, 150, 0.5, 60, 100, (c, s) => ART.horsetail(c, s, 2));
    dung(ctx, S, 108, 250);
    if (o.bare) { // the caller places its own dinosaurs
      ART.sprite(ctx, S, -6, 236, 0.7, 80, 50, ART.groundFern);
      ART.sprite(ctx, S, 432, 240, 0.7, 80, 50, ART.groundFern);
      return;
    }
    // dinosaurs, back to front
    const D = ART.DINOS;
    ART.placeDino(ctx, S, D.marlin, 'adult', 402, 206, 1, true);
    ctx.save(); ctx.globalAlpha = 0.82; ctx.fillStyle = S.c('#4f9fd1');
    ctx.fill(ell(400, 207, 50, 8)); ctx.restore();
    ART.placeDino(ctx, S, D.honk, 'adult', 268, 214, 1, true);
    ART.placeDino(ctx, S, D.clover, 'adult', 150, 238, 1, false);
    ART.placeDino(ctx, S, D.ziggy, 'juvenile', 352, 252, 1, true);
    // selected hatchling with a marker ring and hearts
    ctx.save(); ctx.strokeStyle = S.c('#ffd23f'); ctx.lineWidth = lw(ctx, S, 1.6); ctx.setLineDash(S.pix ? [] : [4, 3]);
    ctx.stroke(ell(232, 259, 20, 5)); ctx.restore();
    ART.placeDino(ctx, S, D.biscuit, 'hatchling', 232, 259, 1.5, false);
    ART.sprite(ctx, S, 244, 196, 0.3, 40, 40, ICONS.heart);
    ART.sprite(ctx, S, 258, 186, 0.22, 40, 40, ICONS.heart);
    ART.sprite(ctx, S, -6, 236, 0.7, 80, 50, ART.groundFern);
    ART.sprite(ctx, S, 432, 240, 0.7, 80, 50, ART.groundFern);
  };

  ART.gardenScene = function (ctx, S) {
    const W = 480;
    sky(ctx, S, W, 120, '#86c9ec', '#e2f4f6');
    cloud(ctx, S, 330, 30, 0.9);
    F(ctx, S, smooth([[-20, 110], [100, 92], [220, 104], [340, 90], [500, 100], [500, 140], [-20, 140]]), '#8fbd62', 0.4);
    ART.sprite(ctx, S, -6, 6, 1.0, 100, 120, (c, s) => ART.ginkgo(c, s, 2));
    ART.sprite(ctx, S, 404, -18, 0.7, 100, 200, ART.monkeyPuzzle);
    const g = ctx.createLinearGradient(0, 118, 0, 270);
    g.addColorStop(0, S.c('#a6cf68')); g.addColorStop(1, S.c('#7fb04a'));
    ctx.fillStyle = g; ctx.fillRect(0, 118, W, 152);
    fence(ctx, S, 126, W);
    F(ctx, S, poly([[214, 270], [266, 270], [250, 128], [230, 128]]), '#d8c39a', 0.4);
    grassTufts(ctx, S, 136, 268, 60, 33);
    const beds = [
      [[92, 168], 'horsetail', 2], [[180, 168], 'fern', 1], [[322, 168], 'cycad', 0],
      [[80, 238], 'ginkgo', 2], [[180, 238], null, 0], [[330, 238], 'horsetail', 0],
    ];
    beds.forEach(([[x, y], plant, st], i) => {
      const back = i < 3, w = back ? 70 : 84;
      const bed = smooth([[x - w / 2, y], [x - w / 2 + 6, y - 12], [x + w / 2 - 6, y - 12], [x + w / 2, y], [x + w / 2 - 4, y + 6], [x - w / 2 + 4, y + 6]]);
      F(ctx, S, bed, '#6b4a2f', 0.5);
      ctx.save(); ctx.clip(bed); ctx.strokeStyle = S.c('#4c321e'); ctx.lineWidth = lw(ctx, S, 1);
      ctx.beginPath(); for (let k = -3; k <= 3; k++) { ctx.moveTo(x + k * w * 0.13, y - 12); ctx.lineTo(x + k * w * 0.16, y + 6); } ctx.stroke(); ctx.restore();
      const sc = plant === 'ginkgo' ? 0.56 : back ? 0.62 : 0.72;
      if (plant === 'horsetail') ART.sprite(ctx, S, x - 30 * sc, y + 1 - 96 * sc, sc, 60, 100, (c, s) => ART.horsetail(c, s, st));
      if (plant === 'fern') ART.sprite(ctx, S, x - 50 * sc, y + 1 - 106 * sc, sc, 100, 110, (c, s) => ART.treeFern(c, s, st));
      if (plant === 'cycad') ART.sprite(ctx, S, x - 50 * sc, y + 1 - 96 * sc, sc, 100, 100, (c, s) => ART.cycad(c, s, st));
      if (plant === 'ginkgo') ART.sprite(ctx, S, x - 50 * sc, y + 2 - 116 * sc, sc, 100, 120, (c, s) => ART.ginkgo(c, s, st));
      if (i === 5) { ctx.fillStyle = S.c('#3a2414'); [[-8, 0], [6, 2], [12, -2], [-14, 3]].forEach(([dx, dy]) => ctx.fill(ell(x + dx, y + dy - 2, 1.6, 1.1))); }
      if (!plant) {
        F(ctx, S, poly([[x + 22, y - 2], [x + 25, y - 2], [x + 25, y - 26], [x + 22, y - 26]]), '#8a6a3c', 0.5);
        F(ctx, S, poly([[x + 12, y - 36], [x + 36, y - 36], [x + 36, y - 24], [x + 12, y - 24]]), '#c9a46a', 0.5);
      }
    });
    // watering can
    const can = poly([[404, 252], [436, 252], [432, 228], [408, 228]]);
    F(ctx, S, can, '#6f8fa6', 0.6);
    const spout = P(); spout.moveTo(434, 240); spout.lineTo(452, 226); Ln(ctx, S, spout, '#6f8fa6', 3);
    const handle = P(); handle.arc(420, 228, 9, Math.PI, TAU); Ln(ctx, S, handle, '#5a7890', 2);
    ART.sprite(ctx, S, 432, 236, 0.6, 80, 50, ART.groundFern);
  };

  /** Hatchery stall: heat lamp, nest and egg in a 120×110 box. */
  ART.incubator = function (ctx, S, o) {
    const wall = S.id === 'retro' ? '#7a4a22' : '#a87448';
    ctx.fillStyle = S.c(wall); ctx.fillRect(0, 0, 120, 110);
    ctx.strokeStyle = S.c(shade(wall, S.id === 'retro' ? -0.6 : -0.25)); ctx.lineWidth = lw(ctx, S, 0.8);
    ctx.beginPath(); for (let x = 15; x < 120; x += 15) { ctx.moveTo(x, 0); ctx.lineTo(x, 92); } ctx.stroke();
    ctx.fillStyle = S.c('#d9b45a'); ctx.fillRect(0, 90, 120, 20);
    ctx.strokeStyle = S.c('#b8923e'); ctx.beginPath(); const r = rng(8);
    for (let i = 0; i < 40; i++) { const x = r() * 120, y = 92 + r() * 16; ctx.moveTo(x, y); ctx.lineTo(x + 5 - r() * 10, y + 2); } ctx.stroke();
    const w = o.warmth / 100;
    const glow = ctx.createRadialGradient(60, 34, 2, 60, 50, 62);
    glow.addColorStop(0, `rgba(255,190,80,${(S.id === 'retro' ? 0.22 : S.pix ? 0.45 : 0.75) * w})`); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 120, 110);
    const cord = P(); cord.moveTo(60, 0); cord.lineTo(60, 16); Ln(ctx, S, cord, '#333333', 1);
    F(ctx, S, poly([[46, 28], [74, 28], [67, 16], [53, 16]]), '#5b6b73', 0.6);
    F(ctx, S, ell(60, 29, 7, 3.6), w > 0.3 ? '#fff2b0' : '#9a9a8a', 0.5);
    F(ctx, S, ell(60, 95, 36, 11), '#8a6236', 0.6);
    ctx.fillStyle = S.c('#5e4024'); ctx.fill(ell(60, 91, 27, 6));
    ctx.save(); ctx.translate(30, 26);
    if (o.hatching) ART.drawHatching(ctx, S, o.sp, o.dino);
    else ART.drawEgg(ctx, S, o.sp, { tilt: o.tilt || 0, crack: o.crack });
    ctx.restore();
    ctx.strokeStyle = S.c('#c9a05a'); ctx.lineWidth = lw(ctx, S, 1); ctx.beginPath();
    for (let a = 0.1; a < Math.PI - 0.1; a += 0.22) { const x = 60 + Math.cos(a) * 34, y = 95 + Math.sin(a) * 9; ctx.moveTo(x - 4, y - 2); ctx.lineTo(x + 4, y + 1); }
    ctx.stroke();
    if (o.warmth < 30 && !o.hatching) {
      ctx.strokeStyle = S.c('#bfe9ff'); ctx.lineWidth = lw(ctx, S, 1.2);
      [[34, 54], [88, 48]].forEach(([x, y]) => { ctx.beginPath(); for (let a = 0; a < Math.PI; a += Math.PI / 3) { ctx.moveTo(x - Math.cos(a) * 4, y - Math.sin(a) * 4); ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); } ctx.stroke(); });
    }
  };

  /** Egg resting on straw, 60×70 box. */
  ART.basketEgg = function (ctx, S, sp) {
    F(ctx, S, ell(30, 64, 24, 6), '#c9a05a', 0.6);
    ART.drawEgg(ctx, S, sp);
    ctx.strokeStyle = S.c('#a07a3a'); ctx.lineWidth = lw(ctx, S, 0.9); ctx.beginPath();
    [[10, 64], [18, 67], [40, 66], [48, 63]].forEach(([x, y]) => { ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y - 2); }); ctx.stroke();
  };

  /** Portrait: the selected dinosaur on a style backdrop, 140×110 box. */
  ART.portrait = function (ctx, S, key, stage, opts = {}) {
    if (S.id === 'retro') { ctx.fillStyle = '#0000aa'; ctx.fillRect(0, 0, 140, 110); ctx.fillStyle = '#00aa00'; ctx.fillRect(0, 86, 140, 24); }
    if (S.id === 'handheld') {
      ctx.fillStyle = '#9ee2f5'; ctx.fillRect(0, 0, 140, 110);
      ctx.fillStyle = '#8ccf4f'; ctx.fillRect(0, 84, 140, 26);
      ctx.fillStyle = '#4f9a3a'; for (let x = 0; x < 140; x += 12) ctx.fillRect(x + ((x / 12) % 2) * 6, 88, 6, 4);
    }
    if (S.id === 'petsite') {
      const g = ctx.createRadialGradient(70, 50, 8, 70, 55, 80);
      g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#8fd3f2');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 140, 110);
      ctx.fillStyle = '#8bd05a'; ctx.fill(ell(70, 104, 80, 18));
    }
    if (S.id === 'field') { ctx.fillStyle = 'rgba(74,51,34,.18)'; ctx.fill(ell(70, 96, 46, 5)); }
    if (opts.bare) return;
    const d = ART.DINOS[key], st = ART.STAGE[stage];
    const s = opts.scale || 1.05;
    ART.sprite(ctx, S, 70 - 62 * s + (opts.dx || 0), 96 - G * s, s, 120, 100, (c, s2) => ART.drawDino(c, s2, d, st.k));
  };

  /** Field-guide botanical plate. */
  ART.botanical = function (ctx, S, plant) {
    ctx.save(); ctx.translate(0, 0);
    if (plant === 'horsetail') { ctx.scale(1.6, 1.6); ctx.translate(2, -4); ART.horsetail(ctx, S, 2); }
    ctx.restore();
  };
})();
