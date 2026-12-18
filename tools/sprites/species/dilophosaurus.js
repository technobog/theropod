/* Dilophosaurus wetherilli — Early Jurassic theropod, ~7 m.
 * Anatomy notes (after the 2020 redescription): two thin, tall, parallel
 * crests along the top of the skull, ending in backward points; a kinked
 * notch (subnarial gap) between the front tip of the upper jaw and the
 * rest of it; slender skull, long S-curved neck; strong arms with three
 * clawed fingers (a fourth tiny one), palms facing inward; long legs,
 * long stiff tail held straight out; scaly skin.
 * NOT shown: the neck frill and venom spit, both invented for film.
 * Juveniles: low crests, bigger eyes, shorter snout. */
'use strict';
const { taper, shift, stage, assemble, eye } = require('../helpers');

const PAL = {
  skin: ['#2a1608', '#5a3212', '#94561c', '#c8822a', '#eab04a', '#ffdc8a'],
  belly: ['#3a2a18', '#a08860', '#d6c08e', '#f0e0b4', '#fff4d8'],
  band: ['#1e0e06', '#3a1e0c', '#5a3214', '#7a4a1e', '#94602a', '#a87236'],
  crest: ['#3a0a0e', '#7a1420', '#c02a30', '#ea4e42', '#ff8a6a', '#ffc4a8'],
  claw: ['#1a1612', '#3a332a', '#8a8070', '#d8cdb4', '#fff6e0'],
};
const EYE = { dark: '#0e0c0a', iris: '#f0c020', hi: '#ffffff', lid: '#4a2810' };

const STAGES = {
  adult: { G: 84, g: 1, hs: 1, pivot: [116, 30], snout: 1, eye: 1 },
  juvenile: { G: 84, g: 0.66, hs: 1.25, pivot: [116, 30], tailX: 60, tailK: 0.85, snout: 0.85, eye: 2 },
  hatchling: { G: 84, g: 0.42, hs: 1.6, pivot: [116, 30], tailX: 60, tailK: 0.72, snout: 0.75, eye: 3 },
};
const CREST_H = { adult: 1, juvenile: 0.5, hatchling: 0.25 };

function build(st) {
  const c = STAGES[st], T = stage(c);
  const sn = (pts) => pts.map((p) => { const f = ([x, y]) => [x > 120 ? 120 + (x - 120) * c.snout : x, y]; return Array.isArray(p) ? f(p) : { s: f(p.s) }; });
  const H = (pts) => T.H(sn(pts));
  const sc = (n) => Math.max(2, Math.round(n * Math.max(c.g, 0.55)));
  const k = CREST_H[st];
  // crest: low at the snout, tallest at the back, ending in a backward point
  const crest = (dx, dy) => [[135 + dx, 25.5 + dy], [131 + dx, 24 - 2.5 * k + dy], [126 + dx, 23 - 5 * k + dy], [120 + dx, 22 - 6.5 * k + dy], { s: [112 + dx, 22 - 6 * k + dy] }, [116 + dx, 22 - 2.5 * k + dy], [118 + dx, 23.5 + dy], [126 + dx, 24.5 + dy]];
  const thigh = [[54, 44], [66, 42], [72, 50], [72, 60], [66, 64], [57, 58]];
  const shin = taper([[68, 60], [64, 69], [60, 76]], 8, 4.5, false);
  const meta = taper([[60, 75], [62, 80], [64, 83]], 4.5, 3.5, false);
  const foot = [[59, 81], [67, 81], { s: [73, 84] }, { s: [57, 84] }];
  const arm = taper([[98, 53], [100, 60], [106, 64]], 5, 3, false);
  const leg = (dx, dy, far) => [thigh, shin, meta, foot].map((p, i) => ({ pts: T.L(shift(p, dx, dy)), mat: 'skin', thick: (i ? 3 : 7) * c.g, far, group: far ? 'farL' : 'nearL', tex: { type: 'scales', size: sc(3) } }));
  const parts = [
    ...leg(9, -2, true),
    { pts: T.L(shift(arm, -3, -1)), mat: 'skin', thick: 2.5 * c.g, far: true },
    {
      pts: T.B([{ s: [1, 39] }, [18, 37], [38, 36], [54, 37], [66, 39], [80, 41], [93, 44], [101, 46], [104, 52], [100, 58], [90, 60], [76, 58], [64, 55], [50, 50], [32, 45], [14, 41]]),
      mat: 'skin', thick: 10 * c.g, group: 'body', vgrad: 0.6, tex: { type: 'scales', size: sc(4), edge: 0.7, dither: false },
      belly: { mat: 'belly', line: T.B([[-10, 41], [30, 43], [60, 50], [80, 55], [106, 52]]) },
      bands: [20, 32, 44, 56, 69, 82].map((x) => ({ mat: 'band', pts: T.B([[x - 2, 36], [x + 2, 36], [x + 1, x > 60 ? 49 : 45], [x - 3, x > 60 ? 47 : 43]]) })),
    },
    { pts: T.B(taper([[96, 52], [104, 43], [110, 35], [116, 29]], 13, 8, false)), mat: 'skin', thick: 5 * c.g, group: 'body', vgrad: 0.5, tex: { type: 'scales', size: sc(3), dither: false },
      belly: { mat: 'belly', line: T.B([[94, 57], [104, 50], [111, 42], [118, 34]]) } },
    { pts: H(crest(-2, -2)), mat: 'crest', thick: 2, far: true },
    {
      pts: H([[112, 27], [115, 23], [121, 22], [128, 24], [135, 26], { s: [139, 28] }, { s: [138, 30] }, { s: [133, 29.5] }, [130, 31], { s: [138, 32] }, [131, 34], [121, 34], [114, 32]]),
      mat: 'skin', thick: 4 * c.g * c.hs, group: 'head', vgrad: 0.5, tex: { type: 'scales', size: 2, dither: false },
      belly: { mat: 'belly', line: H([[110, 32], [124, 32.5], [136, 31.5]]) },
    },
    { pts: H(crest(0, 0)), mat: 'crest', thick: 2, vgrad: 0.8, tex: { dither: false }, bands: [{ pts: H([[134, 25], [124, 24.5], [114, 23.5], [114, 21], [124, 22], [134, 24]]), mat: 'crest', shift: -1 }] },
    ...leg(0, 0, false),
    { pts: T.L(arm), mat: 'skin', thick: 2.5 * c.g, tex: { type: 'scales', size: sc(2) } },
  ];
  const details = (S, at) => {
    const hp = (p) => at(H([p])[0]), bp = (p) => at(T.L([p])[0]);
    eye(S, hp([119, 26]), c.eye, EYE);
    S.px([hp([136, 27])], PAL.skin[0]);
    S.line([hp([137, 31]), hp([130, 31.5]), hp([118, 31.5])], PAL.skin[0]);
    if (st === 'adult') {
      S.px([[129, 32], [126, 32], [123, 32], [136, 31]].map(hp), PAL.claw[4]);
      S.px([[118, 16], [121, 16], [124, 17], [127, 19], [130, 21]].map(hp), PAL.crest[5]);
      S.line([bp([60, 56]), bp([65, 60])], PAL.skin[1]);
    }
    // three hand claws, foot claws
    const [hx, hy] = bp([106, 64]);
    S.px([[hx + 1, hy], [hx + 1, hy + 1]], PAL.claw[3]);
    const [fx, fy] = bp([72, 84]); S.px([[fx - 2, fy - 1], [fx - 1, fy - 1]], PAL.claw[3]);
  };
  return assemble({ mats: PAL, parts, details, seed: 37 });
}

module.exports = { adult: () => build('adult'), juvenile: () => build('juvenile'), hatchling: () => build('hatchling'), PAL };
