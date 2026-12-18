/* Theropod pixel sprite toolkit.
 *
 * Sprites are built at their final pixel size: nothing is drawn large and
 * shrunk. A sprite is a stack of anatomical parts. Each part is an outline
 * placed point by point in pixel coordinates, filled at the pixel grid, then
 * shaded one pixel at a time from a top-left light with a limited color ramp,
 * textured (scales, tubercles, feathers), and given colored outlines.
 * Hand-placed detail pixels (eyes, teeth, claws, folds) go on last.
 * The result is an indexed pixel grid that can be edited pixel by pixel. */
'use strict';
const zlib = require('zlib');
const fs = require('fs');

const LIGHT = norm([-0.55, -0.8, 0.75]);
function norm(v) { const l = Math.hypot(...v); return v.map((c) => c / l); }
function rng(seed) { let s = (seed * 2654435761) % 4294967296 || 1; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
function hash2(x, y, seed) { let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/** Catmull-Rom through points; returns a dense polyline. */
function curve(pts, closed = true, step = 0.2) {
  const out = [], n = pts.length;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = pts[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const k = Math.max(2, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** Scanline fill of a closed polyline at pixel centers. Sharp corners: prefix a point with '!' style by passing {sharp:true}. */
function fillMask(w, h, poly) {
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const cy = y + 0.5, xs = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if ((a[1] <= cy && b[1] > cy) || (b[1] <= cy && a[1] > cy)) xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x <= Math.min(w - 1, Math.floor(xs[i + 1] - 0.5)); x++) m[y * w + x] = 1;
    }
  }
  return m;
}
/** Mixed contour: points may be {s:[x,y]} for a sharp corner, otherwise smooth. */
function contour(pts) {
  // split into runs between sharp points, smooth each run
  const P = pts.map((p) => (Array.isArray(p) ? { p, s: false } : { p: p.s, s: true }));
  if (!P.some((q) => q.s)) return curve(P.map((q) => q.p), true);
  const start = P.findIndex((q) => q.s), n = P.length, out = [];
  let run = [P[start].p];
  for (let k = 1; k <= n; k++) {
    const q = P[(start + k) % n];
    run.push(q.p);
    if (q.s) { const c = run.length > 2 ? curve(run, false) : run; out.push(...c.slice(0, -1)); run = [q.p]; }
  }
  return out;
}

function distance(w, h, m) {
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = m[i] ? INF : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!m[i]) continue;
    d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!m[i]) continue;
    d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
  }
  return d;
}

/** y of a polyline at x (for belly lines), or null outside its span. */
function lineY(pts, x) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if ((x >= x0 && x <= x1) || (x >= x1 && x <= x0)) return x1 === x0 ? y0 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return null;
}

class Sprite {
  constructor(w, h, seed = 1) {
    Object.assign(this, { w, h, seed, mats: {}, parts: [] });
    this.col = new Array(w * h).fill(null);  // hex color
    this.pid = new Int16Array(w * h).fill(-1); // part index
    this.tone = new Int8Array(w * h);
    this.lockOutline = new Uint8Array(w * h);
  }
  mat(name, ramp) { this.mats[name] = ramp; return this; }

  /** Add an anatomical part. o: {pts, mat, thick, far, group, tex, belly, bands, lift, shift} */
  part(o) {
    const { w, h } = this, idx = this.parts.length;
    this.parts.push(o);
    const poly = contour(o.pts);
    const m = fillMask(w, h, poly);
    const d = distance(w, h, m);
    const T = o.thick || 6;
    const H = new Float32Array(w * h);
    let minY = h, maxY = 0;
    for (let i = 0; i < w * h; i++) if (m[i]) {
      const t = Math.min(d[i] / T, 1);
      H[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * T;
      const y = (i / w) | 0; minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const ramp = this.mats[o.mat], n = ramp.length;
    const bellyRamp = o.belly && this.mats[o.belly.mat];
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || !m[y * w + x] ? 0 : H[y * w + x]);
    const bandMasks = (o.bands || []).map((b) => ({ ...b, m: fillMask(w, h, contour(b.pts)) }));
    const tex = o.tex || {};
    const cell = tex.size || 4;
    // jittered feature points for scale textures
    const feat = (cx, cy) => [cx * cell + hash2(cx, cy, this.seed + idx) * cell, cy * cell + hash2(cy, cx, this.seed + idx * 7) * cell, hash2(cx + 99, cy, this.seed)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!m[i]) continue;
      const gx = at(x + 1, y) - at(x - 1, y), gy = at(x, y + 1) - at(x, y - 1);
      const nv = norm([-gx, -gy, 2.2]);
      let I = nv[0] * LIGHT[0] + nv[1] * LIGHT[1] + nv[2] * LIGHT[2];
      I += ((minY + maxY) / 2 - y) / Math.max(8, maxY - minY) * (o.vgrad ?? 0.35);
      I += o.lift || 0;
      if (o.far) I -= 0.32;
      // map light to tone (index 1..n-1; 0 is reserved for outlines)
      let f = (I - 0.25) / 0.75 * (n - 1.2) + 1;
      let tone = Math.floor(f);
      const fr = f - tone;
      if (tex.dither !== false && fr > 0.72 && ((x + y) & 1) === 0) tone++;
      // textures
      if (tex.type === 'scales' || tex.type === 'tubercles') {
        const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
        let d1 = 1e9, d2 = 1e9, best = null;
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
          const f2 = feat(cx + k, cy + j); const dd = Math.hypot(x + 0.5 - f2[0], y + 0.5 - f2[1]);
          if (dd < d1) { d2 = d1; d1 = dd; best = f2; } else if (dd < d2) d2 = dd;
        }
        const big = tex.type === 'tubercles' && best[2] > 0.8;
        const side = (x + 0.5 - best[0]) + (y + 0.5 - best[1]);
        if (d2 - d1 < (tex.edge || 0.9)) { if (side > 0) tone -= 1; else if (tex.type === 'tubercles' && I > 0.3) tone += 1; }
        else if (big && d1 < cell * 0.45) tone += side < -0.5 ? 1 : side > 1.2 ? -1 : 0;
      } else if (tex.type === 'feathers') {
        const a = tex.angle || 0, ca = Math.cos(a), sa = Math.sin(a);
        const u = x * ca + y * sa, v = -x * sa + y * ca;
        const row = Math.floor(v / (tex.row || 3));
        const ph = ((u + row * 2.5) % (tex.len || 5) + (tex.len || 5)) % (tex.len || 5);
        if (ph < 1) tone -= 1; else if (ph < 2 && I > 0.4) tone += 1;
      } else if (tex.type === 'wrinkles') {
        if (hash2(x >> 1, y, this.seed + idx) > 0.86 && ((x + y) % 3 === 0)) tone -= 1;
      }
      for (const b of bandMasks) if (b.m[i]) tone += b.shift ?? -1;
      tone = Math.max(1, Math.min(n - 1, tone));
      let col = ramp[tone];
      if (bellyRamp) {
        const by = lineY(o.belly.line, x + 0.5);
        if (by !== null && (y + 0.5 > by + (((x + y) & 1) && Math.abs(y + 0.5 - by) < 1 ? 1 : 0))) {
          const bt = Math.max(1, Math.min(bellyRamp.length - 1, Math.round((tone / (n - 1)) * (bellyRamp.length - 1))));
          col = bellyRamp[bt];
        }
      }
      for (const b of bandMasks) if (b.m[i] && b.mat) { const r = this.mats[b.mat]; col = r[Math.max(1, Math.min(r.length - 1, tone))]; }
      this.col[i] = col; this.pid[i] = idx; this.tone[i] = tone;
    }
    return this;
  }

  /** Outlines: internal lines where a part sits in front of another, then the silhouette. */
  outline() {
    const { w, h } = this;
    const out = this.col.slice();
    const g = (i) => this.parts[this.pid[i]]?.group;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (this.pid[i] < 0) continue;
      const P = this.parts[this.pid[i]], ramp = this.mats[P.mat];
      let edge = false, inner = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h || this.pid[Y * w + X] < 0) edge = true;
        else { const j = Y * w + X; if (this.pid[j] > this.pid[i] && (!P.group || g(j) !== P.group) && !this.parts[this.pid[j]].noLine) inner = true; }
      }
      if (edge && !P.noOutline) {
        const lit = this.tone[i] >= ramp.length - 2 && (y === 0 || this.pid[i - w] < 0 || x === 0 || this.pid[i - 1] < 0) && !(y + 1 < h && this.pid[i + w] < 0);
        out[i] = lit ? ramp[1] : ramp[0];
      } else if (inner) out[i] = ramp[Math.max(0, Math.min(1, this.tone[i] - 2))];
    }
    this.col = out;
    return this;
  }

  /** Hand-placed pixels. list: [[x,y],...] */
  px(list, color) { for (const [x, y] of list) if (x >= 0 && y >= 0 && x < this.w && y < this.h) { this.col[y * this.w + x] = color; if (this.pid[y * this.w + x] < 0) this.pid[y * this.w + x] = 999; } return this; }
  /** Pixel-perfect 1px line through points (Bresenham). */
  line(pts, color) {
    for (let k = 0; k + 1 < pts.length; k++) {
      let [x0, y0] = pts[k]; const [x1, y1] = pts[k + 1];
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) { this.px([[x0, y0]], color); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    }
    return this;
  }
  /** Shift a part's existing pixels darker/lighter along a hand-drawn line (skin folds). */
  fold(pts, mat, tone = 1) { const r = this.mats[mat]; return this.line(pts, r[tone]); }

  grid() {
    const pal = [], map = new Map();
    const rows = [];
    const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let y = 0; y < this.h; y++) {
      let r = '';
      for (let x = 0; x < this.w; x++) {
        const c = this.col[y * this.w + x];
        if (!c) { r += '.'; continue; }
        if (!map.has(c)) { map.set(c, pal.length); pal.push(c); }
        r += CH[map.get(c)];
      }
      rows.push(r);
    }
    return { w: this.w, h: this.h, palette: pal, rows };
  }
}

/* ---------- PNG output for previews ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, c]); }
function writePNG(path, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Render grids side by side at a scale onto a backdrop. */
function sheet(path, grids, scale = 3, bg = '#c8e6a0', gap = 8) {
  const W = grids.reduce((a, g) => a + g.w * scale + gap, gap), H = Math.max(...grids.map((g) => g.h)) * scale + gap * 2;
  const buf = Buffer.alloc(W * H * 4); const b = hexRGB(bg);
  for (let i = 0; i < W * H; i++) { const ck = (((i % W) >> 3) + ((i / W | 0) >> 3)) & 1; buf[i * 4] = b[0] - ck * 10; buf[i * 4 + 1] = b[1] - ck * 10; buf[i * 4 + 2] = b[2] - ck * 10; buf[i * 4 + 3] = 255; }
  let ox = gap;
  const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const g of grids) {
    const oy = H - gap - g.h * scale;
    g.rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === '.') return; const c = hexRGB(g.palette[CH.indexOf(ch)]);
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) { const p = ((oy + y * scale + sy) * W + ox + x * scale + sx) * 4; buf[p] = c[0]; buf[p + 1] = c[1]; buf[p + 2] = c[2]; }
    }));
    ox += g.w * scale + gap;
  }
  writePNG(path, W, H, buf);
}

/** Several rows of sprites in one PNG: rows is an array of grid arrays. */
function sheetRows(path, rows, scale = 2, bg = '#c8e6a0', gap = 8) {
  const rowW = (gs) => gs.reduce((a, g) => a + g.w * scale + gap, gap);
  const rowH = (gs) => Math.max(...gs.map((g) => g.h)) * scale + gap;
  const W = Math.max(...rows.map(rowW)), H = rows.reduce((a, gs) => a + rowH(gs), gap);
  const buf = Buffer.alloc(W * H * 4); const b = hexRGB(bg);
  for (let i = 0; i < W * H; i++) { const ck = (((i % W) >> 3) + ((i / W | 0) >> 3)) & 1; buf[i * 4] = b[0] - ck * 10; buf[i * 4 + 1] = b[1] - ck * 10; buf[i * 4 + 2] = b[2] - ck * 10; buf[i * 4 + 3] = 255; }
  const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let top = gap;
  for (const gs of rows) {
    const rh = rowH(gs) - gap; let ox = gap;
    for (const g of gs) {
      const oy = top + rh - g.h * scale;
      g.rows.forEach((r, y) => [...r].forEach((ch, x) => {
        if (ch === '.') return; const c = hexRGB(g.palette[CH.indexOf(ch)]);
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) { const p = ((oy + y * scale + sy) * W + ox + x * scale + sx) * 4; buf[p] = c[0]; buf[p + 1] = c[1]; buf[p + 2] = c[2]; }
      }));
      ox += g.w * scale + gap;
    }
    top += rh + gap;
  }
  writePNG(path, W, H, buf);
}

module.exports = { Sprite, sheet, sheetRows, rng, curve };
