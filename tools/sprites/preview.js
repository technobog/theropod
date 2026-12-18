// node preview.js species [stage...]  -> writes scratch PNG
const { sheet } = require('./lib');
const [sp, ...stages] = process.argv.slice(2);
const mod = require('./species/' + sp);
const grids = (stages.length ? stages : ['adult']).map((s) => mod[s]());
sheet(process.env.OUT || `/tmp/claude-0/s/740772837479/scratchpad/px/${sp}.png`, grids, +(process.env.SCALE || 4));
grids.forEach((g, i) => console.log(stages[i] || 'adult', g.w + 'x' + g.h, 'colors', g.palette.length));
