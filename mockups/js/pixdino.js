/* Theropod — places the hand-pixeled dinosaur sprites (js/sprites.js).
 * Sprites are drawn 1:1 onto a canvas's native pixels, after the scene
 * has been quantized, so every dot keeps its exact color. */
(function () {
  'use strict';
  const ART = window.ART, SPR = window.SPRITES;
  const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const cache = {};

  /** The sprite as a canvas (optionally mirrored to face left). */
  function canvasOf(sp, st, flip) {
    const key = sp + st + (flip ? 'L' : 'R');
    if (cache[key]) return cache[key];
    const g = SPR[sp][st], c = document.createElement('canvas');
    c.width = g.w; c.height = g.h;
    const x = c.getContext('2d'), im = x.createImageData(g.w, g.h);
    const pal = g.palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    g.rows.forEach((r, yy) => {
      for (let xx = 0; xx < g.w; xx++) {
        const ch = r[xx]; if (ch === '.') continue;
        const p = pal[CH.indexOf(ch)], i = (yy * g.w + (flip ? g.w - 1 - xx : xx)) * 4;
        im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255;
      }
    });
    x.putImageData(im, 0, 0);
    return (cache[key] = c);
  }

  /** Color of the canvas at a native pixel. */
  function colorAt(ctx, x, y) { const d = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data; return [d[0], d[1], d[2]]; }
  const css = ([r, g, b], k = 1) => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;

  /** Pixel ellipse (no anti-aliasing). */
  function pxEllipse(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.5))));
      if (half > 0) ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
    }
  }

  /** Place a sprite with its feet on (cx, feetY); a ground shadow goes under it. */
  function place(ctx, sp, st, cx, feetY, flip = false, shadow = true) {
    const c = canvasOf(sp, st, flip), x = Math.round(cx - c.width / 2), y = Math.round(feetY - c.height + 1);
    if (shadow) pxEllipse(ctx, cx + (flip ? -1 : 1) * c.width * 0.08, feetY, Math.round(c.width * 0.3), 2, css(colorAt(ctx, cx, feetY + 3), 0.78));
    ctx.drawImage(c, x, y);
    return { x, y, w: c.width, h: c.height };
  }

  /** A small pixel heart. */
  function heart(ctx, x, y) {
    const rows = ['.oo.oo.', 'orrorro', 'orrrrro', '.orrro.', '..oro..', '...o...'];
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; ctx.fillStyle = ch === 'o' ? '#5a1020' : '#ee3a5a'; ctx.fillRect(x + i, y + j, 1, 1); }));
    ctx.fillStyle = '#ffc0cc'; ctx.fillRect(x + 1, y + 1, 1, 1);
  }

  ART.pix = {
    canvasOf, place,

    /** Ranch: the residents, back row to front row, on a bare scene. */
    ranch(ctx, { W, H, ppu }) {
      // pond (sampled from the painted scene) so Marlin can wade
      const pcx = 400 * ppu, pcy = (200 - 98) * ppu; // pond center (scene units, cropped by 98)
      const pondC = colorAt(ctx, pcx - 30 * ppu, pcy - 6 * ppu);
      const spino = place(ctx, 'spinosaurus', 'adult', W * 0.82, H * 0.73, true, false);
      // water over the feet: redraw the pond surface across the lower legs
      const wy = spino.y + spino.h - 6;
      ctx.save(); ctx.beginPath(); ctx.rect(0, wy, W, 7); ctx.clip();
      pxEllipse(ctx, pcx, pcy, Math.round(71 * ppu), Math.round(20 * ppu), css(pondC));
      ctx.fillStyle = css(pondC, 1.35); ctx.fillRect(Math.round(W * 0.74), wy + 1, 14, 1); ctx.fillRect(Math.round(W * 0.86), wy + 3, 10, 1);
      ctx.restore();
      place(ctx, 'parasaurolophus', 'adult', W * 0.43, H * 0.66, false);
      place(ctx, 'triceratops', 'adult', W * 0.2, H * 0.96, false);
      place(ctx, 'dilophosaurus', 'juvenile', W * 0.7, H * 0.95, true);
      // the selected hatchling: a marker ring, then the sprite and hearts
      const bx = Math.round(W * 0.47), by = Math.round(H * 0.965);
      ctx.fillStyle = '#ffd23f';
      for (let a = 0; a < Math.PI * 2; a += 0.05) ctx.fillRect(Math.round(bx + Math.cos(a) * 24), Math.round(by + Math.sin(a) * 4), 1, 1);
      const b = place(ctx, 'oviraptor', 'hatchling', bx, by, false, false);
      heart(ctx, b.x + b.w - 10, b.y - 9); heart(ctx, b.x + b.w - 1, b.y - 15);
    },

    /** Portrait: one sprite standing on the backdrop's ground line. */
    portrait(sp, st) {
      return (ctx, { W, H, ppu }) => place(ctx, sp, st, W / 2, Math.round(92 * ppu), false);
    },

    /** Hatching egg: the baby's head and neck rise out of the broken shell.
     *  Pixels behind the shell's zigzag rim are left out. */
    hatch(sp) {
      return (ctx, { ppu }) => {
        const c = canvasOf(sp, 'hatchling', false), e = ART.EGGS[sp];
        const cut = 26 + 66 - e.h * 0.5 - e.h * 0.02, ex = 60; // shell rim and egg center, scene units
        const ZIG = [[-0.5, 0], [-0.36, -5], [-0.22, 0], [-0.08, -5], [0.06, 0], [0.2, -5], [0.34, 0], [0.5, -3]];
        const rimAt = (fx) => { for (let i = 1; i < ZIG.length; i++) if (fx <= ZIG[i][0]) { const [a0, b0] = ZIG[i - 1], [a1, b1] = ZIG[i]; return cut + b0 + (b1 - b0) * (fx - a0) / (a1 - a0); } return cut; };
        const show = Math.round(e.h * 0.5 * ppu), headW = Math.min(c.width, Math.round(e.w * 1.1 * ppu));
        const X = Math.round(ex * ppu - headW * 0.45), Y = Math.round(cut * ppu) - show + 3;
        const src = c.getContext('2d').getImageData(c.width - headW, 0, headW, show).data;
        for (let y = 0; y < show; y++) for (let x = 0; x < headW; x++) {
          const i = (y * headW + x) * 4; if (!src[i + 3]) continue;
          const fx = ((X + x + 0.5) / ppu - ex) / e.w;
          if (fx < -0.46 || (Math.abs(fx) <= 0.5 && (Y + y + 0.5) / ppu >= rimAt(fx))) continue; // still inside the egg
          ctx.fillStyle = `rgb(${src[i]},${src[i + 1]},${src[i + 2]})`; ctx.fillRect(X + x, Y + y, 1, 1);
        }
      };
    },
  };
})();
