/* Spinosaurus aegyptiacus — Late Cretaceous spinosaurid, ~14 m.
 * Anatomy notes (after Ibrahim et al. 2014/2020): a tall sail of neural
 * spines along the back, tallest over the rear of the back; a deep,
 * paddle-like tail with tall spines above and below; short hind legs and a
 * long, low body; long neck; long, low, crocodile-like skull with conical
 * teeth, the snout tip expanded into a "rosette", nostrils set far back,
 * and a small crest in front of the eyes; strong arms with a big thumb claw.
 * How much it swam is still argued; it is drawn standing at the water's
 * edge in a low, forward-leaning pose.
 * Juveniles: low sail and fin, shorter snout, bigger eyes. */
'use strict';
const { taper, shift, stage, assemble, eye } = require('../helpers');

const PAL = {
  skin: ['#06201e', '#0e3c38', '#17605a', '#22867c', '#3cae9e', '#7ad8c4'],
  belly: ['#18302a', '#7a9a80', '#b4ceb0', '#dceccc', '#f4fbea'],
  sail: ['#3a0a08', '#741a10', '#b8361a', '#e8622a', '#ff9a48', '#ffd08a'],
  stripe: ['#0a1a1a', '#0a2a28', '#0e3a36', '#14504a', '#1a645c', '#227a70'],
  claw: ['#1a1612', '#3a332a', '#8a8070', '#d8cdb4', '#fff6e0'],
};
const EYE = { dark: '#0c0a0a', iris: '#f2c43a', hi: '#ffffff', lid: '#08302c' };

const STAGES = {
  adult: { G: 84, g: 1, hs: 1, pivot: [118, 38], snout: 1, eye: 1, k: 1 },
  juvenile: { G: 84, g: 0.64, hs: 1.25, pivot: [118, 38], tailX: 56, tailK: 0.85, snout: 0.8, eye: 2, k: 0.45 },
  hatchling: { G: 84, g: 0.42, hs: 1.55, pivot: [118, 38], tailX: 56, tailK: 0.7, snout: 0.68, eye: 3, k: 0.18 },
};

// sail profile over the back: rises from the shoulders, tallest over the rear
// of the back, with a slight dip in the middle, falls to the hips
const SAIL = [[56, 0.3], [62, 0.6], [68, 0.82], [74, 0.94], [80, 0.97], [86, 0.93], [92, 0.95], [98, 0.85], [103, 0.6], [107, 0.28]];

function build(st) {
  const c = STAGES[st], T = stage(c), k = c.k;
  const sn = (pts) => pts.map((p) => { const f = ([x, y]) => [x > 126 ? 126 + (x - 126) * c.snout : x, y]; return Array.isArray(p) ? f(p) : { s: f(p.s) }; });
  const H = (pts) => T.H(sn(pts));
  const sc = (n) => Math.max(2, Math.round(n * Math.max(c.g, 0.55)));
  const SH = 36 * k + 3;
  const sailTop = (x) => { // interpolated top of the sail at x (design coords)
    for (let i = 1; i < SAIL.length; i++) if (x <= SAIL[i][0]) { const [x0, a] = SAIL[i - 1], [x1, b] = SAIL[i]; return 45 - SH * (a + (b - a) * (x - x0) / (x1 - x0)); }
    return 45;
  };
  const sail = [[54, 48], ...SAIL.map(([x]) => [x, sailTop(x)]), [110, 48]];
  // tail: a tapering tail carrying a tall, thin paddle fin (neural spines
  // above, long chevrons below); the fin grows with age
  const tailFlesh = taper([[64, 50], [48, 49.5], [32, 50], [16, 51], [0, 53]], 15, 2);
  const finTop = (x) => 47 - 13 * k * Math.sin(Math.PI * Math.min(1, Math.max(0, (60 - x) / 58)) ** 0.8);
  const finUp = [[62, 47], ...[54, 46, 38, 30, 22, 14, 7].map((x) => [x, finTop(x)]), { s: [1, 51] }, [16, 49], [34, 47.5], [50, 47], [62, 48]];
  const finDown = [[50, 53], [40, 55 + 4 * k], [28, 56 + 5 * k], [16, 55.5 + 3.5 * k], { s: [4, 54] }, [18, 52.5], [34, 52.5]];
  const thigh = [[60, 52], [72, 50], [79, 58], [77, 66], [69, 70], [61, 63]];
  const shin = taper([[73, 66], [71, 74], [69, 79]], 8, 5.5, false);
  const meta = taper([[69, 78], [70, 81], [72, 83]], 5, 4, false);
  const foot = [[65, 82], [74, 82], { s: [80, 84] }, { s: [63, 84] }];
  const leg = (dx, dy, far) => [thigh, shin, meta, foot].map((p, i) => ({ pts: T.L(shift(p, dx, dy)), mat: 'skin', thick: (i ? 3 : 7) * c.g, far, group: far ? 'farL' : 'nearL', tex: { type: 'tubercles', size: sc(i ? 2 : 3) } }));
  const arm = taper([[105, 60], [108, 67], [114, 71]], 6, 3.5, false);
  const parts = [
    ...leg(10, -2, true),
    { pts: T.L(shift(arm, -3, -1)), mat: 'skin', thick: 2.5 * c.g, far: true },
    // sail first, so the back covers its base without a seam
    { pts: T.B(sail), mat: 'sail', thick: 4 * c.g, group: 'body', vgrad: 0.7, tex: { dither: false }, },
    { pts: T.B(finUp), mat: 'sail', thick: 3 * c.g, group: 'body', vgrad: 0.7, tex: { dither: false } },
    { pts: T.B(finDown), mat: 'sail', thick: 3 * c.g, group: 'body', vgrad: -0.3, tex: { dither: false }, bands: [{ pts: T.B([[60, 50], [0, 50], [0, 70], [60, 70]]), mat: 'sail', shift: -1 }] },
    { pts: T.B(tailFlesh), mat: 'skin', thick: 7 * c.g, group: 'body', vgrad: 0.5, tex: { type: 'tubercles', size: sc(3), dither: false },
      belly: { mat: 'belly', line: T.B([[0, 54], [30, 53.5], [64, 54]]) } },
    {
      pts: T.B([[54, 46], [66, 43], [80, 43], [94, 45], [104, 49], [111, 56], [109, 64], [99, 68], [85, 69], [72, 66], [62, 60], [54, 55]]),
      mat: 'skin', thick: 12 * c.g, group: 'body', vgrad: 0.6, tex: { type: 'tubercles', size: sc(5), dither: false },
      belly: { mat: 'belly', line: T.B([[52, 56], [70, 60], [90, 63], [112, 58]]) },
      bands: [64, 76, 88].map((x) => ({ mat: 'stripe', pts: T.B([[x - 2, 44], [x + 2, 44], [x + 1, 53], [x - 3, 52]]) })),
    },
    { pts: T.B(taper([[104, 54], [110, 47], [114, 42], [119, 37]], 13, 8, false)), mat: 'skin', thick: 5 * c.g, group: 'body', vgrad: 0.5, tex: { type: 'tubercles', size: sc(3), dither: false },
      belly: { mat: 'belly', line: T.B([[104, 60], [112, 52], [117, 46], [122, 40]]) } },
    {
      // long low skull: small crest before the eye, rosette at the tip
      pts: H([[115, 37], [118, 33], [123, 31], [127, 30], { s: [129, 28] }, [132, 30], [140, 31.5], [148, 32.5], [153, 33.5], { s: [156, 35.5] }, [154, 38], [150, 37.5], [146, 38.5], [138, 39], [128, 40.5], [120, 41], [116, 40]]),
      mat: 'skin', thick: 4 * c.g * c.hs, group: 'head', vgrad: 0.5, tex: { type: 'tubercles', size: 2, dither: false },
      belly: { mat: 'belly', line: H([[114, 38.5], [130, 38], [146, 37], [156, 37]]) },
    },
    ...leg(0, 0, false),
    { pts: T.L(arm), mat: 'skin', thick: 2.5 * c.g, tex: { type: 'tubercles', size: sc(2) } },
  ];
  const details = (S, at) => {
    const hp = (p) => at(H([p])[0]), bp = (p) => at(T.B([p])[0]), lp = (p) => at(T.L([p])[0]);
    eye(S, hp([123, 34]), c.eye, EYE);
    // nostril set far back on the snout
    S.px([hp([137, 32])], PAL.skin[0]);
    // mouth line, kinked up behind the rosette
    S.line([hp([155, 36.5]), hp([150, 36]), hp([146, 37]), hp([134, 37.5]), hp([122, 38])], PAL.skin[0]);
    if (st === 'adult') {
      S.px([[153, 37], [149, 36.8], [143, 37.8], [139, 38], [135, 38.2], [131, 38.4]].map(hp), PAL.claw[4]);
      // neural spines showing through the sail
      for (let x = 58; x <= 104; x += 4) S.line([bp([x - 0.3, sailTop(x) + 3]), bp([x, 41.5])], PAL.sail[2]);
      for (let x = 50; x >= 12; x -= 6) S.line([bp([x - 0.3, finTop(x) + 2]), bp([x, 46])], PAL.sail[2]);
      S.line([lp([66, 58]), lp([71, 62])], PAL.skin[1]);
    } else if (st === 'juvenile') {
      for (let x = 60; x <= 102; x += 6) S.line([bp([x - 0.3, sailTop(x) + 2]), bp([x, 41.5])], PAL.sail[2]);
    }
    // big thumb claw, foot claws
    const [hx, hy] = lp([114, 71]);
    S.px([[hx, hy - 1], [hx + 1, hy - 1], [hx + 1, hy]], PAL.claw[3]);
    const [fx, fy] = lp([80, 84]); S.px([[fx - 2, fy - 1], [fx - 1, fy - 1]], PAL.claw[3]);
  };
  return assemble({ mats: PAL, parts, details, seed: 71 });
}

module.exports = { adult: () => build('adult'), juvenile: () => build('juvenile'), hatchling: () => build('hatchling'), PAL };
