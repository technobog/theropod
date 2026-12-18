/* Oviraptor philoceratops — Late Cretaceous oviraptorid, ~1.6–2 m
 * (drawn at the same sprite size as the others; the game isn't to scale).
 * Anatomy notes: fully feathered, with long pennaceous feathers on the
 * arms (wings) and a fan of tail feathers; short deep toothless beak;
 * long S-curved neck; short tail; long slender legs with scaly lower legs
 * and feet; three clawed fingers that poke out at the wing's front edge.
 * The tall crest often drawn on "Oviraptor" belongs to its relative
 * Citipati, so this one gets a modest rounded crest.
 * Juveniles: downy, short wing and tail feathers, tiny crest, big eyes. */
'use strict';
const { taper, shift, stage, assemble, eye } = require('../helpers');

const PAL = {
  body: ['#2a1a10', '#5a3a1e', '#8e5e30', '#c08848', '#e0b070', '#f6d8a0'],
  belly: ['#3a3022', '#b8a074', '#e0cc9c', '#f4e6c2', '#fffaea'],
  wing: ['#0c1028', '#1a2458', '#2c3e8e', '#4462c4', '#7096e8', '#b0ccff'],
  tip: ['#0c1028', '#8a92b0', '#c8d0e8', '#e8eefc', '#ffffff', '#ffffff'],
  crest: ['#3a0c08', '#7a1e12', '#c03a22', '#ec6a3a', '#ffa070', '#ffd0b0'],
  beak: ['#1a1408', '#3e3018', '#7a6436', '#b89a5a', '#e4cc8a'],
  leg: ['#16181e', '#2e323c', '#4c5262', '#727a8c', '#a0a8b8'],
};
const EYE = { dark: '#0e0c0a', iris: '#e86a1a', hi: '#ffffff', lid: '#3a2410' };

const STAGES = {
  adult: { G: 90, g: 1, hs: 1, pivot: [110, 27], eye: 1, k: 1 },
  juvenile: { G: 90, g: 0.68, hs: 1.22, pivot: [110, 27], tailX: 46, tailK: 0.8, eye: 2, k: 0.55 },
  hatchling: { G: 90, g: 0.44, hs: 1.55, pivot: [110, 27], tailX: 46, tailK: 0.6, eye: 3, k: 0.2 },
};

function build(st) {
  const c = STAGES[st], T = stage(c), H = T.H, k = c.k;
  const sc = (n) => Math.max(2, Math.round(n * Math.max(c.g, 0.55)));
  const fe = (a, extra = {}) => ({ type: 'feathers', angle: a, row: sc(3), len: sc(5), ...extra });
  const thigh = [[56, 52], [68, 50], [74, 58], [72, 66], [64, 70], [57, 62]];
  const shin = taper([[68, 66], [65, 76], [61, 82]], 7, 4, false);
  const meta = taper([[61, 81], [63, 86], [65, 89]], 3.5, 3, false);
  const foot = [[59, 88], [67, 88], { s: [72, 90] }, { s: [57, 90] }];
  const leg = (dx, dy, far) => [
    { pts: T.L(shift(thigh, dx, dy)), mat: 'body', thick: 6 * c.g, far, group: far ? 'farL' : 'nearL', tex: fe(1.2) },
    { pts: T.L(shift(shin, dx, dy)), mat: 'body', thick: 3 * c.g, far, group: far ? 'farL' : 'nearL', tex: fe(1.4) },
    { pts: T.L(shift(meta, dx, dy)), mat: 'leg', thick: 2, far, group: far ? 'farL' : 'nearL', tex: { type: 'scales', size: 2 } },
    { pts: T.L(shift(foot, dx, dy)), mat: 'leg', thick: 2, far, group: far ? 'farL' : 'nearL' },
  ];
  // tail fan: length grows with age (k)
  const tl = (x, y) => [46 - (46 - x) * (0.45 + 0.55 * k), 50 + (y - 50) * (0.6 + 0.4 * k)];
  const fan = [[46, 45], tl(34, 40), tl(22, 36), { s: tl(10, 35) }, tl(16, 40), { s: tl(6, 43) }, tl(14, 46), { s: tl(7, 51) }, tl(18, 52), tl(32, 55), [46, 57]];
  // folded wing with long primaries pointing back
  const wl = (x, y) => [90 - (90 - x) * (0.5 + 0.5 * k), y];
  const wing = [[80, 49], [91, 50], [96, 55], [94, 60], wl(80, 63), { s: wl(66, 65) }, wl(73, 61), { s: wl(60, 61) }, wl(70, 57), wl(75, 52)];
  const parts = [
    ...leg(9, -2, true),
    { pts: T.B(shift(wing, -3, -4)), mat: 'wing', thick: 4 * c.g, far: true, tex: fe(0.25) },
    { pts: T.B(fan), mat: 'wing', thick: 5 * c.g, group: 'body', vgrad: 0.4, tex: fe(-0.25),
      bands: k > 0.5 ? [{ pts: T.B([tl(26, 36), { s: tl(9, 34) }, { s: tl(5, 43) }, { s: tl(6, 52) }, tl(22, 54), tl(16, 45)]), mat: 'tip', shift: 0 }] : [] },
    {
      pts: T.B([[40, 50], [52, 44], [66, 41], [80, 42], [92, 46], [100, 54], [98, 62], [88, 67], [74, 68], [62, 64], [50, 58]]),
      mat: 'body', thick: 12 * c.g, group: 'body', vgrad: 0.6, tex: fe(0.15, { dither: false }),
      belly: { mat: 'belly', line: T.B([[38, 54], [60, 58], [80, 61], [100, 57]]) },
    },
    { pts: T.B(taper([[94, 53], [101, 43], [105, 33], [110, 27]], 14, 9, false)), mat: 'body', thick: 5 * c.g, group: 'body', vgrad: 0.5, tex: fe(1.1, { dither: false }),
      belly: { mat: 'belly', line: T.B([[94, 58], [103, 49], [108, 38], [113, 31]]) } },
    { pts: H([[108, 20], [110, 20 - 7 * k], [114, 12 + 6 * (1 - k)], [118, 13 + 5 * (1 - k)], [121, 17 + 2 * (1 - k)], [121, 21]]), mat: 'crest', thick: 3, group: 'head', vgrad: 0.7, tex: { dither: false } },
    {
      pts: H([[106, 25], [108, 20], [114, 17], [119, 18], [122, 21], [124, 26], [121, 32], [113, 33], [107, 30]]),
      mat: 'body', thick: 4 * c.g * c.hs, group: 'head', vgrad: 0.5, tex: fe(0.4, { dither: false }),
      belly: { mat: 'belly', line: H([[104, 30], [114, 30.5], [124, 30]]) },
    },
    { pts: H([[121, 20], [125, 23], { s: [129, 30] }, [126, 32], { s: [120, 32] }, [121, 27]]), mat: 'beak', thick: 2, group: 'head' },
    ...leg(0, 0, false),
    { pts: T.B(wing), mat: 'wing', thick: 4 * c.g, vgrad: 0.5, tex: fe(0.25),
      bands: k > 0.5 ? [{ pts: T.B([wl(78, 61), { s: wl(66, 66) }, { s: wl(58, 62) }, wl(68, 58)]), mat: 'tip', shift: 0 }] : [] },
  ];
  const details = (S, at) => {
    const hp = (p) => at(H([p])[0]), bp = (p) => at(T.B([p])[0]);
    eye(S, hp([114, 23]), c.eye, EYE);
    S.line([hp([127, 31]), hp([121, 30])], PAL.beak[0]);
    S.px([hp([125, 25])], PAL.beak[4]);
    if (c.g > 0.5) {
      // three finger claws peeking from the wing's leading edge
      const [x, y] = bp([96, 60]);
      S.px([[x + 1, y], [x + 2, y + 1], [x + 1, y + 2], [x + 2, y + 3]], PAL.beak[1]);
    }
    const [fx, fy] = at(T.L([[71, 90]])[0]); S.px([[fx - 1, fy - 1]], PAL.leg[4]);
  };
  return assemble({ mats: PAL, parts, details, seed: 51 });
}

module.exports = { adult: () => build('adult'), juvenile: () => build('juvenile'), hatchling: () => build('hatchling'), PAL };
