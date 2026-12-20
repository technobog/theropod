/* Theropod: the ranch, where the dinosaurs live. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var UI = TR.UI;
  var h = UI.h;
  var A = TR.Actions;

  var selected = null; // dino id
  var movers = {}; // dino id -> where it is on screen (kept between visits)
  var ents = {}; // dino id -> its elements while on this screen
  var ctx = null;
  var bars = null; // live bars in the panel
  var tipBtn = null;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function walkArea() { return C.layout.ranch.walk; }

  function mover(d) {
    if (!movers[d.id]) {
      var w = walkArea();
      var x = rand(w.x1, w.x2), y = rand(w.y1, w.y2);
      movers[d.id] = { x: x, y: y, tx: x, ty: y, wait: rand(0.5, 3), facing: Math.random() < 0.5 ? 1 : -1, moving: false, mood: null, moodUntil: 0, blinkAt: rand(2, 6) };
    }
    return movers[d.id];
  }

  function phSize(d) {
    var base = C.placeholder.dino[d.stage];
    var k = C.placeholder.speciesSize[d.species] || 1;
    return { w: Math.round(base.w * k), h: Math.round(base.h * k) };
  }

  function phLabel(d) {
    return D.SPECIES[d.species].name + ' (' + d.stage + ')';
  }

  function art(d) {
    return d.species + '-' + d.stage;
  }

  // ---- Dinosaurs on screen ----

  function makeEnt(d) {
    var sprite = new TR.Art.Sprite({ folder: 'dinos', fallback: phSize(d), label: phLabel(d) });
    var flip = h('div', { class: 'flip' }, sprite.el);
    var tag = h('div', { class: 'name-tag', text: d.name });
    var wrap = h('div', {
      class: 'ent dino', tabindex: '-1',
      onclick: function (e) { e.stopPropagation(); select(d.id); }
    }, h('div', { class: 'shadow' + (C.art.shadows ? '' : ' none') }), flip, tag);
    ctx.entities.appendChild(wrap);
    return { wrap: wrap, flip: flip, tag: tag, shadow: wrap.firstChild, sprite: sprite, stage: d.stage, pose: '', size: '' };
  }

  function poseFor(d, m) {
    var now = performance.now() / 1000;
    if (d.sleeping) return 'sleep';
    if (m.mood && now < m.moodUntil) return m.mood;
    if (m.moving) return 'walk';
    var st = d.stats;
    if (d.sick || st.fullness < 20 || st.cleanliness < 20 || st.happiness < 20) return 'sad';
    return 'idle';
  }

  function showPose(e, d, pose) {
    var base = art(d);
    var idle = { name: base + '-idle' };
    var choices;
    switch (pose) {
      case 'walk': choices = [{ name: base + '-walk', anim: 'walk' }, idle]; break;
      case 'eat': choices = [{ name: base + '-eat', anim: 'eat' }, idle]; break;
      case 'blink': choices = [{ name: base + '-blink', anim: 'blink', loop: false }, idle]; break;
      default: choices = [{ name: base + '-' + pose }, idle];
    }
    if (pose === 'idle') choices = [idle];
    if (pose === 'blink') {
      e.sprite.show(choices, function () { e.pose = ''; });
    } else {
      e.sprite.show(choices);
    }
    e.pose = pose;
  }

  function frame(dt) {
    if (!ctx) return;
    var s = TR.Game.state;
    var w = walkArea();
    var now = performance.now() / 1000;
    s.dinos.forEach(function (d) {
      var m = mover(d);
      var e = ents[d.id];
      if (!e) e = ents[d.id] = makeEnt(d);
      if (e.stage !== d.stage) {
        e.sprite.setFallback(phSize(d), phLabel(d));
        e.stage = d.stage;
        e.pose = '';
      }
      // wander
      if (d.sleeping || (m.mood && now < m.moodUntil)) {
        m.moving = false;
      } else if (m.wait > 0) {
        m.wait -= dt;
        m.moving = false;
        if (m.wait <= 0) {
          m.tx = Math.max(w.x1, Math.min(w.x2, m.x + rand(-260, 260)));
          m.ty = rand(w.y1, w.y2);
        }
      } else {
        var dx = m.tx - m.x, dy = m.ty - m.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var step = C.walkSpeed[d.stage] * dt;
        if (dist <= step) {
          m.x = m.tx; m.y = m.ty;
          m.wait = rand(2, 7);
          m.moving = false;
        } else {
          m.x += dx / dist * step;
          m.y += dy / dist * step;
          m.moving = true;
          if (Math.abs(dx) > 2) m.facing = dx > 0 ? 1 : -1;
        }
      }
      var pose = poseFor(d, m);
      if (pose === 'idle' && e.pose === 'blink') pose = 'blink';
      else if (pose === 'idle' && now > m.blinkAt) {
        m.blinkAt = now + rand(3, 8);
        pose = 'blink';
      }
      if (pose !== e.pose) showPose(e, d, pose);

      var drawnFacing = C.art.facing === 'left' ? -1 : 1;
      e.flip.classList.toggle('flipped', m.facing !== drawnFacing);
      e.wrap.style.transform = 'translate(' + Math.round(m.x) + 'px,' + Math.round(m.y) + 'px)';
      e.wrap.style.zIndex = Math.round(m.y);
      e.wrap.classList.toggle('selected', d.id === selected);
      e.wrap.classList.toggle('asleep', d.sleeping);
      e.wrap.classList.toggle('sick', d.sick);
      if (e.tag.textContent !== d.name) e.tag.textContent = d.name;
      var size = e.sprite.w + 'x' + e.sprite.h;
      if (size !== e.size) {
        e.size = size;
        e.shadow.style.width = Math.round(e.sprite.w * 0.7) + 'px';
        e.shadow.style.height = Math.max(8, Math.round(e.sprite.w * 0.12)) + 'px';
        e.shadow.style.top = -Math.round(Math.max(8, e.sprite.w * 0.12) / 2) + 'px';
        e.tag.style.bottom = (e.sprite.h + 6) + 'px';
      }
    });
    // remove dinosaurs that are gone
    Object.keys(ents).forEach(function (id) {
      if (!A.findDino(s, id)) {
        ents[id].sprite.destroy();
        ents[id].wrap.remove();
        delete ents[id];
      }
    });
  }

  function setMood(id, mood, seconds) {
    var m = movers[id];
    if (!m) return;
    m.mood = mood;
    m.moodUntil = performance.now() / 1000 + seconds;
  }

  // ---- The panel ----

  function select(id) {
    selected = id;
    refresh();
  }

  function needsWord(d) {
    var st = d.stats;
    if (d.sick) return 'sick';
    if (d.sleeping) return 'asleep';
    if (st.fullness < 25) return 'hungry';
    if (st.cleanliness < 25) return 'dirty';
    if (st.happiness < 25) return 'lonely';
    if (st.energy < 20) return 'tired';
    return '';
  }

  function growthInfo(d) {
    var P = C.pace.dino;
    if (d.stage === 'adult') return { pct: 100, text: 'Fully grown' };
    var from = d.stage === 'hatchling' ? 0 : P.juvenileAt;
    var to = d.stage === 'hatchling' ? P.juvenileAt : P.adultAt;
    var pct = (d.growth - from) / (to - from) * 100;
    var next = d.stage === 'hatchling' ? 'juvenile' : 'adult';
    var rate = TR.Sim.growthRate(d);
    return { pct: pct, text: 'Grows into a ' + next + ' in about ' + UI.duration((to - d.growth) / rate) + (rate < 1 ? ' (slowed: needs care)' : '') };
  }

  function feedMenu(d) {
    var sp = D.SPECIES[d.species];
    var list = h('div', { class: 'food-list' });
    var s = TR.Game.state;
    D.FOOD_ORDER.forEach(function (f) {
      if (sp.diet.indexOf(f) < 0) return;
      var n = A.count(s, 'food-' + f);
      list.appendChild(UI.button(D.FOODS[f].name + ' (' + n + ')' + (sp.favorite === f ? ' ★' : ''), function () {
        var r = TR.Game.act('feed', d.id, f);
        if (r.ok) setMood(d.id, r.favorite ? 'happy' : 'eat', r.favorite ? 2.5 : 2);
        menu.close();
      }, { disabled: n < 1, icon: UI.itemIcon('food-' + f), className: 'food-btn' }));
    });
    var menu = UI.modal({
      title: 'Feed ' + d.name,
      body: h('div', {}, h('p', { class: 'small', text: sp.care + ' Grow plants in the garden; buy fish and meat at the market.' }), list),
      buttons: [{ label: 'Close' }]
    });
  }

  function refresh() {
    if (!ctx) return;
    var s = TR.Game.state;
    var panel = UI.clear(ctx.panel);
    bars = null;
    tipBtn = null;
    if (selected && !A.findDino(s, selected)) selected = null;
    if (!selected && s.dinos.length) selected = s.dinos[0].id;

    var roster = h('div', { class: 'roster', role: 'list' });
    s.dinos.forEach(function (d) {
      var word = needsWord(d);
      roster.appendChild(h('button', {
        type: 'button', role: 'listitem', class: 'roster-btn' + (d.id === selected ? ' on' : '') + (word && word !== 'asleep' && word !== 'tired' ? ' needs' : ''),
        onclick: function () { select(d.id); }
      }, h('b', { text: d.name }), h('small', { text: word || D.STAGE_NAMES[d.stage] })));
    });
    tipBtn = UI.button('', function () { TR.Game.act('collectTips'); }, { small: true, icon: UI.amberIcon(), className: 'tip-btn' });
    updateTip();

    if (!s.dinos.length) {
      var waiting = s.nests.some(function (n) { return n.egg; });
      panel.appendChild(h('div', { class: 'panel-empty' },
        tipBtn,
        h('p', { text: waiting ? 'No dinosaurs yet. Your egg is in the hatchery: keep its heat lamp lit and it will hatch soon.' : 'No dinosaurs yet. Buy an egg at the market, then warm it in the hatchery.' }),
        UI.button(waiting ? 'Go to the hatchery' : 'Go to the market', function () { TR.Game.go(waiting ? 'hatchery' : 'market'); }, { primary: true })));
      return;
    }

    var d = A.findDino(s, selected);
    var sp = D.SPECIES[d.species];
    var g = growthInfo(d);
    bars = { growth: UI.bar('growth', g.pct), growthText: h('small', { text: g.text }) };
    var stats = h('div', { class: 'stats' });
    D.STATS.forEach(function (k) {
      bars[k] = UI.bar(k, d.stats[k]);
      stats.appendChild(h('div', { class: 'stat', title: D.STAT_NAMES[k] }, UI.statIcon(k), h('span', { class: 'stat-name', text: D.STAT_NAMES[k] }), bars[k]));
    });
    var hasMed = A.count(s, 'medicine');
    var actions = h('div', { class: 'actions' },
      UI.button('Feed', function () { feedMenu(d); }, { disabled: d.sleeping, icon: TR.Art.icon('ui', 'icon-feed', { w: 0, h: 0 }) }),
      UI.button('Play', function () { if (TR.Game.act('play', d.id).ok) setMood(d.id, 'happy', 2.5); }, { disabled: d.sleeping, icon: TR.Art.icon('ui', 'icon-play', { w: 0, h: 0 }) }),
      UI.button('Wash', function () { if (TR.Game.act('wash', d.id).ok) setMood(d.id, 'happy', 1.5); }, { icon: TR.Art.icon('ui', 'icon-wash', { w: 0, h: 0 }) }),
      UI.button(d.sleeping ? 'Wake' : 'Rest', function () { TR.Game.act('rest', d.id); }, { icon: TR.Art.icon('ui', 'icon-rest', { w: 0, h: 0 }) }),
      UI.button('Medicine (' + hasMed + ')', function () { TR.Game.act('medicine', d.id); }, { disabled: !hasMed, small: true }),
      UI.button('Rename', function () {
        UI.askName({ title: 'Rename ' + d.name, initial: d.name, ok: 'Rename' }).then(function (n) { if (n) TR.Game.act('rename', d.id, n); });
      }, { small: true }),
      UI.button('About', function () { TR.Game.go('dex', { species: d.species }); }, { small: true, icon: TR.Art.icon('ui', 'icon-info', { w: 0, h: 0 }) }));

    panel.appendChild(h('div', { class: 'ranch-panel' },
      h('div', { class: 'col roster-col' }, roster),
      h('div', { class: 'col info-col' },
        h('div', { class: 'dino-title' }, h('b', { text: d.name }), ' ', h('span', { text: sp.name + ' · ' + D.STAGE_NAMES[d.stage] + (d.sick ? ' · sick' : '') + (d.sleeping ? ' · asleep' : '') })),
        h('div', { class: 'growth' }, bars.growth, bars.growthText),
        stats),
      h('div', { class: 'col actions-col' }, actions, tipBtn)));
  }

  function updateTip() {
    if (!tipBtn) return;
    var n = Math.floor(TR.Game.state.tipJar);
    tipBtn.querySelector('span').textContent = 'Tip jar: ' + n;
    tipBtn.title = 'Visitors tip for happy dinosaurs. Click to collect.';
    tipBtn.disabled = n < 1;
  }

  function update() {
    if (!ctx) return;
    updateTip();
    if (!bars || !selected) return;
    var d = A.findDino(TR.Game.state, selected);
    if (!d) return;
    D.STATS.forEach(function (k) { bars[k].set(d.stats[k]); });
    var g = growthInfo(d);
    bars.growth.set(g.pct);
    bars.growthText.textContent = g.text;
  }

  TR.Game.register({
    id: 'ranch',
    enter: function (c) {
      ctx = c;
      ents = {};
      // the optional front layer (bushes and posts the dinosaurs walk behind)
      var front = new TR.Art.Sprite({ folder: 'scenes', fallback: { w: 0, h: 0 }, className: 'front-layer' });
      front.el.style.zIndex = 10000;
      c.entities.appendChild(front.el);
      front.show([{ name: 'ranch-front' }]);
      refresh();
      frame(0);
    },
    leave: function () {
      Object.keys(ents).forEach(function (id) { ents[id].sprite.destroy(); });
      ents = {};
      ctx = null;
    },
    refresh: refresh,
    update: update,
    frame: frame
  });
})(globalThis.TR = globalThis.TR || {});
