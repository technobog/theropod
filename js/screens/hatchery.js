/* Theropod: the hatchery, with three nests and their heat lamps. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var P = C.pace.egg;
  var UI = TR.UI;
  var h = UI.h;

  var selected = 0;
  var ctx = null;
  var spots = [];
  var live = null; // panel parts updated every tick

  function eggArt(nest) {
    var e = nest.egg;
    var sp = e.species;
    if (e.hatched) return [{ name: sp + '-egg-hatching' }, { name: sp + '-egg' }];
    if (e.progress >= P.hatchTime * P.crackedAt) return [{ name: sp + '-egg-cracked' }, { name: sp + '-egg' }];
    return [{ name: sp + '-egg' }];
  }

  function buildSpots() {
    var L = C.layout.hatchery;
    spots = L.nests.map(function (pos, i) {
      var lamp = new TR.Art.Sprite({ folder: 'props', fallback: C.placeholder.lamp, label: 'heat lamp' });
      var nest = new TR.Art.Sprite({ folder: 'props', fallback: C.placeholder.nest, label: 'nest' });
      var egg = new TR.Art.Sprite({ folder: 'eggs', fallback: C.placeholder.egg, label: 'egg' });
      nest.show([{ name: 'nest' }]);
      var glow = h('div', { class: 'lamp-glow' });
      var eggBox = h('div', { class: 'egg-box' }, egg.el);
      var mini = UI.bar('progress', 0);
      var label = h('div', { class: 'nest-label', text: 'Nest ' + (i + 1) });
      var wrap = h('div', {
        class: 'ent nest-spot', role: 'button', tabindex: '0', 'aria-label': 'Nest ' + (i + 1),
        style: { transform: 'translate(' + pos.x + 'px,' + pos.y + 'px)', zIndex: pos.y },
        onclick: function () { select(i); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i); } }
      },
        h('div', { class: 'lamp-hang', style: { bottom: (L.lampHeight) + 'px' } }, lamp.el),
        glow, nest.el, eggBox,
        h('div', { class: 'nest-under' }, label, mini));
      ctx.entities.appendChild(wrap);
      return { wrap: wrap, lamp: lamp, nest: nest, egg: egg, eggBox: eggBox, glow: glow, mini: mini, label: label };
    });
  }

  function drawSpots() {
    var s = TR.Game.state;
    spots.forEach(function (sp, i) {
      var n = s.nests[i];
      var on = TR.Sim.lampOn(s, n);
      sp.lamp.show([{ name: on ? 'heat-lamp-on' : 'heat-lamp-off' }]);
      sp.glow.classList.toggle('on', on);
      sp.wrap.classList.toggle('selected', i === selected);
      if (n.egg) {
        sp.eggBox.hidden = false;
        sp.egg.setFallback(C.placeholder.egg, 'egg');
        sp.egg.show(eggArt(n));
        sp.eggBox.classList.toggle('wobble', !n.egg.hatched && n.egg.progress >= P.hatchTime * P.crackedAt && n.egg.warmth >= P.halfWarmth);
        sp.eggBox.classList.toggle('hatched', n.egg.hatched);
        sp.mini.hidden = false;
        sp.mini.set(n.egg.progress / P.hatchTime * 100);
        sp.label.textContent = n.egg.hatched ? 'Hatched!' : 'Nest ' + (i + 1);
      } else {
        sp.eggBox.hidden = true;
        sp.mini.hidden = true;
        sp.label.textContent = 'Nest ' + (i + 1) + ': empty';
      }
    });
  }

  function select(i) {
    selected = i;
    drawSpots();
    refresh();
  }

  function warmthWord(w) {
    if (w >= P.fullWarmth) return 'Warm';
    if (w >= P.halfWarmth) return 'Cool: hatching slowly';
    return 'Cold: hatching paused';
  }

  function eggStatus(s, n) {
    var e = n.egg;
    var rate = TR.Sim.eggRate(e.warmth);
    var left = P.hatchTime - e.progress;
    var lampLeft = n.lampUntil - s.time;
    return {
      warmth: warmthWord(e.warmth),
      progress: rate > 0 ? 'About ' + UI.duration(left / rate) + ' to go at this warmth' : 'Waiting for warmth',
      lamp: lampLeft > 0 ? 'Lamp on: ' + UI.duration(lampLeft) + ' left' : 'Lamp off'
    };
  }

  function welcome(i) {
    var s = TR.Game.state;
    var e = s.nests[i].egg;
    if (s.dinos.length >= C.layout.ranch.capacity) {
      UI.toast('The ranch is full.', 'warn');
      return;
    }
    UI.askName({
      title: 'A baby ' + D.SPECIES[e.species].name + '!',
      text: 'Your ' + D.SPECIES[e.species].name + ' has hatched. What will you call it?',
      initial: UI.randomName(),
      ok: 'Welcome to the ranch'
    }).then(function (name) {
      if (!name) return;
      var r = TR.Game.act('welcome', i, name);
      if (r.ok) {
        drawSpots();
        UI.modal({
          title: name + ' joins the ranch!',
          body: D.SPECIES[r.dino.species].care + ' Head to the ranch to say hello.',
          buttons: [{ label: 'Stay here' }, { label: 'Go to the ranch', primary: true, onClick: function () { TR.Game.go('ranch'); } }]
        });
      }
    });
  }

  function refresh() {
    if (!ctx) return;
    var s = TR.Game.state;
    var panel = UI.clear(ctx.panel);
    var n = s.nests[selected];
    live = null;
    drawSpots();

    var nestBtns = h('div', { class: 'roster' });
    s.nests.forEach(function (nest, i) {
      var word = nest.egg ? (nest.egg.hatched ? 'hatched!' : D.SPECIES[nest.egg.species].name) : 'empty';
      nestBtns.appendChild(h('button', {
        type: 'button', class: 'roster-btn' + (i === selected ? ' on' : '') + (nest.egg && nest.egg.hatched ? ' needs' : ''),
        onclick: function () { select(i); }
      }, h('b', { text: 'Nest ' + (i + 1) }), h('small', { text: word })));
    });

    var basket = h('div', { class: 'basket' }, h('b', { text: 'Egg basket' }));
    if (!s.basket.length) basket.appendChild(h('small', { text: 'Empty. Eggs bought at the market wait here.' }));

    var info, buttons;
    if (!n.egg) {
      info = h('div', {}, h('div', { class: 'dino-title' }, h('b', { text: 'Nest ' + (selected + 1) }), ' ', h('span', { text: 'empty' })),
        h('p', { class: 'small', text: s.basket.length ? 'Choose an egg from your basket to place in this nest.' : 'Buy an egg at the market, then bring it here to keep it warm.' }));
      buttons = h('div', { class: 'actions' });
      s.basket.forEach(function (egg) {
        buttons.appendChild(UI.button('Place ' + D.SPECIES[egg.species].name + ' egg', function () {
          if (TR.Game.act('placeEgg', egg.id, selected).ok) TR.Game.act('lightLamp', selected);
        }));
      });
      if (!s.basket.length) buttons.appendChild(UI.button('Go to the market', function () { TR.Game.go('market'); }));
    } else if (n.egg.hatched) {
      info = h('div', {}, h('div', { class: 'dino-title' }, h('b', { text: 'It hatched!' }), ' ', h('span', { text: 'A baby ' + D.SPECIES[n.egg.species].name + ' is waiting.' })),
        h('p', { class: 'small', text: 'Give it a name to welcome it to your ranch.' }));
      buttons = h('div', { class: 'actions' }, UI.button('Name the baby', function () { welcome(selected); }, { primary: true }));
    } else {
      var st = eggStatus(s, n);
      live = {
        warmth: UI.bar('warmth', n.egg.warmth), warmthText: h('small', { text: st.warmth }),
        progress: UI.bar('progress', n.egg.progress / P.hatchTime * 100), progressText: h('small', { text: st.progress }),
        lampText: h('small', { text: st.lamp })
      };
      info = h('div', {},
        h('div', { class: 'dino-title' }, h('b', { text: D.SPECIES[n.egg.species].name + ' egg' }), ' ', h('span', { text: 'in nest ' + (selected + 1) })),
        h('div', { class: 'stat' }, h('span', { class: 'stat-name', text: 'Warmth' }), live.warmth, live.warmthText),
        h('div', { class: 'stat' }, h('span', { class: 'stat-name', text: 'Hatching' }), live.progress, live.progressText));
      buttons = h('div', { class: 'actions' },
        UI.button(TR.Sim.lampOn(s, n) ? 'Top up the lamp' : 'Light the lamp', function () { TR.Game.act('lightLamp', selected); },
          { primary: !TR.Sim.lampOn(s, n), title: 'Keeps the lamp on for ' + UI.duration(P.lampTime) }),
        live.lampText);
    }

    panel.appendChild(h('div', { class: 'ranch-panel' },
      h('div', { class: 'col roster-col' }, nestBtns),
      h('div', { class: 'col info-col' }, info),
      h('div', { class: 'col actions-col' }, buttons, s.basket.length && n.egg ? basketList(s) : (!s.basket.length ? basket : null))));
  }

  function basketList(s) {
    var counts = {};
    s.basket.forEach(function (e) { counts[e.species] = (counts[e.species] || 0) + 1; });
    return h('small', { class: 'basket-note', text: 'In your basket: ' + Object.keys(counts).map(function (k) { return counts[k] + ' ' + D.SPECIES[k].name; }).join(', ') + '. Select an empty nest to place them.' });
  }

  function update() {
    if (!ctx) return;
    var s = TR.Game.state;
    drawSpots();
    var n = s.nests[selected];
    if (live && n.egg && !n.egg.hatched) {
      var st = eggStatus(s, n);
      live.warmth.set(n.egg.warmth);
      live.warmthText.textContent = st.warmth;
      live.progress.set(n.egg.progress / P.hatchTime * 100);
      live.progressText.textContent = st.progress;
      live.lampText.textContent = st.lamp;
    }
  }

  TR.Game.register({
    id: 'hatchery',
    enter: function (c) {
      ctx = c;
      var s = TR.Game.state;
      // start on a nest that needs attention
      var want = s.nests.findIndex(function (n) { return n.egg && n.egg.hatched; });
      if (want < 0 && s.basket.length) want = s.nests.findIndex(function (n) { return !n.egg; });
      if (want < 0 && !s.nests[selected].egg) want = s.nests.findIndex(function (n) { return n.egg; });
      if (want >= 0) selected = want;
      buildSpots();
      refresh();
    },
    leave: function () {
      spots.forEach(function (sp) { sp.lamp.destroy(); sp.nest.destroy(); sp.egg.destroy(); });
      spots = [];
      ctx = null;
    },
    refresh: refresh,
    update: update
  });
})(globalThis.TR = globalThis.TR || {});
