'use strict';
const { curve } = require('./lib');
/** Polygon around a spine curve, width tapering from w0 to w1 (horns, tails, necks). */
function taper(spine, w0, w1, sharpTip = true) {
  const c = curve(spine, false, 0.5), L = [], R = [];
  c.forEach((p, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const t = i / (c.length - 1), w = (w0 + (w1 - w0) * t) / 2;
    L.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); R.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
  });
  const tip = c[c.length - 1];
  return [...L.map((p, i) => (i === 0 ? { s: p } : p)), ...(sharpTip ? [{ s: tip }] : []), ...R.reverse().map((p, i, arr) => (i === arr.length - 1 ? { s: p } : p))];
}
/** Move a list of points. */
const shift = (pts, dx, dy) => pts.map((p) => (Array.isArray(p) ? [p[0] + dx, p[1] + dy] : { s: [p.s[0] + dx, p.s[1] + dy] }));
module.exports = { taper, shift };

const { Sprite } = require('./lib');
/** Stage transforms. Design coordinates are the adult's; younger stages scale the
 *  whole animal about the ground line, then enlarge the head about a neck pivot
 *  and shorten the tail toward the hips. Each stage still gets its own parts
 *  where anatomy differs (horns, crests, frills). */
function stage(cfg) {
  const { G, g = 1, pivot = [0, 0], hs = 1, tailX = 0, tailK = 1, legK = 1, legTop = G } = cfg;
  const bodyPt = ([x, y], leg) => {
    if (x < tailX) x = tailX - (tailX - x) * tailK;
    if (leg && y > legTop) y = legTop + (y - legTop) * legK;
    else if (!leg && y > legTop) y = legTop + (y - legTop) * legK;
    return [x * g, G - (G - y) * g];
  };
  const pv = bodyPt(pivot);
  const headPt = ([x, y]) => [pv[0] + (x - pivot[0]) * g * hs, pv[1] + (y - pivot[1]) * g * hs];
  const map = (f) => (pts) => pts.map((p) => (Array.isArray(p) ? f(p) : { s: f(p.s) }));
  return { B: map((p) => bodyPt(p)), L: map((p) => bodyPt(p, true)), H: map(headPt), b: (p) => bodyPt(p), h: headPt };
}

/** Build a sprite from transformed part specs; fits the canvas to the art.
 *  details(S, at) places hand pixels; at([x,y]) maps transformed coords to the canvas. */
function assemble({ mats, parts, details, seed = 1, pad = 2 }) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const each = (pts) => pts.forEach((p) => { const [x, y] = Array.isArray(p) ? p : p.s; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); });
  parts.forEach((p) => each(p.pts));
  const ox = pad - Math.floor(minX), oy = pad - Math.floor(minY);
  const W = Math.ceil(maxX) + ox + pad, H = Math.ceil(maxY) + oy + 1;
  const S = new Sprite(W, H, seed);
  Object.entries(mats).forEach(([k, v]) => S.mat(k, v));
  const mv = (pts) => pts.map((p) => (Array.isArray(p) ? [p[0] + ox, p[1] + oy] : { s: [p.s[0] + ox, p.s[1] + oy] }));
  parts.forEach((p) => S.part({ ...p, pts: mv(p.pts), bands: (p.bands || []).map((b) => ({ ...b, pts: mv(b.pts) })), belly: p.belly && { ...p.belly, line: p.belly.line.map(([x, y]) => [x + ox, y + oy]) } }));
  S.outline();
  const at = ([x, y]) => [Math.round(x + ox), Math.round(y + oy)];
  if (details) details(S, at);
  return S.grid();
}

/** Eye cluster. size: 1 adult, 2 juvenile, 3 hatchling. Faces right. */
function eye(S, [x, y], size, c) {
  if (size === 1) {
    S.px([[x - 1, y - 1], [x, y - 1], [x + 1, y - 1], [x + 2, y - 1]], c.lid);
    S.px([[x - 1, y], [x, y], [x + 1, y], [x - 1, y + 1], [x, y + 1], [x + 1, y + 1]], c.dark);
    S.px([[x + 2, y], [x + 2, y + 1]], c.iris).px([[x, y]], c.hi);
  } else if (size === 2) {
    S.px([[x - 1, y - 2], [x, y - 2], [x + 1, y - 2], [x + 2, y - 2]], c.lid);
    S.px([[x - 1, y - 1], [x, y - 1], [x + 1, y - 1], [x - 1, y], [x, y], [x + 1, y], [x - 1, y + 1], [x, y + 1], [x + 1, y + 1]], c.dark);
    S.px([[x + 2, y - 1], [x + 2, y], [x + 2, y + 1], [x + 1, y + 1]], c.iris).px([[x, y - 1]], c.hi);
  } else {
    S.px([[x - 2, y - 3], [x - 1, y - 3], [x, y - 3], [x + 1, y - 3], [x + 2, y - 3]], c.lid);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 4) S.px([[x + i, y + j]], c.dark);
    S.px([[x + 2, y - 1], [x + 2, y], [x + 2, y + 1], [x + 1, y + 2], [x, y + 2], [x + 1, y - 2]], c.iris);
    S.px([[x - 1, y - 1], [x, y - 1], [x - 1, y]], c.hi).px([[x + 1, y + 1]], '#ffffff');
  }
}
module.exports.stage = stage;
module.exports.assemble = assemble;
module.exports.eye = eye;
