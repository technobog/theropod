/* Theropod: the Dinodex, a guide to the real animals and plants. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var UI = TR.UI;
  var h = UI.h;

  var ctx = null;
  var current = { kind: 'species', key: 'triceratops' };
  var sprites = [];

  function picture(folder, name, fallback, label) {
    var sp = new TR.Art.Sprite({ folder: folder, fallback: fallback, label: label });
    sp.show([{ name: name }]);
    sprites.push(sp);
    return sp.el;
  }

  function speciesPage(key) {
    var s = TR.Game.state;
    var sp = D.SPECIES[key];
    var hatched = s.dex.hatched[key];
    var size = C.placeholder.dino.adult;
    var k = C.placeholder.speciesSize[key] || 1;
    var stages = h('div', { class: 'dex-stages' });
    D.STAGES.forEach(function (st) {
      var base = C.placeholder.dino[st];
      var f = Math.min(1, 150 / (size.w * k));
      stages.appendChild(h('figure', {}, picture('dinos', key + '-' + st + '-idle', { w: Math.round(base.w * k * f), h: Math.round(base.h * k * f) }, sp.name + ' ' + st), h('figcaption', { text: D.STAGE_NAMES[st] })));
    });
    return h('div', { class: 'dex-page' },
      h('h2', {}, sp.name, ' ', h('i', { text: sp.latin })),
      h('p', { class: 'dex-meaning', text: '"' + sp.meaning + '"' + (hatched ? ' · Raised on your ranch' : '') }),
      stages,
      h('dl', { class: 'dex-facts' },
        h('dt', { text: 'When' }), h('dd', { text: sp.period }),
        h('dt', { text: 'Where' }), h('dd', { text: sp.place }),
        h('dt', { text: 'Size' }), h('dd', { text: sp.size }),
        h('dt', { text: 'On the ranch' }), h('dd', { text: sp.care + ' Egg: ' + sp.eggPrice + ' amber.' })),
      h('ul', { class: 'dex-list' }, sp.facts.map(function (f) { return h('li', { text: f }); })));
  }

  function plantPage(key) {
    var p = D.PLANTS[key];
    var food = D.FOODS[p.food];
    var eaters = D.SPECIES_ORDER.filter(function (sp) { return D.SPECIES[sp].diet.indexOf(p.food) >= 0; })
      .map(function (sp) { return D.SPECIES[sp].name; });
    var stages = h('div', { class: 'dex-stages' });
    [1, 2, 3].forEach(function (st) {
      stages.appendChild(h('figure', {}, picture('plants', key + '-' + st, C.placeholder.plant[st], p.name + ' ' + st), h('figcaption', { text: ['Sprout', 'Growing', 'Ready'][st - 1] })));
    });
    return h('div', { class: 'dex-page' },
      h('h2', {}, p.name, ' ', h('i', { text: p.latin })),
      stages,
      h('dl', { class: 'dex-facts' },
        h('dt', { text: 'Grows in' }), h('dd', { text: UI.duration(p.growTime) + ' of watered time' }),
        h('dt', { text: 'Harvest' }), h('dd', { text: p.yield + ' × ' + food.name.toLowerCase() + ', each fills ' + food.fullness }),
        h('dt', { text: 'Eaten by' }), h('dd', { text: eaters.join(', ') })),
      h('p', { text: p.fact }));
  }

  function refresh() {
    if (!ctx) return;
    sprites.forEach(function (sp) { sp.destroy(); });
    sprites = [];
    var s = TR.Game.state;
    var win = UI.clear(ctx.overlay);
    var nav = h('div', { class: 'dex-nav', role: 'list' }, h('h3', { text: 'Dinosaurs' }));
    D.SPECIES_ORDER.forEach(function (k) {
      nav.appendChild(h('button', {
        type: 'button', role: 'listitem',
        class: 'dex-link' + (current.kind === 'species' && current.key === k ? ' on' : '') + (s.dex.hatched[k] ? ' raised' : ''),
        onclick: function () { current = { kind: 'species', key: k }; refresh(); }
      }, D.SPECIES[k].name));
    });
    nav.appendChild(h('h3', { text: 'Plants' }));
    D.PLANT_ORDER.forEach(function (k) {
      nav.appendChild(h('button', {
        type: 'button', role: 'listitem',
        class: 'dex-link' + (current.kind === 'plant' && current.key === k ? ' on' : ''),
        onclick: function () { current = { kind: 'plant', key: k }; refresh(); }
      }, D.PLANTS[k].name));
    });
    var page = current.kind === 'species' ? speciesPage(current.key) : plantPage(current.key);
    win.appendChild(h('div', { class: 'window screen-window dex' }, nav, page));
  }

  TR.Game.register({
    id: 'dex',
    scene: 'ranch',
    panel: false,
    enter: function (c, opts) {
      ctx = c;
      if (opts.species) current = { kind: 'species', key: opts.species };
      refresh();
    },
    leave: function () {
      sprites.forEach(function (sp) { sp.destroy(); });
      sprites = [];
      ctx = null;
    },
    refresh: refresh
  });
})(globalThis.TR = globalThis.TR || {});
