/* Triceratops horridus — Late Cretaceous, ~9 m.
 * Anatomy notes: deep barrel body with the back highest over the hips;
 * huge skull (about a quarter of body length) with a SOLID frill edged in
 * bony epoccipitals; parrot-like rostral beak; two long brow horns curving
 * forward, short nose horn; hind limbs columnar, forelimbs shorter with
 * elbows slightly out; skin of large polygonal scales with scattered big
 * round tubercles (known from skin impressions).
 * Juveniles (from growth-series fossils): short brow horns that curve
 * BACKWARD, a small frill with tall triangular epoccipitals, a shorter
 * snout and relatively bigger eyes. */
'use strict';
const { taper, shift, stage, assemble, eye } = require('../helpers');

const PAL = {
  skin: ['#1d2a1a', '#2f4a26', '#4a6f2f', '#6d9638', '#9cc04e', '#c8e07a'],
  belly: ['#3a3220', '#8c7a48', '#c2a866', '#e4cf8e', '#f6e8b8'],
  frill: ['#3a1010', '#7a1f1c', '#b8392a', '#e2602e', '#f59a48', '#ffd08a'],
  band: ['#1a2416', '#243a1e', '#33522a', '#47702e', '#5f8a36', '#7aa040'],
  horn: ['#3a3022', '#7a6a4e', '#b8a47a', '#e2d4a8', '#fff4d6'],
  beak: ['#141414', '#2a2622', '#4a443c', '#6e665a', '#948a7a'],
  hoof: ['#1e1a16', '#3e362c', '#6a5e4c', '#9a8c72'],
};
const EYE = { dark: '#0e0c0a', iris: '#d88a1c', hi: '#ffffff', lid: '#24361c' };

const STAGES = {
  adult: { G: 84, g: 1, hs: 1, pivot: [114, 56], snout: 1, eye: 1 },
  juvenile: { G: 84, g: 0.66, hs: 1.24, pivot: [114, 56], tailX: 50, tailK: 0.86, snout: 0.85, eye: 2 },
  hatchling: { G: 84, g: 0.42, hs: 1.6, pivot: [114, 56], tailX: 50, tailK: 0.7, snout: 0.72, eye: 3 },
};

const FRILL = {
  adult: [[124, 47], [121, 40], [118, 33], [114, 27], { s: [112, 22] }, [109, 25], { s: [105, 23] }, [103, 27], { s: [99, 27] }, [98, 31],
    { s: [94, 33] }, [95, 37], { s: [92, 41] }, [94, 45], { s: [92, 50] }, [96, 52], { s: [95, 57] }, [100, 57], [106, 59], [113, 60], [119, 56]],
  juvenile: [[124, 47], [121, 41], [118, 36], { s: [116, 30] }, [113, 34], { s: [109, 30] }, [107, 35], { s: [102, 35] }, [102, 40],
    { s: [97, 43] }, [100, 47], { s: [97, 52] }, [101, 54], [107, 58], [113, 59], [119, 55]],
  hatchling: [[123, 47], [120, 42], { s: [117, 37] }, [114, 41], { s: [110, 39] }, [109, 44], { s: [105, 46] }, [107, 50], [110, 56], [116, 58], [120, 55]],
};
const BROW = {
  adult: [[[127, 47], [134, 41], [142, 36], [152, 33]], 6],
  juvenile: [[[127, 47], [129, 41], [128, 36], [125, 33]], 5],
  hatchling: [[[128, 47], [129, 44]], 4],
};

function build(st) {
  const c = STAGES[st], T = stage(c);
  const sn = (pts) => pts.map((p) => { const f = ([x, y]) => [x > 130 ? 130 + (x - 130) * c.snout : x, y]; return Array.isArray(p) ? f(p) : { s: f(p.s) }; });
  const H = (pts) => T.H(sn(pts));
  const hindThigh = [[48, 52], [58, 45], [68, 50], [72, 60], [69, 68], [60, 71], [51, 66]];
  const hindLow = [[57, 65], [68, 64], [68, 73], [67, 79], [71, 81], { s: [74, 84] }, { s: [55, 84] }, [57, 79], [58, 73]];
  const foreLeg = [[96, 55], [107, 55], [108, 63], [105, 71], [106, 78], { s: [111, 84] }, { s: [96, 84] }, [98, 78], [95, 70], [94, 62]];
  const sc = (n) => Math.max(2, Math.round(n * Math.max(c.g, 0.55)));
  const [browSpine, browW] = BROW[st];
  const farBrow = browSpine.map(([x, y], i) => [x - 3 + (i ? -1 : 0), y - 2]);
  const parts = [
    { pts: T.L(shift(hindThigh, 9, -2)), mat: 'skin', thick: 7 * c.g, far: true, group: 'farH', tex: { type: 'scales', size: sc(3) } },
    { pts: T.L(shift(hindLow, 9, -2)), mat: 'skin', thick: 5 * c.g, far: true, group: 'farH', tex: { type: 'scales', size: sc(3) } },
    { pts: T.L(shift(foreLeg, 8, -2)), mat: 'skin', thick: 5 * c.g, far: true, tex: { type: 'scales', size: sc(3) } },
    {
      pts: T.B([{ s: [2, 53] }, [12, 49], [30, 45], [46, 41], [58, 39], [75, 40], [92, 43], [106, 48], [115, 55], [115, 63], [106, 68], [92, 71], [76, 72], [62, 69], [50, 64], [34, 60], [16, 57], [5, 55]]),
      mat: 'skin', thick: 15 * c.g, group: 'body', vgrad: 0.6, tex: { type: 'tubercles', size: sc(6), edge: 0.75, dither: false },
      belly: { mat: 'belly', line: T.B([[-10, 56], [20, 57], [40, 61], [60, 65], [80, 67], [100, 66], [120, 62]]) },
      bands: [[38, 43], [50, 40], [62, 39], [74, 40], [86, 42]].map(([x, y]) => ({ mat: 'band', pts: T.B([[x - 2, y - 2], [x + 3, y - 2], [x + 1, y + 13], [x - 3, y + 11]]) })),
    },
    {
      pts: H(FRILL[st]), mat: 'frill', thick: 6 * c.g * c.hs, group: 'head', vgrad: 0.5, tex: { dither: false },
      bands: st === 'adult' ? [{ pts: H([[119, 46], [116, 36], [111, 30], [104, 32], [100, 40], [100, 49], [106, 54], [114, 55]]), mat: 'frill', shift: 1 }] : [],
    },
    { pts: H(taper(farBrow, browW - 1, 1)), mat: 'horn', thick: 2, far: true },
    {
      pts: H([{ s: [154, 64] }, [149, 57], [143, 53], [136, 50], [128, 46], [121, 46], [115, 52], [113, 61], { s: [118, 71] }, [124, 70], [132, 72], [142, 72], { s: [151, 70] }]),
      mat: 'skin', thick: 7 * c.g * c.hs, group: 'head', vgrad: 0.5, tex: { type: 'scales', size: sc(3), dither: false }, lift: 0.05,
      belly: { mat: 'belly', line: H([[100, 68], [130, 69], [160, 67]]) },
    },
    { pts: H([{ s: [156, 65] }, [150, 57], [146, 58], [145, 66], { s: [152, 71] }]), mat: 'beak', thick: 2, group: 'head' },
    ...(st === 'hatchling' ? [] : [{ pts: H(taper(st === 'adult' ? [[143, 54], [145, 50], [147, 46]] : [[143, 54], [144, 51]], 5, 1)), mat: 'horn', thick: 2 }]),
    { pts: H(taper(browSpine, browW, 1)), mat: 'horn', thick: 2.5 },
    { pts: T.L(hindThigh), mat: 'skin', thick: 8 * c.g, group: 'nearH', tex: { type: 'tubercles', size: sc(4) } },
    { pts: T.L(hindLow), mat: 'skin', thick: 5 * c.g, group: 'nearH', tex: { type: 'scales', size: sc(3) } },
    { pts: T.L(foreLeg), mat: 'skin', thick: 6 * c.g, tex: { type: 'scales', size: sc(3) } },
  ];
  const details = (S, at) => {
    const hp = (p) => at(H([p])[0]), bp = (p) => at(T.L([p])[0]);
    eye(S, hp([130, 51]), c.eye, EYE);
    const n = hp([146, 57]); S.px([n, [n[0] + 1, n[1]]], PAL.skin[0]);
    S.line([hp([146, 66]), hp([132, 67]), hp([126, 66])], PAL.skin[1]);
    if (st !== 'hatchling') {
      S.line([hp([121, 60]), hp([125, 68])], PAL.skin[1]);
      S.line([bp([111, 61]), bp([109, 66])], PAL.skin[1]);
      S.line([bp([59, 66]), bp([64, 68])], PAL.skin[1]);
    }
    if (st === 'adult') {
      S.line([[116, 48], [117, 53], [116, 58]].map(hp), PAL.skin[1]);
      S.line([bp([108, 59]), bp([106, 64])], PAL.skin[1]);
      S.line([bp([97, 70]), bp([101, 71])], PAL.skin[1]);
      S.px([[131, 43], [133, 42], [135, 40], [137, 39], [139, 38], [141, 37]].map(hp), PAL.horn[4]);
    }
    const nails = (p) => { const [x, y] = bp(p); S.px(c.g > 0.5 ? [[x, y], [x + 2, y], [x + 4, y]] : [[x, y], [x + 2, y]], PAL.hoof[3]); };
    nails([66, 83]); nails([104, 83]); nails([75, 81]); nails([112, 81]);
  };
  return assemble({ mats: PAL, parts, details, seed: 11 });
}

module.exports = { adult: () => build('adult'), juvenile: () => build('juvenile'), hatchling: () => build('hatchling'), PAL };
