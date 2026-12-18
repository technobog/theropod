// node preview.js species [stage...]  -> writes scratch PNG
const { sheet } = require('./lib');
const out = require('path').join(__dirname, 'out');
require('fs').mkdirSync(out, { recursive: true });
const [sp, ...stages] = process.argv.slice(2);
const mod = require('./species/' + sp);
const grids = (stages.length ? stages : ['adult']).map((s) => mod[s]());
sheet(process.env.OUT || require('path').join(out, `${sp}.png`), grids, +(process.env.SCALE || 4));
grids.forEach((g, i) => console.log(stages[i] || 'adult', g.w + 'x' + g.h, 'colors', g.palette.length));
