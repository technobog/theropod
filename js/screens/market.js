/* Theropod: the market. Buy eggs, seeds and supplies; sell your harvest. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var UI = TR.UI;
  var h = UI.h;
  var A = TR.Actions;

  var ctx = null;

  function price(n) {
    return h('span', { class: 'price' }, UI.amberIcon(), String(n));
  }

  function row(iconEl, name, note, right) {
    return h('div', { class: 'shop-row' }, iconEl, h('div', { class: 'shop-name' }, h('b', { text: name }), note ? h('small', { text: note }) : null), right);
  }

  function refresh() {
    if (!ctx) return;
    var s = TR.Game.state;
    var win = UI.clear(ctx.overlay);
    var room = C.layout.ranch.capacity - A.headcount(s);

    var eggs = h('div', { class: 'shop-col' }, h('h3', { text: 'Eggs' }),
      h('p', { class: 'small', text: room > 0 ? 'Room on your ranch for ' + room + ' more.' : 'Your ranch is full.' }));
    D.SPECIES_ORDER.forEach(function (sp) {
      var info = D.SPECIES[sp];
      var egg = new TR.Art.Sprite({ folder: 'eggs', fallback: { w: 28, h: 34 }, label: ' ', className: 'icon' });
      egg.show([{ name: sp + '-egg' }]);
      eggs.appendChild(row(egg.el, info.name, info.care.split('.')[0],
        h('div', { class: 'shop-buy' }, price(info.eggPrice),
          UI.button('Buy', function () { TR.Game.act('buyEgg', sp); }, { small: true, disabled: s.amber < info.eggPrice || room <= 0 }))));
    });

    var supplies = h('div', { class: 'shop-col' }, h('h3', { text: 'Seeds and supplies' }));
    var forSale = D.PLANT_ORDER.map(function (k) { return 'seed-' + k; }).concat(['food-fish', 'food-meat', 'medicine']);
    forSale.forEach(function (key) {
      var item = D.ITEMS[key];
      var note = item.kind === 'seed' ? 'Ready in ' + UI.duration(D.PLANTS[item.plant].growTime) + ', gives ' + D.PLANTS[item.plant].yield
        : item.kind === 'food' ? 'Fills ' + D.FOODS[item.food].fullness : 'Cures sickness';
      supplies.appendChild(row(UI.itemIcon(key), item.name, note + ' · have ' + A.count(s, key),
        h('div', { class: 'shop-buy' }, price(item.buy),
          UI.button('Buy', function () { TR.Game.act('buy', key, 1); }, { small: true, disabled: s.amber < item.buy }))));
    });

    var sell = h('div', { class: 'shop-col' }, h('h3', { text: 'Sell your harvest' }));
    D.FOOD_ORDER.forEach(function (f) {
      var key = 'food-' + f;
      var item = D.ITEMS[key];
      if (!item.sell) return;
      var n = A.count(s, key);
      sell.appendChild(row(UI.itemIcon(key), item.name, 'have ' + n,
        h('div', { class: 'shop-buy' }, price(item.sell),
          UI.button('Sell', function () { TR.Game.act('sell', key, 1); }, { small: true, disabled: n < 1 }),
          UI.button('All', function () { TR.Game.act('sell', key, n); }, { small: true, disabled: n < 2, title: 'Sell all ' + n }))));
    });

    win.appendChild(h('div', { class: 'window screen-window market' },
      h('h2', { text: 'Market' }),
      h('div', { class: 'shop' }, eggs, supplies, sell)));

    // the bag, in the bottom panel
    var panel = UI.clear(ctx.panel);
    var bag = h('div', { class: 'bag' });
    var keys = Object.keys(D.ITEMS).filter(function (k) { return A.count(s, k) > 0; });
    keys.forEach(function (k) {
      bag.appendChild(h('span', { class: 'bag-item', title: D.ITEMS[k].name }, UI.itemIcon(k), D.ITEMS[k].name + ' ×' + A.count(s, k)));
    });
    if (!keys.length) bag.appendChild(h('small', { text: 'Your bag is empty.' }));
    var basket = s.basket.length ? h('p', { class: 'small', text: 'Egg basket: ' + s.basket.map(function (e) { return D.SPECIES[e.species].name; }).join(', ') + '. Take them to the hatchery.' }) : null;
    panel.appendChild(h('div', { class: 'bag-panel' }, h('b', { text: 'Your bag' }), bag, basket,
      s.basket.length ? UI.button('Go to the hatchery', function () { TR.Game.go('hatchery'); }, { small: true }) : null));
  }

  TR.Game.register({
    id: 'market',
    enter: function (c) { ctx = c; refresh(); },
    leave: function () { ctx = null; },
    refresh: refresh
  });
})(globalThis.TR = globalThis.TR || {});
