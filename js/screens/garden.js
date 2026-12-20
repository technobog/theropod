/* Theropod: the garden, six plots of real prehistoric plants. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var UI = TR.UI;
  var h = UI.h;
  var A = TR.Actions;

  var selected = 0;
  var ctx = null;
  var spots = [];
  var live = null;

  function plantStage(plot) {
    var p = D.PLANTS[plot.plant];
    var f = plot.growth / p.growTime;
    return f >= 1 ? 3 : f >= 0.5 ? 2 : 1;
  }

  function ready(plot) {
    return plot.plant && plot.growth >= D.PLANTS[plot.plant].growTime;
  }

  function buildSpots() {
    spots = C.layout.garden.plots.map(function (pos, i) {
      var sprite = new TR.Art.Sprite({ folder: 'plants', fallback: C.placeholder.plant[1], label: '' });
      var soil = h('div', { class: 'soil' });
      var wrap = h('div', {
        class: 'ent plot', role: 'button', tabindex: '0', 'aria-label': 'Plot ' + (i + 1),
        style: { transform: 'translate(' + pos.x + 'px,' + pos.y + 'px)', zIndex: pos.y },
        onclick: function () { select(i); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i); } }
      }, soil, sprite.el);
      ctx.entities.appendChild(wrap);
      return { wrap: wrap, sprite: sprite, soil: soil, plant: null, stage: 0 };
    });
  }

  function drawSpots() {
    var s = TR.Game.state;
    spots.forEach(function (sp, i) {
      var plot = s.plots[i];
      sp.wrap.classList.toggle('selected', i === selected);
      sp.soil.style.setProperty('--wet', plot.plant ? plot.water / 100 : 0);
      sp.wrap.classList.toggle('ready', !!ready(plot));
      sp.wrap.classList.toggle('dry', !!plot.plant && !ready(plot) && plot.water <= 0);
      if (!plot.plant) {
        sp.sprite.el.hidden = true;
        sp.plant = null;
        return;
      }
      sp.sprite.el.hidden = false;
      var stage = plantStage(plot);
      if (sp.plant !== plot.plant || sp.stage !== stage) {
        sp.plant = plot.plant;
        sp.stage = stage;
        sp.sprite.setFallback(C.placeholder.plant[stage], D.PLANTS[plot.plant].name + ' ' + stage);
        sp.sprite.show([{ name: plot.plant + '-' + stage }]);
      }
    });
  }

  function select(i) {
    selected = i;
    drawSpots();
    refresh();
  }

  function status(plot) {
    var p = D.PLANTS[plot.plant];
    var left = p.growTime - plot.growth;
    return {
      growth: ready(plot) ? 'Ready to harvest!' : plot.water > 0 ? 'Ready in ' + UI.duration(left) : 'Stopped growing: needs water',
      water: plot.water > 0 ? 'Water lasts ' + UI.duration(plot.water / C.pace.garden.waterUse * TR.HOUR) : 'Dry'
    };
  }

  function seedBag(s) {
    var bag = h('div', { class: 'seed-bag' });
    D.PLANT_ORDER.forEach(function (k) {
      var n = A.count(s, 'seed-' + k);
      bag.appendChild(h('span', { class: 'bag-item' + (n ? '' : ' none'), title: D.ITEMS['seed-' + k].name }, UI.itemIcon('seed-' + k), D.PLANTS[k].name + ' ×' + n));
    });
    return bag;
  }

  function refresh() {
    if (!ctx) return;
    var s = TR.Game.state;
    var panel = UI.clear(ctx.panel);
    var plot = s.plots[selected];
    live = null;
    drawSpots();

    var info, buttons;
    if (!plot.plant) {
      info = h('div', {},
        h('div', { class: 'dino-title' }, h('b', { text: 'Plot ' + (selected + 1) }), ' ', h('span', { text: 'empty' })),
        h('p', { class: 'small', text: 'Plant seeds here. Plants grow while the soil is wet and wait for you when it dries; they never wilt.' }),
        seedBag(s));
      buttons = h('div', { class: 'actions' });
      var any = false;
      D.PLANT_ORDER.forEach(function (k) {
        var n = A.count(s, 'seed-' + k);
        if (!n) return;
        any = true;
        var p = D.PLANTS[k];
        buttons.appendChild(UI.button('Plant ' + p.name.toLowerCase(), function () { TR.Game.act('plant', selected, k); },
          { title: 'Ready in ' + UI.duration(p.growTime) + ', gives ' + p.yield, icon: UI.itemIcon('seed-' + k) }));
      });
      if (!any) buttons.appendChild(UI.button('Buy seeds at the market', function () { TR.Game.go('market'); }));
    } else {
      var p = D.PLANTS[plot.plant];
      var st = status(plot);
      live = {
        growth: UI.bar('growth', plot.growth / p.growTime * 100), growthText: h('small', { text: st.growth }),
        water: UI.bar('water', plot.water), waterText: h('small', { text: st.water })
      };
      info = h('div', {},
        h('div', { class: 'dino-title' }, h('b', { text: p.name }), ' ', h('i', { text: p.latin }), h('span', { text: ' · plot ' + (selected + 1) })),
        h('div', { class: 'stat' }, h('span', { class: 'stat-name', text: 'Growth' }), live.growth, live.growthText),
        h('div', { class: 'stat' }, h('span', { class: 'stat-name', text: 'Water' }), live.water, live.waterText),
        h('p', { class: 'small fact', text: p.fact }));
      buttons = h('div', { class: 'actions' },
        UI.button('Harvest', function () { TR.Game.act('harvest', selected); }, { primary: ready(plot), disabled: !ready(plot) }),
        UI.button('Water', function () { TR.Game.act('water', selected); }, { primary: !ready(plot) && plot.water < 50, disabled: !!ready(plot) }));
    }

    var plotBtns = h('div', { class: 'roster plots' });
    s.plots.forEach(function (pl, i) {
      var word = !pl.plant ? 'empty' : ready(pl) ? 'ready!' : pl.water <= 0 ? 'dry' : D.PLANTS[pl.plant].name;
      plotBtns.appendChild(h('button', {
        type: 'button', class: 'roster-btn' + (i === selected ? ' on' : '') + (pl.plant && (ready(pl) || pl.water <= 0) ? ' needs' : ''),
        onclick: function () { select(i); }
      }, h('b', { text: 'Plot ' + (i + 1) }), h('small', { text: word })));
    });

    panel.appendChild(h('div', { class: 'ranch-panel' },
      h('div', { class: 'col roster-col' }, plotBtns),
      h('div', { class: 'col info-col' }, info),
      h('div', { class: 'col actions-col' }, buttons)));
  }

  function update() {
    if (!ctx) return;
    var s = TR.Game.state;
    drawSpots();
    var plot = s.plots[selected];
    if (live && plot.plant) {
      var p = D.PLANTS[plot.plant];
      var st = status(plot);
      live.growth.set(plot.growth / p.growTime * 100);
      live.growthText.textContent = st.growth;
      live.water.set(plot.water);
      live.waterText.textContent = st.water;
    }
  }

  TR.Game.register({
    id: 'garden',
    enter: function (c) {
      ctx = c;
      buildSpots();
      refresh();
    },
    leave: function () {
      spots.forEach(function (sp) { sp.sprite.destroy(); });
      spots = [];
      ctx = null;
    },
    refresh: refresh,
    update: update
  });
})(globalThis.TR = globalThis.TR || {});
