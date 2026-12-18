/* Parasaurolophus walkeri — Late Cretaceous hadrosaur, ~9.5 m.
 * Anatomy notes: long hollow tube crest sweeping back from the skull
 * (a resonating chamber); toothless duck-like bill; hips higher than the
 * shoulders with tall spines making a deep tail held straight out; big
 * three-toed hind feet; slender forelimbs ending in hoof-like "mitten"
 * hands, so it could stand on all fours; fine pebbly scales.
 * Juveniles: only a small bump of a crest (from young skull fossils),
 * shorter snout, bigger eyes. */
'use strict';
const { taper, shift, stage, assemble, eye } = require('../helpers');

const PAL = {
  skin: ['#141c30', '#22345a', '#335288', '#4a76b4', '#74a2d8', '#a8ccf0'],
  belly: ['#2a2a24', '#8a8670', '#c4c09c', '#e6e2c2', '#f8f4de'],
  spot: ['#141c30', '#4a76b4', '#7aa6da', '#a8c8ee', '#cfe2f8', '#e8f2ff'],
  crest: ['#3a1406', '#7a2a0e', '#c04a18', '#e8742a', '#ffa64a', '#ffd48a'],
  bill: ['#1a1814', '#36302a', '#5a5248', '#80776a', '#a89e8e'],
  hoof: ['#1e1a16', '#3e362c', '#6a5e4c', '#9a8c72'],
};
const EYE = { dark: '#0e0c0a', iris: '#e0a020', hi: '#ffffff', lid: '#1a2a48' };

const STAGES = {
  adult: { G: 84, g: 1, hs: 1, pivot: [130, 32], snout: 1, eye: 1 },
  juvenile: { G: 84, g: 0.66, hs: 1.25, pivot: [130, 32], tailX: 58, tailK: 0.85, snout: 0.85, eye: 2 },
  hatchling: { G: 84, g: 0.42, hs: 1.6, pivot: [130, 32], tailX: 58, tailK: 0.7, snout: 0.72, eye: 3 },
};
const CREST = {
  adult: [[[139, 23], [129, 16], [119, 12], [109, 11]], 6, 4],
  juvenile: [[[139, 23], [133, 19], [129, 17]], 5, 3.5],
  hatchling: [[[139, 23], [136, 20]], 4, 3],
};

function build(st) {
  const c = STAGES[st], T = stage(c);
  const sn = (pts) => pts.map((p) => { const f = ([x, y]) => [x > 140 ? 140 + (x - 140) * c.snout : x, y]; return Array.isArray(p) ? f(p) : { s: f(p.s) }; });
  const H = (pts) => T.H(sn(pts));
  const sc = (n) => Math.max(2, Math.round(n * Math.max(c.g, 0.55)));
  const thigh = [[50, 48], [63, 43], [73, 51], [74, 62], [68, 70], [57, 69], [50, 59]];
  const shin = [[60, 64], [71, 63], [71, 73], [70, 79], [75, 81], { s: [79, 84] }, { s: [59, 84] }, [61, 79]];
  const arm = [[104, 57], [111, 57], [111, 65], [110, 74], [111, 80], { s: [114, 84] }, { s: [106, 84] }, [107, 78], [106, 70], [104, 64]];
  const [cs, cw0, cw1] = CREST[st];
  const spots = [[30, 47], [44, 43], [58, 41], [72, 42], [86, 46], [98, 50], [38, 52], [52, 49], [66, 48], [80, 51], [92, 55], [20, 51]];
  const parts = [
    { pts: T.L(shift(thigh, 8, -2)), mat: 'skin', thick: 7 * c.g, far: true, group: 'farH', tex: { type: 'scales', size: sc(3) } },
    { pts: T.L(shift(shin, 8, -2)), mat: 'skin', thick: 4 * c.g, far: true, group: 'farH', tex: { type: 'scales', size: sc(3) } },
    { pts: T.L(shift(arm, 6, -1)), mat: 'skin', thick: 3 * c.g, far: true },
    {
      pts: T.B([{ s: [2, 52] }, [16, 48], [34, 44], [50, 40], [62, 38], [78, 40], [94, 45], [106, 50], [114, 53], [116, 62], [112, 68], [96, 71], [80, 71], [66, 68], [56, 62], [40, 59], [22, 56], [8, 55]]),
      mat: 'skin', thick: 13 * c.g, group: 'body', vgrad: 0.6, tex: { type: 'scales', size: sc(4), edge: 0.7, dither: false },
      belly: { mat: 'belly', line: T.B([[-10, 57], [30, 59], [60, 63], [90, 67], [120, 63]]) },
      bands: spots.map(([x, y]) => ({ mat: 'spot', pts: T.B([[x, y - 3], [x + 3.5, y], [x, y + 3], [x - 3.5, y]]) })),
    },
    { pts: T.B(taper([[108, 58], [118, 49], [124, 40], [129, 32]], 15, 9, false)), mat: 'skin', thick: 6 * c.g, group: 'body', vgrad: 0.5, tex: { type: 'scales', size: sc(3), dither: false } },
    { pts: H(taper(cs, cw0, cw1, false)), mat: 'crest', thick: 3 * c.g * c.hs, group: 'head', vgrad: 0.6, tex: { dither: false } },
    {
      pts: H([[129, 29], [131, 24], [137, 21], [143, 23], [149, 28], [154, 32], { s: [156, 35] }, [153, 38], [146, 38], [138, 37], [132, 35]]),
      mat: 'skin', thick: 5 * c.g * c.hs, group: 'head', vgrad: 0.5, tex: { type: 'scales', size: 2, dither: false },
      belly: { mat: 'belly', line: H([[125, 35], [140, 35.5], [158, 36]]) },
    },
    { pts: H([[148, 28], [154, 32], { s: [157, 35] }, [154, 38], { s: [147, 38] }, [149, 33]]), mat: 'bill', thick: 2, group: 'head' },
    { pts: T.L(thigh), mat: 'skin', thick: 8 * c.g, group: 'nearH', tex: { type: 'scales', size: sc(4) } },
    { pts: T.L(shin), mat: 'skin', thick: 4 * c.g, group: 'nearH', tex: { type: 'scales', size: sc(3) } },
    { pts: T.L(arm), mat: 'skin', thick: 3.5 * c.g, tex: { type: 'scales', size: sc(3) } },
  ];
  const details = (S, at) => {
    const hp = (p) => at(H([p])[0]), bp = (p) => at(T.L([p])[0]);
    eye(S, hp([138, 27]), c.eye, EYE);
    const n = hp([150, 31]); S.px([n, [n[0] + 1, n[1]]], PAL.skin[0]);
    S.line([hp([155, 36]), hp([146, 36]), hp([139, 35])], PAL.skin[0]);
    if (st !== 'hatchling') {
      S.line([bp([112, 50]), bp([114, 56])], PAL.skin[1]);
      S.line([bp([62, 66]), bp([67, 68])], PAL.skin[1]);
    }
    if (st === 'adult') {
      S.px([[133, 17], [131, 16], [127, 14], [123, 13], [119, 12]].map(hp), PAL.crest[5]);
      S.line([bp([118, 50]), bp([121, 56])], PAL.skin[1]);
    }
    const nails = (p) => { const [x, y] = bp(p); S.px(c.g > 0.5 ? [[x, y], [x + 3, y]] : [[x, y]], PAL.hoof[3]); };
    nails([74, 83]); nails([110, 83]); nails([82, 81]); nails([116, 82]);
  };
  return assemble({ mats: PAL, parts, details, seed: 23 });
}

module.exports = { adult: () => build('adult'), juvenile: () => build('juvenile'), hatchling: () => build('hatchling'), PAL };
